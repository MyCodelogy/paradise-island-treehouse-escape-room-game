export interface SlideYeastTarget {
  id: number;
  /** Normalized coordinates inside circular viewport (-1..1) */
  nx: number;
  ny: number;
  bodyR: number;
  haloR: number;
  budAngle: number;
  budR: number;
  found: boolean;
  driftPhase: number;
}

export interface SlideDistractorCell {
  id: number;
  nx: number;
  ny: number;
  r: number;
  kind: 'lymphocyte' | 'rbc' | 'debris';
  driftPhase: number;
  flashTimer: number;
}

export interface MicroscopeHitResult {
  hit: 'yeast' | 'already_found' | 'distractor' | 'miss';
  yeastId?: number;
  distractorKind?: 'lymphocyte' | 'rbc' | 'debris';
}

export class Room6IndiaInkCanvas {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private rafId = 0;
  private mode: 'prep' | 'scope' = 'prep';
  private time = 0;

  // Step 1 Prep animation state
  private inkApplied = false;
  private inkSpread = 0; // 0..1

  // Step 2 Microscope slide entities
  private yeasts: SlideYeastTarget[] = [];
  private distractors: SlideDistractorCell[] = [];
  private carbonSpecks: Array<{ nx: number; ny: number; r: number; a: number }> = [];
  private hoverNorm: { x: number; y: number } | null = null;
  private focusLevel = 1.0; // 0.6..1.0 (1.0 = sharpest focus)
  private contrastLevel = 1.0; // 0.75..1.25 (1.0 = default ink contrast)

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D context unavailable');
    this.ctx = ctx;
    this.initSlideEntities();
  }

  public setOptics(focusPct: number, contrastPct: number): void {
    this.focusLevel = Math.max(0.6, Math.min(1.0, focusPct / 100));
    this.contrastLevel = Math.max(0.75, Math.min(1.25, contrastPct / 100));
  }

  private initSlideEntities(): void {
    // 3 unmistakable narrow-based budding yeasts with bright clear halos
    this.yeasts = [
      { id: 0, nx: -0.34, ny: -0.22, bodyR: 15, haloR: 40, budAngle: -0.55, budR: 8.5, found: false, driftPhase: 0.4 },
      { id: 1, nx: 0.31, ny: -0.10, bodyR: 16, haloR: 43, budAngle: 2.35, budR: 9.0, found: false, driftPhase: 2.1 },
      { id: 2, nx: -0.05, ny: 0.34, bodyR: 14, haloR: 38, budAngle: 0.65, budR: 8.0, found: false, driftPhase: 4.0 },
    ];

    // Normal CSF cell & ink-debris distractors (NO clear halo!)
    this.distractors = [
      { id: 0, nx: -0.52, ny: 0.28, r: 15, kind: 'lymphocyte', driftPhase: 1.1, flashTimer: 0 },
      { id: 1, nx: 0.14, ny: -0.48, r: 14, kind: 'lymphocyte', driftPhase: 2.8, flashTimer: 0 },
      { id: 2, nx: 0.48, ny: 0.32, r: 11, kind: 'rbc', driftPhase: 0.9, flashTimer: 0 },
      { id: 3, nx: -0.22, ny: 0.06, r: 10, kind: 'rbc', driftPhase: 3.4, flashTimer: 0 },
      { id: 4, nx: 0.56, ny: -0.34, r: 8, kind: 'debris', driftPhase: 5.0, flashTimer: 0 },
    ];

    // Deterministic carbon-ink particulate texture (seeded pseudo-random)
    this.carbonSpecks = [];
    let seed = 1337;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < 240; i++) {
      const ang = rand() * Math.PI * 2;
      const dist = Math.sqrt(rand()) * 0.98;
      this.carbonSpecks.push({
        nx: Math.cos(ang) * dist,
        ny: Math.sin(ang) * dist,
        r: 1.1 + rand() * 2.2,
        a: 0.14 + rand() * 0.28,
      });
    }
  }

  public setMode(mode: 'prep' | 'scope', inkApplied: boolean, foundIds: Set<number>): void {
    this.mode = mode;
    this.inkApplied = inkApplied;
    this.inkSpread = inkApplied ? Math.max(this.inkSpread, 0.02) : 0;
    for (const y of this.yeasts) {
      y.found = foundIds.has(y.id);
    }
  }

  public triggerInkDrop(): void {
    this.inkApplied = true;
    this.inkSpread = 0.02;
  }

  public setFoundIds(foundIds: Set<number>): void {
    for (const y of this.yeasts) {
      y.found = foundIds.has(y.id);
    }
  }

  public setHover(clientX: number | null, clientY: number | null): void {
    if (clientX === null || clientY === null) {
      this.hoverNorm = null;
      return;
    }
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const cx = rect.width * 0.5;
    const cy = rect.height * 0.465;
    const radius = Math.min(rect.width, rect.height) * 0.40;
    this.hoverNorm = {
      x: (clientX - rect.left - cx) / radius,
      y: (clientY - rect.top - cy) / radius,
    };
  }

  public hitTestScope(clientX: number, clientY: number): MicroscopeHitResult {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return { hit: 'miss' };
    const cx = rect.width * 0.5;
    const cy = rect.height * 0.465;
    const radius = Math.min(rect.width, rect.height) * 0.40;
    const px = clientX - rect.left;
    const py = clientY - rect.top;
    const scale = radius / 190;

    // Check haloed yeasts first (generous halo hit target for comfortable mouse + touch)
    for (const y of this.yeasts) {
      const { x, y: yy } = this.getEntityScreenPos(y.nx, y.ny, y.driftPhase, cx, cy, radius);
      const hitR = (y.haloR + 8) * scale;
      if (Math.hypot(px - x, py - yy) <= hitR) {
        if (y.found) return { hit: 'already_found', yeastId: y.id };
        y.found = true;
        return { hit: 'yeast', yeastId: y.id };
      }
    }

    // Check normal CSF cell distractors
    for (const d of this.distractors) {
      const { x, y: dy } = this.getEntityScreenPos(d.nx, d.ny, d.driftPhase, cx, cy, radius);
      const hitR = Math.max(20, (d.r + 10) * scale);
      if (Math.hypot(px - x, py - dy) <= hitR) {
        d.flashTimer = 0.85;
        return { hit: 'distractor', distractorKind: d.kind };
      }
    }

    return { hit: 'miss' };
  }

  public start(): void {
    if (this.rafId) return;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      this.time += dt;
      if (this.inkApplied && this.inkSpread < 1) {
        this.inkSpread = Math.min(1, this.inkSpread + dt * 1.15);
      }
      for (const d of this.distractors) {
        if (d.flashTimer > 0) d.flashTimer = Math.max(0, d.flashTimer - dt);
      }
      this.draw();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public stop(): void {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
  }

  private getEntityScreenPos(
    nx: number,
    ny: number,
    phase: number,
    cx: number,
    cy: number,
    radius: number
  ): { x: number; y: number } {
    const dx = Math.sin(this.time * 0.75 + phase) * 0.012;
    const dy = Math.cos(this.time * 0.62 + phase * 1.3) * 0.012;
    return {
      x: cx + (nx + dx) * radius,
      y: cy + (ny + dy) * radius,
    };
  }

  private resizeIfNeeded(): { w: number; h: number } {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(260, Math.round(rect.width));
    const h = Math.max(220, Math.round(rect.height));
    if (this.canvas.width !== Math.round(w * dpr) || this.canvas.height !== Math.round(h * dpr)) {
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);
    }
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { w, h };
  }

  private draw(): void {
    const { w, h } = this.resizeIfNeeded();
    if (this.mode === 'prep') {
      this.drawPrepScene(w, h);
    } else {
      this.drawMicroscopeScene(w, h);
    }
  }

  private drawPrepScene(w: number, h: number): void {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, w, h);

    // Soft pastel laboratory bench backdrop
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#eefbf7');
    bg.addColorStop(1, '#dff2fb');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle bench grid
    ctx.strokeStyle = 'rgba(95, 139, 230, 0.10)';
    ctx.lineWidth = 1;
    for (let x = 24; x < w; x += 28) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 24; y < h; y += 28) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    const cx = w * 0.5;
    const slideY = h * 0.62;
    const slideW = Math.min(w * 0.78, 360);
    const slideH = Math.min(h * 0.34, 114);

    // Glass microscope slide shadow
    ctx.fillStyle = 'rgba(36, 27, 58, 0.12)';
    ctx.beginPath();
    ctx.roundRect(cx - slideW / 2 + 6, slideY - slideH / 2 + 8, slideW, slideH, 10);
    ctx.fill();

    // Glass microscope slide body
    const glassGrad = ctx.createLinearGradient(cx - slideW / 2, slideY - slideH / 2, cx + slideW / 2, slideY + slideH / 2);
    glassGrad.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
    glassGrad.addColorStop(0.5, 'rgba(220, 246, 250, 0.88)');
    glassGrad.addColorStop(1, 'rgba(242, 252, 255, 0.94)');
    ctx.fillStyle = glassGrad;
    ctx.strokeStyle = '#6db8c9';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(cx - slideW / 2, slideY - slideH / 2, slideW, slideH, 10);
    ctx.fill();
    ctx.stroke();

    // Frosted label strip on left of slide
    ctx.fillStyle = '#ffe5eb';
    ctx.strokeStyle = '#e38ea0';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(cx - slideW / 2 + 10, slideY - slideH / 2 + 10, 64, slideH - 20, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#3a2f56';
    ctx.font = '700 12px "Varela Round", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('CSF', cx - slideW / 2 + 42, slideY - 8);
    ctx.font = '600 10px "Varela Round", sans-serif';
    ctx.fillText('SLIDE #6A', cx - slideW / 2 + 42, slideY + 10);

    // CSF fluid droplet in center of slide
    const dropX = cx + 22;
    const dropY = slideY;
    const baseDropR = Math.min(slideH * 0.36, 40);

    ctx.save();
    ctx.beginPath();
    ctx.ellipse(dropX, dropY, baseDropR * 1.15, baseDropR * 0.92, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(248, 240, 210, 0.78)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(180, 165, 128, 0.7)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Expanding dark India ink negative stain pool
    if (this.inkSpread > 0) {
      const ease = 1 - Math.pow(1 - this.inkSpread, 3);
      const inkRx = baseDropR * (0.25 + ease * 0.92);
      const inkRy = baseDropR * (0.22 + ease * 0.72);
      ctx.beginPath();
      ctx.ellipse(dropX, dropY, inkRx, inkRy, 0, 0, Math.PI * 2);
      const inkGrad = ctx.createRadialGradient(dropX, dropY, 4, dropX, dropY, inkRx);
      inkGrad.addColorStop(0, '#131020');
      inkGrad.addColorStop(0.82, '#1f1933');
      inkGrad.addColorStop(1, 'rgba(34, 26, 56, 0.85)');
      ctx.fillStyle = inkGrad;
      ctx.fill();

      // Tiny bright excluded clear halo pinpoints emerging once ink spreads!
      if (ease > 0.45) {
        const haloAlpha = Math.min(1, (ease - 0.45) / 0.55);
        const pts = [
          { x: dropX - 15, y: dropY - 7, r: 6.2 },
          { x: dropX + 14, y: dropY - 4, r: 6.8 },
          { x: dropX - 2, y: dropY + 12, r: 5.8 },
        ];
        for (const p of pts) {
          ctx.fillStyle = `rgba(240, 252, 250, ${haloAlpha * 0.92})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = `rgba(176, 206, 224, ${haloAlpha})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r * 0.42, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.restore();

    // Animated India ink glass dropper hovering above the CSF droplet
    const bob = this.inkApplied ? 0 : Math.sin(this.time * 3.0) * 5;
    const dropperTipY = slideY - slideH * 0.5 - 12 + bob;
    const dropperX = dropX;
    const dropperScale = Math.min(1, Math.max(0.62, (dropperTipY - 10) / 96));

    // Falling dark ink droplet mid-air during early spread
    if (this.inkApplied && this.inkSpread < 0.35) {
      const t = this.inkSpread / 0.35;
      const fy = dropperTipY + 4 + t * (dropY - dropperTipY - 4);
      ctx.fillStyle = '#19142b';
      ctx.beginPath();
      ctx.arc(dropperX, fy, 6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Dropper glass tube
    ctx.fillStyle = 'rgba(218, 245, 250, 0.88)';
    ctx.strokeStyle = '#537ea8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(dropperX - 10 * dropperScale, dropperTipY - 56 * dropperScale);
    ctx.lineTo(dropperX + 10 * dropperScale, dropperTipY - 56 * dropperScale);
    ctx.lineTo(dropperX + 3 * dropperScale, dropperTipY);
    ctx.lineTo(dropperX - 3 * dropperScale, dropperTipY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Dark carbon ink inside dropper pipette
    ctx.fillStyle = '#1b162e';
    ctx.beginPath();
    ctx.moveTo(dropperX - 7 * dropperScale, dropperTipY - 34 * dropperScale);
    ctx.lineTo(dropperX + 7 * dropperScale, dropperTipY - 34 * dropperScale);
    ctx.lineTo(dropperX + 2.2 * dropperScale, dropperTipY - 2);
    ctx.lineTo(dropperX - 2.2 * dropperScale, dropperTipY - 2);
    ctx.closePath();
    ctx.fill();

    // Pastel peach-pink rubber dropper bulb
    ctx.fillStyle = '#f89eb2';
    ctx.strokeStyle = '#c86079';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(
      dropperX - 15 * dropperScale,
      dropperTipY - 94 * dropperScale,
      30 * dropperScale,
      40 * dropperScale,
      [14 * dropperScale, 14 * dropperScale, 6 * dropperScale, 6 * dropperScale]
    );
    ctx.fill();
    ctx.stroke();

    // Status caption at bottom of prep canvas
    ctx.fillStyle = '#3a2f56';
    ctx.font = `700 ${w < 360 ? 11.5 : 13}px "Varela Round", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(
      this.inkApplied
        ? 'India ink spread — bright clear halos revealed!'
        : 'CSF sample ready on slide — apply India ink drop',
      cx,
      h - 14
    );
  }

  private drawMicroscopeScene(w: number, h: number): void {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, w, h);

    const cx = w * 0.5;
    const cy = h * 0.465;
    const radius = Math.min(w, h) * 0.40;
    const scale = radius / 190;

    // Outer pastel microscope housing bezel
    ctx.fillStyle = '#eef8f6';
    ctx.fillRect(0, 0, w, h);

    // Outer pastel turquoise & plum optical rim
    ctx.beginPath();
    ctx.arc(cx, cy, radius + 10, 0, Math.PI * 2);
    ctx.fillStyle = '#261e3d';
    ctx.fill();
    ctx.lineWidth = 4.5;
    ctx.strokeStyle = '#79dcd8';
    ctx.stroke();

    // Clip to circular microscope field of view
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.clip();

    // Apply subtle optical focus & contrast adjustment when tuned by the user
    const blurPx = Math.max(0, (1 - this.focusLevel) * 4.5);
    const hasFilter = blurPx > 0.08 || Math.abs(this.contrastLevel - 1.0) > 0.02;
    if (hasFilter && 'filter' in ctx) {
      ctx.filter = `blur(${blurPx.toFixed(2)}px) contrast(${Math.round(this.contrastLevel * 100)}%)`;
    }

    // Dark India ink carbon-particle background
    const fieldGrad = ctx.createRadialGradient(cx, cy, radius * 0.08, cx, cy, radius);
    fieldGrad.addColorStop(0, '#1e1c2e');
    fieldGrad.addColorStop(0.75, '#131120');
    fieldGrad.addColorStop(1, '#0b0914');
    ctx.fillStyle = fieldGrad;
    ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);

    // Fine suspended carbon ink particles
    for (const s of this.carbonSpecks) {
      const sx = cx + s.nx * radius;
      const sy = cy + s.ny * radius;
      ctx.fillStyle = `rgba(92, 88, 124, ${s.a})`;
      ctx.beginPath();
      ctx.arc(sx, sy, s.r * scale, 0, Math.PI * 2);
      ctx.fill();
    }

    // Draw normal CSF cell distractors (NO clear halo)
    for (const d of this.distractors) {
      const pos = this.getEntityScreenPos(d.nx, d.ny, d.driftPhase, cx, cy, radius);
      const r = d.r * scale;
      if (d.kind === 'lymphocyte') {
        // Soft pale cytoplasm + dark round nucleus, directly against dark ink (no wide halo)
        ctx.fillStyle = 'rgba(138, 134, 168, 0.55)';
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(76, 62, 114, 0.85)';
        ctx.beginPath();
        ctx.arc(pos.x + r * 0.08, pos.y - r * 0.04, r * 0.72, 0, Math.PI * 2);
        ctx.fill();
      } else if (d.kind === 'rbc') {
        // Dim biconcave red blood cell
        ctx.fillStyle = 'rgba(156, 98, 112, 0.52)';
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(92, 54, 68, 0.65)';
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, r * 0.45, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Irregular ink debris speck
        ctx.fillStyle = 'rgba(110, 108, 132, 0.48)';
        ctx.beginPath();
        ctx.ellipse(pos.x, pos.y, r * 1.15, r * 0.65, 0.6, 0, Math.PI * 2);
        ctx.fill();
      }

      // Wrong-click peach feedback flash
      if (d.flashTimer > 0) {
        ctx.strokeStyle = `rgba(255, 138, 160, ${Math.min(1, d.flashTimer * 1.4)})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, r + 8 * scale, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // Draw the 3 narrow-based budding yeasts with bright luminous clear halos!
    for (const y of this.yeasts) {
      const pos = this.getEntityScreenPos(y.nx, y.ny, y.driftPhase, cx, cy, radius);
      const haloR = y.haloR * scale;
      const bodyR = y.bodyR * scale;
      const budR = y.budR * scale;
      const neckDist = bodyR + budR * 0.86;
      const budX = pos.x + Math.cos(y.budAngle) * neckDist;
      const budY = pos.y + Math.sin(y.budAngle) * neckDist;

      // 1. Bright clear halo excluding dark carbon ink particles
      const haloGrad = ctx.createRadialGradient(pos.x, pos.y, bodyR * 0.85, pos.x, pos.y, haloR);
      haloGrad.addColorStop(0, 'rgba(252, 255, 253, 0.96)');
      haloGrad.addColorStop(0.72, 'rgba(232, 250, 248, 0.92)');
      haloGrad.addColorStop(0.92, 'rgba(194, 234, 238, 0.65)');
      haloGrad.addColorStop(1, 'rgba(194, 234, 238, 0.0)');
      ctx.fillStyle = haloGrad;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, haloR, 0, Math.PI * 2);
      ctx.fill();

      // Subtle crisp outer rim where carbon particles press against the clear outer layer
      ctx.strokeStyle = 'rgba(225, 252, 248, 0.55)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, haloR * 0.93, 0, Math.PI * 2);
      ctx.stroke();

      // 2. Narrow-based budding yeast cell body + pinched neck + daughter bud
      // Narrow neck bridge
      ctx.strokeStyle = '#6f8ea6';
      ctx.lineWidth = Math.max(2.2, 3.2 * scale);
      ctx.beginPath();
      ctx.moveTo(pos.x + Math.cos(y.budAngle) * (bodyR * 0.78), pos.y + Math.sin(y.budAngle) * (bodyR * 0.78));
      ctx.lineTo(budX - Math.cos(y.budAngle) * (budR * 0.65), budY - Math.sin(y.budAngle) * (budR * 0.65));
      ctx.stroke();

      // Mother yeast cell
      const cellGrad = ctx.createRadialGradient(pos.x - bodyR * 0.25, pos.y - bodyR * 0.25, 2, pos.x, pos.y, bodyR);
      cellGrad.addColorStop(0, '#ffffff');
      cellGrad.addColorStop(0.65, '#d8eef2');
      cellGrad.addColorStop(1, '#98b8cc');
      ctx.fillStyle = cellGrad;
      ctx.strokeStyle = '#4e6f8c';
      ctx.lineWidth = 2.0 * scale;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, bodyR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Subtle internal refractile granules
      ctx.fillStyle = 'rgba(92, 126, 156, 0.45)';
      ctx.beginPath();
      ctx.arc(pos.x - bodyR * 0.22, pos.y + bodyR * 0.14, bodyR * 0.22, 0, Math.PI * 2);
      ctx.arc(pos.x + bodyR * 0.26, pos.y - bodyR * 0.18, bodyR * 0.15, 0, Math.PI * 2);
      ctx.fill();

      // Narrow-based daughter bud
      ctx.fillStyle = cellGrad;
      ctx.strokeStyle = '#4e6f8c';
      ctx.lineWidth = 1.8 * scale;
      ctx.beginPath();
      ctx.arc(budX, budY, budR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Hover highlight ring
      if (this.hoverNorm && !y.found) {
        const hx = cx + this.hoverNorm.x * radius;
        const hy = cy + this.hoverNorm.y * radius;
        if (Math.hypot(hx - pos.x, hy - pos.y) <= haloR + 6) {
          ctx.strokeStyle = 'rgba(136, 240, 212, 0.85)';
          ctx.lineWidth = 2.5;
          ctx.setLineDash([5, 4]);
          ctx.beginPath();
          ctx.arc(pos.x, pos.y, haloR + 5 * scale, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }

      // Found checkmark ring
      if (y.found) {
        ctx.strokeStyle = '#6cf0b8';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, haloR + 4 * scale, 0, Math.PI * 2);
        ctx.stroke();

        // Mint badge with checkmark
        const bx = pos.x + haloR * 0.72;
        const by = pos.y - haloR * 0.72;
        ctx.fillStyle = '#29b385';
        ctx.beginPath();
        ctx.arc(bx, by, 11 * scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.2 * scale;
        ctx.beginPath();
        ctx.moveTo(bx - 4.5 * scale, by + 0.5 * scale);
        ctx.lineTo(bx - 1.2 * scale, by + 3.8 * scale);
        ctx.lineTo(bx + 5.0 * scale, by - 3.6 * scale);
        ctx.stroke();
      }
    }

    // Subtle microscope eyepiece crosshair ticks & optical vignette
    ctx.strokeStyle = 'rgba(134, 236, 242, 0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx - radius, cy);
    ctx.lineTo(cx - radius + 16, cy);
    ctx.moveTo(cx + radius - 16, cy);
    ctx.lineTo(cx + radius, cy);
    ctx.moveTo(cx, cy - radius);
    ctx.lineTo(cx, cy - radius + 16);
    ctx.moveTo(cx, cy + radius - 16);
    ctx.lineTo(cx, cy + radius);
    ctx.stroke();

    const vig = ctx.createRadialGradient(cx, cy, radius * 0.76, cx, cy, radius);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(6,4,14,0.65)');
    ctx.fillStyle = vig;
    ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
    ctx.restore();

    // Magnification readout badge at bottom-right of bezel
    ctx.fillStyle = '#261e3d';
    ctx.font = '700 12px "Varela Round", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('400× • INDIA INK WET MOUNT (CSF)', cx, cy + radius + 24);
  }
}
