import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  type ActorModelRig,
  applyAvatarToActorRig,
  applyAvatarToViewModel,
  createActorModelRig,
  createBedModel,
  createCloudCluster,
  createFirstPersonViewModel,
  createForgeModel,
  createIslandUndersideGroup,
  createNpcModel,
  createSharedAssets3D,
  createSkyDome,
  type FirstPersonViewModel,
  type SharedAssets3D,
  syncActorEquipmentVisuals,
} from './assets3d';
import { SoundEngine } from './audio';
import { type AvatarConfig, loadAvatarConfig } from './avatar';
import { classifyHeldItem, computeViewModelPose } from './items3d';
import { BUILTIN_KITS } from './kits';
import type {
  MatchStartedPayload,
  NetActorState,
  OnlineTransport,
  ServerToClientMsg,
} from './netProtocol';
import {
  BASE_Y,
  buildArenaMap,
  inBounds,
  isVoxelOccluded,
  MAP_DEPTH,
  MAP_HEIGHT_Y,
  MAP_WIDTH,
  parseVoxelKey,
  voxelKey,
} from './map';
import {
  applyDamageToActor,
  blockKindFromSlot,
  canPlaceVoxelAt,
  checkVictoryCondition,
  computeBowDamage,
  computeMeleeDamage,
  computeMiningRate,
  createActorFromKit,
  destroyBed,
  getKitCooldown,
  getMatchProgression,
  handleActorDeath,
  hasSupportBelowActor,
  isPointOverWalkableGround,
  placeVoxelAt,
  stepActorRegeneration,
} from './rules';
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
  GamePhase,
  GeneratorNode,
  HudSnapshot,
  KillFeedEntry,
  KitConfig,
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
  group: THREE.Group;
  speed: number;
  x: number;
  y: number;
  z: number;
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

const RESOURCE_HEX: Record<ResourceType, number> = {
  iron: 0xe2e8f0,
  gold: 0xfacc15,
  diamond: 0x38bdf8,
  emerald: 0x34d399,
};

const POOL_CAPACITIES: Record<BlockKind, number> = {
  grass: 1200,
  stone: 2200,
  stone_bricks: 1200,
  bedrock: 128,
  oak_log: 512,
  quartz: 600,
  lantern: 128,
  wood: 1200,
  wool: 2400,
  clay: 1024,
  endstone: 1024,
  glass: 512,
  obsidian: 512,
  ladder: 512,
  diamond_block: 128,
  emerald_block: 128,
};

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
  private dropMesh!: THREE.InstancedMesh;
  private blockOutline!: THREE.LineSegments;
  private crackOverlayMesh!: THREE.Mesh;
  private dirLight!: THREE.DirectionalLight;
  private skyDome!: THREE.Mesh;
  private viewModel!: FirstPersonViewModel;

  private bedGroups = new Map<TeamId, THREE.Group>();
  private forgeVisuals: Array<{ group: THREE.Group; crystal: THREE.Mesh; ring: THREE.Mesh; phase: number }> = [];
  private shopNpcs: Array<{ team: TeamId; role: 'shop' | 'upgrades'; x: number; y: number; z: number; group: THREE.Group }> = [];
  private actorRigs = new Map<string, ActorModelRig>();
  private projectileMeshes = new Map<number, THREE.Mesh>();
  private tntMeshes = new Map<number, THREE.Mesh>();
  private clouds: Cloud3D[] = [];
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
  private suddenDeathTimer = 0;
  private lastDiamondTier = 1;
  private lastEmeraldTier = 1;
  private hitstopTimer = 0;
  private trauma = 0;
  private worldMeshDirty = true;
  private modalCoverOpen = false;
  private needsStaticRedraw = true;
  private pointerLocked = false;
  private tourAngle = 0.65;

  private keysPressed = new Set<string>();
  private lastWPressTime = 0;
  private sprintToggled = false;
  private mouseDownLeft = false;
  private mouseDownRight = false;
  private lastMouseX = 0;
  private lastMouseY = 0;
  private draggingLook = false;
  private shopMode: 'none' | 'items' | 'upgrades' = 'none';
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
  private selectedKit: KitConfig = BUILTIN_KITS[0];
  private playerAvatar: AvatarConfig = loadAvatarConfig();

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
  private onOpenShop: (mode: 'items' | 'upgrades' | 'toggle') => void;
  private onTogglePause: () => void;

  private resizeObserver: ResizeObserver;
  private viewportW = 1440;
  private viewportH = 900;

  constructor(
    container: HTMLElement,
    callbacks: {
      onHudUpdate: (snap: HudSnapshot) => void;
      onOpenShop: (mode: 'items' | 'upgrades' | 'toggle') => void;
      onTogglePause: () => void;
    },
  ) {
    this.container = container;
    this.onHudUpdate = callbacks.onHudUpdate;
    this.onOpenShop = callbacks.onOpenShop;
    this.onTogglePause = callbacks.onTogglePause;

    this.isSoftwareGl = detectSoftwareWebGL();
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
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
    applyAvatarToViewModel(this.viewModel, this.playerAvatar);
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

    this.initArena(BUILTIN_KITS[0]);
    this.phase = 'title';

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);
    this.handleResize();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.lastFrameTime = performance.now();
    this.tick();
  }

  private setupLightingAndSky(): void {
    this.skyDome = createSkyDome(this.assets);
    this.scene.add(this.skyDome);

    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x334155, 1.25);
    this.scene.add(hemi);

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

    const rim = new THREE.DirectionalLight(0x93c5fd, 0.55);
    rim.position.set(-28, 18, -28);
    this.scene.add(rim);
  }

  private setupVoxelAndEntityPools(): void {
    const unitCubeGeo = new THREE.BoxGeometry(1, 1, 1);
    const ladderGeo = new THREE.BoxGeometry(0.92, 0.98, 0.92);
    this.assets.geometries.push(unitCubeGeo, ladderGeo);

    const kinds = Object.keys(POOL_CAPACITIES) as BlockKind[];
    for (const kind of kinds) {
      const cap = POOL_CAPACITIES[kind];
      const geo = kind === 'ladder' ? ladderGeo : unitCubeGeo;
      const mat = this.assets.blockMats[kind];
      const mesh = new THREE.InstancedMesh(geo, mat, cap);
      mesh.frustumCulled = false;
      mesh.castShadow =
        kind !== 'glass' &&
        kind !== 'ladder' &&
        kind !== 'stone' &&
        kind !== 'bedrock' &&
        kind !== 'grass';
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

    // Resource drops pool
    const dropGeo = new THREE.BoxGeometry(0.28, 0.28, 0.28);
    const dropMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.25,
      metalness: 0.65,
    });
    this.assets.geometries.push(dropGeo);
    this.assets.materials.push(dropMat);
    this.dropMesh = new THREE.InstancedMesh(dropGeo, dropMat, MAX_DROPS);
    this.dropMesh.frustumCulled = false;
    this.dropMesh.count = 0;
    this.scene.add(this.dropMesh);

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
    this.tntGeo = new THREE.BoxGeometry(0.96, 0.96, 0.96);

    this.assets.geometries.push(
      this.projGeoFireball,
      this.projGeoPearl,
      this.projGeoEgg,
      this.projGeoArrow,
      this.tntGeo,
    );
    this.assets.materials.push(
      this.projMatFireball,
      this.projMatPearl,
      this.projMatEgg,
      this.projMatArrow,
    );
  }

  private setupClouds(): void {
    for (let i = 0; i < 16; i++) {
      const group = createCloudCluster(this.assets);
      const x = Math.random() * 85 - 20;
      const y = -4 - Math.random() * 9;
      const z = Math.random() * 85 - 20;
      group.position.set(x, y, z);
      group.scale.setScalar(1.1 + Math.random() * 0.8);
      this.scene.add(group);
      this.clouds.push({ group, speed: 0.65 + Math.random() * 1.1, x, y, z });
    }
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

  private bindEvents(): void {
    const dom = this.renderer.domElement;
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
  }

  public destroy(): void {
    this.destroyed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.resizeObserver.disconnect();
    this.exitPointerLockSafe();
    const dom = this.renderer.domElement;
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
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
    if (this.phase !== 'playing' || this.shopMode !== 'none') return;
    const p = this.getPlayer();
    if (!p || !p.alive) return;

    const sens = 0.0024;
    if (this.pointerLocked) {
      const mx = THREE.MathUtils.clamp(e.movementX, -120, 120);
      const my = THREE.MathUtils.clamp(e.movementY, -120, 120);
      p.yaw -= mx * sens;
      p.pitch = THREE.MathUtils.clamp(p.pitch - my * sens, -1.48, 1.48);
    } else if (this.draggingLook) {
      const dx = THREE.MathUtils.clamp(e.clientX - this.lastMouseX, -120, 120);
      const dy = THREE.MathUtils.clamp(e.clientY - this.lastMouseY, -120, 120);
      p.yaw -= dx * 0.0045;
      p.pitch = THREE.MathUtils.clamp(p.pitch - dy * 0.0045, -1.48, 1.48);
    }
    this.lastMouseX = e.clientX;
    this.lastMouseY = e.clientY;
  };

  private handleMouseDown = (e: MouseEvent): void => {
    if (this.phase !== 'playing' || this.shopMode !== 'none') return;
    this.lastMouseX = e.clientX;
    this.lastMouseY = e.clientY;
    this.requestPointerLockSafe();

    if (e.button === 0) {
      this.mouseDownLeft = true;
      this.triggerPlayerLeftClick();
    } else if (e.button === 2) {
      this.mouseDownRight = true;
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
    if (this.phase !== 'playing' || this.shopMode !== 'none') return;
    const p = this.getPlayer();
    if (!p) return;
    const dir = e.deltaY > 0 ? 1 : -1;
    const next = (p.selectedSlot + dir + 9) % 9;
    this.selectHotbarSlot(next);
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    const tag = (e.target as HTMLElement)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    const code = e.code;
    if (code === 'KeyM') {
      this.sound.setMuted(!this.sound.muted);
      this.pushHudSnapshot(true);
      return;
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

      if (code === 'KeyB' || code === 'KeyE') {
        e.preventDefault();
        if (this.shopMode === 'none') this.sound.playVillagerTalk();
        this.onOpenShop(this.shopMode === 'items' ? 'toggle' : 'items');
        return;
      }

      if (code === 'KeyU') {
        e.preventDefault();
        if (this.shopMode === 'none') this.sound.playVillagerTalk();
        this.onOpenShop(this.shopMode === 'upgrades' ? 'toggle' : 'upgrades');
        return;
      }

      if (this.shopMode !== 'none') return;

      if (code.startsWith('Digit')) {
        const idx = parseInt(code.replace('Digit', ''), 10) - 1;
        if (idx >= 0 && idx < 9) {
          this.selectHotbarSlot(idx);
        }
      }

      if (code === 'F5' || code === 'KeyV') {
        e.preventDefault();
        this.toggleCameraMode();
      }

      if (code === 'KeyQ' && !e.repeat) {
        this.triggerKitActive();
      }

      if (code === 'KeyW' && !e.repeat) {
        const now = performance.now();
        if (now - this.lastWPressTime < 280) {
          this.sprintToggled = true;
        }
        this.lastWPressTime = now;
      }

      if ((code === 'ControlLeft' || code === 'KeyR') && !e.repeat) {
        this.sprintToggled = true;
      }

      if (code === 'Space' && !e.repeat) {
        e.preventDefault();
        this.triggerPlayerJump();
      }

      if (code === 'KeyF' && !e.repeat) {
        this.triggerPlayerRightClick();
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
    if (e.code === 'KeyW') {
      this.sprintToggled = false;
    }
  };

  public toggleCameraMode(): void {
    this.cameraMode = this.cameraMode === 'first_person' ? 'third_person' : 'first_person';
    this.viewModel.root.visible =
      this.phase === 'playing' && this.cameraMode === 'first_person';
    this.pushHudSnapshot(true);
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

  public setShopMode(mode: 'none' | 'items' | 'upgrades'): void {
    this.shopMode = mode;
    this.needsStaticRedraw = true;
    this.keysPressed.clear();
    this.mouseDownLeft = false;
    this.mouseDownRight = false;
    if (mode !== 'none') {
      this.exitPointerLockSafe();
    }
    this.pushHudSnapshot(true);
  }

  public setModalCoverOpen(open: boolean): void {
    this.modalCoverOpen = open;
    this.needsStaticRedraw = true;
  }

  public setPhase(phase: GamePhase): void {
    this.phase = phase;
    this.needsStaticRedraw = true;
    this.keysPressed.clear();
    this.mouseDownLeft = false;
    this.mouseDownRight = false;
    this.viewModel.root.visible = phase === 'playing' && this.cameraMode === 'first_person';
    this.sound.setAmbientActive(phase === 'playing');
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

  public startMatch(kit: KitConfig): void {
    this.disconnectOnline();
    this.selectedKit = kit;
    this.initArena(kit);
    this.phase = 'playing';
    this.outcome = null;
    this.shopMode = 'none';
    this.keysPressed.clear();
    this.mouseDownLeft = false;
    this.mouseDownRight = false;
    this.sprintToggled = false;
    this.viewModel.root.visible = this.cameraMode === 'first_person';
    document.body.dataset.state = 'playing';
    this.sound.setAmbientActive(true);
    this.renderer.domElement.focus();
    this.setTitleAlert(
      'BED WARS',
      'Protect your Bed! Gather resources & eliminate rivals.',
      '#fde047',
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
    applyAvatarToViewModel(this.viewModel, this.playerAvatar);

    const arena = buildArenaMap();
    this.voxels = arena.voxels;
    this.teams = arena.teams;
    this.generators = arena.generators;
    this.drops = [];
    this.projectiles = [];
    this.tnts = [];
    this.killFeed = [];
    this.matchTime = 0;
    this.bedsAutoBroken = false;
    this.suddenDeathTimer = 0;
    this.lastDiamondTier = 1;
    this.lastEmeraldTier = 1;
    this.hitstopTimer = 0;
    this.trauma = 0;
    this.activeMineKey = null;
    this.activeMineProgress = 0;
    this.worldMeshDirty = true;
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

    this.phase = 'playing';
    this.outcome = null;
    this.shopMode = 'none';
    this.keysPressed.clear();
    this.mouseDownLeft = false;
    this.mouseDownRight = false;
    this.sprintToggled = false;
    this.viewModel.root.visible = this.cameraMode === 'first_person';
    document.body.dataset.state = 'playing';
    this.sound.setAmbientActive(true);
    this.renderer.domElement.focus();
    this.setTitleAlert(
      `ONLINE · ${this.teams[this.localTeam].name.toUpperCase()} TEAM`,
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
    this.actorRigs.clear();
    this.projectileMeshes.clear();
    this.tntMeshes.clear();
  }

  public initArena(kit: KitConfig): void {
    this.clearDynamicMeshes();

    const arena = buildArenaMap();
    this.voxels = arena.voxels;
    this.teams = arena.teams;
    this.generators = arena.generators;
    this.drops = [];
    this.projectiles = [];
    this.tnts = [];
    this.killFeed = [];
    this.matchTime = 0;
    this.bedsAutoBroken = false;
    this.suddenDeathTimer = 0;
    this.lastDiamondTier = 1;
    this.lastEmeraldTier = 1;
    this.hitstopTimer = 0;
    this.trauma = 0;
    this.activeMineKey = null;
    this.activeMineProgress = 0;
    this.worldMeshDirty = true;
    this.needsStaticRedraw = true;
    this.stats = {
      kills: 0,
      finalKills: 0,
      bedsBroken: 0,
      blocksPlaced: 0,
      deaths: 0,
    };

    this.populateWorldDecor();

    // Spawn Player + 3 AI Teams
    const player = createActorFromKit(
      'player',
      'You',
      'red',
      true,
      kit,
      this.teams.red.spawnTile,
    );

    const blueBot = createActorFromKit(
      'bot_blue',
      'Blue Rusher',
      'blue',
      false,
      BUILTIN_KITS[1],
      this.teams.blue.spawnTile,
    );
    blueBot.policy = 'rusher';
    blueBot.aiState = 'gather';
    blueBot.aiTimer = 2.0;

    const greenBot = createActorFromKit(
      'bot_green',
      'Green Warden',
      'green',
      false,
      BUILTIN_KITS[5],
      this.teams.green.spawnTile,
    );
    greenBot.policy = 'juggernaut';
    greenBot.aiState = 'defend';
    greenBot.aiTimer = 3.5;

    const yellowBot = createActorFromKit(
      'bot_yellow',
      'Yellow Pyro',
      'yellow',
      false,
      BUILTIN_KITS[3],
      this.teams.yellow.spawnTile,
    );
    yellowBot.policy = 'saboteur';
    yellowBot.aiState = 'gather';
    yellowBot.aiTimer = 2.5;

    this.actors = [player, blueBot, greenBot, yellowBot];
    for (const actor of this.actors) {
      this.ensureActorRig(actor);
    }
    this.syncWorldInstances();
  }

  public setPlayerAvatar(avatar: AvatarConfig): void {
    this.playerAvatar = { ...avatar };
    applyAvatarToViewModel(this.viewModel, this.playerAvatar);
    const player = this.getPlayer();
    if (player) {
      const rig = this.ensureActorRig(player);
      applyAvatarToActorRig(rig, this.playerAvatar, this.teams[player.team].color);
    }
    this.needsStaticRedraw = true;
  }

  private populateWorldDecor(): void {
    const centerRock = createIslandUndersideGroup(9, 9, this.assets, 0x34d399);
    centerRock.position.set(22.5, 0, 22.5);
    this.worldDecorGroup.add(centerRock);

    for (const d of [
      { x: 22.5, z: 8.5 },
      { x: 22.5, z: 36.5 },
      { x: 8.5, z: 22.5 },
      { x: 36.5, z: 22.5 },
    ]) {
      const rock = createIslandUndersideGroup(5, 5, this.assets, 0x38bdf8);
      rock.position.set(d.x, 0, d.z);
      this.worldDecorGroup.add(rock);
    }

    const baseCenters: Record<TeamId, { x: number; z: number }> = {
      red: { x: 6.5, z: 6.5 },
      blue: { x: 38.5, z: 6.5 },
      green: { x: 38.5, z: 38.5 },
      yellow: { x: 6.5, z: 38.5 },
    };

    for (const t of Object.values(this.teams)) {
      const c = baseCenters[t.id];
      const rock = createIslandUndersideGroup(11, 11, this.assets, new THREE.Color(t.color).getHex());
      rock.position.set(c.x, 0, c.z);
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

    for (const gen of this.generators) {
      const forge = createForgeModel(gen.type, this.assets);
      forge.group.position.set(gen.x + 0.5, gen.y, gen.z + 0.5);
      this.worldDecorGroup.add(forge.group);
      this.forgeVisuals.push({
        group: forge.group,
        crystal: forge.crystal,
        ring: forge.ring,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  private ensureActorRig(actor: Actor): ActorModelRig {
    let rig = this.actorRigs.get(actor.id);
    if (!rig) {
      const customAvatar = actor.isPlayer ? this.playerAvatar : this.remoteAvatars.get(actor.id);
      rig = createActorModelRig(
        this.teams[actor.team].color,
        actor.isPlayer || Boolean(customAvatar),
        actor.policy === 'golem',
        this.assets,
      );
      if (customAvatar) {
        applyAvatarToActorRig(rig, customAvatar, this.teams[actor.team].color);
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
    if (!p || !p.alive) return false;
    const shop = this.teams[p.team].shopNpcTile;
    return Math.hypot(p.x - (shop.x + 0.5), p.z - (shop.z + 0.5)) <= 10.5;
  }

  public buyShopItem(itemId: string): { ok: boolean; reason?: string } {
    const p = this.getPlayer();
    if (!p) return { ok: false, reason: 'No player' };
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
    const team = this.teams[p.team];
    const res = purchaseTeamUpgrade(p.wallet, team.upgrades, upgradeId);
    if (res.ok) {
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
    const team = this.teams[p.team];
    const res = purchaseTeamTrap(p.wallet, team, trapId);
    if (res.ok) {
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
      if (inBounds(x, y, z)) {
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

  private triggerPlayerJump(): void {
    const p = this.getPlayer();
    if (!p || !p.alive) return;
    if (this.isActorInLadder(p)) {
      p.vy = 4.5;
      return;
    }
    if (!p.grounded) return;
    p.vy = p.jumpBoostTimer > 0 ? 13.0 : 9.2;
    p.grounded = false;
    p.scaleX = 0.85;
    p.scaleY = 1.18;
    this.sound.playJump();
  }

  public triggerKitActive(): void {
    const p = this.getPlayer();
    if (!p || !p.alive || p.kitCooldown > 0) return;
    p.kitCooldown = getKitCooldown(p.kit.active);
    this.sound.playAbility();

    if (this.onlineNet) {
      this.onlineNet.send({ type: 'match:kit_active', yaw: p.yaw, pitch: p.pitch });
      this.pushHudSnapshot(true);
      return;
    }

    const aim = this.getAimOriginAndDir(p);

    switch (p.kit.active) {
      case 'leap_slam': {
        p.vx += aim.dx * 11.5;
        p.vz += aim.dz * 11.5;
        p.vy = 6.2;
        p.grounded = false;
        this.trauma = Math.min(1, this.trauma + 0.38);
        this.spawnBurst(p.x, p.y + 0.4, p.z, '#ef4444', 18);
        for (const other of this.actors) {
          if (other.team === p.team || !other.alive) continue;
          if (Math.hypot(other.x - p.x, other.z - p.z) < 4.0) {
            this.damageAndKnock(p, other, 22, 9.5);
          }
        }
        break;
      }
      case 'instant_bridge': {
        // Place 5 Wool blocks straight ahead at feet level
        const fdx = -Math.sin(p.yaw);
        const fdz = -Math.cos(p.yaw);
        let placed = 0;
        const by = Math.floor(p.y - 0.5);
        for (let step = 1; step <= 5; step++) {
          const bx = Math.floor(p.x + fdx * step);
          const bz = Math.floor(p.z + fdz * step);
          if (inBounds(bx, by, bz) && !this.voxels.has(voxelKey(bx, by, bz))) {
            this.voxels.set(voxelKey(bx, by, bz), {
              kind: 'wool',
              hp: 24,
              maxHp: 24,
              owner: p.team,
            });
            placed++;
            this.worldMeshDirty = true;
            this.spawnBurst(bx + 0.5, by + 0.8, bz + 0.5, '#f8fafc', 5);
          }
        }
        this.stats.blocksPlaced += placed;
        break;
      }
      case 'arrow_volley': {
        const dmg = computeBowDamage(p);
        for (const off of [-0.14, 0, 0.14]) {
          this.spawnProjectile3D('arrow', p, p.yaw + off, p.pitch, 28, dmg, 1.8);
        }
        this.spawnBurst(p.x, p.y + 1.2, p.z, '#06b6d4', 12);
        break;
      }
      case 'fireball_volley': {
        this.spawnProjectile3D('fireball', p, p.yaw, p.pitch, 19, 28, 2.6);
        break;
      }
      case 'blink_step': {
        for (let dist = 6.0; dist >= 1.5; dist -= 0.75) {
          const tx = p.x + aim.dx * dist;
          const tz = p.z + aim.dz * dist;
          const ty = Math.max(BASE_Y, Math.round(p.y + aim.dy * dist));
          if (
            isPointOverWalkableGround(this.voxels, tx, tz) &&
            !this.collidesVoxelBox(tx, ty, tz, p.radius, p.height)
          ) {
            this.spawnBurst(p.x, p.y + 1, p.z, '#a78bfa', 14);
            p.x = tx;
            p.y = ty;
            p.z = tz;
            p.speedBoostTimer = Math.max(p.speedBoostTimer, 2.0);
            this.spawnBurst(p.x, p.y + 1, p.z, '#a78bfa', 16);
            break;
          }
        }
        break;
      }
      case 'healing_totem': {
        p.hp = Math.min(p.maxHp, p.hp + 32);
        p.shieldHp = Math.min(30, p.shieldHp + 12);
        p.regenTimer = Math.max(p.regenTimer, 5.0);
        this.spawnBurst(p.x, p.y + 1, p.z, '#34d399', 18);
        break;
      }
      case 'shockwave_push': {
        this.spawnBurst(p.x, p.y + 1, p.z, '#38bdf8', 22);
        for (const other of this.actors) {
          if (other.team === p.team || !other.alive) continue;
          if (Math.hypot(other.x - p.x, other.z - p.z) < 4.5) {
            this.damageAndKnock(p, other, 12, 12.0);
          }
        }
        break;
      }
    }
    this.pushHudSnapshot(true);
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
        if (p.kit.passive === 'vampiric_strikes') {
          p.hp = Math.min(p.maxHp, p.hp + 4);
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
    if (arrowIdx === -1 && p.kit.passive !== 'eagle_eye') {
      this.sound.playError();
      this.pushFeed('Out of Arrows! Buy Arrows in Ranged shop.', '#fca5a5');
      return;
    }
    p.attackCooldown = p.kit.passive === 'eagle_eye' ? 0.3 : 0.42;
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

    // 3. Block Placement on targeted voxel face (or edge-assist beneath feet!)
    const blockKind = blockKindFromSlot(slot.kind);
    if (blockKind) {
      const hit = this.raycastVoxels(aim.ox, aim.oy, aim.oz, aim.dx, aim.dy, aim.dz, 4.8);
      if (hit) {
        const px = hit.vx + hit.nx;
        const py = hit.vy + hit.ny;
        const pz = hit.vz + hit.nz;
        // Allow tower-up when jumping above block, disallow embedding inside actor chest/head
        const overlapsBody =
          Math.abs(p.x - (px + 0.5)) < 0.78 &&
          Math.abs(p.z - (pz + 0.5)) < 0.78 &&
          p.y < py + 0.92 &&
          p.y + p.height > py + 0.05;
        if (!overlapsBody && placeVoxelAt(this.voxels, this.teams, px, py, pz, blockKind, p.team)) {
          this.worldMeshDirty = true;
          p.attackSwingTimer = 0.14;
          p.useAnimTimer = 0.2;
          const usedSlot = p.selectedSlot;
          this.consumeHotbarSlot(p, usedSlot);
          this.stats.blocksPlaced += 1;
          this.sound.playBlockPlace(blockKind);
          this.spawnBurst(px + 0.5, py + 0.5, pz + 0.5, '#e2e8f0', 4);
          if (this.onlineNet) {
            this.onlineNet.send({
              type: 'match:place_block',
              x: px,
              y: py,
              z: pz,
              kind: blockKind,
              slot: usedSlot,
            });
          }
        }
      }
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
            if (placeVoxelAt(this.voxels, this.teams, cx + dx, by + h, cz + dz, 'wool', p.team)) {
              count++;
            }
          }
        }
        // Interior ladder column
        if (h < 3) {
          placeVoxelAt(this.voxels, this.teams, cx, by + h, cz, 'ladder', p.team);
        }
      }
      if (count > 0) {
        this.worldMeshDirty = true;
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
        BUILTIN_KITS[5],
        this.teams[p.team].bedFoot,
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
    this.trauma = Math.min(1, this.trauma + 0.55);
    this.hitstopTimer = 0.05;
    const foot = this.teams[victimTeam].bedFoot;
    this.spawnBurst(foot.x + 0.5, foot.y + 0.6, foot.z + 0.5, this.teams[victimTeam].color, 26);

    if (breaker.isPlayer) {
      this.stats.bedsBroken += 1;
    }
    if (breaker.kit.passive === 'shadow_step') {
      breaker.speedBoostTimer = Math.max(breaker.speedBoostTimer, 4.0);
    }

    const victimName = this.teams[victimTeam].name;
    this.pushFeed(
      `BED DESTRUCTION > ${victimName} Bed destroyed by ${breaker.name}!`,
      this.teams[victimTeam].color,
    );
    if (victimTeam === this.localTeam) {
      this.setTitleAlert('BED DESTROYED!', 'You will no longer respawn!', '#ef4444', 3.4);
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
    if (victim.hurtCooldown > 0) return;
    const dealt = applyDamageToActor(victim, damage);
    if (dealt <= 0) return;
    victim.hurtCooldown = 0.35;

    if (victim.isPlayer) {
      this.sound.playHurt();
    } else if (attacker?.isPlayer) {
      this.sound.playHit(isCrit, victim.blocking);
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
    const { finalKill } = handleActorDeath(victim, this.teams, killer);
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
        if (actor.kit.passive === 'ember_ward') finalDmg = Math.round(finalDmg * 0.5);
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
      this.modalCoverOpen;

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
    for (const c of this.clouds) {
      c.x += c.speed * dt;
      if (c.x > 65) c.x = -25;
      c.group.position.set(c.x, c.y, c.z);
    }

    for (const f of this.forgeVisuals) {
      f.phase += dt * 2.2;
      f.crystal.rotation.y += dt * 1.4;
      f.crystal.position.y = (f.crystal.geometry.type === 'BoxGeometry' ? 0.95 : 0.7) + Math.sin(f.phase) * 0.12;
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

    if (this.phase === 'title') {
      this.tourAngle += dt * 0.2;
      const radius = 26;
      this.camera.position.set(
        22.5 + Math.cos(this.tourAngle) * radius,
        18,
        22.5 + Math.sin(this.tourAngle) * radius,
      );
      this.camera.lookAt(22.5, 6.2, 22.5);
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

    // Continuous hold-to-mine while Left Mouse is held
    const player = this.getPlayer();
    if (player && player.alive && this.mouseDownLeft && this.shopMode === 'none') {
      const aim = this.getAimOriginAndDir(player);
      const hit = this.raycastVoxels(aim.ox, aim.oy, aim.oz, aim.dx, aim.dy, aim.dz, 4.6);
      if (hit && !hit.block.protectedMap && hit.block.bedTeam !== player.team) {
        this.mineVoxelStep(player, hit, dt);
        if (player.attackSwingTimer <= 0) player.attackSwingTimer = 0.16;
      } else {
        this.activeMineKey = null;
        this.activeMineProgress = 0;
      }
    }

    this.updateCamera(dt);

    if (performance.now() - this.lastHudPush > 110) {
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
      this.setTitleAlert('ALL BEDS DESTROYED!', 'Final kills active across the arena!', '#ef4444', 3.4);
      this.pushFeed('Bed Destruction Event: All remaining beds shattered!', '#ef4444');
    }
    if (prog.suddenDeath) {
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
      // Third-person over-shoulder with wall pull-in raycast
      const cp = Math.cos(p.pitch);
      const backX = Math.sin(p.yaw) * cp;
      const backY = -Math.sin(p.pitch);
      const backZ = Math.cos(p.yaw) * cp;
      const ax = p.x;
      const ay = p.y + eyeH;
      const az = p.z;
      const hit = this.raycastVoxels(ax, ay, az, backX, backY, backZ, 3.2);
      const dist = hit ? Math.max(0.85, hit.dist - 0.45) : 3.2;
      this.camera.position.set(ax + backX * dist + sx, ay + backY * dist + sy, az + backZ * dist);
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
    const cat = classifyHeldItem(kind);
    const heldKey = `${p.selectedSlot}:${kind ?? 'empty'}:${p.swordTier}:${p.pickTier}:${p.axeTier}`;
    if (this.lastPlayerHeldKey && this.lastPlayerHeldKey !== heldKey) {
      p.equipAnimTimer = 0.22;
    }
    this.lastPlayerHeldKey = heldKey;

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
      cat === 'arrow';

    const hasSharpness = this.teams[p.team].upgrades.sharpness > 0;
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
          ? new THREE.Color(this.teams[p.team].color).getHex()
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
                  : this.assets.mcTex.wool;
    }

    if (this.viewModel.spriteItemMesh.visible) {
      this.viewModel.spriteItemMesh.geometry =
        cat === 'fireball'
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
      if (this.mouseDownRight && p.hotbar[p.selectedSlot]?.kind === 'void_bow') {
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
          (this.keysPressed.has('KeyW') || this.keysPressed.has('Space'));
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
          if (placeVoxelAt(this.voxels, this.teams, msg.x, msg.y, msg.z, msg.kind, msg.owner ?? this.localTeam)) {
            this.worldMeshDirty = true;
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
        if (msg.blocksRemoved.length > 0) this.worldMeshDirty = true;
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
        if (this.teams[actor.team].eliminated) continue;
        actor.respawnTimer -= dt;
        if (actor.respawnTimer <= 0) {
          actor.alive = true;
          actor.hp = actor.maxHp;
          actor.regenTimer = 0;
          actor.outOfCombatTimer = 4.0;
          actor.invulnTimer = 1.5;
          const sp = this.teams[actor.team].spawnTile;
          actor.x = sp.x + 0.5;
          actor.y = sp.y;
          actor.z = sp.z + 0.5;
          actor.vx = 0;
          actor.vy = 0;
          actor.vz = 0;
          actor.grounded = true;
          this.spawnBurst(actor.x, actor.y + 0.9, actor.z, this.teams[actor.team].color, 14);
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
        this.mouseDownRight &&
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

      // Archer passive arrow regen so ranged kit never stalls
      if (actor.kit.passive === 'eagle_eye') {
        actor.arrowRegenTimer += dt;
        if (actor.arrowRegenTimer >= 4.0) {
          actor.arrowRegenTimer = 0;
          const arrows = actor.hotbar.find((s) => s?.kind === 'arrow');
          if (!arrows || arrows.count < 16) {
            addHotbarItem(actor, 'arrow', 1);
          }
        }
      }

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
        (actor.isPlayer ? this.keysPressed.has('KeyW') || this.keysPressed.has('Space') : true);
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
          let amt = d.amount;
          if (actor.kit.passive === 'forge_overclock' && (d.type === 'iron' || d.type === 'gold')) {
            amt = Math.max(amt + 1, Math.ceil(amt * 1.35));
          }
          actor.wallet[d.type] += amt;
          if (actor.isPlayer) this.sound.playPickup(d.type);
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

    // Arrow key camera look fallback (usable anytime without PointerLock)
    const lookSpeed = 2.1 * dt;
    if (this.keysPressed.has('ArrowLeft')) p.yaw += lookSpeed;
    if (this.keysPressed.has('ArrowRight')) p.yaw -= lookSpeed;
    if (this.keysPressed.has('ArrowUp')) p.pitch = THREE.MathUtils.clamp(p.pitch + lookSpeed * 0.7, -1.48, 1.48);
    if (this.keysPressed.has('ArrowDown')) p.pitch = THREE.MathUtils.clamp(p.pitch - lookSpeed * 0.7, -1.48, 1.48);

    const forwardInput = (this.keysPressed.has('KeyW') ? 1 : 0) - (this.keysPressed.has('KeyS') ? 1 : 0);
    const strafeInput = (this.keysPressed.has('KeyD') ? 1 : 0) - (this.keysPressed.has('KeyA') ? 1 : 0);

    p.sneaking = this.keysPressed.has('ShiftLeft') || this.keysPressed.has('ShiftRight');
    p.sprinting =
      !p.sneaking &&
      forwardInput > 0 &&
      (this.sprintToggled || this.keysPressed.has('ControlLeft') || this.keysPressed.has('KeyR'));

    if (forwardInput !== 0 || strafeInput !== 0) {
      const fwdX = -Math.sin(p.yaw);
      const fwdZ = -Math.cos(p.yaw);
      const rightX = Math.cos(p.yaw);
      const rightZ = -Math.sin(p.yaw);

      let mx = fwdX * forwardInput + rightX * strafeInput;
      let mz = fwdZ * forwardInput + rightZ * strafeInput;
      const len = Math.hypot(mx, mz) || 1;
      mx /= len;
      mz /= len;

      let spd = p.sneaking ? 1.85 : p.sprinting ? 5.85 : 4.45;
      if (p.kit.passive === 'eagle_eye') spd *= 1.1;
      if (p.speedBoostTimer > 0) spd *= 1.38;
      if (p.slowTimer > 0) spd *= 0.6;

      const accel = p.grounded ? 16 : 6;
      p.vx += (mx * spd - p.vx) * Math.min(1, dt * accel);
      p.vz += (mz * spd - p.vz) * Math.min(1, dt * accel);
    }
  }

  private updateBotAI(bot: Actor, dt: number): void {
    const team = this.teams[bot.team];
    const policy: BotPolicy = bot.policy ?? 'rusher';

    if (policy === 'golem') {
      const target = this.findNearestEnemy(bot, 9.0);
      const gx = target ? target.x : team.bedFoot.x + 0.5;
      const gz = target ? target.z : team.bedFoot.z + 0.5;
      this.steerBotToward(bot, gx, gz, 3.2, dt, false);
      if (target && Math.hypot(target.x - bot.x, target.z - bot.z) < 2.2) {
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
          if (canPlaceVoxelAt(this.voxels, this.teams, px, py, pz)) {
            placeVoxelAt(this.voxels, this.teams, px, py, pz, 'wool', bot.team);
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
      bot.yaw = Math.atan2(-(nearEnemy.x - bot.x), -(nearEnemy.z - bot.z));
      const fbSlot = bot.hotbar.findIndex((s) => s?.kind === 'fireball');
      if (policy === 'saboteur' && fbSlot !== -1 && dist > 3.5 && dist < 11 && bot.attackCooldown <= 0) {
        bot.attackCooldown = 1.3;
        this.spawnProjectile3D('fireball', bot, bot.yaw, -0.05, 16, 22, 2.0);
        this.consumeHotbarSlot(bot, fbSlot);
      }
      if (dist < 2.6 && Math.abs(nearEnemy.y - bot.y) < 1.8) {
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

    let gx = 22.5;
    let gz = 22.5;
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

    // Check enemy bed or blocking defense at torso level
    const frontBlk = this.voxels.get(voxelKey(ax, by, az));
    if (frontBlk && !frontBlk.protectedMap) {
      if (frontBlk.bedTeam && frontBlk.bedTeam !== bot.team) {
        this.mineVoxelStep(bot, { vx: ax, vy: by, vz: az, nx: 0, ny: 1, nz: 0, dist: 1, block: frontBlk }, dt);
        bot.attackSwingTimer = 0.14;
        return;
      }
      // Step up 1-block wall if open above, otherwise mine it
      if (!this.voxels.has(voxelKey(ax, by + 1, az)) && !this.voxels.has(voxelKey(ax, by + 2, az))) {
        if (bot.grounded) {
          bot.vy = 9.0;
          bot.grounded = false;
        }
      } else {
        this.mineVoxelStep(bot, { vx: ax, vy: by, vz: az, nx: 0, ny: 1, nz: 0, dist: 1, block: frontBlk }, dt);
        bot.attackSwingTimer = 0.14;
        return;
      }
    }

    // Check floor gap ahead -> bridge with wool
    if (!this.voxels.has(voxelKey(ax, by - 1, az)) && !this.voxels.has(voxelKey(ax, by - 2, az))) {
      if (allowBridge) {
        const woolSlot = bot.hotbar.find((s) => s?.kind === 'block_wool');
        if (woolSlot && woolSlot.count > 0 && canPlaceVoxelAt(this.voxels, this.teams, ax, BASE_Y - 1, az)) {
          placeVoxelAt(this.voxels, this.teams, ax, BASE_Y - 1, az, 'wool', bot.team);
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
    let bestD = maxDist;
    for (const other of this.actors) {
      if (other.team === actor.team || !other.alive || other.invisTimer > 0) continue;
      const d = Math.hypot(other.x - actor.x, other.z - actor.z);
      if (d < bestD) {
        bestD = d;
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

      if (pr.kind === 'bridge_egg' && inBounds(gx, gy - 1, gz)) {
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
      if (inBounds(gx, gy, gz) && this.voxels.has(voxelKey(gx, gy, gz)) && pr.kind !== 'bridge_egg') {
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

      const { x: gx, y: gy, z: gz } = parseVoxelKey(key);
      if (
        blk.kind !== 'glass' &&
        blk.kind !== 'ladder' &&
        isVoxelOccluded(this.voxels, gx, gy, gz)
      ) {
        continue;
      }

      _vec3.set(gx + 0.5, gy + 0.5, gz + 0.5);
      _mat4.compose(_vec3, _quat, _scale);
      mesh.setMatrixAt(idx, _mat4);

      if (blk.kind === 'wool' || blk.kind === 'clay') {
        if (blk.owner) {
          _color.set(this.teams[blk.owner].color);
        } else {
          _color.setHex(0xffffff);
        }
        mesh.setColorAt(idx, _color);
      }
      counts.set(blk.kind, idx + 1);
    }

    for (const [kind, mesh] of this.voxelPools) {
      mesh.count = counts.get(kind) ?? 0;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
  }

  private renderScene(dt: number): void {
    if (this.worldMeshDirty) {
      this.syncWorldInstances();
      this.worldMeshDirty = false;
    }

    for (const actor of this.actors) {
      const rig = this.ensureActorRig(actor);
      const hidePlayerInFps = actor.isPlayer && this.cameraMode === 'first_person' && this.phase === 'playing';
      rig.group.visible = actor.alive && !hidePlayerInFps;
      if (!actor.alive || hidePlayerInFps) continue;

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
      if (rig.capePivot.visible) {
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

      if (!actor.isPlayer) {
        rig.hpBarBg.visible = actor.invisTimer <= 0;
        rig.hpBarBg.position.y = actor.y + 2.02 * scaleMult;
        rig.hpBarBg.quaternion.copy(this.camera.quaternion);
        const frac = Math.max(0.02, Math.min(1, actor.hp / actor.maxHp));
        rig.hpBarFill.scale.x = frac;
        rig.hpBarFill.position.x = -(1 - frac) * 0.445;
      }
      rig.shadowDisc.position.y = actor.y + 0.02;
    }

    // Resource Drops
    let dCount = 0;
    for (let i = 0; i < this.drops.length && dCount < MAX_DROPS; i++) {
      const d = this.drops[i];
      _vec3.set(d.x, d.y + 0.15 + Math.sin(d.bobPhase) * 0.1, d.z);
      _euler.set(0, d.bobPhase * 0.5, 0);
      _quat.setFromEuler(_euler);
      const s = d.type === 'diamond' || d.type === 'emerald' ? 1.15 : 0.9;
      _scale.setScalar(s);
      _mat4.compose(_vec3, _quat, _scale);
      this.dropMesh.setMatrixAt(dCount, _mat4);
      _color.setHex(RESOURCE_HEX[d.type]);
      this.dropMesh.setColorAt(dCount, _color);
      dCount++;
    }
    this.dropMesh.count = dCount;
    this.dropMesh.instanceMatrix.needsUpdate = true;
    if (this.dropMesh.instanceColor) this.dropMesh.instanceColor.needsUpdate = true;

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
      mesh.scale.setScalar(pulse);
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
    this.particleMesh.instanceMatrix.needsUpdate = true;
    if (this.particleMesh.instanceColor) this.particleMesh.instanceColor.needsUpdate = true;

    // Target Block Outline & Crack Overlay
    this.blockOutline.visible = false;
    this.crackOverlayMesh.visible = false;
    if (this.phase === 'playing' && this.shopMode === 'none') {
      const p = this.getPlayer();
      if (p && p.alive) {
        const aim = this.getAimOriginAndDir(p);
        const hit = this.raycastVoxels(aim.ox, aim.oy, aim.oz, aim.dx, aim.dy, aim.dz, 4.8);
        if (hit) {
          this.blockOutline.visible = true;
          this.blockOutline.position.set(hit.vx + 0.5, hit.vy + 0.5, hit.vz + 0.5);
          if (this.activeMineKey === voxelKey(hit.vx, hit.vy, hit.vz) && this.activeMineProgress > 0) {
            const stage = Math.min(3, Math.floor((this.activeMineProgress / Math.max(1, this.activeMineMax)) * 4));
            this.crackOverlayMesh.visible = true;
            this.crackOverlayMesh.position.set(hit.vx + 0.5, hit.vy + 0.5, hit.vz + 0.5);
            this.crackOverlayMesh.material = this.assets.crackMaterials[stage];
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
      kitName: p ? p.kit.name : this.selectedKit.name,
      kitCooldown: p ? Number(p.kitCooldown.toFixed(1)) : 0,
      kitMaxCooldown: p ? p.kitMaxCooldown : 10,
      rageStacks: p ? p.rageStacks : 0,
      nearShop: this.isNearShop(),
      shopMode: this.shopMode,
      teams: (['red', 'blue', 'green', 'yellow'] as TeamId[]).map((id) => ({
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
      minimapActors: this.actors
        .filter((a) => a.alive)
        .map((a) => ({
          tx: a.x,
          tz: a.z,
          color: this.teams[a.team].color,
          isPlayer: a.isPlayer,
          invis: a.invisTimer > 0,
        })),
      stats: { ...this.stats },
      titleAlert: this.titleAlert ? { ...this.titleAlert } : null,
      killFeed: [...this.killFeed],
    };
  }

  private pushHudSnapshot(force: boolean): void {
    const now = performance.now();
    if (!force && now - this.lastHudPush < 110) return;
    this.lastHudPush = now;
    this.onHudUpdate(this.getHudSnapshot());
  }
}
