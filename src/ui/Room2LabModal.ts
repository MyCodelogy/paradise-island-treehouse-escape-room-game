import { SfxName } from '../audio/SoundManager';
import {
  getLab2CasesForDifficulty,
  LAB2_CASES,
  LAB2_DEBRIS_INFO,
  LAB2_DIAGNOSIS_OPTIONS,
  LAB2_STEP_HINTS_TH,
  Lab2CaseDefinition,
  Lab2CaseId,
  Lab2Difficulty,
  Lab2PrepMethod,
  pickNextLab2Case,
  pickRandomLab2Case,
} from '../data/lab2Cases';
import {
  Lab2FieldItem,
  Lab2FloatingPopup,
  renderLab2Microscope,
  spawnLab2FieldItems,
} from './Lab2MicroscopeRenderer';

export type Lab2Step = 'prep_select' | 'bench_steps' | 'spot_fungi' | 'final_quiz' | 'solved';
export type Lab2MobilePanel = 'case' | 'scope' | 'diagnose';

export interface Room2LabCallbacks {
  onClose(): void;
  onToggleMute(): boolean;
  onPlaySfx(name: SfxName, rate?: number): void;
  onCaseSolved(
    letter: string | null,
    bonusScore: number,
    caseId: string,
    completedCount: number,
    totalCases: number
  ): void;
}

const OPTIMAL_CONTRAST_MIN = 52;
const OPTIMAL_CONTRAST_MAX = 86;

export class Room2LabModal {
  private cb: Room2LabCallbacks;
  private container: HTMLElement | null = null;
  private canvas: HTMLCanvasElement | null = null;

  private difficulty: Lab2Difficulty = 'beginner';
  private showThaiHints = false;
  private beginnerClueRevealed = false;
  private step: Lab2Step = 'prep_select';
  private mobilePanel: Lab2MobilePanel = 'case';
  private mobileCaseSubPage: 'vignette' | 'protocol' = 'vignette';
  private activeCase: Lab2CaseDefinition = pickRandomLab2Case('beginner');

  private selectedPrep: Lab2PrepMethod | null = null;
  private reagentApplied = false;
  private dropWaveAge = 0;
  private coverslipPlaced = false;
  private coverslipAnim = 0;

  private temperature = 24;
  private warmProgress = 0;
  private warmingHeld = false;
  private warmSparkleCooldown = 0;
  private overheatFlash = 0;
  private overheatCooldown = 0;

  private contrast = 18;
  private contrastAdjusted = false;

  private items: Lab2FieldItem[] = [];
  private popups: Lab2FloatingPopup[] = [];
  private comboStreak = 0;
  private labScore = 0;
  private casesSolvedCount = 0;
  private completedCaseIds: Record<Lab2Difficulty, Set<Lab2CaseId>> = {
    beginner: new Set<Lab2CaseId>(),
    expert: new Set<Lab2CaseId>(),
  };
  private letterAlreadyEarned = false;
  private lastSolveAwardedLetter = false;

  private feedbackMsg = '';
  private feedbackTh = '';
  private feedbackType: 'info' | 'success' | 'warn' | 'error' = 'info';

  private animTime = 0;
  private isMuted = false;

  // Live DOM refs for smooth 60fps updates without rebuilding the modal
  private tempBarFillEl: HTMLElement | null = null;
  private tempValueEl: HTMLElement | null = null;
  private warmProgFillEl: HTMLElement | null = null;
  private warmStatusEl: HTMLElement | null = null;
  private contrastValEl: HTMLElement | null = null;
  private scoreValEl: HTMLElement | null = null;
  private comboValEl: HTMLElement | null = null;
  private foundCountEl: HTMLElement | null = null;
  private ocularBannerEl: HTMLElement | null = null;

  constructor(callbacks: Room2LabCallbacks) {
    this.cb = callbacks;
  }

  public resetProgress(): void {
    this.casesSolvedCount = 0;
    this.completedCaseIds.beginner.clear();
    this.completedCaseIds.expert.clear();
    this.letterAlreadyEarned = false;
    this.lastSolveAwardedLetter = false;
  }

  public open(parent: HTMLElement, isMuted: boolean, hasLetterG: boolean): void {
    this.isMuted = isMuted;
    this.letterAlreadyEarned = hasLetterG;
    this.startNewCase(this.difficulty, null);
    this.mount(parent);
  }

  public close(): void {
    this.warmingHeld = false;
    this.beginnerClueRevealed = false;
    if (this.container) {
      this.container.remove();
      this.container = null;
    }
    this.canvas = null;
  }

  public isOpen(): boolean {
    return this.container !== null;
  }

  public handleKeyDown(e: KeyboardEvent): void {
    if (!this.isOpen()) return;
    if (e.code === 'Escape') {
      e.preventDefault();
      this.cb.onClose();
      return;
    }

    if (this.step === 'bench_steps' || this.step === 'spot_fungi') {
      const benchReady =
        this.selectedPrep === 'koh'
          ? this.reagentApplied && this.warmProgress >= 1
          : this.reagentApplied && this.coverslipPlaced;
      if ((e.code === 'ArrowLeft' || e.code === 'ArrowRight') && (this.step === 'spot_fungi' || benchReady)) {
        e.preventDefault();
        const delta = e.code === 'ArrowRight' ? 5 : -5;
        this.onContrastChange(this.contrast + delta);
        const slider = this.container?.querySelector('#lab2-contrast-slider') as HTMLInputElement | null;
        if (slider) slider.value = String(Math.round(this.contrast));
        return;
      }
    }

    if (this.step !== 'bench_steps') return;

    if ((e.code === 'Digit1' || e.key === '1') && !e.repeat) {
      e.preventDefault();
      this.applyReagentDrop();
    } else if (e.code === 'Digit2' || e.key === '2' || e.code === 'Space') {
      e.preventDefault();
      if (this.selectedPrep === 'koh') {
        this.setWarmingHeld(true);
      } else if (this.selectedPrep === 'fresh' && !e.repeat && e.code !== 'Space') {
        this.placeCoverslip();
      }
    }
  }

  public handleKeyUp(e: KeyboardEvent): void {
    if (!this.isOpen()) return;
    if (e.code === 'Digit2' || e.key === '2' || e.code === 'Space') {
      this.setWarmingHeld(false);
    }
  }

  public stepSim(dt: number): void {
    if (!this.isOpen()) return;
    this.animTime += dt;

    if (this.dropWaveAge > 0 && this.dropWaveAge < 1.3) {
      this.dropWaveAge += dt;
    }
    if (this.coverslipPlaced && this.coverslipAnim < 1) {
      this.coverslipAnim = Math.min(1, this.coverslipAnim + dt * 3.4);
    }
    if (this.overheatFlash > 0) {
      this.overheatFlash = Math.max(0, this.overheatFlash - dt * 1.4);
    }
    if (this.overheatCooldown > 0) {
      this.overheatCooldown = Math.max(0, this.overheatCooldown - dt);
    }

    // KOH Warming Gauge Simulation (50–70°C green zone, >80°C overheat)
    if (
      this.step === 'bench_steps' &&
      this.selectedPrep === 'koh' &&
      this.reagentApplied &&
      this.warmProgress < 1
    ) {
      if (this.warmingHeld && this.overheatCooldown <= 0) {
        this.temperature = Math.min(92, this.temperature + 36 * dt);
      } else {
        this.temperature = Math.max(24, this.temperature - 22 * dt);
      }

      if (this.temperature > 80) {
        // Overheated >80°C -> comical buzzer/boing, warning, safe reset
        this.warmingHeld = false;
        this.temperature = 25;
        this.overheatFlash = 1.0;
        this.overheatCooldown = 0.65;
        this.cb.onPlaySfx('overheat');
        this.setFeedback(
          'Overheated (>80°C)! KOH boiled and crystallized — temperature safely reset to 25°C. Hold gently in the green 50–70°C zone!',
          'ร้อนเกิน 80°C! น้ำยา KOH เดือดและตกผลึก ระบบรีเซ็ตอุณหภูมิกลับไปที่ 25°C อย่างปลอดภัย ให้กดค้างเบาๆ ให้อยู่ในช่วงสีเขียว 50–70°C',
          'error'
        );
        this.renderFeedbackOnly();
      } else if (this.temperature >= 50 && this.temperature <= 70) {
        this.warmProgress = Math.min(1, this.warmProgress + dt / 1.75);
        this.warmSparkleCooldown -= dt;
        if (this.warmSparkleCooldown <= 0) {
          this.warmSparkleCooldown = 0.28;
          this.cb.onPlaySfx('warm_sparkle', 0.92 + this.warmProgress * 0.45);
        }
        if (this.warmProgress >= 1) {
          this.warmingHeld = false;
          this.temperature = 58;
          this.cb.onPlaySfx('warm_done');
          this.setFeedback(
            'Keratin cleared! Now slide the Contrast dial into focus to inspect the specimen.',
            'ย่อยเซลล์ผิวหนังเรียบร้อยแล้ว! ขั้นต่อไปให้เลื่อนแถบ Contrast เพื่อปรับแสงให้เห็นเชื้อราชัดเจน',
            'success'
          );
          this.rerender();
        }
      }
      this.updateLiveGaugeDOM();
    }

    // Update item flashes & floating popups
    for (const item of this.items) {
      if (item.wrongFlash > 0) item.wrongFlash = Math.max(0, item.wrongFlash - dt);
      if (item.foundPulse > 0) item.foundPulse = Math.max(0, item.foundPulse - dt);
    }
    for (let i = this.popups.length - 1; i >= 0; i--) {
      this.popups[i].age += dt;
      if (this.popups[i].age >= this.popups[i].maxAge) {
        this.popups.splice(i, 1);
      }
    }

    // Draw interactive microscope ocular
    if (this.canvas) {
      const ctx = this.canvas.getContext('2d');
      if (ctx) {
        renderLab2Microscope(ctx, this.canvas.width, this.canvas.height, {
          caseId: this.activeCase.id,
          difficulty: this.difficulty,
          selectedPrep: this.selectedPrep,
          reagentApplied: this.reagentApplied,
          dropWaveAge: this.dropWaveAge,
          coverslipPlaced: this.coverslipPlaced,
          coverslipAnim: this.coverslipAnim,
          warmProgress: this.warmProgress,
          temperature: this.temperature,
          overheatFlash: this.overheatFlash,
          contrast: this.contrast,
          contrastOptimal: this.isContrastOptimal(),
          canClickTargets: this.step === 'spot_fungi',
          items: this.items,
          popups: this.popups,
          time: this.animTime,
        });
      }
    }
  }

  private isContrastOptimal(): boolean {
    return this.contrast >= OPTIMAL_CONTRAST_MIN && this.contrast <= OPTIMAL_CONTRAST_MAX;
  }

  private getModeTotalCases(diff: Lab2Difficulty = this.difficulty): number {
    return getLab2CasesForDifficulty(diff).length;
  }

  private getModeCompletedCount(diff: Lab2Difficulty = this.difficulty): number {
    return this.completedCaseIds[diff].size;
  }

  private startNewCase(diff: Lab2Difficulty, excludeId: Lab2CaseDefinition['id'] | null): void {
    this.difficulty = diff;
    this.activeCase = pickNextLab2Case(diff, this.completedCaseIds[diff], excludeId);
    this.step = 'prep_select';
    this.mobilePanel = 'case';
    this.mobileCaseSubPage = 'vignette';
    this.lastSolveAwardedLetter = false;
    this.beginnerClueRevealed = false;
    this.selectedPrep = null;
    this.reagentApplied = false;
    this.dropWaveAge = 0;
    this.coverslipPlaced = false;
    this.coverslipAnim = 0;
    this.temperature = 24;
    this.warmProgress = 0;
    this.warmingHeld = false;
    this.overheatFlash = 0;
    this.overheatCooldown = 0;
    this.contrast = 18;
    this.contrastAdjusted = false;
    this.comboStreak = 0;
    this.labScore = 0;
    this.popups = [];
    this.items = spawnLab2FieldItems(this.activeCase.id, diff, this.activeCase.targetCount);

    this.setFeedback(
      diff === 'beginner'
        ? 'Review the Patient Case Vignette and choose the correct specimen preparation method.'
        : 'Expert Case loaded (unassisted). Correlate the clinical specimen and choose your prep method.',
      LAB2_STEP_HINTS_TH.prepSelect,
      'info'
    );
  }

  private setFeedback(en: string, th: string, type: 'info' | 'success' | 'warn' | 'error'): void {
    this.feedbackMsg = en;
    this.feedbackTh = th;
    this.feedbackType = type;
  }

  private selectPrep(prep: Lab2PrepMethod): void {
    if (this.step !== 'prep_select') return;
    if (prep !== this.activeCase.requiredPrep) {
      this.cb.onPlaySfx('wrong_choice');
      this.setFeedback(
        this.activeCase.wrongPrepExplanationEn,
        this.activeCase.wrongPrepExplanationTh,
        'warn'
      );
      this.renderFeedbackOnly();
      return;
    }

    this.selectedPrep = prep;
    this.step = 'bench_steps';
    this.mobilePanel = 'scope';
    this.beginnerClueRevealed = false;
    this.cb.onPlaySfx('chime');
    if (prep === 'koh') {
      this.setFeedback(
        'Correct! 10% KOH selected. Step 2A: Apply 10% KOH Drop (hotkey 1).',
        LAB2_STEP_HINTS_TH.kohDrop,
        'success'
      );
    } else {
      this.setFeedback(
        'Correct! Fresh Preparation (0.9% Normal Saline) selected. Step 2A: Apply 0.9% Normal Saline Drop (hotkey 1).',
        LAB2_STEP_HINTS_TH.freshDrop,
        'success'
      );
    }
    this.rerender();
  }

  private applyReagentDrop(): void {
    if (this.step !== 'bench_steps' || this.reagentApplied) return;
    this.reagentApplied = true;
    this.dropWaveAge = 0.01;
    this.cb.onPlaySfx('drop');
    if (this.selectedPrep === 'koh') {
      this.setFeedback(
        '10% KOH drop applied! Now click & hold "Warm Gently (50–70°C)" (hotkey 2 or Space) to clear keratin.',
        LAB2_STEP_HINTS_TH.kohWarm,
        'info'
      );
    } else {
      this.setFeedback(
        '0.9% Normal Saline drop applied! Now click "Place Coverslip Gently" (hotkey 2; no heating).',
        LAB2_STEP_HINTS_TH.freshCoverslip,
        'info'
      );
    }
    this.rerender();
  }

  private setWarmingHeld(held: boolean): void {
    if (this.step !== 'bench_steps' || this.selectedPrep !== 'koh' || !this.reagentApplied || this.warmProgress >= 1) {
      this.warmingHeld = false;
      return;
    }
    this.warmingHeld = held;
  }

  private placeCoverslip(): void {
    if (this.step !== 'bench_steps' || this.selectedPrep !== 'fresh' || !this.reagentApplied || this.coverslipPlaced) {
      return;
    }
    this.coverslipPlaced = true;
    this.coverslipAnim = 0.05;
    this.cb.onPlaySfx('coverslip');
    this.setFeedback(
      'Coverslip placed gently without bubbles! Now slide the Contrast dial to bring fungal cells into crisp relief.',
      LAB2_STEP_HINTS_TH.contrast,
      'success'
    );
    this.rerender();
  }

  private formatContrastLabel(val: number): string {
    const pct = Math.round(val);
    if (pct < OPTIMAL_CONTRAST_MIN) return `LOW ${pct}%`;
    if (pct > OPTIMAL_CONTRAST_MAX) return `HIGH ${pct}%`;
    return `OPTIMAL ${pct}%`;
  }

  private getOcularBannerText(foundCount: number, totalFungi: number): { text: string; tone: 'neutral' | 'optimal' | 'danger' } {
    if (this.step === 'prep_select') {
      return { text: 'STEP 1 • SELECT SPECIMEN PREP METHOD', tone: 'neutral' };
    }
    if (this.step === 'bench_steps') {
      if (!this.reagentApplied) {
        return {
          text: this.selectedPrep === 'koh' ? 'APPLY 10% KOH DROP [1]' : 'APPLY 0.9% SALINE DROP [1]',
          tone: 'neutral',
        };
      }
      if (this.selectedPrep === 'koh' && this.warmProgress < 1) {
        if (this.temperature > 76 || this.overheatFlash > 0.1) {
          return { text: 'OVERHEAT WARNING (>80°C BOIL!)', tone: 'danger' };
        }
        return { text: '50–70°C OPTIMAL CLEAR ZONE', tone: 'optimal' };
      }
      if (this.selectedPrep === 'fresh' && !this.coverslipPlaced) {
        return { text: 'PLACE COVERSLIP GENTLY [2]', tone: 'neutral' };
      }
      return { text: 'TUNE CONTRAST DIAL (52–86%)', tone: this.isContrastOptimal() ? 'optimal' : 'neutral' };
    }
    if (this.step === 'spot_fungi') {
      return {
        text: `SPOT FUNGAL STRUCTURES (${foundCount}/${totalFungi})`,
        tone: 'optimal',
      };
    }
    if (this.step === 'final_quiz') {
      return { text: 'ALL STRUCTURES FOUND • CHOOSE DIAGNOSIS', tone: 'optimal' };
    }
    const modeCompleted = this.getModeCompletedCount();
    const modeTotal = this.getModeTotalCases();
    if (this.lastSolveAwardedLetter) {
      return { text: 'ALL CASES COMPLETE • LETTER G EARNED!', tone: 'optimal' };
    }
    return {
      text: `DIAGNOSIS CONFIRMED • CASE ${modeCompleted}/${modeTotal} COMPLETE`,
      tone: 'optimal',
    };
  }

  private onContrastChange(val: number): void {
    this.contrast = Math.max(0, Math.min(100, val));
    if (this.contrastValEl) {
      this.contrastValEl.textContent = this.formatContrastLabel(this.contrast);
      this.contrastValEl.classList.toggle('optimal', this.isContrastOptimal());
    }
    const benchReady =
      this.selectedPrep === 'koh'
        ? this.reagentApplied && this.warmProgress >= 1
        : this.reagentApplied && this.coverslipPlaced;

    if (this.step === 'bench_steps' && benchReady && this.isContrastOptimal()) {
      this.contrastAdjusted = true;
      this.step = 'spot_fungi';
      this.mobilePanel = 'scope';
      this.beginnerClueRevealed = false;
      this.cb.onPlaySfx('chime', 1.08);
      this.setFeedback(
        this.difficulty === 'beginner'
          ? `Contrast tuned! Spot all ${this.activeCase.targetCount} true fungal structures (${this.activeCase.morphologyTargetLabelEn}) while avoiding debris!`
          : `Contrast tuned! Spot all ${this.activeCase.targetCount} true fungal structures in the field while avoiding look-alike artifacts.`,
        `${LAB2_STEP_HINTS_TH.spotFungi} (${this.activeCase.morphologyHintTh})`,
        'success'
      );
      this.rerender();
    }
  }

  private handleCanvasClick(clientX: number, clientY: number): void {
    if (!this.canvas || this.step !== 'spot_fungi') return;
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = this.canvas.width / rect.width;
    const scaleY = this.canvas.height / rect.height;
    const px = (clientX - rect.left) * scaleX;
    const py = (clientY - rect.top) * scaleY;
    const cx = this.canvas.width * 0.5;
    const cy = this.canvas.height * 0.5;
    const R = Math.min(this.canvas.width, this.canvas.height) * 0.445;

    const nx = (px - cx) / R;
    const ny = (py - cy) / R;
    if (Math.hypot(nx, ny) > 1.02) return;

    // Check true fungal targets first (generous hit tolerance)
    let hitFungus: Lab2FieldItem | null = null;
    let bestDist = Infinity;
    for (const item of this.items) {
      if (!item.isFungus || item.found) continue;
      const d = Math.hypot(nx - item.x, ny - item.y);
      if (d <= item.radius * 1.18 && d < bestDist) {
        bestDist = d;
        hitFungus = item;
      }
    }

    if (hitFungus) {
      hitFungus.found = true;
      hitFungus.foundPulse = 1.0;
      this.comboStreak += 1;
      const pts = 100 + Math.min(3, this.comboStreak - 1) * 25;
      this.labScore += pts;
      this.cb.onPlaySfx('fungus_hit', 1.0 + Math.min(4, this.comboStreak - 1) * 0.08);
      this.popups.push({
        x: hitFungus.x,
        y: hitFungus.y,
        text: this.comboStreak > 1 ? `+${pts} x${this.comboStreak}!` : `+${pts}`,
        color: '#8cff2e',
        age: 0,
        maxAge: 1.05,
      });

      const foundCount = this.items.filter((i) => i.isFungus && i.found).length;
      const totalFungi = this.items.filter((i) => i.isFungus).length;

      if (this.scoreValEl) this.scoreValEl.textContent = String(this.labScore);
      if (this.comboValEl) this.comboValEl.textContent = `x${Math.max(1, this.comboStreak)}`;
      if (this.foundCountEl) this.foundCountEl.textContent = `${foundCount}/${totalFungi}`;
      if (this.ocularBannerEl) {
        this.ocularBannerEl.textContent = `SPOT FUNGAL STRUCTURES (${foundCount}/${totalFungi})`;
      }

      if (foundCount >= totalFungi) {
        this.step = 'final_quiz';
        this.mobilePanel = 'diagnose';
        this.beginnerClueRevealed = false;
        this.setFeedback(
          'All fungal structures spotted! Now correlate the Patient Case Vignette with your microscopy findings.',
          LAB2_STEP_HINTS_TH.finalQuiz,
          'success'
        );
        this.rerender();
      } else {
        this.setFeedback(
          `Great eye! Found ${foundCount}/${totalFungi} true fungal structures (+${pts} pts).`,
          `เยี่ยมมาก! พบโครงสร้างเชื้อราแท้แล้ว ${foundCount}/${totalFungi} จุด`,
          'success'
        );
        this.renderFeedbackOnly();
      }
      return;
    }

    // Check look-alike debris artifacts
    let hitDebris: Lab2FieldItem | null = null;
    let bestDebrisDist = Infinity;
    for (const item of this.items) {
      if (item.isFungus) continue;
      const d = Math.hypot(nx - item.x, ny - item.y);
      if (d <= item.radius * 1.15 && d < bestDebrisDist) {
        bestDebrisDist = d;
        hitDebris = item;
      }
    }

    if (hitDebris && hitDebris.debrisKind) {
      hitDebris.wrongFlash = 0.85;
      this.comboStreak = 0;
      const penalty = this.difficulty === 'beginner' ? 5 : 15;
      this.labScore = Math.max(0, this.labScore - penalty);
      this.cb.onPlaySfx('debris_bonk');
      const info = LAB2_DEBRIS_INFO[hitDebris.debrisKind];
      this.popups.push({
        x: hitDebris.x,
        y: hitDebris.y,
        text: `-${penalty} ${info.name}`,
        color: '#ff6b78',
        age: 0,
        maxAge: 1.15,
      });
      if (this.scoreValEl) this.scoreValEl.textContent = String(this.labScore);
      if (this.comboValEl) this.comboValEl.textContent = 'x1';
      this.setFeedback(info.en, info.th, 'warn');
      this.renderFeedbackOnly();
    }
  }

  private submitDiagnosis(option: string): void {
    if (this.step !== 'final_quiz') return;
    if (option === this.activeCase.diagnosisOption) {
      this.step = 'solved';
      this.mobilePanel = 'diagnose';
      this.beginnerClueRevealed = false;
      this.casesSolvedCount += 1;
      this.completedCaseIds[this.difficulty].add(this.activeCase.id);
      const modeCompleted = this.getModeCompletedCount();
      const modeTotal = this.getModeTotalCases();
      const allModeCasesComplete = modeCompleted >= modeTotal;
      const bonus = allModeCasesComplete && !this.letterAlreadyEarned ? 250 : 100;
      this.labScore += bonus;
      this.lastSolveAwardedLetter = allModeCasesComplete;
      if (allModeCasesComplete) {
        this.letterAlreadyEarned = true;
      }
      this.cb.onPlaySfx(allModeCasesComplete ? 'lab_victory' : 'chime');
      this.cb.onCaseSolved(
        allModeCasesComplete ? 'G' : null,
        this.labScore,
        this.activeCase.id,
        modeCompleted,
        modeTotal
      );
      this.setFeedback(
        allModeCasesComplete
          ? `All ${modeTotal} Cases Completed! ${this.activeCase.pearlEn}`
          : `Diagnosis Confirmed (${modeCompleted}/${modeTotal})! ${this.activeCase.pearlEn}`,
        this.activeCase.pearlTh,
        'success'
      );
      this.rerender();
    } else {
      this.cb.onPlaySfx('wrong_choice');
      this.labScore = Math.max(0, this.labScore - 20);
      if (this.scoreValEl) this.scoreValEl.textContent = String(this.labScore);
      this.setFeedback(
        'Not quite — re-check the Patient Case Vignette, specimen prep method, and the fungal morphology you spotted!',
        'ยังไม่ถูกต้อง — ลองเทียบอาการผู้ป่วย ชนิดสิ่งส่งตรวจ วิธีเตรียมสไลด์ และลักษณะเชื้อราที่พบอีกครั้ง',
        'error'
      );
      this.renderFeedbackOnly();
    }
  }

  private mount(parent: HTMLElement): void {
    this.close();
    const wrap = document.createElement('div');
    wrap.className = 'modal-backdrop lab2-backdrop';
    wrap.id = 'room2-lab-modal';
    parent.appendChild(wrap);
    this.container = wrap;
    this.rerender();
  }

  private updateLiveGaugeDOM(): void {
    const tempRounded = Math.round(this.temperature);
    const inZone = this.temperature >= 50 && this.temperature <= 70;
    const isDanger = this.temperature > 70;

    if (this.tempBarFillEl) {
      const pct = Math.min(100, Math.max(0, ((this.temperature - 20) / 70) * 100));
      this.tempBarFillEl.style.width = `${pct.toFixed(1)}%`;
      this.tempBarFillEl.classList.toggle('in-zone', inZone);
      this.tempBarFillEl.classList.toggle('danger', isDanger);
    }
    if (this.tempValueEl) {
      const stateTag = isDanger ? ' • OVERHEAT!' : inZone ? ' • OPTIMAL' : '';
      this.tempValueEl.textContent = `${tempRounded}°C${stateTag}`;
      this.tempValueEl.classList.toggle('in-zone', inZone);
      this.tempValueEl.classList.toggle('danger', isDanger);
    }
    if (this.warmProgFillEl) {
      this.warmProgFillEl.style.width = `${Math.round(this.warmProgress * 100)}%`;
    }
    if (this.warmStatusEl) {
      this.warmStatusEl.textContent =
        this.warmProgress >= 1
          ? 'Keratin Cleared! (100%)'
          : inZone
            ? `Clearing keratin... ${Math.round(this.warmProgress * 100)}%`
            : `Hold in green 50–70°C zone (${Math.round(this.warmProgress * 100)}%)`;
    }
    if (this.ocularBannerEl && this.step === 'bench_steps' && this.selectedPrep === 'koh' && this.reagentApplied && this.warmProgress < 1) {
      if (this.temperature > 76 || this.overheatFlash > 0.1) {
        this.ocularBannerEl.textContent = 'OVERHEAT WARNING (>80°C BOIL!)';
        this.ocularBannerEl.className = 'lab2-ocular-banner danger';
      } else {
        this.ocularBannerEl.textContent = '50–70°C OPTIMAL CLEAR ZONE';
        this.ocularBannerEl.className = 'lab2-ocular-banner optimal';
      }
    }
  }

  private renderFeedbackOnly(): void {
    if (!this.container) return;
    const fb = this.container.querySelector('#lab2-feedback');
    if (fb) {
      fb.className = `lab2-feedback ${this.feedbackType}`;
      fb.innerHTML = `
        <div class="lab2-fb-en">${this.feedbackMsg}</div>
        ${this.showThaiHints && this.feedbackTh ? `<div class="lab2-fb-th">${this.feedbackTh}</div>` : ''}
      `;
    }
    const mobileToast = this.container.querySelector('#lab2-mobile-toast');
    if (mobileToast) {
      const showToast = this.feedbackType === 'error' || this.feedbackType === 'warn';
      mobileToast.className = `lab2-mobile-toast ${this.feedbackType}${showToast ? ' visible' : ''}`;
      mobileToast.innerHTML = `<span class="lab2-mobile-toast-text">${this.feedbackMsg}</span>`;
    }
  }

  private getCurrentStepNumber(): number {
    if (this.step === 'prep_select') return 1;
    if (this.step === 'bench_steps') return 2;
    if (this.step === 'spot_fungi') return 3;
    return 4;
  }

  private renderMobilePanelBar(foundCount: number, totalFungi: number): string {
    const isCase = this.mobilePanel === 'case';
    const isScope = this.mobilePanel === 'scope';
    const isDiagnose = this.mobilePanel === 'diagnose';
    const isQuizOrSolved = this.step === 'final_quiz' || this.step === 'solved';

    let rightControls = '';
    if (isCase) {
      if (this.step === 'prep_select') {
        rightControls = `<span class="lab2-mobile-stage-badge">STEP 1 • CASE &amp; PREP</span>`;
      } else {
        rightControls = `<span class="lab2-mobile-stage-badge">${this.mobileCaseSubPage === 'vignette' ? 'PAGE 1/2 • CASE' : 'PAGE 2/2 • PROTOCOL'}</span>`;
      }
    } else if (isScope) {
      if (this.step === 'prep_select') {
        rightControls = `<button type="button" class="lab2-mobile-nav-btn primary" data-mobile-nav="case">← Select Prep</button>`;
      } else if (isQuizOrSolved) {
        rightControls = `<button type="button" class="lab2-mobile-nav-btn primary" data-mobile-nav="diagnose">${this.step === 'solved' ? 'Results →' : 'Diagnose →'}</button>`;
      } else if (this.step === 'spot_fungi') {
        rightControls = `<span class="lab2-mobile-stage-badge optimal">SPOT ${foundCount}/${totalFungi}</span>`;
      } else {
        rightControls = `<span class="lab2-mobile-stage-badge">${this.selectedPrep === 'koh' ? '10% KOH BENCH' : '0.9% SALINE BENCH'}</span>`;
      }
    } else if (isDiagnose) {
      rightControls = `<button type="button" class="lab2-mobile-nav-btn secondary" data-mobile-nav="scope">← Scope</button>`;
    }

    return `
      <div class="lab2-mobile-bar" role="navigation" aria-label="Lab 2 Mobile Panels">
        <button
          type="button"
          class="lab2-mobile-case-pill ${isCase ? 'active' : ''}"
          id="lab2-mobile-case-btn"
          aria-pressed="${isCase ? 'true' : 'false'}"
        >Case / Info</button>
        <div class="lab2-mobile-bar-right">${rightControls}</div>
      </div>
    `;
  }

  private renderMobileCasePanelFooter(): string {
    if (this.step === 'prep_select') return '';
    const isKoh = this.selectedPrep === 'koh';
    const isQuizOrSolved = this.step === 'final_quiz' || this.step === 'solved';
    const summaryHtml =
      this.step !== 'bench_steps'
        ? `
        <div class="lab2-card lab2-mobile-protocol-summary">
          <h3 class="lab2-card-title">3-STEP BENCH SUMMARY (${isKoh ? '10% KOH' : '0.9% SALINE'})</h3>
          <ol class="lab2-protocol-list">
            <li class="done">Apply ${isKoh ? '10% KOH drop' : '0.9% Normal Saline drop'}.</li>
            <li class="done">${isKoh ? 'Warm gently in 50–70°C zone to clear keratin.' : 'Place glass coverslip gently (no heat).'}</li>
            <li class="${isQuizOrSolved ? 'done' : 'current'}">Tune contrast &amp; spot all true fungal structures.</li>
          </ol>
        </div>
        `
        : '';

    const ctaButtons =
      this.mobileCaseSubPage === 'vignette'
        ? `<button type="button" class="lab2-mobile-cta-btn primary" data-mobile-case-page="protocol">Next: Bench Protocol →</button>`
        : `
          <button type="button" class="lab2-mobile-cta-btn secondary" data-mobile-case-page="vignette">← Prev: Case</button>
          <button type="button" class="lab2-mobile-cta-btn primary" data-mobile-nav="${isQuizOrSolved ? 'diagnose' : 'scope'}">${isQuizOrSolved ? (this.step === 'solved' ? 'Results →' : 'Diagnose →') : 'Prep &amp; Scope →'}</button>
        `;

    return `
      ${summaryHtml}
      <div class="lab2-mobile-panel-cta">
        ${ctaButtons}
      </div>
    `;
  }

  private rerender(): void {
    if (!this.container) return;

    const foundCount = this.items.filter((i) => i.isFungus && i.found).length;
    const totalFungi = this.items.filter((i) => i.isFungus).length;
    const stepNum = this.getCurrentStepNumber();
    const benchReady =
      this.selectedPrep === 'koh'
        ? this.reagentApplied && this.warmProgress >= 1
        : this.reagentApplied && this.coverslipPlaced;
    const banner = this.getOcularBannerText(foundCount, totalFungi);

    const modeCompleted = this.getModeCompletedCount();
    const modeTotal = this.getModeTotalCases();
    const hasDock = this.step === 'bench_steps' || this.step === 'spot_fungi';
    const showToast = this.feedbackType === 'error' || this.feedbackType === 'warn';

    this.container.innerHTML = `
      <div class="lab2-panel ${hasDock ? 'has-dock' : ''}" data-mobile-panel="${this.mobilePanel}" data-mobile-case-page="${this.mobileCaseSubPage}" data-step="${this.step}">
        <div class="lab2-header">
          <div class="lab2-hud-left">
            <span class="lab2-room-pill">LAB 2</span>
            <h2 class="lab2-title">CLINICAL MICROSCOPY</h2>
            <div class="lab2-stat-strip">
              <span class="lab2-hud-badge score">SCORE <strong id="lab2-score-val">${this.labScore}</strong></span>
              <span class="lab2-hud-badge combo"><strong id="lab2-combo-val">x${Math.max(1, this.comboStreak)}</strong></span>
              <span class="lab2-hud-badge spotted">FUNGI <strong id="lab2-found-count">${foundCount}/${totalFungi}</strong></span>
              <span class="lab2-hud-badge case-badge">${this.activeCase.caseCode}</span>
            </div>
          </div>
          <div class="lab2-header-controls">
            <div class="lab2-mode-switch" role="group" aria-label="Difficulty Mode">
              <button type="button" class="lab2-mode-btn ${this.difficulty === 'beginner' ? 'active' : ''}" data-diff="beginner">BEGINNER</button>
              <button type="button" class="lab2-mode-btn ${this.difficulty === 'expert' ? 'active' : ''}" data-diff="expert">EXPERT</button>
            </div>
            <button type="button" class="lab2-th-btn ${this.showThaiHints ? 'active' : ''}" id="lab2-th-toggle">
              TH HINT / ไทย
            </button>
            <button type="button" class="lab2-util-btn" id="lab2-mute-btn">${this.isMuted ? 'SOUND OFF' : 'SOUND ON'}</button>
            <button type="button" class="lab2-close-btn" id="lab2-exit-btn">EXIT (ESC)</button>
          </div>
        </div>

        <div class="lab2-stepper">
          <span class="lab2-step-chip ${stepNum >= 1 ? 'active' : ''} ${stepNum > 1 ? 'done' : ''}">1. PREP</span>
          <span class="lab2-step-chip ${stepNum >= 2 ? 'active' : ''} ${stepNum > 2 ? 'done' : ''}">2. BENCH</span>
          <span class="lab2-step-chip ${stepNum >= 3 ? 'active' : ''} ${stepNum > 3 ? 'done' : ''}">3. SPOT FUNGI</span>
          <span class="lab2-step-chip ${stepNum >= 4 ? 'active' : ''} ${this.step === 'solved' ? 'done' : ''}">4. DIAGNOSIS</span>
        </div>

        ${this.renderMobilePanelBar(foundCount, totalFungi)}

        <div class="lab2-stage">
          <div class="lab2-ocular-stage">
            <div class="lab2-ocular-banner ${banner.tone}" id="lab2-ocular-banner">${banner.text}</div>
            <div class="lab2-canvas-frame">
              <canvas id="lab2-microscope-canvas" width="720" height="720"></canvas>
            </div>
            <div class="lab2-mobile-toast ${this.feedbackType}${showToast ? ' visible' : ''}" id="lab2-mobile-toast" aria-live="polite">
              <span class="lab2-mobile-toast-text">${this.feedbackMsg}</span>
            </div>
            <div class="lab2-ocular-footer">
              <span class="lab2-mount-pill">${this.selectedPrep === 'koh' ? '10% KOH MOUNT' : this.selectedPrep === 'fresh' ? '0.9% SALINE WET MOUNT' : 'UNPREPARED SLIDE'}</span>
              <span class="lab2-diff-pill">${this.difficulty === 'beginner' ? `BEGINNER • ${modeCompleted}/${modeTotal} CASES` : `EXPERT • ${modeCompleted}/${modeTotal} CASES`}</span>
            </div>
          </div>

          <div class="lab2-side-col">
            <div class="lab2-vignette-card">
              <div class="lab2-vignette-head">
                <span class="lab2-vignette-title">PATIENT CASE VIGNETTE</span>
                <span class="lab2-case-code">${this.activeCase.caseCode}</span>
              </div>
              <div class="lab2-vignette-grid">
                <div class="lab2-vignette-row"><span class="lab2-v-label">Patient &amp; History:</span> ${this.activeCase.patientHistory}</div>
                <div class="lab2-vignette-row"><span class="lab2-v-label">Clinical Presentation:</span> ${this.activeCase.clinicalPresentation}</div>
                <div class="lab2-vignette-row"><span class="lab2-v-label">Specimen Submitted:</span> <span class="lab2-specimen-tag">${this.activeCase.specimenSubmitted}</span></div>
              </div>
              ${
                this.showThaiHints
                  ? `<div class="lab2-th-box"><strong>คำอธิบายเคส (TH):</strong> ${this.activeCase.caseHintTh}</div>`
                  : ''
              }
            </div>

            <div class="lab2-feedback ${this.feedbackType}" id="lab2-feedback">
              <div class="lab2-fb-en">${this.feedbackMsg}</div>
              ${this.showThaiHints && this.feedbackTh ? `<div class="lab2-fb-th">${this.feedbackTh}</div>` : ''}
            </div>

            ${this.renderSideStepCard(benchReady, foundCount, totalFungi)}
            ${this.renderMobileCasePanelFooter()}
          </div>
        </div>

        ${this.renderBottomDock(benchReady, foundCount, totalFungi)}
      </div>
    `;

    this.canvas = this.container.querySelector('#lab2-microscope-canvas');
    this.tempBarFillEl = this.container.querySelector('#lab2-temp-fill');
    this.tempValueEl = this.container.querySelector('#lab2-temp-val');
    this.warmProgFillEl = this.container.querySelector('#lab2-warm-prog');
    this.warmStatusEl = this.container.querySelector('#lab2-warm-status');
    this.contrastValEl = this.container.querySelector('#lab2-contrast-val');
    this.scoreValEl = this.container.querySelector('#lab2-score-val');
    this.comboValEl = this.container.querySelector('#lab2-combo-val');
    this.foundCountEl = this.container.querySelector('#lab2-found-count');
    this.ocularBannerEl = this.container.querySelector('#lab2-ocular-banner');

    this.bindModalListeners();
    this.updateLiveGaugeDOM();
  }

  private renderBeginnerClueSection(label: string, text: string): string {
    if (this.difficulty !== 'beginner') return '';
    if (!this.beginnerClueRevealed) {
      return `
        <div class="lab2-clue-wrap">
          <button
            type="button"
            class="lab2-clue-toggle"
            id="lab2-clue-toggle"
            aria-expanded="false"
          >
            <span class="lab2-clue-icon" aria-hidden="true">?</span>
            <span>Show Clue</span>
          </button>
        </div>
      `;
    }
    return `
      <div class="lab2-guide-tip lab2-clue-revealed" id="lab2-beginner-clue">
        <div class="lab2-clue-body"><strong>${label}:</strong> ${text}</div>
        <button
          type="button"
          class="lab2-clue-hide-btn"
          id="lab2-clue-toggle"
          aria-expanded="true"
          aria-label="Hide Clue"
        >Hide</button>
      </div>
    `;
  }

  private renderSideStepCard(benchReady: boolean, foundCount: number, totalFungi: number): string {
    if (this.step === 'prep_select') {
      return `
        <div class="lab2-card">
          <h3 class="lab2-card-title">STEP 1: SELECT PREPARATION METHOD</h3>
          <p class="lab2-card-sub">Match the clinical specimen above to the right bench microscopy preparation:</p>
          <div class="lab2-prep-choices">
            <button type="button" class="lab2-action-btn koh" id="lab2-prep-koh">
              <strong>10% KOH PREPARATION</strong>
              <span>Clears keratinized skin, nail, hair, or corneal tissue scrapings</span>
            </button>
            <button type="button" class="lab2-action-btn fresh" id="lab2-prep-fresh">
              <strong>FRESH PREPARATION (0.9% SALINE)</strong>
              <span>Gentle wet mount for moist mucosal swabs &amp; exudates (no heating)</span>
            </button>
          </div>
          ${
            this.difficulty === 'beginner'
              ? this.renderBeginnerClueSection(
                  'Beginner Cue',
                  'Skin scrapings need 10% KOH to digest keratin; vaginal swabs use 0.9% Normal Saline wet mount.'
                )
              : `<div class="lab2-guide-tip expert"><strong>Expert Mode:</strong> Unassisted clinical vignette — includes corneal scraping cases &amp; stricter artifact penalties (-15 pts).</div>`
          }
        </div>
      `;
    }

    if (this.step === 'bench_steps') {
      const isKoh = this.selectedPrep === 'koh';
      return `
        <div class="lab2-card lab2-bench-info-card">
          <h3 class="lab2-card-title">STEP 2: BENCH PROTOCOL (${isKoh ? '10% KOH' : '0.9% SALINE'})</h3>
          <p class="lab2-card-sub">
            Use the big arcade bench controls along the bottom bar to prepare your slide:
          </p>
          <ol class="lab2-protocol-list">
            <li class="${this.reagentApplied ? 'done' : 'current'}">
              Apply ${isKoh ? 'a drop of 10% KOH reagent' : 'a drop of 0.9% Normal Saline'} (<strong>Key 1</strong>).
            </li>
            <li class="${(isKoh ? this.warmProgress >= 1 : this.coverslipPlaced) ? 'done' : this.reagentApplied ? 'current' : ''}">
              ${
                isKoh
                  ? 'Hold <strong>Warm Slide</strong> in the green <strong>50–70°C</strong> zone to clear keratin — do not exceed <strong>80°C</strong> (<strong>Space / Key 2</strong>).'
                  : 'Place the glass coverslip gently without air bubbles — no heating needed (<strong>Key 2</strong>).'
              }
            </li>
            <li class="${this.isContrastOptimal() && benchReady ? 'done' : benchReady ? 'current' : ''}">
              Slide the <strong>Contrast</strong> control (or press <strong>← / →</strong>) until translucent fungal walls snap into crisp focus.
            </li>
          </ol>
        </div>
      `;
    }

    if (this.step === 'spot_fungi') {
      return `
        <div class="lab2-card">
          <h3 class="lab2-card-title">STEP 3: SPOT FUNGAL STRUCTURES (${foundCount}/${totalFungi})</h3>
          <p class="lab2-card-sub">
            Click or tap all <strong>${totalFungi} true fungal structures</strong> inside the big microscope circle. Avoid look-alike debris (air bubbles, oil droplets, lint fibers, squamous cells)!
          </p>
          ${
            this.difficulty === 'beginner'
              ? this.renderBeginnerClueSection('Beginner Clue', this.activeCase.morphologyHintEn)
              : `<div class="lab2-guide-tip expert"><strong>Expert Optics:</strong> Subtle refractile walls — look for septa, budding, or pinched constrictions. Debris penalty: -15 pts.</div>`
          }
          ${
            this.showThaiHints
              ? `<div class="lab2-th-box"><strong>จุดสังเกตเชื้อรา (TH):</strong> ${this.activeCase.morphologyHintTh}</div>`
              : ''
          }
        </div>
      `;
    }

    if (this.step === 'final_quiz') {
      return `
        <div class="lab2-card">
          <h3 class="lab2-card-title">STEP 4: FINAL CLINICAL DIAGNOSIS</h3>
          <p class="lab2-card-sub">
            Correlate the Patient Case Vignette, specimen prep, and microscopy findings to select the diagnosis:
          </p>
          <div class="lab2-quiz-list">
            ${LAB2_DIAGNOSIS_OPTIONS.map(
              (opt, idx) => `
              <button type="button" class="lab2-quiz-btn" data-opt-idx="${idx}">${opt}</button>
            `
            ).join('')}
          </div>
          ${
            this.showThaiHints
              ? `<div class="lab2-th-box"><strong>คำใบ้การวินิจฉัย (TH):</strong> ${this.activeCase.morphologyHintTh}</div>`
              : ''
          }
        </div>
      `;
    }

    // Solved state!
    const modeCompleted = this.getModeCompletedCount();
    const modeTotal = this.getModeTotalCases();
    const modeLabel = this.difficulty === 'beginner' ? 'Beginner' : 'Expert';
    const remaining = Math.max(0, modeTotal - modeCompleted);

    if (this.lastSolveAwardedLetter) {
      return `
        <div class="lab2-card lab2-solved-card">
          <div class="lab2-letter-badge">
            <span class="lab2-letter-tile">G</span>
            <div>
              <div class="lab2-letter-title">LETTER "G" EARNED!</div>
              <div class="lab2-letter-sub">All ${modeTotal} ${modeLabel} cases completed! Added to your loose Treehouse Letter Badges in the HUD &amp; Journal (J)</div>
            </div>
          </div>
          <div class="lab2-pearl-box">
            <strong>Clinical Correlation:</strong> ${this.activeCase.diagnosisOption}
            <p>${this.activeCase.pearlEn}</p>
            ${this.showThaiHints ? `<p class="lab2-fb-th">${this.activeCase.pearlTh}</p>` : ''}
          </div>
          <div class="lab2-solved-actions">
            <button type="button" class="lab2-next-btn" id="lab2-play-another">PLAY ANOTHER CASE</button>
            <button type="button" class="lab2-return-btn" id="lab2-return-btn">RETURN TO TREEHOUSE</button>
          </div>
        </div>
      `;
    }

    return `
      <div class="lab2-card lab2-solved-card">
        <div class="lab2-progress-badge">
          <span class="lab2-progress-tile">${modeCompleted}/${modeTotal}</span>
          <div>
            <div class="lab2-letter-title">DIAGNOSIS CONFIRMED!</div>
            <div class="lab2-letter-sub">
              ${remaining === 1 ? '1 more case remaining' : `${remaining} more cases remaining`} in ${modeLabel} mode — continue to the next case!
            </div>
          </div>
        </div>
        <div class="lab2-pearl-box">
          <strong>Clinical Correlation:</strong> ${this.activeCase.diagnosisOption}
          <p>${this.activeCase.pearlEn}</p>
          ${this.showThaiHints ? `<p class="lab2-fb-th">${this.activeCase.pearlTh}</p>` : ''}
        </div>
        <div class="lab2-solved-actions">
          <button type="button" class="lab2-next-btn" id="lab2-play-another">NEXT CASE (${modeCompleted + 1}/${modeTotal})</button>
          <button type="button" class="lab2-return-btn" id="lab2-return-btn">RETURN TO TREEHOUSE</button>
        </div>
      </div>
    `;
  }

  private renderBottomDock(benchReady: boolean, foundCount: number, totalFungi: number): string {
    if (this.step === 'bench_steps') {
      const isKoh = this.selectedPrep === 'koh';
      const clearPct = Math.round(this.warmProgress * 100);
      return `
        <div class="lab2-dock ${isKoh ? 'koh-dock' : 'fresh-dock'}">
          <button type="button" class="lab2-dock-btn ${this.reagentApplied ? 'done' : 'ready'}" id="lab2-btn-drop" ${this.reagentApplied ? 'disabled' : ''}>
            <span class="lab2-dock-btn-title">${this.reagentApplied ? (isKoh ? 'KOH APPLIED' : 'SALINE APPLIED') : (isKoh ? '1. APPLY KOH DROP' : '1. APPLY SALINE')}</span>
            <span class="lab2-dock-btn-sub">${this.reagentApplied ? 'Done ✓' : '<span class="desktop-only-text">Press [1] or Tap</span><span class="touch-only-text">Tap to Drop</span>'}</span>
          </button>

          ${
            isKoh
              ? `
            <button type="button" class="lab2-dock-btn warm ${this.warmProgress >= 1 ? 'done' : this.reagentApplied ? 'ready' : ''}" id="lab2-btn-warm" ${!this.reagentApplied || this.warmProgress >= 1 ? 'disabled' : ''}>
              <span class="lab2-dock-btn-title">${this.warmProgress >= 1 ? 'SLIDE CLEARED!' : '2. WARM SLIDE'}</span>
              <span class="lab2-dock-btn-sub">${this.warmProgress >= 1 ? 'Keratin 100% Clear' : '<span class="desktop-only-text">Hold [SPACE] / [2]</span><span class="touch-only-text">Hold to 50–70°C</span>'}</span>
            </button>

            <div class="lab2-dock-widget lab2-thermo-widget ${!this.reagentApplied ? 'locked' : this.warmProgress >= 1 ? 'done' : ''}">
              <div class="lab2-dock-top">
                <span class="lab2-dock-label">TEMP (°C)</span>
                <strong class="lab2-dock-val" id="lab2-temp-val">${Math.round(this.temperature)}°C</strong>
              </div>
              <div class="lab2-thermo-track">
                <div class="lab2-thermo-green" title="Target 50–70°C zone"></div>
                <div class="lab2-thermo-red" title="Overheat >80°C"></div>
                <div class="lab2-thermo-fill" id="lab2-temp-fill"></div>
              </div>
              <div class="lab2-thermo-labels">
                <span>20°C</span>
                <span class="green-lbl">50–70°C TARGET</span>
                <span class="red-lbl">&gt;80°C BOIL!</span>
              </div>
              <div class="lab2-warm-prog-row">
                <div class="lab2-warm-prog-track">
                  <div class="lab2-warm-prog-fill" id="lab2-warm-prog" style="width:${clearPct}%"></div>
                </div>
                <span class="lab2-warm-status" id="lab2-warm-status">Hold in green 50–70°C zone (${clearPct}%)</span>
              </div>
            </div>
            `
              : `
            <button type="button" class="lab2-dock-btn warm ${this.coverslipPlaced ? 'done' : this.reagentApplied ? 'ready' : ''}" id="lab2-btn-coverslip" ${!this.reagentApplied || this.coverslipPlaced ? 'disabled' : ''}>
              <span class="lab2-dock-btn-title">${this.coverslipPlaced ? 'COVERSLIP PLACED' : '2. PLACE COVERSLIP'}</span>
              <span class="lab2-dock-btn-sub">${this.coverslipPlaced ? 'No Bubbles ✓' : '<span class="desktop-only-text">Press [2] • No Heat</span><span class="touch-only-text">Tap • No Heat</span>'}</span>
            </button>
            `
          }

          <div class="lab2-dock-widget lab2-contrast-widget ${benchReady ? 'ready' : 'locked'}">
            <div class="lab2-dock-top">
              <label class="lab2-dock-label" for="lab2-contrast-slider">CONTRAST <span class="desktop-only-text">(←/→)</span></label>
              <strong class="lab2-dock-val ${this.isContrastOptimal() ? 'optimal' : ''}" id="lab2-contrast-val">${this.formatContrastLabel(this.contrast)}</strong>
            </div>
            <div class="lab2-slider-wrap">
              <div class="lab2-slider-opt-zone" title="Optimal Contrast (52–86%)"></div>
              <input type="range" id="lab2-contrast-slider" min="0" max="100" value="${Math.round(this.contrast)}" ${benchReady ? '' : 'disabled'} />
            </div>
            <div class="lab2-contrast-hint">
              ${benchReady ? 'Slide into the mint zone (52–86%) for sharp fungal walls' : 'Finish steps 1 & 2 to unlock contrast'}
            </div>
          </div>
        </div>
      `;
    }

    if (this.step === 'spot_fungi') {
      return `
        <div class="lab2-dock spot-dock">
          <div class="lab2-dock-pill-info">
            <span class="lab2-dock-label">PREP STATUS</span>
            <strong>${this.selectedPrep === 'koh' ? '10% KOH CLEARED ✓' : '0.9% SALINE MOUNT ✓'}</strong>
          </div>
          <div class="lab2-dock-pill-info">
            <span class="lab2-dock-label">TARGETS SPOTTED</span>
            <strong>${foundCount} / ${totalFungi} FUNGAL STRUCTURES</strong>
          </div>
          <div class="lab2-mobile-spot-bar">
            <div class="lab2-mobile-spot-row">
              <span class="lab2-mobile-spot-prompt">Tap all <strong>${totalFungi} fungi</strong> in scope (${foundCount}/${totalFungi})</span>
              ${
                this.difficulty === 'beginner'
                  ? `<button type="button" class="lab2-mobile-clue-pill" data-clue-toggle="1">${this.beginnerClueRevealed ? 'Hide Clue' : '? Clue'}</button>`
                  : `<span class="lab2-mobile-expert-tag">EXPERT (-15)</span>`
              }
            </div>
            ${
              this.difficulty === 'beginner' && this.beginnerClueRevealed
                ? `<div class="lab2-mobile-clue-text"><strong>Clue:</strong> ${this.activeCase.morphologyHintEn}</div>`
                : ''
            }
            ${
              this.showThaiHints
                ? `<div class="lab2-mobile-clue-th">${this.activeCase.morphologyHintTh}</div>`
                : ''
            }
          </div>
          <div class="lab2-dock-widget lab2-contrast-widget ready">
            <div class="lab2-dock-top">
              <label class="lab2-dock-label" for="lab2-contrast-slider">FINE-TUNE CONTRAST <span class="desktop-only-text">(←/→)</span></label>
              <strong class="lab2-dock-val ${this.isContrastOptimal() ? 'optimal' : ''}" id="lab2-contrast-val">${this.formatContrastLabel(this.contrast)}</strong>
            </div>
            <div class="lab2-slider-wrap">
              <div class="lab2-slider-opt-zone" title="Optimal Contrast (52–86%)"></div>
              <input type="range" id="lab2-contrast-slider" min="0" max="100" value="${Math.round(this.contrast)}" />
            </div>
          </div>
        </div>
      `;
    }

    return '';
  }

  private bindModalListeners(): void {
    if (!this.container) return;

    this.container.querySelector('#lab2-mobile-case-btn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.setWarmingHeld(false);
      if (this.mobilePanel === 'case') {
        this.mobilePanel =
          this.step === 'final_quiz' || this.step === 'solved' ? 'diagnose' : 'scope';
      } else {
        this.mobilePanel = 'case';
        this.mobileCaseSubPage = 'vignette';
      }
      this.cb.onPlaySfx('lens');
      this.rerender();
    });

    this.container.querySelectorAll('[data-mobile-case-page]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const page = (btn as HTMLElement).dataset.mobileCasePage;
        if (page === 'vignette' || page === 'protocol') {
          this.setWarmingHeld(false);
          this.mobileCaseSubPage = page;
          this.cb.onPlaySfx('lens');
          this.rerender();
        }
      });
    });

    this.container.querySelectorAll('[data-mobile-nav]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const target = (btn as HTMLElement).dataset.mobileNav as Lab2MobilePanel | undefined;
        if (target === 'case' || target === 'scope' || target === 'diagnose') {
          this.setWarmingHeld(false);
          this.mobilePanel = target;
          this.cb.onPlaySfx('lens');
          this.rerender();
        }
      });
    });

    this.container.querySelectorAll('.lab2-mode-btn').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const nextDiff = (btn as HTMLElement).dataset.diff === 'expert' ? 'expert' : 'beginner';
        if (nextDiff !== this.difficulty) {
          this.cb.onPlaySfx('lens');
          this.startNewCase(nextDiff, null);
          this.rerender();
        }
      });
    });

    this.container.querySelector('#lab2-th-toggle')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.showThaiHints = !this.showThaiHints;
      this.cb.onPlaySfx('lens');
      this.rerender();
    });

    this.container.querySelectorAll('#lab2-clue-toggle, [data-clue-toggle="1"]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (this.difficulty !== 'beginner') return;
        this.beginnerClueRevealed = !this.beginnerClueRevealed;
        this.cb.onPlaySfx('lens');
        this.rerender();
      });
    });

    const muteBtn = this.container.querySelector('#lab2-mute-btn');
    muteBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.isMuted = this.cb.onToggleMute();
      muteBtn.textContent = this.isMuted ? 'SOUND OFF' : 'SOUND ON';
    });

    this.container.querySelector('#lab2-exit-btn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.cb.onClose();
    });

    this.container.querySelector('#lab2-return-btn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.cb.onClose();
    });

    this.container.querySelector('#lab2-play-another')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.cb.onPlaySfx('lens');
      this.startNewCase(this.difficulty, this.activeCase.id);
      this.rerender();
    });

    this.container.querySelector('#lab2-prep-koh')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.selectPrep('koh');
    });

    this.container.querySelector('#lab2-prep-fresh')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.selectPrep('fresh');
    });

    this.container.querySelector('#lab2-btn-drop')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.applyReagentDrop();
    });

    this.container.querySelector('#lab2-btn-coverslip')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.placeCoverslip();
    });

    const warmBtn = this.container.querySelector('#lab2-btn-warm') as HTMLElement | null;
    if (warmBtn) {
      warmBtn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.setWarmingHeld(true);
        warmBtn.classList.add('holding');
      });
      const stopWarm = (e: Event) => {
        e.stopPropagation();
        this.setWarmingHeld(false);
        warmBtn.classList.remove('holding');
      };
      warmBtn.addEventListener('pointerup', stopWarm);
      warmBtn.addEventListener('pointercancel', stopWarm);
      warmBtn.addEventListener('pointerleave', stopWarm);
    }

    const contrastSlider = this.container.querySelector('#lab2-contrast-slider') as HTMLInputElement | null;
    if (contrastSlider) {
      contrastSlider.addEventListener('input', (e) => {
        e.stopPropagation();
        this.onContrastChange(Number(contrastSlider.value));
      });
    }

    this.canvas?.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.handleCanvasClick(e.clientX, e.clientY);
    });

    this.container.querySelectorAll('.lab2-quiz-btn').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const idx = Number((btn as HTMLElement).dataset.optIdx);
        const opt = LAB2_DIAGNOSIS_OPTIONS[idx];
        if (opt) this.submitDiagnosis(opt);
      });
    });
  }

  // Debug / automated verification helpers
  public getDebugState() {
    return {
      difficulty: this.difficulty,
      showThaiHints: this.showThaiHints,
      beginnerClueRevealed: this.beginnerClueRevealed,
      step: this.step,
      mobilePanel: this.mobilePanel,
      mobileCaseSubPage: this.mobileCaseSubPage,
      caseId: this.activeCase.id,
      requiredPrep: this.activeCase.requiredPrep,
      selectedPrep: this.selectedPrep,
      reagentApplied: this.reagentApplied,
      coverslipPlaced: this.coverslipPlaced,
      warmProgress: Math.round(this.warmProgress * 100) / 100,
      temperature: Math.round(this.temperature),
      contrast: this.contrast,
      labScore: this.labScore,
      casesSolvedCount: this.casesSolvedCount,
      modeCompletedCount: this.getModeCompletedCount(),
      modeTotalCases: this.getModeTotalCases(),
      letterAlreadyEarned: this.letterAlreadyEarned,
      lastSolveAwardedLetter: this.lastSolveAwardedLetter,
      casePoolSize: LAB2_CASES.filter((c) => c.allowedDifficulties.includes(this.difficulty)).length,
    };
  }
}
