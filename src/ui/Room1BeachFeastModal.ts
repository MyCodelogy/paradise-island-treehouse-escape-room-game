import { SfxName } from '../audio/SoundManager';
import {
  CELL_WALL_COMPONENTS,
  CELL_WALL_SLOTS,
  CellWallComponentDef,
  CellWallPartId,
  CellWallSlotId,
  MYCOLOGY_FEAST_QUESTIONS,
} from '../data/room1BeachFeastData';

export interface Room1BeachFeastCallbacks {
  onClose(): void;
  onToggleMute(): boolean;
  onPlaySfx(name: SfxName, rate?: number): void;
  onComplete(bonusScore: number): void;
}

type FeastStage = 'part1' | 'part2' | 'victory';
type DifficultyMode = 'beginner' | 'expert';
type MobileStepId = 'outer' | 'glucans' | 'chitin' | 'specialised';

interface MobileLayerStep {
  id: MobileStepId;
  pillLabel: string;
  heading: string;
  slotIds: CellWallSlotId[];
}

const MOBILE_LAYER_STEPS: MobileLayerStep[] = [
  {
    id: 'outer',
    pillLabel: '1. Outer',
    heading: 'Outer Layer',
    slotIds: ['outer_layer'],
  },
  {
    id: 'glucans',
    pillLabel: '2. Glucan Mesh',
    heading: 'Inner Layer — Glucan Mesh',
    slotIds: ['inner_glucans'],
  },
  {
    id: 'chitin',
    pillLabel: '3. Base Band',
    heading: 'Inner Layer — Base Band',
    slotIds: ['inner_chitin'],
  },
  {
    id: 'specialised',
    pillLabel: '4. Specialised',
    heading: 'Specialised Components',
    slotIds: ['other_1', 'other_2', 'other_3'],
  },
];

export class Room1BeachFeastModal {
  private cb: Room1BeachFeastCallbacks;
  private overlayEl: HTMLElement | null = null;
  private isOpen = false;
  private isMuted = false;

  private stage: FeastStage = 'part1';
  private difficulty: DifficultyMode = 'beginner';
  private showThaiHint = false;
  private clueRevealed = false;

  // Part 1: Drag-and-Drop / Tap-to-Place Fungal Cell Wall state
  private placed: Partial<Record<CellWallSlotId, CellWallPartId>> = {};
  private selectedChipId: CellWallPartId | null = null;
  private part1Feedback = '';
  private part1FeedbackKind: 'info' | 'ok' | 'err' = 'info';
  private part1Completed = false;

  // Mobile portrait (< 768px) single-screen step-by-step pager state
  private mobileStepIdx = 0;
  private mobileShowAllLayers = false;
  private mobileAutoAdvanceTimer: number | null = null;
  private lastMobileViewport = false;
  private boundResizeHandler: (() => void) | null = null;

  // Part 2: Intro to Mycology Quick Feast Checks
  private questionIdx = 0;
  private answeredChoiceIdx: number | null = null;
  private quizCorrectCount = 0;

  // Completion status (BONUS — independent of 6-letter FUNGUS badge collection)
  private completed = false;
  private bonusAwarded = false;

  // Pointer Events drag-and-drop state (mobile touch + desktop mouse)
  private activeDragCleanup: (() => void) | null = null;
  private dragGhostEl: HTMLElement | null = null;
  private suppressClickUntil = 0;

  constructor(callbacks: Room1BeachFeastCallbacks) {
    this.cb = callbacks;
  }

  private isMobileViewport(): boolean {
    return typeof window !== 'undefined' && window.innerWidth < 768;
  }

  private clearMobileAutoAdvance(): void {
    if (this.mobileAutoAdvanceTimer !== null) {
      window.clearTimeout(this.mobileAutoAdvanceTimer);
      this.mobileAutoAdvanceTimer = null;
    }
  }

  private isStepComplete(stepIdx: number): boolean {
    const step = MOBILE_LAYER_STEPS[stepIdx];
    if (!step) return false;
    return step.slotIds.every((slotId) => Boolean(this.placed[slotId]));
  }

  private getStepFilledCount(stepIdx: number): number {
    const step = MOBILE_LAYER_STEPS[stepIdx];
    if (!step) return 0;
    return step.slotIds.filter((slotId) => Boolean(this.placed[slotId])).length;
  }

  private getNextUnfilledStepIndex(fromIdx: number): number | null {
    for (let i = fromIdx + 1; i < MOBILE_LAYER_STEPS.length; i++) {
      if (!this.isStepComplete(i)) return i;
    }
    for (let i = 0; i < fromIdx; i++) {
      if (!this.isStepComplete(i)) return i;
    }
    return null;
  }

  private goToMobileStep(idx: number): void {
    this.clearMobileAutoAdvance();
    const clamped = Math.max(0, Math.min(MOBILE_LAYER_STEPS.length - 1, idx));
    this.mobileStepIdx = clamped;
    this.clueRevealed = false;
    this.cb.onPlaySfx('biopulse');
    this.render();
  }

  public isCompleted(): boolean {
    return this.completed;
  }

  public resetProgress(): void {
    this.completed = false;
    this.bonusAwarded = false;
    this.resetRunState();
  }

  private resetRunState(): void {
    this.cleanupActiveDrag();
    this.clearMobileAutoAdvance();
    this.stage = 'part1';
    this.placed = {};
    this.selectedChipId = null;
    this.part1Feedback = '';
    this.part1FeedbackKind = 'info';
    this.part1Completed = false;
    this.mobileStepIdx = 0;
    this.mobileShowAllLayers = false;
    this.questionIdx = 0;
    this.answeredChoiceIdx = null;
    this.quizCorrectCount = 0;
    this.clueRevealed = false;
  }

  private cleanupActiveDrag(): void {
    if (this.activeDragCleanup) {
      const fn = this.activeDragCleanup;
      this.activeDragCleanup = null;
      fn();
    }
    if (this.dragGhostEl) {
      this.dragGhostEl.remove();
      this.dragGhostEl = null;
    }
  }

  public open(mountRoot: HTMLElement, isMuted: boolean, alreadyCompleted: boolean): void {
    if (this.isOpen) return;
    this.isOpen = true;
    this.isMuted = isMuted;
    if (alreadyCompleted) {
      this.completed = true;
      this.bonusAwarded = true;
    }

    if (this.stage === 'victory' && !this.completed) {
      this.resetRunState();
    }

    this.lastMobileViewport = this.isMobileViewport();
    this.boundResizeHandler = () => {
      if (!this.isOpen) return;
      const nowMobile = this.isMobileViewport();
      if (nowMobile !== this.lastMobileViewport) {
        this.lastMobileViewport = nowMobile;
        this.clearMobileAutoAdvance();
        this.render();
      }
    };
    window.addEventListener('resize', this.boundResizeHandler);

    const overlay = document.createElement('div');
    overlay.className = 'feast-modal-backdrop';
    overlay.id = 'room1-beach-feast-modal';
    mountRoot.appendChild(overlay);
    this.overlayEl = overlay;

    // Preload celebration artwork so it displays immediately upon completion
    const preloadImg = new Image();
    preloadImg.src = 'assets/illustrations/mookata_feast_badge.jpg';

    this.render();
  }

  public close(): void {
    if (!this.isOpen) return;
    this.cleanupActiveDrag();
    this.clearMobileAutoAdvance();
    if (this.boundResizeHandler) {
      window.removeEventListener('resize', this.boundResizeHandler);
      this.boundResizeHandler = null;
    }
    this.isOpen = false;
    if (this.overlayEl) {
      this.overlayEl.remove();
      this.overlayEl = null;
    }
  }

  public handleKeyDown(e: KeyboardEvent): void {
    if (!this.isOpen) return;
    if (e.code === 'Escape') {
      e.preventDefault();
      this.cb.onClose();
    }
  }

  public completeAllForTest(): void {
    this.placed = {
      outer_layer: 'mannoproteins',
      inner_glucans: 'beta_glucans',
      inner_chitin: 'chitin',
      other_1: 'chitosan',
      other_2: 'alpha_glucans',
      other_3: 'capsule',
    };
    this.part1Completed = true;
    this.quizCorrectCount = MYCOLOGY_FEAST_QUESTIONS.length;
    this.finishFeastChallenge();
    if (this.isOpen) {
      this.render();
    }
  }

  private finishFeastChallenge(): void {
    this.stage = 'victory';
    this.completed = true;
    const bonusScore = this.bonusAwarded ? 120 : 250;
    this.bonusAwarded = true;
    this.cb.onPlaySfx('lab_victory');
    this.cb.onComplete(bonusScore);
  }

  private getPlacedCount(): number {
    return Object.keys(this.placed).length;
  }

  private isPartPlaced(id: CellWallPartId): boolean {
    return Object.values(this.placed).includes(id);
  }

  private tryPlaceComponent(partId: CellWallPartId, slotId: CellWallSlotId): void {
    this.clearMobileAutoAdvance();
    if (this.placed[slotId]) {
      this.part1Feedback = 'That layer slot is already assembled! Choose an open slot.';
      this.part1FeedbackKind = 'info';
      this.render();
      return;
    }
    if (this.isPartPlaced(partId)) {
      return;
    }
    const slot = CELL_WALL_SLOTS.find((s) => s.id === slotId);
    const comp = CELL_WALL_COMPONENTS.find((c) => c.id === partId);
    if (!slot || !comp) return;

    if (slot.accepts.includes(partId)) {
      this.placed[slotId] = partId;
      this.selectedChipId = null;
      this.clueRevealed = false;
      this.part1Feedback = `Nice! ${comp.label} — ${comp.summary}`;
      this.part1FeedbackKind = 'ok';
      this.cb.onPlaySfx('biocard', 1.05 + this.getPlacedCount() * 0.04);

      if (this.getPlacedCount() >= CELL_WALL_SLOTS.length) {
        this.part1Completed = true;
        this.cb.onPlaySfx('warm_done');
      } else if (
        this.isMobileViewport() &&
        !this.mobileShowAllLayers &&
        this.isStepComplete(this.mobileStepIdx)
      ) {
        const nextOpen = this.getNextUnfilledStepIndex(this.mobileStepIdx);
        if (nextOpen !== null) {
          this.part1Feedback = `✓ ${comp.label} placed! Moving to ${MOBILE_LAYER_STEPS[nextOpen].pillLabel}…`;
          this.mobileAutoAdvanceTimer = window.setTimeout(() => {
            this.mobileAutoAdvanceTimer = null;
            if (!this.isOpen || this.stage !== 'part1' || this.mobileShowAllLayers) return;
            this.mobileStepIdx = nextOpen;
            this.clueRevealed = false;
            this.render();
          }, 700);
        }
      }
    } else {
      this.part1Feedback = `Not quite! "${comp.label}" belongs in a different zone of the fungal cell wall. Try again!`;
      this.part1FeedbackKind = 'err';
      this.cb.onPlaySfx('wrong_choice');
    }
    this.render();
  }

  private renderCellWallDiagramSvg(activeStepId?: MobileStepId): string {
    const hasChitin = Boolean(this.placed.inner_chitin);
    const hasGlucans = Boolean(this.placed.inner_glucans);
    const hasManno = Boolean(this.placed.outer_layer);
    const otherPlaced = [this.placed.other_1, this.placed.other_2, this.placed.other_3].filter(Boolean) as CellWallPartId[];
    const hasCapsule = otherPlaced.includes('capsule');
    const hasAlpha = otherPlaced.includes('alpha_glucans');
    const hasChitosan = otherPlaced.includes('chitosan');
    const otherCount = otherPlaced.length;
    const isInteractiveStage = Boolean(activeStepId);

    // Generate brush-like mannoprotein branches above the glucan network
    const mannoPaths: string[] = [];
    const baseXs = [36, 72, 108, 146, 184, 224, 264, 302, 338, 372];
    for (let i = 0; i < baseXs.length; i++) {
      const x = baseXs[i];
      const topY = 34 + (i % 3) * 8;
      const midY = 66 + (i % 2) * 7;
      mannoPaths.push(
        `<path d="M${x} 102 L${x} ${topY} M${x} ${midY} L${x - 14} ${midY - 19} M${x} ${midY + 6} L${x + 15} ${midY - 15} M${x} ${topY + 15} L${x - 10} ${topY + 2} M${x} ${topY + 18} L${x + 11} ${topY + 4}" />`
      );
    }

    // Generate cross-linked β-1,3 and β-1,6 glucan bars
    const glucanBars: string[] = [];
    for (let row = 0; row < 3; row++) {
      const y = 114 + row * 14;
      for (let col = 0; col < 7; col++) {
        const x = 28 + col * 52 + (row % 2) * 18;
        if (x + 34 <= 394) {
          glucanBars.push(`<line x1="${x}" y1="${y}" x2="${x + 34}" y2="${y}" stroke-width="5.5" stroke-linecap="round"/>`);
        }
        if (row < 2 && x + 16 <= 386) {
          glucanBars.push(`<line x1="${x + 16}" y1="${y + 2}" x2="${x + 20}" y2="${y + 13}" stroke="#b65d1e" stroke-width="2.4"/>`);
        }
      }
    }

    // Phospholipid bilayer heads & tails at bottom (always visible reference anchor!)
    const lipidHeads: string[] = [];
    for (let i = 0; i < 24; i++) {
      const x = 22 + i * 16;
      lipidHeads.push(
        `<circle cx="${x}" cy="184" r="5" fill="#e86472"/>`,
        `<line x1="${x - 2}" y1="189" x2="${x - 2}" y2="201" stroke="#d95b68" stroke-width="1.6"/>`,
        `<line x1="${x + 2}" y1="189" x2="${x + 2}" y2="201" stroke="#d95b68" stroke-width="1.6"/>`,
        `<line x1="${x - 2}" y1="205" x2="${x - 2}" y2="217" stroke="#d95b68" stroke-width="1.6"/>`,
        `<line x1="${x + 2}" y1="205" x2="${x + 2}" y2="217" stroke="#d95b68" stroke-width="1.6"/>`,
        `<circle cx="${x}" cy="222" r="5" fill="#e86472"/>`
      );
    }

    // Active target layer highlight overlay (used in mobile 3-zone stage)
    const highlightBounds: Record<MobileStepId, { y: number; h: number; ptrY: number }> = {
      specialised: { y: 4, h: 28, ptrY: 18 },
      outer: { y: 34, h: 70, ptrY: 69 },
      glucans: { y: 106, h: 45, ptrY: 128 },
      chitin: { y: 152, h: 24, ptrY: 164 },
    };
    const activeHighlight = activeStepId
      ? (() => {
          const b = highlightBounds[activeStepId];
          return `
            <g class="svg-active-layer-highlight" pointer-events="none">
              <rect x="12" y="${b.y}" width="398" height="${b.h}" rx="9"
                fill="rgba(217, 93, 57, 0.11)" stroke="#d95d39" stroke-width="2.8" />
              <polygon points="3,${b.ptrY - 6} 11,${b.ptrY} 3,${b.ptrY + 6}" fill="#d95d39" />
            </g>
          `;
        })()
      : '';

    const specialisedLabel = hasCapsule
      ? otherCount === 3
        ? 'CAPSULE + CHITOSAN + α-GLUCANS ✓'
        : `POLYSACCHARIDE CAPSULE (${otherCount}/3)`
      : otherCount > 0
        ? `SPECIALISED COMPONENTS (${otherCount}/3)`
        : isInteractiveStage
          ? '4. SPECIALISED / CAPSULE (0/3)'
          : '';

    const showSpecialisedBand = hasCapsule || (isInteractiveStage && (activeStepId === 'specialised' || otherCount > 0 || true));

    const interactiveHitZones = isInteractiveStage
      ? `
        <g class="svg-stage-hit-zones">
          <rect x="12" y="4" width="398" height="28" fill="transparent" data-diagram-step="3" style="cursor:pointer" />
          <rect x="12" y="34" width="398" height="70" fill="transparent" data-diagram-step="0" style="cursor:pointer" />
          <rect x="12" y="106" width="398" height="45" fill="transparent" data-diagram-step="1" style="cursor:pointer" />
          <rect x="12" y="152" width="398" height="24" fill="transparent" data-diagram-step="2" style="cursor:pointer" />
        </g>
      `
      : '';

    return `
      <svg class="feast-wall-svg ${isInteractiveStage ? 'feast-wall-svg--stage' : ''}" viewBox="0 0 420 250" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Fungal Cell Wall Organization Diagram">
        <defs>
          <linearGradient id="feastSeaBg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#e5faf8"/>
            <stop offset="100%" stop-color="#fff8eb"/>
          </linearGradient>
        </defs>
        <rect x="0" y="0" width="420" height="250" rx="14" fill="url(#feastSeaBg)" />

        <!-- Optional Specialised / Capsule Halo -->
        <rect x="16" y="7" width="388" height="22" rx="10"
          fill="${hasCapsule || otherCount === 3 ? 'rgba(130, 212, 210, 0.36)' : showSpecialisedBand && isInteractiveStage ? 'rgba(232, 248, 246, 0.78)' : 'transparent'}"
          stroke="${hasCapsule || otherCount === 3 ? '#1e8c92' : showSpecialisedBand && isInteractiveStage ? '#8ec4c6' : 'transparent'}"
          stroke-dasharray="${otherCount === 3 ? 'none' : '5 4'}" stroke-width="1.5" />
        ${
          specialisedLabel
            ? `<text x="210" y="21.5" text-anchor="middle" font-size="10" font-weight="700" fill="#0f5e66">${specialisedLabel}</text>`
            : ''
        }

        <!-- Outer Layer: Mannoproteins -->
        <g class="svg-layer-manno" stroke="${hasManno ? '#1b76b8' : '#a8ccd8'}" stroke-width="${hasManno ? '2.6' : '1.7'}" stroke-linecap="round" opacity="${hasManno ? '1' : '0.52'}">
          ${mannoPaths.join('')}
        </g>
        ${
          hasManno
            ? (isInteractiveStage ? '<rect x="112" y="54" width="196" height="22" rx="7" fill="rgba(255,253,248,0.92)" stroke="#1b76b8" stroke-width="1.3" /><text x="210" y="68.5" text-anchor="middle" font-size="10.5" font-weight="700" fill="#104f7c">1. OUTER: MANNOPROTEINS ✓</text>' : '')
            : '<rect x="120" y="53" width="180" height="24" rx="8" fill="rgba(255,250,240,0.92)" stroke="#1b76b8" stroke-dasharray="4 3" /><text x="210" y="69" text-anchor="middle" font-size="11" font-weight="700" fill="#17527c">1. Outer Layer (?)</text>'
        }

        <!-- Inner Layer: β-1,3 & β-1,6 Glucan Network -->
        <g class="svg-layer-glucans" stroke="${hasGlucans ? '#f0a629' : '#dfd2b5'}" opacity="${hasGlucans ? '1' : '0.52'}">
          ${glucanBars.join('')}
        </g>
        ${hasAlpha ? '<text x="394" y="114" text-anchor="end" font-size="9.5" font-weight="700" fill="#9a5614">α-glucans ✓</text>' : ''}
        ${
          hasGlucans
            ? (isInteractiveStage ? '<rect x="96" y="116" width="228" height="22" rx="7" fill="rgba(255,253,248,0.92)" stroke="#d98618" stroke-width="1.3" /><text x="210" y="130.5" text-anchor="middle" font-size="10.5" font-weight="700" fill="#8b4d06">2. GLUCAN MESH: β-1,3 &amp; β-1,6 ✓</text>' : '')
            : '<rect x="105" y="116" width="210" height="23" rx="8" fill="rgba(255,250,240,0.94)" stroke="#d98618" stroke-dasharray="4 3" /><text x="210" y="131.5" text-anchor="middle" font-size="11" font-weight="700" fill="#945608">2. Glucan Mesh (?)</text>'
        }

        <!-- Inner Layer: Chitin Band -->
        <rect x="16" y="154" width="388" height="20" rx="8"
          fill="${hasChitin ? '#46b35f' : '#d6e6d8'}"
          stroke="${hasChitin ? '#257339' : '#8db896'}"
          stroke-width="${hasChitin ? '2' : '1.5'}"
          stroke-dasharray="${hasChitin ? 'none' : '5 4'}" />
        <text x="210" y="168" text-anchor="middle" font-size="10.5" font-weight="700" fill="${hasChitin ? '#ffffff' : '#2d683b'}">
          ${hasChitin ? (hasChitosan ? '3. BASE BAND: CHITIN + CHITOSAN ✓' : '3. BASE BAND: CHITIN ✓') : '3. Inner Layer — Base Band (?)'}
        </text>

        <!-- Plasma Membrane (Fixed Anchor Reference) -->
        <g class="svg-layer-membrane">
          ${lipidHeads.join('')}
          <rect x="116" y="230" width="188" height="17" rx="6" fill="#fce1e4" stroke="#d95b68" stroke-width="1"/>
          <text x="210" y="242" text-anchor="middle" font-size="10.5" font-weight="700" fill="#8f2030">PLASMA MEMBRANE (Ergosterol)</text>
        </g>

        ${activeHighlight}
        ${interactiveHitZones}
      </svg>
    `;
  }

  private renderMobileTopLayerStrip(): string {
    const stepPillsHtml = MOBILE_LAYER_STEPS.map((step, idx) => {
      const done = this.isStepComplete(idx);
      const isCurrent = !this.mobileShowAllLayers && idx === this.mobileStepIdx;
      const shortLabels: Record<MobileStepId, string> = {
        outer: '1. Outer',
        glucans: '2. Glucan Mesh',
        chitin: '3. Base Band',
        specialised: '4. Specialised',
      };
      return `
        <button
          type="button"
          class="feast-step-pill ${isCurrent ? 'active' : ''} ${done ? 'done' : ''}"
          data-step-idx="${idx}"
          aria-pressed="${isCurrent ? 'true' : 'false'}"
        >
          <span class="feast-step-pill-label">${done ? '✓ ' : ''}${shortLabels[step.id]}</span>
        </button>
      `;
    }).join('');

    return `
      <div class="feast-top-layer-strip" role="tablist" aria-label="Cell Wall Layer Steps">
        ${stepPillsHtml}
        <button
          type="button"
          class="feast-view-toggle-btn ${this.mobileShowAllLayers ? 'active' : ''}"
          id="feast-toggle-all-layers"
          aria-pressed="${this.mobileShowAllLayers ? 'true' : 'false'}"
        >
          ${this.mobileShowAllLayers ? 'Step View' : 'All Layers'}
        </button>
      </div>
    `;
  }

  private renderPart1MobilePager(): string {
    const activeStep = MOBILE_LAYER_STEPS[this.mobileStepIdx] || MOBILE_LAYER_STEPS[0];
    const stepSlots = activeStep.slotIds
      .map((id) => CELL_WALL_SLOTS.find((s) => s.id === id))
      .filter((s): s is (typeof CELL_WALL_SLOTS)[number] => Boolean(s));

    const selectedComp =
      this.selectedChipId && !this.isPartPlaced(this.selectedChipId)
        ? CELL_WALL_COMPONENTS.find((c) => c.id === this.selectedChipId) || null
        : null;

    // Pick a relevant unplaced component for Beginner Clue / TH Hint
    const activeLayerTargetComp =
      stepSlots
        .filter((slot) => !this.placed[slot.id])
        .flatMap((slot) => slot.accepts)
        .map((id) => CELL_WALL_COMPONENTS.find((c) => c.id === id))
        .find((c): c is CellWallComponentDef => Boolean(c && !this.isPartPlaced(c.id))) || null;
    const hintComp =
      selectedComp ||
      activeLayerTargetComp ||
      CELL_WALL_COMPONENTS.find((c) => !this.isPartPlaced(c.id)) ||
      null;

    const isMultiStep = activeStep.slotIds.length > 1;
    const activeSlotsHtml = stepSlots
      .map((slot, sIdx) => {
        const placedId = this.placed[slot.id];
        const comp = placedId ? CELL_WALL_COMPONENTS.find((c) => c.id === placedId) : null;
        if (isMultiStep) {
          return `
            <button
              type="button"
              class="feast-drop-slot feast-pager-slot feast-pager-slot--mini ${comp ? 'filled' : ''} ${selectedComp && !comp ? 'awaiting' : ''}"
              data-slot="${slot.id}"
            >
              <span class="feast-slot-title">Extra ${sIdx + 1}</span>
              ${
                comp
                  ? `<span class="feast-slot-placed" style="border-color:${comp.color}; color:${comp.color}">✓ ${comp.label}</span>`
                  : `<span class="feast-slot-sub">${selectedComp ? 'Tap to assign' : 'Specialised'}</span>`
              }
            </button>
          `;
        }
        return `
          <button
            type="button"
            class="feast-drop-slot feast-pager-slot ${comp ? 'filled' : ''} ${selectedComp && !comp ? 'awaiting' : ''}"
            data-slot="${slot.id}"
          >
            <div class="feast-pager-slot-row">
              <span class="feast-slot-title">${slot.title}</span>
              ${
                comp
                  ? `<span class="feast-slot-placed" style="border-color:${comp.color}; color:${comp.color}">✓ ${comp.label}</span>`
                  : `<span class="feast-slot-sub">${selectedComp ? `Tap to assign ${selectedComp.label}` : slot.subtitle}</span>`
              }
            </div>
          </button>
        `;
      })
      .join('');

    const chipsHtml = CELL_WALL_COMPONENTS.map((comp) => {
      const used = this.isPartPlaced(comp.id);
      const selected = this.selectedChipId === comp.id;
      return `
        <div
          class="feast-drag-chip feast-mobile-chip ${used ? 'placed' : ''} ${selected ? 'selected' : ''}"
          data-part="${comp.id}"
          role="button"
          aria-pressed="${selected ? 'true' : 'false'}"
          aria-disabled="${used ? 'true' : 'false'}"
          tabindex="${used ? '-1' : '0'}"
          style="--chip-accent:${comp.color}"
        >
          <span class="feast-chip-dot" style="background:${comp.color}"></span>
          <span class="feast-chip-label">${comp.label}</span>
          ${used ? '<span class="feast-chip-check">✓</span>' : ''}
        </div>
      `;
    }).join('');

    const isCurrentDone = this.isStepComplete(this.mobileStepIdx);
    const hasPrev = this.mobileStepIdx > 0;
    const hasNext = this.mobileStepIdx < MOBILE_LAYER_STEPS.length - 1;
    const nextOpenIdx = this.getNextUnfilledStepIndex(this.mobileStepIdx);
    const showCompactFeedback =
      Boolean(this.part1Feedback) && this.part1FeedbackKind !== 'info';

    return `
      <div class="feast-mobile-pager" data-active-step="${activeStep.id}">
        <!-- MIDDLE ZONE: Full Horizontal Cell-Wall Cross-Section Stage -->
        <section class="feast-stage-zone" aria-label="Fungal Cell Wall Diagram">
          <div class="feast-stage-frame">
            ${this.renderCellWallDiagramSvg(activeStep.id)}
          </div>
        </section>

        <!-- BOTTOM ZONE: Docked Active Target Clue + 2-Column Component Tray + Prev/Next -->
        <section class="feast-bottom-deck" aria-label="Layer Controls and Component Tray">
          <div class="feast-dock-target ${isMultiStep ? 'feast-dock-target--multi' : ''}">
            <div class="feast-active-layer-head">
              <span class="feast-zone-heading">TARGET ${this.mobileStepIdx + 1}/${MOBILE_LAYER_STEPS.length} · ${activeStep.heading.toUpperCase()}</span>
              <div class="feast-active-layer-head-right">
                ${isCurrentDone ? '<span class="feast-layer-done-badge">DONE ✓</span>' : ''}
                ${
                  this.difficulty === 'beginner' && !this.part1Completed && hintComp
                    ? `<button type="button" class="feast-clue-btn feast-clue-btn--inline" id="feast-show-clue">${this.clueRevealed ? 'Hide Clue' : '? Clue'}</button>`
                    : ''
                }
              </div>
            </div>
            <div class="feast-active-layer-slots ${isMultiStep ? 'feast-active-layer-slots--multi' : ''}">
              ${activeSlotsHtml}
            </div>
            ${
              this.difficulty === 'beginner' && !this.part1Completed && hintComp && this.clueRevealed
                ? `<div class="feast-clue-box feast-clue-box--compact"><strong>Clue:</strong> ${hintComp.beginnerClue}</div>`
                : ''
            }
            ${
              this.showThaiHint && hintComp && !this.part1Completed
                ? `<div class="feast-th-box feast-th-box--compact"><strong>TH Hint / ไทย:</strong> ${hintComp.thHint}</div>`
                : ''
            }
            ${
              showCompactFeedback
                ? `<div class="feast-feedback feast-feedback--compact ${this.part1FeedbackKind}">${this.part1Feedback}</div>`
                : ''
            }
          </div>

          <div class="feast-chip-tray feast-chip-tray--mobile" aria-label="Component Chips">
            ${chipsHtml}
          </div>

          <div class="feast-pager-nav">
            <button
              type="button"
              class="feast-pager-nav-btn feast-pager-nav-btn--prev"
              id="feast-step-prev"
              ${!hasPrev ? 'disabled' : ''}
            >
              ← Prev
            </button>
            ${
              this.part1Completed
                ? `<button type="button" class="feast-primary-btn feast-pager-complete-btn" id="feast-go-part2">Start Part 2 →</button>`
                : `<button
                    type="button"
                    class="feast-pager-nav-btn feast-pager-nav-btn--next ${isCurrentDone ? 'ready' : ''}"
                    id="feast-step-next"
                    ${!hasNext && nextOpenIdx === null ? 'disabled' : ''}
                  >
                    ${hasNext ? 'Next Layer →' : nextOpenIdx !== null ? 'Next Open →' : 'Next Layer →'}
                  </button>`
            }
          </div>
        </section>
      </div>
    `;
  }

  private renderPart1(): string {
    if (this.isMobileViewport() && !this.mobileShowAllLayers) {
      return this.renderPart1MobilePager();
    }

    const placedCount = this.getPlacedCount();
    const totalSlots = CELL_WALL_SLOTS.length;
    const selectedComp =
      this.selectedChipId && !this.isPartPlaced(this.selectedChipId)
        ? CELL_WALL_COMPONENTS.find((c) => c.id === this.selectedChipId) || null
        : null;

    // Pick next unplaced component for Beginner clue
    const nextUnplaced =
      selectedComp || CELL_WALL_COMPONENTS.find((c) => !this.isPartPlaced(c.id)) || null;

    const mainSlots = CELL_WALL_SLOTS.slice(0, 3);
    const otherSlots = CELL_WALL_SLOTS.slice(3);

    const renderSlot = (slot: (typeof CELL_WALL_SLOTS)[number]) => {
      const placedId = this.placed[slot.id];
      const comp = placedId ? CELL_WALL_COMPONENTS.find((c) => c.id === placedId) : null;
      return `
        <button
          type="button"
          class="feast-drop-slot ${comp ? 'filled' : ''} ${selectedComp && !comp ? 'awaiting' : ''}"
          data-slot="${slot.id}"
        >
          <span class="feast-slot-title">${slot.title}</span>
          ${
            comp
              ? `<span class="feast-slot-placed" style="border-color:${comp.color}; color:${comp.color}">✓ ${comp.label}</span>`
              : `<span class="feast-slot-sub">${selectedComp ? `Tap to place ${selectedComp.label}` : slot.subtitle}</span>`
          }
        </button>
      `;
    };

    const chipsHtml = CELL_WALL_COMPONENTS.map((comp) => {
      const used = this.isPartPlaced(comp.id);
      const selected = this.selectedChipId === comp.id;
      return `
        <div
          class="feast-drag-chip ${used ? 'placed' : ''} ${selected ? 'selected' : ''}"
          data-part="${comp.id}"
          role="button"
          aria-pressed="${selected ? 'true' : 'false'}"
          aria-disabled="${used ? 'true' : 'false'}"
          tabindex="${used ? '-1' : '0'}"
          style="--chip-accent:${comp.color}"
        >
          <span class="feast-chip-dot" style="background:${comp.color}"></span>
          <span class="feast-chip-label">${comp.label}</span>
          ${used ? '<span class="feast-chip-check">✓</span>' : ''}
        </div>
      `;
    }).join('');

    return `
      <div class="feast-stage-bar">
        <div class="feast-stage-pill active">Part 1: Build the Fungal Cell Wall (${placedCount}/${totalSlots})</div>
        <div class="feast-stage-pill">Part 2: Intro to Mycology Feast Checks</div>
      </div>

      <p class="feast-lead">
        Drag each fungal cell wall component into its layer above the <strong>Plasma Membrane</strong> — or tap a component chip and then tap a target slot!
      </p>

      ${
        selectedComp && !this.part1Completed
          ? `
            <div class="feast-selected-banner" role="status">
              <span class="feast-chip-dot" style="background:${selectedComp.color}"></span>
              <span class="feast-selected-banner-text">Selected: <strong>${selectedComp.label}</strong> — tap any highlighted layer slot to place.</span>
            </div>
          `
          : ''
      }

      <div class="feast-part1-grid">
        <div class="feast-diagram-col">
          ${this.renderCellWallDiagramSvg()}
          <div class="feast-other-zone">
            <div class="feast-zone-heading">Additional / Specialized Components</div>
            <div class="feast-other-slots">
              ${otherSlots.map(renderSlot).join('')}
            </div>
          </div>
        </div>

        <div class="feast-controls-col">
          <div class="feast-zone-heading">Core Cell Wall Layers (Top → Bottom)</div>
          <div class="feast-main-slots">
            ${mainSlots.map(renderSlot).join('')}
          </div>

          <div class="feast-zone-heading feast-zone-heading--tray">Component Tray (Drag or Tap to Place)</div>
          <div class="feast-chip-tray">
            ${chipsHtml}
          </div>

          ${
            this.part1Feedback
              ? `<div class="feast-feedback ${this.part1FeedbackKind}">${this.part1Feedback}</div>`
              : ''
          }

          ${
            this.difficulty === 'beginner' && !this.part1Completed && nextUnplaced
              ? `
                <div class="feast-clue-row">
                  <button type="button" class="feast-clue-btn" id="feast-show-clue">
                    ${this.clueRevealed ? 'Hide Clue' : `Show Clue (${nextUnplaced.label})`}
                  </button>
                  ${
                    this.clueRevealed
                      ? `<div class="feast-clue-box"><strong>Clue:</strong> ${nextUnplaced.beginnerClue}</div>`
                      : ''
                  }
                </div>
              `
              : ''
          }

          ${
            this.showThaiHint && nextUnplaced && !this.part1Completed
              ? `<div class="feast-th-box"><strong>TH Hint / ไทย:</strong> ${nextUnplaced.thHint}</div>`
              : ''
          }

          ${
            this.part1Completed
              ? `
                <div class="feast-part1-done-row">
                  <div class="feast-part1-done-msg">Fungal Cell Wall Assembled! Ready for the Quick Feast Checks?</div>
                  <button type="button" class="feast-primary-btn" id="feast-go-part2">Start Part 2: Feast Checks →</button>
                </div>
              `
              : ''
          }
        </div>
      </div>
    `;
  }

  private renderPart2(): string {
    const q = MYCOLOGY_FEAST_QUESTIONS[this.questionIdx];
    const total = MYCOLOGY_FEAST_QUESTIONS.length;
    const isAnswered = this.answeredChoiceIdx !== null;
    const isCorrect = isAnswered && this.answeredChoiceIdx === q.correctIndex;

    const isMobile = this.isMobileViewport();
    return `
      <div class="feast-stage-bar">
        <div class="feast-stage-pill done">${isMobile ? '✓ Part 1: Cell Wall' : '✓ Part 1: Fungal Cell Wall Built'}</div>
        <div class="feast-stage-pill active">${isMobile ? `Part 2: Feast Quiz (${this.questionIdx + 1}/${total})` : `Part 2: Intro to Mycology (${this.questionIdx + 1}/${total})`}</div>
      </div>

      <div class="feast-quiz-card">
        <div class="feast-quiz-meta">
          <span class="feast-topic-tag">${q.topic}</span>
          <span class="feast-q-counter">Question ${this.questionIdx + 1} of ${total}</span>
        </div>
        <h3 class="feast-quiz-prompt">${q.prompt}</h3>

        ${
          this.difficulty === 'beginner' && !isAnswered
            ? `
              <div class="feast-clue-row">
                <button type="button" class="feast-clue-btn" id="feast-show-clue">
                  ${this.clueRevealed ? 'Hide Clue' : 'Show Clue'}
                </button>
                ${this.clueRevealed ? `<div class="feast-clue-box"><strong>Clue:</strong> ${q.beginnerClue}</div>` : ''}
              </div>
            `
            : ''
        }

        ${
          this.showThaiHint
            ? `<div class="feast-th-box"><strong>TH Hint / ไทย:</strong> ${q.thHint}</div>`
            : ''
        }

        <div class="feast-quiz-options">
          ${q.options
            .map((opt, idx) => {
              let cls = 'feast-option-btn';
              if (isAnswered) {
                if (idx === q.correctIndex) cls += ' correct';
                else if (idx === this.answeredChoiceIdx) cls += ' wrong';
                else cls += ' muted';
              }
              return `
                <button type="button" class="${cls}" data-choice="${idx}" ${isAnswered ? 'disabled' : ''}>
                  <span class="feast-opt-letter">${String.fromCharCode(65 + idx)}</span>
                  <span class="feast-opt-text">${opt}</span>
                </button>
              `;
            })
            .join('')}
        </div>

        ${
          isAnswered
            ? `
              <div class="feast-explain-box ${isCorrect ? 'ok' : 'review'}">
                <div class="feast-explain-head">${isCorrect ? '✓ Correct!' : 'Review Note:'}</div>
                <p>${q.explanation}</p>
              </div>
              <div class="feast-quiz-next-row">
                <button type="button" class="feast-primary-btn" id="feast-next-q">
                  ${this.questionIdx + 1 < total ? 'Next Question →' : 'Serve the Thai Mookata Feast! →'}
                </button>
              </div>
            `
            : ''
        }
      </div>
    `;
  }

  private renderVictory(): string {
    return `
      <div class="feast-victory-wrap">
        <div class="feast-bonus-ribbon">BONUS CULTURAL DISH UNLOCKED</div>
        <h3 class="feast-victory-title">Thai Mookata Beach Feast!</h3>
        <div class="feast-victory-art-frame">
          <img
            src="assets/illustrations/mookata_feast_badge.jpg"
            alt="Thai Mookata Beach Feast"
            class="feast-victory-img"
          />
        </div>
        <p class="feast-victory-desc">
          You built the <strong>Fungal Cell Wall</strong> (Chitin, β-1,3 &amp; β-1,6 Glucans, Mannoproteins, and specialized components) and mastered the <strong>Intro to Mycology</strong> feast checks!
        </p>
        <div class="feast-victory-highlights">
          <div class="feast-v-pill"><strong>3D Feast Served!</strong> Sizzling domed Mookata grill pan, broth moat, meat &amp; prawn boat platter, greens &amp; nam jim sauces are now live on the Room 1 dining table!</div>
          <div class="feast-v-pill"><strong>Journal Bonus Badge:</strong> "Thai Mookata Beach Feast" logged in your Field Journal (J) without altering your 6-letter FUNGUS badge collection.</div>
        </div>
        <div class="feast-victory-actions">
          <button type="button" class="feast-secondary-btn" id="feast-play-again">PLAY AGAIN</button>
          <button type="button" class="feast-primary-btn" id="feast-return-treehouse">RETURN TO TREEHOUSE</button>
        </div>
      </div>
    `;
  }

  private render(): void {
    if (!this.overlayEl) return;

    this.cleanupActiveDrag();
    const prevBody = this.overlayEl.querySelector('.feast-body') as HTMLElement | null;
    const prevScrollTop = prevBody ? prevBody.scrollTop : 0;

    const isMobile = this.isMobileViewport();
    const isMobilePager = isMobile && this.stage === 'part1' && !this.mobileShowAllLayers;
    const cardClasses = [
      'feast-modal-card',
      `feast-modal-card--${this.stage}`,
      isMobilePager ? 'feast-modal-card--pager' : '',
    ]
      .filter(Boolean)
      .join(' ');

    const mobileProgressBadge = isMobile
      ? this.stage === 'part1'
        ? `<span class="feast-hud-progress">${this.getPlacedCount()}/${CELL_WALL_SLOTS.length}</span>`
        : this.stage === 'part2'
          ? `<span class="feast-hud-progress">Q${this.questionIdx + 1}/${MYCOLOGY_FEAST_QUESTIONS.length}</span>`
          : `<span class="feast-hud-progress">FEAST ✓</span>`
      : '';

    const mobileTopLayerStrip =
      isMobile && this.stage === 'part1' ? this.renderMobileTopLayerStrip() : '';

    const bodyHtml =
      this.stage === 'part1'
        ? this.renderPart1()
        : this.stage === 'part2'
          ? this.renderPart2()
          : this.renderVictory();

    this.overlayEl.innerHTML = `
      <div class="${cardClasses}" role="dialog" aria-modal="true" aria-label="Beach Feast Bonus — Fungal Cell Wall & Intro to Mycology">
        <header class="feast-header">
          <div class="feast-header-left">
            <span class="feast-bonus-tag">ROOM 1 BONUS</span>
            <h2 class="feast-title">BEACH FEAST: FUNGAL CELL WALL</h2>
            ${mobileProgressBadge}
          </div>
          <div class="feast-header-controls">
            <div class="feast-mode-toggle" role="group" aria-label="Difficulty Mode">
              <button type="button" class="feast-ctrl-btn ${this.difficulty === 'beginner' ? 'active' : ''}" id="feast-mode-beginner">BEGINNER</button>
              <button type="button" class="feast-ctrl-btn ${this.difficulty === 'expert' ? 'active' : ''}" id="feast-mode-expert">EXPERT</button>
            </div>
            <button type="button" class="feast-ctrl-btn ${this.showThaiHint ? 'active' : ''}" id="feast-th-toggle">TH Hint / ไทย</button>
            <button type="button" class="feast-ctrl-btn" id="feast-sound-toggle">${isMobile ? (this.isMuted ? 'SFX OFF' : 'SFX ON') : this.isMuted ? 'SOUND OFF' : 'SOUND ON'}</button>
            <button type="button" class="feast-exit-btn" id="feast-exit-btn">${isMobile ? 'EXIT' : 'EXIT (ESC)'}</button>
          </div>
          ${mobileTopLayerStrip}
        </header>
        <div class="feast-body">
          ${bodyHtml}
        </div>
      </div>
    `;

    if (prevScrollTop > 0 && !isMobilePager) {
      const nextBody = this.overlayEl.querySelector('.feast-body') as HTMLElement | null;
      if (nextBody) {
        nextBody.scrollTop = prevScrollTop;
      }
    }

    this.bindDomEvents();
  }

  private findDropSlotAtPoint(clientX: number, clientY: number): HTMLElement | null {
    if (!this.overlayEl) return null;
    const slots = this.overlayEl.querySelectorAll('.feast-drop-slot');
    for (let i = 0; i < slots.length; i++) {
      const el = slots[i] as HTMLElement;
      const rect = el.getBoundingClientRect();
      if (
        clientX >= rect.left &&
        clientX <= rect.right &&
        clientY >= rect.top &&
        clientY <= rect.bottom
      ) {
        return el;
      }
    }
    return null;
  }

  private toggleChipSelection(partId: CellWallPartId): void {
    const comp = CELL_WALL_COMPONENTS.find((c) => c.id === partId);
    const inMobilePager = this.isMobileViewport() && !this.mobileShowAllLayers;

    if (this.selectedChipId === partId) {
      if (inMobilePager) {
        const activeStep = MOBILE_LAYER_STEPS[this.mobileStepIdx];
        const openSlotId = activeStep?.slotIds.find((slotId) => !this.placed[slotId]);
        if (openSlotId) {
          this.tryPlaceComponent(partId, openSlotId);
          return;
        }
      }
      this.selectedChipId = null;
      this.part1Feedback = '';
      this.part1FeedbackKind = 'info';
    } else {
      this.selectedChipId = partId;
      if (comp) {
        this.part1Feedback = inMobilePager
          ? `Selected "${comp.label}" — tap the target slot or tap chip again to assign.`
          : `Selected "${comp.label}" — tap any highlighted target slot to place it!`;
        this.part1FeedbackKind = 'info';
      }
    }
    this.clueRevealed = false;
    this.cb.onPlaySfx('biopulse');
    this.render();
  }

  private bindDomEvents(): void {
    if (!this.overlayEl) return;

    this.overlayEl.querySelector('#feast-mode-beginner')?.addEventListener('click', (e) => {
      e.stopPropagation();
      if (this.difficulty !== 'beginner') {
        this.difficulty = 'beginner';
        this.clueRevealed = false;
        this.cb.onPlaySfx('biopulse');
        this.render();
      }
    });

    this.overlayEl.querySelector('#feast-mode-expert')?.addEventListener('click', (e) => {
      e.stopPropagation();
      if (this.difficulty !== 'expert') {
        this.difficulty = 'expert';
        this.clueRevealed = false;
        this.cb.onPlaySfx('biopulse');
        this.render();
      }
    });

    this.overlayEl.querySelector('#feast-th-toggle')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.showThaiHint = !this.showThaiHint;
      this.cb.onPlaySfx('biopulse');
      this.render();
    });

    this.overlayEl.querySelector('#feast-sound-toggle')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.isMuted = this.cb.onToggleMute();
      this.render();
    });

    this.overlayEl.querySelector('#feast-exit-btn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.cb.onClose();
    });

    this.overlayEl.querySelector('#feast-show-clue')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.clueRevealed = !this.clueRevealed;
      this.cb.onPlaySfx('biopulse');
      this.render();
    });

    if (this.stage === 'part1') {
      this.overlayEl.querySelector('#feast-toggle-all-layers')?.addEventListener('click', (e) => {
        e.stopPropagation();
        this.clearMobileAutoAdvance();
        this.mobileShowAllLayers = !this.mobileShowAllLayers;
        this.clueRevealed = false;
        this.cb.onPlaySfx('biopulse');
        this.render();
      });

      this.overlayEl.querySelectorAll('.feast-step-pill').forEach((pillEl) => {
        pillEl.addEventListener('click', (e) => {
          e.stopPropagation();
          const idx = Number((pillEl as HTMLElement).dataset.stepIdx);
          if (!Number.isNaN(idx)) {
            this.mobileShowAllLayers = false;
            this.goToMobileStep(idx);
          }
        });
      });

      this.overlayEl.querySelectorAll('[data-diagram-step]').forEach((bandEl) => {
        bandEl.addEventListener('click', (e) => {
          e.stopPropagation();
          const idx = Number((bandEl as SVGElement).getAttribute('data-diagram-step'));
          if (Number.isNaN(idx)) return;
          if (idx === this.mobileStepIdx && this.selectedChipId && !this.isPartPlaced(this.selectedChipId)) {
            const step = MOBILE_LAYER_STEPS[idx];
            const openSlot = step?.slotIds.find((slotId) => !this.placed[slotId]);
            if (openSlot) {
              this.tryPlaceComponent(this.selectedChipId, openSlot);
              return;
            }
          }
          this.goToMobileStep(idx);
        });
      });

      this.overlayEl.querySelector('#feast-step-prev')?.addEventListener('click', (e) => {
        e.stopPropagation();
        if (this.mobileStepIdx > 0) {
          this.goToMobileStep(this.mobileStepIdx - 1);
        }
      });

      this.overlayEl.querySelector('#feast-step-next')?.addEventListener('click', (e) => {
        e.stopPropagation();
        if (this.mobileStepIdx < MOBILE_LAYER_STEPS.length - 1) {
          this.goToMobileStep(this.mobileStepIdx + 1);
        } else {
          const nextOpen = this.getNextUnfilledStepIndex(this.mobileStepIdx);
          if (nextOpen !== null) {
            this.goToMobileStep(nextOpen);
          }
        }
      });

      // Unified Pointer Events drag-and-drop (touch + mouse) + reliable tap-to-place
      this.overlayEl.querySelectorAll('.feast-drag-chip:not(.placed)').forEach((chipNode) => {
        const chipEl = chipNode as HTMLElement;
        const partId = chipEl.dataset.part as CellWallPartId;
        const comp = CELL_WALL_COMPONENTS.find((c) => c.id === partId);

        chipEl.addEventListener('pointerdown', (ev: PointerEvent) => {
          if (ev.pointerType === 'mouse' && ev.button !== 0) return;
          ev.stopPropagation();
          this.cleanupActiveDrag();

          const pointerId = ev.pointerId;
          const startX = ev.clientX;
          const startY = ev.clientY;
          const isTouch = ev.pointerType !== 'mouse';
          let dragging = false;
          let hoveredSlotEl: HTMLElement | null = null;
          let ghostWidth = 140;
          let ghostHeight = 44;

          const bodyEl = this.overlayEl?.querySelector('.feast-body') as HTMLElement | null;

          const positionGhost = (x: number, y: number): void => {
            if (!this.dragGhostEl) return;
            const yOffset = isTouch ? 28 : 6;
            const gx = Math.round(x - ghostWidth * 0.5);
            const gy = Math.round(y - ghostHeight * 0.5 - yOffset);
            this.dragGhostEl.style.transform = `translate3d(${gx}px, ${gy}px, 0)`;
          };

          const updateHoveredSlot = (x: number, y: number): void => {
            const slotEl = this.findDropSlotAtPoint(x, y);
            if (hoveredSlotEl && hoveredSlotEl !== slotEl) {
              hoveredSlotEl.classList.remove('drag-over');
            }
            if (slotEl && !slotEl.classList.contains('filled')) {
              slotEl.classList.add('drag-over');
              hoveredSlotEl = slotEl;
            } else {
              hoveredSlotEl = null;
            }
          };

          const onPointerMove = (moveEv: PointerEvent): void => {
            if (moveEv.pointerId !== pointerId) return;
            const dx = moveEv.clientX - startX;
            const dy = moveEv.clientY - startY;

            if (!dragging) {
              if (Math.hypot(dx, dy) < 8) return;
              dragging = true;
              chipEl.classList.add('dragging');

              // Highlight all open slots while dragging
              this.overlayEl?.querySelectorAll('.feast-drop-slot:not(.filled)').forEach((s) => {
                s.classList.add('awaiting');
              });

              // Create clean floating drag ghost
              const ghost = document.createElement('div');
              ghost.className = 'feast-drag-ghost';
              if (comp) {
                ghost.style.setProperty('--chip-accent', comp.color);
                ghost.innerHTML = `<span class="feast-chip-dot" style="background:${comp.color}"></span><span>${comp.label}</span>`;
              } else {
                ghost.textContent = chipEl.textContent?.trim() || '';
              }
              document.body.appendChild(ghost);
              const rect = ghost.getBoundingClientRect();
              ghostWidth = rect.width || 140;
              ghostHeight = rect.height || 44;
              this.dragGhostEl = ghost;
            }

            moveEv.preventDefault();
            positionGhost(moveEv.clientX, moveEv.clientY);

            // Auto-scroll modal body when dragging near top/bottom edge on portrait mobile
            if (bodyEl) {
              const bRect = bodyEl.getBoundingClientRect();
              const edgeZone = 52;
              if (moveEv.clientY < bRect.top + edgeZone) {
                bodyEl.scrollTop -= 12;
              } else if (moveEv.clientY > bRect.bottom - edgeZone) {
                bodyEl.scrollTop += 12;
              }
            }

            updateHoveredSlot(moveEv.clientX, moveEv.clientY);
          };

          const finishDrag = (endEv: PointerEvent, cancelled: boolean): void => {
            if (endEv.pointerId !== pointerId) return;
            const dropSlotEl =
              !cancelled && dragging
                ? this.findDropSlotAtPoint(endEv.clientX, endEv.clientY)
                : null;
            const wasDragging = dragging;

            this.cleanupActiveDrag();
            chipEl.classList.remove('dragging');
            if (hoveredSlotEl) {
              hoveredSlotEl.classList.remove('drag-over');
              hoveredSlotEl = null;
            }

            if (cancelled) {
              this.render();
              return;
            }

            // Prevent synthetic click right after pointerup
            this.suppressClickUntil = performance.now() + 300;

            if (wasDragging) {
              if (dropSlotEl) {
                const slotId = dropSlotEl.dataset.slot as CellWallSlotId;
                this.tryPlaceComponent(partId, slotId);
              } else {
                // Keep chip selected so tap-to-place fallback works immediately
                this.selectedChipId = partId;
                if (comp) {
                  this.part1Feedback = `Selected "${comp.label}" — tap any highlighted target slot to place it!`;
                  this.part1FeedbackKind = 'info';
                }
                this.render();
              }
            } else {
              // Clean tap / click selects or deselects chip for tap-to-place
              this.toggleChipSelection(partId);
            }
          };

          const onPointerUp = (upEv: PointerEvent): void => finishDrag(upEv, false);
          const onPointerCancel = (cancelEv: PointerEvent): void => finishDrag(cancelEv, true);

          window.addEventListener('pointermove', onPointerMove, { passive: false });
          window.addEventListener('pointerup', onPointerUp);
          window.addEventListener('pointercancel', onPointerCancel);

          this.activeDragCleanup = () => {
            window.removeEventListener('pointermove', onPointerMove);
            window.removeEventListener('pointerup', onPointerUp);
            window.removeEventListener('pointercancel', onPointerCancel);
            chipEl.classList.remove('dragging');
            this.overlayEl?.querySelectorAll('.feast-drop-slot.drag-over').forEach((s) => {
              s.classList.remove('drag-over');
            });
          };
        });

        // Fallback for programmatic .click() or assistive technology clicks
        chipEl.addEventListener('click', (ev) => {
          ev.stopPropagation();
          if (performance.now() < this.suppressClickUntil) return;
          this.toggleChipSelection(partId);
        });

        chipEl.addEventListener('keydown', (ev: KeyboardEvent) => {
          if (ev.key === 'Enter' || ev.key === ' ') {
            ev.preventDefault();
            ev.stopPropagation();
            this.toggleChipSelection(partId);
          }
        });
      });

      this.overlayEl.querySelectorAll('.feast-drop-slot').forEach((slotEl) => {
        const slotId = (slotEl as HTMLElement).dataset.slot as CellWallSlotId;
        slotEl.addEventListener('click', (ev) => {
          ev.stopPropagation();
          if (this.selectedChipId) {
            this.tryPlaceComponent(this.selectedChipId, slotId);
          } else if (!this.placed[slotId]) {
            this.part1Feedback = 'Tap or drag a component chip from the Component Tray, then tap or drop it here!';
            this.part1FeedbackKind = 'info';
            this.render();
          }
        });
      });

      this.overlayEl.querySelector('#feast-go-part2')?.addEventListener('click', (e) => {
        e.stopPropagation();
        this.stage = 'part2';
        this.questionIdx = 0;
        this.answeredChoiceIdx = null;
        this.clueRevealed = false;
        this.cb.onPlaySfx('chime');
        this.render();
      });
    } else if (this.stage === 'part2') {
      this.overlayEl.querySelectorAll('.feast-option-btn').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          if (this.answeredChoiceIdx !== null) return;
          const choiceIdx = Number((btn as HTMLElement).dataset.choice);
          const q = MYCOLOGY_FEAST_QUESTIONS[this.questionIdx];
          this.answeredChoiceIdx = choiceIdx;
          if (choiceIdx === q.correctIndex) {
            this.quizCorrectCount += 1;
            this.cb.onPlaySfx('biocard');
          } else {
            this.cb.onPlaySfx('wrong_choice');
          }
          this.render();
        });
      });

      this.overlayEl.querySelector('#feast-next-q')?.addEventListener('click', (e) => {
        e.stopPropagation();
        if (this.questionIdx + 1 < MYCOLOGY_FEAST_QUESTIONS.length) {
          this.questionIdx += 1;
          this.answeredChoiceIdx = null;
          this.clueRevealed = false;
          this.cb.onPlaySfx('biopulse');
          this.render();
        } else {
          this.finishFeastChallenge();
          this.render();
        }
      });
    } else if (this.stage === 'victory') {
      this.overlayEl.querySelector('#feast-play-again')?.addEventListener('click', (e) => {
        e.stopPropagation();
        this.resetRunState();
        this.cb.onPlaySfx('chime');
        this.render();
      });

      this.overlayEl.querySelector('#feast-return-treehouse')?.addEventListener('click', (e) => {
        e.stopPropagation();
        this.cb.onClose();
      });
    }
  }
}
