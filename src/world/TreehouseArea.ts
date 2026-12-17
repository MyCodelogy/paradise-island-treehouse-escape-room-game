import * as THREE from 'three';
import { COVE2_ORIGIN, getTerrainHeight } from './Terrain';
import { buildGiantRainTree } from './GiantRainTree';

export interface DeckSurface {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  y: number;
  roomName?: string;
}

export interface RampSurface {
  x0: number;
  z0: number;
  y0: number;
  x1: number;
  z1: number;
  y1: number;
  halfWidth: number;
  sag: number;
  label?: string;
  curvePoints?: Array<{ x: number; y: number; z: number }>;
}

export interface ColliderBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  minY: number;
  maxY: number;
}

export interface RoomInfo {
  id: number;
  name: string;
  level: number;
  centerX: number;
  centerZ: number;
  floorY: number;
  deckW: number;
  deckD: number;
}

// Local coordinates within the Phase 2 coastal treehouse cove
const LANDED_BALLOON_LOCAL = { x: -19.8, z: 2.2 };
const LOCKBOX_LOCAL = { x: 2.35, y: 1.42, z: 15.6 };
const BOAT_MOOR_LOCAL = { x: 5.1, y: 0.04, z: 16.0 };
// Room 1 (centerX=-5.2, centerZ=-1.2, X:[-9.8, -0.6], Z:[-4.8, 2.4], floorY=2.8)
// South-East deck corner facing North-West into Room 1 (matches annotated placement)
const ROOM1_CONSOLE_LOCAL = { x: -2.05, y: 2.8, z: 1.52 };
// South-West deck corner between the two SW railing posts (matches red-annotated Beach Feast spot)
const ROOM1_FEAST_TABLE_LOCAL = { x: -8.30, y: 2.8, z: 1.48 };
// Open back-center/mid-deck area along the North side (purely atmospheric Beach Escape Lounge)
const ROOM1_LOUNGE_LOCAL = { x: -5.2, y: 2.8, z: -2.92 };
const LAB2_BENCH_LOCAL = { x: -11.72, y: 5.8, z: -9.6 };
const DERMAL_CONSOLE_LOCAL = { x: -15.32, y: 5.8 + 0.78 + 0.073, z: -9.65 };
// Room 3 (centerX=8.2, centerZ=-1.0, cabin X:[5.8, 10.6], Z:[-2.8, 0.8], floorY=4.2)
// Against solid East wall facing -X into Room 3 (keeps S, W, N doorways clear)
const ROOM3_BENCH_LOCAL = { x: 9.95, y: 4.2, z: -1.0 };
// Room 4 (centerX=0.6, centerZ=-20.8, cabin X:[-1.7, 2.9], Z:[-22.6, -19.0], floorY=6.8)
// Crossword Desk in NE interior corner (visible before solving); Cozy Breezy Bedroom spawns under North window on solve
const ROOM4_DESK_LOCAL = { x: 1.92, y: 6.8, z: -21.96 };
const ROOM4_BEDROOM_LOCAL = { x: 0.22, y: 6.8, z: -21.48 };
const ROOM5_WORKBENCH_LOCAL = { x: -6.2, y: 9.6, z: -11.82 };
// Room 5 decorative coastal rattan/wicker seating nook in the open SE deck space beside the workbench
const ROOM5_SEATING_LOCAL = { x: -4.10, y: 9.6, z: -12.60 };
// Room 5 decorative coastal hanging porch-swing daybed in the open SW/right deck area beside the workbench
const ROOM5_SWING_LOCAL = { x: -8.42, y: 9.6, z: -12.30 };
// Room 6 (centerX=8.4, centerZ=-13.8, X:[5.2, 11.6], Z:[-16.9, -10.7], floorY=9.6)
// Station A on East/left main bench (facing -X into Room 6); Station B on opposite West bench (facing +X into Room 6)
const ROOM6_STATION_A_LOCAL = { x: 10.74, y: 9.6, z: -13.95 };
const ROOM6_STATION_B_LOCAL = { x: 6.02, y: 9.6, z: -12.45 };

// Exported world-space coordinates anchored on the main island at COVE2_ORIGIN
export const PHASE2_SPAWN = { x: COVE2_ORIGIN.x - 5.2, z: COVE2_ORIGIN.z + 7.4, yaw: 0.0 };
export const LANDED_BALLOON_POS = {
  x: COVE2_ORIGIN.x + LANDED_BALLOON_LOCAL.x,
  z: COVE2_ORIGIN.z + LANDED_BALLOON_LOCAL.z,
};
export const LOCKBOX_POS = {
  x: COVE2_ORIGIN.x + LOCKBOX_LOCAL.x,
  y: LOCKBOX_LOCAL.y,
  z: COVE2_ORIGIN.z + LOCKBOX_LOCAL.z,
};
export const BOAT_MOOR_POS = {
  x: COVE2_ORIGIN.x + BOAT_MOOR_LOCAL.x,
  y: BOAT_MOOR_LOCAL.y,
  z: COVE2_ORIGIN.z + BOAT_MOOR_LOCAL.z,
};
export const ROOM1_CONSOLE_POS = {
  x: COVE2_ORIGIN.x + ROOM1_CONSOLE_LOCAL.x,
  y: ROOM1_CONSOLE_LOCAL.y,
  z: COVE2_ORIGIN.z + ROOM1_CONSOLE_LOCAL.z,
};
export const ROOM1_FEAST_TABLE_POS = {
  x: COVE2_ORIGIN.x + ROOM1_FEAST_TABLE_LOCAL.x,
  y: ROOM1_FEAST_TABLE_LOCAL.y,
  z: COVE2_ORIGIN.z + ROOM1_FEAST_TABLE_LOCAL.z,
};
export const LAB2_BENCH_POS = {
  x: COVE2_ORIGIN.x + LAB2_BENCH_LOCAL.x,
  y: LAB2_BENCH_LOCAL.y,
  z: COVE2_ORIGIN.z + LAB2_BENCH_LOCAL.z,
};
export const DERMAL_CONSOLE_POS = {
  x: COVE2_ORIGIN.x + DERMAL_CONSOLE_LOCAL.x,
  y: DERMAL_CONSOLE_LOCAL.y,
  z: COVE2_ORIGIN.z + DERMAL_CONSOLE_LOCAL.z,
};
export const ROOM3_BENCH_POS = {
  x: COVE2_ORIGIN.x + ROOM3_BENCH_LOCAL.x,
  y: ROOM3_BENCH_LOCAL.y,
  z: COVE2_ORIGIN.z + ROOM3_BENCH_LOCAL.z,
};
export const ROOM4_DESK_POS = {
  x: COVE2_ORIGIN.x + ROOM4_DESK_LOCAL.x,
  y: ROOM4_DESK_LOCAL.y,
  z: COVE2_ORIGIN.z + ROOM4_DESK_LOCAL.z,
};
export const ROOM5_WORKBENCH_POS = {
  x: COVE2_ORIGIN.x + ROOM5_WORKBENCH_LOCAL.x,
  y: ROOM5_WORKBENCH_LOCAL.y,
  z: COVE2_ORIGIN.z + ROOM5_WORKBENCH_LOCAL.z,
};
export const ROOM6_STATION_A_POS = {
  x: COVE2_ORIGIN.x + ROOM6_STATION_A_LOCAL.x,
  y: ROOM6_STATION_A_LOCAL.y,
  z: COVE2_ORIGIN.z + ROOM6_STATION_A_LOCAL.z,
};
export const ROOM6_STATION_B_POS = {
  x: COVE2_ORIGIN.x + ROOM6_STATION_B_LOCAL.x,
  y: ROOM6_STATION_B_LOCAL.y,
  z: COVE2_ORIGIN.z + ROOM6_STATION_B_LOCAL.z,
};

const TREEHOUSE_ROOMS_LOCAL: RoomInfo[] = [
  { id: 1, name: 'Room 1: Contaminant Fungi Lab', level: 1, centerX: -5.2, centerZ: -1.2, floorY: 2.8, deckW: 9.2, deckD: 7.2 },
  { id: 2, name: 'Room 2: Bamboo Study', level: 2, centerX: -13.4, centerZ: -9.6, floorY: 5.8, deckW: 7.6, deckD: 6.4 },
  { id: 3, name: 'Room 3: Lagoon Veranda', level: 2, centerX: 8.2, centerZ: -1.0, floorY: 4.2, deckW: 8.0, deckD: 6.6 },
  { id: 4, name: 'Room 4: Banyan Heart', level: 2, centerX: 0.6, centerZ: -20.8, floorY: 6.8, deckW: 7.8, deckD: 6.6 },
  { id: 5, name: 'Room 5: Canopy Lookout', level: 3, centerX: -6.2, centerZ: -14.0, floorY: 9.6, deckW: 6.4, deckD: 6.2 },
  { id: 6, name: 'Room 6: Cliffside Gazebo', level: 3, centerX: 8.4, centerZ: -13.8, floorY: 9.6, deckW: 6.4, deckD: 6.2 },
];

export const TREEHOUSE_ROOMS: RoomInfo[] = TREEHOUSE_ROOMS_LOCAL.map((r) => ({
  ...r,
  centerX: r.centerX + COVE2_ORIGIN.x,
  centerZ: r.centerZ + COVE2_ORIGIN.z,
}));

export function getPhase2TerrainHeight(worldX: number, worldZ: number): number {
  return getTerrainHeight(worldX, worldZ);
}

function getLocalTerrainHeight(lx: number, lz: number): number {
  return getTerrainHeight(COVE2_ORIGIN.x + lx, COVE2_ORIGIN.z + lz);
}

function loadRepeatTex(loader: THREE.TextureLoader, path: string, rx: number, ry: number, isColor: boolean): THREE.Texture {
  const tex = loader.load(path);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSignTexture(title: string, subtitle?: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = subtitle ? 200 : 160;
  const ctx = canvas.getContext('2d')!;

  // Warm dark teak wooden plank backing
  ctx.fillStyle = '#3b2414';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle horizontal wood grain streaks
  ctx.fillStyle = 'rgba(255, 215, 160, 0.06)';
  for (let y = 12; y < canvas.height; y += 20) {
    ctx.fillRect(0, y, canvas.width, 4);
  }

  // Crisp gold/sand border inset cleanly from the plaque edge
  const borderInset = 10;
  ctx.strokeStyle = '#e5b869';
  ctx.lineWidth = 8;
  ctx.strokeRect(borderInset, borderInset, canvas.width - borderInset * 2, canvas.height - borderInset * 2);

  // Generous horizontal padding inside the border so text has comfortable breathing room
  const padX = 64;
  const maxTextW = canvas.width - padX * 2;

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff6e3';

  let titleSize = 36;
  ctx.font = `bold ${titleSize}px "Varela Round", Arial, sans-serif`;
  while (titleSize > 20 && ctx.measureText(title).width > maxTextW) {
    titleSize -= 2;
    ctx.font = `bold ${titleSize}px "Varela Round", Arial, sans-serif`;
  }
  ctx.fillText(title, canvas.width / 2, subtitle ? 76 : canvas.height / 2);

  if (subtitle) {
    ctx.fillStyle = '#8cff2e';
    let subSize = 24;
    ctx.font = `bold ${subSize}px "Varela Round", Arial, sans-serif`;
    while (subSize > 16 && ctx.measureText(subtitle).width > maxTextW) {
      subSize -= 2;
      ctx.font = `bold ${subSize}px "Varela Round", Arial, sans-serif`;
    }
    ctx.fillText(subtitle, canvas.width / 2, 134);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export class TreehouseArea {
  public readonly group = new THREE.Group();
  public readonly decks: DeckSurface[] = [];
  public readonly ramps: RampSurface[] = [];
  public readonly colliders: ColliderBox[] = [];

  public boatGroup = new THREE.Group();
  public lockboxGroup = new THREE.Group();
  public chainMesh!: THREE.Mesh;
  public landedBalloonGroup = new THREE.Group();
  public readonly room1ConsoleGroup = new THREE.Group();
  public readonly room1ConsoleMeshes: THREE.Object3D[] = [];
  public readonly room1ConsoleWorldPos = new THREE.Vector3(
    COVE2_ORIGIN.x + ROOM1_CONSOLE_LOCAL.x,
    ROOM1_CONSOLE_LOCAL.y + 1.05,
    COVE2_ORIGIN.z + ROOM1_CONSOLE_LOCAL.z
  );
  public readonly room4DeskGroup = new THREE.Group();
  public readonly room4DeskMeshes: THREE.Object3D[] = [];
  public readonly room4DeskWorldPos = new THREE.Vector3(
    COVE2_ORIGIN.x + ROOM4_DESK_LOCAL.x,
    ROOM4_DESK_LOCAL.y + 0.85,
    COVE2_ORIGIN.z + ROOM4_DESK_LOCAL.z
  );
  public readonly room4BedroomGroup = new THREE.Group();
  private room4BedroomLight: THREE.PointLight | null = null;
  private room4CurtainPivots: Array<{
    pivot: THREE.Group;
    phase: number;
    baseRotZ: number;
    swayBaseX: number;
    swayAmpX: number;
    swayAmpZ: number;
  }> = [];
  private room4BedroomUnlocked = false;
  public readonly room1FeastTableGroup = new THREE.Group();
  public readonly room1MookataFeastGroup = new THREE.Group();
  public readonly room1FeastTableMeshes: THREE.Object3D[] = [];
  public readonly room1FeastTableWorldPos = new THREE.Vector3(
    COVE2_ORIGIN.x + ROOM1_FEAST_TABLE_LOCAL.x,
    ROOM1_FEAST_TABLE_LOCAL.y + 0.85,
    COVE2_ORIGIN.z + ROOM1_FEAST_TABLE_LOCAL.z
  );
  private mookataEmberLight: THREE.PointLight | null = null;
  private mookataSteamWisps: Array<{ mesh: THREE.Mesh; phase: number; ox: number; oz: number }> = [];
  private room1FeastUnlocked = false;
  public readonly lab2BenchGroup = new THREE.Group();
  public readonly lab2MicroscopeMeshes: THREE.Object3D[] = [];
  public readonly lab2MicroscopeWorldPos = new THREE.Vector3(
    COVE2_ORIGIN.x + LAB2_BENCH_LOCAL.x - 0.04,
    LAB2_BENCH_LOCAL.y + 1.12,
    COVE2_ORIGIN.z + LAB2_BENCH_LOCAL.z - 0.02
  );
  public readonly dermalConsoleGroup = new THREE.Group();
  public readonly dermalConsoleMeshes: THREE.Object3D[] = [];
  public readonly dermalConsoleWorldPos = new THREE.Vector3(
    COVE2_ORIGIN.x + DERMAL_CONSOLE_LOCAL.x,
    DERMAL_CONSOLE_LOCAL.y + 0.16,
    COVE2_ORIGIN.z + DERMAL_CONSOLE_LOCAL.z
  );
  public readonly room3BenchGroup = new THREE.Group();
  public readonly room3ArcadeMeshes: THREE.Object3D[] = [];
  public readonly room3ArcadeWorldPos = new THREE.Vector3(
    COVE2_ORIGIN.x + ROOM3_BENCH_LOCAL.x,
    ROOM3_BENCH_LOCAL.y + 0.9,
    COVE2_ORIGIN.z + ROOM3_BENCH_LOCAL.z + 0.45
  );
  public readonly room3LabBenchMeshes: THREE.Object3D[] = [];
  public readonly room3LabBenchWorldPos = new THREE.Vector3(
    COVE2_ORIGIN.x + ROOM3_BENCH_LOCAL.x,
    ROOM3_BENCH_LOCAL.y + 0.72,
    COVE2_ORIGIN.z + ROOM3_BENCH_LOCAL.z - 0.46
  );
  public readonly room5WorkbenchGroup = new THREE.Group();
  public readonly room5WorkbenchMeshes: THREE.Object3D[] = [];
  public readonly room5WorkbenchWorldPos = new THREE.Vector3(
    COVE2_ORIGIN.x + ROOM5_WORKBENCH_LOCAL.x,
    ROOM5_WORKBENCH_LOCAL.y + 1.15,
    COVE2_ORIGIN.z + ROOM5_WORKBENCH_LOCAL.z
  );
  private room5SwingBody: THREE.Group | null = null;
  private readonly room5SwingBasePos = new THREE.Vector3();
  private readonly room5SwingRopes: Array<{ pivot: THREE.Group; ropeLen: number }> = [];
  public readonly room6StationAGroup = new THREE.Group();
  public readonly room6StationAMeshes: THREE.Object3D[] = [];
  public readonly room6StationAWorldPos = new THREE.Vector3(
    COVE2_ORIGIN.x + ROOM6_STATION_A_LOCAL.x,
    ROOM6_STATION_A_LOCAL.y + 1.15,
    COVE2_ORIGIN.z + ROOM6_STATION_A_LOCAL.z
  );
  public readonly room6StationBGroup = new THREE.Group();
  public readonly room6StationBMeshes: THREE.Object3D[] = [];
  public readonly room6StationBWorldPos = new THREE.Vector3(
    COVE2_ORIGIN.x + ROOM6_STATION_B_LOCAL.x,
    ROOM6_STATION_B_LOCAL.y + 1.12,
    COVE2_ORIGIN.z + ROOM6_STATION_B_LOCAL.z
  );

  private woodMat!: THREE.MeshStandardMaterial;
  private darkWoodMat!: THREE.MeshStandardMaterial;
  private bambooMat!: THREE.MeshStandardMaterial;
  private thatchMat!: THREE.MeshStandardMaterial;
  private ropeMat!: THREE.MeshStandardMaterial;
  private lanternMat!: THREE.MeshStandardMaterial;
  private lockboxGlowLight!: THREE.PointLight;
  private modelsAttached = false;

  constructor(scene: THREE.Scene) {
    const loader = new THREE.TextureLoader();

    const woodTex = loadRepeatTex(loader, 'assets/textures/wood_planks.png', 2, 2, true);
    const bambooTex = loadRepeatTex(loader, 'assets/textures/bamboo_wall.png', 2, 1, true);
    const thatchTex = loadRepeatTex(loader, 'assets/textures/thatch_roof.png', 3, 2, true);

    this.woodMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.78, metalness: 0.02 });
    this.darkWoodMat = new THREE.MeshStandardMaterial({ color: '#5c3a21', roughness: 0.84, metalness: 0.02 });
    this.bambooMat = new THREE.MeshStandardMaterial({ map: bambooTex, roughness: 0.74, metalness: 0.02 });
    this.thatchMat = new THREE.MeshStandardMaterial({
      map: thatchTex,
      emissive: '#2c1e0f',
      emissiveIntensity: 0.32,
      roughness: 0.92,
      metalness: 0.0,
      side: THREE.DoubleSide,
    });
    this.ropeMat = new THREE.MeshStandardMaterial({ color: '#c4a46c', roughness: 0.92 });
    this.lanternMat = new THREE.MeshStandardMaterial({
      color: '#fff2b2',
      emissive: '#ffbe3b',
      emissiveIntensity: 1.4,
      roughness: 0.2,
    });

    buildGiantRainTree(this.group, this.colliders);
    this.buildSixRoomTreehouse();
    this.addRoom2FungalPoster(loader);
    this.buildPierAndDock();

    // Warm tropical lantern fill lights inside Room 1 Pavilion & cabins 2, 3, 4, 5
    const porchLight = new THREE.PointLight(0xffd28a, 3.2, 16, 1.5);
    porchLight.position.set(-5.2, 5.1, -1.2);
    this.group.add(porchLight);

    for (const idx of [1, 2, 3, 4]) {
      const rm = TREEHOUSE_ROOMS_LOCAL[idx];
      const cabinLight = new THREE.PointLight(0xffd699, 2.4, 11, 1.6);
      cabinLight.position.set(rm.centerX, rm.floorY + 2.5, rm.centerZ);
      this.group.add(cabinLight);
    }

    // Permanently mounted on the main island sandy cove at COVE2_ORIGIN
    this.group.position.set(COVE2_ORIGIN.x, 0, COVE2_ORIGIN.z);
    this.group.visible = true;
    scene.add(this.group);
  }

  public setLandedBalloonVisible(visible: boolean): void {
    this.landedBalloonGroup.visible = visible;
  }

  public setRoom1FeastUnlocked(unlocked: boolean): void {
    this.room1FeastUnlocked = unlocked;
    this.room1MookataFeastGroup.visible = unlocked;
    if (this.mookataEmberLight) {
      this.mookataEmberLight.intensity = unlocked ? 0.95 : 0.0;
    }
  }

  public setRoom4BedroomUnlocked(unlocked: boolean): void {
    this.room4BedroomUnlocked = unlocked;
    this.room4BedroomGroup.visible = unlocked;
    if (this.room4BedroomLight) {
      this.room4BedroomLight.intensity = unlocked ? 1.15 : 0.0;
    }
  }

  public getBoatWorldPosition(out = new THREE.Vector3()): THREE.Vector3 {
    return out.set(
      COVE2_ORIGIN.x + this.boatGroup.position.x,
      this.boatGroup.position.y,
      COVE2_ORIGIN.z + this.boatGroup.position.z
    );
  }

  public attachLoadedModels(cloneTemplate: (path: string) => THREE.Group): void {
    if (this.modelsAttached) return;
    this.modelsAttached = true;

    // 1. Landed Purple Mushroom Balloon on the western sandy cove (shown once Phase 2 storm lands)
    const balloon = cloneTemplate('assets/models/mushroom_balloon.glb');
    const bBox = new THREE.Box3().setFromObject(balloon);
    if (!bBox.isEmpty()) balloon.position.y -= bBox.min.y;
    this.landedBalloonGroup.add(balloon);
    const by = getLocalTerrainHeight(LANDED_BALLOON_LOCAL.x, LANDED_BALLOON_LOCAL.z);
    this.landedBalloonGroup.position.set(LANDED_BALLOON_LOCAL.x, by - 0.08, LANDED_BALLOON_LOCAL.z);
    this.landedBalloonGroup.rotation.set(0.14, 0.5, -0.18); // Slightly tilted after storm landing
    this.landedBalloonGroup.visible = false;
    this.group.add(this.landedBalloonGroup);

    // 2. Purple Wooden Escape Boat with Lime-Green Spots moored at the pier
    const boat = cloneTemplate('assets/models/escape_boat.glb');
    const boatBox = new THREE.Box3().setFromObject(boat);
    if (!boatBox.isEmpty()) boat.position.y -= boatBox.min.y;
    boat.scale.setScalar(1.08);
    this.boatGroup.add(boat);
    this.boatGroup.position.set(BOAT_MOOR_LOCAL.x, BOAT_MOOR_LOCAL.y, BOAT_MOOR_LOCAL.z);
    this.boatGroup.rotation.y = Math.PI * 0.06; // Bow pointing out toward open turquoise sea (+Z)
    this.group.add(this.boatGroup);

    // 3. Locked Chain Box on the pier beside the moored boat
    const lockbox = cloneTemplate('assets/models/chain_lockbox.glb');
    const lbBox = new THREE.Box3().setFromObject(lockbox);
    if (!lbBox.isEmpty()) lockbox.position.y -= lbBox.min.y;
    lockbox.rotation.y = Math.PI; // Keypad facing player walking down pier
    this.lockboxGroup.add(lockbox);
    this.lockboxGroup.position.set(LOCKBOX_LOCAL.x, LOCKBOX_LOCAL.y, LOCKBOX_LOCAL.z);
    this.group.add(this.lockboxGroup);

    this.lockboxGlowLight = new THREE.PointLight(0xff4d5e, 0.85, 6, 1.8);
    this.lockboxGlowLight.position.set(LOCKBOX_LOCAL.x, LOCKBOX_LOCAL.y + 1.5, LOCKBOX_LOCAL.z - 0.35);
    this.group.add(this.lockboxGlowLight);

    // 4. Coastal palms, rainforest trees, and ferns framing the cove
    const palms: Array<[number, number, number, boolean]> = [
      [-21.5, 4.5, 1.08, true],
      [-20.2, -5.8, 1.08, true],
      [-19.2, -18.5, 1.15, false],
      [18.5, 3.5, 1.10, true],
      [22.5, -3.0, 1.14, false],
      [21.0, -14.0, 1.06, true],
      [24.5, 6.0, 1.02, true],
    ];
    for (const [px, pz, sc, lean] of palms) {
      const p = cloneTemplate(lean ? 'assets/models/palm_tree_lean.glb' : 'assets/models/palm_tree.glb');
      p.scale.setScalar(sc);
      p.rotation.y = Math.atan2(-(16 - pz), 0 - px);
      p.position.set(px, getLocalTerrainHeight(px, pz) - 0.16, pz);
      this.group.add(p);
    }

    const jungleTrees: Array<[number, number, number, boolean]> = [
      [-16, -30, 1.18, false],
      [0, -31, 1.25, true],
      [14, -29, 1.2, false],
      [23, -22, 1.15, true],
      [25, -12, 1.12, false],
    ];
    for (const [tx, tz, sc, tall] of jungleTrees) {
      const t = cloneTemplate(tall ? 'assets/models/rainforest_tree_b.glb' : 'assets/models/rainforest_tree_a.glb');
      t.scale.setScalar(sc);
      t.rotation.y = (tx * 0.7 + tz * 0.3) % (Math.PI * 2);
      t.position.set(tx, getLocalTerrainHeight(tx, tz) - 0.22, tz);
      this.group.add(t);
    }

    const ferns: Array<[number, number, number]> = [
      [-12.5, 1.2, 1.2],
      [-11.0, -4.5, 1.3],
      [14.5, 1.5, 1.25],
      [15.5, -5.5, 1.3],
      [-2.0, -7.2, 1.2],
      [4.0, -8.0, 1.15],
      [-18.6, -9.2, 1.35],
    ];
    for (const [fx, fz, sc] of ferns) {
      const f = cloneTemplate('assets/models/tropical_fern.glb');
      f.scale.setScalar(sc);
      f.rotation.y = fx * 0.9;
      f.position.set(fx, getLocalTerrainHeight(fx, fz) - 0.06, fz);
      this.group.add(f);
    }

    // 5. Room 2: Bamboo Study Interior Furnishings (Microscope Lab Workbench, Side Console, Potted Ferns, Trash Can & Lab Chair)
    const r2 = TREEHOUSE_ROOMS_LOCAL[1];
    const benchX = LAB2_BENCH_LOCAL.x;
    const benchY = LAB2_BENCH_LOCAL.y;
    const benchZ = LAB2_BENCH_LOCAL.z;

    const workbench = cloneTemplate('assets/models/lab2_workbench.glb');
    const wbBox = new THREE.Box3().setFromObject(workbench);
    if (!wbBox.isEmpty()) workbench.position.y -= wbBox.min.y;
    this.lab2BenchGroup.add(workbench);
    this.lab2BenchGroup.position.set(benchX, benchY, benchZ);
    this.group.add(this.lab2BenchGroup);

    // Collect strictly the 3D microscope meshes for microscope-only click/tap raycasting
    this.lab2MicroscopeMeshes.length = 0;
    workbench.traverse((child) => {
      if (
        (child as THREE.Mesh).isMesh &&
        (child.name.startsWith('Microscope_') || child.parent?.name.startsWith('Microscope_'))
      ) {
        this.lab2MicroscopeMeshes.push(child);
      }
    });
    // Tight invisible click/tap volume wrapping ONLY the 3D microscope silhouette (covers C-arm & stage gap cleanly)
    const scopeHitbox = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.56, 0.28),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
    );
    scopeHitbox.name = 'Microscope_Hitbox';
    scopeHitbox.position.set(-0.04, 1.15, -0.02);
    this.lab2BenchGroup.add(scopeHitbox);
    this.lab2MicroscopeMeshes.push(scopeHitbox);

    this.group.updateMatrixWorld(true);
    const scopeBox = new THREE.Box3().setFromObject(scopeHitbox);
    if (!scopeBox.isEmpty()) {
      scopeBox.getCenter(this.lab2MicroscopeWorldPos);
    }

    // Soft, warm task lamp light positioned below the coral shade so it gently lights the bench without blowing out the shade or microscope
    const taskLampLight = new THREE.PointLight(0xffd296, 0.28, 3.0, 1.6);
    taskLampLight.position.set(benchX - 0.08, benchY + 1.15, benchZ + 0.34);
    this.group.add(taskLampLight);

    // Subtle soft mint-aqua condenser glow accent on the microscope stage
    const scopeAccentLight = new THREE.PointLight(0x6af0dc, 0.16, 2.0, 2.0);
    scopeAccentLight.position.set(benchX - 0.22, benchY + 1.10, benchZ);
    this.group.add(scopeAccentLight);

    // Clean 3D pedal lab trash can on the floor to the right of the workbench near the South-East corner
    const trashCan = cloneTemplate('assets/models/room2_trash_can.glb');
    const tcBox = new THREE.Box3().setFromObject(trashCan);
    if (!tcBox.isEmpty()) trashCan.position.y -= tcBox.min.y;
    trashCan.position.set(-11.54, r2.floorY, -8.24);
    trashCan.rotation.y = 0.25;
    this.group.add(trashCan);

    // 3D seafoam-blue rolling lab chair on the floor in front of the workbench & microscope
    const labChair = cloneTemplate('assets/models/room2_lab_chair.glb');
    const lcBox = new THREE.Box3().setFromObject(labChair);
    if (!lcBox.isEmpty()) labChair.position.y -= lcBox.min.y;
    labChair.position.set(-12.66, r2.floorY, -9.58);
    labChair.rotation.y = -0.22;
    this.group.add(labChair);

    // Slim coastal bamboo-and-teak side console with specimen jars & reference books against the West wall
    const sideConsole = cloneTemplate('assets/models/room2_side_console.glb');
    const scBox = new THREE.Box3().setFromObject(sideConsole);
    if (!scBox.isEmpty()) sideConsole.position.y -= scBox.min.y;
    sideConsole.position.set(-15.32, r2.floorY, r2.centerZ);
    this.group.add(sideConsole);

    // Compact retro 16-bit Dermal Field Console / Skin-Layer Scanner perched atop the West-wall side table
    const dermalConsole = cloneTemplate('assets/models/dermal_field_console.glb');
    const dcBox = new THREE.Box3().setFromObject(dermalConsole);
    if (!dcBox.isEmpty()) dermalConsole.position.y -= dcBox.min.y;
    this.dermalConsoleGroup.add(dermalConsole);
    this.dermalConsoleGroup.position.set(
      DERMAL_CONSOLE_LOCAL.x,
      DERMAL_CONSOLE_LOCAL.y,
      DERMAL_CONSOLE_LOCAL.z
    );
    this.group.add(this.dermalConsoleGroup);

    // Collect strictly the 3D Dermal Field Console meshes for console-only click/tap raycasting
    this.dermalConsoleMeshes.length = 0;
    dermalConsole.traverse((child) => {
      if (
        (child as THREE.Mesh).isMesh &&
        (child.name.startsWith('DermalConsole_') || child.parent?.name.startsWith('DermalConsole_'))
      ) {
        this.dermalConsoleMeshes.push(child);
      }
    });
    const consoleHitbox = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.36, 0.40),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
    );
    consoleHitbox.name = 'DermalConsole_Hitbox';
    consoleHitbox.position.set(0.0, 0.17, 0.0);
    this.dermalConsoleGroup.add(consoleHitbox);
    this.dermalConsoleMeshes.push(consoleHitbox);

    this.group.updateMatrixWorld(true);
    const consoleWorldBox = new THREE.Box3().setFromObject(consoleHitbox);
    if (!consoleWorldBox.isEmpty()) {
      consoleWorldBox.getCenter(this.dermalConsoleWorldPos);
    }

    // Subtle soft cyan 16-bit CRT screen glow illuminating the console top
    const consoleGlowLight = new THREE.PointLight(0x38e8ff, 0.24, 2.2, 2.0);
    consoleGlowLight.position.set(
      DERMAL_CONSOLE_LOCAL.x + 0.18,
      DERMAL_CONSOLE_LOCAL.y + 0.22,
      DERMAL_CONSOLE_LOCAL.z
    );
    this.group.add(consoleGlowLight);

    // Potted tropical ferns tucked neatly into the SW and NE interior corners (clear of both S & N doorways)
    const fernSW = cloneTemplate('assets/models/room2_potted_fern.glb');
    const fswBox = new THREE.Box3().setFromObject(fernSW);
    if (!fswBox.isEmpty()) fernSW.position.y -= fswBox.min.y;
    fernSW.scale.setScalar(0.92);
    fernSW.rotation.y = 0.6;
    fernSW.position.set(-15.18, r2.floorY, -8.28);
    this.group.add(fernSW);

    const fernNE = cloneTemplate('assets/models/room2_potted_fern.glb');
    const fneBox = new THREE.Box3().setFromObject(fernNE);
    if (!fneBox.isEmpty()) fernNE.position.y -= fneBox.min.y;
    fernNE.scale.setScalar(0.78);
    fernNE.rotation.y = 2.4;
    fernNE.position.set(-11.62, r2.floorY, -10.94);
    this.group.add(fernNE);

    // ── ROOM 3: 8-Bit Subcutaneous Mycoses Lab Bench (East solid wall, facing -X into Room 3) ──
    const r3Bench = cloneTemplate('assets/models/room3_subcutaneous_bench.glb');
    const r3Box = new THREE.Box3().setFromObject(r3Bench);
    if (!r3Box.isEmpty()) r3Bench.position.y -= r3Box.min.y;
    this.room3BenchGroup.add(r3Bench);
    this.room3BenchGroup.position.set(
      ROOM3_BENCH_LOCAL.x,
      ROOM3_BENCH_LOCAL.y,
      ROOM3_BENCH_LOCAL.z
    );
    // Front of GLB faces -Z in Three.js; +PI/2 rotates -Z to -X (facing into Room 3 center)
    this.room3BenchGroup.rotation.y = Math.PI / 2;
    this.group.add(this.room3BenchGroup);

    // Split Room 3 GLB into TWO separate clickable 3D props:
    // - Station A (right side, local x ~ -0.44): 8-Bit Arcade Cabinet (R3Console_*)
    // - Station B (left side, local x ~ +0.44): Microscope & Lab Bench (R3Bench_* / R3Scope_*)
    this.room3ArcadeMeshes.length = 0;
    this.room3LabBenchMeshes.length = 0;
    r3Bench.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        if (child.name.startsWith('R3Console_') || child.parent?.name.startsWith('R3Console_')) {
          this.room3ArcadeMeshes.push(child);
        } else {
          this.room3LabBenchMeshes.push(child);
        }
      }
    });

    const r3ArcadeHitbox = new THREE.Mesh(
      new THREE.BoxGeometry(0.84, 1.78, 0.74),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
    );
    r3ArcadeHitbox.name = 'Room3Arcade_Hitbox';
    r3ArcadeHitbox.position.set(-0.45, 0.9, -0.02);
    this.room3BenchGroup.add(r3ArcadeHitbox);
    this.room3ArcadeMeshes.push(r3ArcadeHitbox);

    const r3LabBenchHitbox = new THREE.Mesh(
      new THREE.BoxGeometry(0.92, 1.38, 0.76),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
    );
    r3LabBenchHitbox.name = 'Room3LabBench_Hitbox';
    r3LabBenchHitbox.position.set(0.46, 0.7, 0.0);
    this.room3BenchGroup.add(r3LabBenchHitbox);
    this.room3LabBenchMeshes.push(r3LabBenchHitbox);

    this.group.updateMatrixWorld(true);
    const r3ArcadeBox = new THREE.Box3().setFromObject(r3ArcadeHitbox);
    if (!r3ArcadeBox.isEmpty()) {
      r3ArcadeBox.getCenter(this.room3ArcadeWorldPos);
    }
    const r3LabBenchBox = new THREE.Box3().setFromObject(r3LabBenchHitbox);
    if (!r3LabBenchBox.isEmpty()) {
      r3LabBenchBox.getCenter(this.room3LabBenchWorldPos);
    }

    // Solid collider around the Room 3 bench (rotated 90° so X depth ~0.46, Z span ~0.98)
    this.colliders.push({
      minX: ROOM3_BENCH_LOCAL.x - 0.46,
      maxX: ROOM3_BENCH_LOCAL.x + 0.46,
      minY: ROOM3_BENCH_LOCAL.y,
      maxY: ROOM3_BENCH_LOCAL.y + 1.95,
      minZ: ROOM3_BENCH_LOCAL.z - 0.98,
      maxZ: ROOM3_BENCH_LOCAL.z + 0.98,
    });

    // ── ROOM 5: Pastel Global Epidemiology & Dimorphism Workbench (South edge, facing North into Room 5) ──
    const r5Bench = cloneTemplate('assets/models/room5_systemic_workbench.glb');
    const r5Box = new THREE.Box3().setFromObject(r5Bench);
    if (!r5Box.isEmpty()) r5Bench.position.y -= r5Box.min.y;
    this.room5WorkbenchGroup.add(r5Bench);
    this.room5WorkbenchGroup.position.set(
      ROOM5_WORKBENCH_LOCAL.x,
      ROOM5_WORKBENCH_LOCAL.y,
      ROOM5_WORKBENCH_LOCAL.z
    );
    this.group.add(this.room5WorkbenchGroup);

    // Collect strictly the 3D Room 5 Workbench/Console meshes + bounding hitbox for click/tap raycasting
    this.room5WorkbenchMeshes.length = 0;
    r5Bench.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        this.room5WorkbenchMeshes.push(child);
      }
    });
    const r5Hitbox = new THREE.Mesh(
      new THREE.BoxGeometry(1.94, 1.86, 0.92),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
    );
    r5Hitbox.name = 'Room5Workbench_Hitbox';
    r5Hitbox.position.set(0, 0.94, 0);
    this.room5WorkbenchGroup.add(r5Hitbox);
    this.room5WorkbenchMeshes.push(r5Hitbox);

    this.group.updateMatrixWorld(true);
    const r5WorldBox = new THREE.Box3().setFromObject(r5Hitbox);
    if (!r5WorldBox.isEmpty()) {
      r5WorldBox.getCenter(this.room5WorkbenchWorldPos);
    }

    // Solid collider around the Room 5 workbench so the player walks smoothly around it
    this.colliders.push({
      minX: ROOM5_WORKBENCH_LOCAL.x - 1.02,
      maxX: ROOM5_WORKBENCH_LOCAL.x + 1.02,
      minY: ROOM5_WORKBENCH_LOCAL.y,
      maxY: ROOM5_WORKBENCH_LOCAL.y + 2.0,
      minZ: ROOM5_WORKBENCH_LOCAL.z - 0.50,
      maxZ: ROOM5_WORKBENCH_LOCAL.z + 0.50,
    });

    // Soft pastel turquoise/mint diagnostic glow illuminating the Room 5 console & globe
    const r5ConsoleGlow = new THREE.PointLight(0x64f0dc, 0.65, 3.6, 1.8);
    r5ConsoleGlow.position.set(
      ROOM5_WORKBENCH_LOCAL.x + 0.06,
      ROOM5_WORKBENCH_LOCAL.y + 1.45,
      ROOM5_WORKBENCH_LOCAL.z - 0.35
    );
    this.group.add(r5ConsoleGlow);

    // ── ROOM 5 ATMOSPHERIC SEATING: Cozy Coastal Rattan/Wicker Seating Nook (purely decorative, no modal or letter reward) ──
    const r5Seating = cloneTemplate('assets/models/room5_coastal_seating.glb');
    const r5SeatBox = new THREE.Box3().setFromObject(r5Seating);
    if (!r5SeatBox.isEmpty()) r5Seating.position.y -= r5SeatBox.min.y;
    r5Seating.position.set(
      ROOM5_SEATING_LOCAL.x,
      ROOM5_SEATING_LOCAL.y,
      ROOM5_SEATING_LOCAL.z
    );
    this.group.add(r5Seating);

    // Snug colliders for the 2 angled rattan armchairs & round woven basket table (rug & walkways remain freely walkable)
    // 1. North-East rattan armchair (local X:[-0.14,+0.62], Z:[-0.96,-0.20])
    this.colliders.push({
      minX: ROOM5_SEATING_LOCAL.x - 0.14,
      maxX: ROOM5_SEATING_LOCAL.x + 0.62,
      minY: ROOM5_SEATING_LOCAL.y,
      maxY: ROOM5_SEATING_LOCAL.y + 1.0,
      minZ: ROOM5_SEATING_LOCAL.z - 0.96,
      maxZ: ROOM5_SEATING_LOCAL.z - 0.20,
    });
    // 2. South-East rattan armchair (local X:[-0.14,+0.62], Z:[+0.20,+0.96])
    this.colliders.push({
      minX: ROOM5_SEATING_LOCAL.x - 0.14,
      maxX: ROOM5_SEATING_LOCAL.x + 0.62,
      minY: ROOM5_SEATING_LOCAL.y,
      maxY: ROOM5_SEATING_LOCAL.y + 1.0,
      minZ: ROOM5_SEATING_LOCAL.z + 0.20,
      maxZ: ROOM5_SEATING_LOCAL.z + 0.96,
    });
    // 3. Round woven basket side table (local X:[-0.52,-0.04], Z:[-0.24,+0.24])
    this.colliders.push({
      minX: ROOM5_SEATING_LOCAL.x - 0.52,
      maxX: ROOM5_SEATING_LOCAL.x - 0.04,
      minY: ROOM5_SEATING_LOCAL.y,
      maxY: ROOM5_SEATING_LOCAL.y + 0.52,
      minZ: ROOM5_SEATING_LOCAL.z - 0.24,
      maxZ: ROOM5_SEATING_LOCAL.z + 0.24,
    });

    // ── ROOM 5 DECORATIVE COASTAL HANGING SWING DAYBED (Right/West open deck area — purely decorative, no modal/reward) ──
    const r5SwingModel = cloneTemplate('assets/models/room5_swing_daybed.glb');
    const r5SwingBox = new THREE.Box3().setFromObject(r5SwingModel);
    if (!r5SwingBox.isEmpty()) r5SwingModel.position.y -= r5SwingBox.min.y;

    const swingHangClearance = 0.44; // bottom of white wood frame hovers 44cm above Room 5 deck
    const swingBodyGroup = new THREE.Group();
    swingBodyGroup.name = 'Room5_CoastalSwingDaybed';
    swingBodyGroup.add(r5SwingModel);
    this.room5SwingBasePos.set(
      ROOM5_SWING_LOCAL.x,
      ROOM5_SWING_LOCAL.y + swingHangClearance,
      ROOM5_SWING_LOCAL.z
    );
    swingBodyGroup.position.copy(this.room5SwingBasePos);
    this.group.add(swingBodyGroup);
    this.room5SwingBody = swingBodyGroup;

    // Anchor 4 thick natural manila ropes cleanly from the armrest knot collars straight up to
    // Room 5's thatched ceiling underside (flat octagonal base of the conical roof at floorY + 3.2m = 12.8m)
    const r5Room = TREEHOUSE_ROOMS_LOCAL[4];
    const r5CeilingY = r5Room.floorY + 3.2; // 12.8m exact ceiling underside

    const bronzeBracketMat = new THREE.MeshStandardMaterial({
      color: '#3f3124',
      roughness: 0.42,
      metalness: 0.65,
    });
    const swingKnotY = ROOM5_SWING_LOCAL.y + swingHangClearance + 0.62;
    this.room5SwingRopes.length = 0;

    for (const ox of [-0.355, 0.355]) {
      for (const oz of [-0.745, 0.745]) {
        const ax = ROOM5_SWING_LOCAL.x + ox;
        const az = ROOM5_SWING_LOCAL.z + oz;

        // Dark-bronze ceiling mounting bracket & eye-loop seated flush against the ceiling underside
        const plate = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.022, 0.088), bronzeBracketMat);
        plate.position.set(ax, r5CeilingY - 0.011, az);
        this.group.add(plate);

        const eyeRing = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.0065, 6, 12), bronzeBracketMat);
        eyeRing.position.set(ax, r5CeilingY - 0.036, az);
        eyeRing.rotation.y = Math.PI * 0.5;
        this.group.add(eyeRing);

        // Rope pivot anchored at the ceiling eye-loop so sway keeps both ends locked cleanly
        const pivotY = r5CeilingY - 0.036;
        const ropeLen = Math.max(0.5, pivotY - swingKnotY);
        const ropePivot = new THREE.Group();
        ropePivot.position.set(ax, pivotY, az);

        const ropeMesh = new THREE.Mesh(
          new THREE.CylinderGeometry(0.016, 0.017, ropeLen + 0.03, 8),
          this.ropeMat
        );
        ropeMesh.position.y = -ropeLen * 0.5;
        ropeMesh.castShadow = true;
        ropePivot.add(ropeMesh);

        // Top braided loop collar just under the ceiling eye-ring
        const topKnot = new THREE.Mesh(
          new THREE.CylinderGeometry(0.024, 0.022, 0.055, 8),
          this.ropeMat
        );
        topKnot.position.y = -0.035;
        ropePivot.add(topKnot);

        this.group.add(ropePivot);
        this.room5SwingRopes.push({ pivot: ropePivot, ropeLen });
      }
    }

    // Snug collider around the swing daybed footprint (leaves generous walkways to workbench, stairs & railings)
    this.colliders.push({
      minX: ROOM5_SWING_LOCAL.x - 0.46,
      maxX: ROOM5_SWING_LOCAL.x + 0.46,
      minY: ROOM5_SWING_LOCAL.y,
      maxY: ROOM5_SWING_LOCAL.y + 1.35,
      minZ: ROOM5_SWING_LOCAL.z - 0.82,
      maxZ: ROOM5_SWING_LOCAL.z + 0.82,
    });

    // ── ROOM 6: Station A — India Ink CSF Microscope Workbench (East/left main bench, facing -X into Room 6) ──
    const r6StationA = cloneTemplate('assets/models/room6_india_ink_workbench.glb');
    const r6ABox = new THREE.Box3().setFromObject(r6StationA);
    if (!r6ABox.isEmpty()) r6StationA.position.y -= r6ABox.min.y;
    this.room6StationAGroup.add(r6StationA);
    this.room6StationAGroup.position.set(
      ROOM6_STATION_A_LOCAL.x,
      ROOM6_STATION_A_LOCAL.y,
      ROOM6_STATION_A_LOCAL.z
    );
    this.room6StationAGroup.rotation.y = Math.PI / 2;
    this.group.add(this.room6StationAGroup);

    // Collect strictly the 3D Room 6 Station A microscope meshes + snug microscope hitbox for direct click/E targeting
    this.room6StationAMeshes.length = 0;
    r6StationA.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const n = child.name.toLowerCase();
        if (
          n.includes('scope') ||
          n.includes('focus') ||
          n.includes('objective') ||
          n.includes('eyepiece') ||
          n.includes('ink') ||
          n.includes('csf') ||
          n.includes('blotter') ||
          n.includes('tray')
        ) {
          this.room6StationAMeshes.push(child);
        }
      }
    });
    const r6ScopeHitbox = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.85, 0.68),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
    );
    r6ScopeHitbox.name = 'Room6StationA_MicroscopeHitbox';
    r6ScopeHitbox.position.set(0.02, 1.18, -0.02);
    this.room6StationAGroup.add(r6ScopeHitbox);
    this.room6StationAMeshes.push(r6ScopeHitbox);

    this.group.updateMatrixWorld(true);
    const r6AWorldBox = new THREE.Box3().setFromObject(r6ScopeHitbox);
    if (!r6AWorldBox.isEmpty()) {
      r6AWorldBox.getCenter(this.room6StationAWorldPos);
    }

    // Solid collider around Room 6 Station A bench (width along Z=1.92, depth along X=0.88)
    this.colliders.push({
      minX: ROOM6_STATION_A_LOCAL.x - 0.46,
      maxX: ROOM6_STATION_A_LOCAL.x + 0.46,
      minY: ROOM6_STATION_A_LOCAL.y,
      maxY: ROOM6_STATION_A_LOCAL.y + 1.8,
      minZ: ROOM6_STATION_A_LOCAL.z - 0.98,
      maxZ: ROOM6_STATION_A_LOCAL.z + 0.98,
    });

    // Soft pastel mint-turquoise diagnostic glow illuminating Station A microscope
    const r6StationAGlow = new THREE.PointLight(0x74f2e2, 0.72, 3.8, 1.8);
    r6StationAGlow.position.set(
      ROOM6_STATION_A_LOCAL.x - 0.35,
      ROOM6_STATION_A_LOCAL.y + 1.55,
      ROOM6_STATION_A_LOCAL.z
    );
    this.group.add(r6StationAGlow);

    // ── ROOM 6: Station B — Hyphal Morphology Console (Opposite West bench, facing +X into Room 6) ──
    const r6StationB = cloneTemplate('assets/models/room6_hyphal_console.glb');
    const r6BBox = new THREE.Box3().setFromObject(r6StationB);
    if (!r6BBox.isEmpty()) r6StationB.position.y -= r6BBox.min.y;
    this.room6StationBGroup.add(r6StationB);
    this.room6StationBGroup.position.set(
      ROOM6_STATION_B_LOCAL.x,
      ROOM6_STATION_B_LOCAL.y,
      ROOM6_STATION_B_LOCAL.z
    );
    this.room6StationBGroup.rotation.y = -Math.PI / 2;
    this.group.add(this.room6StationBGroup);

    // Collect strictly the 3D Room 6 Station B console meshes + snug console hitbox for direct click/E targeting
    this.room6StationBMeshes.length = 0;
    r6StationB.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        this.room6StationBMeshes.push(child);
      }
    });
    const r6ConsoleHitbox = new THREE.Mesh(
      new THREE.BoxGeometry(1.76, 1.48, 0.78),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
    );
    r6ConsoleHitbox.name = 'Room6StationB_ConsoleHitbox';
    r6ConsoleHitbox.position.set(0.0, 0.82, 0.0);
    this.room6StationBGroup.add(r6ConsoleHitbox);
    this.room6StationBMeshes.push(r6ConsoleHitbox);

    this.group.updateMatrixWorld(true);
    const r6BWorldBox = new THREE.Box3().setFromObject(r6ConsoleHitbox);
    if (!r6BWorldBox.isEmpty()) {
      r6BWorldBox.getCenter(this.room6StationBWorldPos);
    }

    // Soft pastel hydrangea-mint glow illuminating Station B console
    const r6StationBGlow = new THREE.PointLight(0x8be4ff, 0.68, 3.6, 1.8);
    r6StationBGlow.position.set(
      ROOM6_STATION_B_LOCAL.x + 0.35,
      ROOM6_STATION_B_LOCAL.y + 1.48,
      ROOM6_STATION_B_LOCAL.z
    );
    this.group.add(r6StationBGlow);

    // Solid collider around Room 6 Station B console (width along Z=1.80, depth along X=0.78)
    this.colliders.push({
      minX: ROOM6_STATION_B_LOCAL.x - 0.42,
      maxX: ROOM6_STATION_B_LOCAL.x + 0.42,
      minY: ROOM6_STATION_B_LOCAL.y,
      maxY: ROOM6_STATION_B_LOCAL.y + 1.8,
      minZ: ROOM6_STATION_B_LOCAL.z - 0.92,
      maxZ: ROOM6_STATION_B_LOCAL.z + 0.92,
    });

    // ── ROOM 1: Contaminant Fungi Lab — Retro Arcade Console & LCB Microscope Bench ──
    const r1Console = cloneTemplate('assets/models/room1_arcade_lab_console.glb');
    const r1Box = new THREE.Box3().setFromObject(r1Console);
    if (!r1Box.isEmpty()) r1Console.position.y -= r1Box.min.y;
    this.room1ConsoleGroup.add(r1Console);
    this.room1ConsoleGroup.position.set(
      ROOM1_CONSOLE_LOCAL.x,
      ROOM1_CONSOLE_LOCAL.y,
      ROOM1_CONSOLE_LOCAL.z
    );
    // Front of GLB faces -Z (into Room 1 pavilion); slight angle toward room center
    this.room1ConsoleGroup.rotation.y = 0.22;
    this.group.add(this.room1ConsoleGroup);

    this.room1ConsoleMeshes.length = 0;
    r1Console.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        this.room1ConsoleMeshes.push(child);
      }
    });
    const r1Hitbox = new THREE.Mesh(
      new THREE.BoxGeometry(1.82, 1.72, 0.84),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
    );
    r1Hitbox.name = 'Room1_ArcadeConsoleHitbox';
    r1Hitbox.position.set(0.05, 0.88, -0.04);
    this.room1ConsoleGroup.add(r1Hitbox);
    this.room1ConsoleMeshes.push(r1Hitbox);

    this.group.updateMatrixWorld(true);
    const r1WorldBox = new THREE.Box3().setFromObject(r1Hitbox);
    if (!r1WorldBox.isEmpty()) {
      r1WorldBox.getCenter(this.room1ConsoleWorldPos);
    }

    // Solid collider around Room 1 console & bench (width ~1.76 along X, depth ~0.78 along Z)
    this.colliders.push({
      minX: ROOM1_CONSOLE_LOCAL.x - 0.92,
      maxX: ROOM1_CONSOLE_LOCAL.x + 0.96,
      minY: ROOM1_CONSOLE_LOCAL.y,
      maxY: ROOM1_CONSOLE_LOCAL.y + 1.85,
      minZ: ROOM1_CONSOLE_LOCAL.z - 0.44,
      maxZ: ROOM1_CONSOLE_LOCAL.z + 0.44,
    });

    // ── ROOM 1 BONUS STATION: Coastal Bamboo Dining Table (Empty initially; Mookata feast spawns on completion!) ──
    const r1FeastTable = cloneTemplate('assets/models/room1_feast_table.glb');
    const r1TableBox = new THREE.Box3().setFromObject(r1FeastTable);
    if (!r1TableBox.isEmpty()) r1FeastTable.position.y -= r1TableBox.min.y;
    this.room1FeastTableGroup.add(r1FeastTable);
    this.room1FeastTableGroup.position.set(
      ROOM1_FEAST_TABLE_LOCAL.x,
      ROOM1_FEAST_TABLE_LOCAL.y,
      ROOM1_FEAST_TABLE_LOCAL.z
    );
    // Rotate PI so stools sit on the room-facing (-Z) side and diners look out at the turquoise sea (+Z)
    this.room1FeastTableGroup.rotation.y = Math.PI;
    this.group.add(this.room1FeastTableGroup);

    // Full 3D Thai Mookata Feast sitting directly on the tabletop (y=0.78); starts HIDDEN until challenge completion
    const mookataModel = cloneTemplate('assets/models/room1_mookata_feast.glb');
    const mkBox = new THREE.Box3().setFromObject(mookataModel);
    if (!mkBox.isEmpty()) mookataModel.position.y -= mkBox.min.y;
    this.room1MookataFeastGroup.add(mookataModel);
    this.room1MookataFeastGroup.position.set(0, 0.78, 0);
    this.room1MookataFeastGroup.visible = this.room1FeastUnlocked;
    this.room1FeastTableGroup.add(this.room1MookataFeastGroup);

    // Pooled translucent rising steam wisps above the Mookata dome when unlocked
    this.mookataSteamWisps.length = 0;
    const steamGeo = new THREE.SphereGeometry(0.055, 8, 8);
    for (let i = 0; i < 5; i++) {
      const steamMat = new THREE.MeshBasicMaterial({
        color: 0xfff8ee,
        transparent: true,
        opacity: 0.32,
        depthWrite: false,
      });
      const wisp = new THREE.Mesh(steamGeo, steamMat);
      const ang = (i / 5) * Math.PI * 2;
      const ox = Math.cos(ang) * 0.055;
      const oz = Math.sin(ang) * 0.055;
      wisp.position.set(ox, 0.36 + i * 0.08, oz - 0.02);
      this.room1MookataFeastGroup.add(wisp);
      this.mookataSteamWisps.push({ mesh: wisp, phase: i * 0.2, ox, oz });
    }

    // Warm charcoal ember PointLight kept visible=true (intensity toggled 0 -> 0.95) to avoid shader recompiles
    this.mookataEmberLight = new THREE.PointLight(0xff7a2e, this.room1FeastUnlocked ? 0.95 : 0.0, 4.0, 1.8);
    this.mookataEmberLight.position.set(
      ROOM1_FEAST_TABLE_LOCAL.x,
      ROOM1_FEAST_TABLE_LOCAL.y + 1.18,
      ROOM1_FEAST_TABLE_LOCAL.z
    );
    this.group.add(this.mookataEmberLight);

    // Collect clickable meshes + snug invisible hitbox over the dining table
    this.room1FeastTableMeshes.length = 0;
    r1FeastTable.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        this.room1FeastTableMeshes.push(child);
      }
    });
    const r1FeastHitbox = new THREE.Mesh(
      new THREE.BoxGeometry(1.66, 1.18, 1.08),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
    );
    r1FeastHitbox.name = 'Room1_FeastTableHitbox';
    r1FeastHitbox.position.set(0, 0.62, 0.04);
    this.room1FeastTableGroup.add(r1FeastHitbox);
    this.room1FeastTableMeshes.push(r1FeastHitbox);

    this.group.updateMatrixWorld(true);
    const r1FeastWorldBox = new THREE.Box3().setFromObject(r1FeastHitbox);
    if (!r1FeastWorldBox.isEmpty()) {
      r1FeastWorldBox.getCenter(this.room1FeastTableWorldPos);
    }

    // Solid collider around the Room 1 coastal dining table so player walks smoothly around it
    this.colliders.push({
      minX: ROOM1_FEAST_TABLE_LOCAL.x - 0.84,
      maxX: ROOM1_FEAST_TABLE_LOCAL.x + 0.84,
      minY: ROOM1_FEAST_TABLE_LOCAL.y,
      maxY: ROOM1_FEAST_TABLE_LOCAL.y + 1.35,
      minZ: ROOM1_FEAST_TABLE_LOCAL.z - 0.56,
      maxZ: ROOM1_FEAST_TABLE_LOCAL.z + 0.54,
    });

    // ── ROOM 1 ATMOSPHERIC SEATING: Cozy Beach-Escape Lounge (purely visual/atmospheric, no modal or letter reward) ──
    const r1Lounge = cloneTemplate('assets/models/room1_beach_lounge.glb');
    const r1LoungeBox = new THREE.Box3().setFromObject(r1Lounge);
    if (!r1LoungeBox.isEmpty()) r1Lounge.position.y -= r1LoungeBox.min.y;
    r1Lounge.position.set(
      ROOM1_LOUNGE_LOCAL.x,
      ROOM1_LOUNGE_LOCAL.y,
      ROOM1_LOUNGE_LOCAL.z
    );
    this.group.add(r1Lounge);

    // Snug colliders for the enlarged L-shaped sectional sofa and low coffee table (rug edges remain freely walkable)
    // 1. Main rear sofa run along North side (Blender X:[-1.83,+1.83], Y:[+0.18,+1.12] -> Three Z:[-1.12,-0.18])
    this.colliders.push({
      minX: ROOM1_LOUNGE_LOCAL.x - 1.83,
      maxX: ROOM1_LOUNGE_LOCAL.x + 1.83,
      minY: ROOM1_LOUNGE_LOCAL.y,
      maxY: ROOM1_LOUNGE_LOCAL.y + 0.96,
      minZ: ROOM1_LOUNGE_LOCAL.z - 1.12,
      maxZ: ROOM1_LOUNGE_LOCAL.z - 0.18,
    });
    // 2. Left L-return deep chaise section (Blender X:[-1.83,-0.95], Y:[-0.96,+0.18] -> Three Z:[-0.18,+0.96])
    this.colliders.push({
      minX: ROOM1_LOUNGE_LOCAL.x - 1.83,
      maxX: ROOM1_LOUNGE_LOCAL.x - 0.95,
      minY: ROOM1_LOUNGE_LOCAL.y,
      maxY: ROOM1_LOUNGE_LOCAL.y + 0.96,
      minZ: ROOM1_LOUNGE_LOCAL.z - 0.18,
      maxZ: ROOM1_LOUNGE_LOCAL.z + 0.96,
    });
    // 3. Low woven rattan & glass coffee table in the L-nook (Blender X:[-0.25,+1.09], Y:[-1.03,-0.13] -> Three Z:[+0.13,+1.03])
    this.colliders.push({
      minX: ROOM1_LOUNGE_LOCAL.x - 0.25,
      maxX: ROOM1_LOUNGE_LOCAL.x + 1.09,
      minY: ROOM1_LOUNGE_LOCAL.y,
      maxY: ROOM1_LOUNGE_LOCAL.y + 0.58,
      minZ: ROOM1_LOUNGE_LOCAL.z + 0.13,
      maxZ: ROOM1_LOUNGE_LOCAL.z + 1.03,
    });

    // ── ROOM 4 ACCOMMODATION: Crossword Desk (always visible) + Cozy Breezy Bedroom & White Lace Curtains (hidden until solved!) ──
    const r4Desk = cloneTemplate('assets/models/room4_crossword_desk.glb');
    const r4DeskBox = new THREE.Box3().setFromObject(r4Desk);
    if (!r4DeskBox.isEmpty()) r4Desk.position.y -= r4DeskBox.min.y;
    this.room4DeskGroup.add(r4Desk);
    this.room4DeskGroup.position.set(
      ROOM4_DESK_LOCAL.x,
      ROOM4_DESK_LOCAL.y,
      ROOM4_DESK_LOCAL.z
    );
    // Face South-West slightly into Room 4 so the parchment crossword folio is immediately inviting
    this.room4DeskGroup.rotation.y = -0.22;
    this.group.add(this.room4DeskGroup);

    // Collect clickable desk meshes + snug invisible hitbox
    this.room4DeskMeshes.length = 0;
    r4Desk.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        this.room4DeskMeshes.push(child);
      }
    });
    const r4DeskHitbox = new THREE.Mesh(
      new THREE.BoxGeometry(1.14, 1.15, 0.92),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
    );
    r4DeskHitbox.name = 'Room4_CrosswordDeskHitbox';
    r4DeskHitbox.position.set(0, 0.58, 0.08);
    this.room4DeskGroup.add(r4DeskHitbox);
    this.room4DeskMeshes.push(r4DeskHitbox);

    this.group.updateMatrixWorld(true);
    const r4DeskWorldBox = new THREE.Box3().setFromObject(r4DeskHitbox);
    if (!r4DeskWorldBox.isEmpty()) {
      r4DeskWorldBox.getCenter(this.room4DeskWorldPos);
    }

    // Solid collider around Room 4 Crossword Desk
    this.colliders.push({
      minX: ROOM4_DESK_LOCAL.x - 0.52,
      maxX: ROOM4_DESK_LOCAL.x + 0.52,
      minY: ROOM4_DESK_LOCAL.y,
      maxY: ROOM4_DESK_LOCAL.y + 1.2,
      minZ: ROOM4_DESK_LOCAL.z - 0.34,
      maxZ: ROOM4_DESK_LOCAL.z + 0.42,
    });

    // Cozy Breezy Bedroom accommodation (starts HIDDEN — Room 4 stays bare/unfurnished until crossword is solved!)
    this.room4BedroomGroup.position.set(0, 0, 0);
    const r4Bed = cloneTemplate('assets/models/room4_breezy_bedroom.glb');
    const r4BedBox = new THREE.Box3().setFromObject(r4Bed);
    if (!r4BedBox.isEmpty()) r4Bed.position.y -= r4BedBox.min.y;
    r4Bed.position.set(ROOM4_BEDROOM_LOCAL.x, ROOM4_BEDROOM_LOCAL.y, ROOM4_BEDROOM_LOCAL.z);
    this.room4BedroomGroup.add(r4Bed);

    // Breezy White Lacey Curtains draped at the North tropical window, canopy bed corners, and South doorway
    // Offset forward/inward away from bamboo walls (North inner face Z=-22.51, South inner face Z=-19.09)
    // and canopy posts so all lace panels hang full and intact without wall/post clipping.
    this.room4CurtainPivots.length = 0;
    const curtainSpecs: Array<{
      x: number;
      y: number;
      z: number;
      rotY: number;
      scaleX: number;
      scaleY: number;
      phase: number;
      swayBaseX: number;
      swayAmpX: number;
      swayAmpZ: number;
    }> = [
      // North tropical window pair (shifted forward to Z=-22.34, ~11cm clear of North bamboo wall at Z=-22.51)
      { x: -0.58, y: 6.8 + 2.74, z: -22.34, rotY: 0.0, scaleX: 1.05, scaleY: 1.08, phase: 0.0, swayBaseX: 0.020, swayAmpX: 0.015, swayAmpZ: 0.016 },
      { x: 1.78, y: 6.8 + 2.74, z: -22.34, rotY: 0.0, scaleX: -1.05, scaleY: 1.08, phase: 1.1, swayBaseX: 0.020, swayAmpX: 0.015, swayAmpZ: 0.016 },
      // Canopy bed front corner lace drapes (clear of front posts at x=±0.76, z=+0.90)
      { x: ROOM4_BEDROOM_LOCAL.x - 0.83, y: 6.8 + 2.34, z: ROOM4_BEDROOM_LOCAL.z + 0.96, rotY: 0.30, scaleX: 0.88, scaleY: 0.98, phase: 2.0, swayBaseX: 0.022, swayAmpX: 0.016, swayAmpZ: 0.018 },
      { x: ROOM4_BEDROOM_LOCAL.x + 0.83, y: 6.8 + 2.34, z: ROOM4_BEDROOM_LOCAL.z + 0.96, rotY: -0.30, scaleX: -0.88, scaleY: 0.98, phase: 3.1, swayBaseX: 0.022, swayAmpX: 0.016, swayAmpZ: 0.018 },
      // Canopy bed rear corner lace drapes (shifted forward & outward away from rear posts and North bamboo wall)
      { x: ROOM4_BEDROOM_LOCAL.x - 0.82, y: 6.8 + 2.34, z: ROOM4_BEDROOM_LOCAL.z - 0.82, rotY: -0.18, scaleX: 0.84, scaleY: 0.98, phase: 4.2, swayBaseX: 0.018, swayAmpX: 0.014, swayAmpZ: 0.015 },
      { x: ROOM4_BEDROOM_LOCAL.x + 0.82, y: 6.8 + 2.34, z: ROOM4_BEDROOM_LOCAL.z - 0.82, rotY: 0.18, scaleX: -0.84, scaleY: 0.98, phase: 5.0, swayBaseX: 0.018, swayAmpX: 0.014, swayAmpZ: 0.015 },
      // South open breezy doorway lace panels (shifted inward to Z=-19.24, clear of South bamboo wall at Z=-19.09)
      { x: -0.62, y: 6.8 + 2.74, z: -19.24, rotY: Math.PI, scaleX: 0.96, scaleY: 1.08, phase: 1.6, swayBaseX: 0.022, swayAmpX: 0.016, swayAmpZ: 0.018 },
      { x: 1.82, y: 6.8 + 2.74, z: -19.24, rotY: Math.PI, scaleX: -0.96, scaleY: 1.08, phase: 3.8, swayBaseX: 0.022, swayAmpX: 0.016, swayAmpZ: 0.018 },
    ];

    for (const sp of curtainSpecs) {
      const pivot = new THREE.Group();
      pivot.position.set(sp.x, sp.y, sp.z);
      pivot.rotation.y = sp.rotY;
      const curtain = cloneTemplate('assets/models/room4_lace_curtain.glb');
      // Shift curtain down by its height (2.34m) so it hangs cleanly from the top rod pivot,
      // and shift +0.06m in local +Z so its pleated mesh (local Z in [-0.121, +0.029]) centers cleanly in front of the rod.
      curtain.position.set(0, -2.34 * sp.scaleY, 0.06);
      curtain.scale.set(sp.scaleX, sp.scaleY, 1.0);
      curtain.traverse((ch) => {
        if ((ch as THREE.Mesh).isMesh) {
          const mat = (ch as THREE.Mesh).material as THREE.MeshStandardMaterial;
          if (mat) {
            mat.side = THREE.DoubleSide;
            mat.depthWrite = false;
          }
          ch.castShadow = false;
        }
      });
      pivot.add(curtain);
      this.room4BedroomGroup.add(pivot);
      this.room4CurtainPivots.push({
        pivot,
        phase: sp.phase,
        baseRotZ: 0,
        swayBaseX: sp.swayBaseX,
        swayAmpX: sp.swayAmpX,
        swayAmpZ: sp.swayAmpZ,
      });
    }

    // Warm teak wooden curtain rods over the North window and South doorway
    const northRod = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 2.7, 10), this.darkWoodMat);
    northRod.rotation.z = Math.PI * 0.5;
    northRod.position.set(0.6, 6.8 + 2.76, -22.34);
    this.room4BedroomGroup.add(northRod);

    const southRod = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 2.7, 10), this.darkWoodMat);
    southRod.rotation.z = Math.PI * 0.5;
    southRod.position.set(0.6, 6.8 + 2.76, -19.24);
    this.room4BedroomGroup.add(southRod);

    this.room4BedroomGroup.visible = this.room4BedroomUnlocked;
    this.group.add(this.room4BedroomGroup);

    // Warm bedside glow PointLight kept visible=true (intensity toggled 0 -> 1.15) to prevent shader recompiles
    this.room4BedroomLight = new THREE.PointLight(0xffe0a8, this.room4BedroomUnlocked ? 1.15 : 0.0, 5.5, 1.7);
    this.room4BedroomLight.position.set(ROOM4_BEDROOM_LOCAL.x - 0.65, ROOM4_BEDROOM_LOCAL.y + 1.35, ROOM4_BEDROOM_LOCAL.z - 0.35);
    this.group.add(this.room4BedroomLight);
  }

  private addBoxMesh(
    cx: number,
    cy: number,
    cz: number,
    w: number,
    h: number,
    d: number,
    mat: THREE.Material,
    castShadow = true
  ): THREE.Mesh {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(cx, cy, cz);
    m.castShadow = castShadow;
    m.receiveShadow = true;
    this.group.add(m);
    return m;
  }

  private addStilt(x: number, z: number, topY: number): void {
    const botY = getLocalTerrainHeight(x, z) - 0.5;
    const h = Math.max(0.5, topY - botY);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, h, 8), this.darkWoodMat);
    post.position.set(x, botY + h * 0.5, z);
    post.castShadow = true;
    post.receiveShadow = true;
    this.group.add(post);
  }

  private addRailingSegment(
    x0: number,
    z0: number,
    x1: number,
    z1: number,
    floorY: number,
    addCollider = true
  ): void {
    const dx = x1 - x0;
    const dz = z1 - z0;
    const len = Math.hypot(dx, dz);
    if (len < 0.2) return;
    const mx = (x0 + x1) * 0.5;
    const mz = (z0 + z1) * 0.5;
    const ang = Math.atan2(dx, dz);

    // Top & mid wooden rails
    const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, len), this.darkWoodMat);
    topRail.position.set(mx, floorY + 0.98, mz);
    topRail.rotation.y = ang;
    topRail.castShadow = true;
    this.group.add(topRail);

    const midRail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, len), this.woodMat);
    midRail.position.set(mx, floorY + 0.52, mz);
    midRail.rotation.y = ang;
    this.group.add(midRail);

    // Vertical bamboo balusters
    const posts = Math.max(2, Math.round(len / 0.85));
    for (let i = 0; i <= posts; i++) {
      const t = i / posts;
      const px = THREE.MathUtils.lerp(x0, x1, t);
      const pz = THREE.MathUtils.lerp(z0, z1, t);
      const bal = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.0, 6), this.darkWoodMat);
      bal.position.set(px, floorY + 0.5, pz);
      this.group.add(bal);
    }

    if (addCollider) {
      const pad = 0.07;
      this.colliders.push({
        minX: Math.min(x0, x1) - pad,
        maxX: Math.max(x0, x1) + pad,
        minZ: Math.min(z0, z1) - pad,
        maxZ: Math.max(z0, z1) + pad,
        minY: floorY,
        maxY: floorY + 1.25,
      });
    }
  }

  private addEdgeRailingsWithGaps(
    x0: number,
    z0: number,
    x1: number,
    z1: number,
    floorY: number,
    gaps: Array<[number, number]>
  ): void {
    // gaps are normalized [tStart, tEnd] along segment 0..1
    const sorted = [...gaps].sort((a, b) => a[0] - b[0]);
    let cur = 0;
    for (const [g0, g1] of sorted) {
      if (g0 > cur + 0.02) {
        this.addRailingSegment(
          THREE.MathUtils.lerp(x0, x1, cur),
          THREE.MathUtils.lerp(z0, z1, cur),
          THREE.MathUtils.lerp(x0, x1, g0),
          THREE.MathUtils.lerp(z0, z1, g0),
          floorY
        );
      }
      cur = Math.max(cur, g1);
    }
    if (cur < 0.98) {
      this.addRailingSegment(
        THREE.MathUtils.lerp(x0, x1, cur),
        THREE.MathUtils.lerp(z0, z1, cur),
        x1,
        z1,
        floorY
      );
    }
  }

  private addThatchedRoof(cx: number, baseY: number, cz: number, w: number, d: number, height: number, conical = false): void {
    if (conical) {
      const r = Math.max(w, d) * 0.68;
      const cone = new THREE.Mesh(new THREE.ConeGeometry(r, height, 8), this.thatchMat);
      cone.position.set(cx, baseY + height * 0.5, cz);
      cone.rotation.y = Math.PI / 8;
      cone.castShadow = true;
      cone.receiveShadow = true;
      this.group.add(cone);

      const trim = new THREE.Mesh(new THREE.ConeGeometry(r * 1.06, 0.38, 8), this.thatchMat);
      trim.position.set(cx, baseY + 0.14, cz);
      trim.rotation.y = Math.PI / 8;
      this.group.add(trim);
    } else {
      // Four-sided hipped/gabled thatched roof
      const r = Math.hypot(w, d) * 0.56;
      const pyr = new THREE.Mesh(new THREE.ConeGeometry(r, height, 4), this.thatchMat);
      pyr.position.set(cx, baseY + height * 0.5, cz);
      pyr.rotation.y = Math.PI / 4;
      pyr.scale.set(w / Math.max(w, d), 1.0, d / Math.max(w, d));
      pyr.castShadow = true;
      pyr.receiveShadow = true;
      this.group.add(pyr);
    }
  }

  private addRoomSign(
    x: number,
    y: number,
    z: number,
    rotY: number,
    title: string,
    subtitle?: string,
    backTitle?: string
  ): void {
    const tex = createSignTexture(title, subtitle);
    const faceMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 });
    const backMat = backTitle
      ? new THREE.MeshStandardMaterial({ map: createSignTexture(backTitle), roughness: 0.6 })
      : faceMat;
    const materials = [
      this.darkWoodMat,
      this.darkWoodMat,
      this.darkWoodMat,
      this.darkWoodMat,
      faceMat,
      backMat,
    ];
    const w = subtitle || backTitle ? 2.65 : 2.3;
    const h = subtitle ? 0.76 : 0.58;
    const sign = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.08), materials);
    sign.position.set(x, y, z);
    sign.rotation.y = rotY;
    this.group.add(sign);
  }

  private addLantern(x: number, y: number, z: number): void {
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.45, 6), this.ropeMat);
    cord.position.set(x, y + 0.22, z);
    this.group.add(cord);

    const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.28, 8), this.lanternMat);
    bulb.position.set(x, y, z);
    this.group.add(bulb);
  }

  private addLandingPlatform(
    minX: number,
    maxX: number,
    minZ: number,
    maxZ: number,
    floorY: number,
    roomName: string
  ): void {
    const w = maxX - minX;
    const d = maxZ - minZ;
    const cx = (minX + maxX) * 0.5;
    const cz = (minZ + maxZ) * 0.5;

    // Main wooden landing deck flush with adjacent room deck
    this.addBoxMesh(cx, floorY - 0.14, cz, w, 0.28, d, this.woodMat);

    // Under-deck perimeter timber girders
    const inset = 0.24;
    this.addBoxMesh(cx, floorY - 0.36, minZ + inset, w - 0.2, 0.22, 0.2, this.darkWoodMat);
    this.addBoxMesh(cx, floorY - 0.36, maxZ - inset, w - 0.2, 0.22, 0.2, this.darkWoodMat);
    this.addBoxMesh(minX + inset, floorY - 0.36, cz, 0.2, 0.22, d - 0.2, this.darkWoodMat);
    this.addBoxMesh(maxX - inset, floorY - 0.36, cz, 0.2, 0.22, d - 0.2, this.darkWoodMat);

    // Solid ground-seated stilts under all four corners of the landing
    for (const sx of [minX + 0.3, maxX - 0.3]) {
      for (const sz of [minZ + 0.3, maxZ - 0.3]) {
        this.addStilt(sx, sz, floorY - 0.2);
      }
    }

    this.decks.push({
      minX,
      maxX,
      minZ,
      maxZ,
      y: floorY,
      roomName,
    });
  }

  private addWoodenStairs(
    x0: number,
    z0: number,
    y0: number,
    x1: number,
    z1: number,
    y1: number,
    width: number,
    label: string,
    options?: { groundBase?: boolean; midStilts?: boolean }
  ): void {
    const dx = x1 - x0;
    const dz = z1 - z0;
    const run = Math.hypot(dx, dz);
    const rise = y1 - y0;
    const ang = Math.atan2(dx, dz);
    const steps = Math.max(6, Math.round(Math.abs(rise) / 0.25));
    const stepRun = run / steps;

    // Railings and stringers align at exact offset width/2 + 0.07 so treads seat 1cm into stringers (flush, no gaps)
    const railOffset = width * 0.5 + 0.07;
    const perpUnitX = dz / run;
    const perpUnitZ = -dx / run;
    const perpX = perpUnitX * railOffset;
    const perpZ = perpUnitZ * railOffset;

    const fullLen = Math.hypot(run, rise);
    const pitch = -Math.atan2(rise, run);

    // Even, flush wooden treads with clean 6cm nosing overlap (no awkward overhang at ends)
    const treadDepth = stepRun + 0.06;
    for (let i = 0; i < steps; i++) {
      const t = (i + 0.5) / steps;
      const sx = THREE.MathUtils.lerp(x0, x1, t);
      const sz = THREE.MathUtils.lerp(z0, z1, t);
      const sy = THREE.MathUtils.lerp(y0, y1, t);
      const tread = new THREE.Mesh(new THREE.BoxGeometry(width + 0.02, 0.12, treadDepth), this.woodMat);
      tread.position.set(sx, sy - 0.06, sz);
      tread.rotation.y = ang;
      tread.castShadow = true;
      tread.receiveShadow = true;
      this.group.add(tread);
    }

    // Solid bottom ledger sill & top header beam so stair ends seat cleanly onto landing/ground/deck
    const baseSill = new THREE.Mesh(new THREE.BoxGeometry(width + 0.24, 0.26, 0.22), this.darkWoodMat);
    baseSill.position.set(x0, y0 - 0.14, z0);
    baseSill.rotation.y = ang;
    baseSill.castShadow = true;
    baseSill.receiveShadow = true;
    this.group.add(baseSill);

    const topHeader = new THREE.Mesh(new THREE.BoxGeometry(width + 0.24, 0.26, 0.22), this.darkWoodMat);
    topHeader.position.set(x1, y1 - 0.14, z1);
    topHeader.rotation.y = ang;
    topHeader.castShadow = true;
    topHeader.receiveShadow = true;
    this.group.add(topHeader);

    // Ground-seated apron skirt when starting on sloped sand so bottom step never floats above terrain
    if (options?.groundBase) {
      const minGround = Math.min(
        getLocalTerrainHeight(x0 - perpX, z0 - perpZ),
        getLocalTerrainHeight(x0 + perpX, z0 + perpZ),
        getLocalTerrainHeight(x0, z0)
      );
      const skirtH = Math.max(0.28, y0 - (minGround - 0.35));
      const skirt = new THREE.Mesh(new THREE.BoxGeometry(width + 0.18, skirtH, 0.24), this.darkWoodMat);
      skirt.position.set(x0, y0 - skirtH * 0.5 - 0.02, z0);
      skirt.rotation.y = ang;
      skirt.castShadow = true;
      skirt.receiveShadow = true;
      this.group.add(skirt);
    }

    // Twin sloped stringers, top handrails, mid rails, and vertical balusters matching deck railings
    const balusterCount = Math.max(2, Math.round(run / 0.95));
    for (const side of [-1, 1]) {
      const ox = perpX * side;
      const oz = perpZ * side;
      const mx = (x0 + x1) * 0.5 + ox;
      const my = (y0 + y1) * 0.5;
      const mz = (z0 + z1) * 0.5 + oz;

      // Deep sloped stringer cleanly enclosing tread ends
      const stringer = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.3, fullLen), this.darkWoodMat);
      stringer.position.set(mx, my - 0.14, mz);
      stringer.rotation.order = 'YXZ';
      stringer.rotation.y = ang;
      stringer.rotation.x = pitch;
      stringer.castShadow = true;
      stringer.receiveShadow = true;
      this.group.add(stringer);

      // Sloped top handrail matching deck top rail height (+0.98)
      const handrail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, fullLen + 0.06), this.darkWoodMat);
      handrail.position.set(mx, my + 0.98, mz);
      handrail.rotation.order = 'YXZ';
      handrail.rotation.y = ang;
      handrail.rotation.x = pitch;
      handrail.castShadow = true;
      this.group.add(handrail);

      // Sloped mid rail matching deck mid rail height (+0.52)
      const midRail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, fullLen), this.woodMat);
      midRail.position.set(mx, my + 0.52, mz);
      midRail.rotation.order = 'YXZ';
      midRail.rotation.y = ang;
      midRail.rotation.x = pitch;
      this.group.add(midRail);

      // Vertical balusters + sturdy end newel posts at exact t=0 and t=1 connecting seamlessly into deck railings
      for (let i = 0; i <= balusterCount; i++) {
        const t = i / balusterCount;
        const px = THREE.MathUtils.lerp(x0, x1, t) + ox;
        const py = THREE.MathUtils.lerp(y0, y1, t);
        const pz = THREE.MathUtils.lerp(z0, z1, t) + oz;
        const isEnd = i === 0 || i === balusterCount;
        const postRadius = isEnd ? 0.065 : 0.045;
        const postH = isEnd ? 1.24 : 1.08;
        const post = new THREE.Mesh(new THREE.CylinderGeometry(postRadius, postRadius, postH, 7), this.darkWoodMat);
        post.position.set(px, py + 1.03 - postH * 0.5, pz);
        post.castShadow = true;
        this.group.add(post);
      }

      // Ground-anchored support posts at the stair base when seated on sand/ground
      if (options?.groundBase) {
        this.addStilt(x0 + ox, z0 + oz, y0 - 0.05);
      }

      // Mid-span support stilts down to terrain for long elevated stairs
      if (options?.midStilts) {
        this.addStilt(mx, mz, my - 0.18);
      }
    }

    // Register exact visual stair endpoints so ramp height matches treads & decks seamlessly
    this.ramps.push({
      x0,
      z0,
      y0,
      x1,
      z1,
      y1,
      halfWidth: width * 0.56,
      sag: 0,
      label,
    });
  }

  private addRopeBridge(
    x0: number,
    z0: number,
    y0: number,
    x1: number,
    z1: number,
    y1: number,
    width: number,
    sag: number,
    label: string
  ): void {
    const dx = x1 - x0;
    const dz = z1 - z0;
    const span = Math.hypot(dx, dz);
    const ang = Math.atan2(dx, dz);
    const slats = Math.max(8, Math.round(span / 0.34));

    const perpX = (dz / span) * (width * 0.5 + 0.06);
    const perpZ = (-dx / span) * (width * 0.5 + 0.06);

    const leftTopPts: THREE.Vector3[] = [];
    const rightTopPts: THREE.Vector3[] = [];
    const leftBotPts: THREE.Vector3[] = [];
    const rightBotPts: THREE.Vector3[] = [];

    for (let i = 0; i <= slats; i++) {
      const t = i / slats;
      const sx = THREE.MathUtils.lerp(x0, x1, t);
      const sz = THREE.MathUtils.lerp(z0, z1, t);
      const sagY = -Math.sin(t * Math.PI) * sag;
      const sy = THREE.MathUtils.lerp(y0, y1, t) + sagY;

      if (i < slats) {
        const tm = (i + 0.5) / slats;
        const mx = THREE.MathUtils.lerp(x0, x1, tm);
        const mz = THREE.MathUtils.lerp(z0, z1, tm);
        const my = THREE.MathUtils.lerp(y0, y1, tm) - Math.sin(tm * Math.PI) * sag;
        const plank = new THREE.Mesh(new THREE.BoxGeometry(width, 0.09, 0.28), this.woodMat);
        plank.position.set(mx, my - 0.04, mz);
        plank.rotation.y = ang;
        plank.castShadow = true;
        plank.receiveShadow = true;
        this.group.add(plank);
      }

      leftBotPts.push(new THREE.Vector3(sx - perpX, sy, sz - perpZ));
      rightBotPts.push(new THREE.Vector3(sx + perpX, sy, sz + perpZ));
      leftTopPts.push(new THREE.Vector3(sx - perpX, sy + 1.02, sz - perpZ));
      rightTopPts.push(new THREE.Vector3(sx + perpX, sy + 1.02, sz + perpZ));

      // Vertical rope ties every 2 slats
      if (i % 2 === 0) {
        for (const side of [-1, 1]) {
          const tie = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.02, 5), this.ropeMat);
          tie.position.set(sx + perpX * side, sy + 0.51, sz + perpZ * side);
          this.group.add(tie);
        }
      }
    }

    // Thick suspension ropes along top & bottom edges
    for (const pts of [leftTopPts, rightTopPts, leftBotPts, rightBotPts]) {
      const curve = new THREE.CatmullRomCurve3(pts);
      const rope = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.048, 6, false), this.ropeMat);
      this.group.add(rope);
    }

    // Anchor posts at both ends
    for (const [ex, ez, ey] of [
      [x0, z0, y0],
      [x1, z1, y1],
    ]) {
      for (const side of [-1, 1]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 1.25, 7), this.darkWoodMat);
        post.position.set(ex + perpX * side, ey + 0.58, ez + perpZ * side);
        this.group.add(post);
      }
    }

    // Register exact visual bridge endpoints so height matches planks & deck edges seamlessly
    this.ramps.push({
      x0,
      z0,
      y0,
      x1,
      z1,
      y1,
      halfWidth: width * 0.58,
      sag,
      label,
    });
  }

  private buildTaperedPlankGeometry(
    l0: THREE.Vector3,
    r0: THREE.Vector3,
    l1: THREE.Vector3,
    r1: THREE.Vector3,
    thickness: number
  ): THREE.BufferGeometry {
    const lb0 = l0.clone().setY(l0.y - thickness);
    const rb0 = r0.clone().setY(r0.y - thickness);
    const lb1 = l1.clone().setY(l1.y - thickness);
    const rb1 = r1.clone().setY(r1.y - thickness);

    const positions: number[] = [];
    const uvs: number[] = [];

    const pushQuad = (
      a: THREE.Vector3,
      b: THREE.Vector3,
      c: THREE.Vector3,
      d: THREE.Vector3,
      uMax: number,
      vMax: number
    ) => {
      positions.push(
        a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z,
        a.x, a.y, a.z, c.x, c.y, c.z, d.x, d.y, d.z
      );
      uvs.push(
        0, 0, uMax, 0, uMax, vMax,
        0, 0, uMax, vMax, 0, vMax
      );
    };

    // Top face (+Y)
    pushQuad(l0, r0, r1, l1, 1.0, 0.25);
    // Bottom face (-Y)
    pushQuad(lb0, lb1, rb1, rb0, 1.0, 0.25);
    // Back edge (tA)
    pushQuad(l0, lb0, rb0, r0, 1.0, 0.12);
    // Front edge (tB)
    pushQuad(r1, rb1, lb1, l1, 1.0, 0.12);
    // Left side
    pushQuad(l1, lb1, lb0, l0, 0.25, 0.12);
    // Right side
    pushQuad(r0, rb0, rb1, r1, 0.25, 0.12);

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geom.computeVertexNormals();
    return geom;
  }

  private addCurvedRopeBridge(
    x0: number,
    z0: number,
    y0: number,
    tx0: number,
    tz0: number,
    x1: number,
    z1: number,
    y1: number,
    tx1: number,
    tz1: number,
    width: number,
    sag: number,
    label: string
  ): void {
    // Quarter-ellipse cubic Bezier joining two perpendicular deck edges cleanly and flush
    const k = 0.55228475;
    const dxSpan = Math.abs(x1 - x0);
    const dzSpan = Math.abs(z1 - z0);
    const len0 = Math.abs(tx0) > Math.abs(tz0) ? dxSpan * k : dzSpan * k;
    const len1 = Math.abs(tx1) > Math.abs(tz1) ? dxSpan * k : dzSpan * k;

    const p0 = new THREE.Vector2(x0, z0);
    const p1 = new THREE.Vector2(x0 + tx0 * len0, z0 + tz0 * len0);
    const p2 = new THREE.Vector2(x1 - tx1 * len1, z1 - tz1 * len1);
    const p3 = new THREE.Vector2(x1, z1);

    const sampleCurve = (t: number) => {
      const omt = 1 - t;
      const omt2 = omt * omt;
      const t2 = t * t;
      const cx =
        omt2 * omt * p0.x + 3 * omt2 * t * p1.x + 3 * omt * t2 * p2.x + t2 * t * p3.x;
      const cz =
        omt2 * omt * p0.y + 3 * omt2 * t * p1.y + 3 * omt * t2 * p2.y + t2 * t * p3.y;
      const dxdt =
        3 * omt2 * (p1.x - p0.x) + 6 * omt * t * (p2.x - p1.x) + 3 * t2 * (p3.x - p2.x);
      const dzdt =
        3 * omt2 * (p1.y - p0.y) + 6 * omt * t * (p2.y - p1.y) + 3 * t2 * (p3.y - p2.y);
      const dLen = Math.hypot(dxdt, dzdt) || 1;
      const ux = dxdt / dLen;
      const uz = dzdt / dLen;
      // Right-hand perpendicular in XZ (at tangent (0,-1), right is (+1,0), left is (-1,0))
      const rx = -uz;
      const rz = ux;
      const cy = THREE.MathUtils.lerp(y0, y1, t) - Math.sin(t * Math.PI) * sag;
      return { cx, cy, cz, ux, uz, rx, rz };
    };

    const halfPlankW = width * 0.5;
    const railOffset = width * 0.5 + 0.06;
    const slats = 20;

    // Tapered wooden slats following the exact curve so both ends seat 100% flush with decks
    for (let i = 0; i < slats; i++) {
      const tA = (i + (i === 0 ? 0.0 : 0.06)) / slats;
      const tB = (i + (i === slats - 1 ? 1.0 : 0.94)) / slats;
      const a = sampleCurve(tA);
      const b = sampleCurve(tB);

      const l0 = new THREE.Vector3(a.cx - a.rx * halfPlankW, a.cy, a.cz - a.rz * halfPlankW);
      const r0 = new THREE.Vector3(a.cx + a.rx * halfPlankW, a.cy, a.cz + a.rz * halfPlankW);
      const l1 = new THREE.Vector3(b.cx - b.rx * halfPlankW, b.cy, b.cz - b.rz * halfPlankW);
      const r1 = new THREE.Vector3(b.cx + b.rx * halfPlankW, b.cy, b.cz + b.rz * halfPlankW);

      const plank = new THREE.Mesh(this.buildTaperedPlankGeometry(l0, r0, l1, r1, 0.1), this.woodMat);
      plank.castShadow = true;
      plank.receiveShadow = true;
      this.group.add(plank);
    }

    // Flush dark-wood header sills anchoring both bridge ends directly into each deck fascia
    for (const endT of [0, 1]) {
      const s = sampleCurve(endT);
      const sill = new THREE.Mesh(new THREE.BoxGeometry(width + 0.24, 0.26, 0.2), this.darkWoodMat);
      sill.position.set(s.cx, s.cy - 0.14, s.cz);
      sill.rotation.y = Math.atan2(s.ux, s.uz);
      sill.castShadow = true;
      sill.receiveShadow = true;
      this.group.add(sill);
    }

    // Smooth suspension ropes & vertical rope ties terminating cleanly into the end posts
    const leftTopPts: THREE.Vector3[] = [];
    const rightTopPts: THREE.Vector3[] = [];
    const leftBotPts: THREE.Vector3[] = [];
    const rightBotPts: THREE.Vector3[] = [];
    const curvePoints: Array<{ x: number; y: number; z: number }> = [];

    const samples = 24;
    for (let i = 0; i <= samples; i++) {
      const t = i / samples;
      const s = sampleCurve(t);
      curvePoints.push({ x: s.cx, y: s.cy, z: s.cz });

      leftBotPts.push(new THREE.Vector3(s.cx - s.rx * railOffset, s.cy - 0.02, s.cz - s.rz * railOffset));
      rightBotPts.push(new THREE.Vector3(s.cx + s.rx * railOffset, s.cy - 0.02, s.cz + s.rz * railOffset));
      leftTopPts.push(new THREE.Vector3(s.cx - s.rx * railOffset, s.cy + 0.98, s.cz - s.rz * railOffset));
      rightTopPts.push(new THREE.Vector3(s.cx + s.rx * railOffset, s.cy + 0.98, s.cz + s.rz * railOffset));

      // Vertical rope ties along the span (skip endpoints where solid deck anchor posts stand)
      if (i > 0 && i < samples && i % 2 === 0) {
        for (const side of [-1, 1]) {
          const tie = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.0, 5), this.ropeMat);
          tie.position.set(s.cx + s.rx * railOffset * side, s.cy + 0.48, s.cz + s.rz * railOffset * side);
          this.group.add(tie);
        }
      }
    }

    for (const pts of [leftTopPts, rightTopPts, leftBotPts, rightBotPts]) {
      const curve = new THREE.CatmullRomCurve3(pts);
      const rope = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.048, 6, false), this.ropeMat);
      rope.castShadow = true;
      this.group.add(rope);
    }

    // Sturdy dark-wood anchor posts seated directly on both deck edges, matching deck railing tone & height
    for (const endT of [0, 1]) {
      const s = sampleCurve(endT);
      for (const side of [-1, 1]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 1.22, 8), this.darkWoodMat);
        post.position.set(s.cx + s.rx * railOffset * side, s.cy + 0.47, s.cz + s.rz * railOffset * side);
        post.castShadow = true;
        post.receiveShadow = true;
        this.group.add(post);
      }
    }

    this.ramps.push({
      x0,
      z0,
      y0,
      x1,
      z1,
      y1,
      halfWidth: width * 0.58,
      sag,
      label,
      curvePoints,
    });
  }

  private buildCabinWalls(
    cx: number,
    cz: number,
    floorY: number,
    w: number,
    d: number,
    wallH: number,
    doorSides: Array<'N' | 'S' | 'E' | 'W'>
  ): void {
    const hw = w * 0.5;
    const hd = d * 0.5;
    const t = 0.18;
    const halfT = 0.09; // Exact visual half-thickness so doorways & verandas stay wide and unobstructed
    const doorW = 2.6;

    // Corner timber posts
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, wallH + 0.15, 8), this.darkWoodMat);
        post.position.set(cx + sx * hw, floorY + wallH * 0.5, cz + sz * hd);
        post.castShadow = true;
        this.group.add(post);
      }
    }

    const buildWallAxis = (
      side: 'N' | 'S' | 'E' | 'W',
      isHorizontal: boolean,
      fixedCoord: number,
      spanStart: number,
      spanEnd: number
    ) => {
      const spanLen = spanEnd - spanStart;
      const mid = (spanStart + spanEnd) * 0.5;
      const hasDoor = doorSides.includes(side);

      if (hasDoor) {
        const effectiveDoorW = Math.min(doorW, spanLen - 0.5);
        const segLen = (spanLen - effectiveDoorW) * 0.5;
        if (segLen > 0.2) {
          for (const dir of [-1, 1]) {
            const segCenter = mid + dir * (effectiveDoorW * 0.5 + segLen * 0.5);
            const jambCoord = mid + dir * (effectiveDoorW * 0.5);
            // Trim collider slightly back from doorway jamb for snag-free walk-through
            const colHalfLen = Math.max(0.08, segLen * 0.5 - 0.04);
            const colCenter = segCenter + dir * 0.04;
            if (isHorizontal) {
              this.addBoxMesh(segCenter, floorY + wallH * 0.5, fixedCoord, segLen, wallH, t, this.bambooMat);
              this.addBoxMesh(jambCoord, floorY + wallH * 0.5, fixedCoord, 0.12, wallH, t + 0.04, this.darkWoodMat);
              this.colliders.push({
                minX: colCenter - colHalfLen,
                maxX: colCenter + colHalfLen,
                minZ: fixedCoord - halfT,
                maxZ: fixedCoord + halfT,
                minY: floorY,
                maxY: floorY + wallH,
              });
            } else {
              this.addBoxMesh(fixedCoord, floorY + wallH * 0.5, segCenter, t, wallH, segLen, this.bambooMat);
              this.addBoxMesh(fixedCoord, floorY + wallH * 0.5, jambCoord, t + 0.04, wallH, 0.12, this.darkWoodMat);
              this.colliders.push({
                minX: fixedCoord - halfT,
                maxX: fixedCoord + halfT,
                minZ: colCenter - colHalfLen,
                maxZ: colCenter + colHalfLen,
                minY: floorY,
                maxY: floorY + wallH,
              });
            }
          }
        }
        // High timber lintel header over wide open doorway (leaves ~2.78m clear headroom!)
        const headerH = 0.42;
        if (isHorizontal) {
          this.addBoxMesh(mid, floorY + wallH - headerH * 0.5, fixedCoord, effectiveDoorW + 0.24, headerH, t + 0.04, this.darkWoodMat);
        } else {
          this.addBoxMesh(fixedCoord, floorY + wallH - headerH * 0.5, mid, t + 0.04, headerH, effectiveDoorW + 0.24, this.darkWoodMat);
        }
      } else {
        // Wall with a breezy open tropical window in the center
        const sillH = 1.05;
        const lintelH = 0.5;
        const winW = Math.min(2.2, spanLen * 0.48);
        const sideW = (spanLen - winW) * 0.5;

        if (isHorizontal) {
          this.addBoxMesh(mid, floorY + sillH * 0.5, fixedCoord, spanLen, sillH, t, this.bambooMat);
          this.addBoxMesh(mid, floorY + wallH - lintelH * 0.5, fixedCoord, spanLen, lintelH, t, this.bambooMat);
          for (const dir of [-1, 1]) {
            const sc = mid + dir * (winW * 0.5 + sideW * 0.5);
            this.addBoxMesh(sc, floorY + wallH * 0.5, fixedCoord, sideW, wallH, t, this.bambooMat);
          }
          this.colliders.push({
            minX: spanStart,
            maxX: spanEnd,
            minZ: fixedCoord - halfT,
            maxZ: fixedCoord + halfT,
            minY: floorY,
            maxY: floorY + wallH,
          });
        } else {
          this.addBoxMesh(fixedCoord, floorY + sillH * 0.5, mid, t, sillH, spanLen, this.bambooMat);
          this.addBoxMesh(fixedCoord, floorY + wallH - lintelH * 0.5, mid, t, lintelH, spanLen, this.bambooMat);
          for (const dir of [-1, 1]) {
            const sc = mid + dir * (winW * 0.5 + sideW * 0.5);
            this.addBoxMesh(fixedCoord, floorY + wallH * 0.5, sc, t, wallH, sideW, this.bambooMat);
          }
          this.colliders.push({
            minX: fixedCoord - halfT,
            maxX: fixedCoord + halfT,
            minZ: spanStart,
            maxZ: spanEnd,
            minY: floorY,
            maxY: floorY + wallH,
          });
        }
      }
    };

    buildWallAxis('N', true, cz - hd, cx - hw, cx + hw);
    buildWallAxis('S', true, cz + hd, cx - hw, cx + hw);
    buildWallAxis('W', false, cx - hw, cz - hd, cz + hd);
    buildWallAxis('E', false, cx + hw, cz - hd, cz + hd);
  }

  private addTimberBrace(
    x0: number,
    y0: number,
    z0: number,
    x1: number,
    y1: number,
    z1: number,
    radius = 0.13
  ): void {
    const p0 = new THREE.Vector3(x0, y0, z0);
    const p1 = new THREE.Vector3(x1, y1, z1);
    const dir = p1.clone().sub(p0);
    const len = dir.length();
    if (len < 0.2) return;
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 1.12, len, 8), this.darkWoodMat);
    beam.position.copy(p0).add(p1).multiplyScalar(0.5);
    beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    beam.castShadow = true;
    beam.receiveShadow = true;
    this.group.add(beam);
  }

  private addTrunkCollar(x: number, floorY: number, z: number, radius = 0.62): void {
    const collar = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.09, 8, 16), this.darkWoodMat);
    collar.rotation.x = Math.PI * 0.5;
    collar.position.set(x, floorY + 0.05, z);
    collar.castShadow = true;
    this.group.add(collar);
  }

  private buildRoomDeckAndStilts(room: RoomInfo, supportMode: 'stilts' | 'hybrid' | 'branch' = 'stilts'): void {
    const hw = room.deckW * 0.5;
    const hd = room.deckD * 0.5;
    this.addBoxMesh(room.centerX, room.floorY - 0.14, room.centerZ, room.deckW, 0.28, room.deckD, this.woodMat);

    // Heavy under-deck timber perimeter girders (gives branch-mounted decks authentic carpentry)
    this.addBoxMesh(room.centerX, room.floorY - 0.38, room.centerZ - hd + 0.35, room.deckW - 0.3, 0.24, 0.22, this.darkWoodMat);
    this.addBoxMesh(room.centerX, room.floorY - 0.38, room.centerZ + hd - 0.35, room.deckW - 0.3, 0.24, 0.22, this.darkWoodMat);
    this.addBoxMesh(room.centerX - hw + 0.35, room.floorY - 0.38, room.centerZ, 0.22, 0.24, room.deckD - 0.3, this.darkWoodMat);
    this.addBoxMesh(room.centerX + hw - 0.35, room.floorY - 0.38, room.centerZ, 0.22, 0.24, room.deckD - 0.3, this.darkWoodMat);

    if (supportMode === 'stilts') {
      // Lower pavilion stilts down to sandy ground
      for (const sx of [-1, 0, 1]) {
        for (const sz of [-1, 1]) {
          if (sx === 0 && room.deckW < 7.5) continue;
          this.addStilt(room.centerX + sx * (hw - 0.35), room.centerZ + sz * (hd - 0.35), room.floorY - 0.2);
        }
      }
    } else if (supportMode === 'hybrid') {
      // Branch-cradled mid-level decks: only 2 outer helper posts + angled braces onto the cradling bough underneath
      this.addStilt(room.centerX - (hw - 0.45), room.centerZ + (hd - 0.45), room.floorY - 0.2);
      this.addStilt(room.centerX + (hw - 0.45), room.centerZ - (hd - 0.45), room.floorY - 0.2);
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          this.addTimberBrace(
            room.centerX + sx * (hw - 0.65),
            room.floorY - 0.36,
            room.centerZ + sz * (hd - 0.65),
            room.centerX + sx * 0.55,
            room.floorY - 1.35,
            room.centerZ + sz * 0.35,
            0.13
          );
        }
      }
    } else {
      // Pure branch-mounted high cabins (Rooms 5 & 6): ZERO ground stilts!
      // 4 heavy angled timber knee-braces bolting the deck corners directly onto the thick diagonal boughs
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          this.addTimberBrace(
            room.centerX + sx * (hw - 0.55),
            room.floorY - 0.36,
            room.centerZ + sz * (hd - 0.55),
            room.centerX + sx * 0.35,
            room.floorY - 1.55,
            room.centerZ + sz * 0.35,
            0.15
          );
        }
      }
    }

    this.decks.push({
      minX: room.centerX - hw,
      maxX: room.centerX + hw,
      minZ: room.centerZ - hd,
      maxZ: room.centerZ + hd,
      y: room.floorY,
      roomName: room.name,
    });
  }

  private buildSixRoomTreehouse(): void {
    // ── ROOM 1: Beach Pavilion (Level 1, open-air grand porch on stilts + back-west corner trunk) ──
    const r1 = TREEHOUSE_ROOMS_LOCAL[0]; // center (-5.2, -1.2), 9.2 x 7.2 -> X: [-9.8, -0.6], Z: [-4.8, 2.4]
    this.buildRoomDeckAndStilts(r1, 'stilts');
    this.addTrunkCollar(-9.5, r1.floorY, -4.5, 0.56);
    const r1WallH = 3.2;
    for (const sx of [-4.2, -2.0, 2.0, 4.2]) {
      for (const sz of [-3.2, 3.2]) {
        if (sx < -4.0 && sz < -3.0) continue;
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.14, r1WallH, 8), this.darkWoodMat);
        p.position.set(r1.centerX + sx, r1.floorY + r1WallH * 0.5, r1.centerZ + sz);
        p.castShadow = true;
        this.group.add(p);
      }
    }
    this.addThatchedRoof(r1.centerX, r1.floorY + r1WallH, r1.centerZ, r1.deckW + 1.4, r1.deckD + 1.4, 2.2, false);
    this.addRoomSign(r1.centerX, r1.floorY + r1WallH - 0.15, r1.centerZ + 3.65, 0, 'Room 1: Beachfront retreat');
    this.addLantern(r1.centerX - 2.0, r1.floorY + r1WallH - 0.55, r1.centerZ + 2.0);
    this.addLantern(r1.centerX + 2.0, r1.floorY + r1WallH - 0.55, r1.centerZ + 2.0);
    // Exact railing openings matching stair/landing handrails: South beach stair (x=-5.2), West Landing A (z=-1.6..1.2), East stair B (z=-1.6)
    this.addEdgeRailingsWithGaps(-9.8, 2.4, -0.6, 2.4, r1.floorY, [[0.2967, 0.7033]]);
    this.addEdgeRailingsWithGaps(-9.8, -4.8, -0.6, -4.8, r1.floorY, [[0.0, 0.10]]);
    this.addEdgeRailingsWithGaps(-9.8, -4.8, -9.8, 2.4, r1.floorY, [
      [0.0, 0.14],
      [0.4444, 0.8333],
    ]);
    this.addEdgeRailingsWithGaps(-0.6, -4.8, -0.6, 2.4, r1.floorY, [[0.2542, 0.6347]]);

    // ── ROOM 2: Bamboo Study (Level 2 Mid-West Cabin cradled by Bough 3 + West Balcony Trunk) ──
    const r2 = TREEHOUSE_ROOMS_LOCAL[1]; // center (-13.4, -9.6), 7.6 x 6.4 -> X: [-17.2, -9.6], Z: [-12.8, -6.4]
    this.buildRoomDeckAndStilts(r2, 'hybrid');
    this.addTrunkCollar(-16.8, r2.floorY, -6.8, 0.68);
    this.buildCabinWalls(r2.centerX, r2.centerZ, r2.floorY, 4.6, 3.6, 3.2, ['S', 'N']);
    this.addThatchedRoof(r2.centerX, r2.floorY + 3.2, r2.centerZ, 7.2, 6.0, 2.2, false);
    this.addRoomSign(r2.centerX, r2.floorY + 3.0, r2.centerZ + 1.92, 0, 'Room 2: Bamboo Study');
    this.addLantern(r2.centerX, r2.floorY + 2.65, r2.centerZ);
    this.addRoom2InteriorColliders();
    // Exact railing openings: South stair A (x=-13.4), North Landing C (x=-17.2..-14.6), trunk cutout at front-west corner
    this.addEdgeRailingsWithGaps(-17.2, -6.4, -9.6, -6.4, r2.floorY, [
      [0.0, 0.14],
      [0.3197, 0.6803],
    ]);
    this.addEdgeRailingsWithGaps(-17.2, -12.8, -9.6, -12.8, r2.floorY, [[0.0, 0.3421]]);
    this.addEdgeRailingsWithGaps(-17.2, -12.8, -17.2, -6.4, r2.floorY, [[0.84, 1.0]]);
    this.addEdgeRailingsWithGaps(-9.6, -12.8, -9.6, -6.4, r2.floorY, []);

    // ── ROOM 3: Lagoon Veranda (Level 2 Mid-East Cabin cradled by Bough 4 + East Balcony Trunk) ──
    const r3 = TREEHOUSE_ROOMS_LOCAL[2]; // center (8.2, -1.0), 8.0 x 6.6 -> X: [4.2, 12.2], Z: [-4.3, 2.3]
    this.buildRoomDeckAndStilts(r3, 'hybrid');
    this.addTrunkCollar(11.9, r3.floorY, -4.0, 0.62);
    this.buildCabinWalls(r3.centerX, r3.centerZ, r3.floorY, 4.8, 3.6, 3.2, ['W', 'S', 'N']);
    this.addThatchedRoof(r3.centerX, r3.floorY + 3.2, r3.centerZ, 7.4, 6.2, 2.0, false);
    // Exterior (+Z) face: "Room 3: Lagoon Veranda" | Interior (-Z) face: "Room 3: Subcutaneous Mycoses Lab"
    this.addRoomSign(
      r3.centerX,
      r3.floorY + 3.0,
      r3.centerZ + 1.92,
      0,
      'Room 3: Lagoon Veranda',
      undefined,
      'Room 3: Subcutaneous Mycoses Lab'
    );
    // Interior East-wall sign directly above the 8-bit Subcutaneous Lab Bench facing -X into Room 3
    this.addRoomSign(
      r3.centerX + 2.26,
      r3.floorY + 2.52,
      r3.centerZ,
      -Math.PI / 2,
      'Room 3: Subcutaneous Mycoses Lab'
    );
    this.addLantern(r3.centerX, r3.floorY + 2.65, r3.centerZ);
    // Exact railing openings: South beach stair (x=8.2), North stair D (x=8.4), West stair B (z=-1.6), trunk cutout at back-east corner
    this.addEdgeRailingsWithGaps(4.2, 2.3, 12.2, 2.3, r3.floorY, [[0.3163, 0.6838]]);
    this.addEdgeRailingsWithGaps(4.2, -4.3, 12.2, -4.3, r3.floorY, [
      [0.3538, 0.6963],
      [0.86, 1.0],
    ]);
    this.addEdgeRailingsWithGaps(4.2, -4.3, 4.2, 2.3, r3.floorY, [[0.2015, 0.6167]]);
    this.addEdgeRailingsWithGaps(12.2, -4.3, 12.2, 2.3, r3.floorY, [[0.0, 0.16]]);

    // ── ROOM 4: Banyan Heart Chamber (Level 2.5 Rear Hub cradled by Bough 5 behind the central trunk) ──
    const r4 = TREEHOUSE_ROOMS_LOCAL[3]; // center (0.6, -20.8), 7.8 x 6.6 -> X: [-3.3, 4.5], Z: [-24.1, -17.5]
    this.buildRoomDeckAndStilts(r4, 'hybrid');
    this.buildCabinWalls(r4.centerX, r4.centerZ, r4.floorY, 4.6, 3.6, 3.2, ['W', 'E', 'S']);
    this.addThatchedRoof(r4.centerX, r4.floorY + 3.2, r4.centerZ, 7.2, 6.2, 2.3, false);
    this.addRoomSign(r4.centerX, r4.floorY + 3.0, r4.centerZ + 1.92, 0, 'Room 4: Banyan Heart');
    this.addLantern(r4.centerX, r4.floorY + 2.65, r4.centerZ);
    // Wide railing openings: West canopy bridge (z=-20.8), East canopy bridge (z=-20.8)
    this.addEdgeRailingsWithGaps(-3.3, -17.5, 4.5, -17.5, r4.floorY, []);
    this.addEdgeRailingsWithGaps(-3.3, -24.1, 4.5, -24.1, r4.floorY, []);
    this.addEdgeRailingsWithGaps(-3.3, -24.1, -3.3, -17.5, r4.floorY, [[0.30909, 0.69091]]);
    this.addEdgeRailingsWithGaps(4.5, -24.1, 4.5, -17.5, r4.floorY, [[0.30909, 0.69091]]);

    // ── ROOM 5: Canopy Lookout (Level 3 High West Branch-Mounted Treehouse — ZERO ground stilts!) ──
    const r5 = TREEHOUSE_ROOMS_LOCAL[4]; // center (-6.2, -14.0), 6.4 x 6.2 -> X: [-9.4, -3.0], Z: [-17.1, -10.9]
    this.buildRoomDeckAndStilts(r5, 'branch');
    for (const sx of [-2.8, 2.8]) {
      for (const sz of [-2.7, 2.7]) {
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 3.2, 8), this.darkWoodMat);
        p.position.set(r5.centerX + sx, r5.floorY + 1.6, r5.centerZ + sz);
        this.group.add(p);
      }
    }
    this.addThatchedRoof(r5.centerX, r5.floorY + 3.2, r5.centerZ, 6.8, 6.6, 2.5, true);
    this.addRoomSign(r5.centerX, r5.floorY + 2.95, r5.centerZ + 2.95, 0, 'Room 5: Canopy Lookout');
    this.addLantern(r5.centerX, r5.floorY + 2.6, r5.centerZ);
    // Exact railing openings: West stair C (z=-14.5), North bridge to Room 4 (x=-6.2), East sky bridge to Room 6 (z=-15.8)
    this.addEdgeRailingsWithGaps(-9.4, -10.9, -3.0, -10.9, r5.floorY, []);
    this.addEdgeRailingsWithGaps(-9.4, -17.1, -3.0, -17.1, r5.floorY, [[0.303125, 0.696875]]);
    this.addEdgeRailingsWithGaps(-9.4, -17.1, -9.4, -10.9, r5.floorY, [[0.1984, 0.6403]]);
    this.addEdgeRailingsWithGaps(-3.0, -17.1, -3.0, -10.9, r5.floorY, [[0.02, 0.46]]);

    // ── ROOM 6: Cliffside Gazebo (Level 3 High East Branch-Mounted Treehouse — ZERO ground stilts!) ──
    const r6 = TREEHOUSE_ROOMS_LOCAL[5]; // center (8.4, -13.8), 6.4 x 6.2 -> X: [5.2, 11.6], Z: [-16.9, -10.7]
    this.buildRoomDeckAndStilts(r6, 'branch');
    this.addTrunkCollar(11.65, r6.floorY, -10.7, 0.54);
    for (const sx of [-2.8, 2.8]) {
      for (const sz of [-2.7, 2.7]) {
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 3.2, 8), this.darkWoodMat);
        p.position.set(r6.centerX + sx, r6.floorY + 1.6, r6.centerZ + sz);
        this.group.add(p);
      }
    }
    this.addThatchedRoof(r6.centerX, r6.floorY + 3.2, r6.centerZ, 6.8, 6.6, 2.5, true);
    // Exterior (+Z) face: "Room 6: Cliffside Gazebo" | Interior (-Z) face: "Room 6: Opportunistic Mycoses Sanctuary"
    this.addRoomSign(
      r6.centerX,
      r6.floorY + 2.95,
      r6.centerZ + 2.95,
      0,
      'Room 6: Cliffside Gazebo',
      undefined,
      'Room 6: Opportunistic Mycoses Sanctuary'
    );
    // Interior North beam sign facing +Z into Room 6 so players arriving from South stairs see the Sanctuary title immediately
    this.addRoomSign(
      r6.centerX,
      r6.floorY + 2.88,
      r6.centerZ - 2.82,
      0,
      'Room 6: Opportunistic Mycoses Sanctuary'
    );
    this.addLantern(r6.centerX, r6.floorY + 2.6, r6.centerZ);
    // Exact railing openings: South stair D (x=8.4), North bridge to Room 4 (x=7.8), West sky bridge to Room 5 (z=-15.6)
    this.addEdgeRailingsWithGaps(5.2, -10.7, 11.6, -10.7, r6.floorY, [
      [0.2859, 0.7141],
      [0.90, 1.0],
    ]);
    this.addEdgeRailingsWithGaps(5.2, -16.9, 11.6, -16.9, r6.floorY, [[0.209375, 0.603125]]);
    this.addEdgeRailingsWithGaps(5.2, -16.9, 5.2, -10.7, r6.floorY, [[0.02, 0.44]]);
    this.addEdgeRailingsWithGaps(11.6, -16.9, 11.6, -10.7, r6.floorY, [[0.90, 1.0]]);

    // ── WOODEN STAIRCASES & LANDINGS (orthogonal, flush, solidly supported, snag-free) ──
    // Beach -> Room 1 (wide grand entry stairs seated solidly into the sand)
    const beachStairY0 = getLocalTerrainHeight(-5.2, 5.6);
    this.addWoodenStairs(-5.2, 5.6, beachStairY0, -5.2, 2.4, r1.floorY, 3.6, 'Beach Stairs', { groundBase: true });
    for (const side of [-1, 1]) {
      const postX = -5.2 + side * 2.05;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 3.6, 8), this.darkWoodMat);
      post.position.set(postX, beachStairY0 + 1.7, 5.6);
      post.castShadow = true;
      this.group.add(post);
      this.addLantern(postX, beachStairY0 + 2.35, 5.6);
    }
    this.addBoxMesh(-5.2, beachStairY0 + 3.4, 5.6, 4.6, 0.22, 0.24, this.darkWoodMat, true);
    this.addBoxMesh(-5.2, beachStairY0 + 2.86, 5.6, 4.3, 0.16, 0.2, this.darkWoodMat, true);
    for (const sx of [-0.9, 0.9]) {
      this.addBoxMesh(-5.2 + sx, beachStairY0 + 3.13, 5.6, 0.14, 0.54, 0.18, this.darkWoodMat, true);
    }
    this.addRoomSign(-5.2, beachStairY0 + 3.13, 5.74, 0, 'TREEHOUSE ENTRANCE', 'Walk Up to Rooms 1-6');

    // Beach -> Room 3 (wide gentle eastern beach stairs seated solidly into the sand)
    const lagoonStairY0 = getLocalTerrainHeight(8.2, 6.8);
    this.addWoodenStairs(8.2, 6.8, lagoonStairY0, 8.2, 2.3, r3.floorY, 2.8, 'Lagoon Stairs', { groundBase: true });
    for (const side of [-1, 1]) {
      const postX = 8.2 + side * 1.65;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 2.4, 7), this.darkWoodMat);
      post.position.set(postX, lagoonStairY0 + 1.15, 6.8);
      this.group.add(post);
      this.addLantern(postX, lagoonStairY0 + 1.9, 6.8);
    }

    // West Landing A + Stairs A: Room 1 West -> solid timber landing -> straight North into Room 2 South
    this.addLandingPlatform(-14.77, -9.8, -1.6, 1.2, r1.floorY, r1.name);
    this.addRailingSegment(-14.77, 1.2, -9.8, 1.2, r1.floorY);
    this.addRailingSegment(-14.77, -1.6, -14.77, 1.2, r1.floorY);
    this.addRailingSegment(-12.03, -1.6, -9.8, -1.6, r1.floorY);
    this.addWoodenStairs(-13.4, -1.6, r1.floorY, -13.4, -6.4, r2.floorY, 2.6, 'West Stairs', { midStilts: true });

    // Stairs B: Room 1 East -> Room 3 West (gentle cross-courtyard stair)
    this.addWoodenStairs(-0.6, -1.6, r1.floorY, 4.2, -1.6, r3.floorY, 2.6, 'East Stairs', { midStilts: true });

    // North Landing C + Stairs C: Room 2 North -> solid timber landing -> straight East into Room 5 West
    this.addLandingPlatform(-17.2, -14.6, -15.87, -12.8, r2.floorY, r2.name);
    this.addRailingSegment(-17.2, -15.87, -17.2, -12.8, r2.floorY);
    this.addRailingSegment(-17.2, -15.87, -14.6, -15.87, r2.floorY);
    this.addRailingSegment(-14.6, -13.13, -14.6, -12.8, r2.floorY);
    this.addWoodenStairs(-14.6, -14.5, r2.floorY, -9.4, -14.5, r5.floorY, 2.6, 'Canopy Stairs', { midStilts: true });

    // Stairs D: Room 3 North -> Room 6 South (climbs straight up to the high east branch cabin!)
    this.addWoodenStairs(8.4, -4.3, r3.floorY, 8.4, -10.7, r6.floorY, 2.6, 'Gazebo Stairs', { midStilts: true });

    // ── SUSPENSION ROPE BRIDGES (weaving around the giant central trunk!) ──
    // High Canopy Sky Bridge: Room 5 East <-> Room 6 West (passes right behind the massive central trunk!)
    this.addRopeBridge(-3.0, -15.8, r5.floorY, 5.2, -15.6, r6.floorY, 2.4, 0.32, 'High Canopy Bridge');
    // West Banyan Bridge: Room 5 North <-> Room 4 West (smooth curved bridge flush into both deck edges)
    this.addCurvedRopeBridge(-6.2, -17.1, r5.floorY, 0, -1, -3.3, -20.8, r4.floorY, 1, 0, 2.4, 0.24, 'West Banyan Bridge');
    // East Banyan Bridge: Room 6 North <-> Room 4 East (smooth curved bridge flush into both deck edges)
    this.addCurvedRopeBridge(7.8, -16.9, r6.floorY, 0, -1, 4.5, -20.8, r4.floorY, -1, 0, 2.4, 0.24, 'East Banyan Bridge');
  }

  private addRoom2FungalPoster(loader: THREE.TextureLoader): void {
    const r2 = TREEHOUSE_ROOMS_LOCAL[1];
    const posterTex = loader.load('assets/textures/fungal_filament_poster.png');
    posterTex.colorSpace = THREE.SRGBColorSpace;
    posterTex.anisotropy = 4;

    const frameGroup = new THREE.Group();
    // Mounted flush on the solid East bamboo wall panel to the left of the workbench window, facing -X into Room 2
    frameGroup.position.set(-11.195, r2.floorY + 1.86, -10.88);
    frameGroup.rotation.y = -Math.PI * 0.5;

    const outerW = 0.692;
    const outerH = 0.530;
    const railW = 0.036;
    const frameD = 0.032;

    const frameMat = new THREE.MeshStandardMaterial({
      color: '#72d6cb',
      roughness: 0.40,
      metalness: 0.04,
    });
    const matBoardMat = new THREE.MeshStandardMaterial({
      color: '#f4efe2',
      roughness: 0.82,
      metalness: 0.0,
    });
    const artMat = new THREE.MeshStandardMaterial({
      map: posterTex,
      emissive: '#ffffff',
      emissiveMap: posterTex,
      emissiveIntensity: 0.14,
      roughness: 0.55,
      metalness: 0.0,
    });

    // Backing board
    const backing = new THREE.Mesh(new THREE.BoxGeometry(outerW - 0.01, outerH - 0.01, 0.012), this.darkWoodMat);
    backing.position.set(0, 0, 0.006);
    backing.castShadow = true;
    backing.receiveShadow = true;
    frameGroup.add(backing);

    // Cream gallery mat
    const matMesh = new THREE.Mesh(new THREE.PlaneGeometry(outerW - railW * 2, outerH - railW * 2), matBoardMat);
    matMesh.position.set(0, 0, 0.014);
    matMesh.receiveShadow = true;
    frameGroup.add(matMesh);

    // Luminous Cyan Filaments in Indigo Watercolor artwork (exact 1487x1058 aspect ratio)
    const artMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.560, 0.398), artMat);
    artMesh.position.set(0, 0, 0.017);
    frameGroup.add(artMesh);

    // 4 clean pastel-turquoise perimeter frame rails
    const topRail = new THREE.Mesh(new THREE.BoxGeometry(outerW, railW, frameD), frameMat);
    topRail.position.set(0, outerH * 0.5 - railW * 0.5, frameD * 0.5);
    topRail.castShadow = true;
    topRail.receiveShadow = true;

    const botRail = new THREE.Mesh(new THREE.BoxGeometry(outerW, railW, frameD), frameMat);
    botRail.position.set(0, -outerH * 0.5 + railW * 0.5, frameD * 0.5);
    botRail.castShadow = true;
    botRail.receiveShadow = true;

    const innerH = outerH - railW * 2;
    const leftRail = new THREE.Mesh(new THREE.BoxGeometry(railW, innerH, frameD), frameMat);
    leftRail.position.set(-outerW * 0.5 + railW * 0.5, 0, frameD * 0.5);
    leftRail.castShadow = true;
    leftRail.receiveShadow = true;

    const rightRail = new THREE.Mesh(new THREE.BoxGeometry(railW, innerH, frameD), frameMat);
    rightRail.position.set(outerW * 0.5 - railW * 0.5, 0, frameD * 0.5);
    rightRail.castShadow = true;
    rightRail.receiveShadow = true;

    frameGroup.add(topRail, botRail, leftRail, rightRail);
    this.group.add(frameGroup);
  }

  private addRoom2InteriorColliders(): void {
    const r2 = TREEHOUSE_ROOMS_LOCAL[1];
    const bx = LAB2_BENCH_LOCAL.x;
    const by = LAB2_BENCH_LOCAL.y;
    const bz = LAB2_BENCH_LOCAL.z;

    // East wall Microscope Lab Workbench collider (leaves ~2.9m clear central S-N walkway)
    this.colliders.push({
      minX: bx - 0.43,
      maxX: bx + 0.43,
      minZ: bz - 0.96,
      maxZ: bz + 0.96,
      minY: by,
      maxY: by + 1.45,
    });

    // Lab trash can collider tucked to the right of the workbench near the South-East corner
    this.colliders.push({
      minX: -11.72,
      maxX: -11.36,
      minZ: -8.42,
      maxZ: -8.06,
      minY: r2.floorY,
      maxY: r2.floorY + 0.55,
    });

    // Seafoam-blue rolling lab chair collider in front of workbench (leaves >2.1m clear walkway to West console)
    this.colliders.push({
      minX: -12.90,
      maxX: -12.42,
      minZ: -9.82,
      maxZ: -9.34,
      minY: r2.floorY,
      maxY: r2.floorY + 0.95,
    });

    // West wall slim side console collider (tucked against West wall, clear of S & N doorways)
    this.colliders.push({
      minX: -15.55,
      maxX: -15.09,
      minZ: r2.centerZ - 0.75,
      maxZ: r2.centerZ + 0.75,
      minY: r2.floorY,
      maxY: r2.floorY + 1.05,
    });
  }

  private buildPierAndDock(): void {
    const pierX = 1.2;
    const pierY = 1.42;
    const pierW = 3.2;

    // Gentle wooden entry ramp from sand onto pier
    this.addWoodenStairs(pierX, 3.0, getLocalTerrainHeight(pierX, 3.0), pierX, 4.6, pierY, pierW, 'Pier Ramp', {
      groundBase: true,
    });

    // Main wooden pier boardwalk extending out into turquoise lagoon (z=4.6 to 17.2)
    const pierLen = 12.6;
    const pierMidZ = 4.6 + pierLen * 0.5;
    this.addBoxMesh(pierX, pierY - 0.14, pierMidZ, pierW, 0.28, pierLen, this.woodMat);

    this.decks.push({
      minX: pierX - pierW * 0.5,
      maxX: pierX + pierW * 0.5,
      minZ: 4.5,
      maxZ: 17.2,
      y: pierY,
      roomName: 'Escape Boat Pier',
    });

    // Walkable deck surface on the moored escape boat so players can step aboard
    this.decks.push({
      minX: BOAT_MOOR_LOCAL.x - 1.45,
      maxX: BOAT_MOOR_LOCAL.x + 1.45,
      minZ: BOAT_MOOR_LOCAL.z - 2.6,
      maxZ: BOAT_MOOR_LOCAL.z + 2.6,
      y: 0.72,
      roomName: 'Purple Escape Boat',
    });

    // Lockbox pedestal collider on pier edge
    this.colliders.push({
      minX: LOCKBOX_LOCAL.x - 0.38,
      maxX: LOCKBOX_LOCAL.x + 0.38,
      minZ: LOCKBOX_LOCAL.z - 0.38,
      maxZ: LOCKBOX_LOCAL.z + 0.38,
      minY: pierY,
      maxY: pierY + 1.6,
    });

    // Pier pilings & bollards
    for (let z = 5.2; z <= 16.8; z += 2.3) {
      for (const side of [-1, 1]) {
        const px = pierX + side * (pierW * 0.5 - 0.22);
        const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 5.2, 8), this.darkWoodMat);
        piling.position.set(px, pierY - 2.0, z);
        piling.castShadow = true;
        this.group.add(piling);
      }
    }

    // Pier entrance sign (clean sans-serif!)
    const signPostL = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 2.4, 7), this.darkWoodMat);
    signPostL.position.set(pierX - 1.35, pierY + 1.15, 5.2);
    const signPostR = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 2.4, 7), this.darkWoodMat);
    signPostR.position.set(pierX + 1.35, pierY + 1.15, 5.2);
    this.group.add(signPostL, signPostR);
    this.addRoomSign(pierX, pierY + 2.25, 5.2, Math.PI, 'ESCAPE BOAT DOCK', '6-Digit Master Code Required');

    // Heavy iron mooring chain connecting the Locked Chain Box to the moored purple boat
    const chainPts = [
      new THREE.Vector3(LOCKBOX_LOCAL.x + 0.18, LOCKBOX_LOCAL.y + 1.12, LOCKBOX_LOCAL.z),
      new THREE.Vector3(3.4, 0.95, 15.8),
      new THREE.Vector3(4.3, 0.72, 16.4),
      new THREE.Vector3(BOAT_MOOR_LOCAL.x - 0.35, 1.18, BOAT_MOOR_LOCAL.z + 2.1),
    ];
    const chainCurve = new THREE.CatmullRomCurve3(chainPts);
    this.chainMesh = new THREE.Mesh(
      new THREE.TubeGeometry(chainCurve, 18, 0.06, 7, false),
      new THREE.MeshStandardMaterial({ color: '#39424d', metalness: 0.85, roughness: 0.35 })
    );
    this.chainMesh.castShadow = true;
    this.group.add(this.chainMesh);
  }

  public setBoatUnlockedVisual(unlocked: boolean): void {
    if (this.chainMesh) {
      this.chainMesh.visible = !unlocked;
    }
    if (this.lockboxGlowLight) {
      this.lockboxGlowLight.color.setHex(unlocked ? 0x8cff2e : 0xff4d5e);
    }
  }

  public sampleWalkableHeight(worldX: number, worldZ: number, currentFeetY: number): { y: number; roomName: string | null } {
    let bestY = getTerrainHeight(worldX, worldZ);
    let roomName: string | null = null;
    const stepUpAllowance = 1.15;

    const x = worldX - COVE2_ORIGIN.x;
    const z = worldZ - COVE2_ORIGIN.z;
    if (x < -22 || x > 22 || z < -30 || z > 24) {
      return { y: bestY, roomName: null };
    }

    for (const deck of this.decks) {
      if (x >= deck.minX - 0.28 && x <= deck.maxX + 0.28 && z >= deck.minZ - 0.28 && z <= deck.maxZ + 0.28) {
        if (deck.y <= currentFeetY + stepUpAllowance && deck.y >= bestY - 0.05) {
          bestY = deck.y;
          roomName = deck.roomName || null;
        }
      }
    }

    for (const ramp of this.ramps) {
      if (ramp.curvePoints && ramp.curvePoints.length >= 2) {
        const pts = ramp.curvePoints;
        let bestDistSq = Infinity;
        let bestRampY = 0;
        for (let i = 0; i < pts.length - 1; i++) {
          const a = pts[i];
          const b = pts[i + 1];
          const sdx = b.x - a.x;
          const sdz = b.z - a.z;
          const sLenSq = sdx * sdx + sdz * sdz;
          if (sLenSq < 1e-6) continue;
          const sLen = Math.sqrt(sLenSq);
          const rawT = ((x - a.x) * sdx + (z - a.z) * sdz) / sLenSq;
          const minT = i === 0 ? -0.58 / sLen : 0;
          const maxT = i === pts.length - 2 ? 1 + 0.58 / sLen : 1;
          if (rawT < minT || rawT > maxT) continue;
          const tc = THREE.MathUtils.clamp(rawT, 0, 1);
          const px = a.x + sdx * tc;
          const pz = a.z + sdz * tc;
          const dSq = (x - px) * (x - px) + (z - pz) * (z - pz);
          if (dSq < bestDistSq) {
            bestDistSq = dSq;
            bestRampY = THREE.MathUtils.lerp(a.y, b.y, tc);
          }
        }
        if (bestDistSq <= (ramp.halfWidth + 0.22) * (ramp.halfWidth + 0.22)) {
          if (bestRampY <= currentFeetY + stepUpAllowance && bestRampY >= bestY - 0.05) {
            bestY = bestRampY;
            if (!roomName && ramp.label) roomName = ramp.label;
          }
        }
        continue;
      }

      const dx = ramp.x1 - ramp.x0;
      const dz = ramp.z1 - ramp.z0;
      const lenSq = dx * dx + dz * dz;
      if (lenSq < 1e-4) continue;
      const len = Math.sqrt(lenSq);
      const extT = 0.58 / len;
      const t = ((x - ramp.x0) * dx + (z - ramp.z0) * dz) / lenSq;
      if (t < -extT || t > 1 + extT) continue;
      const tc = THREE.MathUtils.clamp(t, 0, 1);
      const projX = ramp.x0 + dx * tc;
      const projZ = ramp.z0 + dz * tc;
      const perpDist = Math.hypot(x - projX, z - projZ);
      if (perpDist <= ramp.halfWidth + 0.22) {
        const rampY = THREE.MathUtils.lerp(ramp.y0, ramp.y1, tc) - Math.sin(tc * Math.PI) * ramp.sag;
        if (rampY <= currentFeetY + stepUpAllowance && rampY >= bestY - 0.05) {
          bestY = rampY;
          if (!roomName && ramp.label) roomName = ramp.label;
        }
      }
    }

    return { y: bestY, roomName };
  }

  public resolveHorizontalCollisions(pos: THREE.Vector3, feetY: number, radius = 0.36): void {
    const lx0 = pos.x - COVE2_ORIGIN.x;
    const lz0 = pos.z - COVE2_ORIGIN.z;
    if (lx0 < -22 || lx0 > 22 || lz0 < -30 || lz0 > 24) return;

    let lx = lx0;
    let lz = lz0;
    const headY = feetY + 1.65;
    for (const box of this.colliders) {
      if (headY < box.minY + 0.12 || feetY > box.maxY - 0.15) continue;
      const closestX = THREE.MathUtils.clamp(lx, box.minX, box.maxX);
      const closestZ = THREE.MathUtils.clamp(lz, box.minZ, box.maxZ);
      const dx = lx - closestX;
      const dz = lz - closestZ;
      const distSq = dx * dx + dz * dz;
      if (distSq < radius * radius) {
        if (distSq > 1e-6) {
          const dist = Math.sqrt(distSq);
          const push = radius - dist;
          lx += (dx / dist) * push;
          lz += (dz / dist) * push;
        } else {
          // Inside box: push out along shallowest axis
          const penLeft = Math.abs(lx - box.minX);
          const penRight = Math.abs(box.maxX - lx);
          const penFront = Math.abs(lz - box.minZ);
          const penBack = Math.abs(box.maxZ - lz);
          const minPen = Math.min(penLeft, penRight, penFront, penBack);
          if (minPen === penLeft) lx = box.minX - radius;
          else if (minPen === penRight) lx = box.maxX + radius;
          else if (minPen === penFront) lz = box.minZ - radius;
          else lz = box.maxZ + radius;
        }
      }
    }

    // Keep players safely inside handrails on BOTH elevated wooden staircases AND rope bridges
    for (const ramp of this.ramps) {
      const isBridge = ramp.sag > 0;
      const isElevatedStair = Math.abs(ramp.y1 - ramp.y0) >= 0.35;
      if (!isBridge && !isElevatedStair) continue;

      if (ramp.curvePoints && ramp.curvePoints.length >= 2) {
        const pts = ramp.curvePoints;
        const segCount = pts.length - 1;
        let bestDistSq = Infinity;
        let bestProjX = 0;
        let bestProjZ = 0;
        let bestRampY = 0;
        let bestU = -1;
        for (let i = 0; i < segCount; i++) {
          const a = pts[i];
          const b = pts[i + 1];
          const sdx = b.x - a.x;
          const sdz = b.z - a.z;
          const sLenSq = sdx * sdx + sdz * sdz;
          if (sLenSq < 1e-6) continue;
          const tc = THREE.MathUtils.clamp(((lx - a.x) * sdx + (lz - a.z) * sdz) / sLenSq, 0, 1);
          const px = a.x + sdx * tc;
          const pz = a.z + sdz * tc;
          const dSq = (lx - px) * (lx - px) + (lz - pz) * (lz - pz);
          if (dSq < bestDistSq) {
            bestDistSq = dSq;
            bestProjX = px;
            bestProjZ = pz;
            bestRampY = THREE.MathUtils.lerp(a.y, b.y, tc);
            bestU = (i + tc) / segCount;
          }
        }
        if (bestU > 0.04 && bestU < 0.96) {
          const ox = lx - bestProjX;
          const oz = lz - bestProjZ;
          const perpDist = Math.hypot(ox, oz);
          const maxLateral = Math.max(0.45, ramp.halfWidth - 0.24);
          if (perpDist > maxLateral && perpDist < ramp.halfWidth + 0.55) {
            if (Math.abs(feetY - bestRampY) < 0.9) {
              const scale = maxLateral / perpDist;
              lx = bestProjX + ox * scale;
              lz = bestProjZ + oz * scale;
            }
          }
        }
        continue;
      }

      const dx = ramp.x1 - ramp.x0;
      const dz = ramp.z1 - ramp.z0;
      const lenSq = dx * dx + dz * dz;
      if (lenSq < 1e-4) continue;
      const t = ((lx - ramp.x0) * dx + (lz - ramp.z0) * dz) / lenSq;
      if (t <= 0.04 || t >= 0.96) continue;
      const projX = ramp.x0 + dx * t;
      const projZ = ramp.z0 + dz * t;
      const ox = lx - projX;
      const oz = lz - projZ;
      const perpDist = Math.hypot(ox, oz);
      const maxLateral = Math.max(0.45, ramp.halfWidth - 0.24);
      if (perpDist > maxLateral && perpDist < ramp.halfWidth + 0.55) {
        const rampY = THREE.MathUtils.lerp(ramp.y0, ramp.y1, t) - Math.sin(t * Math.PI) * ramp.sag;
        const aboveGround = isBridge || rampY > getLocalTerrainHeight(projX, projZ) + 0.35;
        if (aboveGround && Math.abs(feetY - rampY) < 0.9) {
          const scale = maxLateral / perpDist;
          lx = projX + ox * scale;
          lz = projZ + oz * scale;
        }
      }
    }

    pos.x = lx + COVE2_ORIGIN.x;
    pos.z = lz + COVE2_ORIGIN.z;
  }

  public update(time: number, boatEscapeT: number): void {
    // Escape boat gentle bobbing or sailing out to sea!
    if (boatEscapeT > 0) {
      const sailDist = Math.pow(boatEscapeT, 1.42) * 44;
      const bowLift = -Math.sin(Math.min(1, boatEscapeT * 2.2) * Math.PI * 0.5) * 0.075;
      this.boatGroup.position.set(
        BOAT_MOOR_LOCAL.x + Math.sin(boatEscapeT * 2.4) * 1.25,
        BOAT_MOOR_LOCAL.y + Math.sin(time * 3.8) * 0.065 + Math.min(0.14, boatEscapeT * 0.18),
        BOAT_MOOR_LOCAL.z + sailDist
      );
      this.boatGroup.rotation.y = Math.PI * 0.03 + Math.sin(boatEscapeT * 2.0) * 0.06;
      this.boatGroup.rotation.z = Math.sin(time * 3.0) * 0.032;
      this.boatGroup.rotation.x = bowLift + Math.cos(time * 2.6) * 0.015;
    } else {
      this.boatGroup.position.set(
        BOAT_MOOR_LOCAL.x,
        BOAT_MOOR_LOCAL.y + Math.sin(time * 2.1) * 0.07,
        BOAT_MOOR_LOCAL.z
      );
      this.boatGroup.rotation.z = Math.sin(time * 1.7) * 0.035;
      this.boatGroup.rotation.x = Math.cos(time * 1.4) * 0.02;
    }

    // Subtle rising sizzling steam wisps & warm ember pulse on the Room 1 Mookata feast when unlocked
    if (this.room1FeastUnlocked) {
      for (const w of this.mookataSteamWisps) {
        const cycle = (time * 0.42 + w.phase) % 1.0;
        w.mesh.position.set(
          w.ox + Math.sin(time * 2.2 + w.phase * 6.28) * 0.035,
          0.34 + cycle * 0.42,
          w.oz - 0.02 + Math.cos(time * 1.9 + w.phase * 6.28) * 0.03
        );
        const sc = 0.65 + cycle * 1.15;
        w.mesh.scale.setScalar(sc);
        const mat = w.mesh.material as THREE.MeshBasicMaterial;
        mat.opacity = Math.sin(cycle * Math.PI) * 0.34;
      }
      if (this.mookataEmberLight) {
        this.mookataEmberLight.intensity = 0.9 + Math.sin(time * 7.5) * 0.14;
      }
    }

    // Gentle tropical ocean breeze billowing the white lacey curtains in Room 4 once unlocked.
    // Because curtains hang along -Y from their top pivot, negative rotation.x swings the hem
    // toward local +Z (inward into the room, away from the bamboo wall and bed posts).
    if (this.room4BedroomUnlocked) {
      for (const c of this.room4CurtainPivots) {
        c.pivot.rotation.x = -(c.swayBaseX + Math.sin(time * 1.35 + c.phase) * c.swayAmpX);
        c.pivot.rotation.z = c.baseRotZ + Math.cos(time * 1.1 + c.phase * 1.3) * c.swayAmpZ;
      }
      if (this.room4BedroomLight) {
        this.room4BedroomLight.intensity = 1.12 + Math.sin(time * 2.4) * 0.08;
      }
    }

    // Subtle, relaxing tropical breeze sway on the Room 5 coastal hanging swing daybed
    // (±0.020 rad ≈ ±1.15°, ~5.5cm max excursion — stays well clear of railing, posts, stairs & branches)
    if (this.room5SwingBody) {
      const swayAngle = Math.sin(time * 1.15) * 0.024 + Math.sin(time * 0.48 + 1.2) * 0.006;
      const avgRopeLen = 2.104;
      const dx = Math.sin(swayAngle) * avgRopeLen;
      const dy = (1 - Math.cos(swayAngle)) * avgRopeLen;
      this.room5SwingBody.position.set(
        this.room5SwingBasePos.x + dx,
        this.room5SwingBasePos.y + dy,
        this.room5SwingBasePos.z
      );
      this.room5SwingBody.rotation.z = swayAngle * 0.22;
      for (const r of this.room5SwingRopes) {
        r.pivot.rotation.z = Math.atan2(dx, r.ropeLen);
      }
    }
  }
}
