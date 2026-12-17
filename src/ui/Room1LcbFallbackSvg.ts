import { ContaminantId } from '../data/room1ContaminantData';

/**
 * Crisp warm-cream watercolor Lactophenol Cotton Blue (LCB) fallback diagrams
 * for all 8 contaminant fungi in case the watercolor reference sheet fails to load.
 */
export function renderContaminantLcbFallbackSvg(id: ContaminantId): string {
  const bg = `
    <defs>
      <radialGradient id="lcbBg_${id}" cx="50%" cy="48%" r="68%">
        <stop offset="0%" stop-color="#fcf8ec"/>
        <stop offset="68%" stop-color="#f5ebd5"/>
        <stop offset="100%" stop-color="#ead9b9"/>
      </radialGradient>
    </defs>
    <rect width="400" height="300" fill="url(#lcbBg_${id})"/>
    <circle cx="88" cy="64" r="72" fill="#e8d8b8" opacity="0.28"/>
    <circle cx="326" cy="238" r="84" fill="#d9e7f3" opacity="0.24"/>
  `;

  let body = '';
  switch (id) {
    case 'rhodotorula': {
      const cells = [
        [80, 75, 16, 12, 20], [140, 110, 15, 11, -15], [210, 80, 17, 13, 35],
        [295, 95, 15, 12, -25], [105, 190, 16, 12, 10], [185, 165, 18, 13, -10],
        [265, 185, 16, 12, 28], [330, 215, 15, 11, -18], [140, 245, 15, 11, 12],
        [235, 240, 17, 12, -22], [65, 135, 14, 10, 40], [320, 140, 14, 11, 15],
      ];
      body = cells
        .map(
          ([x, y, rx, ry, rot]) => `
        <g transform="translate(${x},${y}) rotate(${rot})">
          <ellipse cx="0" cy="0" rx="${rx}" ry="${ry}" fill="#2b74d6" fill-opacity="0.72" stroke="#103d85" stroke-width="2.5"/>
          <ellipse cx="-4" cy="-3" rx="${rx * 0.35}" ry="${ry * 0.3}" fill="#a6d1ff" fill-opacity="0.65"/>
          <ellipse cx="${rx + 5}" cy="-4" rx="${rx * 0.45}" ry="${ry * 0.42}" fill="#3584e4" fill-opacity="0.78" stroke="#103d85" stroke-width="2"/>
        </g>`
        )
        .join('');
      break;
    }
    case 'rhizopus': {
      body = `
        <path d="M 20 265 Q 140 245 260 258 T 385 248" fill="none" stroke="#1e64c8" stroke-width="11" stroke-linecap="round" opacity="0.78"/>
        <path d="M 20 265 Q 140 245 260 258 T 385 248" fill="none" stroke="#8ec2ff" stroke-width="4" stroke-linecap="round" opacity="0.7"/>
        <path d="M 110 250 L 140 115" stroke="#1e64c8" stroke-width="9" stroke-linecap="round"/>
        <path d="M 245 256 L 265 95" stroke="#1e64c8" stroke-width="10" stroke-linecap="round"/>
        <circle cx="144" cy="100" r="36" fill="#6f4e2e" stroke="#2d1f12" stroke-width="3"/>
        <circle cx="144" cy="112" r="18" fill="#3a80db" opacity="0.8"/>
        <circle cx="268" cy="82" r="42" fill="#7d5834" stroke="#2d1f12" stroke-width="3"/>
        <circle cx="268" cy="96" r="22" fill="#3a80db" opacity="0.8"/>
        <path d="M 110 252 L 90 282 M 110 252 L 106 286 M 110 252 L 126 284" stroke="#164a99" stroke-width="3.5" stroke-linecap="round"/>
        <path d="M 245 256 L 228 286 M 245 256 L 246 288 M 245 256 L 264 285" stroke="#164a99" stroke-width="3.5" stroke-linecap="round"/>
      `;
      break;
    }
    case 'penicillium': {
      const brushes = [
        [120, 275, 115, 130],
        [235, 280, 240, 110],
        [325, 275, 315, 150],
      ];
      body = brushes
        .map(([x0, y0, x1, y1]) => {
          let chains = '';
          for (let i = -2; i <= 2; i++) {
            const bx = x1 + i * 16;
            chains += `<line x1="${x1}" y1="${y1}" x2="${bx}" y2="${y1 - 24}" stroke="#1959b8" stroke-width="3.5"/>`;
            for (let k = 1; k <= 5; k++) {
              chains += `<circle cx="${bx + i * k * 1.4}" cy="${y1 - 26 - k * 12}" r="4.5" fill="#1e6ee0" stroke="#0d377a" stroke-width="1.4"/>`;
            }
          }
          return `<line x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}" stroke="#1959b8" stroke-width="5.5" stroke-linecap="round"/>${chains}`;
        })
        .join('');
      break;
    }
    case 'fusarium': {
      const bananas = [
        [100, 95, -25], [210, 75, 15], [305, 110, -40],
        [145, 175, 22], [250, 165, -18], [95, 240, 32],
        [205, 240, -12], [315, 220, 28],
      ];
      body = bananas
        .map(
          ([x, y, rot]) => `
        <g transform="translate(${x},${y}) rotate(${rot})">
          <path d="M -42 6 Q 0 -18 42 6 Q 0 -4 -42 6 Z" fill="#236bd4" stroke="#0e387a" stroke-width="2.2"/>
          <line x1="-18" y1="-3" x2="-18" y2="2" stroke="#dceeff" stroke-width="1.8"/>
          <line x1="0" y1="-6" x2="0" y2="0" stroke="#dceeff" stroke-width="1.8"/>
          <line x1="18" y1="-3" x2="18" y2="2" stroke="#dceeff" stroke-width="1.8"/>
        </g>`
        )
        .join('');
      break;
    }
    case 'scopulariopsis': {
      body = `
        <path d="M 65 275 L 155 150 L 285 75" fill="none" stroke="#1c61c4" stroke-width="5" stroke-linecap="round"/>
        <path d="M 155 150 L 220 220" fill="none" stroke="#1c61c4" stroke-width="4.5" stroke-linecap="round"/>
      `;
      const chainStarts = [
        [155, 150, -35, -35],
        [210, 118, -20, -45],
        [285, 75, 25, -20],
        [220, 220, 42, -18],
      ];
      for (const [sx, sy, dx, dy] of chainStarts) {
        for (let k = 1; k <= 5; k++) {
          const cx = sx + (dx * k) / 3.2;
          const cy = sy + (dy * k) / 3.2;
          body += `<circle cx="${cx}" cy="${cy}" r="9.5" fill="#226cd6" stroke="#0e3370" stroke-width="2.2"/>`;
        }
      }
      break;
    }
    case 'curvularia': {
      const spores = [
        [115, 95, -20], [245, 85, 25], [160, 175, 15], [295, 170, -30], [120, 240, 28], [250, 240, -15],
      ];
      body = `<path d="M 40 270 L 160 175 L 330 95" fill="none" stroke="#4f3e2d" stroke-width="4.5"/>`;
      body += spores
        .map(
          ([x, y, rot]) => `
        <g transform="translate(${x},${y}) rotate(${rot})">
          <path d="M -32 8 Q -2 -18 32 8 Q 0 14 -32 8 Z" fill="#6b4b2a" stroke="#2c1d10" stroke-width="2.4"/>
          <ellipse cx="0" cy="0" rx="12" ry="9" fill="#472f18"/>
          <line x1="-13" y1="-3" x2="-10" y2="10" stroke="#d8c3a5" stroke-width="1.6"/>
          <line x1="13" y1="-3" x2="10" y2="10" stroke="#d8c3a5" stroke-width="1.6"/>
        </g>`
        )
        .join('');
      break;
    }
    case 'cladosporium': {
      body = `
        <path d="M 40 250 Q 150 210 260 165 T 365 95" fill="none" stroke="#2d5f59" stroke-width="5.5"/>
        <path d="M 140 215 L 115 110 M 230 178 L 245 75 M 295 140 L 330 205" stroke="#2d5f59" stroke-width="4"/>
      `;
      const nodes = [
        [115, 110], [95, 88], [132, 85], [82, 68], [145, 64],
        [245, 75], [228, 52], [264, 52], [215, 36], [278, 36],
        [330, 205], [348, 224], [312, 228],
      ];
      for (const [nx, ny] of nodes) {
        body += `<ellipse cx="${nx}" cy="${ny}" rx="7" ry="5" fill="#3a8a80" stroke="#183d38" stroke-width="1.8"/>`;
      }
      break;
    }
    case 'aspergillus': {
      const heads = [
        [125, 118, 24, 90, 285],
        [255, 92, 28, 215, 290],
        [320, 175, 21, 355, 295],
      ];
      body = heads
        .map(([cx, cy, vr, sx, sy]) => {
          let rays = '';
          const rayCount = 20;
          for (let i = 0; i < rayCount; i++) {
            const ang = (i / rayCount) * Math.PI * 2;
            const px = cx + Math.cos(ang) * (vr + 6);
            const py = cy + Math.sin(ang) * (vr + 6);
            rays += `<line x1="${cx + Math.cos(ang) * (vr - 2)}" y1="${cy + Math.sin(ang) * (vr - 2)}" x2="${px}" y2="${py}" stroke="#1247a1" stroke-width="2.6"/>`;
            for (let k = 1; k <= 3; k++) {
              const bx = cx + Math.cos(ang) * (vr + 9 + k * 7.5);
              const by = cy + Math.sin(ang) * (vr + 9 + k * 7.5);
              rays += `<circle cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="3.4" fill="#1d6fe2" stroke="#0d3578" stroke-width="1"/>`;
            }
          }
          return `
            <path d="M ${sx} ${sy} L ${cx} ${cy + vr - 2}" stroke="#1c61c4" stroke-width="7" stroke-linecap="round"/>
            <path d="M ${sx} ${sy} L ${cx} ${cy + vr - 2}" stroke="#8cc3ff" stroke-width="2.4" stroke-linecap="round"/>
            ${rays}
            <circle cx="${cx}" cy="${cy}" r="${vr}" fill="#1449a8" stroke="#0b2d6e" stroke-width="2.5"/>
            <circle cx="${cx - vr * 0.25}" cy="${cy - vr * 0.25}" r="${vr * 0.35}" fill="#5aa2f7" opacity="0.65"/>
          `;
        })
        .join('');
      break;
    }
  }

  return `<svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg" class="r1-lcb-fallback-svg">${bg}${body}</svg>`;
}
