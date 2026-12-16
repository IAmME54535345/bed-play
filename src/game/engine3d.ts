import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  type ActorModelRig,
  applyAvatarToActorRig,
  applyAvatarToViewModel,
  applyMinecraftBotSkin,
  createActorModelRig,
  createBedModel,
  createBiomeCornerPillarModel,
  createCastleHallDecorGroup,
  createFirstPersonViewModel,
  createForgeModel,
  createIslandUndersideGroup,
  createLobbyStationModel,
  createNpcModel,
  createSharedAssets3D,
  createSkyDome,
  createTeamCornerBannerModel,
  type FirstPersonViewModel,
  getColorHexCached,
  setRigNameTag,
  type SharedAssets3D,
  syncActorEquipmentVisuals,
} from './assets3d';
import { SoundEngine } from './audio';
import {
  type BannedPlayerRecord,
  canRoleAdminBan,
  canRoleBuildLobby,
  type CastleBuildEdits,
  clearCastleBuildEdits,
  createCastleBuilderHotbar,
  isPlayerNameBanned,
  loadBannedPlayers,
  loadCastleBuildEdits,
  loadPrivilegeRole,
  PRIVILEGE_ROLES,
  type PrivilegeRole,
  saveCastleBuildEdits,
  savePrivilegeRole,
} from './admin';
import {
  type AvatarConfig,
  getMinecraftBotSkin,
  loadAvatarConfig,
  pickRandomBotName,
} from './avatar';
import { classifyHeldItem, computeViewModelPose } from './items3d';
import {
  computeLookDelta,
  type GamepadGameplayState,
  mapGamepadToGameplayState,
  pollFirstActiveGamepad,
  snapshotButtonStates,
  triggerControllerRumble,
} from './gamepad';
import { STANDARD_KIT } from './kits';
import { getSeasonLevelProgress, loadSeasonProfile } from './levels';
import { loadPlayerName } from './net';
import { loadRankProfile } from './rank';
import { buildLobbyLeaderboardEntries } from './rewards';
import type {
  LobbyPlayerState,
  LobbyPoseInput,
  MatchStartedPayload,
  NetActorState,
  OnlineTransport,
  ServerToClientMsg,
} from './netProtocol';
import {
  type ArenaBaseRect,
  BASE_Y,
  buildArenaMap,
  buildLobbyMap,
  fillVoxelOccupancyGrid,
  GAME_MODES,
  inBounds,
  isVoxelOccludedInGrid,
  MAP_DEPTH,
  MAP_HEIGHT_Y,
  MAP_THEMES,
  MAP_WIDTH,
  VOXEL_POOL_CAPACITIES as POOL_CAPACITIES,
  voxelKey,
} from './map';
import {
  applyActorJump,
  applyDamageToActor,
  blockKindFromSlot,
  canPlaceVoxelAt,
  checkVictoryCondition,
  computeBowDamage,
  computeMeleeDamage,
  computeMiningRate,
  computeThirdPersonCameraOffset,
  createActorFromKit,
  cycleCameraMode,
  destroyBed,
  findBlockPlacementTarget,
  findClosestLobbyStation,
  getMatchProgression,
  getTeamSpawnOffset,
  handleActorDeath,
  hasActorMeleeLineOfSight,
  hasSupportBelowActor,
  hasVoxelLineOfSight,
  isActorAtAnyBase,
  isPointOverWalkableGround,
  MATCH_DURATION_SECONDS,
  organizeHotbar,
  placeVoxelAt,
  resolveTimeoutWinner,
  stepActorRegeneration,
  syncOreHotbarSlots,
  swapHotbarSlots,
} from './rules';
import { type GameSettings, loadSettings } from './settings';
import {
  addHotbarItem,
  purchaseShopItem,
  purchaseTeamTrap,
  purchaseTeamUpgrade,
  SHOP_ITEMS,
} from './shop';
import type {
  Actor,
  BlockKind,
  BotPolicy,
  CameraMode,
  GameMode,
  GamePhase,
  GeneratorNode,
  HudSnapshot,
  KillFeedEntry,
  KitConfig,
  LobbyInteractKind,
  LobbyStationSpec,
  MapThemeId,
  Projectile,
  ResourceDrop,
  ResourceType,
  ShopItem,
  TeamId,
  TeamState,
  TeamUpgradeId,
  TntEntity,
  TrapId,
  VoxelBlock,
} from './types';

interface Particle3D {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  size: number;
  colorHex: number;
  life: number;
  maxLife: number;
}

interface Cloud3D {
  speed: number;
  x: number;
  y: number;
  z: number;
  scale: number;
}

interface VoxelRayHit {
  vx: number;
  vy: number;
  vz: number;
  nx: number;
  ny: number;
  nz: number;
  dist: number;
  block: VoxelBlock;
}

const PARTICLE_POOL_SIZE = 320;
const MAX_DROPS = 96;

// Pre-allocated scratch helpers (zero-GC render loop)
const _vec3 = new THREE.Vector3();
const _vec3b = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3(1, 1, 1);
const _color = new THREE.Color();
const _euler = new THREE.Euler();

function detectSoftwareWebGL(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class BedWarsEngine3D {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;
  private assets: SharedAssets3D;
  private envMap: THREE.Texture;

  private voxelPools = new Map<BlockKind, THREE.InstancedMesh>();
  private particleMesh!: THREE.InstancedMesh;
  private dropMeshes!: Record<ResourceType, THREE.InstancedMesh>;
  private blockOutline!: THREE.LineSegments;
  private crackOverlayMesh!: THREE.Mesh;
  private hemiLight!: THREE.HemisphereLight;
  private dirLight!: THREE.DirectionalLight;
  private rimLight!: THREE.DirectionalLight;
  private skyDome!: THREE.Mesh;
  private viewModel!: FirstPersonViewModel;

  private bedGroups = new Map<TeamId, THREE.Group>();
  private forgeVisuals: Array<{
    group: THREE.Group;
    crystal: THREE.Mesh;
    ring: THREE.Mesh;
    baseY: number;
    phase: number;
  }> = [];
  private shopNpcs: Array<{ team: TeamId; role: 'shop' | 'upgrades'; x: number; y: number; z: number; group: THREE.Group }> = [];
  private lobbyStations: LobbyStationSpec[] = [];
  private lobbyStationVisuals: Array<{
    spec: LobbyStationSpec;
    group: THREE.Group;
    ringMesh: THREE.Mesh;
    portalCore?: THREE.Mesh;
  }> = [];
  private lobbyPortalPos = { x: 17.5, y: BASE_Y, z: 5.5 };
  private lobbySpawnTile = { x: 17, y: BASE_Y, z: 25 };
  private activeLobbyTarget: LobbyStationSpec | null = null;
  private lastPushedLobbyTargetId: string | null = null;
  private lobbySelectedMode: GameMode = 'solo';
  private lobbyPortalCooldown = 0;
  private lobbyMenuOpen = false;
  private actorRigs = new Map<string, ActorModelRig>();
  private projectileMeshes = new Map<number, THREE.Mesh>();
  private tntMeshes = new Map<number, THREE.Mesh>();
  private cloudMesh!: THREE.InstancedMesh;
  private cloudData: Cloud3D[] = [];
  private worldDecorGroup = new THREE.Group();
  private dynamicGroup = new THREE.Group();

  private projGeoFireball!: THREE.SphereGeometry;
  private projGeoPearl!: THREE.SphereGeometry;
  private projGeoEgg!: THREE.SphereGeometry;
  private projGeoArrow!: THREE.CylinderGeometry;
  private projMatFireball!: THREE.MeshStandardMaterial;
  private projMatPearl!: THREE.MeshStandardMaterial;
  private projMatEgg!: THREE.MeshStandardMaterial;
  private projMatArrow!: THREE.MeshStandardMaterial;
  private tntGeo!: THREE.BoxGeometry;

  public sound = new SoundEngine();

  private phase: GamePhase = 'title';
  private cameraMode: CameraMode = 'first_person';
  private outcome: 'victory' | 'defeat' | null = null;
  private currentMode: GameMode = 'solo';
  private currentMapTheme: MapThemeId = 'skyforge';
  private arenaWidth = MAP_WIDTH;
  private arenaDepth = MAP_DEPTH;
  private arenaCenterX = 22.5;
  private arenaCenterZ = 22.5;
  private arenaBaseSize = 11;
  private arenaMidSize = 9;
  private arenaDiamondSize = 5;
  private activeTeams: TeamId[] = ['red', 'blue', 'green', 'yellow', 'purple'];
  private baseRects: ArenaBaseRect[] = [];
  private midRect = { x: 18, z: 18, w: 9, d: 9 };
  private diamondCenters: Array<{ id: string; x: number; z: number }> = [];
  private voxels = new Map<string, VoxelBlock>();
  private teams!: Record<TeamId, TeamState>;
  private generators: GeneratorNode[] = [];
  private drops: ResourceDrop[] = [];
  private actors: Actor[] = [];
  private projectiles: Projectile[] = [];
  private tnts: TntEntity[] = [];
  private particles: Particle3D[] = [];
  private particleHead = 0;

  private nextId = 1;
  private matchTime = 0;
  private bedsAutoBroken = false;
  private suddenDeathStarted = false;
  private suddenDeathTimer = 0;
  private lastWarningSecond = -1;
  private lastDiamondTier = 1;
  private lastEmeraldTier = 1;
  private hitstopTimer = 0;
  private trauma = 0;
  private worldMeshDirty = true;
  private worldMeshUrgent = true;
  private lastWorldSyncMs = 0;
  private occGrid = new Uint8Array(0);
  private voxelCoordCache = new Map<string, number>();
  private prevVoxelCounts = new Map<BlockKind, number>();
  private prevDropCounts: Record<ResourceType, number> = {
    iron: 0,
    gold: 0,
    diamond: 0,
    emerald: 0,
  };
  private prevParticleCount = 0;
  private arenaBaseRectsDto: HudSnapshot['baseRects'] = [];
  private arenaDiamondCentersDto: HudSnapshot['diamondCenters'] = [];
  private lastFpVisualSig = '';
  private modalCoverOpen = false;
  private needsStaticRedraw = true;
  private pointerLocked = false;
  private tourAngle = 0.65;

  private keysPressed = new Set<string>();
  private lastWPressTime = 0;
  private sprintToggled = false;
  private mouseDownLeft = false;
  private mouseDownRight = false;
  private rightBuildRepeatTimer = 0;
  private lastMouseX = 0;
  private lastMouseY = 0;
  private draggingLook = false;
  private prevGamepadButtons: boolean[] = [];
  private padEdgePrevButtons: boolean[] = [];
  private padLatchedPresses: boolean[] = new Array<boolean>(20).fill(false);
  private padEdgeRafId = 0;
  private activeGamepad: Gamepad | null = null;
  private padState: GamepadGameplayState | null = null;
  private padSneakToggled = false;
  private padSprintToggled = false;
  private shopMode: 'none' | 'items' | 'upgrades' | 'inventory' | 'settings' = 'none';
  private settings: GameSettings = loadSettings();
  private localTeam: TeamId = 'red';
  private localPlayerId = 'player';
  private onlineNet: OnlineTransport | null = null;
  private onlineRoomCode?: string;
  private remoteInterp = new Map<
    string,
    { x: number; y: number; z: number; yaw: number; pitch: number; vx: number; vz: number }
  >();
  private remoteAvatars = new Map<string, AvatarConfig>();
  private lastPoseSendMs = 0;
  private selectedKit: KitConfig = STANDARD_KIT;
  private playerAvatar: AvatarConfig = loadAvatarConfig();
  private privilegeRole: PrivilegeRole = 'player';
  private castleBuildEdits: CastleBuildEdits = loadCastleBuildEdits();
  private bannedPlayers: BannedPlayerRecord[] = loadBannedPlayers();
  private lobbyFlyMode = false;
  private godMode = false;
  private frozenBots = false;
  private lastJumpPressTime = 0;

  private activeMineKey: string | null = null;
  private activeMineProgress = 0;
  private activeMineMax = 1;
  private hitConfirmTimer = 0;
  private lastPlayerHeldKey = '';
  private lastStepCount = 0;
  private lastMineSoundAt = 0;
  private lastTntFuseAt = 0;
  private lastRegenParticleAt = 0;

  private stats = {
    kills: 0,
    finalKills: 0,
    bedsBroken: 0,
    blocksPlaced: 0,
    deaths: 0,
  };

  private titleAlert: { title: string; subtitle: string; color: string; id: number } | null = null;
  private titleAlertTimer = 0;
  private killFeed: KillFeedEntry[] = [];
  private lastHudPush = 0;
  private frameId = 0;
  private lastFrameTime = 0;
  private destroyed = false;
  private contextLost = false;

  private onHudUpdate: (snap: HudSnapshot) => void;
  private onOpenShop: (mode: 'items' | 'upgrades' | 'inventory' | 'settings' | 'toggle') => void;
  private onTogglePause: () => void;
  private onLobbyInteract?: (action: LobbyInteractKind) => void;
  private onToggleLobbyMenu?: () => void;
  private onToggleAdmin?: () => void;

  private resizeObserver: ResizeObserver;
  private viewportW = 1440;
  private viewportH = 900;

  constructor(
    container: HTMLElement,
    callbacks: {
      onHudUpdate: (snap: HudSnapshot) => void;
      onOpenShop: (mode: 'items' | 'upgrades' | 'inventory' | 'settings' | 'toggle') => void;
      onTogglePause: () => void;
      onLobbyInteract?: (action: LobbyInteractKind) => void;
      onToggleLobbyMenu?: () => void;
      onToggleAdmin?: () => void;
    },
  ) {
    this.container = container;
    this.onHudUpdate = callbacks.onHudUpdate;
    this.onOpenShop = callbacks.onOpenShop;
    this.onTogglePause = callbacks.onTogglePause;
    this.onLobbyInteract = callbacks.onLobbyInteract;
    this.onToggleLobbyMenu = callbacks.onToggleLobbyMenu;
    this.onToggleAdmin = callbacks.onToggleAdmin;
    this.cameraMode = this.settings.cameraPerspective;
    this.sound.setVolume(this.settings.masterVolume);
    this.sound.setMusicVolume(this.settings.musicVolume);
    this.sound.setSfxVolume(this.settings.sfxVolume);
    this.sound.setMusicEnabled(this.settings.musicEnabled);
    this.sound.setMuted(this.settings.muted);

    this.isSoftwareGl = detectSoftwareWebGL();
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1 * (this.settings.brightness ?? 1.0);
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.5),
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    const domEl = this.renderer.domElement;
    domEl.dataset.testid = 'bedwars-canvas';
    domEl.tabIndex = 0;
    domEl.className = 'block h-full w-full outline-none cursor-crosshair';
    this.container.appendChild(domEl);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x63a4ff);
    this.scene.fog = new THREE.FogExp2(0x63a4ff, 0.0055);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envMap = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.envMap;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(75, 16 / 9, 0.1, 420);
    this.camera.rotation.order = 'YXZ';
    this.scene.add(this.camera);

    this.assets = createSharedAssets3D(this.renderer, this.isSoftwareGl);

    this.viewModel = createFirstPersonViewModel(this.assets);
    applyAvatarToViewModel(this.viewModel, this.playerAvatar, this.assets, () => {
      this.needsStaticRedraw = true;
    });
    this.camera.add(this.viewModel.root);
    this.viewModel.root.visible = false;

    this.setupLightingAndSky();
    this.setupVoxelAndEntityPools();
    this.setupClouds();

    this.scene.add(this.worldDecorGroup);
    this.scene.add(this.dynamicGroup);

    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: 0,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        size: 0.12,
        colorHex: 0xffffff,
        life: 0,
        maxLife: 1,
      });
    }

    this.initLobby(STANDARD_KIT, 'solo', GAME_MODES.solo.defaultMap);
    (window as unknown as { __bedwars?: BedWarsEngine3D }).__bedwars = this;
    this.syncMusicState();

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);
    this.handleResize();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.lastFrameTime = performance.now();
    this.startGamepadEdgeSampler();
    this.tick();
  }

  private setupLightingAndSky(): void {
    this.skyDome = createSkyDome(this.assets);
    this.scene.add(this.skyDome);

    this.hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x334155, 1.25);
    this.scene.add(this.hemiLight);

    this.dirLight = new THREE.DirectionalLight(0xfff5de, 2.3);
    this.dirLight.position.set(36, 48, 28);
    this.dirLight.castShadow = !this.isSoftwareGl;
    this.dirLight.shadow.mapSize.set(1024, 1024);
    this.dirLight.shadow.camera.near = 5;
    this.dirLight.shadow.camera.far = 110;
    const d = 32;
    this.dirLight.shadow.camera.left = -d;
    this.dirLight.shadow.camera.right = d;
    this.dirLight.shadow.camera.top = d;
    this.dirLight.shadow.camera.bottom = -d;
    this.dirLight.shadow.bias = -0.0005;
    this.dirLight.shadow.normalBias = 0.02;
    this.scene.add(this.dirLight);
    this.scene.add(this.dirLight.target);

    this.rimLight = new THREE.DirectionalLight(0x93c5fd, 0.55);
    this.rimLight.position.set(-28, 18, -28);
    this.scene.add(this.rimLight);
  }

  private setupVoxelAndEntityPools(): void {
    const unitCubeGeo = new THREE.BoxGeometry(1, 1, 1);
    const ladderGeo = new THREE.BoxGeometry(0.92, 0.98, 0.92);
    this.assets.geometries.push(unitCubeGeo, ladderGeo);

    const kinds = Object.keys(POOL_CAPACITIES) as BlockKind[];
    for (const kind of kinds) {
      const cap = POOL_CAPACITIES[kind];
      const geo =
        kind === 'ladder'
          ? ladderGeo
          : kind === 'grass'
            ? this.assets.grassBlockGeo
            : kind === 'oak_log'
              ? this.assets.oakLogBlockGeo
              : unitCubeGeo;
      const mat = this.assets.blockMats[kind];
      const mesh = new THREE.InstancedMesh(geo, mat, cap);
      mesh.frustumCulled = true;
      mesh.castShadow =
        kind === 'wool' ||
        kind === 'wood' ||
        kind === 'oak_log' ||
        kind === 'clay' ||
        kind === 'endstone' ||
        kind === 'obsidian' ||
        kind === 'quartz' ||
        kind === 'stone_bricks' ||
        kind === 'ice_bricks' ||
        kind === 'sandstone' ||
        kind === 'red_sandstone' ||
        kind === 'gold_block' ||
        kind === 'purpur_block' ||
        kind === 'nether_bricks' ||
        kind === 'lantern';
      mesh.receiveShadow = true;
      if (kind === 'wool' || kind === 'clay') {
        _color.setHex(0xffffff);
        mesh.setColorAt(0, _color);
      }
      mesh.count = 0;
      this.scene.add(mesh);
      this.voxelPools.set(kind, mesh);
    }

    // Minecraft block selection outline
    const edgeGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.008, 1.008, 1.008));
    const edgeMat = new THREE.LineBasicMaterial({
      color: 0x0f172a,
      transparent: true,
      opacity: 0.92,
    });
    this.assets.geometries.push(edgeGeo);
    this.assets.materials.push(edgeMat);
    this.blockOutline = new THREE.LineSegments(edgeGeo, edgeMat);
    this.blockOutline.visible = false;
    this.scene.add(this.blockOutline);

    // Mining crack overlay mesh
    const crackGeo = new THREE.BoxGeometry(1.014, 1.014, 1.014);
    this.assets.geometries.push(crackGeo);
    this.crackOverlayMesh = new THREE.Mesh(crackGeo, this.assets.crackMaterials[0]);
    this.crackOverlayMesh.visible = false;
    this.scene.add(this.crackOverlayMesh);

    // Particle pool
    const partGeo = new THREE.BoxGeometry(1, 1, 1);
    const partMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.assets.geometries.push(partGeo);
    this.assets.materials.push(partMat);
    this.particleMesh = new THREE.InstancedMesh(partGeo, partMat, PARTICLE_POOL_SIZE);
    this.particleMesh.frustumCulled = false;
    this.particleMesh.count = 0;
    this.scene.add(this.particleMesh);

    // Resource drops pools (3D Minecraft Iron/Gold Ingots & Diamond/Emerald Gems)
    const mkDropPool = (geo: THREE.BufferGeometry, mat: THREE.Material) => {
      const m = new THREE.InstancedMesh(geo, mat, MAX_DROPS);
      m.frustumCulled = false;
      m.count = 0;
      this.scene.add(m);
      return m;
    };
    this.dropMeshes = {
      iron: mkDropPool(this.assets.itemGeos.ironIngot, this.assets.voxelItemMetalMat),
      gold: mkDropPool(this.assets.itemGeos.goldIngot, this.assets.voxelItemMetalMat),
      diamond: mkDropPool(this.assets.itemGeos.diamondGem, this.assets.voxelItemGemMat),
      emerald: mkDropPool(this.assets.itemGeos.emeraldGem, this.assets.voxelItemGemMat),
    };

    // Shared projectile & TNT geometries/materials
    this.projGeoFireball = new THREE.SphereGeometry(0.24, 10, 8);
    this.projGeoPearl = new THREE.SphereGeometry(0.18, 10, 8);
    this.projGeoEgg = new THREE.SphereGeometry(0.16, 8, 8);
    this.projGeoArrow = new THREE.CylinderGeometry(0.035, 0.035, 0.72, 6);
    this.projGeoArrow.rotateX(Math.PI / 2);

    this.projMatFireball = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.2,
      roughness: 0.2,
    });
    this.projMatPearl = new THREE.MeshStandardMaterial({
      color: 0x7c3aed,
      emissive: 0xa78bfa,
      emissiveIntensity: 0.9,
      roughness: 0.15,
    });
    this.projMatEgg = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.5 });
    this.projMatArrow = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.35,
    });
    this.tntGeo = this.assets.tntBlockGeo;

    this.assets.geometries.push(
      this.projGeoFireball,
      this.projGeoPearl,
      this.projGeoEgg,
      this.projGeoArrow,
    );
    this.assets.materials.push(
      this.projMatFireball,
      this.projMatPearl,
      this.projMatEgg,
      this.projMatArrow,
    );
  }

  private setupClouds(): void {
    this.cloudMesh = new THREE.InstancedMesh(this.assets.cloudGeo, this.assets.cloudMat, 16);
    this.cloudMesh.frustumCulled = false;
    _quat.identity();
    for (let i = 0; i < 16; i++) {
      const x = Math.random() * 85 - 20;
      const y = -4 - Math.random() * 9;
      const z = Math.random() * 85 - 20;
      const scale = 1.1 + Math.random() * 0.8;
      this.cloudData.push({ speed: 0.65 + Math.random() * 1.1, x, y, z, scale });
      _vec3.set(x, y, z);
      _scale.setScalar(scale);
      _mat4.compose(_vec3, _quat, _scale);
      this.cloudMesh.setMatrixAt(i, _mat4);
    }
    this.cloudMesh.instanceMatrix.needsUpdate = true;
    this.scene.add(this.cloudMesh);
  }

  private handleResize(): void {
    const rect = this.container.getBoundingClientRect();
    this.viewportW = Math.max(320, Math.floor(rect.width));
    this.viewportH = Math.max(240, Math.floor(rect.height));
    this.camera.aspect = this.viewportW / this.viewportH;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(this.viewportW, this.viewportH, false);
    this.needsStaticRedraw = true;
  }

  private handleAudioUnlock = (): void => {
    this.sound.unlock();
  };

  private bindEvents(): void {
    const dom = this.renderer.domElement;
    window.addEventListener('pointerdown', this.handleAudioUnlock, { passive: true });
    window.addEventListener('touchstart', this.handleAudioUnlock, { passive: true });
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    document.addEventListener('visibilitychange', this.handleVisibility);
    document.addEventListener('pointerlockchange', this.handlePointerLockChange);
    dom.addEventListener('mousemove', this.handleMouseMove);
    dom.addEventListener('mousedown', this.handleMouseDown);
    window.addEventListener('mouseup', this.handleMouseUp);
    dom.addEventListener('contextmenu', this.handleContextMenu);
    dom.addEventListener('wheel', this.handleWheel, { passive: true });
    dom.addEventListener('webglcontextlost', this.handleContextLost);
    dom.addEventListener('webglcontextrestored', this.handleContextRestored);
    window.addEventListener('gamepadconnected', this.handleGamepadConnected);
  }

  public destroy(): void {
    this.destroyed = true;
    delete (window as unknown as { __bedwars?: BedWarsEngine3D }).__bedwars;
    cancelAnimationFrame(this.frameId);
    cancelAnimationFrame(this.padEdgeRafId);
    clearTimeout(this.frameId);
    this.resizeObserver.disconnect();
    this.exitPointerLockSafe();
    const dom = this.renderer.domElement;
    window.removeEventListener('pointerdown', this.handleAudioUnlock);
    window.removeEventListener('touchstart', this.handleAudioUnlock);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    window.removeEventListener('gamepadconnected', this.handleGamepadConnected);
    document.removeEventListener('visibilitychange', this.handleVisibility);
    document.removeEventListener('pointerlockchange', this.handlePointerLockChange);
    dom.removeEventListener('mousemove', this.handleMouseMove);
    dom.removeEventListener('mousedown', this.handleMouseDown);
    window.removeEventListener('mouseup', this.handleMouseUp);
    dom.removeEventListener('contextmenu', this.handleContextMenu);
    dom.removeEventListener('wheel', this.handleWheel);
    dom.removeEventListener('webglcontextlost', this.handleContextLost);
    dom.removeEventListener('webglcontextrestored', this.handleContextRestored);

    for (const g of this.assets.geometries) g.dispose();
    for (const m of this.assets.materials) m.dispose();
    for (const t of this.assets.textures) t.dispose();
    this.envMap.dispose();
    this.sound.destroy();
    this.renderer.dispose();
    if (dom.parentElement === this.container) {
      this.container.removeChild(dom);
    }
  }

  private requestPointerLockSafe(): void {
    try {
      const dom = this.renderer.domElement;
      if (document.pointerLockElement !== dom) {
        dom.requestPointerLock?.();
      }
    } catch {
      // Ignore in headless/sandboxed iframes
    }
  }

  private exitPointerLockSafe(): void {
    try {
      if (document.pointerLockElement) {
        document.exitPointerLock?.();
      }
    } catch {
      // Ignore
    }
  }

  private handlePointerLockChange = (): void => {
    this.pointerLocked = document.pointerLockElement === this.renderer.domElement;
    this.pushHudSnapshot(true);
  };

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
    this.contextLost = true;
  };

  private handleContextRestored = (): void => {
    this.contextLost = false;
    this.worldMeshDirty = true;
    this.needsStaticRedraw = true;
  };

  private handleBlur = (): void => {
    this.keysPressed.clear();
    this.mouseDownLeft = false;
    this.mouseDownRight = false;
    this.draggingLook = false;
  };

  private handleVisibility = (): void => {
    if (document.hidden) {
      this.keysPressed.clear();
      this.mouseDownLeft = false;
      this.mouseDownRight = false;
      this.draggingLook = false;
    }
  };

  private handleContextMenu = (e: MouseEvent): void => {
    e.preventDefault();
  };

  private handleMouseMove = (e: MouseEvent): void => {
    const canLookLobby = this.phase === 'lobby' && !this.lobbyMenuOpen && !this.modalCoverOpen;
    if ((this.phase !== 'playing' && !canLookLobby) || this.shopMode !== 'none') return;
    const p = this.getPlayer();
    if (!p || !p.alive) return;

    const sensScale = this.settings.mouseSensitivity;
    const ySign = this.settings.invertY ? -1 : 1;
    const sens = 0.0024 * sensScale;
    if (this.pointerLocked) {
      const mx = THREE.MathUtils.clamp(e.movementX, -120, 120);
      const my = THREE.MathUtils.clamp(e.movementY, -120, 120);
      p.yaw -= mx * sens;
      p.pitch = THREE.MathUtils.clamp(p.pitch - my * sens * ySign, -1.48, 1.48);
    } else if (this.draggingLook) {
      const dx = THREE.MathUtils.clamp(e.clientX - this.lastMouseX, -120, 120);
      const dy = THREE.MathUtils.clamp(e.clientY - this.lastMouseY, -120, 120);
      p.yaw -= dx * 0.0045 * sensScale;
      p.pitch = THREE.MathUtils.clamp(p.pitch - dy * 0.0045 * sensScale * ySign, -1.48, 1.48);
    }
    this.lastMouseX = e.clientX;
    this.lastMouseY = e.clientY;
  };

  private handleMouseDown = (e: MouseEvent): void => {
    if (this.phase === 'lobby') {
      if (this.lobbyMenuOpen || this.modalCoverOpen) return;
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;
      this.sound.unlock();
      if (e.button === 1) {
        this.draggingLook = true;
        return;
      }
      const canBuild = canRoleBuildLobby(this.privilegeRole);
      if (e.button === 0 || e.button === 2) {
        if (!this.pointerLocked) {
          const hit = this.pickLobbyStationAtClient(e.clientX, e.clientY);
          if (hit) {
            this.activateLobbyStation(hit);
            return;
          }
          if (e.button === 0) {
            if (canBuild) {
              this.tryBreakLobbyVoxel();
            }
            this.requestPointerLockSafe();
            this.draggingLook = true;
          } else if (e.button === 2 && canBuild) {
            this.mouseDownRight = true;
            this.rightBuildRepeatTimer = 0.14;
            this.tryPlaceLobbyVoxel();
          }
        } else {
          const p = this.getPlayer();
          if (p) {
            const aim = this.getAimOriginAndDir(p);
            const npcHit = this.raycastLobbyStation(aim.ox, aim.oy, aim.oz, aim.dx, aim.dy, aim.dz, 4.8);
            if (npcHit) {
              this.activateLobbyStation(npcHit);
              return;
            }
          }
          if (canBuild) {
            if (e.button === 0) {
              this.tryBreakLobbyVoxel();
            } else if (e.button === 2) {
              this.mouseDownRight = true;
              this.rightBuildRepeatTimer = 0.14;
              this.tryPlaceLobbyVoxel();
            }
          }
        }
      }
      return;
    }

    if (this.phase !== 'playing' || this.shopMode !== 'none') return;
    this.lastMouseX = e.clientX;
    this.lastMouseY = e.clientY;
    this.requestPointerLockSafe();

    if (e.button === 0) {
      this.mouseDownLeft = true;
      this.triggerPlayerLeftClick();
    } else if (e.button === 2) {
      this.mouseDownRight = true;
      this.rightBuildRepeatTimer = 0.14;
      this.triggerPlayerRightClick(true);
    } else if (e.button === 1) {
      this.draggingLook = true;
    }
  };

  private handleMouseUp = (e: MouseEvent): void => {
    if (e.button === 0) {
      this.mouseDownLeft = false;
      this.activeMineKey = null;
      this.activeMineProgress = 0;
      if (this.phase === 'lobby') {
        this.draggingLook = false;
      }
    }
    if (e.button === 2) {
      this.mouseDownRight = false;
      const p = this.getPlayer();
      if (p) {
        p.blocking = false;
        const held = p.hotbar[p.selectedSlot];
        if (held?.kind === 'void_bow' && (p.bowDrawProgress ?? 0) > 0) {
          this.fireBowArrow(p, p.bowDrawProgress ?? 0);
          p.bowDrawProgress = 0;
        }
      }
    }
    if (e.button === 1) {
      this.draggingLook = false;
    }
  };

  private handleWheel = (e: WheelEvent): void => {
    const canLobbyBuild = this.phase === 'lobby' && !this.lobbyMenuOpen && !this.modalCoverOpen && canRoleBuildLobby(this.privilegeRole);
    if (!canLobbyBuild && (this.phase !== 'playing' || this.shopMode !== 'none')) return;
    const p = this.getPlayer();
    if (!p) return;
    const dir = e.deltaY > 0 ? 1 : -1;
    const next = (p.selectedSlot + dir + 9) % 9;
    this.selectHotbarSlot(next);
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    this.sound.unlock();
    if (document.body.dataset.rebinding === '1') return;
    const tag = (e.target as HTMLElement)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    const code = e.code;
    const kb = this.settings.keybinds;

    if (code === kb.mute) {
      this.sound.setMuted(!this.sound.muted);
      this.settings = { ...this.settings, muted: this.sound.muted };
      this.pushHudSnapshot(true);
      return;
    }

    if (code === 'F4' && !e.repeat) {
      if (this.phase === 'lobby' || (this.phase === 'playing' && canRoleAdminBan(this.privilegeRole))) {
        e.preventDefault();
        this.exitPointerLockSafe();
        this.sound.playUiClick();
        this.onToggleAdmin?.();
        return;
      }
    }

    if (this.phase === 'playing') {
      if (code === 'Escape' || code === 'KeyP') {
        e.preventDefault();
        if (this.shopMode !== 'none') {
          this.setShopMode('none');
        } else {
          this.exitPointerLockSafe();
          this.onTogglePause();
        }
        return;
      }

      if (code === kb.inventory) {
        e.preventDefault();
        this.sound.playHotbarClick();
        this.onOpenShop(this.shopMode === 'inventory' ? 'toggle' : 'inventory');
        return;
      }

      if (this.shopMode !== 'none' || this.modalCoverOpen) return;

      if (code.startsWith('Digit')) {
        const idx = parseInt(code.replace('Digit', ''), 10) - 1;
        if (idx >= 0 && idx < 9) {
          this.selectHotbarSlot(idx);
        }
      }

      if (code === kb.camera) {
        e.preventDefault();
        this.toggleCameraMode();
      }

      if (code === kb.moveForward && !e.repeat) {
        const now = performance.now();
        if (now - this.lastWPressTime < 280) {
          this.sprintToggled = true;
        }
        this.lastWPressTime = now;
      }

      if (code === kb.sprint && !e.repeat) {
        this.sprintToggled = true;
      }

      if (code === kb.jump) {
        e.preventDefault();
        if (!e.repeat) {
          this.triggerPlayerJump();
        }
      }

      if (code === kb.altUse) {
        if (!e.repeat) {
          this.rightBuildRepeatTimer = 0.14;
          this.triggerPlayerRightClick();
        }
      }
    } else if (this.phase === 'lobby') {
      if (code === 'Tab' && !this.modalCoverOpen) {
        e.preventDefault();
        this.sound.playHotbarClick();
        this.onToggleLobbyMenu?.();
        return;
      }
      if ((code === 'Escape' || code === 'KeyP') && !this.modalCoverOpen) {
        if (this.lobbyMenuOpen || !this.pointerLocked) {
          e.preventDefault();
          this.onToggleLobbyMenu?.();
          return;
        }
      }
      if (this.lobbyMenuOpen || this.modalCoverOpen) return;

      const canBuild = canRoleBuildLobby(this.privilegeRole);
      if (canBuild && code.startsWith('Digit')) {
        const idx = parseInt(code.replace('Digit', ''), 10) - 1;
        if (idx >= 0 && idx < 9) {
          this.selectHotbarSlot(idx);
        }
      }

      if (code === kb.camera) {
        e.preventDefault();
        this.toggleCameraMode();
      }
      if (code === 'KeyE' && !e.repeat) {
        e.preventDefault();
        this.triggerLobbyInteract();
      }
      if (code === 'KeyF' && !e.repeat) {
        e.preventDefault();
        if (canBuild) {
          this.setLobbyFlyMode(!this.lobbyFlyMode);
        } else {
          this.triggerLobbyInteract();
        }
      }
      if (canBuild && (code === 'KeyC' || (code === kb.altUse && code !== 'KeyF')) && !e.repeat) {
        this.rightBuildRepeatTimer = 0.14;
        this.tryPlaceLobbyVoxel();
      }
      if (code === kb.moveForward && !e.repeat) {
        const now = performance.now();
        if (now - this.lastWPressTime < 280) {
          this.sprintToggled = true;
        }
        this.lastWPressTime = now;
      }
      if (code === kb.sprint && !e.repeat) {
        this.sprintToggled = true;
      }
      if (code === kb.jump) {
        e.preventDefault();
        if (!e.repeat) {
          const now = performance.now();
          if (canBuild && now - this.lastJumpPressTime < 280) {
            this.setLobbyFlyMode(!this.lobbyFlyMode);
            this.lastJumpPressTime = 0;
          } else {
            this.lastJumpPressTime = now;
            this.triggerPlayerJump();
          }
        }
      }
    } else if (this.phase === 'paused') {
      if (code === 'Escape' || code === 'KeyP') {
        e.preventDefault();
        this.onTogglePause();
      }
    }

    this.keysPressed.add(code);
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keysPressed.delete(e.code);
    if (e.code === this.settings.keybinds.moveForward) {
      this.sprintToggled = false;
    }
  };

  public getSettings(): GameSettings {
    return this.settings;
  }

  public applySettings(next: GameSettings): void {
    const prevPerspective = this.settings.cameraPerspective;
    this.settings = { ...next, keybinds: { ...next.keybinds } };
    this.sound.setVolume(next.masterVolume);
    this.sound.setMusicVolume(next.musicVolume);
    this.sound.setSfxVolume(next.sfxVolume);
    this.sound.setMusicEnabled(next.musicEnabled);
    this.sound.setMuted(next.muted);
    this.renderer.toneMappingExposure = 1.1 * (next.brightness ?? 1.0);
    if (next.cameraPerspective !== prevPerspective) {
      this.cameraMode = next.cameraPerspective;
      this.viewModel.root.visible =
        (this.phase === 'playing' || (this.phase === 'lobby' && canRoleBuildLobby(this.privilegeRole))) &&
        this.cameraMode === 'first_person';
    }
    this.needsStaticRedraw = true;
    this.pushHudSnapshot(true);
  }

  private syncMusicState(): void {
    if (this.phase === 'title' || this.phase === 'lobby') {
      this.sound.setMusicDucked(this.modalCoverOpen || this.lobbyMenuOpen);
      this.sound.setMusicMode('title', this.currentMapTheme);
      return;
    }
    if (this.phase === 'gameover') {
      this.sound.setMusicDucked(false);
      this.sound.setMusicMode('none', this.currentMapTheme);
      return;
    }
    const localBedBroken = this.teams ? !this.teams[this.localTeam]?.bedAlive : false;
    const isIntense = this.bedsAutoBroken || this.suddenDeathStarted || localBedBroken;
    this.sound.setMusicDucked(
      this.phase === 'paused' || this.shopMode !== 'none' || this.modalCoverOpen,
    );
    this.sound.setMusicMode(isIntense ? 'intense' : 'battle', this.currentMapTheme);
  }

  public setCameraMode(mode: CameraMode): void {
    this.cameraMode = mode;
    this.viewModel.root.visible =
      (this.phase === 'playing' || (this.phase === 'lobby' && canRoleBuildLobby(this.privilegeRole))) &&
      this.cameraMode === 'first_person';
    this.pushHudSnapshot(true);
  }

  public toggleCameraMode(): void {
    this.setCameraMode(cycleCameraMode(this.cameraMode));
  }

  public selectHotbarSlot(idx: number): void {
    const player = this.getPlayer();
    if (!player) return;
    const clamped = Math.max(0, Math.min(8, idx));
    if (player.selectedSlot !== clamped) {
      player.selectedSlot = clamped;
      player.equipAnimTimer = 0.22;
      player.bowDrawProgress = 0;
      this.sound.playHotbarClick();
    }
    player.blocking = false;
    this.pushHudSnapshot(true);
  }

  public setShopMode(mode: 'none' | 'items' | 'upgrades' | 'inventory' | 'settings'): void {
    if ((mode === 'items' || mode === 'upgrades') && !this.isNearShop()) {
      this.sound.playError();
      return;
    }
    this.shopMode = mode;
    this.needsStaticRedraw = true;
    this.keysPressed.clear();
    this.mouseDownLeft = false;
    this.mouseDownRight = false;
    this.padState = null;
    this.padSneakToggled = false;
    this.padSprintToggled = false;
    this.syncGamepadButtonsSnapshot();
    if (mode !== 'none') {
      this.exitPointerLockSafe();
    }
    this.syncMusicState();
    this.pushHudSnapshot(true);
  }

  public openNearestBaseShop(): void {
    const p = this.getPlayer();
    if (!p || !p.alive || !this.isNearShop()) {
      this.sound.playError();
      return;
    }
    const aim = this.getAimOriginAndDir(p);
    const directHit = this.raycastNpc(aim.ox, aim.oy, aim.oz, aim.dx, aim.dy, aim.dz, 4.8);
    if (directHit) {
      this.sound.playVillagerTalk();
      this.onOpenShop(directHit.role === 'shop' ? 'items' : 'upgrades');
      return;
    }
    let bestRole: 'shop' | 'upgrades' = 'shop';
    let bestDist = Number.POSITIVE_INFINITY;
    for (const npc of this.shopNpcs) {
      const d = Math.hypot(npc.x - p.x, npc.z - p.z);
      if (d < bestDist) {
        bestDist = d;
        bestRole = npc.role;
      }
    }
    this.sound.playVillagerTalk();
    this.onOpenShop(bestRole === 'upgrades' ? 'upgrades' : 'items');
  }

  private triggerRumble(weak: number, strong: number, durationMs: number): void {
    if (!this.settings.controllerVibration) return;
    triggerControllerRumble(this.activeGamepad, weak, strong, durationMs);
  }

  public swapLocalHotbarSlot(fromIdx: number, toIdx: number): void {
    const player = this.getPlayer();
    if (!player) return;
    if (!swapHotbarSlots(player, fromIdx, toIdx)) return;
    if (player.selectedSlot === fromIdx) player.selectedSlot = toIdx;
    else if (player.selectedSlot === toIdx) player.selectedSlot = fromIdx;
    if (this.onlineNet) {
      this.onlineNet.send({ type: 'match:swap_slot', from: fromIdx, to: toIdx });
    }
    this.sound.playHotbarClick();
    this.pushHudSnapshot(true);
  }

  public organizeLocalHotbar(): void {
    const player = this.getPlayer();
    if (!player) return;
    if (!this.onlineNet) {
      organizeHotbar(player);
      this.sound.playHotbarClick();
      this.pushHudSnapshot(true);
      return;
    }
    // Online authoritative: compute target order on a clone, then emit swap messages
    const targetClone: Actor = {
      ...player,
      hotbar: player.hotbar.map((s) => (s ? { ...s } : null)),
    };
    organizeHotbar(targetClone);
    for (let i = 0; i < 9; i++) {
      const want = targetClone.hotbar[i];
      const cur = player.hotbar[i];
      const same =
        (!want && !cur) ||
        (want && cur && want.kind === cur.kind && want.count === cur.count && want.label === cur.label);
      if (same) continue;
      const j = player.hotbar.findIndex(
        (s, idx) =>
          idx > i &&
          ((!want && !s) ||
            (want && s && want.kind === s.kind && want.count === s.count && want.label === s.label)),
      );
      if (j !== -1) {
        this.swapLocalHotbarSlot(i, j);
      }
    }
  }

  public setModalCoverOpen(open: boolean): void {
    this.modalCoverOpen = open;
    this.needsStaticRedraw = true;
    this.syncGamepadButtonsSnapshot();
    this.syncMusicState();
    if (open) {
      this.keysPressed.clear();
      this.mouseDownLeft = false;
      this.mouseDownRight = false;
      this.padState = null;
    }
  }

  public setPhase(phase: GamePhase): void {
    this.phase = phase;
    this.needsStaticRedraw = true;
    this.keysPressed.clear();
    this.mouseDownLeft = false;
    this.mouseDownRight = false;
    this.padState = null;
    this.padSneakToggled = false;
    this.padSprintToggled = false;
    this.syncGamepadButtonsSnapshot();
    this.viewModel.root.visible =
      (phase === 'playing' || (phase === 'lobby' && canRoleBuildLobby(this.privilegeRole))) &&
      this.cameraMode === 'first_person';
    this.sound.setAmbientActive(phase === 'playing');
    this.syncMusicState();
    if (phase !== 'playing') {
      this.exitPointerLockSafe();
    }
    document.body.dataset.state = phase;
    this.pushHudSnapshot(true);
  }

  public disconnectOnline(): void {
    this.onlineNet = null;
    this.onlineRoomCode = undefined;
    this.localPlayerId = 'player';
    this.localTeam = 'red';
    this.remoteInterp.clear();
    this.remoteAvatars.clear();
  }

  public getMode(): GameMode {
    return this.currentMode;
  }

  public getMapTheme(): MapThemeId {
    return this.currentMapTheme;
  }

  private applyArenaMetadata(arena: ReturnType<typeof buildArenaMap>): void {
    this.currentMode = arena.mode;
    this.currentMapTheme = arena.mapTheme;
    this.arenaWidth = arena.mapWidth;
    this.arenaDepth = arena.mapDepth;
    this.arenaCenterX = arena.centerX;
    this.arenaCenterZ = arena.centerZ;
    this.arenaBaseSize = arena.baseSize;
    this.arenaMidSize = arena.midSize;
    this.arenaDiamondSize = arena.diamondSize;
    this.activeTeams = [...arena.activeTeams];
    this.baseRects = arena.baseRects.map((r) => ({ ...r }));
    this.midRect = { ...arena.midRect };
    this.diamondCenters = arena.diamondCenters.map((d) => ({ ...d }));
    this.arenaBaseRectsDto = this.baseRects.map((r) => ({ id: r.id, x: r.x, z: r.z, w: r.w, d: r.d }));
    this.arenaDiamondCentersDto = this.diamondCenters.map((d) => ({
      x: d.x,
      z: d.z,
      size: this.arenaDiamondSize,
    }));

    this.applyEnvironmentTheme(arena.mapTheme, arena.centerX, arena.centerZ, arena.mapWidth);
  }

  private applyEnvironmentTheme(
    mapTheme: MapThemeId,
    centerX: number,
    centerZ: number,
    mapWidth: number,
  ): void {
    const theme = MAP_THEMES[mapTheme];
    if (this.scene.background instanceof THREE.Color) {
      this.scene.background.setHex(theme.skyMid);
    }
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.setHex(theme.fogColor);
      this.scene.fog.density = theme.fogDensity;
    }
    const skyMat = this.skyDome?.material as THREE.ShaderMaterial | undefined;
    if (skyMat?.uniforms) {
      skyMat.uniforms.topColor?.value.setHex(theme.skyTop);
      skyMat.uniforms.midColor?.value.setHex(theme.skyMid);
      skyMat.uniforms.bottomColor?.value.setHex(theme.skyBottom);
    }
    this.hemiLight.color.setHex(theme.hemiSky);
    this.hemiLight.groundColor.setHex(theme.hemiGround);
    this.hemiLight.intensity = theme.hemiIntensity;
    this.dirLight.color.setHex(theme.dirColor);
    this.dirLight.intensity = theme.dirIntensity;
    this.rimLight.color.setHex(theme.rimColor);
    this.rimLight.intensity = theme.rimIntensity;
    this.assets.cloudMat.color.setHex(theme.cloudColor);
    this.assets.cloudMat.opacity = theme.cloudOpacity;
    this.assets.rockMatDark.color.setHex(theme.rockDark);
    this.assets.rockMatMid.color.setHex(theme.rockMid);

    const d = Math.max(32, Math.ceil(mapWidth * 0.68));
    this.dirLight.shadow.camera.left = -d;
    this.dirLight.shadow.camera.right = d;
    this.dirLight.shadow.camera.top = d;
    this.dirLight.shadow.camera.bottom = -d;
    this.dirLight.shadow.camera.far = 140;
    this.dirLight.shadow.camera.updateProjectionMatrix();
    this.dirLight.position.set(centerX + 18, 54, centerZ + 12);
    this.dirLight.target.position.set(centerX, 5, centerZ);
    this.syncMusicState();
  }

  public startMatch(
    kit: KitConfig,
    mode: GameMode = this.currentMode,
    mapTheme?: MapThemeId,
  ): void {
    this.disconnectOnline();
    this.selectedKit = kit;
    this.initArena(kit, mode, mapTheme);
    this.phase = 'playing';
    this.outcome = null;
    this.shopMode = 'none';
    this.keysPressed.clear();
    this.mouseDownLeft = false;
    this.mouseDownRight = false;
    this.sprintToggled = false;
    this.syncGamepadButtonsSnapshot();
    this.viewModel.root.visible = this.cameraMode === 'first_person';
    document.body.dataset.state = 'playing';
    this.sound.unlock();
    this.sound.setAmbientActive(true);
    this.syncMusicState();
    this.sound.playMatchStart();
    this.renderer.domElement.focus();
    const spec = GAME_MODES[mode];
    const theme = MAP_THEMES[this.currentMapTheme];
    this.setTitleAlert(
      `${theme.name.toUpperCase()} · ${spec.shortLabel.toUpperCase()}`,
      `Protect your Bed! ${spec.description}`,
      theme.accentHex,
      3.4,
    );
    this.pushHudSnapshot(true);
  }

  public startOnlineMatch(
    init: MatchStartedPayload,
    net: OnlineTransport,
    avatar: AvatarConfig,
  ): void {
    this.clearDynamicMeshes();
    this.remoteInterp.clear();
    this.remoteAvatars.clear();

    this.onlineNet = net;
    this.onlineRoomCode = init.roomCode;
    this.localPlayerId = init.selfId;
    this.localTeam = init.localTeam;
    this.playerAvatar = { ...avatar };
    applyAvatarToViewModel(this.viewModel, this.playerAvatar, this.assets, () => {
      this.needsStaticRedraw = true;
    });

    const arena = buildArenaMap(init.mode ?? 'solo', init.mapTheme);
    this.applyArenaMetadata(arena);
    this.voxels = arena.voxels;
    this.teams = arena.teams;
    this.generators = arena.generators;
    this.drops = [];
    this.projectiles = [];
    this.tnts = [];
    this.killFeed = [];
    this.matchTime = 0;
    this.bedsAutoBroken = false;
    this.suddenDeathStarted = false;
    this.suddenDeathTimer = 0;
    this.lastWarningSecond = -1;
    this.lastDiamondTier = 1;
    this.lastEmeraldTier = 1;
    this.hitstopTimer = 0;
    this.trauma = 0;
    this.activeMineKey = null;
    this.activeMineProgress = 0;
    this.voxelCoordCache.clear();
    this.worldMeshDirty = true;
    this.worldMeshUrgent = true;
    this.needsStaticRedraw = true;
    this.stats = {
      kills: 0,
      finalKills: 0,
      bedsBroken: 0,
      blocksPlaced: 0,
      deaths: 0,
    };

    this.populateWorldDecor();

    for (const t of init.teams) {
      this.teams[t.id].eliminated = t.eliminated;
      this.teams[t.id].upgrades = { ...t.upgrades };
      this.teams[t.id].traps = [...t.traps];
      if (!t.bedAlive) {
        destroyBed(this.teams, this.voxels, t.id);
        const bedMesh = this.bedGroups.get(t.id);
        if (bedMesh) bedMesh.visible = false;
      }
    }

    this.actors = init.actors.map((dto) => {
      const isSelf = dto.id === init.selfId;
      if (dto.avatar && !isSelf) {
        this.remoteAvatars.set(dto.id, dto.avatar);
      }
      const actor = this.createActorFromNetDto(dto, isSelf);
      if (isSelf) {
        actor.wallet = { ...init.selfWallet };
        actor.hotbar = init.selfHotbar.map((s) => (s ? { ...s } : null));
        actor.selectedSlot = init.selfSelectedSlot;
        this.selectedKit = dto.kit;
      }
      return actor;
    });

    for (const actor of this.actors) {
      this.ensureActorRig(actor);
    }
    this.syncWorldInstances();
    this.worldMeshDirty = false;

    this.phase = 'playing';
    this.outcome = null;
    this.shopMode = 'none';
    this.keysPressed.clear();
    this.mouseDownLeft = false;
    this.mouseDownRight = false;
    this.sprintToggled = false;
    this.syncGamepadButtonsSnapshot();
    this.viewModel.root.visible = this.cameraMode === 'first_person';
    document.body.dataset.state = 'playing';
    this.sound.unlock();
    this.sound.setAmbientActive(true);
    this.syncMusicState();
    this.sound.playMatchStart();
    this.renderer.domElement.focus();
    const spec = GAME_MODES[this.currentMode];
    this.setTitleAlert(
      `ONLINE ${spec.shortLabel.toUpperCase()} · ${this.teams[this.localTeam].name.toUpperCase()}`,
      `Room ${init.roomCode} · Guard your Bed & eliminate rivals!`,
      this.teams[this.localTeam].color,
      3.4,
    );
    this.pushHudSnapshot(true);
  }

  private createActorFromNetDto(dto: NetActorState, isSelf: boolean): Actor {
    const actor = createActorFromKit(
      dto.id,
      dto.name,
      dto.team,
      isSelf,
      dto.kit,
      this.teams[dto.team].spawnTile,
      this.arenaCenterX,
      this.arenaCenterZ,
    );
    actor.policy = dto.policy;
    actor.x = dto.x;
    actor.y = dto.y;
    actor.z = dto.z;
    actor.vx = dto.vx;
    actor.vy = dto.vy;
    actor.vz = dto.vz;
    actor.yaw = dto.yaw;
    actor.pitch = dto.pitch;
    actor.alive = dto.alive;
    actor.hp = dto.hp;
    actor.maxHp = dto.maxHp;
    actor.shieldHp = dto.shieldHp;
    actor.armorTier = dto.armorTier;
    actor.swordTier = dto.swordTier;
    actor.pickTier = dto.pickTier;
    actor.axeTier = dto.axeTier;
    actor.hasShears = dto.hasShears;
    actor.selectedSlot = dto.selectedSlot;
    if (!isSelf && dto.heldKind) {
      actor.hotbar[dto.selectedSlot] = {
        kind: dto.heldKind as NonNullable<Actor['hotbar'][0]>['kind'],
        label: dto.heldKind,
        count: 1,
      };
    }
    return actor;
  }

  private clearDynamicMeshes(): void {
    while (this.worldDecorGroup.children.length > 0) {
      this.worldDecorGroup.remove(this.worldDecorGroup.children[0]);
    }
    while (this.dynamicGroup.children.length > 0) {
      this.dynamicGroup.remove(this.dynamicGroup.children[0]);
    }
    this.bedGroups.clear();
    this.forgeVisuals = [];
    this.shopNpcs = [];
    this.lobbyStations = [];
    this.lobbyStationVisuals = [];
    this.activeLobbyTarget = null;
    this.lastPushedLobbyTargetId = null;
    this.actorRigs.clear();
    this.projectileMeshes.clear();
    this.tntMeshes.clear();
  }

  public initLobby(
    kit: KitConfig,
    mode: GameMode = this.lobbySelectedMode,
    mapTheme: MapThemeId = this.currentMapTheme,
  ): void {
    this.disconnectOnline();
    this.clearDynamicMeshes();

    this.selectedKit = kit;
    this.lobbySelectedMode = mode;
    this.currentMode = mode;
    this.currentMapTheme = mapTheme;

    const lobby = buildLobbyMap(mapTheme);
    this.arenaWidth = lobby.mapWidth;
    this.arenaDepth = lobby.mapDepth;
    this.arenaCenterX = lobby.centerX;
    this.arenaCenterZ = lobby.centerZ;
    this.arenaBaseSize = 11;
    this.arenaMidSize = 9;
    this.arenaDiamondSize = 5;
    this.activeTeams = ['red'];
    this.baseRects = [];
    this.midRect = { x: 13, z: 13, w: 9, d: 9 };
    this.diamondCenters = [];
    this.arenaBaseRectsDto = [];
    this.arenaDiamondCentersDto = [];
    this.applyEnvironmentTheme(mapTheme, lobby.centerX, lobby.centerZ, lobby.mapWidth);

    this.voxels = lobby.voxels;
    this.applyCastleEditsToLobby();
    this.teams = lobby.teams;
    this.generators = [];
    this.drops = [];
    this.projectiles = [];
    this.tnts = [];
    this.killFeed = [];
    this.titleAlert = null;
    this.titleAlertTimer = 0;
    this.matchTime = 0;
    this.hitstopTimer = 0;
    this.trauma = 0;
    this.activeMineKey = null;
    this.activeMineProgress = 0;
    this.voxelCoordCache.clear();
    this.worldMeshDirty = true;
    this.worldMeshUrgent = true;
    this.needsStaticRedraw = true;
    this.lobbyStations = lobby.stations;
    this.lobbyPortalPos = { ...lobby.portalPos };
    this.lobbySpawnTile = { ...lobby.spawnTile };
    this.lobbyPortalCooldown = 1.25;
    this.lobbyFlyMode = false;
    this.activeLobbyTarget = null;
    this.lastPushedLobbyTargetId = null;

    const theme = MAP_THEMES[mapTheme];
    const hubRock = createIslandUndersideGroup(29, 29, this.assets, theme.midCrystalHex);
    hubRock.position.set(17.5, 0, 17.5);
    this.worldDecorGroup.add(hubRock);
    this.worldDecorGroup.add(createCastleHallDecorGroup(this.assets));

    const localLevel = getSeasonLevelProgress(loadSeasonProfile().xp).level;
    const leaderboardEntries = buildLobbyLeaderboardEntries(
      loadRankProfile(),
      loadPlayerName(),
      localLevel,
    );
    for (const st of this.lobbyStations) {
      const model = createLobbyStationModel(st, this.assets, leaderboardEntries);
      model.group.position.set(st.x, st.y, st.z);
      if (st.npcRole === 'portal') {
        model.group.rotation.y = 0;
      } else if (st.npcRole === 'leaderboard') {
        model.group.rotation.y = 0.16;
      } else {
        model.group.rotation.y = Math.atan2(
          this.lobbySpawnTile.x + 0.5 - st.x,
          this.lobbySpawnTile.z + 0.5 - st.z,
        );
      }
      this.worldDecorGroup.add(model.group);
      this.lobbyStationVisuals.push({
        spec: st,
        group: model.group,
        ringMesh: model.ringMesh,
        portalCore: model.portalCore,
      });
    }
    this.updateLobbySelectionRings();

    const player = createActorFromKit(
      'player',
      'You',
      'red',
      true,
      kit,
      lobby.spawnTile,
      lobby.centerX,
      lobby.centerZ,
    );
    if (canRoleBuildLobby(this.privilegeRole)) {
      player.hotbar = createCastleBuilderHotbar();
      player.selectedSlot = 0;
    }
    player.x = lobby.spawnTile.x + 0.5 + (Math.random() - 0.5) * 2.8;
    player.z = lobby.spawnTile.z + 0.5 + (Math.random() - 0.5) * 1.2;
    player.yaw = 0;
    player.pitch = -0.04;
    player.grounded = true;
    player.vx = 0;
    player.vy = 0;
    player.vz = 0;
    this.actors = [player];
    this.ensureActorRig(player);
    this.syncWorldInstances();
    this.worldMeshDirty = false;

    this.phase = 'lobby';
    this.outcome = null;
    this.shopMode = 'none';
    this.keysPressed.clear();
    this.mouseDownLeft = false;
    this.mouseDownRight = false;
    this.sprintToggled = false;
    this.syncGamepadButtonsSnapshot();
    this.lastFpVisualSig = '';
    this.viewModel.root.visible =
      this.cameraMode === 'first_person' && canRoleBuildLobby(this.privilegeRole);
    this.sound.setAmbientActive(false);
    this.syncMusicState();
    document.body.dataset.state = 'lobby';
    this.updateCamera(0.016);
    this.pushHudSnapshot(true);
  }

  public setLobbySelection(mode: GameMode, mapTheme: MapThemeId): void {
    this.lobbySelectedMode = mode;
    this.currentMode = mode;
    this.currentMapTheme = mapTheme;
    if (this.phase === 'lobby') {
      this.applyEnvironmentTheme(mapTheme, this.arenaCenterX, this.arenaCenterZ, this.arenaWidth);
      this.updateLobbySelectionRings();
      this.needsStaticRedraw = true;
      this.pushHudSnapshot(true);
    }
  }

  public setLobbyMenuOpen(open: boolean): void {
    this.lobbyMenuOpen = open;
    this.needsStaticRedraw = true;
    this.syncGamepadButtonsSnapshot();
    this.syncMusicState();
    if (open) {
      this.exitPointerLockSafe();
      this.keysPressed.clear();
      this.mouseDownLeft = false;
      this.mouseDownRight = false;
      this.draggingLook = false;
      this.padState = null;
    }
  }

  public getLocalLobbyPose(): LobbyPoseInput | null {
    if (this.phase !== 'lobby') return null;
    const p = this.getPlayer();
    if (!p) return null;
    return {
      x: p.x,
      y: p.y,
      z: p.z,
      yaw: p.yaw,
      pitch: p.pitch,
      sprinting: p.sprinting,
      sneaking: p.sneaking,
    };
  }

  public syncLobbyRemotePlayers(selfId: string | null, players: LobbyPlayerState[]): void {
    if (this.phase !== 'lobby') return;
    const wantedIds = new Set<string>();
    const activeByActorId = new Map<string, LobbyPlayerState>();

    for (const lp of players) {
      if (selfId && lp.id === selfId) continue;
      const actorId = `hub_${lp.id}`;
      wantedIds.add(actorId);
      activeByActorId.set(actorId, lp);
    }

    // Remove disconnected or match-bound remote players from Castle Lobby
    const staleActors = this.actors.filter((a) => !a.isPlayer && a.id.startsWith('hub_') && !wantedIds.has(a.id));
    if (staleActors.length > 0) {
      for (const stale of staleActors) {
        const rig = this.actorRigs.get(stale.id);
        if (rig) {
          this.dynamicGroup.remove(rig.group);
          this.actorRigs.delete(stale.id);
        }
        this.remoteInterp.delete(stale.id);
        this.remoteAvatars.delete(stale.id);
      }
      this.actors = this.actors.filter((a) => a.isPlayer || !a.id.startsWith('hub_') || wantedIds.has(a.id));
      this.needsStaticRedraw = true;
    }

    for (const [actorId, lp] of activeByActorId) {
      const roleMeta = PRIVILEGE_ROLES[lp.role] ?? PRIVILEGE_ROLES.player;
      const tagText = lp.role !== 'player' ? `[${roleMeta.shortTag}] ${lp.name}` : lp.name;
      const tagColor = lp.role !== 'player' ? roleMeta.badgeColor : '#f8fafc';
      const prevAvatar = this.remoteAvatars.get(actorId);
      const avatarChanged = !prevAvatar || JSON.stringify(prevAvatar) !== JSON.stringify(lp.avatar);
      this.remoteAvatars.set(actorId, lp.avatar);

      let actor = this.actors.find((a) => a.id === actorId);
      if (!actor) {
        actor = createActorFromKit(
          actorId,
          lp.name,
          'red',
          false,
          STANDARD_KIT,
          this.lobbySpawnTile,
          this.arenaCenterX,
          this.arenaCenterZ,
        );
        actor.x = lp.x;
        actor.y = lp.y;
        actor.z = lp.z;
        actor.yaw = lp.yaw;
        actor.pitch = lp.pitch;
        actor.sprinting = lp.sprinting;
        actor.sneaking = lp.sneaking;
        actor.alive = true;
        actor.grounded = true;
        actor.hotbar = [];
        this.actors.push(actor);
        const rig = this.ensureActorRig(actor);
        setRigNameTag(rig, tagText, tagColor, this.assets);
        this.remoteInterp.set(actorId, {
          x: lp.x,
          y: lp.y,
          z: lp.z,
          yaw: lp.yaw,
          pitch: lp.pitch,
          vx: 0,
          vz: 0,
        });
        this.needsStaticRedraw = true;
      } else {
        actor.name = lp.name;
        actor.sprinting = lp.sprinting;
        actor.sneaking = lp.sneaking;
        this.remoteInterp.set(actorId, {
          x: lp.x,
          y: lp.y,
          z: lp.z,
          yaw: lp.yaw,
          pitch: lp.pitch,
          vx: 0,
          vz: 0,
        });
        const rig = this.ensureActorRig(actor);
        if (avatarChanged) {
          applyAvatarToActorRig(rig, lp.avatar, this.teams[actor.team].color, this.assets, () => {
            this.needsStaticRedraw = true;
          });
        }
        setRigNameTag(rig, tagText, tagColor, this.assets);
      }
    }
  }

  private updateLobbySelectionRings(): void {
    for (const vis of this.lobbyStationVisuals) {
      if (vis.spec.action.kind !== 'mode') continue;
      const isSelected = vis.spec.action.mode === this.lobbySelectedMode;
      vis.ringMesh.scale.setScalar(isSelected ? 1.24 : 0.88);
      const mat = vis.ringMesh.material;
      if (mat instanceof THREE.MeshBasicMaterial) {
        mat.opacity = isSelected ? 1.0 : 0.48;
      }
    }
  }

  private applyCastleEditsToLobby(): void {
    for (const [key, edit] of Object.entries(this.castleBuildEdits)) {
      const parts = key.split(',').map((n) => parseInt(n, 10));
      if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) continue;
      const [x, y, z] = parts;
      if (!inBounds(x, y, z, this.arenaWidth, this.arenaDepth) || y <= 3 || y >= MAP_HEIGHT_Y) continue;
      if (edit === null) {
        this.voxels.delete(key);
      } else {
        this.voxels.set(key, { kind: edit.kind, hp: 60, maxHp: 60, owner: edit.owner });
      }
    }
  }

  public setPrivilegeRole(role: PrivilegeRole): void {
    this.privilegeRole = savePrivilegeRole(role);
    const canBuild = canRoleBuildLobby(this.privilegeRole);
    if (!canBuild) {
      this.lobbyFlyMode = false;
    }
    if (this.phase === 'lobby') {
      const p = this.getPlayer();
      if (p) {
        if (canBuild) {
          p.hotbar = createCastleBuilderHotbar();
          p.selectedSlot = 0;
        } else {
          const fresh = createActorFromKit(
            'player',
            p.name,
            p.team,
            true,
            this.selectedKit,
            this.lobbySpawnTile,
            this.arenaCenterX,
            this.arenaCenterZ,
          );
          p.hotbar = fresh.hotbar;
          p.selectedSlot = 0;
        }
      }
      this.lastFpVisualSig = '';
      this.viewModel.root.visible = this.cameraMode === 'first_person' && canBuild;
    }
    this.needsStaticRedraw = true;
    this.pushHudSnapshot(true);
  }

  public setLobbyFlyMode(enabled: boolean): void {
    if (enabled && !canRoleBuildLobby(this.privilegeRole)) return;
    this.lobbyFlyMode = enabled;
    const p = this.getPlayer();
    if (p && enabled) {
      p.vy = Math.max(0.5, p.vy);
      p.grounded = false;
    }
    this.sound.playHotbarClick();
    this.pushHudSnapshot(true);
  }

  public tryPlaceLobbyVoxel(): boolean {
    if (this.phase !== 'lobby' || !canRoleBuildLobby(this.privilegeRole)) return false;
    const p = this.getPlayer();
    if (!p) return false;
    const slot = p.hotbar[p.selectedSlot];
    const blockKind = slot ? blockKindFromSlot(slot.kind) : null;
    if (!blockKind) return false;

    const aim = this.getAimOriginAndDir(p);
    const hit = this.raycastVoxels(aim.ox, aim.oy, aim.oz, aim.dx, aim.dy, aim.dz, 5.2);
    const target = findBlockPlacementTarget(
      this.voxels,
      this.teams,
      p,
      aim,
      hit,
      this.arenaWidth,
      this.arenaDepth,
    );
    if (!target) return false;
    if (
      target.y <= 3 ||
      target.y >= MAP_HEIGHT_Y - 1 ||
      !inBounds(target.x, target.y, target.z, this.arenaWidth, this.arenaDepth)
    ) {
      return false;
    }
    const key = voxelKey(target.x, target.y, target.z);
    if (this.voxels.has(key)) return false;

    const voxel: VoxelBlock = {
      kind: blockKind,
      hp: 60,
      maxHp: 60,
      owner: p.team,
    };
    this.voxels.set(key, voxel);
    this.castleBuildEdits[key] = { kind: blockKind, owner: p.team };
    saveCastleBuildEdits(this.castleBuildEdits);

    if (target.liftPlayerY !== undefined) {
      p.y = target.liftPlayerY;
    }
    this.worldMeshDirty = true;
    this.worldMeshUrgent = true;
    p.attackSwingTimer = 0.12;
    p.useAnimTimer = 0.16;
    this.sound.playBlockPlace(blockKind);
    this.spawnBurst(target.x + 0.5, target.y + 0.5, target.z + 0.5, '#fde68a', 5);
    this.pushHudSnapshot(true);
    return true;
  }

  public tryBreakLobbyVoxel(): boolean {
    if (this.phase !== 'lobby' || !canRoleBuildLobby(this.privilegeRole)) return false;
    const p = this.getPlayer();
    if (!p) return false;
    const aim = this.getAimOriginAndDir(p);
    const hit = this.raycastVoxels(aim.ox, aim.oy, aim.oz, aim.dx, aim.dy, aim.dz, 5.2);
    if (!hit || hit.vy <= 3 || hit.block.kind === 'bedrock') return false;

    const key = voxelKey(hit.vx, hit.vy, hit.vz);
    this.voxels.delete(key);
    this.castleBuildEdits[key] = null;
    saveCastleBuildEdits(this.castleBuildEdits);

    this.worldMeshDirty = true;
    this.worldMeshUrgent = true;
    p.attackSwingTimer = 0.15;
    this.sound.playBlockBreak(hit.block.kind);
    this.spawnBurst(hit.vx + 0.5, hit.vy + 0.5, hit.vz + 0.5, '#cbd5e1', 6);
    this.pushHudSnapshot(true);
    return true;
  }

  public resetCastleBuild(): void {
    this.castleBuildEdits = clearCastleBuildEdits();
    if (this.phase === 'lobby') {
      const lobby = buildLobbyMap(this.currentMapTheme);
      this.voxels = lobby.voxels;
      this.voxelCoordCache.clear();
      this.worldMeshDirty = true;
      this.worldMeshUrgent = true;
      this.needsStaticRedraw = true;
      this.syncWorldInstances();
      this.worldMeshDirty = false;
      this.setTitleAlert('CASTLE RESTORED', 'Default Royal Great Hall layout rebuilt.', '#f59e0b', 2.4);
    }
    this.sound.playPurchase();
    this.pushHudSnapshot(true);
  }

  public setBannedPlayers(bans: BannedPlayerRecord[]): void {
    this.bannedPlayers = [...bans];
    if (this.phase === 'playing') {
      const bannedBots = this.actors.filter(
        (a) => !a.isPlayer && isPlayerNameBanned(a.name, this.bannedPlayers),
      );
      for (const b of bannedBots) {
        this.kickActorById(b.id, 'Banned');
      }
    }
    this.pushHudSnapshot(true);
  }

  public setGodMode(enabled: boolean): void {
    this.godMode = enabled;
    const p = this.getPlayer();
    if (p && enabled) {
      p.hp = p.maxHp;
    }
    this.sound.playHotbarClick();
    this.pushHudSnapshot(true);
  }

  public setFrozenBots(enabled: boolean): void {
    this.frozenBots = enabled;
    this.sound.playHotbarClick();
    this.pushHudSnapshot(true);
  }

  public kickActorById(actorId: string, reason = 'Kicked by Castle Admin'): boolean {
    const target = this.actors.find((a) => a.id === actorId);
    if (!target || target.isPlayer) return false;
    const rig = this.actorRigs.get(target.id);
    if (rig) {
      this.dynamicGroup.remove(rig.group);
      this.actorRigs.delete(target.id);
    }
    this.actors = this.actors.filter((a) => a.id !== actorId);
    this.pushFeed(`${target.name} was kicked (${reason})`, '#f87171');
    this.sound.playBedBreak();
    if (this.phase === 'playing') {
      const t = this.teams[target.team];
      const remaining = this.actors.filter(
        (a) => a.team === target.team && a.policy !== 'golem',
      ).length;
      if (t && remaining === 0 && !t.bedAlive) {
        t.eliminated = true;
      }
      const res = checkVictoryCondition(this.teams, this.localTeam);
      if (res) {
        this.finishMatch(res);
      }
    }
    this.pushHudSnapshot(true);
    return true;
  }

  public slayActorById(actorId: string): boolean {
    const target = this.actors.find((a) => a.id === actorId);
    if (!target || !target.alive) return false;
    target.hp = 0;
    this.processKill(target, undefined, 'smitten by Admin');
    this.sound.playHit(true, false);
    return true;
  }

  public healActorById(actorId: string): boolean {
    const target = this.actors.find((a) => a.id === actorId);
    if (!target) return false;
    target.hp = target.maxHp;
    target.shieldHp = Math.max(target.shieldHp, 10);
    this.spawnBurst(target.x, target.y + 1.1, target.z, '#34d399', 10);
    this.sound.playAbility();
    this.pushHudSnapshot(true);
    return true;
  }

  public adminGrantMatchGear(): void {
    if (this.phase !== 'playing') return;
    const p = this.getPlayer();
    if (!p) return;
    p.swordTier = 'diamond';
    p.armorTier = 'diamond';
    p.pickTier = 'diamond';
    p.axeTier = 'diamond';
    p.hasShears = true;
    p.wallet.iron += 64;
    p.wallet.gold += 32;
    p.wallet.diamond += 12;
    p.wallet.emerald += 8;
    p.hp = p.maxHp;
    p.shieldHp = Math.max(p.shieldHp, 12);
    syncOreHotbarSlots(p);
    const rig = this.actorRigs.get(p.id);
    if (rig) {
      syncActorEquipmentVisuals(
        rig,
        p.armorTier,
        p.swordTier,
        p.pickTier,
        p.axeTier,
        p.hotbar[p.selectedSlot]?.kind,
        p.hitFlashTimer > 0,
        p.invisTimer > 0,
        this.teams[p.team].color,
        false,
        this.assets,
        this.teams[p.team].upgrades.sharpness > 0,
      );
    }
    this.lastFpVisualSig = '';
    this.sound.playPurchase();
    this.setTitleAlert('OWNER GEAR GRANTED', 'Diamond kit & forged resources equipped!', '#38bdf8', 2.4);
    this.pushHudSnapshot(true);
  }

  public adminBreakEnemyBeds(): void {
    if (this.phase !== 'playing') return;
    let broken = 0;
    for (const t of Object.values(this.teams)) {
      if (t.id !== this.localTeam && t.bedAlive) {
        destroyBed(this.teams, this.voxels, t.id);
        const m = this.bedGroups.get(t.id);
        if (m) m.visible = false;
        broken++;
      }
    }
    if (broken > 0) {
      this.sound.playBedBreak();
      this.syncMusicState();
      this.setTitleAlert('ENEMY BEDS SHATTERED', 'Admin command destroyed all rival beds!', '#ef4444', 2.8);
      this.pushFeed('Admin command destroyed all enemy beds!', '#ef4444');
      const res = checkVictoryCondition(this.teams, this.localTeam);
      if (res) this.finishMatch(res);
      this.pushHudSnapshot(true);
    }
  }

  public adminForceVictory(): void {
    if (this.phase !== 'playing') return;
    this.finishMatch('victory');
  }

  public adminBroadcast(message: string): void {
    const clean = String(message || '').trim().slice(0, 84);
    if (!clean) return;
    this.setTitleAlert('ROYAL ANNOUNCEMENT', clean, '#f59e0b', 3.4);
    this.pushFeed(`[STAFF] ${clean}`, '#f59e0b');
    this.sound.playTierUpgrade();
    this.pushHudSnapshot(true);
  }

  public initArena(
    kit: KitConfig,
    mode: GameMode = this.currentMode,
    mapTheme?: MapThemeId,
  ): void {
    this.clearDynamicMeshes();

    const arena = buildArenaMap(mode, mapTheme);
    this.applyArenaMetadata(arena);
    this.voxels = arena.voxels;
    this.teams = arena.teams;
    this.generators = arena.generators;
    this.drops = [];
    this.projectiles = [];
    this.tnts = [];
    this.killFeed = [];
    this.matchTime = 0;
    this.bedsAutoBroken = false;
    this.suddenDeathStarted = false;
    this.suddenDeathTimer = 0;
    this.lastWarningSecond = -1;
    this.lastDiamondTier = 1;
    this.lastEmeraldTier = 1;
    this.hitstopTimer = 0;
    this.trauma = 0;
    this.activeMineKey = null;
    this.activeMineProgress = 0;
    this.voxelCoordCache.clear();
    this.worldMeshDirty = true;
    this.worldMeshUrgent = true;
    this.needsStaticRedraw = true;
    this.stats = {
      kills: 0,
      finalKills: 0,
      bedsBroken: 0,
      blocksPlaced: 0,
      deaths: 0,
    };

    this.populateWorldDecor();

    const teamPolicies: BotPolicy[] = ['rusher', 'juggernaut', 'saboteur', 'rusher'];
    const teamIdxMap: Record<TeamId, number> = { red: 0, blue: 1, green: 2, yellow: 3, purple: 4 };

    const spawned: Actor[] = [];
    const usedBotNames = new Set<string>();
    for (const teamId of arena.activeTeams) {
      const tIdx = teamIdxMap[teamId] ?? 0;
      for (let i = 0; i < arena.playersPerTeam; i++) {
        const spawnTile = this.teams[teamId].spawnTile;
        const off = getTeamSpawnOffset(i, spawnTile, this.arenaCenterX, this.arenaCenterZ);
        if (teamId === 'red' && i === 0) {
          const player = createActorFromKit(
            'player',
            'You',
            'red',
            true,
            STANDARD_KIT,
            spawnTile,
            this.arenaCenterX,
            this.arenaCenterZ,
          );
          player.x += off.dx;
          player.z += off.dz;
          spawned.push(player);
        } else {
          const botId = i === 0 ? `bot_${teamId}` : `bot_${teamId}_${i}`;
          let botName = pickRandomBotName(usedBotNames);
          let banGuard = 0;
          while (isPlayerNameBanned(botName, this.bannedPlayers) && banGuard < 40) {
            botName = pickRandomBotName(usedBotNames);
            banGuard++;
          }
          if (isPlayerNameBanned(botName, this.bannedPlayers)) {
            botName = `RoyalGuard_${spawned.length + 1}`;
            while (isPlayerNameBanned(botName, this.bannedPlayers)) {
              botName = `${botName}X`;
            }
          }
          const bot = createActorFromKit(
            botId,
            botName,
            teamId,
            false,
            STANDARD_KIT,
            spawnTile,
            this.arenaCenterX,
            this.arenaCenterZ,
          );
          bot.x += off.dx;
          bot.z += off.dz;
          bot.policy = teamPolicies[(i + tIdx) % teamPolicies.length];
          bot.aiState = (i + tIdx) % 2 === 0 ? 'gather' : 'defend';
          bot.aiTimer = 1.8 + ((i + tIdx) % 4) * 0.6;
          spawned.push(bot);
        }
      }
    }

    this.actors = spawned;
    for (const actor of this.actors) {
      this.ensureActorRig(actor);
    }
    this.syncWorldInstances();
    this.worldMeshDirty = false;
  }

  public setPlayerAvatar(avatar: AvatarConfig): void {
    this.playerAvatar = { ...avatar };
    applyAvatarToViewModel(this.viewModel, this.playerAvatar, this.assets, () => {
      this.needsStaticRedraw = true;
    });
    const player = this.getPlayer();
    if (player) {
      const rig = this.ensureActorRig(player);
      applyAvatarToActorRig(rig, this.playerAvatar, this.teams[player.team].color, this.assets, () => {
        this.needsStaticRedraw = true;
      });
    }
    this.needsStaticRedraw = true;
  }

  private populateWorldDecor(): void {
    const theme = MAP_THEMES[this.currentMapTheme];
    const centerRock = createIslandUndersideGroup(
      this.arenaMidSize,
      this.arenaMidSize,
      this.assets,
      theme.midCrystalHex,
    );
    centerRock.position.set(this.arenaCenterX, 0, this.arenaCenterZ);
    this.worldDecorGroup.add(centerRock);

    for (const d of this.diamondCenters) {
      const rock = createIslandUndersideGroup(
        this.arenaDiamondSize,
        this.arenaDiamondSize,
        this.assets,
        theme.diamondCrystalHex,
      );
      rock.position.set(d.x + 0.5, 0, d.z + 0.5);
      this.worldDecorGroup.add(rock);
    }

    for (const r of this.baseRects) {
      const t = this.teams[r.id];
      const rock = createIslandUndersideGroup(r.w, r.d, this.assets, new THREE.Color(t.color).getHex());
      rock.position.set(r.cx, 0, r.cz);
      this.worldDecorGroup.add(rock);

      const bed = createBedModel(t.color, t.bedFoot, t.bedHead, this.assets);
      this.worldDecorGroup.add(bed);
      this.bedGroups.set(t.id, bed);

      const shopGroup = createNpcModel('shop', this.assets);
      shopGroup.position.set(t.shopNpcTile.x + 0.5, t.shopNpcTile.y, t.shopNpcTile.z + 0.5);
      shopGroup.rotation.y = Math.atan2(
        t.spawnTile.x - t.shopNpcTile.x,
        t.spawnTile.z - t.shopNpcTile.z,
      );
      this.worldDecorGroup.add(shopGroup);
      this.shopNpcs.push({
        team: t.id,
        role: 'shop',
        x: t.shopNpcTile.x + 0.5,
        y: t.shopNpcTile.y,
        z: t.shopNpcTile.z + 0.5,
        group: shopGroup,
      });

      const upgGroup = createNpcModel('upgrades', this.assets);
      upgGroup.position.set(t.upgradeNpcTile.x + 0.5, t.upgradeNpcTile.y, t.upgradeNpcTile.z + 0.5);
      upgGroup.rotation.y = Math.atan2(
        t.spawnTile.x - t.upgradeNpcTile.x,
        t.spawnTile.z - t.upgradeNpcTile.z,
      );
      this.worldDecorGroup.add(upgGroup);
      this.shopNpcs.push({
        team: t.id,
        role: 'upgrades',
        x: t.upgradeNpcTile.x + 0.5,
        y: t.upgradeNpcTile.y,
        z: t.upgradeNpcTile.z + 0.5,
        group: upgGroup,
      });
    }

    const forgePriority: Record<ResourceType, number> = {
      emerald: 4,
      diamond: 3,
      gold: 2,
      iron: 1,
    };
    const forgeByTile = new Map<string, (typeof this.generators)[number]>();
    for (const gen of this.generators) {
      const k = `${gen.x},${gen.y},${gen.z}`;
      const existing = forgeByTile.get(k);
      if (!existing || forgePriority[gen.type] > forgePriority[existing.type]) {
        forgeByTile.set(k, gen);
      }
    }
    for (const gen of forgeByTile.values()) {
      const forge = createForgeModel(gen.type, this.assets);
      forge.group.position.set(gen.x + 0.5, gen.y, gen.z + 0.5);
      this.worldDecorGroup.add(forge.group);
      this.forgeVisuals.push({
        group: forge.group,
        crystal: forge.crystal,
        ring: forge.ring,
        baseY: forge.baseY,
        phase: Math.random() * Math.PI * 2,
      });
    }

    // Biome Architectural Corner Monuments at Mid Island outer corners (placed strictly where floor exists & y=BASE_Y is clear)
    const midCorners: Array<[number, number]> = [
      [this.midRect.x, this.midRect.z],
      [this.midRect.x + this.midRect.w - 1, this.midRect.z],
      [this.midRect.x, this.midRect.z + this.midRect.d - 1],
      [this.midRect.x + this.midRect.w - 1, this.midRect.z + this.midRect.d - 1],
    ];
    for (const [cx, cz] of midCorners) {
      if (
        this.voxels.has(voxelKey(cx, BASE_Y - 1, cz)) &&
        !this.voxels.has(voxelKey(cx, BASE_Y, cz)) &&
        !this.voxels.has(voxelKey(cx, BASE_Y + 1, cz))
      ) {
        const pillar = createBiomeCornerPillarModel(
          this.currentMapTheme,
          theme.midCrystalHex,
          this.assets,
        );
        pillar.position.set(cx + 0.5, BASE_Y, cz + 0.5);
        this.worldDecorGroup.add(pillar);
      }
    }

    // Team Keep Heraldic Corner Banners at clear base corners away from spawns, beds & villagers
    for (const r of this.baseRects) {
      const t = this.teams[r.id];
      const corners: Array<[number, number]> = [
        [r.x, r.z],
        [r.x + r.w - 1, r.z],
        [r.x, r.z + r.d - 1],
        [r.x + r.w - 1, r.z + r.d - 1],
      ];
      let placed = 0;
      for (const [cx, cz] of corners) {
        if (placed >= 2) break;
        const nearBed =
          Math.hypot(cx - t.bedHead.x, cz - t.bedHead.z) < 2.1 ||
          Math.hypot(cx - t.bedFoot.x, cz - t.bedFoot.z) < 2.1;
        const nearSpawnOrNpc =
          Math.hypot(cx - t.spawnTile.x, cz - t.spawnTile.z) < 2.2 ||
          Math.hypot(cx - t.shopNpcTile.x, cz - t.shopNpcTile.z) < 1.8 ||
          Math.hypot(cx - t.upgradeNpcTile.x, cz - t.upgradeNpcTile.z) < 1.8;
        if (
          !nearBed &&
          !nearSpawnOrNpc &&
          this.voxels.has(voxelKey(cx, BASE_Y - 1, cz)) &&
          !this.voxels.has(voxelKey(cx, BASE_Y, cz)) &&
          !this.voxels.has(voxelKey(cx, BASE_Y + 1, cz))
        ) {
          const banner = createTeamCornerBannerModel(t.color, this.assets);
          banner.position.set(cx + 0.5, BASE_Y, cz + 0.5);
          banner.rotation.y = Math.atan2(this.arenaCenterX - (cx + 0.5), this.arenaCenterZ - (cz + 0.5));
          this.worldDecorGroup.add(banner);
          placed++;
        }
      }
    }
  }

  private ensureActorRig(actor: Actor): ActorModelRig {
    let rig = this.actorRigs.get(actor.id);
    if (!rig) {
      const customAvatar = actor.isPlayer ? this.playerAvatar : this.remoteAvatars.get(actor.id);
      const botSkin =
        !actor.isPlayer && actor.policy !== 'golem'
          ? getMinecraftBotSkin(actor.id, actor.team)
          : null;
      rig = createActorModelRig(
        this.teams[actor.team].color,
        actor.isPlayer || Boolean(customAvatar),
        actor.policy === 'golem',
        this.assets,
        { needCustomOverlays: Boolean(customAvatar) },
      );
      if (customAvatar) {
        applyAvatarToActorRig(rig, customAvatar, this.teams[actor.team].color, this.assets, () => {
          this.needsStaticRedraw = true;
        });
        if (!actor.isPlayer && !actor.id.startsWith('hub_')) {
          setRigNameTag(rig, actor.name, this.teams[actor.team].color, this.assets);
        }
      } else if (botSkin) {
        applyMinecraftBotSkin(
          rig,
          botSkin,
          this.teams[actor.team].color,
          actor.name,
          this.assets,
        );
      }
      this.dynamicGroup.add(rig.group);
      this.actorRigs.set(actor.id, rig);
    }
    return rig;
  }

  public getPlayer(): Actor | undefined {
    return this.actors.find((a) => a.id === this.localPlayerId) ?? this.actors.find((a) => a.isPlayer);
  }

  public isNearShop(): boolean {
    const p = this.getPlayer();
    if (!p) return false;
    return isActorAtAnyBase(p, this.baseRects, this.teams);
  }

  public buyShopItem(itemId: string): { ok: boolean; reason?: string } {
    const p = this.getPlayer();
    if (!p) return { ok: false, reason: 'No player' };
    if (!this.isNearShop()) {
      this.sound.playError();
      return { ok: false, reason: 'You can only use the Item Shop at a base!' };
    }
    const item: ShopItem | undefined = SHOP_ITEMS.find((i) => i.id === itemId);
    if (!item) return { ok: false, reason: 'Item not found' };
    const res = purchaseShopItem(p, item);
    if (res.ok) {
      if (this.onlineNet) {
        this.onlineNet.send({ type: 'match:shop_buy', itemId });
      }
      this.sound.playPurchase();
      this.spawnBurst(p.x, p.y + 0.9, p.z, '#34d399', 10);
      this.pushHudSnapshot(true);
    } else {
      this.sound.playError();
    }
    return res;
  }

  public buyTeamUpgrade(upgradeId: TeamUpgradeId): { ok: boolean; reason?: string } {
    const p = this.getPlayer();
    if (!p) return { ok: false, reason: 'No player' };
    if (!this.isNearShop()) {
      this.sound.playError();
      return { ok: false, reason: 'You can only use Team Upgrades at a base!' };
    }
    const team = this.teams[p.team];
    const res = purchaseTeamUpgrade(p.wallet, team.upgrades, upgradeId);
    if (res.ok) {
      syncOreHotbarSlots(p);
      if (this.onlineNet) {
        this.onlineNet.send({ type: 'match:upgrade_buy', upgradeId });
      }
      this.sound.playPurchase();
      this.pushFeed(`Team unlocked ${upgradeId.replace('_', ' ')} Tier ${res.newTier}!`, '#38bdf8');
      this.pushHudSnapshot(true);
    } else {
      this.sound.playError();
    }
    return res;
  }

  public buyTeamTrap(trapId: TrapId): { ok: boolean; reason?: string } {
    const p = this.getPlayer();
    if (!p) return { ok: false, reason: 'No player' };
    if (!this.isNearShop()) {
      this.sound.playError();
      return { ok: false, reason: 'You can only arm Base Traps at a base!' };
    }
    const team = this.teams[p.team];
    const res = purchaseTeamTrap(p.wallet, team, trapId);
    if (res.ok) {
      syncOreHotbarSlots(p);
      if (this.onlineNet) {
        this.onlineNet.send({ type: 'match:trap_buy', trapId });
      }
      this.sound.playPurchase();
      this.pushFeed(`Armed Base Trap (${team.traps.length}/3)!`, '#38bdf8');
      this.pushHudSnapshot(true);
    } else {
      this.sound.playError();
    }
    return res;
  }

  private getAimOriginAndDir(actor: Actor): {
    ox: number;
    oy: number;
    oz: number;
    dx: number;
    dy: number;
    dz: number;
  } {
    const eyeH = actor.sneaking ? 1.4 : 1.62;
    const cp = Math.cos(actor.pitch);
    const dx = -Math.sin(actor.yaw) * cp;
    const dy = Math.sin(actor.pitch);
    const dz = -Math.cos(actor.yaw) * cp;
    return {
      ox: actor.x,
      oy: actor.y + eyeH,
      oz: actor.z,
      dx,
      dy,
      dz,
    };
  }

  /**
   * Fast Amanatides-Woo 3D Voxel DDA Raycast.
   */
  private raycastVoxels(
    ox: number,
    oy: number,
    oz: number,
    dx: number,
    dy: number,
    dz: number,
    maxDist: number,
  ): VoxelRayHit | null {
    let x = Math.floor(ox);
    let y = Math.floor(oy);
    let z = Math.floor(oz);

    const stepX = dx > 0 ? 1 : dx < 0 ? -1 : 0;
    const stepY = dy > 0 ? 1 : dy < 0 ? -1 : 0;
    const stepZ = dz > 0 ? 1 : dz < 0 ? -1 : 0;

    const tDeltaX = dx !== 0 ? Math.abs(1 / dx) : 1e9;
    const tDeltaY = dy !== 0 ? Math.abs(1 / dy) : 1e9;
    const tDeltaZ = dz !== 0 ? Math.abs(1 / dz) : 1e9;

    let tMaxX = dx > 0 ? (x + 1 - ox) * tDeltaX : dx < 0 ? (ox - x) * tDeltaX : 1e9;
    let tMaxY = dy > 0 ? (y + 1 - oy) * tDeltaY : dy < 0 ? (oy - y) * tDeltaY : 1e9;
    let tMaxZ = dz > 0 ? (z + 1 - oz) * tDeltaZ : dz < 0 ? (oz - z) * tDeltaZ : 1e9;

    let nx = 0;
    let ny = 0;
    let nz = 0;
    let dist = 0;

    for (let i = 0; i < 40; i++) {
      if (inBounds(x, y, z, this.arenaWidth, this.arenaDepth)) {
        const blk = this.voxels.get(voxelKey(x, y, z));
        if (blk && i > 0) {
          return { vx: x, vy: y, vz: z, nx, ny, nz, dist, block: blk };
        }
      }
      if (tMaxX < tMaxY && tMaxX < tMaxZ) {
        dist = tMaxX;
        tMaxX += tDeltaX;
        x += stepX;
        nx = -stepX;
        ny = 0;
        nz = 0;
      } else if (tMaxY < tMaxZ) {
        dist = tMaxY;
        tMaxY += tDeltaY;
        y += stepY;
        nx = 0;
        ny = -stepY;
        nz = 0;
      } else {
        dist = tMaxZ;
        tMaxZ += tDeltaZ;
        z += stepZ;
        nx = 0;
        ny = 0;
        nz = -stepZ;
      }
      if (dist > maxDist) break;
    }
    return null;
  }

  private raycastEnemyActor(
    actor: Actor,
    ox: number,
    oy: number,
    oz: number,
    dx: number,
    dy: number,
    dz: number,
    maxDist: number,
  ): Actor | null {
    let best: Actor | null = null;
    let bestDist = maxDist;
    for (const target of this.actors) {
      if (target.team === actor.team || !target.alive) continue;
      // Sphere/capsule proximity along ray
      const tx = target.x - ox;
      const ty = target.y + target.height * 0.5 - oy;
      const tz = target.z - oz;
      const proj = tx * dx + ty * dy + tz * dz;
      if (proj < 0 || proj > bestDist) continue;
      const px = ox + dx * proj;
      const py = oy + dy * proj;
      const pz = oz + dz * proj;
      const horizErr = Math.hypot(px - target.x, pz - target.z);
      const vertErr = Math.abs(py - (target.y + target.height * 0.5));
      if (horizErr <= target.radius + 0.35 && vertErr <= target.height * 0.65) {
        const hitClear =
          hasVoxelLineOfSight(this.voxels, ox, oy, oz, px, py, pz, this.arenaWidth, this.arenaDepth) &&
          hasVoxelLineOfSight(
            this.voxels,
            ox,
            oy,
            oz,
            (px + target.x) * 0.5,
            py,
            (pz + target.z) * 0.5,
            this.arenaWidth,
            this.arenaDepth,
          );
        if (!hitClear) continue;
        bestDist = proj;
        best = target;
      }
    }
    return best;
  }

  private raycastNpc(
    ox: number,
    oy: number,
    oz: number,
    dx: number,
    dy: number,
    dz: number,
    maxDist: number,
  ): { role: 'shop' | 'upgrades' } | null {
    for (const npc of this.shopNpcs) {
      const tx = npc.x - ox;
      const ty = npc.y + 0.9 - oy;
      const tz = npc.z - oz;
      const proj = tx * dx + ty * dy + tz * dz;
      if (proj < 0 || proj > maxDist) continue;
      const px = ox + dx * proj;
      const py = oy + dy * proj;
      const pz = oz + dz * proj;
      if (Math.hypot(px - npc.x, pz - npc.z) <= 0.65 && Math.abs(py - (npc.y + 0.9)) <= 1.05) {
        return { role: npc.role };
      }
    }
    return null;
  }

  private raycastLobbyStation(
    ox: number,
    oy: number,
    oz: number,
    dx: number,
    dy: number,
    dz: number,
    maxDist: number,
  ): LobbyStationSpec | null {
    let best: LobbyStationSpec | null = null;
    let bestProj = maxDist;
    for (const st of this.lobbyStations) {
      const isPortal = st.npcRole === 'portal';
      const targetY = st.y + (isPortal ? 2.2 : 0.95);
      const tx = st.x - ox;
      const ty = targetY - oy;
      const tz = st.z - oz;
      const proj = tx * dx + ty * dy + tz * dz;
      if (proj < 0 || proj > bestProj) continue;
      const px = ox + dx * proj;
      const py = oy + dy * proj;
      const pz = oz + dz * proj;
      const rad = isPortal ? 2.3 : 0.72;
      const halfH = isPortal ? 2.35 : 1.1;
      if (Math.hypot(px - st.x, pz - st.z) <= rad && Math.abs(py - targetY) <= halfH) {
        bestProj = proj;
        best = st;
      }
    }
    return best;
  }

  private pickLobbyStationAtClient(clientX: number, clientY: number): LobbyStationSpec | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ndcY = -((clientY - rect.top) / rect.height) * 2 + 1;
    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), this.camera);
    const hits = raycaster.intersectObjects(
      this.lobbyStationVisuals.map((v) => v.group),
      true,
    );
    if (hits.length === 0) return null;
    let obj: THREE.Object3D | null = hits[0].object;
    while (obj) {
      const vis = this.lobbyStationVisuals.find((v) => v.group === obj);
      if (vis) return vis.spec;
      obj = obj.parent;
    }
    return null;
  }

  private activateLobbyStation(station: LobbyStationSpec): void {
    this.sound.unlock();
    if (station.action.kind === 'portal') {
      this.sound.playAbility();
    } else if (station.action.kind === 'mode' || station.action.kind === 'map_cycle') {
      this.sound.playHotbarClick();
    } else {
      this.sound.playVillagerTalk();
    }
    if (station.action.kind !== 'mode' && station.action.kind !== 'map_cycle') {
      this.exitPointerLockSafe();
    }
    this.spawnBurst(station.x, station.y + 1.2, station.z, station.accentHex, 10);
    this.onLobbyInteract?.(station.action);
  }

  public triggerLobbyInteract(): boolean {
    if (this.phase !== 'lobby' || this.lobbyMenuOpen || this.modalCoverOpen) return false;
    const p = this.getPlayer();
    if (!p) return false;
    const aim = this.getAimOriginAndDir(p);
    const target =
      this.raycastLobbyStation(aim.ox, aim.oy, aim.oz, aim.dx, aim.dy, aim.dz, 7.5) ??
      this.activeLobbyTarget ??
      findClosestLobbyStation(p.x, p.y, p.z, this.lobbyStations, 3.8);
    if (!target) return false;
    this.activateLobbyStation(target);
    return true;
  }

  private triggerPlayerJump(): void {
    const p = this.getPlayer();
    if (!p) return;
    const res = applyActorJump(p, {
      holdingJump: true,
      inLadder: this.isActorInLadder(p),
    });
    if (res.mode === 'ground') {
      this.sound.playJump();
    }
  }

  public triggerKitActive(): void {
    // Combat kits removed — all players play with equal gear
  }

  private triggerPlayerLeftClick(): void {
    const p = this.getPlayer();
    if (!p || !p.alive) return;

    const aim = this.getAimOriginAndDir(p);
    const slot = p.hotbar[p.selectedSlot];

    // Check melee target first (3.4 blocks reach)
    const target = this.raycastEnemyActor(p, aim.ox, aim.oy, aim.oz, aim.dx, aim.dy, aim.dz, 3.4);
    if (target) {
      if (p.attackCooldown <= 0) {
        p.attackCooldown = 0.22;
        p.attackSwingTimer = 0.16;
        this.sound.playSwing();
        const isCrit = !p.grounded && p.vy < -0.5;
        const usingKb = slot?.kind === 'knockback_stick';
        if (this.onlineNet) {
          this.onlineNet.send({
            type: 'match:melee',
            targetId: target.id,
            isCrit,
            usingKb,
          });
          this.hitConfirmTimer = 0.15;
          return;
        }
        const dmg = computeMeleeDamage(p, target, this.teams[p.team], this.teams[target.team], {
          usingKnockbackStick: usingKb,
          isCrit,
        });
        const knock = usingKb ? 12.5 : p.sprinting ? 8.8 : 6.2;
        this.damageAndKnock(p, target, dmg, knock, isCrit);
        if (isCrit) {
          this.spawnBurst(target.x, target.y + 1.2, target.z, '#fb923c', 10);
        }
        this.hitConfirmTimer = 0.15;
      }
      return;
    }

    // Swing animation even on air/block click
    if (p.attackCooldown <= 0) {
      p.attackCooldown = 0.18;
      p.attackSwingTimer = 0.14;
      this.sound.playSwing();
    }

    // Start mining block in crosshair
    const hit = this.raycastVoxels(aim.ox, aim.oy, aim.oz, aim.dx, aim.dy, aim.dz, 4.6);
    if (hit && !hit.block.protectedMap) {
      if (hit.block.bedTeam === p.team) return; // Never break your own bed!
      this.mineVoxelStep(p, hit, 0.08);
    }
  }

  private fireBowArrow(p: Actor, charge: number): void {
    if (p.attackCooldown > 0) return;
    const arrowIdx = p.hotbar.findIndex((s) => s?.kind === 'arrow' && s.count > 0);
    if (arrowIdx === -1) {
      this.sound.playError();
      this.pushFeed('Out of Arrows! Buy Arrows in Ranged shop.', '#fca5a5');
      return;
    }
    p.attackCooldown = 0.42;
    p.bowReleaseTimer = 0.18;
    this.sound.playBowRelease(charge);
    if (this.onlineNet) {
      this.onlineNet.send({
        type: 'match:fire_proj',
        kind: 'arrow',
        yaw: p.yaw,
        pitch: p.pitch,
        charge,
        slot: p.selectedSlot,
      });
      return;
    }
    if (arrowIdx !== -1) this.consumeHotbarSlot(p, arrowIdx, false);
    const powerScale = 0.72 + Math.max(0, Math.min(1, charge)) * 0.48;
    this.spawnProjectile3D(
      'arrow',
      p,
      p.yaw,
      p.pitch,
      24 + powerScale * 8,
      Math.round(computeBowDamage(p) * powerScale),
      2.0,
    );
  }

  private tryPlaceHeldBlock(p: Actor): boolean {
    const slot = p.hotbar[p.selectedSlot];
    if (!slot || slot.count <= 0) return false;
    const blockKind = blockKindFromSlot(slot.kind);
    if (!blockKind) return false;

    const aim = this.getAimOriginAndDir(p);
    const hit = this.raycastVoxels(aim.ox, aim.oy, aim.oz, aim.dx, aim.dy, aim.dz, 4.8);
    const target = findBlockPlacementTarget(
      this.voxels,
      this.teams,
      p,
      aim,
      hit,
      this.arenaWidth,
      this.arenaDepth,
    );
    if (!target) return false;

    if (
      placeVoxelAt(
        this.voxels,
        this.teams,
        target.x,
        target.y,
        target.z,
        blockKind,
        p.team,
        this.arenaWidth,
        this.arenaDepth,
      )
    ) {
      if (target.liftPlayerY !== undefined) {
        p.y = target.liftPlayerY;
      }
      this.worldMeshDirty = true;
      this.worldMeshUrgent = true;
      p.attackSwingTimer = 0.12;
      p.useAnimTimer = 0.16;
      const usedSlot = p.selectedSlot;
      this.consumeHotbarSlot(p, usedSlot);
      this.stats.blocksPlaced += 1;
      this.sound.playBlockPlace(blockKind);
      this.spawnBurst(target.x + 0.5, target.y + 0.5, target.z + 0.5, '#e2e8f0', 4);
      if (this.onlineNet) {
        this.onlineNet.send({
          type: 'match:place_block',
          x: target.x,
          y: target.y,
          z: target.z,
          kind: blockKind,
          slot: usedSlot,
        });
      }
      return true;
    }
    return false;
  }

  private triggerPlayerRightClick(fromMouseHold = false): void {
    const p = this.getPlayer();
    if (!p || !p.alive) return;

    const aim = this.getAimOriginAndDir(p);

    // 1. Check NPC interaction first
    const npcHit = this.raycastNpc(aim.ox, aim.oy, aim.oz, aim.dx, aim.dy, aim.dz, 4.6);
    if (npcHit) {
      this.sound.playVillagerTalk();
      this.onOpenShop(npcHit.role === 'shop' ? 'items' : 'upgrades');
      return;
    }

    const slot = p.hotbar[p.selectedSlot];
    if (!slot) return;

    // 2. Sword block-hitting (1.8 Hypixel style)
    if (slot.kind === 'sword') {
      p.blocking = true;
      return;
    }

    // 3. Block Placement (supports spam-clicking + jump-pillar + bridge-edge assist)
    if (blockKindFromSlot(slot.kind)) {
      this.tryPlaceHeldBlock(p);
      return;
    }

    // 4. TNT placement (auto-ignites!)
    if (slot.kind === 'tnt') {
      const hit = this.raycastVoxels(aim.ox, aim.oy, aim.oz, aim.dx, aim.dy, aim.dz, 4.8);
      const tx = hit ? hit.vx + hit.nx + 0.5 : Math.floor(p.x + aim.dx * 1.5) + 0.5;
      const ty = hit ? hit.vy + hit.ny + 0.5 : Math.floor(p.y) + 0.5;
      const tz = hit ? hit.vz + hit.nz + 0.5 : Math.floor(p.z + aim.dz * 1.5) + 0.5;
      const usedSlot = p.selectedSlot;
      p.useAnimTimer = 0.22;
      this.consumeHotbarSlot(p, usedSlot);
      this.sound.playBlockPlace('wood');
      this.sound.playTntFuse();
      if (this.onlineNet) {
        this.onlineNet.send({ type: 'match:place_tnt', x: tx, y: ty, z: tz, slot: usedSlot });
        return;
      }
      this.tnts.push({
        id: this.nextId++,
        team: p.team,
        ownerId: p.id,
        x: tx,
        y: ty,
        z: tz,
        vy: 0,
        fuse: 2.2,
        maxFuse: 2.2,
      });
      this.pushHudSnapshot(true);
      return;
    }

    // 5. Bow (hold-to-draw on right mouse button, instant fire on [F])
    if (slot.kind === 'void_bow') {
      if (fromMouseHold) {
        if (p.attackCooldown <= 0) {
          if ((p.bowDrawProgress ?? 0) < 0.04) this.sound.playBowDraw();
          p.bowDrawProgress = Math.max(0.08, p.bowDrawProgress ?? 0);
        }
      } else {
        this.fireBowArrow(p, 0.75);
      }
      return;
    }

    // 6. Fireball / Bridge Egg / Ender Pearl
    if (slot.kind === 'fireball' || slot.kind === 'bridge_egg' || slot.kind === 'ender_pearl') {
      const usedSlot = p.selectedSlot;
      p.useAnimTimer = 0.22;
      this.consumeHotbarSlot(p, usedSlot);
      this.sound.playThrow(slot.kind);
      const projKind =
        slot.kind === 'fireball'
          ? 'fireball'
          : slot.kind === 'bridge_egg'
            ? 'bridge_egg'
            : 'pearl';
      if (this.onlineNet) {
        this.onlineNet.send({
          type: 'match:fire_proj',
          kind: projKind,
          yaw: p.yaw,
          pitch: p.pitch,
          charge: 1,
          slot: usedSlot,
        });
        return;
      }
      if (projKind === 'fireball') {
        this.spawnProjectile3D('fireball', p, p.yaw, p.pitch, 18, 28, 2.8);
      } else if (projKind === 'bridge_egg') {
        this.spawnProjectile3D('bridge_egg', p, p.yaw, p.pitch, 15, 0, 1.5);
      } else {
        this.spawnProjectile3D('pearl', p, p.yaw, p.pitch, 21, 0, 1.8);
      }
      return;
    }

    // 7. Consumables (Golden Apple, Speed II, Jump V, Invisibility, Magic Milk)
    if (
      slot.kind === 'golden_apple' ||
      slot.kind === 'potion_speed' ||
      slot.kind === 'potion_jump' ||
      slot.kind === 'potion_invis' ||
      slot.kind === 'magic_milk'
    ) {
      const usedSlot = p.selectedSlot;
      p.consumeAnimTimer = 0.34;
      this.consumeHotbarSlot(p, usedSlot);
      this.sound.playConsume(slot.kind);
      if (this.onlineNet) {
        this.onlineNet.send({ type: 'match:consume', slot: usedSlot });
        return;
      }
      if (slot.kind === 'golden_apple') {
        p.hp = Math.min(p.maxHp, p.hp + 40);
        p.shieldHp = Math.min(30, p.shieldHp + 20);
        p.regenTimer = Math.max(p.regenTimer, 6.0);
        this.spawnBurst(p.x, p.y + 1, p.z, '#facc15', 12);
        this.spawnBurst(p.x, p.y + 1.15, p.z, '#34d399', 8);
        this.pushFeed('Golden Apple: Absorption & Regen II (6s)!', '#fde047');
      } else if (slot.kind === 'potion_speed') {
        p.speedBoostTimer = Math.max(p.speedBoostTimer, 45);
        this.pushFeed('Speed II active for 45s!', '#38bdf8');
      } else if (slot.kind === 'potion_jump') {
        p.jumpBoostTimer = Math.max(p.jumpBoostTimer, 45);
        this.pushFeed('Jump Boost V active for 45s!', '#34d399');
      } else if (slot.kind === 'potion_invis') {
        p.invisTimer = Math.max(p.invisTimer, 30);
        this.pushFeed('Invisibility active for 30s!', '#c4b5fd');
      } else if (slot.kind === 'magic_milk') {
        p.magicMilkTimer = Math.max(p.magicMilkTimer, 30);
        this.pushFeed('Magic Milk: Trap immunity for 30s!', '#f8fafc');
      }
      this.pushHudSnapshot(true);
      return;
    }

    // 8. Pop-Up Tower (3D 3x3x4 Wool Fort with interior ladder!)
    if (slot.kind === 'popup_tower') {
      const fdx = -Math.sin(p.yaw);
      const fdz = -Math.cos(p.yaw);
      const cx = Math.floor(p.x + fdx * 2.5);
      const cz = Math.floor(p.z + fdz * 2.5);
      const by = Math.floor(p.y);
      if (this.onlineNet) {
        const usedSlot = p.selectedSlot;
        p.useAnimTimer = 0.22;
        this.consumeHotbarSlot(p, usedSlot);
        this.sound.playThrow('popup_tower');
        this.onlineNet.send({
          type: 'match:place_popup_tower',
          cx,
          by,
          cz,
          fdx,
          fdz,
          slot: usedSlot,
        });
        return;
      }
      let count = 0;
      for (let h = 0; h < 4; h++) {
        for (let dz = -1; dz <= 1; dz++) {
          for (let dx = -1; dx <= 1; dx++) {
            const isEdge = Math.abs(dx) === 1 || Math.abs(dz) === 1;
            if (!isEdge) continue;
            if (h === 0 && dz === -Math.round(fdz) && dx === -Math.round(fdx)) continue; // Doorway
            if (h === 3 && (Math.abs(dx) + Math.abs(dz)) % 2 === 1) continue; // Battlements
            if (placeVoxelAt(this.voxels, this.teams, cx + dx, by + h, cz + dz, 'wool', p.team, this.arenaWidth, this.arenaDepth)) {
              count++;
            }
          }
        }
        // Interior ladder column
        if (h < 3) {
          placeVoxelAt(this.voxels, this.teams, cx, by + h, cz, 'ladder', p.team, this.arenaWidth, this.arenaDepth);
        }
      }
      if (count > 0) {
        this.worldMeshDirty = true;
        this.worldMeshUrgent = true;
        this.stats.blocksPlaced += count;
        p.useAnimTimer = 0.22;
        this.consumeHotbarSlot(p, p.selectedSlot);
        this.sound.playThrow('popup_tower');
        this.spawnBurst(cx + 0.5, by + 2, cz + 0.5, '#f8fafc', 18);
      }
      return;
    }

    // 9. Dream Defender Iron Golem
    if (slot.kind === 'golem_egg') {
      const gx = p.x + aim.dx * 1.4;
      const gy = p.y;
      const gz = p.z + aim.dz * 1.4;
      const usedSlot = p.selectedSlot;
      p.useAnimTimer = 0.22;
      this.consumeHotbarSlot(p, usedSlot);
      this.sound.playThrow('golem_egg');
      if (this.onlineNet) {
        this.onlineNet.send({ type: 'match:spawn_golem', x: gx, y: gy, z: gz, slot: usedSlot });
        return;
      }
      const golem = createActorFromKit(
        `golem_${this.nextId++}`,
        'Iron Golem',
        p.team,
        false,
        STANDARD_KIT,
        this.teams[p.team].bedFoot,
        this.arenaCenterX,
        this.arenaCenterZ,
      );
      golem.policy = 'golem';
      golem.maxHp = 180;
      golem.hp = 180;
      golem.radius = 0.48;
      golem.height = 2.4;
      golem.x = gx;
      golem.y = gy;
      golem.z = gz;
      this.actors.push(golem);
      this.ensureActorRig(golem);
      this.spawnBurst(golem.x, golem.y + 1.2, golem.z, '#cbd5e1', 16);
      this.pushHudSnapshot(true);
    }
  }

  private consumeHotbarSlot(actor: Actor, idx: number, resetSelected = true): void {
    const slot = actor.hotbar[idx];
    if (!slot) return;
    slot.count -= 1;
    if (slot.count <= 0) {
      actor.hotbar[idx] = null;
      if (resetSelected && actor.selectedSlot === idx) {
        actor.selectedSlot = 0;
      }
    }
    if (actor.isPlayer) this.pushHudSnapshot(true);
  }

  private mineVoxelStep(actor: Actor, hit: VoxelRayHit, stepSec: number): void {
    const key = voxelKey(hit.vx, hit.vy, hit.vz);
    const blk = hit.block;
    if (blk.protectedMap) return;

    if (blk.bedTeam && blk.bedTeam !== actor.team) {
      const victimTeam = blk.bedTeam;
      const rate = computeMiningRate(actor, this.teams[actor.team], 'bed');
      const bedKey = `bed_${victimTeam}`;
      if (actor.miningTargetKey !== bedKey) {
        actor.miningTargetKey = bedKey;
        actor.miningProgress = 0;
      }
      actor.miningProgress = (actor.miningProgress || 0) + rate * stepSec;
      const bedMax = 45;
      if (actor.isPlayer) {
        this.activeMineKey = key;
        this.activeMineProgress = actor.miningProgress;
        this.activeMineMax = bedMax;
      }
      this.spawnBurst(hit.vx + 0.5, hit.vy + 0.5, hit.vz + 0.5, this.teams[victimTeam].color, 3);
      if (actor.miningProgress >= bedMax) {
        actor.miningProgress = 0;
        actor.miningTargetKey = undefined;
        this.activeMineKey = null;
        this.activeMineProgress = 0;
        if (this.onlineNet) {
          this.onlineNet.send({ type: 'match:mine_break', x: hit.vx, y: hit.vy, z: hit.vz });
        } else {
          this.breakTeamBed(victimTeam, actor);
        }
      }
      return;
    }

    const rate = computeMiningRate(actor, this.teams[actor.team], blk.kind);
    blk.hp -= rate * stepSec;
    if (actor.isPlayer) {
      this.activeMineKey = key;
      this.activeMineProgress = blk.maxHp - blk.hp;
      this.activeMineMax = blk.maxHp;
      const now = performance.now();
      if (now - this.lastMineSoundAt > 210) {
        this.lastMineSoundAt = now;
        this.sound.playMineTick(blk.kind);
      }
    }
    this.spawnBurst(hit.vx + 0.5, hit.vy + 0.5, hit.vz + 0.5, '#cbd5e1', 3);

    if (blk.hp <= 0) {
      this.voxels.delete(key);
      this.worldMeshDirty = true;
      this.worldMeshUrgent = true;
      this.activeMineKey = null;
      this.activeMineProgress = 0;
      this.sound.playBlockBreak(blk.kind);
      if (this.onlineNet) {
        this.onlineNet.send({ type: 'match:mine_break', x: hit.vx, y: hit.vy, z: hit.vz });
      }
    }
  }

  private breakTeamBed(victimTeam: TeamId, breaker: Actor): void {
    if (!destroyBed(this.teams, this.voxels, victimTeam)) return;
    const bedMesh = this.bedGroups.get(victimTeam);
    if (bedMesh) bedMesh.visible = false;
    this.sound.playBedBreak();
    this.triggerRumble(0.6, 0.9, 240);
    this.trauma = Math.min(1, this.trauma + 0.55);
    this.hitstopTimer = 0.05;
    const foot = this.teams[victimTeam].bedFoot;
    this.spawnBurst(foot.x + 0.5, foot.y + 0.6, foot.z + 0.5, this.teams[victimTeam].color, 26);

    if (breaker.isPlayer) {
      this.stats.bedsBroken += 1;
    }

    const victimName = this.teams[victimTeam].name;
    this.pushFeed(
      `BED DESTRUCTION > ${victimName} Bed destroyed by ${breaker.name}!`,
      this.teams[victimTeam].color,
    );
    if (victimTeam === this.localTeam) {
      this.setTitleAlert('BED DESTROYED!', 'You will no longer respawn!', '#ef4444', 3.4);
      this.syncMusicState();
    } else {
      this.setTitleAlert(
        `${victimName.toUpperCase()} BED DESTROYED!`,
        `Destroyed by ${breaker.name}`,
        this.teams[victimTeam].color,
        2.6,
      );
    }
    this.pushHudSnapshot(true);
  }

  private damageAndKnock(
    attacker: Actor | null,
    victim: Actor,
    damage: number,
    knockImpulse: number,
    isCrit = false,
  ): void {
    if (victim.isPlayer && this.godMode) return;
    if (victim.hurtCooldown > 0) return;
    const dealt = applyDamageToActor(victim, damage);
    if (dealt <= 0) return;
    victim.hurtCooldown = 0.35;

    if (victim.isPlayer) {
      this.sound.playHurt();
      this.triggerRumble(0.38, 0.78, 160);
    } else if (attacker?.isPlayer) {
      this.sound.playHit(isCrit, victim.blocking);
      this.triggerRumble(isCrit ? 0.5 : 0.22, isCrit ? 0.65 : 0.28, isCrit ? 120 : 80);
    } else {
      this.sound.playHit(false, false);
    }
    this.hitstopTimer = Math.max(this.hitstopTimer, 0.035);
    this.trauma = Math.min(1, this.trauma + (victim.isPlayer ? 0.32 : 0.14));

    let kx = 0;
    let kz = 0;
    if (attacker) {
      const dx = victim.x - attacker.x;
      const dz = victim.z - attacker.z;
      const len = Math.hypot(dx, dz) || 1;
      kx = dx / len;
      kz = dz / len;
    } else {
      kx = Math.sin(victim.yaw);
      kz = Math.cos(victim.yaw);
    }
    victim.vx += kx * knockImpulse;
    victim.vz += kz * knockImpulse;
    victim.vy = Math.max(victim.vy, 4.4);
    victim.grounded = false;
    victim.scaleX = 1.2;
    victim.scaleY = 0.82;

    this.spawnBurst(victim.x, victim.y + 1.1, victim.z, '#fef08a', 8);

    if (victim.hp <= 0) {
      this.processKill(victim, attacker ?? undefined);
    }
  }

  private processKill(victim: Actor, killer?: Actor, cause = 'slain'): void {
    const { finalKill } = handleActorDeath(victim, this.teams, killer, this.actors);
    this.spawnBurst(victim.x, victim.y + 0.9, victim.z, this.teams[victim.team].color, 20);

    if (victim.policy === 'golem') {
      const rig = this.actorRigs.get(victim.id);
      if (rig) {
        this.dynamicGroup.remove(rig.group);
        this.actorRigs.delete(victim.id);
      }
      this.actors = this.actors.filter((a) => a.id !== victim.id);
      return;
    }

    if (victim.isPlayer) {
      this.stats.deaths += 1;
      this.sound.playDefeat();
      if (!finalKill) {
        this.setTitleAlert('YOU DIED!', 'Respawning in 5 seconds...', '#f87171', 2.4);
      }
    }
    if (killer?.isPlayer) {
      this.stats.kills += 1;
      if (finalKill) this.stats.finalKills += 1;
    }

    const msg = killer
      ? `${victim.name} was ${cause} by ${killer.name}${finalKill ? ' · FINAL KILL!' : ''}`
      : `${victim.name} fell into the void${finalKill ? ' · FINAL KILL!' : ''}`;
    this.pushFeed(msg, finalKill ? '#38bdf8' : this.teams[victim.team].color);

    const res = checkVictoryCondition(this.teams, this.localTeam);
    if (res) {
      this.finishMatch(res);
    }
    this.pushHudSnapshot(true);
  }

  private finishMatch(outcome: 'victory' | 'defeat'): void {
    this.outcome = outcome;
    this.phase = 'gameover';
    this.shopMode = 'none';
    this.viewModel.root.visible = false;
    this.sound.setAmbientActive(false);
    this.syncMusicState();
    this.exitPointerLockSafe();
    document.body.dataset.state = 'gameover';
    if (outcome === 'victory') {
      this.sound.playVictory();
    } else {
      this.sound.playDefeat();
    }
    this.pushHudSnapshot(true);
  }

  private spawnProjectile3D(
    kind: Projectile['kind'],
    owner: Actor,
    yaw: number,
    pitch: number,
    speed: number,
    damage: number,
    maxLife: number,
  ): void {
    const cp = Math.cos(pitch);
    const dx = -Math.sin(yaw) * cp;
    const dy = Math.sin(pitch);
    const dz = -Math.cos(yaw) * cp;
    const id = this.nextId++;
    const pr: Projectile = {
      id,
      kind,
      ownerId: owner.id,
      team: owner.team,
      x: owner.x + dx * 0.75,
      y: owner.y + 1.45 + dy * 0.5,
      z: owner.z + dz * 0.75,
      vx: dx * speed,
      vy: dy * speed + (kind === 'pearl' || kind === 'bridge_egg' ? 2.5 : 0),
      vz: dz * speed,
      life: maxLife,
      maxLife,
      damage,
    };
    this.projectiles.push(pr);

    const mesh =
      kind === 'fireball'
        ? new THREE.Mesh(this.projGeoFireball, this.projMatFireball)
        : kind === 'pearl'
          ? new THREE.Mesh(this.projGeoPearl, this.projMatPearl)
          : kind === 'bridge_egg'
            ? new THREE.Mesh(this.projGeoEgg, this.projMatEgg)
            : new THREE.Mesh(this.projGeoArrow, this.projMatArrow);
    this.dynamicGroup.add(mesh);
    this.projectileMeshes.set(id, mesh);
  }

  private explodeAt(
    wx: number,
    wy: number,
    wz: number,
    radiusBlocks: number,
    damage: number,
    team: TeamId,
    ownerId: string,
    breakEndstone: boolean,
  ): void {
    this.sound.playExplosion();
    this.trauma = Math.min(1, this.trauma + 0.5);
    this.hitstopTimer = Math.max(this.hitstopTimer, 0.04);
    this.spawnBurst(wx, wy, wz, '#fb923c', 26);
    this.spawnBurst(wx, wy, wz, '#fef08a', 14);

    const cx = Math.floor(wx);
    const cy = Math.floor(wy);
    const cz = Math.floor(wz);
    const r = Math.ceil(radiusBlocks);
    for (let dy = -r; dy <= r; dy++) {
      for (let dz = -r; dz <= r; dz++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.hypot(dx, dy, dz) > radiusBlocks + 0.25) continue;
          const vx = cx + dx;
          const vy = cy + dy;
          const vz = cz + dz;
          const key = voxelKey(vx, vy, vz);
          const blk = this.voxels.get(key);
          if (!blk || blk.protectedMap || blk.bedTeam) continue;
          if (blk.kind === 'glass' || blk.kind === 'obsidian') continue;
          if (blk.kind === 'endstone' && !breakEndstone) continue;
          this.voxels.delete(key);
          this.worldMeshDirty = true;
          this.worldMeshUrgent = true;
        }
      }
    }

    const owner = this.actors.find((a) => a.id === ownerId) ?? null;
    for (const actor of this.actors) {
      if (!actor.alive) continue;
      const dist = Math.hypot(actor.x - wx, actor.y + 0.9 - wy, actor.z - wz);
      const blastR = radiusBlocks * 1.45;
      if (dist <= blastR) {
        const falloff = Math.max(0.25, 1 - dist / (blastR * 1.2));
        if (actor.team === team && actor.id !== ownerId) continue;

        let finalDmg = Math.round(damage * falloff);
        // Fireball jump: thrower takes light self-damage (<=12%) + high launch!
        if (actor.id === ownerId) finalDmg = Math.min(10, Math.round(finalDmg * 0.28));

        const dx = actor.x - wx;
        const dz = actor.z - wz;
        const hLen = Math.hypot(dx, dz) || 1;
        const push = (actor.id === ownerId ? 13.5 : 11.5) * falloff;
        actor.vx += (dx / hLen) * push;
        actor.vz += (dz / hLen) * push;
        actor.vy = Math.max(actor.vy, (actor.id === ownerId ? 10.5 : 8.2) * falloff);
        actor.grounded = false;

        if (finalDmg > 0) {
          applyDamageToActor(actor, finalDmg);
          if (actor.isPlayer) {
            this.triggerRumble(0.55, 0.85, 200);
          }
          if (actor.hp <= 0) {
            this.processKill(actor, owner ?? undefined, 'blown up');
          }
        }
      }
    }
  }

  private spawnBurst(x: number, y: number, z: number, color: string, count: number): void {
    const hex = _color.set(color).getHex();
    for (let i = 0; i < count; i++) {
      const p = this.particles[this.particleHead];
      this.particleHead = (this.particleHead + 1) % PARTICLE_POOL_SIZE;
      const ang = Math.random() * Math.PI * 2;
      const spd = 1.6 + Math.random() * 4.5;
      p.active = true;
      p.x = x;
      p.y = y;
      p.z = z;
      p.vx = Math.cos(ang) * spd;
      p.vy = 2.0 + Math.random() * 4.5;
      p.vz = Math.sin(ang) * spd;
      p.size = 0.08 + Math.random() * 0.12;
      p.colorHex = hex;
      p.maxLife = 0.28 + Math.random() * 0.35;
      p.life = p.maxLife;
    }
  }

  private setTitleAlert(title: string, subtitle: string, color: string, duration = 2.8): void {
    this.titleAlert = { title, subtitle, color, id: this.nextId++ };
    this.titleAlertTimer = duration;
  }

  private pushFeed(text: string, color: string): void {
    this.killFeed.unshift({
      id: this.nextId++,
      text,
      color,
      time: Math.floor(this.matchTime),
    });
    if (this.killFeed.length > 5) this.killFeed.length = 5;
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.destroyed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private syncGamepadButtonsSnapshot(): void {
    const gp = pollFirstActiveGamepad();
    const snap = gp ? snapshotButtonStates(gp.buttons) : [];
    this.prevGamepadButtons = snap;
    this.padEdgePrevButtons = [...snap];
    this.padLatchedPresses.fill(false);
  }

  private handleGamepadConnected = (): void => {
    if (!this.destroyed && this.padEdgeRafId === 0) {
      this.startGamepadEdgeSampler();
    }
  };

  private startGamepadEdgeSampler(): void {
    if (this.padEdgeRafId !== 0 || this.destroyed) return;
    if (!pollFirstActiveGamepad()) return;

    const sample = () => {
      if (this.destroyed) {
        this.padEdgeRafId = 0;
        return;
      }
      const gp = pollFirstActiveGamepad();
      if (!gp) {
        this.padEdgePrevButtons = [];
        this.padLatchedPresses.fill(false);
        this.padEdgeRafId = 0;
        return;
      }
      const inActiveGameplay =
        this.phase === 'playing' ||
        (this.phase === 'lobby' && !this.lobbyMenuOpen && !this.modalCoverOpen);
      if (!inActiveGameplay || this.shopMode !== 'none' || this.modalCoverOpen) {
        this.padEdgePrevButtons = snapshotButtonStates(gp.buttons);
        this.padLatchedPresses.fill(false);
      } else {
        const snap = snapshotButtonStates(gp.buttons);
        if (this.padLatchedPresses.length < snap.length) {
          this.padLatchedPresses = new Array<boolean>(snap.length).fill(false);
        }
        for (let i = 0; i < snap.length; i++) {
          if (snap[i] && !this.padEdgePrevButtons[i]) {
            this.padLatchedPresses[i] = true;
          }
        }
        this.padEdgePrevButtons = snap;
      }
      this.padEdgeRafId = requestAnimationFrame(sample);
    };
    this.padEdgeRafId = requestAnimationFrame(sample);
  }

  private tick = (): void => {
    if (this.destroyed) return;
    const now = performance.now();
    const rawDt = (now - this.lastFrameTime) / 1000;
    this.lastFrameTime = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

    const staticScene =
      this.phase === 'paused' ||
      this.phase === 'gameover' ||
      this.shopMode !== 'none' ||
      this.modalCoverOpen ||
      (this.phase === 'lobby' && this.lobbyMenuOpen);

    if (staticScene) {
      if (this.needsStaticRedraw && !this.contextLost) {
        this.renderScene(dt);
        this.needsStaticRedraw = false;
      }
      if (this.isSoftwareGl) {
        this.frameId = window.setTimeout(this.tick, 140);
      } else {
        this.frameId = requestAnimationFrame(this.tick);
      }
      return;
    }

    this.update(dt);
    if (!this.contextLost) {
      this.renderScene(dt);
    }

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private update(dt: number): void {
    if (this.padEdgeRafId === 0 && pollFirstActiveGamepad()) {
      this.startGamepadEdgeSampler();
    }
    if (this.phase === 'title' || this.phase === 'lobby' || this.phase === 'playing') {
      _quat.identity();
      for (let i = 0; i < this.cloudData.length; i++) {
        const c = this.cloudData[i];
        c.x += c.speed * dt;
        if (c.x > this.arenaWidth + 20) c.x = -25;
        _vec3.set(c.x, c.y, c.z);
        _scale.setScalar(c.scale);
        _mat4.compose(_vec3, _quat, _scale);
        this.cloudMesh.setMatrixAt(i, _mat4);
      }
      this.cloudMesh.instanceMatrix.needsUpdate = true;
    }

    for (const f of this.forgeVisuals) {
      f.phase += dt * 2.2;
      f.crystal.rotation.y += dt * 1.4;
      f.crystal.position.y = f.baseY + Math.sin(f.phase) * 0.12;
      f.ring.rotation.z += dt * 0.9;
    }

    const nowSec = performance.now() * 0.001;
    const pl = this.getPlayer();
    for (let i = 0; i < this.shopNpcs.length; i++) {
      const npc = this.shopNpcs[i];
      const { headPivot, armsPivot } = npc.group.userData as {
        headPivot?: THREE.Group;
        armsPivot?: THREE.Group;
      };
      if (armsPivot) {
        armsPivot.position.y = 1.04 + Math.sin(nowSec * 2.2 + i * 1.3) * 0.014;
      }
      if (headPivot && pl && pl.alive && this.phase === 'playing') {
        const dx = pl.x - npc.x;
        const dz = pl.z - npc.z;
        const dist = Math.hypot(dx, dz);
        let targetRelYaw = 0;
        if (dist < 7.5) {
          const worldAngle = Math.atan2(dx, dz);
          let diff = worldAngle - npc.group.rotation.y;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          targetRelYaw = THREE.MathUtils.clamp(diff, -0.58, 0.58);
        }
        headPivot.rotation.y = THREE.MathUtils.damp(headPivot.rotation.y, targetRelYaw, 7, dt);
      }
    }

    if (this.phase === 'lobby') {
      this.updateLobby(dt);
      return;
    }

    if (this.phase === 'title') {
      this.tourAngle += dt * 0.2;
      const radius = Math.max(26, this.arenaWidth * 0.56);
      this.camera.position.set(
        this.arenaCenterX + Math.cos(this.tourAngle) * radius,
        18 + (this.arenaWidth - 45) * 0.22,
        this.arenaCenterZ + Math.sin(this.tourAngle) * radius,
      );
      this.camera.lookAt(this.arenaCenterX, 6.2, this.arenaCenterZ);
      return;
    }

    if (this.phase !== 'playing') return;

    if (this.titleAlertTimer > 0) {
      this.titleAlertTimer -= dt;
      if (this.titleAlertTimer <= 0) this.titleAlert = null;
    }
    this.hitConfirmTimer = Math.max(0, this.hitConfirmTimer - dt);
    this.trauma = Math.max(0, this.trauma - dt * 2.1);
    this.updateParticles(dt);

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      return;
    }

    this.activeGamepad = pollFirstActiveGamepad();
    if (this.activeGamepad && this.shopMode === 'none' && !this.modalCoverOpen) {
      const gp = mapGamepadToGameplayState(
        this.activeGamepad.axes,
        this.activeGamepad.buttons,
        this.prevGamepadButtons,
        this.settings.controllerDeadzone,
        this.padLatchedPresses,
      );
      this.prevGamepadButtons = snapshotButtonStates(this.activeGamepad.buttons);
      this.padLatchedPresses.fill(false);
      this.padState = gp;
      if (this.activeGamepad.buttons.some((b) => b.pressed)) {
        this.sound.unlock();
      }

      if (gp.pauseJustPressed) {
        this.exitPointerLockSafe();
        this.onTogglePause();
        return;
      }
      if (gp.openInventoryJustPressed) {
        this.sound.playHotbarClick();
        this.onOpenShop('inventory');
        return;
      }
      if (gp.interactShopJustPressed) {
        this.openNearestBaseShop();
        return;
      }
      if (gp.cameraJustPressed) this.toggleCameraMode();
      if (gp.muteJustPressed) {
        this.sound.setMuted(!this.sound.muted);
        this.settings = { ...this.settings, muted: this.sound.muted };
        this.pushHudSnapshot(true);
      }
      if (gp.organizeJustPressed) this.organizeLocalHotbar();
      if (gp.hotbarStep !== 0) {
        const curPl = this.getPlayer();
        if (curPl) {
          this.selectHotbarSlot((curPl.selectedSlot + gp.hotbarStep + 9) % 9);
        }
      }
      if (gp.sneakToggleJustPressed) this.padSneakToggled = !this.padSneakToggled;
      if (gp.sprintToggleJustPressed) this.padSprintToggled = !this.padSprintToggled;
      if (gp.jumpJustPressed) this.triggerPlayerJump();
      if (gp.attackJustPressed) this.triggerPlayerLeftClick();
      if (gp.useJustPressed) {
        this.rightBuildRepeatTimer = 0.14;
        this.triggerPlayerRightClick(true);
      }
      if (gp.useJustReleased) {
        const curPl = this.getPlayer();
        if (curPl) {
          curPl.blocking = false;
          const held = curPl.hotbar[curPl.selectedSlot];
          if (held?.kind === 'void_bow' && (curPl.bowDrawProgress ?? 0) > 0) {
            this.fireBowArrow(curPl, curPl.bowDrawProgress ?? 0);
            curPl.bowDrawProgress = 0;
          }
        }
      }
    } else {
      this.padState = null;
      this.prevGamepadButtons = this.activeGamepad
        ? snapshotButtonStates(this.activeGamepad.buttons)
        : [];
    }

    if (this.onlineNet) {
      this.updateOnlineActors(dt);
    } else {
      this.matchTime += dt;
      this.updateProgressionEvents(dt);
      this.updateGenerators(dt);
      this.updateActors(dt);
      this.updateProjectiles(dt);
      this.updateTnts(dt);
    }

    if ((this.shopMode === 'items' || this.shopMode === 'upgrades') && !this.isNearShop()) {
      this.setShopMode('none');
    }

    // Continuous hold-to-mine while Left Mouse or RT/R2 is held, & rapid hold-to-build on Right Mouse / LT/L2 / Alt Use
    const player = this.getPlayer();
    if (player && player.alive && this.shopMode === 'none') {
      const holdingAttack = this.mouseDownLeft || Boolean(this.padState?.attackHeld);
      if (holdingAttack) {
        const aim = this.getAimOriginAndDir(player);
        const hit = this.raycastVoxels(aim.ox, aim.oy, aim.oz, aim.dx, aim.dy, aim.dz, 4.6);
        if (hit && !hit.block.protectedMap && hit.block.bedTeam !== player.team) {
          this.mineVoxelStep(player, hit, dt);
          if (player.attackSwingTimer <= 0) player.attackSwingTimer = 0.16;
        } else {
          this.activeMineKey = null;
          this.activeMineProgress = 0;
        }
      } else if (!this.mouseDownLeft && !this.padState?.attackHeld) {
        this.activeMineKey = null;
        this.activeMineProgress = 0;
      }
      const holdingBuildBtn =
        this.mouseDownRight ||
        this.keysPressed.has(this.settings.keybinds.altUse) ||
        Boolean(this.padState?.useHeld);
      const heldSlot = player.hotbar[player.selectedSlot];
      if (holdingBuildBtn && heldSlot && blockKindFromSlot(heldSlot.kind)) {
        this.rightBuildRepeatTimer -= dt;
        if (this.rightBuildRepeatTimer <= 0) {
          this.tryPlaceHeldBlock(player);
          this.rightBuildRepeatTimer = 0.085;
        }
      }
    }

    this.updateCamera(dt);

    if (performance.now() - this.lastHudPush > 110) {
      this.pushHudSnapshot(false);
    }
  }

  private updateLobby(dt: number): void {
    this.lobbyPortalCooldown = Math.max(0, this.lobbyPortalCooldown - dt);
    if (this.titleAlertTimer > 0) {
      this.titleAlertTimer -= dt;
      if (this.titleAlertTimer <= 0) this.titleAlert = null;
    }
    this.updateParticles(dt);

    const p = this.getPlayer();
    const nowSec = performance.now() * 0.001;
    for (let i = 0; i < this.lobbyStationVisuals.length; i++) {
      const vis = this.lobbyStationVisuals[i];
      if (vis.portalCore) {
        if (vis.spec.npcRole === 'portal') {
          vis.portalCore.rotation.y += dt * 1.9;
          vis.portalCore.rotation.x += dt * 0.9;
          vis.portalCore.position.y = 2.35 + Math.sin(nowSec * 2.6) * 0.14;
        } else {
          vis.portalCore.rotation.y += dt * 2.1;
          vis.portalCore.position.y = 1.32 + Math.sin(nowSec * 2.4 + i) * 0.08;
        }
      } else if (vis.spec.npcRole !== 'leaderboard') {
        const { headPivot, armsPivot } = vis.group.userData as {
          headPivot?: THREE.Group;
          armsPivot?: THREE.Group;
        };
        if (armsPivot) {
          armsPivot.position.y = 1.04 + Math.sin(nowSec * 2.2 + i * 1.1) * 0.014;
        }
        if (headPivot && p) {
          const dx = p.x - vis.spec.x;
          const dz = p.z - vis.spec.z;
          const dist = Math.hypot(dx, dz);
          let targetRelYaw = 0;
          if (dist < 8.5) {
            const worldAngle = Math.atan2(dx, dz);
            let diff = worldAngle - vis.group.rotation.y;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            targetRelYaw = THREE.MathUtils.clamp(diff, -0.62, 0.62);
          }
          headPivot.rotation.y = THREE.MathUtils.damp(headPivot.rotation.y, targetRelYaw, 7, dt);
        }
      }
    }

    this.activeGamepad = pollFirstActiveGamepad();
    if (this.activeGamepad && !this.lobbyMenuOpen && !this.modalCoverOpen) {
      const gp = mapGamepadToGameplayState(
        this.activeGamepad.axes,
        this.activeGamepad.buttons,
        this.prevGamepadButtons,
        this.settings.controllerDeadzone,
        this.padLatchedPresses,
      );
      this.prevGamepadButtons = snapshotButtonStates(this.activeGamepad.buttons);
      this.padLatchedPresses.fill(false);
      this.padState = gp;
      if (this.activeGamepad.buttons.some((b) => b.pressed)) {
        this.sound.unlock();
      }
      if (gp.pauseJustPressed || gp.openInventoryJustPressed) {
        this.exitPointerLockSafe();
        this.onToggleLobbyMenu?.();
        return;
      }
      if (gp.cameraJustPressed) this.toggleCameraMode();
      if (gp.interactShopJustPressed || gp.attackJustPressed) {
        if (this.triggerLobbyInteract()) return;
      }
      if (gp.muteJustPressed) {
        this.sound.setMuted(!this.sound.muted);
        this.settings = { ...this.settings, muted: this.sound.muted };
        this.pushHudSnapshot(true);
      }
      if (gp.sneakToggleJustPressed) this.padSneakToggled = !this.padSneakToggled;
      if (gp.sprintToggleJustPressed) this.padSprintToggled = !this.padSprintToggled;
      if (gp.jumpJustPressed) this.triggerPlayerJump();
    } else {
      this.padState = null;
      this.prevGamepadButtons = this.activeGamepad
        ? snapshotButtonStates(this.activeGamepad.buttons)
        : [];
    }

    if (p) {
      if (
        canRoleBuildLobby(this.privilegeRole) &&
        !this.lobbyMenuOpen &&
        !this.modalCoverOpen &&
        (this.mouseDownRight ||
          this.keysPressed.has('KeyC') ||
          (this.settings.keybinds.altUse !== 'KeyF' &&
            this.keysPressed.has(this.settings.keybinds.altUse)))
      ) {
        this.rightBuildRepeatTimer -= dt;
        if (this.rightBuildRepeatTimer <= 0) {
          this.tryPlaceLobbyVoxel();
          this.rightBuildRepeatTimer = 0.12;
        }
      }

      this.updatePlayerMovement(p, dt);
      const prevX = p.x;
      const prevZ = p.z;

      const nx = p.x + p.vx * dt;
      if (!this.collidesVoxelBox(nx, p.y, p.z, p.radius, p.height)) {
        if (
          p.sneaking &&
          !this.lobbyFlyMode &&
          p.grounded &&
          hasSupportBelowActor(this.voxels, p.x, p.y, p.z, p.radius) &&
          !hasSupportBelowActor(this.voxels, nx, p.y, p.z, p.radius)
        ) {
          p.vx = 0;
        } else {
          p.x = nx;
        }
      } else {
        p.vx = 0;
      }

      const nz = p.z + p.vz * dt;
      if (!this.collidesVoxelBox(p.x, p.y, nz, p.radius, p.height)) {
        if (
          p.sneaking &&
          !this.lobbyFlyMode &&
          p.grounded &&
          hasSupportBelowActor(this.voxels, p.x, p.y, p.z, p.radius) &&
          !hasSupportBelowActor(this.voxels, p.x, p.y, nz, p.radius)
        ) {
          p.vz = 0;
        } else {
          p.z = nz;
        }
      } else {
        p.vz = 0;
      }

      if (this.lobbyFlyMode) {
        const kb = this.settings.keybinds;
        const ascend = !this.modalCoverOpen && !this.lobbyMenuOpen && (this.keysPressed.has(kb.jump) || Boolean(this.padState?.jumpHeld));
        const descend = !this.modalCoverOpen && !this.lobbyMenuOpen && p.sneaking;
        if (ascend && !descend) {
          p.vy = 6.2;
        } else if (descend && !ascend) {
          p.vy = -6.2;
        } else {
          p.vy *= Math.exp(-12 * dt);
          if (Math.abs(p.vy) < 0.04) p.vy = 0;
        }
        p.grounded = false;
      } else if (
        p.grounded &&
        p.vy <= 0 &&
        this.collidesVoxelBox(p.x, p.y - 0.025, p.z, p.radius, p.height)
      ) {
        p.vy = 0;
      } else {
        p.vy -= 26 * dt;
        p.grounded = false;
      }

      if (p.vy !== 0) {
        const ny = p.y + p.vy * dt;
        if (!this.collidesVoxelBox(p.x, ny, p.z, p.radius, p.height)) {
          p.y = ny;
          if (!this.lobbyFlyMode) p.grounded = false;
        } else {
          if (p.vy < 0) {
            if (!this.lobbyFlyMode && p.vy < -3.8) this.sound.playLand(Math.abs(p.vy));
            p.y = Math.floor(ny + 0.0005) + 1;
            if (!this.lobbyFlyMode) p.grounded = true;
          }
          p.vy = 0;
        }
      }

      const hDamp = Math.exp((p.grounded ? -14 : -4) * dt);
      p.vx *= hDamp;
      p.vz *= hDamp;
      const movedDist = Math.hypot(p.x - prevX, p.z - prevZ);
      p.walkPhase += movedDist * 2.1;
      if (p.grounded && movedDist > 0.004 && !p.sneaking) {
        const stepNum = Math.floor(p.walkPhase / 1.35);
        if (stepNum !== this.lastStepCount) {
          this.lastStepCount = stepNum;
          const underBlk = this.voxels.get(
            voxelKey(Math.floor(p.x), Math.floor(p.y - 0.15), Math.floor(p.z)),
          );
          this.sound.playFootstep(underBlk?.kind ?? 'quartz', p.sprinting);
        }
      }

      if (p.y < -6) {
        p.x = this.lobbySpawnTile.x + 0.5;
        p.y = this.lobbySpawnTile.y;
        p.z = this.lobbySpawnTile.z + 0.5;
        p.vx = 0;
        p.vy = 0;
        p.vz = 0;
        p.yaw = 0;
        p.pitch = -0.04;
        p.grounded = true;
        this.spawnBurst(p.x, p.y + 0.9, p.z, '#38bdf8', 12);
      }

      const aim = this.getAimOriginAndDir(p);
      this.activeLobbyTarget =
        this.raycastLobbyStation(aim.ox, aim.oy, aim.oz, aim.dx, aim.dy, aim.dz, 5.5) ??
        findClosestLobbyStation(p.x, p.y, p.z, this.lobbyStations, 3.4);

      if (
        this.lobbyPortalCooldown <= 0 &&
        Math.hypot(p.x - this.lobbyPortalPos.x, p.z - this.lobbyPortalPos.z) <= 1.75 &&
        Math.abs(p.y - this.lobbyPortalPos.y) <= 2.2
      ) {
        this.lobbyPortalCooldown = 2.0;
        this.exitPointerLockSafe();
        this.sound.playAbility();
        this.onLobbyInteract?.({ kind: 'portal' });
        return;
      }

      this.updateCamera(dt);
    }

    // Smoothly interpolate cross-device remote players walking in the Castle Lobby
    const invDt = 1 / Math.max(dt, 0.001);
    for (const actor of this.actors) {
      if (actor.isPlayer || !actor.id.startsWith('hub_')) continue;
      const target = this.remoteInterp.get(actor.id);
      if (!target) continue;
      const prevRx = actor.x;
      const prevRz = actor.z;
      actor.x = THREE.MathUtils.damp(actor.x, target.x, 14, dt);
      actor.y = THREE.MathUtils.damp(actor.y, target.y, 14, dt);
      actor.z = THREE.MathUtils.damp(actor.z, target.z, 14, dt);
      actor.yaw = target.yaw;
      actor.pitch = target.pitch;
      actor.vx = (actor.x - prevRx) * invDt;
      actor.vz = (actor.z - prevRz) * invDt;
      actor.walkPhase += Math.hypot(actor.x - prevRx, actor.z - prevRz) * 2.1;
    }

    const targetId = this.activeLobbyTarget?.id ?? null;
    if (targetId !== this.lastPushedLobbyTargetId) {
      this.lastPushedLobbyTargetId = targetId;
      this.pushHudSnapshot(true);
    } else if (performance.now() - this.lastHudPush > 110) {
      this.pushHudSnapshot(false);
    }
  }

  private updateProgressionEvents(dt: number): void {
    const prog = getMatchProgression(this.matchTime);
    if (prog.diamondTier > this.lastDiamondTier) {
      this.lastDiamondTier = prog.diamondTier;
      this.sound.playTierUpgrade();
      this.setTitleAlert(
        `DIAMOND TIER ${prog.diamondTier === 2 ? 'II' : 'III'}`,
        'Diamond generators upgraded!',
        '#38bdf8',
        2.5,
      );
      this.pushFeed(`Diamond Generators upgraded to Tier ${prog.diamondTier}!`, '#38bdf8');
    }
    if (prog.emeraldTier > this.lastEmeraldTier) {
      this.lastEmeraldTier = prog.emeraldTier;
      this.sound.playTierUpgrade();
      this.setTitleAlert(
        `EMERALD TIER ${prog.emeraldTier === 2 ? 'II' : 'III'}`,
        'Emerald generators upgraded!',
        '#34d399',
        2.5,
      );
      this.pushFeed(`Emerald Generators upgraded to Tier ${prog.emeraldTier}!`, '#34d399');
    }
    if (prog.bedsGone && !this.bedsAutoBroken) {
      this.bedsAutoBroken = true;
      for (const t of Object.values(this.teams)) {
        if (t.bedAlive) {
          destroyBed(this.teams, this.voxels, t.id);
          const m = this.bedGroups.get(t.id);
          if (m) m.visible = false;
        }
      }
      this.sound.playBedBreak();
      this.syncMusicState();
      this.setTitleAlert('ALL BEDS DESTROYED!', 'Final kills active across the arena!', '#ef4444', 3.4);
      this.pushFeed('Bed Destruction Event: All remaining beds shattered!', '#ef4444');
    }
    if (prog.suddenDeath) {
      if (!this.suddenDeathStarted) {
        this.suddenDeathStarted = true;
        this.sound.playSuddenDeath();
        this.syncMusicState();
        this.setTitleAlert('SUDDEN DEATH!', 'Arena meteors incoming — finish your rivals!', '#f97316', 3.0);
        this.pushFeed('SUDDEN DEATH: Final showdown started!', '#f97316');
      }
      this.suddenDeathTimer += dt;
      if (this.suddenDeathTimer >= 6.0) {
        this.suddenDeathTimer = 0;
        const alive = this.actors.filter((a) => a.alive && a.policy !== 'golem');
        if (alive.length > 0) {
          const target = alive[Math.floor(Math.random() * alive.length)];
          this.explodeAt(target.x, target.y + 0.5, target.z, 2.0, 14, 'green', 'sudden_death', false);
        }
      }
    }
    const remainingSec = Math.ceil(MATCH_DURATION_SECONDS - this.matchTime);
    if (remainingSec <= 10 && remainingSec > 0 && remainingSec !== this.lastWarningSecond) {
      this.lastWarningSecond = remainingSec;
      this.sound.playTimerWarning();
    }
    if (this.matchTime >= MATCH_DURATION_SECONDS && this.phase === 'playing') {
      this.matchTime = MATCH_DURATION_SECONDS;
      const winnerTeam = resolveTimeoutWinner(
        this.teams,
        this.actors,
        this.activeTeams,
        this.localTeam,
      );
      this.pushFeed(
        winnerTeam
          ? `5:00 Match Time Limit! ${this.teams[winnerTeam].name} wins!`
          : '5:00 Match Time Limit reached!',
        '#facc15',
      );
      this.finishMatch(winnerTeam === this.localTeam ? 'victory' : 'defeat');
    }
  }

  private updateCamera(dt: number): void {
    const p = this.getPlayer();
    if (!p) return;

    const targetFov = p.sprinting || p.speedBoostTimer > 0 ? 82 : 75;
    if (Math.abs(this.camera.fov - targetFov) > 0.1) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 10, dt);
      this.camera.updateProjectionMatrix();
    }

    const eyeH = p.sneaking ? 1.4 : 1.62;
    const hSpeed = Math.hypot(p.vx, p.vz);
    const bobScale = p.grounded ? Math.min(1, Math.max(0, (hSpeed - 0.4) / 3.8)) : 0;
    const bob = Math.sin(p.walkPhase * 2) * 0.024 * bobScale;
    const shake = this.trauma * this.trauma * 0.032;
    const shakeT = performance.now() * 0.055;
    const sx = shake > 0.0005 ? Math.sin(shakeT * 1.7) * shake : 0;
    const sy = shake > 0.0005 ? Math.cos(shakeT * 2.3) * shake : 0;

    if (this.cameraMode === 'first_person') {
      this.camera.position.set(p.x + sx, p.y + eyeH + bob + sy, p.z);
      this.camera.rotation.y = p.yaw;
      this.camera.rotation.x = p.pitch;
      this.camera.rotation.z = 0;

      // Animate First-Person ViewModel across all weapons, tools, blocks & items
      this.syncFirstPersonHeldItem(p);
      const heldKind = p.hotbar[p.selectedSlot]?.kind;
      const heldCat = classifyHeldItem(heldKind);
      const pose = computeViewModelPose({
        category: heldCat,
        timeSec: performance.now() * 0.001,
        walkPhase: p.walkPhase,
        bobScale,
        sprinting: p.sprinting || p.speedBoostTimer > 0,
        blocking: p.blocking,
        isMining: Boolean(this.activeMineKey && this.mouseDownLeft),
        swingTimer: p.attackSwingTimer,
        useTimer: p.useAnimTimer ?? 0,
        consumeTimer: p.consumeAnimTimer ?? 0,
        equipTimer: p.equipAnimTimer ?? 0,
        bowDraw: p.bowDrawProgress ?? 0,
        bowReleaseTimer: p.bowReleaseTimer ?? 0,
      });

      this.viewModel.root.position.set(pose.rootX, pose.rootY, pose.rootZ);
      this.viewModel.swingPivot.rotation.set(pose.pivotRotX, pose.pivotRotY, pose.pivotRotZ);
      this.viewModel.itemPivot.position.set(
        pose.itemExtraPosX,
        pose.itemExtraPosY,
        pose.itemExtraPosZ,
      );
      this.viewModel.itemPivot.rotation.set(
        pose.itemExtraRotX,
        pose.itemExtraRotY,
        pose.itemExtraRotZ,
      );

      if (heldCat === 'bow' && Math.abs(pose.bowStringPull - this.viewModel.lastBowPull) > 0.005) {
        this.viewModel.lastBowPull = pose.bowStringPull;
        const pullOffset = pose.bowStringPull * 0.16;
        const nockX = 0.2 + pullOffset;
        const posAttr = this.viewModel.bowStringLine.geometry.getAttribute(
          'position',
        ) as THREE.BufferAttribute;
        posAttr.setXYZ(1, nockX, 0, 0);
        posAttr.needsUpdate = true;
        this.viewModel.bowArrowMesh.position.x = 0.04 + pullOffset;
      }
    } else {
      // Third-person back or front with wall pull-in raycast
      const offset = computeThirdPersonCameraOffset(
        p.yaw,
        p.pitch,
        this.cameraMode === 'third_person_front' ? 'third_person_front' : 'third_person_back',
      );
      const ax = p.x;
      const ay = p.y + eyeH;
      const az = p.z;
      const hit = this.raycastVoxels(ax, ay, az, offset.dx, offset.dy, offset.dz, 3.2);
      const dist = hit ? Math.max(0.85, hit.dist - 0.45) : 3.2;
      this.camera.position.set(
        ax + offset.dx * dist + sx,
        ay + offset.dy * dist + sy,
        az + offset.dz * dist,
      );
      this.camera.lookAt(ax, ay - 0.15, az);
    }

    const lx = Math.round(p.x);
    const ly = Math.round(p.y);
    const lz = Math.round(p.z);
    this.dirLight.position.set(lx + 18, ly + 32, lz + 16);
    this.dirLight.target.position.set(lx, ly, lz);
  }

  private syncFirstPersonHeldItem(p: Actor): void {
    const slot = p.hotbar[p.selectedSlot];
    const kind = slot?.kind;
    const heldKey = `${p.selectedSlot}:${kind ?? 'empty'}:${p.swordTier}:${p.pickTier}:${p.axeTier}`;
    if (this.lastPlayerHeldKey && this.lastPlayerHeldKey !== heldKey) {
      p.equipAnimTimer = 0.22;
    }
    this.lastPlayerHeldKey = heldKey;

    const hasSharpness = this.teams[p.team].upgrades.sharpness > 0;
    const visualSig = `${kind ?? 'empty'}:${p.swordTier}:${p.pickTier}:${p.axeTier}:${hasSharpness ? 1 : 0}:${p.team}`;
    if (this.lastFpVisualSig === visualSig) return;
    this.lastFpVisualSig = visualSig;

    const cat = classifyHeldItem(kind);
    this.viewModel.swordGroup.visible = cat === 'sword' || cat === 'knockback_stick';
    this.viewModel.toolGroup.visible = cat === 'pickaxe' || cat === 'axe' || cat === 'shears';
    this.viewModel.bowGroup.visible = cat === 'bow';
    this.viewModel.blockMesh.visible = cat === 'block' || cat === 'popup_tower';
    this.viewModel.tntMesh.visible = cat === 'tnt';
    this.viewModel.spriteItemMesh.visible =
      cat === 'fireball' ||
      cat === 'golden_apple' ||
      cat === 'potion' ||
      cat === 'magic_milk' ||
      cat === 'ender_pearl' ||
      cat === 'bridge_egg' ||
      cat === 'golem_egg' ||
      cat === 'ladder' ||
      cat === 'arrow' ||
      cat === 'ore_ingot' ||
      cat === 'ore_gem';

    if (cat === 'knockback_stick') {
      this.viewModel.swordMesh.geometry = this.assets.itemGeos.stick;
      this.viewModel.swordMesh.material = this.assets.voxelItemEnchantedMat;
    } else if (cat === 'sword') {
      this.viewModel.swordMesh.geometry = this.assets.itemGeos.swords[p.swordTier];
      this.viewModel.swordMesh.material = hasSharpness
        ? this.assets.voxelItemEnchantedMat
        : p.swordTier === 'iron' || p.swordTier === 'diamond'
          ? this.assets.voxelItemMetalMat
          : this.assets.voxelItemMat;
    }

    if (cat === 'shears') {
      this.viewModel.toolMesh.geometry = this.assets.itemGeos.shears;
      this.viewModel.toolMesh.material = this.assets.voxelItemMetalMat;
    } else if (cat === 'pickaxe') {
      const t = p.pickTier === 'none' ? 'wood' : p.pickTier;
      this.viewModel.toolMesh.geometry = this.assets.itemGeos.pickaxes[t];
      this.viewModel.toolMesh.material =
        t === 'iron' || t === 'diamond' ? this.assets.voxelItemMetalMat : this.assets.voxelItemMat;
    } else if (cat === 'axe') {
      const t = p.axeTier === 'none' ? 'wood' : p.axeTier;
      this.viewModel.toolMesh.geometry = this.assets.itemGeos.axes[t];
      this.viewModel.toolMesh.material =
        t === 'iron' || t === 'diamond' ? this.assets.voxelItemMetalMat : this.assets.voxelItemMat;
    }

    if (cat === 'block' || cat === 'popup_tower') {
      const isWool = kind === 'block_wool' || cat === 'popup_tower';
      this.viewModel.blockMat.color.setHex(
        isWool
          ? getColorHexCached(this.teams[p.team].color)
          : kind === 'block_clay'
            ? 0xfca5a5
            : 0xffffff,
      );
      this.viewModel.blockMat.map =
        kind === 'block_wood'
          ? this.assets.mcTex.wood
          : kind === 'block_endstone'
            ? this.assets.mcTex.endstone
            : kind === 'block_glass'
              ? this.assets.mcTex.glass
              : kind === 'block_obsidian'
                ? this.assets.mcTex.obsidian
                : kind === 'block_clay'
                  ? this.assets.mcTex.clay
                  : kind === 'block_stone_bricks'
                    ? this.assets.mcTex.stoneBricks
                    : kind === 'block_oak_log'
                      ? this.assets.mcTex.oakLogSide
                      : kind === 'block_quartz'
                        ? this.assets.mcTex.quartz
                        : kind === 'block_gold'
                          ? this.assets.mcTex.goldBlock
                          : kind === 'block_lantern'
                            ? this.assets.mcTex.lantern
                            : this.assets.mcTex.wool;
    }

    if (this.viewModel.spriteItemMesh.visible) {
      this.viewModel.spriteItemMesh.geometry =
        cat === 'ore_ingot'
          ? kind === 'ore_gold'
            ? this.assets.itemGeos.goldIngot
            : this.assets.itemGeos.ironIngot
          : cat === 'ore_gem'
            ? kind === 'ore_emerald'
              ? this.assets.itemGeos.emeraldGem
              : this.assets.itemGeos.diamondGem
            : cat === 'fireball'
              ? this.assets.itemGeos.fireball
              : cat === 'golden_apple'
                ? this.assets.itemGeos.goldenApple
                : cat === 'potion'
                  ? kind === 'potion_jump'
                    ? this.assets.itemGeos.potionJump
                    : kind === 'potion_invis'
                      ? this.assets.itemGeos.potionInvis
                      : this.assets.itemGeos.potionSpeed
                  : cat === 'magic_milk'
                    ? this.assets.itemGeos.magicMilk
                    : cat === 'ender_pearl'
                      ? this.assets.itemGeos.enderPearl
                      : cat === 'bridge_egg'
                        ? this.assets.itemGeos.bridgeEgg
                        : cat === 'golem_egg'
                          ? this.assets.itemGeos.golemEgg
                          : cat === 'ladder'
                            ? this.assets.itemGeos.ladder
                            : this.assets.itemGeos.arrow;
      this.viewModel.spriteItemMesh.material =
        cat === 'fireball' || cat === 'potion' || cat === 'ender_pearl'
          ? this.assets.voxelItemGlowMat
          : cat === 'ore_gem'
            ? this.assets.voxelItemGemMat
            : cat === 'ore_ingot'
              ? this.assets.voxelItemMetalMat
              : this.assets.voxelItemMat;
    }
  }

  private updateParticles(dt: number): void {
    for (const p of this.particles) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.vy -= 14 * dt;
    }
  }

  private updateGenerators(dt: number): void {
    const prog = getMatchProgression(this.matchTime);
    for (let g = 0; g < this.generators.length; g++) {
      const gen = this.generators[g];
      let mult = 1;
      if (gen.team) {
        const ft = this.teams[gen.team].upgrades.forge;
        mult = ft === 1 ? 1.5 : ft === 2 ? 2.0 : ft === 3 ? 2.5 : ft >= 4 ? 3.0 : 1;
      } else if (gen.type === 'diamond') {
        mult = prog.diamondTier === 2 ? 1.5 : prog.diamondTier >= 3 ? 2.2 : 1;
      } else if (gen.type === 'emerald') {
        mult = prog.emeraldTier === 2 ? 1.5 : prog.emeraldTier >= 3 ? 2.2 : 1;
      }

      gen.timer -= dt * mult;
      if (gen.timer <= 0) {
        gen.timer = gen.interval;
        const gx = gen.x + 0.5;
        const gz = gen.z + 0.5;
        let total = 0;
        let firstMatch: ResourceDrop | null = null;
        for (let i = 0; i < this.drops.length; i++) {
          const d = this.drops[i];
          if (d.type === gen.type && Math.hypot(d.x - gx, d.z - gz) < 1.2) {
            total += d.amount;
            if (!firstMatch) firstMatch = d;
          }
        }
        const cap = gen.type === 'iron' ? 48 : gen.type === 'gold' ? 16 : gen.type === 'diamond' ? 4 : 3;
        if (total < cap) {
          if (firstMatch) {
            firstMatch.amount += 1;
          } else {
            this.drops.push({
              id: this.nextId++,
              x: gx + (Math.random() - 0.5) * 0.4,
              y: gen.y + 0.25,
              z: gz + (Math.random() - 0.5) * 0.4,
              type: gen.type,
              amount: 1,
              bobPhase: Math.random() * Math.PI * 2,
            });
          }
        }
      }
    }
  }

  private isActorInLadder(actor: Actor): boolean {
    const gx = Math.floor(actor.x);
    const gz = Math.floor(actor.z);
    const gy0 = Math.floor(actor.y + 0.2);
    const gy1 = Math.floor(actor.y + 1.1);
    return (
      this.voxels.get(voxelKey(gx, gy0, gz))?.kind === 'ladder' ||
      this.voxels.get(voxelKey(gx, gy1, gz))?.kind === 'ladder'
    );
  }

  private collidesVoxelBox(
    x: number,
    y: number,
    z: number,
    radius: number,
    height: number,
  ): boolean {
    const minX = Math.floor(x - radius);
    const maxX = Math.floor(x + radius);
    const minY = Math.floor(y + 0.0005);
    const maxY = Math.floor(y + height - 0.0005);
    const minZ = Math.floor(z - radius);
    const maxZ = Math.floor(z + radius);
    for (let gy = minY; gy <= maxY; gy++) {
      for (let gz = minZ; gz <= maxZ; gz++) {
        for (let gx = minX; gx <= maxX; gx++) {
          const blk = this.voxels.get(voxelKey(gx, gy, gz));
          if (blk && blk.kind !== 'ladder') return true;
        }
      }
    }
    return false;
  }

  private updateOnlineActors(dt: number): void {
    const p = this.getPlayer();
    if (p) {
      p.invulnTimer = Math.max(0, p.invulnTimer - dt);
      p.hitFlashTimer = Math.max(0, p.hitFlashTimer - dt);
      p.hurtCooldown = Math.max(0, p.hurtCooldown - dt);
      p.attackCooldown = Math.max(0, p.attackCooldown - dt);
      p.attackSwingTimer = Math.max(0, p.attackSwingTimer - dt);
      p.useAnimTimer = Math.max(0, (p.useAnimTimer ?? 0) - dt);
      p.consumeAnimTimer = Math.max(0, (p.consumeAnimTimer ?? 0) - dt);
      p.bowReleaseTimer = Math.max(0, (p.bowReleaseTimer ?? 0) - dt);
      p.equipAnimTimer = Math.max(0, (p.equipAnimTimer ?? 0) - dt);
      if (
        (this.mouseDownRight || Boolean(this.padState?.useHeld)) &&
        p.hotbar[p.selectedSlot]?.kind === 'void_bow'
      ) {
        p.bowDrawProgress = Math.min(1, (p.bowDrawProgress ?? 0) + dt * 2.1);
      } else {
        p.bowDrawProgress = THREE.MathUtils.damp(p.bowDrawProgress ?? 0, 0, 16, dt);
      }

      if (p.alive) {
        this.updatePlayerMovement(p, dt);
        const prevX = p.x;
        const prevZ = p.z;
        const nx = p.x + p.vx * dt;
        if (!this.collidesVoxelBox(nx, p.y, p.z, p.radius, p.height)) {
          if (
            p.sneaking &&
            p.grounded &&
            hasSupportBelowActor(this.voxels, p.x, p.y, p.z, p.radius) &&
            !hasSupportBelowActor(this.voxels, nx, p.y, p.z, p.radius)
          ) {
            p.vx = 0;
          } else {
            p.x = nx;
          }
        } else {
          p.vx = 0;
        }
        const nz = p.z + p.vz * dt;
        if (!this.collidesVoxelBox(p.x, p.y, nz, p.radius, p.height)) {
          if (
            p.sneaking &&
            p.grounded &&
            hasSupportBelowActor(this.voxels, p.x, p.y, p.z, p.radius) &&
            !hasSupportBelowActor(this.voxels, p.x, p.y, nz, p.radius)
          ) {
            p.vz = 0;
          } else {
            p.z = nz;
          }
        } else {
          p.vz = 0;
        }

        const climbing =
          this.isActorInLadder(p) &&
          (this.keysPressed.has(this.settings.keybinds.moveForward) ||
            this.keysPressed.has(this.settings.keybinds.jump) ||
            Boolean(this.padState?.jumpHeld) ||
            (this.padState?.moveY ?? 0) > 0.35);
        if (climbing) {
          p.vy = Math.max(p.vy, 3.8);
          p.grounded = false;
        } else if (
          p.grounded &&
          p.vy <= 0 &&
          this.collidesVoxelBox(p.x, p.y - 0.025, p.z, p.radius, p.height)
        ) {
          p.vy = 0;
        } else {
          p.vy -= 26 * dt;
          p.grounded = false;
        }

        if (p.vy !== 0) {
          const ny = p.y + p.vy * dt;
          if (!this.collidesVoxelBox(p.x, ny, p.z, p.radius, p.height)) {
            p.y = ny;
            p.grounded = false;
          } else {
            if (p.vy < 0) {
              if (p.vy < -3.8) this.sound.playLand(Math.abs(p.vy));
              p.y = Math.floor(ny + 0.0005) + 1;
              p.grounded = true;
            }
            p.vy = 0;
          }
        }
        const hDamp = Math.exp((p.grounded ? -14 : -4) * dt);
        p.vx *= hDamp;
        p.vz *= hDamp;
        const movedDist = Math.hypot(p.x - prevX, p.z - prevZ);
        p.walkPhase += movedDist * 2.1;
        if (p.grounded && movedDist > 0.004 && !p.sneaking) {
          const stepNum = Math.floor(p.walkPhase / 1.35);
          if (stepNum !== this.lastStepCount) {
            this.lastStepCount = stepNum;
            const underBlk = this.voxels.get(
              voxelKey(Math.floor(p.x), Math.floor(p.y - 0.15), Math.floor(p.z)),
            );
            this.sound.playFootstep(underBlk?.kind ?? 'stone', p.sprinting);
          }
        }
      }

      const now = performance.now();
      if (this.onlineNet && now - this.lastPoseSendMs >= 45) {
        this.lastPoseSendMs = now;
        this.onlineNet.send({
          type: 'match:pose',
          pose: {
            x: p.x,
            y: p.y,
            z: p.z,
            vx: p.vx,
            vy: p.vy,
            vz: p.vz,
            yaw: p.yaw,
            pitch: p.pitch,
            sprinting: p.sprinting,
            sneaking: p.sneaking,
            blocking: p.blocking,
            selectedSlot: p.selectedSlot,
            bowDrawProgress: p.bowDrawProgress ?? 0,
            swinging: p.attackSwingTimer > 0.05,
          },
        });
      }
    }

    for (const actor of this.actors) {
      if (actor.id === this.localPlayerId) continue;
      actor.attackSwingTimer = Math.max(0, actor.attackSwingTimer - dt);
      actor.useAnimTimer = Math.max(0, (actor.useAnimTimer ?? 0) - dt);
      actor.consumeAnimTimer = Math.max(0, (actor.consumeAnimTimer ?? 0) - dt);
      actor.hitFlashTimer = Math.max(0, actor.hitFlashTimer - dt);
      actor.scaleX += (1 - actor.scaleX) * Math.min(1, dt * 14);
      actor.scaleY += (1 - actor.scaleY) * Math.min(1, dt * 14);

      const target = this.remoteInterp.get(actor.id);
      if (target && actor.alive) {
        const prevX = actor.x;
        const prevZ = actor.z;
        actor.x = THREE.MathUtils.damp(actor.x, target.x, 16, dt);
        actor.y = THREE.MathUtils.damp(actor.y, target.y, 16, dt);
        actor.z = THREE.MathUtils.damp(actor.z, target.z, 16, dt);
        actor.yaw = target.yaw;
        actor.pitch = target.pitch;
        actor.vx = target.vx;
        actor.vz = target.vz;
        actor.walkPhase += Math.hypot(actor.x - prevX, actor.z - prevZ) * 2.1;
      }
    }

    for (let i = 0; i < this.drops.length; i++) {
      this.drops[i].bobPhase += dt * 4;
    }
  }

  public handleOnlineMessage(msg: ServerToClientMsg): void {
    if (!this.onlineNet) return;

    switch (msg.type) {
      case 'match:state': {
        const st = msg.state;
        this.matchTime = st.matchTime;
        for (const t of st.teams) {
          const team = this.teams[t.id];
          if (!team) continue;
          team.bedAlive = t.bedAlive;
          team.eliminated = t.eliminated;
          team.upgrades = { ...t.upgrades };
          team.traps = [...t.traps];
          const bedMesh = this.bedGroups.get(t.id);
          if (bedMesh) bedMesh.visible = t.bedAlive;
        }

        const prevPhaseById = new Map<number, number>();
        for (const d of this.drops) prevPhaseById.set(d.id, d.bobPhase);
        this.drops = st.drops.map((d) => ({
          ...d,
          bobPhase: prevPhaseById.get(d.id) ?? Math.random() * Math.PI * 2,
        }));

        // Projectiles sync
        const activeProjIds = new Set(st.projectiles.map((p) => p.id));
        for (const [id, mesh] of this.projectileMeshes) {
          if (!activeProjIds.has(id)) {
            this.dynamicGroup.remove(mesh);
            this.projectileMeshes.delete(id);
          }
        }
        this.projectiles = st.projectiles.map((p) => {
          if (!this.projectileMeshes.has(p.id)) {
            const mesh =
              p.kind === 'fireball'
                ? new THREE.Mesh(this.projGeoFireball, this.projMatFireball)
                : p.kind === 'pearl'
                  ? new THREE.Mesh(this.projGeoPearl, this.projMatPearl)
                  : p.kind === 'bridge_egg'
                    ? new THREE.Mesh(this.projGeoEgg, this.projMatEgg)
                    : new THREE.Mesh(this.projGeoArrow, this.projMatArrow);
            this.dynamicGroup.add(mesh);
            this.projectileMeshes.set(p.id, mesh);
          }
          return { ...p, life: 1, maxLife: 1, damage: 0 };
        });

        // TNTs sync
        const activeTntIds = new Set(st.tnts.map((t) => t.id));
        for (const [id, mesh] of this.tntMeshes) {
          if (!activeTntIds.has(id)) {
            this.dynamicGroup.remove(mesh);
            this.tntMeshes.delete(id);
          }
        }
        this.tnts = st.tnts.map((t) => ({ ...t, vy: 0 }));

        // Actors sync
        const seenIds = new Set<string>();
        for (const dto of st.actors) {
          seenIds.add(dto.id);
          let actor = this.actors.find((a) => a.id === dto.id);
          const isSelf = dto.id === this.localPlayerId;
          if (!actor) {
            if (dto.avatar && !isSelf) this.remoteAvatars.set(dto.id, dto.avatar);
            actor = this.createActorFromNetDto(dto, isSelf);
            this.actors.push(actor);
            this.ensureActorRig(actor);
          }

          if (isSelf) {
            const wasAlive = actor.alive;
            actor.alive = dto.alive;
            actor.respawnTimer = dto.respawnTimer;
            if (!wasAlive && dto.alive) {
              actor.x = dto.x;
              actor.y = dto.y;
              actor.z = dto.z;
              actor.vx = 0;
              actor.vy = 0;
              actor.vz = 0;
              actor.grounded = true;
              this.spawnBurst(actor.x, actor.y + 0.9, actor.z, this.teams[actor.team].color, 14);
            }
            actor.hp = dto.hp;
            actor.maxHp = dto.maxHp;
            actor.shieldHp = dto.shieldHp;
            actor.invulnTimer = dto.invulnTimer;
            actor.speedBoostTimer = dto.speedBoostTimer;
            actor.jumpBoostTimer = dto.jumpBoostTimer;
            actor.invisTimer = dto.invisTimer;
            actor.miningFatigueTimer = dto.miningFatigueTimer;
            actor.magicMilkTimer = dto.magicMilkTimer;
            actor.slowTimer = dto.slowTimer;
            actor.regenTimer = dto.regenTimer;
            actor.kitCooldown = dto.kitCooldown;
            actor.rageStacks = dto.rageStacks;
          } else {
            this.remoteInterp.set(dto.id, {
              x: dto.x,
              y: dto.y,
              z: dto.z,
              yaw: dto.yaw,
              pitch: dto.pitch,
              vx: dto.vx,
              vz: dto.vz,
            });
            actor.alive = dto.alive;
            actor.hp = dto.hp;
            actor.maxHp = dto.maxHp;
            actor.armorTier = dto.armorTier;
            actor.swordTier = dto.swordTier;
            actor.pickTier = dto.pickTier;
            actor.axeTier = dto.axeTier;
            actor.blocking = dto.blocking;
            actor.invisTimer = dto.invisTimer;
            actor.attackSwingTimer = Math.max(actor.attackSwingTimer, dto.attackSwingTimer);
            actor.useAnimTimer = dto.useAnimTimer;
            actor.consumeAnimTimer = dto.consumeAnimTimer;
            actor.bowDrawProgress = dto.bowDrawProgress;
            actor.selectedSlot = dto.selectedSlot;
            if (dto.heldKind) {
              actor.hotbar[dto.selectedSlot] = {
                kind: dto.heldKind as NonNullable<Actor['hotbar'][0]>['kind'],
                label: dto.heldKind,
                count: 1,
              };
            }
          }
        }

        for (let i = this.actors.length - 1; i >= 0; i--) {
          const a = this.actors[i];
          if (!seenIds.has(a.id)) {
            const rig = this.actorRigs.get(a.id);
            if (rig) {
              this.dynamicGroup.remove(rig.group);
              this.actorRigs.delete(a.id);
            }
            this.remoteInterp.delete(a.id);
            this.actors.splice(i, 1);
          }
        }
        break;
      }
      case 'match:self': {
        const p = this.getPlayer();
        if (!p) break;
        p.wallet = { ...msg.self.wallet };
        p.hotbar = msg.self.hotbar.map((s) => (s ? { ...s } : null));
        if (!p.hotbar[p.selectedSlot]) {
          p.selectedSlot = msg.self.selectedSlot;
        }
        p.armorTier = msg.self.armorTier;
        p.swordTier = msg.self.swordTier;
        p.pickTier = msg.self.pickTier;
        p.axeTier = msg.self.axeTier;
        p.hasShears = msg.self.hasShears;
        p.hp = msg.self.hp;
        p.maxHp = msg.self.maxHp;
        p.shieldHp = msg.self.shieldHp;
        p.kitCooldown = msg.self.kitCooldown;
        p.rageStacks = msg.self.rageStacks;
        this.stats = { ...msg.self.stats };
        this.pushHudSnapshot(true);
        break;
      }
      case 'match:block_placed': {
        const key = voxelKey(msg.x, msg.y, msg.z);
        if (!this.voxels.has(key)) {
          if (placeVoxelAt(this.voxels, this.teams, msg.x, msg.y, msg.z, msg.kind, msg.owner ?? this.localTeam, this.arenaWidth, this.arenaDepth)) {
            this.worldMeshDirty = true;
            this.worldMeshUrgent = true;
            this.spawnBurst(msg.x + 0.5, msg.y + 0.5, msg.z + 0.5, '#e2e8f0', 4);
          }
        }
        break;
      }
      case 'match:block_broken': {
        const key = voxelKey(msg.x, msg.y, msg.z);
        if (this.voxels.has(key)) {
          this.voxels.delete(key);
          this.worldMeshDirty = true;
          this.worldMeshUrgent = true;
          this.sound.playBlockBreak(msg.kind);
        }
        break;
      }
      case 'match:bed_broken': {
        destroyBed(this.teams, this.voxels, msg.victimTeam);
        const bedMesh = this.bedGroups.get(msg.victimTeam);
        if (bedMesh) bedMesh.visible = false;
        this.sound.playBedBreak();
        this.trauma = Math.min(1, this.trauma + 0.55);
        const foot = this.teams[msg.victimTeam].bedFoot;
        this.spawnBurst(foot.x + 0.5, foot.y + 0.6, foot.z + 0.5, this.teams[msg.victimTeam].color, 26);
        const victimName = this.teams[msg.victimTeam].name;
        this.pushFeed(
          `BED DESTRUCTION > ${victimName} Bed destroyed by ${msg.breakerName}!`,
          this.teams[msg.victimTeam].color,
        );
        if (msg.victimTeam === this.localTeam) {
          this.setTitleAlert('BED DESTROYED!', 'You will no longer respawn!', '#ef4444', 3.4);
          this.syncMusicState();
        } else {
          this.setTitleAlert(
            `${victimName.toUpperCase()} BED DESTROYED!`,
            `Destroyed by ${msg.breakerName}`,
            this.teams[msg.victimTeam].color,
            2.6,
          );
        }
        this.pushHudSnapshot(true);
        break;
      }
      case 'match:damaged': {
        const target = this.actors.find((a) => a.id === msg.targetId);
        if (target) {
          target.hitFlashTimer = 0.14;
          target.scaleX = 1.2;
          target.scaleY = 0.82;
          this.spawnBurst(target.x, target.y + 1.1, target.z, '#fef08a', 8);
          if (target.id === this.localPlayerId) {
            target.vx += msg.knockVx;
            target.vz += msg.knockVz;
            target.vy = Math.max(target.vy, msg.knockVy);
            target.grounded = false;
            if (msg.damage > 0) this.sound.playHurt();
            this.trauma = Math.min(1, this.trauma + 0.3);
          } else if (msg.attackerId === this.localPlayerId) {
            this.sound.playHit(msg.isCrit, target.blocking);
            this.hitConfirmTimer = 0.16;
          }
        }
        break;
      }
      case 'match:killed': {
        const victim = this.actors.find((a) => a.id === msg.victimId);
        if (victim) {
          this.spawnBurst(victim.x, victim.y + 0.9, victim.z, this.teams[msg.victimTeam].color, 20);
        }
        if (msg.victimId === this.localPlayerId) {
          this.sound.playDefeat();
          if (!msg.finalKill) {
            this.setTitleAlert('YOU DIED!', 'Respawning in 5 seconds...', '#f87171', 2.4);
          }
        }
        const feedText = msg.killerName
          ? `${msg.victimName} was ${msg.cause} by ${msg.killerName}${msg.finalKill ? ' · FINAL KILL!' : ''}`
          : `${msg.victimName} fell into the void${msg.finalKill ? ' · FINAL KILL!' : ''}`;
        this.pushFeed(feedText, msg.finalKill ? '#38bdf8' : this.teams[msg.victimTeam].color);
        this.pushHudSnapshot(true);
        break;
      }
      case 'match:teleport': {
        const target = this.actors.find((a) => a.id === msg.targetId);
        if (target) {
          this.spawnBurst(target.x, target.y + 1, target.z, '#a78bfa', 14);
          target.x = msg.x;
          target.y = msg.y;
          target.z = msg.z;
          target.vy = 0;
          if (target.id === this.localPlayerId) this.sound.playPearlTeleport();
          this.spawnBurst(target.x, target.y + 1, target.z, '#a78bfa', 16);
        }
        break;
      }
      case 'match:explode': {
        for (const key of msg.blocksRemoved) {
          this.voxels.delete(key);
        }
        if (msg.blocksRemoved.length > 0) {
          this.worldMeshDirty = true;
          this.worldMeshUrgent = true;
        }
        this.sound.playExplosion();
        this.trauma = Math.min(1, this.trauma + 0.5);
        this.spawnBurst(msg.x, msg.y, msg.z, '#fb923c', 26);
        this.spawnBurst(msg.x, msg.y, msg.z, '#fef08a', 14);
        break;
      }
      case 'match:alert': {
        this.setTitleAlert(msg.title, msg.subtitle, msg.color, msg.duration);
        break;
      }
      case 'match:feed': {
        this.pushFeed(msg.text, msg.color);
        break;
      }
      case 'room:chat_msg': {
        this.pushFeed(`${msg.msg.senderName}: ${msg.msg.text}`, '#e2e8f0');
        break;
      }
      case 'match:sound': {
        if (msg.sound === 'pickup') this.sound.playPickup((msg.extra as ResourceType) || 'iron');
        else if (msg.sound === 'trap') this.sound.playTrapTriggered();
        else if (msg.sound === 'tier') this.sound.playTierUpgrade();
        else if (msg.sound === 'arrow_hit') {
          this.sound.playArrowHit();
          this.hitConfirmTimer = 0.18;
        } else if (msg.sound === 'pearl') this.sound.playPearlTeleport();
        break;
      }
      case 'match:over': {
        this.finishMatch(msg.winnerTeam === this.localTeam ? 'victory' : 'defeat');
        break;
      }
    }
  }

  private updateActors(dt: number): void {
    for (const actor of [...this.actors]) {
      if (!actor.alive) {
        if (this.teams[actor.team].eliminated || actor.respawnTimer <= 0) continue;
        actor.respawnTimer -= dt;
        if (actor.respawnTimer <= 0) {
          actor.alive = true;
          actor.hp = actor.maxHp;
          actor.shieldHp = 0;
          actor.rageStacks = 0;
          actor.regenTimer = 0;
          actor.outOfCombatTimer = 4.0;
          actor.invulnTimer = 1.5;
          const sp = this.teams[actor.team].spawnTile;
          const teamSlot = this.actors
            .filter((a) => a.team === actor.team && a.policy !== 'golem')
            .findIndex((a) => a.id === actor.id);
          const off = getTeamSpawnOffset(
            Math.max(0, teamSlot),
            sp,
            this.arenaCenterX,
            this.arenaCenterZ,
          );
          actor.x = sp.x + 0.5 + off.dx;
          actor.y = sp.y;
          actor.z = sp.z + 0.5 + off.dz;
          actor.vx = 0;
          actor.vy = 0;
          actor.vz = 0;
          actor.grounded = true;
          this.spawnBurst(actor.x, actor.y + 0.9, actor.z, this.teams[actor.team].color, 14);
          if (actor.isPlayer) {
            this.sound.playRespawn();
          }
        }
        continue;
      }

      actor.invulnTimer = Math.max(0, actor.invulnTimer - dt);
      actor.hitFlashTimer = Math.max(0, actor.hitFlashTimer - dt);
      actor.hurtCooldown = Math.max(0, actor.hurtCooldown - dt);
      actor.attackCooldown = Math.max(0, actor.attackCooldown - dt);
      actor.attackSwingTimer = Math.max(0, actor.attackSwingTimer - dt);
      actor.useAnimTimer = Math.max(0, (actor.useAnimTimer ?? 0) - dt);
      actor.consumeAnimTimer = Math.max(0, (actor.consumeAnimTimer ?? 0) - dt);
      actor.bowReleaseTimer = Math.max(0, (actor.bowReleaseTimer ?? 0) - dt);
      actor.equipAnimTimer = Math.max(0, (actor.equipAnimTimer ?? 0) - dt);
      if (
        actor.isPlayer &&
        (this.mouseDownRight || Boolean(this.padState?.useHeld)) &&
        actor.hotbar[actor.selectedSlot]?.kind === 'void_bow'
      ) {
        actor.bowDrawProgress = Math.min(1, (actor.bowDrawProgress ?? 0) + dt * 2.1);
      } else {
        actor.bowDrawProgress = THREE.MathUtils.damp(actor.bowDrawProgress ?? 0, 0, 16, dt);
      }
      actor.kitCooldown = Math.max(0, actor.kitCooldown - dt);
      actor.speedBoostTimer = Math.max(0, actor.speedBoostTimer - dt);
      actor.jumpBoostTimer = Math.max(0, actor.jumpBoostTimer - dt);
      actor.invisTimer = Math.max(0, actor.invisTimer - dt);
      actor.miningFatigueTimer = Math.max(0, actor.miningFatigueTimer - dt);
      actor.magicMilkTimer = Math.max(0, actor.magicMilkTimer - dt);
      actor.slowTimer = Math.max(0, actor.slowTimer - dt);

      actor.scaleX += (1 - actor.scaleX) * Math.min(1, dt * 14);
      actor.scaleY += (1 - actor.scaleY) * Math.min(1, dt * 14);

      // Natural Out-of-Combat Regeneration + Regen II + Base Heal Pool
      const team = this.teams[actor.team];
      const nearHealPool =
        team.upgrades.heal_pool > 0 &&
        Math.hypot(actor.x - (team.bedFoot.x + 0.5), actor.z - (team.bedFoot.z + 0.5)) < 6.5;
      const regenRes = stepActorRegeneration(actor, nearHealPool, dt);
      if (actor.isPlayer && regenRes.healed > 0 && (regenRes.regenActive || nearHealPool)) {
        const nowMs = performance.now();
        if (nowMs - this.lastRegenParticleAt > 520) {
          this.lastRegenParticleAt = nowMs;
          this.spawnBurst(actor.x, actor.y + 1.0, actor.z, '#4ade80', 4);
        }
      }

      // Hypixel Trap Queue check
      if (actor.magicMilkTimer <= 0 && actor.policy !== 'golem') {
        for (const otherTeam of Object.values(this.teams)) {
          if (otherTeam.id === actor.team || otherTeam.traps.length === 0 || otherTeam.eliminated) continue;
          if (otherTeam.trapCooldown > 0) continue;
          const dist = Math.hypot(
            actor.x - (otherTeam.bedFoot.x + 0.5),
            actor.z - (otherTeam.bedFoot.z + 0.5),
          );
          if (dist < 6.2) {
            const trap = otherTeam.traps.shift()!;
            otherTeam.trapCooldown = 10;
            if (trap === 'its_a_trap') {
              actor.slowTimer = 6.0;
            } else if (trap === 'miner_fatigue') {
              actor.miningFatigueTimer = 10.0;
            } else if (trap === 'counter_offensive') {
              for (const ally of this.actors) {
                if (ally.team === otherTeam.id && ally.alive) {
                  ally.speedBoostTimer = Math.max(ally.speedBoostTimer, 10);
                  ally.jumpBoostTimer = Math.max(ally.jumpBoostTimer, 10);
                }
              }
            }
            this.pushFeed(`${otherTeam.name}'s ${trap.replace(/_/g, ' ')} triggered!`, '#38bdf8');
            if (otherTeam.id === this.localTeam || actor.isPlayer) {
              this.sound.playTrapTriggered();
            }
            if (otherTeam.id === this.localTeam) {
              this.setTitleAlert('TRAP TRIGGERED!', `${actor.name} entered your base!`, '#ef4444', 2.4);
            }
          }
        }
      }

      if (actor.isPlayer) {
        this.updatePlayerMovement(actor, dt);
      } else {
        this.updateBotAI(actor, dt);
      }

      // Apply 3D Velocity + Voxel Collision + Sneak Edge Guard!
      const prevX = actor.x;
      const prevZ = actor.z;

      // X step
      const nx = actor.x + actor.vx * dt;
      if (!this.collidesVoxelBox(nx, actor.y, actor.z, actor.radius, actor.height)) {
        if (
          actor.isPlayer &&
          actor.sneaking &&
          actor.grounded &&
          hasSupportBelowActor(this.voxels, actor.x, actor.y, actor.z, actor.radius) &&
          !hasSupportBelowActor(this.voxels, nx, actor.y, actor.z, actor.radius)
        ) {
          actor.vx = 0; // Minecraft Sneak Edge-Guard!
        } else {
          actor.x = nx;
        }
      } else {
        actor.vx = 0;
      }

      // Z step
      const nz = actor.z + actor.vz * dt;
      if (!this.collidesVoxelBox(actor.x, actor.y, nz, actor.radius, actor.height)) {
        if (
          actor.isPlayer &&
          actor.sneaking &&
          actor.grounded &&
          hasSupportBelowActor(this.voxels, actor.x, actor.y, actor.z, actor.radius) &&
          !hasSupportBelowActor(this.voxels, actor.x, actor.y, nz, actor.radius)
        ) {
          actor.vz = 0; // Minecraft Sneak Edge-Guard!
        } else {
          actor.z = nz;
        }
      } else {
        actor.vz = 0;
      }

      // Vertical Gravity & Ladder Climb (rock-solid grounded check with zero bounce)
      const climbingLadder =
        this.isActorInLadder(actor) &&
        (actor.isPlayer
          ? this.keysPressed.has(this.settings.keybinds.moveForward) ||
            this.keysPressed.has(this.settings.keybinds.jump) ||
            Boolean(this.padState?.jumpHeld) ||
            (this.padState?.moveY ?? 0) > 0.35
          : true);
      if (climbingLadder) {
        actor.vy = Math.max(actor.vy, 3.8);
        actor.grounded = false;
      } else if (
        actor.grounded &&
        actor.vy <= 0 &&
        this.collidesVoxelBox(actor.x, actor.y - 0.025, actor.z, actor.radius, actor.height)
      ) {
        actor.vy = 0;
      } else {
        actor.vy -= 26 * dt;
        actor.grounded = false;
      }

      if (actor.vy !== 0) {
        const ny = actor.y + actor.vy * dt;
        if (!this.collidesVoxelBox(actor.x, ny, actor.z, actor.radius, actor.height)) {
          actor.y = ny;
          actor.grounded = false;
        } else {
          if (actor.vy < 0) {
            if (actor.isPlayer && actor.vy < -3.8) {
              this.sound.playLand(Math.abs(actor.vy));
            }
            if (actor.vy < -7) {
              actor.scaleX = 1.16;
              actor.scaleY = 0.86;
            }
            actor.y = Math.floor(ny + 0.0005) + 1;
            actor.grounded = true;
          }
          actor.vy = 0;
        }
      }

      const hDamp = Math.exp((actor.grounded ? -14 : -4) * dt);
      actor.vx *= hDamp;
      actor.vz *= hDamp;

      const movedDist = Math.hypot(actor.x - prevX, actor.z - prevZ);
      actor.walkPhase += movedDist * 2.1;
      if (actor.isPlayer && actor.grounded && movedDist > 0.004 && !actor.sneaking) {
        const stepNum = Math.floor(actor.walkPhase / 1.35);
        if (stepNum !== this.lastStepCount) {
          this.lastStepCount = stepNum;
          const underBlk = this.voxels.get(
            voxelKey(Math.floor(actor.x), Math.floor(actor.y - 0.15), Math.floor(actor.z)),
          );
          this.sound.playFootstep(underBlk?.kind ?? 'stone', actor.sprinting);
        }
      }

      // Pick up Resource Drops
      for (let i = this.drops.length - 1; i >= 0; i--) {
        const d = this.drops[i];
        const dist = Math.hypot(actor.x - d.x, actor.z - d.z);
        if (dist < 1.35 && Math.abs(actor.y - d.y) < 1.8) {
          actor.wallet[d.type] += d.amount;
          syncOreHotbarSlots(actor);
          if (actor.isPlayer) {
            this.sound.playPickup(d.type);
            this.pushHudSnapshot(true);
          }
          this.drops.splice(i, 1);
        }
      }

      // Void Kill Height
      if (actor.y < -3.0) {
        this.processKill(actor, undefined, 'knocked into the void');
      }
    }

    for (let i = 0; i < this.drops.length; i++) {
      this.drops[i].bobPhase += dt * 4;
    }

    for (const t of Object.values(this.teams)) {
      if (t.trapCooldown > 0) t.trapCooldown = Math.max(0, t.trapCooldown - dt);
    }
  }

  private updatePlayerMovement(p: Actor, dt: number): void {
    if (this.shopMode !== 'none') return;

    // Arrow key camera look fallback + Right Stick PlayStation/Xbox aiming
    const kb = this.settings.keybinds;
    const lookSpeed = 2.1 * (0.7 + 0.3 * this.settings.mouseSensitivity) * dt;
    const ySign = this.settings.invertY ? -1 : 1;
    if (this.keysPressed.has('ArrowLeft')) p.yaw += lookSpeed;
    if (this.keysPressed.has('ArrowRight')) p.yaw -= lookSpeed;
    if (this.keysPressed.has('ArrowUp')) p.pitch = THREE.MathUtils.clamp(p.pitch + lookSpeed * 0.7 * ySign, -1.48, 1.48);
    if (this.keysPressed.has('ArrowDown')) p.pitch = THREE.MathUtils.clamp(p.pitch - lookSpeed * 0.7 * ySign, -1.48, 1.48);

    if (this.padState) {
      const stickLook = computeLookDelta(
        this.padState.lookRawX,
        this.padState.lookRawY,
        this.settings.controllerDeadzone,
        this.settings.controllerSensitivity,
        this.settings.invertY,
        dt,
      );
      if (stickLook.dyaw !== 0 || stickLook.dpitch !== 0) {
        p.yaw += stickLook.dyaw;
        p.pitch = THREE.MathUtils.clamp(p.pitch + stickLook.dpitch, -1.48, 1.48);
      }
    }

    const kbFwd =
      (this.keysPressed.has(kb.moveForward) ? 1 : 0) -
      (this.keysPressed.has(kb.moveBackward) ? 1 : 0);
    const kbStrafe =
      (this.keysPressed.has(kb.moveRight) ? 1 : 0) -
      (this.keysPressed.has(kb.moveLeft) ? 1 : 0);

    const padMoveX = this.padState?.moveX ?? 0;
    const padMoveY = this.padState?.moveY ?? 0;
    const forwardInput = Math.max(-1, Math.min(1, kbFwd + padMoveY));
    const strafeInput = Math.max(-1, Math.min(1, kbStrafe + padMoveX));

    if (forwardInput <= 0.1 && !this.keysPressed.has(kb.sprint)) {
      this.padSprintToggled = false;
    }

    p.sneaking =
      this.keysPressed.has(kb.sneak) ||
      (kb.sneak === 'ShiftLeft' && this.keysPressed.has('ShiftRight')) ||
      Boolean(this.padState?.sneakHeld) ||
      this.padSneakToggled;
    p.sprinting =
      !p.sneaking &&
      forwardInput > 0.1 &&
      (this.sprintToggled ||
        this.keysPressed.has(kb.sprint) ||
        this.padSprintToggled ||
        Boolean(this.padState?.autoSprintStick));

    if (Math.abs(forwardInput) > 0.01 || Math.abs(strafeInput) > 0.01) {
      const fwdX = -Math.sin(p.yaw);
      const fwdZ = -Math.cos(p.yaw);
      const rightX = Math.cos(p.yaw);
      const rightZ = -Math.sin(p.yaw);

      let mx = fwdX * forwardInput + rightX * strafeInput;
      let mz = fwdZ * forwardInput + rightZ * strafeInput;
      const len = Math.hypot(mx, mz) || 1;
      const kbActive = kbFwd !== 0 || kbStrafe !== 0;
      const analogScale = kbActive ? 1 : Math.min(1, Math.hypot(padMoveX, padMoveY));
      mx = (mx / len) * analogScale;
      mz = (mz / len) * analogScale;

      let spd = p.sneaking && !this.lobbyFlyMode ? 1.85 : p.sprinting ? 5.85 : 4.45;
      if (this.phase === 'lobby' && this.lobbyFlyMode) spd *= 1.38;
      if (p.speedBoostTimer > 0) spd *= 1.38;
      if (p.slowTimer > 0) spd *= 0.6;

      const accel = p.grounded || this.lobbyFlyMode ? 16 : 6;
      p.vx += (mx * spd - p.vx) * Math.min(1, dt * accel);
      p.vz += (mz * spd - p.vz) * Math.min(1, dt * accel);
    }

    if (
      !this.modalCoverOpen &&
      !(this.phase === 'lobby' && this.lobbyFlyMode) &&
      (this.keysPressed.has(kb.jump) || Boolean(this.padState?.jumpHeld))
    ) {
      this.triggerPlayerJump();
    }
  }

  private updateBotAI(bot: Actor, dt: number): void {
    if (this.frozenBots) {
      bot.vx *= 0.72;
      bot.vz *= 0.72;
      return;
    }
    const team = this.teams[bot.team];
    const policy: BotPolicy = bot.policy ?? 'rusher';

    if (policy === 'golem') {
      const target = this.findNearestEnemy(bot, 9.0);
      const gx = target ? target.x : team.bedFoot.x + 0.5;
      const gz = target ? target.z : team.bedFoot.z + 0.5;
      this.steerBotToward(bot, gx, gz, 3.2, dt, false);
      if (
        target &&
        Math.hypot(target.x - bot.x, target.z - bot.z) < 2.2 &&
        Math.abs(target.y - bot.y) < 2.0 &&
        hasActorMeleeLineOfSight(this.voxels, bot, target, this.arenaWidth, this.arenaDepth)
      ) {
        bot.yaw = Math.atan2(-(target.x - bot.x), -(target.z - bot.z));
        if (bot.attackCooldown <= 0) {
          bot.attackCooldown = 0.7;
          bot.attackSwingTimer = 0.16;
          this.damageAndKnock(bot, target, 16, 9.5);
        }
      }
      return;
    }

    // Bot Shopping
    if (bot.wallet.iron >= 12 && bot.swordTier === 'wood') {
      purchaseShopItem(bot, SHOP_ITEMS.find((i) => i.id === 'stone_sword')!);
    }
    if (bot.wallet.iron >= 40 && bot.armorTier === 'leather') {
      purchaseShopItem(bot, SHOP_ITEMS.find((i) => i.id === 'chain_armor')!);
    }
    if (bot.wallet.gold >= 12 && bot.armorTier === 'chain') {
      purchaseShopItem(bot, SHOP_ITEMS.find((i) => i.id === 'iron_armor')!);
    }
    if (bot.wallet.gold >= 7 && bot.swordTier === 'stone') {
      purchaseShopItem(bot, SHOP_ITEMS.find((i) => i.id === 'iron_sword')!);
    }
    if (bot.wallet.iron >= 4) {
      purchaseShopItem(bot, SHOP_ITEMS.find((i) => i.id === 'wool_16')!);
    }
    if (policy === 'saboteur' && bot.wallet.iron >= 40) {
      purchaseShopItem(bot, SHOP_ITEMS.find((i) => i.id === 'fireball')!);
    }

    bot.aiTimer = (bot.aiTimer ?? 0) - dt;

    // Cover own bed with Wool/Wood early
    if (team.bedAlive && this.matchTime < 26) {
      const woolSlot = bot.hotbar.find((s) => s?.kind === 'block_wool');
      if (woolSlot && woolSlot.count > 0) {
        const offsets = [
          [0, 1, 0],
          [-1, 0, 0],
          [0, 0, 1],
          [0, 0, -1],
        ];
        for (const [dx, dy, dz] of offsets) {
          const px = team.bedFoot.x + dx;
          const py = team.bedFoot.y + dy;
          const pz = team.bedFoot.z + dz;
          if (canPlaceVoxelAt(this.voxels, this.teams, px, py, pz, this.arenaWidth, this.arenaDepth)) {
            placeVoxelAt(this.voxels, this.teams, px, py, pz, 'wool', bot.team, this.arenaWidth, this.arenaDepth);
            this.worldMeshDirty = true;
            woolSlot.count -= 1;
            break;
          }
        }
      }
    }

    // Combat if enemy nearby
    const nearEnemy = this.findNearestEnemy(bot, 7.5);
    if (nearEnemy) {
      const dist = Math.hypot(nearEnemy.x - bot.x, nearEnemy.z - bot.z);
      const hasLos = hasActorMeleeLineOfSight(
        this.voxels,
        bot,
        nearEnemy,
        this.arenaWidth,
        this.arenaDepth,
      );
      bot.yaw = Math.atan2(-(nearEnemy.x - bot.x), -(nearEnemy.z - bot.z));
      const fbSlot = bot.hotbar.findIndex((s) => s?.kind === 'fireball');
      if (
        hasLos &&
        policy === 'saboteur' &&
        fbSlot !== -1 &&
        dist > 3.5 &&
        dist < 11 &&
        bot.attackCooldown <= 0
      ) {
        bot.attackCooldown = 1.3;
        this.spawnProjectile3D('fireball', bot, bot.yaw, -0.05, 16, 22, 2.0);
        this.consumeHotbarSlot(bot, fbSlot);
      }
      if (hasLos && dist < 2.6 && Math.abs(nearEnemy.y - bot.y) < 1.8) {
        if (bot.attackCooldown <= 0) {
          bot.attackCooldown = 0.55;
          bot.attackSwingTimer = 0.16;
          const dmg = computeMeleeDamage(bot, nearEnemy, team, this.teams[nearEnemy.team]);
          this.damageAndKnock(bot, nearEnemy, dmg, 6.2);
        }
      } else {
        this.steerBotToward(bot, nearEnemy.x, nearEnemy.z, 3.9, dt, true);
      }
      return;
    }

    if (this.matchTime < 9 || (bot.aiState === 'gather' && (bot.aiTimer ?? 0) > 0)) {
      this.steerBotToward(bot, team.forgeTile.x + 0.5, team.forgeTile.z + 0.5, 3.6, dt, false);
      if (this.matchTime >= 9 && (bot.aiTimer ?? 0) <= 0) {
        bot.aiState = 'raid_bed';
        bot.aiTimer = 8;
      }
      return;
    }

    let gx = this.arenaCenterX;
    let gz = this.arenaCenterZ;
    const enemyTeams = (Object.values(this.teams) as TeamState[]).filter(
      (t) => t.id !== bot.team && !t.eliminated,
    );
    const bedTargets = enemyTeams.filter((t) => t.bedAlive);
    if (bedTargets.length > 0) {
      bedTargets.sort(
        (a, b) =>
          Math.hypot(a.bedFoot.x - bot.x, a.bedFoot.z - bot.z) -
          Math.hypot(b.bedFoot.x - bot.x, b.bedFoot.z - bot.z),
      );
      const t = bedTargets[0];
      gx = t.bedFoot.x + 0.5;
      gz = t.bedFoot.z + 0.5;
    } else {
      const targetActor = this.actors.find((a) => a.team !== bot.team && a.alive && a.policy !== 'golem');
      if (targetActor) {
        gx = targetActor.x;
        gz = targetActor.z;
      }
    }

    const speed = policy === 'rusher' ? 4.2 : policy === 'juggernaut' ? 3.5 : 3.9;
    this.steerBotToward(bot, gx, gz, speed, dt, true);
  }

  private steerBotToward(
    bot: Actor,
    gx: number,
    gz: number,
    speed: number,
    dt: number,
    allowBridge: boolean,
  ): void {
    const dx = gx - bot.x;
    const dz = gz - bot.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.65) return;

    bot.yaw = Math.atan2(-dx, -dz);
    const fx = dx / dist;
    const fz = dz / dist;

    // Look ahead 0.85 blocks
    const ax = Math.floor(bot.x + fx * 0.85);
    const az = Math.floor(bot.z + fz * 0.85);
    const by = Math.floor(bot.y);

    const rawFoot = this.voxels.get(voxelKey(ax, by, az));
    const frontBlk = rawFoot && rawFoot.kind !== 'ladder' ? rawFoot : undefined;
    const rawHead = this.voxels.get(voxelKey(ax, by + 1, az));
    const frontHeadBlk = rawHead && rawHead.kind !== 'ladder' ? rawHead : undefined;

    // Check enemy bed or destructible blocking defense at torso/head level
    if (frontBlk && !frontBlk.protectedMap) {
      if (frontBlk.bedTeam && frontBlk.bedTeam !== bot.team) {
        this.mineVoxelStep(bot, { vx: ax, vy: by, vz: az, nx: 0, ny: 1, nz: 0, dist: 1, block: frontBlk }, dt);
        bot.attackSwingTimer = 0.14;
        return;
      }
      // Step up 1-block wall if open above, otherwise mine it
      if (!frontHeadBlk && !this.voxels.has(voxelKey(ax, by + 2, az))) {
        if (bot.grounded) {
          bot.vy = 9.0;
          bot.grounded = false;
        }
      } else {
        this.mineVoxelStep(bot, { vx: ax, vy: by, vz: az, nx: 0, ny: 1, nz: 0, dist: 1, block: frontBlk }, dt);
        bot.attackSwingTimer = 0.14;
        return;
      }
    } else if (!frontBlk && frontHeadBlk && !frontHeadBlk.protectedMap) {
      this.mineVoxelStep(bot, { vx: ax, vy: by + 1, vz: az, nx: 0, ny: 1, nz: 0, dist: 1, block: frontHeadBlk }, dt);
      bot.attackSwingTimer = 0.14;
      return;
    }

    // If blocked by an unbreakable Keep wall/pillar, steer around via open walkable doorway/flank
    if ((frontBlk && frontBlk.protectedMap) || (frontHeadBlk && frontHeadBlk.protectedMap)) {
      const angles = [
        Math.PI * 0.32,
        -Math.PI * 0.32,
        Math.PI * 0.55,
        -Math.PI * 0.55,
        Math.PI * 0.78,
        -Math.PI * 0.78,
      ];
      let bestDirX = 0;
      let bestDirZ = 0;
      let bestScore = -1e9;
      for (const ang of angles) {
        const c = Math.cos(ang);
        const s = Math.sin(ang);
        const sx = fx * c - fz * s;
        const sz = fx * s + fz * c;
        const cx = Math.floor(bot.x + sx * 0.9);
        const cz = Math.floor(bot.z + sz * 0.9);
        const footCell = this.voxels.get(voxelKey(cx, by, cz));
        const headCell = this.voxels.get(voxelKey(cx, by + 1, cz));
        if ((footCell && footCell.kind !== 'ladder') || (headCell && headCell.kind !== 'ladder')) {
          continue;
        }
        const hasFloor =
          this.voxels.has(voxelKey(cx, by - 1, cz)) || this.voxels.has(voxelKey(cx, by - 2, cz));
        if (!hasFloor) continue;
        const forwardAlign = sx * fx + sz * fz;
        const momentumBias = (bot.vx * sx + bot.vz * sz) * 0.35;
        const score = forwardAlign + momentumBias;
        if (score > bestScore) {
          bestScore = score;
          bestDirX = sx;
          bestDirZ = sz;
        }
      }
      if (bestScore > -1e8) {
        bot.yaw = Math.atan2(-bestDirX, -bestDirZ);
        bot.vx += (bestDirX * speed - bot.vx) * Math.min(1, dt * 10);
        bot.vz += (bestDirZ * speed - bot.vz) * Math.min(1, dt * 10);
      }
      return;
    }

    // Check floor gap ahead -> bridge with wool
    if (!this.voxels.has(voxelKey(ax, by - 1, az)) && !this.voxels.has(voxelKey(ax, by - 2, az))) {
      if (allowBridge) {
        const woolSlot = bot.hotbar.find((s) => s?.kind === 'block_wool');
        if (woolSlot && woolSlot.count > 0 && canPlaceVoxelAt(this.voxels, this.teams, ax, BASE_Y - 1, az, this.arenaWidth, this.arenaDepth)) {
          placeVoxelAt(this.voxels, this.teams, ax, BASE_Y - 1, az, 'wool', bot.team, this.arenaWidth, this.arenaDepth);
          this.worldMeshDirty = true;
          woolSlot.count -= 1;
        } else {
          return;
        }
      } else {
        return;
      }
    }

    bot.vx += (fx * speed - bot.vx) * Math.min(1, dt * 10);
    bot.vz += (fz * speed - bot.vz) * Math.min(1, dt * 10);
  }

  private findNearestEnemy(actor: Actor, maxDist: number): Actor | null {
    let best: Actor | null = null;
    let bestScore = Infinity;
    for (const other of this.actors) {
      if (other.team === actor.team || !other.alive || other.invisTimer > 0) continue;
      const d = Math.hypot(other.x - actor.x, other.z - actor.z);
      if (d >= maxDist) continue;
      const los = hasActorMeleeLineOfSight(
        this.voxels,
        actor,
        other,
        this.arenaWidth,
        this.arenaDepth,
      );
      const score = d + (los ? 0 : 4.0);
      if (score < bestScore) {
        bestScore = score;
        best = other;
      }
    }
    return best;
  }

  private updateProjectiles(dt: number): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.life -= dt;
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;
      pr.z += pr.vz * dt;
      if (pr.kind === 'pearl' || pr.kind === 'bridge_egg' || pr.kind === 'arrow') {
        pr.vy -= (pr.kind === 'arrow' ? 7.5 : 14) * dt;
      }

      const gx = Math.floor(pr.x);
      const gy = Math.floor(pr.y);
      const gz = Math.floor(pr.z);

      if (pr.kind === 'bridge_egg' && inBounds(gx, gy - 1, gz, this.arenaWidth, this.arenaDepth)) {
        const key = voxelKey(gx, gy - 1, gz);
        if (pr.lastTileKey !== key) {
          pr.lastTileKey = key;
          if (!this.voxels.has(key) && gy - 1 >= 3) {
            this.voxels.set(key, { kind: 'wool', hp: 24, maxHp: 24, owner: pr.team });
            this.worldMeshDirty = true;
            this.spawnBurst(gx + 0.5, gy, gz + 0.5, '#f8fafc', 3);
          }
        }
      }

      let hit = pr.life <= 0 || pr.y < 0;
      if (inBounds(gx, gy, gz, this.arenaWidth, this.arenaDepth) && this.voxels.has(voxelKey(gx, gy, gz)) && pr.kind !== 'bridge_egg') {
        hit = true;
      }

      if (pr.kind === 'fireball' || pr.kind === 'arrow') {
        for (const a of this.actors) {
          if (a.team === pr.team || !a.alive) continue;
          if (Math.hypot(a.x - pr.x, a.z - pr.z) <= a.radius + 0.45 && Math.abs(pr.y - (a.y + 0.9)) <= 1.05) {
            hit = true;
            if (pr.kind === 'arrow') {
              const owner = this.actors.find((o) => o.id === pr.ownerId) ?? null;
              this.damageAndKnock(owner, a, pr.damage, 6.2);
              if (owner?.isPlayer) {
                this.sound.playArrowHit();
                this.hitConfirmTimer = 0.18;
              }
            }
            break;
          }
        }
      }

      if (hit) {
        if (pr.kind === 'fireball') {
          this.explodeAt(pr.x, pr.y, pr.z, 2.4, pr.damage, pr.team, pr.ownerId, false);
        } else if (pr.kind === 'pearl') {
          const owner = this.actors.find((o) => o.id === pr.ownerId);
          if (owner && owner.alive && pr.y >= 1) {
            this.spawnBurst(owner.x, owner.y + 1, owner.z, '#a78bfa', 14);
            owner.x = pr.x;
            owner.y = Math.max(BASE_Y, Math.ceil(pr.y));
            owner.z = pr.z;
            owner.vy = 0;
            if (owner.isPlayer) this.sound.playPearlTeleport();
            this.spawnBurst(owner.x, owner.y + 1, owner.z, '#a78bfa', 16);
          }
        }
        const mesh = this.projectileMeshes.get(pr.id);
        if (mesh) {
          this.dynamicGroup.remove(mesh);
          this.projectileMeshes.delete(pr.id);
        }
        this.projectiles.splice(i, 1);
      }
    }
  }

  private updateTnts(dt: number): void {
    const now = performance.now();
    if (this.tnts.length > 0 && now - this.lastTntFuseAt > 360) {
      this.lastTntFuseAt = now;
      this.sound.playTntFuse();
    }
    for (let i = this.tnts.length - 1; i >= 0; i--) {
      const t = this.tnts[i];
      t.fuse -= dt;
      t.vy -= 22 * dt;
      const ny = t.y + t.vy * dt;
      if (this.voxels.has(voxelKey(Math.floor(t.x), Math.floor(ny - 0.48), Math.floor(t.z)))) {
        t.vy = 0;
      } else {
        t.y = ny;
      }
      if (t.fuse <= 0 || t.y < -2) {
        const mesh = this.tntMeshes.get(t.id);
        if (mesh) {
          this.dynamicGroup.remove(mesh);
          this.tntMeshes.delete(t.id);
        }
        this.explodeAt(t.x, t.y, t.z, 3.0, 48, t.team, t.ownerId, true);
        this.tnts.splice(i, 1);
      }
    }
  }

  private syncWorldInstances(): void {
    const neededLen = MAP_HEIGHT_Y * this.arenaWidth * this.arenaDepth;
    if (this.occGrid.length < neededLen) {
      this.occGrid = new Uint8Array(neededLen);
    }
    fillVoxelOccupancyGrid(
      this.occGrid,
      this.voxels,
      this.arenaWidth,
      this.arenaDepth,
      this.voxelCoordCache,
    );

    const counts = new Map<BlockKind, number>();
    for (const kind of this.voxelPools.keys()) counts.set(kind, 0);

    _quat.identity();
    _scale.set(1, 1, 1);

    for (const [key, blk] of this.voxels) {
      if (blk.bedTeam) continue; // Rendered with 2-block Bed model
      const mesh = this.voxelPools.get(blk.kind);
      if (!mesh) continue;
      const idx = counts.get(blk.kind) ?? 0;
      if (idx >= POOL_CAPACITIES[blk.kind]) continue;

      const packed = this.voxelCoordCache.get(key);
      if (packed === undefined) continue;
      const gx = packed & 0xff;
      const gz = (packed >> 8) & 0xff;
      const gy = packed >> 16;

      if (
        blk.kind !== 'glass' &&
        blk.kind !== 'ladder' &&
        isVoxelOccludedInGrid(this.occGrid, gx, gy, gz, this.arenaWidth, this.arenaDepth)
      ) {
        continue;
      }

      _vec3.set(gx + 0.5, gy + 0.5, gz + 0.5);
      _mat4.compose(_vec3, _quat, _scale);
      mesh.setMatrixAt(idx, _mat4);

      if (blk.kind === 'wool' || blk.kind === 'clay') {
        if (blk.owner) {
          _color.setHex(getColorHexCached(this.teams[blk.owner].color));
        } else {
          _color.setHex(0xffffff);
        }
        mesh.setColorAt(idx, _color);
      }
      counts.set(blk.kind, idx + 1);
    }

    for (const [kind, mesh] of this.voxelPools) {
      const nextCount = counts.get(kind) ?? 0;
      const prevCount = this.prevVoxelCounts.get(kind) ?? 0;
      mesh.count = nextCount;
      if (nextCount > 0 || prevCount > 0) {
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
        if (nextCount > 0) mesh.computeBoundingSphere();
      }
      this.prevVoxelCounts.set(kind, nextCount);
    }
    this.lastWorldSyncMs = performance.now();
    this.worldMeshUrgent = false;
  }

  private renderScene(dt: number): void {
    if (this.worldMeshDirty) {
      const now = performance.now();
      if (this.worldMeshUrgent || now - this.lastWorldSyncMs >= 80) {
        this.syncWorldInstances();
        this.worldMeshDirty = false;
      }
    }

    const camX = this.camera.position.x;
    const camY = this.camera.position.y;
    const camZ = this.camera.position.z;

    for (const actor of this.actors) {
      const rig = this.ensureActorRig(actor);
      const hidePlayerInFps =
        actor.isPlayer &&
        this.cameraMode === 'first_person' &&
        (this.phase === 'playing' || this.phase === 'lobby');
      const overlapCamInFps =
        !actor.isPlayer &&
        this.cameraMode === 'first_person' &&
        Math.hypot(actor.x - camX, actor.z - camZ) < 0.65 &&
        camY - actor.y > -0.35 &&
        camY - actor.y < 2.05;
      rig.group.visible = actor.alive && !hidePlayerInFps && !overlapCamInFps;
      if (!actor.alive || hidePlayerInFps || overlapCamInFps) continue;

      rig.group.position.set(actor.x, 0, actor.z);
      rig.bodyGroup.position.y = actor.y;

      const scaleMult = actor.policy === 'golem' ? 1.38 : 1.0;
      rig.bodyGroup.scale.set(actor.scaleX * scaleMult, actor.scaleY * scaleMult, actor.scaleX * scaleMult);
      rig.bodyGroup.rotation.y = actor.yaw;
      rig.headGroup.rotation.x = actor.pitch * 0.7;

      const moving = Math.hypot(actor.vx, actor.vz) > 0.6;
      const swing = moving ? Math.sin(actor.walkPhase * 1.4) * 0.55 : 0;
      rig.leftLeg.rotation.x = swing;
      rig.rightLeg.rotation.x = -swing;
      if (rig.capePivot?.visible) {
        const speedBillow = Math.min(0.45, Math.hypot(actor.vx, actor.vz) * 0.08);
        rig.capePivot.rotation.x = 0.14 + speedBillow + Math.abs(Math.sin(actor.walkPhase * 1.4)) * 0.12;
      }

      const held = actor.hotbar[actor.selectedSlot]?.kind;
      const heldCat = classifyHeldItem(held);
      const isBowAim =
        heldCat === 'bow' &&
        ((actor.bowDrawProgress ?? 0) > 0.05 || (actor.bowReleaseTimer ?? 0) > 0);

      rig.leftArm.rotation.x = isBowAim ? 1.15 : -swing * 0.7;
      rig.leftArm.rotation.y = isBowAim ? -0.32 : 0;

      if (actor.attackSwingTimer > 0) {
        const prog = 1 - actor.attackSwingTimer / 0.16;
        rig.rightArm.rotation.x = Math.sin(prog * Math.PI) * 1.35;
        rig.rightArm.rotation.y = actor.blocking ? 0.45 : Math.sin(prog * Math.PI) * 0.25;
        rig.rightArm.rotation.z = actor.blocking ? -0.35 : 0;
      } else if ((actor.consumeAnimTimer ?? 0) > 0) {
        const osc = Math.sin(performance.now() * 0.032) * 0.2;
        rig.rightArm.rotation.x = 1.05 + osc;
        rig.rightArm.rotation.y = 0.45;
        rig.rightArm.rotation.z = -0.25;
      } else if ((actor.useAnimTimer ?? 0) > 0) {
        const prog = Math.sin((1 - (actor.useAnimTimer ?? 0) / 0.22) * Math.PI);
        rig.rightArm.rotation.x = prog * 1.1;
        rig.rightArm.rotation.y = 0;
        rig.rightArm.rotation.z = 0;
      } else if (actor.blocking && heldCat === 'sword') {
        rig.rightArm.rotation.x = THREE.MathUtils.damp(rig.rightArm.rotation.x, 0.75, 16, dt);
        rig.rightArm.rotation.y = THREE.MathUtils.damp(rig.rightArm.rotation.y, 0.58, 16, dt);
        rig.rightArm.rotation.z = THREE.MathUtils.damp(rig.rightArm.rotation.z, -0.38, 16, dt);
      } else if (isBowAim) {
        rig.rightArm.rotation.x = 1.22;
        rig.rightArm.rotation.y = 0.12;
        rig.rightArm.rotation.z = 0;
      } else {
        rig.rightArm.rotation.x = THREE.MathUtils.damp(rig.rightArm.rotation.x, swing * 0.45, 14, dt);
        rig.rightArm.rotation.y = THREE.MathUtils.damp(rig.rightArm.rotation.y, 0, 14, dt);
        rig.rightArm.rotation.z = THREE.MathUtils.damp(rig.rightArm.rotation.z, 0, 14, dt);
      }

      syncActorEquipmentVisuals(
        rig,
        actor.armorTier,
        actor.swordTier,
        actor.pickTier,
        actor.axeTier,
        held,
        actor.hitFlashTimer > 0,
        actor.invisTimer > 0,
        this.teams[actor.team].color,
        actor.policy === 'golem',
        this.assets,
        this.teams[actor.team].upgrades.sharpness > 0,
      );

      const dxCam = actor.x - camX;
      const dyCam = actor.y - camY;
      const dzCam = actor.z - camZ;
      const distSq = dxCam * dxCam + dyCam * dyCam + dzCam * dzCam;

      if (!actor.isPlayer) {
        const inDist = actor.invisTimer <= 0 && distSq <= 28 * 28;
        const showHpBar = inDist && this.phase !== 'lobby';
        rig.hpBarBg.visible = showHpBar;
        if (showHpBar) {
          rig.hpBarBg.position.y = actor.y + 2.02 * scaleMult;
          rig.hpBarBg.quaternion.copy(this.camera.quaternion);
          const frac = Math.max(0.02, Math.min(1, actor.hp / actor.maxHp));
          rig.hpBarFill.scale.x = frac;
          rig.hpBarFill.position.x = -(1 - frac) * 0.445;
        }
        if (rig.nameTagSprite) {
          rig.nameTagSprite.visible = inDist;
          if (inDist) {
            rig.nameTagSprite.position.y =
              actor.y + (this.phase === 'lobby' ? 2.14 : 2.26) * scaleMult;
          }
        }
      }
      const showShadow = distSq <= 34 * 34;
      rig.shadowDisc.visible = showShadow;
      if (showShadow) {
        rig.shadowDisc.position.y = actor.y + 0.02;
      }
    }

    // Resource Drops (3D Minecraft Iron/Gold Ingots & Faceted Diamond/Emerald Gems)
    const dCounts: Record<ResourceType, number> = {
      iron: 0,
      gold: 0,
      diamond: 0,
      emerald: 0,
    };
    for (let i = 0; i < this.drops.length; i++) {
      const d = this.drops[i];
      const pool = this.dropMeshes[d.type];
      const idx = dCounts[d.type];
      if (!pool || idx >= MAX_DROPS) continue;
      _vec3.set(d.x, d.y + 0.24 + Math.sin(d.bobPhase) * 0.09, d.z);
      _euler.set(0.18, d.bobPhase * 0.65, 0.08);
      _quat.setFromEuler(_euler);
      const s = d.type === 'diamond' || d.type === 'emerald' ? 1.18 : 1.05;
      _scale.setScalar(s);
      _mat4.compose(_vec3, _quat, _scale);
      pool.setMatrixAt(idx, _mat4);
      dCounts[d.type] = idx + 1;
    }
    for (const res of ['iron', 'gold', 'diamond', 'emerald'] as ResourceType[]) {
      const pool = this.dropMeshes[res];
      const nextCount = dCounts[res];
      const prevCount = this.prevDropCounts[res];
      pool.count = nextCount;
      if (nextCount > 0 || prevCount > 0) {
        pool.instanceMatrix.needsUpdate = true;
      }
      this.prevDropCounts[res] = nextCount;
    }

    // Projectiles
    for (const pr of this.projectiles) {
      const mesh = this.projectileMeshes.get(pr.id);
      if (!mesh) continue;
      mesh.position.set(pr.x, pr.y, pr.z);
      if (pr.kind === 'arrow') {
        _vec3b.set(pr.x + pr.vx, pr.y + pr.vy, pr.z + pr.vz);
        mesh.lookAt(_vec3b);
      } else {
        mesh.rotation.x += dt * 6;
        mesh.rotation.y += dt * 4;
      }
    }

    // TNTs
    for (const t of this.tnts) {
      let mesh = this.tntMeshes.get(t.id);
      if (!mesh) {
        mesh = new THREE.Mesh(this.tntGeo, this.assets.tntMaterial);
        this.dynamicGroup.add(mesh);
        this.tntMeshes.set(t.id, mesh);
      }
      mesh.position.set(t.x, t.y, t.z);
      const pulse = Math.floor(t.fuse * 7) % 2 === 0 ? 1.04 : 0.96;
      mesh.scale.setScalar(pulse * 0.96);
    }

    // Particles
    let pCount = 0;
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      const frac = Math.max(0.05, p.life / p.maxLife);
      _vec3.set(p.x, p.y, p.z);
      _quat.identity();
      _scale.setScalar(p.size * frac);
      _mat4.compose(_vec3, _quat, _scale);
      this.particleMesh.setMatrixAt(pCount, _mat4);
      _color.setHex(p.colorHex);
      this.particleMesh.setColorAt(pCount, _color);
      pCount++;
    }
    this.particleMesh.count = pCount;
    if (pCount > 0 || this.prevParticleCount > 0) {
      this.particleMesh.instanceMatrix.needsUpdate = true;
      if (this.particleMesh.instanceColor) this.particleMesh.instanceColor.needsUpdate = true;
    }
    this.prevParticleCount = pCount;

    // Target Block Outline & Crack Overlay
    this.blockOutline.visible = false;
    this.crackOverlayMesh.visible = false;
    const canShowOutline =
      (this.phase === 'playing' && this.shopMode === 'none') ||
      (this.phase === 'lobby' &&
        !this.lobbyMenuOpen &&
        !this.modalCoverOpen &&
        canRoleBuildLobby(this.privilegeRole));
    if (canShowOutline) {
      const p = this.getPlayer();
      if (p && p.alive) {
        const aim = this.getAimOriginAndDir(p);
        const maxDist = this.phase === 'lobby' ? 5.2 : 4.8;
        const hit = this.raycastVoxels(aim.ox, aim.oy, aim.oz, aim.dx, aim.dy, aim.dz, maxDist);
        if (hit) {
          this.blockOutline.visible = true;
          this.blockOutline.position.set(hit.vx + 0.5, hit.vy + 0.5, hit.vz + 0.5);
          if (
            this.phase === 'playing' &&
            this.activeMineKey === voxelKey(hit.vx, hit.vy, hit.vz) &&
            this.activeMineProgress > 0
          ) {
            const stage = Math.min(3, Math.floor((this.activeMineProgress / Math.max(1, this.activeMineMax)) * 4));
            this.crackOverlayMesh.visible = true;
            this.crackOverlayMesh.position.set(hit.vx + 0.5, hit.vy + 0.5, hit.vz + 0.5);
            this.crackOverlayMesh.material = this.assets.crackMaterials[stage];
          }
        } else {
          const held = p.hotbar[p.selectedSlot];
          if (held && blockKindFromSlot(held.kind)) {
            const assist = findBlockPlacementTarget(
              this.voxels,
              this.teams,
              p,
              aim,
              null,
              this.arenaWidth,
              this.arenaDepth,
            );
            if (assist) {
              this.blockOutline.visible = true;
              this.blockOutline.position.set(assist.x + 0.5, assist.y + 0.5, assist.z + 0.5);
            }
          }
        }
      }
    }

    if (this.skyDome) {
      this.skyDome.position.copy(this.camera.position);
    }
    this.renderer.render(this.scene, this.camera);
  }

  public getHudSnapshot(): HudSnapshot {
    const p = this.getPlayer();
    const prog = getMatchProgression(this.matchTime);
    return {
      phase: this.phase,
      cameraMode: this.cameraMode,
      pointerLocked: this.pointerLocked,
      localTeam: this.localTeam,
      onlineRoomCode: this.onlineRoomCode,
      pingMs: this.onlineNet ? this.onlineNet.getPingMs() : undefined,
      outcome: this.outcome,
      matchTime: Math.floor(this.matchTime),
      nextEventName: prog.nextEventName,
      nextEventIn: prog.nextEventIn,
      diamondTier: prog.diamondTier,
      emeraldTier: prog.emeraldTier,
      hp: p ? Math.round(p.hp) : 0,
      maxHp: p ? p.maxHp : 100,
      shieldHp: p ? Math.round(p.shieldHp) : 0,
      alive: p ? p.alive : false,
      respawnTimer: p ? Number(p.respawnTimer.toFixed(1)) : 0,
      sprinting: p ? p.sprinting : false,
      sneaking: p ? p.sneaking : false,
      blocking: p ? p.blocking : false,
      miningRatio: this.activeMineKey ? Math.min(1, this.activeMineProgress / Math.max(1, this.activeMineMax)) : 0,
      hitConfirm: this.hitConfirmTimer > 0,
      speedBoostTimer: p ? Math.ceil(p.speedBoostTimer) : 0,
      jumpBoostTimer: p ? Math.ceil(p.jumpBoostTimer) : 0,
      invisTimer: p ? Math.ceil(p.invisTimer) : 0,
      miningFatigueTimer: p ? Math.ceil(p.miningFatigueTimer) : 0,
      magicMilkTimer: p ? Math.ceil(p.magicMilkTimer) : 0,
      regenTimer: p ? Math.ceil(p.regenTimer) : 0,
      passiveRegenActive: p
        ? p.alive &&
          p.hp < p.maxHp &&
          (p.regenTimer > 0 ||
            p.outOfCombatTimer >= 4.0 ||
            (this.teams[p.team].upgrades.heal_pool > 0 &&
              Math.hypot(
                p.x - (this.teams[p.team].bedFoot.x + 0.5),
                p.z - (this.teams[p.team].bedFoot.z + 0.5),
              ) < 6.5))
        : false,
      wallet: p ? { ...p.wallet } : { iron: 0, gold: 0, diamond: 0, emerald: 0 },
      armorTier: p ? p.armorTier : 'leather',
      swordTier: p ? p.swordTier : 'wood',
      pickTier: p ? p.pickTier : 'none',
      axeTier: p ? p.axeTier : 'none',
      hasShears: p ? p.hasShears : false,
      hotbar: p ? p.hotbar.map((s) => (s ? { ...s } : null)) : [],
      selectedSlot: p ? p.selectedSlot : 0,
      kitName: 'Standard',
      kitCooldown: 0,
      kitMaxCooldown: 0,
      rageStacks: 0,
      nearShop: this.isNearShop(),
      shopMode: this.shopMode,
      teams: this.activeTeams.map((id) => ({
        id,
        name: this.teams[id].name,
        shortTag: this.teams[id].shortTag,
        color: this.teams[id].color,
        bedAlive: this.teams[id].bedAlive,
        eliminated: this.teams[id].eliminated,
        alivePlayers: this.actors.filter((a) => a.team === id && a.alive && a.policy !== 'golem').length,
        bedTile: { x: this.teams[id].bedFoot.x, z: this.teams[id].bedFoot.z },
        upgrades: { ...this.teams[id].upgrades },
        traps: [...this.teams[id].traps],
      })),
      mode: this.currentMode,
      mapTheme: this.currentMapTheme,
      mapName: MAP_THEMES[this.currentMapTheme].name,
      mapWidth: this.arenaWidth,
      mapDepth: this.arenaDepth,
      baseRects: this.arenaBaseRectsDto,
      midRect: { ...this.midRect },
      diamondCenters: this.arenaDiamondCentersDto,
      stats: { ...this.stats },
      titleAlert: this.titleAlert ? { ...this.titleAlert } : null,
      killFeed: [...this.killFeed],
      lobbyTarget:
        this.phase === 'lobby' && this.activeLobbyTarget
          ? {
              kind: this.activeLobbyTarget.action.kind,
              mode:
                this.activeLobbyTarget.action.kind === 'mode'
                  ? this.activeLobbyTarget.action.mode
                  : undefined,
              label: this.activeLobbyTarget.title,
              hint: this.activeLobbyTarget.subtitle,
              accentHex: this.activeLobbyTarget.accentHex,
            }
          : null,
      privilegeRole: this.privilegeRole,
      castleEditsCount: Object.keys(this.castleBuildEdits).length,
      lobbyFlyMode: this.lobbyFlyMode,
      godMode: this.godMode,
      frozenBots: this.frozenBots,
      roster: this.actors
        .filter((a) => a.policy !== 'golem')
        .map((a) => ({
          id: a.id,
          name: a.name,
          team: a.team,
          isPlayer: a.isPlayer,
          alive: a.alive,
          hp: Math.round(a.hp),
          maxHp: a.maxHp,
          isBot: !a.isPlayer && a.id.startsWith('bot_'),
        })),
    };
  }

  private pushHudSnapshot(force: boolean): void {
    const now = performance.now();
    if (!force && now - this.lastHudPush < 110) return;
    this.lastHudPush = now;
    this.onHudUpdate(this.getHudSnapshot());
  }
}
