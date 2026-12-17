export type GameScreen = 'title' | 'playing' | 'gameover';

export type WorldArea = 'cove' | 'storm' | 'treehouse';

export type SpecimenKind = 'mycoral' | 'spore';

export type MorphologyId =
  | 'true_hyphae'
  | 'pseudohyphae'
  | 'septated_hyphae'
  | 'aseptate_hyphae'
  | 'arthroconidia'
  | 'phialoconidia'
  | 'ascospores'
  | 'basidiospores'
  | 'sporangiospores'
  | 'blastoconidia'
  | 'chlamydoconidia'
  | 'zygospore'
  | 'tuberculate_macroconidia'
  | 'spherule';

export interface SpecimenQuestion {
  prompt: string;
  answer: string;
}

export interface SpecimenDefinition {
  id: MorphologyId;
  name: string;
  kind: SpecimenKind;
  habitat: 'reef' | 'jungle' | 'bluff' | 'mushroom' | 'flower';
  requiresRain?: boolean;
  summary: string;
  microHint: string;
  modelFile?: string;
  tintHex: string;
  questions: SpecimenQuestion[];
}

export interface WorldSpecimenState {
  uid: string;
  def: SpecimenDefinition;
  questionIndex: number;
  collected: boolean;
  stolenByCrabCount: number;
  x: number;
  y: number;
  z: number;
  baseX: number;
  baseZ: number;
}

export interface GameStateSnapshot {
  screen: GameScreen;
  area: WorldArea;
  score: number;
  lives: number;
  phase: 1 | 2 | 3;
  mycoralFound: number;
  mycoralTotal: number;
  sporesFound: number;
  sporesRequired: number;
  sporesTotal: number;
  balloonUnlocked: boolean;
  rainActive: boolean;
  rainCountdown: number;
  lensActive: boolean;
  journalOpen: boolean;
  keypadOpen: boolean;
  room1LabOpen: boolean;
  room1LabCompleted: boolean;
  room1FeastOpen: boolean;
  room1FeastCompleted: boolean;
  room2LabOpen: boolean;
  dermalGameOpen: boolean;
  room3LabOpen: boolean;
  room3LabCompleted: boolean;
  room3StationAOpen: boolean;
  room3StationACompleted: boolean;
  room3StationBOpen: boolean;
  room3StationBCompleted: boolean;
  room4BedroomOpen: boolean;
  room4BedroomCompleted: boolean;
  room5LabOpen: boolean;
  room6StationAOpen: boolean;
  room6StationACompleted: boolean;
  room6StationBOpen: boolean;
  room6StationBCompleted: boolean;
  collectedLetters: string[];
  boatUnlocked: boolean;
  boatEscaping: boolean;
  stormProgress: number;
  stormCaptionTag: string;
  stormBanner: string;
  currentRoom: string | null;
  inspectingId: string | null;
  underwater: boolean;
  pointerLocked: boolean;
  elapsedSeconds: number;
  crabSteals: number;
  player: {
    x: number;
    y: number;
    z: number;
    yaw: number;
    pitch: number;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  masterCode: string;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  toggleLens(): void;
  toggleJournal(): void;
  toggleRain(): void;
  completePhase1(): void;
  moveToNearestObjective(): string | null;
  inspectNearest(): boolean;
  answerInspection(answer: string): boolean;
  triggerStormTransition(): void;
  enterTreehouseCove(): void;
  teleportToRoom(roomIndex: number): string | null;
  setTreehousePose(lx: number, y: number, lz: number, yaw: number, pitch?: number): void;
  openRoom1Lab(): void;
  closeRoom1Lab(): void;
  completeRoom1Lab(): void;
  openRoom1Feast(): void;
  closeRoom1Feast(): void;
  completeRoom1Feast(): void;
  openRoom2Lab(): void;
  closeRoom2Lab(): void;
  openDermalGame(): void;
  closeDermalGame(): void;
  completeDermalGame(): void;
  openRoom3Lab(): void;
  closeRoom3Lab(): void;
  completeRoom3Lab(): void;
  openRoom3StationA(): void;
  closeRoom3StationA(): void;
  completeRoom3StationA(): void;
  openRoom3StationB(): void;
  closeRoom3StationB(): void;
  completeRoom3StationB(): void;
  openRoom4Bedroom(): void;
  closeRoom4Bedroom(): void;
  completeRoom4Bedroom(): void;
  openRoom5Lab(): void;
  closeRoom5Lab(): void;
  completeRoom5Lab(): void;
  openRoom6StationA(): void;
  closeRoom6StationA(): void;
  completeRoom6StationA(): void;
  openRoom6StationB(): void;
  closeRoom6StationB(): void;
  completeRoom6StationB(): void;
  openLockbox(): void;
  submitMasterCode(code: string): boolean;
  returnToTreehouse(): void;
  setCollectedLettersForTest(letters: string[]): void;
}

declare global {
  interface Window {
    game?: GameHandle;
    pillowfort?: {
      storage?: {
        get<T = unknown>(key: string, defaultValue?: T): Promise<T | null>;
        set<T>(key: string, value: T): Promise<T>;
        delete(key: string): Promise<void>;
        onAutoSave?(cb: (reason: string) => Record<string, unknown> | void, opts?: { intervalMs?: number }): () => void;
      };
      gamepad?: {
        setControls(controls: Record<string, unknown> | null): void;
      };
      multiplayer?: unknown;
    };
  }
}
