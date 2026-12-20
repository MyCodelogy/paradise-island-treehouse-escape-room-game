import { SfxName } from '../audio/SoundManager';
import {
  STATION1_ROUNDS,
  STATION2_CASES,
  STATION3_SLOTS,
  STATION3_TILES,
  SUMMARY_ROWS,
  Station1BadgeKind,
  Station3Slot,
  SummaryColumnKey,
} from '../data/room3SubcutaneousData';
import { renderRoom3SpecimenCanvas } from './Room3SpecimenCanvas';

export type Room3StationMode = 'arcade' | 'bench';
export type Room3Station = 1 | 2 | 3 | 'complete';
export type Room3Difficulty = 'beginner' | 'expert';

export interface Room3ModalCallbacks {
  onClose(): void;
  onToggleMute(): boolean;
  onPlaySfx(name: SfxName, rate?: number): void;
  onStationAComplete(bonusScore: number): void;
  onStationBComplete(bonusScore: number): void;
}

interface FloatingTargetState {
  id: string;
  idx: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  bobPhase: number;
  bobSpeed: number;
}

interface ActiveLaserShot {
  fromLeftX: number;
  fromLeftY: number;
  fromRightX: number;
  fromRightY: number;
  toX: number;
  toY: number;
  kind: 'hit' | 'miss' | 'sky';
  age: number;
  duration: number;
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderTargetBadgeSvg(kind: Station1BadgeKind): string {
  switch (kind) {
    case 'hyaline':
      return `<svg class="r3-target-badge-svg" viewBox="0 0 32 32" aria-hidden="true">
        <rect x="2" y="2" width="28" height="28" rx="7" fill="#e6f7ff" stroke="#181C32" stroke-width="2.4"/>
        <path d="M16 6 C19.5 12 22 15.5 22 19 A6 6 0 1 1 10 19 C10 15.5 12.5 12 16 6 Z" fill="#ffffff" stroke="#1f7fb8" stroke-width="2.4"/>
        <line x1="12" y1="19" x2="20" y2="19" stroke="#1f7fb8" stroke-width="2"/>
      </svg>`;
    case 'dematiaceous':
      return `<svg class="r3-target-badge-svg" viewBox="0 0 32 32" aria-hidden="true">
        <rect x="2" y="2" width="28" height="28" rx="7" fill="#f3e5d8" stroke="#181C32" stroke-width="2.4"/>
        <path d="M21 8 A9 9 0 1 0 21 24 A6.5 6.5 0 1 1 21 8 Z" fill="#5c3317" stroke="#181C32" stroke-width="1.8"/>
      </svg>`;
    case 'verrucous':
      return `<svg class="r3-target-badge-svg" viewBox="0 0 32 32" aria-hidden="true">
        <rect x="2" y="2" width="28" height="28" rx="7" fill="#fdece1" stroke="#181C32" stroke-width="2.4"/>
        <path d="M7 22 L9 13 L13.5 16 L16 10 L18.5 16 L23 13 L25 22 Z" fill="#B85D28" stroke="#181C32" stroke-width="2" stroke-linejoin="round"/>
      </svg>`;
    case 'grains':
      return `<svg class="r3-target-badge-svg" viewBox="0 0 32 32" aria-hidden="true">
        <rect x="2" y="2" width="28" height="28" rx="7" fill="#fff6d6" stroke="#181C32" stroke-width="2.4"/>
        <circle cx="16" cy="11.5" r="3.6" fill="#d99616" stroke="#181C32" stroke-width="1.8"/>
        <circle cx="11.2" cy="20" r="3.6" fill="#d99616" stroke="#181C32" stroke-width="1.8"/>
        <circle cx="20.8" cy="20" r="3.6" fill="#d99616" stroke="#181C32" stroke-width="1.8"/>
      </svg>`;
    case 'lymphatic':
      return `<svg class="r3-target-badge-svg" viewBox="0 0 32 32" aria-hidden="true">
        <rect x="2" y="2" width="28" height="28" rx="7" fill="#ffe6ec" stroke="#181C32" stroke-width="2.4"/>
        <line x1="9" y1="23" x2="23" y2="9" stroke="#b5284c" stroke-width="2.6" stroke-linecap="round"/>
        <circle cx="10" cy="22" r="3.2" fill="#e64970" stroke="#181C32" stroke-width="1.7"/>
        <circle cx="16" cy="16" r="3.2" fill="#e64970" stroke="#181C32" stroke-width="1.7"/>
        <circle cx="22" cy="10" r="3.2" fill="#e64970" stroke="#181C32" stroke-width="1.7"/>
      </svg>`;
    case 'fungal':
      return `<svg class="r3-target-badge-svg" viewBox="0 0 32 32" aria-hidden="true">
        <rect x="2" y="2" width="28" height="28" rx="7" fill="#e6fae2" stroke="#181C32" stroke-width="2.4"/>
        <path d="M8 17 A8 8 0 0 1 24 17 Z" fill="#27A822" stroke="#181C32" stroke-width="2"/>
        <rect x="13" y="17" width="6" height="7" rx="2" fill="#FFFDF8" stroke="#181C32" stroke-width="2"/>
      </svg>`;
    case 'bacteria':
    default:
      return `<svg class="r3-target-badge-svg" viewBox="0 0 32 32" aria-hidden="true">
        <rect x="2" y="2" width="28" height="28" rx="7" fill="#ece9fb" stroke="#181C32" stroke-width="2.4"/>
        <rect x="7" y="12.5" width="18" height="7" rx="3.5" transform="rotate(-24 16 16)" fill="#5e54a8" stroke="#181C32" stroke-width="2"/>
      </svg>`;
  }
}



export class Room3SubcutaneousModal {
  private cb: Room3ModalCallbacks;
  private mountRoot: HTMLElement | null = null;
  private overlayEl: HTMLElement | null = null;

  private activeMode: Room3StationMode = 'arcade';
  private station: Room3Station = 1;
  private difficulty: Room3Difficulty = 'beginner';
  private showThai = false;
  private isMuted = false;
  private letterAlreadyEarned = false;
  private stationACompleted = false;
  private stationBCompleted = false;
  private stationAAwarded = false;
  private stationBAwarded = false;

  // Preloaded Image objects & load status so switching across Cases 1-4 is instant and never shows broken icons
  private preloadedSpecimens = new Map<string, HTMLImageElement>();
  private specimenLoadState = new Map<string, 'loading' | 'loaded' | 'error'>();

  // Lightbox for 1x full-size watercolor inspection
  private lightboxImg: { src: string; caption: string; caseId: string } | null = null;

  // Station 1: MycoStrike Arcade Feature Snap state
  private s1RoundIdx = 0;
  private s1SolvedRounds = new Set<number>();
  private s1ClueShown = new Set<number>();
  private s1Streak = 0;
  private s1Feedback = '';
  private s1FeedbackKind: 'ok' | 'err' | '' = '';
  private s1WrongId: string | null = null;

  // Station 1 live arcade shooter runtime
  private s1Targets: FloatingTargetState[] = [];
  private s1TargetsRoundIdx = -1;
  private s1CrosshairX = 320;
  private s1CrosshairY = 160;
  private s1CrosshairInited = false;
  private s1Lasers: ActiveLaserShot[] = [];
  private s1KeysDown = new Set<string>();
  private s1RafId: number | null = null;
  private s1LastTs = 0;
  private s1Elapsed = 0;
  private s1TurretRecoil = 0;
  private s1CompletionTimeout: number | null = null;
  private s1ArenaEl: HTMLElement | null = null;
  private s1LaserSvgEl: SVGSVGElement | null = null;
  private s1SightLeftEl: SVGLineElement | null = null;
  private s1SightRightEl: SVGLineElement | null = null;
  private s1ShotsGroupEl: SVGGElement | null = null;
  private s1ShotsRenderedNonEmpty = false;
  private s1CrosshairEl: HTMLElement | null = null;
  private s1LeftBarrelEl: HTMLElement | null = null;
  private s1RightBarrelEl: HTMLElement | null = null;
  private s1TargetEls = new Map<string, HTMLButtonElement>();
  private s1ArenaRect = { left: 0, top: 0, width: 800, height: 340 };
  private s1ResizeObserver: ResizeObserver | null = null;
  private s1WindowResizeHandler: (() => void) | null = null;

  // Station 2: Rapid Case & Culture Spotter state
  private s2CaseIdx = 0;
  private s2MobilePage: 0 | 1 | 2 = 0;
  private s2SolvedCases = new Set<number>();
  private s2ClueShown = new Set<number>();
  private s2Feedback = '';
  private s2FeedbackKind: 'ok' | 'err' | '' = '';
  private s2WrongId: string | null = null;

  // Station 3: Drag-and-Drop Summary Table / Mind Map state
  private s3Placed: Record<string, string> = {}; // slotId -> tileId
  private s3MobileRowIdx = 0;
  private s3SelectedTileId: string | null = null;
  private s3DraggingTileId: string | null = null;
  private s3ClueShown = false;
  private s3Feedback = '';
  private s3FeedbackKind: 'ok' | 'err' | '' = '';
  private s3WrongSlotId: string | null = null;

  constructor(cb: Room3ModalCallbacks) {
    this.cb = cb;
    this.preloadStation2Specimens();
  }

  public isStationACompleted(): boolean {
    return this.stationACompleted;
  }

  public isStationBCompleted(): boolean {
    return this.stationBCompleted;
  }

  public isCompleted(): boolean {
    return this.stationACompleted && this.stationBCompleted;
  }

  public getActiveMode(): Room3StationMode {
    return this.activeMode;
  }

  private resetStationAState(): void {
    this.stopStation1Loop();
    this.clearCompletionTimeout();
    this.s1RoundIdx = 0;
    this.s1SolvedRounds.clear();
    this.s1ClueShown.clear();
    this.s1Streak = 0;
    this.s1Feedback = '';
    this.s1FeedbackKind = '';
    this.s1WrongId = null;
    this.s1Targets = [];
    this.s1TargetsRoundIdx = -1;
    this.s1Lasers = [];
    this.s1KeysDown.clear();
    this.s1CrosshairInited = false;
    this.s1TurretRecoil = 0;
  }

  private resetStationBState(): void {
    this.lightboxImg = null;
    this.s2CaseIdx = 0;
    this.s2MobilePage = 0;
    this.s2SolvedCases.clear();
    this.s2ClueShown.clear();
    this.s2Feedback = '';
    this.s2FeedbackKind = '';
    this.s2WrongId = null;

    this.s3Placed = {};
    this.s3MobileRowIdx = 0;
    this.s3SelectedTileId = null;
    this.s3DraggingTileId = null;
    this.s3ClueShown = false;
    this.s3Feedback = '';
    this.s3FeedbackKind = '';
    this.s3WrongSlotId = null;
  }

  public resetProgress(): void {
    this.resetStationAState();
    this.resetStationBState();
    this.activeMode = 'arcade';
    this.station = 1;
    this.stationACompleted = false;
    this.stationBCompleted = false;
    this.stationAAwarded = false;
    this.stationBAwarded = false;
    this.letterAlreadyEarned = false;
  }

  private preloadStation2Specimens(): void {
    for (const c of STATION2_CASES) {
      if (!c.imagePath) {
        this.specimenLoadState.set(c.id, 'error');
        continue;
      }
      if (this.preloadedSpecimens.has(c.imagePath)) continue;
      this.specimenLoadState.set(c.id, 'loading');
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        const ok = img.naturalWidth > 0;
        this.specimenLoadState.set(c.id, ok ? 'loaded' : 'error');
        this.syncSpecimenVisualsForCase(c.id);
      };
      img.onerror = () => {
        this.specimenLoadState.set(c.id, 'error');
        this.syncSpecimenVisualsForCase(c.id);
      };
      img.src = c.imagePath;
      if (img.complete && img.naturalWidth > 0) {
        this.specimenLoadState.set(c.id, 'loaded');
      }
      this.preloadedSpecimens.set(c.imagePath, img);
    }
  }

  public open(
    mountRoot: HTMLElement,
    isMuted: boolean,
    letterAlreadyEarned: boolean,
    mode: Room3StationMode = 'arcade'
  ): void {
    this.mountRoot = mountRoot;
    this.isMuted = isMuted;
    this.letterAlreadyEarned = letterAlreadyEarned;
    this.activeMode = mode;
    if (mode === 'arcade') {
      this.station = this.stationACompleted ? 'complete' : 1;
    } else {
      this.preloadStation2Specimens();
      if (this.stationBCompleted) {
        this.station = 'complete';
      } else {
        this.station = this.isStation2Done() && !this.isStation3Done() ? 3 : 2;
      }
    }
    this.render();
  }

  public close(): void {
    this.stopStation1Loop();
    this.clearCompletionTimeout();
    this.s1KeysDown.clear();
    this.s1Lasers = [];
    this.lightboxImg = null;
    if (this.overlayEl && this.overlayEl.parentElement) {
      this.overlayEl.parentElement.removeChild(this.overlayEl);
    }
    this.overlayEl = null;
    this.mountRoot = null;
  }

  private clearCompletionTimeout(): void {
    if (this.s1CompletionTimeout !== null) {
      window.clearTimeout(this.s1CompletionTimeout);
      this.s1CompletionTimeout = null;
    }
  }

  public handleKeyDown(e: KeyboardEvent): void {
    if (e.code === 'Escape') {
      e.preventDefault();
      if (this.lightboxImg) {
        this.lightboxImg = null;
        this.render();
        return;
      }
      this.cb.onClose();
      return;
    }

    if (this.activeMode === 'arcade' && this.station === 1 && !this.lightboxImg) {
      // Arrow / WASD crosshair steering
      if (
        e.code === 'ArrowUp' ||
        e.code === 'ArrowDown' ||
        e.code === 'ArrowLeft' ||
        e.code === 'ArrowRight' ||
        e.code === 'KeyW' ||
        e.code === 'KeyA' ||
        e.code === 'KeyS' ||
        e.code === 'KeyD'
      ) {
        e.preventDefault();
        this.s1KeysDown.add(e.code);
        return;
      }

      // Spacebar fires twin pipe lasers at crosshair
      if (e.code === 'Space') {
        e.preventDefault();
        if (!e.repeat) {
          this.fireStation1Laser(this.s1CrosshairX, this.s1CrosshairY);
        }
        return;
      }

      // Quick keyboard shortcuts (1-5) lock crosshair onto target & fire twin lasers
      const idxMap: Record<string, number> = {
        Digit1: 0,
        Digit2: 1,
        Digit3: 2,
        Digit4: 3,
        Digit5: 4,
      };
      const idx = idxMap[e.code];
      if (idx !== undefined && !e.repeat) {
        const round = STATION1_ROUNDS[this.s1RoundIdx];
        const target = this.s1Targets[idx];
        if (round && round.options[idx]) {
          e.preventDefault();
          if (target) {
            const cx = target.x + target.w * 0.5;
            const cy = target.y + target.h * 0.5;
            this.s1CrosshairX = cx;
            this.s1CrosshairY = cy;
            this.fireStation1Laser(cx, cy, target.id);
          } else {
            this.handleStation1Pick(round.options[idx].id);
          }
        }
      }
    }
  }

  public handleKeyUp(e: KeyboardEvent): void {
    this.s1KeysDown.delete(e.code);
  }

  public completeStationAForTest(): void {
    this.clearCompletionTimeout();
    for (let i = 0; i < STATION1_ROUNDS.length; i++) this.s1SolvedRounds.add(i);
    this.triggerStationACompletion();
    if (this.mountRoot && this.activeMode === 'arcade') {
      this.render();
    }
  }

  public completeStationBForTest(): void {
    for (let i = 0; i < STATION2_CASES.length; i++) this.s2SolvedCases.add(i);
    for (const slot of STATION3_SLOTS) {
      this.s3Placed[slot.id] = slot.answerTileId;
    }
    this.triggerStationBCompletion();
    if (this.mountRoot && this.activeMode === 'bench') {
      this.render();
    }
  }

  public completeAllForTest(): void {
    this.completeStationAForTest();
    this.completeStationBForTest();
  }

  private isStation1Done(): boolean {
    return this.s1SolvedRounds.size >= STATION1_ROUNDS.length;
  }

  private isStation2Done(): boolean {
    return this.s2SolvedCases.size >= STATION2_CASES.length;
  }

  private isStation3Done(): boolean {
    return STATION3_SLOTS.every((s) => this.s3Placed[s.id] === s.answerTileId);
  }

  private triggerStationACompletion(): void {
    this.stopStation1Loop();
    this.stationACompleted = true;
    if (this.activeMode === 'arcade') {
      this.station = 'complete';
    }
    if (!this.stationAAwarded) {
      this.stationAAwarded = true;
      this.cb.onPlaySfx('lab_victory', 1.0);
      this.cb.onStationAComplete(225);
    } else {
      this.cb.onPlaySfx('chime', 1.05);
    }
  }

  private triggerStationBCompletion(): void {
    this.stationBCompleted = true;
    if (this.activeMode === 'bench') {
      this.station = 'complete';
    }
    if (!this.stationBAwarded) {
      this.stationBAwarded = true;
      this.cb.onPlaySfx('lab_victory', 1.0);
      this.cb.onStationBComplete(225);
    } else {
      this.cb.onPlaySfx('chime', 1.05);
    }
  }

  private checkStationCompletion(): void {
    if (this.activeMode === 'arcade' && this.isStation1Done()) {
      this.triggerStationACompletion();
    } else if (this.activeMode === 'bench' && this.isStation2Done() && this.isStation3Done()) {
      this.triggerStationBCompletion();
    }
  }

  private handleStation1Pick(optionId: string, deferRender = false): 'hit' | 'miss' | 'ignored' {
    const round = STATION1_ROUNDS[this.s1RoundIdx];
    if (!round || this.s1SolvedRounds.has(this.s1RoundIdx)) return 'ignored';

    if (optionId === round.correctId) {
      this.s1SolvedRounds.add(this.s1RoundIdx);
      this.s1Streak += 1;
      this.s1WrongId = null;
      this.s1FeedbackKind = 'ok';
      this.s1Feedback = this.showThai
        ? `${round.explanation} (${round.explanationTh})`
        : round.explanation;
      this.cb.onPlaySfx('fungus_hit', 1.0 + Math.min(0.28, this.s1Streak * 0.04));

      if (deferRender) {
        this.syncStation1HudDom();
        if (this.isStation1Done()) {
          this.clearCompletionTimeout();
          this.s1CompletionTimeout = window.setTimeout(() => {
            this.s1CompletionTimeout = null;
            this.checkStationCompletion();
            if (this.mountRoot) this.render();
          }, 560);
        }
      } else {
        this.checkStationCompletion();
        this.render();
      }
      return 'hit';
    } else {
      this.s1Streak = 0;
      this.s1WrongId = optionId;
      this.s1FeedbackKind = 'err';
      this.s1Feedback = this.showThai
        ? 'Miss! Check the diagnostic feature and blast the matching target! (ยังไม่ตรง ลองดูลักษณะเด่นแล้วเล็งยิงอีกครั้ง)'
        : 'Miss! Check the diagnostic feature and blast the matching floating target!';
      this.cb.onPlaySfx('wrong_choice', 0.95);
      if (deferRender) {
        this.syncStation1HudDom();
      } else {
        this.render();
      }
      return 'miss';
    }
  }

  private handleStation2Pick(optionId: string): void {
    const c = STATION2_CASES[this.s2CaseIdx];
    if (!c || this.s2SolvedCases.has(this.s2CaseIdx)) return;

    if (optionId === c.correctOptionId) {
      this.s2SolvedCases.add(this.s2CaseIdx);
      this.s2WrongId = null;
      this.s2FeedbackKind = 'ok';
      this.s2Feedback = this.showThai
        ? `${c.explanation} (${c.explanationTh})`
        : c.explanation;
      if (window.innerWidth < 768) {
        this.s2MobilePage = 2;
      }
      this.cb.onPlaySfx('chime', 1.08);
      this.checkStationCompletion();
    } else {
      this.s2WrongId = optionId;
      this.s2FeedbackKind = 'err';
      this.s2Feedback = this.showThai
        ? 'Review the clinical history, specimen morphology, and culture note, then try again! (ลองทบทวนประวัติ ภาพจุลทรรศน์ และโคโลนีอีกครั้ง)'
        : 'Review the clinical history, specimen morphology, and culture note, then try again!';
      this.cb.onPlaySfx('wrong_choice', 0.95);
    }
    this.render();
  }

  private attemptPlaceTile(slotId: string, tileId: string): void {
    const slot = STATION3_SLOTS.find((s) => s.id === slotId);
    if (!slot || this.s3Placed[slotId]) return;

    if (slot.answerTileId === tileId) {
      this.s3Placed[slotId] = tileId;
      this.s3SelectedTileId = null;
      this.s3DraggingTileId = null;
      this.s3WrongSlotId = null;
      this.s3ClueShown = false;
      this.s3FeedbackKind = 'ok';
      this.s3Feedback = this.showThai
        ? 'Locked in! Great diagnostic match. (วางถูกต้อง! จับคู่ข้อมูลสำเร็จ)'
        : 'Locked in! Great diagnostic match.';
      this.cb.onPlaySfx('sticker', 1.05);
      this.checkStationCompletion();
    } else {
      this.s3WrongSlotId = slotId;
      this.s3FeedbackKind = 'err';
      this.s3Feedback = this.showThai
        ? 'That tile belongs to a different disease or column — try another slot! (แผ่นข้อมูลนี้ยังไม่ตรงกับโรคหรือคอลัมน์นี้)'
        : 'That tile belongs to a different disease or column — try another slot!';
      this.cb.onPlaySfx('wrong_choice', 0.92);
    }
    this.render();
  }

  private getSlotForCell(rowId: string, col: SummaryColumnKey): Station3Slot | undefined {
    return STATION3_SLOTS.find((s) => s.rowId === rowId && s.col === col);
  }

  private renderRoom3StatusStrip(): string {
    const aDone = this.stationACompleted;
    const bDone = this.stationBCompleted;
    return `
      <div class="r3-status-strip" aria-label="Room 3 Station Switcher">
        <button type="button" class="r3-status-pill ${aDone ? 'done' : this.activeMode === 'arcade' ? 'active' : ''}" id="r3-status-a" data-r3-mode="arcade">
          A: ARCADE ${aDone ? '✓' : '○'}
        </button>
        <button type="button" class="r3-status-pill ${bDone ? 'done' : this.activeMode === 'bench' ? 'active' : ''}" id="r3-status-b" data-r3-mode="bench">
          B: LAB BENCH ${bDone ? '✓' : '○'}
        </button>
      </div>
    `;
  }

  private render(): void {
    this.stopStation1Loop();
    if (!this.mountRoot) return;
    if (!this.overlayEl) {
      this.overlayEl = document.createElement('div');
      this.overlayEl.className = 'r3-overlay';
      this.mountRoot.appendChild(this.overlayEl);
    }

    const s2Done = this.isStation2Done();
    const s3Done = this.isStation3Done();
    const isArcade = this.activeMode === 'arcade';

    const headerBadge = isArcade ? 'ROOM 3 · STATION A' : 'ROOM 3 · STATION B';
    const headerTitle = isArcade
      ? 'MYCOSTRIKE — SUBCUTANEOUS FEATURE SHOOTER'
      : 'CASE SPOTTER & SUMMARY MAP';
    const dialogLabel = isArcade
      ? 'Station A: MycoStrike — Subcutaneous Feature Shooter'
      : 'Station B: Case Spotter & Summary Map';

    const navHtml = isArcade
      ? this.renderRoom3StatusStrip()
      : `
          <nav class="r3-tabs" aria-label="Station B Parts">
            <button type="button" class="r3-tab ${this.station === 2 ? 'active' : ''} ${s2Done ? 'done' : ''}" data-station="2">
              <span class="r3-lbl-full">PART 1: CASE SPOTTER</span>
              <span class="r3-lbl-short">PART 1</span>
              <span class="r3-tab-count">${this.s2SolvedCases.size}/${STATION2_CASES.length}</span>
            </button>
            <button type="button" class="r3-tab ${this.station === 3 ? 'active' : ''} ${s3Done ? 'done' : ''}" data-station="3">
              <span class="r3-lbl-full">PART 2: SUMMARY MAP</span>
              <span class="r3-lbl-short">PART 2</span>
              <span class="r3-tab-count">${Object.keys(this.s3Placed).length}/${STATION3_SLOTS.length}</span>
            </button>
          </nav>
          ${this.renderRoom3StatusStrip()}
        `;

    const mobilePartTabsHtml =
      !isArcade && this.station !== 'complete'
        ? `
          <nav class="r3-mobile-part-tabs" aria-label="Station B Parts">
            <button type="button" class="r3-mpart-tab ${this.station === 2 ? 'active' : ''} ${s2Done ? 'done' : ''}" data-station="2">
              <span>PART 1: CASES</span>
              <span class="r3-tab-count">${this.s2SolvedCases.size}/${STATION2_CASES.length}</span>
            </button>
            <button type="button" class="r3-mpart-tab ${this.station === 3 ? 'active' : ''} ${s3Done ? 'done' : ''}" data-station="3">
              <span>PART 2: SUMMARY MAP</span>
              <span class="r3-tab-count">${Object.keys(this.s3Placed).length}/${STATION3_SLOTS.length}</span>
            </button>
          </nav>
        `
        : '';

    this.overlayEl.innerHTML = `
      <div class="r3-shell ${isArcade ? 'r3-mode-arcade' : 'r3-mode-bench'}" role="dialog" aria-modal="true" aria-label="${escapeHtml(dialogLabel)}">
        <header class="r3-topbar">
          <div class="r3-title-block">
            <span class="r3-badge-pixel">${headerBadge}</span>
            <h2 class="r3-title">${headerTitle}</h2>
          </div>

          ${navHtml}

          <div class="r3-controls">
            <div class="r3-ctrl-toggles">
              <button type="button" class="r3-ctrl-btn ${this.difficulty === 'beginner' ? 'active-green' : 'active-brick'}" id="r3-diff-btn" title="Switch Beginner or Expert mode">
                ${this.difficulty === 'beginner' ? 'BEGINNER' : 'EXPERT'}
              </button>
              <button type="button" class="r3-ctrl-btn ${this.showThai ? 'active-green' : ''}" id="r3-th-btn">
                TH Hint / ไทย
              </button>
              <button type="button" class="r3-ctrl-btn ${this.isMuted ? '' : 'active-green'}" id="r3-sound-btn">
                <span class="r3-lbl-full">${this.isMuted ? 'SOUND OFF' : 'SOUND ON'}</span>
                <span class="r3-lbl-short">${this.isMuted ? 'MUTE' : 'SOUND'}</span>
              </button>
            </div>
            <button type="button" class="r3-ctrl-btn exit" id="r3-exit-btn">
              <span class="r3-lbl-full">EXIT (ESC)</span>
              <span class="r3-lbl-short">EXIT</span>
            </button>
          </div>
        </header>

        <main class="r3-body">
          ${mobilePartTabsHtml}
          ${this.renderStationBody()}
        </main>

        <footer class="r3-brick-footer" aria-hidden="true"></footer>

        ${this.lightboxImg ? this.renderLightbox() : ''}
      </div>
    `;

    this.bindEvents();
    if (this.activeMode === 'arcade' && this.station === 1 && !this.lightboxImg) {
      this.initStation1Arena();
      this.startStation1Loop();
    }
  }

  private renderLightbox(): string {
    if (!this.lightboxImg) return '';
    const loadState = this.specimenLoadState.get(this.lightboxImg.caseId) ?? 'loading';
    const showImgNow = loadState === 'loaded';
    const imgHtml =
      loadState !== 'error' && this.lightboxImg.src
        ? `<img
              src="${escapeHtml(this.lightboxImg.src)}"
              alt="${escapeHtml(this.lightboxImg.caption)}"
              class="r3-lightbox-img"
              data-lightbox-img="${escapeHtml(this.lightboxImg.caseId)}"
              decoding="sync"
              style="opacity:${showImgNow ? '1' : '0'}"
            />`
        : '';
    return `
      <div class="r3-lightbox" id="r3-lightbox" role="dialog" aria-label="1x Full-Size Specimen Inspection">
        <div class="r3-lightbox-card">
          <div class="r3-lightbox-bar">
            <span class="r3-lightbox-title">${escapeHtml(this.lightboxImg.caption)}</span>
            <button type="button" class="r3-ctrl-btn exit" id="r3-lightbox-close">CLOSE (ESC)</button>
          </div>
          <div class="r3-lightbox-stage">
            <canvas
              class="r3-lightbox-canvas"
              data-lightbox-canvas="${escapeHtml(this.lightboxImg.caseId)}"
              aria-label="${escapeHtml(this.lightboxImg.caption)}"
              style="display:${showImgNow ? 'none' : 'block'}"
            ></canvas>
            ${imgHtml}
          </div>
        </div>
      </div>
    `;
  }

  private renderStationBody(): string {
    if (this.station === 'complete') return this.renderComplete();
    if (this.activeMode === 'arcade') return this.renderStation1();
    if (this.station === 3) return this.renderStation3();
    return this.renderStation2();
  }

  private renderStation1(): string {
    const round = STATION1_ROUNDS[this.s1RoundIdx];
    const solved = this.s1SolvedRounds.has(this.s1RoundIdx);
    const clueOpen = this.difficulty === 'beginner' && this.s1ClueShown.has(this.s1RoundIdx);
    const allS1Done = this.isStation1Done();

    const roundPips = STATION1_ROUNDS.map((_r, i) => {
      const isDone = this.s1SolvedRounds.has(i);
      const isCur = i === this.s1RoundIdx;
      return `<button type="button" class="r3-round-pip ${isCur ? 'cur' : ''} ${isDone ? 'done' : ''}" data-s1-round="${i}">R${i + 1}${isDone ? ' ✓' : ''}</button>`;
    }).join('');

    const targetsHtml = round.options
      .map((opt, idx) => {
        const isCorrect = solved && opt.id === round.correctId;
        const isWrong = this.s1WrongId === opt.id;
        const isDimmed = solved && opt.id !== round.correctId;
        return `
          <button
            type="button"
            class="r3-float-target ${isCorrect ? 'correct' : ''} ${isWrong ? 'wrong' : ''} ${isDimmed ? 'dimmed' : ''}"
            data-s1-opt="${escapeHtml(opt.id)}"
            data-s1-idx="${idx}"
            ${solved ? 'disabled' : ''}
          >
            <span class="r3-target-key">${isCorrect ? '✓' : idx + 1}</span>
            <span class="r3-target-badge">${renderTargetBadgeSvg(opt.badge)}</span>
            <span class="r3-target-copy">
              <span class="r3-target-label">${escapeHtml(opt.label)}</span>
              ${opt.sublabel ? `<span class="r3-target-sub">${escapeHtml(opt.sublabel)}</span>` : ''}
            </span>
          </button>
        `;
      })
      .join('');

    return `
      <section class="r3-station1">
        <div class="r3-s1-top">
          <div class="r3-round-pips" id="r3-s1-pips">${roundPips}</div>
          <div class="r3-s1-meta">
            <span class="r3-pill-pixel" id="r3-s1-streak">STREAK: ${this.s1Streak}</span>
            <span class="r3-pill-pixel green" id="r3-s1-snapped">SNAPPED: ${this.s1SolvedRounds.size}/${STATION1_ROUNDS.length}</span>
          </div>
        </div>

        <div class="r3-card r3-s1-prompt-card">
          <div class="r3-card-kicker">STATION A · MYCOSTRIKE FEATURE SHOOTER (ROUND ${this.s1RoundIdx + 1} OF ${STATION1_ROUNDS.length})</div>
          <div class="r3-s1-prompt-row">
            <div class="r3-s1-prompt-copy">
              <p class="r3-prompt-text">${escapeHtml(round.prompt)}</p>
              ${this.showThai ? `<p class="r3-th-text" lang="th">${escapeHtml(round.promptTh)}</p>` : ''}
            </div>
            <div class="r3-clue-row r3-s1-clue-actions">
              ${
                this.difficulty === 'beginner'
                  ? `<button type="button" class="r3-clue-btn" id="r3-s1-clue-btn">${clueOpen ? 'Hide Clue' : 'Show Clue'}</button>`
                  : `<span class="r3-expert-tag">EXPERT</span>`
              }
            </div>
          </div>
          ${
            clueOpen
              ? `<div class="r3-clue-box r3-s1-clue-drawer"><strong>Clue:</strong> ${escapeHtml(round.clue)}${
                  this.showThai ? ` <span class="r3-th-inline" lang="th">(${escapeHtml(round.clueTh)})</span>` : ''
                }</div>`
              : ''
          }
        </div>

        <div class="r3-arcade-arena" id="r3-s1-arena">
          <div class="r3-arena-clouds" aria-hidden="true">
            <div class="r3-arena-cloud c1"></div>
            <div class="r3-arena-cloud c2"></div>
            <div class="r3-arena-cloud c3"></div>
          </div>

          <div class="r3-targets-layer" id="r3-s1-targets">
            ${targetsHtml}
          </div>

          <div class="r3-pipe left" id="r3-pipe-left" aria-hidden="true">
            <div class="r3-turret-mount">
              <div class="r3-turret-barrel" id="r3-turret-left-barrel">
                <div class="r3-turret-tip"></div>
              </div>
            </div>
          </div>

          <div class="r3-pipe right" id="r3-pipe-right" aria-hidden="true">
            <div class="r3-turret-mount">
              <div class="r3-turret-barrel" id="r3-turret-right-barrel">
                <div class="r3-turret-tip"></div>
              </div>
            </div>
          </div>

          <svg class="r3-laser-svg" id="r3-s1-laser-svg" aria-hidden="true">
            <line id="r3-s1-sight-l" stroke="#181C32" stroke-opacity="0.18" stroke-width="2" stroke-dasharray="6 6" />
            <line id="r3-s1-sight-r" stroke="#181C32" stroke-opacity="0.18" stroke-width="2" stroke-dasharray="6 6" />
            <g id="r3-s1-shots"></g>
          </svg>

          <div class="r3-s1-crosshair" id="r3-s1-crosshair" aria-hidden="true">
            <div class="r3-crosshair-ring"></div>
            <div class="r3-crosshair-h"></div>
            <div class="r3-crosshair-v"></div>
            <div class="r3-crosshair-dot"></div>
          </div>

          <div class="r3-arena-floor" aria-hidden="true"></div>
        </div>

        <div class="r3-feedback-bar ${this.s1FeedbackKind}" id="r3-s1-feedback-bar">
          <div class="r3-feedback-msg" id="r3-s1-feedback-msg">
            ${
              this.s1Feedback
                ? escapeHtml(this.s1Feedback)
                : 'Click/tap a floating target (or aim with Arrows / WASD + Space) to fire twin pipe lasers!'
            }
          </div>
          <div class="r3-feedback-actions" id="r3-s1-feedback-actions">
            ${
              solved && this.s1RoundIdx < STATION1_ROUNDS.length - 1
                ? `<button type="button" class="r3-action-btn green" id="r3-s1-next">NEXT ROUND →</button>`
                : ''
            }
            ${
              allS1Done
                ? `<button type="button" class="r3-action-btn green" id="r3-s1-finish">VIEW RESULTS →</button>`
                : ''
            }
          </div>
        </div>
      </section>
    `;
  }

  private renderStation2(): string {
    const c = STATION2_CASES[this.s2CaseIdx];
    const solved = this.s2SolvedCases.has(this.s2CaseIdx);
    const clueOpen = this.difficulty === 'beginner' && this.s2ClueShown.has(this.s2CaseIdx);
    const allS2Done = this.isStation2Done();
    const th = this.showThai;

    // Strict zero-spoiler rule before answering: reveal diagnostic species/structures/callouts ONLY after solving
    const activeCaption = solved
      ? th
        ? c.imageCaptionTh
        : c.imageCaption
      : th
        ? c.unsolvedImageCaptionTh
        : c.unsolvedImageCaption;
    const activeMicroscopy = solved
      ? th
        ? c.solvedMicroscopyNoteTh
        : c.solvedMicroscopyNote
      : th
        ? c.microscopyNoteTh
        : c.microscopyNote;
    const activeCulture = solved
      ? th
        ? c.solvedCultureNoteTh
        : c.solvedCultureNote
      : th
        ? c.cultureNoteTh
        : c.cultureNote;
    const activeTitle = th ? c.titleTh : c.title;
    const activeSummary = th ? c.patientSummaryTh : c.patientSummary;
    const activeQuestion = th ? c.questionTh : c.question;
    const activeClue = th ? c.clueTh : c.clue;

    const feedbackKind = solved ? 'ok' : this.s2FeedbackKind;
    const feedbackMsg = solved
      ? th
        ? c.explanationTh
        : c.explanation
      : this.s2FeedbackKind === 'err'
        ? th
          ? 'ลองทบทวนประวัติ ภาพจุลทรรศน์ และโคโลนีอีกครั้ง'
          : 'Review the clinical clues, microscopy, and culture, then try again!'
        : th
          ? 'ตรวจภาพและข้อมูลเคส แล้วเลือกคำตอบที่ตรงกัน'
          : 'Inspect the specimen & clues, then pick the matching diagnosis.';

    const caseTabs = STATION2_CASES.map((item, i) => {
      const done = this.s2SolvedCases.has(i);
      const cur = i === this.s2CaseIdx;
      return `<button type="button" class="r3-case-tab ${cur ? 'cur' : ''} ${done ? 'done' : ''}" data-s2-case="${i}">CASE ${item.caseNumber}${done ? ' ✓' : ''}</button>`;
    }).join('');

    const loadState = this.specimenLoadState.get(c.id) ?? 'loading';
    const showImgNow = loadState === 'loaded';
    const specimenImgHtml =
      loadState !== 'error' && c.imagePath
        ? `<img
            src="${escapeHtml(c.imagePath)}"
            alt="${escapeHtml(activeCaption)}"
            class="r3-specimen-img"
            data-specimen-img="${escapeHtml(c.id)}"
            decoding="sync"
            loading="eager"
            style="opacity:${showImgNow ? '1' : '0'}"
          />`
        : '';

    const visualHtml = `
        <div
          class="r3-specimen-frame"
          id="r3-open-lightbox"
          data-img="${escapeHtml(c.imagePath)}"
          data-case-id="${escapeHtml(c.id)}"
          data-caption="${escapeHtml(activeCaption)}"
          title="Click to inspect at 1x full size"
        >
          <canvas
            class="r3-specimen-canvas"
            data-specimen-canvas="${escapeHtml(c.id)}"
            aria-label="${escapeHtml(activeCaption)}"
          ></canvas>
          ${specimenImgHtml}
          <span class="r3-zoom-chip">1X FULL VIEW</span>
        </div>
      `;

    // Teaching callout cards (e.g. Sporothrix thermal dimorphism, Scedosporium anamorph vs. teleomorph)
    // are revealed ONLY AFTER the player solves the case.
    const calloutHtml =
      solved && c.callout
        ? `
        <div class="r3-callout-card">
          <div class="r3-callout-title ${th ? 'is-th' : ''}" ${th ? 'lang="th"' : ''}>${escapeHtml(th ? c.callout.titleTh : c.callout.title)}</div>
          <ul class="r3-callout-list">
            ${c.callout.bullets
              .map(
                (b) => `
              <li ${th ? 'lang="th"' : ''}>
                <strong>${escapeHtml(b.head)}:</strong> ${escapeHtml(th ? b.detailTh : b.detail)}
              </li>
            `
              )
              .join('')}
          </ul>
        </div>
      `
        : '';

    const optionsHtml = c.options
      .map((opt) => {
        const isCorrect = solved && opt.id === c.correctOptionId;
        const isWrong = this.s2WrongId === opt.id;
        return `
          <button
            type="button"
            class="r3-case-opt ${isCorrect ? 'correct' : ''} ${isWrong ? 'wrong' : ''}"
            data-s2-opt="${escapeHtml(opt.id)}"
            ${solved ? 'disabled' : ''}
          >
            <span class="r3-case-opt-main">${escapeHtml(opt.label)}</span>
            <span class="r3-case-opt-sub">${escapeHtml(opt.sublabel)}</span>
          </button>
        `;
      })
      .join('');

    const stepLabels = th
      ? ['1/3 · ภาพและอาการ', '2/3 · เลือกคำตอบ', '3/3 · สรุป/เคสถัดไป']
      : ['1/3 · SPECIMEN', '2/3 · CHOICES', '3/3 · SUMMARY'];
    const isLastCase = this.s2CaseIdx >= STATION2_CASES.length - 1;
    const nextBtnLabel =
      this.s2MobilePage === 0
        ? 'Choices →'
        : this.s2MobilePage === 1
          ? solved
            ? 'Summary →'
            : 'Next →'
          : !isLastCase
            ? 'Next Case →'
            : 'Summary Map →';

    const mobileSummaryCardHtml = `
      <div class="r3-card r3-s2-mobile-summary-card">
        <div class="r3-card-kicker">${
          solved
            ? `CASE ${c.caseNumber} SOLVED · DIAGNOSTIC BREAKDOWN`
            : `CASE ${c.caseNumber} · DIAGNOSTIC SUMMARY`
        }</div>
        <h3 class="r3-case-title ${th ? 'is-th' : ''}" ${th ? 'lang="th"' : ''}>${escapeHtml(activeTitle)}</h3>
        ${
          solved
            ? `
              <div class="r3-feedback-bar ok r3-s2-mobile-solved-box">
                <div class="r3-feedback-msg" ${th ? 'lang="th"' : ''}>${escapeHtml(feedbackMsg)}</div>
              </div>
              ${calloutHtml}
              <div class="r3-s2-mobile-summary-actions">
                ${
                  !isLastCase
                    ? `<button type="button" class="r3-action-btn green" id="r3-s2-summary-next">NEXT CASE →</button>`
                    : ''
                }
                ${
                  allS2Done || isLastCase
                    ? `<button type="button" class="r3-action-btn green" id="r3-s2-summary-goto-s3">PART 2: SUMMARY MAP →</button>`
                    : ''
                }
              </div>
            `
            : `
              <div class="r3-s2-mobile-unsolved-box" ${th ? 'lang="th"' : ''}>
                ${
                  th
                    ? 'เลือกคำตอบในขั้นตอนที่ 2 (Choices) เพื่อปลดล็อกคำอธิบายและสรุปเชิงลึกของเคสนี้'
                    : 'Pick your diagnosis on Step 2 (Choices) to unlock the full diagnostic breakdown for this case.'
                }
              </div>
              <div class="r3-s2-mobile-summary-actions">
                <button type="button" class="r3-action-btn brick" id="r3-s2-goto-choices">← BACK TO CHOICES</button>
                ${
                  !isLastCase
                    ? `<button type="button" class="r3-action-btn green" id="r3-s2-summary-next">NEXT CASE →</button>`
                    : `<button type="button" class="r3-action-btn green" id="r3-s2-summary-goto-s3">PART 2: SUMMARY MAP →</button>`
                }
              </div>
            `
        }
      </div>
    `;

    return `
      <section class="r3-station2" data-s2-page="${this.s2MobilePage}">
        <div class="r3-s2-top">
          <div class="r3-case-tabs">${caseTabs}</div>
          <span class="r3-pill-pixel green">CASES SOLVED: ${this.s2SolvedCases.size}/${STATION2_CASES.length}</span>
        </div>

        <div class="r3-s2-grid">
          <div class="r3-card r3-s2-visual-col">
            <div class="r3-card-kicker">${escapeHtml(c.patientBadge)}</div>
            <h3 class="r3-case-title ${th ? 'is-th' : ''}" ${th ? 'lang="th"' : ''}>${escapeHtml(activeTitle)}</h3>
            ${visualHtml}
            <div class="r3-specimen-caption" ${th ? 'lang="th"' : ''}>${escapeHtml(activeCaption)}</div>
            ${calloutHtml}
          </div>

          <div class="r3-card r3-s2-detail-col">
            <div class="r3-s2-mobile-case-bar">
              <span class="r3-card-kicker">${escapeHtml(c.patientBadge)}</span>
              <span class="r3-s2-mobile-case-name" ${th ? 'lang="th"' : ''}>${escapeHtml(activeTitle)}</span>
            </div>

            <div class="r3-fact-block">
              <div class="r3-fact-label">CLINICAL PRESENTATION</div>
              <p class="r3-fact-text" ${th ? 'lang="th"' : ''}>${escapeHtml(activeSummary)}</p>
            </div>

            <div class="r3-fact-split">
              <div class="r3-fact-mini">
                <div class="r3-fact-label">MICROSCOPY / TISSUE</div>
                <p class="r3-fact-text" ${th ? 'lang="th"' : ''}>${escapeHtml(activeMicroscopy)}</p>
              </div>
              <div class="r3-fact-mini">
                <div class="r3-fact-label">CULTURE / MORPHOLOGY</div>
                <p class="r3-fact-text" ${th ? 'lang="th"' : ''}>${escapeHtml(activeCulture)}</p>
              </div>
            </div>

            <div class="r3-question-box">
              <div class="r3-question-text" ${th ? 'lang="th"' : ''}>${escapeHtml(activeQuestion)}</div>

              <div class="r3-clue-row">
                ${
                  this.difficulty === 'beginner'
                    ? `<button type="button" class="r3-clue-btn" id="r3-s2-clue-btn">${clueOpen ? 'Hide Clue' : 'Show Clue'}</button>`
                    : `<span class="r3-expert-tag">EXPERT MODE · NO CLUES</span>`
                }
                ${
                  clueOpen
                    ? `<div class="r3-clue-box" ${th ? 'lang="th"' : ''}><strong>${th ? 'คำใบ้:' : 'Clue:'}</strong> ${escapeHtml(activeClue)}</div>`
                    : ''
                }
              </div>

              <div class="r3-case-opts">
                ${optionsHtml}
              </div>
            </div>

            <div class="r3-feedback-bar ${feedbackKind}">
              <div class="r3-feedback-msg" ${th ? 'lang="th"' : ''}>
                ${escapeHtml(feedbackMsg)}
              </div>
              <div class="r3-feedback-actions">
                ${
                  solved && this.s2CaseIdx < STATION2_CASES.length - 1
                    ? `<button type="button" class="r3-action-btn green" id="r3-s2-next">NEXT CASE →</button>`
                    : ''
                }
                ${
                  allS2Done
                    ? `<button type="button" class="r3-action-btn green" id="r3-goto-s3">GO TO PART 2: SUMMARY MAP →</button>`
                    : ''
                }
              </div>
            </div>
          </div>

          ${mobileSummaryCardHtml}
        </div>

        <nav class="r3-mobile-pager r3-s2-pager" aria-label="Case step navigation">
          <button type="button" class="r3-pager-btn" id="r3-s2-page-prev" ${this.s2MobilePage === 0 ? 'disabled' : ''}>← Prev</button>
          <span class="r3-pager-status ${th ? 'is-th' : ''}" ${th ? 'lang="th"' : ''}>${escapeHtml(stepLabels[this.s2MobilePage])}</span>
          <button type="button" class="r3-pager-btn next" id="r3-s2-page-next">${nextBtnLabel}</button>
        </nav>
      </section>
    `;
  }

  private renderStation3(): string {
    const placedTileIds = new Set(Object.values(this.s3Placed));
    const remainingTiles = STATION3_TILES.filter((t) => !placedTileIds.has(t.id));
    const placedCount = Object.keys(this.s3Placed).length;
    const th = this.showThai;

    // Determine relevant clue for Beginner mode
    let clueSlot: Station3Slot | undefined;
    if (this.s3SelectedTileId) {
      clueSlot = STATION3_SLOTS.find((s) => s.answerTileId === this.s3SelectedTileId && !this.s3Placed[s.id]);
    }
    if (!clueSlot) {
      clueSlot = STATION3_SLOTS.find((s) => !this.s3Placed[s.id]);
    }

    const columns: Array<{ key: SummaryColumnKey; label: string; labelTh: string }> = [
      { key: 'causative', label: 'Causative Fungi / Group', labelTh: 'เชื้อก่อโรค' },
      { key: 'lesion', label: 'Lesion Appearance', labelTh: 'ลักษณะรอยโรค' },
      { key: 'diagnostic', label: 'Diagnostic Element', labelTh: 'ลักษณะจำเพาะ' },
      { key: 'lymphatic', label: 'Lymphatic Spread', labelTh: 'การลามตามท่อน้ำเหลือง' },
    ];

    const rowsHtml = SUMMARY_ROWS.map((row) => {
      const cellsHtml = columns
        .map((col) => {
          const slot = this.getSlotForCell(row.id, col.key);
          if (!slot) {
            const val = row[col.key];
            const valTh = row[`${col.key}Th` as keyof typeof row] as string;
            return `
              <td class="r3-map-cell fixed">
                <div class="r3-cell-text" ${th ? 'lang="th"' : ''}>${escapeHtml(th ? valTh : val)}</div>
              </td>
            `;
          }

          const placedId = this.s3Placed[slot.id];
          if (placedId) {
            const tile = STATION3_TILES.find((t) => t.id === placedId);
            return `
              <td class="r3-map-cell filled">
                <div class="r3-placed-chip" ${th ? 'lang="th"' : ''}>
                  ✓ ${escapeHtml(tile ? (th ? tile.labelTh : tile.label) : '')}
                </div>
              </td>
            `;
          }

          const isWrong = this.s3WrongSlotId === slot.id;
          const ready = Boolean(this.s3SelectedTileId);
          return `
            <td class="r3-map-cell">
              <button
                type="button"
                class="r3-drop-slot ${ready ? 'ready' : ''} ${isWrong ? 'wrong' : ''}"
                data-slot-id="${escapeHtml(slot.id)}"
              >
                ${ready ? 'TAP TO PLACE' : 'DROP / TAP TILE'}
              </button>
            </td>
          `;
        })
        .join('');

      return `
        <tr>
          <th class="r3-map-disease">
            <div class="r3-disease-name">${escapeHtml(row.disease)}</div>
            <div class="r3-disease-site" ${th ? 'lang="th"' : ''}>${escapeHtml(th ? row.commonSiteTh : row.commonSite)}</div>
          </th>
          ${cellsHtml}
        </tr>
      `;
    }).join('');

    // Mobile single-disease paged card (hidden on desktop >= 768px)
    const activeRow = SUMMARY_ROWS[this.s3MobileRowIdx] ?? SUMMARY_ROWS[0];
    const activeRowFieldsHtml = columns
      .map((col) => {
        const slot = this.getSlotForCell(activeRow.id, col.key);
        const colHeading = th ? col.labelTh : col.label;
        if (!slot) {
          const val = activeRow[col.key];
          const valTh = activeRow[`${col.key}Th` as keyof typeof activeRow] as string;
          return `
            <div class="r3-s3-mfield fixed">
              <div class="r3-s3-mfield-label" ${th ? 'lang="th"' : ''}>${escapeHtml(colHeading)}</div>
              <div class="r3-cell-text" ${th ? 'lang="th"' : ''}>${escapeHtml(th ? valTh : val)}</div>
            </div>
          `;
        }
        const placedId = this.s3Placed[slot.id];
        if (placedId) {
          const tile = STATION3_TILES.find((t) => t.id === placedId);
          return `
            <div class="r3-s3-mfield filled">
              <div class="r3-s3-mfield-label" ${th ? 'lang="th"' : ''}>${escapeHtml(colHeading)}</div>
              <div class="r3-placed-chip" ${th ? 'lang="th"' : ''}>
                ✓ ${escapeHtml(tile ? (th ? tile.labelTh : tile.label) : '')}
              </div>
            </div>
          `;
        }
        const isWrong = this.s3WrongSlotId === slot.id;
        const ready = Boolean(this.s3SelectedTileId);
        return `
          <div class="r3-s3-mfield open">
            <div class="r3-s3-mfield-label" ${th ? 'lang="th"' : ''}>${escapeHtml(colHeading)}</div>
            <button
              type="button"
              class="r3-drop-slot ${ready ? 'ready' : ''} ${isWrong ? 'wrong' : ''}"
              data-slot-id="${escapeHtml(slot.id)}"
            >
              ${ready ? 'TAP TO PLACE' : 'TAP TILE ABOVE'}
            </button>
          </div>
        `;
      })
      .join('');

    const tilesHtml = remainingTiles
      .map((tile) => {
        const selected = this.s3SelectedTileId === tile.id;
        return `
          <button
            type="button"
            class="r3-drag-tile ${selected ? 'selected' : ''}"
            draggable="true"
            data-tile-id="${escapeHtml(tile.id)}"
          >
            <span class="r3-tile-main" ${th ? 'lang="th"' : ''}>${escapeHtml(th ? tile.labelTh : tile.label)}</span>
          </button>
        `;
      })
      .join('');

    const s3FeedbackText =
      this.s3FeedbackKind === 'ok'
        ? th
          ? 'วางถูกต้อง! จับคู่ข้อมูลสำเร็จ'
          : 'Locked in! Great diagnostic match.'
        : this.s3FeedbackKind === 'err'
          ? th
            ? 'แผ่นข้อมูลนี้ยังไม่ตรงกับโรคหรือคอลัมน์นี้ — ลองช่องอื่น!'
            : 'That tile belongs to a different disease or column — try another slot!'
          : this.s3SelectedTileId
            ? th
              ? 'เลือกแผ่นข้อมูลแล้ว — แตะช่องเส้นประในตารางที่ตรงกัน'
              : 'Tile selected — now tap the matching dashed slot in the summary table!'
            : th
              ? 'ลากแผ่นข้อมูลวางในช่องเส้นประ หรือแตะเลือกแล้วแตะช่อง'
              : 'Drag any tile onto a dashed slot, or tap a tile first then tap a slot.';

    return `
      <section class="r3-station3">
        <div class="r3-s3-header-bar">
          <div class="r3-s3-title-wrap">
            <div class="r3-card-kicker">
              <span class="r3-lbl-full">PART 2 · SUBCUTANEOUS MYCOSES SUMMARY MIND MAP</span>
              <span class="r3-lbl-short">PART 2 · SUMMARY MAP</span>
            </div>
            <p class="r3-s3-sub" ${th ? 'lang="th"' : ''}>
              ${
                th
                  ? 'ลากวางหรือแตะเลือกแผ่นข้อมูล แล้วแตะช่องตารางที่ตรงกันให้ครบทั้ง 5 โรค'
                  : 'Drag-and-drop (or tap a tile, then tap its matching slot) to complete the 5-disease diagnostic summary table.'
              }
            </p>
          </div>
          <div class="r3-s3-right">
            <span class="r3-pill-pixel green">PLACED: ${placedCount}/${STATION3_SLOTS.length}</span>
            ${
              this.difficulty === 'beginner' && clueSlot
                ? `<button type="button" class="r3-clue-btn" id="r3-s3-clue-btn">${this.s3ClueShown ? 'Hide Clue' : 'Show Clue'}</button>`
                : this.difficulty === 'expert'
                  ? `<span class="r3-expert-tag">EXPERT MODE</span>`
                  : ''
            }
          </div>
        </div>

        ${
          this.difficulty === 'beginner' && this.s3ClueShown && clueSlot
            ? `<div class="r3-clue-box r3-s3-clue" ${th ? 'lang="th"' : ''}><strong>${th ? 'คำใบ้:' : 'Clue:'}</strong> ${escapeHtml(th ? clueSlot.clueTh : clueSlot.clue)}</div>`
            : ''
        }

        <div class="r3-card r3-tile-tray">
          <div class="r3-tray-label">
            <span class="r3-lbl-full">DIAGNOSTIC TILES (${remainingTiles.length} LEFT) — DRAG OR TAP TO SELECT:</span>
            <span class="r3-lbl-short">DIAGNOSTIC TILES (${remainingTiles.length} LEFT) — TAP TO SELECT</span>
          </div>
          <div class="r3-tile-list">
            ${
              tilesHtml ||
              `<span class="r3-all-placed" ${th ? 'lang="th"' : ''}>${
                th
                  ? 'วางครบทุกแผ่นแล้ว! กลับไปทำ Part 1 (Case Spotter) หากยังมีเคสค้างอยู่'
                  : 'All diagnostic tiles placed! Complete Part 1 (Case Spotter) if any cases remain.'
              }</span>`
            }
          </div>
        </div>

        <div class="r3-card r3-table-wrap">
          <table class="r3-summary-table">
            <thead>
              <tr>
                <th>Disease &amp; Common Site</th>
                ${columns
                  .map(
                    (c) =>
                      `<th>${escapeHtml(c.label)}${th ? `<div class="r3-th-head" lang="th">${escapeHtml(c.labelTh)}</div>` : ''}</th>`
                  )
                  .join('')}
              </tr>
            </thead>
            <tbody>
              ${rowsHtml}
            </tbody>
          </table>
        </div>

        <div class="r3-card r3-s3-mobile-card">
          <div class="r3-s3-mobile-head">
            <div class="r3-disease-name">${escapeHtml(activeRow.disease)}</div>
            <div class="r3-disease-site" ${th ? 'lang="th"' : ''}>${escapeHtml(th ? activeRow.commonSiteTh : activeRow.commonSite)}</div>
          </div>
          <div class="r3-s3-mobile-grid">
            ${activeRowFieldsHtml}
          </div>
        </div>

        <div class="r3-feedback-bar ${this.s3FeedbackKind}">
          <div class="r3-feedback-msg" ${th ? 'lang="th"' : ''}>
            ${escapeHtml(s3FeedbackText)}
          </div>
        </div>

        <nav class="r3-mobile-pager r3-s3-mobile-pager" aria-label="Disease summary navigation">
          <button type="button" class="r3-pager-btn" id="r3-s3-row-prev" ${this.s3MobileRowIdx === 0 ? 'disabled' : ''}>← Prev</button>
          <span class="r3-pager-status">${this.s3MobileRowIdx + 1}/${SUMMARY_ROWS.length} · ${escapeHtml(activeRow.disease)}</span>
          <button type="button" class="r3-pager-btn next" id="r3-s3-row-next" ${this.s3MobileRowIdx >= SUMMARY_ROWS.length - 1 ? 'disabled' : ''}>Next →</button>
        </nav>
      </section>
    `;
  }

  private renderComplete(): string {
    const isArcade = this.activeMode === 'arcade';
    const bothDone = this.stationACompleted && this.stationBCompleted;

    const kicker = bothDone
      ? 'ROOM 3 MASTERED · BOTH STATIONS CLEAR!'
      : isArcade
        ? 'STATION A CLEAR · MYCOSTRIKE COMPLETE!'
        : 'STATION B CLEAR · LAB BENCH COMPLETE!';

    const title = bothDone
      ? 'SUBCUTANEOUS MYCOSES LAB COMPLETE'
      : isArcade
        ? 'MYCOSTRIKE FEATURE SHOOTER MASTERED'
        : 'CASE SPOTTER & SUMMARY MAP MASTERED';

    const desc = bothDone
      ? 'You conquered Station A (MycoStrike Arcade) and Station B (Case Spotter & Summary Map) across all 5 subcutaneous mycoses!'
      : isArcade
        ? 'Blasted every match across Hyalohyphomycosis, Phaeohyphomycosis, Chromoblastomycosis, Mycetoma & Sporotrichosis with the twin lasers!'
        : 'You solved all 4 clinical cases (including Sporothrix schenckii thermal dimorphism and Scedosporium anamorph/teleomorph forms) and completed the subcutaneous summary matrix!';

    const descTh = bothDone
      ? 'ยอดเยี่ยมมาก! คุณผ่านครบทั้ง Station A (ตู้เกม MycoStrike) และ Station B (โต๊ะจุลทรรศน์และตารางสรุป) ของห้องที่ 3 แล้ว'
      : isArcade
        ? 'ยอดเยี่ยม! คุณผ่าน Station A (ตู้เกมยิงเป้า MycoStrike) ครบทุกด่านแล้ว'
        : 'ยอดเยี่ยม! คุณผ่าน Station B (วิเคราะห์เคสและตารางสรุปโรคเชื้อราใต้ผิวหนัง) ครบแล้ว';

    const statusRowHtml = `
      <div class="r3-status-summary-row">
        <span class="r3-status-pill ${this.stationACompleted ? 'done' : ''}">
          STATION A: ARCADE ${this.stationACompleted ? 'COMPLETE&nbsp;✓' : 'PENDING'}
        </span>
        <span class="r3-status-pill ${this.stationBCompleted ? 'done' : ''}">
          STATION B: LAB BENCH ${this.stationBCompleted ? 'COMPLETE&nbsp;✓' : 'PENDING'}
        </span>
      </div>
    `;

    const rewardOrNextHtml = bothDone
      ? `
          <div class="r3-reward-box">
            <div class="r3-reward-label">TREEHOUSE LETTER BADGE EARNED</div>
            <div class="r3-letter-badge">U</div>
            <div class="r3-reward-note">
              ${
                this.letterAlreadyEarned
                  ? 'Already recorded in your Treehouse Letter Badges &amp; Journal (J) — no duplicate added.'
                  : 'Second Letter "U" added to your unordered Treehouse Letter Badges in the HUD &amp; Journal (J)!'
              }
            </div>
          </div>
        `
      : isArcade
        ? `
            <div class="r3-next-station-box">
              <div class="r3-next-station-kicker">NEXT STEP IN ROOM 3</div>
              <p class="r3-next-station-text" ${this.showThai ? 'lang="th"' : ''}>
                ${
                  this.showThai
                    ? 'ไปที่<strong>โต๊ะกล้องจุลทรรศน์ด้านซ้ายของห้องที่ 3</strong> เพื่อทำ <strong>Station B: Case Spotter &amp; Summary Map</strong> ให้ครบและรับตัวอักษรประจำห้อง'
                    : "Step over to the <strong>Microscope &amp; Lab Bench (left side of Room 3)</strong> to complete <strong>Station B: Case Spotter &amp; Summary Map</strong> and earn Room 3's Treehouse Letter Badge!"
                }
              </p>
            </div>
          `
        : `
            <div class="r3-next-station-box">
              <div class="r3-next-station-kicker">NEXT STEP IN ROOM 3</div>
              <p class="r3-next-station-text" ${this.showThai ? 'lang="th"' : ''}>
                ${
                  this.showThai
                    ? 'ไปที่<strong>ตู้เกม 8-Bit ด้านขวาของห้องที่ 3</strong> เพื่อเล่น <strong>Station A: MycoStrike</strong> ให้ครบและรับตัวอักษรประจำห้อง'
                    : "Step over to the <strong>8-Bit Arcade Cabinet (right side of Room 3)</strong> to clear <strong>Station A: MycoStrike — Subcutaneous Feature Shooter</strong> and earn Room 3's Treehouse Letter Badge!"
                }
              </p>
            </div>
          `;

    return `
      <section class="r3-complete">
        <div class="r3-card r3-complete-card">
          <div class="r3-complete-kicker">${kicker}</div>
          <h3 class="r3-complete-title">${title}</h3>
          ${statusRowHtml}
          <p class="r3-complete-desc" ${this.showThai ? 'lang="th"' : ''}>${this.showThai ? descTh : desc}</p>

          ${rewardOrNextHtml}

          <div class="r3-complete-actions">
            <button type="button" class="r3-action-btn brick" id="r3-play-again">PLAY AGAIN</button>
            <button type="button" class="r3-action-btn green" id="r3-return-treehouse">RETURN TO TREEHOUSE</button>
          </div>
        </div>
      </section>
    `;
  }

  private bindEvents(): void {
    if (!this.overlayEl) return;

    // Header navigation & controls
    this.overlayEl.querySelectorAll<HTMLButtonElement>('[data-r3-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextMode = btn.dataset.r3Mode as Room3StationMode;
        if (nextMode !== 'arcade' && nextMode !== 'bench') return;
        if (this.activeMode === nextMode) return;
        this.activeMode = nextMode;
        if (nextMode === 'arcade') {
          this.station = this.stationACompleted ? 'complete' : 1;
        } else {
          this.preloadStation2Specimens();
          if (this.stationBCompleted) {
            this.station = 'complete';
          } else {
            this.station = this.isStation2Done() && !this.isStation3Done() ? 3 : 2;
          }
        }
        this.cb.onPlaySfx('drop', 1.08);
        this.render();
      });
    });

    this.overlayEl.querySelectorAll<HTMLButtonElement>('[data-station]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const st = Number(btn.dataset.station) as 1 | 2 | 3;
        this.station = st;
        this.cb.onPlaySfx('drop', 1.1);
        this.render();
      });
    });

    this.overlayEl.querySelector('#r3-diff-btn')?.addEventListener('click', () => {
      this.difficulty = this.difficulty === 'beginner' ? 'expert' : 'beginner';
      this.cb.onPlaySfx('drop', 1.05);
      this.render();
    });

    this.overlayEl.querySelector('#r3-th-btn')?.addEventListener('click', () => {
      this.showThai = !this.showThai;
      this.cb.onPlaySfx('drop', 1.15);
      this.render();
    });

    this.overlayEl.querySelector('#r3-sound-btn')?.addEventListener('click', () => {
      this.isMuted = this.cb.onToggleMute();
      this.render();
    });

    this.overlayEl.querySelector('#r3-exit-btn')?.addEventListener('click', () => {
      this.cb.onClose();
    });

    // Lightbox open/close
    const lbTrigger = this.overlayEl.querySelector<HTMLElement>('#r3-open-lightbox');
    if (lbTrigger) {
      lbTrigger.addEventListener('click', () => {
        const src = lbTrigger.dataset.img || '';
        const caseId = lbTrigger.dataset.caseId || 'case_1';
        const rawCaption = lbTrigger.dataset.caption || 'Specimen — 1x Full View';
        const caption = rawCaption.replace(/—\s*Click for 1x View$/i, '— 1x Full View');
        this.lightboxImg = { src, caption, caseId };
        this.cb.onPlaySfx('lens', 1.05);
        this.render();
      });
    }

    this.overlayEl.querySelector('#r3-lightbox-close')?.addEventListener('click', () => {
      this.lightboxImg = null;
      this.render();
    });
    this.overlayEl.querySelector('#r3-lightbox')?.addEventListener('click', (e) => {
      if ((e.target as HTMLElement).id === 'r3-lightbox') {
        this.lightboxImg = null;
        this.render();
      }
    });

    // Wire Station B specimen & lightbox images + painterly watercolor canvas fallbacks
    this.wireSpecimenVisuals();

    // Station 1 events
    this.overlayEl.querySelectorAll<HTMLButtonElement>('[data-s1-round]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.s1RoundIdx = Number(btn.dataset.s1Round);
        this.s1WrongId = null;
        this.s1Feedback = '';
        this.s1FeedbackKind = '';
        this.s1TargetsRoundIdx = -1;
        this.s1Lasers = [];
        this.cb.onPlaySfx('drop', 1.0);
        this.render();
      });
    });

    const arenaEl = this.overlayEl.querySelector<HTMLElement>('#r3-s1-arena');
    if (arenaEl) {
      arenaEl.addEventListener('pointerenter', (e) => {
        this.refreshStation1ArenaRect();
        const rect = this.s1ArenaRect;
        this.s1CrosshairX = Math.max(12, Math.min(rect.width - 12, e.clientX - rect.left));
        this.s1CrosshairY = Math.max(12, Math.min(rect.height - 20, e.clientY - rect.top));
        this.syncStation1CrosshairDirect();
      });

      arenaEl.addEventListener(
        'pointermove',
        (e) => {
          const rect = this.s1ArenaRect;
          this.s1CrosshairX = Math.max(12, Math.min(rect.width - 12, e.clientX - rect.left));
          this.s1CrosshairY = Math.max(12, Math.min(rect.height - 20, e.clientY - rect.top));
          this.syncStation1CrosshairDirect();
        },
        { passive: true }
      );

      arenaEl.addEventListener('pointerdown', (e) => {
        const targetBtn = (e.target as HTMLElement | null)?.closest<HTMLButtonElement>('[data-s1-opt]');
        if (this.s1ArenaRect.width <= 0) {
          this.refreshStation1ArenaRect();
        }
        const rect = this.s1ArenaRect;
        const px = Math.max(12, Math.min(rect.width - 12, e.clientX - rect.left));
        const py = Math.max(12, Math.min(rect.height - 20, e.clientY - rect.top));
        this.s1CrosshairX = px;
        this.s1CrosshairY = py;
        this.syncStation1CrosshairDirect();
        if (targetBtn && targetBtn.dataset.s1Opt) {
          e.preventDefault();
          this.fireStation1Laser(px, py, targetBtn.dataset.s1Opt);
        } else {
          this.fireStation1Laser(px, py);
        }
      });
    }

    this.overlayEl.querySelector('#r3-s1-clue-btn')?.addEventListener('click', () => {
      if (this.s1ClueShown.has(this.s1RoundIdx)) {
        this.s1ClueShown.delete(this.s1RoundIdx);
      } else {
        this.s1ClueShown.add(this.s1RoundIdx);
      }
      this.cb.onPlaySfx('drop', 1.15);
      this.render();
    });

    this.bindStation1ActionButtons();

    // Station 2 events
    const goToNextS2Case = (): void => {
      if (this.s2CaseIdx < STATION2_CASES.length - 1) {
        this.s2CaseIdx += 1;
        this.s2MobilePage = 0;
        this.s2WrongId = null;
        this.s2Feedback = '';
        this.s2FeedbackKind = '';
        this.cb.onPlaySfx('drop', 1.1);
        this.render();
      }
    };

    const goToStation3 = (): void => {
      this.station = 3;
      this.cb.onPlaySfx('chime', 1.05);
      this.render();
    };

    this.overlayEl.querySelectorAll<HTMLButtonElement>('[data-s2-case]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.s2CaseIdx = Number(btn.dataset.s2Case);
        this.s2MobilePage = 0;
        this.s2WrongId = null;
        this.s2Feedback = '';
        this.s2FeedbackKind = '';
        this.cb.onPlaySfx('drop', 1.0);
        this.render();
      });
    });

    this.overlayEl.querySelectorAll<HTMLButtonElement>('[data-s2-opt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const optId = btn.dataset.s2Opt;
        if (optId) this.handleStation2Pick(optId);
      });
    });

    this.overlayEl.querySelector('#r3-s2-clue-btn')?.addEventListener('click', () => {
      if (this.s2ClueShown.has(this.s2CaseIdx)) {
        this.s2ClueShown.delete(this.s2CaseIdx);
      } else {
        this.s2ClueShown.add(this.s2CaseIdx);
      }
      this.cb.onPlaySfx('drop', 1.15);
      this.render();
    });

    this.overlayEl.querySelector('#r3-s2-next')?.addEventListener('click', goToNextS2Case);
    this.overlayEl.querySelector('#r3-s2-summary-next')?.addEventListener('click', goToNextS2Case);
    this.overlayEl.querySelector('#r3-goto-s3')?.addEventListener('click', goToStation3);
    this.overlayEl.querySelector('#r3-s2-summary-goto-s3')?.addEventListener('click', goToStation3);

    this.overlayEl.querySelector('#r3-s2-goto-choices')?.addEventListener('click', () => {
      this.s2MobilePage = 1;
      this.cb.onPlaySfx('drop', 1.05);
      this.render();
    });

    this.overlayEl.querySelector('#r3-s2-page-prev')?.addEventListener('click', () => {
      if (this.s2MobilePage > 0) {
        this.s2MobilePage = (this.s2MobilePage - 1) as 0 | 1 | 2;
        this.cb.onPlaySfx('drop', 1.0);
        this.render();
      }
    });

    this.overlayEl.querySelector('#r3-s2-page-next')?.addEventListener('click', () => {
      if (this.s2MobilePage < 2) {
        this.s2MobilePage = (this.s2MobilePage + 1) as 0 | 1 | 2;
        this.cb.onPlaySfx('drop', 1.05);
        this.render();
      } else if (this.s2CaseIdx < STATION2_CASES.length - 1) {
        goToNextS2Case();
      } else {
        goToStation3();
      }
    });

    // Station 3 events (drag-and-drop + tap-to-place + mobile row pager)
    this.overlayEl.querySelector('#r3-s3-clue-btn')?.addEventListener('click', () => {
      this.s3ClueShown = !this.s3ClueShown;
      this.cb.onPlaySfx('drop', 1.15);
      this.render();
    });

    this.overlayEl.querySelector('#r3-s3-row-prev')?.addEventListener('click', () => {
      if (this.s3MobileRowIdx > 0) {
        this.s3MobileRowIdx -= 1;
        this.cb.onPlaySfx('drop', 1.0);
        this.render();
      }
    });

    this.overlayEl.querySelector('#r3-s3-row-next')?.addEventListener('click', () => {
      if (this.s3MobileRowIdx < SUMMARY_ROWS.length - 1) {
        this.s3MobileRowIdx += 1;
        this.cb.onPlaySfx('drop', 1.05);
        this.render();
      }
    });

    this.overlayEl.querySelectorAll<HTMLButtonElement>('[data-tile-id]').forEach((tileBtn) => {
      const tileId = tileBtn.dataset.tileId || '';
      tileBtn.addEventListener('click', () => {
        this.s3SelectedTileId = this.s3SelectedTileId === tileId ? null : tileId;
        this.s3WrongSlotId = null;
        this.cb.onPlaySfx('drop', 1.12);
        this.render();
      });
      tileBtn.addEventListener('dragstart', (e) => {
        this.s3DraggingTileId = tileId;
        this.s3SelectedTileId = tileId;
        e.dataTransfer?.setData('text/plain', tileId);
      });
      tileBtn.addEventListener('dragend', () => {
        this.s3DraggingTileId = null;
      });
    });

    this.overlayEl.querySelectorAll<HTMLButtonElement>('[data-slot-id]').forEach((slotBtn) => {
      const slotId = slotBtn.dataset.slotId || '';
      slotBtn.addEventListener('click', () => {
        if (!this.s3SelectedTileId) {
          this.s3FeedbackKind = 'err';
          this.s3Feedback = 'First tap a diagnostic tile above (or drag it here)!';
          this.render();
          return;
        }
        this.attemptPlaceTile(slotId, this.s3SelectedTileId);
      });
      slotBtn.addEventListener('dragover', (e) => {
        e.preventDefault();
        slotBtn.classList.add('dragover');
      });
      slotBtn.addEventListener('dragleave', () => {
        slotBtn.classList.remove('dragover');
      });
      slotBtn.addEventListener('drop', (e) => {
        e.preventDefault();
        slotBtn.classList.remove('dragover');
        const dragged = e.dataTransfer?.getData('text/plain') || this.s3DraggingTileId || this.s3SelectedTileId;
        if (dragged) {
          this.attemptPlaceTile(slotId, dragged);
        }
      });
    });

    // Complete screen events
    this.overlayEl.querySelector('#r3-play-again')?.addEventListener('click', () => {
      if (this.activeMode === 'arcade') {
        this.resetStationAState();
        this.station = 1;
      } else {
        this.resetStationBState();
        this.station = 2;
      }
      this.cb.onPlaySfx('chime', 1.0);
      this.render();
    });

    this.overlayEl.querySelector('#r3-return-treehouse')?.addEventListener('click', () => {
      this.cb.onClose();
    });
  }

  private wireSpecimenVisuals(): void {
    if (!this.overlayEl) return;

    const bindPair = (
      imgEl: HTMLImageElement | null,
      canvasEl: HTMLCanvasElement | null,
      caseId: string,
      isLightbox: boolean
    ): void => {
      const showCanvasOnly = (): void => {
        if (imgEl) {
          imgEl.style.display = 'none';
          imgEl.style.opacity = '0';
        }
        if (canvasEl) {
          canvasEl.style.display = 'block';
          this.paintFallbackCanvas(canvasEl, caseId, isLightbox);
        }
      };

      const showLoadingState = (): void => {
        if (imgEl) {
          imgEl.style.display = 'block';
          imgEl.style.opacity = '0';
        }
        if (canvasEl) {
          canvasEl.style.display = 'block';
          this.paintFallbackCanvas(canvasEl, caseId, isLightbox);
        }
      };

      const showImg = (): void => {
        if (imgEl) {
          imgEl.style.display = 'block';
          imgEl.style.opacity = '1';
        }
        if (canvasEl) {
          canvasEl.style.display = 'none';
        }
      };

      if (!imgEl || this.specimenLoadState.get(caseId) === 'error') {
        showCanvasOnly();
        return;
      }

      if (imgEl.complete) {
        if (imgEl.naturalWidth > 0) {
          this.specimenLoadState.set(caseId, 'loaded');
          showImg();
        } else {
          this.specimenLoadState.set(caseId, 'error');
          showCanvasOnly();
        }
        return;
      }

      // While loading, keep img opacity:0 (so browser eagerly decodes) and paint watercolor canvas underneath
      showLoadingState();

      imgEl.addEventListener(
        'load',
        () => {
          if (this.specimenLoadState.get(caseId) === 'error') return;
          if (imgEl.naturalWidth > 0) {
            this.specimenLoadState.set(caseId, 'loaded');
            showImg();
          } else {
            this.specimenLoadState.set(caseId, 'error');
            showCanvasOnly();
          }
        },
        { once: true }
      );

      imgEl.addEventListener(
        'error',
        () => {
          this.specimenLoadState.set(caseId, 'error');
          showCanvasOnly();
        },
        { once: true }
      );
    };

    const specimenCanvas = this.overlayEl.querySelector<HTMLCanvasElement>('[data-specimen-canvas]');
    const specimenImg = this.overlayEl.querySelector<HTMLImageElement>('[data-specimen-img]');
    if (specimenCanvas || specimenImg) {
      const caseId =
        specimenCanvas?.dataset.specimenCanvas || specimenImg?.dataset.specimenImg || 'case_1';
      bindPair(specimenImg, specimenCanvas, caseId, false);
    }

    const lightboxCanvas = this.overlayEl.querySelector<HTMLCanvasElement>('[data-lightbox-canvas]');
    const lightboxImg = this.overlayEl.querySelector<HTMLImageElement>('[data-lightbox-img]');
    if (lightboxCanvas || lightboxImg) {
      const caseId =
        lightboxCanvas?.dataset.lightboxCanvas || lightboxImg?.dataset.lightboxImg || 'case_1';
      bindPair(lightboxImg, lightboxCanvas, caseId, true);
    }
  }

  private syncSpecimenVisualsForCase(caseId: string): void {
    if (!this.overlayEl) return;
    const state = this.specimenLoadState.get(caseId);
    if (!state) return;

    const pairs: Array<{
      img: HTMLImageElement | null;
      canvas: HTMLCanvasElement | null;
      isLightbox: boolean;
    }> = [
      {
        img: this.overlayEl.querySelector<HTMLImageElement>(`[data-specimen-img="${caseId}"]`),
        canvas: this.overlayEl.querySelector<HTMLCanvasElement>(`[data-specimen-canvas="${caseId}"]`),
        isLightbox: false,
      },
      {
        img: this.overlayEl.querySelector<HTMLImageElement>(`[data-lightbox-img="${caseId}"]`),
        canvas: this.overlayEl.querySelector<HTMLCanvasElement>(`[data-lightbox-canvas="${caseId}"]`),
        isLightbox: true,
      },
    ];

    for (const pair of pairs) {
      if (!pair.img && !pair.canvas) continue;
      if (state === 'loaded' && pair.img && pair.img.complete && pair.img.naturalWidth > 0) {
        pair.img.style.display = 'block';
        pair.img.style.opacity = '1';
        if (pair.canvas) pair.canvas.style.display = 'none';
      } else if (state === 'error') {
        if (pair.img) {
          pair.img.style.display = 'none';
          pair.img.style.opacity = '0';
        }
        if (pair.canvas) {
          pair.canvas.style.display = 'block';
          this.paintFallbackCanvas(pair.canvas, caseId, pair.isLightbox);
        }
      }
    }
  }

  private paintFallbackCanvas(canvas: HTMLCanvasElement, caseId: string, isLightbox: boolean): void {
    const isPortrait = caseId === 'case_3' || caseId === 'case_4';
    if (isLightbox) {
      const maxW = Math.min(window.innerWidth * 0.86, 820);
      const maxH = Math.min(window.innerHeight * 0.76, 680);
      const ratio = isPortrait ? 3 / 4 : 5 / 4;
      let w = maxW;
      let h = w / ratio;
      if (h > maxH) {
        h = maxH;
        w = h * ratio;
      }
      w = Math.max(240, Math.round(w));
      h = Math.max(200, Math.round(h));
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      renderRoom3SpecimenCanvas(canvas, caseId, w, h);
    } else {
      const rect = canvas.parentElement?.getBoundingClientRect();
      const w = Math.max(320, Math.round(rect?.width || 440));
      const h = Math.max(220, Math.round(rect?.height || 270));
      renderRoom3SpecimenCanvas(canvas, caseId, w, h);
    }
  }

  private bindStation1ActionButtons(): void {
    if (!this.overlayEl) return;
    this.overlayEl.querySelector('#r3-s1-next')?.addEventListener('click', () => {
      if (this.s1RoundIdx < STATION1_ROUNDS.length - 1) {
        this.s1RoundIdx += 1;
        this.s1WrongId = null;
        this.s1Feedback = '';
        this.s1FeedbackKind = '';
        this.s1TargetsRoundIdx = -1;
        this.s1Lasers = [];
        this.cb.onPlaySfx('drop', 1.1);
        this.render();
      }
    });

    this.overlayEl.querySelector('#r3-s1-finish')?.addEventListener('click', () => {
      this.triggerStationACompletion();
      this.render();
    });
  }

  // ── STATION 1: MYCOSTRIKE FLOATING TARGETS & TWIN GREEN PIPE TURRETS ──

  private refreshStation1ArenaRect(): void {
    if (!this.s1ArenaEl) return;
    const rect = this.s1ArenaEl.getBoundingClientRect();
    this.s1ArenaRect = {
      left: rect.left,
      top: rect.top,
      width: Math.max(320, rect.width || this.s1ArenaEl.clientWidth),
      height: Math.max(260, rect.height || this.s1ArenaEl.clientHeight),
    };
  }

  private initStation1Arena(): void {
    if (!this.overlayEl) return;
    this.s1ArenaEl = this.overlayEl.querySelector<HTMLElement>('#r3-s1-arena');
    this.s1LaserSvgEl = this.overlayEl.querySelector<SVGSVGElement>('#r3-s1-laser-svg');
    this.s1SightLeftEl = this.overlayEl.querySelector<SVGLineElement>('#r3-s1-sight-l');
    this.s1SightRightEl = this.overlayEl.querySelector<SVGLineElement>('#r3-s1-sight-r');
    this.s1ShotsGroupEl = this.overlayEl.querySelector<SVGGElement>('#r3-s1-shots');
    this.s1ShotsRenderedNonEmpty = false;
    this.s1CrosshairEl = this.overlayEl.querySelector<HTMLElement>('#r3-s1-crosshair');
    this.s1LeftBarrelEl = this.overlayEl.querySelector<HTMLElement>('#r3-turret-left-barrel');
    this.s1RightBarrelEl = this.overlayEl.querySelector<HTMLElement>('#r3-turret-right-barrel');
    this.s1TargetEls.clear();

    if (!this.s1ArenaEl) return;
    this.refreshStation1ArenaRect();
    const arenaW = this.s1ArenaRect.width;
    const arenaH = this.s1ArenaRect.height;

    if (typeof ResizeObserver !== 'undefined') {
      this.s1ResizeObserver = new ResizeObserver(() => {
        this.refreshStation1ArenaRect();
      });
      this.s1ResizeObserver.observe(this.s1ArenaEl);
    }
    this.s1WindowResizeHandler = () => this.refreshStation1ArenaRect();
    window.addEventListener('resize', this.s1WindowResizeHandler, { passive: true });

    const round = STATION1_ROUNDS[this.s1RoundIdx];
    const btns = Array.from(this.s1ArenaEl.querySelectorAll<HTMLButtonElement>('[data-s1-opt]'));
    for (const btn of btns) {
      const id = btn.dataset.s1Opt;
      if (id) this.s1TargetEls.set(id, btn);
    }

    if (!this.s1CrosshairInited) {
      this.s1CrosshairX = arenaW * 0.5;
      this.s1CrosshairY = arenaH * 0.42;
      this.s1CrosshairInited = true;
    } else {
      this.s1CrosshairX = Math.max(16, Math.min(arenaW - 16, this.s1CrosshairX));
      this.s1CrosshairY = Math.max(16, Math.min(arenaH - 24, this.s1CrosshairY));
    }

    // Spawn or reuse floating target states for the active round
    const isNarrowArena = arenaW < 520;
    if (this.s1TargetsRoundIdx !== this.s1RoundIdx || this.s1Targets.length !== round.options.length) {
      this.s1TargetsRoundIdx = this.s1RoundIdx;
      const count = round.options.length;

      if (isNarrowArena) {
        // 2-column staggered grid (2 + 2 + 1) so cards never overlap on narrow portrait screens
        const cols = 2;
        const rows = Math.ceil(count / cols);
        const padX = 8;
        const padTop = 10;
        const padBottom = 64;
        const usableH = Math.max(150, arenaH - padTop - padBottom);
        const rowH = usableH / rows;

        this.s1Targets = round.options.map((opt, idx) => {
          const el = this.s1TargetEls.get(opt.id);
          const fallbackW = Math.min(158, Math.floor((arenaW - padX * 3) / 2));
          const w = el ? Math.min(fallbackW, Math.max(108, el.offsetWidth)) : fallbackW;
          const h = el ? Math.max(44, el.offsetHeight) : 48;

          const rowIdx = Math.floor(idx / cols);
          const itemsInRow = rowIdx === rows - 1 ? count - rowIdx * cols : cols;
          const colIdx = idx % cols;
          const slotW = (arenaW - padX * 2) / itemsInRow;
          const x = Math.max(
            padX,
            Math.min(arenaW - w - padX, padX + colIdx * slotW + (slotW - w) * 0.5)
          );
          const y = Math.max(
            padTop,
            Math.min(arenaH - h - padBottom, padTop + rowIdx * rowH + Math.max(0, (rowH - h) * 0.5))
          );

          const dirX = idx % 2 === 0 ? 1 : -1;
          const dirY = idx % 3 === 0 ? 1 : -1;
          const speedX = 11 + ((idx * 5 + this.s1RoundIdx * 3) % 8);
          const speedY = 7 + ((idx * 3 + this.s1RoundIdx * 2) % 6);

          return {
            id: opt.id,
            idx,
            x,
            y,
            vx: dirX * speedX,
            vy: dirY * speedY,
            w,
            h,
            bobPhase: idx * 1.25,
            bobSpeed: 1.5 + (idx % 3) * 0.25,
          };
        });
      } else {
        const topRowCount = Math.ceil(count / 2);
        const bottomRowCount = count - topRowCount;
        const usableH = Math.max(140, arenaH - 108);

        this.s1Targets = round.options.map((opt, idx) => {
          const el = this.s1TargetEls.get(opt.id);
          const w = el ? Math.max(175, el.offsetWidth) : 230;
          const h = el ? Math.max(64, el.offsetHeight) : 72;

          const isTop = idx < topRowCount;
          const rowCount = isTop ? topRowCount : Math.max(1, bottomRowCount);
          const colIdx = isTop ? idx : idx - topRowCount;
          const colSpacing = Math.max(w + 16, (arenaW - 36) / rowCount);
          const startX = Math.max(16, (arenaW - colSpacing * rowCount) * 0.5 + (colSpacing - w) * 0.5);
          const x = Math.max(14, Math.min(arenaW - w - 14, startX + colIdx * colSpacing));
          const y = isTop
            ? Math.max(16, usableH * 0.14)
            : Math.max(16 + h + 18, Math.min(usableH - h + 12, usableH * 0.58));

          const dirX = idx % 2 === 0 ? 1 : -1;
          const dirY = idx % 3 === 0 ? 1 : -1;
          const speedX = 20 + ((idx * 7 + this.s1RoundIdx * 5) % 14);
          const speedY = 11 + ((idx * 5 + this.s1RoundIdx * 3) % 9);

          return {
            id: opt.id,
            idx,
            x,
            y,
            vx: dirX * speedX,
            vy: dirY * speedY,
            w,
            h,
            bobPhase: idx * 1.25,
            bobSpeed: 1.7 + (idx % 3) * 0.35,
          };
        });
      }
    } else {
      // Refresh measured dimensions after re-render
      for (const t of this.s1Targets) {
        const el = this.s1TargetEls.get(t.id);
        if (el) {
          t.w = isNarrowArena ? Math.max(108, el.offsetWidth) : Math.max(160, el.offsetWidth);
          t.h = isNarrowArena ? Math.max(44, el.offsetHeight) : Math.max(58, el.offsetHeight);
        }
        const padX = isNarrowArena ? 8 : 12;
        const padB = isNarrowArena ? 64 : 92;
        t.x = Math.max(padX, Math.min(arenaW - t.w - padX, t.x));
        t.y = Math.max(10, Math.min(arenaH - t.h - padB, t.y));
      }
    }

    this.applyStation1Visuals();
  }

  private startStation1Loop(): void {
    this.stopStation1Loop();
    this.s1LastTs = performance.now();
    const tick = (ts: number) => {
      if (this.station !== 1 || !this.s1ArenaEl || this.lightboxImg) {
        this.s1RafId = null;
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, (ts - this.s1LastTs) / 1000));
      this.s1LastTs = ts;
      this.stepStation1(dt);
      this.s1RafId = window.requestAnimationFrame(tick);
    };
    this.s1RafId = window.requestAnimationFrame(tick);
  }

  private stopStation1Loop(): void {
    if (this.s1RafId !== null) {
      window.cancelAnimationFrame(this.s1RafId);
      this.s1RafId = null;
    }
    if (this.s1ResizeObserver) {
      this.s1ResizeObserver.disconnect();
      this.s1ResizeObserver = null;
    }
    if (this.s1WindowResizeHandler) {
      window.removeEventListener('resize', this.s1WindowResizeHandler);
      this.s1WindowResizeHandler = null;
    }
  }

  private stepStation1(dt: number): void {
    if (!this.s1ArenaEl) return;
    this.s1Elapsed += dt;

    const arenaW = this.s1ArenaRect.width;
    const arenaH = this.s1ArenaRect.height;

    // 1. Keyboard crosshair movement (Arrow keys / WASD)
    let moveX = 0;
    let moveY = 0;
    if (this.s1KeysDown.has('ArrowLeft') || this.s1KeysDown.has('KeyA')) moveX -= 1;
    if (this.s1KeysDown.has('ArrowRight') || this.s1KeysDown.has('KeyD')) moveX += 1;
    if (this.s1KeysDown.has('ArrowUp') || this.s1KeysDown.has('KeyW')) moveY -= 1;
    if (this.s1KeysDown.has('ArrowDown') || this.s1KeysDown.has('KeyS')) moveY += 1;

    if (moveX !== 0 || moveY !== 0) {
      const len = Math.hypot(moveX, moveY) || 1;
      const speed = 520;
      this.s1CrosshairX = Math.max(14, Math.min(arenaW - 14, this.s1CrosshairX + (moveX / len) * speed * dt));
      this.s1CrosshairY = Math.max(14, Math.min(arenaH - 22, this.s1CrosshairY + (moveY / len) * speed * dt));
    }

    // 2. Gently drift floating targets when round is active
    const solved = this.s1SolvedRounds.has(this.s1RoundIdx);
    const isNarrowArena = arenaW < 520;
    const padX = isNarrowArena ? 8 : 14;
    const padTop = isNarrowArena ? 10 : 14;
    const padBottom = isNarrowArena ? 64 : arenaW < 640 ? 78 : 96;

    if (!solved) {
      for (const t of this.s1Targets) {
        t.x += t.vx * dt;
        t.y += t.vy * dt;

        const maxX = Math.max(padX, arenaW - t.w - padX);
        const maxY = Math.max(padTop, arenaH - t.h - padBottom);

        if (t.x < padX) {
          t.x = padX;
          t.vx = Math.abs(t.vx);
        } else if (t.x > maxX) {
          t.x = maxX;
          t.vx = -Math.abs(t.vx);
        }

        if (t.y < padTop) {
          t.y = padTop;
          t.vy = Math.abs(t.vy);
        } else if (t.y > maxY) {
          t.y = maxY;
          t.vy = -Math.abs(t.vy);
        }
      }

      // Pairwise soft separation so floating cards never overlap or obscure labels
      const sepGap = isNarrowArena ? 8 : 14;
      for (let i = 0; i < this.s1Targets.length; i++) {
        for (let j = i + 1; j < this.s1Targets.length; j++) {
          const a = this.s1Targets[i];
          const b = this.s1Targets[j];
          const overlapX = (a.w + b.w) * 0.5 + sepGap - Math.abs(a.x + a.w * 0.5 - (b.x + b.w * 0.5));
          const overlapY = (a.h + b.h) * 0.5 + sepGap - Math.abs(a.y + a.h * 0.5 - (b.y + b.h * 0.5));
          if (overlapX > 0 && overlapY > 0) {
            if (overlapX < overlapY) {
              const push = overlapX * 0.5;
              if (a.x < b.x) {
                a.x -= push;
                b.x += push;
                if (a.vx > 0) a.vx = -a.vx;
                if (b.vx < 0) b.vx = -b.vx;
              } else {
                a.x += push;
                b.x -= push;
                if (a.vx < 0) a.vx = -a.vx;
                if (b.vx > 0) b.vx = -b.vx;
              }
            } else {
              const push = overlapY * 0.5;
              if (a.y < b.y) {
                a.y -= push;
                b.y += push;
                if (a.vy > 0) a.vy = -a.vy;
                if (b.vy < 0) b.vy = -b.vy;
              } else {
                a.y += push;
                b.y -= push;
                if (a.vy < 0) a.vy = -a.vy;
                if (b.vy > 0) b.vy = -b.vy;
              }
            }
          }
        }
      }

      // Re-clamp inside arena bounds after separation
      if (isNarrowArena) {
        for (const t of this.s1Targets) {
          t.x = Math.max(padX, Math.min(Math.max(padX, arenaW - t.w - padX), t.x));
          t.y = Math.max(padTop, Math.min(Math.max(padTop, arenaH - t.h - padBottom), t.y));
        }
      }
    }

    // 3. Decay turret recoil and age active laser beams
    if (this.s1TurretRecoil > 0) {
      this.s1TurretRecoil = Math.max(0, this.s1TurretRecoil - dt * 6.0);
    }

    for (let i = this.s1Lasers.length - 1; i >= 0; i--) {
      this.s1Lasers[i].age += dt;
      if (this.s1Lasers[i].age >= this.s1Lasers[i].duration) {
        this.s1Lasers.splice(i, 1);
      }
    }

    this.applyStation1Visuals();
  }

  private getTurretMuzzles(): {
    leftBaseX: number;
    leftBaseY: number;
    rightBaseX: number;
    rightBaseY: number;
    leftAngle: number;
    rightAngle: number;
    leftTipX: number;
    leftTipY: number;
    rightTipX: number;
    rightTipY: number;
  } {
    const arenaW = this.s1ArenaRect.width;
    const arenaH = this.s1ArenaRect.height;
    const narrow = arenaW < 520;
    const compact = arenaW < 640;
    const pipeW = narrow ? 34 : compact ? 42 : 58;
    const pipeH = narrow ? 42 : compact ? 54 : 76;
    const pipeInset = narrow ? 8 : compact ? 10 : 18;
    const mountOffset = narrow ? 14 : compact ? 18 : 23;
    const barrelLen = narrow ? 22 : compact ? 28 : 36;

    const leftBaseX = pipeInset + pipeW * 0.5;
    const leftBaseY = arenaH - 14 - pipeH - mountOffset;
    const rightBaseX = arenaW - pipeInset - pipeW * 0.5;
    const rightBaseY = arenaH - 14 - pipeH - mountOffset;

    const leftAngle = Math.atan2(this.s1CrosshairY - leftBaseY, this.s1CrosshairX - leftBaseX);
    const rightAngle = Math.atan2(this.s1CrosshairY - rightBaseY, this.s1CrosshairX - rightBaseX);

    return {
      leftBaseX,
      leftBaseY,
      rightBaseX,
      rightBaseY,
      leftAngle,
      rightAngle,
      leftTipX: leftBaseX + Math.cos(leftAngle) * barrelLen,
      leftTipY: leftBaseY + Math.sin(leftAngle) * barrelLen,
      rightTipX: rightBaseX + Math.cos(rightAngle) * barrelLen,
      rightTipY: rightBaseY + Math.sin(rightAngle) * barrelLen,
    };
  }

  /**
   * Immediately snaps the crosshair reticle, twin turret barrels, sightlines,
   * and target lock-on highlight directly via GPU-friendly transform/attributes
   * with zero interpolation, zero rAF delay, and zero layout recalculation.
   */
  private syncStation1CrosshairDirect(): ReturnType<Room3SubcutaneousModal['getTurretMuzzles']> {
    const solved = this.s1SolvedRounds.has(this.s1RoundIdx);
    const cx = this.s1CrosshairX;
    const cy = this.s1CrosshairY;

    let aimedTargetId: string | null = null;
    if (!solved) {
      for (const t of this.s1Targets) {
        const bobY = Math.sin(this.s1Elapsed * t.bobSpeed + t.bobPhase) * 5;
        const drawY = t.y + bobY;
        if (cx >= t.x - 8 && cx <= t.x + t.w + 8 && cy >= drawY - 8 && cy <= drawY + t.h + 8) {
          aimedTargetId = t.id;
          break;
        }
      }
    }

    // 1. Direct GPU transform on crosshair reticle (zero lag)
    if (this.s1CrosshairEl) {
      this.s1CrosshairEl.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
      this.s1CrosshairEl.classList.toggle('locked', Boolean(aimedTargetId));
    }

    // 2. Highlight aimed floating target
    for (const t of this.s1Targets) {
      const el = this.s1TargetEls.get(t.id);
      if (el) {
        el.classList.toggle('aimed', aimedTargetId === t.id);
      }
    }

    // 3. Direct GPU rotation on twin green pipe turret barrels
    const m = this.getTurretMuzzles();
    const recoilPx = this.s1TurretRecoil * 6;
    if (this.s1LeftBarrelEl) {
      const deg = (m.leftAngle * 180) / Math.PI;
      this.s1LeftBarrelEl.style.transform = `rotate(${deg.toFixed(1)}deg) translate3d(${(-recoilPx).toFixed(1)}px, 0, 0)`;
    }
    if (this.s1RightBarrelEl) {
      const deg = (m.rightAngle * 180) / Math.PI;
      this.s1RightBarrelEl.style.transform = `rotate(${deg.toFixed(1)}deg) translate3d(${(-recoilPx).toFixed(1)}px, 0, 0)`;
    }

    // 4. Direct attribute updates on persistent sightlines (no innerHTML churn)
    if (this.s1SightLeftEl && this.s1SightRightEl) {
      if (solved) {
        this.s1SightLeftEl.style.display = 'none';
        this.s1SightRightEl.style.display = 'none';
      } else {
        this.s1SightLeftEl.style.display = '';
        this.s1SightRightEl.style.display = '';
        const cxStr = cx.toFixed(1);
        const cyStr = cy.toFixed(1);
        this.s1SightLeftEl.setAttribute('x1', m.leftTipX.toFixed(1));
        this.s1SightLeftEl.setAttribute('y1', m.leftTipY.toFixed(1));
        this.s1SightLeftEl.setAttribute('x2', cxStr);
        this.s1SightLeftEl.setAttribute('y2', cyStr);
        this.s1SightRightEl.setAttribute('x1', m.rightTipX.toFixed(1));
        this.s1SightRightEl.setAttribute('y1', m.rightTipY.toFixed(1));
        this.s1SightRightEl.setAttribute('x2', cxStr);
        this.s1SightRightEl.setAttribute('y2', cyStr);
      }
    }

    return m;
  }

  private applyStation1Visuals(): void {
    const solved = this.s1SolvedRounds.has(this.s1RoundIdx);

    // Update floating target card positions
    for (const t of this.s1Targets) {
      const bobY = solved ? 0 : Math.sin(this.s1Elapsed * t.bobSpeed + t.bobPhase) * 5;
      const drawY = t.y + bobY;
      const el = this.s1TargetEls.get(t.id);
      if (el) {
        el.style.transform = `translate3d(${t.x.toFixed(1)}px, ${drawY.toFixed(1)}px, 0)`;
      }
    }

    this.syncStation1CrosshairDirect();
    this.renderStation1LasersSvg();
  }

  private fireStation1Laser(toX: number, toY: number, explicitOptionId?: string): void {
    const solved = this.s1SolvedRounds.has(this.s1RoundIdx);
    let hitOptionId: string | null = explicitOptionId ?? null;

    if (!hitOptionId && !solved) {
      for (const t of this.s1Targets) {
        const bobY = Math.sin(this.s1Elapsed * t.bobSpeed + t.bobPhase) * 5;
        const drawY = t.y + bobY;
        if (toX >= t.x - 10 && toX <= t.x + t.w + 10 && toY >= drawY - 10 && toY <= drawY + t.h + 10) {
          hitOptionId = t.id;
          break;
        }
      }
    }

    let shotKind: 'hit' | 'miss' | 'sky' = 'sky';
    if (hitOptionId && !solved) {
      const result = this.handleStation1Pick(hitOptionId, true);
      if (result === 'hit') shotKind = 'hit';
      else if (result === 'miss') shotKind = 'miss';
    } else {
      this.cb.onPlaySfx('biopulse', 1.25);
    }

    const m = this.getTurretMuzzles();
    this.s1TurretRecoil = 1.0;
    this.s1Lasers.push({
      fromLeftX: m.leftTipX,
      fromLeftY: m.leftTipY,
      fromRightX: m.rightTipX,
      fromRightY: m.rightTipY,
      toX,
      toY,
      kind: shotKind,
      age: 0,
      duration: shotKind === 'hit' ? 0.42 : 0.28,
    });

    this.applyStation1Visuals();
  }

  private renderStation1LasersSvg(): void {
    if (!this.s1ShotsGroupEl) return;
    if (this.s1Lasers.length === 0) {
      if (this.s1ShotsRenderedNonEmpty) {
        this.s1ShotsGroupEl.innerHTML = '';
        this.s1ShotsRenderedNonEmpty = false;
      }
      return;
    }

    const parts: string[] = [];
    for (const shot of this.s1Lasers) {
      const t = Math.min(1, shot.age / shot.duration);
      const alpha = Math.max(0, 1 - t * t);
      const outerColor = shot.kind === 'hit' ? '#56C936' : shot.kind === 'miss' ? '#ff5a3c' : '#3ee6ff';
      const coreColor = shot.kind === 'hit' ? '#f4ffcf' : shot.kind === 'miss' ? '#fff2d9' : '#ffffff';
      const glowW = (shot.kind === 'hit' ? 14 : 10) * (1 - t * 0.45);
      const coreW = (shot.kind === 'hit' ? 5.5 : 4) * (1 - t * 0.35);

      // Twin laser beams from left and right green pipe turrets
      parts.push(
        `<line x1="${shot.fromLeftX.toFixed(1)}" y1="${shot.fromLeftY.toFixed(1)}" x2="${shot.toX.toFixed(1)}" y2="${shot.toY.toFixed(1)}" stroke="${outerColor}" stroke-opacity="${(alpha * 0.85).toFixed(2)}" stroke-width="${glowW.toFixed(1)}" stroke-linecap="round"/>`,
        `<line x1="${shot.fromLeftX.toFixed(1)}" y1="${shot.fromLeftY.toFixed(1)}" x2="${shot.toX.toFixed(1)}" y2="${shot.toY.toFixed(1)}" stroke="${coreColor}" stroke-opacity="${alpha.toFixed(2)}" stroke-width="${coreW.toFixed(1)}" stroke-linecap="round"/>`,
        `<line x1="${shot.fromRightX.toFixed(1)}" y1="${shot.fromRightY.toFixed(1)}" x2="${shot.toX.toFixed(1)}" y2="${shot.toY.toFixed(1)}" stroke="${outerColor}" stroke-opacity="${(alpha * 0.85).toFixed(2)}" stroke-width="${glowW.toFixed(1)}" stroke-linecap="round"/>`,
        `<line x1="${shot.fromRightX.toFixed(1)}" y1="${shot.fromRightY.toFixed(1)}" x2="${shot.toX.toFixed(1)}" y2="${shot.toY.toFixed(1)}" stroke="${coreColor}" stroke-opacity="${alpha.toFixed(2)}" stroke-width="${coreW.toFixed(1)}" stroke-linecap="round"/>`
      );

      // Muzzle flashes at both pipe tips
      const muzzleR = (11 - t * 7).toFixed(1);
      parts.push(
        `<circle cx="${shot.fromLeftX.toFixed(1)}" cy="${shot.fromLeftY.toFixed(1)}" r="${muzzleR}" fill="${coreColor}" stroke="${outerColor}" stroke-width="3" opacity="${alpha.toFixed(2)}"/>`,
        `<circle cx="${shot.fromRightX.toFixed(1)}" cy="${shot.fromRightY.toFixed(1)}" r="${muzzleR}" fill="${coreColor}" stroke="${outerColor}" stroke-width="3" opacity="${alpha.toFixed(2)}"/>`
      );

      // Impact ring & radial sparks
      const ringR = (12 + t * (shot.kind === 'hit' ? 42 : 24)).toFixed(1);
      parts.push(
        `<circle cx="${shot.toX.toFixed(1)}" cy="${shot.toY.toFixed(1)}" r="${ringR}" fill="none" stroke="${outerColor}" stroke-width="4" opacity="${alpha.toFixed(2)}"/>`,
        `<circle cx="${shot.toX.toFixed(1)}" cy="${shot.toY.toFixed(1)}" r="${(8 * (1 - t * 0.6)).toFixed(1)}" fill="${coreColor}" opacity="${alpha.toFixed(2)}"/>`
      );

      const sparkCount = shot.kind === 'hit' ? 8 : 5;
      for (let k = 0; k < sparkCount; k++) {
        const ang = (k / sparkCount) * Math.PI * 2 + 0.3;
        const r1 = 8 + t * 20;
        const r2 = 18 + t * (shot.kind === 'hit' ? 46 : 28);
        parts.push(
          `<line x1="${(shot.toX + Math.cos(ang) * r1).toFixed(1)}" y1="${(shot.toY + Math.sin(ang) * r1).toFixed(1)}" x2="${(shot.toX + Math.cos(ang) * r2).toFixed(1)}" y2="${(shot.toY + Math.sin(ang) * r2).toFixed(1)}" stroke="${outerColor}" stroke-width="3" stroke-linecap="round" opacity="${alpha.toFixed(2)}"/>`
        );
      }
    }

    this.s1ShotsGroupEl.innerHTML = parts.join('');
    this.s1ShotsRenderedNonEmpty = true;
  }

  private syncStation1HudDom(): void {
    if (!this.overlayEl) return;
    const round = STATION1_ROUNDS[this.s1RoundIdx];
    const solved = this.s1SolvedRounds.has(this.s1RoundIdx);
    const allS1Done = this.isStation1Done();

    // Update Station A status pill
    const statusAEl = this.overlayEl.querySelector('#r3-status-a');
    if (statusAEl && allS1Done) {
      statusAEl.classList.add('done');
      statusAEl.textContent = 'A: ARCADE ✓';
    }

    // Update streak & snapped pills
    const streakEl = this.overlayEl.querySelector('#r3-s1-streak');
    if (streakEl) streakEl.textContent = `STREAK: ${this.s1Streak}`;
    const snappedEl = this.overlayEl.querySelector('#r3-s1-snapped');
    if (snappedEl) snappedEl.textContent = `SNAPPED: ${this.s1SolvedRounds.size}/${STATION1_ROUNDS.length}`;

    // Update round pips
    this.overlayEl.querySelectorAll<HTMLButtonElement>('[data-s1-round]').forEach((pip) => {
      const idx = Number(pip.dataset.s1Round);
      const done = this.s1SolvedRounds.has(idx);
      pip.classList.toggle('done', done);
      pip.textContent = `R${idx + 1}${done ? ' ✓' : ''}`;
    });

    // Update target card states without resetting their floating positions
    for (const [optId, btn] of this.s1TargetEls.entries()) {
      const isCorrect = solved && optId === round.correctId;
      const isWrong = this.s1WrongId === optId;
      const isDimmed = solved && optId !== round.correctId;
      btn.classList.toggle('correct', isCorrect);
      btn.classList.toggle('wrong', isWrong);
      btn.classList.toggle('dimmed', isDimmed);
      btn.disabled = solved;
      const keyBadge = btn.querySelector('.r3-target-key');
      if (keyBadge && isCorrect) {
        keyBadge.textContent = '✓';
      }
    }

    // Update bottom feedback bar & action buttons
    const fbBar = this.overlayEl.querySelector('#r3-s1-feedback-bar');
    if (fbBar) {
      fbBar.classList.toggle('ok', this.s1FeedbackKind === 'ok');
      fbBar.classList.toggle('err', this.s1FeedbackKind === 'err');
    }
    const fbMsg = this.overlayEl.querySelector('#r3-s1-feedback-msg');
    if (fbMsg && this.s1Feedback) {
      fbMsg.textContent = this.s1Feedback;
    }
    const fbActions = this.overlayEl.querySelector('#r3-s1-feedback-actions');
    if (fbActions) {
      fbActions.innerHTML = `
        ${
          solved && this.s1RoundIdx < STATION1_ROUNDS.length - 1
            ? `<button type="button" class="r3-action-btn green" id="r3-s1-next">NEXT ROUND →</button>`
            : ''
        }
        ${
          allS1Done
            ? `<button type="button" class="r3-action-btn green" id="r3-s1-finish">VIEW RESULTS →</button>`
            : ''
        }
      `;
      this.bindStation1ActionButtons();
    }
  }
}
