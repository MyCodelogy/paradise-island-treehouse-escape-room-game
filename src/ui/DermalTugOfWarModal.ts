import { SfxName } from '../audio/SoundManager';
import {
  BIO_CARD_FACTS,
  BIOLOGY_GUIDE_ENTRIES,
  COMPARISON_ROWS,
  depthUmFromNormalizedY,
  SKIN_LAYERS,
} from '../data/dermalTugOfWarData';
import {
  ActivityPulse,
  BioCardPickup,
  BioPulseShot,
  DermalRenderState,
  FloatingCallout,
  LEFT_LABEL_SAFE_X,
  MicrobeEntity,
  PixelParticle,
  PmnNeutrophil,
  renderDermalPlayfield,
  SebumVent,
} from './DermalTugOfWarRenderer';

export type DermalScreen = 'intro' | 'playing' | 'victory' | 'defeat';

export interface DermalModalCallbacks {
  onClose(): void;
  onToggleMute(): boolean;
  onPlaySfx(name: SfxName, rate?: number): void;
  onVictory(letter: string, bonusScore: number): void;
}

const LOGICAL_W = 800;
const LOGICAL_H = 420;
const PLAYFIELD_MIN_X = LEFT_LABEL_SAFE_X + 12;
const TOTAL_MATCH_SECONDS = 65;
const WAVE1_DURATION = 30; // 65s -> 35s (Wave 1: Seborrheic Surge), 35s -> 0s (Wave 2: Keratinolytic Invasion)
const SEBUM_BALANCE_COST = 30;
const IMMUNE_CELLS_COST = 35;

export class DermalTugOfWarModal {
  private cb: DermalModalCallbacks;
  private container: HTMLElement | null = null;
  private canvasViewportEl: HTMLElement | null = null;
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private cachedRect: DOMRect | null = null;
  private cachedDpr = 1;
  private canvasMetricsDirty = true;
  private boundResizeHandler: (() => void) | null = null;
  private canvasResizeObserver: ResizeObserver | null = null;

  private screen: DermalScreen = 'intro';
  private showThai = false;
  private guideOpen = false;
  private isMuted = false;
  private letterAlreadyEarned = false;

  // Match simulation state
  private timeRemaining = TOTAL_MATCH_SECONDS;
  private wave: 1 | 2 = 1;
  private integrity = 100;
  private homeostasis = 55; // 0..100 Tug-of-War meter (>50 = Host Homeostasis winning)
  private atp = 45;
  private maxAtp = 100;
  private score = 0;
  private animTime = 0;
  private scrollX = 0;
  private nextEntityId = 1;
  private spawnTimer = 0.6;
  private cardSpawnTimer = 4.2;
  private fireCooldown = 0;
  private sebumBalanceFlash = 0;
  private immuneDeployFlash = 0;
  private melanocyteStress = 0;
  private scannedFactText = '';
  private scannedFactTimer = 0;
  private victoryAwardedThisRun = false;

  // Crosshair / Reticle state
  private player = {
    x: 490,
    y: 130,
    facing: 1 as 1 | -1,
    fireFlash: 0,
    hurtFlash: 0,
  };

  private vents: SebumVent[] = [];
  private microbes: MicrobeEntity[] = [];
  private shots: BioPulseShot[] = [];
  private pulses: ActivityPulse[] = [];
  private neutrophils: PmnNeutrophil[] = [];
  private cards: BioCardPickup[] = [];
  private particles: PixelParticle[] = [];
  private callouts: FloatingCallout[] = [];

  // Input state
  private keys = new Set<string>();
  private touchMove = { x: 0, y: 0 };

  // Live HUD DOM refs & dirty-check cache
  private hudWaveEl: HTMLElement | null = null;
  private hudTimerEl: HTMLElement | null = null;
  private hudTugFillEl: HTMLElement | null = null;
  private hudTugLabelEl: HTMLElement | null = null;
  private hudIntegrityEl: HTMLElement | null = null;
  private hudAtpEl: HTMLElement | null = null;
  private hudDepthEl: HTMLElement | null = null;
  private hudScoreEl: HTMLElement | null = null;
  private btnSebumEl: HTMLButtonElement | null = null;
  private btnImmuneEl: HTMLButtonElement | null = null;
  private factTickerEl: HTMLElement | null = null;
  private lastHud = {
    wave: -1,
    timer: -1,
    tug: -1,
    integrity: -1,
    atp: -1,
    depth: -1,
    score: -1,
    sebumReady: false,
    immuneReady: false,
    factVisible: false,
    factText: '',
  };

  constructor(callbacks: DermalModalCallbacks) {
    this.cb = callbacks;
  }

  public isOpen(): boolean {
    return this.container !== null;
  }

  public open(parent: HTMLElement, isMuted: boolean, hasLetterN: boolean): void {
    this.isMuted = isMuted;
    this.letterAlreadyEarned = hasLetterN;
    this.screen = 'intro';
    this.guideOpen = false;
    this.keys.clear();
    this.touchMove = { x: 0, y: 0 };
    this.resetMatchState();
    this.mount(parent);
  }

  public close(): void {
    this.keys.clear();
    this.touchMove = { x: 0, y: 0 };
    this.guideOpen = false;
    if (this.boundResizeHandler) {
      window.removeEventListener('resize', this.boundResizeHandler);
      this.boundResizeHandler = null;
    }
    if (this.canvasResizeObserver) {
      this.canvasResizeObserver.disconnect();
      this.canvasResizeObserver = null;
    }
    if (this.container) {
      this.container.remove();
      this.container = null;
    }
    this.canvasViewportEl = null;
    this.canvas = null;
    this.ctx = null;
    this.cachedRect = null;
    this.canvasMetricsDirty = true;
  }

  public resetProgress(): void {
    this.letterAlreadyEarned = false;
    this.resetMatchState();
  }

  private resetMatchState(): void {
    this.timeRemaining = TOTAL_MATCH_SECONDS;
    this.wave = 1;
    this.integrity = 100;
    this.homeostasis = 56;
    this.atp = 45;
    this.score = 0;
    this.scrollX = 0;
    this.spawnTimer = 0.5;
    this.cardSpawnTimer = 3.5;
    this.fireCooldown = 0;
    this.sebumBalanceFlash = 0;
    this.immuneDeployFlash = 0;
    this.melanocyteStress = 0;
    this.scannedFactText = '';
    this.scannedFactTimer = 0;
    this.victoryAwardedThisRun = false;

    this.player = {
      x: 510,
      y: Math.round(LOGICAL_H * 0.28),
      facing: 1,
      fireFlash: 0,
      hurtFlash: 0,
    };

    const sebumY = Math.round(LOGICAL_H * 0.09);
    this.vents = [
      { id: 1, x: 330, y: sebumY, calmTimer: 0, pulsePhase: 0.2 },
      { id: 2, x: 520, y: sebumY, calmTimer: 0, pulsePhase: 2.1 },
      { id: 3, x: 705, y: sebumY, calmTimer: 0, pulsePhase: 4.0 },
    ];
    this.microbes = [];
    this.shots = [];
    this.pulses = [];
    this.neutrophils = [];
    this.cards = [];
    this.particles = [];
    this.callouts = [];

    // Seed initial Wave 1 Malassezia yeast cells so playfield is lively immediately
    this.spawnMicrobe('malassezia', 475, Math.round(LOGICAL_H * 0.19));
    this.spawnMicrobe('malassezia', 620, Math.round(LOGICAL_H * 0.24));
    this.spawnMicrobe('malassezia', 725, Math.round(LOGICAL_H * 0.16));
  }

  public startMatch(): void {
    this.resetMatchState();
    this.screen = 'playing';
    this.guideOpen = false;
    this.cb.onPlaySfx('chime');
    this.rerender();
  }

  public forceVictoryForTest(): void {
    this.guideOpen = false;
    this.timeRemaining = 0;
    this.wave = 2;
    this.integrity = Math.max(78, Math.round(this.integrity));
    this.homeostasis = Math.max(82, Math.round(this.homeostasis));
    this.score = Math.max(640, this.score);
    this.triggerVictory();
  }

  public handleKeyDown(e: KeyboardEvent): void {
    if (!this.isOpen()) return;
    if (e.code === 'Escape') {
      e.preventDefault();
      if (this.guideOpen) {
        this.guideOpen = false;
        this.rerender();
      } else {
        this.cb.onClose();
      }
      return;
    }

    if (this.screen === 'intro' && (e.code === 'Enter' || e.code === 'Space')) {
      e.preventDefault();
      this.startMatch();
      return;
    }

    if (this.screen !== 'playing' || this.guideOpen) return;

    this.keys.add(e.code);

    if ((e.code === 'Space' || e.code === 'KeyJ') && !e.repeat) {
      e.preventDefault();
      this.fireBioPulse(this.player.x, this.player.y);
    } else if ((e.code === 'Digit1' || e.key === '1') && !e.repeat) {
      e.preventDefault();
      this.activateSebumBalance();
    } else if ((e.code === 'Digit2' || e.key === '2') && !e.repeat) {
      e.preventDefault();
      this.activateImmuneCells();
    } else if (e.code === 'KeyG' && !e.repeat) {
      e.preventDefault();
      this.guideOpen = !this.guideOpen;
      this.rerender();
    }
  }

  public handleKeyUp(e: KeyboardEvent): void {
    this.keys.delete(e.code);
  }

  private syncCanvasHiDpi(): number {
    if (!this.canvas) return 1;
    if (!this.canvasMetricsDirty && this.cachedRect && this.cachedRect.width > 0 && this.cachedRect.height > 0) {
      return this.cachedDpr;
    }
    const rawDpr = Math.min(window.devicePixelRatio || 1, 2);
    const viewportEl = this.canvasViewportEl ?? this.canvas.parentElement;
    const availW = viewportEl?.clientWidth || this.canvas.clientWidth || LOGICAL_W;
    const availH = viewportEl?.clientHeight || this.canvas.clientHeight || LOGICAL_H;

    // Fit largest exact LOGICAL_W:LOGICAL_H rectangle inside the dark navy viewport frame (no stretching)
    const nativeAspect = LOGICAL_W / LOGICAL_H;
    let cssW = availW;
    let cssH = cssW / nativeAspect;
    if (cssH > availH) {
      cssH = availH;
      cssW = cssH * nativeAspect;
    }
    cssW = Math.max(1, Math.floor(cssW));
    cssH = Math.max(1, Math.floor(cssH));

    const nextStyleW = `${cssW}px`;
    const nextStyleH = `${cssH}px`;
    if (this.canvas.style.width !== nextStyleW) this.canvas.style.width = nextStyleW;
    if (this.canvas.style.height !== nextStyleH) this.canvas.style.height = nextStyleH;

    const isNarrowMobile = cssW < 520;
    const effectiveDpr = isNarrowMobile ? Math.max(rawDpr, 2) : rawDpr;
    const targetW = Math.max(1, Math.round(cssW * effectiveDpr));
    const targetH = Math.max(1, Math.round(cssH * effectiveDpr));
    if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
      this.canvas.width = targetW;
      this.canvas.height = targetH;
    }

    this.cachedDpr = effectiveDpr;
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0 && availW > 0 && availH > 0) {
      this.cachedRect = rect;
      this.canvasMetricsDirty = false;
    }
    return effectiveDpr;
  }

  public stepSim(dt: number): void {
    if (!this.isOpen()) return;
    this.animTime += dt;

    if (this.screen === 'playing' && !this.guideOpen) {
      this.updateMatch(dt);
      this.updateLiveHudDom();
    } else {
      // Gentle idle animation on intro backdrop
      this.scrollX += dt * 14;
    }

    if (this.canvas && this.ctx) {
      const dpr = this.syncCanvasHiDpi();
      const renderState: DermalRenderState = {
        width: LOGICAL_W,
        height: LOGICAL_H,
        canvasWidth: this.canvas.width,
        canvasHeight: this.canvas.height,
        dpr,
        animTime: this.animTime,
        scrollX: this.scrollX,
        wave: this.wave,
        showCrosshair: this.screen === 'playing' && !this.guideOpen,
        player: this.player,
        vents: this.vents,
        microbes: this.microbes,
        shots: this.shots,
        pulses: this.pulses,
        neutrophils: this.neutrophils,
        cards: this.cards,
        particles: this.particles,
        callouts: this.callouts,
        sebumBalanceFlash: this.sebumBalanceFlash,
        immuneDeployFlash: this.immuneDeployFlash,
        melanocyteStress: this.melanocyteStress,
      };
      renderDermalPlayfield(this.ctx, renderState);
    }
  }

  private updateMatch(dt: number): void {
    this.scrollX += dt * 22;
    this.timeRemaining = Math.max(0, this.timeRemaining - dt);
    this.atp = Math.min(this.maxAtp, this.atp + dt * 4.6);
    if (this.fireCooldown > 0) this.fireCooldown = Math.max(0, this.fireCooldown - dt);
    if (this.player.fireFlash > 0) this.player.fireFlash = Math.max(0, this.player.fireFlash - dt);
    if (this.player.hurtFlash > 0) this.player.hurtFlash = Math.max(0, this.player.hurtFlash - dt);
    if (this.sebumBalanceFlash > 0) this.sebumBalanceFlash = Math.max(0, this.sebumBalanceFlash - dt * 1.4);
    if (this.immuneDeployFlash > 0) this.immuneDeployFlash = Math.max(0, this.immuneDeployFlash - dt * 1.4);
    if (this.melanocyteStress > 0) this.melanocyteStress = Math.max(0, this.melanocyteStress - dt * 0.14);
    if (this.scannedFactTimer > 0) {
      this.scannedFactTimer = Math.max(0, this.scannedFactTimer - dt);
    }

    // Wave transition at 35s remaining (30s elapsed -> Wave 2/2: Keratinolytic Invasion)
    const elapsed = TOTAL_MATCH_SECONDS - this.timeRemaining;
    if (this.wave === 1 && elapsed >= WAVE1_DURATION) {
      this.wave = 2;
      this.atp = Math.min(this.maxAtp, this.atp + 20);
      this.cb.onPlaySfx('chime', 1.15);
      // Spawn initial Wave 2 Dermatophyte hyphae reaching down from Stratum Corneum
      this.spawnMicrobe('dermatophyte', 440, Math.round(LOGICAL_H * 0.34));
      this.spawnMicrobe('dermatophyte', 590, Math.round(LOGICAL_H * 0.42));
      this.spawnMicrobe('dermatophyte', 710, Math.round(LOGICAL_H * 0.36));
    }

    // Victory check when 65s countdown completes with Barrier Integrity > 0%
    if (this.timeRemaining <= 0) {
      this.triggerVictory();
      return;
    }

    // ── Crosshair keyboard / touch nudge (WASD / Arrow keys / Touch pad) ──
    let mx = this.touchMove.x;
    let my = this.touchMove.y;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) mx -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) mx += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) my -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) my += 1;
    const mLen = Math.hypot(mx, my);
    if (mLen > 1) {
      mx /= mLen;
      my /= mLen;
    }
    if (mLen > 0.01) {
      const speed = 285;
      this.player.x = Math.max(12, Math.min(LOGICAL_W - 12, this.player.x + mx * speed * dt));
      this.player.y = Math.max(12, Math.min(LOGICAL_H - 12, this.player.y + my * speed * dt));
      if (mx > 0.1) this.player.facing = 1;
      else if (mx < -0.1) this.player.facing = -1;
    }

    // Continuous fire while holding Space / J
    if ((this.keys.has('Space') || this.keys.has('KeyJ')) && this.fireCooldown <= 0) {
      this.fireBioPulse(this.player.x, this.player.y);
    }

    // ── Update Sebum Vents ──
    for (const v of this.vents) {
      if (v.calmTimer > 0) v.calmTimer = Math.max(0, v.calmTimer - dt);
    }

    // ── Spawn Microbes according to active wave ──
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0 && this.microbes.length < 11) {
      if (this.wave === 1) {
        // Wave 1: Seborrheic Surge — Malassezia emerging from active Sebum Vents
        const activeVents = this.vents.filter((v) => v.calmTimer <= 0);
        const vent =
          activeVents.length > 0
            ? activeVents[Math.floor(Math.random() * activeVents.length)]
            : this.vents[Math.floor(Math.random() * this.vents.length)];
        const jitterX = (Math.random() - 0.5) * 70;
        this.spawnMicrobe(
          'malassezia',
          Math.max(PLAYFIELD_MIN_X + 8, Math.min(LOGICAL_W - 35, vent.x + jitterX)),
          vent.y + 18 + Math.random() * 44
        );
        this.spawnTimer = activeVents.length === 0 ? 3.2 : 1.75;
      } else {
        // Wave 2: Keratinolytic Invasion — Long Dermatophyte hyphae + occasional Malassezia
        const isDerm = Math.random() < 0.84;
        if (isDerm) {
          const sx = PLAYFIELD_MIN_X + 24 + Math.random() * (LOGICAL_W - PLAYFIELD_MIN_X - 60);
          this.spawnMicrobe('dermatophyte', sx, Math.round(LOGICAL_H * 0.30));
        } else {
          const vent = this.vents[Math.floor(Math.random() * this.vents.length)];
          this.spawnMicrobe('malassezia', vent.x + (Math.random() - 0.5) * 40, vent.y + 22);
        }
        this.spawnTimer = 1.65;
      }
    }

    // ── Spawn Scannable Bio-Cards ──
    this.cardSpawnTimer -= dt;
    if (this.cardSpawnTimer <= 0 && this.cards.length < 2) {
      this.cards.push({
        id: this.nextEntityId++,
        x: LOGICAL_W - 24,
        y: Math.round(LOGICAL_H * (0.2 + Math.random() * 0.58)),
        vx: -(28 + Math.random() * 16),
        bobPhase: Math.random() * Math.PI * 2,
        factIndex: Math.floor(Math.random() * BIO_CARD_FACTS.length),
      });
      this.cardSpawnTimer = 6.5;
    }

    // ── Update Bio-Cards ──
    for (let i = this.cards.length - 1; i >= 0; i--) {
      const c = this.cards[i];
      c.x += c.vx * dt;
      if (c.x < PLAYFIELD_MIN_X - 4) {
        this.cards.splice(i, 1);
      }
    }

    // ── Update Microbes ──
    const bmStopY = Math.round(LOGICAL_H * SKIN_LAYERS[4].y0) - 8; // Halt right at Basement Membrane!
    const corneumMaxY = Math.round(LOGICAL_H * SKIN_LAYERS[1].y1) - 8;

    for (let i = this.microbes.length - 1; i >= 0; i--) {
      const m = this.microbes[i];
      m.age += dt;
      if (m.hitFlash > 0) m.hitFlash = Math.max(0, m.hitFlash - dt);

      if (m.kind === 'malassezia') {
        // Stays in lipid-rich Surface Sebum & upper Stratum Corneum (0–30 µm)
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        if (m.x < PLAYFIELD_MIN_X + 6 || m.x > LOGICAL_W - 26) m.vx *= -1;
        if (m.y < 26 || m.y > corneumMaxY) m.vy *= -1;
        m.y = Math.max(26, Math.min(corneumMaxY, m.y));

        // Emits Lipid Activity Pulses (lipase / azelaic acid drifting toward melanocytes)
        m.pulseTimer -= dt;
        if (m.pulseTimer <= 0) {
          m.pulseTimer = 3.2 + Math.random() * 1.4;
          this.pulses.push({
            kind: 'lipid',
            x: m.x,
            y: m.y + 8,
            vy: 62,
            radius: 7,
            life: 0,
            maxLife: 4.5,
          });
        }
      } else {
        // Dermatophyte: long slender hyphae digest keratin downward across Stratum Corneum & Keratinized Epidermis,
        // spreading laterally and HALTING at the Basement Membrane (Serum Transferrin Barrier)!
        if (m.y < bmStopY) {
          m.y = Math.min(bmStopY, m.y + 30 * dt);
          m.x += m.lateralDir * 16 * dt;
          if (m.y >= bmStopY - 1 && !m.haltedAtBm) {
            m.haltedAtBm = true;
            this.addCallout(m.x, m.y - 12, 'HALTED AT BM!', '#38bdf8');
          }
        } else {
          // Lateral hyphae spread along the epidermal border
          m.x += m.lateralDir * 24 * dt;
        }
        if (m.x < PLAYFIELD_MIN_X + 20 || m.x > LOGICAL_W - 34) m.lateralDir *= -1;

        // Emits Keratin Activity Pulses
        m.pulseTimer -= dt;
        if (m.pulseTimer <= 0) {
          m.pulseTimer = 2.8 + Math.random() * 1.2;
          this.pulses.push({
            kind: 'keratin',
            x: m.x,
            y: m.y,
            vy: 38,
            radius: 8,
            life: 0,
            maxLife: 3.4,
          });
        }
      }

      // Passive pressure on Tug-of-War & Integrity from active microbes
      const pressure = m.kind === 'dermatophyte' ? 0.32 : 0.22;
      this.homeostasis = Math.max(0, this.homeostasis - pressure * dt);
      if (this.homeostasis < 28) {
        this.integrity = Math.max(0, this.integrity - 0.35 * dt);
      }
    }

    // Natural gentle homeostasis recovery when microbe count is low
    if (this.microbes.length <= 2) {
      this.homeostasis = Math.min(100, this.homeostasis + 2.8 * dt);
    }

    // ── Update Activity Pulses ──
    const basaleY = Math.round(LOGICAL_H * SKIN_LAYERS[3].y0);
    for (let i = this.pulses.length - 1; i >= 0; i--) {
      const p = this.pulses[i];
      p.life += dt;
      p.y += p.vy * dt;

      if (p.kind === 'lipid' && p.y >= basaleY + 24) {
        // Azelaic acid pulse reached Stratum Basale melanocytes!
        this.melanocyteStress = Math.min(1, this.melanocyteStress + 0.35);
        this.integrity = Math.max(0, this.integrity - 2.0);
        this.homeostasis = Math.max(0, this.homeostasis - 2.0);
        this.cb.onPlaySfx('barrier_hit', 1.15);
        this.spawnParticles(p.x, p.y, '#facc15', 6);
        this.pulses.splice(i, 1);
        continue;
      }

      if (p.kind === 'keratin' && p.y >= bmStopY + 4) {
        // Keratin pulse impacts epidermal integrity
        this.integrity = Math.max(0, this.integrity - 2.5);
        this.homeostasis = Math.max(0, this.homeostasis - 2.4);
        this.cb.onPlaySfx('barrier_hit', 0.92);
        this.spawnParticles(p.x, p.y, '#c084fc', 6);
        this.pulses.splice(i, 1);
        continue;
      }

      if (p.life >= p.maxLife) {
        this.pulses.splice(i, 1);
      }
    }

    // ── Update Bio-Pulse Effects (Rings & Shots) ──
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const s = this.shots[i];
      s.life += dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;

      if (s.life >= s.maxLife || s.x < LEFT_LABEL_SAFE_X - 20 || s.x > LOGICAL_W + 20 || s.y < -20 || s.y > LOGICAL_H + 20) {
        this.shots.splice(i, 1);
      }
    }

    // ── Update PMN Neutrophil Immune Cells ──
    for (let i = this.neutrophils.length - 1; i >= 0; i--) {
      const pmn = this.neutrophils[i];
      pmn.life += dt;
      pmn.angle += dt * 4;
      if (pmn.life >= pmn.maxLife) {
        this.neutrophils.splice(i, 1);
        continue;
      }

      // Seek nearest dermatophyte first, otherwise nearest microbe
      let target: MicrobeEntity | null = null;
      let bestDist = Infinity;
      for (const m of this.microbes) {
        const d = Math.hypot(m.x - pmn.x, m.y - pmn.y) * (m.kind === 'dermatophyte' ? 0.65 : 1.0);
        if (d < bestDist) {
          bestDist = d;
          target = m;
        }
      }

      if (target) {
        const dx = target.x - pmn.x;
        const dy = target.y - pmn.y;
        const d = Math.max(1, Math.hypot(dx, dy));
        pmn.vx += ((dx / d) * 240 - pmn.vx) * Math.min(1, dt * 6);
        pmn.vy += ((dy / d) * 240 - pmn.vy) * Math.min(1, dt * 6);
      } else {
        pmn.vx += Math.cos(pmn.angle) * 40 * dt;
        pmn.vy += Math.sin(pmn.angle) * 40 * dt;
      }

      pmn.x = Math.max(PLAYFIELD_MIN_X, Math.min(LOGICAL_W - 20, pmn.x + pmn.vx * dt));
      pmn.y = Math.max(30, Math.min(LOGICAL_H - 30, pmn.y + pmn.vy * dt));

      // Check engulfing microbes
      for (let mIdx = this.microbes.length - 1; mIdx >= 0; mIdx--) {
        const m = this.microbes[mIdx];
        if (Math.hypot(pmn.x - m.x, pmn.y - m.y) < m.radius + 16) {
          this.destroyMicrobe(mIdx, true);
          pmn.life += 1.6; // Each PMN can neutralize 2-3 hyphae before expiring
          break;
        }
      }
    }

    // ── Update Particles & Callouts ──
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life += dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      if (pt.life >= pt.maxLife) this.particles.splice(i, 1);
    }
    for (let i = this.callouts.length - 1; i >= 0; i--) {
      const c = this.callouts[i];
      c.life += dt;
      if (c.life >= c.maxLife) this.callouts.splice(i, 1);
    }

    // Defeat check
    if (this.integrity <= 0) {
      this.integrity = 0;
      this.screen = 'defeat';
      this.cb.onPlaySfx('wrong_choice');
      this.rerender();
    }
  }

  private spawnMicrobe(kind: 'malassezia' | 'dermatophyte', x: number, y: number): void {
    this.microbes.push({
      id: this.nextEntityId++,
      kind,
      x,
      y,
      vx: (Math.random() < 0.5 ? -1 : 1) * (24 + Math.random() * 20),
      vy: (Math.random() < 0.5 ? -1 : 1) * (12 + Math.random() * 14),
      hp: kind === 'dermatophyte' ? 2 : 1,
      maxHp: kind === 'dermatophyte' ? 2 : 1,
      radius: kind === 'dermatophyte' ? 18 : 14,
      hitFlash: 0,
      pulseTimer: 2.0 + Math.random() * 1.5,
      branchSeed: Math.random() * 10,
      haltedAtBm: false,
      lateralDir: Math.random() < 0.5 ? -1 : 1,
      age: 0,
    });
  }

  private destroyMicrobe(index: number, byImmune: boolean): void {
    const m = this.microbes[index];
    this.microbes.splice(index, 1);
    const pts = m.kind === 'dermatophyte' ? 35 : 25;
    this.score += pts;
    this.atp = Math.min(this.maxAtp, this.atp + (byImmune ? 4 : 7));
    this.homeostasis = Math.min(100, this.homeostasis + (m.kind === 'dermatophyte' ? 5.2 : 4.2));
    this.integrity = Math.min(100, this.integrity + 0.8);
    this.cb.onPlaySfx('microbe_pop', m.kind === 'dermatophyte' ? 0.96 : 1.15);
    this.spawnParticles(m.x, m.y, m.kind === 'dermatophyte' ? '#c084fc' : '#facc15', 10);
    this.addCallout(m.x, m.y, byImmune ? `PMN +${pts}` : `+${pts}`, byImmune ? '#8cff2e' : '#67e8f9');
  }

  private collectBioCard(index: number): void {
    const card = this.cards[index];
    this.cards.splice(index, 1);
    const fact = BIO_CARD_FACTS[card.factIndex % BIO_CARD_FACTS.length];
    this.atp = Math.min(this.maxAtp, this.atp + 15);
    this.score += 50;
    this.homeostasis = Math.min(100, this.homeostasis + 4);
    this.scannedFactText = this.showThai ? `${fact.tag}: ${fact.th}` : `${fact.tag}: ${fact.en}`;
    this.scannedFactTimer = 6.5;
    this.cb.onPlaySfx('biocard');
    this.spawnParticles(card.x, card.y, '#38bdf8', 12);
    this.addCallout(card.x, card.y, 'SCAN +15 ATP', '#38bdf8');
  }

  /** Fires a snappy Cyan Bio-Pulse directly at the pixel crosshair coordinate, scanning Bio-Cards & zapping microbes/pulses */
  private fireBioPulse(targetX?: number, targetY?: number): void {
    if (this.fireCooldown > 0) return;
    this.fireCooldown = 0.2;
    this.player.fireFlash = 0.14;

    const fx = targetX !== undefined ? Math.max(12, Math.min(LOGICAL_W - 12, targetX)) : this.player.x;
    const fy = targetY !== undefined ? Math.max(12, Math.min(LOGICAL_H - 12, targetY)) : this.player.y;
    this.player.x = fx;
    this.player.y = fy;

    // Visual expanding pixel cyan/mint Bio-Pulse ring at the reticle
    this.shots.push({
      x: fx,
      y: fy,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 0.24,
      isRing: true,
      maxRadius: 28,
    });
    this.spawnParticles(fx, fy, '#22d3ee', 6);
    this.cb.onPlaySfx('biopulse', 0.96 + Math.random() * 0.14);

    // 1. Scan any Bio-Card under or near the crosshair
    for (let c = this.cards.length - 1; c >= 0; c--) {
      if (Math.hypot(fx - this.cards[c].x, fy - this.cards[c].y) < 34) {
        this.collectBioCard(c);
        return;
      }
    }

    // 2. Hit any Microbe under the crosshair (including along a Dermatophyte's long filamentous hypha!)
    const originY = Math.round(LOGICAL_H * 0.17);
    let hitAny = false;
    for (let mIdx = this.microbes.length - 1; mIdx >= 0; mIdx--) {
      const m = this.microbes[mIdx];
      const distToCenter = Math.hypot(fx - m.x, fy - m.y);
      let isHit = distToCenter < m.radius + 22;

      if (!isHit && m.kind === 'dermatophyte') {
        // Also allow hitting anywhere along the long descending hypha thread & branches
        const withinY = fy >= originY - 8 && fy <= m.y + 18;
        const withinX = Math.abs(fx - m.x) <= 32;
        if (withinY && withinX) {
          isHit = true;
        }
      }

      if (isHit) {
        m.hp -= 1;
        m.hitFlash = 0.16;
        this.spawnParticles(fx, fy, '#67e8f9', 6);
        if (m.hp <= 0) {
          this.destroyMicrobe(mIdx, false);
        } else {
          this.cb.onPlaySfx('microbe_pop', 0.85);
        }
        hitAny = true;
        break;
      }
    }

    // 3. Neutralize any incoming Activity Pulses under the crosshair
    for (let pIdx = this.pulses.length - 1; pIdx >= 0; pIdx--) {
      const p = this.pulses[pIdx];
      if (Math.hypot(fx - p.x, fy - p.y) < p.radius + 24) {
        this.spawnParticles(p.x, p.y, '#67e8f9', 6);
        this.score += 10;
        this.homeostasis = Math.min(100, this.homeostasis + 1.4);
        this.addCallout(p.x, p.y, '+10', '#67e8f9');
        this.pulses.splice(pIdx, 1);
        hitAny = true;
        break;
      }
    }

    if (!hitAny) {
      // Subtle pastel mint/coral miss sparkle so the reticle still feels responsive
      this.spawnParticles(fx, fy, '#86efac', 3);
    }
  }

  private activateSebumBalance(): void {
    if (this.screen !== 'playing' || this.guideOpen || this.atp < SEBUM_BALANCE_COST) return;
    this.atp -= SEBUM_BALANCE_COST;
    this.sebumBalanceFlash = 1.0;
    this.cb.onPlaySfx('sebum_balance');

    for (const v of this.vents) {
      v.calmTimer = 8.5;
      this.spawnParticles(v.x, v.y, '#22d3ee', 10);
      this.addCallout(v.x, v.y + 12, 'VENT STABILIZED', '#67e8f9');
    }

    // Clear Lipid Activity Pulses & weaken/clear Malassezia
    for (let i = this.pulses.length - 1; i >= 0; i--) {
      if (this.pulses[i].kind === 'lipid') {
        this.spawnParticles(this.pulses[i].x, this.pulses[i].y, '#67e8f9', 5);
        this.pulses.splice(i, 1);
      }
    }
    for (let i = this.microbes.length - 1; i >= 0; i--) {
      if (this.microbes[i].kind === 'malassezia') {
        this.destroyMicrobe(i, false);
      }
    }
    this.homeostasis = Math.min(100, this.homeostasis + 14);
    this.integrity = Math.min(100, this.integrity + 6);
  }

  private activateImmuneCells(): void {
    if (this.screen !== 'playing' || this.guideOpen || this.atp < IMMUNE_CELLS_COST) return;
    this.atp -= IMMUNE_CELLS_COST;
    this.immuneDeployFlash = 1.0;
    this.cb.onPlaySfx('immune_deploy');

    const bmY = Math.round(LOGICAL_H * SKIN_LAYERS[4].y0) - 10;
    for (let i = 0; i < 5; i++) {
      const px = PLAYFIELD_MIN_X + 24 + i * 105;
      this.neutrophils.push({
        x: px,
        y: bmY,
        vx: (Math.random() - 0.5) * 60,
        vy: -140,
        life: 0,
        maxLife: 7.5,
        angle: i * 1.1,
      });
      this.spawnParticles(px, bmY, '#8cff2e', 8);
    }
    this.addCallout(LOGICAL_W * 0.65, bmY - 14, 'PMN NEUTROPHILS DEPLOYED!', '#8cff2e');
    this.homeostasis = Math.min(100, this.homeostasis + 12);
    this.integrity = Math.min(100, this.integrity + 6);
  }

  private triggerVictory(): void {
    if (this.screen === 'victory') return;
    this.screen = 'victory';
    this.cb.onPlaySfx('lab_victory');
    if (!this.victoryAwardedThisRun) {
      this.victoryAwardedThisRun = true;
      this.letterAlreadyEarned = true;
      const bonus = 250 + Math.round(this.integrity * 2) + this.score;
      this.cb.onVictory('N', bonus);
    }
    this.rerender();
  }

  private spawnParticles(x: number, y: number, color: string, count: number): void {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 40 + Math.random() * 110;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        color,
        size: 3 + Math.floor(Math.random() * 3),
        life: 0,
        maxLife: 0.35 + Math.random() * 0.25,
      });
    }
  }

  private addCallout(x: number, y: number, text: string, color: string): void {
    this.callouts.push({ x, y, text, color, life: 0, maxLife: 1.05 });
  }

  private updateLiveHudDom(): void {
    if (this.hudWaveEl && this.lastHud.wave !== this.wave) {
      this.lastHud.wave = this.wave;
      this.hudWaveEl.textContent =
        this.wave === 1 ? 'Wave 1/2: Seborrheic Surge' : 'Wave 2/2: Keratinolytic Invasion';
      if (this.btnSebumEl) this.btnSebumEl.classList.toggle('wave-focus', this.wave === 1);
      if (this.btnImmuneEl) this.btnImmuneEl.classList.toggle('wave-focus', this.wave === 2);
    }
    const timerSec = Math.ceil(this.timeRemaining);
    if (this.hudTimerEl && this.lastHud.timer !== timerSec) {
      this.lastHud.timer = timerSec;
      this.hudTimerEl.textContent = `${timerSec}s`;
    }
    const tugPct = Math.round(this.homeostasis);
    if (this.lastHud.tug !== tugPct) {
      this.lastHud.tug = tugPct;
      if (this.hudTugFillEl) this.hudTugFillEl.style.width = `${tugPct}%`;
      if (this.hudTugLabelEl) this.hudTugLabelEl.textContent = `${tugPct}%`;
    }
    const intPct = Math.round(this.integrity);
    if (this.hudIntegrityEl && this.lastHud.integrity !== intPct) {
      this.lastHud.integrity = intPct;
      this.hudIntegrityEl.textContent = `${intPct}%`;
      this.hudIntegrityEl.classList.toggle('low', this.integrity < 35);
    }
    const atpVal = Math.floor(this.atp);
    if (this.hudAtpEl && this.lastHud.atp !== atpVal) {
      this.lastHud.atp = atpVal;
      this.hudAtpEl.textContent = `${atpVal}`;
    }
    const depthUm = depthUmFromNormalizedY(this.player.y / LOGICAL_H);
    if (this.hudDepthEl && this.lastHud.depth !== depthUm) {
      this.lastHud.depth = depthUm;
      this.hudDepthEl.textContent = `${depthUm} µm`;
    }
    if (this.hudScoreEl && this.lastHud.score !== this.score) {
      this.lastHud.score = this.score;
      this.hudScoreEl.textContent = `${this.score}`;
    }
    const sebumReady = this.atp >= SEBUM_BALANCE_COST;
    if (this.btnSebumEl && this.lastHud.sebumReady !== sebumReady) {
      this.lastHud.sebumReady = sebumReady;
      this.btnSebumEl.disabled = !sebumReady;
      this.btnSebumEl.classList.toggle('ready', sebumReady);
    }
    const immuneReady = this.atp >= IMMUNE_CELLS_COST;
    if (this.btnImmuneEl && this.lastHud.immuneReady !== immuneReady) {
      this.lastHud.immuneReady = immuneReady;
      this.btnImmuneEl.disabled = !immuneReady;
      this.btnImmuneEl.classList.toggle('ready', immuneReady);
    }
    const factVisible = this.scannedFactTimer > 0 && Boolean(this.scannedFactText);
    if (
      this.factTickerEl &&
      (this.lastHud.factVisible !== factVisible || (factVisible && this.lastHud.factText !== this.scannedFactText))
    ) {
      const visibilityChanged = this.lastHud.factVisible !== factVisible;
      this.lastHud.factVisible = factVisible;
      this.lastHud.factText = this.scannedFactText;
      if (factVisible) {
        this.factTickerEl.style.display = 'flex';
        this.factTickerEl.textContent = `Bio-Card Scan: ${this.scannedFactText}`;
      } else {
        this.factTickerEl.style.display = 'none';
      }
      if (visibilityChanged) {
        this.canvasMetricsDirty = true;
        this.cachedRect = null;
      }
    }
  }

  private mount(parent: HTMLElement): void {
    this.close();
    const wrap = document.createElement('div');
    wrap.className = 'dermal-backdrop';
    wrap.id = 'dermal-modal-backdrop';
    parent.appendChild(wrap);
    this.container = wrap;
    this.boundResizeHandler = () => {
      this.canvasMetricsDirty = true;
      this.cachedRect = null;
    };
    window.addEventListener('resize', this.boundResizeHandler);
    this.rerender();
  }

  private rerender(): void {
    if (!this.container) return;
    if (this.canvasResizeObserver) {
      this.canvasResizeObserver.disconnect();
      this.canvasResizeObserver = null;
    }
    this.hudWaveEl = null;
    this.hudTimerEl = null;
    this.hudTugFillEl = null;
    this.hudTugLabelEl = null;
    this.hudIntegrityEl = null;
    this.hudAtpEl = null;
    this.hudDepthEl = null;
    this.hudScoreEl = null;
    this.btnSebumEl = null;
    this.btnImmuneEl = null;
    this.factTickerEl = null;
    this.canvasViewportEl = null;
    this.canvas = null;
    this.ctx = null;
    this.cachedRect = null;
    this.canvasMetricsDirty = true;
    this.lastHud = {
      wave: -1,
      timer: -1,
      tug: -1,
      integrity: -1,
      atp: -1,
      depth: -1,
      score: -1,
      sebumReady: this.atp >= SEBUM_BALANCE_COST,
      immuneReady: this.atp >= IMMUNE_CELLS_COST,
      factVisible: false,
      factText: '',
    };

    const waveTitle = this.wave === 1 ? 'Wave 1/2: Seborrheic Surge' : 'Wave 2/2: Keratinolytic Invasion';
    const hideNativeCursor = this.screen === 'playing' && !this.guideOpen;

    this.container.innerHTML = `
      <div class="dermal-shell">
        <header class="dermal-hud-bar">
          <div class="dermal-hud-left">
            <span class="dermal-wave-pill" id="dermal-hud-wave">${waveTitle}</span>
            <span class="dermal-stat-chip timer">TIME <strong id="dermal-hud-timer">${Math.ceil(this.timeRemaining)}s</strong></span>
            <div class="dermal-tug-wrap" title="Homeostasis Tug-of-War">
              <span class="dermal-tug-tag">TUG</span>
              <div class="dermal-tug-track">
                <div class="dermal-tug-fill" id="dermal-hud-tug-fill" style="width:${Math.round(this.homeostasis)}%"></div>
                <div class="dermal-tug-mid"></div>
              </div>
              <strong id="dermal-hud-tug-val">${Math.round(this.homeostasis)}%</strong>
            </div>
          </div>

          <div class="dermal-hud-mid">
            <span class="dermal-stat-chip">BARRIER <strong id="dermal-hud-integrity">${Math.round(this.integrity)}%</strong></span>
            <span class="dermal-stat-chip atp">ATP <strong id="dermal-hud-atp">${Math.floor(this.atp)}</strong></span>
            <span class="dermal-stat-chip">DEPTH <strong id="dermal-hud-depth">${depthUmFromNormalizedY(this.player.y / LOGICAL_H)} µm</strong></span>
            <span class="dermal-stat-chip">SCORE <strong id="dermal-hud-score">${this.score}</strong></span>
          </div>

          <div class="dermal-hud-right">
            <button type="button" class="dermal-power-btn sebum ${this.wave === 1 ? 'wave-focus' : ''}" id="dermal-btn-sebum" ${this.atp < SEBUM_BALANCE_COST ? 'disabled' : ''}>[1] Sebum Balance (30)</button>
            <button type="button" class="dermal-power-btn immune ${this.wave === 2 ? 'wave-focus' : ''}" id="dermal-btn-immune" ${this.atp < IMMUNE_CELLS_COST ? 'disabled' : ''}>[2] Immune Cells (35)</button>
            <button type="button" class="dermal-util-btn ${this.guideOpen ? 'active' : ''}" id="dermal-btn-guide">Biology Guide</button>
            <button type="button" class="dermal-util-btn ${this.showThai ? 'active' : ''}" id="dermal-btn-th">TH Hint / ไทย</button>
            <button type="button" class="dermal-util-btn" id="dermal-btn-sound">${this.isMuted ? 'SOUND OFF' : 'SOUND ON'}</button>
            <button type="button" class="dermal-exit-btn" id="dermal-btn-exit">EXIT (ESC)</button>
          </div>
        </header>

        <div class="dermal-stage-area">
          <div class="dermal-canvas-viewport" id="dermal-canvas-viewport">
            <canvas id="dermal-canvas" class="${hideNativeCursor ? 'playing-cursor' : ''}" width="${LOGICAL_W}" height="${LOGICAL_H}"></canvas>
          </div>
          <div class="dermal-fact-ticker" id="dermal-fact-ticker" style="display:none"></div>

          ${this.screen === 'playing' && !this.guideOpen ? this.renderTouchControlsHtml() : ''}
          ${this.screen === 'intro' ? this.renderIntroOverlayHtml() : ''}
          ${this.guideOpen ? this.renderBiologyGuideHtml() : ''}
          ${this.screen === 'victory' ? this.renderVictoryOverlayHtml() : ''}
          ${this.screen === 'defeat' ? this.renderDefeatOverlayHtml() : ''}
        </div>
      </div>
    `;

    this.canvasViewportEl = this.container.querySelector('#dermal-canvas-viewport');
    this.canvas = this.container.querySelector('#dermal-canvas');
    this.ctx = this.canvas?.getContext('2d') || null;
    this.hudWaveEl = this.container.querySelector('#dermal-hud-wave');
    this.hudTimerEl = this.container.querySelector('#dermal-hud-timer');
    this.hudTugFillEl = this.container.querySelector('#dermal-hud-tug-fill');
    this.hudTugLabelEl = this.container.querySelector('#dermal-hud-tug-val');
    this.hudIntegrityEl = this.container.querySelector('#dermal-hud-integrity');
    this.hudAtpEl = this.container.querySelector('#dermal-hud-atp');
    this.hudDepthEl = this.container.querySelector('#dermal-hud-depth');
    this.hudScoreEl = this.container.querySelector('#dermal-hud-score');
    this.btnSebumEl = this.container.querySelector('#dermal-btn-sebum');
    this.btnImmuneEl = this.container.querySelector('#dermal-btn-immune');
    this.factTickerEl = this.container.querySelector('#dermal-fact-ticker');

    if (typeof ResizeObserver !== 'undefined' && this.canvasViewportEl) {
      this.canvasResizeObserver = new ResizeObserver(() => {
        this.canvasMetricsDirty = true;
        this.cachedRect = null;
        this.syncCanvasHiDpi();
      });
      this.canvasResizeObserver.observe(this.canvasViewportEl);
    }
    this.syncCanvasHiDpi();

    this.bindModalEvents();
  }

  private renderIntroOverlayHtml(): string {
    return `
      <div class="dermal-overlay-card intro">
        <div class="dermal-pixel-title">
          <div>Skin-Microbe</div>
          <div class="line2">Tug of War</div>
        </div>
        <p class="dermal-overview">
          Explore the skin layers, counter Malassezia and Dermatophytes with cyan Bio-Pulses and host defenses, and reference the in-game Biology Guide.
        </p>
        ${
          this.showThai
            ? `<p class="dermal-overview-th">สำรวจชั้นผิวหนัง รับมือเชื้อ Malassezia และ Dermatophytes ด้วยคลื่น Bio-Pulse และพลังภูมิคุ้มกัน พร้อมศึกษาคู่มือ Biology Guide</p>`
            : ''
        }
        <div class="dermal-controls-grid">
          <div class="dermal-ctrl-box">
            <strong>Aim Pixel Crosshair</strong>
            <span>Move Mouse / Touch Pointer (or nudge with WASD / Arrow Keys)</span>
          </div>
          <div class="dermal-ctrl-box">
            <strong>Fire Cyan Bio-Pulse &amp; Scan Bio-Cards</strong>
            <span>Click / Tap Canvas or Press Space / J</span>
          </div>
          <div class="dermal-ctrl-box">
            <strong>Wave 1 &amp; Wave 2 Powers</strong>
            <span>[1] Sebum Balance (30 ATP) &bull; [2] Immune Cells (35 ATP)</span>
          </div>
          <div class="dermal-ctrl-box">
            <strong>65-Second Mission</strong>
            <span>Keep Barrier Integrity &gt; 0% across 2 waves to earn a letter clue for the Escape Boat code!</span>
          </div>
        </div>
        <div class="dermal-intro-actions">
          <button type="button" class="dermal-start-btn" id="dermal-start-btn">START 65s MISSION</button>
          <button type="button" class="dermal-secondary-btn" id="dermal-intro-guide-btn">Open Biology Guide</button>
        </div>
      </div>
    `;
  }

  private renderBiologyGuideHtml(): string {
    return `
      <div class="dermal-guide-backdrop">
        <div class="dermal-guide-panel">
          <div class="dermal-guide-head">
            <h2 class="dermal-section-header">BIOLOGY GUIDE</h2>
            <button type="button" class="dermal-secondary-btn" id="dermal-guide-close">Resume Game (Esc)</button>
          </div>
          <div class="dermal-guide-grid">
            ${BIOLOGY_GUIDE_ENTRIES.map(
              (entry) => `
              <div class="dermal-guide-card" style="border-top-color:${entry.color}">
                <div class="dermal-guide-card-top">
                  <h3>${entry.title}</h3>
                  <span class="dermal-guide-badge">${entry.badge}</span>
                </div>
                <ul>
                  ${entry.en.map((line) => `<li>${line}</li>`).join('')}
                </ul>
                ${
                  this.showThai
                    ? `<ul class="dermal-th-list">${entry.th.map((line) => `<li>${line}</li>`).join('')}</ul>`
                    : ''
                }
              </div>
            `
            ).join('')}
          </div>
        </div>
      </div>
    `;
  }

  private renderVictoryOverlayHtml(): string {
    return `
      <div class="dermal-overlay-card victory">
        <div class="dermal-victory-top">
          <div class="dermal-victory-title-block">
            <h2 class="dermal-section-header victory-h">SKIN HOMEOSTASIS RESTORED!</h2>
            <p class="dermal-victory-sub">
              Wave 2/2 Complete &bull; Barrier Integrity: <strong>${Math.round(this.integrity)}%</strong> &bull; Score: <strong>${this.score}</strong>
            </p>
          </div>
          <div class="dermal-letter-card">
            <div class="dermal-letter-badge">N</div>
            <div class="dermal-letter-info">
              <div class="dermal-letter-title">Letter "N" Unlocked!</div>
              <div class="dermal-letter-desc">Saved to your Treehouse Letter Badges in the top HUD &amp; Journal (J) for the Escape Boat code.</div>
            </div>
          </div>
        </div>

        <div class="dermal-compare-wrap">
          <h3 class="dermal-section-header sub-h">MALASSEZIA VS. DERMATOPHYTES</h3>
          <table class="dermal-compare-table">
            <thead>
              <tr>
                <th>Feature</th>
                <th class="col-mal">Malassezia (Tinea Versicolor)</th>
                <th class="col-derm">Dermatophytes (Dermatophytosis)</th>
              </tr>
            </thead>
            <tbody>
              ${COMPARISON_ROWS.map(
                (row) => `
                <tr>
                  <td class="dim-cell">
                    <div>${row.dimension}</div>
                    ${this.showThai ? `<div class="th-cell">${row.dimensionTh}</div>` : ''}
                  </td>
                  <td>
                    <div>${row.malassezia}</div>
                    ${this.showThai ? `<div class="th-cell">${row.malasseziaTh}</div>` : ''}
                  </td>
                  <td>
                    <div>${row.dermatophyte}</div>
                    ${this.showThai ? `<div class="th-cell">${row.dermatophyteTh}</div>` : ''}
                  </td>
                </tr>
              `
              ).join('')}
            </tbody>
          </table>
        </div>

        <div class="dermal-victory-actions">
          <button type="button" class="dermal-start-btn" id="dermal-play-again">PLAY AGAIN</button>
          <button type="button" class="dermal-return-btn" id="dermal-return-treehouse">RETURN TO TREEHOUSE</button>
        </div>
      </div>
    `;
  }

  private renderDefeatOverlayHtml(): string {
    return `
      <div class="dermal-overlay-card defeat">
        <h2 class="dermal-section-header defeat-h">SKIN BARRIER BREACHED</h2>
        <p class="dermal-overview">
          Microbial surges overwhelmed the epidermis before the 65-second homeostasis window completed. Use [1] Sebum Balance in Wave 1 and [2] Immune Cells in Wave 2!
        </p>
        <div class="dermal-victory-actions">
          <button type="button" class="dermal-start-btn" id="dermal-play-again">PLAY AGAIN</button>
          <button type="button" class="dermal-return-btn" id="dermal-return-treehouse">RETURN TO TREEHOUSE</button>
        </div>
      </div>
    `;
  }

  private renderTouchControlsHtml(): string {
    return `
      <div class="dermal-touch-controls">
        <div class="dermal-dpad">
          <button type="button" class="dermal-dpad-btn up" data-dir="up" aria-label="Up">&#9650;</button>
          <button type="button" class="dermal-dpad-btn left" data-dir="left" aria-label="Left">&#9664;</button>
          <button type="button" class="dermal-dpad-btn right" data-dir="right" aria-label="Right">&#9654;</button>
          <button type="button" class="dermal-dpad-btn down" data-dir="down" aria-label="Down">&#9660;</button>
        </div>
        <button type="button" class="dermal-touch-fire" id="dermal-touch-fire">BIO-PULSE</button>
      </div>
    `;
  }

  private updateReticleFromPointer(clientX: number, clientY: number): { lx: number; ly: number } | null {
    if (!this.canvas) return null;
    let rect = this.cachedRect;
    if (!rect || rect.width <= 0 || rect.height <= 0) {
      rect = this.canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      this.cachedRect = rect;
    }
    const rawX = ((clientX - rect.left) / rect.width) * LOGICAL_W;
    const rawY = ((clientY - rect.top) / rect.height) * LOGICAL_H;
    const lx = Math.max(12, Math.min(LOGICAL_W - 12, rawX));
    const ly = Math.max(12, Math.min(LOGICAL_H - 12, rawY));
    this.player.x = lx;
    this.player.y = ly;
    return { lx, ly };
  }

  private bindModalEvents(): void {
    if (!this.container) return;

    this.container.querySelector('#dermal-btn-exit')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.cb.onClose();
    });
    this.container.querySelector('#dermal-btn-sound')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.isMuted = this.cb.onToggleMute();
      const btn = e.currentTarget as HTMLElement;
      btn.textContent = this.isMuted ? 'SOUND OFF' : 'SOUND ON';
    });
    this.container.querySelector('#dermal-btn-th')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.showThai = !this.showThai;
      this.rerender();
    });
    this.container.querySelector('#dermal-btn-guide')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.guideOpen = !this.guideOpen;
      this.rerender();
    });
    this.container.querySelector('#dermal-intro-guide-btn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.guideOpen = true;
      this.rerender();
    });
    this.container.querySelector('#dermal-guide-close')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.guideOpen = false;
      this.rerender();
    });

    this.container.querySelector('#dermal-start-btn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.startMatch();
    });
    this.container.querySelector('#dermal-play-again')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.startMatch();
    });
    this.container.querySelector('#dermal-return-treehouse')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.cb.onClose();
    });

    this.btnSebumEl?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.activateSebumBalance();
    });
    this.btnImmuneEl?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.activateImmuneCells();
    });

    // Cute pixel crosshair tracks mouse / touch pointer smoothly on the canvas
    this.canvas?.addEventListener('pointermove', (e) => {
      if (this.screen !== 'playing' || this.guideOpen) return;
      this.updateReticleFromPointer(e.clientX, e.clientY);
    });

    // Canvas left-click / tap moves pixel crosshair & fires cyan Bio-Pulse / scans bio-cards
    this.canvas?.addEventListener('pointerdown', (e) => {
      if (this.screen !== 'playing' || this.guideOpen) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      e.stopPropagation();
      const pos = this.updateReticleFromPointer(e.clientX, e.clientY);
      if (pos) {
        this.fireBioPulse(pos.lx, pos.ly);
      }
    });

    // Touch D-pad bindings (nudges crosshair)
    this.container.querySelectorAll('.dermal-dpad-btn').forEach((btn) => {
      const dir = (btn as HTMLElement).dataset.dir;
      const setDir = (on: boolean) => {
        if (dir === 'up') this.touchMove.y = on ? -1 : 0;
        if (dir === 'down') this.touchMove.y = on ? 1 : 0;
        if (dir === 'left') this.touchMove.x = on ? -1 : 0;
        if (dir === 'right') this.touchMove.x = on ? 1 : 0;
      };
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        setDir(true);
      });
      const clear = (e: Event) => {
        e.stopPropagation();
        setDir(false);
      };
      btn.addEventListener('pointerup', clear);
      btn.addEventListener('pointercancel', clear);
      btn.addEventListener('pointerleave', clear);
    });

    this.container.querySelector('#dermal-touch-fire')?.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.fireBioPulse(this.player.x, this.player.y);
    });
  }
}
