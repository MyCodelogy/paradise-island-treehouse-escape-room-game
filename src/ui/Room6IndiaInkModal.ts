import { SfxName } from '../audio/SoundManager';
import { ROOM6_STATION_A_CASE } from '../data/room6IndiaInkData';
import { Room6IndiaInkCanvas } from './Room6IndiaInkCanvas';

export type Room6StationAStep = 1 | 2 | 3 | 'complete';
export type Room6Difficulty = 'beginner' | 'expert';

export interface Room6IndiaInkCallbacks {
  onClose(): void;
  onToggleMute(): boolean;
  onPlaySfx(name: SfxName, rate?: number): void;
  onStationAComplete(bonusScore: number): void;
  isStationBComplete(): boolean;
}

export class Room6IndiaInkModal {
  private cb: Room6IndiaInkCallbacks;
  private mountRoot: HTMLElement | null = null;
  private overlayEl: HTMLElement | null = null;
  private canvasCtrl: Room6IndiaInkCanvas | null = null;

  private step: Room6StationAStep = 1;
  private difficulty: Room6Difficulty = 'beginner';
  private showThai = false;
  private isMuted = false;

  // Step 1 state
  private inkApplied = false;

  // Step 2 state
  private foundYeastIds = new Set<number>();
  private slideFeedback = '';
  private slideFeedbackKind: 'ok' | 'err' | '' = '';
  private haloSolved = false;
  private haloWrongId: string | null = null;
  private haloFeedback = '';
  private haloFeedbackKind: 'ok' | 'err' | '' = '';
  private step2ClueOpen = false;

  // Step 3 state
  private organismSolved = false;
  private organismWrongId: string | null = null;
  private organismFeedback = '';
  private organismFeedbackKind: 'ok' | 'err' | '' = '';
  private step3ClueOpen = false;
  private completionNotified = false;

  // Mobile portrait (< 768px) paged view & optical controls state
  private mobileCaseOpen = false;
  private mobileScopeTab: 'scope' | 'halo' = 'scope';
  private opticsFocus = 100;
  private opticsContrast = 100;

  constructor(cb: Room6IndiaInkCallbacks) {
    this.cb = cb;
  }

  private isMobileViewport(): boolean {
    return typeof window !== 'undefined' && window.innerWidth < 768;
  }

  public isCompleted(): boolean {
    return this.organismSolved;
  }

  public resetProgress(): void {
    this.step = 1;
    this.inkApplied = false;
    this.foundYeastIds.clear();
    this.slideFeedback = '';
    this.slideFeedbackKind = '';
    this.haloSolved = false;
    this.haloWrongId = null;
    this.haloFeedback = '';
    this.haloFeedbackKind = '';
    this.step2ClueOpen = false;
    this.organismSolved = false;
    this.organismWrongId = null;
    this.organismFeedback = '';
    this.organismFeedbackKind = '';
    this.step3ClueOpen = false;
    this.completionNotified = false;
    this.mobileCaseOpen = this.isMobileViewport();
    this.mobileScopeTab = 'scope';
    this.opticsFocus = 100;
    this.opticsContrast = 100;
  }

  public open(mountRoot: HTMLElement, isMuted: boolean): void {
    this.mountRoot = mountRoot;
    this.isMuted = isMuted;
    if (this.organismSolved) {
      this.step = 'complete';
      this.mobileCaseOpen = false;
    } else {
      this.mobileCaseOpen = this.isMobileViewport();
    }
    this.render();
  }

  public close(): void {
    if (this.canvasCtrl) {
      this.canvasCtrl.stop();
      this.canvasCtrl = null;
    }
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
    this.inkApplied = true;
    this.foundYeastIds = new Set([0, 1, 2]);
    this.haloSolved = true;
    this.organismSolved = true;
    this.step = 'complete';
    this.mobileCaseOpen = false;
    if (!this.completionNotified) {
      this.completionNotified = true;
      this.cb.onStationAComplete(250);
    }
    if (this.mountRoot) {
      this.render();
    }
  }

  private isStep2Done(): boolean {
    return this.foundYeastIds.size >= 3 && this.haloSolved;
  }

  private render(): void {
    if (!this.mountRoot) return;
    if (this.canvasCtrl) {
      this.canvasCtrl.stop();
      this.canvasCtrl = null;
    }
    if (this.overlayEl && this.overlayEl.parentElement) {
      this.overlayEl.parentElement.removeChild(this.overlayEl);
    }

    const c = ROOM6_STATION_A_CASE;
    const backdrop = document.createElement('div');
    backdrop.className = 'r6a-backdrop';

    const step1Done = this.inkApplied;
    const step2Done = this.isStep2Done();
    const step3Done = this.organismSolved;
    const mobileNextCaseLabel =
      this.step === 1
        ? 'Next: Prep Slide →'
        : this.step === 2
          ? 'Next: Microscope →'
          : 'Next: Organism ID →';

    backdrop.innerHTML = `
      <div
        class="r6a-panel"
        role="dialog"
        aria-modal="true"
        aria-label="${c.modalTitle}"
        data-mobile-case="${this.mobileCaseOpen ? 'open' : 'closed'}"
        data-mobile-step="${this.step}"
        data-mobile-scope-tab="${this.mobileScopeTab}"
        data-organism-solved="${this.organismSolved ? 'true' : 'false'}"
      >
        <header class="r6a-header">
          <div class="r6a-header-left">
            <span class="r6a-room-pill">${c.roomBadge}</span>
            <h1 class="r6a-title">${c.modalTitle}</h1>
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

        <nav class="r6a-stepper" aria-label="Lab steps">
          <button type="button" class="r6a-step-tab ${!this.mobileCaseOpen && this.step === 1 ? 'active' : ''} ${step1Done ? 'done' : ''}" data-step="1">
            <span class="r6a-step-dot">${step1Done ? '✓' : '1'}</span>
            <span class="r6a-step-text-desktop">${c.step1.tabTitle}</span>
            <span class="r6a-step-text-mobile">1. Prep</span>
          </button>
          <button type="button" class="r6a-step-tab ${!this.mobileCaseOpen && this.step === 2 ? 'active' : ''} ${step2Done ? 'done' : ''}" data-step="2" ${!step1Done ? 'disabled' : ''}>
            <span class="r6a-step-dot">${step2Done ? '✓' : '2'}</span>
            <span class="r6a-step-text-desktop">${c.step2.tabTitle}</span>
            <span class="r6a-step-text-mobile">2. Scope</span>
          </button>
          <button type="button" class="r6a-step-tab ${!this.mobileCaseOpen && (this.step === 3 || this.step === 'complete') ? 'active' : ''} ${step3Done ? 'done' : ''}" data-step="3" ${!step2Done ? 'disabled' : ''}>
            <span class="r6a-step-dot">${step3Done ? '✓' : '3'}</span>
            <span class="r6a-step-text-desktop">${c.step3.tabTitle}</span>
            <span class="r6a-step-text-mobile">3. ID</span>
          </button>
          <button type="button" class="r6a-step-tab r6a-mobile-case-pill ${this.mobileCaseOpen ? 'active' : ''}" data-action="toggle-mobile-case" aria-pressed="${this.mobileCaseOpen ? 'true' : 'false'}">
            <span>Case / Info</span>
          </button>
        </nav>

        <section class="r6a-vignette-bar">
          <div class="r6a-vignette-badge">${c.vignetteTitle}</div>
          <p class="r6a-vignette-text">${c.vignetteEn}</p>
          ${this.showThai ? `<p class="r6a-th-text">${c.vignetteTh}</p>` : ''}
          <div class="r6a-mobile-principle">
            <div class="r6a-vignette-badge">${c.step1.principleTitle}</div>
            <p class="r6a-copy">${c.step1.principleEn}</p>
            ${this.showThai ? `<p class="r6a-th-text">${c.step1.principleTh}</p>` : ''}
          </div>
          <div class="r6a-mobile-vignette-cta">
            <button type="button" class="r6a-primary-btn" data-action="close-mobile-case">${mobileNextCaseLabel}</button>
          </div>
        </section>

        <main class="r6a-body">
          ${this.renderBodyContent()}
        </main>
      </div>
    `;

    this.mountRoot.appendChild(backdrop);
    this.overlayEl = backdrop;
    this.bindEvents(backdrop);
    this.mountCanvas(backdrop);
  }

  private renderBodyContent(): string {
    const c = ROOM6_STATION_A_CASE;

    if (this.step === 1) {
      return `
        <div class="r6a-two-col">
          <div class="r6a-card r6a-canvas-card">
            <h2 class="r6a-section-head">${c.step1.heading}</h2>
            <p class="r6a-copy">${c.step1.instructionEn}</p>
            ${this.showThai ? `<p class="r6a-th-text">${c.step1.instructionTh}</p>` : ''}
            <div class="r6a-canvas-wrap r6a-prep-wrap">
              <canvas class="r6a-canvas" id="r6a-live-canvas"></canvas>
            </div>
            <div class="r6a-action-row">
              <button type="button" class="r6a-primary-btn" data-action="apply-ink" ${this.inkApplied ? 'disabled' : ''}>
                ${this.inkApplied ? '✓ INDIA INK APPLIED' : 'APPLY INDIA INK DROP'}
              </button>
              ${
                this.inkApplied
                  ? `<button type="button" class="r6a-next-btn" data-action="goto-step-2">EXAMINE UNDER MICROSCOPE →</button>`
                  : ''
              }
            </div>
          </div>

          <div class="r6a-card r6a-info-card">
            <h2 class="r6a-section-head">${c.step1.principleTitle}</h2>
            <div class="r6a-principle-box ${this.inkApplied ? 'revealed' : ''}">
              <p class="r6a-copy">${c.step1.principleEn}</p>
              ${this.showThai ? `<p class="r6a-th-text">${c.step1.principleTh}</p>` : ''}
            </div>
            <div class="r6a-checklist">
              <div class="r6a-check-item done">✓ CSF sample placed on clean glass slide</div>
              <div class="r6a-check-item ${this.inkApplied ? 'done' : ''}">
                ${this.inkApplied ? '✓' : '○'} Dark carbon India ink negative stain added
              </div>
              <div class="r6a-check-item ${this.inkApplied ? 'ready' : ''}">
                ${this.inkApplied ? '→' : '○'} Ready for 400× light microscopy examination
              </div>
            </div>
          </div>
        </div>
      `;
    }

    if (this.step === 2) {
      const foundCount = this.foundYeastIds.size;
      const allFound = foundCount >= 3;
      const step2Done = this.isStep2Done();
      return `
        <div class="r6a-two-col r6a-scope-layout">
          <div class="r6a-card r6a-canvas-card">
            <div class="r6a-card-toprow">
              <h2 class="r6a-section-head">2D MICROSCOPE VIEW</h2>
              <span class="r6a-counter-pill ${allFound ? 'done' : ''}">
                Haloed Yeasts Found: ${foundCount} / 3
              </span>
            </div>
            <p class="r6a-copy r6a-scope-copy">${c.step2.slideTaskEn}</p>
            ${this.showThai ? `<p class="r6a-th-text r6a-scope-th">${c.step2.slideTaskTh}</p>` : ''}
            <div class="r6a-canvas-wrap r6a-scope-wrap">
              <canvas class="r6a-canvas" id="r6a-live-canvas"></canvas>
            </div>
            <div class="r6a-mobile-optics-bar" aria-label="Microscope focus and contrast controls">
              <label class="r6a-optics-ctrl">
                <span>Focus</span>
                <input type="range" min="65" max="100" step="1" value="${this.opticsFocus}" data-optics="focus" aria-label="Microscope focus">
              </label>
              <label class="r6a-optics-ctrl">
                <span>Contrast</span>
                <input type="range" min="80" max="125" step="1" value="${this.opticsContrast}" data-optics="contrast" aria-label="Ink contrast">
              </label>
            </div>
            ${
              this.slideFeedback
                ? `<div class="r6a-feedback ${this.slideFeedbackKind}">${this.slideFeedback}</div>`
                : `<div class="r6a-feedback hint">Tap each bright haloed budding yeast cell inside the dark India ink field.</div>`
            }
            <div class="r6a-mobile-scope-cta">
              <button type="button" class="${allFound ? 'r6a-primary-btn' : 'r6a-next-btn'}" data-action="mobile-open-halo">
                ${this.haloSolved ? 'HALO QUIZ ✓' : allFound ? 'ANSWER HALO QUIZ →' : 'HALO QUIZ →'}
              </button>
            </div>
          </div>

          <div class="r6a-card r6a-question-card">
            <div class="r6a-mobile-back-scope">
              <button type="button" class="r6a-util-btn" data-action="mobile-open-scope">← Back to Scope</button>
              <span class="r6a-counter-pill ${allFound ? 'done' : ''}">Yeasts: ${foundCount} / 3</span>
            </div>
            <h2 class="r6a-section-head">${c.step2.heading}</h2>
            <p class="r6a-question-prompt">${c.step2.questionEn}</p>
            ${this.showThai ? `<p class="r6a-th-text">${c.step2.questionTh}</p>` : ''}

            ${
              this.difficulty === 'beginner'
                ? `
                  <div class="r6a-clue-zone">
                    <button type="button" class="r6a-clue-btn" data-action="toggle-clue-2">
                      ${this.step2ClueOpen ? 'Hide Clue' : 'Show Clue'}
                    </button>
                    ${
                      this.step2ClueOpen
                        ? `<div class="r6a-clue-box">
                             <p>${c.step2.beginnerClueEn}</p>
                             ${this.showThai ? `<p class="r6a-th-text">${c.step2.beginnerClueTh}</p>` : ''}
                           </div>`
                        : ''
                    }
                  </div>
                `
                : ''
            }

            <div class="r6a-choices">
              ${c.step2.choices
                .map((ch) => {
                  const isCorrectShown = this.haloSolved && ch.isCorrect;
                  const isWrongShown = this.haloWrongId === ch.id;
                  return `
                    <button
                      type="button"
                      class="r6a-choice-btn ${isCorrectShown ? 'correct' : ''} ${isWrongShown ? 'wrong' : ''}"
                      data-halo-choice="${ch.id}"
                      ${this.haloSolved ? 'disabled' : ''}
                    >
                      <span class="r6a-choice-label">${ch.label}</span>
                      ${isCorrectShown ? '<span class="r6a-choice-tag">✓ CORRECT</span>' : ''}
                    </button>
                  `;
                })
                .join('')}
            </div>

            ${
              this.haloFeedback
                ? `<div class="r6a-feedback ${this.haloFeedbackKind}">${this.haloFeedback}</div>`
                : ''
            }

            <div class="r6a-action-row">
              ${
                step2Done
                  ? `<button type="button" class="r6a-next-btn" data-action="goto-step-3">PROCEED TO ORGANISM ID →</button>`
                  : `<div class="r6a-progress-note">${
                      !allFound && !this.haloSolved
                        ? 'Find all 3 haloed budding yeasts on the slide AND answer the halo question to continue.'
                        : !allFound
                          ? 'Great answer! Now tap the remaining haloed budding yeast cell(s) on the microscope slide.'
                          : 'All 3 haloed yeasts spotted! Now select which structure forms the clear halo.'
                    }</div>`
              }
            </div>
          </div>
        </div>
      `;
    }

    // Step 3 or Complete
    return `
      <div class="r6a-single-col">
        <div class="r6a-card r6a-question-card">
          <h2 class="r6a-section-head">${c.step3.heading}</h2>
          <p class="r6a-question-prompt">${c.step3.questionEn}</p>
          ${this.showThai ? `<p class="r6a-th-text">${c.step3.questionTh}</p>` : ''}

          ${
            this.organismSolved
              ? `<div class="r6a-mobile-solved-chip">✓ Identified: <em>Cryptococcus neoformans / C. gattii</em></div>`
              : ''
          }

          ${
            this.difficulty === 'beginner' && !this.organismSolved
              ? `
                <div class="r6a-clue-zone">
                  <button type="button" class="r6a-clue-btn" data-action="toggle-clue-3">
                    ${this.step3ClueOpen ? 'Hide Clue' : 'Show Clue'}
                  </button>
                  ${
                    this.step3ClueOpen
                      ? `<div class="r6a-clue-box">
                           <p>${c.step3.beginnerClueEn}</p>
                           ${this.showThai ? `<p class="r6a-th-text">${c.step3.beginnerClueTh}</p>` : ''}
                         </div>`
                      : ''
                  }
                </div>
              `
              : ''
          }

          <div class="r6a-choices r6a-choices-grid">
            ${c.step3.choices
              .map((ch) => {
                const isCorrectShown = this.organismSolved && ch.isCorrect;
                const isWrongShown = this.organismWrongId === ch.id;
                return `
                  <button
                    type="button"
                    class="r6a-choice-btn ${isCorrectShown ? 'correct' : ''} ${isWrongShown ? 'wrong' : ''}"
                    data-org-choice="${ch.id}"
                    ${this.organismSolved ? 'disabled' : ''}
                  >
                    <span class="r6a-choice-label ${ch.italic ? 'italic' : ''}">${ch.label}</span>
                    ${isCorrectShown ? '<span class="r6a-choice-tag">✓ IDENTIFIED</span>' : ''}
                  </button>
                `;
              })
              .join('')}
          </div>

          ${
            this.organismFeedback && !this.organismSolved
              ? `<div class="r6a-feedback ${this.organismFeedbackKind}">${this.organismFeedback}</div>`
              : ''
          }

          ${
            this.organismSolved
              ? (() => {
                  const bothComplete = this.cb.isStationBComplete();
                  return `
                    <div class="r6a-solved-banner">
                      <h3 class="r6a-solved-title">${c.step3.solvedTitle}</h3>
                      <p class="r6a-copy">${c.step3.solvedBodyEn}</p>
                      ${this.showThai ? `<p class="r6a-th-text">${c.step3.solvedBodyTh}</p>` : ''}
                      ${
                        bothComplete
                          ? `
                            <div class="r6b-reward-box">
                              <div class="r6b-reward-label">ROOM 6 COMPLETE • ESCAPE BOAT LETTER CLUE AWARDED</div>
                              <div class="r6b-reward-letter">F</div>
                              <div class="r6b-reward-note">
                                Both Room 6 stations mastered! Letter <strong>"F"</strong> has been added to your unordered Treehouse Letter Badges in the HUD &amp; Field Journal (J).
                              </div>
                            </div>
                            <div class="r6a-action-row">
                              <button type="button" class="r6a-primary-btn" data-action="close">RETURN TO TREEHOUSE</button>
                            </div>
                          `
                          : `
                            <div class="r6a-next-station-box">
                              <span class="r6a-next-station-tag">NEXT STEP IN ROOM 6</span>
                              <p class="r6a-next-station-text">${c.step3.nextStationPromptEn}</p>
                              ${this.showThai ? `<p class="r6a-th-text">${c.step3.nextStationPromptTh}</p>` : ''}
                            </div>
                            <div class="r6a-action-row">
                              <button type="button" class="r6a-primary-btn" data-action="close">RETURN TO ROOM 6</button>
                            </div>
                          `
                      }
                    </div>
                  `;
                })()
              : ''
          }
        </div>
      </div>
    `;
  }

  private mountCanvas(backdrop: HTMLElement): void {
    const canvasEl = backdrop.querySelector<HTMLCanvasElement>('#r6a-live-canvas');
    if (!canvasEl) return;

    this.canvasCtrl = new Room6IndiaInkCanvas(canvasEl);
    this.canvasCtrl.setOptics(this.opticsFocus, this.opticsContrast);
    this.canvasCtrl.setMode(this.step === 1 ? 'prep' : 'scope', this.inkApplied, this.foundYeastIds);
    this.canvasCtrl.start();

    if (this.step === 1) {
      canvasEl.style.cursor = this.inkApplied ? 'default' : 'pointer';
      canvasEl.addEventListener('click', () => {
        if (!this.inkApplied) {
          this.applyIndiaInk();
        }
      });
    } else if (this.step === 2) {
      canvasEl.style.cursor = 'crosshair';
      canvasEl.addEventListener('mousemove', (e) => {
        this.canvasCtrl?.setHover(e.clientX, e.clientY);
      });
      canvasEl.addEventListener('mouseleave', () => {
        this.canvasCtrl?.setHover(null, null);
      });
      canvasEl.addEventListener('click', (e) => {
        if (!this.canvasCtrl) return;
        const res = this.canvasCtrl.hitTestScope(e.clientX, e.clientY);
        if (res.hit === 'yeast' && res.yeastId !== undefined) {
          this.foundYeastIds.add(res.yeastId);
          this.cb.onPlaySfx('chime', 1.05 + this.foundYeastIds.size * 0.08);
          if (this.foundYeastIds.size >= 3) {
            this.slideFeedback =
              'All 3 narrow-based budding yeasts with bright clear halos identified on the India ink CSF slide!';
            this.slideFeedbackKind = 'ok';
          } else {
            this.slideFeedback = `Spot on! Clear haloed budding yeast detected (${this.foundYeastIds.size}/3 found).`;
            this.slideFeedbackKind = 'ok';
          }
          this.render();
        } else if (res.hit === 'distractor') {
          this.cb.onPlaySfx('wrong_choice');
          const label =
            res.distractorKind === 'lymphocyte'
              ? 'normal CSF lymphocyte (no clear capsule halo)'
              : res.distractorKind === 'rbc'
                ? 'normal red blood cell (no clear capsule halo)'
                : 'carbon ink debris speck';
          this.slideFeedback = `That is a ${label}. Look for narrow-based budding yeasts surrounded by bright clear halos.`;
          this.slideFeedbackKind = 'err';
          this.render();
        }
      });
    }
  }

  private applyIndiaInk(): void {
    this.inkApplied = true;
    this.cb.onPlaySfx('drop');
    if (this.canvasCtrl) {
      this.canvasCtrl.triggerInkDrop();
    }
    this.render();
  }

  private bindEvents(backdrop: HTMLElement): void {
    backdrop.addEventListener('input', (e) => {
      const target = e.target as HTMLInputElement | null;
      if (!target || !target.dataset.optics) return;
      const val = Number(target.value);
      if (target.dataset.optics === 'focus') {
        this.opticsFocus = val;
      } else if (target.dataset.optics === 'contrast') {
        this.opticsContrast = val;
      }
      this.canvasCtrl?.setOptics(this.opticsFocus, this.opticsContrast);
    });

    backdrop.addEventListener('click', (e) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;

      const diffBtn = target.closest<HTMLButtonElement>('[data-diff]');
      if (diffBtn) {
        const nextDiff = diffBtn.dataset.diff as Room6Difficulty;
        if (nextDiff !== this.difficulty) {
          this.difficulty = nextDiff;
          if (this.difficulty === 'expert') {
            this.step2ClueOpen = false;
            this.step3ClueOpen = false;
          }
          this.cb.onPlaySfx('chime', 1.15);
          this.render();
        }
        return;
      }

      const stepBtn = target.closest<HTMLButtonElement>('[data-step]');
      if (stepBtn && !stepBtn.disabled) {
        const num = Number(stepBtn.dataset.step) as 1 | 2 | 3;
        this.step = num === 3 && this.organismSolved ? 'complete' : num;
        this.mobileCaseOpen = false;
        if (num === 2) {
          this.mobileScopeTab = 'scope';
        }
        this.cb.onPlaySfx('chime', 1.0);
        this.render();
        return;
      }

      const actionBtn = target.closest<HTMLButtonElement>('[data-action]');
      if (actionBtn) {
        const action = actionBtn.dataset.action;
        if (action === 'close') {
          this.cb.onClose();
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
          this.cb.onPlaySfx('chime', 1.08);
          this.render();
        } else if (action === 'mobile-open-halo') {
          this.mobileScopeTab = 'halo';
          this.cb.onPlaySfx('chime', 1.08);
          this.render();
        } else if (action === 'mobile-open-scope') {
          this.mobileScopeTab = 'scope';
          this.cb.onPlaySfx('chime', 1.04);
          this.render();
        } else if (action === 'apply-ink') {
          this.applyIndiaInk();
        } else if (action === 'goto-step-2') {
          this.step = 2;
          this.mobileCaseOpen = false;
          this.mobileScopeTab = 'scope';
          this.cb.onPlaySfx('coverslip');
          this.render();
        } else if (action === 'goto-step-3') {
          this.step = this.organismSolved ? 'complete' : 3;
          this.mobileCaseOpen = false;
          this.cb.onPlaySfx('chime', 1.18);
          this.render();
        } else if (action === 'toggle-clue-2') {
          this.step2ClueOpen = !this.step2ClueOpen;
          this.cb.onPlaySfx('chime', 1.06);
          this.render();
        } else if (action === 'toggle-clue-3') {
          this.step3ClueOpen = !this.step3ClueOpen;
          this.cb.onPlaySfx('chime', 1.06);
          this.render();
        }
        return;
      }

      const haloBtn = target.closest<HTMLButtonElement>('[data-halo-choice]');
      if (haloBtn && !this.haloSolved) {
        const id = haloBtn.dataset.haloChoice;
        const choice = ROOM6_STATION_A_CASE.step2.choices.find((ch) => ch.id === id);
        if (!choice) return;
        if (choice.isCorrect) {
          this.haloSolved = true;
          this.haloWrongId = null;
          this.haloFeedback = this.showThai
            ? `${ROOM6_STATION_A_CASE.step2.correctExplainEn} (${ROOM6_STATION_A_CASE.step2.correctExplainTh})`
            : ROOM6_STATION_A_CASE.step2.correctExplainEn;
          this.haloFeedbackKind = 'ok';
          this.cb.onPlaySfx('chime', 1.25);
        } else {
          this.haloWrongId = choice.id;
          this.haloFeedback = this.showThai
            ? `${choice.wrongFeedback} (${choice.wrongFeedbackTh})`
            : choice.wrongFeedback;
          this.haloFeedbackKind = 'err';
          this.cb.onPlaySfx('wrong_choice');
        }
        this.render();
        return;
      }

      const orgBtn = target.closest<HTMLButtonElement>('[data-org-choice]');
      if (orgBtn && !this.organismSolved) {
        const id = orgBtn.dataset.orgChoice;
        const choice = ROOM6_STATION_A_CASE.step3.choices.find((ch) => ch.id === id);
        if (!choice) return;
        if (choice.isCorrect) {
          this.organismSolved = true;
          this.organismWrongId = null;
          this.organismFeedback = '';
          this.step = 'complete';
          this.mobileCaseOpen = false;
          this.cb.onPlaySfx('lab_victory');
          if (!this.completionNotified) {
            this.completionNotified = true;
            this.cb.onStationAComplete(250);
          }
        } else {
          this.organismWrongId = choice.id;
          this.organismFeedback = this.showThai
            ? `${choice.wrongFeedback} (${choice.wrongFeedbackTh})`
            : choice.wrongFeedback;
          this.organismFeedbackKind = 'err';
          this.cb.onPlaySfx('wrong_choice');
        }
        this.render();
      }
    });
  }
}
