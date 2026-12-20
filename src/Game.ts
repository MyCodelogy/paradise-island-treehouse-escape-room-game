import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { SoundManager } from './audio/SoundManager';
import { loadProfile, saveProfile, SavedProfile, setTouchControls } from './platform';
import { GameHandle, GameScreen, GameStateSnapshot, MorphologyId, WorldArea } from './types';
import { OverlayUI } from './ui/OverlayUI';
import { Room1ContaminantModal } from './ui/Room1ContaminantModal';
import { Room1BeachFeastModal } from './ui/Room1BeachFeastModal';
import { Room2LabModal } from './ui/Room2LabModal';
import { DermalTugOfWarModal } from './ui/DermalTugOfWarModal';
import { Room3SubcutaneousModal } from './ui/Room3SubcutaneousModal';
import { Room4CrosswordModal } from './ui/Room4CrosswordModal';
import { Room5SystemicModal } from './ui/Room5SystemicModal';
import { Room6IndiaInkModal } from './ui/Room6IndiaInkModal';
import { Room6HyphalModal } from './ui/Room6HyphalModal';
import { BALLOON_PAD, COVE2_ORIGIN, CoveEnvironment, getTerrainHeight, RAIN_DRUM_POS, WATER_LEVEL } from './world/Terrain';
import {
  BOAT_MOOR_POS,
  DERMAL_CONSOLE_POS,
  getPhase2TerrainHeight,
  LAB2_BENCH_POS,
  LANDED_BALLOON_POS,
  LOCKBOX_POS,
  PHASE2_SPAWN,
  ROOM1_CONSOLE_POS,
  ROOM1_FEAST_TABLE_POS,
  ROOM3_BENCH_POS,
  ROOM4_DESK_POS,
  ROOM5_WORKBENCH_POS,
  ROOM6_STATION_A_POS,
  ROOM6_STATION_B_POS,
  TreehouseArea,
  TREEHOUSE_ROOMS,
} from './world/TreehouseArea';
import { SpecimenVisual, WorldEntities } from './world/WorldEntities';
import { createResilientWebGLRenderer, renderWebGLFallbackOverlay } from './webglRecovery';

const SPORES_REQUIRED_TO_ESCAPE = 8;
const DRY_DURATION = 34;
const RAIN_DURATION = 20;
const STORM_DURATION = 12.5;
const BOAT_ESCAPE_DURATION = 4.2;
const MASTER_BOAT_CODE = '386487';

export class MycoralGame {
  private canvas: HTMLCanvasElement;
  private uiRoot: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private usedFallbackRenderer = false;
  private contextLost = false;
  private contextLostOverlay: HTMLElement | null = null;
  private disposed = false;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private composer: EffectComposer;
  private bloomPass: UnrealBloomPass;
  private timer = new THREE.Timer();
  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private fog: THREE.FogExp2;

  private env: CoveEnvironment;
  private entities: WorldEntities;
  private treehouse: TreehouseArea;
  private sound = new SoundManager();
  private ui: OverlayUI;
  private room1Lab: Room1ContaminantModal;
  private room1Feast: Room1BeachFeastModal;
  private room2Lab: Room2LabModal;
  private dermalGame: DermalTugOfWarModal;
  private room3Lab: Room3SubcutaneousModal;
  private room4Bedroom: Room4CrosswordModal;
  private room5Lab: Room5SystemicModal;
  private room6StationA: Room6IndiaInkModal;
  private room6StationB: Room6HyphalModal;
  private labMountRoot: HTMLElement;

  private underwaterEl = document.getElementById('underwater-vignette');
  private rainEl = document.getElementById('rain-vignette');
  private lensEl = document.getElementById('lens-vignette');
  private stormFadeEl = document.getElementById('storm-fade');
  private lightningFlashEl = document.getElementById('lightning-flash');

  private screen: GameScreen = 'title';
  private area: WorldArea = 'cove';
  private paused = false;
  private score = 0;
  private crabSteals = 0;
  private elapsedSeconds = 0;
  private animTime = 0;

  private rainActive = false;
  private rainCountdown = 26;
  private rainFactor = 0;

  // Phase 2 Storm & Boat Escape state
  private stormTimer = -1;
  private stormSwitchedToTreehouse = false;
  private stormCaptionTag = '';
  private stormBanner = '';
  private lightningFlashAlpha = 0;
  private stormRainStarted = false;
  private stormThunder1Played = false;
  private stormWind1Played = false;
  private stormThunder2Played = false;
  private stormWind2Played = false;
  private stormLandingPlayed = false;
  private currentRoom: string | null = null;
  private keypadOpen = false;
  private room1LabOpen = false;
  private room1FeastOpen = false;
  private room1FeastCompleted = false;
  private room2LabOpen = false;
  private dermalGameOpen = false;
  private room3StationAOpen = false;
  private room3StationBOpen = false;
  private room4BedroomOpen = false;
  private room4BedroomCompleted = false;
  private room5LabOpen = false;
  private room6StationAOpen = false;
  private room6StationBOpen = false;
  private get room3LabOpen(): boolean {
    return this.room3StationAOpen || this.room3StationBOpen;
  }
  private collectedLetters: string[] = [];
  private awardedLetterStations = new Set<string>();
  private boatUnlocked = false;
  private boatEscapeTimer = -1;

  private lensActive = false;
  private lensWasActiveBeforeInspect = false;
  private journalOpen = false;
  private inspectingSpec: SpecimenVisual | null = null;
  private unlockedIds = new Set<MorphologyId>();
  private profile: SavedProfile = { bestTimeSeconds: null, bestScore: 0, unlockedStickers: [] };

  // Player state
  private playerPos = new THREE.Vector3(-11, 2.2, -4.5);
  private playerVel = new THREE.Vector3();
  private yaw = -2.32;
  private pitch = -0.02;
  private underwater = false;
  private onGround = true;

  // Input state
  private keys = new Set<string>();
  private pointerLocked = false;
  private isDraggingLook = false;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private touchMoveX = 0;
  private touchMoveZ = 0;
  private touchJumpHeld = false;
  private lookPointerId: number | null = null;
  private lookLastX = 0;
  private lookLastY = 0;
  private lookStartTime = 0;
  private lookMovedDist = 0;
  private lastTouchTime = 0;
  private raycaster = new THREE.Raycaster();
  private pointerNdc = new THREE.Vector2();

  private nearestTarget:
    | { type: 'specimen'; spec: SpecimenVisual; dist: number }
    | { type: 'drum'; dist: number }
    | { type: 'balloon'; dist: number }
    | { type: 'lockbox'; dist: number }
    | { type: 'room1_console'; dist: number }
    | { type: 'room1_feast_table'; dist: number }
    | { type: 'lab2'; dist: number }
    | { type: 'dermal_console'; dist: number }
    | { type: 'room3_arcade'; dist: number }
    | { type: 'room3_lab_bench'; dist: number }
    | { type: 'room4_desk'; dist: number }
    | { type: 'room5_workbench'; dist: number }
    | { type: 'room6_station_a'; dist: number }
    | { type: 'room6_station_b'; dist: number }
    | null = null;

  constructor(canvas: HTMLCanvasElement, uiRoot: HTMLElement) {
    this.uiRoot = uiRoot;
    this.labMountRoot = document.getElementById('app') || document.body;
    const rendererResult = createResilientWebGLRenderer(canvas);
    this.canvas = rendererResult.canvas;
    this.renderer = rendererResult.renderer;
    this.usedFallbackRenderer = rendererResult.usedFallback;
    this.renderer.setPixelRatio(
      this.usedFallbackRenderer ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    this.scene = new THREE.Scene();
    this.fog = new THREE.FogExp2(0x3fa0e8, 0.0016);
    this.scene.fog = this.fog;

    const w = this.canvas.parentElement?.clientWidth || window.innerWidth;
    const h = this.canvas.parentElement?.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(70, w / h, 0.1, 320);
    this.camera.rotation.order = 'YXZ';
    this.scene.add(this.camera);

    // Physical lighting: sunny archipelagic hemisphere + warm tropical directional sun
    this.hemiLight = new THREE.HemisphereLight(0xd2f7ff, 0x22542a, 1.18);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xffebb8, 3.15);
    this.sunLight.position.set(28, 38, 22);
    this.sunLight.castShadow = true;
    const shadowSize = this.usedFallbackRenderer ? 512 : 1024;
    this.sunLight.shadow.mapSize.set(shadowSize, shadowSize);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 110;
    this.sunLight.shadow.camera.left = -38;
    this.sunLight.shadow.camera.right = 38;
    this.sunLight.shadow.camera.top = 38;
    this.sunLight.shadow.camera.bottom = -38;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    // Post-processing pipeline
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloomPass = new UnrealBloomPass(new THREE.Vector2(w, h), 0.18, 0.45, 0.92);
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new OutputPass());

    this.env = new CoveEnvironment(this.scene);
    this.entities = new WorldEntities();
    this.scene.add(this.entities.group);
    this.treehouse = new TreehouseArea(this.scene);

    this.room1Lab = new Room1ContaminantModal({
      onClose: () => this.closeRoom1Lab(),
      onToggleMute: () => this.sound.toggleMute(),
      onPlaySfx: (name, rate) => this.sound.playSfx(name, rate),
      onComplete: (letter, bonusScore) => this.handleRoom1Complete(letter, bonusScore),
    });

    this.room1Feast = new Room1BeachFeastModal({
      onClose: () => this.closeRoom1Feast(),
      onToggleMute: () => this.sound.toggleMute(),
      onPlaySfx: (name, rate) => this.sound.playSfx(name, rate),
      onComplete: (bonusScore) => this.handleRoom1FeastComplete(bonusScore),
    });

    this.room4Bedroom = new Room4CrosswordModal({
      onClose: () => this.closeRoom4Bedroom(),
      onToggleMute: () => this.sound.toggleMute(),
      onPlaySfx: (name, rate) => this.sound.playSfx(name, rate),
      onComplete: (bonusScore) => this.handleRoom4BedroomComplete(bonusScore),
    });

    this.room2Lab = new Room2LabModal({
      onClose: () => this.closeRoom2Lab(),
      onToggleMute: () => this.sound.toggleMute(),
      onPlaySfx: (name, rate) => this.sound.playSfx(name, rate),
      onCaseSolved: (letter, bonusScore, _caseId, completedCount, totalCases) =>
        this.handleRoom2CaseSolved(letter, bonusScore, completedCount, totalCases),
    });

    this.dermalGame = new DermalTugOfWarModal({
      onClose: () => this.closeDermalGame(),
      onToggleMute: () => this.sound.toggleMute(),
      onPlaySfx: (name, rate) => this.sound.playSfx(name, rate),
      onVictory: (letter, bonusScore) => this.handleDermalVictory(letter, bonusScore),
    });

    this.room3Lab = new Room3SubcutaneousModal({
      onClose: () => this.closeRoom3Lab(),
      onToggleMute: () => this.sound.toggleMute(),
      onPlaySfx: (name, rate) => this.sound.playSfx(name, rate),
      onStationAComplete: (bonusScore) => this.handleRoom3StationAComplete(bonusScore),
      onStationBComplete: (bonusScore) => this.handleRoom3StationBComplete(bonusScore),
    });

    this.room5Lab = new Room5SystemicModal({
      onClose: () => this.closeRoom5Lab(),
      onToggleMute: () => this.sound.toggleMute(),
      onPlaySfx: (name, rate) => this.sound.playSfx(name, rate),
      onComplete: (letter, bonusScore) => this.handleRoom5Complete(letter, bonusScore),
    });

    this.room6StationA = new Room6IndiaInkModal({
      onClose: () => this.closeRoom6StationA(),
      onToggleMute: () => this.sound.toggleMute(),
      onPlaySfx: (name, rate) => this.sound.playSfx(name, rate),
      onStationAComplete: (bonusScore) => this.handleRoom6StationAComplete(bonusScore),
      isStationBComplete: () => this.room6StationB.isCompleted(),
    });

    this.room6StationB = new Room6HyphalModal({
      onClose: () => this.closeRoom6StationB(),
      onToggleMute: () => this.sound.toggleMute(),
      onPlaySfx: (name, rate) => this.sound.playSfx(name, rate),
      onStationBComplete: (bonusScore) => this.handleRoom6StationBComplete(bonusScore),
      isStationAComplete: () => this.room6StationA.isCompleted(),
    });

    this.ui = new OverlayUI(uiRoot, {
      onStart: () => this.startGame(),
      onRestart: () => this.startGame(),
      onReturnToIsland: () => this.returnToTreehouse(),
      onToggleLens: () => this.toggleLens(),
      onToggleJournal: () => this.toggleJournal(),
      onToggleMute: () => this.sound.toggleMute(),
      onInteract: () => this.handleInteract(),
      onAnswerInspection: (ans) => this.answerInspection(ans),
      onCloseInspection: () => this.closeInspection(),
      onCloseJournal: () => this.closeJournal(),
      onSkipStorm: () => this.finishStormAndEnterTreehouse(),
      onSkipToPhase2: () => this.skipToPhase2(),
      onLaunchBalloon: () => this.triggerStormTransition(),
      onSubmitMasterCode: (code) => this.submitMasterCode(code),
      onCloseKeypad: () => this.closeKeypad(),
      onPlayKeypadTap: () => this.sound.playSfx('drop', 1.35),
      onPlayKeypadError: () => this.sound.playSfx('wrong_choice'),
      onTouchMove: (x, z) => {
        this.touchMoveX = x;
        this.touchMoveZ = z;
      },
      onTouchJump: (held) => {
        this.touchJumpHeld = held;
      },
    });

    this.initTouchDeviceDetection();
    this.bindEvents();
    this.handleResize();
    this.registerWindowHandle();
  }

  private initTouchDeviceDetection(): void {
    const isTouch =
      Boolean(window.matchMedia?.('(pointer: coarse)').matches) ||
      navigator.maxTouchPoints > 0 ||
      'ontouchstart' in window;
    if (isTouch) {
      document.body.classList.add('touch-ui');
    }
    window.addEventListener(
      'touchstart',
      () => {
        document.body.classList.add('touch-ui');
      },
      { passive: true, once: true }
    );
  }

  public async init(): Promise<void> {
    this.resetPlayerToSpawn();
    this.updateCameraTransform();
    this.stepSimulation(0.016);
    this.renderFrame();
    requestAnimationFrame((t) => this.loop(t));

    this.profile = await loadProfile();
    await this.entities.loadAll(this.camera, this.env.cliffMeshes);
    this.treehouse.attachLoadedModels((p) => this.entities.cloneTemplate(p));
  }

  private resetPlayerToSpawn(): void {
    const sx = -11;
    const sz = -4.5;
    this.playerPos.set(sx, getTerrainHeight(sx, sz) + 1.65, sz);
    this.playerVel.set(0, 0, 0);
    this.yaw = -2.32;
    this.pitch = -0.02;
    this.underwater = false;
    this.onGround = true;
  }

  private resetPlayerToTreehouseSpawn(): void {
    const sx = PHASE2_SPAWN.x;
    const sz = PHASE2_SPAWN.z;
    this.playerPos.set(sx, getPhase2TerrainHeight(sx, sz) + 1.65, sz);
    this.playerVel.set(0, 0, 0);
    this.yaw = PHASE2_SPAWN.yaw;
    this.pitch = 0.06;
    this.underwater = false;
    this.onGround = true;
    this.currentRoom = null;
  }

  public startGame(): void {
    this.sound.unlockAndStart();
    this.screen = 'playing';
    this.area = 'cove';
    this.score = 0;
    this.crabSteals = 0;
    this.elapsedSeconds = 0;
    this.rainActive = false;
    this.rainCountdown = 24;
    this.rainFactor = 0;
    this.stormTimer = -1;
    this.stormSwitchedToTreehouse = false;
    this.stormCaptionTag = '';
    this.stormBanner = '';
    this.lightningFlashAlpha = 0;
    this.stormRainStarted = false;
    this.stormThunder1Played = false;
    this.stormWind1Played = false;
    this.stormThunder2Played = false;
    this.stormWind2Played = false;
    this.stormLandingPlayed = false;
    this.currentRoom = null;
    this.keypadOpen = false;
    this.room1LabOpen = false;
    this.room1Lab.close();
    this.room1Lab.resetProgress();
    this.room1FeastOpen = false;
    this.room1FeastCompleted = false;
    this.room1Feast.close();
    this.room1Feast.resetProgress();
    this.treehouse.setRoom1FeastUnlocked(false);
    this.room4BedroomOpen = false;
    this.room4BedroomCompleted = false;
    this.room4Bedroom.close();
    this.room4Bedroom.resetProgress();
    this.treehouse.setRoom4BedroomUnlocked(false);
    this.room2LabOpen = false;
    this.room2Lab.close();
    this.room2Lab.resetProgress();
    this.dermalGameOpen = false;
    this.dermalGame.close();
    this.dermalGame.resetProgress();
    this.room3StationAOpen = false;
    this.room3StationBOpen = false;
    this.room3Lab.close();
    this.room3Lab.resetProgress();
    this.room5LabOpen = false;
    this.room5Lab.close();
    this.room5Lab.resetProgress();
    this.room6StationAOpen = false;
    this.room6StationA.close();
    this.room6StationA.resetProgress();
    this.room6StationBOpen = false;
    this.room6StationB.close();
    this.room6StationB.resetProgress();
    this.collectedLetters = [];
    this.awardedLetterStations.clear();
    this.boatUnlocked = false;
    this.boatEscapeTimer = -1;
    this.lensActive = false;
    this.entities.resetLensHolster();
    this.journalOpen = false;
    this.inspectingSpec = null;
    this.unlockedIds.clear();

    this.env.setCoveVisible(true);
    this.entities.group.visible = true;
    this.entities.balloonGroup.visible = true;
    this.treehouse.group.visible = true;
    this.treehouse.setLandedBalloonVisible(false);
    this.treehouse.setBoatUnlockedVisual(false);
    if (this.stormFadeEl) this.stormFadeEl.style.opacity = '0';
    if (this.lightningFlashEl) this.lightningFlashEl.style.opacity = '0';

    this.entities.resetAllSpecimens();
    this.resetPlayerToSpawn();
    this.sound.setZone('sunny');
    this.ui.showToast('Welcome to the cove! Walk into the turquoise lagoon to snorkel for 4 Mycoral.', 'info', 4.5);
    this.syncTouchControls();
  }

  public skipToPhase2(): void {
    this.sound.unlockAndStart();
    if (this.screen !== 'playing') {
      this.screen = 'playing';
    }
    this.finishStormAndEnterTreehouse();
  }

  public triggerStormTransition(): void {
    if (this.area === 'storm' || this.area === 'treehouse') return;
    this.sound.unlockAndStart();
    if (this.screen !== 'playing') {
      this.screen = 'playing';
    }
    this.area = 'storm';
    this.stormTimer = 0;
    this.stormSwitchedToTreehouse = false;
    this.stormCaptionTag = 'Balloon Launch';
    this.stormBanner = 'Rising high above the turquoise lagoon...';
    this.lightningFlashAlpha = 0;
    this.stormRainStarted = false;
    this.stormThunder1Played = false;
    this.stormWind1Played = false;
    this.stormThunder2Played = false;
    this.stormWind2Played = false;
    this.stormLandingPlayed = false;
    this.lensActive = false;
    this.entities.resetLensHolster();
    this.journalOpen = false;
    this.inspectingSpec = null;
    this.keypadOpen = false;
    this.room1LabOpen = false;
    this.room1Lab.close();
    this.room1FeastOpen = false;
    this.room1Feast.close();
    this.room4BedroomOpen = false;
    this.room4Bedroom.close();
    this.room2LabOpen = false;
    this.room2Lab.close();
    this.dermalGameOpen = false;
    this.dermalGame.close();
    this.room3StationAOpen = false;
    this.room3StationBOpen = false;
    this.room3Lab.close();
    this.room5LabOpen = false;
    this.room5Lab.close();
    this.room6StationAOpen = false;
    this.room6StationA.close();
    this.room6StationBOpen = false;
    this.room6StationB.close();
    this.rainActive = false;
    this.rainFactor = 0;
    this.env.setCoveVisible(true);
    this.entities.group.visible = true;
    this.entities.balloonGroup.visible = true;
    this.entities.balloonGroup.position.set(BALLOON_PAD.x, BALLOON_PAD.y + 0.05, BALLOON_PAD.z);
    this.entities.balloonGroup.rotation.set(0, 0, 0);
    this.treehouse.group.visible = true;
    this.treehouse.setLandedBalloonVisible(false);
    if (this.stormFadeEl) this.stormFadeEl.style.opacity = '0';
    if (this.lightningFlashEl) this.lightningFlashEl.style.opacity = '0';
    this.underwaterEl?.classList.remove('active');
    this.lensEl?.classList.remove('active');
    this.rainEl?.classList.remove('active');
    this.sound.setZone('sunny');
    this.sound.playSfx('balloon');
    if (document.pointerLockElement) {
      document.exitPointerLock?.();
    }
    this.syncTouchControls();
  }

  public finishStormAndEnterTreehouse(): void {
    this.area = 'treehouse';
    this.stormTimer = -1;
    this.stormSwitchedToTreehouse = true;
    this.stormCaptionTag = '';
    this.stormBanner = '';
    this.lightningFlashAlpha = 0;
    this.rainActive = false;
    this.rainFactor = 0;
    this.lensActive = false;
    this.entities.resetLensHolster();
    this.journalOpen = false;
    this.inspectingSpec = null;
    this.keypadOpen = false;
    this.room1LabOpen = false;
    this.room1Lab.close();
    this.room1FeastOpen = false;
    this.room1Feast.close();
    this.room4BedroomOpen = false;
    this.room4Bedroom.close();
    this.room2LabOpen = false;
    this.room2Lab.close();
    this.dermalGameOpen = false;
    this.dermalGame.close();
    this.room3StationAOpen = false;
    this.room3StationBOpen = false;
    this.room3Lab.close();
    this.room5LabOpen = false;
    this.room5Lab.close();
    this.room6StationAOpen = false;
    this.room6StationA.close();
    this.room6StationBOpen = false;
    this.room6StationB.close();
    this.env.setCoveVisible(true);
    this.entities.group.visible = true;
    this.entities.balloonGroup.visible = false;
    this.treehouse.group.visible = true;
    this.treehouse.setLandedBalloonVisible(true);
    if (this.stormFadeEl) this.stormFadeEl.style.opacity = '0';
    if (this.lightningFlashEl) this.lightningFlashEl.style.opacity = '0';
    this.rainEl?.classList.remove('active');

    this.resetPlayerToTreehouseSpawn();
    this.sound.setZone('sunny');
    this.ui.showToast(
      'Safe landing on the eastern cove! Explore the 6-room banyan treehouse (visit Room 2 & Room 5: Canopy Lookout!) and check the locked escape boat.',
      'success',
      5.2
    );
    this.syncTouchControls();
  }

  public toggleLens(): void {
    if (
      this.screen !== 'playing' ||
      this.area === 'storm' ||
      this.inspectingSpec ||
      this.journalOpen ||
      this.keypadOpen ||
      this.room1LabOpen ||
      this.room1FeastOpen ||
      this.room4BedroomOpen ||
      this.room2LabOpen ||
      this.dermalGameOpen ||
      this.room3LabOpen ||
      this.room5LabOpen ||
      this.room6StationAOpen ||
      this.room6StationBOpen
    ) {
      return;
    }
    if (this.nearestTarget?.type === 'lab2') {
      this.openRoom2Lab();
      return;
    }
    this.lensActive = !this.lensActive;
    this.sound.playSfx('lens');
  }

  public toggleJournal(): void {
    if (
      this.screen !== 'playing' ||
      this.area === 'storm' ||
      this.inspectingSpec ||
      this.keypadOpen ||
      this.room1LabOpen ||
      this.room1FeastOpen ||
      this.room4BedroomOpen ||
      this.room2LabOpen ||
      this.dermalGameOpen ||
      this.room3LabOpen ||
      this.room5LabOpen ||
      this.room6StationAOpen ||
      this.room6StationBOpen
    ) {
      return;
    }
    this.journalOpen = !this.journalOpen;
    if (this.journalOpen && document.pointerLockElement) {
      document.exitPointerLock?.();
    }
    this.syncTouchControls();
  }

  private closeJournal(): void {
    this.journalOpen = false;
    this.syncTouchControls();
  }

  private closeInspection(): void {
    this.inspectingSpec = null;
    this.lensActive = this.lensWasActiveBeforeInspect;
    this.syncTouchControls();
  }

  public openRoom1Lab(): void {
    if (
      this.room1LabOpen ||
      this.room1FeastOpen ||
      this.room4BedroomOpen ||
      this.room2LabOpen ||
      this.dermalGameOpen ||
      this.room3LabOpen ||
      this.room5LabOpen ||
      this.room6StationAOpen ||
      this.room6StationBOpen ||
      this.boatEscapeTimer >= 0
    ) {
      return;
    }
    this.sound.unlockAndStart();
    if (this.screen !== 'playing') {
      this.screen = 'playing';
    }
    this.room1LabOpen = true;
    this.lensActive = false;
    this.entities.resetLensHolster();
    this.journalOpen = false;
    this.inspectingSpec = null;
    this.keypadOpen = false;
    if (document.pointerLockElement) {
      document.exitPointerLock?.();
    }
    this.sound.setZone('dermal');
    this.sound.playSfx('chime');
    this.room1Lab.open(
      this.labMountRoot,
      this.sound.isMuted(),
      this.awardedLetterStations.has('room1_contaminant_lab')
    );
    this.syncTouchControls();
  }

  public closeRoom1Lab(): void {
    if (!this.room1LabOpen) return;
    this.room1LabOpen = false;
    this.room1Lab.close();
    this.sound.setZone(this.underwater ? 'underwater' : this.rainActive ? 'rain' : 'sunny');
    this.syncTouchControls();
    this.syncHudNow();
  }

  private handleRoom1Complete(letter: string, bonusScore: number): void {
    this.score += bonusScore;
    const newlyAdded = this.awardTreehouseLetter(letter, 'room1_contaminant_lab');
    if (newlyAdded) {
      this.ui.showToast(
        `Contaminant Fungi Lab Mastered! Unordered Letter "${letter}" added to your Treehouse Letters (${this.collectedLetters.length}/6)!`,
        'success',
        5.5
      );
    } else {
      this.ui.showToast(
        `Contaminant Fungi Lab completed again! (+${bonusScore} pts)`,
        'success',
        3.6
      );
    }
    this.profile.bestScore = Math.max(this.profile.bestScore, this.score);
    void saveProfile(this.profile);
    this.syncHudNow();
  }

  public openRoom1Feast(): void {
    if (
      this.room1FeastOpen ||
      this.room4BedroomOpen ||
      this.room1LabOpen ||
      this.room2LabOpen ||
      this.dermalGameOpen ||
      this.room3LabOpen ||
      this.room5LabOpen ||
      this.room6StationAOpen ||
      this.room6StationBOpen ||
      this.boatEscapeTimer >= 0
    ) {
      return;
    }
    this.sound.unlockAndStart();
    if (this.screen !== 'playing') {
      this.screen = 'playing';
    }
    this.room1FeastOpen = true;
    this.lensActive = false;
    this.entities.resetLensHolster();
    this.journalOpen = false;
    this.inspectingSpec = null;
    this.keypadOpen = false;
    if (document.pointerLockElement) {
      document.exitPointerLock?.();
    }
    this.sound.playSfx('chime');
    this.room1Feast.open(this.labMountRoot, this.sound.isMuted(), this.room1FeastCompleted);
    this.syncTouchControls();
  }

  public closeRoom1Feast(): void {
    if (!this.room1FeastOpen) return;
    this.room1FeastOpen = false;
    this.room1Feast.close();
    this.sound.setZone(this.underwater ? 'underwater' : this.rainActive ? 'rain' : 'sunny');
    this.syncTouchControls();
    this.syncHudNow();
  }

  private handleRoom1FeastComplete(bonusScore: number): void {
    const firstTime = !this.room1FeastCompleted;
    this.room1FeastCompleted = true;
    this.score += bonusScore;
    // Dynamically spawn the full 3D Thai Mookata feast onto the Room 1 dining table!
    // BONUS ONLY: intentionally does NOT modify or overwrite the 6-letter FUNGUS collection.
    this.treehouse.setRoom1FeastUnlocked(true);
    if (firstTime) {
      this.ui.showToast(
        `Thai Mookata Beach Feast Unlocked! (+${bonusScore} bonus pts) Check the sizzling 3D feast on the Room 1 dining table & your Journal (J)!`,
        'success',
        5.8
      );
    } else {
      this.ui.showToast(
        `Thai Mookata Beach Feast replayed! (+${bonusScore} bonus pts)`,
        'success',
        3.8
      );
    }
    this.profile.bestScore = Math.max(this.profile.bestScore, this.score);
    void saveProfile(this.profile);
    this.syncHudNow();
  }

  public openRoom4Bedroom(): void {
    if (
      this.room4BedroomOpen ||
      this.room1FeastOpen ||
      this.room1LabOpen ||
      this.room2LabOpen ||
      this.dermalGameOpen ||
      this.room3LabOpen ||
      this.room5LabOpen ||
      this.room6StationAOpen ||
      this.room6StationBOpen ||
      this.boatEscapeTimer >= 0
    ) {
      return;
    }
    this.sound.unlockAndStart();
    if (this.screen !== 'playing') {
      this.screen = 'playing';
    }
    this.room4BedroomOpen = true;
    this.lensActive = false;
    this.entities.resetLensHolster();
    this.journalOpen = false;
    this.inspectingSpec = null;
    this.keypadOpen = false;
    if (document.pointerLockElement) {
      document.exitPointerLock?.();
    }
    this.sound.playSfx('chime');
    this.room4Bedroom.open(this.labMountRoot, this.sound.isMuted(), this.room4BedroomCompleted);
    this.syncTouchControls();
  }

  public closeRoom4Bedroom(): void {
    if (!this.room4BedroomOpen) return;
    this.room4BedroomOpen = false;
    this.room4Bedroom.close();
    this.sound.setZone(this.underwater ? 'underwater' : this.rainActive ? 'rain' : 'sunny');
    this.syncTouchControls();
    this.syncHudNow();
  }

  private handleRoom4BedroomComplete(bonusScore: number): void {
    const firstTime = !this.room4BedroomCompleted;
    this.room4BedroomCompleted = true;
    this.score += bonusScore;
    // Dynamically spawn the cozy breezy 3D bedroom (bed, white comforter, pillows, white lace curtains) in Room 4!
    // ACCOMMODATION ONLY: intentionally does NOT award or alter any FUNGUS letter code.
    this.treehouse.setRoom4BedroomUnlocked(true);
    if (firstTime) {
      this.ui.showToast(
        `Cozy Breezy Treehouse Bedroom Unlocked! (+${bonusScore} bonus pts) Look around Room 4 & check your Journal (J)!`,
        'success',
        5.8
      );
    } else {
      this.ui.showToast(
        `Room 4 Mycology Crossword completed again! (+${bonusScore} bonus pts)`,
        'success',
        3.8
      );
    }
    this.profile.bestScore = Math.max(this.profile.bestScore, this.score);
    void saveProfile(this.profile);
    this.syncHudNow();
  }

  public openRoom2Lab(): void {
    if (
      this.room1LabOpen ||
      this.room2LabOpen ||
      this.dermalGameOpen ||
      this.room3LabOpen ||
      this.room5LabOpen ||
      this.room6StationAOpen ||
      this.room6StationBOpen ||
      this.boatEscapeTimer >= 0
    ) {
      return;
    }
    this.sound.unlockAndStart();
    if (this.screen !== 'playing') {
      this.screen = 'playing';
    }
    this.room2LabOpen = true;
    this.lensActive = false;
    this.entities.resetLensHolster();
    this.journalOpen = false;
    this.keypadOpen = false;
    this.inspectingSpec = null;
    if (document.pointerLockElement) {
      document.exitPointerLock?.();
    }
    this.sound.setZone('lab2');
    this.sound.playSfx('lens');
    this.room2Lab.open(this.labMountRoot, this.sound.isMuted(), this.awardedLetterStations.has('room2_lab'));
    this.syncTouchControls();
  }

  public closeRoom2Lab(): void {
    if (!this.room2LabOpen) return;
    this.room2LabOpen = false;
    this.room2Lab.close();
    this.sound.setZone(this.underwater ? 'underwater' : this.rainActive ? 'rain' : 'sunny');
    this.syncTouchControls();
  }

  public openDermalGame(): void {
    if (
      this.dermalGameOpen ||
      this.room1LabOpen ||
      this.room2LabOpen ||
      this.room5LabOpen ||
      this.room6StationAOpen ||
      this.room6StationBOpen ||
      this.boatEscapeTimer >= 0
    ) {
      return;
    }
    this.sound.unlockAndStart();
    if (this.screen !== 'playing') {
      this.screen = 'playing';
    }
    this.dermalGameOpen = true;
    this.lensActive = false;
    this.entities.resetLensHolster();
    this.journalOpen = false;
    this.keypadOpen = false;
    this.inspectingSpec = null;
    if (document.pointerLockElement) {
      document.exitPointerLock?.();
    }
    this.sound.setZone('dermal');
    this.sound.playSfx('chime');
    this.dermalGame.open(this.labMountRoot, this.sound.isMuted(), this.awardedLetterStations.has('dermal_game'));
    this.syncTouchControls();
  }

  public closeDermalGame(): void {
    if (!this.dermalGameOpen) return;
    this.dermalGameOpen = false;
    this.dermalGame.close();
    this.sound.setZone(this.underwater ? 'underwater' : this.rainActive ? 'rain' : 'sunny');
    this.syncTouchControls();
  }

  public openRoom3StationA(): void {
    this.openRoom3Station('arcade');
  }

  public closeRoom3StationA(): void {
    if (!this.room3StationAOpen) return;
    this.closeRoom3Lab();
  }

  public openRoom3StationB(): void {
    this.openRoom3Station('bench');
  }

  public closeRoom3StationB(): void {
    if (!this.room3StationBOpen) return;
    this.closeRoom3Lab();
  }

  public openRoom3Lab(): void {
    this.openRoom3Station('arcade');
  }

  private openRoom3Station(mode: 'arcade' | 'bench'): void {
    if (
      this.room3LabOpen ||
      this.room5LabOpen ||
      this.room1LabOpen ||
      this.room2LabOpen ||
      this.dermalGameOpen ||
      this.room6StationAOpen ||
      this.room6StationBOpen ||
      this.boatEscapeTimer >= 0
    ) {
      return;
    }
    if (this.screen !== 'playing') {
      this.screen = 'playing';
    }
    this.room3StationAOpen = mode === 'arcade';
    this.room3StationBOpen = mode === 'bench';
    this.lensActive = false;
    this.entities.resetLensHolster();
    this.journalOpen = false;
    this.keypadOpen = false;
    this.inspectingSpec = null;
    if (document.pointerLockElement) {
      document.exitPointerLock();
    }
    this.sound.setZone('lab2');
    this.sound.playSfx('chime');
    this.room3Lab.open(
      this.labMountRoot,
      this.sound.isMuted(),
      this.awardedLetterStations.has('room3_subcutaneous'),
      mode
    );
    this.syncTouchControls();
  }

  public closeRoom3Lab(): void {
    if (!this.room3LabOpen) return;
    this.room3StationAOpen = false;
    this.room3StationBOpen = false;
    this.room3Lab.close();
    this.sound.setZone(this.underwater ? 'underwater' : this.rainActive ? 'rain' : 'sunny');
    this.syncTouchControls();
  }

  public openRoom5Lab(): void {
    if (
      this.room5LabOpen ||
      this.room3LabOpen ||
      this.room1LabOpen ||
      this.room2LabOpen ||
      this.dermalGameOpen ||
      this.room6StationAOpen ||
      this.room6StationBOpen ||
      this.boatEscapeTimer >= 0
    ) {
      return;
    }
    this.sound.unlockAndStart();
    if (this.screen !== 'playing') {
      this.screen = 'playing';
    }
    this.room5LabOpen = true;
    this.lensActive = false;
    this.entities.resetLensHolster();
    this.journalOpen = false;
    this.keypadOpen = false;
    this.inspectingSpec = null;
    if (document.pointerLockElement) {
      document.exitPointerLock?.();
    }
    this.sound.setZone('lab2');
    this.sound.playSfx('chime');
    this.room5Lab.open(this.labMountRoot, this.sound.isMuted(), this.awardedLetterStations.has('room5_systemic'));
    this.syncTouchControls();
  }

  public closeRoom5Lab(): void {
    if (!this.room5LabOpen) return;
    this.room5LabOpen = false;
    this.room5Lab.close();
    this.sound.setZone(this.underwater ? 'underwater' : this.rainActive ? 'rain' : 'sunny');
    this.syncTouchControls();
  }

  public openRoom6StationA(): void {
    if (
      this.room6StationAOpen ||
      this.room6StationBOpen ||
      this.room5LabOpen ||
      this.room3LabOpen ||
      this.room1LabOpen ||
      this.room2LabOpen ||
      this.dermalGameOpen ||
      this.boatEscapeTimer >= 0
    ) {
      return;
    }
    this.sound.unlockAndStart();
    if (this.screen !== 'playing') {
      this.screen = 'playing';
    }
    this.room6StationAOpen = true;
    this.lensActive = false;
    this.entities.resetLensHolster();
    this.journalOpen = false;
    this.keypadOpen = false;
    this.inspectingSpec = null;
    if (document.pointerLockElement) {
      document.exitPointerLock?.();
    }
    this.sound.setZone('lab2');
    this.sound.playSfx('lens');
    this.room6StationA.open(this.labMountRoot, this.sound.isMuted());
    this.syncTouchControls();
  }

  public closeRoom6StationA(): void {
    if (!this.room6StationAOpen) return;
    this.room6StationAOpen = false;
    this.room6StationA.close();
    this.sound.setZone(this.underwater ? 'underwater' : this.rainActive ? 'rain' : 'sunny');
    this.syncTouchControls();
  }

  public openRoom6StationB(): void {
    if (
      this.room6StationBOpen ||
      this.room6StationAOpen ||
      this.room5LabOpen ||
      this.room3LabOpen ||
      this.room1LabOpen ||
      this.room2LabOpen ||
      this.dermalGameOpen ||
      this.boatEscapeTimer >= 0
    ) {
      return;
    }
    this.sound.unlockAndStart();
    if (this.screen !== 'playing') {
      this.screen = 'playing';
    }
    this.room6StationBOpen = true;
    this.lensActive = false;
    this.entities.resetLensHolster();
    this.journalOpen = false;
    this.keypadOpen = false;
    this.inspectingSpec = null;
    if (document.pointerLockElement) {
      document.exitPointerLock?.();
    }
    this.sound.setZone('lab2');
    this.sound.playSfx('chime');
    this.room6StationB.open(this.labMountRoot, this.sound.isMuted());
    this.syncTouchControls();
  }

  public closeRoom6StationB(): void {
    if (!this.room6StationBOpen) return;
    this.room6StationBOpen = false;
    this.room6StationB.close();
    this.sound.setZone(this.underwater ? 'underwater' : this.rainActive ? 'rain' : 'sunny');
    this.syncTouchControls();
  }

  private handleRoom6StationAComplete(bonusScore: number): void {
    this.score += bonusScore;
    if (this.room6StationA.isCompleted() && this.room6StationB.isCompleted()) {
      const newlyAdded = this.awardTreehouseLetter('F', 'room6_sanctuary');
      if (newlyAdded) {
        this.ui.showToast(
          `Room 6 Sanctuary Complete! Unordered Letter "F" added to your Treehouse Letters (${this.collectedLetters.length}/6)!`,
          'success',
          5.8
        );
      } else {
        this.ui.showToast(`Room 6 Station A Complete! (+${bonusScore} pts)`, 'success', 3.8);
      }
    } else {
      this.ui.showToast(
        `Station A Complete! (+${bonusScore} pts) Complete the second station across Room 6 to unlock the Escape Boat letter clue.`,
        'success',
        5.5
      );
    }
    this.profile.bestScore = Math.max(this.profile.bestScore, this.score);
    void saveProfile(this.profile);
    this.syncHudNow();
  }

  private handleRoom6StationBComplete(bonusScore: number): void {
    this.score += bonusScore;
    if (this.room6StationA.isCompleted() && this.room6StationB.isCompleted()) {
      const newlyAdded = this.awardTreehouseLetter('F', 'room6_sanctuary');
      if (newlyAdded) {
        this.ui.showToast(
          `Room 6 Sanctuary Complete! Unordered Letter "F" added to your Treehouse Letters (${this.collectedLetters.length}/6)!`,
          'success',
          5.8
        );
      } else {
        this.ui.showToast(`Room 6 Station B Complete! (+${bonusScore} pts)`, 'success', 3.8);
      }
    } else {
      this.ui.showToast(
        `Station B Complete! (+${bonusScore} pts) Complete Station A (India Ink CSF Lab) across Room 6 to unlock the Escape Boat letter clue.`,
        'success',
        5.5
      );
    }
    this.profile.bestScore = Math.max(this.profile.bestScore, this.score);
    void saveProfile(this.profile);
    this.syncHudNow();
  }

  private awardTreehouseLetter(letter: string | null, stationId?: string): boolean {
    if (!letter) return false;
    const normalized = letter.trim().toUpperCase();
    if (!normalized) return false;
    if (this.area === 'cove') {
      this.area = 'treehouse';
    }
    if (stationId) {
      if (this.awardedLetterStations.has(stationId)) {
        return false;
      }
      this.awardedLetterStations.add(stationId);
      this.collectedLetters.push(normalized);
      return true;
    }
    if (!this.collectedLetters.includes(normalized)) {
      this.collectedLetters.push(normalized);
      return true;
    }
    return false;
  }

  private syncHudNow(): void {
    this.ui.sync(
      this.getSnapshot(),
      this.unlockedIds,
      this.inspectingSpec,
      this.getPromptInfo(),
      this.getCompassText(),
      this.sound.isMuted(),
      0,
      this.animTime
    );
  }

  private handleDermalVictory(letter: string, bonusScore: number): void {
    this.score += bonusScore;
    const newlyAdded = this.awardTreehouseLetter(letter, 'dermal_game');
    if (newlyAdded) {
      this.ui.showToast(
        `Skin Homeostasis Restored! Unordered Letter "${letter}" added to your Treehouse Letters (${this.collectedLetters.length}/6)!`,
        'success',
        5.4
      );
    } else {
      this.ui.showToast(`Skin Homeostasis Restored! (+${bonusScore} pts)`, 'success', 3.6);
    }
    this.profile.bestScore = Math.max(this.profile.bestScore, this.score);
    void saveProfile(this.profile);
    this.syncHudNow();
  }

  private handleRoom3StationAComplete(bonusScore: number): void {
    this.score += bonusScore;
    if (this.room3Lab.isStationACompleted() && this.room3Lab.isStationBCompleted()) {
      const newlyAdded = this.awardTreehouseLetter('U', 'room3_subcutaneous');
      if (newlyAdded) {
        this.ui.showToast(
          `Room 3 Complete! Second Letter "U" added to your Treehouse Letters (${this.collectedLetters.length}/6)!`,
          'success',
          5.8
        );
      } else {
        this.ui.showToast(`Station A (MycoStrike) Complete! (+${bonusScore} pts)`, 'success', 3.8);
      }
    } else {
      this.ui.showToast(
        `Station A Complete! (+${bonusScore} pts) Now visit the Microscope & Lab Bench on the left side of Room 3 to earn Room 3's letter badge.`,
        'success',
        5.5
      );
    }
    this.profile.bestScore = Math.max(this.profile.bestScore, this.score);
    void saveProfile(this.profile);
    this.syncHudNow();
  }

  private handleRoom3StationBComplete(bonusScore: number): void {
    this.score += bonusScore;
    if (this.room3Lab.isStationACompleted() && this.room3Lab.isStationBCompleted()) {
      const newlyAdded = this.awardTreehouseLetter('U', 'room3_subcutaneous');
      if (newlyAdded) {
        this.ui.showToast(
          `Room 3 Complete! Second Letter "U" added to your Treehouse Letters (${this.collectedLetters.length}/6)!`,
          'success',
          5.8
        );
      } else {
        this.ui.showToast(`Station B (Case Spotter & Summary Map) Complete! (+${bonusScore} pts)`, 'success', 3.8);
      }
    } else {
      this.ui.showToast(
        `Station B Complete! (+${bonusScore} pts) Now play MycoStrike at the 8-Bit Arcade Cabinet on the right side of Room 3 to earn Room 3's letter badge.`,
        'success',
        5.5
      );
    }
    this.profile.bestScore = Math.max(this.profile.bestScore, this.score);
    void saveProfile(this.profile);
    this.syncHudNow();
  }

  private handleRoom5Complete(letter: string, bonusScore: number): void {
    this.score += bonusScore;
    const newlyAdded = this.awardTreehouseLetter(letter, 'room5_systemic');
    if (newlyAdded) {
      this.ui.showToast(
        `Systemic Mycoses Lab Mastered! Unordered Letter "${letter}" added to your Treehouse Letters (${this.collectedLetters.length}/6)!`,
        'success',
        5.5
      );
    } else {
      this.ui.showToast(`Systemic Mycoses Lab Complete! (+${bonusScore} pts)`, 'success', 3.6);
    }
    this.profile.bestScore = Math.max(this.profile.bestScore, this.score);
    void saveProfile(this.profile);
    this.syncHudNow();
  }

  private handleRoom2CaseSolved(
    letter: string | null,
    bonusScore: number,
    completedCount: number,
    totalCases: number
  ): void {
    this.score += bonusScore;
    const newlyAdded = this.awardTreehouseLetter(letter, letter ? 'room2_lab' : undefined);
    if (newlyAdded && letter) {
      this.ui.showToast(
        `All ${totalCases} Lab 2 Cases Complete! Unordered Letter "${letter}" added to your Treehouse Letters (${this.collectedLetters.length}/6)!`,
        'success',
        5.2
      );
    } else if (letter) {
      this.ui.showToast(`Extra Clinical Case Solved! (+${bonusScore} pts)`, 'success', 3.5);
    } else {
      this.ui.showToast(
        `Case ${completedCount}/${totalCases} Confirmed! (+${bonusScore} pts) — Complete all ${totalCases} cases in this mode to finish Lab 2.`,
        'success',
        3.8
      );
    }
    this.profile.bestScore = Math.max(this.profile.bestScore, this.score);
    void saveProfile(this.profile);
    this.syncHudNow();
  }

  public openLockbox(): void {
    if (this.boatUnlocked || this.boatEscapeTimer >= 0) return;
    this.keypadOpen = true;
    this.lensActive = false;
    this.entities.resetLensHolster();
    this.ui.resetKeypad();
    if (document.pointerLockElement) {
      document.exitPointerLock?.();
    }
    this.syncTouchControls();
  }

  private closeKeypad(): void {
    this.keypadOpen = false;
    this.syncTouchControls();
  }

  public submitMasterCode(code: string): boolean {
    if (code.trim() !== MASTER_BOAT_CODE) {
      this.sound.playSfx('wrong_choice');
      return false;
    }
    this.area = 'treehouse';
    this.boatUnlocked = true;
    this.keypadOpen = false;
    this.boatEscapeTimer = 0;
    this.score += 500;
    this.treehouse.setBoatUnlockedVisual(true);
    this.sound.playSfx('lab_victory');
    setTimeout(() => this.sound.playSfx('chime'), 220);
    setTimeout(() => this.sound.playSfx('splash', 0.92), 480);
    this.ui.showToast('Code accepted! Mooring chain released — launching the purple escape boat!', 'success', 4.5);
    this.syncTouchControls();
    return true;
  }

  public returnToTreehouse(): void {
    this.sound.unlockAndStart();
    this.screen = 'playing';
    this.area = 'treehouse';
    this.boatUnlocked = false;
    this.boatEscapeTimer = -1;
    this.keypadOpen = false;
    this.journalOpen = false;
    this.inspectingSpec = null;
    this.treehouse.setBoatUnlockedVisual(false);
    this.treehouse.update(this.animTime, 0);
    this.resetPlayerToTreehouseSpawn();
    this.sound.setZone('sunny');
    this.ui.showToast('Returned to Banyan Cove! All collected letters and lab progress remain saved.', 'info', 4.2);
    this.syncTouchControls();
  }

  private handleInteract(): void {
    if (
      this.screen !== 'playing' ||
      this.area === 'storm' ||
      this.journalOpen ||
      this.inspectingSpec ||
      this.keypadOpen ||
      this.room1LabOpen ||
      this.room1FeastOpen ||
      this.room4BedroomOpen ||
      this.room2LabOpen ||
      this.dermalGameOpen ||
      this.room3LabOpen ||
      this.room5LabOpen ||
      this.room6StationAOpen ||
      this.room6StationBOpen ||
      this.boatEscapeTimer >= 0
    ) {
      return;
    }
    if (!this.nearestTarget) return;

    if (this.nearestTarget.type === 'room1_console') {
      this.openRoom1Lab();
      return;
    }

    if (this.nearestTarget.type === 'room1_feast_table') {
      this.openRoom1Feast();
      return;
    }

    if (this.nearestTarget.type === 'room4_desk') {
      this.openRoom4Bedroom();
      return;
    }

    if (this.nearestTarget.type === 'lab2') {
      this.openRoom2Lab();
      return;
    }

    if (this.nearestTarget.type === 'dermal_console') {
      this.openDermalGame();
      return;
    }

    if (this.nearestTarget.type === 'room3_arcade') {
      this.openRoom3StationA();
      return;
    }

    if (this.nearestTarget.type === 'room3_lab_bench') {
      this.openRoom3StationB();
      return;
    }

    if (this.nearestTarget.type === 'room5_workbench') {
      this.openRoom5Lab();
      return;
    }

    if (this.nearestTarget.type === 'room6_station_a') {
      this.openRoom6StationA();
      return;
    }

    if (this.nearestTarget.type === 'room6_station_b') {
      this.openRoom6StationB();
      return;
    }

    if (this.nearestTarget.type === 'lockbox') {
      this.openLockbox();
      return;
    }

    if (this.nearestTarget.type === 'drum') {
      this.toggleRain(true);
      this.sound.playSfx('chime');
      this.ui.showToast('Rain Drum struck! Tropical rain clouds gather over the jungle!', 'info', 3.5);
      return;
    }

    if (this.nearestTarget.type === 'balloon') {
      if (this.isBalloonUnlocked()) {
        this.triggerStormTransition();
      } else {
        this.ui.showToast(
          `Balloon locked! Collect ${this.getMycoralCount()}/4 Mycoral & ${this.getSporeCount()}/${SPORES_REQUIRED_TO_ESCAPE} Spores first.`,
          'info',
          3.2
        );
      }
      return;
    }

    if (this.nearestTarget.type === 'specimen') {
      const spec = this.nearestTarget.spec;
      if (spec.def.requiresRain && !this.rainActive) {
        this.ui.showToast(
          'This spore is dormant in dry sun! Wait for a tropical rain shower or strike the Beach Rain Drum.',
          'info',
          3.8
        );
        return;
      }
      this.openInspection(spec);
    }
  }

  private openInspection(spec: SpecimenVisual): void {
    this.inspectingSpec = spec;
    this.lensWasActiveBeforeInspect = this.lensActive;
    this.lensActive = true;
    this.sound.playSfx('lens');
    if (document.pointerLockElement) {
      document.exitPointerLock?.();
    }
    this.syncTouchControls();
  }

  public answerInspection(answer: string): boolean {
    if (!this.inspectingSpec) return false;
    const spec = this.inspectingSpec;
    const isCorrect = answer === spec.def.name;
    this.inspectingSpec = null;
    this.lensActive = this.lensWasActiveBeforeInspect;

    if (isCorrect) {
      spec.collected = true;
      this.unlockedIds.add(spec.def.id);
      this.score += spec.def.kind === 'mycoral' ? 150 : 120;
      this.sound.playSfx('chime');
      setTimeout(() => this.sound.playSfx('sticker'), 240);
      this.ui.markNewSticker(spec.def.id);

      const mCount = this.getMycoralCount();
      const sCount = this.getSporeCount();

      // Persist unlocked sticker set
      const merged = Array.from(new Set([...this.profile.unlockedStickers, ...this.unlockedIds]));
      this.profile.unlockedStickers = merged;
      this.profile.bestScore = Math.max(this.profile.bestScore, this.score);
      void saveProfile(this.profile);

      if (this.isBalloonUnlocked()) {
        // Phase 1 complete (4/4 Mycoral and 8/8 Spores) -> Prompt player to board & launch the purple mushroom balloon!
        this.ui.showToast(
          'Phase 1 Complete! (4/4 Mycoral & 8/8 Spores) — Board and launch the purple mushroom balloon with lime-green spots!',
          'success',
          6.0
        );
      } else if (spec.def.kind === 'mycoral' && mCount === 4 && sCount < SPORES_REQUIRED_TO_ESCAPE) {
        this.ui.showToast(
          `Logged ${spec.def.name}! All 4 Mycoral found — trek up the beach into the jungle for 8 Fungal Spores!`,
          'success',
          4.8
        );
      } else {
        this.ui.showToast(
          `Correct! ${spec.def.name} sticker added to your Field Journal (+${spec.def.kind === 'mycoral' ? 150 : 120} pts).`,
          'success',
          3.4
        );
      }
    } else {
      this.crabSteals += 1;
      this.score = Math.max(0, this.score - 20);
      this.sound.playSfx('crab');
      this.entities.triggerCrabSteal(spec);
      this.ui.showToast(
        `Snip-snap! Not quite "${answer}" — a playful reef crab swiped that specimen to a nearby spot!`,
        'crab',
        4.2
      );
    }

    this.syncTouchControls();
    return isCorrect;
  }

  public toggleRain(forceOn?: boolean): void {
    const next = forceOn !== undefined ? forceOn : !this.rainActive;
    this.rainActive = next;
    this.rainCountdown = next ? RAIN_DURATION : DRY_DURATION;
    if (!this.underwater && this.area === 'cove') {
      this.sound.setZone(this.rainActive ? 'rain' : 'sunny');
    }
  }

  private getMycoralCount(): number {
    return this.entities.specimens.filter((s) => s.def.kind === 'mycoral' && s.collected).length;
  }

  private getSporeCount(): number {
    return this.entities.specimens.filter((s) => s.def.kind === 'spore' && s.collected).length;
  }

  private isBalloonUnlocked(): boolean {
    return this.getMycoralCount() >= 4 && this.getSporeCount() >= SPORES_REQUIRED_TO_ESCAPE;
  }

  private getPhase(): 1 | 2 | 3 {
    if (this.area === 'treehouse') return 3;
    if (this.getMycoralCount() < 4) return 1;
    if (!this.isBalloonUnlocked()) return 2;
    return 3;
  }

  private syncTouchControls(): void {
    const active =
      this.screen === 'playing' &&
      this.area !== 'storm' &&
      !this.journalOpen &&
      !this.inspectingSpec &&
      !this.keypadOpen &&
      !this.room1LabOpen &&
      !this.room1FeastOpen &&
      !this.room4BedroomOpen &&
      !this.room2LabOpen &&
      !this.dermalGameOpen &&
      !this.room3LabOpen &&
      !this.room5LabOpen &&
      !this.room6StationAOpen &&
      !this.room6StationBOpen &&
      this.boatEscapeTimer < 0;

    if (!active) {
      this.touchMoveX = 0;
      this.touchMoveZ = 0;
      this.touchJumpHeld = false;
      this.lookPointerId = null;
    }
    const hadDeck = document.body.classList.contains('portrait-deck-active');
    document.body.classList.toggle('portrait-deck-active', active);
    if (hadDeck !== active) {
      this.handleResize();
      requestAnimationFrame(() => this.handleResize());
    }
    setTouchControls(null);
  }

  private bindEvents(): void {
    window.addEventListener('resize', () => this.handleResize());
    window.addEventListener('orientationchange', () => {
      this.handleResize();
      setTimeout(() => this.handleResize(), 120);
    });
    if (typeof ResizeObserver !== 'undefined' && this.canvas.parentElement) {
      const ro = new ResizeObserver(() => this.handleResize());
      ro.observe(this.canvas.parentElement);
    }
    this.canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.contextLost = true;
      if (!this.contextLostOverlay) {
        this.contextLostOverlay = renderWebGLFallbackOverlay(this.uiRoot, {
          title: '3D Graphics Paused',
          message: 'The browser temporarily lost the WebGL graphics context. Waiting for automatic recovery…',
          showReload: true,
        });
      }
    });
    this.canvas.addEventListener('webglcontextrestored', () => {
      this.contextLost = false;
      if (this.contextLostOverlay) {
        this.contextLostOverlay.remove();
        this.contextLostOverlay = null;
      }
      this.handleResize();
      this.renderFrame();
    });
    window.addEventListener('pagehide', (e) => {
      if (!e.persisted) {
        this.dispose();
      }
    });

    window.addEventListener('keydown', (e) => {
      if (this.screen !== 'playing') return;

      if (this.room6StationBOpen) {
        this.room6StationB.handleKeyDown(e);
        return;
      }

      if (this.room6StationAOpen) {
        this.room6StationA.handleKeyDown(e);
        return;
      }

      if (this.room3LabOpen) {
        this.room3Lab.handleKeyDown(e);
        return;
      }

      if (this.room5LabOpen) {
        this.room5Lab.handleKeyDown(e);
        return;
      }

      if (this.dermalGameOpen) {
        this.dermalGame.handleKeyDown(e);
        return;
      }

      if (this.room1FeastOpen) {
        this.room1Feast.handleKeyDown(e);
        return;
      }

      if (this.room4BedroomOpen) {
        this.room4Bedroom.handleKeyDown(e);
        return;
      }

      if (this.room1LabOpen) {
        this.room1Lab.handleKeyDown(e);
        return;
      }

      if (this.room2LabOpen) {
        this.room2Lab.handleKeyDown(e);
        return;
      }

      if (this.keypadOpen) {
        if (e.code === 'Escape') {
          e.preventDefault();
          this.closeKeypad();
        } else if (
          (e.key >= '0' && e.key <= '9') ||
          e.key === 'Backspace' ||
          e.key === 'Delete' ||
          e.key === 'Enter'
        ) {
          e.preventDefault();
          this.ui.handleKeypadKey(e.key);
        }
        return;
      }

      this.keys.add(e.code);

      if (e.code === 'KeyF' && !e.repeat) {
        this.toggleLens();
      } else if ((e.code === 'KeyJ' || e.code === 'Tab') && !e.repeat) {
        e.preventDefault();
        this.toggleJournal();
      } else if (e.code === 'KeyE' && !e.repeat) {
        this.handleInteract();
      } else if (e.code === 'Escape') {
        if (this.inspectingSpec) this.closeInspection();
        else if (this.journalOpen) this.closeJournal();
      }
    });

    window.addEventListener('keyup', (e) => {
      if (this.room1LabOpen) {
        this.room1Lab.handleKeyUp(e);
      }
      if (this.dermalGameOpen) {
        this.dermalGame.handleKeyUp(e);
      }
      if (this.room2LabOpen) {
        this.room2Lab.handleKeyUp(e);
      }
      if (this.room3LabOpen) {
        this.room3Lab.handleKeyUp(e);
      }
      this.keys.delete(e.code);
    });

    document.addEventListener('pointerlockchange', () => {
      this.pointerLocked = document.pointerLockElement === this.canvas;
    });

    // Multi-touch open-screen camera look (any touch drag on canvas outside buttons/joystick)
    this.canvas.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'touch') return;
      this.lastTouchTime = Date.now();
      this.sound.unlockAndStart();
      if (
        this.screen !== 'playing' ||
        this.area === 'storm' ||
        this.journalOpen ||
        this.inspectingSpec ||
        this.keypadOpen ||
        this.room1LabOpen ||
        this.room1FeastOpen ||
      this.room4BedroomOpen ||
        this.room2LabOpen ||
        this.dermalGameOpen ||
        this.room3LabOpen ||
        this.room5LabOpen ||
        this.room6StationAOpen ||
        this.room6StationBOpen ||
        this.boatEscapeTimer >= 0
      ) {
        return;
      }
      if (this.lookPointerId === null) {
        this.lookPointerId = e.pointerId;
        this.lookLastX = e.clientX;
        this.lookLastY = e.clientY;
        this.lookStartTime = performance.now();
        this.lookMovedDist = 0;
        try {
          this.canvas.setPointerCapture(e.pointerId);
        } catch {
          // Ignore capture errors in synthetic test environments
        }
      }
    });

    window.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'touch' || this.lookPointerId === null || e.pointerId !== this.lookPointerId) {
        return;
      }
      if (
        this.screen !== 'playing' ||
        this.area === 'storm' ||
        this.journalOpen ||
        this.inspectingSpec ||
        this.keypadOpen ||
        this.room1LabOpen ||
        this.room1FeastOpen ||
      this.room4BedroomOpen ||
        this.room2LabOpen ||
        this.dermalGameOpen ||
        this.room3LabOpen ||
        this.room5LabOpen ||
        this.room6StationAOpen ||
        this.room6StationBOpen ||
        this.boatEscapeTimer >= 0
      ) {
        this.lookPointerId = null;
        return;
      }
      const dx = e.clientX - this.lookLastX;
      const dy = e.clientY - this.lookLastY;
      this.lookLastX = e.clientX;
      this.lookLastY = e.clientY;
      this.lookMovedDist += Math.hypot(dx, dy);
      this.yaw -= dx * 0.0054;
      this.pitch = THREE.MathUtils.clamp(this.pitch - dy * 0.0044, -1.35, 1.35);
    });

    const endTouchLook = (e: PointerEvent) => {
      if (this.lookPointerId !== null && e.pointerId === this.lookPointerId) {
        const isTap = e.type === 'pointerup' && this.lookMovedDist < 16 && performance.now() - this.lookStartTime < 450;
        this.lookPointerId = null;
        if (isTap) {
          if (
            !this.tryClickRoom1FeastTable(e.clientX, e.clientY) &&
            !this.tryClickRoom1Console(e.clientX, e.clientY) &&
            !this.tryClickLab2Microscope(e.clientX, e.clientY) &&
            !this.tryClickDermalConsole(e.clientX, e.clientY) &&
            !this.tryClickRoom3Bench(e.clientX, e.clientY) &&
            !this.tryClickRoom4Desk(e.clientX, e.clientY) &&
            !this.tryClickRoom5Workbench(e.clientX, e.clientY) &&
            !this.tryClickRoom6StationA(e.clientX, e.clientY)
          ) {
            this.tryClickRoom6StationB(e.clientX, e.clientY);
          }
        }
      }
    };
    window.addEventListener('pointerup', endTouchLook);
    window.addEventListener('pointercancel', endTouchLook);

    this.canvas.addEventListener('mousedown', (e) => {
      if (Date.now() - this.lastTouchTime < 500) return;
      this.sound.unlockAndStart();
      if (
        this.screen !== 'playing' ||
        this.area === 'storm' ||
        this.journalOpen ||
        this.inspectingSpec ||
        this.keypadOpen ||
        this.room1LabOpen ||
        this.room1FeastOpen ||
      this.room4BedroomOpen ||
        this.room2LabOpen ||
        this.dermalGameOpen ||
        this.room3LabOpen ||
        this.room5LabOpen ||
        this.room6StationAOpen ||
        this.room6StationBOpen
      ) {
        return;
      }

      if (e.button === 2) {
        this.toggleLens();
        return;
      }

      if (e.button === 0) {
        if (this.pointerLocked) {
          if (this.tryClickRoom1FeastTable()) {
            return;
          }
          if (this.tryClickRoom1Console()) {
            return;
          }
          if (this.tryClickLab2Microscope()) {
            return;
          }
          if (this.tryClickDermalConsole()) {
            return;
          }
          if (this.tryClickRoom3Bench()) {
            return;
          }
          if (this.tryClickRoom4Desk()) {
            return;
          }
          if (this.tryClickRoom5Workbench()) {
            return;
          }
          if (this.tryClickRoom6StationA()) {
            return;
          }
          if (this.tryClickRoom6StationB()) {
            return;
          }
          if (
            this.nearestTarget &&
            this.nearestTarget.type !== 'room1_feast_table' &&
            this.nearestTarget.type !== 'room1_console' &&
            this.nearestTarget.type !== 'lab2' &&
            this.nearestTarget.type !== 'dermal_console' &&
            this.nearestTarget.type !== 'room3_arcade' &&
            this.nearestTarget.type !== 'room3_lab_bench' &&
            this.nearestTarget.type !== 'room4_desk' &&
            this.nearestTarget.type !== 'room5_workbench' &&
            this.nearestTarget.type !== 'room6_station_a' &&
            this.nearestTarget.type !== 'room6_station_b'
          ) {
            this.handleInteract();
            return;
          }
        } else if (
          this.tryClickRoom1FeastTable(e.clientX, e.clientY) ||
          this.tryClickRoom1Console(e.clientX, e.clientY) ||
          this.tryClickLab2Microscope(e.clientX, e.clientY) ||
          this.tryClickDermalConsole(e.clientX, e.clientY) ||
          this.tryClickRoom3Bench(e.clientX, e.clientY) ||
          this.tryClickRoom4Desk(e.clientX, e.clientY) ||
          this.tryClickRoom5Workbench(e.clientX, e.clientY) ||
          this.tryClickRoom6StationA(e.clientX, e.clientY) ||
          this.tryClickRoom6StationB(e.clientX, e.clientY)
        ) {
          return;
        }
        this.isDraggingLook = true;
        this.lastPointerX = e.clientX;
        this.lastPointerY = e.clientY;
        if (!this.pointerLocked && this.canvas.requestPointerLock) {
          try {
            const lockPromise = this.canvas.requestPointerLock() as unknown as Promise<void> | undefined;
            if (lockPromise && typeof lockPromise.catch === 'function') {
              lockPromise.catch(() => {
                // Drag look fallback remains active
              });
            }
          } catch {
            // Drag look fallback remains active
          }
        }
      }
    });

    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    window.addEventListener('mouseup', () => {
      this.isDraggingLook = false;
    });

    window.addEventListener('mousemove', (e) => {
      if (Date.now() - this.lastTouchTime < 500) return;
      if (
        this.screen !== 'playing' ||
        this.area === 'storm' ||
        this.journalOpen ||
        this.inspectingSpec ||
        this.keypadOpen ||
        this.room1LabOpen ||
        this.room1FeastOpen ||
      this.room4BedroomOpen ||
        this.room2LabOpen ||
        this.dermalGameOpen ||
        this.room3LabOpen ||
        this.room5LabOpen ||
        this.room6StationAOpen ||
        this.room6StationBOpen
      ) {
        return;
      }
      if (this.pointerLocked) {
        this.yaw -= e.movementX * 0.0024;
        this.pitch = THREE.MathUtils.clamp(this.pitch - e.movementY * 0.0024, -1.35, 1.35);
      } else if (this.isDraggingLook) {
        const dx = e.clientX - this.lastPointerX;
        const dy = e.clientY - this.lastPointerY;
        this.lastPointerX = e.clientX;
        this.lastPointerY = e.clientY;
        this.yaw -= dx * 0.0042;
        this.pitch = THREE.MathUtils.clamp(this.pitch - dy * 0.0042, -1.35, 1.35);
      }
    });
  }

  private handleResize(): void {
    if (this.disposed || this.contextLost) return;
    const parent = this.canvas.parentElement;
    const rawW = parent?.clientWidth || window.innerWidth;
    const rawH = parent?.clientHeight || window.innerHeight;
    const w = Math.max(160, Math.round(rawW));
    const h = Math.max(90, Math.round(rawH));
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    this.composer.setSize(w, h);
    this.bloomPass.setSize(w, h);
  }

  private pollGamepad(dt: number): { moveX: number; moveZ: number; vertical: number } {
    let moveX = 0;
    let moveZ = 0;
    let vertical = 0;
    try {
      const pads = navigator.getGamepads?.() || [];
      const pad = pads[0];
      if (!pad) return { moveX, moveZ, vertical };
      const dead = 0.16;
      if (Math.abs(pad.axes[0] || 0) > dead) moveX = pad.axes[0];
      if (Math.abs(pad.axes[1] || 0) > dead) moveZ = -pad.axes[1];
      if (Math.abs(pad.axes[2] || 0) > dead) this.yaw -= pad.axes[2] * dt * 2.2;
      if (Math.abs(pad.axes[3] || 0) > dead) {
        this.pitch = THREE.MathUtils.clamp(this.pitch - pad.axes[3] * dt * 1.8, -1.35, 1.35);
      }
      if (pad.buttons[0]?.pressed) vertical += 1;
      if (pad.buttons[1]?.pressed) vertical -= 1;
    } catch {
      // Ignore gamepad permissions in headless contexts
    }
    return { moveX, moveZ, vertical };
  }

  public stepSimulation(dt: number): void {
    this.animTime += dt;
    const canShowLens =
      this.screen === 'playing' && this.area !== 'storm' && this.boatEscapeTimer < 0;
    this.entities.lensViewModel.visible =
      canShowLens && (this.lensActive || this.entities.isLensVisible());

    if (this.screen === 'title') {
      const orbitA = Math.sin(this.animTime * 0.22) * 1.6;
      this.camera.position.set(-10 + Math.sin(this.animTime * 0.18) * 1.2, 5.2, 5.5);
      this.camera.lookAt(22 + orbitA, 3.6, 26);
      this.env.update(this.animTime, dt, this.camera.position.x, this.camera.position.z, 0, 0);
      this.entities.update(this.animTime, dt, 0, false, 1, 0);
      this.treehouse.update(this.animTime, 0);
      this.ui.sync(this.getSnapshot(), this.unlockedIds, null, null, '', this.sound.isMuted(), dt, this.animTime);
      return;
    }

    if (this.screen === 'gameover' || this.paused) {
      this.env.update(this.animTime, dt, this.playerPos.x, this.playerPos.z, 0, 0);
      this.treehouse.update(this.animTime, this.screen === 'gameover' ? 1 : 0);
      if (this.screen === 'gameover') {
        const bp = this.treehouse.getBoatWorldPosition();
        this.camera.position.set(bp.x - 10, bp.y + 5.5, bp.z - 12);
        this.camera.lookAt(bp.x, bp.y + 1.2, bp.z + 2);
      }
      this.ui.sync(this.getSnapshot(), this.unlockedIds, null, null, '', this.sound.isMuted(), dt, this.animTime);
      return;
    }

    this.elapsedSeconds += dt;

    // ── PHASE 1 -> PHASE 2 TROPICAL STORM & BALLOON OFF-COURSE TRANSITION ──
    if (this.area === 'storm') {
      this.stepStormTransition(dt);
      return;
    }

    // ── PHASE 2 BOAT ESCAPE SEQUENCE ──
    if (this.area === 'treehouse' && this.boatEscapeTimer >= 0) {
      this.boatEscapeTimer += dt;
      const escT = Math.min(1, this.boatEscapeTimer / BOAT_ESCAPE_DURATION);
      this.env.update(this.animTime, dt, this.playerPos.x, this.playerPos.z, 0, 0);
      this.treehouse.update(this.animTime, escT);
      const bp = this.treehouse.getBoatWorldPosition();
      this.camera.position.set(bp.x - 8.5, bp.y + 4.8, bp.z - 10.5);
      this.camera.lookAt(bp.x, bp.y + 1.2, bp.z + 2.5);
      if (escT >= 1) {
        this.screen = 'gameover';
        this.profile.bestScore = Math.max(this.profile.bestScore, this.score);
        if (this.profile.bestTimeSeconds === null || this.elapsedSeconds < this.profile.bestTimeSeconds) {
          this.profile.bestTimeSeconds = Math.round(this.elapsedSeconds);
        }
        void saveProfile(this.profile);
      }
      this.ui.sync(this.getSnapshot(), this.unlockedIds, null, null, '', this.sound.isMuted(), dt, this.animTime);
      return;
    }

    // Weather cycle (active in Phase 1 cove; Phase 2 cove is sunny & clear)
    if (this.area === 'cove') {
      this.rainCountdown -= dt;
      if (this.rainCountdown <= 0) {
        this.toggleRain(!this.rainActive);
      }
      const targetRain = this.rainActive ? 1 : 0;
      this.rainFactor = THREE.MathUtils.lerp(this.rainFactor, targetRain, Math.min(1, dt * 1.8));
    } else {
      this.rainActive = false;
      this.rainFactor = THREE.MathUtils.lerp(this.rainFactor, 0, Math.min(1, dt * 3));
    }

    // Player movement (only when modals are closed)
    if (
      !this.journalOpen &&
      !this.inspectingSpec &&
      !this.keypadOpen &&
      !this.room1LabOpen &&
      !this.room1FeastOpen &&
      !this.room4BedroomOpen &&
      !this.room2LabOpen &&
      !this.dermalGameOpen &&
      !this.room3LabOpen &&
      !this.room5LabOpen &&
      !this.room6StationAOpen &&
      !this.room6StationBOpen
    ) {
      this.updatePlayerMovement(dt);
    }

    if (this.room1LabOpen) {
      this.room1Lab.stepSim(dt);
    }
    if (this.room2LabOpen) {
      this.room2Lab.stepSim(dt);
    }
    if (this.dermalGameOpen) {
      this.dermalGame.stepSim(dt);
      return;
    }

    // Underwater ambiance
    const wasUnderwater = this.underwater;
    this.underwater = this.playerPos.y < WATER_LEVEL - 0.05;
    if (this.underwater !== wasUnderwater) {
      this.sound.playSfx('splash');
      this.sound.setZone(this.underwater ? 'underwater' : this.rainActive ? 'rain' : 'sunny');
    }

    // Smooth camera FOV zoom when Magnifying Lens is raised
    const targetFov = this.lensActive ? 54 : 70;
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, targetFov, Math.min(1, dt * 10));
      this.camera.updateProjectionMatrix();
    }

    // Dynamic lighting & fog
    const sunnyFog = new THREE.Color(0x3fa0e8);
    const rainFog = new THREE.Color(0x5f8594);
    const uwFog = new THREE.Color(0x0b7387);
    if (this.underwater) {
      this.fog.color.lerp(uwFog, Math.min(1, dt * 8));
      this.fog.density = THREE.MathUtils.lerp(this.fog.density, 0.042, Math.min(1, dt * 6));
    } else {
      const airFog = sunnyFog.clone().lerp(rainFog, this.rainFactor);
      this.fog.color.lerp(airFog, Math.min(1, dt * 4));
      this.fog.density = THREE.MathUtils.lerp(this.fog.density, 0.0016 + this.rainFactor * 0.0146, Math.min(1, dt * 4));
    }
    this.sunLight.intensity = 3.15 - this.rainFactor * 1.35;

    this.underwaterEl?.classList.toggle('active', this.underwater);
    this.rainEl?.classList.toggle('active', this.rainActive && !this.underwater);
    this.lensEl?.classList.toggle('active', this.lensActive);

    // Move shadow target near player
    this.sunLight.position.set(this.playerPos.x + 24, 38, this.playerPos.z + 18);
    this.sunLight.target.position.set(this.playerPos.x, 0, this.playerPos.z);

    this.updateCameraTransform();
    this.env.update(this.animTime, dt, this.playerPos.x, this.playerPos.z, this.rainFactor, 0);
    this.entities.update(this.animTime, dt, this.rainFactor, this.lensActive, this.getPhase(), 0);
    this.treehouse.update(this.animTime, 0);
    this.findNearestInteractable();

    const promptInfo = this.getPromptInfo();
    const compass = this.getCompassText();

    this.ui.sync(
      this.getSnapshot(),
      this.unlockedIds,
      this.inspectingSpec,
      promptInfo,
      compass,
      this.sound.isMuted(),
      dt,
      this.animTime
    );
  }

  private stepStormTransition(dt: number): void {
    this.stormTimer += dt;
    const st = this.stormTimer;
    const totalT = Math.min(1, st / STORM_DURATION);

    // Decay visual lightning flash smoothly
    this.lightningFlashAlpha = Math.max(0, this.lightningFlashAlpha - dt * 2.8);

    const p0 = new THREE.Vector3(BALLOON_PAD.x, BALLOON_PAD.y + 0.05, BALLOON_PAD.z);
    const p1 = new THREE.Vector3(11.5, 22.5, 13.5);
    const p2 = new THREE.Vector3(18.5, 25.0, 22.5);
    const p3 = new THREE.Vector3(33.5, 14.5, 25.5);
    const landY = getPhase2TerrainHeight(LANDED_BALLOON_POS.x, LANDED_BALLOON_POS.z) - 0.08;
    const p4 = new THREE.Vector3(LANDED_BALLOON_POS.x, landY, LANDED_BALLOON_POS.z);

    let stormIntensity = 0;
    let rainAmount = 0;
    const bp = this.entities.balloonGroup.position;
    const camPos = new THREE.Vector3();
    const lookPos = new THREE.Vector3();

    if (st < 3.2) {
      // Act 1 (0..3.2s): Sunny ascent high above the turquoise lagoon
      const u = THREE.MathUtils.smoothstep(st, 0, 3.2);
      this.stormCaptionTag = 'Balloon Launch';
      this.stormBanner = 'Rising high above the turquoise lagoon...';
      stormIntensity = 0;
      rainAmount = 0;

      bp.lerpVectors(p0, p1, u);
      bp.y += Math.sin(u * Math.PI) * 2.6 + Math.sin(this.animTime * 2.1) * 0.22;
      this.entities.balloonGroup.rotation.set(
        Math.cos(this.animTime * 1.4) * 0.04,
        u * 0.45,
        Math.sin(this.animTime * 1.7) * 0.05
      );

      camPos.set(
        bp.x - THREE.MathUtils.lerp(11.5, 14.0, u),
        bp.y + THREE.MathUtils.lerp(3.2, 4.4, u),
        bp.z + THREE.MathUtils.lerp(12.5, 15.5, u)
      );
      lookPos.set(bp.x, bp.y + 4.4, bp.z);
    } else if (st < 6.2) {
      // Act 2 (3.2..6.2s): Dark storm clouds roll in, rain starts, first lightning & thunder
      const u = THREE.MathUtils.smoothstep(st, 3.2, 6.2);
      this.stormCaptionTag = 'Storm Approaching';
      this.stormBanner = 'Dark clouds gather on the horizon...';
      stormIntensity = THREE.MathUtils.lerp(0.05, 0.85, u);
      rainAmount = THREE.MathUtils.lerp(0.05, 0.88, u);

      if (!this.stormRainStarted) {
        this.stormRainStarted = true;
        this.rainActive = true;
        this.sound.setZone('rain');
      }
      if (st >= 4.4 && !this.stormThunder1Played) {
        this.stormThunder1Played = true;
        this.lightningFlashAlpha = 0.82;
        this.sound.playSfx('thunder');
      }

      bp.lerpVectors(p1, p2, u);
      bp.y += Math.sin(this.animTime * 2.8) * 0.45;
      this.entities.balloonGroup.rotation.set(
        Math.cos(this.animTime * 2.6) * (0.05 + u * 0.08),
        0.45 + u * 0.55,
        Math.sin(this.animTime * 3.1) * (0.06 + u * 0.14)
      );

      camPos.set(bp.x - 14.5, bp.y + 4.2, bp.z + 15.8);
      lookPos.set(bp.x, bp.y + 4.5, bp.z);
    } else if (st < 9.6) {
      // Act 3 (6.2..9.6s): Rain, thunder, lightning & strong wind gusts blow balloon off course
      const u = THREE.MathUtils.smoothstep(st, 6.2, 9.6);
      this.stormCaptionTag = 'Tropical Squall';
      this.stormBanner = 'A sudden squall blows us off course!';
      stormIntensity = 1.0;
      rainAmount = 1.0;

      if (st >= 6.4 && !this.stormWind1Played) {
        this.stormWind1Played = true;
        this.sound.playSfx('wind_gust');
      }
      if (st >= 7.5 && !this.stormThunder2Played) {
        this.stormThunder2Played = true;
        this.lightningFlashAlpha = 0.94;
        this.sound.playSfx('thunder');
      }
      if (st >= 8.4 && !this.stormWind2Played) {
        this.stormWind2Played = true;
        this.sound.playSfx('wind_gust');
      }

      bp.lerpVectors(p2, p3, u);
      bp.y += Math.sin(u * Math.PI * 1.5) * 1.4 + Math.sin(this.animTime * 4.8) * 0.55;
      this.entities.balloonGroup.rotation.set(
        Math.cos(this.animTime * 4.1) * 0.16,
        1.0 + u * 0.75,
        Math.sin(this.animTime * 5.2) * 0.24 - 0.14
      );

      const shakeX = Math.sin(this.animTime * 19.0) * 0.22;
      const shakeY = Math.cos(this.animTime * 15.0) * 0.16;
      camPos.set(bp.x - 13.0 + shakeX, bp.y + 3.8 + shakeY, bp.z + 15.5);
      lookPos.set(bp.x + 1.0, bp.y + 4.2, bp.z);
    } else {
      // Act 4 (9.6..12.5s): Storm eases & balloon crash-lands gently on the sandy beach beside the treehouse
      const landU = THREE.MathUtils.clamp((st - 9.6) / 1.75, 0, 1);
      const settleU = THREE.MathUtils.smoothstep(st, 10.9, STORM_DURATION);
      const clearU = THREE.MathUtils.smoothstep(st, 9.6, STORM_DURATION);

      this.stormCaptionTag = 'Eastern Cove';
      this.stormBanner = 'Hold on — landing gently beside the banyan treehouse!';
      stormIntensity = THREE.MathUtils.lerp(0.95, 0.08, clearU);
      rainAmount = THREE.MathUtils.lerp(0.92, 0.05, clearU);

      if (!this.stormSwitchedToTreehouse) {
        this.stormSwitchedToTreehouse = true;
        this.sound.setZone('sunny');
      }
      if (landU >= 0.96 && !this.stormLandingPlayed) {
        this.stormLandingPlayed = true;
        this.sound.playSfx('landing');
      }

      const easeLand = THREE.MathUtils.smoothstep(landU, 0, 1);
      bp.lerpVectors(p3, p4, easeLand);
      // Soft cushioned touchdown bounce as basket meets the sand
      if (landU < 1) {
        bp.y += Math.sin(landU * Math.PI) * 1.4;
      } else {
        const bounceT = Math.min(1, (st - 11.35) / 0.55);
        bp.y = p4.y + Math.sin(bounceT * Math.PI) * 0.28 * (1 - bounceT);
      }

      this.entities.balloonGroup.rotation.set(
        THREE.MathUtils.lerp(0.08, 0.14, easeLand),
        THREE.MathUtils.lerp(1.75, 0.5, easeLand),
        THREE.MathUtils.lerp(-0.22, -0.18, easeLand)
      );

      // Sweep camera to frame landed balloon + 6-room banyan treehouse, then glide into Phase 2 spawn
      const approachCam = new THREE.Vector3(
        LANDED_BALLOON_POS.x + 8.5,
        10.5,
        LANDED_BALLOON_POS.z + 16.5
      );
      const endCam = new THREE.Vector3(
        PHASE2_SPAWN.x,
        getPhase2TerrainHeight(PHASE2_SPAWN.x, PHASE2_SPAWN.z) + 1.65,
        PHASE2_SPAWN.z
      );
      camPos.lerpVectors(approachCam, endCam, settleU);

      const treehouseLook = new THREE.Vector3(COVE2_ORIGIN.x - 4.5, 5.2, COVE2_ORIGIN.z - 5.5);
      const balloonLook = new THREE.Vector3(
        THREE.MathUtils.lerp(bp.x + 4.5, treehouseLook.x, settleU),
        THREE.MathUtils.lerp(bp.y + 4.0, treehouseLook.y, settleU),
        THREE.MathUtils.lerp(bp.z - 2.0, treehouseLook.z, settleU)
      );
      lookPos.copy(balloonLook);
    }

    // Dynamic storm sky, fog, directional lightning spike & rain vignette
    const sunnyFogCol = new THREE.Color(0x3fa0e8);
    const stormFogCol = new THREE.Color(0x23384a);
    const targetFogCol = sunnyFogCol.clone().lerp(stormFogCol, stormIntensity);
    this.fog.color.lerp(targetFogCol, Math.min(1, dt * 5));
    this.fog.density = THREE.MathUtils.lerp(
      this.fog.density,
      0.0016 + stormIntensity * 0.0115,
      Math.min(1, dt * 5)
    );
    this.sunLight.intensity = THREE.MathUtils.lerp(3.15, 1.1, stormIntensity) + this.lightningFlashAlpha * 3.4;
    this.sunLight.position.set(bp.x + 24, 38, bp.z + 18);
    this.sunLight.target.position.set(bp.x, 0, bp.z);

    if (this.lightningFlashEl) {
      this.lightningFlashEl.style.opacity = String(Math.min(0.78, this.lightningFlashAlpha * 0.78));
    }
    this.rainEl?.classList.toggle('active', rainAmount > 0.25);
    this.rainFactor = rainAmount;

    this.camera.position.copy(camPos);
    this.camera.lookAt(lookPos);

    this.env.update(this.animTime, dt, bp.x, bp.z, rainAmount, stormIntensity, bp.y);
    this.entities.update(this.animTime, dt, rainAmount, false, 3, -1);
    this.treehouse.update(this.animTime, 0);

    if (totalT >= 1) {
      this.finishStormAndEnterTreehouse();
      return;
    }

    this.ui.sync(this.getSnapshot(), this.unlockedIds, null, null, '', this.sound.isMuted(), dt, this.animTime);
  }

  private updatePlayerMovement(dt: number): void {
    const gp = this.pollGamepad(dt);
    let fwdInput = gp.moveZ + this.touchMoveZ;
    let strafeInput = gp.moveX + this.touchMoveX;
    let vertInput = gp.vertical + (this.touchJumpHeld ? 1 : 0);

    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) fwdInput += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) fwdInput -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) strafeInput += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) strafeInput -= 1;
    if (this.keys.has('Space')) vertInput += 1;
    if (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.keys.has('KeyC')) vertInput -= 1;

    const forward = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    const moveDir = new THREE.Vector3()
      .addScaledVector(forward, fwdInput)
      .addScaledVector(right, strafeInput);
    if (moveDir.lengthSq() > 1) moveDir.normalize();

    const eyeH = 1.65;
    const currentFeetY = this.playerPos.y - eyeH;

    // Always sample both unified terrain and walkable treehouse/stairs/bridges/pier/boat surfaces
    const sample = this.treehouse.sampleWalkableHeight(this.playerPos.x, this.playerPos.z, currentFeetY);
    const floorY = sample.y;
    let detectedRoom: string | null = sample.roomName;

    const inWaterZone = floorY < WATER_LEVEL - 0.15;

    if (inWaterZone && this.playerPos.y < WATER_LEVEL + 0.85) {
      const swimSpeed = 7.4;
      this.playerVel.x = THREE.MathUtils.lerp(this.playerVel.x, moveDir.x * swimSpeed, Math.min(1, dt * 8));
      this.playerVel.z = THREE.MathUtils.lerp(this.playerVel.z, moveDir.z * swimSpeed, Math.min(1, dt * 8));

      const lookSwimY = Math.sin(this.pitch) * fwdInput * 4.5;
      const targetVy = vertInput * 4.8 + lookSwimY;
      this.playerVel.y = THREE.MathUtils.lerp(this.playerVel.y, targetVy, Math.min(1, dt * 6));
      this.playerPos.addScaledVector(this.playerVel, dt);
      this.playerPos.y = THREE.MathUtils.clamp(this.playerPos.y, floorY + 0.65, WATER_LEVEL + 0.6);
      this.currentRoom = null;
    } else {
      const walkSpeed = 8.4;
      this.playerVel.x = THREE.MathUtils.lerp(this.playerVel.x, moveDir.x * walkSpeed, Math.min(1, dt * 12));
      this.playerVel.z = THREE.MathUtils.lerp(this.playerVel.z, moveDir.z * walkSpeed, Math.min(1, dt * 12));
      if (this.onGround && vertInput > 0) {
        this.playerVel.y = 6.2;
        this.onGround = false;
      }

      if (!this.onGround) {
        this.playerVel.y -= 17.5 * dt;
        this.playerPos.y += this.playerVel.y * dt;
      }
      this.playerPos.x += this.playerVel.x * dt;
      this.playerPos.z += this.playerVel.z * dt;

      // Always resolve horizontal collisions for treehouse walls, railings, stair/bridge handrails, trunks, and lockbox
      this.treehouse.resolveHorizontalCollisions(this.playerPos, this.playerPos.y - eyeH, 0.36);
      const newSample = this.treehouse.sampleWalkableHeight(
        this.playerPos.x,
        this.playerPos.z,
        this.playerPos.y - eyeH
      );
      const newFloor = newSample.y;
      const targetY = newFloor + eyeH;
      detectedRoom = newSample.roomName;

      if (this.onGround) {
        if (targetY >= this.playerPos.y) {
          // Climbing stairs/ramps or stepping onto decks: track immediately with zero lag
          this.playerPos.y = Math.min(targetY, this.playerPos.y + 14 * dt);
          this.playerVel.y = 0;
        } else if (this.playerPos.y - targetY <= 0.75) {
          // Walking down stairs/ramps: stay smoothly glued to treads
          this.playerPos.y = THREE.MathUtils.lerp(this.playerPos.y, targetY, Math.min(1, dt * 32));
          if (Math.abs(this.playerPos.y - targetY) < 0.02) {
            this.playerPos.y = targetY;
          }
          this.playerVel.y = 0;
        } else {
          // Stepped off a real elevated ledge
          this.onGround = false;
        }
      } else if (this.playerPos.y <= targetY && this.playerVel.y <= 0.2) {
        this.playerPos.y = targetY;
        this.playerVel.y = 0;
        this.onGround = true;
      }
      this.currentRoom = detectedRoom;
    }

    // Clamp inside unified island arena bounds (covering both Phase 1 cove & Phase 2 treehouse cove)
    this.playerPos.x = THREE.MathUtils.clamp(this.playerPos.x, -36, COVE2_ORIGIN.x + 28);
    this.playerPos.z = THREE.MathUtils.clamp(this.playerPos.z, -35, COVE2_ORIGIN.z + 30);
  }

  private updateCameraTransform(): void {
    this.camera.position.copy(this.playerPos);
    this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
  }

  private findNearestInteractable(): void {
    const lockDist = Math.hypot(LOCKBOX_POS.x - this.playerPos.x, LOCKBOX_POS.z - this.playerPos.z);
    const boatDist = Math.hypot(BOAT_MOOR_POS.x - this.playerPos.x, BOAT_MOOR_POS.z - this.playerPos.z);
    const dockDist = Math.min(lockDist, boatDist);
    if (dockDist <= 4.6 && !this.boatUnlocked) {
      this.nearestTarget = { type: 'lockbox', dist: dockDist };
      return;
    }

    // Room 1: Contaminant Fungi Lab — Retro Arcade Console & LCB Microscope Bench
    const r1Pos = this.treehouse.room1ConsoleWorldPos;
    const r1Dist = Math.hypot(r1Pos.x - this.playerPos.x, r1Pos.z - this.playerPos.z);
    const r1Dy = Math.abs(ROOM1_CONSOLE_POS.y + 1.65 - this.playerPos.y);
    const insideRoom1 =
      this.playerPos.x >= COVE2_ORIGIN.x - 10.2 &&
      this.playerPos.x <= COVE2_ORIGIN.x - 0.2 &&
      this.playerPos.z >= COVE2_ORIGIN.z - 5.2 &&
      this.playerPos.z <= COVE2_ORIGIN.z + 2.8;
    if (insideRoom1 && r1Dist <= 3.8 && r1Dy <= 2.0) {
      const camFwd = new THREE.Vector3();
      this.camera.getWorldDirection(camFwd);
      const toConsole = r1Pos.clone().sub(this.camera.position).normalize();
      const lookingAtConsole = camFwd.dot(toConsole) >= 0.72 || this.isCrosshairOnRoom1Console(4.2);
      if (lookingAtConsole) {
        this.nearestTarget = { type: 'room1_console', dist: r1Dist };
        return;
      }
    }

    // Room 1 Bonus Station: Coastal Bamboo Dining Table (Beach Feast Bonus)
    const r1FeastPos = this.treehouse.room1FeastTableWorldPos;
    const r1FeastDist = Math.hypot(r1FeastPos.x - this.playerPos.x, r1FeastPos.z - this.playerPos.z);
    const r1FeastDy = Math.abs(ROOM1_FEAST_TABLE_POS.y + 1.65 - this.playerPos.y);
    if (insideRoom1 && r1FeastDist <= 4.0 && r1FeastDy <= 2.0) {
      const camFwd = new THREE.Vector3();
      this.camera.getWorldDirection(camFwd);
      const toTable = r1FeastPos.clone().sub(this.camera.position).normalize();
      const lookingAtTable = camFwd.dot(toTable) >= 0.65 || this.isCrosshairOnRoom1FeastTable(4.4);
      if (lookingAtTable) {
        this.nearestTarget = { type: 'room1_feast_table', dist: r1FeastDist };
        return;
      }
    }

    // Room 4 Accommodation Station: Bedroom Crossword Desk
    const r4DeskPos = this.treehouse.room4DeskWorldPos;
    const r4DeskDist = Math.hypot(r4DeskPos.x - this.playerPos.x, r4DeskPos.z - this.playerPos.z);
    const r4DeskDy = Math.abs(ROOM4_DESK_POS.y + 1.65 - this.playerPos.y);
    const insideRoom4 =
      this.playerPos.x >= COVE2_ORIGIN.x - 3.6 &&
      this.playerPos.x <= COVE2_ORIGIN.x + 4.8 &&
      this.playerPos.z >= COVE2_ORIGIN.z - 24.4 &&
      this.playerPos.z <= COVE2_ORIGIN.z - 17.2;
    if (insideRoom4 && r4DeskDist <= 4.4 && r4DeskDy <= 2.2) {
      const camFwd = new THREE.Vector3();
      this.camera.getWorldDirection(camFwd);
      const toDesk = r4DeskPos.clone().sub(this.camera.position).normalize();
      const lookingAtDesk = camFwd.dot(toDesk) >= 0.6 || this.isCrosshairOnRoom4Desk(4.8);
      if (lookingAtDesk) {
        this.nearestTarget = { type: 'room4_desk', dist: r4DeskDist };
        return;
      }
    }

    // Room 2 Clinical Microscopy Lab Microscope (requires standing near & aiming toward the 3D microscope)
    const scopePos = this.treehouse.lab2MicroscopeWorldPos;
    const lab2Dist = Math.hypot(scopePos.x - this.playerPos.x, scopePos.z - this.playerPos.z);
    const lab2Dy = Math.abs(LAB2_BENCH_POS.y + 1.65 - this.playerPos.y);
    const insideRoom2 =
      this.playerPos.x < COVE2_ORIGIN.x - 10.6 &&
      this.playerPos.x > COVE2_ORIGIN.x - 16.4 &&
      this.playerPos.z > COVE2_ORIGIN.z - 12.8 &&
      this.playerPos.z < COVE2_ORIGIN.z - 6.4;
    if (insideRoom2 && lab2Dist <= 3.1 && lab2Dy <= 1.8) {
      const camFwd = new THREE.Vector3();
      this.camera.getWorldDirection(camFwd);
      const toScope = scopePos.clone().sub(this.camera.position).normalize();
      const lookingAtScope = camFwd.dot(toScope) >= 0.72 || this.isCrosshairOnLab2Microscope(3.6);
      if (lookingAtScope) {
        this.nearestTarget = { type: 'lab2', dist: lab2Dist };
        return;
      }
    }

    // Room 2 Opposite-Wall 3D Dermal Field Console (requires standing near & aiming toward the 3D console prop)
    const consolePos = this.treehouse.dermalConsoleWorldPos;
    const consoleDist = Math.hypot(consolePos.x - this.playerPos.x, consolePos.z - this.playerPos.z);
    const consoleDy = Math.abs(DERMAL_CONSOLE_POS.y + 0.85 - this.playerPos.y);
    if (insideRoom2 && consoleDist <= 3.2 && consoleDy <= 1.9) {
      const camFwd = new THREE.Vector3();
      this.camera.getWorldDirection(camFwd);
      const toConsole = consolePos.clone().sub(this.camera.position).normalize();
      const lookingAtConsole = camFwd.dot(toConsole) >= 0.72 || this.isCrosshairOnDermalConsole(3.8);
      if (lookingAtConsole) {
        this.nearestTarget = { type: 'dermal_console', dist: consoleDist };
        return;
      }
    }

    // Room 3: Subcutaneous Mycoses Lab — Two separate clickable 3D props:
    // Station A (right): 8-Bit Arcade Cabinet; Station B (left): Microscope & Lab Bench
    const r3ArcadePos = this.treehouse.room3ArcadeWorldPos;
    const r3LabPos = this.treehouse.room3LabBenchWorldPos;
    const r3ArcadeDist = Math.hypot(r3ArcadePos.x - this.playerPos.x, r3ArcadePos.z - this.playerPos.z);
    const r3LabDist = Math.hypot(r3LabPos.x - this.playerPos.x, r3LabPos.z - this.playerPos.z);
    const r3Dy = Math.abs(ROOM3_BENCH_POS.y + 1.65 - this.playerPos.y);
    const insideRoom3 =
      this.playerPos.x >= COVE2_ORIGIN.x + 4.0 &&
      this.playerPos.x <= COVE2_ORIGIN.x + 12.4 &&
      this.playerPos.z >= COVE2_ORIGIN.z - 4.5 &&
      this.playerPos.z <= COVE2_ORIGIN.z + 2.5;
    if (insideRoom3 && r3Dy <= 2.1 && (r3ArcadeDist <= 3.8 || r3LabDist <= 3.8)) {
      const crosshairProp = this.getCrosshairRoom3Prop(4.2);
      if (crosshairProp === 'arcade' && r3ArcadeDist <= 3.8) {
        this.nearestTarget = { type: 'room3_arcade', dist: r3ArcadeDist };
        return;
      }
      if (crosshairProp === 'bench' && r3LabDist <= 3.8) {
        this.nearestTarget = { type: 'room3_lab_bench', dist: r3LabDist };
        return;
      }
      const camFwd = new THREE.Vector3();
      this.camera.getWorldDirection(camFwd);
      const toArcade = r3ArcadePos.clone().sub(this.camera.position).normalize();
      const toLab = r3LabPos.clone().sub(this.camera.position).normalize();
      const dotArcade = r3ArcadeDist <= 3.8 ? camFwd.dot(toArcade) : -1;
      const dotLab = r3LabDist <= 3.8 ? camFwd.dot(toLab) : -1;
      if (dotArcade >= 0.72 || dotLab >= 0.72) {
        if (dotArcade >= dotLab) {
          this.nearestTarget = { type: 'room3_arcade', dist: r3ArcadeDist };
        } else {
          this.nearestTarget = { type: 'room3_lab_bench', dist: r3LabDist };
        }
        return;
      }
    }

    // Room 5: Canopy Lookout — Pastel Systemic Mycoses Workbench (requires standing in Room 5 & aiming at the 3D console/workbench)
    const r5Pos = this.treehouse.room5WorkbenchWorldPos;
    const r5Dist = Math.hypot(r5Pos.x - this.playerPos.x, r5Pos.z - this.playerPos.z);
    const r5Dy = Math.abs(ROOM5_WORKBENCH_POS.y + 1.65 - this.playerPos.y);
    const insideRoom5 =
      this.playerPos.x >= COVE2_ORIGIN.x - 9.8 &&
      this.playerPos.x <= COVE2_ORIGIN.x - 2.6 &&
      this.playerPos.z >= COVE2_ORIGIN.z - 17.5 &&
      this.playerPos.z <= COVE2_ORIGIN.z - 10.5;
    if (insideRoom5 && r5Dist <= 3.8 && r5Dy <= 2.1) {
      const camFwd = new THREE.Vector3();
      this.camera.getWorldDirection(camFwd);
      const toBench = r5Pos.clone().sub(this.camera.position).normalize();
      const lookingAtBench = camFwd.dot(toBench) >= 0.68 || this.isCrosshairOnRoom5Workbench(4.2);
      if (lookingAtBench) {
        this.nearestTarget = { type: 'room5_workbench', dist: r5Dist };
        return;
      }
    }

    // Room 6: Opportunistic Mycoses Sanctuary — Station A (India Ink CSF Microscope Workbench)
    const r6APos = this.treehouse.room6StationAWorldPos;
    const r6ADist = Math.hypot(r6APos.x - this.playerPos.x, r6APos.z - this.playerPos.z);
    const r6ADy = Math.abs(ROOM6_STATION_A_POS.y + 1.65 - this.playerPos.y);
    const insideRoom6 =
      this.playerPos.x >= COVE2_ORIGIN.x + 4.8 &&
      this.playerPos.x <= COVE2_ORIGIN.x + 12.0 &&
      this.playerPos.z >= COVE2_ORIGIN.z - 17.3 &&
      this.playerPos.z <= COVE2_ORIGIN.z - 10.3;
    if (insideRoom6 && r6ADist <= 3.8 && r6ADy <= 2.1) {
      const camFwd = new THREE.Vector3();
      this.camera.getWorldDirection(camFwd);
      const toScope = r6APos.clone().sub(this.camera.position).normalize();
      const lookingAtScope = camFwd.dot(toScope) >= 0.72 || this.isCrosshairOnRoom6StationA(4.2);
      if (lookingAtScope) {
        this.nearestTarget = { type: 'room6_station_a', dist: r6ADist };
        return;
      }
    }

    // Room 6: Opportunistic Mycoses Sanctuary — Station B (Hyphal Morphology Console on opposite wall)
    const r6BPos = this.treehouse.room6StationBWorldPos;
    const r6BDist = Math.hypot(r6BPos.x - this.playerPos.x, r6BPos.z - this.playerPos.z);
    const r6BDy = Math.abs(ROOM6_STATION_B_POS.y + 1.65 - this.playerPos.y);
    if (insideRoom6 && r6BDist <= 3.8 && r6BDy <= 2.1) {
      const camFwd = new THREE.Vector3();
      this.camera.getWorldDirection(camFwd);
      const toConsole = r6BPos.clone().sub(this.camera.position).normalize();
      const lookingAtConsole = camFwd.dot(toConsole) >= 0.72 || this.isCrosshairOnRoom6StationB(4.2);
      if (lookingAtConsole) {
        this.nearestTarget = { type: 'room6_station_b', dist: r6BDist };
        return;
      }
    }

    if (this.area === 'treehouse') {
      this.nearestTarget = null;
      return;
    }

    const range = this.lensActive ? 5.6 : 4.4;
    let bestSpec: { spec: SpecimenVisual; dist: number } | null = null;

    for (const s of this.entities.specimens) {
      if (s.collected) continue;
      const d = Math.hypot(s.x - this.playerPos.x, s.z - this.playerPos.z);
      if (d <= range && (!bestSpec || d < bestSpec.dist)) {
        bestSpec = { spec: s, dist: d };
      }
    }

    const drumDist = Math.hypot(RAIN_DRUM_POS.x - this.playerPos.x, RAIN_DRUM_POS.z - this.playerPos.z);
    const balloonDist = Math.hypot(BALLOON_PAD.x - this.playerPos.x, BALLOON_PAD.z - this.playerPos.z);

    if (balloonDist <= 6.2 && this.isBalloonUnlocked()) {
      this.nearestTarget = { type: 'balloon', dist: balloonDist };
    } else if (bestSpec) {
      this.nearestTarget = { type: 'specimen', spec: bestSpec.spec, dist: bestSpec.dist };
    } else if (drumDist <= 4.2) {
      this.nearestTarget = { type: 'drum', dist: drumDist };
    } else if (balloonDist <= 6.2) {
      this.nearestTarget = { type: 'balloon', dist: balloonDist };
    } else {
      this.nearestTarget = null;
    }
  }

  private isCrosshairOnRoom1Console(maxDist = 6.0): boolean {
    if (this.treehouse.room1ConsoleMeshes.length === 0) return false;
    this.pointerNdc.set(0, 0);
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hits = this.raycaster.intersectObjects(this.treehouse.room1ConsoleMeshes, false);
    return hits.length > 0 && hits[0].distance <= maxDist;
  }

  private tryClickRoom1Console(clientX?: number, clientY?: number): boolean {
    if (
      this.screen !== 'playing' ||
      this.area === 'storm' ||
      this.journalOpen ||
      this.inspectingSpec ||
      this.keypadOpen ||
      this.room1LabOpen ||
      this.room2LabOpen ||
      this.dermalGameOpen ||
      this.room3LabOpen ||
      this.room5LabOpen ||
      this.room6StationAOpen ||
      this.room6StationBOpen ||
      this.boatEscapeTimer >= 0
    ) {
      return false;
    }
    if (this.treehouse.room1ConsoleMeshes.length === 0) return false;
    // Trigger Room 1 Arcade Lab ONLY when standing inside Room 1 & clicking directly on the 3D console/bench
    if (
      this.playerPos.x < COVE2_ORIGIN.x - 10.2 ||
      this.playerPos.x > COVE2_ORIGIN.x - 0.2 ||
      this.playerPos.z < COVE2_ORIGIN.z - 5.2 ||
      this.playerPos.z > COVE2_ORIGIN.z + 2.8 ||
      Math.abs(ROOM1_CONSOLE_POS.y + 1.65 - this.playerPos.y) > 2.2
    ) {
      return false;
    }
    if (clientX !== undefined && clientY !== undefined) {
      const rect = this.canvas.getBoundingClientRect();
      this.pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      this.pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    } else {
      this.pointerNdc.set(0, 0);
    }

    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hits = this.raycaster.intersectObjects(this.treehouse.room1ConsoleMeshes, false);
    if (hits.length > 0 && hits[0].distance <= 6.2) {
      this.openRoom1Lab();
      return true;
    }
    return false;
  }

  private isCrosshairOnRoom1FeastTable(maxDist = 6.0): boolean {
    if (this.treehouse.room1FeastTableMeshes.length === 0) return false;
    this.pointerNdc.set(0, 0);
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hits = this.raycaster.intersectObjects(this.treehouse.room1FeastTableMeshes, false);
    return hits.length > 0 && hits[0].distance <= maxDist;
  }

  private tryClickRoom1FeastTable(clientX?: number, clientY?: number): boolean {
    if (
      this.screen !== 'playing' ||
      this.area === 'storm' ||
      this.journalOpen ||
      this.inspectingSpec ||
      this.keypadOpen ||
      this.room1LabOpen ||
      this.room1FeastOpen ||
      this.room4BedroomOpen ||
      this.room2LabOpen ||
      this.dermalGameOpen ||
      this.room3LabOpen ||
      this.room5LabOpen ||
      this.room6StationAOpen ||
      this.room6StationBOpen ||
      this.boatEscapeTimer >= 0
    ) {
      return false;
    }
    if (this.treehouse.room1FeastTableMeshes.length === 0) return false;
    // Trigger Room 1 Beach Feast Bonus ONLY when standing inside Room 1 & clicking directly on the 3D dining table
    if (
      this.playerPos.x < COVE2_ORIGIN.x - 10.2 ||
      this.playerPos.x > COVE2_ORIGIN.x - 0.2 ||
      this.playerPos.z < COVE2_ORIGIN.z - 5.2 ||
      this.playerPos.z > COVE2_ORIGIN.z + 2.8 ||
      Math.abs(ROOM1_FEAST_TABLE_POS.y + 1.65 - this.playerPos.y) > 2.2
    ) {
      return false;
    }
    if (clientX !== undefined && clientY !== undefined) {
      const rect = this.canvas.getBoundingClientRect();
      this.pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      this.pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    } else {
      this.pointerNdc.set(0, 0);
    }

    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hits = this.raycaster.intersectObjects(this.treehouse.room1FeastTableMeshes, false);
    if (hits.length > 0 && hits[0].distance <= 6.2) {
      this.openRoom1Feast();
      return true;
    }
    return false;
  }

  private isCrosshairOnRoom4Desk(maxDist = 6.0): boolean {
    if (this.treehouse.room4DeskMeshes.length === 0) return false;
    this.pointerNdc.set(0, 0);
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hits = this.raycaster.intersectObjects(this.treehouse.room4DeskMeshes, false);
    return hits.length > 0 && hits[0].distance <= maxDist;
  }

  private tryClickRoom4Desk(clientX?: number, clientY?: number): boolean {
    if (
      this.screen !== 'playing' ||
      this.area === 'storm' ||
      this.journalOpen ||
      this.inspectingSpec ||
      this.keypadOpen ||
      this.room1LabOpen ||
      this.room1FeastOpen ||
      this.room4BedroomOpen ||
      this.room2LabOpen ||
      this.dermalGameOpen ||
      this.room3LabOpen ||
      this.room5LabOpen ||
      this.room6StationAOpen ||
      this.room6StationBOpen ||
      this.boatEscapeTimer >= 0
    ) {
      return false;
    }
    if (this.treehouse.room4DeskMeshes.length === 0) return false;
    // Trigger Room 4 Mycology Crossword when inside Room 4 & clicking directly on the Bedroom Desk
    if (
      this.playerPos.x < COVE2_ORIGIN.x - 3.6 ||
      this.playerPos.x > COVE2_ORIGIN.x + 4.8 ||
      this.playerPos.z < COVE2_ORIGIN.z - 24.4 ||
      this.playerPos.z > COVE2_ORIGIN.z - 17.2 ||
      Math.abs(ROOM4_DESK_POS.y + 1.65 - this.playerPos.y) > 2.2
    ) {
      return false;
    }
    if (clientX !== undefined && clientY !== undefined) {
      const rect = this.canvas.getBoundingClientRect();
      this.pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      this.pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    } else {
      this.pointerNdc.set(0, 0);
    }

    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hits = this.raycaster.intersectObjects(this.treehouse.room4DeskMeshes, false);
    if (hits.length > 0 && hits[0].distance <= 6.2) {
      this.openRoom4Bedroom();
      return true;
    }
    return false;
  }

  private isCrosshairOnLab2Microscope(maxDist = 6.0): boolean {
    if (this.treehouse.lab2MicroscopeMeshes.length === 0) return false;
    this.pointerNdc.set(0, 0);
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hits = this.raycaster.intersectObjects(this.treehouse.lab2MicroscopeMeshes, false);
    return hits.length > 0 && hits[0].distance <= maxDist;
  }

  private isCrosshairOnDermalConsole(maxDist = 6.0): boolean {
    if (this.treehouse.dermalConsoleMeshes.length === 0) return false;
    this.pointerNdc.set(0, 0);
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hits = this.raycaster.intersectObjects(this.treehouse.dermalConsoleMeshes, false);
    return hits.length > 0 && hits[0].distance <= maxDist;
  }

  private getCrosshairRoom3Prop(maxDist = 6.0): 'arcade' | 'bench' | null {
    const arcadeMeshes = this.treehouse.room3ArcadeMeshes;
    const benchMeshes = this.treehouse.room3LabBenchMeshes;
    if (arcadeMeshes.length === 0 && benchMeshes.length === 0) return null;
    this.pointerNdc.set(0, 0);
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const arcadeHits = arcadeMeshes.length > 0 ? this.raycaster.intersectObjects(arcadeMeshes, false) : [];
    const benchHits = benchMeshes.length > 0 ? this.raycaster.intersectObjects(benchMeshes, false) : [];
    const aDist = arcadeHits.length > 0 && arcadeHits[0].distance <= maxDist ? arcadeHits[0].distance : Infinity;
    const bDist = benchHits.length > 0 && benchHits[0].distance <= maxDist ? benchHits[0].distance : Infinity;
    if (!Number.isFinite(aDist) && !Number.isFinite(bDist)) return null;
    return aDist <= bDist ? 'arcade' : 'bench';
  }

  private isCrosshairOnRoom5Workbench(maxDist = 6.0): boolean {
    if (this.treehouse.room5WorkbenchMeshes.length === 0) return false;
    this.pointerNdc.set(0, 0);
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hits = this.raycaster.intersectObjects(this.treehouse.room5WorkbenchMeshes, false);
    return hits.length > 0 && hits[0].distance <= maxDist;
  }

  private isCrosshairOnRoom6StationA(maxDist = 6.0): boolean {
    if (this.treehouse.room6StationAMeshes.length === 0) return false;
    this.pointerNdc.set(0, 0);
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hits = this.raycaster.intersectObjects(this.treehouse.room6StationAMeshes, false);
    return hits.length > 0 && hits[0].distance <= maxDist;
  }

  private isCrosshairOnRoom6StationB(maxDist = 6.0): boolean {
    if (this.treehouse.room6StationBMeshes.length === 0) return false;
    this.pointerNdc.set(0, 0);
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hits = this.raycaster.intersectObjects(this.treehouse.room6StationBMeshes, false);
    return hits.length > 0 && hits[0].distance <= maxDist;
  }

  private tryClickLab2Microscope(clientX?: number, clientY?: number): boolean {
    if (
      this.screen !== 'playing' ||
      this.area === 'storm' ||
      this.journalOpen ||
      this.inspectingSpec ||
      this.keypadOpen ||
      this.room1LabOpen ||
      this.room2LabOpen ||
      this.dermalGameOpen ||
      this.room3LabOpen ||
      this.room5LabOpen ||
      this.room6StationAOpen ||
      this.room6StationBOpen ||
      this.boatEscapeTimer >= 0
    ) {
      return false;
    }
    if (this.treehouse.lab2MicroscopeMeshes.length === 0) return false;
    // Prevent clicking through walls/floor from outside Room 2
    if (
      this.playerPos.x >= COVE2_ORIGIN.x - 11.1 ||
      Math.abs(LAB2_BENCH_POS.y + 1.65 - this.playerPos.y) > 2.2
    ) {
      return false;
    }

    if (clientX !== undefined && clientY !== undefined) {
      const rect = this.canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return false;
      this.pointerNdc.set(
        ((clientX - rect.left) / rect.width) * 2 - 1,
        -((clientY - rect.top) / rect.height) * 2 + 1
      );
    } else {
      this.pointerNdc.set(0, 0);
    }

    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hits = this.raycaster.intersectObjects(this.treehouse.lab2MicroscopeMeshes, false);
    if (hits.length > 0 && hits[0].distance <= 6.0) {
      this.openRoom2Lab();
      return true;
    }
    return false;
  }

  private tryClickDermalConsole(clientX?: number, clientY?: number): boolean {
    if (
      this.screen !== 'playing' ||
      this.area === 'storm' ||
      this.journalOpen ||
      this.inspectingSpec ||
      this.keypadOpen ||
      this.room1LabOpen ||
      this.room2LabOpen ||
      this.dermalGameOpen ||
      this.room3LabOpen ||
      this.room5LabOpen ||
      this.room6StationAOpen ||
      this.room6StationBOpen ||
      this.boatEscapeTimer >= 0
    ) {
      return false;
    }
    if (this.treehouse.dermalConsoleMeshes.length === 0) return false;
    // Prevent clicking through walls/floor from outside Room 2
    if (
      this.playerPos.x >= COVE2_ORIGIN.x - 10.6 ||
      this.playerPos.x <= COVE2_ORIGIN.x - 16.4 ||
      Math.abs(LAB2_BENCH_POS.y + 1.65 - this.playerPos.y) > 2.2
    ) {
      return false;
    }

    if (clientX !== undefined && clientY !== undefined) {
      const rect = this.canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return false;
      this.pointerNdc.set(
        ((clientX - rect.left) / rect.width) * 2 - 1,
        -((clientY - rect.top) / rect.height) * 2 + 1
      );
    } else {
      this.pointerNdc.set(0, 0);
    }

    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hits = this.raycaster.intersectObjects(this.treehouse.dermalConsoleMeshes, false);
    if (hits.length > 0 && hits[0].distance <= 6.0) {
      this.openDermalGame();
      return true;
    }
    return false;
  }

  private tryClickRoom3Bench(clientX?: number, clientY?: number): boolean {
    if (
      this.screen !== 'playing' ||
      this.area === 'storm' ||
      this.journalOpen ||
      this.inspectingSpec ||
      this.keypadOpen ||
      this.room1LabOpen ||
      this.room2LabOpen ||
      this.dermalGameOpen ||
      this.room3LabOpen ||
      this.room5LabOpen ||
      this.room6StationAOpen ||
      this.room6StationBOpen ||
      this.boatEscapeTimer >= 0
    ) {
      return false;
    }
    const arcadeMeshes = this.treehouse.room3ArcadeMeshes;
    const benchMeshes = this.treehouse.room3LabBenchMeshes;
    if (arcadeMeshes.length === 0 && benchMeshes.length === 0) return false;
    // Prevent clicking through walls/floor from outside Room 3
    if (
      this.playerPos.x < COVE2_ORIGIN.x + 4.0 ||
      this.playerPos.x > COVE2_ORIGIN.x + 12.4 ||
      this.playerPos.z < COVE2_ORIGIN.z - 4.5 ||
      this.playerPos.z > COVE2_ORIGIN.z + 2.5 ||
      Math.abs(ROOM3_BENCH_POS.y + 1.65 - this.playerPos.y) > 2.4
    ) {
      return false;
    }

    if (clientX !== undefined && clientY !== undefined) {
      const rect = this.canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return false;
      this.pointerNdc.set(
        ((clientX - rect.left) / rect.width) * 2 - 1,
        -((clientY - rect.top) / rect.height) * 2 + 1
      );
    } else {
      this.pointerNdc.set(0, 0);
    }

    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const arcadeHits = arcadeMeshes.length > 0 ? this.raycaster.intersectObjects(arcadeMeshes, false) : [];
    const benchHits = benchMeshes.length > 0 ? this.raycaster.intersectObjects(benchMeshes, false) : [];
    const aDist = arcadeHits.length > 0 && arcadeHits[0].distance <= 6.2 ? arcadeHits[0].distance : Infinity;
    const bDist = benchHits.length > 0 && benchHits[0].distance <= 6.2 ? benchHits[0].distance : Infinity;
    if (!Number.isFinite(aDist) && !Number.isFinite(bDist)) return false;

    if (aDist <= bDist) {
      this.openRoom3StationA();
    } else {
      this.openRoom3StationB();
    }
    return true;
  }

  private tryClickRoom5Workbench(clientX?: number, clientY?: number): boolean {
    if (
      this.screen !== 'playing' ||
      this.area === 'storm' ||
      this.journalOpen ||
      this.inspectingSpec ||
      this.keypadOpen ||
      this.room1LabOpen ||
      this.room2LabOpen ||
      this.dermalGameOpen ||
      this.room3LabOpen ||
      this.room5LabOpen ||
      this.room6StationAOpen ||
      this.room6StationBOpen ||
      this.boatEscapeTimer >= 0
    ) {
      return false;
    }
    if (this.treehouse.room5WorkbenchMeshes.length === 0) return false;
    // Prevent clicking through walls/floor from outside Room 5
    if (
      this.playerPos.x < COVE2_ORIGIN.x - 9.8 ||
      this.playerPos.x > COVE2_ORIGIN.x - 2.6 ||
      this.playerPos.z < COVE2_ORIGIN.z - 17.5 ||
      this.playerPos.z > COVE2_ORIGIN.z - 10.5 ||
      Math.abs(ROOM5_WORKBENCH_POS.y + 1.65 - this.playerPos.y) > 2.4
    ) {
      return false;
    }

    if (clientX !== undefined && clientY !== undefined) {
      const rect = this.canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return false;
      this.pointerNdc.set(
        ((clientX - rect.left) / rect.width) * 2 - 1,
        -((clientY - rect.top) / rect.height) * 2 + 1
      );
    } else {
      this.pointerNdc.set(0, 0);
    }

    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hits = this.raycaster.intersectObjects(this.treehouse.room5WorkbenchMeshes, false);
    if (hits.length > 0 && hits[0].distance <= 6.2) {
      this.openRoom5Lab();
      return true;
    }
    return false;
  }

  private tryClickRoom6StationA(clientX?: number, clientY?: number): boolean {
    if (
      this.screen !== 'playing' ||
      this.area === 'storm' ||
      this.journalOpen ||
      this.inspectingSpec ||
      this.keypadOpen ||
      this.room1LabOpen ||
      this.room2LabOpen ||
      this.dermalGameOpen ||
      this.room3LabOpen ||
      this.room5LabOpen ||
      this.room6StationAOpen ||
      this.room6StationBOpen ||
      this.boatEscapeTimer >= 0
    ) {
      return false;
    }
    if (this.treehouse.room6StationAMeshes.length === 0) return false;
    // Trigger Station A ONLY when standing inside Room 6 & clicking directly on the 3D microscope
    if (
      this.playerPos.x < COVE2_ORIGIN.x + 4.8 ||
      this.playerPos.x > COVE2_ORIGIN.x + 12.0 ||
      this.playerPos.z < COVE2_ORIGIN.z - 17.3 ||
      this.playerPos.z > COVE2_ORIGIN.z - 10.3 ||
      Math.abs(ROOM6_STATION_A_POS.y + 1.65 - this.playerPos.y) > 2.4
    ) {
      return false;
    }

    if (clientX !== undefined && clientY !== undefined) {
      const rect = this.canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return false;
      this.pointerNdc.set(
        ((clientX - rect.left) / rect.width) * 2 - 1,
        -((clientY - rect.top) / rect.height) * 2 + 1
      );
    } else {
      this.pointerNdc.set(0, 0);
    }

    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hits = this.raycaster.intersectObjects(this.treehouse.room6StationAMeshes, false);
    if (hits.length > 0 && hits[0].distance <= 6.2) {
      this.openRoom6StationA();
      return true;
    }
    return false;
  }

  private tryClickRoom6StationB(clientX?: number, clientY?: number): boolean {
    if (
      this.screen !== 'playing' ||
      this.area === 'storm' ||
      this.journalOpen ||
      this.inspectingSpec ||
      this.keypadOpen ||
      this.room1LabOpen ||
      this.room2LabOpen ||
      this.dermalGameOpen ||
      this.room3LabOpen ||
      this.room5LabOpen ||
      this.room6StationAOpen ||
      this.room6StationBOpen ||
      this.boatEscapeTimer >= 0
    ) {
      return false;
    }
    if (this.treehouse.room6StationBMeshes.length === 0) return false;
    // Trigger Station B ONLY when standing inside Room 6 & clicking directly on the 3D console on the opposite wall
    if (
      this.playerPos.x < COVE2_ORIGIN.x + 4.8 ||
      this.playerPos.x > COVE2_ORIGIN.x + 12.0 ||
      this.playerPos.z < COVE2_ORIGIN.z - 17.3 ||
      this.playerPos.z > COVE2_ORIGIN.z - 10.3 ||
      Math.abs(ROOM6_STATION_B_POS.y + 1.65 - this.playerPos.y) > 2.4
    ) {
      return false;
    }

    if (clientX !== undefined && clientY !== undefined) {
      const rect = this.canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return false;
      this.pointerNdc.set(
        ((clientX - rect.left) / rect.width) * 2 - 1,
        -((clientY - rect.top) / rect.height) * 2 + 1
      );
    } else {
      this.pointerNdc.set(0, 0);
    }

    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hits = this.raycaster.intersectObjects(this.treehouse.room6StationBMeshes, false);
    if (hits.length > 0 && hits[0].distance <= 6.2) {
      this.openRoom6StationB();
      return true;
    }
    return false;
  }

  private getPromptInfo(): { text: string; lockedRain: boolean; targetReady: boolean } | null {
    if (!this.nearestTarget) return null;
    if (this.nearestTarget.type === 'room1_console') {
      return {
        text: '[E / Click Console] Open Contaminant Fungi Arcade Lab',
        lockedRain: false,
        targetReady: true,
      };
    }
    if (this.nearestTarget.type === 'room1_feast_table') {
      return {
        text: this.room1FeastCompleted
          ? '[E / Click Dining Table] Thai Mookata Beach Feast Unlocked! (Replay Fungal Cell Wall Bonus)'
          : '[E / Click Dining Table] Beach Feast Bonus — Build the Fungal Cell Wall to Unlock Mookata',
        lockedRain: false,
        targetReady: true,
      };
    }
    if (this.nearestTarget.type === 'room4_desk') {
      return {
        text: this.room4BedroomCompleted
          ? '[E / Click Bedroom Desk] Breezy Bedroom Unlocked! (Replay Mycology Crossword)'
          : '[E / Click Bedroom Desk] Mycology Crossword — Unlock Breezy Bedroom',
        lockedRain: false,
        targetReady: true,
      };
    }
    if (this.nearestTarget.type === 'lab2') {
      return {
        text: '[E / Click Microscope] Open Diagnostic Lab 2: Clinical Microscopy — Earn a letter clue for the Escape Boat code',
        lockedRain: false,
        targetReady: true,
      };
    }
    if (this.nearestTarget.type === 'dermal_console') {
      return {
        text: '[E / Click Console] Play Skin-Microbe Tug of War — Earn a letter clue for the Escape Boat code',
        lockedRain: false,
        targetReady: true,
      };
    }
    if (this.nearestTarget.type === 'room3_arcade') {
      return {
        text: '[E / Click Arcade] Play MycoStrike Feature Shooter',
        lockedRain: false,
        targetReady: true,
      };
    }
    if (this.nearestTarget.type === 'room3_lab_bench') {
      return {
        text: '[E / Click Lab Bench] Open Case Spotter & Summary Map',
        lockedRain: false,
        targetReady: true,
      };
    }
    if (this.nearestTarget.type === 'room5_workbench') {
      return {
        text: '[E / Click Console] Open Systemic Mycoses Lab — Earn a letter clue for the Escape Boat code',
        lockedRain: false,
        targetReady: true,
      };
    }
    if (this.nearestTarget.type === 'room6_station_a') {
      return {
        text: '[E / Click Microscope] Open India Ink CSF Lab — Earn a letter clue for the Escape Boat code',
        lockedRain: false,
        targetReady: true,
      };
    }
    if (this.nearestTarget.type === 'room6_station_b') {
      return {
        text: '[E / Click Console] Open Hyphal Morphology Cases — Earn a letter clue for the Escape Boat code',
        lockedRain: false,
        targetReady: true,
      };
    }
    if (this.nearestTarget.type === 'lockbox') {
      return {
        text: '[E / Click] Open Escape Boat Chain Box',
        lockedRain: false,
        targetReady: true,
      };
    }
    if (this.nearestTarget.type === 'drum') {
      return {
        text: '[E / Click] Strike Rain Drum to summon tropical rain',
        lockedRain: false,
        targetReady: true,
      };
    }
    if (this.nearestTarget.type === 'balloon') {
      return this.isBalloonUnlocked()
        ? { text: '[E / Click] Board & Launch Purple Mushroom Balloon!', lockedRain: false, targetReady: true }
        : {
            text: `Purple Mushroom Balloon (Collect ${this.getMycoralCount()}/4 Mycoral & ${this.getSporeCount()}/${SPORES_REQUIRED_TO_ESCAPE} Spores)`,
            lockedRain: false,
            targetReady: false,
          };
    }
    const spec = this.nearestTarget.spec;
    if (spec.def.requiresRain && !this.rainActive) {
      return {
        text: 'Dormant Spore — Sprouts during Tropical Rain (or strike Beach Rain Drum)',
        lockedRain: true,
        targetReady: false,
      };
    }
    return {
      text:
        spec.def.kind === 'mycoral'
          ? '[E / Click] Magnify & Identify Mycoral Specimen'
          : '[E / Click] Magnify & Identify Fungal Spore',
      lockedRain: false,
      targetReady: true,
    };
  }

  private getCompassText(): string {
    if (this.area === 'treehouse') {
      const dist = Math.round(Math.hypot(LOCKBOX_POS.x - this.playerPos.x, LOCKBOX_POS.z - this.playerPos.z));
      const loc = this.currentRoom ? `${this.currentRoom} • ` : 'Sandy Beach Cove • ';
      return `${loc}Escape Boat Dock: ${dist}m`;
    }

    const phase = this.getPhase();
    if (phase === 3) {
      const dist = Math.round(Math.hypot(BALLOON_PAD.x - this.playerPos.x, BALLOON_PAD.z - this.playerPos.z));
      return `Purple Mushroom Balloon Pad (${dist}m) — Press E or click to launch`;
    }
    const wantedKind = phase === 1 ? 'mycoral' : 'spore';
    let best: SpecimenVisual | null = null;
    let bestDist = Infinity;
    for (const s of this.entities.specimens) {
      if (s.collected || s.def.kind !== wantedKind) continue;
      if (s.def.requiresRain && !this.rainActive) continue;
      const d = Math.hypot(s.x - this.playerPos.x, s.z - this.playerPos.z);
      if (d < bestDist) {
        bestDist = d;
        best = s;
      }
    }
    if (!best) {
      return 'Rain-sprouting spores ahead! Wait for rain or strike the Beach Rain Drum.';
    }
    const dx = best.x - this.playerPos.x;
    const dz = best.z - this.playerPos.z;
    const dir = `${dz > 2 ? 'Lagoon ' : dz < -2 ? 'Jungle ' : ''}${dx > 3 ? 'East' : dx < -3 ? 'West' : ''}`.trim() || 'Ahead';
    return `Nearest ${wantedKind === 'mycoral' ? 'Mycoral' : 'Spore'}: ${Math.round(bestDist)}m (${dir})`;
  }

  private getSnapshot(): GameStateSnapshot {
    return {
      screen: this.screen,
      area: this.area,
      score: this.score,
      lives: 3,
      phase: this.getPhase(),
      mycoralFound: this.getMycoralCount(),
      mycoralTotal: 4,
      sporesFound: this.getSporeCount(),
      sporesRequired: SPORES_REQUIRED_TO_ESCAPE,
      sporesTotal: 10,
      balloonUnlocked: this.isBalloonUnlocked(),
      rainActive: this.rainActive,
      rainCountdown: Math.max(0, this.rainCountdown),
      lensActive: this.lensActive,
      journalOpen: this.journalOpen,
      keypadOpen: this.keypadOpen,
      room1LabOpen: this.room1LabOpen,
      room1LabCompleted: this.room1Lab.isCompleted(),
      room1FeastOpen: this.room1FeastOpen,
      room1FeastCompleted: this.room1FeastCompleted,
      room2LabOpen: this.room2LabOpen,
      dermalGameOpen: this.dermalGameOpen,
      room3LabOpen: this.room3LabOpen,
      room3LabCompleted: this.room3Lab.isCompleted(),
      room3StationAOpen: this.room3StationAOpen,
      room3StationACompleted: this.room3Lab.isStationACompleted(),
      room3StationBOpen: this.room3StationBOpen,
      room3StationBCompleted: this.room3Lab.isStationBCompleted(),
      room4BedroomOpen: this.room4BedroomOpen,
      room4BedroomCompleted: this.room4BedroomCompleted,
      room5LabOpen: this.room5LabOpen,
      room6StationAOpen: this.room6StationAOpen,
      room6StationACompleted: this.room6StationA.isCompleted(),
      room6StationBOpen: this.room6StationBOpen,
      room6StationBCompleted: this.room6StationB.isCompleted(),
      collectedLetters: [...this.collectedLetters],
      boatUnlocked: this.boatUnlocked,
      boatEscaping: this.boatEscapeTimer >= 0,
      stormProgress: this.stormTimer >= 0 ? Math.min(1, Math.round((this.stormTimer / STORM_DURATION) * 100) / 100) : 0,
      stormCaptionTag: this.stormCaptionTag,
      stormBanner: this.stormBanner,
      currentRoom: this.currentRoom,
      inspectingId: this.inspectingSpec ? this.inspectingSpec.uid : null,
      underwater: this.underwater,
      pointerLocked: this.pointerLocked,
      elapsedSeconds: Math.round(this.elapsedSeconds * 10) / 10,
      crabSteals: this.crabSteals,
      player: {
        x: Math.round(this.playerPos.x * 100) / 100,
        y: Math.round(this.playerPos.y * 100) / 100,
        z: Math.round(this.playerPos.z * 100) / 100,
        yaw: Math.round(this.yaw * 100) / 100,
        pitch: Math.round(this.pitch * 100) / 100,
      },
    };
  }

  private renderFrame(): void {
    if (this.disposed || this.contextLost) return;
    const gl = this.renderer.getContext();
    if (!gl || gl.isContextLost()) {
      this.contextLost = true;
      return;
    }
    this.composer.render();
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    try {
      this.composer.dispose();
    } catch {
      // Ignore disposal errors during teardown
    }
    try {
      this.renderer.dispose();
      this.renderer.forceContextLoss();
    } catch {
      // Ignore context loss errors during teardown
    }
  }

  private loop(now: number): void {
    if (this.disposed) return;
    requestAnimationFrame((t) => this.loop(t));
    this.timer.update(now);
    const dt = Math.min(0.05, Math.max(0.001, this.timer.getDelta()));
    this.stepSimulation(dt);
    if (!this.dermalGameOpen && !this.room3StationAOpen) {
      this.renderFrame();
    }
  }

  private registerWindowHandle(): void {
    const self = this;
    const handle: GameHandle = {
      masterCode: MASTER_BOAT_CODE,
      get state() {
        return self.getSnapshot();
      },
      sim(seconds: number) {
        const steps = Math.max(1, Math.round(seconds / (1 / 60)));
        const stepDt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          self.stepSimulation(Math.min(0.05, stepDt));
        }
        if (!self.dermalGameOpen) {
          self.renderFrame();
        }
      },
      pause() {
        self.paused = true;
      },
      resume() {
        self.paused = false;
      },
      startGame() {
        self.startGame();
      },
      toggleLens() {
        self.toggleLens();
      },
      toggleJournal() {
        self.toggleJournal();
      },
      toggleRain() {
        self.toggleRain();
      },
      completePhase1() {
        if (self.screen !== 'playing') self.startGame();
        let sporesMarked = 0;
        for (const s of self.entities.specimens) {
          if (s.def.kind === 'mycoral') {
            s.collected = true;
            self.unlockedIds.add(s.def.id);
          } else if (s.def.kind === 'spore' && sporesMarked < SPORES_REQUIRED_TO_ESCAPE) {
            s.collected = true;
            self.unlockedIds.add(s.def.id);
            sporesMarked += 1;
          }
        }
        self.playerPos.set(BALLOON_PAD.x - 10.5, getTerrainHeight(BALLOON_PAD.x - 10.5, BALLOON_PAD.z + 7.5) + 1.65, BALLOON_PAD.z + 7.5);
        self.yaw = -0.95;
        self.pitch = 0.12;
        self.findNearestInteractable();
        self.ui.showToast(
          'Phase 1 Complete! (4/4 Mycoral & 8/8 Spores) — Board and launch the purple mushroom balloon with lime-green spots!',
          'success',
          6.0
        );
      },
      triggerStormTransition() {
        self.triggerStormTransition();
      },
      enterTreehouseCove() {
        if (self.screen !== 'playing') self.startGame();
        self.finishStormAndEnterTreehouse();
      },
      teleportToRoom(roomIndex: number) {
        if (self.area !== 'treehouse') {
          if (self.screen !== 'playing') self.startGame();
          self.finishStormAndEnterTreehouse();
        }
        if (roomIndex === 6) {
          self.playerPos.set(COVE2_ORIGIN.x + 0.8, 1.42 + 1.65, COVE2_ORIGIN.z + 13.0);
          self.yaw = Math.PI + 0.58;
          self.pitch = -0.14;
          self.playerVel.set(0, 0, 0);
          self.currentRoom = 'Escape Boat Pier';
          self.findNearestInteractable();
          return 'Escape Boat Pier';
        }
        const room = TREEHOUSE_ROOMS[roomIndex];
        if (!room) return null;
        if (roomIndex === 3) {
          // Stand on the South side of Room 4 looking North toward the Bedroom Desk & breezy window
          self.playerPos.set(room.centerX + 0.1, room.floorY + 1.65, room.centerZ + 1.45);
          self.yaw = 0.0;
          self.pitch = -0.10;
        } else {
          self.playerPos.set(room.centerX, room.floorY + 1.65, room.centerZ);
          self.yaw = Math.PI;
          self.pitch = -0.08;
        }
        self.playerVel.set(0, 0, 0);
        self.currentRoom = room.name;
        self.findNearestInteractable();
        return room.name;
      },
      setTreehousePose(lx: number, y: number, lz: number, yaw: number, pitch = -0.15) {
        if (self.area !== 'treehouse') {
          if (self.screen !== 'playing') self.startGame();
          self.finishStormAndEnterTreehouse();
        }
        self.playerPos.set(COVE2_ORIGIN.x + lx, y, COVE2_ORIGIN.z + lz);
        self.yaw = yaw;
        self.pitch = pitch;
        self.playerVel.set(0, 0, 0);
        self.updateCameraTransform();
      },
      openRoom1Lab() {
        self.openRoom1Lab();
      },
      closeRoom1Lab() {
        self.closeRoom1Lab();
      },
      completeRoom1Lab() {
        if (!self.room1LabOpen) self.openRoom1Lab();
        self.room1Lab.completeAllForTest();
      },
      openRoom1Feast() {
        self.openRoom1Feast();
      },
      closeRoom1Feast() {
        self.closeRoom1Feast();
      },
      completeRoom1Feast() {
        if (!self.room1FeastOpen) self.openRoom1Feast();
        self.room1Feast.completeAllForTest();
      },
      openRoom2Lab() {
        self.openRoom2Lab();
      },
      closeRoom2Lab() {
        self.closeRoom2Lab();
      },
      openDermalGame() {
        self.openDermalGame();
      },
      closeDermalGame() {
        self.closeDermalGame();
      },
      completeDermalGame() {
        if (!self.dermalGameOpen) self.openDermalGame();
        self.dermalGame.forceVictoryForTest();
      },
      openRoom3Lab() {
        self.openRoom3Lab();
      },
      closeRoom3Lab() {
        self.closeRoom3Lab();
      },
      completeRoom3Lab() {
        if (!self.room3LabOpen) self.openRoom3StationA();
        self.room3Lab.completeAllForTest();
      },
      openRoom3StationA() {
        self.openRoom3StationA();
      },
      closeRoom3StationA() {
        self.closeRoom3StationA();
      },
      completeRoom3StationA() {
        if (!self.room3StationAOpen) {
          self.closeRoom3Lab();
          self.openRoom3StationA();
        }
        self.room3Lab.completeStationAForTest();
      },
      openRoom3StationB() {
        self.openRoom3StationB();
      },
      closeRoom3StationB() {
        self.closeRoom3StationB();
      },
      completeRoom3StationB() {
        if (!self.room3StationBOpen) {
          self.closeRoom3Lab();
          self.openRoom3StationB();
        }
        self.room3Lab.completeStationBForTest();
      },
      openRoom4Bedroom() {
        self.openRoom4Bedroom();
      },
      closeRoom4Bedroom() {
        self.closeRoom4Bedroom();
      },
      completeRoom4Bedroom() {
        if (!self.room4BedroomOpen) self.openRoom4Bedroom();
        self.room4Bedroom.completeAllForTest();
      },
      openRoom5Lab() {
        self.openRoom5Lab();
      },
      closeRoom5Lab() {
        self.closeRoom5Lab();
      },
      completeRoom5Lab() {
        if (!self.room5LabOpen) self.openRoom5Lab();
        self.room5Lab.completeAllForTest();
      },
      openRoom6StationA() {
        self.openRoom6StationA();
      },
      closeRoom6StationA() {
        self.closeRoom6StationA();
      },
      completeRoom6StationA() {
        if (!self.room6StationAOpen) self.openRoom6StationA();
        self.room6StationA.completeAllForTest();
      },
      openRoom6StationB() {
        self.openRoom6StationB();
      },
      closeRoom6StationB() {
        self.closeRoom6StationB();
      },
      completeRoom6StationB() {
        if (!self.room6StationBOpen) self.openRoom6StationB();
        self.room6StationB.completeAllForTest();
      },
      openLockbox() {
        self.openLockbox();
      },
      submitMasterCode(code: string) {
        return self.submitMasterCode(code);
      },
      returnToTreehouse() {
        self.returnToTreehouse();
      },
      setCollectedLettersForTest(letters: string[]) {
        self.collectedLetters = letters.slice(0, 6).map((l) => l.trim().toUpperCase()).filter(Boolean);
        self.syncHudNow();
      },
      moveToNearestObjective() {
        if (self.area === 'treehouse') {
          self.playerPos.set(COVE2_ORIGIN.x + 1.2, 1.42 + 1.65, COVE2_ORIGIN.z + 13.8);
          self.yaw = Math.PI - 0.35;
          self.findNearestInteractable();
          return 'lockbox';
        }
        const phase = self.getPhase();
        if (phase === 3) {
          self.playerPos.set(BALLOON_PAD.x - 2, BALLOON_PAD.y + 1.65, BALLOON_PAD.z + 2);
          self.yaw = -0.6;
          self.findNearestInteractable();
          return 'balloon';
        }
        const wanted = phase === 1 ? 'mycoral' : 'spore';
        const target = self.entities.specimens.find(
          (s) => !s.collected && s.def.kind === wanted && (!s.def.requiresRain || self.rainActive)
        );
        if (!target) return null;
        const y = getTerrainHeight(target.x, target.z);
        self.playerPos.set(target.x, target.def.kind === 'mycoral' ? Math.min(-0.4, y + 1.0) : y + 1.65, target.z - 2.0);
        self.yaw = Math.PI;
        self.findNearestInteractable();
        return target.uid;
      },
      inspectNearest() {
        self.findNearestInteractable();
        self.handleInteract();
        return self.inspectingSpec !== null || self.keypadOpen;
      },
      answerInspection(answer: string) {
        return self.answerInspection(answer);
      },
    };
    window.game = handle;
  }
}
