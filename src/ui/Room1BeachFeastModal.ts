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

  // Part 2: Intro to Mycology Quick Feast Checks
  private questionIdx = 0;
  private answeredChoiceIdx: number | null = null;
  private quizCorrectCount = 0;

  // Completion status (BONUS — independent of 6-letter FUNGUS badge collection)
  private completed = false;
  private bonusAwarded = false;

  constructor(callbacks: Room1BeachFeastCallbacks) {
    this.cb = callbacks;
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
    this.stage = 'part1';
    this.placed = {};
    this.selectedChipId = null;
    this.part1Feedback = '';
    this.part1FeedbackKind = 'info';
    this.part1Completed = false;
    this.questionIdx = 0;
    this.answeredChoiceIdx = null;
    this.quizCorrectCount = 0;
    this.clueRevealed = false;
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
      }
    } else {
      this.part1Feedback = `Not quite! "${comp.label}" belongs in a different zone of the fungal cell wall. Try again!`;
      this.part1FeedbackKind = 'err';
      this.cb.onPlaySfx('wrong_choice');
    }
    this.render();
  }

  private renderCellWallDiagramSvg(): string {
    const hasChitin = Boolean(this.placed.inner_chitin);
    const hasGlucans = Boolean(this.placed.inner_glucans);
    const hasManno = Boolean(this.placed.outer_layer);
    const otherPlaced = [this.placed.other_1, this.placed.other_2, this.placed.other_3].filter(Boolean) as CellWallPartId[];
    const hasCapsule = otherPlaced.includes('capsule');
    const hasAlpha = otherPlaced.includes('alpha_glucans');
    const hasChitosan = otherPlaced.includes('chitosan');

    // Generate brush-like mannoprotein branches above the glucan network
    const mannoPaths: string[] = [];
    const baseXs = [36, 72, 108, 146, 184, 224, 264, 302, 338, 372];
    for (let i = 0; i < baseXs.length; i++) {
      const x = baseXs[i];
      const topY = 18 + (i % 3) * 10;
      const midY = 58 + (i % 2) * 8;
      mannoPaths.push(
        `<path d="M${x} 102 L${x} ${topY} M${x} ${midY} L${x - 14} ${midY - 22} M${x} ${midY + 6} L${x + 15} ${midY - 18} M${x} ${topY + 18} L${x - 10} ${topY + 2} M${x} ${topY + 22} L${x + 11} ${topY + 5}" />`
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

    return `
      <svg class="feast-wall-svg" viewBox="0 0 420 250" role="img" aria-label="Fungal Cell Wall Organization Diagram">
        <defs>
          <linearGradient id="feastSeaBg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#e5faf8"/>
            <stop offset="100%" stop-color="#fff8eb"/>
          </linearGradient>
        </defs>
        <rect x="0" y="0" width="420" height="250" rx="14" fill="url(#feastSeaBg)" />

        <!-- Optional Capsule Halo when placed -->
        <rect x="10" y="6" width="400" height="24" rx="12"
          fill="${hasCapsule ? 'rgba(130, 212, 210, 0.34)' : 'transparent'}"
          stroke="${hasCapsule ? '#25969c' : 'transparent'}"
          stroke-dasharray="5 4" stroke-width="1.6" />
        ${hasCapsule ? '<text x="210" y="21" text-anchor="middle" font-size="10.5" font-weight="700" fill="#0f5e66">POLYSACCHARIDE CAPSULE (SPECIALIZED OUTER COAT)</text>' : ''}

        <!-- Outer Layer: Mannoproteins -->
        <g class="svg-layer-manno" stroke="${hasManno ? '#1b76b8' : '#b7d4dc'}" stroke-width="${hasManno ? '2.6' : '1.6'}" stroke-linecap="round" opacity="${hasManno ? '1' : '0.45'}">
          ${mannoPaths.join('')}
        </g>
        ${!hasManno ? '<rect x="120" y="42" width="180" height="26" rx="8" fill="rgba(255,250,240,0.9)" stroke="#1b76b8" stroke-dasharray="4 3" /><text x="210" y="59" text-anchor="middle" font-size="11" font-weight="700" fill="#17527c">Outer Layer (?)</text>' : ''}

        <!-- Inner Layer: β-1,3 & β-1,6 Glucan Network -->
        <g class="svg-layer-glucans" stroke="${hasGlucans ? '#f0a629' : '#dfd2b5'}" opacity="${hasGlucans ? '1' : '0.48'}">
          ${glucanBars.join('')}
        </g>
        ${hasAlpha ? '<text x="394" y="112" text-anchor="end" font-size="10" font-weight="700" fill="#9a5614">α-glucans ✓</text>' : ''}
        ${!hasGlucans ? '<rect x="105" y="115" width="210" height="24" rx="8" fill="rgba(255,250,240,0.92)" stroke="#d98618" stroke-dasharray="4 3" /><text x="210" y="131" text-anchor="middle" font-size="11" font-weight="700" fill="#945608">Inner Layer — Glucan Mesh (?)</text>' : ''}

        <!-- Inner Layer: Chitin Band -->
        <rect x="16" y="154" width="388" height="20" rx="8"
          fill="${hasChitin ? '#46b35f' : '#d6e6d8'}"
          stroke="${hasChitin ? '#257339' : '#8db896'}"
          stroke-width="${hasChitin ? '2' : '1.5'}"
          stroke-dasharray="${hasChitin ? 'none' : '5 4'}" />
        <text x="210" y="168" text-anchor="middle" font-size="11" font-weight="700" fill="${hasChitin ? '#ffffff' : '#2d683b'}">
          ${hasChitin ? (hasChitosan ? 'CHITIN + CHITOSAN ✓' : 'CHITIN (INNER BASE BAND) ✓') : 'Inner Layer — Base Band (?)'}
        </text>

        <!-- Plasma Membrane (Fixed Anchor Reference) -->
        <g class="svg-layer-membrane">
          ${lipidHeads.join('')}
          <rect x="116" y="230" width="188" height="17" rx="6" fill="#fce1e4" stroke="#d95b68" stroke-width="1"/>
          <text x="210" y="242" text-anchor="middle" font-size="10.5" font-weight="700" fill="#8f2030">PLASMA MEMBRANE (ERGosterol)</text>
        </g>
      </svg>
    `.replace('ERGosterol', 'Ergosterol');
  }

  private renderPart1(): string {
    const placedCount = this.getPlacedCount();
    const totalSlots = CELL_WALL_SLOTS.length;

    // Pick next unplaced component for Beginner clue
    const nextUnplaced =
      (this.selectedChipId && !this.isPartPlaced(this.selectedChipId)
        ? CELL_WALL_COMPONENTS.find((c) => c.id === this.selectedChipId)
        : CELL_WALL_COMPONENTS.find((c) => !this.isPartPlaced(c.id))) || null;

    const mainSlots = CELL_WALL_SLOTS.slice(0, 3);
    const otherSlots = CELL_WALL_SLOTS.slice(3);

    const renderSlot = (slot: (typeof CELL_WALL_SLOTS)[number]) => {
      const placedId = this.placed[slot.id];
      const comp = placedId ? CELL_WALL_COMPONENTS.find((c) => c.id === placedId) : null;
      return `
        <button
          type="button"
          class="feast-drop-slot ${comp ? 'filled' : ''} ${this.selectedChipId && !comp ? 'awaiting' : ''}"
          data-slot="${slot.id}"
        >
          <span class="feast-slot-title">${slot.title}</span>
          ${
            comp
              ? `<span class="feast-slot-placed" style="border-color:${comp.color}; color:${comp.color}">✓ ${comp.label}</span>`
              : `<span class="feast-slot-sub">${this.selectedChipId ? 'Tap to place selected component' : slot.subtitle}</span>`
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
          draggable="${used ? 'false' : 'true'}"
          data-part="${comp.id}"
          role="button"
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

          <div class="feast-zone-heading" style="margin-top:12px">Component Tray (Drag or Tap to Place)</div>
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

    return `
      <div class="feast-stage-bar">
        <div class="feast-stage-pill done">✓ Part 1: Fungal Cell Wall Built</div>
        <div class="feast-stage-pill active">Part 2: Intro to Mycology (${this.questionIdx + 1}/${total})</div>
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

    const bodyHtml =
      this.stage === 'part1'
        ? this.renderPart1()
        : this.stage === 'part2'
          ? this.renderPart2()
          : this.renderVictory();

    this.overlayEl.innerHTML = `
      <div class="feast-modal-card" role="dialog" aria-modal="true" aria-label="Beach Feast Bonus — Fungal Cell Wall & Intro to Mycology">
        <header class="feast-header">
          <div class="feast-header-left">
            <span class="feast-bonus-tag">ROOM 1 BONUS</span>
            <h2 class="feast-title">BEACH FEAST: FUNGAL CELL WALL</h2>
          </div>
          <div class="feast-header-controls">
            <div class="feast-mode-toggle" role="group" aria-label="Difficulty Mode">
              <button type="button" class="feast-ctrl-btn ${this.difficulty === 'beginner' ? 'active' : ''}" id="feast-mode-beginner">BEGINNER</button>
              <button type="button" class="feast-ctrl-btn ${this.difficulty === 'expert' ? 'active' : ''}" id="feast-mode-expert">EXPERT</button>
            </div>
            <button type="button" class="feast-ctrl-btn ${this.showThaiHint ? 'active' : ''}" id="feast-th-toggle">TH Hint / ไทย</button>
            <button type="button" class="feast-ctrl-btn" id="feast-sound-toggle">${this.isMuted ? 'SOUND OFF' : 'SOUND ON'}</button>
            <button type="button" class="feast-exit-btn" id="feast-exit-btn">EXIT (ESC)</button>
          </div>
        </header>
        <div class="feast-body">
          ${bodyHtml}
        </div>
      </div>
    `;

    this.bindDomEvents();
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
      // Drag-and-drop + tap-to-place bindings
      this.overlayEl.querySelectorAll('.feast-drag-chip:not(.placed)').forEach((chipEl) => {
        const partId = (chipEl as HTMLElement).dataset.part as CellWallPartId;
        chipEl.addEventListener('dragstart', (ev) => {
          const de = ev as DragEvent;
          de.dataTransfer?.setData('text/plain', partId);
          this.selectedChipId = partId;
          chipEl.classList.add('dragging');
        });
        chipEl.addEventListener('dragend', () => {
          chipEl.classList.remove('dragging');
        });
        chipEl.addEventListener('click', (ev) => {
          ev.stopPropagation();
          this.selectedChipId = this.selectedChipId === partId ? null : partId;
          this.clueRevealed = false;
          this.cb.onPlaySfx('biopulse');
          this.render();
        });
      });

      this.overlayEl.querySelectorAll('.feast-drop-slot').forEach((slotEl) => {
        const slotId = (slotEl as HTMLElement).dataset.slot as CellWallSlotId;
        slotEl.addEventListener('dragover', (ev) => {
          ev.preventDefault();
          slotEl.classList.add('drag-over');
        });
        slotEl.addEventListener('dragleave', () => {
          slotEl.classList.remove('drag-over');
        });
        slotEl.addEventListener('drop', (ev) => {
          ev.preventDefault();
          slotEl.classList.remove('drag-over');
          const de = ev as DragEvent;
          const partId = (de.dataTransfer?.getData('text/plain') || this.selectedChipId) as CellWallPartId | '';
          if (partId) {
            this.tryPlaceComponent(partId, slotId);
          }
        });
        slotEl.addEventListener('click', (ev) => {
          ev.stopPropagation();
          if (this.selectedChipId) {
            this.tryPlaceComponent(this.selectedChipId, slotId);
          } else if (!this.placed[slotId]) {
            this.part1Feedback = 'Select or drag a component chip from the tray below, then drop or tap it here!';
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
