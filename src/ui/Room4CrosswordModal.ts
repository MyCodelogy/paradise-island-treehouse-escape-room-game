import { SfxName } from '../audio/SoundManager';
import {
  buildCrosswordGrid,
  CROSSWORD_COLS,
  CROSSWORD_ROWS,
  CrosswordCellDef,
  CrosswordDirection,
  CrosswordWordDef,
  getWordCells,
  ROOM4_CROSSWORD_WORDS,
} from '../data/room4CrosswordData';

export interface Room4CrosswordCallbacks {
  onClose(): void;
  onToggleMute(): boolean;
  onPlaySfx(name: SfxName, rate?: number): void;
  onComplete(bonusScore: number): void;
}

type CrosswordStage = 'puzzle' | 'victory';
type CrosswordMobileTab = 'grid' | 'clues' | 'tools';

const MOBILE_KEYS_ROW1 = ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'];
const MOBILE_KEYS_ROW2 = ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'];
const MOBILE_KEYS_ROW3 = ['Z', 'X', 'C', 'V', 'B', 'N', 'M', '⌫'];

export class Room4CrosswordModal {
  private cb: Room4CrosswordCallbacks;
  private overlayEl: HTMLElement | null = null;
  private isOpen = false;
  private isMuted = false;

  private readonly grid: CrosswordCellDef[][];
  private entries: Record<string, string> = {};
  private cellStatus: Record<string, 'correct' | 'wrong'> = {};
  private activeRow = 0;
  private activeCol = 0;
  private activeDir: CrosswordDirection = 'across';

  private stage: CrosswordStage = 'puzzle';
  private mobileTab: CrosswordMobileTab = 'grid';
  private mobileClueDir: CrosswordDirection = 'across';
  private showThaiHint = false;
  private showStudyHint = false;
  private showOnScreenKeys = false;
  private keypadUserToggled = false;
  private statusBanner = 'Select any clue or cell and type to solve all 8 mycology terms!';
  private statusKind: 'info' | 'ok' | 'err' = 'info';

  private completed = false;
  private bonusAwarded = false;

  constructor(callbacks: Room4CrosswordCallbacks) {
    this.cb = callbacks;
    this.grid = buildCrosswordGrid();
    this.showOnScreenKeys = this.shouldDefaultOnScreenKeys();
  }

  private shouldDefaultOnScreenKeys(): boolean {
    if (typeof window === 'undefined') return false;
    return (
      window.innerWidth < 768 ||
      Boolean(window.matchMedia?.('(pointer: coarse)').matches) ||
      navigator.maxTouchPoints > 0
    );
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
    this.stage = 'puzzle';
    this.mobileTab = 'grid';
    this.mobileClueDir = 'across';
    this.entries = {};
    this.cellStatus = {};
    this.activeRow = 0;
    this.activeCol = 0;
    this.activeDir = 'across';
    this.showStudyHint = false;
    this.statusBanner = 'Select any clue or cell and type to solve all 8 mycology terms!';
    this.statusKind = 'info';
  }

  public open(mountRoot: HTMLElement, isMuted: boolean, alreadyCompleted: boolean): void {
    if (this.isOpen) return;
    this.isOpen = true;
    this.isMuted = isMuted;
    this.mobileTab = 'grid';
    if (!this.keypadUserToggled) {
      this.showOnScreenKeys = this.shouldDefaultOnScreenKeys();
    }
    if (alreadyCompleted) {
      this.completed = true;
      this.bonusAwarded = true;
    }

    const overlay = document.createElement('div');
    overlay.className = 'cw-modal-backdrop';
    overlay.id = 'room4-crossword-modal';
    mountRoot.appendChild(overlay);
    this.overlayEl = overlay;

    // Preload celebration artwork
    const preloadImg = new Image();
    preloadImg.src = 'assets/illustrations/breezy_bedroom_badge.jpg';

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

  public completeAllForTest(): void {
    for (let r = 0; r < CROSSWORD_ROWS; r++) {
      for (let c = 0; c < CROSSWORD_COLS; c++) {
        const sol = this.grid[r][c].solution;
        if (sol) {
          this.entries[this.cellKey(r, c)] = sol;
          this.cellStatus[this.cellKey(r, c)] = 'correct';
        }
      }
    }
    this.finishCrossword();
    if (this.isOpen) {
      this.render();
    }
  }

  private cellKey(r: number, c: number): string {
    return `${r},${c}`;
  }

  private getWordById(id: string): CrosswordWordDef | undefined {
    return ROOM4_CROSSWORD_WORDS.find((w) => w.id === id);
  }

  private getActiveWord(): CrosswordWordDef {
    const cell = this.grid[this.activeRow]?.[this.activeCol];
    if (cell && cell.wordIds.length > 0) {
      const matchingDir = cell.wordIds
        .map((id) => this.getWordById(id)!)
        .find((w) => w.direction === this.activeDir);
      if (matchingDir) return matchingDir;
      const first = this.getWordById(cell.wordIds[0])!;
      this.activeDir = first.direction;
      return first;
    }
    return ROOM4_CROSSWORD_WORDS[0];
  }

  private isWordSolved(w: CrosswordWordDef): boolean {
    const cells = getWordCells(w);
    for (let i = 0; i < cells.length; i++) {
      const key = this.cellKey(cells[i].row, cells[i].col);
      if ((this.entries[key] || '') !== w.answer[i]) {
        return false;
      }
    }
    return true;
  }

  private getSolvedWordCount(): number {
    let count = 0;
    for (const w of ROOM4_CROSSWORD_WORDS) {
      if (this.isWordSolved(w)) count++;
    }
    return count;
  }

  private checkForFullCompletion(): boolean {
    if (this.getSolvedWordCount() === ROOM4_CROSSWORD_WORDS.length) {
      for (let r = 0; r < CROSSWORD_ROWS; r++) {
        for (let c = 0; c < CROSSWORD_COLS; c++) {
          if (this.grid[r][c].solution) {
            this.cellStatus[this.cellKey(r, c)] = 'correct';
          }
        }
      }
      this.finishCrossword();
      return true;
    }
    return false;
  }

  private finishCrossword(): void {
    this.stage = 'victory';
    this.completed = true;
    const bonusScore = this.bonusAwarded ? 120 : 260;
    this.bonusAwarded = true;
    this.cb.onPlaySfx('lab_victory');
    this.cb.onComplete(bonusScore);
  }

  private selectCell(r: number, c: number, toggleIfSame = true): void {
    const cell = this.grid[r]?.[c];
    if (!cell || !cell.solution) return;

    if (toggleIfSame && this.activeRow === r && this.activeCol === c && cell.wordIds.length > 1) {
      this.activeDir = this.activeDir === 'across' ? 'down' : 'across';
    } else {
      this.activeRow = r;
      this.activeCol = c;
      const hasCurrentDir = cell.wordIds.some((id) => this.getWordById(id)?.direction === this.activeDir);
      if (!hasCurrentDir && cell.wordIds.length > 0) {
        this.activeDir = this.getWordById(cell.wordIds[0])!.direction;
      }
    }
    this.mobileClueDir = this.activeDir;
    this.showStudyHint = false;
    this.cb.onPlaySfx('coverslip', 1.12);
    this.render();
  }

  private selectWord(w: CrosswordWordDef, returnToGrid = false): void {
    this.activeDir = w.direction;
    this.mobileClueDir = w.direction;
    const cells = getWordCells(w);
    // Focus first empty cell in the word, or start of word if full
    const firstEmpty = cells.find((pt) => !this.entries[this.cellKey(pt.row, pt.col)]);
    const target = firstEmpty ?? cells[0];
    this.activeRow = target.row;
    this.activeCol = target.col;
    this.showStudyHint = false;
    if (returnToGrid) {
      this.mobileTab = 'grid';
    }
    this.cb.onPlaySfx('coverslip', 1.05);
    this.render();
  }

  private cycleActiveWord(step = 1): void {
    const active = this.getActiveWord();
    const idx = ROOM4_CROSSWORD_WORDS.findIndex((w) => w.id === active.id);
    const nextIdx = (idx + step + ROOM4_CROSSWORD_WORDS.length) % ROOM4_CROSSWORD_WORDS.length;
    this.selectWord(ROOM4_CROSSWORD_WORDS[nextIdx], false);
  }

  private inputLetter(letter: string): void {
    if (this.stage !== 'puzzle') return;
    const ch = letter.toUpperCase();
    if (!/^[A-Z]$/.test(ch)) return;

    const key = this.cellKey(this.activeRow, this.activeCol);
    const cell = this.grid[this.activeRow]?.[this.activeCol];
    if (!cell || !cell.solution) return;

    this.entries[key] = ch;
    delete this.cellStatus[key];
    this.cb.onPlaySfx('coverslip', 1.24);

    if (this.checkForFullCompletion()) {
      this.render();
      return;
    }

    // Auto-advance along the active word
    const activeWord = this.getActiveWord();
    const cells = getWordCells(activeWord);
    const idx = cells.findIndex((pt) => pt.row === this.activeRow && pt.col === this.activeCol);
    if (idx >= 0 && idx < cells.length - 1) {
      // Advance to next empty cell in word if available, otherwise next cell
      const nextEmpty = cells.slice(idx + 1).find((pt) => !this.entries[this.cellKey(pt.row, pt.col)]);
      const next = nextEmpty ?? cells[idx + 1];
      this.activeRow = next.row;
      this.activeCol = next.col;
    }

    // Check if the just-completed word is now solved for pleasant chime feedback
    if (this.isWordSolved(activeWord)) {
      for (const pt of cells) {
        this.cellStatus[this.cellKey(pt.row, pt.col)] = 'correct';
      }
      this.statusBanner = `Word ${activeWord.number} ${activeWord.direction.toUpperCase()} (${activeWord.answer}) solved! (${this.getSolvedWordCount()}/${ROOM4_CROSSWORD_WORDS.length})`;
      this.statusKind = 'ok';
      this.cb.onPlaySfx('chime', 1.08);
    }

    this.render();
  }

  private handleBackspace(): void {
    if (this.stage !== 'puzzle') return;
    const key = this.cellKey(this.activeRow, this.activeCol);
    if (this.entries[key]) {
      delete this.entries[key];
      delete this.cellStatus[key];
      this.cb.onPlaySfx('coverslip', 0.86);
      this.render();
      return;
    }

    const activeWord = this.getActiveWord();
    const cells = getWordCells(activeWord);
    const idx = cells.findIndex((pt) => pt.row === this.activeRow && pt.col === this.activeCol);
    if (idx > 0) {
      const prev = cells[idx - 1];
      this.activeRow = prev.row;
      this.activeCol = prev.col;
      const prevKey = this.cellKey(prev.row, prev.col);
      delete this.entries[prevKey];
      delete this.cellStatus[prevKey];
      this.cb.onPlaySfx('coverslip', 0.86);
      this.render();
    }
  }

  private moveSelection(dr: number, dc: number): void {
    let r = this.activeRow + dr;
    let c = this.activeCol + dc;
    while (r >= 0 && r < CROSSWORD_ROWS && c >= 0 && c < CROSSWORD_COLS) {
      if (this.grid[r][c].solution) {
        this.activeRow = r;
        this.activeCol = c;
        if (dr !== 0 && this.grid[r][c].wordIds.some((id) => this.getWordById(id)?.direction === 'down')) {
          this.activeDir = 'down';
        } else if (dc !== 0 && this.grid[r][c].wordIds.some((id) => this.getWordById(id)?.direction === 'across')) {
          this.activeDir = 'across';
        }
        this.render();
        return;
      }
      r += dr;
      c += dc;
    }
  }

  private checkActiveWord(): void {
    const w = this.getActiveWord();
    const cells = getWordCells(w);
    let wrongCount = 0;
    let emptyCount = 0;
    for (let i = 0; i < cells.length; i++) {
      const key = this.cellKey(cells[i].row, cells[i].col);
      const val = this.entries[key] || '';
      if (!val) {
        emptyCount++;
        delete this.cellStatus[key];
      } else if (val === w.answer[i]) {
        this.cellStatus[key] = 'correct';
      } else {
        this.cellStatus[key] = 'wrong';
        wrongCount++;
      }
    }

    if (this.checkForFullCompletion()) {
      this.render();
      return;
    }

    if (wrongCount === 0 && emptyCount === 0) {
      this.statusBanner = `${w.number} ${w.direction.toUpperCase()} is 100% correct! Keep going (${this.getSolvedWordCount()}/${ROOM4_CROSSWORD_WORDS.length} words solved).`;
      this.statusKind = 'ok';
      this.cb.onPlaySfx('chime', 1.1);
    } else if (wrongCount > 0) {
      this.statusBanner = `${wrongCount} letter${wrongCount > 1 ? 's' : ''} in ${w.number} ${w.direction.toUpperCase()} need correction (marked in coral).`;
      this.statusKind = 'err';
      this.cb.onPlaySfx('wrong_choice');
    } else {
      this.statusBanner = `Letters so far in ${w.number} ${w.direction.toUpperCase()} look great — ${emptyCount} box${emptyCount > 1 ? 'es' : ''} left!`;
      this.statusKind = 'info';
      this.cb.onPlaySfx('coverslip', 1.0);
    }
    this.render();
  }

  private checkFullGrid(): void {
    let wrongCount = 0;
    let filledCount = 0;
    let totalCount = 0;

    for (let r = 0; r < CROSSWORD_ROWS; r++) {
      for (let c = 0; c < CROSSWORD_COLS; c++) {
        const sol = this.grid[r][c].solution;
        if (!sol) continue;
        totalCount++;
        const key = this.cellKey(r, c);
        const val = this.entries[key] || '';
        if (!val) {
          delete this.cellStatus[key];
        } else {
          filledCount++;
          if (val === sol) {
            this.cellStatus[key] = 'correct';
          } else {
            this.cellStatus[key] = 'wrong';
            wrongCount++;
          }
        }
      }
    }

    if (this.checkForFullCompletion()) {
      this.render();
      return;
    }

    if (wrongCount > 0) {
      this.statusBanner = `Grid Check: ${wrongCount} letter${wrongCount > 1 ? 's' : ''} incorrect (coral) — ${this.getSolvedWordCount()}/${ROOM4_CROSSWORD_WORDS.length} words solved.`;
      this.statusKind = 'err';
      this.cb.onPlaySfx('wrong_choice');
    } else if (filledCount === 0) {
      this.statusBanner = 'Type letters into the highlighted cells first, then check your grid!';
      this.statusKind = 'info';
    } else {
      this.statusBanner = `Grid Check: All ${filledCount}/${totalCount} filled letters are right! Complete the remaining clues.`;
      this.statusKind = 'ok';
      this.cb.onPlaySfx('chime', 1.04);
    }
    this.render();
  }

  private revealActiveLetter(): void {
    const cell = this.grid[this.activeRow]?.[this.activeCol];
    if (!cell || !cell.solution) return;
    const key = this.cellKey(this.activeRow, this.activeCol);
    this.entries[key] = cell.solution;
    this.cellStatus[key] = 'correct';
    this.cb.onPlaySfx('chime', 1.18);

    if (this.checkForFullCompletion()) {
      this.render();
      return;
    }

    const activeWord = this.getActiveWord();
    const cells = getWordCells(activeWord);
    const idx = cells.findIndex((pt) => pt.row === this.activeRow && pt.col === this.activeCol);
    if (idx >= 0 && idx < cells.length - 1) {
      const next = cells[idx + 1];
      this.activeRow = next.row;
      this.activeCol = next.col;
    }
    this.statusBanner = `Revealed letter "${cell.solution}" in ${activeWord.number} ${activeWord.direction.toUpperCase()}.`;
    this.statusKind = 'info';
    this.render();
  }

  public handleKeyDown(e: KeyboardEvent): void {
    if (!this.isOpen) return;

    if (e.code === 'Escape') {
      e.preventDefault();
      this.cb.onClose();
      return;
    }

    if (this.stage !== 'puzzle') return;

    if (e.key.length === 1 && /^[a-zA-Z]$/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      this.inputLetter(e.key);
      return;
    }

    if (e.key === 'Backspace' || e.key === 'Delete') {
      e.preventDefault();
      this.handleBackspace();
      return;
    }

    if (e.key === 'ArrowRight') {
      e.preventDefault();
      this.moveSelection(0, 1);
      return;
    }
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      this.moveSelection(0, -1);
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      this.moveSelection(1, 0);
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      this.moveSelection(-1, 0);
      return;
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      const active = this.getActiveWord();
      const idx = ROOM4_CROSSWORD_WORDS.findIndex((w) => w.id === active.id);
      const nextIdx = (idx + (e.shiftKey ? -1 : 1) + ROOM4_CROSSWORD_WORDS.length) % ROOM4_CROSSWORD_WORDS.length;
      this.selectWord(ROOM4_CROSSWORD_WORDS[nextIdx]);
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      this.checkActiveWord();
    }
  }

  private renderPuzzleView(): string {
    const activeWord = this.getActiveWord();
    const activeCellsSet = new Set(getWordCells(activeWord).map((pt) => this.cellKey(pt.row, pt.col)));
    const acrossWords = ROOM4_CROSSWORD_WORDS.filter((w) => w.direction === 'across');
    const downWords = ROOM4_CROSSWORD_WORDS.filter((w) => w.direction === 'down');

    let gridHtml = '';
    for (let r = 0; r < CROSSWORD_ROWS; r++) {
      for (let c = 0; c < CROSSWORD_COLS; c++) {
        const cell = this.grid[r][c];
        if (!cell.solution) {
          gridHtml += `<div class="cw-cell cw-cell-void" aria-hidden="true"></div>`;
          continue;
        }
        const key = this.cellKey(r, c);
        const val = this.entries[key] || '';
        const isCurrent = r === this.activeRow && c === this.activeCol;
        const isInWord = activeCellsSet.has(key);
        const status = this.cellStatus[key] || '';
        const numBadge = cell.number !== null ? `<span class="cw-cell-num">${cell.number}</span>` : '';

        gridHtml += `
          <button
            type="button"
            class="cw-cell cw-cell-letter ${isInWord ? 'in-word' : ''} ${isCurrent ? 'active' : ''} ${status}"
            data-row="${r}"
            data-col="${c}"
            aria-label="Row ${r + 1} Column ${c + 1}${cell.number ? `, Clue ${cell.number}` : ''}${val ? `, letter ${val}` : ''}"
          >
            ${numBadge}
            <span class="cw-cell-char">${val}</span>
          </button>
        `;
      }
    }

    const acrossSolved = acrossWords.filter((w) => this.isWordSolved(w)).length;
    const downSolved = downWords.filter((w) => this.isWordSolved(w)).length;

    const renderClueList = (words: CrosswordWordDef[], label: string, dir: CrosswordDirection) => {
      const items = words
        .map((w) => {
          const solved = this.isWordSolved(w);
          const isSelected = w.id === activeWord.id;
          return `
            <button
              type="button"
              class="cw-clue-item ${isSelected ? 'active' : ''} ${solved ? 'solved' : ''}"
              data-word-id="${w.id}"
            >
              <span class="cw-clue-num">${w.number}</span>
              <span class="cw-clue-body">
                <span class="cw-clue-text">${w.clue} <em class="cw-clue-len">(${w.answer.length})</em></span>
                ${this.showThaiHint ? `<span class="cw-clue-thai">${w.thaiHint}</span>` : ''}
              </span>
              ${solved ? '<span class="cw-clue-check" aria-label="Solved">✓</span>' : ''}
            </button>
          `;
        })
        .join('');
      return `
        <div class="cw-clue-group" data-clue-dir="${dir}">
          <div class="cw-clue-group-title">${label}</div>
          <div class="cw-clue-list">${items}</div>
        </div>
      `;
    };

    const keyboardHtml = this.showOnScreenKeys
      ? `
        <div class="cw-mobile-kbd" aria-label="On-screen crossword keyboard">
          <div class="cw-kbd-row">${MOBILE_KEYS_ROW1.map((k) => `<button type="button" class="cw-kbd-key" data-key="${k}">${k}</button>`).join('')}</div>
          <div class="cw-kbd-row">${MOBILE_KEYS_ROW2.map((k) => `<button type="button" class="cw-kbd-key" data-key="${k}">${k}</button>`).join('')}</div>
          <div class="cw-kbd-row">${MOBILE_KEYS_ROW3.map((k) => `<button type="button" class="cw-kbd-key ${k === '⌫' ? 'wide' : ''}" data-key="${k}">${k}</button>`).join('')}</div>
        </div>
      `
      : '';

    return `
      <div class="cw-active-clue-bar">
        <div class="cw-active-clue-head">
          <span class="cw-active-badge">${activeWord.number} ${activeWord.direction.toUpperCase()} · ${activeWord.answer.length} LETTERS</span>
          <div class="cw-active-actions">
            <button type="button" class="cw-tool-btn ${this.showStudyHint ? 'active' : ''}" id="cw-btn-hint" data-cw-action="hint">SHOW CLUE</button>
            <button type="button" class="cw-tool-btn" id="cw-btn-reveal" data-cw-action="reveal">REVEAL LETTER</button>
            <button type="button" class="cw-tool-btn" id="cw-btn-check-word" data-cw-action="check-word">CHECK WORD</button>
            <button type="button" class="cw-tool-btn primary" id="cw-btn-check-grid" data-cw-action="check-grid">CHECK GRID</button>
            <button type="button" class="cw-tool-btn ${this.showOnScreenKeys ? 'active' : ''}" id="cw-btn-kbd" data-cw-action="kbd">KEYPAD</button>
          </div>
        </div>
        <p class="cw-active-clue-text">${activeWord.clue}</p>
        ${this.showStudyHint ? `<p class="cw-study-hint"><strong>Study Clue:</strong> ${activeWord.hint}</p>` : ''}
        ${this.showThaiHint ? `<p class="cw-thai-hint"><strong>คำใบ้ (ไทย):</strong> ${activeWord.thaiHint}</p>` : ''}
      </div>

      <div class="cw-workspace">
        <div class="cw-board-col">
          <div class="cw-grid" style="grid-template-columns: repeat(${CROSSWORD_COLS}, 1fr);" role="grid" aria-label="Mycology Crossword Grid">
            ${gridHtml}
          </div>
          <div class="cw-status-line ${this.statusKind}">${this.statusBanner}</div>
          <div class="cw-mobile-dock">
            <div class="cw-mobile-clue-wrap" role="region" aria-label="Active clue">
              <div class="cw-mobile-clue-card">
                <div class="cw-mobile-clue-head">
                  <span class="cw-mobile-clue-badge">${activeWord.number} ${activeWord.direction.toUpperCase()} · ${activeWord.answer.length} LETTERS</span>
                  <div class="cw-mobile-clue-nav">
                    <button type="button" class="cw-mobile-clue-nav-btn" id="cw-mobile-clue-prev" aria-label="Previous clue">◂ PREV</button>
                    <button type="button" class="cw-mobile-clue-nav-btn" id="cw-mobile-clue-next" aria-label="Next clue">NEXT ▸</button>
                  </div>
                </div>
                <p class="cw-mobile-clue-full">${activeWord.clue}</p>
                ${this.showStudyHint ? `<p class="cw-mobile-clue-study"><strong>Study Clue:</strong> ${activeWord.hint}</p>` : ''}
                ${this.showThaiHint ? `<p class="cw-mobile-clue-thai"><strong>คำใบ้:</strong> ${activeWord.thaiHint}</p>` : ''}
              </div>
            </div>
            ${keyboardHtml}
          </div>
        </div>
        <div class="cw-clues-col" data-active-dir="${this.mobileClueDir}">
          <div class="cw-clue-subtabs" role="tablist" aria-label="Clue direction">
            <button
              type="button"
              role="tab"
              aria-selected="${this.mobileClueDir === 'across'}"
              class="cw-clue-subtab-btn ${this.mobileClueDir === 'across' ? 'active' : ''}"
              data-cw-dir="across"
            >ACROSS (${acrossSolved}/${acrossWords.length})</button>
            <button
              type="button"
              role="tab"
              aria-selected="${this.mobileClueDir === 'down'}"
              class="cw-clue-subtab-btn ${this.mobileClueDir === 'down' ? 'active' : ''}"
              data-cw-dir="down"
            >DOWN (${downSolved}/${downWords.length})</button>
          </div>
          ${renderClueList(acrossWords, 'ACROSS', 'across')}
          ${renderClueList(downWords, 'DOWN', 'down')}
        </div>
        <div class="cw-mobile-tools-panel" role="tabpanel" aria-label="Crossword tools">
          <div class="cw-mobile-tools-active">
            <div class="cw-mobile-tools-head">
              <span class="cw-active-badge">${activeWord.number} ${activeWord.direction.toUpperCase()} · ${activeWord.answer.length} LETTERS</span>
            </div>
            <p class="cw-active-clue-text">${activeWord.clue}</p>
            ${this.showStudyHint ? `<p class="cw-study-hint"><strong>Study Clue:</strong> ${activeWord.hint}</p>` : ''}
            ${this.showThaiHint ? `<p class="cw-thai-hint"><strong>คำใบ้ (ไทย):</strong> ${activeWord.thaiHint}</p>` : ''}
          </div>
          <div class="cw-mobile-tools-grid">
            <button type="button" class="cw-tool-btn ${this.showStudyHint ? 'active' : ''}" data-cw-action="hint">SHOW CLUE</button>
            <button type="button" class="cw-tool-btn" data-cw-action="reveal">REVEAL LETTER</button>
            <button type="button" class="cw-tool-btn" data-cw-action="check-word">CHECK WORD</button>
            <button type="button" class="cw-tool-btn primary" data-cw-action="check-grid">CHECK GRID</button>
            <button type="button" class="cw-tool-btn cw-tool-btn-span2 ${this.showOnScreenKeys ? 'active' : ''}" data-cw-action="kbd">KEYPAD: ${this.showOnScreenKeys ? 'ON' : 'OFF'}</button>
          </div>
          <div class="cw-status-line ${this.statusKind}">${this.statusBanner}</div>
        </div>
      </div>
    `;
  }

  private renderVictoryView(): string {
    return `
      <div class="cw-victory-card">
        <div class="cw-victory-art-wrap">
          <img class="cw-victory-art" src="assets/illustrations/breezy_bedroom_badge.jpg" width="1376" height="768" alt="Cozy Breezy Treehouse Bedroom" />
          <span class="cw-victory-ribbon">ACCOMMODATION UNLOCKED</span>
        </div>
        <div class="cw-victory-copy">
          <h3 class="cw-victory-title">COZY BREEZY BEDROOM UNLOCKED!</h3>
          <p class="cw-victory-lead">
            All 8 mycology terms mastered! Room 4 (<strong>Banyan Heart</strong>) is now a breezy teakwood bedroom with a plush bed and lacey curtains.
          </p>
          ${
            this.showThaiHint
              ? `<p class="cw-thai-hint cw-victory-thai"><strong>ปลดล็อกห้องพักแล้ว!</strong> ห้อง 4 (Banyan Heart) กลายเป็นห้องนอนบ้านต้นไม้รับลมพร้อมเตียงนุ่มและม่านลูกไม้สีขาว</p>`
              : ''
          }
          <div class="cw-victory-note">
            <strong>Accommodation Bonus:</strong> Saved in Field Journal (J). <em>No FUNGUS letter code awarded.</em>
          </div>
          <div class="cw-victory-actions">
            <button type="button" class="cw-btn-secondary" id="cw-btn-play-again">PLAY AGAIN</button>
            <button type="button" class="cw-btn-primary" id="cw-btn-return">RETURN TO TREEHOUSE</button>
          </div>
        </div>
      </div>
    `;
  }

  private render(): void {
    if (!this.overlayEl) return;
    const solvedCount = this.getSolvedWordCount();

    const mobileTabsHtml =
      this.stage === 'puzzle'
        ? `
          <div class="cw-mobile-tabs" role="tablist" aria-label="Crossword sections">
            <button type="button" role="tab" aria-selected="${this.mobileTab === 'grid'}" class="cw-mobile-tab-btn ${this.mobileTab === 'grid' ? 'active' : ''}" data-cw-tab="grid">GRID</button>
            <button type="button" role="tab" aria-selected="${this.mobileTab === 'clues'}" class="cw-mobile-tab-btn ${this.mobileTab === 'clues' ? 'active' : ''}" data-cw-tab="clues">CLUES</button>
            <button type="button" role="tab" aria-selected="${this.mobileTab === 'tools'}" class="cw-mobile-tab-btn ${this.mobileTab === 'tools' ? 'active' : ''}" data-cw-tab="tools">TOOLS</button>
          </div>
        `
        : '';

    this.overlayEl.innerHTML = `
      <div class="cw-modal-shell" data-mobile-tab="${this.mobileTab}" data-stage="${this.stage}" role="dialog" aria-modal="true" aria-label="Room 4 Mycology Crossword Puzzle">
        <div class="cw-topbar">
          <div class="cw-title-wrap">
            <span class="cw-room-pill">ROOM 4 · BANYAN HEART</span>
            <h2 class="cw-title">MYCOLOGY CROSSWORD</h2>
          </div>
          <div class="cw-hud-controls">
            <span class="cw-progress-pill">WORDS: ${solvedCount}/${ROOM4_CROSSWORD_WORDS.length}</span>
            <button type="button" class="cw-hud-btn ${this.showThaiHint ? 'active' : ''}" id="cw-toggle-thai">TH Hint / ไทย</button>
            <button type="button" class="cw-hud-btn" id="cw-toggle-sound">${this.isMuted ? 'SOUND OFF' : 'SOUND ON'}</button>
            <button type="button" class="cw-hud-btn exit" id="cw-btn-exit">EXIT (ESC)</button>
          </div>
        </div>
        ${mobileTabsHtml}
        <div class="cw-body">
          ${this.stage === 'victory' ? this.renderVictoryView() : this.renderPuzzleView()}
        </div>
      </div>
    `;

    this.bindHandlers();
  }

  private bindHandlers(): void {
    if (!this.overlayEl) return;

    this.overlayEl.querySelector('#cw-btn-exit')?.addEventListener('click', () => {
      this.cb.onClose();
    });

    this.overlayEl.querySelector('#cw-toggle-sound')?.addEventListener('click', () => {
      this.isMuted = this.cb.onToggleMute();
      this.render();
    });

    this.overlayEl.querySelector('#cw-toggle-thai')?.addEventListener('click', () => {
      this.showThaiHint = !this.showThaiHint;
      this.cb.onPlaySfx('coverslip', 1.05);
      this.render();
    });

    if (this.stage === 'victory') {
      this.overlayEl.querySelector('#cw-btn-play-again')?.addEventListener('click', () => {
        this.resetRunState();
        this.cb.onPlaySfx('coverslip', 1.0);
        this.render();
      });
      this.overlayEl.querySelector('#cw-btn-return')?.addEventListener('click', () => {
        this.cb.onClose();
      });
      return;
    }

    this.overlayEl.querySelectorAll<HTMLButtonElement>('[data-cw-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextTab = btn.dataset.cwTab as CrosswordMobileTab | undefined;
        if (!nextTab || nextTab === this.mobileTab) return;
        this.mobileTab = nextTab;
        if (nextTab === 'clues') {
          this.mobileClueDir = this.getActiveWord().direction;
        }
        this.cb.onPlaySfx('coverslip', 1.05);
        this.render();
      });
    });

    this.overlayEl.querySelectorAll<HTMLButtonElement>('[data-cw-dir]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextDir = btn.dataset.cwDir as CrosswordDirection | undefined;
        if (!nextDir || nextDir === this.mobileClueDir) return;
        this.mobileClueDir = nextDir;
        this.cb.onPlaySfx('coverslip', 1.05);
        this.render();
      });
    });

    this.overlayEl.querySelector('#cw-mobile-clue-prev')?.addEventListener('click', () => {
      this.cycleActiveWord(-1);
    });

    this.overlayEl.querySelector('#cw-mobile-clue-next')?.addEventListener('click', () => {
      this.cycleActiveWord(1);
    });

    this.overlayEl.querySelectorAll<HTMLButtonElement>('[data-cw-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const action = btn.dataset.cwAction;
        if (action === 'hint') {
          this.showStudyHint = !this.showStudyHint;
          this.cb.onPlaySfx('coverslip', 1.08);
          this.render();
        } else if (action === 'reveal') {
          this.revealActiveLetter();
        } else if (action === 'check-word') {
          this.checkActiveWord();
        } else if (action === 'check-grid') {
          this.checkFullGrid();
        } else if (action === 'kbd') {
          this.keypadUserToggled = true;
          this.showOnScreenKeys = !this.showOnScreenKeys;
          this.cb.onPlaySfx('coverslip', 1.04);
          this.render();
        }
      });
    });

    this.overlayEl.querySelectorAll<HTMLButtonElement>('.cw-cell-letter').forEach((btn) => {
      btn.addEventListener('click', () => {
        const r = Number(btn.dataset.row);
        const c = Number(btn.dataset.col);
        this.selectCell(r, c, true);
      });
    });

    this.overlayEl.querySelectorAll<HTMLButtonElement>('.cw-clue-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.wordId;
        const w = id ? this.getWordById(id) : undefined;
        if (w) this.selectWord(w, true);
      });
    });

    this.overlayEl.querySelectorAll<HTMLButtonElement>('.cw-kbd-key').forEach((btn) => {
      btn.addEventListener('click', () => {
        const k = btn.dataset.key || '';
        if (k === '⌫') {
          this.handleBackspace();
        } else if (k) {
          this.inputLetter(k);
        }
      });
    });
  }
}
