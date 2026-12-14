import type { AvatarConfig } from './avatar';
import type {
  ArmorTier,
  BlockKind,
  GameMode,
  HotbarSlot,
  KitConfig,
  MapThemeId,
  Projectile,
  ResourceDrop,
  SwordTier,
  TeamId,
  TeamUpgradesState,
  TntEntity,
  ToolTier,
  TrapId,
  Wallet,
} from './types';

export type RoomVisibility = 'private' | 'public';

export interface RoomMemberInfo {
  id: string;
  name: string;
  team: TeamId;
  kitName: string;
  avatar: AvatarConfig;
  isHost: boolean;
}

export interface RoomChatMessage {
  id: number;
  senderId: string;
  senderName: string;
  team?: TeamId;
  text: string;
  at: number;
}

export interface RoomSummary {
  code: string;
  hostName: string;
  mode: GameMode;
  mapTheme?: MapThemeId;
  playerCount: number;
  maxPlayers: number;
  visibility: RoomVisibility;
  inMatch: boolean;
  fillWithBots: boolean;
}

export interface RoomStatePayload {
  code: string;
  mode: GameMode;
  mapTheme?: MapThemeId;
  visibility: RoomVisibility;
  hostId: string;
  selfId: string;
  fillWithBots: boolean;
  inMatch: boolean;
  members: RoomMemberInfo[];
  chat: RoomChatMessage[];
}

export interface NetActorState {
  id: string;
  name: string;
  team: TeamId;
  isBot: boolean;
  policy?: 'rusher' | 'juggernaut' | 'saboteur' | 'golem';
  avatar?: AvatarConfig;
  kit: KitConfig;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  yaw: number;
  pitch: number;
  sprinting: boolean;
  sneaking: boolean;
  blocking: boolean;
  alive: boolean;
  hp: number;
  maxHp: number;
  shieldHp: number;
  respawnTimer: number;
  invulnTimer: number;
  hitFlashTimer: number;
  attackSwingTimer: number;
  useAnimTimer: number;
  consumeAnimTimer: number;
  bowDrawProgress: number;
  armorTier: ArmorTier;
  swordTier: SwordTier;
  pickTier: ToolTier;
  axeTier: ToolTier;
  hasShears: boolean;
  selectedSlot: number;
  heldKind?: string;
  speedBoostTimer: number;
  jumpBoostTimer: number;
  invisTimer: number;
  miningFatigueTimer: number;
  magicMilkTimer: number;
  slowTimer: number;
  regenTimer: number;
  kitCooldown: number;
  kitMaxCooldown: number;
  rageStacks: number;
}

export interface NetTeamSummary {
  id: TeamId;
  bedAlive: boolean;
  eliminated: boolean;
  upgrades: TeamUpgradesState;
  traps: TrapId[];
}

export interface MatchStartedPayload {
  roomCode: string;
  mode: GameMode;
  mapTheme?: MapThemeId;
  selfId: string;
  localTeam: TeamId;
  actors: NetActorState[];
  teams: NetTeamSummary[];
  selfWallet: Wallet;
  selfHotbar: (HotbarSlot | null)[];
  selfSelectedSlot: number;
}

export interface WorldStatePayload {
  matchTime: number;
  actors: NetActorState[];
  teams: NetTeamSummary[];
  drops: Array<{
    id: number;
    x: number;
    y: number;
    z: number;
    type: ResourceDrop['type'];
    amount: number;
  }>;
  projectiles: Array<{
    id: number;
    kind: Projectile['kind'];
    ownerId: string;
    team: TeamId;
    x: number;
    y: number;
    z: number;
    vx: number;
    vy: number;
    vz: number;
  }>;
  tnts: Array<{
    id: number;
    team: TeamId;
    ownerId: string;
    x: number;
    y: number;
    z: number;
    fuse: number;
    maxFuse: number;
  }>;
}

export interface SelfPrivateSyncPayload {
  wallet: Wallet;
  hotbar: (HotbarSlot | null)[];
  selectedSlot: number;
  armorTier: ArmorTier;
  swordTier: SwordTier;
  pickTier: ToolTier;
  axeTier: ToolTier;
  hasShears: boolean;
  hp: number;
  maxHp: number;
  shieldHp: number;
  kitCooldown: number;
  rageStacks: number;
  stats: {
    kills: number;
    finalKills: number;
    bedsBroken: number;
    blocksPlaced: number;
    deaths: number;
  };
}

export interface PlayerPoseInput {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  yaw: number;
  pitch: number;
  sprinting: boolean;
  sneaking: boolean;
  blocking: boolean;
  selectedSlot: number;
  bowDrawProgress: number;
  swinging: boolean;
}

export type ClientToServerMsg =
  | { type: 'ping'; t: number }
  | { type: 'rooms:list' }
  | {
      type: 'room:create';
      name: string;
      mode: GameMode;
      mapTheme?: MapThemeId;
      visibility: RoomVisibility;
      fillWithBots: boolean;
      kit: KitConfig;
      avatar: AvatarConfig;
    }
  | {
      type: 'room:join';
      code: string;
      name: string;
      kit: KitConfig;
      avatar: AvatarConfig;
    }
  | {
      type: 'room:quick_match';
      name: string;
      mode: GameMode;
      mapTheme?: MapThemeId;
      kit: KitConfig;
      avatar: AvatarConfig;
    }
  | { type: 'room:leave' }
  | { type: 'room:set_team'; team: TeamId }
  | { type: 'room:set_mode'; mode: GameMode; mapTheme?: MapThemeId }
  | { type: 'room:set_map'; mapTheme: MapThemeId }
  | { type: 'room:set_fill_bots'; fillWithBots: boolean }
  | { type: 'room:set_profile'; name: string; kit: KitConfig; avatar: AvatarConfig }
  | { type: 'room:chat'; text: string }
  | { type: 'room:start' }
  | { type: 'match:pose'; pose: PlayerPoseInput }
  | { type: 'match:place_block'; x: number; y: number; z: number; kind: BlockKind; slot: number }
  | { type: 'match:place_popup_tower'; cx: number; by: number; cz: number; fdx: number; fdz: number; slot: number }
  | { type: 'match:mine_break'; x: number; y: number; z: number }
  | { type: 'match:melee'; targetId: string; isCrit: boolean; usingKb: boolean }
  | {
      type: 'match:fire_proj';
      kind: 'fireball' | 'arrow' | 'pearl' | 'bridge_egg';
      yaw: number;
      pitch: number;
      charge: number;
      slot: number;
    }
  | { type: 'match:place_tnt'; x: number; y: number; z: number; slot: number }
  | { type: 'match:spawn_golem'; x: number; y: number; z: number; slot: number }
  | { type: 'match:consume'; slot: number }
  | { type: 'match:swap_slot'; from: number; to: number }
  | { type: 'match:kit_active'; yaw: number; pitch: number }
  | { type: 'match:shop_buy'; itemId: string }
  | { type: 'match:upgrade_buy'; upgradeId: string }
  | { type: 'match:trap_buy'; trapId: TrapId };

export type ServerToClientMsg =
  | { type: 'pong'; t: number }
  | { type: 'error'; message: string }
  | { type: 'rooms:listed'; rooms: RoomSummary[] }
  | { type: 'room:state'; room: RoomStatePayload }
  | { type: 'room:chat_msg'; msg: RoomChatMessage }
  | { type: 'match:started'; init: MatchStartedPayload }
  | { type: 'match:state'; state: WorldStatePayload }
  | { type: 'match:self'; self: SelfPrivateSyncPayload }
  | { type: 'match:block_placed'; x: number; y: number; z: number; kind: BlockKind; owner?: TeamId }
  | { type: 'match:block_broken'; x: number; y: number; z: number; kind: BlockKind }
  | { type: 'match:bed_broken'; victimTeam: TeamId; breakerId: string; breakerName: string }
  | {
      type: 'match:damaged';
      targetId: string;
      attackerId?: string;
      damage: number;
      knockVx: number;
      knockVy: number;
      knockVz: number;
      isCrit: boolean;
    }
  | {
      type: 'match:killed';
      victimId: string;
      victimName: string;
      victimTeam: TeamId;
      killerId?: string;
      killerName?: string;
      cause: string;
      finalKill: boolean;
    }
  | { type: 'match:teleport'; targetId: string; x: number; y: number; z: number }
  | { type: 'match:explode'; x: number; y: number; z: number; radius: number; breakEndstone: boolean; blocksRemoved: string[] }
  | { type: 'match:alert'; title: string; subtitle: string; color: string; duration: number }
  | { type: 'match:feed'; text: string; color: string }
  | { type: 'match:sound'; sound: 'pickup' | 'trap' | 'tier' | 'arrow_hit' | 'pearl' | 'consume' | 'ability'; extra?: string }
  | { type: 'match:over'; winnerTeam: TeamId | null; winnerName: string };

const ROOM_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateRoomCode(rand: () => number = Math.random): string {
  let code = '';
  for (let i = 0; i < 5; i++) {
    code += ROOM_ALPHABET[Math.floor(rand() * ROOM_ALPHABET.length)];
  }
  return code;
}

export function normalizeRoomCode(raw: string): string {
  return String(raw || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 6);
}

export function sanitizePlayerName(raw: string): string {
  const cleaned = String(raw || '')
    .replace(/[\r\n\t<>]/g, '')
    .trim()
    .slice(0, 16);
  return cleaned || 'Player';
}

export function sanitizeChatText(raw: string): string {
  return String(raw || '')
    .replace(/[\r\n\t]/g, ' ')
    .trim()
    .slice(0, 120);
}

export interface OnlineTransport {
  send(msg: ClientToServerMsg): void;
  getPingMs(): number;
}
