import { SfxName } from '../audio/SoundManager';
import {
  CLINICAL_VIGNETTES,
  PATHOGEN_BY_ID,
  PATHOGENESIS_STEPS,
  SYSTEMIC_PATHOGENS,
  SystemicPathogenId,
} from '../data/room5SystemicData';
import {
  renderDimorphismIllustration,
  renderEndemicWorldMapSvg,
  renderPathogenesisDiagramSvg,
} from './Room5Illustrations';

export type Room5Stage = 1 | 2 | 3 | 4 | 'complete';

export interface Room5ModalCallbacks {
  onClose(): void;
  onToggleMute(): boolean;
  onPlaySfx(name: SfxName, rate?: number): void;
  onComplete(letter: string, bonusScore: number): void;
}

const PATHOGEN_SHUFFLE_STAGE1: SystemicPathogenId[] = [
  'coccidioides',
  'histoplasma',
  'paracoccidioides',
  'blastomyces',
];

const PATHOGENESIS_SHUFFLE: number[] = [3, 1, 4, 2];

const DIMORPHISM_HOST_SHUFFLE: SystemicPathogenId[] = [
  'paracoccidioides',
  'blastomyces',
  'histoplasma',
  'coccidioides',
];

export class Room5SystemicModal {
  private cb: Room5ModalCallbacks;
  private mountRoot: HTMLElement | null = null;
  private overlayEl: HTMLElement | null = null;

  private stage: Room5Stage = 1;
  private showThai = false;
  private isMuted = false;
  private letterAlreadyEarned = false;
  private completedAwarded = false;

  // Stage 1: Endemic Map state
  private mapPlaced: Partial<Record<SystemicPathogenId, boolean>> = {};
  private selectedMapBadge: SystemicPathogenId | null = null;
  private lastMapNote: SystemicPathogenId | null = null;
  private mapFeedback = '';
  private mapFeedbackKind: 'ok' | 'err' | '' = '';

  // Stage 2: Pathogenesis Order state
  private pathPlaced: Record<number, number | null> = { 1: null, 2: null, 3: null, 4: null };
  private selectedPathCard: number | null = null;
  private pathFeedback = '';
  private pathFeedbackKind: 'ok' | 'err' | '' = '';

  // Stage 3: Dimorphism Pairing state
  private dimorphPaired: Partial<Record<SystemicPathogenId, boolean>> = {};
  private selectedHostCard: SystemicPathogenId | null = null;
  private dimorphFeedback = '';
  private dimorphFeedbackKind: 'ok' | 'err' | '' = '';

  // Stage 4: Clinical Vignettes state
  private activeCaseIndex = 0;
  private solvedCases = new Set<number>();
  private clueRevealed = new Set<number>();
  private caseFeedback = '';
  private caseFeedbackKind: 'ok' | 'err' | '' = '';

  constructor(cb: Room5ModalCallbacks) {
    this.cb = cb;
  }

  public resetProgress(): void {
    this.stage = 1;
    this.completedAwarded = false;
    this.letterAlreadyEarned = false;
    this.mapPlaced = {};
    this.selectedMapBadge = null;
    this.lastMapNote = null;
    this.mapFeedback = '';
    this.mapFeedbackKind = '';
    this.pathPlaced = { 1: null, 2: null, 3: null, 4: null };
    this.selectedPathCard = null;
    this.pathFeedback = '';
    this.pathFeedbackKind = '';
    this.dimorphPaired = {};
    this.selectedHostCard = null;
    this.dimorphFeedback = '';
    this.dimorphFeedbackKind = '';
    this.activeCaseIndex = 0;
    this.solvedCases.clear();
    this.clueRevealed.clear();
    this.caseFeedback = '';
    this.caseFeedbackKind = '';
  }

  public open(mountRoot: HTMLElement, isMuted: boolean, letterAlreadyEarned: boolean): void {
    this.mountRoot = mountRoot;
    this.isMuted = isMuted;
    this.letterAlreadyEarned = letterAlreadyEarned;
    if (this.completedAwarded) {
      this.stage = 'complete';
    }
    this.render();
  }

  public close(): void {
    if (this.overlayEl && this.overlayEl.parentElement) {
      this.overlayEl.parentElement.removeChild(this.overlayEl);
    }
    this.overlayEl = null;
    this.mountRoot = null;
  }

  public handleKeyDown(e: KeyboardEvent): void {
    if (e.code === 'Escape') {
      e.preventDefault();
      this.cb.onClose();
    }
  }

  public completeAllForTest(): void {
    for (const p of SYSTEMIC_PATHOGENS) {
      this.mapPlaced[p.id] = true;
      this.dimorphPaired[p.id] = true;
    }
    this.pathPlaced = { 1: 1, 2: 2, 3: 3, 4: 4 };
    for (let i = 0; i < CLINICAL_VIGNETTES.length; i++) {
      this.solvedCases.add(i);
    }
    this.triggerFinalCompletion();
    if (this.mountRoot) {
      this.render();
    }
  }

  private isStage1Done(): boolean {
    return SYSTEMIC_PATHOGENS.every((p) => Boolean(this.mapPlaced[p.id]));
  }

  private isStage2Done(): boolean {
    return [1, 2, 3, 4].every((n) => this.pathPlaced[n] === n);
  }

  private isStage3Done(): boolean {
    return SYSTEMIC_PATHOGENS.every((p) => Boolean(this.dimorphPaired[p.id]));
  }

  private isStage4Done(): boolean {
    return this.solvedCases.size >= CLINICAL_VIGNETTES.length;
  }

  private triggerFinalCompletion(): void {
    this.stage = 'complete';
    if (!this.completedAwarded) {
      this.completedAwarded = true;
      this.cb.onPlaySfx('lab_victory');
      this.cb.onComplete('U', 450);
    }
  }

  private render(): void {
    if (!this.mountRoot) return;
    if (!this.overlayEl) {
      this.overlayEl = document.createElement('div');
      this.overlayEl.className = 'r5-modal-backdrop';
      this.mountRoot.appendChild(this.overlayEl);
    }

    const s1Done = this.isStage1Done();
    const s2Done = this.isStage2Done();
    const s3Done = this.isStage3Done();
    const s4Done = this.isStage4Done();

    const pills: Array<{ num: 1 | 2 | 3 | 4; label: string; done: boolean }> = [
      { num: 1, label: '1. ENDEMIC MAP', done: s1Done },
      { num: 2, label: '2. PATHOGENESIS', done: s2Done },
      { num: 3, label: '3. DIMORPHISM', done: s3Done },
      { num: 4, label: '4. CASE VIGNETTES', done: s4Done },
    ];

    const pillsHtml = pills
      .map((p) => {
        const active = this.stage === p.num;
        return `
          <button type="button" class="r5-stage-pill ${active ? 'active' : ''} ${p.done ? 'done' : ''}" data-stage="${p.num}">
            <span class="r5-pill-check">${p.done ? '✓' : '•'}</span>
            <span>${p.label}</span>
          </button>
        `;
      })
      .join('');

    let bodyHtml = '';
    if (this.stage === 1) bodyHtml = this.renderStage1();
    else if (this.stage === 2) bodyHtml = this.renderStage2();
    else if (this.stage === 3) bodyHtml = this.renderStage3();
    else if (this.stage === 4) bodyHtml = this.renderStage4();
    else bodyHtml = this.renderComplete();

    this.overlayEl.innerHTML = `
      <div class="r5-modal-shell" role="dialog" aria-modal="true" aria-label="Systemic Mycoses Lab">
        <header class="r5-topbar">
          <div class="r5-title-wrap">
            <h1 class="r5-pixel-title">SYSTEMIC MYCOSES LAB</h1>
            <span class="r5-room-sub">Canopy Lookout • Global Epidemiology &amp; Thermal Dimorphism</span>
          </div>
          <nav class="r5-stage-pills" aria-label="Systemic Mycoses Lab stages">
            ${pillsHtml}
          </nav>
          <div class="r5-top-actions">
            <button type="button" class="r5-ctrl-btn ${this.showThai ? 'active' : ''}" id="r5-toggle-th">TH Hint / ไทย</button>
            <button type="button" class="r5-ctrl-btn" id="r5-toggle-sound">${this.isMuted ? 'SOUND OFF' : 'SOUND ON'}</button>
            <button type="button" class="r5-ctrl-btn r5-exit-btn" id="r5-exit">EXIT (ESC)</button>
          </div>
        </header>
        <main class="r5-body">
          ${bodyHtml}
        </main>
      </div>
    `;

    this.bindEvents();
  }

  private renderStage1(): string {
    const doneCount = SYSTEMIC_PATHOGENS.filter((p) => this.mapPlaced[p.id]).length;
    const allDone = doneCount === SYSTEMIC_PATHOGENS.length;

    const hotspots: Array<{
      id: SystemicPathogenId;
      leftPct: number;
      topPct: number;
      shortRegion: string;
    }> = [
      { id: 'histoplasma', leftPct: 77, topPct: 58, shortRegion: 'Thailand / SE Asia + Americas' },
      { id: 'blastomyces', leftPct: 24, topPct: 28, shortRegion: 'Great Lakes & Ohio–Miss.' },
      { id: 'coccidioides', leftPct: 16, topPct: 45, shortRegion: 'SW US Desert & N. Mexico' },
      { id: 'paracoccidioides', leftPct: 29, topPct: 73, shortRegion: 'South & Central America' },
    ];

    const hotspotsHtml = hotspots
      .map((h) => {
        const info = PATHOGEN_BY_ID[h.id];
        const isLocked = Boolean(this.mapPlaced[h.id]);
        const canAccept = Boolean(this.selectedMapBadge) && !isLocked;
        return `
          <button
            type="button"
            class="r5-map-hotspot r5-c-${info.colorKey} ${isLocked ? 'locked' : ''} ${canAccept ? 'ready' : ''}"
            style="left:${h.leftPct}%; top:${h.topPct}%;"
            data-map-drop="${h.id}"
            title="${info.regionLabelEn}"
          >
            ${
              isLocked
                ? `<span class="r5-hs-check">✓</span> <span class="r5-hs-name"><em>${info.shortName}</em></span>`
                : `<span class="r5-hs-pin">⊕</span> <span class="r5-hs-region">${h.shortRegion}</span>`
            }
          </button>
        `;
      })
      .join('');

    const badgesHtml = PATHOGEN_SHUFFLE_STAGE1.map((id) => {
      const info = PATHOGEN_BY_ID[id];
      const locked = Boolean(this.mapPlaced[id]);
      const selected = this.selectedMapBadge === id;
      const colorClass = locked ? `r5-c-${info.colorKey}` : '';
      return `
        <button
          type="button"
          class="r5-badge-card ${colorClass} ${locked ? 'locked' : ''} ${selected ? 'selected' : ''}"
          draggable="${locked ? 'false' : 'true'}"
          data-map-badge="${id}"
          ${locked ? 'disabled' : ''}
        >
          <span class="r5-badge-dot" aria-hidden="true">${locked ? '✓' : ''}</span>
          <span class="r5-badge-text">
            <strong><em>${info.scientificName}</em></strong>
            <small>${locked ? '✓ Mapped to endemic region' : info.diseaseName}</small>
          </span>
        </button>
      `;
    }).join('');

    const noteInfo = this.lastMapNote ? PATHOGEN_BY_ID[this.lastMapNote] : null;
    const noteHtml = noteInfo
      ? `
        <div class="r5-ecology-note r5-c-${noteInfo.colorKey}">
          <div class="r5-eco-head">
            <strong><em>${noteInfo.scientificName}</em> — ${noteInfo.regionLabelEn}</strong>
          </div>
          <p>${noteInfo.ecologyNoteEn}</p>
          ${this.showThai ? `<p class="r5-th-line">🇹🇭 ${noteInfo.ecologyNoteTh}</p>` : ''}
        </div>
      `
      : `
        <div class="r5-ecology-note r5-eco-idle">
          <strong>How to play:</strong> Drag a pathogen badge onto its matching endemic hotspot on the world map — or click a badge, then click a hotspot. Pay special attention to <strong>Thailand / SE Asia</strong>!
          ${
            this.showThai
              ? `<p class="r5-th-line">🇹🇭 ลากหรือคลิกเลือกเชื้อราประจำถิ่นแล้ววางลงบนพื้นที่ระบาดบนแผนที่โลก (สังเกตประเทศไทยสำหรับ Histoplasma!)</p>`
              : ''
          }
        </div>
      `;

    return `
      <section class="r5-stage-wrap r5-stage1">
        <div class="r5-stage-header-row">
          <div>
            <h2 class="r5-pixel-sub">STAGE 1: ENDEMIC REGIONS GLOBAL MAP</h2>
            <p class="r5-lead">Match all 4 systemic dimorphic fungi to their geographic endemic regions (${doneCount}/4 mapped).</p>
          </div>
          ${
            allDone
              ? `<button type="button" class="r5-next-btn" id="r5-goto-stage2">NEXT: PATHOGENESIS →</button>`
              : ''
          }
        </div>

        <div class="r5-map-board-wrap">
          ${renderEndemicWorldMapSvg(this.mapPlaced)}
          <div class="r5-map-hotspots-layer">
            ${hotspotsHtml}
          </div>
        </div>

        <div class="r5-stage1-bottom">
          <div class="r5-badge-tray" aria-label="Pathogen badges">
            ${badgesHtml}
          </div>
          <div class="r5-stage1-info">
            ${this.mapFeedback ? `<div class="r5-feedback ${this.mapFeedbackKind}">${this.mapFeedback}</div>` : ''}
            ${noteHtml}
          </div>
        </div>
      </section>
    `;
  }

  private renderStage2(): string {
    const placedCount = [1, 2, 3, 4].filter((n) => this.pathPlaced[n] === n).length;
    const allDone = placedCount === 4;

    const renderSlot = (slotNum: 1 | 2 | 3 | 4): string => {
      const placedStepNum = this.pathPlaced[slotNum];
      const stepData = placedStepNum ? PATHOGENESIS_STEPS[placedStepNum - 1] : null;
      const canDrop = this.selectedPathCard !== null && !stepData;
      return `
        <div
          class="r5-path-slot ${stepData ? `filled r5-c-${stepData.colorKey}` : ''} ${canDrop ? 'ready' : ''}"
          data-path-slot="${slotNum}"
          role="button"
          tabindex="0"
        >
          <div class="r5-slot-num">STEP ${slotNum}</div>
          ${
            stepData
              ? `
                <div class="r5-slot-tag">${stepData.badgeTag}</div>
                <h3 class="r5-slot-title">${stepData.titleEn}</h3>
                <p class="r5-slot-desc">${stepData.descEn}</p>
                ${this.showThai ? `<p class="r5-th-line r5-slot-th-hint" lang="th">🇹🇭 ${stepData.hintTh}</p>` : ''}
              `
              : `
                <div class="r5-slot-placeholder">
                  ${canDrop ? 'Click here to place selected step' : `Drop or click to place Step ${slotNum}`}
                </div>
              `
          }
        </div>
      `;
    };

    const placedValues = new Set(Object.values(this.pathPlaced).filter((v): v is number => v !== null));
    const cardsHtml = PATHOGENESIS_SHUFFLE.map((stepNum) => {
      const step = PATHOGENESIS_STEPS[stepNum - 1];
      const used = placedValues.has(stepNum);
      const selected = this.selectedPathCard === stepNum;
      const colorClass = used ? `r5-c-${step.colorKey}` : '';
      return `
        <button
          type="button"
          class="r5-path-card ${colorClass} ${used ? 'used' : ''} ${selected ? 'selected' : ''}"
          draggable="${used ? 'false' : 'true'}"
          data-path-card="${stepNum}"
          ${used ? 'disabled' : ''}
        >
          <span class="r5-path-card-tag">${used ? '✓ ' : ''}${step.badgeTag}</span>
          <strong>${step.titleEn}</strong>
          <span class="r5-path-card-desc">${step.descEn}</span>
          ${this.showThai ? `<span class="r5-th-mini">🇹🇭 ${step.titleTh}</span>` : ''}
        </button>
      `;
    }).join('');

    return `
      <section class="r5-stage-wrap r5-stage2">
        <div class="r5-stage-header-row">
          <div>
            <h2 class="r5-pixel-sub">STAGE 2: SYSTEMIC INFECTION &amp; PATHOGENESIS</h2>
            <p class="r5-lead">Order the 4 sequential stages of systemic fungal infection from environmental mold to dissemination (${placedCount}/4 placed).</p>
            ${
              this.showThai
                ? `<p class="r5-th-line">🇹🇭 เรียงลำดับขั้นตอนการติดเชื้อราแบบแพร่กระจายทั้ง 4 ขั้นตอน จากสปอร์ในดินจนถึงการแพร่กระจายในร่างกาย</p>`
                : ''
            }
          </div>
          ${
            allDone
              ? `<button type="button" class="r5-next-btn" id="r5-goto-stage3">NEXT: DIMORPHISM PAIRING →</button>`
              : ''
          }
        </div>

        ${this.pathFeedback ? `<div class="r5-feedback ${this.pathFeedbackKind}">${this.pathFeedback}</div>` : ''}

        <div class="r5-path-board">
          <div class="r5-path-col r5-path-col-left">
            ${renderSlot(1)}
            <div class="r5-flow-arrow-v" aria-hidden="true">↓</div>
            ${renderSlot(2)}
          </div>

          <div class="r5-path-center-visual">
            ${renderPathogenesisDiagramSvg(this.pathPlaced)}
            <div class="r5-path-legend" aria-hidden="true">
              <span class="r5-path-legend-pill r5-c-mint">① Aerosol</span>
              <span class="r5-path-legend-pill r5-c-lime">② Inhalation</span>
              <span class="r5-path-legend-pill r5-c-turquoise">③ 37°C Switch</span>
              <span class="r5-path-legend-pill r5-c-peach">④ Spread</span>
            </div>
          </div>

          <div class="r5-path-col r5-path-col-right">
            ${renderSlot(3)}
            <div class="r5-flow-arrow-v" aria-hidden="true">↓</div>
            ${renderSlot(4)}
          </div>
        </div>

        <div class="r5-path-tray-label">
          ${allDone ? '✓ Complete Pathogenesis Pathway Verified (25°C Mold → 37°C Systemic Disease)!' : 'Shuffled Pathogenesis Cards — Drag or Click to Select, then Click a Numbered Slot:'}
        </div>
        <div class="r5-path-tray">
          ${cardsHtml}
        </div>
      </section>
    `;
  }

  private renderStage3(): string {
    const pairedCount = SYSTEMIC_PATHOGENS.filter((p) => this.dimorphPaired[p.id]).length;
    const allDone = pairedCount === SYSTEMIC_PATHOGENS.length;

    const moldRowsHtml = SYSTEMIC_PATHOGENS.map((p) => {
      const isPaired = Boolean(this.dimorphPaired[p.id]);
      const canAccept = Boolean(this.selectedHostCard) && !isPaired;
      return `
        <div class="r5-dimorph-row r5-c-${p.colorKey} ${isPaired ? 'paired' : ''}">
          <div class="r5-mold-side">
            <div class="r5-phase-pill r5-pill-25">25°C MOLD</div>
            <div class="r5-dimorph-art">${renderDimorphismIllustration(p.id, '25c')}</div>
            <div class="r5-dimorph-meta">
              <strong><em>${p.scientificName}</em></strong>
              <span>${p.moldLabelEn}</span>
              ${this.showThai ? `<small class="r5-th-mini">🇹🇭 ${p.moldLabelTh}</small>` : ''}
            </div>
          </div>

          <div class="r5-thermal-bridge" aria-hidden="true">
            <span>25°C</span>
            <strong>⇄</strong>
            <span>37°C</span>
          </div>

          <div
            class="r5-host-dropzone ${isPaired ? 'filled' : ''} ${canAccept ? 'ready' : ''}"
            data-dimorph-target="${p.id}"
            role="button"
            tabindex="0"
          >
            ${
              isPaired
                ? `
                  <div class="r5-phase-pill r5-pill-37">✓ 37°C HOST</div>
                  <div class="r5-dimorph-art">${renderDimorphismIllustration(p.id, '37c')}</div>
                  <div class="r5-dimorph-meta">
                    <strong>${p.hostLabelEn}</strong>
                    ${this.showThai ? `<small class="r5-th-mini">🇹🇭 ${p.hostLabelTh}</small>` : ''}
                  </div>
                `
                : `
                  <div class="r5-drop-prompt">
                    <strong>37°C Host Form Slot</strong>
                    <span>${canAccept ? 'Click here to pair selected 37°C form' : 'Drop matching 37°C card here'}</span>
                  </div>
                `
            }
          </div>
        </div>
      `;
    }).join('');

    const hostPoolHtml = DIMORPHISM_HOST_SHUFFLE.map((id) => {
      const p = PATHOGEN_BY_ID[id];
      const used = Boolean(this.dimorphPaired[id]);
      const selected = this.selectedHostCard === id;
      return `
        <button
          type="button"
          class="r5-host-card ${used ? 'used' : ''} ${selected ? 'selected' : ''}"
          draggable="${used ? 'false' : 'true'}"
          data-host-card="${id}"
          ${used ? 'disabled' : ''}
        >
          <div class="r5-phase-pill r5-pill-37">37°C HOST TISSUE</div>
          <div class="r5-dimorph-art">${renderDimorphismIllustration(id, '37c')}</div>
          <div class="r5-host-clue">${p.hostClueNoNameEn}</div>
          ${this.showThai ? `<div class="r5-th-mini">🇹🇭 ${p.hostClueNoNameTh}</div>` : ''}
        </button>
      `;
    }).join('');

    return `
      <section class="r5-stage-wrap r5-stage3">
        <div class="r5-stage-header-row">
          <div>
            <h2 class="r5-pixel-sub">STAGE 3: THERMAL DIMORPHISM PAIRING (25°C ⇄ 37°C)</h2>
            <p class="r5-lead">"Mold in the Cold (25°C), Yeast/Spherule in the Heat (37°C)" — Pair each 37°C host form with its matching 25°C mold (${pairedCount}/4 paired).</p>
          </div>
          ${
            allDone
              ? `<button type="button" class="r5-next-btn" id="r5-goto-stage4">NEXT: CLINICAL CASES →</button>`
              : ''
          }
        </div>

        ${this.dimorphFeedback ? `<div class="r5-feedback ${this.dimorphFeedbackKind}">${this.dimorphFeedback}</div>` : ''}

        <div class="r5-dimorph-layout">
          <div class="r5-dimorph-rows">
            ${moldRowsHtml}
          </div>
          <aside class="r5-host-pool">
            <div class="r5-pool-title">37°C Host Forms (Drag or Click)</div>
            <div class="r5-host-pool-grid">
              ${hostPoolHtml}
            </div>
          </aside>
        </div>
      </section>
    `;
  }

  private renderStage4(): string {
    const v = CLINICAL_VIGNETTES[this.activeCaseIndex];
    const isSolved = this.solvedCases.has(this.activeCaseIndex);
    const clueShown = this.clueRevealed.has(this.activeCaseIndex);
    const allStagesReady =
      this.isStage1Done() && this.isStage2Done() && this.isStage3Done() && this.isStage4Done();

    const caseTabsHtml = CLINICAL_VIGNETTES.map((c, idx) => {
      const solved = this.solvedCases.has(idx);
      const active = idx === this.activeCaseIndex;
      return `
        <button type="button" class="r5-case-tab ${active ? 'active' : ''} ${solved ? 'solved' : ''}" data-case-idx="${idx}">
          ${solved ? '✓ ' : ''}Case ${c.caseNumber}
        </button>
      `;
    }).join('');

    const choicesHtml = SYSTEMIC_PATHOGENS.map((p) => {
      const isCorrectChoice = isSolved && p.id === v.correctPathogen;
      return `
        <button
          type="button"
          class="r5-case-choice r5-c-${p.colorKey} ${isCorrectChoice ? 'correct' : ''}"
          data-case-answer="${p.id}"
          ${isSolved ? 'disabled' : ''}
        >
          <strong><em>${p.scientificName}</em></strong>
          <span>${p.diseaseName}</span>
        </button>
      `;
    }).join('');

    const nextCaseIdx = CLINICAL_VIGNETTES.findIndex((_, i) => !this.solvedCases.has(i));
    let actionCta = '';
    if (isSolved) {
      if (nextCaseIdx !== -1) {
        actionCta = `<button type="button" class="r5-next-btn" id="r5-next-case" data-next-case="${nextCaseIdx}">NEXT CASE (CASE ${nextCaseIdx + 1}) →</button>`;
      } else if (allStagesReady) {
        actionCta = `<button type="button" class="r5-next-btn r5-finish-btn" id="r5-claim-reward">COMPLETE SYSTEMIC MYCOSES LAB &amp; REVEAL REWARD →</button>`;
      } else {
        actionCta = `<div class="r5-feedback err">All 4 cases solved! Finish any remaining earlier stage tabs (1–3) to complete the Systemic Mycoses Lab.</div>`;
      }
    }

    return `
      <section class="r5-stage-wrap r5-stage4">
        <div class="r5-stage-header-row">
          <div>
            <h2 class="r5-pixel-sub">STAGE 4: CLINICAL CASE VIGNETTES (${this.solvedCases.size}/4)</h2>
            <p class="r5-lead">Diagnose all 4 systemic mycosis patients using geographic exposure, clinical syndrome, and tissue microscopy.</p>
          </div>
          <div class="r5-case-tabs">${caseTabsHtml}</div>
        </div>

        <div class="r5-case-card">
          <div class="r5-case-top">
            <h3 class="r5-case-title">${v.titleEn}</h3>
            <span class="r5-case-loc">📍 ${v.locationTag}</span>
          </div>

          <div class="r5-case-grid">
            <div class="r5-case-field">
              <span class="r5-field-lbl">Exposure &amp; Geography</span>
              <p>${v.exposureEn}</p>
            </div>
            <div class="r5-case-field">
              <span class="r5-field-lbl">Clinical Presentation</span>
              <p>${v.symptomsEn}</p>
            </div>
            <div class="r5-case-field r5-field-micro">
              <span class="r5-field-lbl">Microscopy Finding (37°C Tissue)</span>
              <p>${v.microscopyEn}</p>
            </div>
          </div>

          ${this.showThai ? `<div class="r5-th-box">🇹🇭 <strong>${v.titleTh}:</strong> ${v.thaiSummary}</div>` : ''}

          <div class="r5-clue-bar">
            <button type="button" class="r5-clue-btn" id="r5-toggle-clue">
              ${clueShown ? 'Hide Clue' : 'Show Clue'}
            </button>
            ${
              clueShown
                ? `<div class="r5-clue-text">
                    <span>💡 ${v.clueEn}</span>
                    ${this.showThai ? `<div class="r5-th-line">🇹🇭 ${v.clueTh}</div>` : ''}
                  </div>`
                : ''
            }
          </div>

          <div class="r5-case-choices">
            ${choicesHtml}
          </div>

          ${this.caseFeedback ? `<div class="r5-feedback ${this.caseFeedbackKind}">${this.caseFeedback}</div>` : ''}

          ${
            isSolved
              ? `
                <div class="r5-case-explain">
                  <div class="r5-explain-art">${renderDimorphismIllustration(v.correctPathogen, '37c')}</div>
                  <div class="r5-explain-copy">
                    <strong>✓ Confirmed Diagnosis: <em>${PATHOGEN_BY_ID[v.correctPathogen].scientificName}</em> (${PATHOGEN_BY_ID[v.correctPathogen].diseaseName})</strong>
                    <p>${v.explanationEn}</p>
                    ${this.showThai ? `<p class="r5-th-line">🇹🇭 ${v.explanationTh}</p>` : ''}
                  </div>
                </div>
                <div class="r5-case-footer-cta">${actionCta}</div>
              `
              : ''
          }
        </div>
      </section>
    `;
  }

  private renderComplete(): string {
    return `
      <section class="r5-complete-wrap">
        <div class="r5-complete-card">
          <div class="r5-complete-ribbon">ALL 4 STAGES &amp; CLINICAL VIGNETTES COMPLETE!</div>
          <h2 class="r5-pixel-sub r5-complete-heading">SYSTEMIC MYCOSES MASTERED</h2>
          <p class="r5-complete-desc">
            You mapped global endemic mycoses (including <strong>Thailand limestone bat caves</strong> for <em>Histoplasma capsulatum</em>), ordered systemic pathogenesis, paired all 25°C ⇄ 37°C dimorphic forms, and solved every clinical case!
          </p>
          ${
            this.showThai
              ? `<p class="r5-th-line r5-complete-th">🇹🇭 ยอดเยี่ยม! คุณผ่านครบทั้ง 4 ด่านของ Systemic Mycoses Lab และได้รับตัวอักษรรหัสลับสำหรับเรือหนีภัยแล้ว</p>`
              : ''
          }
          <div class="r5-reward-tile-wrap">
            <div class="r5-reward-label">ESCAPE BOAT LETTER CLUE AWARDED</div>
            <div class="r5-reward-letter">U</div>
            <div class="r5-reward-note">
              ${
                this.letterAlreadyEarned
                  ? 'Letter "U" is recorded in your Treehouse Letter Badges &amp; Field Journal (J)!'
                  : 'Added to your unordered Treehouse Letter Badges in the HUD &amp; Journal (J)!'
              }
            </div>
          </div>
          <div class="r5-complete-actions">
            <button type="button" class="r5-next-btn r5-return-btn" id="r5-return-treehouse">RETURN TO TREEHOUSE</button>
            <button type="button" class="r5-ctrl-btn" id="r5-review-stages">Review Stages</button>
          </div>
        </div>
      </section>
    `;
  }

  private bindEvents(): void {
    if (!this.overlayEl) return;

    // Top bar controls
    this.overlayEl.querySelector('#r5-exit')?.addEventListener('click', () => this.cb.onClose());
    this.overlayEl.querySelector('#r5-toggle-th')?.addEventListener('click', () => {
      this.showThai = !this.showThai;
      this.cb.onPlaySfx('drop');
      this.render();
    });
    this.overlayEl.querySelector('#r5-toggle-sound')?.addEventListener('click', () => {
      this.isMuted = this.cb.onToggleMute();
      this.render();
    });

    this.overlayEl.querySelectorAll<HTMLElement>('[data-stage]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const s = Number(btn.dataset.stage) as 1 | 2 | 3 | 4;
        this.stage = s;
        this.cb.onPlaySfx('drop');
        this.render();
      });
    });

    // Stage transition buttons
    this.overlayEl.querySelector('#r5-goto-stage2')?.addEventListener('click', () => {
      this.stage = 2;
      this.cb.onPlaySfx('chime');
      this.render();
    });
    this.overlayEl.querySelector('#r5-goto-stage3')?.addEventListener('click', () => {
      this.stage = 3;
      this.cb.onPlaySfx('chime');
      this.render();
    });
    this.overlayEl.querySelector('#r5-goto-stage4')?.addEventListener('click', () => {
      this.stage = 4;
      this.cb.onPlaySfx('chime');
      this.render();
    });

    // Stage 1: Endemic Map drag-and-drop + click-to-select/place
    if (this.stage === 1) {
      this.overlayEl.querySelectorAll<HTMLElement>('[data-map-badge]').forEach((el) => {
        const id = el.dataset.mapBadge as SystemicPathogenId;
        el.addEventListener('click', () => {
          if (this.mapPlaced[id]) return;
          this.selectedMapBadge = this.selectedMapBadge === id ? null : id;
          this.mapFeedback = '';
          this.cb.onPlaySfx('drop');
          this.render();
        });
        el.addEventListener('dragstart', (e) => {
          if (this.mapPlaced[id]) return;
          this.selectedMapBadge = id;
          e.dataTransfer?.setData('text/plain', id);
        });
      });

      const handleMapPlace = (targetRegion: SystemicPathogenId, draggedId?: string) => {
        const chosen = (draggedId || this.selectedMapBadge) as SystemicPathogenId | null;
        if (!chosen || this.mapPlaced[targetRegion]) return;
        if (chosen === targetRegion) {
          this.mapPlaced[targetRegion] = true;
          this.selectedMapBadge = null;
          this.lastMapNote = targetRegion;
          this.mapFeedback = `✓ Correct! ${PATHOGEN_BY_ID[targetRegion].scientificName} locked onto its endemic region.`;
          this.mapFeedbackKind = 'ok';
          this.cb.onPlaySfx('chime', 1.08);
        } else {
          this.mapFeedback = `Not quite — check the geography for ${PATHOGEN_BY_ID[chosen].scientificName} and try another hotspot!`;
          this.mapFeedbackKind = 'err';
          this.cb.onPlaySfx('wrong_choice');
        }
        this.render();
      };

      this.overlayEl.querySelectorAll<HTMLElement>('[data-map-drop], [data-region]').forEach((zone) => {
        const regionId = (zone.dataset.mapDrop || zone.dataset.region) as SystemicPathogenId;
        zone.addEventListener('click', () => handleMapPlace(regionId));
        zone.addEventListener('dragover', (e) => {
          e.preventDefault();
          zone.classList.add('dragover');
        });
        zone.addEventListener('dragleave', () => zone.classList.remove('dragover'));
        zone.addEventListener('drop', (e) => {
          e.preventDefault();
          zone.classList.remove('dragover');
          const id = e.dataTransfer?.getData('text/plain') || undefined;
          handleMapPlace(regionId, id);
        });
      });
    }

    // Stage 2: Pathogenesis order drag-and-drop + click-to-select/place
    if (this.stage === 2) {
      this.overlayEl.querySelectorAll<HTMLElement>('[data-path-card]').forEach((el) => {
        const stepNum = Number(el.dataset.pathCard);
        el.addEventListener('click', () => {
          this.selectedPathCard = this.selectedPathCard === stepNum ? null : stepNum;
          this.pathFeedback = '';
          this.cb.onPlaySfx('drop');
          this.render();
        });
        el.addEventListener('dragstart', (e) => {
          this.selectedPathCard = stepNum;
          e.dataTransfer?.setData('text/plain', String(stepNum));
        });
      });

      const handlePathDrop = (slotNum: number, draggedStep?: string) => {
        const chosen = draggedStep ? Number(draggedStep) : this.selectedPathCard;
        if (!chosen || this.pathPlaced[slotNum] === slotNum) return;
        if (chosen === slotNum) {
          this.pathPlaced[slotNum] = chosen;
          this.selectedPathCard = null;
          this.pathFeedback = `✓ Step ${slotNum} locked: ${PATHOGENESIS_STEPS[slotNum - 1].titleEn}!`;
          this.pathFeedbackKind = 'ok';
          this.cb.onPlaySfx('chime', 1.0 + slotNum * 0.05);
        } else {
          this.pathFeedback = `Not quite — think about what happens at Step ${slotNum} in the infection timeline.`;
          this.pathFeedbackKind = 'err';
          this.cb.onPlaySfx('wrong_choice');
        }
        this.render();
      };

      this.overlayEl.querySelectorAll<HTMLElement>('[data-path-slot]').forEach((slot) => {
        const slotNum = Number(slot.dataset.pathSlot);
        slot.addEventListener('click', () => handlePathDrop(slotNum));
        slot.addEventListener('dragover', (e) => {
          e.preventDefault();
          slot.classList.add('dragover');
        });
        slot.addEventListener('dragleave', () => slot.classList.remove('dragover'));
        slot.addEventListener('drop', (e) => {
          e.preventDefault();
          slot.classList.remove('dragover');
          const id = e.dataTransfer?.getData('text/plain') || undefined;
          handlePathDrop(slotNum, id);
        });
      });
    }

    // Stage 3: Dimorphism pairing drag-and-drop + click-to-select/place
    if (this.stage === 3) {
      this.overlayEl.querySelectorAll<HTMLElement>('[data-host-card]').forEach((el) => {
        const hostId = el.dataset.hostCard as SystemicPathogenId;
        el.addEventListener('click', () => {
          if (this.dimorphPaired[hostId]) return;
          this.selectedHostCard = this.selectedHostCard === hostId ? null : hostId;
          this.dimorphFeedback = '';
          this.cb.onPlaySfx('drop');
          this.render();
        });
        el.addEventListener('dragstart', (e) => {
          if (this.dimorphPaired[hostId]) return;
          this.selectedHostCard = hostId;
          e.dataTransfer?.setData('text/plain', hostId);
        });
      });

      const handleDimorphPair = (moldId: SystemicPathogenId, draggedHost?: string) => {
        const chosen = (draggedHost || this.selectedHostCard) as SystemicPathogenId | null;
        if (!chosen || this.dimorphPaired[moldId]) return;
        if (chosen === moldId) {
          this.dimorphPaired[moldId] = true;
          this.selectedHostCard = null;
          this.dimorphFeedback = `✓ Paired! ${PATHOGEN_BY_ID[moldId].scientificName}: ${PATHOGEN_BY_ID[moldId].moldLabelEn} ⇄ ${PATHOGEN_BY_ID[moldId].hostLabelEn}.`;
          this.dimorphFeedbackKind = 'ok';
          this.cb.onPlaySfx('chime', 1.12);
        } else {
          this.dimorphFeedback = `Mismatch — compare the 37°C morphology carefully with ${PATHOGEN_BY_ID[moldId].scientificName}.`;
          this.dimorphFeedbackKind = 'err';
          this.cb.onPlaySfx('wrong_choice');
        }
        this.render();
      };

      this.overlayEl.querySelectorAll<HTMLElement>('[data-dimorph-target]').forEach((target) => {
        const moldId = target.dataset.dimorphTarget as SystemicPathogenId;
        target.addEventListener('click', () => handleDimorphPair(moldId));
        target.addEventListener('dragover', (e) => {
          e.preventDefault();
          target.classList.add('dragover');
        });
        target.addEventListener('dragleave', () => target.classList.remove('dragover'));
        target.addEventListener('drop', (e) => {
          e.preventDefault();
          target.classList.remove('dragover');
          const id = e.dataTransfer?.getData('text/plain') || undefined;
          handleDimorphPair(moldId, id);
        });
      });
    }

    // Stage 4: Clinical Case Vignettes
    if (this.stage === 4) {
      this.overlayEl.querySelectorAll<HTMLElement>('[data-case-idx]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.activeCaseIndex = Number(btn.dataset.caseIdx);
          this.caseFeedback = '';
          this.cb.onPlaySfx('drop');
          this.render();
        });
      });

      this.overlayEl.querySelector('#r5-toggle-clue')?.addEventListener('click', () => {
        if (this.clueRevealed.has(this.activeCaseIndex)) {
          this.clueRevealed.delete(this.activeCaseIndex);
        } else {
          this.clueRevealed.add(this.activeCaseIndex);
        }
        this.cb.onPlaySfx('drop');
        this.render();
      });

      this.overlayEl.querySelectorAll<HTMLElement>('[data-case-answer]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const picked = btn.dataset.caseAnswer as SystemicPathogenId;
          const v = CLINICAL_VIGNETTES[this.activeCaseIndex];
          if (this.solvedCases.has(this.activeCaseIndex)) return;
          if (picked === v.correctPathogen) {
            this.solvedCases.add(this.activeCaseIndex);
            this.caseFeedback = `✓ Correct! ${PATHOGEN_BY_ID[picked].diseaseName} confirmed.`;
            this.caseFeedbackKind = 'ok';
            this.cb.onPlaySfx('chime', 1.15);
          } else {
            this.caseFeedback = `Not quite — review the geographic exposure and 37°C microscopy finding (or click "Show Clue").`;
            this.caseFeedbackKind = 'err';
            this.cb.onPlaySfx('wrong_choice');
          }
          this.render();
        });
      });

      this.overlayEl.querySelector<HTMLElement>('#r5-next-case')?.addEventListener('click', (e) => {
        const nextIdx = Number((e.currentTarget as HTMLElement).dataset.nextCase);
        this.activeCaseIndex = nextIdx;
        this.caseFeedback = '';
        this.cb.onPlaySfx('drop');
        this.render();
      });

      this.overlayEl.querySelector('#r5-claim-reward')?.addEventListener('click', () => {
        this.triggerFinalCompletion();
        this.render();
      });
    }

    // Complete screen
    if (this.stage === 'complete') {
      this.overlayEl.querySelector('#r5-return-treehouse')?.addEventListener('click', () => {
        this.cb.onClose();
      });
      this.overlayEl.querySelector('#r5-review-stages')?.addEventListener('click', () => {
        this.stage = 1;
        this.cb.onPlaySfx('drop');
        this.render();
      });
    }
  }
}
