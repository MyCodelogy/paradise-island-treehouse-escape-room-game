/**
 * Self-contained 2D pastel scientific SVG illustrations for Room 6, Station B
 * ("HYPHAL MORPHOLOGY CASES").
 *
 * Palette: pastel mint (#c8f2e3 / #64c7a9), lavender/plum (#d8c7f2 / #623f84),
 * turquoise/aqua (#b7eef2 / #3ca6b5), and soft-rose (#fce8ef / #d98ca8).
 */

export type HyphalSpecimenId =
  | 'case1_panel_a'
  | 'case1_panel_b'
  | 'case2_oral_panel';

interface Point {
  x: number;
  y: number;
}

/**
 * Helper: renders a septate hyphal segment with uniform parallel walls,
 * soft luminal highlight, and evenly spaced transverse septa.
 */
function renderSeptateSegment(
  p0: Point,
  p1: Point,
  width: number,
  septaCount: number,
  outerColor = '#5d3b7d',
  fillColor = '#e6daf8',
  highlightColor = '#f7f2ff'
): string {
  const dx = p1.x - p0.x;
  const dy = p1.y - p0.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const halfInner = Math.max(1.5, width * 0.34);

  const septaLines: string[] = [];
  for (let i = 1; i <= septaCount; i++) {
    const t = i / (septaCount + 1);
    const sx = p0.x + dx * t;
    const sy = p0.y + dy * t;
    const x1 = sx - nx * halfInner;
    const y1 = sy - ny * halfInner;
    const x2 = sx + nx * halfInner;
    const y2 = sy + ny * halfInner;
    septaLines.push(
      `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${outerColor}" stroke-width="2.1" stroke-linecap="butt"/>`
    );
  }

  // Slight offset inner specular line for tubular depth
  const hx0 = p0.x + nx * (width * 0.14);
  const hy0 = p0.y + ny * (width * 0.14);
  const hx1 = p1.x + nx * (width * 0.14);
  const hy1 = p1.y + ny * (width * 0.14);

  return `
    <g class="hypha-seg">
      <line x1="${p0.x}" y1="${p0.y}" x2="${p1.x}" y2="${p1.y}" stroke="rgba(164, 232, 224, 0.42)" stroke-width="${(width + 5).toFixed(1)}" stroke-linecap="round"/>
      <line x1="${p0.x}" y1="${p0.y}" x2="${p1.x}" y2="${p1.y}" stroke="${outerColor}" stroke-width="${width.toFixed(1)}" stroke-linecap="round"/>
      <line x1="${p0.x}" y1="${p0.y}" x2="${p1.x}" y2="${p1.y}" stroke="${fillColor}" stroke-width="${(width - 3.6).toFixed(1)}" stroke-linecap="round"/>
      <line x1="${hx0.toFixed(1)}" y1="${hy0.toFixed(1)}" x2="${hx1.toFixed(1)}" y2="${hy1.toFixed(1)}" stroke="${highlightColor}" stroke-width="${Math.max(1.2, width * 0.16).toFixed(1)}" stroke-linecap="round" opacity="0.72"/>
      ${septaLines.join('')}
    </g>
  `;
}

/**
 * Helper: renders a complete Aspergillus-like radiating conidial head
 * (conidiophore stalk + globose vesicle + radiating phialides + chains of conidia).
 */
function renderConidialHead(
  cx: number,
  cy: number,
  vesicleR: number,
  angleDeg: number,
  stalkLen: number,
  uid: string,
  scale = 1
): string {
  const rad = (angleDeg * Math.PI) / 180;
  const dirX = Math.cos(rad);
  const dirY = Math.sin(rad);
  const perpX = -dirY;
  const perpY = dirX;

  // Stalk extends opposite to head direction
  const baseX = cx - dirX * stalkLen;
  const baseY = cy - dirY * stalkLen;
  const stalkW = 14 * scale;

  // Build radiating phialides & conidial chains around upper ~280 deg of vesicle
  const phialideCount = 19;
  const startA = angleDeg - 138;
  const endA = angleDeg + 138;
  const phialides: string[] = [];
  const chains: string[] = [];

  for (let i = 0; i < phialideCount; i++) {
    const frac = i / (phialideCount - 1);
    const aDeg = startA + frac * (endA - startA);
    const a = (aDeg * Math.PI) / 180;
    const ux = Math.cos(a);
    const uy = Math.sin(a);

    // Flask-shaped phialide seated on vesicle rim
    const pStartR = vesicleR - 1.5;
    const pLen = 17 * scale;
    const pMidX = cx + ux * (pStartR + pLen * 0.5);
    const pMidY = cy + uy * (pStartR + pLen * 0.5);
    phialides.push(
      `<ellipse cx="${pMidX.toFixed(1)}" cy="${pMidY.toFixed(1)}" rx="${(pLen * 0.54).toFixed(1)}" ry="${(3.8 * scale).toFixed(1)}" transform="rotate(${aDeg.toFixed(1)} ${pMidX.toFixed(1)} ${pMidY.toFixed(1)})" fill="url(#${uid}-phialide)" stroke="#3e5f7a" stroke-width="${(1.35 * scale).toFixed(2)}"/>`
    );

    // Chain of 4-6 spherical conidia radiating outward
    const chainLen = 4 + ((i * 3 + 1) % 3); // deterministic 4..6
    const conidiaR = 4.3 * scale;
    for (let k = 0; k < chainLen; k++) {
      // Gentle deterministic curve as chain extends
      const curveOffset = Math.sin(i * 1.7 + k * 0.55) * (k * 1.15 * scale);
      const dist = pStartR + pLen + conidiaR * 1.05 + k * (conidiaR * 2.02);
      const spX = cx + ux * dist - uy * curveOffset;
      const spY = cy + uy * dist + ux * curveOffset;
      const fillRef =
        (i + k) % 3 === 0
          ? `url(#${uid}-conidia-mint)`
          : (i + k) % 3 === 1
            ? `url(#${uid}-conidia-aqua)`
            : `url(#${uid}-conidia-lav)`;
      chains.push(
        `<circle cx="${spX.toFixed(1)}" cy="${spY.toFixed(1)}" r="${conidiaR.toFixed(1)}" fill="${fillRef}" stroke="#335b70" stroke-width="${(1.2 * scale).toFixed(2)}"/>`
      );
    }
  }

  // Foot cell cross-hypha at base of stalk
  const footX1 = baseX - perpX * (38 * scale);
  const footY1 = baseY - perpY * (38 * scale);
  const footX2 = baseX + perpX * (42 * scale);
  const footY2 = baseY + perpY * (42 * scale);

  return `
    <g class="conidial-head">
      <!-- Basal foot-cell hypha -->
      <line x1="${footX1.toFixed(1)}" y1="${footY1.toFixed(1)}" x2="${footX2.toFixed(1)}" y2="${footY2.toFixed(1)}" stroke="#316178" stroke-width="${(12 * scale).toFixed(1)}" stroke-linecap="round"/>
      <line x1="${footX1.toFixed(1)}" y1="${footY1.toFixed(1)}" x2="${footX2.toFixed(1)}" y2="${footY2.toFixed(1)}" stroke="#c7f0f4" stroke-width="${(7.8 * scale).toFixed(1)}" stroke-linecap="round"/>

      <!-- Conidiophore stalk -->
      <line x1="${baseX.toFixed(1)}" y1="${baseY.toFixed(1)}" x2="${cx.toFixed(1)}" y2="${cy.toFixed(1)}" stroke="rgba(120, 212, 224, 0.35)" stroke-width="${(stalkW + 7).toFixed(1)}" stroke-linecap="round"/>
      <line x1="${baseX.toFixed(1)}" y1="${baseY.toFixed(1)}" x2="${cx.toFixed(1)}" y2="${cy.toFixed(1)}" stroke="#2d5f78" stroke-width="${stalkW.toFixed(1)}" stroke-linecap="round"/>
      <line x1="${baseX.toFixed(1)}" y1="${baseY.toFixed(1)}" x2="${cx.toFixed(1)}" y2="${cy.toFixed(1)}" stroke="url(#${uid}-stalk)" stroke-width="${(stalkW - 4.2 * scale).toFixed(1)}" stroke-linecap="round"/>
      <!-- Specular sheen on stalk -->
      <line x1="${(baseX + perpX * 2.1 * scale).toFixed(1)}" y1="${(baseY + perpY * 2.1 * scale).toFixed(1)}" x2="${(cx + perpX * 2.1 * scale).toFixed(1)}" y2="${(cy + perpY * 2.1 * scale).toFixed(1)}" stroke="#effdff" stroke-width="${(2.1 * scale).toFixed(1)}" stroke-linecap="round" opacity="0.72"/>

      <!-- Radiating conidial chains -->
      <g class="conidial-chains">${chains.join('')}</g>

      <!-- Radiating phialides -->
      <g class="phialides">${phialides.join('')}</g>

      <!-- Swollen globose vesicle -->
      <circle cx="${cx}" cy="${cy}" r="${vesicleR}" fill="url(#${uid}-vesicle)" stroke="#2b5a73" stroke-width="${(2.6 * scale).toFixed(2)}"/>
      <!-- Subtle cellular stippling + glassy highlight on vesicle -->
      <ellipse cx="${(cx - vesicleR * 0.28).toFixed(1)}" cy="${(cy - vesicleR * 0.28).toFixed(1)}" rx="${(vesicleR * 0.34).toFixed(1)}" ry="${(vesicleR * 0.2).toFixed(1)}" transform="rotate(-32 ${(cx - vesicleR * 0.28).toFixed(1)} ${(cy - vesicleR * 0.28).toFixed(1)})" fill="#ffffff" opacity="0.52"/>
      <circle cx="${(cx + vesicleR * 0.22).toFixed(1)}" cy="${(cy + vesicleR * 0.16).toFixed(1)}" r="${(2.4 * scale).toFixed(1)}" fill="#3d7491" opacity="0.28"/>
      <circle cx="${(cx - vesicleR * 0.08).toFixed(1)}" cy="${(cy + vesicleR * 0.32).toFixed(1)}" r="${(2.0 * scale).toFixed(1)}" fill="#3d7491" opacity="0.24"/>
    </g>
  `;
}

/**
 * Case 1 — Panel A: Pulmonary Needle Biopsy Tissue Section
 * Uniform septate hyphae with clear transverse septa and ~45° acute-angle dichotomous branching.
 */
function renderCase1PanelA(uid: string): string {
  // Primary arborizing tree with repeated ~45° acute dichotomous forks
  const segments: Array<[Point, Point, number, number]> = [
    // Trunk 1 (lower-left sweeping upward-right)
    [{ x: 46, y: 298 }, { x: 126, y: 232 }, 11.2, 3],
    // First 45° fork at (126, 232): upper branch (-62°) & right branch (-18°) -> ~44° angle
    [{ x: 126, y: 232 }, { x: 168, y: 152 }, 11.0, 3],
    [{ x: 126, y: 232 }, { x: 222, y: 201 }, 11.0, 3],

    // Second 45° fork off (168, 152): upper-left (-85°) & upper-right (-40°) -> 45°
    [{ x: 168, y: 152 }, { x: 160, y: 58 }, 10.6, 3],
    [{ x: 168, y: 152 }, { x: 238, y: 92 }, 10.6, 3],

    // Third 45° fork off (238, 92): upward (-64°) & rightward (-20°) -> 44°
    [{ x: 238, y: 92 }, { x: 274, y: 26 }, 10.2, 2],
    [{ x: 238, y: 92 }, { x: 318, y: 63 }, 10.2, 2],

    // Second 45° fork off (222, 201): upper-right (-40°) & lower-right (+5°) -> 45°
    [{ x: 222, y: 201 }, { x: 304, y: 132 }, 10.8, 3],
    [{ x: 222, y: 201 }, { x: 326, y: 210 }, 10.8, 3],

    // Third 45° fork off (304, 132): upper-right (-62°) & right (-17°) -> 45°
    [{ x: 304, y: 132 }, { x: 344, y: 56 }, 10.2, 2],
    [{ x: 304, y: 132 }, { x: 396, y: 104 }, 10.2, 3],

    // Third 45° fork off (326, 210): upper-right (-18°) & lower-right (+27°) -> 45°
    [{ x: 326, y: 210 }, { x: 408, y: 184 }, 10.4, 2],
    [{ x: 326, y: 210 }, { x: 402, y: 249 }, 10.4, 2],

    // Secondary hyphal cluster entering from left-top with clean 45° Y-fork
    [{ x: 24, y: 148 }, { x: 86, y: 118 }, 10.4, 2],
    [{ x: 86, y: 118 }, { x: 118, y: 48 }, 10.2, 2],
    [{ x: 86, y: 118 }, { x: 146, y: 105 }, 10.2, 2],

    // Lower-right secondary branch with clean 45° Y-fork
    [{ x: 184, y: 318 }, { x: 254, y: 280 }, 10.6, 2],
    [{ x: 254, y: 280 }, { x: 312, y: 244 }, 10.2, 2],
    [{ x: 254, y: 280 }, { x: 332, y: 294 }, 10.2, 2],
  ];

  // Background pastel tissue cells (alveolar walls, pink stroma, lavender nuclei)
  const tissueCells = [
    { cx: 64, cy: 62, rx: 38, ry: 26, rot: -15, fill: '#f8dce8' },
    { cx: 196, cy: 48, rx: 46, ry: 28, rot: 12, fill: '#ebe1f8' },
    { cx: 368, cy: 52, rx: 44, ry: 30, rot: -18, fill: '#dff6f2' },
    { cx: 74, cy: 204, rx: 42, ry: 32, rot: 22, fill: '#f9e1eb' },
    { cx: 286, cy: 172, rx: 48, ry: 34, rot: -10, fill: '#e6f7f5' },
    { cx: 392, cy: 262, rx: 44, ry: 30, rot: 16, fill: '#f6dceb' },
    { cx: 132, cy: 288, rx: 46, ry: 26, rot: -8, fill: '#ece2f9' },
    { cx: 258, cy: 306, rx: 40, ry: 24, rot: 14, fill: '#e0f5ef' },
  ];

  const nuclei = [
    { cx: 58, cy: 58, r: 6.5 },
    { cx: 205, cy: 44, r: 5.5 },
    { cx: 378, cy: 46, r: 6.0 },
    { cx: 66, cy: 214, r: 6.2 },
    { cx: 376, cy: 158, r: 5.4 },
    { cx: 104, cy: 286, r: 5.8 },
    { cx: 374, cy: 282, r: 6.0 },
    { cx: 208, cy: 266, r: 5.2 },
    { cx: 48, cy: 108, r: 4.8 },
    { cx: 402, cy: 76, r: 5.2 },
  ];

  return `
    <svg viewBox="0 0 440 330" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Pulmonary tissue biopsy showing uniform septate hyphae with acute 45 degree dichotomous branching">
      <defs>
        <clipPath id="${uid}-clip">
          <rect width="440" height="330"/>
        </clipPath>
        <radialGradient id="${uid}-bg" cx="48%" cy="46%" r="68%">
          <stop offset="0%" stop-color="#fff7fa"/>
          <stop offset="58%" stop-color="#faeef5"/>
          <stop offset="100%" stop-color="#eedef2"/>
        </radialGradient>
        <radialGradient id="${uid}-vig" cx="50%" cy="50%" r="62%">
          <stop offset="68%" stop-color="rgba(72, 46, 102, 0)"/>
          <stop offset="100%" stop-color="rgba(72, 46, 102, 0.14)"/>
        </radialGradient>
      </defs>

      <g clip-path="url(#${uid}-clip)">
        <!-- Soft pastel histopathology tissue background -->
        <rect width="440" height="330" fill="url(#${uid}-bg)"/>

        <!-- Subtle collagen/alveolar tissue wisps -->
        <g opacity="0.55">
          ${tissueCells
            .map(
              (c) =>
                `<ellipse cx="${c.cx}" cy="${c.cy}" rx="${c.rx}" ry="${c.ry}" transform="rotate(${c.rot} ${c.cx} ${c.cy})" fill="${c.fill}" stroke="#e3c5dc" stroke-width="1.2"/>`
            )
            .join('')}
          <path d="M-10 86 Q110 112 220 74 T450 96" fill="none" stroke="#eac8dc" stroke-width="7" opacity="0.45"/>
          <path d="M-10 248 Q125 224 252 260 T450 232" fill="none" stroke="#d8efe9" stroke-width="8" opacity="0.48"/>
        </g>

        <!-- Faint inflammatory cell nuclei -->
        <g opacity="0.42">
          ${nuclei
            .map(
              (n) =>
                `<circle cx="${n.cx}" cy="${n.cy}" r="${n.r}" fill="#b796d4" stroke="#8f6eb0" stroke-width="1.1"/>`
            )
            .join('')}
        </g>

        <!-- Deeper out-of-focus background hyphal plane -->
        <g opacity="0.28">
          ${renderSeptateSegment({ x: 30, y: 245 }, { x: 112, y: 184 }, 9.5, 2, '#7d629c', '#ece3fa', '#ffffff')}
          ${renderSeptateSegment({ x: 112, y: 184 }, { x: 190, y: 164 }, 9.5, 2, '#7d629c', '#ece3fa', '#ffffff')}
          ${renderSeptateSegment({ x: 112, y: 184 }, { x: 158, y: 112 }, 9.5, 2, '#7d629c', '#ece3fa', '#ffffff')}
        </g>

        <!-- Crisp foreground uniform septate hyphae with ~45° dichotomous branching -->
        <g>
          ${segments
            .map(([a, b, w, s]) => renderSeptateSegment(a, b, w, s))
            .join('')}
        </g>

        <!-- Subtle optical microscope field vignette -->
        <rect width="440" height="330" fill="url(#${uid}-vig)"/>

        <!-- Crisp laboratory scale bar (20 µm) -->
        <g transform="translate(334, 300)">
          <rect x="-8" y="-12" width="92" height="22" rx="7" fill="rgba(255, 250, 246, 0.88)" stroke="#c7b6dc" stroke-width="1.2"/>
          <line x1="2" y1="3" x2="40" y2="3" stroke="#472c66" stroke-width="2.4" stroke-linecap="round"/>
          <line x1="2" y1="-1" x2="2" y2="6" stroke="#472c66" stroke-width="1.8"/>
          <line x1="40" y1="-1" x2="40" y2="6" stroke="#472c66" stroke-width="1.8"/>
          <text x="46" y="6" font-family="ui-sans-serif, system-ui, sans-serif" font-size="10.5" font-weight="700" fill="#472c66">20 µm</text>
        </g>
      </g>
    </svg>
  `;
}

/**
 * Case 1 — Panel B: Lactophenol Cotton Blue (LCB) Mount
 * Conidiophore stalk ending in a round vesicle with radiating phialides and chains of conidia.
 */
function renderCase1PanelB(uid: string): string {
  // Scattered loose conidia drifting in the aqua LCB mounting fluid
  const looseConidia = [
    { x: 64, y: 74, r: 4.1, c: '#74cad3' },
    { x: 86, y: 52, r: 3.6, c: '#9483c9' },
    { x: 312, y: 52, r: 4.0, c: '#6ecfb7' },
    { x: 386, y: 88, r: 3.8, c: '#74cad3' },
    { x: 398, y: 172, r: 4.2, c: '#9483c9' },
    { x: 76, y: 242, r: 3.9, c: '#6ecfb7' },
    { x: 248, y: 268, r: 4.1, c: '#74cad3' },
    { x: 266, y: 254, r: 3.5, c: '#9483c9' },
    { x: 112, y: 288, r: 3.8, c: '#74cad3' },
    { x: 368, y: 252, r: 3.9, c: '#6ecfb7' },
  ];

  return `
    <svg viewBox="0 0 440 330" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Lactophenol cotton blue mount showing conidiophore stalk, round vesicle, radiating phialides, and chains of conidia">
      <defs>
        <radialGradient id="${uid}-lcb-bg" cx="46%" cy="44%" r="70%">
          <stop offset="0%" stop-color="#f5feff"/>
          <stop offset="55%" stop-color="#dff8fb"/>
          <stop offset="100%" stop-color="#c3edf4"/>
        </radialGradient>
        <linearGradient id="${uid}-stalk" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#87d2e0"/>
          <stop offset="48%" stop-color="#daf8fb"/>
          <stop offset="100%" stop-color="#69b8ca"/>
        </linearGradient>
        <radialGradient id="${uid}-vesicle" cx="36%" cy="32%" r="68%">
          <stop offset="0%" stop-color="#ecfdff"/>
          <stop offset="48%" stop-color="#88d3e3"/>
          <stop offset="86%" stop-color="#539cb5"/>
          <stop offset="100%" stop-color="#3b7894"/>
        </radialGradient>
        <linearGradient id="${uid}-phialide" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#76b8d1"/>
          <stop offset="55%" stop-color="#b4a3e0"/>
          <stop offset="100%" stop-color="#6e5a9e"/>
        </linearGradient>
        <radialGradient id="${uid}-conidia-aqua" cx="35%" cy="32%" r="68%">
          <stop offset="0%" stop-color="#e3fbff"/>
          <stop offset="55%" stop-color="#5cc0d0"/>
          <stop offset="100%" stop-color="#307b94"/>
        </radialGradient>
        <radialGradient id="${uid}-conidia-mint" cx="35%" cy="32%" r="68%">
          <stop offset="0%" stop-color="#ebfff7"/>
          <stop offset="55%" stop-color="#5ccca9"/>
          <stop offset="100%" stop-color="#2e8772"/>
        </radialGradient>
        <radialGradient id="${uid}-conidia-lav" cx="35%" cy="32%" r="68%">
          <stop offset="0%" stop-color="#f3ecff"/>
          <stop offset="55%" stop-color="#9e85d6"/>
          <stop offset="100%" stop-color="#5e4596"/>
        </radialGradient>
        <radialGradient id="${uid}-vig" cx="50%" cy="50%" r="64%">
          <stop offset="68%" stop-color="rgba(32, 82, 104, 0)"/>
          <stop offset="100%" stop-color="rgba(32, 82, 104, 0.16)"/>
        </radialGradient>
      </defs>

      <!-- Soft aqua LCB mounting fluid background -->
      <rect width="440" height="330" fill="url(#${uid}-lcb-bg)"/>

      <!-- Subtle out-of-focus background mycelial mat -->
      <g opacity="0.28">
        <path d="M-12 282 Q96 254 202 276 T452 244" fill="none" stroke="#478ea3" stroke-width="8" stroke-linecap="round"/>
        <path d="M-12 282 Q96 254 202 276 T452 244" fill="none" stroke="#dcf8fc" stroke-width="4.2" stroke-linecap="round"/>
        <path d="M18 312 Q140 296 268 314 T452 292" fill="none" stroke="#6d5c9e" stroke-width="6.5" stroke-linecap="round"/>
        <circle cx="90" cy="112" r="44" fill="#c7f2eb" opacity="0.45"/>
        <circle cx="356" cy="222" r="52" fill="#d9cef5" opacity="0.35"/>
      </g>

      <!-- Secondary smaller conidial head (upper-right) for natural microscopy depth -->
      <g opacity="0.88">
        ${renderConidialHead(330, 128, 22, -62, 152, uid, 0.78)}
      </g>

      <!-- Hero primary conidial head (center-left) -->
      ${renderConidialHead(168, 134, 30, -96, 174, uid, 1.0)}

      <!-- Drifting free conidia -->
      <g>
        ${looseConidia
          .map(
            (s) =>
              `<circle cx="${s.x}" cy="${s.y}" r="${s.r}" fill="${s.c}" stroke="#2f5f75" stroke-width="1.2" opacity="0.82"/>`
          )
          .join('')}
      </g>

      <!-- Subtle optical microscope vignette -->
      <rect width="440" height="330" fill="url(#${uid}-vig)"/>

      <!-- Scale bar (20 µm) -->
      <g transform="translate(342, 304)">
        <rect x="-8" y="-12" width="88" height="22" rx="7" fill="rgba(255, 253, 250, 0.86)" stroke="#86cdd8" stroke-width="1.2"/>
        <line x1="2" y1="3" x2="42" y2="3" stroke="#24576e" stroke-width="2.4" stroke-linecap="round"/>
        <line x1="2" y1="-1" x2="2" y2="6" stroke="#24576e" stroke-width="1.8"/>
        <line x1="42" y1="-1" x2="42" y2="6" stroke="#24576e" stroke-width="1.8"/>
        <text x="48" y="6" font-family="ui-sans-serif, system-ui, sans-serif" font-size="10.5" font-weight="700" fill="#24576e">20 µm</text>
      </g>
    </svg>
  `;
}

/**
 * Case 2 — Oral Mucosal Specimen (Mucorales / Mucormycosis)
 * Broad, variable-width, folded ribbon-like non-septate (pauciseptate) hyphae
 * with irregular ~90° right-angle branching and a subtle scientific pointer arrow.
 */
function renderCase2OralPanel(uid: string): string {
  const stromaBlobs = [
    { cx: 70, cy: 62, rx: 56, ry: 34, rot: -14, fill: '#f8dbe7' },
    { cx: 222, cy: 48, rx: 64, ry: 30, rot: 8, fill: '#ece0f9' },
    { cx: 386, cy: 66, rx: 54, ry: 34, rot: -16, fill: '#dff6f2' },
    { cx: 88, cy: 256, rx: 62, ry: 36, rot: 14, fill: '#f7d9e6' },
    { cx: 318, cy: 266, rx: 66, ry: 36, rot: -12, fill: '#e8def7' },
    { cx: 404, cy: 192, rx: 48, ry: 38, rot: 18, fill: '#e0f5ef' },
  ];

  const nuclei = [
    { cx: 48, cy: 52, r: 6.2 },
    { cx: 112, cy: 76, r: 5.5 },
    { cx: 368, cy: 48, r: 6.0 },
    { cx: 404, cy: 102, r: 5.4 },
    { cx: 56, cy: 274, r: 6.4 },
    { cx: 136, cy: 292, r: 5.2 },
    { cx: 392, cy: 278, r: 6.0 },
    { cx: 346, cy: 294, r: 5.6 },
    { cx: 264, cy: 56, r: 5.0 },
  ];

  return `
    <svg viewBox="0 0 440 330" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Oral mucosal tissue biopsy showing broad, folded, ribbon-like non-septate hyphae with irregular 90 degree right-angle branching">
      <defs>
        <clipPath id="${uid}-clip">
          <rect width="440" height="330"/>
        </clipPath>
        <radialGradient id="${uid}-bg" cx="50%" cy="48%" r="70%">
          <stop offset="0%" stop-color="#fff6f9"/>
          <stop offset="56%" stop-color="#f9edf4"/>
          <stop offset="100%" stop-color="#ece0f2"/>
        </radialGradient>
        <linearGradient id="${uid}-ribbon-main" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#f3e6fc"/>
          <stop offset="48%" stop-color="#e2cdf6"/>
          <stop offset="100%" stop-color="#cbb0ea"/>
        </linearGradient>
        <linearGradient id="${uid}-ribbon-vert" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#f5e9fd"/>
          <stop offset="52%" stop-color="#dfd0f7"/>
          <stop offset="100%" stop-color="#c3ace6"/>
        </linearGradient>
        <linearGradient id="${uid}-ribbon-teal" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#e5f8f7"/>
          <stop offset="50%" stop-color="#d8cbf2"/>
          <stop offset="100%" stop-color="#bea7e2"/>
        </linearGradient>
        <radialGradient id="${uid}-vig" cx="50%" cy="50%" r="64%">
          <stop offset="68%" stop-color="rgba(70, 42, 98, 0)"/>
          <stop offset="100%" stop-color="rgba(70, 42, 98, 0.14)"/>
        </radialGradient>
      </defs>

      <g clip-path="url(#${uid}-clip)">
        <!-- Soft pastel oral mucosal tissue background -->
        <rect width="440" height="330" fill="url(#${uid}-bg)"/>

        <!-- Mucosal stroma & necrotic ulcerated tissue backdrop -->
        <g opacity="0.56">
          ${stromaBlobs
            .map(
              (b) =>
                `<ellipse cx="${b.cx}" cy="${b.cy}" rx="${b.rx}" ry="${b.ry}" transform="rotate(${b.rot} ${b.cx} ${b.cy})" fill="${b.fill}" stroke="#e3c4da" stroke-width="1.2"/>`
            )
            .join('')}
          <path d="M-12 118 Q135 92 260 128 T456 106" fill="none" stroke="#ebd0e0" stroke-width="10" opacity="0.45"/>
          <path d="M-12 224 Q148 252 292 214 T456 238" fill="none" stroke="#d5f0ea" stroke-width="11" opacity="0.48"/>
        </g>

        <!-- Background inflammatory nuclei -->
        <g opacity="0.4">
          ${nuclei
            .map(
              (n) =>
                `<circle cx="${n.cx}" cy="${n.cy}" r="${n.r}" fill="#b38fd1" stroke="#855fa8" stroke-width="1.1"/>`
            )
            .join('')}
        </g>

        <!-- Out-of-focus deep ribbon hypha -->
        <g opacity="0.3">
          <path d="M22 252 C92 238 158 268 234 250 C292 236 356 262 426 242 L422 268 C354 286 292 262 232 276 C158 292 94 264 26 278 Z" fill="#d9c6ef" stroke="#7c5b9e" stroke-width="2.2"/>
        </g>

        <!-- HERO BROAD RIBBON-LIKE NON-SEPTATE HYPHAE WITH ~90° RIGHT-ANGLE BRANCHING -->
        <g stroke-linejoin="round" stroke-linecap="round">
          <!-- Soft mint-turquoise tissue halo beneath ribbons -->
          <path d="M-10 182 C70 166 132 192 206 184 C274 176 346 196 448 178" fill="none" stroke="rgba(148, 226, 218, 0.36)" stroke-width="40"/>
          <path d="M196 176 C192 126 206 78 194 12" fill="none" stroke="rgba(148, 226, 218, 0.34)" stroke-width="34"/>

          <!-- 1) Upper-right 90° secondary branch emerging from vertical trunk -->
          <path
            d="M204 82 C254 76 302 90 364 80 C388 76 410 82 424 88 L420 112 C398 106 376 102 356 106 C300 116 254 102 202 108 Z"
            fill="url(#${uid}-ribbon-teal)"
            stroke="#593678"
            stroke-width="2.8"
          />
          <!-- Ribbon twist/fold crease on upper-right branch -->
          <path d="M258 84 Q282 96 306 90" fill="none" stroke="#805aa3" stroke-width="1.7" opacity="0.62"/>
          <path d="M326 88 Q356 98 386 88" fill="none" stroke="#ffffff" stroke-width="2.0" opacity="0.58"/>

          <!-- 2) Lower-left 90° downward branch emerging off main horizontal ribbon -->
          <path
            d="M108 188 C102 224 114 264 102 316 L130 318 C142 268 130 226 136 186 Z"
            fill="url(#${uid}-ribbon-vert)"
            stroke="#593678"
            stroke-width="2.8"
          />
          <!-- Subtle folded ribbon crease (NOT a septum) -->
          <path d="M114 224 Q124 246 116 274" fill="none" stroke="#855fa8" stroke-width="1.7" opacity="0.55"/>
          <path d="M123 204 Q127 236 121 268" fill="none" stroke="#ffffff" stroke-width="2.0" opacity="0.55"/>

          <!-- 3) Lower-right 90° downward branch emerging off main horizontal ribbon -->
          <path
            d="M312 186 C306 226 322 266 310 314 L336 316 C348 266 334 224 340 184 Z"
            fill="url(#${uid}-ribbon-vert)"
            stroke="#593678"
            stroke-width="2.8"
          />
          <path d="M319 216 Q330 242 322 272" fill="none" stroke="#855fa8" stroke-width="1.6" opacity="0.55"/>

          <!-- 4) Main broad, variable-width, undulating horizontal ribbon trunk -->
          <path
            d="M-8 168 C48 158 96 178 148 172 C176 168 190 166 220 168 C278 172 326 160 384 168 C412 172 430 166 448 162
               L448 196 C428 200 406 202 380 198 C324 190 278 204 222 198 C192 196 174 198 146 202 C92 208 46 188 -8 198 Z"
            fill="url(#${uid}-ribbon-main)"
            stroke="#563275"
            stroke-width="3.0"
          />
          <!-- Longitudinal ribbon fold & twist highlights (emphasizing flat collapsed ribbon, zero septa) -->
          <path d="M18 178 C64 170 102 188 148 182 C172 179 186 178 212 180" fill="none" stroke="#ffffff" stroke-width="2.5" opacity="0.65"/>
          <path d="M56 190 Q88 176 122 192" fill="none" stroke="#7d56a1" stroke-width="1.8" opacity="0.58"/>
          <path d="M238 184 C284 190 328 174 378 182 C404 186 422 182 438 179" fill="none" stroke="#ffffff" stroke-width="2.4" opacity="0.62"/>
          <path d="M266 176 Q296 192 332 178" fill="none" stroke="#7d56a1" stroke-width="1.8" opacity="0.54"/>

          <!-- 5) Hero central ~90° vertical branch rising cleanly from main horizontal ribbon -->
          <path
            d="M182 174 C178 134 192 92 180 22 L208 20 C218 88 206 132 210 174"
            fill="url(#${uid}-ribbon-vert)"
            stroke="#563275"
            stroke-width="3.0"
          />
          <!-- Open continuous lumen at the 90° junction (visually proving non-septate / pauciseptate!) -->
          <path d="M185 170 C188 180 204 180 207 170" fill="url(#${uid}-ribbon-main)" stroke="none"/>
          <!-- Twist & translucent sheen along vertical ribbon -->
          <path d="M190 158 C188 120 198 82 190 32" fill="none" stroke="#ffffff" stroke-width="2.4" opacity="0.65"/>
          <path d="M201 132 Q188 106 203 74" fill="none" stroke="#7d56a1" stroke-width="1.8" opacity="0.56"/>

          <!-- 6) Upper-left ~90° stub branch off vertical trunk -->
          <path
            d="M184 52 C142 58 98 46 46 58 L50 82 C100 72 142 82 184 76"
            fill="url(#${uid}-ribbon-teal)"
            stroke="#563275"
            stroke-width="2.8"
          />
          <path d="M182 54 L182 74" stroke="url(#${uid}-ribbon-vert)" stroke-width="4" opacity="0.9"/>
          <path d="M76 66 Q116 58 158 68" fill="none" stroke="#ffffff" stroke-width="2.1" opacity="0.58"/>
        </g>

        <!-- Subtle scientific pointer arrow highlighting the ~90° right-angle branch junction (matches beginner clue) -->
        <g class="r6b-pointer-arrow">
          <!-- Soft white halo behind arrow for crisp contrast -->
          <path d="M256 122 L222 152" stroke="#ffffff" stroke-width="7.5" stroke-linecap="round" opacity="0.88"/>
          <polygon points="214,159 233,153 221,140" fill="#ffffff" stroke="#ffffff" stroke-width="3" stroke-linejoin="round" opacity="0.9"/>
          <!-- Turquoise-plum scientific pointer -->
          <path d="M256 122 L222 152" stroke="#2a7f8e" stroke-width="3.8" stroke-linecap="round"/>
          <polygon points="215,158 231,153 222,142" fill="#2a7f8e"/>
          <!-- Subtle 90° right-angle corner bracket cue at the junction -->
          <path d="M214 148 L226 148 L226 160" fill="none" stroke="#2a7f8e" stroke-width="1.8" stroke-dasharray="3 2" opacity="0.72"/>
        </g>

        <!-- Subtle optical microscope vignette -->
        <rect width="440" height="330" fill="url(#${uid}-vig)"/>

        <!-- Scale bar (20 µm) -->
        <g transform="translate(334, 300)">
          <rect x="-8" y="-12" width="92" height="22" rx="7" fill="rgba(255, 250, 246, 0.88)" stroke="#c7b6dc" stroke-width="1.2"/>
          <line x1="2" y1="3" x2="40" y2="3" stroke="#472c66" stroke-width="2.4" stroke-linecap="round"/>
          <line x1="2" y1="-1" x2="2" y2="6" stroke="#472c66" stroke-width="1.8"/>
          <line x1="40" y1="-1" x2="40" y2="6" stroke="#472c66" stroke-width="1.8"/>
          <text x="46" y="6" font-family="ui-sans-serif, system-ui, sans-serif" font-size="10.5" font-weight="700" fill="#472c66">20 µm</text>
        </g>
      </g>
    </svg>
  `;
}

/**
 * Renders one of the three Room 6 Station B microscopy specimens as a crisp,
 * self-contained inline <svg> graphic.
 *
 * @param specimenId Which microscopy panel to render
 * @param context Unique prefix ('panel' or 'zoom') so gradient IDs never collide when magnified
 */
export function renderHyphalSpecimenSvg(
  specimenId: HyphalSpecimenId,
  context: 'panel' | 'zoom' = 'panel'
): string {
  const uid = `r6b-${specimenId}-${context}`;
  const svgClass = context === 'zoom' ? 'r6b-zoom-svg' : 'r6b-sci-svg';
  const raw =
    specimenId === 'case1_panel_a'
      ? renderCase1PanelA(uid)
      : specimenId === 'case1_panel_b'
        ? renderCase1PanelB(uid)
        : renderCase2OralPanel(uid);

  const preserve = context === 'zoom' ? 'xMidYMid meet' : 'xMidYMid slice';
  return raw.replace(
    '<svg ',
    `<svg class="${svgClass}" preserveAspectRatio="${preserve}" `
  );
}
