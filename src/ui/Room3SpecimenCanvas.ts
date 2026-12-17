/**
 * Painterly watercolor-style <canvas> fallback illustrations for Room 3 Station B
 * ("Case Spotter & Summary Map").
 *
 * Used automatically whenever a case's attached watercolor JPG is unavailable
 * or fails to load — ensuring zero broken <img> icons, zero empty white boxes,
 * and zero answer spoilers before solving.
 */

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function drawWatercolorWash(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  angle: number,
  colorInner: string,
  colorOuter: string
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(1, ry / Math.max(1, rx));
  const g = ctx.createRadialGradient(0, 0, rx * 0.1, 0, 0, rx);
  g.addColorStop(0, colorInner);
  g.addColorStop(0.75, colorInner);
  g.addColorStop(1, colorOuter);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawOrganicBlob(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  rng: () => number,
  lobes = 14,
  wobble = 0.14
): void {
  const pts: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < lobes; i++) {
    const a = (i / lobes) * Math.PI * 2;
    const j = 1 + (rng() - 0.5) * 2 * wobble;
    pts.push({
      x: cx + Math.cos(a) * rx * j,
      y: cy + Math.sin(a) * ry * j,
    });
  }
  ctx.beginPath();
  for (let i = 0; i < pts.length; i++) {
    const cur = pts[i];
    const next = pts[(i + 1) % pts.length];
    const mx = (cur.x + next.x) * 0.5;
    const my = (cur.y + next.y) * 0.5;
    if (i === 0) {
      const prev = pts[pts.length - 1];
      ctx.moveTo((prev.x + cur.x) * 0.5, (prev.y + cur.y) * 0.5);
    }
    ctx.quadraticCurveTo(cur.x, cur.y, mx, my);
  }
  ctx.closePath();
}

function addPaperGrain(ctx: CanvasRenderingContext2D, w: number, h: number, rng: () => number, tint: string): void {
  ctx.save();
  ctx.fillStyle = tint;
  const specks = Math.min(900, Math.floor((w * h) / 700));
  for (let i = 0; i < specks; i++) {
    const x = rng() * w;
    const y = rng() * h;
    const r = 0.6 + rng() * 1.4;
    ctx.globalAlpha = 0.035 + rng() * 0.045;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Case 1: Golden-amber KOH watercolor wash with a central tight cluster of
 * thick-walled golden-brown rounded cells dividing in multiple planes
 * (muriform "copper-penny" morphology). No text spoilers.
 */
function renderCase1Sclerotic(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const rng = mulberry32(1013);

  // Warm golden-ochre paper wash
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#f9e39e');
  bg.addColorStop(0.5, '#f6d883');
  bg.addColorStop(1, '#efd078');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Soft mottled amber watercolor blooms
  for (let i = 0; i < 28; i++) {
    const x = rng() * w;
    const y = rng() * h;
    const rx = (0.06 + rng() * 0.14) * w;
    const ry = rx * (0.7 + rng() * 0.6);
    const warm = rng() > 0.45 ? 'rgba(204, 152, 56, 0.20)' : 'rgba(255, 245, 200, 0.28)';
    drawWatercolorWash(ctx, x, y, rx, ry, rng() * Math.PI, warm, 'rgba(235, 195, 105, 0)');
  }

  // Subtle darker sepia background smudges (KOH debris washes)
  const smudges = [
    [0.18, 0.16, 0.075],
    [0.36, 0.45, 0.055],
    [0.47, 0.78, 0.068],
    [0.62, 0.64, 0.048],
    [0.86, 0.22, 0.062],
    [0.31, 0.76, 0.052],
  ];
  for (const [sx, sy, sr] of smudges) {
    drawWatercolorWash(
      ctx,
      sx * w,
      sy * h,
      sr * w,
      sr * h * 0.9,
      rng() * Math.PI,
      'rgba(164, 114, 40, 0.24)',
      'rgba(164, 114, 40, 0)'
    );
  }

  // Faint diagonal keratin streak on lower right
  ctx.save();
  ctx.translate(w * 0.81, h * 0.75);
  ctx.rotate(-0.48);
  drawOrganicBlob(ctx, 0, 0, w * 0.055, h * 0.22, rng, 16, 0.1);
  ctx.fillStyle = 'rgba(182, 134, 48, 0.28)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(158, 110, 32, 0.25)';
  ctx.lineWidth = Math.max(1.2, w * 0.003);
  ctx.stroke();
  ctx.restore();

  // Scattered tiny bright refractive bubbles / oil droplets
  for (let i = 0; i < 42; i++) {
    const x = rng() * w;
    const y = rng() * h;
    const distCenter = Math.hypot((x - w * 0.5) / w, (y - h * 0.47) / h);
    if (distCenter < 0.15) continue;
    const r = (0.004 + rng() * 0.009) * Math.min(w, h);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 250, 224, 0.78)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(168, 120, 36, 0.48)';
    ctx.lineWidth = Math.max(1, r * 0.35);
    ctx.stroke();
  }

  // Central cluster of 5 overlapping thick-walled golden-brown muriform cells
  const baseR = Math.min(w, h) * 0.048;
  const cx = w * 0.51;
  const cy = h * 0.46;
  const cells = [
    { dx: 0.72, dy: 0.52, r: 0.96, rot: 0.4 },
    { dx: -0.68, dy: 0.72, r: 1.0, rot: -0.25 },
    { dx: 0.12, dy: 0.78, r: 1.04, rot: 0.15 },
    { dx: -0.45, dy: -0.35, r: 0.95, rot: -0.4 },
    { dx: -0.05, dy: -0.78, r: 1.06, rot: 0.3 },
  ];

  // Soft shadow halo under the cluster
  drawWatercolorWash(
    ctx,
    cx,
    cy + baseR * 0.2,
    baseR * 2.5,
    baseR * 2.3,
    0,
    'rgba(128, 76, 18, 0.22)',
    'rgba(128, 76, 18, 0)'
  );

  for (const cell of cells) {
    const x = cx + cell.dx * baseR;
    const y = cy + cell.dy * baseR;
    const r = baseR * cell.r;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(cell.rot);

    // Translucent golden-chestnut body
    const fillGrad = ctx.createRadialGradient(-r * 0.22, -r * 0.22, r * 0.1, 0, 0, r);
    fillGrad.addColorStop(0, 'rgba(242, 188, 74, 0.76)');
    fillGrad.addColorStop(0.65, 'rgba(204, 118, 22, 0.80)');
    fillGrad.addColorStop(1, 'rgba(132, 62, 8, 0.92)');

    drawOrganicBlob(ctx, 0, 0, r, r * 0.94, rng, 14, 0.06);
    ctx.fillStyle = fillGrad;
    ctx.fill();

    // Thick dark chestnut double wall
    ctx.strokeStyle = 'rgba(92, 38, 6, 0.92)';
    ctx.lineWidth = Math.max(2.2, r * 0.14);
    ctx.stroke();

    // Inner bright amber wall highlight
    drawOrganicBlob(ctx, 0, 0, r * 0.78, r * 0.73, rng, 12, 0.05);
    ctx.strokeStyle = 'rgba(250, 210, 118, 0.65)';
    ctx.lineWidth = Math.max(1.2, r * 0.07);
    ctx.stroke();

    // Internal muriform cross-septation lines (multi-plane division)
    ctx.strokeStyle = 'rgba(98, 42, 8, 0.78)';
    ctx.lineWidth = Math.max(1.4, r * 0.085);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-r * 0.72, -r * 0.05);
    ctx.quadraticCurveTo(0, r * 0.1, r * 0.72, r * 0.02);
    ctx.moveTo(r * 0.04, -r * 0.68);
    ctx.quadraticCurveTo(-r * 0.08, 0, r * 0.08, r * 0.68);
    ctx.stroke();

    ctx.restore();
  }

  addPaperGrain(ctx, w, h, rng, '#7a5114');
}

/**
 * Case 2: Pale off-white/lavender biopsy watercolor wash with scattered
 * purple-plum inflammatory nuclei and a central radiating magenta-rose
 * eosinophilic star-like rim around a pale central yeast cell. No spoilers.
 */
function renderCase2Asteroid(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const rng = mulberry32(2027);

  // Soft tissue off-white / pale blush paper background
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#fbf8fa');
  bg.addColorStop(0.5, '#f8f2f7');
  bg.addColorStop(1, '#f4ebf4');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Soft pale lilac/pink cytoplasmic watercolor washes around periphery
  for (let i = 0; i < 36; i++) {
    const x = rng() * w;
    const y = rng() * h;
    const dist = Math.hypot((x - w * 0.54) / w, (y - h * 0.46) / h);
    if (dist < 0.2) continue;
    const rx = (0.04 + rng() * 0.09) * w;
    const ry = rx * (0.65 + rng() * 0.6);
    drawWatercolorWash(
      ctx,
      x,
      y,
      rx,
      ry,
      rng() * Math.PI,
      'rgba(182, 126, 178, 0.16)',
      'rgba(182, 126, 178, 0)'
    );
  }

  // Scattered deep plum/violet polymorphonuclear nuclei clusters
  const minDim = Math.min(w, h);
  for (let i = 0; i < 62; i++) {
    const x = (0.03 + rng() * 0.94) * w;
    const y = (0.03 + rng() * 0.94) * h;
    const dist = Math.hypot((x - w * 0.54) / w, (y - h * 0.46) / h);
    if (dist < 0.22) continue;

    // Pale pink-lavender cytoplasmic halo
    const haloR = (0.018 + rng() * 0.022) * minDim;
    drawWatercolorWash(
      ctx,
      x,
      y,
      haloR * 1.4,
      haloR * 1.3,
      rng() * Math.PI,
      'rgba(196, 140, 190, 0.22)',
      'rgba(196, 140, 190, 0)'
    );

    // 2 to 4 dark plum nuclear lobes
    const lobeCount = 2 + Math.floor(rng() * 3);
    for (let l = 0; l < lobeCount; l++) {
      const a = rng() * Math.PI * 2;
      const d = rng() * haloR * 0.55;
      const lx = x + Math.cos(a) * d;
      const ly = y + Math.sin(a) * d;
      const lr = (0.009 + rng() * 0.011) * minDim;
      drawOrganicBlob(ctx, lx, ly, lr, lr * (0.8 + rng() * 0.35), rng, 8, 0.15);
      const g = ctx.createRadialGradient(lx - lr * 0.2, ly - lr * 0.2, lr * 0.1, lx, ly, lr);
      g.addColorStop(0, 'rgba(132, 34, 102, 0.85)');
      g.addColorStop(1, 'rgba(68, 16, 66, 0.92)');
      ctx.fillStyle = g;
      ctx.fill();
    }
  }

  // Central radiating eosinophilic star-like body
  const cx = w * 0.55;
  const cy = h * 0.45;
  const rayBase = minDim * 0.19;

  // Soft rose aura behind the star
  drawWatercolorWash(
    ctx,
    cx,
    cy,
    rayBase * 1.15,
    rayBase * 1.1,
    0,
    'rgba(210, 82, 142, 0.16)',
    'rgba(210, 82, 142, 0)'
  );

  // 16 tapered watercolor rays radiating outward
  const rayCount = 16;
  for (let i = 0; i < rayCount; i++) {
    const baseAngle = (i / rayCount) * Math.PI * 2 + (rng() - 0.5) * 0.12;
    const len = rayBase * (0.72 + rng() * 0.45);
    const halfW = minDim * (0.017 + rng() * 0.011);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(baseAngle);

    ctx.beginPath();
    ctx.moveTo(minDim * 0.025, -halfW * 0.65);
    ctx.quadraticCurveTo(len * 0.55, -halfW * 1.05, len, (rng() - 0.5) * halfW * 0.4);
    ctx.quadraticCurveTo(len * 0.55, halfW * 1.05, minDim * 0.025, halfW * 0.65);
    ctx.closePath();

    const rg = ctx.createLinearGradient(minDim * 0.02, 0, len, 0);
    rg.addColorStop(0, 'rgba(148, 22, 86, 0.88)');
    rg.addColorStop(0.55, 'rgba(194, 54, 122, 0.76)');
    rg.addColorStop(1, 'rgba(156, 30, 92, 0.84)');
    ctx.fillStyle = rg;
    ctx.fill();

    // Watercolor pigment-pooled edge
    ctx.strokeStyle = 'rgba(128, 18, 72, 0.45)';
    ctx.lineWidth = Math.max(1, minDim * 0.0025);
    ctx.stroke();
    ctx.restore();
  }

  // Central round translucent yeast cell with delicate pink-violet rim
  const yeastR = minDim * 0.038;
  drawOrganicBlob(ctx, cx, cy, yeastR, yeastR * 0.96, rng, 14, 0.06);
  const yg = ctx.createRadialGradient(cx - yeastR * 0.2, cy - yeastR * 0.2, yeastR * 0.1, cx, cy, yeastR);
  yg.addColorStop(0, 'rgba(255, 245, 250, 0.94)');
  yg.addColorStop(0.7, 'rgba(236, 186, 214, 0.88)');
  yg.addColorStop(1, 'rgba(164, 52, 108, 0.90)');
  ctx.fillStyle = yg;
  ctx.fill();
  ctx.strokeStyle = 'rgba(130, 26, 78, 0.85)';
  ctx.lineWidth = Math.max(1.6, minDim * 0.004);
  ctx.stroke();

  addPaperGrain(ctx, w, h, rng, '#5d2658');
}

/**
 * Case 3: Soft periwinkle-lavender and blush tissue watercolor background with
 * vivid magenta-crimson branching septate hyphae (PAS stain morphology).
 */
function renderCase3PasHyphae(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const rng = mulberry32(3037);

  // Soft blush-lavender tissue wash
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#e3d5f2');
  bg.addColorStop(0.45, '#f5d9ea');
  bg.addColorStop(1, '#f9e3ee');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Diagonal fibrous lavender/pink stroma washes
  for (let i = 0; i < 32; i++) {
    const x = rng() * w;
    const y = rng() * h;
    const rx = (0.1 + rng() * 0.22) * w;
    const ry = rx * (0.16 + rng() * 0.2);
    const col = rng() > 0.45 ? 'rgba(148, 128, 206, 0.18)' : 'rgba(232, 152, 192, 0.18)';
    drawWatercolorWash(ctx, x, y, rx, ry, -0.68 + (rng() - 0.5) * 0.2, col, 'rgba(220, 180, 220, 0)');
  }

  // Pale white tissue micro-vacuoles
  const minDim = Math.min(w, h);
  for (let i = 0; i < 24; i++) {
    const x = rng() * w;
    const y = rng() * h;
    const r = (0.016 + rng() * 0.028) * minDim;
    drawOrganicBlob(ctx, x, y, r, r * (0.75 + rng() * 0.4), rng, 10, 0.14);
    ctx.fillStyle = 'rgba(255, 252, 250, 0.65)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(196, 138, 174, 0.35)';
    ctx.lineWidth = Math.max(1, minDim * 0.002);
    ctx.stroke();
  }

  // Helper to paint an organic PAS-magenta septate hypha segment
  const drawHypha = (pts: Array<[number, number]>, thickness: number): void => {
    if (pts.length < 2) return;

    const tracePath = (): void => {
      ctx.beginPath();
      ctx.moveTo(pts[0][0] * w, pts[0][1] * h);
      for (let i = 1; i < pts.length - 1; i++) {
        const mx = ((pts[i][0] + pts[i + 1][0]) * 0.5) * w;
        const my = ((pts[i][1] + pts[i + 1][1]) * 0.5) * h;
        ctx.quadraticCurveTo(pts[i][0] * w, pts[i][1] * h, mx, my);
      }
      const last = pts[pts.length - 1];
      ctx.lineTo(last[0] * w, last[1] * h);
    };

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Outer crimson watercolor bleed edge
    tracePath();
    ctx.strokeStyle = 'rgba(182, 16, 78, 0.75)';
    ctx.lineWidth = thickness * 1.24;
    ctx.stroke();

    // Vivid magenta-pink body
    tracePath();
    ctx.strokeStyle = 'rgba(232, 54, 122, 0.85)';
    ctx.lineWidth = thickness * 0.9;
    ctx.stroke();

    // Inner translucent pink highlight
    tracePath();
    ctx.strokeStyle = 'rgba(255, 172, 206, 0.55)';
    ctx.lineWidth = thickness * 0.35;
    ctx.stroke();

    // Clear cross-wall septa along the hypha
    ctx.strokeStyle = 'rgba(142, 8, 58, 0.88)';
    ctx.lineWidth = Math.max(1.2, thickness * 0.16);
    for (let i = 0; i < pts.length - 1; i++) {
      const x1 = pts[i][0] * w;
      const y1 = pts[i][1] * h;
      const x2 = pts[i + 1][0] * w;
      const y2 = pts[i + 1][1] * h;
      const dx = x2 - x1;
      const dy = y2 - y1;
      const segLen = Math.hypot(dx, dy);
      if (segLen < 8) continue;
      const nx = -dy / segLen;
      const ny = dx / segLen;
      const septaCount = Math.max(1, Math.floor(segLen / (thickness * 2.4)));
      for (let s = 1; s <= septaCount; s++) {
        const t = s / (septaCount + 1);
        const sx = x1 + dx * t;
        const sy = y1 + dy * t;
        ctx.beginPath();
        ctx.moveTo(sx - nx * thickness * 0.48, sy - ny * thickness * 0.48);
        ctx.lineTo(sx + nx * thickness * 0.48, sy + ny * thickness * 0.48);
        ctx.stroke();
      }
    }
    ctx.restore();
  };

  const baseThick = minDim * 0.022;
  const hyphae: Array<{ pts: Array<[number, number]>; scale: number }> = [
    { pts: [[0.0, 0.72], [0.18, 0.62], [0.34, 0.55], [0.48, 0.36], [0.68, 0.27]], scale: 1.0 },
    { pts: [[0.28, 0.58], [0.36, 0.72], [0.58, 0.78], [0.76, 0.88], [0.92, 0.96]], scale: 0.95 },
    { pts: [[0.04, 0.84], [0.22, 0.76], [0.46, 0.66], [0.68, 0.58], [0.88, 0.46], [1.0, 0.42]], scale: 1.05 },
    { pts: [[0.52, 0.64], [0.66, 0.52], [0.82, 0.44], [0.87, 0.24], [0.84, 0.08]], scale: 0.9 },
    { pts: [[0.02, 0.56], [0.16, 0.46], [0.28, 0.34], [0.44, 0.24], [0.62, 0.14], [0.78, 0.04]], scale: 0.95 },
    { pts: [[0.42, 0.16], [0.58, 0.09], [0.72, 0.02]], scale: 0.8 },
    { pts: [[0.44, 0.74], [0.54, 0.86], [0.66, 0.96]], scale: 0.88 },
    { pts: [[0.14, 0.94], [0.32, 0.88], [0.50, 0.82]], scale: 0.85 },
    { pts: [[0.72, 0.56], [0.86, 0.66], [0.96, 0.78]], scale: 0.86 },
  ];

  for (const hPath of hyphae) {
    drawHypha(hPath.pts, baseThick * hPath.scale);
  }

  // Occasional small bulbous vesicles along hyphae
  const vesicles: Array<[number, number, number]> = [
    [0.52, 0.33, 0.032],
    [0.54, 0.72, 0.022],
    [0.72, 0.55, 0.024],
    [0.36, 0.64, 0.02],
  ];
  for (const [vx, vy, vr] of vesicles) {
    const r = vr * minDim;
    drawOrganicBlob(ctx, vx * w, vy * h, r, r * 0.9, rng, 10, 0.08);
    ctx.fillStyle = 'rgba(238, 104, 158, 0.78)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(176, 18, 76, 0.88)';
    ctx.lineWidth = Math.max(1.5, minDim * 0.004);
    ctx.stroke();
  }

  addPaperGrain(ctx, w, h, rng, '#8a2252');
}

/**
 * Case 4: Cold-press airy cobalt/periwinkle LCB watercolor wash with slender
 * background hyphae and a central erect bundled hyphal stalk topped with a
 * lush brush/bouquet of clustered ovoid royal-blue conidia.
 */
function renderCase4Graphium(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const rng = mulberry32(4049);
  const minDim = Math.min(w, h);

  // Pale cool paper wash
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#eef2fb');
  bg.addColorStop(0.5, '#e7eef9');
  bg.addColorStop(1, '#eae8f6');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Airy periwinkle-blue watercolor clouds
  for (let i = 0; i < 26; i++) {
    const x = rng() * w;
    const y = rng() * h;
    const rx = (0.08 + rng() * 0.16) * w;
    const ry = rx * (0.7 + rng() * 0.5);
    const col = rng() > 0.4 ? 'rgba(118, 146, 224, 0.16)' : 'rgba(156, 174, 236, 0.14)';
    drawWatercolorWash(ctx, x, y, rx, ry, rng() * Math.PI, col, 'rgba(140, 160, 230, 0)');
  }

  // Delicate meandering background cyan-blue hyphae
  const bgHyphae: Array<Array<[number, number]>> = [
    [[0.0, 0.28], [0.18, 0.44], [0.42, 0.58], [0.68, 0.72], [0.92, 0.88]],
    [[0.02, 0.64], [0.24, 0.54], [0.56, 0.48], [0.84, 0.34], [1.0, 0.24]],
    [[0.12, 0.04], [0.16, 0.28], [0.28, 0.52], [0.46, 0.74], [0.49, 0.98]],
    [[0.78, 0.02], [0.74, 0.26], [0.64, 0.52], [0.42, 0.78], [0.18, 0.96]],
  ];
  ctx.save();
  ctx.lineCap = 'round';
  for (const pts of bgHyphae) {
    ctx.beginPath();
    ctx.moveTo(pts[0][0] * w, pts[0][1] * h);
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(pts[i][0] * w, pts[i][1] * h);
    }
    ctx.strokeStyle = 'rgba(38, 128, 198, 0.52)';
    ctx.lineWidth = Math.max(1.6, minDim * 0.0055);
    ctx.stroke();
  }
  ctx.restore();

  // Central erect fused hyphal bundle (synnema stalk) sweeping from lower-right to upper-center
  const baseX = w * 0.62;
  const baseY = h * 0.74;
  const neckX = w * 0.47;
  const neckY = h * 0.38;
  const headX = w * 0.43;
  const headY = h * 0.24;

  // Draw 18 parallel fused cobalt-blue hyphal strands forming the stalk and fanning at the apex
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = -9; i <= 9; i++) {
    const t = i / 9;
    const bx = baseX + t * minDim * 0.022;
    const by = baseY + Math.abs(t) * minDim * 0.01;
    const nx = neckX + t * minDim * 0.036;
    const ny = neckY + t * minDim * 0.008;
    const tx = headX + t * minDim * 0.145;
    const ty = headY + (t * t) * minDim * 0.035 - minDim * 0.01;

    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.quadraticCurveTo(nx, ny, tx, ty);
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(18, 68, 196, 0.78)' : 'rgba(54, 118, 224, 0.65)';
    ctx.lineWidth = Math.max(1.3, minDim * 0.0045);
    ctx.stroke();
  }

  // Continuing basal bundle tail toward lower-right corner
  for (let i = -4; i <= 4; i++) {
    const t = i / 4;
    ctx.beginPath();
    ctx.moveTo(baseX + t * minDim * 0.014, baseY + t * minDim * 0.008);
    ctx.lineTo(w * 0.82 + t * minDim * 0.012, h * 0.90 + t * minDim * 0.008);
    ctx.strokeStyle = 'rgba(24, 92, 210, 0.65)';
    ctx.lineWidth = Math.max(1.2, minDim * 0.004);
    ctx.stroke();
  }
  ctx.restore();

  // Lush rounded apical bouquet of clustered ovoid royal-blue conidia
  const drawConidium = (x: number, y: number, ang: number, rx: number, ry: number): void => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    const shade = rng();
    ctx.fillStyle =
      shade > 0.5
        ? 'rgba(18, 86, 206, 0.88)'
        : shade > 0.2
          ? 'rgba(42, 126, 228, 0.84)'
          : 'rgba(12, 56, 166, 0.90)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(10, 44, 134, 0.55)';
    ctx.lineWidth = Math.max(0.7, minDim * 0.0016);
    ctx.stroke();
    ctx.restore();
  };

  // Dense apical dome of ~190 ovoid conidia
  const domeRx = minDim * 0.175;
  const domeRy = minDim * 0.145;
  for (let i = 0; i < 195; i++) {
    const a = rng() * Math.PI * 2;
    const rad = Math.sqrt(rng());
    const cx = headX + Math.cos(a) * domeRx * rad;
    const cy = headY - minDim * 0.02 + Math.sin(a) * domeRy * rad;
    const rx = minDim * (0.011 + rng() * 0.006);
    const ry = rx * (0.48 + rng() * 0.16);
    const angle = Math.atan2(cy - neckY, cx - neckX) + (rng() - 0.5) * 0.85;
    drawConidium(cx, cy, angle, rx, ry);
  }

  // Small scattered conidia along the stalk & basal cluster
  for (let i = 0; i < 24; i++) {
    const cx = w * (0.43 + (rng() - 0.5) * 0.12);
    const cy = h * (0.68 + (rng() - 0.5) * 0.10);
    const rx = minDim * (0.01 + rng() * 0.005);
    drawConidium(cx, cy, rng() * Math.PI, rx, rx * 0.55);
  }

  addPaperGrain(ctx, w, h, rng, '#1e3a8a');
}

/**
 * Renders a crisp, high-DPI painterly watercolor fallback illustration onto the
 * provided `<canvas>` for a Room 3 Station B case (`case_1` .. `case_4`).
 */
export function renderRoom3SpecimenCanvas(
  canvas: HTMLCanvasElement,
  caseId: string,
  logicalWidth: number,
  logicalHeight: number
): void {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.max(160, Math.round(logicalWidth));
  const h = Math.max(120, Math.round(logicalHeight));

  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);

  switch (caseId) {
    case 'case_1':
      renderCase1Sclerotic(ctx, w, h);
      break;
    case 'case_2':
      renderCase2Asteroid(ctx, w, h);
      break;
    case 'case_3':
      renderCase3PasHyphae(ctx, w, h);
      break;
    case 'case_4':
    default:
      renderCase4Graphium(ctx, w, h);
      break;
  }

  ctx.restore();
}
