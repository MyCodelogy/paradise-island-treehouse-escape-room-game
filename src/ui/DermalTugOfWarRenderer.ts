import { SKIN_LAYERS } from '../data/dermalTugOfWarData';

export interface SebumVent {
  id: number;
  x: number;
  y: number;
  calmTimer: number;
  pulsePhase: number;
}

export interface MicrobeEntity {
  id: number;
  kind: 'malassezia' | 'dermatophyte';
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  radius: number;
  hitFlash: number;
  pulseTimer: number;
  branchSeed: number;
  haltedAtBm: boolean;
  lateralDir: number;
  age: number;
}

export interface BioPulseShot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  isRing?: boolean;
  maxRadius?: number;
}

export interface ActivityPulse {
  kind: 'lipid' | 'keratin';
  x: number;
  y: number;
  vy: number;
  radius: number;
  life: number;
  maxLife: number;
}

export interface PmnNeutrophil {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  angle: number;
}

export interface BioCardPickup {
  id: number;
  x: number;
  y: number;
  vx: number;
  bobPhase: number;
  factIndex: number;
}

export interface PixelParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  life: number;
  maxLife: number;
}

export interface FloatingCallout {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface DermalRenderState {
  width: number;
  height: number;
  canvasWidth: number;
  canvasHeight: number;
  dpr: number;
  animTime: number;
  scrollX: number;
  wave: 1 | 2;
  showCrosshair: boolean;
  player: {
    x: number;
    y: number;
    facing: 1 | -1;
    fireFlash: number;
    hurtFlash: number;
  };
  vents: SebumVent[];
  microbes: MicrobeEntity[];
  shots: BioPulseShot[];
  pulses: ActivityPulse[];
  neutrophils: PmnNeutrophil[];
  cards: BioCardPickup[];
  particles: PixelParticle[];
  callouts: FloatingCallout[];
  sebumBalanceFlash: number;
  immuneDeployFlash: number;
  melanocyteStress: number;
}

export const LEFT_LABEL_SAFE_X = 248;

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

export function renderDermalPlayfield(ctx: CanvasRenderingContext2D, state: DermalRenderState): void {
  const { width: W, height: H, canvasWidth, canvasHeight, dpr, animTime, scrollX } = state;
  const scaleX = canvasWidth / W;
  const scaleY = canvasHeight / H;

  // ── PASS 1: 16-BIT PIXEL-ART SKIN CROSS-SECTION & ENTITIES (Logical W x H scaled to canvas) ──
  ctx.save();
  ctx.scale(scaleX, scaleY);
  ctx.imageSmoothingEnabled = false;

  // 1. Scrolling 16-bit pixel-art skin cross-section layers
  drawSkinLayers(ctx, W, H, scrollX, animTime, state.melanocyteStress, state.sebumBalanceFlash);

  // 2. Surface Sebum Vents (Purple-and-Gold Craters)
  for (const vent of state.vents) {
    drawSebumVent(ctx, vent, animTime);
  }

  // 3. Activity Pulses (Lipid & Keratin Pulses)
  for (const p of state.pulses) {
    drawActivityPulse(ctx, p, animTime);
  }

  // 4. Scannable Bio-Cards
  for (const card of state.cards) {
    drawBioCard(ctx, card, animTime);
  }

  // 5. Microbes (Golden budding Malassezia yeast & long slender branching Dermatophyte hyphae/spores)
  for (const m of state.microbes) {
    if (m.kind === 'malassezia') {
      drawMalassezia(ctx, m, animTime);
    } else {
      drawDermatophyte(ctx, m, animTime, H);
    }
  }

  // 6. PMN Neutrophil Immune Cells
  for (const pmn of state.neutrophils) {
    drawNeutrophil(ctx, pmn, animTime);
  }

  // 7. Cyan Bio-Pulse Shots & Expanding Pulse Rings
  for (const s of state.shots) {
    drawBioPulseShot(ctx, s, animTime);
  }

  // 8. Pixel Particles
  for (const pt of state.particles) {
    const a = Math.max(0, 1 - pt.life / pt.maxLife);
    ctx.globalAlpha = a;
    px(ctx, pt.x - pt.size * 0.5, pt.y - pt.size * 0.5, pt.size, pt.size, pt.color);
  }
  ctx.globalAlpha = 1;

  // Special power subtle screen tint waves
  if (state.sebumBalanceFlash > 0) {
    ctx.fillStyle = `rgba(34, 211, 238, ${(state.sebumBalanceFlash * 0.22).toFixed(3)})`;
    ctx.fillRect(0, 0, W, Math.round(H * 0.38));
  }
  if (state.immuneDeployFlash > 0) {
    ctx.fillStyle = `rgba(140, 255, 46, ${(state.immuneDeployFlash * 0.16).toFixed(3)})`;
    ctx.fillRect(0, Math.round(H * 0.34), W, Math.round(H * 0.54));
  }

  ctx.restore();

  // ── PASS 2: CRISP HIGH-DPI TEXT (Floating Callouts & Left-Side Skin Layer Labels) ──
  ctx.save();
  ctx.imageSmoothingEnabled = true;

  // Floating Micro-Callouts at native high-DPI resolution
  const calloutFontPx = Math.max(12, Math.round(12.5 * Math.min(scaleX, scaleY)));
  for (const c of state.callouts) {
    const t = c.life / c.maxLife;
    const alpha = Math.max(0, 1 - t * t);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = `800 ${calloutFontPx}px "Varela Round", system-ui, -apple-system, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const cx = Math.round(c.x * scaleX);
    const cy = Math.round((c.y - t * 24) * scaleY);
    ctx.lineWidth = Math.max(2, Math.round(2.5 * dpr));
    ctx.strokeStyle = 'rgba(7, 16, 36, 0.92)';
    ctx.strokeText(c.text, cx, cy);
    ctx.fillStyle = c.color;
    ctx.fillText(c.text, cx, cy);
    ctx.restore();
  }

  // Crisp, High-DPI Non-Blurry Left-Side Skin Layer Labels
  drawLeftLayerLabelsHiDpi(ctx, canvasWidth, canvasHeight, dpr);

  ctx.restore();

  // ── PASS 3: CRISP PIXEL CROSSHAIR (Always on top, zero-lag pointer tracking) ──
  if (state.showCrosshair) {
    ctx.save();
    ctx.scale(scaleX, scaleY);
    ctx.imageSmoothingEnabled = false;
    drawPixelCrosshair(ctx, state.player.x, state.player.y, animTime, state.player.fireFlash);
    ctx.restore();
  }
}

function drawSkinLayers(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  scrollX: number,
  animTime: number,
  melanocyteStress: number,
  sebumFlash: number
): void {
  const ox = Math.floor(scrollX) % 48;

  for (const layer of SKIN_LAYERS) {
    const y0 = Math.round(layer.y0 * H);
    const y1 = Math.round(layer.y1 * H);
    const lh = y1 - y0;

    // Base warm pixel fill
    px(ctx, 0, y0, W, lh, layer.bgHex);

    // Subtle horizontal pixel dither band near top of each layer
    px(ctx, 0, y0, W, 3, layer.borderHex);
    for (let x = -ox; x < W; x += 8) {
      px(ctx, x, y0 + 3, 4, 2, layer.accentHex);
    }

    if (layer.id === 'sebum') {
      // Glossy lipid droplets & sebum duct ripples
      const waveCol = sebumFlash > 0 ? '#7ef9ff' : '#fff2cf';
      for (let x = -ox; x < W + 48; x += 48) {
        const wy = y0 + 14 + Math.round(Math.sin(animTime * 2.2 + x * 0.04) * 3);
        px(ctx, x + 6, wy, 18, 4, waveCol);
        px(ctx, x + 28, wy + 10, 12, 4, '#f5c76e');
        px(ctx, x + 12, y1 - 12, 10, 4, '#ecc074');
      }
    } else if (layer.id === 'corneum') {
      // Flattened interlocking brick-like corneocyte scales
      const rowH = Math.max(12, Math.floor(lh / 4));
      for (let r = 0; r < 4; r++) {
        const ry = y0 + 4 + r * rowH;
        const shift = (r % 2) * 24;
        for (let x = -ox - shift; x < W + 48; x += 48) {
          px(ctx, x + 2, ry + 1, 42, rowH - 3, '#fae0be');
          px(ctx, x + 2, ry + 1, 42, 2, '#fff0d6');
          px(ctx, x + 2, ry + rowH - 3, 42, 2, '#d9a478');
          px(ctx, x + 43, ry + 1, 2, rowH - 2, '#d4996b');
        }
      }
    } else if (layer.id === 'epidermis') {
      // Polygonal keratinocytes (Granulosum upper, Spinosum lower) with dark-rose nuclei & granules
      const cellW = 36;
      const cellH = Math.max(18, Math.floor(lh / 4));
      const ox2 = Math.floor(scrollX * 0.85) % cellW;
      for (let r = 0; r < 4; r++) {
        const ry = y0 + 4 + r * cellH;
        const shift = (r % 2) * 18;
        const cellFill = r === 0 ? '#f3bfb0' : '#eda79c';
        for (let x = -ox2 - shift; x < W + cellW; x += cellW) {
          // Crisp pixel-outlined keratinocyte cell
          px(ctx, x + 3, ry + 2, cellW - 6, cellH - 4, '#c4796f');
          px(ctx, x + 5, ry + 4, cellW - 10, cellH - 8, cellFill);
          // Cell nucleus
          px(ctx, x + cellW * 0.5 - 4, ry + cellH * 0.5 - 3, 8, 6, '#b56368');
          px(ctx, x + cellW * 0.5 - 2, ry + cellH * 0.5 - 1, 4, 2, '#d8898e');
          // Keratohyalin granules in upper granulosum row
          if (r === 0) {
            px(ctx, x + 8, ry + 6, 3, 3, '#7b4372');
            px(ctx, x + cellW - 12, ry + cellH - 9, 3, 3, '#7b4372');
          }
        }
      }
    } else if (layer.id === 'basale') {
      // Columnar basal cells + dendritic melanocytes!
      const colW = 28;
      const ox3 = Math.floor(scrollX * 0.75) % colW;
      for (let x = -ox3, i = 0; x < W + colW; x += colW, i++) {
        const isMelanocyte = Math.abs(Math.floor((x + scrollX * 0.75) / colW)) % 5 === 2;
        px(ctx, x + 2, y0 + 5, colW - 4, lh - 9, '#b56876');
        px(ctx, x + 4, y0 + 7, colW - 8, lh - 13, isMelanocyte ? '#d18a86' : '#e6a3a6');
        if (isMelanocyte) {
          // Dendritic melanocyte cell with pigment granules (pales slightly under azelaic stress!)
          const melColor = melanocyteStress > 0.35 ? '#c8a98a' : '#7a4528';
          const dendColor = melanocyteStress > 0.35 ? '#e2c7a4' : '#9c5d36';
          const cx = x + colW * 0.5;
          const cy = y0 + lh * 0.52;
          px(ctx, cx - 6, cy - 5, 12, 10, melColor);
          px(ctx, cx - 3, cy - 2, 6, 4, '#f2cc8f');
          // Dendrite arms reaching up into keratinocytes
          px(ctx, cx - 10, cy - 11, 4, 7, dendColor);
          px(ctx, cx + 6, cy - 12, 4, 8, dendColor);
          px(ctx, cx - 2, cy - 14, 4, 9, dendColor);
        } else {
          // Basal cell nucleus
          px(ctx, x + colW * 0.5 - 4, y0 + lh * 0.55 - 4, 8, 9, '#944a5c');
        }
      }
    } else if (layer.id === 'basement') {
      // Undulating Basement Membrane + glowing Serum Transferrin Barrier
      const ox4 = Math.floor(scrollX * 0.65) % 32;
      px(ctx, 0, y0, W, 6, '#48dce8');
      px(ctx, 0, y0 + 6, W, 4, '#2587a6');
      for (let x = -ox4; x < W + 32; x += 32) {
        const waveY = y0 + 2 + Math.round(Math.sin(animTime * 3 + x * 0.08) * 1.5);
        px(ctx, x + 4, waveY, 14, 3, '#b8fbff');
        // Transferrin iron-binding shield chevrons
        px(ctx, x + 10, y0 + 18, 12, 12, '#7d5290');
        px(ctx, x + 13, y0 + 21, 6, 6, '#38bdf8');
      }
      // Subtle dermis collagen fibers below barrier
      for (let x = -ox4; x < W + 48; x += 48) {
        px(ctx, x + 6, y0 + 36, 28, 3, '#80528c');
        px(ctx, x + 20, y0 + 46, 22, 3, '#72467e');
      }
    }
  }
}

function drawSebumVent(ctx: CanvasRenderingContext2D, vent: SebumVent, animTime: number): void {
  const x = Math.round(vent.x);
  const y = Math.round(vent.y);
  const isCalm = vent.calmTimer > 0;
  const pulse = Math.sin(animTime * 5 + vent.pulsePhase);

  // Outer purple crater rim
  px(ctx, x - 20, y - 8, 40, 16, '#3b1559');
  px(ctx, x - 18, y - 6, 36, 12, isCalm ? '#1b5f7a' : '#6f2da8');
  // Gold crater inner ring
  px(ctx, x - 13, y - 4, 26, 8, isCalm ? '#38e8ff' : '#f59e0b');
  px(ctx, x - 9, y - 2, 18, 4, isCalm ? '#c6ffff' : '#fde047');

  // Bubbling sebum droplets rising/pulsing from crater
  const by = y - 10 - Math.round((pulse + 1) * 3);
  px(ctx, x - 6, by, 4, 4, isCalm ? '#67e8f9' : '#fef08a');
  px(ctx, x + 4, by + 2, 4, 4, isCalm ? '#22d3ee' : '#facc15');
}

function drawMalassezia(ctx: CanvasRenderingContext2D, m: MicrobeEntity, animTime: number): void {
  const x = Math.round(m.x);
  const y = Math.round(m.y + Math.sin(animTime * 4.5 + m.branchSeed) * 2);
  const flash = m.hitFlash > 0;
  const outline = flash ? '#ffffff' : '#78350f';
  const fill = flash ? '#e0ffff' : '#facc15';
  const hi = flash ? '#ffffff' : '#fef9c3';

  // Mother budding yeast cell (pixel circle)
  px(ctx, x - 10, y - 6, 20, 12, outline);
  px(ctx, x - 8, y - 10, 16, 20, outline);
  px(ctx, x - 8, y - 6, 16, 12, fill);
  px(ctx, x - 6, y - 8, 12, 16, fill);
  // Highlight & vacuole
  px(ctx, x - 5, y - 5, 4, 4, hi);
  px(ctx, x + 1, y + 1, 4, 4, '#d97706');

  // Characteristic budding daughter cell ("bottle-shaped / collarette" bud)
  const bx = x + 9;
  const by = y - 8;
  px(ctx, bx - 5, by - 5, 10, 10, outline);
  px(ctx, bx - 3, by - 3, 6, 6, fill);
  px(ctx, bx - 2, by - 2, 2, 2, hi);

  // Subtle HP bar if damaged
  if (m.hp < m.maxHp) {
    px(ctx, x - 10, y - 16, 20, 3, '#0f172a');
    px(ctx, x - 9, y - 15, Math.max(2, Math.round((m.hp / m.maxHp) * 18)), 1, '#facc15');
  }
}

/** Draw a slender pixelated septate hypha segment from (x0,y0) to (x1,y1) with dark outline, violet core, and pink septa */
function drawHyphaFilament(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  outline: string,
  core: string,
  septa: string,
  wiggleSeed: number,
  animTime: number,
  septaStep = 10
): void {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const dist = Math.max(1, Math.hypot(dx, dy));
  const steps = Math.max(4, Math.ceil(dist / 2.5));
  const nx = -dy / dist;
  const ny = dx / dist;

  // First pass: crisp dark outline (5px slender thread)
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const wave = Math.sin(t * Math.PI * 2.2 + wiggleSeed + animTime * 2.4) * Math.min(3.5, dist * 0.045) * Math.sin(t * Math.PI);
    const sx = x0 + dx * t + nx * wave;
    const sy = y0 + dy * t + ny * wave;
    px(ctx, sx - 2.5, sy - 2.5, 5, 5, outline);
  }

  // Second pass: slender purple core (3px) + periodic septa cross-walls
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const wave = Math.sin(t * Math.PI * 2.2 + wiggleSeed + animTime * 2.4) * Math.min(3.5, dist * 0.045) * Math.sin(t * Math.PI);
    const sx = x0 + dx * t + nx * wave;
    const sy = y0 + dy * t + ny * wave;
    const isSeptum = i > 1 && i < steps - 1 && i % Math.max(3, Math.round(septaStep / 2.5)) === 0;
    px(ctx, sx - 1.5, sy - 1.5, 3, 3, isSeptum ? septa : core);
  }
}

function drawSporeNode(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  outline: string,
  sporeColor: string,
  radius = 4
): void {
  const r = Math.round(radius);
  px(ctx, x - r - 1, y - r, (r + 1) * 2, r * 2, outline);
  px(ctx, x - r, y - r - 1, r * 2, (r + 1) * 2, outline);
  px(ctx, x - r + 1, y - r + 1, (r - 1) * 2, (r - 1) * 2, sporeColor);
  px(ctx, x - 1, y - 1, 2, 2, '#fef08a');
}

function drawDermatophyte(ctx: CanvasRenderingContext2D, m: MicrobeEntity, animTime: number, H: number): void {
  const tipX = Math.round(m.x);
  const tipY = Math.round(m.y);
  const flash = m.hitFlash > 0;
  const outline = flash ? '#ffffff' : '#3b0764';
  const core = flash ? '#e0ffff' : '#a855f7';
  const septa = flash ? '#ffffff' : '#f472b6';
  const spore = flash ? '#ffffff' : '#fb923c';

  // Long slender main filamentous thread anchored high in Stratum Corneum,
  // reaching continuously across Stratum Corneum & Keratinized Epidermis toward the Basement Membrane!
  const originY = Math.round(H * 0.175);
  const minSpan = 56;
  const startY = Math.min(originY, tipY - minSpan);
  const clampedStartY = Math.max(Math.round(H * 0.16), startY);
  const spanY = Math.max(minSpan, tipY - clampedStartY);
  const rootX = tipX - Math.round(Math.sin(m.branchSeed) * 14);

  // Main descending filamentous hypha
  drawHyphaFilament(ctx, rootX, clampedStartY, tipX, tipY, outline, core, septa, m.branchSeed, animTime, 10);

  // Surface entry spore cluster in Stratum Corneum
  drawSporeNode(ctx, rootX, clampedStartY, outline, spore, 3.5);

  // 4 long, slender branching side filaments reaching diagonally & laterally across the epidermis
  const sway = Math.sin(animTime * 3.2 + m.branchSeed) * 3.5;
  const branchSpecs = [
    { frac: 0.24, dx: -36 - (m.branchSeed % 14), dy: 22 + sway },
    { frac: 0.42, dx: 38 + ((m.branchSeed * 3) % 14), dy: 26 - sway },
    { frac: 0.64, dx: -44 - ((m.branchSeed * 5) % 12), dy: 24 + sway * 0.8 },
    { frac: 0.80, dx: 42 + ((m.branchSeed * 7) % 12), dy: 18 - sway * 0.8 },
  ];

  const bmLimitY = Math.round(H * SKIN_LAYERS[4].y0) - 6;

  for (let idx = 0; idx < branchSpecs.length; idx++) {
    const b = branchSpecs[idx];
    const bx0 = rootX + (tipX - rootX) * b.frac;
    const by0 = clampedStartY + spanY * b.frac;
    const bx1 = bx0 + b.dx;
    const by1 = Math.min(bmLimitY, by0 + b.dy);

    drawHyphaFilament(
      ctx,
      bx0,
      by0,
      bx1,
      by1,
      outline,
      core,
      septa,
      m.branchSeed + idx * 1.7,
      animTime,
      9
    );

    // Secondary sub-twig on longer lower branches
    if (spanY > 95 && idx >= 1) {
      const mx = (bx0 + bx1) * 0.58;
      const my = (by0 + by1) * 0.58;
      const twigDx = (b.dx > 0 ? 1 : -1) * 18;
      const twigDy = idx % 2 === 0 ? -12 : 16;
      const tx1 = mx + twigDx;
      const ty1 = Math.min(bmLimitY, my + twigDy);
      drawHyphaFilament(ctx, mx, my, tx1, ty1, outline, core, septa, m.branchSeed + idx * 3.1, animTime, 8);
      drawSporeNode(ctx, tx1, ty1, outline, spore, 3);
    }

    // Arthroconidia / microconidia spores budding near branch tips
    drawSporeNode(ctx, bx1, by1, outline, spore, 3.5);
  }

  // If halted at Basement Membrane, grow slender lateral creeping threads along the BM + Transferrin sparks!
  if (m.haltedAtBm) {
    drawHyphaFilament(ctx, tipX, tipY, tipX - 34, tipY - 2, outline, core, septa, m.branchSeed + 5, animTime, 8);
    drawHyphaFilament(ctx, tipX, tipY, tipX + 34, tipY - 2, outline, core, septa, m.branchSeed + 7, animTime, 8);
    drawSporeNode(ctx, tipX - 34, tipY - 2, outline, spore, 3);
    drawSporeNode(ctx, tipX + 34, tipY - 2, outline, spore, 3);

    const sparkW = 24 + Math.round(Math.sin(animTime * 14) * 5);
    px(ctx, tipX - sparkW * 0.5, tipY + 5, sparkW, 3, '#38bdf8');
    px(ctx, tipX - 5, tipY + 4, 10, 4, '#e0f2fe');
  }

  // Prominent leading apical spore tip
  drawSporeNode(ctx, tipX, tipY, outline, spore, 5);

  if (m.hp < m.maxHp) {
    px(ctx, tipX - 13, tipY - 14, 26, 4, '#0f172a');
    px(ctx, tipX - 12, tipY - 13, Math.max(2, Math.round((m.hp / m.maxHp) * 24)), 2, '#c084fc');
  }
}

function drawNeutrophil(ctx: CanvasRenderingContext2D, pmn: PmnNeutrophil, animTime: number): void {
  const x = Math.round(pmn.x);
  const y = Math.round(pmn.y);
  const wobble = Math.round(Math.sin(animTime * 10 + pmn.angle) * 1.5);

  // Cream-cyan PMN neutrophil cytoplasm with crisp outline
  px(ctx, x - 11, y - 9, 22, 18, '#0f2942');
  px(ctx, x - 9, y - 11, 18, 22, '#0f2942');
  px(ctx, x - 9, y - 7, 18, 14, '#e0f7ff');
  px(ctx, x - 7, y - 9, 14, 18, '#bae6fd');
  // Characteristic 3-lobed purple PMN nucleus
  px(ctx, x - 6, y - 3 + wobble, 5, 5, '#6d28d9');
  px(ctx, x - 1, y - 5 - wobble, 5, 5, '#7c3aed');
  px(ctx, x + 2, y + 1, 5, 5, '#6d28d9');
  px(ctx, x - 2, y - 1, 5, 2, '#5b21b6');
  // Lime immune aura pixel sparks
  px(ctx, x - 12, y - 1, 2, 2, '#8cff2e');
  px(ctx, x + 10, y + 1, 2, 2, '#8cff2e');
}

/** Cute, crisp pixelated crosshair/reticle with pastel cyan/mint/coral pixel accents */
function drawPixelCrosshair(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  animTime: number,
  fireFlash: number
): void {
  const x = Math.round(cx);
  const y = Math.round(cy);
  const breath = Math.round(Math.sin(animTime * 6) * 1);
  const spread = (fireFlash > 0 ? 3 : 0) + breath;
  const r = 11 + spread;

  const outline = '#0b152c';
  const pastelCyan = '#67e8f9';
  const pastelMint = '#86efac';
  const pastelCoral = fireFlash > 0 ? '#ffffff' : '#fda4af';
  const brightCoral = '#fb7185';

  // ── 4 Cute Pixel Corner Brackets (Pastel Cyan + Mint Tips with Dark Navy Outline) ──
  // Top-left bracket
  px(ctx, x - r - 2, y - r - 2, 8, 4, outline);
  px(ctx, x - r - 2, y - r - 2, 4, 8, outline);
  px(ctx, x - r - 1, y - r - 1, 6, 2, pastelCyan);
  px(ctx, x - r - 1, y - r - 1, 2, 6, pastelCyan);
  px(ctx, x - r - 1, y - r - 1, 2, 2, pastelMint);

  // Top-right bracket
  px(ctx, x + r - 6, y - r - 2, 8, 4, outline);
  px(ctx, x + r - 2, y - r - 2, 4, 8, outline);
  px(ctx, x + r - 5, y - r - 1, 6, 2, pastelCyan);
  px(ctx, x + r - 1, y - r - 1, 2, 6, pastelCyan);
  px(ctx, x + r - 1, y - r - 1, 2, 2, pastelMint);

  // Bottom-left bracket
  px(ctx, x - r - 2, y + r - 2, 8, 4, outline);
  px(ctx, x - r - 2, y + r - 6, 4, 8, outline);
  px(ctx, x - r - 1, y + r - 1, 6, 2, pastelCyan);
  px(ctx, x - r - 1, y + r - 5, 2, 6, pastelCyan);
  px(ctx, x - r - 1, y + r - 1, 2, 2, pastelMint);

  // Bottom-right bracket
  px(ctx, x + r - 6, y + r - 2, 8, 4, outline);
  px(ctx, x + r - 2, y + r - 6, 4, 8, outline);
  px(ctx, x + r - 5, y + r - 1, 6, 2, pastelCyan);
  px(ctx, x + r - 1, y + r - 5, 2, 6, pastelCyan);
  px(ctx, x + r - 1, y + r - 1, 2, 2, pastelMint);

  // ── 4 Cardinal Pixel Reticle Ticks (Pastel Mint & Cyan) ──
  const tickDist = 6 + Math.max(0, spread);
  // Top tick
  px(ctx, x - 2, y - tickDist - 7, 4, 7, outline);
  px(ctx, x - 1, y - tickDist - 6, 2, 5, pastelMint);
  // Bottom tick
  px(ctx, x - 2, y + tickDist, 4, 7, outline);
  px(ctx, x - 1, y + tickDist + 1, 2, 5, pastelMint);
  // Left tick
  px(ctx, x - tickDist - 7, y - 2, 7, 4, outline);
  px(ctx, x - tickDist - 6, y - 1, 5, 2, pastelMint);
  // Right tick
  px(ctx, x + tickDist, y - 2, 7, 4, outline);
  px(ctx, x + tickDist + 1, y - 1, 5, 2, pastelMint);

  // ── Cute Pastel Coral Center Pixel Dot ──
  px(ctx, x - 3, y - 3, 6, 6, outline);
  px(ctx, x - 2, y - 2, 4, 4, brightCoral);
  px(ctx, x - 1, y - 1, 2, 2, pastelCoral);

  // ── Sparkle Flash on Bio-Pulse Fire ──
  if (fireFlash > 0) {
    px(ctx, x - r - 5, y - 1, 3, 2, '#ecfeff');
    px(ctx, x + r + 2, y - 1, 3, 2, '#ecfeff');
    px(ctx, x - 1, y - r - 5, 2, 3, '#ecfeff');
    px(ctx, x - 1, y + r + 2, 2, 3, '#ecfeff');
  }
}

function drawBioPulseShot(ctx: CanvasRenderingContext2D, s: BioPulseShot, animTime: number): void {
  const x = Math.round(s.x);
  const y = Math.round(s.y);
  if (s.isRing) {
    const t = Math.min(1, s.life / Math.max(0.01, s.maxLife));
    const maxR = s.maxRadius || 28;
    const r = Math.round(6 + t * maxR);
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - t);
    // Crisp pixelated ring outline in cyan & pastel mint
    const steps = 16;
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const rx = Math.round(x + Math.cos(a) * r);
      const ry = Math.round(y + Math.sin(a) * r);
      px(ctx, rx - 2, ry - 2, 4, 4, i % 2 === 0 ? '#22d3ee' : '#86efac');
    }
    if (t < 0.45) {
      px(ctx, x - 5, y - 5, 10, 10, '#ecfeff');
    }
    ctx.restore();
    return;
  }

  const r = 6 + Math.round(Math.sin(animTime * 25) * 1.5);
  px(ctx, x - r, y - r + 2, r * 2, r * 2 - 4, '#0891b2');
  px(ctx, x - r + 2, y - r, r * 2 - 4, r * 2, '#22d3ee');
  px(ctx, x - 3, y - 3, 6, 6, '#ecfeff');
}

function drawActivityPulse(ctx: CanvasRenderingContext2D, p: ActivityPulse, animTime: number): void {
  const x = Math.round(p.x);
  const y = Math.round(p.y);
  const isLipid = p.kind === 'lipid';
  const r = Math.round(p.radius + Math.sin(animTime * 12) * 1.5);
  const outer = isLipid ? '#f59e0b' : '#c026d3';
  const inner = isLipid ? '#fef08a' : '#f5d0fe';
  ctx.save();
  ctx.globalAlpha = Math.max(0.25, 1 - p.life / p.maxLife);
  px(ctx, x - r, y - r + 2, r * 2, r * 2 - 4, outer);
  px(ctx, x - r + 2, y - r, r * 2 - 4, r * 2, outer);
  px(ctx, x - 3, y - 3, 6, 6, inner);
  ctx.restore();
}

function drawBioCard(ctx: CanvasRenderingContext2D, card: BioCardPickup, animTime: number): void {
  const x = Math.round(card.x);
  const y = Math.round(card.y + Math.sin(animTime * 4 + card.bobPhase) * 3);
  px(ctx, x - 11, y - 13, 22, 26, '#0f172a');
  px(ctx, x - 9, y - 11, 18, 22, '#0891b2');
  px(ctx, x - 7, y - 9, 14, 18, '#ecfeff');
  px(ctx, x - 5, y - 6, 10, 3, '#0284c7');
  px(ctx, x - 5, y - 1, 10, 2, '#334155');
  px(ctx, x - 5, y + 3, 8, 2, '#334155');
  // Sparkling cyan corner indicator
  px(ctx, x + 6, y - 12, 4, 4, '#22d3ee');
}

interface LayerLabelCopy {
  title: string;
  subtitle: string;
}

function getLayerLabelCopy(layerId: (typeof SKIN_LAYERS)[number]['id']): LayerLabelCopy {
  switch (layerId) {
    case 'sebum':
      return {
        title: 'Surface Sebum & Ducts',
        subtitle: '(0–5 µm)',
      };
    case 'corneum':
      return {
        title: 'Stratum Corneum',
        subtitle: '(5–30 µm)',
      };
    case 'epidermis':
      return {
        title: 'Keratinized Epidermis',
        subtitle: '(Granulosum/Spinosum) (30–100 µm)',
      };
    case 'basale':
      return {
        title: 'Stratum Basale',
        subtitle: '(Melanocytes • 100–170 µm)',
      };
    case 'basement':
      return {
        title: 'Basement Membrane',
        subtitle: '(Serum Transferrin Barrier)',
      };
  }
}

/** High-DPI crisp dark navy backing plates + compact sans-serif caption labels aligned to each skin layer band */
function drawLeftLayerLabelsHiDpi(
  ctx: CanvasRenderingContext2D,
  canvasW: number,
  canvasH: number,
  dpr: number
): void {
  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';

  const cssW = canvasW / Math.max(1, dpr);
  const cssH = canvasH / Math.max(1, dpr);
  const isNarrowMobile = cssW < 520;

  const padLeft = Math.round((isNarrowMobile ? 4.5 : 7) * dpr);
  const padRight = Math.round((isNarrowMobile ? 5.5 : 8) * dpr);
  const boxX = Math.round((isNarrowMobile ? 4.5 : 8) * dpr);
  const accentW = Math.max(2, Math.round((isNarrowMobile ? 2.5 : 3.5) * dpr));
  const radius = Math.round((isNarrowMobile ? 4 : 5) * dpr);
  const maxBoxW = Math.round(canvasW * (isNarrowMobile ? 0.44 : 0.34));

  // Compact sans-serif body/caption sizing scaled smoothly to canvas CSS height & DPR
  const baseTitleCss = Math.max(7.2, Math.min(11.8, cssH * 0.02 + 3.4));
  const baseSubCss = Math.max(6.2, Math.min(9.8, cssH * 0.0165 + 2.8));
  const padVCss = isNarrowMobile ? 6.5 : 9;
  const desiredH = Math.round((baseTitleCss + baseSubCss + padVCss) * dpr);
  const minBandMargin = Math.round((isNarrowMobile ? 3 : 6) * dpr);

  for (const layer of SKIN_LAYERS) {
    const y0 = Math.round(layer.y0 * canvasH);
    const y1 = Math.round(layer.y1 * canvasH);
    const bandH = y1 - y0;
    const cy = Math.round((y0 + y1) * 0.5);

    const maxFitH = Math.max(Math.round(14 * dpr), bandH - minBandMargin);
    const boxH = Math.min(maxFitH, desiredH);
    const boxY = Math.round(cy - boxH * 0.5);
    const fitScale = boxH < desiredH ? Math.max(0.72, boxH / Math.max(1, desiredH)) : 1;

    const titleFontPx = Math.max(8, Math.round(baseTitleCss * dpr * fitScale));
    const subFontPx = Math.max(7, Math.round(baseSubCss * dpr * fitScale));
    const titleFont = `700 ${titleFontPx}px "Varela Round", system-ui, -apple-system, sans-serif`;
    const subFont = `600 ${subFontPx}px "Varela Round", system-ui, -apple-system, sans-serif`;

    const copy = getLayerLabelCopy(layer.id);

    // Measure exact rendered width of both lines with their active fonts so the box hugs the text snugly
    ctx.font = titleFont;
    const titleW = ctx.measureText(copy.title).width;
    ctx.font = subFont;
    const subW = ctx.measureText(copy.subtitle).width;
    const measuredTextW = Math.ceil(Math.max(titleW, subW));
    const boxW = Math.min(maxBoxW, accentW + padLeft + measuredTextW + padRight);

    // Crisp dark navy high-contrast backing plate
    ctx.beginPath();
    ctx.roundRect(boxX, boxY, boxW, boxH, radius);
    ctx.fillStyle = 'rgba(7, 16, 38, 0.92)';
    ctx.fill();
    ctx.lineWidth = Math.max(1, 1.25 * dpr);
    ctx.strokeStyle = layer.id === 'basement' ? '#38bdf8' : 'rgba(56, 189, 248, 0.6)';
    ctx.stroke();

    // Glowing cyan left accent bar
    ctx.beginPath();
    ctx.roundRect(boxX, boxY, accentW, boxH, [radius, 0, 0, radius]);
    ctx.fillStyle = layer.id === 'basement' ? '#38bdf8' : '#22d3ee';
    ctx.fill();

    const textX = boxX + accentW + padLeft;
    const maxTextW = Math.max(20, boxW - accentW - padLeft - padRight);

    // Crisp white bold layer title
    ctx.fillStyle = '#ffffff';
    ctx.font = titleFont;
    ctx.fillText(copy.title, textX, boxY + Math.round(boxH * 0.34), maxTextW);

    // Crisp bright sky-cyan subtitle (depth / biological details)
    ctx.fillStyle = '#7dd3fc';
    ctx.font = subFont;
    ctx.fillText(copy.subtitle, textX, boxY + Math.round(boxH * 0.72), maxTextW);
  }

  ctx.restore();
}
