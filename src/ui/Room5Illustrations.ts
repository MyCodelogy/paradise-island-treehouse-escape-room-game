import { SystemicPathogenId } from '../data/room5SystemicData';

/**
 * Custom 2D scientific SVG illustrations for Room 5: Systemic Mycoses.
 * - Stage 1: Stylized pastel Global Endemic Map highlighting Thailand / SE Asia + Americas.
 * - Stage 3: Accurate 25°C environmental mold & 37°C host tissue forms for all 4 dimorphic fungi.
 */

export function renderDimorphismIllustration(
  pathogenId: SystemicPathogenId,
  phase: '25c' | '37c'
): string {
  if (phase === '25c') {
    switch (pathogenId) {
      case 'histoplasma':
        // Septate branching hyphae with spiky tuberculate macroconidia & small microconidia
        return `
          <svg viewBox="0 0 180 124" class="r5-sci-svg" aria-label="Tuberculate macroconidia and microconidia">
            <defs>
              <radialGradient id="hMacro" cx="40%" cy="35%" r="65%">
                <stop offset="0%" stop-color="#e3f3ff"/>
                <stop offset="55%" stop-color="#9cc5e8"/>
                <stop offset="100%" stop-color="#5e80a8"/>
              </radialGradient>
            </defs>
            <rect width="180" height="124" rx="12" fill="#f4fcf8"/>
            <!-- Branching septate hyphae -->
            <path d="M18 82 Q60 76 92 64 Q122 52 146 34" fill="none" stroke="#6f8096" stroke-width="5.5" stroke-linecap="round"/>
            <path d="M18 82 Q60 76 92 64 Q122 52 146 34" fill="none" stroke="#d5e2ee" stroke-width="2.6" stroke-linecap="round"/>
            <path d="M76 70 Q108 78 144 92" fill="none" stroke="#6f8096" stroke-width="5" stroke-linecap="round"/>
            <path d="M76 70 Q108 78 144 92" fill="none" stroke="#d5e2ee" stroke-width="2.3" stroke-linecap="round"/>
            <!-- Septa -->
            <line x1="46" y1="74" x2="48" y2="83" stroke="#53657a" stroke-width="1.8"/>
            <line x1="108" y1="53" x2="112" y2="61" stroke="#53657a" stroke-width="1.8"/>
            <line x1="112" y1="76" x2="108" y2="85" stroke="#53657a" stroke-width="1.8"/>
            <!-- Stalks -->
            <line x1="88" y1="65" x2="82" y2="42" stroke="#6f8096" stroke-width="3"/>
            <line x1="102" y1="78" x2="96" y2="96" stroke="#6f8096" stroke-width="3"/>
            <line x1="142" y1="36" x2="150" y2="30" stroke="#6f8096" stroke-width="3"/>
            <!-- Spiky Tuberculate Macroconidia (3 gear/starburst spheres) -->
            ${renderTuberculateSphere(80, 34, 15)}
            ${renderTuberculateSphere(152, 28, 13)}
            ${renderTuberculateSphere(94, 102, 14)}
            <!-- Small round microconidia on short pegs -->
            <line x1="54" y1="77" x2="52" y2="66" stroke="#6f8096" stroke-width="2"/>
            <circle cx="51" cy="63" r="4.5" fill="#9bc2df" stroke="#4d6784" stroke-width="1.6"/>
            <line x1="126" y1="84" x2="128" y2="96" stroke="#6f8096" stroke-width="2"/>
            <circle cx="129" cy="100" r="4.5" fill="#9bc2df" stroke="#4d6784" stroke-width="1.6"/>
            <circle cx="128" cy="48" r="4" fill="#9bc2df" stroke="#4d6784" stroke-width="1.5"/>
          </svg>
        `;

      case 'blastomyces':
        // Septate hyphae with single round/oval "lollipop" conidia on lateral stalks
        return `
          <svg viewBox="0 0 180 124" class="r5-sci-svg" aria-label="Septate hyphae with lollipop conidia">
            <defs>
              <radialGradient id="bConid" cx="38%" cy="32%" r="65%">
                <stop offset="0%" stop-color="#f2f6ff"/>
                <stop offset="55%" stop-color="#9cb5d8"/>
                <stop offset="100%" stop-color="#5a7091"/>
              </radialGradient>
            </defs>
            <rect width="180" height="124" rx="12" fill="#f3f7ff"/>
            <!-- Main angled septate hypha -->
            <path d="M20 106 Q72 80 128 58 Q152 48 164 28" fill="none" stroke="#6b7a90" stroke-width="6" stroke-linecap="round"/>
            <path d="M20 106 Q72 80 128 58 Q152 48 164 28" fill="none" stroke="#dbe5f2" stroke-width="3" stroke-linecap="round"/>
            <!-- Septa -->
            <line x1="48" y1="88" x2="53" y2="96" stroke="#4f5f75" stroke-width="1.8"/>
            <line x1="94" y1="68" x2="99" y2="76" stroke="#4f5f75" stroke-width="1.8"/>
            <line x1="136" y1="50" x2="141" y2="57" stroke="#4f5f75" stroke-width="1.8"/>
            <!-- Lateral stalks + single lollipop conidia -->
            <path d="M46 92 Q36 74 28 60" fill="none" stroke="#6b7a90" stroke-width="3.6" stroke-linecap="round"/>
            <ellipse cx="26" cy="54" rx="6.5" ry="9" transform="rotate(-24 26 54)" fill="url(#bConid)" stroke="#4c5d78" stroke-width="1.8"/>

            <path d="M74 79 Q66 50 54 28" fill="none" stroke="#6b7a90" stroke-width="3.8" stroke-linecap="round"/>
            <ellipse cx="52" cy="22" rx="7" ry="9.5" transform="rotate(-18 52 22)" fill="url(#bConid)" stroke="#4c5d78" stroke-width="1.8"/>

            <line x1="96" y1="72" x2="96" y2="85" stroke="#6b7a90" stroke-width="3.2"/>
            <ellipse cx="96" cy="91" rx="6.5" ry="8.5" fill="url(#bConid)" stroke="#4c5d78" stroke-width="1.8"/>

            <line x1="116" y1="62" x2="114" y2="48" stroke="#6b7a90" stroke-width="3.2"/>
            <ellipse cx="113" cy="41" rx="6.5" ry="8.5" transform="rotate(-10 113 41)" fill="url(#bConid)" stroke="#4c5d78" stroke-width="1.8"/>

            <path d="M134 55 Q140 72 142 84" fill="none" stroke="#6b7a90" stroke-width="3.4" stroke-linecap="round"/>
            <ellipse cx="143" cy="91" rx="7" ry="9.5" transform="rotate(8 143 91)" fill="url(#bConid)" stroke="#4c5d78" stroke-width="1.8"/>

            <path d="M150 44 Q146 28 144 20" fill="none" stroke="#6b7a90" stroke-width="3.4" stroke-linecap="round"/>
            <ellipse cx="143" cy="14" rx="6.5" ry="8.5" transform="rotate(-10 143 14)" fill="url(#bConid)" stroke="#4c5d78" stroke-width="1.8"/>
          </svg>
        `;

      case 'coccidioides':
        // Alternating barrel-shaped arthroconidia separated by empty disjunctor cells
        return `
          <svg viewBox="0 0 180 124" class="r5-sci-svg" aria-label="Alternating barrel-shaped arthroconidia">
            <defs>
              <linearGradient id="cBarrel" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stop-color="#dff2ff"/>
                <stop offset="55%" stop-color="#a8d1ef"/>
                <stop offset="100%" stop-color="#7aa9d0"/>
              </linearGradient>
            </defs>
            <rect width="180" height="124" rx="12" fill="#fff5f7"/>
            <!-- Main horizontal-curved disjunctor empty segments -->
            <path d="M18 80 Q58 76 104 78 Q138 84 162 104" fill="none" stroke="#8597aa" stroke-width="4.5" stroke-dasharray="6 4"/>
            <!-- Upper detaching branch -->
            <path d="M92 76 Q106 54 148 18" fill="none" stroke="#8597aa" stroke-width="4" stroke-dasharray="5 5"/>
            <!-- Alternating barrel-shaped arthroconidia along lower chain -->
            <rect x="34" y="70" width="18" height="13" rx="4.5" transform="rotate(-4 43 76)" fill="url(#cBarrel)" stroke="#4f6c8a" stroke-width="1.9"/>
            <rect x="64" y="69" width="18" height="13" rx="4.5" transform="rotate(2 73 75)" fill="url(#cBarrel)" stroke="#4f6c8a" stroke-width="1.9"/>
            <rect x="96" y="72" width="18" height="13" rx="4.5" transform="rotate(14 105 78)" fill="url(#cBarrel)" stroke="#4f6c8a" stroke-width="1.9"/>
            <rect x="124" y="80" width="18" height="13" rx="4.5" transform="rotate(28 133 86)" fill="url(#cBarrel)" stroke="#4f6c8a" stroke-width="1.9"/>
            <rect x="146" y="96" width="18" height="13" rx="4.5" transform="rotate(42 155 102)" fill="url(#cBarrel)" stroke="#4f6c8a" stroke-width="1.9"/>
            <!-- Alternating barrel-shaped arthroconidia detaching upward (aerosolizing!) -->
            <rect x="92" y="48" width="18" height="12.5" rx="4.5" transform="rotate(-64 101 54)" fill="url(#cBarrel)" stroke="#4f6c8a" stroke-width="1.9"/>
            <rect x="114" y="34" width="18" height="12.5" rx="4.5" transform="rotate(-46 123 40)" fill="url(#cBarrel)" stroke="#4f6c8a" stroke-width="1.9"/>
            <rect x="136" y="16" width="18" height="12.5" rx="4.5" transform="rotate(-44 145 22)" fill="url(#cBarrel)" stroke="#4f6c8a" stroke-width="1.9"/>
          </svg>
        `;

      case 'paracoccidioides':
        // Septate hyphae with slender oval/pyriform conidia and chlamydoconidia
        return `
          <svg viewBox="0 0 180 124" class="r5-sci-svg" aria-label="Septate hyphae with slender conidia">
            <defs>
              <radialGradient id="pConid" cx="38%" cy="30%" r="68%">
                <stop offset="0%" stop-color="#e9fbff"/>
                <stop offset="55%" stop-color="#96c9d8"/>
                <stop offset="100%" stop-color="#588496"/>
              </radialGradient>
            </defs>
            <rect width="180" height="124" rx="12" fill="#f1fbfc"/>
            <!-- Slender branching hyphae -->
            <path d="M22 110 Q48 72 60 32" fill="none" stroke="#667d8e" stroke-width="4.2" stroke-linecap="round"/>
            <path d="M22 110 Q66 78 90 42" fill="none" stroke="#667d8e" stroke-width="4.2" stroke-linecap="round"/>
            <path d="M22 110 Q86 102 124 72 Q144 54 162 42" fill="none" stroke="#667d8e" stroke-width="4.5" stroke-linecap="round"/>
            <path d="M124 72 Q116 54 106 38" fill="none" stroke="#667d8e" stroke-width="3.8" stroke-linecap="round"/>
            <!-- Slender pyriform terminal conidia -->
            <ellipse cx="62" cy="24" rx="7" ry="12" transform="rotate(14 62 24)" fill="url(#pConid)" stroke="#436575" stroke-width="1.8"/>
            <ellipse cx="94" cy="34" rx="7" ry="12" transform="rotate(24 94 34)" fill="url(#pConid)" stroke="#436575" stroke-width="1.8"/>
            <ellipse cx="102" cy="30" rx="6.5" ry="11" transform="rotate(-24 102 30)" fill="url(#pConid)" stroke="#436575" stroke-width="1.8"/>
            <!-- Intercalary chlamydoconidia -->
            <ellipse cx="76" cy="100" rx="13" ry="7.5" transform="rotate(-12 76 100)" fill="url(#pConid)" stroke="#436575" stroke-width="1.8"/>
            <ellipse cx="148" cy="52" rx="12" ry="7.5" transform="rotate(-38 148 52)" fill="url(#pConid)" stroke="#436575" stroke-width="1.8"/>
          </svg>
        `;
    }
  }

  // 37°C Host Tissue Forms
  switch (pathogenId) {
    case 'histoplasma':
      // Small intracellular oval budding yeasts clustered inside a host macrophage
      return `
        <svg viewBox="0 0 180 124" class="r5-sci-svg" aria-label="Small intracellular oval budding yeasts inside macrophage">
          <defs>
            <radialGradient id="yBlue" cx="35%" cy="30%" r="70%">
              <stop offset="0%" stop-color="#c4e6ff"/>
              <stop offset="55%" stop-color="#6daef0"/>
              <stop offset="100%" stop-color="#396cb0"/>
            </radialGradient>
          </defs>
          <rect width="180" height="124" rx="12" fill="#f3fcf8"/>
          <!-- Host Macrophage cytoplasm & kidney-shaped nucleus -->
          <path d="M24 64 Q22 20 84 18 Q154 16 158 62 Q160 108 92 108 Q26 108 24 64 Z" fill="#ffe7ee" stroke="#d48ca4" stroke-width="2.4" stroke-dasharray="5 3"/>
          <path d="M36 56 Q34 32 58 32 Q74 32 68 56 Q74 82 54 88 Q36 88 36 56 Z" fill="#dfb3d8" stroke="#9e6499" stroke-width="1.8" opacity="0.88"/>
          <!-- Numerous tiny oval budding yeasts inside macrophage -->
          ${renderTinyBuddingYeast(86, 40, -18)}
          ${renderTinyBuddingYeast(112, 36, 22)}
          ${renderTinyBuddingYeast(134, 52, -32)}
          ${renderTinyBuddingYeast(92, 66, 15)}
          ${renderTinyBuddingYeast(118, 64, -12)}
          ${renderTinyBuddingYeast(78, 86, 35)}
          ${renderTinyBuddingYeast(106, 88, -25)}
          ${renderTinyBuddingYeast(132, 82, 18)}
          <circle cx="80" cy="54" r="5" fill="url(#yBlue)" stroke="#2b528c" stroke-width="1.4"/>
          <circle cx="122" cy="48" r="5" fill="url(#yBlue)" stroke="#2b528c" stroke-width="1.4"/>
        </svg>
      `;

    case 'blastomyces':
      // Large thick-walled yeasts with single broad-based bud (figure-8)
      return `
        <svg viewBox="0 0 180 124" class="r5-sci-svg" aria-label="Large thick-walled yeast with single broad-based bud">
          <defs>
            <radialGradient id="bYeast" cx="36%" cy="30%" r="68%">
              <stop offset="0%" stop-color="#cde8ff"/>
              <stop offset="55%" stop-color="#70b2f0"/>
              <stop offset="100%" stop-color="#3b6cb2"/>
            </radialGradient>
          </defs>
          <rect width="180" height="124" rx="12" fill="#f2f6ff"/>
          ${renderBroadBasedBud(54, 42, -16, 1.0)}
          ${renderBroadBasedBud(124, 38, 12, 1.05)}
          ${renderBroadBasedBud(66, 90, -42, 0.96)}
          ${renderBroadBasedBud(126, 88, 28, 0.98)}
          <!-- Single thick-walled mother yeast in center -->
          <circle cx="92" cy="64" r="13" fill="url(#bYeast)" stroke="#2d5494" stroke-width="3.2"/>
          <circle cx="88" cy="60" r="3.5" fill="#e8f5ff" opacity="0.7"/>
        </svg>
      `;

    case 'coccidioides':
      // Giant thick-walled spherule packed with endospores
      return `
        <svg viewBox="0 0 180 124" class="r5-sci-svg" aria-label="Large thick-walled spherule packed with endospores">
          <defs>
            <radialGradient id="cSpherule" cx="40%" cy="35%" r="68%">
              <stop offset="0%" stop-color="#d4ecff"/>
              <stop offset="70%" stop-color="#8abcf0"/>
              <stop offset="100%" stop-color="#5884c4"/>
            </radialGradient>
          </defs>
          <rect width="180" height="124" rx="12" fill="#fff4f6"/>
          <!-- Outer refractile double wall -->
          <circle cx="90" cy="62" r="46" fill="url(#cSpherule)" stroke="#3e62a8" stroke-width="5"/>
          <circle cx="90" cy="62" r="41" fill="none" stroke="#c8e2ff" stroke-width="1.8"/>
          <!-- Densely packed internal endospores -->
          ${renderEndosporeCluster(90, 62)}
        </svg>
      `;

    case 'paracoccidioides':
      // Large multipolar budding yeast ("pilot's wheel" / "Mickey Mouse" buds)
      return `
        <svg viewBox="0 0 180 124" class="r5-sci-svg" aria-label="Multipolar budding yeast pilot wheel">
          <defs>
            <radialGradient id="pYeast" cx="36%" cy="32%" r="68%">
              <stop offset="0%" stop-color="#c9ecff"/>
              <stop offset="55%" stop-color="#69afea"/>
              <stop offset="100%" stop-color="#3568a8"/>
            </radialGradient>
          </defs>
          <rect width="180" height="124" rx="12" fill="#f0fbfc"/>
          <!-- Hero Pilot's Wheel multipolar budding yeast (right-center) -->
          ${renderPilotsWheel(118, 66, 17, 6)}
          <!-- Secondary "Mickey Mouse" & multipolar budding yeast (left-top) -->
          ${renderPilotsWheel(54, 46, 14, 3)}
          <!-- Smaller budding yeast (left-bottom) -->
          ${renderPilotsWheel(56, 94, 12, 2)}
        </svg>
      `;
  }
}

function renderTuberculateSphere(cx: number, cy: number, r: number): string {
  const spikes: string[] = [];
  const count = 10;
  for (let i = 0; i < count; i++) {
    const a1 = (i / count) * Math.PI * 2;
    const aMid = ((i + 0.5) / count) * Math.PI * 2;
    const x1 = cx + Math.cos(a1) * (r - 1);
    const y1 = cy + Math.sin(a1) * (r - 1);
    const xm = cx + Math.cos(aMid) * (r + 5.5);
    const ym = cy + Math.sin(aMid) * (r + 5.5);
    spikes.push(`${x1.toFixed(1)},${y1.toFixed(1)} ${xm.toFixed(1)},${ym.toFixed(1)}`);
  }
  return `
    <polygon points="${spikes.join(' ')}" fill="url(#hMacro)" stroke="#496582" stroke-width="1.6" stroke-linejoin="round"/>
    <circle cx="${cx}" cy="${cy}" r="${(r * 0.55).toFixed(1)}" fill="#d4ebff" opacity="0.45"/>
  `;
}

function renderTinyBuddingYeast(cx: number, cy: number, deg: number): string {
  return `
    <g transform="translate(${cx} ${cy}) rotate(${deg})">
      <ellipse cx="0" cy="0" rx="6.2" ry="5" fill="url(#yBlue)" stroke="#2b528c" stroke-width="1.5"/>
      <ellipse cx="7.4" cy="-3.4" rx="3.4" ry="2.8" fill="url(#yBlue)" stroke="#2b528c" stroke-width="1.3"/>
      <circle cx="-1.5" cy="-1.2" r="1.4" fill="#eef7ff" opacity="0.75"/>
    </g>
  `;
}

function renderBroadBasedBud(cx: number, cy: number, deg: number, scale: number): string {
  return `
    <g transform="translate(${cx} ${cy}) rotate(${deg}) scale(${scale})">
      <!-- Unified broad-based figure-8 thick wall -->
      <path d="M-12,-12 C-20,-12 -25,-6 -25,0 C-25,6 -20,12 -12,12 C-6,12 -3,9 0,8 C3,9 7,11 12,11 C19,11 23,6 23,0 C23,-6 19,-11 12,-11 C7,-11 3,-9 0,-8 C-3,-9 -6,-12 -12,-12 Z"
        fill="url(#bYeast)" stroke="#2d5494" stroke-width="3"/>
      <circle cx="-13" cy="-3" r="3" fill="#ebf6ff" opacity="0.72"/>
      <circle cx="11" cy="-3" r="2.4" fill="#ebf6ff" opacity="0.68"/>
    </g>
  `;
}

function renderEndosporeCluster(cx: number, cy: number): string {
  const offsets: Array<[number, number, number]> = [
    [0, 0, 5.8],
    [-13, -4, 5.5],
    [13, -3, 5.5],
    [-6, -15, 5.4],
    [8, -14, 5.4],
    [-8, 13, 5.5],
    [7, 14, 5.4],
    [-25, -10, 5.2],
    [-26, 5, 5.2],
    [-19, 19, 5.2],
    [-18, -22, 5.0],
    [0, -27, 5.2],
    [18, -22, 5.1],
    [26, -9, 5.2],
    [27, 6, 5.2],
    [19, 20, 5.2],
    [0, 27, 5.2],
    [-10, 29, 4.6],
    [12, 29, 4.6],
    [-31, -18, 4.4],
    [31, -18, 4.4],
    [-30, 17, 4.4],
    [30, 17, 4.4],
    [-12, -31, 4.5],
    [11, -31, 4.5],
  ];
  return offsets
    .map(
      ([dx, dy, r]) => `
      <circle cx="${cx + dx}" cy="${cy + dy}" r="${r}" fill="#5c96e0" stroke="#2d5292" stroke-width="1.4"/>
      <circle cx="${cx + dx - 1.2}" cy="${cy + dy - 1.2}" r="${(r * 0.36).toFixed(1)}" fill="#d9eeff"/>
    `
    )
    .join('');
}

function renderPilotsWheel(cx: number, cy: number, r: number, budCount: number): string {
  const buds: string[] = [];
  const startAngle = budCount === 3 ? -Math.PI * 0.78 : budCount === 2 ? -Math.PI * 0.65 : 0;
  const span = budCount === 3 ? Math.PI * 1.15 : budCount === 2 ? Math.PI * 0.75 : Math.PI * 2;
  for (let i = 0; i < budCount; i++) {
    const a = startAngle + (budCount === 6 ? (i / budCount) * span : (i / Math.max(1, budCount - 1)) * span);
    const nx = cx + Math.cos(a) * (r + 1.5);
    const ny = cy + Math.sin(a) * (r + 1.5);
    const bx = cx + Math.cos(a) * (r + 8.5);
    const by = cy + Math.sin(a) * (r + 8.5);
    const br = i % 2 === 0 ? 6.2 : 5.2;
    buds.push(`
      <line x1="${nx.toFixed(1)}" y1="${ny.toFixed(1)}" x2="${bx.toFixed(1)}" y2="${by.toFixed(1)}" stroke="#2d568f" stroke-width="2.4"/>
      <circle cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="${br}" fill="url(#pYeast)" stroke="#2d568f" stroke-width="1.8"/>
      <circle cx="${(bx - 1.6).toFixed(1)}" cy="${(by - 1.6).toFixed(1)}" r="1.7" fill="#e8f7ff" opacity="0.72"/>
    `);
  }
  return `
    ${buds.join('')}
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#pYeast)" stroke="#2d568f" stroke-width="2.6"/>
    <circle cx="${cx - r * 0.28}" cy="${cy - r * 0.28}" r="${(r * 0.24).toFixed(1)}" fill="#e8f7ff" opacity="0.7"/>
  `;
}

/**
 * Stylized pastel World Map SVG for Stage 1 (Endemic Regions) with 4 clear color-coded
 * endemic region overlays and prominent Thailand / SE Asia emphasis for Histoplasma.
 */
export function renderEndemicWorldMapSvg(placed: Partial<Record<SystemicPathogenId, boolean>>): string {
  const hitClass = (id: SystemicPathogenId) => (placed[id] ? 'r5-map-zone locked' : 'r5-map-zone');
  return `
    <svg viewBox="0 0 960 440" class="r5-world-svg" role="img" aria-label="Global Endemic Mycoses Map">
      <defs>
        <linearGradient id="oceanGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#e5f7f8"/>
          <stop offset="50%" stop-color="#eefaf5"/>
          <stop offset="100%" stop-color="#e8f2ff"/>
        </linearGradient>
        <filter id="softGlow" x="-25%" y="-25%" width="150%" height="150%">
          <feGaussianBlur stdDeviation="4" result="blur"/>
          <feMerge>
            <feMergeNode in="blur"/>
            <feMergeNode in="SourceGraphic"/>
          </feMerge>
        </filter>
      </defs>

      <!-- Soft pastel ocean -->
      <rect width="960" height="440" rx="18" fill="url(#oceanGrad)"/>

      <!-- Subtle latitude/longitude grid -->
      <g stroke="#c7e4e8" stroke-width="1" stroke-dasharray="4 5" opacity="0.7">
        <line x1="0" y1="110" x2="960" y2="110"/>
        <line x1="0" y1="220" x2="960" y2="220"/>
        <line x1="0" y1="330" x2="960" y2="330"/>
        <line x1="160" y1="0" x2="160" y2="440"/>
        <line x1="320" y1="0" x2="320" y2="440"/>
        <line x1="480" y1="0" x2="480" y2="440"/>
        <line x1="640" y1="0" x2="640" y2="440"/>
        <line x1="800" y1="0" x2="800" y2="440"/>
      </g>

      <!-- Stylized Continents (clean cream/sage landmasses) -->
      <g fill="#f6f1e1" stroke="#b9c8bc" stroke-width="2" stroke-linejoin="round">
        <!-- Greenland -->
        <path d="M325 32 L382 26 L396 64 L354 88 L322 66 Z"/>
        <!-- North America -->
        <path d="M74 68 L142 54 L232 58 L286 78 L300 116 L266 154 L236 176 L214 208 L194 218 L178 192 L152 178 L124 148 L96 112 Z"/>
        <!-- Central America -->
        <path d="M194 218 L216 226 L232 246 L218 252 L202 238 Z"/>
        <!-- South America -->
        <path d="M230 248 L272 252 L316 278 L326 318 L296 368 L266 410 L246 404 L236 356 L220 302 Z"/>
        <!-- Europe -->
        <path d="M436 66 L496 54 L554 64 L574 96 L552 126 L498 134 L452 124 L434 98 Z"/>
        <!-- UK & Ireland -->
        <path d="M424 88 L436 82 L440 100 L426 102 Z"/>
        <!-- Africa -->
        <path d="M446 144 L518 140 L572 162 L592 212 L566 274 L536 340 L504 344 L482 288 L452 244 L434 192 Z"/>
        <!-- Madagascar -->
        <path d="M582 292 L594 294 L590 322 L578 318 Z"/>
        <!-- Asia -->
        <path d="M566 64 L688 54 L806 68 L858 106 L844 156 L798 194 L758 206 L724 226 L686 196 L650 218 L616 184 L576 164 L560 120 Z"/>
        <!-- Thailand & Mainland SE Asia peninsula -->
        <path d="M726 198 L754 202 L764 236 L748 258 L738 274 L728 264 L732 238 L722 218 Z"/>
        <!-- Maritime SE Asia / Indonesia -->
        <path d="M744 282 L784 292 L780 302 L742 292 Z"/>
        <path d="M794 284 L828 286 L824 298 L792 296 Z"/>
        <!-- Japan -->
        <path d="M852 132 L866 126 L872 152 L856 162 Z"/>
        <!-- Australia -->
        <path d="M768 318 L848 310 L886 342 L878 386 L822 394 L772 374 Z"/>
        <!-- New Zealand -->
        <path d="M904 388 L918 378 L924 396 L910 406 Z"/>
      </g>

      <!-- ENDEMIC REGION 2: Blastomyces (Hydrangea Blue - Great Lakes, Ohio-Miss, St. Lawrence) -->
      <g class="${hitClass('blastomyces')}" data-region="blastomyces">
        <path d="M188 104 Q228 94 268 110 Q276 138 252 156 Q216 162 192 146 Q178 128 188 104 Z"
          fill="#8eb4ff" fill-opacity="0.58" stroke="#4f7be0" stroke-width="2.6"/>
      </g>

      <!-- ENDEMIC REGION 3: Coccidioides (Peach Pink - SW US / Sonoran Desert / CA Central Valley & N Mexico) -->
      <g class="${hitClass('coccidioides')}" data-region="coccidioides">
        <path d="M126 146 Q158 144 176 168 Q186 196 174 214 Q152 212 136 190 Q118 170 126 146 Z"
          fill="#ff9eb0" fill-opacity="0.65" stroke="#d95f76" stroke-width="2.6"/>
      </g>

      <!-- ENDEMIC REGION 4: Paracoccidioides (Turquoise - South & Central America) -->
      <g class="${hitClass('paracoccidioides')}" data-region="paracoccidioides">
        <path d="M236 258 Q282 256 312 288 Q318 332 288 366 Q256 372 240 342 Q226 300 236 258 Z"
          fill="#6adce3" fill-opacity="0.64" stroke="#1d93a1" stroke-width="2.6"/>
      </g>

      <!-- ENDEMIC REGION 1: Histoplasma (Mint Green - BOTH Thailand/SE Asia AND Ohio-Miss Valleys + Americas!) -->
      <g class="${hitClass('histoplasma')}" data-region="histoplasma">
        <!-- North America Ohio & Mississippi River Valleys -->
        <ellipse cx="222" cy="158" rx="30" ry="22" fill="#5ce0ad" fill-opacity="0.66" stroke="#249e74" stroke-width="2.5"/>
        <!-- Central/South America pocket -->
        <ellipse cx="234" cy="244" rx="16" ry="12" fill="#5ce0ad" fill-opacity="0.58" stroke="#249e74" stroke-width="2"/>
        <!-- Dashed global endemic arc connecting Americas & Thailand -->
        <path d="M252 154 Q492 78 726 218" fill="none" stroke="#249e74" stroke-width="2.2" stroke-dasharray="6 6" opacity="0.72"/>
        <!-- PROMINENT THAILAND / SE ASIA HIGHLIGHT -->
        <circle cx="741" cy="230" r="30" fill="#5ce0ad" fill-opacity="0.34" stroke="#249e74" stroke-width="2.2" stroke-dasharray="4 3"/>
        <circle cx="741" cy="230" r="18" fill="#46d99e" fill-opacity="0.82" stroke="#187857" stroke-width="2.8" filter="url(#softGlow)"/>
        <!-- Star pin on Thailand -->
        <circle cx="741" cy="230" r="5.5" fill="#fff8d6" stroke="#187857" stroke-width="1.8"/>
      </g>

      <!-- Crisp geographic callout label for Thailand -->
      <g font-family="var(--font-lab-body)" font-weight="700" font-size="14" fill="#241b3a">
        <rect x="646" y="142" width="210" height="29" rx="14.5" fill="#d5f6e8" stroke="#249e74" stroke-width="2"/>
        <text x="751" y="162" text-anchor="middle" fill="#135c43">★ THAILAND (Bat Caves)</text>
      </g>
    </svg>
  `;
}

/**
 * Custom pastel Pathogenesis Cycle SVG for Stage 2 (4 stages: 25°C Aerosolization,
 * Pulmonary Inhalation, 37°C Thermal Switch & Primary Lung Infection, Lymphohematogenous Dissemination).
 * Adapted into the game's mint/lime/turquoise/peach/hydrangea visual language.
 */
export function renderPathogenesisDiagramSvg(placed: Record<number, number | null>): string {
  const isDone = (n: number) => placed[n] === n;

  const badge = (n: number, cx: number, cy: number, fill: string, soft: string) => {
    const done = isDone(n);
    return `
      <g class="r5-diag-badge ${done ? 'done' : ''}">
        ${done ? `<circle cx="${cx}" cy="${cy}" r="16.5" fill="${soft}" stroke="${fill}" stroke-width="1.8" stroke-dasharray="3 2"/>` : ''}
        <circle cx="${cx}" cy="${cy}" r="12.5" fill="${fill}" stroke="#ffffff" stroke-width="2.2"/>
        <text x="${cx}" y="${cy + 4.5}" text-anchor="middle" font-family="var(--font-lab-body)" font-size="12.5" font-weight="800" fill="#ffffff">${done ? '✓' : n}</text>
      </g>
    `;
  };

  return `
    <svg viewBox="0 0 460 360" class="r5-path-svg" role="img" aria-label="Systemic mycoses pathogenesis diagram showing airborne spore inhalation into the lungs, 37°C host conversion, and systemic dissemination">
      <defs>
        <linearGradient id="pBgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#f4fcf8"/>
          <stop offset="55%" stop-color="#f2f8ff"/>
          <stop offset="100%" stop-color="#fff5f8"/>
        </linearGradient>
        <linearGradient id="pWindGrad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#a8f0d8" stop-opacity="0.65"/>
          <stop offset="55%" stop-color="#b8edf2" stop-opacity="0.52"/>
          <stop offset="100%" stop-color="#d7f7ea" stop-opacity="0.18"/>
        </linearGradient>
        <linearGradient id="pBodyGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#d9e5f8"/>
          <stop offset="100%" stop-color="#c3d4ee"/>
        </linearGradient>
        <linearGradient id="pLungGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#fff4f7"/>
          <stop offset="100%" stop-color="#ffdce5"/>
        </linearGradient>
        <radialGradient id="pSporeGrad" cx="35%" cy="32%" r="68%">
          <stop offset="0%" stop-color="#fff4cf"/>
          <stop offset="60%" stop-color="#f6c77d"/>
          <stop offset="100%" stop-color="#d99748"/>
        </radialGradient>
        <radialGradient id="pSpheruleGrad" cx="38%" cy="32%" r="68%">
          <stop offset="0%" stop-color="#d6f8fa"/>
          <stop offset="60%" stop-color="#68d6de"/>
          <stop offset="100%" stop-color="#1d93a1"/>
        </radialGradient>
        <marker id="pArrowLime" viewBox="0 0 10 10" refX="7.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
          <path d="M1 1.5 L8.5 5 L1 8.5 L2.8 5 Z" fill="#5b911c"/>
        </marker>
        <marker id="pArrowTurq" viewBox="0 0 10 10" refX="7.5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M1 1.5 L8.5 5 L1 8.5 L2.8 5 Z" fill="#1d93a1"/>
        </marker>
        <marker id="pArrowPeach" viewBox="0 0 10 10" refX="7.5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M1 1.5 L8.5 5 L1 8.5 L2.8 5 Z" fill="#d95f76"/>
        </marker>
      </defs>

      <!-- Soft pastel backdrop -->
      <rect width="460" height="360" rx="16" fill="url(#pBgGrad)"/>

      <!-- Top title ribbon -->
      <rect x="20" y="10" width="278" height="24" rx="12" fill="#ffffff" stroke="#b9d9e4" stroke-width="1.6"/>
      <text x="159" y="26" text-anchor="middle" font-family="var(--font-lab-body)" font-size="11.2" font-weight="800" fill="#241b3a">
        HOST-ASSOCIATED PATHOGENESIS (25°C → 37°C)
      </text>

      <!-- Human head, neck & upper torso profile (facing left, right side of canvas) -->
      <path d="M454 356 L454 46 C428 24 388 22 360 36 C334 48 322 68 320 88 L307 109 C304 113 306 117 312 118 L314 126 C311 130 312 135 317 137 L316 144 C316 153 324 157 336 157 L345 157 L341 174 C312 186 286 202 272 222 L258 356 Z"
        fill="url(#pBodyGrad)" stroke="#5b6f94" stroke-width="2.2" stroke-linejoin="round"/>

      <!-- Nasal cavity, oral cavity & pharynx -->
      <path d="M312 112 C326 98 352 96 368 106 C377 112 381 124 380 140 L387 166 L372 169 L365 144 C362 132 354 128 340 128 L316 128 C318 122 328 118 346 118 C354 118 360 120 364 123 C362 112 346 106 328 112 Z"
        fill="#fffdf8" stroke="#64789c" stroke-width="1.5" stroke-linejoin="round"/>

      <!-- Trachea with cartilaginous rings -->
      <path d="M372 167 L387 165 L402 226 L387 229 Z" fill="#fffdf8" stroke="#64789c" stroke-width="1.6"/>
      <g stroke="#7d90b3" stroke-width="1.5" stroke-linecap="round">
        <line x1="374" y1="175" x2="388" y2="173"/>
        <line x1="376" y1="183" x2="390" y2="181"/>
        <line x1="378" y1="191" x2="392" y2="189"/>
        <line x1="380" y1="199" x2="394" y2="197"/>
        <line x1="382" y1="207" x2="396" y2="205"/>
        <line x1="384" y1="215" x2="398" y2="213"/>
        <line x1="386" y1="223" x2="400" y2="221"/>
      </g>

      <!-- Left & Right Lungs -->
      <!-- Anterior/left-side lung lobe -->
      <path d="M379 208 C354 214 334 242 325 278 C318 306 320 330 338 338 C356 344 380 336 393 324 C396 292 392 246 379 208 Z"
        fill="url(#pLungGrad)" stroke="#c7778d" stroke-width="2" stroke-linejoin="round"/>
      <!-- Lung fissure & gentle bronchial branches -->
      <path d="M326 286 Q356 296 392 290" fill="none" stroke="#e2a5b6" stroke-width="1.4" stroke-dasharray="3 3"/>
      <path d="M386 226 Q370 246 354 268 M374 244 Q360 250 344 262 M368 256 Q366 274 358 292" fill="none" stroke="#d4899e" stroke-width="1.6" stroke-linecap="round"/>

      <!-- Posterior/right-side lung lobe -->
      <path d="M406 206 C424 214 438 242 444 278 C448 306 446 328 432 336 C418 342 406 334 402 320 C399 286 401 242 406 206 Z"
        fill="url(#pLungGrad)" stroke="#c7778d" stroke-width="2" stroke-linejoin="round"/>
      <path d="M402 226 Q418 248 428 274" fill="none" stroke="#d4899e" stroke-width="1.5" stroke-linecap="round"/>

      <!-- STEP 1: Airborne Wind Stream & Conidia / Arthroconidia (25°C Environment) -->
      <g opacity="0.95">
        <!-- Main pastel breeze ribbon -->
        <path d="M8 142 C68 92 146 92 222 108 C258 115 282 117 305 117 C282 124 252 126 216 123 C142 118 76 130 8 164 Z"
          fill="url(#pWindGrad)" stroke="#5cc4b0" stroke-width="1.4"/>
        <!-- Upper swirl -->
        <path d="M42 94 C98 76 154 78 186 64 C196 59 194 48 182 48 C196 42 214 52 206 68 C196 84 142 84 82 94 Z"
          fill="#d7f7ea" stroke="#6adab0" stroke-width="1.2" opacity="0.85"/>
        <!-- Lower breeze wisp -->
        <path d="M98 134 C150 130 198 134 242 138 C196 144 146 144 98 134 Z"
          fill="#d5f5f7" stroke="#68d6de" stroke-width="1.1" opacity="0.8"/>

        <!-- Airborne barrel-shaped arthroconidia & round microconidia -->
        <g transform="translate(36 136) rotate(-14)">
          <rect x="-12" y="-7" width="24" height="14" rx="5.5" fill="url(#pSporeGrad)" stroke="#8c5a20" stroke-width="1.5"/>
          <path d="M-12 -5 L-15 -7 M-12 5 L-15 7 M12 -5 L15 -7 M12 5 L15 7" stroke="#8c5a20" stroke-width="1.3"/>
        </g>
        <g transform="translate(88 114) rotate(-8)">
          <rect x="-9.5" y="-5.5" width="19" height="11" rx="4.5" fill="url(#pSporeGrad)" stroke="#8c5a20" stroke-width="1.4"/>
          <path d="M-9.5 -4 L-12 -5.5 M-9.5 4 L-12 5.5 M9.5 -4 L12 -5.5 M9.5 4 L12 5.5" stroke="#8c5a20" stroke-width="1.2"/>
        </g>
        <g transform="translate(154 106) rotate(4)">
          <rect x="-8" y="-4.8" width="16" height="9.6" rx="4" fill="url(#pSporeGrad)" stroke="#8c5a20" stroke-width="1.3"/>
        </g>
        <g transform="translate(208 114) rotate(8)">
          <rect x="-6" y="-3.8" width="12" height="7.6" rx="3" fill="url(#pSporeGrad)" stroke="#8c5a20" stroke-width="1.2"/>
        </g>
        <circle cx="246" cy="116" r="3.4" fill="#f6c77d" stroke="#8c5a20" stroke-width="1.1"/>
        <circle cx="264" cy="118" r="2.5" fill="#f6c77d" stroke="#8c5a20" stroke-width="1"/>
        <circle cx="279" cy="117" r="2.1" fill="#5ce0ad" stroke="#249e74" stroke-width="0.9"/>
        <circle cx="292" cy="118" r="1.8" fill="#5ce0ad" stroke="#249e74" stroke-width="0.8"/>

        <text x="20" y="76" font-family="var(--font-lab-body)" font-size="10.5" font-weight="800" fill="#17664b">25°C Airborne Spores</text>
      </g>

      <!-- STEP 2: Inhalation Pathway Arrow into Lungs -->
      <path d="M298 118 C346 118 370 134 382 184 C390 218 394 252 368 280"
        fill="none" stroke="#ffffff" stroke-width="6.5" stroke-linecap="round" opacity="0.85"/>
      <path d="M298 118 C346 118 370 134 382 184 C390 218 394 252 368 280"
        fill="none" stroke="#5b911c" stroke-width="3.6" stroke-linecap="round" marker-end="url(#pArrowLime)"/>

      <!-- Magnifier anchor square in lower lung lobe + callout lines to inset -->
      <polygon points="228,162 356,282 228,346" fill="#d5f5f7" opacity="0.28"/>
      <line x1="228" y1="162" x2="356" y2="282" stroke="#5b8096" stroke-width="1.4" stroke-dasharray="4 3"/>
      <line x1="228" y1="346" x2="356" y2="288" stroke="#5b8096" stroke-width="1.4" stroke-dasharray="4 3"/>
      <rect x="352" y="280" width="9" height="9" rx="2" fill="#ffffff" stroke="#1d93a1" stroke-width="2"/>

      <!-- STEP 3 & 4: Magnified Alveolar 37°C Host Cycle & Dissemination Inset Box -->
      <g>
        <rect x="14" y="160" width="216" height="188" rx="14" fill="#ffffff" stroke="#68d6de" stroke-width="2.2"/>
        <rect x="14" y="160" width="216" height="24" rx="12" fill="#e5f8fa"/>
        <rect x="14" y="174" width="216" height="10" fill="#e5f8fa"/>
        <text x="122" y="176" text-anchor="middle" font-family="var(--font-lab-body)" font-size="10.5" font-weight="800" fill="#13606a">
          ALVEOLI: 37°C SWITCH &amp; SPREAD
        </text>

        <!-- Step 3A: Inhaled spore transforming at 37°C (top-right of cycle) -->
        <circle cx="174" cy="212" r="7.5" fill="url(#pSporeGrad)" stroke="#8c5a20" stroke-width="1.4"/>
        <text x="174" y="229" text-anchor="middle" font-family="var(--font-lab-body)" font-size="8.8" font-weight="700" fill="#4f446e">37°C Host</text>

        <!-- Cycle arrow 1: Spore -> Yeast/Spherule -->
        <path d="M166 234 Q158 264 134 274" fill="none" stroke="#1d93a1" stroke-width="2.4" stroke-linecap="round" marker-end="url(#pArrowTurq)"/>

        <!-- Step 3B: Mature 37°C Spherule / Budding Yeast (bottom-center-left) -->
        <g transform="translate(84 274)">
          <circle cx="0" cy="0" r="24" fill="url(#pSpheruleGrad)" stroke="#156b75" stroke-width="2.2"/>
          <circle cx="0" cy="0" r="19.5" fill="none" stroke="#d5f7fa" stroke-width="1.2"/>
          <!-- Endospores / budding yeast interior -->
          <circle cx="-7" cy="-6" r="4.2" fill="#fff4d6" stroke="#156b75" stroke-width="1.1"/>
          <circle cx="4" cy="-8" r="4" fill="#fff4d6" stroke="#156b75" stroke-width="1.1"/>
          <circle cx="9" cy="1" r="4.2" fill="#fff4d6" stroke="#156b75" stroke-width="1.1"/>
          <circle cx="-1" cy="3" r="4.3" fill="#fff4d6" stroke="#156b75" stroke-width="1.1"/>
          <circle cx="-10" cy="5" r="3.8" fill="#fff4d6" stroke="#156b75" stroke-width="1.1"/>
          <circle cx="4" cy="10" r="3.9" fill="#fff4d6" stroke="#156b75" stroke-width="1.1"/>
          <circle cx="-6" cy="12" r="3.4" fill="#fff4d6" stroke="#156b75" stroke-width="1"/>
        </g>

        <!-- Cycle arrow 2: Spherule -> Rupture / Multiplication -->
        <path d="M62 256 Q48 234 58 214" fill="none" stroke="#1d93a1" stroke-width="2.4" stroke-linecap="round" marker-end="url(#pArrowTurq)"/>

        <!-- Step 3C: Rupturing spherule / budding proliferation (top-left of inset) -->
        <g transform="translate(76 212)">
          <path d="M-12 -14 A18 18 0 1 0 14 10" fill="#9ae3e8" stroke="#156b75" stroke-width="2" stroke-linecap="round"/>
          <circle cx="-2" cy="2" r="3.5" fill="#fff4d6" stroke="#156b75" stroke-width="1"/>
          <circle cx="6" cy="4" r="3.2" fill="#fff4d6" stroke="#156b75" stroke-width="1"/>
          <!-- Escaping endospores / budding yeasts -->
          <circle cx="8" cy="-10" r="3.4" fill="#f6c77d" stroke="#8c5a20" stroke-width="1"/>
          <circle cx="17" cy="-14" r="3.2" fill="#f6c77d" stroke="#8c5a20" stroke-width="1"/>
          <circle cx="21" cy="-4" r="3" fill="#f6c77d" stroke="#8c5a20" stroke-width="1"/>
          <circle cx="1" cy="-18" r="2.8" fill="#f6c77d" stroke="#8c5a20" stroke-width="1"/>
        </g>

        <!-- Cycle arrow 3: Proliferation -> Host cycle continuation -->
        <path d="M104 202 Q132 194 158 204" fill="none" stroke="#1d93a1" stroke-width="2.2" stroke-linecap="round" marker-end="url(#pArrowTurq)"/>

        <!-- Step 4: Macrophage / Bloodstream Dissemination Strip at bottom of inset -->
        <rect x="24" y="310" width="196" height="30" rx="10" fill="#ffe7ee" stroke="#e58ca0" stroke-width="1.6"/>
        <path d="M98 296 Q116 306 132 313" fill="none" stroke="#d95f76" stroke-width="2.4" stroke-linecap="round" marker-end="url(#pArrowPeach)"/>
        <text x="128" y="324" text-anchor="middle" font-family="var(--font-lab-body)" font-size="9.5" font-weight="800" fill="#8f233b">
          Blood / Lymph Dissemination
        </text>
        <text x="128" y="335" text-anchor="middle" font-family="var(--font-lab-body)" font-size="8.6" font-weight="700" fill="#703046">
          Liver • Spleen • Bone • Skin • CNS
        </text>
      </g>

      <!-- 4 Numbered Stage Badges matching the 4 surrounding slots -->
      ${badge(1, 122, 114, '#249e74', '#d7f7ea')}
      ${badge(2, 354, 174, '#689f24', '#e6f9c5')}
      ${badge(3, 44, 274, '#1d93a1', '#d5f5f7')}
      ${badge(4, 34, 325, '#d95f76', '#ffe1e8')}
    </svg>
  `;
}

