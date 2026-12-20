import { SfxName } from '../audio/SoundManager';
import {
  ContaminantFungusSpec,
  ContaminantId,
  MorphologyChoice,
  ROOM1_CONTAMINANT_FUNGI,
  ROOM1_MAZE_COLS,
  ROOM1_MAZE_GRID,
  ROOM1_MAZE_ROWS,
  ROOM1_PLAYER_START,
  ROOM1_SHEET_COL_BOUNDS,
  ROOM1_SHEET_ROW_BOUNDS,
  ROOM1_STAGE2_SCENARIOS,
  ROOM1_WATERCOLOR_SHEET_PATH,
} from '../data/room1ContaminantData';
import { renderContaminantLcbFallbackSvg } from './Room1LcbFallbackSvg';

export type Room1Difficulty = 'beginner' | 'expert';
export type Room1Stage = 'stage1' | 'stage2' | 'complete';

export interface Room1ContaminantCallbacks {
  onClose(): void;
  onToggleMute(): boolean;
  onPlaySfx(name: SfxName, rate?: number): void;
  onComplete(letter: string, bonusScore: number): void;
}

interface GridCell {
  col: number;
  row: number;
}

function deterministicShuffle<T>(items: T[], seed: number): T[] {
  const arr = [...items];
  let s = seed >>> 0;
  for (let i = arr.length - 1; i > 0; i--) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const j = s % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function bfsPath(start: GridCell, goal: GridCell): GridCell[] {
  if (start.col === goal.col && start.row === goal.row) return [];
  const key = (c: number, r: number) => `${c},${r}`;
  const queue: GridCell[] = [start];
  const cameFrom = new Map<string, GridCell | null>();
  cameFrom.set(key(start.col, start.row), null);
  const dirs = [
    { dc: 0, dr: -1 },
    { dc: 0, dr: 1 },
    { dc: -1, dr: 0 },
    { dc: 1, dr: 0 },
  ];

  while (queue.length > 0) {
    const cur = queue.shift()!;
    if (cur.col === goal.col && cur.row === goal.row) break;
    for (const d of dirs) {
      const nc = cur.col + d.dc;
      const nr = cur.row + d.dr;
      if (
        nr < 0 ||
        nr >= ROOM1_MAZE_ROWS ||
        nc < 0 ||
        nc >= ROOM1_MAZE_COLS ||
        ROOM1_MAZE_GRID[nr][nc] === 1
      ) {
        continue;
      }
      const k = key(nc, nr);
      if (!cameFrom.has(k)) {
        cameFrom.set(k, cur);
        queue.push({ col: nc, row: nr });
      }
    }
  }

  const goalKey = key(goal.col, goal.row);
  if (!cameFrom.has(goalKey)) return [];
  const path: GridCell[] = [];
  let cur: GridCell | null = goal;
  while (cur && !(cur.col === start.col && cur.row === start.row)) {
    path.push(cur);
    cur = cameFrom.get(key(cur.col, cur.row)) ?? null;
  }
  path.reverse();
  return path;
}

export class Room1ContaminantModal {
  private cb: Room1ContaminantCallbacks;
  private mountRoot: HTMLElement | null = null;
  private overlayEl: HTMLElement | null = null;
  private mazeCanvas: HTMLCanvasElement | null = null;
  private radarCanvas: HTMLCanvasElement | null = null;

  private stage: Room1Stage = 'stage1';
  private difficulty: Room1Difficulty = 'beginner';
  private showThai = false;
  private calmMode = true; // CALM (NO TIMER) default; toggleable to ARCADE TIMER
  private isMuted = false;

  // Score & Timer
  private arcadeScore = 0;
  private timerRemaining = 180;
  private animTime = 0;
  private completionNotified = false;
  private letterAlreadyEarned = false;

  // Stage 1: Maze scanner & flags
  private playerX = ROOM1_PLAYER_START.col + 0.5;
  private playerY = ROOM1_PLAYER_START.row + 0.5;
  private dirX = 1;
  private dirY = 0;
  private desiredDirX = 0;
  private desiredDirY = 0;
  private keysHeld = new Set<string>();
  private autoPath: GridCell[] = [];
  private trailPoints: Array<{ x: number; y: number; alpha: number }> = [];
  private securedFlags = new Set<ContaminantId>();
  private activeFlagId: ContaminantId | null = null;
  private stage1ClueOpen = false;
  private stage1WrongId: string | null = null;
  private stage1Feedback = '';
  private stage1FeedbackKind: 'ok' | 'err' | '' = '';
  private stage1ShuffledChoices = new Map<ContaminantId, MorphologyChoice[]>();

  // Stage 2: Clinical Infection Triage
  private selectedFungusId: ContaminantId | null = null;
  private matchedFungi = new Set<ContaminantId>();
  private stage2ScenarioOrder: ContaminantFungusSpec[] = [];
  private stage2ClueOpen = false;
  private stage2WrongScenarioId: ContaminantId | null = null;
  private stage2Feedback = '';
  private stage2FeedbackKind: 'ok' | 'err' | '' = '';
  private latestPearlFungusId: ContaminantId | null = null;

  // Magnify / Loupe lightbox
  private zoomedFungusId: ContaminantId | null = null;

  // Mobile portrait (< 768px) 3-zone paged flow state
  private mobilePage: 'maze' | 'spore' = 'maze';
  private suppressedFlagId: ContaminantId | null = null;

  // Mobile portrait (< 768px) Stage 2 two-step tap pager state
  private stage2MobileView: 'fungi' | 'cases' = 'fungi';
  private stage2FungiPage = 0;

  // Mobile portrait (< 768px) Complete screen 2-page species summary pager state
  private completeSummaryPage = 0;

  constructor(cb: Room1ContaminantCallbacks) {
    this.cb = cb;
    this.initShuffles();
  }

  private initShuffles(): void {
    this.stage1ShuffledChoices.clear();
    ROOM1_CONTAMINANT_FUNGI.forEach((f, idx) => {
      this.stage1ShuffledChoices.set(
        f.id,
        deterministicShuffle(f.morphologyChoices, 4109 + idx * 97)
      );
    });
    this.stage2ScenarioOrder = deterministicShuffle([...ROOM1_STAGE2_SCENARIOS], 8273);
  }

  public isCompleted(): boolean {
    return (
      this.securedFlags.size === ROOM1_CONTAMINANT_FUNGI.length &&
      this.matchedFungi.size === ROOM1_STAGE2_SCENARIOS.length
    );
  }

  public resetProgress(): void {
    this.stage = 'stage1';
    this.arcadeScore = 0;
    this.timerRemaining = 180;
    this.animTime = 0;
    this.completionNotified = false;
    this.playerX = ROOM1_PLAYER_START.col + 0.5;
    this.playerY = ROOM1_PLAYER_START.row + 0.5;
    this.dirX = 1;
    this.dirY = 0;
    this.desiredDirX = 0;
    this.desiredDirY = 0;
    this.keysHeld.clear();
    this.autoPath = [];
    this.trailPoints = [];
    this.securedFlags.clear();
    this.activeFlagId = null;
    this.stage1ClueOpen = false;
    this.stage1WrongId = null;
    this.stage1Feedback = '';
    this.stage1FeedbackKind = '';

    this.selectedFungusId = null;
    this.matchedFungi.clear();
    this.stage2ClueOpen = false;
    this.stage2WrongScenarioId = null;
    this.stage2Feedback = '';
    this.stage2FeedbackKind = '';
    this.latestPearlFungusId = null;
    this.zoomedFungusId = null;
    this.mobilePage = 'maze';
    this.suppressedFlagId = null;
    this.stage2MobileView = 'fungi';
    this.stage2FungiPage = 0;
    this.completeSummaryPage = 0;
    this.initShuffles();
  }

  private sheetState: 'idle' | 'loading' | 'ready' | 'error' = 'idle';
  private sheetImage: HTMLImageElement | null = null;
  private croppedPanelUrls = new Map<ContaminantId, string>();

  private ensureWatercolorSheetLoaded(): void {
    if (this.sheetState !== 'idle') return;
    this.sheetState = 'loading';
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      try {
        this.sliceWatercolorSheet(img);
        this.sheetState = this.croppedPanelUrls.size === ROOM1_CONTAMINANT_FUNGI.length ? 'ready' : 'error';
      } catch {
        this.croppedPanelUrls.clear();
        this.sheetState = 'error';
      }
      if (this.overlayEl && (this.activeFlagId || this.zoomedFungusId || this.stage === 'stage2')) {
        this.render();
      }
    };
    img.onerror = () => {
      this.croppedPanelUrls.clear();
      this.sheetState = 'error';
      if (this.overlayEl && (this.activeFlagId || this.zoomedFungusId || this.stage === 'stage2')) {
        this.render();
      }
    };
    img.src = ROOM1_WATERCOLOR_SHEET_PATH;
    this.sheetImage = img;
  }

  private sliceWatercolorSheet(img: HTMLImageElement): void {
    const natW = img.naturalWidth;
    const natH = img.naturalHeight;
    if (natW <= 0 || natH <= 0) {
      throw new Error('Invalid watercolor sheet dimensions');
    }

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('2D canvas context unavailable');
    }

    this.croppedPanelUrls.clear();
    for (const fungus of ROOM1_CONTAMINANT_FUNGI) {
      const { row, col } = fungus.sheetGridPos;
      const rowBound = ROOM1_SHEET_ROW_BOUNDS[row];
      const colBound = ROOM1_SHEET_COL_BOUNDS[col];
      if (!rowBound || !colBound) continue;

      const sx = Math.round(colBound.x0 * natW);
      const sy = Math.round(rowBound.y0 * natH);
      const sw = Math.max(1, Math.round((colBound.x1 - colBound.x0) * natW));
      const sh = Math.max(1, Math.round((rowBound.y1 - rowBound.y0) * natH));

      canvas.width = sw;
      canvas.height = sh;
      ctx.fillStyle = '#f6efe0';
      ctx.fillRect(0, 0, sw, sh);
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);

      this.croppedPanelUrls.set(fungus.id, canvas.toDataURL('image/jpeg', 0.94));
    }
  }

  private renderSpecimenMediaHtml(
    f: ContaminantFungusSpec,
    imgClass: string,
    altText: string,
    extraAttrs = ''
  ): string {
    const panelUrl = this.croppedPanelUrls.get(f.id);
    if (panelUrl) {
      return `
        <img src="${panelUrl}" alt="${altText}" class="${imgClass}" data-fallback-id="${f.id}" ${extraAttrs} />
        <div class="r1-lcb-fallback-slot" style="display:none">${renderContaminantLcbFallbackSvg(f.id)}</div>
      `;
    }
    return `<div class="r1-lcb-fallback-slot" style="display:block">${renderContaminantLcbFallbackSvg(f.id)}</div>`;
  }

  public open(mountRoot: HTMLElement, isMuted: boolean, letterAlreadyEarned: boolean): void {
    this.mountRoot = mountRoot;
    this.isMuted = isMuted;
    this.letterAlreadyEarned = letterAlreadyEarned;
    this.keysHeld.clear();
    this.ensureWatercolorSheetLoaded();
    if (this.isCompleted()) {
      this.stage = 'complete';
    }
    this.render();
  }

  public close(): void {
    this.keysHeld.clear();
    this.autoPath = [];
    if (this.overlayEl && this.overlayEl.parentNode) {
      this.overlayEl.parentNode.removeChild(this.overlayEl);
    }
    this.overlayEl = null;
    this.mazeCanvas = null;
    this.radarCanvas = null;
  }

  public completeAllForTest(): void {
    for (const f of ROOM1_CONTAMINANT_FUNGI) {
      this.securedFlags.add(f.id);
    }
    for (const s of ROOM1_STAGE2_SCENARIOS) {
      this.matchedFungi.add(s.id);
    }
    this.arcadeScore = Math.max(this.arcadeScore, 2400);
    this.stage = 'complete';
    this.completeSummaryPage = 0;
    this.activeFlagId = null;
    this.zoomedFungusId = null;
    if (!this.completionNotified) {
      this.completionNotified = true;
      this.cb.onComplete('S', 350);
    }
    if (this.overlayEl) {
      this.render();
    }
  }

  public handleKeyDown(e: KeyboardEvent): void {
    if (e.code === 'Escape') {
      e.preventDefault();
      if (this.zoomedFungusId) {
        this.zoomedFungusId = null;
        this.render();
        return;
      }
      this.cb.onClose();
      return;
    }

    if (this.stage !== 'stage1' || this.activeFlagId || this.zoomedFungusId) return;

    if (
      e.code === 'ArrowUp' ||
      e.code === 'KeyW' ||
      e.code === 'ArrowDown' ||
      e.code === 'KeyS' ||
      e.code === 'ArrowLeft' ||
      e.code === 'KeyA' ||
      e.code === 'ArrowRight' ||
      e.code === 'KeyD'
    ) {
      e.preventDefault();
      this.keysHeld.add(e.code);
      this.autoPath = [];
      this.updateDesiredDirFromKeys();
    }
  }

  public handleKeyUp(e: KeyboardEvent): void {
    this.keysHeld.delete(e.code);
    this.updateDesiredDirFromKeys();
  }

  private updateDesiredDirFromKeys(): void {
    let dx = 0;
    let dy = 0;
    if (this.keysHeld.has('ArrowUp') || this.keysHeld.has('KeyW')) dy -= 1;
    if (this.keysHeld.has('ArrowDown') || this.keysHeld.has('KeyS')) dy += 1;
    if (this.keysHeld.has('ArrowLeft') || this.keysHeld.has('KeyA')) dx -= 1;
    if (this.keysHeld.has('ArrowRight') || this.keysHeld.has('KeyD')) dx += 1;
    if (dx !== 0 && dy !== 0) {
      // Prioritize axis perpendicular to current motion for crisp arcade cornering
      if (this.dirX !== 0) dx = 0;
      else dy = 0;
    }
    this.desiredDirX = dx;
    this.desiredDirY = dy;
  }

  public stepSim(dt: number): void {
    this.animTime += dt;

    // Optional Arcade Timer countdown (paused during calm mode, zoom, or completion)
    if (!this.calmMode && this.stage !== 'complete' && !this.zoomedFungusId) {
      const prevSec = Math.ceil(this.timerRemaining);
      this.timerRemaining = Math.max(0, this.timerRemaining - dt);
      const nextSec = Math.ceil(this.timerRemaining);
      if (nextSec !== prevSec) {
        const formatted = this.formatTimer(this.timerRemaining);
        const timerEl = this.overlayEl?.querySelector('#r1-timer-val');
        if (timerEl) {
          timerEl.textContent = formatted;
        }
        const timerMobileEl = this.overlayEl?.querySelector('#r1-timer-val-m');
        if (timerMobileEl) {
          timerMobileEl.textContent = formatted;
        }
      }
    }

    if (this.stage === 'stage1' && !this.zoomedFungusId) {
      if (!this.activeFlagId) {
        this.stepMazeScanner(dt);
      }
      this.drawMazeAndRadar();
    }
  }

  private isWalkable(col: number, row: number): boolean {
    if (row < 0 || row >= ROOM1_MAZE_ROWS || col < 0 || col >= ROOM1_MAZE_COLS) return false;
    return ROOM1_MAZE_GRID[row][col] === 0;
  }

  private stepMazeScanner(dt: number): void {
    const speed = 4.6; // cells per second
    const prevX = this.playerX;
    const prevY = this.playerY;

    if (this.autoPath.length > 0) {
      const target = this.autoPath[0];
      const tx = target.col + 0.5;
      const ty = target.row + 0.5;
      const dx = tx - this.playerX;
      const dy = ty - this.playerY;
      const dist = Math.hypot(dx, dy);
      if (dist <= speed * dt + 0.02) {
        this.playerX = tx;
        this.playerY = ty;
        this.autoPath.shift();
      } else {
        this.dirX = Math.abs(dx) >= Math.abs(dy) ? Math.sign(dx) : 0;
        this.dirY = Math.abs(dy) > Math.abs(dx) ? Math.sign(dy) : 0;
        this.playerX += (dx / dist) * speed * dt;
        this.playerY += (dy / dist) * speed * dt;
      }
    } else if (this.desiredDirX !== 0 || this.desiredDirY !== 0) {
      const curCol = Math.floor(this.playerX);
      const curRow = Math.floor(this.playerY);
      const centerX = curCol + 0.5;
      const centerY = curRow + 0.5;

      // Corner-assist alignment so turning into corridors feels snappy
      if (this.desiredDirX !== 0) {
        const nextCol = curCol + this.desiredDirX;
        const canMove =
          this.isWalkable(nextCol, curRow) ||
          (this.desiredDirX > 0 && this.playerX < centerX) ||
          (this.desiredDirX < 0 && this.playerX > centerX);
        if (canMove) {
          this.dirX = this.desiredDirX;
          this.dirY = 0;
          this.playerY += (centerY - this.playerY) * Math.min(1, dt * 14);
          this.playerX += this.desiredDirX * speed * dt;
          if (!this.isWalkable(nextCol, curRow)) {
            this.playerX = this.desiredDirX > 0 ? Math.min(this.playerX, centerX) : Math.max(this.playerX, centerX);
          }
        }
      } else if (this.desiredDirY !== 0) {
        const nextRow = curRow + this.desiredDirY;
        const canMove =
          this.isWalkable(curCol, nextRow) ||
          (this.desiredDirY > 0 && this.playerY < centerY) ||
          (this.desiredDirY < 0 && this.playerY > centerY);
        if (canMove) {
          this.dirX = 0;
          this.dirY = this.desiredDirY;
          this.playerX += (centerX - this.playerX) * Math.min(1, dt * 14);
          this.playerY += this.desiredDirY * speed * dt;
          if (!this.isWalkable(curCol, nextRow)) {
            this.playerY = this.desiredDirY > 0 ? Math.min(this.playerY, centerY) : Math.max(this.playerY, centerY);
          }
        }
      }
    }

    // Subtle scanner trail
    if (Math.hypot(this.playerX - prevX, this.playerY - prevY) > 0.01) {
      this.trailPoints.push({ x: this.playerX, y: this.playerY, alpha: 0.75 });
      if (this.trailPoints.length > 16) this.trailPoints.shift();
    }
    for (const p of this.trailPoints) {
      p.alpha = Math.max(0, p.alpha - dt * 1.4);
    }

    // Check Spore Flag collection
    for (const f of ROOM1_CONTAMINANT_FUNGI) {
      if (this.securedFlags.has(f.id)) continue;
      const fx = f.flagPos.col + 0.5;
      const fy = f.flagPos.row + 0.5;
      const dist = Math.hypot(this.playerX - fx, this.playerY - fy);
      if (this.suppressedFlagId === f.id) {
        if (dist >= 0.65) {
          this.suppressedFlagId = null;
        }
        continue;
      }
      if (dist < 0.42) {
        this.playerX = fx;
        this.playerY = fy;
        this.autoPath = [];
        this.keysHeld.clear();
        this.desiredDirX = 0;
        this.desiredDirY = 0;
        this.openFlagQuiz(f.id);
        break;
      }
    }
  }

  private getNextUnscannedFlag(afterId?: ContaminantId | null): ContaminantFungusSpec | null {
    const list = ROOM1_CONTAMINANT_FUNGI;
    if (afterId) {
      const idx = list.findIndex((f) => f.id === afterId);
      if (idx >= 0) {
        for (let offset = 1; offset <= list.length; offset++) {
          const candidate = list[(idx + offset) % list.length];
          if (!this.securedFlags.has(candidate.id)) return candidate;
        }
        return null;
      }
    }
    return list.find((f) => !this.securedFlags.has(f.id)) ?? null;
  }

  private backToMaze(): void {
    if (this.activeFlagId && !this.securedFlags.has(this.activeFlagId)) {
      this.suppressedFlagId = this.activeFlagId;
    } else {
      this.suppressedFlagId = null;
    }
    this.activeFlagId = null;
    this.stage1ClueOpen = false;
    this.stage1WrongId = null;
    this.stage1Feedback = '';
    this.stage1FeedbackKind = '';
    this.mobilePage = 'maze';
    if (this.securedFlags.size === ROOM1_CONTAMINANT_FUNGI.length) {
      this.enterStage2();
      return;
    }
    this.cb.onPlaySfx('biopulse', 1.05);
    this.render();
  }

  private goToNextFlag(): void {
    if (this.securedFlags.size === ROOM1_CONTAMINANT_FUNGI.length) {
      this.enterStage2();
      return;
    }
    const next = this.getNextUnscannedFlag(this.activeFlagId);
    if (!next) {
      this.enterStage2();
      return;
    }
    this.suppressedFlagId = null;
    this.playerX = next.flagPos.col + 0.5;
    this.playerY = next.flagPos.row + 0.5;
    this.autoPath = [];
    this.keysHeld.clear();
    this.desiredDirX = 0;
    this.desiredDirY = 0;
    this.openFlagQuiz(next.id);
  }

  private openFlagQuiz(id: ContaminantId): void {
    this.activeFlagId = id;
    this.suppressedFlagId = null;
    this.mobilePage = 'spore';
    this.stage1ClueOpen = false;
    this.stage1WrongId = null;
    this.stage1Feedback = '';
    this.stage1FeedbackKind = '';
    this.cb.onPlaySfx('lens', 1.05);
    this.render();
  }

  private handleStage1Choice(fungus: ContaminantFungusSpec, choice: MorphologyChoice): void {
    if (this.securedFlags.has(fungus.id)) return;
    if (choice.isCorrect) {
      this.securedFlags.add(fungus.id);
      this.stage1WrongId = null;
      const pts = this.difficulty === 'expert' ? 200 : 150;
      this.arcadeScore += pts;
      this.stage1Feedback = fungus.morphologyPearlEn;
      this.stage1FeedbackKind = 'ok';
      this.cb.onPlaySfx('fungus_hit', 1.08);
      this.render();
    } else {
      this.stage1WrongId = choice.id;
      this.arcadeScore = Math.max(0, this.arcadeScore - 25);
      this.stage1Feedback =
        'Not quite that morphology. Re-examine the Lactophenol Cotton Blue slide (click the slide or Magnify) and try again.';
      this.stage1FeedbackKind = 'err';
      this.cb.onPlaySfx('wrong_choice', 0.96);
      this.render();
    }
  }

  private resumeMazeSweep(): void {
    this.activeFlagId = null;
    this.suppressedFlagId = null;
    this.mobilePage = 'maze';
    this.stage1ClueOpen = false;
    this.stage1WrongId = null;
    this.stage1Feedback = '';
    this.stage1FeedbackKind = '';
    if (this.securedFlags.size === ROOM1_CONTAMINANT_FUNGI.length) {
      this.enterStage2();
      return;
    }
    this.cb.onPlaySfx('biopulse', 1.1);
    this.render();
  }

  private enterStage2(): void {
    this.stage = 'stage2';
    this.activeFlagId = null;
    this.selectedFungusId = null;
    this.stage2ClueOpen = false;
    this.stage2WrongScenarioId = null;
    this.stage2Feedback = '';
    this.stage2FeedbackKind = '';
    this.stage2MobileView = 'fungi';
    this.stage2FungiPage = 0;
    this.cb.onPlaySfx('chime', 1.12);
    this.render();
  }

  private handleStage2Match(scenarioFungus: ContaminantFungusSpec): void {
    if (this.matchedFungi.has(scenarioFungus.id)) return;
    if (!this.selectedFungusId) {
      this.stage2Feedback =
        'Select one of the 8 identified contaminant fungi first, then select its matching clinical infection scenario.';
      this.stage2FeedbackKind = 'err';
      this.cb.onPlaySfx('wrong_choice', 0.96);
      this.render();
      return;
    }
    if (this.selectedFungusId === scenarioFungus.id) {
      this.matchedFungi.add(scenarioFungus.id);
      this.stage2WrongScenarioId = null;
      this.stage2ClueOpen = false;
      this.latestPearlFungusId = scenarioFungus.id;
      const pts = this.difficulty === 'expert' ? 250 : 180;
      this.arcadeScore += pts;
      this.stage2Feedback = `Matched ${scenarioFungus.name} -> ${scenarioFungus.clinicalTitle}!`;
      this.stage2FeedbackKind = 'ok';
      this.cb.onPlaySfx('chime', 1.15);

      this.selectedFungusId = null;

      if (this.matchedFungi.size === ROOM1_STAGE2_SCENARIOS.length) {
        if (!this.calmMode && this.timerRemaining > 0) {
          this.arcadeScore += Math.round(this.timerRemaining * 3);
        }
        this.stage = 'complete';
        this.completeSummaryPage = 0;
        this.cb.onPlaySfx('lab_victory', 1.0);
        if (!this.completionNotified) {
          this.completionNotified = true;
          this.cb.onComplete('S', 350);
        }
      }
      this.render();
    } else {
      this.stage2WrongScenarioId = scenarioFungus.id;
      this.arcadeScore = Math.max(0, this.arcadeScore - 25);
      const selected = ROOM1_CONTAMINANT_FUNGI.find((f) => f.id === this.selectedFungusId);
      this.stage2Feedback = `Not a match for ${selected?.name ?? 'that fungus'}. Review the morphology badge & clinical clues, then try another fungus or scenario.`;
      this.stage2FeedbackKind = 'err';
      this.cb.onPlaySfx('wrong_choice', 0.94);
      this.render();
    }
  }

  private formatTimer(sec: number): string {
    const s = Math.max(0, Math.ceil(sec));
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  }

  private getFungus(id: ContaminantId): ContaminantFungusSpec {
    return ROOM1_CONTAMINANT_FUNGI.find((f) => f.id === id) ?? ROOM1_CONTAMINANT_FUNGI[0];
  }

  private handleMazeClick(clientX: number, clientY: number): void {
    if (!this.mazeCanvas || this.activeFlagId) return;
    const rect = this.mazeCanvas.getBoundingClientRect();
    const nx = (clientX - rect.left) / rect.width;
    const ny = (clientY - rect.top) / rect.height;
    const col = Math.floor(nx * ROOM1_MAZE_COLS);
    const row = Math.floor(ny * ROOM1_MAZE_ROWS);

    // Check if player clicked near an uncollected flag first (generous tap radius)
    let targetCell: GridCell | null = null;
    for (const f of ROOM1_CONTAMINANT_FUNGI) {
      if (this.securedFlags.has(f.id)) continue;
      const dist = Math.hypot(nx * ROOM1_MAZE_COLS - (f.flagPos.col + 0.5), ny * ROOM1_MAZE_ROWS - (f.flagPos.row + 0.5));
      if (dist <= 1.25) {
        targetCell = { col: f.flagPos.col, row: f.flagPos.row };
        break;
      }
    }

    if (!targetCell && this.isWalkable(col, row)) {
      targetCell = { col, row };
    }
    if (!targetCell) return;

    const startCell = { col: Math.floor(this.playerX), row: Math.floor(this.playerY) };
    const path = bfsPath(startCell, targetCell);
    if (path.length > 0) {
      this.suppressedFlagId = null;
      this.autoPath = path;
      this.cb.onPlaySfx('biopulse', 1.2);
    } else if (startCell.col === targetCell.col && startCell.row === targetCell.row) {
      // Already standing on that flag
      const onFlag = ROOM1_CONTAMINANT_FUNGI.find(
        (f) => !this.securedFlags.has(f.id) && f.flagPos.col === targetCell!.col && f.flagPos.row === targetCell!.row
      );
      if (onFlag) this.openFlagQuiz(onFlag.id);
    }
  }

  private drawMazeAndRadar(): void {
    // 1. Main Maze Canvas
    if (this.mazeCanvas) {
      const ctx = this.mazeCanvas.getContext('2d');
      if (ctx) {
        const w = this.mazeCanvas.width;
        const h = this.mazeCanvas.height;
        const cellW = w / ROOM1_MAZE_COLS;
        const cellH = h / ROOM1_MAZE_ROWS;

        // Warm golden-tan maze floor (#E5B45B)
        ctx.fillStyle = '#E5B45B';
        ctx.fillRect(0, 0, w, h);

        // Subtle pixel grid texture on golden-tan floor
        ctx.strokeStyle = 'rgba(130, 86, 22, 0.14)';
        ctx.lineWidth = 1;
        for (let c = 0; c <= ROOM1_MAZE_COLS; c++) {
          ctx.beginPath();
          ctx.moveTo(c * cellW, 0);
          ctx.lineTo(c * cellW, h);
          ctx.stroke();
        }
        for (let r = 0; r <= ROOM1_MAZE_ROWS; r++) {
          ctx.beginPath();
          ctx.moveTo(0, r * cellH);
          ctx.lineTo(w, r * cellH);
          ctx.stroke();
        }

        // Bright lime-green maze blocks (#58CC1B) with retro bevel & shadow
        for (let r = 0; r < ROOM1_MAZE_ROWS; r++) {
          for (let c = 0; c < ROOM1_MAZE_COLS; c++) {
            if (ROOM1_MAZE_GRID[r][c] === 1) {
              const x = c * cellW;
              const y = r * cellH;
              // Base lime block
              ctx.fillStyle = '#58CC1B';
              ctx.fillRect(x + 1, y + 1, cellW - 2, cellH - 2);
              // Top-left bright highlight
              ctx.fillStyle = '#8AF04A';
              ctx.fillRect(x + 1, y + 1, cellW - 2, 4);
              ctx.fillRect(x + 1, y + 1, 4, cellH - 2);
              // Bottom-right deep green shade
              ctx.fillStyle = '#2B7A0B';
              ctx.fillRect(x + 1, y + cellH - 5, cellW - 2, 4);
              ctx.fillRect(x + cellW - 5, y + 1, 4, cellH - 2);
              // Inner pixel detail
              ctx.fillStyle = 'rgba(22, 45, 150, 0.12)';
              ctx.fillRect(x + 8, y + 8, cellW - 16, cellH - 16);
            }
          }
        }

        // Auto-path dotted guidance line
        if (this.autoPath.length > 0) {
          ctx.save();
          ctx.strokeStyle = 'rgba(22, 45, 150, 0.55)';
          ctx.lineWidth = 3;
          ctx.setLineDash([6, 6]);
          ctx.beginPath();
          ctx.moveTo(this.playerX * cellW, this.playerY * cellH);
          for (const step of this.autoPath) {
            ctx.lineTo((step.col + 0.5) * cellW, (step.row + 0.5) * cellH);
          }
          ctx.stroke();
          ctx.restore();
        }

        // Scanner motion trail
        for (const p of this.trailPoints) {
          if (p.alpha <= 0.02) continue;
          ctx.fillStyle = `rgba(22, 45, 150, ${p.alpha * 0.32})`;
          ctx.beginPath();
          ctx.arc(p.x * cellW, p.y * cellH, Math.min(cellW, cellH) * 0.16, 0, Math.PI * 2);
          ctx.fill();
        }

        // Draw the 7 Spore Flags
        for (const f of ROOM1_CONTAMINANT_FUNGI) {
          const cx = (f.flagPos.col + 0.5) * cellW;
          const cy = (f.flagPos.row + 0.5) * cellH;
          const secured = this.securedFlags.has(f.id);
          const pulse = 0.5 + 0.5 * Math.sin(this.animTime * 5 + f.flagNumber);

          if (secured) {
            // Secured emerald badge
            ctx.fillStyle = '#15803d';
            ctx.beginPath();
            ctx.arc(cx, cy, cellW * 0.34, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#FFFDF7';
            ctx.lineWidth = 2.5;
            ctx.stroke();
            ctx.fillStyle = '#FFFDF7';
            ctx.font = 'bold 14px "Silkscreen", monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('✓', cx, cy + 1);
          } else {
            // Pulsing target ring
            ctx.strokeStyle = `rgba(217, 35, 30, ${0.35 + pulse * 0.5})`;
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(cx, cy, cellW * (0.34 + pulse * 0.12), 0, Math.PI * 2);
            ctx.stroke();

            // Retro flagpole + crimson-red & gold pennant
            ctx.fillStyle = '#162D96';
            ctx.fillRect(cx - 10, cy - 13, 3.5, 26);
            ctx.fillStyle = '#D9231E';
            ctx.beginPath();
            ctx.moveTo(cx - 6.5, cy - 13);
            ctx.lineTo(cx + 13, cy - 5);
            ctx.lineTo(cx - 6.5, cy + 3);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = '#FFFDF7';
            ctx.lineWidth = 1.5;
            ctx.stroke();

            // Flag number badge
            ctx.fillStyle = '#F58A07';
            ctx.beginPath();
            ctx.arc(cx + 6, cy + 7, 8, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#162D96';
            ctx.lineWidth = 1.8;
            ctx.stroke();
            ctx.fillStyle = '#161B33';
            ctx.font = 'bold 10px "Silkscreen", monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(String(f.flagNumber), cx + 6, cy + 7.5);
          }
        }

        // Draw Mini Lab Scanner (player vehicle)
        const px = this.playerX * cellW;
        const py = this.playerY * cellH;
        const angle = Math.atan2(this.dirY, this.dirX);
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(angle);

        // Royal-blue arcade chassis with white & crimson racing stripes
        ctx.fillStyle = '#162D96';
        ctx.fillRect(-14, -10, 28, 20);
        ctx.strokeStyle = '#FFFDF7';
        ctx.lineWidth = 2;
        ctx.strokeRect(-14, -10, 28, 20);
        // Orange-gold scanner dome
        ctx.fillStyle = '#F58A07';
        ctx.fillRect(-5, -6, 12, 12);
        // Front cyan LCB lens headlights
        ctx.fillStyle = '#7CE8FF';
        ctx.fillRect(10, -7, 4, 4);
        ctx.fillRect(10, 3, 4, 4);
        ctx.restore();
      }
    }

    // 2. Mini-Radar Canvas (classic royal-blue radar panel)
    if (this.radarCanvas) {
      const rctx = this.radarCanvas.getContext('2d');
      if (rctx) {
        const rw = this.radarCanvas.width;
        const rh = this.radarCanvas.height;
        const cw = rw / ROOM1_MAZE_COLS;
        const ch = rh / ROOM1_MAZE_ROWS;

        rctx.fillStyle = '#102275';
        rctx.fillRect(0, 0, rw, rh);

        // Subtle radar grid
        rctx.fillStyle = '#1e3fa8';
        for (let r = 0; r < ROOM1_MAZE_ROWS; r++) {
          for (let c = 0; c < ROOM1_MAZE_COLS; c++) {
            if (ROOM1_MAZE_GRID[r][c] === 1) {
              rctx.fillRect(c * cw, r * ch, cw - 0.5, ch - 0.5);
            }
          }
        }

        // Flag blips
        const blink = Math.sin(this.animTime * 8) > -0.2;
        for (const f of ROOM1_CONTAMINANT_FUNGI) {
          const fx = (f.flagPos.col + 0.5) * cw;
          const fy = (f.flagPos.row + 0.5) * ch;
          if (this.securedFlags.has(f.id)) {
            rctx.fillStyle = '#58CC1B';
            rctx.fillRect(fx - 2.5, fy - 2.5, 5, 5);
          } else if (blink) {
            rctx.fillStyle = '#F58A07';
            rctx.fillRect(fx - 3.5, fy - 3.5, 7, 7);
          }
        }

        // Player blip (bright white/crimson)
        const px = this.playerX * cw;
        const py = this.playerY * ch;
        rctx.fillStyle = '#FFFDF7';
        rctx.fillRect(px - 3.5, py - 3.5, 7, 7);
        rctx.fillStyle = '#D9231E';
        rctx.fillRect(px - 1.5, py - 1.5, 3, 3);
      }
    }
  }

  private render(): void {
    if (!this.mountRoot) return;
    if (!this.overlayEl) {
      this.overlayEl = document.createElement('div');
      this.overlayEl.className = 'r1-arcade-overlay';
      this.mountRoot.appendChild(this.overlayEl);
    }

    const securedCount = this.securedFlags.size;
    const totalCount = ROOM1_CONTAMINANT_FUNGI.length;
    const matchedCount = this.matchedFungi.size;
    const scenarioTotal = ROOM1_STAGE2_SCENARIOS.length;
    const stageLabel =
      this.stage === 'stage1'
        ? `STAGE 1: SPORE RADAR SWEEP (${securedCount}/${totalCount})`
        : this.stage === 'stage2'
          ? `<span class="r1-lbl-full">STAGE 2: CLINICAL INFECTION TRIAGE (${matchedCount}/${scenarioTotal})</span><span class="r1-lbl-short">STAGE 2: TRIAGE (${matchedCount}/${scenarioTotal})</span>`
          : 'ALL STAGES CLEARED — LAB COMPLETE';

    let bodyHtml = '';
    if (this.stage === 'stage1') {
      bodyHtml = this.renderStage1Html();
    } else if (this.stage === 'stage2') {
      bodyHtml = this.renderStage2Html();
    } else {
      bodyHtml = this.renderCompleteHtml();
    }

    const zoomHtml = this.zoomedFungusId ? this.renderZoomLightboxHtml(this.zoomedFungusId) : '';

    this.overlayEl.innerHTML = `
      <div class="r1-cabinet-shell" data-stage="${this.stage}" data-mobile-page="${this.mobilePage}" role="dialog" aria-modal="true" aria-label="Contaminant Fungi Arcade Lab">
        <header class="r1-cabinet-topbar">
          <div class="r1-title-block">
            <div class="r1-pixel-title">CONTAMINANT FUNGI LAB</div>
            <div class="r1-stage-pill">${stageLabel}</div>
          </div>
          <div class="r1-topbar-controls">
            <div class="r1-topbar-toggles">
              <button type="button" class="r1-ctrl-btn ${this.difficulty === 'beginner' ? 'active-gold' : 'active-red'}" id="r1-toggle-diff">
                ${this.difficulty === 'beginner' ? 'BEGINNER' : 'EXPERT'}
              </button>
              <button type="button" class="r1-ctrl-btn ${this.showThai ? 'active-green' : ''}" id="r1-toggle-th">
                <span class="r1-lbl-full">TH Hint / ไทย: ${this.showThai ? 'ON' : 'OFF'}</span>
                <span class="r1-lbl-short">TH Hint / ไทย</span>
              </button>
              <button type="button" class="r1-ctrl-btn ${this.calmMode ? 'active-blue' : 'active-gold'}" id="r1-toggle-timer">
                <span class="r1-lbl-full">${this.calmMode ? 'CALM (NO TIMER)' : `TIMER <span id="r1-timer-val">${this.formatTimer(this.timerRemaining)}</span>`}</span>
                <span class="r1-lbl-short">${this.calmMode ? 'CALM' : `<span id="r1-timer-val-m">${this.formatTimer(this.timerRemaining)}</span>`}</span>
              </button>
              <button type="button" class="r1-ctrl-btn" id="r1-toggle-sound">
                <span class="r1-lbl-full">${this.isMuted ? 'SOUND OFF' : 'SOUND ON'}</span>
                <span class="r1-lbl-short">${this.isMuted ? 'MUTED' : 'SOUND'}</span>
              </button>
            </div>
            <button type="button" class="r1-ctrl-btn r1-exit-btn" id="r1-exit-btn">
              <span class="r1-lbl-full">EXIT (ESC)</span>
              <span class="r1-lbl-short">EXIT</span>
            </button>
          </div>
        </header>
        <div class="r1-cabinet-body">
          ${bodyHtml}
        </div>
        ${zoomHtml}
      </div>
    `;

    this.wireEvents();
    if (this.stage === 'stage1') {
      this.mazeCanvas = this.overlayEl.querySelector('#r1-maze-canvas');
      this.radarCanvas = this.overlayEl.querySelector('#r1-radar-canvas');
      this.drawMazeAndRadar();
    } else {
      this.mazeCanvas = null;
      this.radarCanvas = null;
    }
  }

  private renderStage1Html(): string {
    const securedCount = this.securedFlags.size;
    const totalCount = ROOM1_CONTAMINANT_FUNGI.length;
    const allSecured = securedCount === totalCount;
    const activeFlag = this.activeFlagId ? this.getFungus(this.activeFlagId) : null;

    const mobileModeBarHtml = `
      <div class="r1-mobile-mode-bar" role="tablist" aria-label="Stage 1 view switcher">
        <div class="r1-mobile-seg">
          <button type="button" class="r1-mobile-seg-btn ${this.mobilePage === 'maze' ? 'active' : ''}" data-r1-page="maze" role="tab" aria-selected="${this.mobilePage === 'maze'}">
            Maze
          </button>
          <button type="button" class="r1-mobile-seg-btn ${this.mobilePage === 'spore' ? 'active' : ''}" data-r1-page="spore" role="tab" aria-selected="${this.mobilePage === 'spore'}">
            Spore ID${activeFlag ? ` #${activeFlag.flagNumber}` : ` (${securedCount}/${totalCount})`}
          </button>
        </div>
        ${
          this.mobilePage === 'maze'
            ? `<button type="button" class="r1-mobile-next-cta" id="r1-mobile-next-spore">
                ${allSecured ? 'Stage 2 →' : 'Next: Identify Spore →'}
              </button>`
            : `<span class="r1-mobile-score-chip">SCORE ${String(this.arcadeScore).padStart(5, '0')}</span>`
        }
      </div>
    `;

    let inspectorHtml = '';
    if (this.activeFlagId) {
      const f = this.getFungus(this.activeFlagId);
      const isSolved = this.securedFlags.has(f.id);
      const choices = this.stage1ShuffledChoices.get(f.id) ?? f.morphologyChoices;
      const choiceButtons = choices
        .map((c) => {
          let cls = 'r1-choice-btn';
          if (isSolved && c.isCorrect) cls += ' is-correct';
          else if (this.stage1WrongId === c.id) cls += ' is-wrong';
          return `<button type="button" class="${cls}" data-choice-id="${c.id}" ${isSolved ? 'disabled' : ''}>${c.label}</button>`;
        })
        .join('');

      const clueSection =
        this.difficulty === 'beginner' && !isSolved
          ? `
            <div class="r1-clue-row">
              <button type="button" class="r1-clue-btn" id="r1-s1-clue-btn">
                ${this.stage1ClueOpen ? 'Hide Clue' : 'Show Clue'}
              </button>
              ${
                this.stage1ClueOpen
                  ? `<div class="r1-clue-box">
                      <div>${f.beginnerClueEn}</div>
                      ${this.showThai ? `<div class="r1-thai-text">${f.beginnerClueTh}</div>` : ''}
                    </div>`
                  : ''
              }
            </div>
          `
          : this.showThai && !isSolved
            ? `<div class="r1-thai-note">${f.beginnerClueTh}</div>`
            : '';

      const feedbackHtml = this.stage1Feedback
        ? `
          <div class="r1-feedback-box ${this.stage1FeedbackKind === 'ok' ? 'ok' : 'err'}">
            <div>${this.stage1Feedback}</div>
            ${this.showThai && this.stage1FeedbackKind === 'ok' ? `<div class="r1-thai-text">${f.morphologyPearlTh}</div>` : ''}
          </div>
        `
        : '';

      const continueBtn = isSolved
        ? `<button type="button" class="r1-primary-arcade-btn r1-desktop-continue-btn" id="r1-resume-maze-btn">
            ${allSecured ? 'PROCEED TO STAGE 2: CLINICAL TRIAGE →' : 'FLAG SECURED! RETURN TO RADAR SWEEP →'}
          </button>`
        : '';

      inspectorHtml = `
        <div class="r1-inspector-card">
          <div class="r1-inspector-header">
            <span class="r1-flag-tag">SPORE FLAG #${f.flagNumber}</span>
            <h2 class="r1-species-heading"><em>${f.name}</em> — Lactophenol Cotton Blue Mount</h2>
          </div>

          <div class="r1-slide-preview-wrap">
            <div class="r1-slide-frame" id="r1-open-zoom" data-zoom-id="${f.id}" title="Click to magnify Lactophenol Cotton Blue slide">
              ${this.renderSpecimenMediaHtml(f, 'r1-lcb-img', `Lactophenol Cotton Blue microscopy of ${f.name}`)}
            </div>
            <div class="r1-slide-action-bar">
              <span class="r1-slide-overview-hint">Compact overview • Click slide or Magnify for crisp 1× full-size view</span>
              <button type="button" class="r1-magnify-btn" id="r1-magnify-btn" data-zoom-id="${f.id}">🔍 MAGNIFY</button>
            </div>
          </div>

          <p class="r1-question-prompt">${f.morphologyPrompt}</p>
          ${clueSection}
          <div class="r1-choices-list">${choiceButtons}</div>
          ${feedbackHtml}
          ${continueBtn}
        </div>
      `;
    } else {
      // Idle radar guidance card showing flag checklist
      const checklist = ROOM1_CONTAMINANT_FUNGI.map((f) => {
        const done = this.securedFlags.has(f.id);
        return `
          <button type="button" class="r1-flag-chip ${done ? 'secured' : ''}" data-nav-flag="${f.id}">
            <span class="r1-flag-chip-num">${done ? '✓' : `#${f.flagNumber}`}</span>
            <span class="r1-flag-chip-name">${done ? `<em>${f.name}</em> — ${f.morphologyShort}` : `Unscanned Spore Flag #${f.flagNumber} (Click to scan)`}</span>
          </button>
        `;
      }).join('');

      inspectorHtml = `
        <div class="r1-inspector-card">
          <div class="r1-inspector-header">
            <span class="r1-flag-tag">LACTOPHENOL COTTON BLUE INSPECTOR</span>
            <h2 class="r1-species-heading">Collect All ${totalCount} Spore Flags</h2>
          </div>
          <p class="r1-question-prompt">
            Steer the mini lab scanner using <strong>WASD / Arrow keys</strong>, the on-screen arcade pad, or <strong>click/tap any Spore Flag</strong> on the maze (or below) to scan its Lactophenol Cotton Blue slide.
          </p>
          ${
            this.showThai
              ? `<div class="r1-thai-note">บังคับรถสแกนด้วยปุ่ม WASD / ลูกศร หรือคลิกที่ธงสปอร์ในเขาวงกต เพื่อตรวจดูสไลด์ Lactophenol Cotton Blue และเลือกลักษณะทางสัณฐานวิทยาให้ถูกต้องครบทั้ง ${totalCount} ชนิด</div>`
              : ''
          }
          <div class="r1-flag-checklist">${checklist}</div>
          ${
            allSecured
              ? `<button type="button" class="r1-primary-arcade-btn" id="r1-go-stage2-btn">
                  PROCEED TO STAGE 2: CLINICAL INFECTION TRIAGE →
                </button>`
              : ''
          }
        </div>
      `;
    }

    const mobilePagerFooterHtml = `
      <div class="r1-mobile-pager-footer">
        <button type="button" class="r1-mobile-pager-btn secondary" id="r1-mobile-back-maze">← Back to Maze</button>
        <button type="button" class="r1-mobile-pager-btn primary" id="r1-mobile-next-flag">
          ${allSecured ? 'Stage 2: Triage →' : 'Next Flag →'}
        </button>
      </div>
    `;

    return `
      ${mobileModeBarHtml}
      <div class="r1-stage1-grid">
        <div class="r1-maze-column">
          <div class="r1-maze-hud-strip">
            <div class="r1-hud-stat"><span class="r1-hud-lbl">SCORE</span><span class="r1-hud-val">${String(this.arcadeScore).padStart(5, '0')}</span></div>
            <div class="r1-hud-stat"><span class="r1-hud-lbl">FLAGS</span><span class="r1-hud-val">${securedCount}/${totalCount}</span></div>
            <div class="r1-hud-stat"><span class="r1-hud-lbl">MODE</span><span class="r1-hud-val">${this.difficulty.toUpperCase()}</span></div>
          </div>

          <div class="r1-maze-stage-row">
            <div class="r1-maze-frame">
              <canvas id="r1-maze-canvas" width="540" height="396"></canvas>
            </div>
            <div class="r1-radar-side">
              <div class="r1-radar-box">
                <div class="r1-radar-title">RADAR</div>
                <canvas id="r1-radar-canvas" width="135" height="99"></canvas>
                <div class="r1-radar-legend">
                  <span><i class="dot-player"></i> SCANNER</span>
                  <span><i class="dot-flag"></i> SPORE</span>
                  <span><i class="dot-done"></i> SAVED</span>
                </div>
              </div>
              <div class="r1-dpad" aria-label="Arcade directional pad">
                <button type="button" class="r1-dpad-btn up" data-dir="up">▲</button>
                <div class="r1-dpad-mid">
                  <button type="button" class="r1-dpad-btn left" data-dir="left">◀</button>
                  <button type="button" class="r1-dpad-btn down" data-dir="down">▼</button>
                  <button type="button" class="r1-dpad-btn right" data-dir="right">▶</button>
                </div>
              </div>
            </div>
          </div>
          <div class="r1-maze-hint-bar">
            <span class="r1-lbl-full">WASD / ARROWS to drive • CLICK / TAP any Spore Flag on maze to auto-navigate</span>
            <span class="r1-lbl-short">Tap any Spore Flag on maze or steer with D-pad</span>
          </div>
        </div>
        <div class="r1-inspector-column">
          ${inspectorHtml}
          ${mobilePagerFooterHtml}
        </div>
      </div>
    `;
  }

  private renderStage2Html(): string {
    const selectedFungus = this.selectedFungusId ? this.getFungus(this.selectedFungusId) : null;
    const matchedCount = this.matchedFungi.size;
    const scenarioTotal = ROOM1_STAGE2_SCENARIOS.length;

    const fungiCards = ROOM1_CONTAMINANT_FUNGI.map((f, idx) => {
      const matched = this.matchedFungi.has(f.id);
      const selected = this.selectedFungusId === f.id && !matched;
      const fungiPage = idx < 4 ? 0 : 1;
      return `
        <div class="r1-triage-fungus-card ${selected ? 'is-selected' : ''} ${matched ? 'is-matched' : ''}" data-select-fungus="${f.id}" data-fungi-page="${fungiPage}">
          <button type="button" class="r1-thumb-zoom-btn" data-zoom-id="${f.id}" title="Magnify Lactophenol Cotton Blue slide">
            ${this.renderSpecimenMediaHtml(f, 'r1-thumb-img', `${f.name} Lactophenol Cotton Blue thumbnail`)}
            <span class="r1-thumb-loupe">🔍</span>
          </button>
          <div class="r1-triage-fungus-info">
            <div class="r1-triage-fungus-name"><em>${f.name}</em> ${matched ? '<span class="r1-matched-tag">✓ MATCHED</span>' : ''}</div>
            <div class="r1-morph-badge">${f.morphologyShort}</div>
          </div>
        </div>
      `;
    }).join('');

    const scenarioCards = this.stage2ScenarioOrder
      .map((s) => {
        const matched = this.matchedFungi.has(s.id);
        const wrong = this.stage2WrongScenarioId === s.id;
        return `
          <button type="button" class="r1-scenario-card ${matched ? 'is-matched' : ''} ${wrong ? 'is-wrong' : ''}" data-scenario-id="${s.id}" ${matched ? 'disabled' : ''}>
            <div class="r1-scenario-title">
              ${matched ? `✓ <em>${s.name}</em> — ` : ''}${s.clinicalTitle}
            </div>
            <div class="r1-scenario-desc">${s.clinicalScenarioEn}</div>
            ${this.showThai ? `<div class="r1-thai-text">${s.clinicalScenarioTh}</div>` : ''}
          </button>
        `;
      })
      .join('');

    const mobileUnselectedHint =
      this.stage2MobileView === 'fungi'
        ? `Tap a fungus below (Page ${this.stage2FungiPage + 1}/2), then tap Cases →`
        : 'No fungus selected — tap ← Fungi to pick one';

    const clueBlock =
      selectedFungus && this.difficulty === 'beginner'
        ? `
          <div class="r1-s2-clue-bar">
            <span class="r1-lbl-full">Selected: <strong><em>${selectedFungus.name}</em></strong> (${selectedFungus.morphologyShort})</span>
            <span class="r1-lbl-short"><span class="r1-s2-selected-pill">Selected: <strong><em>${selectedFungus.name}</em></strong></span></span>
            <button type="button" class="r1-clue-btn" id="r1-s2-clue-btn">
              ${this.stage2ClueOpen ? 'Hide Clue' : 'Show Clue'}
            </button>
          </div>
          ${
            this.stage2ClueOpen
              ? `<div class="r1-clue-box">
                  <div>${selectedFungus.clinicalClueEn}</div>
                  ${this.showThai ? `<div class="r1-thai-text">${selectedFungus.clinicalClueTh}</div>` : ''}
                </div>`
              : ''
          }
        `
        : selectedFungus
          ? `
            <div class="r1-s2-clue-bar">
              <span class="r1-lbl-full">Selected: <strong><em>${selectedFungus.name}</em></strong> — Click its matching clinical infection scenario on the right.</span>
              <span class="r1-lbl-short"><span class="r1-s2-selected-pill">Selected: <strong><em>${selectedFungus.name}</em></strong></span></span>
            </div>
          `
          : `
            <div class="r1-s2-clue-bar">
              <span class="r1-lbl-full">Select a contaminant fungus on the left (${ROOM1_CONTAMINANT_FUNGI.length} candidates), then click its matching clinical infection scenario on the right (${scenarioTotal} cases).</span>
              <span class="r1-lbl-short">${mobileUnselectedHint}</span>
            </div>
          `;

    const pearlFungus = this.latestPearlFungusId ? this.getFungus(this.latestPearlFungusId) : null;
    const pearlBlock = pearlFungus
      ? `
        <div class="r1-pearl-banner">
          <div class="r1-pearl-heading">CLINICAL PEARL — <em>${pearlFungus.name}</em></div>
          <div class="r1-pearl-body">${pearlFungus.clinicalPearlEn}</div>
          ${this.showThai ? `<div class="r1-thai-text">${pearlFungus.clinicalPearlTh}</div>` : ''}
        </div>
      `
      : '';

    const feedbackBlock =
      this.stage2Feedback && this.stage2FeedbackKind === 'err'
        ? `<div class="r1-feedback-box err r1-desktop-err-feedback">${this.stage2Feedback}</div>`
        : '';

    const mobileToastBlock = this.stage2Feedback
      ? `
        <div class="r1-s2-mobile-toast ${this.stage2FeedbackKind === 'ok' ? 'ok' : 'err'}" role="status">
          <span class="r1-s2-toast-text">
            ${
              this.stage2FeedbackKind === 'ok'
                ? `✓ ${this.stage2Feedback} (${matchedCount}/${scenarioTotal} toward Letter "S")`
                : this.stage2Feedback
            }
          </span>
          <button type="button" class="r1-s2-toast-close" id="r1-s2-toast-close" aria-label="Dismiss message">×</button>
        </div>
      `
      : '';

    const mobilePagerHtml =
      this.stage2MobileView === 'fungi'
        ? `
          <div class="r1-s2-mobile-pager">
            <div class="r1-s2-page-ctrl" role="group" aria-label="Fungi pages">
              <button type="button" class="r1-s2-page-arrow" id="r1-s2-page-prev" aria-label="Previous fungi page" ${this.stage2FungiPage === 0 ? 'disabled' : ''}>◀</button>
              <button type="button" class="r1-s2-page-indicator" id="r1-s2-page-toggle">Page ${this.stage2FungiPage + 1} / 2</button>
              <button type="button" class="r1-s2-page-arrow" id="r1-s2-page-next" aria-label="Next fungi page" ${this.stage2FungiPage === 1 ? 'disabled' : ''}>▶</button>
            </div>
            <button type="button" class="r1-s2-switch-btn ${selectedFungus ? 'is-ready' : ''}" id="r1-s2-go-cases">
              Cases (${matchedCount}/${scenarioTotal}) →
            </button>
          </div>
        `
        : `
          <div class="r1-s2-mobile-pager">
            <button type="button" class="r1-s2-switch-btn secondary" id="r1-s2-go-fungi">
              ← Fungi
            </button>
            <div class="r1-s2-letter-progress" aria-label="Progress toward Letter S">
              LETTER "S" • ${matchedCount}/${scenarioTotal}
            </div>
          </div>
        `;

    return `
      <div class="r1-stage2-wrap" data-s2-view="${this.stage2MobileView}" data-s2-fungi-page="${this.stage2FungiPage}">
        <div class="r1-stage2-header-strip">
          <div class="r1-s2-banner-title">
            <span class="r1-lbl-full">CLINICAL INFECTION TRIAGE — Match the ${scenarioTotal} Clinical Scenarios From All ${ROOM1_CONTAMINANT_FUNGI.length} Identified Fungi</span>
            <span class="r1-lbl-short">CLINICAL TRIAGE</span>
          </div>
          <div class="r1-s2-score-pill">SCORE ${String(this.arcadeScore).padStart(5, '0')} • ${matchedCount}/${scenarioTotal} MATCHED</div>
        </div>
        ${clueBlock}
        ${feedbackBlock}
        ${mobileToastBlock}
        ${pearlBlock}
        <div class="r1-stage2-columns">
          <div class="r1-stage2-col r1-stage2-col-fungi">
            <div class="r1-col-label">
              <span class="r1-lbl-full">1. SELECT CONTAMINANT FUNGUS</span>
              <span class="r1-lbl-short">1. FUNGI (PAGE ${this.stage2FungiPage + 1}/2)</span>
            </div>
            <div class="r1-triage-list">${fungiCards}</div>
          </div>
          <div class="r1-stage2-col r1-stage2-col-cases">
            <div class="r1-col-label">
              <span class="r1-lbl-full">2. MATCH CLINICAL INFECTION SCENARIO</span>
              <span class="r1-lbl-short">2. CLINICAL SCENARIOS (${matchedCount}/${scenarioTotal})</span>
            </div>
            <div class="r1-scenario-list">${scenarioCards}</div>
          </div>
        </div>
        ${mobilePagerHtml}
      </div>
    `;
  }

  private renderCompleteHtml(): string {
    const summaryRows = ROOM1_CONTAMINANT_FUNGI.map(
      (f, idx) => `
      <div class="r1-summary-chip" data-summary-page="${idx < 4 ? 0 : 1}">
        <strong><em>${f.name}</em></strong>
        <span>${f.morphologyShort}</span>
        <small>${f.clinicalTitle}</small>
      </div>
    `
    ).join('');

    return `
      <div class="r1-complete-panel" data-complete-page="${this.completeSummaryPage}">
        <div class="r1-complete-badge-row">
          <div class="r1-letter-award-tile">S</div>
          <div class="r1-complete-copy">
            <div class="r1-complete-pixel-title">CONTAMINANT FUNGI LAB MASTERED!</div>
            <p class="r1-complete-sub">
              ${
                this.letterAlreadyEarned
                  ? 'Unordered Letter "S" is already recorded in your Treehouse Letters (HUD & Journal). No duplicate awarded.'
                  : 'Reward Unlocked: Unordered Letter "S" has been added to your Treehouse Letters in the top HUD & Journal (J)!'
              }
            </p>
            <div class="r1-complete-score">FINAL ARCADE SCORE: ${String(this.arcadeScore).padStart(5, '0')}</div>
          </div>
        </div>

        <div class="r1-summary-grid">${summaryRows}</div>

        <div class="r1-complete-mobile-pager" role="group" aria-label="Species summary pages">
          <button type="button" class="r1-complete-page-btn" id="r1-complete-prev-btn" ${this.completeSummaryPage === 0 ? 'disabled' : ''}>← Prev</button>
          <span class="r1-complete-page-label">Summary ${this.completeSummaryPage + 1}/2</span>
          <button type="button" class="r1-complete-page-btn" id="r1-complete-next-btn" ${this.completeSummaryPage === 1 ? 'disabled' : ''}>Next →</button>
        </div>

        <div class="r1-complete-actions">
          <button type="button" class="r1-secondary-arcade-btn" id="r1-play-again-btn">PLAY AGAIN</button>
          <button type="button" class="r1-primary-arcade-btn" id="r1-return-treehouse-btn">RETURN TO TREEHOUSE</button>
        </div>
      </div>
    `;
  }

  private renderZoomLightboxHtml(id: ContaminantId): string {
    const f = this.getFungus(id);
    return `
      <div class="r1-zoom-backdrop" id="r1-zoom-backdrop">
        <div class="r1-zoom-card" id="r1-zoom-card">
          <div class="r1-zoom-header">
            <span>LACTOPHENOL COTTON BLUE LOUPE — <em>${f.name}</em></span>
            <div class="r1-zoom-header-btns">
              <button type="button" class="r1-ctrl-btn r1-exit-btn" id="r1-zoom-close">CLOSE (ESC)</button>
            </div>
          </div>
          <div class="r1-zoom-viewport" id="r1-zoom-viewport">
            ${this.renderSpecimenMediaHtml(f, 'r1-zoom-img', `Full-size Lactophenol Cotton Blue microscopy of ${f.name}`, 'draggable="false"')}
          </div>
          <div class="r1-zoom-caption">
            Full-size 1× Lactophenol Cotton Blue specimen panel — Press ESC or click outside to close.
          </div>
        </div>
      </div>
    `;
  }

  private wireEvents(): void {
    if (!this.overlayEl) return;

    // Image error fallback -> swap to crisp SVG fallback
    this.overlayEl.querySelectorAll<HTMLImageElement>('img[data-fallback-id]').forEach((img) => {
      img.addEventListener('error', () => {
        img.style.display = 'none';
        const slot = img.nextElementSibling as HTMLElement | null;
        if (slot && slot.classList.contains('r1-lcb-fallback-slot')) {
          slot.style.display = 'block';
        }
      });
    });

    // Topbar toggles
    this.overlayEl.querySelector('#r1-toggle-diff')?.addEventListener('click', () => {
      this.difficulty = this.difficulty === 'beginner' ? 'expert' : 'beginner';
      this.stage1ClueOpen = false;
      this.stage2ClueOpen = false;
      this.cb.onPlaySfx('biocard', 1.05);
      this.render();
    });

    this.overlayEl.querySelector('#r1-toggle-th')?.addEventListener('click', () => {
      this.showThai = !this.showThai;
      this.cb.onPlaySfx('biocard', 1.1);
      this.render();
    });

    this.overlayEl.querySelector('#r1-toggle-timer')?.addEventListener('click', () => {
      this.calmMode = !this.calmMode;
      this.cb.onPlaySfx('biocard', 1.0);
      this.render();
    });

    this.overlayEl.querySelector('#r1-toggle-sound')?.addEventListener('click', () => {
      this.isMuted = this.cb.onToggleMute();
      this.render();
    });

    this.overlayEl.querySelector('#r1-exit-btn')?.addEventListener('click', () => {
      this.cb.onClose();
    });

    // Stage 1 maze click/tap navigation
    const mazeEl = this.overlayEl.querySelector<HTMLCanvasElement>('#r1-maze-canvas');
    if (mazeEl) {
      mazeEl.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        this.handleMazeClick(e.clientX, e.clientY);
      });
    }

    // On-screen D-pad controls
    const dirMap: Record<string, string> = {
      up: 'ArrowUp',
      down: 'ArrowDown',
      left: 'ArrowLeft',
      right: 'ArrowRight',
    };
    this.overlayEl.querySelectorAll<HTMLButtonElement>('.r1-dpad-btn').forEach((btn) => {
      const dir = btn.dataset.dir;
      if (!dir) return;
      const code = dirMap[dir];
      const press = (e: Event) => {
        e.preventDefault();
        this.autoPath = [];
        this.keysHeld.add(code);
        this.updateDesiredDirFromKeys();
      };
      const release = () => {
        this.keysHeld.delete(code);
        this.updateDesiredDirFromKeys();
      };
      btn.addEventListener('pointerdown', press);
      btn.addEventListener('pointerup', release);
      btn.addEventListener('pointerleave', release);
      btn.addEventListener('pointercancel', release);
    });

    // Mobile portrait Mode Switcher & Pager Footer
    this.overlayEl.querySelectorAll<HTMLButtonElement>('[data-r1-page]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.r1Page as 'maze' | 'spore';
        if (target === this.mobilePage) return;
        if (target === 'maze') {
          this.backToMaze();
        } else {
          this.mobilePage = 'spore';
          this.cb.onPlaySfx('biocard', 1.05);
          this.render();
        }
      });
    });

    this.overlayEl.querySelector('#r1-mobile-next-spore')?.addEventListener('click', () => {
      if (this.activeFlagId) {
        this.mobilePage = 'spore';
        this.cb.onPlaySfx('biocard', 1.08);
        this.render();
      } else {
        this.goToNextFlag();
      }
    });

    this.overlayEl.querySelector('#r1-mobile-back-maze')?.addEventListener('click', () => {
      this.backToMaze();
    });

    this.overlayEl.querySelector('#r1-mobile-next-flag')?.addEventListener('click', () => {
      this.goToNextFlag();
    });

    // Stage 1 flag checklist quick-navigate
    this.overlayEl.querySelectorAll<HTMLButtonElement>('[data-nav-flag]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.navFlag as ContaminantId;
        const f = this.getFungus(id);
        const isMobilePortrait =
          window.matchMedia('(max-width: 767px)').matches ||
          window.matchMedia('(max-width: 820px) and (orientation: portrait)').matches;
        if (this.securedFlags.has(id) || isMobilePortrait) {
          this.playerX = f.flagPos.col + 0.5;
          this.playerY = f.flagPos.row + 0.5;
          this.autoPath = [];
          this.openFlagQuiz(id);
          return;
        }
        const start = { col: Math.floor(this.playerX), row: Math.floor(this.playerY) };
        const path = bfsPath(start, f.flagPos);
        if (path.length > 0) {
          this.autoPath = path;
          this.cb.onPlaySfx('biopulse', 1.2);
        } else {
          this.openFlagQuiz(id);
        }
      });
    });

    // Stage 1 quiz choices
    if (this.activeFlagId) {
      const f = this.getFungus(this.activeFlagId);
      const choices = this.stage1ShuffledChoices.get(f.id) ?? f.morphologyChoices;
      this.overlayEl.querySelectorAll<HTMLButtonElement>('[data-choice-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const cid = btn.dataset.choiceId;
          const choice = choices.find((c) => c.id === cid);
          if (choice) this.handleStage1Choice(f, choice);
        });
      });
    }

    this.overlayEl.querySelector('#r1-s1-clue-btn')?.addEventListener('click', () => {
      this.stage1ClueOpen = !this.stage1ClueOpen;
      this.cb.onPlaySfx('biocard', 1.0);
      this.render();
    });

    this.overlayEl.querySelector('#r1-resume-maze-btn')?.addEventListener('click', () => {
      this.resumeMazeSweep();
    });

    this.overlayEl.querySelector('#r1-go-stage2-btn')?.addEventListener('click', () => {
      this.enterStage2();
    });

    // Stage 2 fungus select & scenario matching
    this.overlayEl.querySelectorAll<HTMLElement>('[data-select-fungus]').forEach((card) => {
      card.addEventListener('click', (e) => {
        if ((e.target as HTMLElement).closest('[data-zoom-id]')) return;
        const id = card.dataset.selectFungus as ContaminantId;
        if (this.matchedFungi.has(id)) return;
        this.selectedFungusId = id;
        this.stage2ClueOpen = false;
        this.stage2WrongScenarioId = null;
        this.stage2Feedback = '';
        this.cb.onPlaySfx('biopulse', 1.15);
        this.render();
      });
    });

    this.overlayEl.querySelectorAll<HTMLButtonElement>('[data-scenario-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.scenarioId as ContaminantId;
        const scenario = this.getFungus(id);
        this.handleStage2Match(scenario);
      });
    });

    this.overlayEl.querySelector('#r1-s2-clue-btn')?.addEventListener('click', () => {
      this.stage2ClueOpen = !this.stage2ClueOpen;
      this.cb.onPlaySfx('biocard', 1.0);
      this.render();
    });

    this.overlayEl.querySelector('#r1-s2-page-prev')?.addEventListener('click', () => {
      if (this.stage2FungiPage !== 0) {
        this.stage2FungiPage = 0;
        this.cb.onPlaySfx('biocard', 1.04);
        this.render();
      }
    });

    this.overlayEl.querySelector('#r1-s2-page-next')?.addEventListener('click', () => {
      if (this.stage2FungiPage !== 1) {
        this.stage2FungiPage = 1;
        this.cb.onPlaySfx('biocard', 1.08);
        this.render();
      }
    });

    this.overlayEl.querySelector('#r1-s2-page-toggle')?.addEventListener('click', () => {
      this.stage2FungiPage = this.stage2FungiPage === 0 ? 1 : 0;
      this.cb.onPlaySfx('biocard', 1.06);
      this.render();
    });

    this.overlayEl.querySelector('#r1-s2-go-cases')?.addEventListener('click', () => {
      this.stage2MobileView = 'cases';
      this.cb.onPlaySfx('biocard', 1.1);
      this.render();
    });

    this.overlayEl.querySelector('#r1-s2-go-fungi')?.addEventListener('click', () => {
      this.stage2MobileView = 'fungi';
      this.stage2WrongScenarioId = null;
      this.cb.onPlaySfx('biocard', 1.02);
      this.render();
    });

    this.overlayEl.querySelector('#r1-s2-toast-close')?.addEventListener('click', () => {
      this.stage2Feedback = '';
      this.stage2FeedbackKind = '';
      this.render();
    });

    // Magnify / Loupe open & close
    this.overlayEl.querySelectorAll<HTMLElement>('[data-zoom-id]').forEach((el) => {
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = el.dataset.zoomId as ContaminantId;
        this.zoomedFungusId = id;
        this.cb.onPlaySfx('lens', 1.15);
        this.render();
      });
    });

    this.overlayEl.querySelector('#r1-zoom-close')?.addEventListener('click', () => {
      this.zoomedFungusId = null;
      this.render();
    });

    this.overlayEl.querySelector('#r1-zoom-backdrop')?.addEventListener('click', (e) => {
      if ((e.target as HTMLElement).id === 'r1-zoom-backdrop') {
        this.zoomedFungusId = null;
        this.render();
      }
    });

    // Complete screen actions & mobile 2-page summary pager
    this.overlayEl.querySelector('#r1-complete-prev-btn')?.addEventListener('click', () => {
      if (this.completeSummaryPage !== 0) {
        this.completeSummaryPage = 0;
        this.cb.onPlaySfx('biocard', 1.04);
        this.render();
      }
    });

    this.overlayEl.querySelector('#r1-complete-next-btn')?.addEventListener('click', () => {
      if (this.completeSummaryPage !== 1) {
        this.completeSummaryPage = 1;
        this.cb.onPlaySfx('biocard', 1.08);
        this.render();
      }
    });

    this.overlayEl.querySelector('#r1-play-again-btn')?.addEventListener('click', () => {
      this.letterAlreadyEarned = true;
      this.resetProgress();
      this.cb.onPlaySfx('chime', 1.05);
      this.render();
    });

    this.overlayEl.querySelector('#r1-return-treehouse-btn')?.addEventListener('click', () => {
      this.cb.onClose();
    });
  }
}
