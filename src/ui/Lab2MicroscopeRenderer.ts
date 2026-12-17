import { Lab2CaseId, Lab2DebrisKind, Lab2Difficulty, Lab2PrepMethod } from '../data/lab2Cases';

export interface Lab2FieldItem {
  id: string;
  isFungus: boolean;
  debrisKind?: Lab2DebrisKind;
  x: number; // Normalized [-0.72, 0.72] from center of circular ocular
  y: number;
  rot: number;
  scale: number;
  radius: number; // Normalized hit radius
  found: boolean;
  wrongFlash: number; // >0 while flashing red X
  foundPulse: number; // >0 animation timer after found
  seed: number;
}

export interface Lab2FloatingPopup {
  x: number;
  y: number;
  text: string;
  color: string;
  age: number;
  maxAge: number;
}

export interface Lab2RenderState {
  caseId: Lab2CaseId;
  difficulty: Lab2Difficulty;
  selectedPrep: Lab2PrepMethod | null;
  reagentApplied: boolean;
  dropWaveAge: number; // 0..1.2s expanding droplet ripple
  coverslipPlaced: boolean;
  coverslipAnim: number; // 0..1 slide-in
  warmProgress: number; // 0..1 KOH keratin clearing
  temperature: number;
  overheatFlash: number; // 0..1
  contrast: number; // 0..100
  contrastOptimal: boolean;
  canClickTargets: boolean;
  items: Lab2FieldItem[];
  popups: Lab2FloatingPopup[];
  time: number;
}

export function spawnLab2FieldItems(
  caseId: Lab2CaseId,
  difficulty: Lab2Difficulty,
  targetCount: number
): Lab2FieldItem[] {
  const items: Lab2FieldItem[] = [];
  const placed: Array<{ x: number; y: number; r: number }> = [];

  const placeNonOverlapping = (r: number, maxRadius = 0.66): { x: number; y: number } => {
    for (let attempt = 0; attempt < 90; attempt++) {
      const ang = Math.random() * Math.PI * 2;
      const dist = Math.sqrt(Math.random()) * maxRadius;
      const x = Math.cos(ang) * dist;
      const y = Math.sin(ang) * dist;
      let ok = true;
      for (const p of placed) {
        if (Math.hypot(x - p.x, y - p.y) < r + p.r + 0.08) {
          ok = false;
          break;
        }
      }
      if (ok) {
        placed.push({ x, y, r });
        return { x, y };
      }
    }
    const fallbackAng = placed.length * 2.39996;
    const x = Math.cos(fallbackAng) * 0.45;
    const y = Math.sin(fallbackAng) * 0.45;
    placed.push({ x, y, r });
    return { x, y };
  };

  // True fungal targets
  for (let i = 0; i < targetCount; i++) {
    const r = difficulty === 'beginner' ? 0.145 : 0.128;
    const pos = placeNonOverlapping(r, 0.62);
    items.push({
      id: `fungus_${i}`,
      isFungus: true,
      x: pos.x,
      y: pos.y,
      rot: Math.random() * Math.PI * 2,
      scale: 0.92 + Math.random() * 0.24,
      radius: r,
      found: false,
      wrongFlash: 0,
      foundPulse: 0,
      seed: Math.random() * 1000,
    });
  }

  // Harmless look-alike debris artifacts
  const debrisKinds: Lab2DebrisKind[] =
    difficulty === 'expert'
      ? ['air_bubble', 'oil_droplet', 'lint_fiber', 'epithelial_cell', 'air_bubble', 'lint_fiber', 'oil_droplet']
      : ['air_bubble', 'oil_droplet', 'lint_fiber', 'epithelial_cell', 'air_bubble'];

  for (let i = 0; i < debrisKinds.length; i++) {
    const kind = debrisKinds[i];
    const r = kind === 'epithelial_cell' ? 0.13 : kind === 'lint_fiber' ? 0.125 : 0.105;
    const pos = placeNonOverlapping(r, 0.7);
    items.push({
      id: `debris_${i}`,
      isFungus: false,
      debrisKind: kind,
      x: pos.x,
      y: pos.y,
      rot: Math.random() * Math.PI * 2,
      scale: 0.85 + Math.random() * 0.3,
      radius: r,
      found: false,
      wrongFlash: 0,
      foundPulse: 0,
      seed: Math.random() * 1000,
    });
  }

  return items;
}

export function renderLab2Microscope(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  st: Lab2RenderState
): void {
  const cx = w * 0.5;
  const cy = h * 0.5;
  const R = Math.min(w, h) * 0.445;
  const uiScale = R / 170;

  ctx.clearRect(0, 0, w, h);

  // Outer pastel pixel-arcade ocular housing (crisp dark plum ring + glowing mint/coral accent + dial ticks)
  ctx.save();
  const isOverheat = st.overheatFlash > 0.05 || st.temperature > 76;
  const isOptimalZone =
    (st.temperature >= 50 && st.temperature <= 70) ||
    (st.canClickTargets && st.contrastOptimal);
  const ringAccent = isOverheat ? '#ff5c77' : isOptimalZone ? '#2cd4a7' : '#8b6cc9';

  // Outer dark plum rim
  ctx.beginPath();
  ctx.arc(cx, cy, R + 16 * uiScale * 0.72, 0, Math.PI * 2);
  ctx.fillStyle = '#3d234d';
  ctx.fill();

  // Middle glowing arcade bezel ring
  ctx.beginPath();
  ctx.arc(cx, cy, R + 9.5 * uiScale * 0.72, 0, Math.PI * 2);
  ctx.strokeStyle = ringAccent;
  ctx.lineWidth = Math.max(4, 5.2 * uiScale * 0.72);
  ctx.stroke();

  // Crisp precision dial ticks around the outer housing (like the reference ocular)
  ctx.strokeStyle = 'rgba(255, 248, 238, 0.55)';
  ctx.lineWidth = Math.max(1.5, 1.8 * uiScale * 0.72);
  const tickCount = 24;
  for (let i = 0; i < tickCount; i++) {
    const a = (i / tickCount) * Math.PI * 2;
    const isMajor = i % 6 === 0;
    const r0 = R + (isMajor ? 1.5 : 3.5) * uiScale * 0.72;
    const r1 = R + 7.5 * uiScale * 0.72;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    ctx.stroke();
  }

  // Inner dark plum lip
  ctx.beginPath();
  ctx.arc(cx, cy, R + 2, 0, Math.PI * 2);
  ctx.strokeStyle = '#2b1938';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Clip inside ocular field of view
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.clip();

  // Contrast controls brightfield vs phase-contrast condenser illumination
  // Low contrast = bright washed cream; Optimal (52..86) = crisp luminous ivory-mint relief; Too high = overly dark
  const cNorm = st.contrast / 100;
  const bgL = Math.round(248 - cNorm * 82);
  const bgR = Math.round(Math.min(255, bgL - 2));
  const bgG = Math.round(Math.min(255, bgL + 4));
  const bgB = Math.round(Math.min(255, bgL + 2));

  const fieldGrad = ctx.createRadialGradient(cx - R * 0.1, cy - R * 0.1, R * 0.08, cx, cy, R * 1.04);
  fieldGrad.addColorStop(0, `rgb(${bgR}, ${bgG}, ${bgB})`);
  fieldGrad.addColorStop(0.76, `rgb(${Math.max(48, bgR - 18)}, ${Math.max(58, bgG - 12)}, ${Math.max(62, bgB - 10)})`);
  fieldGrad.addColorStop(1, `rgb(${Math.max(28, bgR - 58)}, ${Math.max(38, bgG - 48)}, ${Math.max(46, bgB - 42)})`);
  ctx.fillStyle = fieldGrad;
  ctx.fillRect(0, 0, w, h);

  // Crisp optical micrometer reticle + dashed guide ring
  ctx.strokeStyle = `rgba(61, 35, 77, ${0.14 + cNorm * 0.08})`;
  ctx.lineWidth = Math.max(1, 1.15 * uiScale * 0.72);
  ctx.beginPath();
  ctx.moveTo(cx - R * 0.9, cy);
  ctx.lineTo(cx + R * 0.9, cy);
  ctx.moveTo(cx, cy - R * 0.9);
  ctx.lineTo(cx, cy + R * 0.9);
  ctx.stroke();

  // Subtle dashed concentric measurement ring
  ctx.save();
  ctx.setLineDash([6, 6]);
  ctx.strokeStyle = `rgba(61, 35, 77, ${0.1 + cNorm * 0.06})`;
  ctx.beginPath();
  ctx.arc(cx, cy, R * 0.56, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  for (let tick = -4; tick <= 4; tick++) {
    if (tick === 0) continue;
    const tx = cx + tick * R * 0.18;
    const ty = cy + tick * R * 0.18;
    const tl = 5 * uiScale * 0.75;
    ctx.beginPath();
    ctx.moveTo(tx, cy - tl);
    ctx.lineTo(tx, cy + tl);
    ctx.moveTo(cx - tl, ty);
    ctx.lineTo(cx + tl, ty);
    ctx.stroke();
  }

  // Clearing factor determines how visible fungal elements are
  const isKoh = st.selectedPrep === 'koh';
  const prepClarity = isKoh
    ? (st.reagentApplied ? 0.28 : 0.08) + st.warmProgress * 0.72
    : (st.reagentApplied ? 0.42 : 0.12) + (st.coverslipPlaced ? 0.58 : 0);

  // Contrast quality peaks around contrast = 70
  const contrastDelta = Math.abs(st.contrast - 70);
  const contrastQuality = Math.max(0.18, 1 - contrastDelta / 65);
  const fungalVisibility = Math.min(1, prepClarity * (0.28 + contrastQuality * 0.78));

  // Uncleared keratin / mucosal haze (clears smoothly during KOH warming or coverslip flatten)
  const hazeAlpha = Math.max(0, (1 - prepClarity) * (isKoh ? 0.72 : 0.48));
  if (hazeAlpha > 0.02) {
    ctx.save();
    for (let i = 0; i < 16; i++) {
      const ang = i * 2.39996;
      const dist = ((i * 0.19) % 0.78) * R;
      const hx = cx + Math.cos(ang) * dist;
      const hy = cy + Math.sin(ang) * dist;
      const hr = R * (0.14 + (i % 4) * 0.055);
      ctx.fillStyle = `rgba(182, 168, 146, ${hazeAlpha * 0.45})`;
      ctx.strokeStyle = `rgba(128, 114, 96, ${hazeAlpha * 0.32})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(hx - hr, hy - hr * 0.35);
      ctx.lineTo(hx - hr * 0.2, hy - hr * 0.85);
      ctx.lineTo(hx + hr * 0.85, hy - hr * 0.3);
      ctx.lineTo(hx + hr * 0.65, hy + hr * 0.7);
      ctx.lineTo(hx - hr * 0.55, hy + hr * 0.62);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  // Draw all field items (debris first, then fungi on top so targets stay legible)
  const sortedItems = [...st.items].sort((a, b) => Number(a.isFungus) - Number(b.isFungus));
  for (const item of sortedItems) {
    const px = cx + item.x * R;
    const py = cy + item.y * R;
    const s = uiScale * item.scale;

    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(item.rot);
    ctx.scale(s, s);

    if (item.isFungus) {
      const baseAlpha =
        st.difficulty === 'beginner'
          ? Math.min(1, fungalVisibility * 1.1)
          : Math.min(0.95, fungalVisibility * 0.92);
      ctx.globalAlpha = Math.max(0.08, baseAlpha);
      const assistGlow =
        st.difficulty === 'beginner' && st.canClickTargets && !item.found && st.contrastOptimal;
      drawFungalStructure(ctx, st.caseId, contrastQuality, assistGlow, st.time + item.seed);
    } else if (item.debrisKind) {
      const debrisAlpha =
        item.debrisKind === 'epithelial_cell'
          ? Math.max(0.16, 0.72 - (isKoh ? st.warmProgress * 0.46 : 0.12))
          : 0.88;
      ctx.globalAlpha = debrisAlpha;
      drawDebrisArtifact(ctx, item.debrisKind, contrastQuality);
    }

    ctx.restore();

    // Found fungal highlight ring
    if (item.found) {
      const ringR = item.radius * R * (0.94 + Math.sin(st.time * 4 + item.seed) * 0.04);
      const badgeR = Math.max(9, 10 * uiScale * 0.85);
      ctx.save();
      ctx.strokeStyle = '#18b882';
      ctx.lineWidth = Math.max(3, 3.2 * uiScale * 0.8);
      ctx.beginPath();
      ctx.arc(px, py, ringR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(44, 212, 167, 0.18)';
      ctx.fill();
      // Crisp check badge
      const bx = px + ringR * 0.68;
      const by = py - ringR * 0.68;
      ctx.fillStyle = '#149e6f';
      ctx.beginPath();
      ctx.arc(bx, by, badgeR, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fff8ee';
      ctx.lineWidth = Math.max(2, 2.2 * uiScale * 0.8);
      ctx.beginPath();
      ctx.moveTo(bx - badgeR * 0.42, by);
      ctx.lineTo(bx - badgeR * 0.1, by + badgeR * 0.34);
      ctx.lineTo(bx + badgeR * 0.46, by - badgeR * 0.38);
      ctx.stroke();
      ctx.restore();
    }

    // Wrong debris click red X flash
    if (item.wrongFlash > 0) {
      const ringR = item.radius * R;
      const shake = Math.sin(item.wrongFlash * 42) * 3.5;
      const xSize = Math.max(9, 10 * uiScale * 0.85);
      ctx.save();
      ctx.globalAlpha = Math.min(1, item.wrongFlash * 1.4);
      ctx.strokeStyle = '#e84366';
      ctx.lineWidth = Math.max(3, 3.2 * uiScale * 0.8);
      ctx.beginPath();
      ctx.arc(px + shake, py, ringR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(px + shake - xSize, py - xSize);
      ctx.lineTo(px + shake + xSize, py + xSize);
      ctx.moveTo(px + shake + xSize, py - xSize);
      ctx.lineTo(px + shake - xSize, py + xSize);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Expanding reagent droplet ripple
  if (st.dropWaveAge > 0 && st.dropWaveAge < 1.2) {
    const u = st.dropWaveAge / 1.2;
    ctx.save();
    ctx.strokeStyle =
      st.selectedPrep === 'koh'
        ? `rgba(255, 168, 76, ${(1 - u) * 0.82})`
        : `rgba(44, 212, 167, ${(1 - u) * 0.85})`;
    ctx.lineWidth = (4.5 * (1 - u) + 1.5) * uiScale * 0.8;
    ctx.beginPath();
    ctx.arc(cx, cy, u * R * 1.05, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Fresh prep coverslip glass edge glint
  if (st.coverslipPlaced && st.coverslipAnim > 0) {
    const slideOffset = (1 - st.coverslipAnim) * R * 1.4;
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(cx - R * 0.78 + slideOffset, cy - R * 0.78, R * 1.56, R * 1.56);
    ctx.restore();
  }

  // Gentle warming shimmer glow while in green 50–70°C zone
  if (st.temperature >= 50 && st.temperature <= 72) {
    const pulse = 0.08 + Math.sin(st.time * 8) * 0.04;
    ctx.fillStyle = `rgba(74, 232, 168, ${pulse})`;
    ctx.fillRect(0, 0, w, h);
  }

  // Overheat flash (>80°C)
  if (st.overheatFlash > 0) {
    ctx.fillStyle = `rgba(255, 92, 119, ${st.overheatFlash * 0.38})`;
    ctx.fillRect(0, 0, w, h);
  }

  // Floating score popups
  const popFontSize = Math.round(Math.max(15, 15 * uiScale * 0.9));
  for (const pop of st.popups) {
    const u = pop.age / pop.maxAge;
    const px = cx + pop.x * R;
    const py = cy + pop.y * R - u * 34;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - u * u);
    ctx.font = `bold ${popFontSize}px "Silkscreen", "Varela Round", sans-serif`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#3d234d';
    ctx.strokeText(pop.text, px, py);
    ctx.fillStyle = pop.color;
    ctx.fillText(pop.text, px, py);
    ctx.restore();
  }

  // Ocular inner edge vignette
  const vig = ctx.createRadialGradient(cx, cy, R * 0.78, cx, cy, R);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(43, 25, 56, 0.34)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);

  ctx.restore();
}

function drawFungalStructure(
  ctx: CanvasRenderingContext2D,
  caseId: Lab2CaseId,
  contrastQuality: number,
  assistGlow: boolean,
  t: number
): void {
  const wallStroke = assistGlow
    ? '#0d8a72'
    : `rgba(38, 78, 86, ${0.42 + contrastQuality * 0.48})`;
  const innerFill = assistGlow
    ? 'rgba(130, 255, 224, 0.52)'
    : `rgba(218, 244, 242, ${0.35 + contrastQuality * 0.35})`;

  if (assistGlow) {
    ctx.shadowColor = 'rgba(25, 195, 186, 0.65)';
    ctx.shadowBlur = 7 + Math.sin(t * 4) * 2;
  }

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  switch (caseId) {
    case 'tinea_versicolor': {
      // "Spaghetti and meatballs": cluster of round budding yeasts + short curved stubby hyphae
      // Short curved hyphae ("spaghetti")
      const strands: Array<[number, number, number, number, number, number]> = [
        [-20, -6, -6, -15, 12, -10],
        [-14, 12, 2, 18, 19, 8],
        [4, -2, 16, -6, 24, 5],
      ];
      for (const [x0, y0, qx, qy, x1, y1] of strands) {
        ctx.strokeStyle = wallStroke;
        ctx.lineWidth = 4.6;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.quadraticCurveTo(qx, qy, x1, y1);
        ctx.stroke();

        ctx.strokeStyle = innerFill;
        ctx.lineWidth = 2.0;
        ctx.stroke();
      }
      // Cluster of round thick-walled yeast cells ("meatballs")
      const balls: Array<[number, number, number]> = [
        [-8, -2, 5.2],
        [-1, 5, 4.8],
        [-13, 5, 4.4],
        [-4, -9, 4.2],
        [6, 1, 4.6],
        [-16, -10, 3.8],
      ];
      for (const [bx, by, br] of balls) {
        ctx.fillStyle = innerFill;
        ctx.strokeStyle = wallStroke;
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      break;
    }

    case 'dermatophytosis': {
      // Branching septate hyphae + chain of barrel-shaped arthroconidia
      const drawSeptateBranch = (x0: number, y0: number, x1: number, y1: number, septaCount: number) => {
        ctx.strokeStyle = wallStroke;
        ctx.lineWidth = 6.2;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();

        ctx.strokeStyle = innerFill;
        ctx.lineWidth = 3.0;
        ctx.stroke();

        // Crisp cross-walls (septa)
        const dx = x1 - x0;
        const dy = y1 - y0;
        const len = Math.hypot(dx, dy) || 1;
        const nx = (-dy / len) * 3.1;
        const ny = (dx / len) * 3.1;
        ctx.strokeStyle = wallStroke;
        ctx.lineWidth = 1.6;
        for (let i = 1; i <= septaCount; i++) {
          const u = i / (septaCount + 1);
          const sx = x0 + dx * u;
          const sy = y0 + dy * u;
          ctx.beginPath();
          ctx.moveTo(sx - nx, sy - ny);
          ctx.lineTo(sx + nx, sy + ny);
          ctx.stroke();
        }
      };

      drawSeptateBranch(-24, 10, 22, -12, 4);
      drawSeptateBranch(-2, 0, 14, 16, 2);

      // Barrel-shaped arthroconidia chain branching off
      for (let i = 0; i < 3; i++) {
        ctx.save();
        ctx.translate(-12 + i * 7.5, -10 - i * 3.5);
        ctx.rotate(-0.45);
        ctx.fillStyle = innerFill;
        ctx.strokeStyle = wallStroke;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.roundRect(-3.4, -2.8, 6.8, 5.6, 1.8);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      break;
    }

    case 'vaginal_candidiasis': {
      // Oval budding yeast cells (blastoconidia) + elongated pinched pseudohyphae with constrictions
      const segments: Array<[number, number, number, number, number]> = [
        [-20, 8, -0.35, 8.2, 3.6],
        [-5, 2, -0.35, 8.2, 3.6],
        [10, -4, -0.35, 8.0, 3.5],
        [23, -10, -0.35, 6.8, 3.2],
      ];
      for (const [sx, sy, ang, rx, ry] of segments) {
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(ang);
        ctx.fillStyle = innerFill;
        ctx.strokeStyle = wallStroke;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      // Oval budding yeast cells pinching off junctions
      const buds: Array<[number, number, number, number]> = [
        [-12, -5, 4.4, 3.2],
        [-16, -9, 2.7, 2.1],
        [3, 9, 4.8, 3.4],
        [9, 12, 2.8, 2.2],
      ];
      for (const [bx, by, rx, ry] of buds) {
        ctx.fillStyle = innerFill;
        ctx.strokeStyle = wallStroke;
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.ellipse(bx, by, rx, ry, 0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      break;
    }

    case 'fungal_keratitis': {
      // Fragmented hyaline hyphae with crisp septation
      const drawFragment = (x0: number, y0: number, x1: number, y1: number, septa: number) => {
        ctx.strokeStyle = wallStroke;
        ctx.lineWidth = 5.6;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();

        ctx.strokeStyle = innerFill;
        ctx.lineWidth = 2.6;
        ctx.stroke();

        const dx = x1 - x0;
        const dy = y1 - y0;
        const len = Math.hypot(dx, dy) || 1;
        const nx = (-dy / len) * 2.9;
        const ny = (dx / len) * 2.9;
        ctx.strokeStyle = wallStroke;
        ctx.lineWidth = 1.7;
        for (let i = 1; i <= septa; i++) {
          const u = i / (septa + 1);
          ctx.beginPath();
          ctx.moveTo(x0 + dx * u - nx, y0 + dy * u - ny);
          ctx.lineTo(x0 + dx * u + nx, y0 + dy * u + ny);
          ctx.stroke();
        }
      };

      drawFragment(-22, 6, -4, -3, 2);
      drawFragment(3, -7, 22, -13, 2);
      drawFragment(-8, 15, 13, 7, 2);
      break;
    }
  }
}

function drawDebrisArtifact(
  ctx: CanvasRenderingContext2D,
  kind: Lab2DebrisKind,
  contrastQuality: number
): void {
  switch (kind) {
    case 'air_bubble': {
      // Thick black refractive outer ring + bright hollow center
      ctx.fillStyle = 'rgba(248, 254, 255, 0.85)';
      ctx.strokeStyle = `rgba(22, 30, 38, ${0.72 + contrastQuality * 0.25})`;
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.arc(0, 0, 11.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Specular crescent
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(-2, -2, 6.5, Math.PI * 1.05, Math.PI * 1.55);
      ctx.stroke();
      break;
    }

    case 'oil_droplet': {
      // Smooth glossy amber-tinted lipid globule
      const grad = ctx.createRadialGradient(-3, -3, 1.5, 0, 0, 10.5);
      grad.addColorStop(0, 'rgba(255, 250, 210, 0.95)');
      grad.addColorStop(0.65, 'rgba(218, 182, 88, 0.72)');
      grad.addColorStop(1, 'rgba(130, 96, 28, 0.85)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, 10.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'lint_fiber': {
      // Flat, twisted, frayed cotton/lint ribbon without septa
      ctx.strokeStyle = `rgba(82, 76, 98, ${0.52 + contrastQuality * 0.3})`;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-24, -5);
      ctx.bezierCurveTo(-10, -14, 4, 14, 22, 2);
      ctx.stroke();
      // Frayed loose ends
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(22, 2);
      ctx.lineTo(27, -2);
      ctx.moveTo(22, 2);
      ctx.lineTo(26, 6);
      ctx.moveTo(-24, -5);
      ctx.lineTo(-28, -8);
      ctx.stroke();
      break;
    }

    case 'epithelial_cell': {
      // Large flat polygonal squamous host cell with small central nucleus
      ctx.fillStyle = 'rgba(176, 166, 152, 0.34)';
      ctx.strokeStyle = 'rgba(116, 106, 94, 0.56)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-18, -7);
      ctx.lineTo(-5, -17);
      ctx.lineTo(14, -12);
      ctx.lineTo(19, 5);
      ctx.lineTo(5, 16);
      ctx.lineTo(-14, 11);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Central nucleus
      ctx.fillStyle = 'rgba(104, 92, 86, 0.58)';
      ctx.beginPath();
      ctx.ellipse(1, 0, 4.2, 3.2, 0.2, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
  }
}
