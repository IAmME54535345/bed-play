export type TeamId = 'red' | 'blue' | 'green' | 'yellow' | 'purple';

export type GameMode = 'solo' | '1v1' | '2v2' | '3v3' | '4v4';

export type MapThemeId =
  | 'skyforge'
  | 'frostspire'
  | 'sunstone'
  | 'void_citadel'
  | 'obsidian_caldera';

export type ResourceType = 'iron' | 'gold' | 'diamond' | 'emerald';

export type GamePhase = 'title' | 'lobby' | 'playing' | 'paused' | 'gameover';

export type LobbyInteractKind =
  | { kind: 'mode'; mode: GameMode }
  | { kind: 'kits' }
  | { kind: 'map_cycle' }
  | { kind: 'online' }
  | { kind: 'avatar' }
  | { kind: 'rank' }
  | { kind: 'admin' }
  | { kind: 'portal' };

export interface LobbyStationSpec {
  id: string;
  x: number;
  y: number;
  z: number;
  title: string;
  subtitle: string;
  accentHex: string;
  action: LobbyInteractKind;
  npcRole: 'shop' | 'upgrades' | 'portal';
}

export type CameraMode = 'first_person' | 'third_person_back' | 'third_person_front';

export type ArmorTier = 'leather' | 'chain' | 'iron' | 'diamond';

export type SwordTier = 'wood' | 'stone' | 'iron' | 'diamond';

export type ToolTier = 'none' | 'wood' | 'stone' | 'iron' | 'diamond';

export type BlockKind =
  | 'bedrock'
  | 'grass'
  | 'stone'
  | 'stone_bricks'
  | 'oak_log'
  | 'quartz'
  | 'lantern'
  | 'wood'
  | 'wool'
  | 'clay'
  | 'endstone'
  | 'glass'
  | 'obsidian'
  | 'ladder'
  | 'diamond_block'
  | 'emerald_block'
  | 'diamond_ore'
  | 'emerald_ore'
  | 'iron_ore'
  | 'gold_ore'
  | 'forge_block'
  | 'snow_block'
  | 'packed_ice'
  | 'ice_bricks'
  | 'sandstone'
  | 'red_sandstone'
  | 'gold_block'
  | 'purpur_block'
  | 'nether_bricks'
  | 'magma_block';

export type KitPassiveId =
  | 'rage_blade'
  | 'bulk_builder'
  | 'eagle_eye'
  | 'ember_ward'
  | 'shadow_step'
  | 'forge_overclock'
  | 'vampiric_strikes';

export type KitActiveId =
  | 'leap_slam'
  | 'instant_bridge'
  | 'arrow_volley'
  | 'fireball_volley'
  | 'blink_step'
  | 'healing_totem'
  | 'shockwave_push';

export type StarterId =
  | 'iron_blade'
  | 'builder_pack'
  | 'archer_pack'
  | 'pyro_pack'
  | 'pearl_pack'
  | 'chain_pack';

export type KitIconKey = 'sword' | 'bricks' | 'bow' | 'flame' | 'ghost' | 'wrench' | 'crown';

export interface KitConfig {
  id: string;
  name: string;
  tagline: string;
  accentColor: string;
  iconKey: KitIconKey;
  passive: KitPassiveId;
  active: KitActiveId;
  starter: StarterId;
  price?: number;
  isCustom?: boolean;
}

export interface CoinRewardBreakdown {
  killsCoins: number;
  finalKillsCoins: number;
  bedsCoins: number;
  participationCoins: number;
  victoryCoins: number;
  total: number;
}

export type ShopCategory =
  | 'quick_buy'
  | 'blocks'
  | 'melee'
  | 'armor'
  | 'tools'
  | 'ranged'
  | 'potions'
  | 'utility';

export type ItemSlotKind =
  | 'sword'
  | 'knockback_stick'
  | 'void_bow'
  | 'arrow'
  | 'pickaxe'
  | 'axe'
  | 'shears'
  | 'block_wool'
  | 'block_clay'
  | 'block_wood'
  | 'block_endstone'
  | 'block_glass'
  | 'block_obsidian'
  | 'block_ladder'
  | 'block_stone_bricks'
  | 'block_oak_log'
  | 'block_quartz'
  | 'block_gold'
  | 'block_lantern'
  | 'fireball'
  | 'tnt'
  | 'golden_apple'
  | 'potion_speed'
  | 'potion_jump'
  | 'potion_invis'
  | 'magic_milk'
  | 'bridge_egg'
  | 'ender_pearl'
  | 'popup_tower'
  | 'golem_egg'
  | 'ore_iron'
  | 'ore_gold'
  | 'ore_diamond'
  | 'ore_emerald';

export interface HotbarSlot {
  kind: ItemSlotKind;
  label: string;
  count: number;
  tier?: string;
}

export interface ShopItem {
  id: string;
  name: string;
  description: string;
  category: Exclude<ShopCategory, 'quick_buy'>;
  quickBuy?: boolean;
  costResource: ResourceType;
  costAmount: number;
  grantKind:
    | 'armor'
    | 'sword'
    | 'pickaxe_upgrade'
    | 'axe_upgrade'
    | 'shears'
    | 'hotbar_item';
  armorTier?: ArmorTier;
  swordTier?: SwordTier;
  slotKind?: ItemSlotKind;
  quantity?: number;
  bowPower?: number;
}

export type TeamUpgradeId =
  | 'sharpness'
  | 'protection'
  | 'haste'
  | 'forge'
  | 'heal_pool'
  | 'dragon_buff';

export type TrapId = 'its_a_trap' | 'counter_offensive' | 'miner_fatigue';

export interface TeamUpgradeDef {
  id: TeamUpgradeId;
  name: string;
  description: string;
  maxTier: number;
  costs: number[];
}

export interface TrapDef {
  id: TrapId;
  name: string;
  description: string;
}

export interface Wallet {
  iron: number;
  gold: number;
  diamond: number;
  emerald: number;
}

export interface TeamUpgradesState {
  sharpness: number;
  protection: number;
  forge: number;
  haste: number;
  heal_pool: number;
  dragon_buff: number;
}

export interface TeamState {
  id: TeamId;
  name: string;
  shortTag: string;
  color: string;
  darkColor: string;
  bedAlive: boolean;
  bedFoot: { x: number; y: number; z: number };
  bedHead: { x: number; y: number; z: number };
  spawnTile: { x: number; y: number; z: number };
  shopNpcTile: { x: number; y: number; z: number };
  upgradeNpcTile: { x: number; y: number; z: number };
  forgeTile: { x: number; y: number; z: number };
  eliminated: boolean;
  upgrades: TeamUpgradesState;
  traps: TrapId[];
  trapCooldown: number;
}

export interface VoxelBlock {
  kind: BlockKind;
  hp: number;
  maxHp: number;
  owner?: TeamId;
  protectedMap?: boolean; // Indestructible base architecture/island rock
  bedTeam?: TeamId;
  bedPart?: 'foot' | 'head';
}

export interface GeneratorNode {
  id: string;
  x: number;
  y: number;
  z: number;
  type: ResourceType;
  team?: TeamId;
  timer: number;
  interval: number;
}

export interface ResourceDrop {
  id: number;
  x: number;
  y: number;
  z: number;
  type: ResourceType;
  amount: number;
  bobPhase: number;
}

export type BotPolicy = 'rusher' | 'juggernaut' | 'saboteur' | 'golem';

export interface Actor {
  id: string;
  name: string;
  team: TeamId;
  isPlayer: boolean;
  policy?: BotPolicy;
  // 3D voxel coordinates (1 block = 1.0 unit; y is vertical!)
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  grounded: boolean;
  yaw: number; // Radians around Y axis; 0 looks toward -Z
  pitch: number; // Radians; + looks up, - looks down
  sprinting: boolean;
  sneaking: boolean;
  blocking: boolean;
  radius: number;
  height: number;
  hp: number;
  maxHp: number;
  shieldHp: number;
  alive: boolean;
  respawnTimer: number;
  invulnTimer: number;
  hitFlashTimer: number;
  hurtCooldown: number;
  attackCooldown: number;
  attackSwingTimer: number;
  useAnimTimer?: number;
  consumeAnimTimer?: number;
  bowDrawProgress?: number;
  bowReleaseTimer?: number;
  equipAnimTimer?: number;
  walkPhase: number;
  scaleX: number;
  scaleY: number;
  armorTier: ArmorTier;
  swordTier: SwordTier;
  pickTier: ToolTier;
  axeTier: ToolTier;
  hasShears: boolean;
  bowPower: number;
  kit: KitConfig;
  kitCooldown: number;
  kitMaxCooldown: number;
  rageStacks: number;
  speedBoostTimer: number;
  jumpBoostTimer: number;
  invisTimer: number;
  miningFatigueTimer: number;
  magicMilkTimer: number;
  slowTimer: number;
  arrowRegenTimer: number;
  regenTimer: number;
  outOfCombatTimer: number;
  wallet: Wallet;
  hotbar: (HotbarSlot | null)[];
  selectedSlot: number;
  // AI fields
  aiState?: 'gather' | 'defend' | 'bridge' | 'raid_bed' | 'fight';
  aiTimer?: number;
  miningProgress?: number;
  miningTargetKey?: string;
}

export interface Projectile {
  id: number;
  kind: 'fireball' | 'arrow' | 'pearl' | 'bridge_egg';
  ownerId: string;
  team: TeamId;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  damage: number;
  lastTileKey?: string;
}

export interface TntEntity {
  id: number;
  team: TeamId;
  ownerId: string;
  x: number;
  y: number;
  z: number;
  vy: number;
  fuse: number;
  maxFuse: number;
}

export interface KillFeedEntry {
  id: number;
  text: string;
  color: string;
  time: number;
}

export interface HudSnapshot {
  phase: GamePhase;
  cameraMode: CameraMode;
  pointerLocked: boolean;
  localTeam: TeamId;
  onlineRoomCode?: string;
  pingMs?: number;
  outcome: 'victory' | 'defeat' | null;
  matchTime: number;
  nextEventName: string;
  nextEventIn: number;
  diamondTier: number;
  emeraldTier: number;
  hp: number;
  maxHp: number;
  shieldHp: number;
  alive: boolean;
  respawnTimer: number;
  sprinting: boolean;
  sneaking: boolean;
  blocking: boolean;
  miningRatio: number;
  hitConfirm: boolean;
  speedBoostTimer: number;
  jumpBoostTimer: number;
  invisTimer: number;
  miningFatigueTimer: number;
  magicMilkTimer: number;
  regenTimer: number;
  passiveRegenActive: boolean;
  wallet: Wallet;
  armorTier: ArmorTier;
  swordTier: SwordTier;
  pickTier: ToolTier;
  axeTier: ToolTier;
  hasShears: boolean;
  hotbar: (HotbarSlot | null)[];
  selectedSlot: number;
  kitName: string;
  kitCooldown: number;
  kitMaxCooldown: number;
  rageStacks: number;
  nearShop: boolean;
  shopMode: 'none' | 'items' | 'upgrades' | 'inventory' | 'settings';
  teams: Array<{
    id: TeamId;
    name: string;
    shortTag: string;
    color: string;
    bedAlive: boolean;
    eliminated: boolean;
    alivePlayers: number;
    bedTile: { x: number; z: number };
    upgrades: TeamUpgradesState;
    traps: TrapId[];
  }>;
  mode: GameMode;
  mapTheme: MapThemeId;
  mapName: string;
  mapWidth: number;
  mapDepth: number;
  baseRects: Array<{ id: TeamId; x: number; z: number; w: number; d: number }>;
  midRect: { x: number; z: number; w: number; d: number };
  diamondCenters: Array<{ x: number; z: number; size: number }>;
  stats: {
    kills: number;
    finalKills: number;
    bedsBroken: number;
    blocksPlaced: number;
    deaths: number;
  };
  titleAlert: { title: string; subtitle: string; color: string; id: number } | null;
  killFeed: KillFeedEntry[];
  lobbyTarget?: {
    kind: LobbyInteractKind['kind'];
    mode?: GameMode;
    label: string;
    hint: string;
    accentHex: string;
  } | null;
  privilegeRole?: 'owner' | 'admin' | 'builder' | 'player';
  castleEditsCount?: number;
  lobbyFlyMode?: boolean;
  godMode?: boolean;
  frozenBots?: boolean;
  roster?: Array<{
    id: string;
    name: string;
    team: TeamId;
    isPlayer: boolean;
    alive: boolean;
    hp: number;
    maxHp: number;
    isBot: boolean;
  }>;
}
