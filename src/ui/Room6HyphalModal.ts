import { SfxName } from '../audio/SoundManager';
import {
  HyphalCaseSpec,
  ROOM6_HYPHAL_CASES,
  ROOM6_STATION_B_HEADER,
} from '../data/room6HyphalData';
import {
  HyphalSpecimenId,
  renderHyphalSpecimenSvg,
} from './Room6HyphalIllustrations';
import { Room6Difficulty } from './Room6IndiaInkModal';

export interface Room6HyphalCallbacks {
  onClose(): void;
  onToggleMute(): boolean;
  onPlaySfx(name: SfxName, rate?: number): void;
  onStationBComplete(bonusScore: number): void;
  isStationAComplete(): boolean;
}

interface CaseProgressState {
  activeStep: 1 | 2;
  mobileSubStep: 1 | 2;
  step1ReviewOpen: boolean;

  morphSolved: boolean;
  morphWrongId: string | null;
  morphFeedback: string;
  morphFeedbackKind: 'ok' | 'err' | '';
  morphClueOpen: boolean;

  diagSolved: boolean;
  diagWrongId: string | null;
  diagFeedback: string;
  diagFeedbackKind: 'ok' | 'err' | '';
  diagClueOpen: boolean;
}

function makeFreshCaseState(): CaseProgressState {
  return {
    activeStep: 1,
    mobileSubStep: 1,
    step1ReviewOpen: false,
    morphSolved: false,
    morphWrongId: null,
    morphFeedback: '',
    morphFeedbackKind: '',
    morphClueOpen: false,
    diagSolved: false,
    diagWrongId: null,
    diagFeedback: '',
    diagFeedbackKind: '',
    diagClueOpen: false,
  };
}

export class Room6HyphalModal {
  private cb: Room6HyphalCallbacks;
  private mountRoot: HTMLElement | null = null;
  private overlayEl: HTMLElement | null = null;

  private activeCaseIndex = 0;
  private showingComplete = false;
  private difficulty: Room6Difficulty = 'beginner';
  private showThai = false;
  private isMuted = false;
  private completionNotified = false;
  private zoomedSpecimenId: HyphalSpecimenId | null = null;
  private zoomedImageTitle = '';
  private mobileCaseOpen = false;

  private progress: Record<'case1' | 'case2', CaseProgressState> = {
    case1: makeFreshCaseState(),
    case2: makeFreshCaseState(),
  };

  constructor(cb: Room6HyphalCallbacks) {
    this.cb = cb;
  }

  private isMobileViewport(): boolean {
    return typeof window !== 'undefined' && window.innerWidth < 768;
  }

  public isCompleted(): boolean {
    return this.progress.case1.diagSolved && this.progress.case2.diagSolved;
  }

  public resetProgress(): void {
    this.activeCaseIndex = 0;
    this.showingComplete = false;
    this.completionNotified = false;
    this.zoomedSpecimenId = null;
    this.zoomedImageTitle = '';
    this.mobileCaseOpen = this.isMobileViewport();
    this.progress = {
      case1: makeFreshCaseState(),
      case2: makeFreshCaseState(),
    };
  }

  public open(mountRoot: HTMLElement, isMuted: boolean): void {
    this.mountRoot = mountRoot;
    this.isMuted = isMuted;
    if (this.isCompleted()) {
      this.showingComplete = true;
      this.mobileCaseOpen = false;
    } else {
      this.mobileCaseOpen = this.isMobileViewport();
    }
    this.render();
  }

  public close(): void {
    this.zoomedSpecimenId = null;
    if (this.overlayEl && this.overlayEl.parentElement) {
      this.overlayEl.parentElement.removeChild(this.overlayEl);
    }
    this.overlayEl = null;
    this.mountRoot = null;
  }

  public handleKeyDown(e: KeyboardEvent): void {
    if (e.code === 'Escape') {
      e.preventDefault();
      if (this.zoomedSpecimenId) {
        this.zoomedSpecimenId = null;
        this.render();
      } else {
        this.cb.onClose();
      }
    }
  }

  public completeAllForTest(): void {
    for (const id of ['case1', 'case2'] as const) {
      this.progress[id].activeStep = 2;
      this.progress[id].step1ReviewOpen = false;
      this.progress[id].morphSolved = true;
      this.progress[id].diagSolved = true;
    }
    this.showingComplete = true;
    this.mobileCaseOpen = false;
    if (!this.completionNotified) {
      this.completionNotified = true;
      this.cb.onStationBComplete(300);
    }
    if (this.mountRoot) {
      this.render();
    }
  }

  private render(): void {
    if (!this.mountRoot) return;
    if (this.overlayEl && this.overlayEl.parentElement) {
      this.overlayEl.parentElement.removeChild(this.overlayEl);
    }

    const backdrop = document.createElement('div');
    backdrop.className = 'r6a-backdrop r6b-backdrop';

    const c1Done = this.progress.case1.diagSolved;
    const c2Done = this.progress.case2.diagSolved;
    const allDone = c1Done && c2Done;
    const activeCase = ROOM6_HYPHAL_CASES[this.activeCaseIndex];
    const activeCaseState = this.progress[activeCase.id];

    backdrop.innerHTML = `
      <div
        class="r6a-panel r6b-panel"
        role="dialog"
        aria-modal="true"
        aria-label="${ROOM6_STATION_B_HEADER.modalTitle}"
        data-mobile-case="${!this.showingComplete && this.mobileCaseOpen ? 'open' : 'closed'}"
        data-mobile-complete="${this.showingComplete ? 'true' : 'false'}"
        data-mobile-step="${activeCaseState.activeStep}"
        data-mobile-substep="${activeCaseState.mobileSubStep}"
        data-mobile-morph-solved="${activeCaseState.morphSolved ? 'true' : 'false'}"
        data-mobile-diag-solved="${activeCaseState.diagSolved ? 'true' : 'false'}"
      >
        <header class="r6a-header r6b-header">
          <div class="r6a-header-left">
            <span class="r6a-room-pill">${ROOM6_STATION_B_HEADER.roomBadge}</span>
            <h1 class="r6a-title">${ROOM6_STATION_B_HEADER.modalTitle}</h1>
          </div>
          <div class="r6a-header-controls">
            <div class="r6a-mode-switch" role="group" aria-label="Difficulty mode">
              <button type="button" class="r6a-mode-btn ${this.difficulty === 'beginner' ? 'active' : ''}" data-diff="beginner">BEGINNER</button>
              <button type="button" class="r6a-mode-btn ${this.difficulty === 'expert' ? 'active' : ''}" data-diff="expert">EXPERT</button>
            </div>
            <button type="button" class="r6a-util-btn r6a-th-btn ${this.showThai ? 'active' : ''}" data-action="toggle-th">TH Hint / ไทย</button>
            <button type="button" class="r6a-util-btn" data-action="toggle-sound">
              <span class="r6a-step-text-desktop">${this.isMuted ? 'SOUND OFF' : 'SOUND ON'}</span>
              <span class="r6a-step-text-mobile">${this.isMuted ? 'SFX OFF' : 'SFX ON'}</span>
            </button>
            <button type="button" class="r6a-close-btn" data-action="close">
              <span class="r6a-step-text-desktop">EXIT (ESC)</span>
              <span class="r6a-step-text-mobile">EXIT</span>
            </button>
          </div>
        </header>

        <nav class="r6a-stepper r6b-stepper" aria-label="Hyphal morphology cases">
          ${ROOM6_HYPHAL_CASES.map((cs, idx) => {
            const done = this.progress[cs.id].diagSolved;
            const active = !this.showingComplete && !this.mobileCaseOpen && this.activeCaseIndex === idx;
            return `
              <button type="button" class="r6a-step-tab ${active ? 'active' : ''} ${done ? 'done' : ''}" data-case-tab="${idx}">
                <span class="r6a-step-dot">${done ? '✓' : idx + 1}</span>
                <span class="r6a-step-text-desktop">${cs.tabTitle}</span>
                <span class="r6a-step-text-mobile">Case ${idx + 1}</span>
              </button>
            `;
          }).join('')}
          ${
            allDone
              ? `<button type="button" class="r6a-step-tab r6b-summary-tab ${this.showingComplete ? 'active' : ''} done" data-action="show-summary">
                   <span class="r6a-step-dot">★</span>
                   <span class="r6a-step-text-desktop">STATION B SUMMARY</span>
                   <span class="r6a-step-text-mobile">Summary</span>
                 </button>`
              : ''
          }
          ${
            !this.showingComplete
              ? `<button type="button" class="r6a-step-tab r6a-mobile-case-pill ${this.mobileCaseOpen ? 'active' : ''}" data-action="toggle-mobile-case" aria-pressed="${this.mobileCaseOpen ? 'true' : 'false'}">
                   <span>Case &amp; Info</span>
                 </button>`
              : ''
          }
        </nav>

        ${
          this.showingComplete
            ? `<main class="r6a-body r6b-body">${this.renderCompleteView()}</main>`
            : this.renderCaseSection(ROOM6_HYPHAL_CASES[this.activeCaseIndex])
        }

        ${
          this.zoomedSpecimenId
            ? `
              <div class="r6b-zoom-backdrop" data-action="close-zoom">
                <div class="r6b-zoom-card" role="dialog" aria-label="Magnified microscopy illustration">
                  <div class="r6b-zoom-top">
                    <span class="r6b-zoom-title">${this.zoomedImageTitle}</span>
                    <button type="button" class="r6a-close-btn" data-action="close-zoom">CLOSE</button>
                  </div>
                  <div class="r6b-zoom-stage" aria-label="${this.zoomedImageTitle}">
                    ${renderHyphalSpecimenSvg(this.zoomedSpecimenId, 'zoom')}
                  </div>
                </div>
              </div>
            `
            : ''
        }
      </div>
    `;

    this.mountRoot.appendChild(backdrop);
    this.overlayEl = backdrop;
    this.bindEvents(backdrop);
  }

  private renderCaseSection(cs: HyphalCaseSpec): string {
    const st = this.progress[cs.id];
    const isMultiPanel = cs.panels.length > 1;
    const otherIdx = this.activeCaseIndex === 0 ? 1 : 0;
    const otherCase = ROOM6_HYPHAL_CASES[otherIdx];
    const otherDone = this.progress[otherCase.id].diagSolved;
    const allDone = this.isCompleted();

    return `
      <section class="r6a-vignette-bar r6b-vignette-bar">
        <div class="r6a-vignette-badge">${cs.vignetteTitle} • ${cs.specimenBadge}</div>
        <p class="r6a-vignette-text">${cs.vignetteEn}</p>
        ${this.showThai ? `<p class="r6a-th-text" lang="th">${cs.vignetteTh}</p>` : ''}
        <div class="r6a-mobile-vignette-cta">
          <button type="button" class="r6a-primary-btn" data-action="close-mobile-case">Next: Inspect Specimen →</button>
        </div>
      </section>

      <main class="r6a-body r6b-body">
        <div class="r6b-workspace">
          <!-- LEFT COLUMN: Custom 2D Pastel Scientific Illustrations -->
          <div class="r6a-card r6b-visual-card">
            <div class="r6a-card-toprow">
              <h2 class="r6a-section-head">MICROSCOPY SPECIMEN VIEW</h2>
              <span class="r6a-counter-pill ${st.morphSolved ? 'done' : ''}">
                ${st.morphSolved ? '✓ Key Features Identified' : 'Click image to magnify'}
              </span>
            </div>

            <div class="r6b-panels-grid ${isMultiPanel ? 'two-panels' : 'one-panel'}">
              ${cs.panels
                .map(
                  (panel) => `
                  <figure class="r6b-panel-figure">
                    <div class="r6b-panel-bar">
                      <span class="r6b-panel-badge">${panel.badge}</span>
                      <button
                        type="button"
                        class="r6b-zoom-btn"
                        data-zoom-specimen="${panel.specimenId}"
                        data-zoom-title="${panel.badge} — ${panel.captionEn}"
                      >
                        🔍 Magnify
                      </button>
                    </div>
                    <div
                      class="r6b-img-frame"
                      data-zoom-specimen="${panel.specimenId}"
                      data-zoom-title="${panel.badge} — ${panel.captionEn}"
                      role="button"
                      tabindex="0"
                      aria-label="Magnify ${panel.badge}"
                    >
                      ${renderHyphalSpecimenSvg(panel.specimenId, 'panel')}
                      <div class="r6b-scope-ring-overlay" aria-hidden="true"></div>
                    </div>
                    <figcaption class="r6b-panel-caption">
                      <span>${panel.captionEn}</span>
                      ${this.showThai ? `<span class="r6b-caption-th" lang="th">${panel.captionTh}</span>` : ''}
                    </figcaption>
                    ${
                      st.morphSolved
                        ? `
                          <div class="r6b-callout-chips">
                            ${panel.revealedCalloutsEn
                              .map((txt, idx) => {
                                const th = panel.revealedCalloutsTh[idx];
                                return `<span class="r6b-callout-chip">✓ ${txt}${this.showThai && th ? ` <small lang="th">(${th})</small>` : ''}</span>`;
                              })
                              .join('')}
                          </div>
                        `
                        : ''
                    }
                  </figure>
                `
                )
                .join('')}
            </div>
          </div>

          <!-- RIGHT COLUMN: Separated Step 1 (Morphology) -> Step 2 (Clinical Diagnosis) -->
          <div class="r6b-questions-col">
            <!-- Mobile-only slim thumbnail strip (Sub-step 2) -->
            <div class="r6b-mobile-thumb-strip ${isMultiPanel ? 'two-thumbs' : 'one-thumb'}">
              ${cs.panels
                .map(
                  (panel) => `
                    <button
                      type="button"
                      class="r6b-mobile-thumb-btn"
                      data-zoom-specimen="${panel.specimenId}"
                      data-zoom-title="${panel.badge} — ${panel.captionEn}"
                      aria-label="Magnify ${panel.badge}"
                    >
                      <span class="r6b-mobile-thumb-img">
                        ${renderHyphalSpecimenSvg(panel.specimenId, 'panel')}
                      </span>
                      <span class="r6b-mobile-thumb-meta">
                        <span class="r6b-mobile-thumb-badge">${panel.badge.split('•')[0].trim()}</span>
                        <span class="r6b-mobile-thumb-zoom">🔍 Magnify</span>
                      </span>
                    </button>
                  `
                )
                .join('')}
            </div>

            ${
              st.activeStep === 1
                ? `
                  <!-- Step 1: Microscopic Feature Identification (shown alone first) -->
                  <div class="r6a-card r6b-step-card ${st.morphSolved ? 'solved' : ''}">
                    <div class="r6a-card-toprow">
                      <h2 class="r6a-section-head">${cs.morphologyQuestion.heading}</h2>
                      ${
                        st.morphSolved
                          ? '<span class="r6a-counter-pill done">✓ Verified</span>'
                          : '<span class="r6a-counter-pill">Step 1 of 2</span>'
                      }
                    </div>
                    <p class="r6a-question-prompt">${cs.morphologyQuestion.promptEn}</p>
                    ${this.showThai ? `<p class="r6a-th-text" lang="th">${cs.morphologyQuestion.promptTh}</p>` : ''}

                    ${
                      this.difficulty === 'beginner' && !st.morphSolved
                        ? `
                          <div class="r6a-clue-zone">
                            <button type="button" class="r6a-clue-btn" data-action="toggle-morph-clue">
                              ${st.morphClueOpen ? 'Hide Clue' : 'Show Clue'}
                            </button>
                            ${
                              st.morphClueOpen
                                ? `<div class="r6a-clue-box">
                                     <p>${cs.morphologyQuestion.beginnerClueEn}</p>
                                     ${this.showThai ? `<p class="r6a-th-text" lang="th">${cs.morphologyQuestion.beginnerClueTh}</p>` : ''}
                                   </div>`
                                : ''
                            }
                          </div>
                        `
                        : ''
                    }

                    <div class="r6a-choices">
                      ${cs.morphologyQuestion.choices
                        .filter((ch) => !st.morphSolved || ch.isCorrect)
                        .map((ch) => {
                          const isCorrectShown = st.morphSolved && ch.isCorrect;
                          const isWrongShown = st.morphWrongId === ch.id;
                          return `
                            <button
                              type="button"
                              class="r6a-choice-btn ${isCorrectShown ? 'correct' : ''} ${isWrongShown ? 'wrong' : ''}"
                              data-morph-choice="${ch.id}"
                              ${st.morphSolved ? 'disabled' : ''}
                            >
                              <span class="r6a-choice-label">${ch.label}</span>
                              ${isCorrectShown ? '<span class="r6a-choice-tag">✓ CORRECT</span>' : ''}
                            </button>
                          `;
                        })
                        .join('')}
                    </div>

                    ${
                      st.morphSolved
                        ? `
                          <div class="r6a-feedback ok">
                            <div>${cs.morphologyQuestion.correctExplainEn}</div>
                            ${this.showThai ? `<div class="r6a-th-text" lang="th">${cs.morphologyQuestion.correctExplainTh}</div>` : ''}
                          </div>
                          <div class="r6a-action-row r6b-step-advance-row">
                            <button type="button" class="r6a-next-btn r6b-continue-step2-btn" data-action="goto-step-2">
                              CONTINUE TO STEP 2 →
                            </button>
                          </div>
                        `
                        : st.morphFeedback
                          ? `<div class="r6a-feedback ${st.morphFeedbackKind}">${st.morphFeedback}</div>`
                          : ''
                    }
                  </div>
                `
                : `
                  <!-- Compact Step 1 Complete Badge / Optional Glance-Back Toggle -->
                  <div class="r6b-step1-recap ${st.step1ReviewOpen ? 'open' : ''}">
                    <button
                      type="button"
                      class="r6b-step1-toggle"
                      data-action="toggle-step1-review"
                      aria-expanded="${st.step1ReviewOpen ? 'true' : 'false'}"
                    >
                      <span class="r6b-step1-badge">✓ Step 1 Complete</span>
                      <span class="r6b-step1-toggle-hint">${st.step1ReviewOpen ? 'Hide Step 1 ▴' : 'View Step 1 ▾'}</span>
                    </button>
                    ${
                      st.step1ReviewOpen
                        ? (() => {
                            const correctChoice = cs.morphologyQuestion.choices.find((c) => c.isCorrect);
                            return `
                              <div class="r6b-step1-review-body">
                                <div class="r6b-step1-review-label">${cs.morphologyQuestion.heading}</div>
                                ${correctChoice ? `<div class="r6b-step1-review-answer">✓ ${correctChoice.label}</div>` : ''}
                                <p class="r6b-step1-review-note">${cs.morphologyQuestion.correctExplainEn}</p>
                                ${this.showThai ? `<p class="r6a-th-text" lang="th">${cs.morphologyQuestion.correctExplainTh}</p>` : ''}
                              </div>
                            `;
                          })()
                        : ''
                    }
                  </div>

                  <!-- Step 2: Clinical Diagnosis -->
                  <div class="r6a-card r6b-step-card ${st.diagSolved ? 'solved' : ''}">
                    <div class="r6a-card-toprow">
                      <h2 class="r6a-section-head">${cs.diagnosisQuestion.heading}</h2>
                      ${
                        st.diagSolved
                          ? '<span class="r6a-counter-pill done">✓ Diagnosed</span>'
                          : '<span class="r6a-counter-pill">Step 2 of 2</span>'
                      }
                    </div>
                    <p class="r6a-question-prompt">${cs.diagnosisQuestion.promptEn}</p>
                    ${this.showThai ? `<p class="r6a-th-text" lang="th">${cs.diagnosisQuestion.promptTh}</p>` : ''}

                    ${
                      this.difficulty === 'beginner' && !st.diagSolved
                        ? `
                          <div class="r6a-clue-zone">
                            <button type="button" class="r6a-clue-btn" data-action="toggle-diag-clue">
                              ${st.diagClueOpen ? 'Hide Clue' : 'Show Clue'}
                            </button>
                            ${
                              st.diagClueOpen
                                ? `<div class="r6a-clue-box">
                                     <p>${cs.diagnosisQuestion.beginnerClueEn}</p>
                                     ${this.showThai ? `<p class="r6a-th-text" lang="th">${cs.diagnosisQuestion.beginnerClueTh}</p>` : ''}
                                   </div>`
                                : ''
                            }
                          </div>
                        `
                        : ''
                    }

                    <div class="r6a-choices r6a-choices-grid">
                      ${cs.diagnosisQuestion.choices
                        .map((ch) => {
                          const isCorrectShown = st.diagSolved && ch.isCorrect;
                          const isWrongShown = st.diagWrongId === ch.id;
                          return `
                            <button
                              type="button"
                              class="r6a-choice-btn ${isCorrectShown ? 'correct' : ''} ${isWrongShown ? 'wrong' : ''}"
                              data-diag-choice="${ch.id}"
                              ${st.diagSolved ? 'disabled' : ''}
                            >
                              <span class="r6a-choice-label ${ch.italic ? 'italic' : ''}">${ch.label}</span>
                              ${isCorrectShown ? '<span class="r6a-choice-tag">✓ CONFIRMED</span>' : ''}
                            </button>
                          `;
                        })
                        .join('')}
                    </div>

                    ${
                      st.diagFeedback && !st.diagSolved
                        ? `<div class="r6a-feedback ${st.diagFeedbackKind}">${st.diagFeedback}</div>`
                        : ''
                    }

                    ${
                      st.diagSolved
                        ? `
                          <div class="r6a-solved-banner">
                            <h3 class="r6a-solved-title">${cs.diagnosisQuestion.solvedTitle}</h3>
                            <p class="r6a-copy">${cs.diagnosisQuestion.solvedBodyEn}</p>
                            ${this.showThai ? `<p class="r6a-th-text" lang="th">${cs.diagnosisQuestion.solvedBodyTh}</p>` : ''}
                            <div class="r6a-action-row">
                              ${
                                !otherDone
                                  ? `<button type="button" class="r6a-next-btn" data-case-tab="${otherIdx}">PROCEED TO ${otherCase.tabTitle} →</button>`
                                  : allDone
                                    ? `<button type="button" class="r6a-primary-btn" data-action="show-summary">VIEW COMPLETION &amp; REWARD →</button>`
                                    : ''
                              }
                            </div>
                          </div>
                        `
                        : ''
                    }
                  </div>
                `
            }
          </div>
        </div>
      </main>

      ${(() => {
        const isSubStep1 = st.mobileSubStep === 1;
        let nextDisabled = false;
        let nextLabel = 'Next →';
        if (!isSubStep1) {
          if (st.activeStep === 1 && st.morphSolved) {
            nextLabel = 'Step 2 →';
          } else if (st.activeStep === 2 && st.diagSolved) {
            nextLabel = !otherDone ? `Case ${otherIdx + 1} →` : 'Summary →';
          } else {
            nextDisabled = true;
          }
        }
        const statusText = isSubStep1
          ? '1 / 2 • SPECIMEN'
          : st.activeStep === 1
            ? '2 / 2 • FEATURES'
            : '2 / 2 • DIAGNOSIS';
        return `
          <div class="r6b-mobile-pager" role="navigation" aria-label="Case sub-step navigation">
            <button
              type="button"
              class="r6b-pager-btn r6b-pager-prev"
              data-action="mobile-substep-prev"
              ${isSubStep1 ? 'disabled' : ''}
            >
              ← Prev
            </button>
            <span class="r6b-pager-status">${statusText}</span>
            <button
              type="button"
              class="r6b-pager-btn r6b-pager-next"
              data-action="mobile-substep-next"
              ${nextDisabled ? 'disabled' : ''}
            >
              ${nextLabel}
            </button>
          </div>
        `;
      })()}
    `;
  }

  private renderSummaryCaseCards(): string {
    return `
      <div class="r6b-summary-cases-grid">
        <div class="r6b-summary-case-card">
          <div class="r6b-summary-case-badge">✓ CASE 1 • PULMONARY</div>
          <div class="r6b-summary-case-title"><em>Aspergillus</em> spp.</div>
          <p class="r6b-summary-case-note">Uniform septate hyphae (~45° forks) &amp; radiating conidial heads.</p>
        </div>
        <div class="r6b-summary-case-card">
          <div class="r6b-summary-case-badge">✓ CASE 2 • ORAL MUCOSA</div>
          <div class="r6b-summary-case-title"><em>Mucorales</em></div>
          <p class="r6b-summary-case-note">Broad ribbon-like non-septate hyphae with ~90° right-angle branches.</p>
        </div>
      </div>
    `;
  }

  private renderCompleteView(): string {
    const bothComplete = this.cb.isStationAComplete() && this.isCompleted();

    if (bothComplete) {
      return `
        <section class="r6b-complete-wrap">
          <div class="r6b-complete-card r6b-mastered-card">
            <div class="r6b-complete-ribbon">ROOM 6: OPPORTUNISTIC MYCOSES SANCTUARY COMPLETE!</div>
            <h2 class="r6b-complete-heading">BOTH STATIONS MASTERED</h2>
            <p class="r6a-copy r6b-complete-copy">
              You conquered <strong>Station A (India Ink CSF Lab)</strong> and <strong>Station B (Hyphal Morphology Cases: Invasive Aspergillosis &amp; Mucormycosis)</strong> — differentiating narrow-based encapsulated yeasts, uniform 45° septate hyphae with radiating conidial heads, and broad ~90° ribbon-like non-septate hyphae!
            </p>
            ${
              this.showThai
                ? `<p class="r6a-th-text" lang="th">ยอดเยี่ยม! คุณผ่านครบทั้ง Station A (India Ink CSF Lab) และ Station B (Hyphal Morphology Cases: Aspergillosis &amp; Mucormycosis) และปลดล็อกรหัสตัวอักษรเรือหลบหนีประจำห้อง 6 แล้ว</p>`
                : ''
            }
            ${this.renderSummaryCaseCards()}
            <div class="r6b-reward-box">
              <div class="r6b-reward-label">ESCAPE BOAT LETTER CLUE AWARDED</div>
              <div class="r6b-reward-letter">F</div>
              <div class="r6b-reward-note">
                Letter <strong>"F"</strong> has been added to your unordered Treehouse Letter Badges in the HUD &amp; Field Journal (J)!
              </div>
            </div>
            <div class="r6a-action-row r6b-complete-actions">
              <button type="button" class="r6a-primary-btn" data-action="close">RETURN TO TREEHOUSE</button>
              <button type="button" class="r6a-util-btn" data-case-tab="0">Review Cases</button>
            </div>
          </div>
        </section>
      `;
    }

    // Station B complete, but Station A not yet done — NO Letter "F" spoiler!
    return `
      <section class="r6b-complete-wrap">
        <div class="r6b-complete-card">
          <div class="r6b-complete-ribbon">STATION B COMPLETE (2 / 2 CASES SOLVED)</div>
          <h2 class="r6b-complete-heading">HYPHAL MORPHOLOGY CASES VERIFIED</h2>
          <p class="r6a-copy r6b-complete-copy">
            Great work differentiating <strong><em>Aspergillus</em> spp.</strong> (uniform septate hyphae with acute 45° branching &amp; radiating conidial heads) from <strong><em>Mucorales</em></strong> (broad, ribbon-like non-septate hyphae with ~90° right-angle branching)!
          </p>
          ${
            this.showThai
              ? `<p class="r6a-th-text" lang="th">ยอดเยี่ยม! คุณวินิจฉัยครบทั้ง 2 เคสของ Station B แล้ว</p>`
              : ''
          }
          ${this.renderSummaryCaseCards()}
          <div class="r6a-next-station-box">
            <span class="r6a-next-station-tag">NEXT STEP IN ROOM 6</span>
            <p class="r6a-next-station-text">
              Station B complete! Walk across Room 6 to the opposite workbench (<strong>Station A: India Ink CSF Lab</strong>) to complete the remaining opportunistic mycoses station and unlock the Escape Boat letter clue.
            </p>
            ${
              this.showThai
                ? `<p class="r6a-th-text" lang="th">ผ่านสถานี B แล้ว! เดินข้ามห้อง 6 ไปยังโต๊ะกล้องจุลทรรศน์ฝั่งตรงข้าม (Station A: India Ink CSF Lab) เพื่อทำสถานีที่เหลือให้ครบและปลดล็อกรหัสตัวอักษรเรือหลบหนี</p>`
                : ''
            }
          </div>
          <div class="r6a-action-row r6b-complete-actions">
            <button type="button" class="r6a-primary-btn" data-action="close">RETURN TO ROOM 6</button>
            <button type="button" class="r6a-util-btn" data-case-tab="0">Review Cases</button>
          </div>
        </div>
      </section>
    `;
  }

  private bindEvents(backdrop: HTMLElement): void {
    backdrop.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const target = e.target as HTMLElement | null;
      const zoomFrame = target?.closest<HTMLElement>('.r6b-img-frame[data-zoom-specimen]');
      if (!zoomFrame) return;
      e.preventDefault();
      this.zoomedSpecimenId = (zoomFrame.dataset.zoomSpecimen as HyphalSpecimenId) || null;
      this.zoomedImageTitle = zoomFrame.dataset.zoomTitle || 'Microscopy Specimen';
      this.cb.onPlaySfx('lens');
      this.render();
    });

    backdrop.addEventListener('click', (e) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;

      // Zoom trigger
      const zoomTrigger = target.closest<HTMLElement>('[data-zoom-specimen]');
      if (zoomTrigger) {
        this.zoomedSpecimenId = (zoomTrigger.dataset.zoomSpecimen as HyphalSpecimenId) || null;
        this.zoomedImageTitle = zoomTrigger.dataset.zoomTitle || 'Microscopy Specimen';
        this.cb.onPlaySfx('lens');
        this.render();
        return;
      }

      // Difficulty toggle
      const diffBtn = target.closest<HTMLButtonElement>('[data-diff]');
      if (diffBtn) {
        const nextDiff = diffBtn.dataset.diff as Room6Difficulty;
        if (nextDiff !== this.difficulty) {
          this.difficulty = nextDiff;
          if (this.difficulty === 'expert') {
            for (const id of ['case1', 'case2'] as const) {
              this.progress[id].morphClueOpen = false;
              this.progress[id].diagClueOpen = false;
            }
          }
          this.cb.onPlaySfx('chime', 1.15);
          this.render();
        }
        return;
      }

      // Case tab switch
      const tabBtn = target.closest<HTMLButtonElement>('[data-case-tab]');
      if (tabBtn) {
        const idx = Number(tabBtn.dataset.caseTab);
        if (!Number.isNaN(idx) && idx >= 0 && idx < ROOM6_HYPHAL_CASES.length) {
          const isSwitchingToCase2 = idx === 1 && (this.showingComplete || this.activeCaseIndex !== 1);
          this.activeCaseIndex = idx;
          this.showingComplete = false;
          this.mobileCaseOpen = isSwitchingToCase2 ? this.isMobileViewport() : false;
          const nextCase = ROOM6_HYPHAL_CASES[idx];
          this.progress[nextCase.id].mobileSubStep = 1;
          this.cb.onPlaySfx('chime', 1.02);
          this.render();
        }
        return;
      }

      // Actions
      const actionEl = target.closest<HTMLElement>('[data-action]');
      if (actionEl) {
        const action = actionEl.dataset.action;
        if (action === 'close') {
          this.cb.onClose();
        } else if (action === 'close-zoom') {
          // Only close zoom if clicking backdrop or close button (not the card itself)
          if (actionEl.classList.contains('r6b-zoom-backdrop') && target !== actionEl) {
            return;
          }
          this.zoomedSpecimenId = null;
          this.render();
        } else if (action === 'toggle-th') {
          this.showThai = !this.showThai;
          this.cb.onPlaySfx('chime', 1.12);
          this.render();
        } else if (action === 'toggle-sound') {
          this.isMuted = this.cb.onToggleMute();
          this.render();
        } else if (action === 'toggle-mobile-case') {
          this.mobileCaseOpen = !this.mobileCaseOpen;
          this.cb.onPlaySfx('chime', 1.05);
          this.render();
        } else if (action === 'close-mobile-case') {
          this.mobileCaseOpen = false;
          const cs = ROOM6_HYPHAL_CASES[this.activeCaseIndex];
          this.progress[cs.id].mobileSubStep = 1;
          this.cb.onPlaySfx('chime', 1.08);
          this.render();
        } else if (action === 'mobile-substep-prev') {
          const cs = ROOM6_HYPHAL_CASES[this.activeCaseIndex];
          const st = this.progress[cs.id];
          if (st.mobileSubStep === 2) {
            st.mobileSubStep = 1;
            this.cb.onPlaySfx('chime', 1.02);
            this.render();
          }
        } else if (action === 'mobile-substep-next') {
          const cs = ROOM6_HYPHAL_CASES[this.activeCaseIndex];
          const st = this.progress[cs.id];
          if (st.mobileSubStep === 1) {
            st.mobileSubStep = 2;
            this.cb.onPlaySfx('chime', 1.1);
            this.render();
          } else if (st.activeStep === 1 && st.morphSolved) {
            st.activeStep = 2;
            st.step1ReviewOpen = false;
            this.cb.onPlaySfx('chime', 1.18);
            this.render();
          } else if (st.activeStep === 2 && st.diagSolved) {
            const otherIdx = this.activeCaseIndex === 0 ? 1 : 0;
            const otherCase = ROOM6_HYPHAL_CASES[otherIdx];
            if (!this.progress[otherCase.id].diagSolved) {
              this.activeCaseIndex = otherIdx;
              this.progress[otherCase.id].mobileSubStep = 1;
              this.showingComplete = false;
              this.mobileCaseOpen = otherIdx === 1 ? this.isMobileViewport() : false;
              this.cb.onPlaySfx('chime', 1.15);
              this.render();
            } else if (this.isCompleted()) {
              this.showingComplete = true;
              this.mobileCaseOpen = false;
              this.cb.onPlaySfx('chime', 1.18);
              this.render();
            }
          }
        } else if (action === 'show-summary') {
          this.showingComplete = true;
          this.mobileCaseOpen = false;
          this.cb.onPlaySfx('chime', 1.18);
          this.render();
        } else if (action === 'toggle-morph-clue') {
          const cs = ROOM6_HYPHAL_CASES[this.activeCaseIndex];
          this.progress[cs.id].morphClueOpen = !this.progress[cs.id].morphClueOpen;
          this.cb.onPlaySfx('chime', 1.06);
          this.render();
        } else if (action === 'toggle-diag-clue') {
          const cs = ROOM6_HYPHAL_CASES[this.activeCaseIndex];
          this.progress[cs.id].diagClueOpen = !this.progress[cs.id].diagClueOpen;
          this.cb.onPlaySfx('chime', 1.06);
          this.render();
        } else if (action === 'goto-step-2') {
          const cs = ROOM6_HYPHAL_CASES[this.activeCaseIndex];
          const st = this.progress[cs.id];
          if (st.morphSolved) {
            st.activeStep = 2;
            st.mobileSubStep = 2;
            st.step1ReviewOpen = false;
            this.cb.onPlaySfx('chime', 1.18);
            this.render();
          }
        } else if (action === 'toggle-step1-review') {
          const cs = ROOM6_HYPHAL_CASES[this.activeCaseIndex];
          const st = this.progress[cs.id];
          if (st.morphSolved) {
            st.step1ReviewOpen = !st.step1ReviewOpen;
            this.cb.onPlaySfx('chime', 1.06);
            this.render();
          }
        }
        return;
      }

      // Step 1: Morphology choice
      const morphBtn = target.closest<HTMLButtonElement>('[data-morph-choice]');
      if (morphBtn) {
        const cs = ROOM6_HYPHAL_CASES[this.activeCaseIndex];
        const st = this.progress[cs.id];
        if (st.morphSolved) return;
        const choiceId = morphBtn.dataset.morphChoice;
        const choice = cs.morphologyQuestion.choices.find((c) => c.id === choiceId);
        if (!choice) return;
        if (choice.isCorrect) {
          st.morphSolved = true;
          st.morphWrongId = null;
          st.morphFeedback = this.showThai
            ? `${cs.morphologyQuestion.correctExplainEn} (${cs.morphologyQuestion.correctExplainTh})`
            : cs.morphologyQuestion.correctExplainEn;
          st.morphFeedbackKind = 'ok';
          this.cb.onPlaySfx('chime', 1.24);
        } else {
          st.morphWrongId = choice.id;
          st.morphFeedback = this.showThai
            ? `${choice.wrongFeedback} (${choice.wrongFeedbackTh})`
            : choice.wrongFeedback;
          st.morphFeedbackKind = 'err';
          this.cb.onPlaySfx('wrong_choice');
        }
        this.render();
        return;
      }

      // Step 2: Diagnosis choice
      const diagBtn = target.closest<HTMLButtonElement>('[data-diag-choice]');
      if (diagBtn) {
        const cs = ROOM6_HYPHAL_CASES[this.activeCaseIndex];
        const st = this.progress[cs.id];
        if (!st.morphSolved || st.diagSolved) return;
        const choiceId = diagBtn.dataset.diagChoice;
        const choice = cs.diagnosisQuestion.choices.find((c) => c.id === choiceId);
        if (!choice) return;
        if (choice.isCorrect) {
          st.diagSolved = true;
          st.diagWrongId = null;
          st.diagFeedback = '';
          this.cb.onPlaySfx('lab_victory');
          if (this.isCompleted() && !this.completionNotified) {
            this.completionNotified = true;
            this.cb.onStationBComplete(300);
          }
        } else {
          st.diagWrongId = choice.id;
          st.diagFeedback = this.showThai
            ? `${choice.wrongFeedback} (${choice.wrongFeedbackTh})`
            : choice.wrongFeedback;
          st.diagFeedbackKind = 'err';
          this.cb.onPlaySfx('wrong_choice');
        }
        this.render();
      }
    });
  }
}
