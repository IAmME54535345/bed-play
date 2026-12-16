import type { BlockKind, HotbarSlot, ItemSlotKind, TeamId } from './types';

export type PrivilegeRole = 'owner' | 'admin' | 'builder' | 'player';

export const OWNER_EMAIL = 'alhareth.sultan@ayatampa.com';

export function isOwnerEmail(email: string | null | undefined): boolean {
  return String(email ?? '').trim().toLowerCase() === OWNER_EMAIL;
}

export interface RoleMetadata {
  id: PrivilegeRole;
  label: string;
  shortTag: string;
  badgeColor: string;
  description: string;
  canBuildLobby: boolean;
  canAdminBan: boolean;
  canManageServer: boolean;
}

export const PRIVILEGE_ROLE_ORDER: PrivilegeRole[] = [
  'owner',
  'admin',
  'builder',
  'player',
];

export const PRIVILEGE_ROLES: Record<PrivilegeRole, RoleMetadata> = {
  owner: {
    id: 'owner',
    label: 'Owner',
    shortTag: 'OWNER',
    badgeColor: '#f59e0b',
    description: 'Full castle building (auto-saved), ban & moderation powers, and server overrides.',
    canBuildLobby: true,
    canAdminBan: true,
    canManageServer: true,
  },
  admin: {
    id: 'admin',
    label: 'Admin',
    shortTag: 'ADMIN',
    badgeColor: '#ef4444',
    description: 'Player moderation: ban, unban, kick, slay, heal, freeze bots, and announcements.',
    canBuildLobby: false,
    canAdminBan: true,
    canManageServer: false,
  },
  builder: {
    id: 'builder',
    label: 'Builder',
    shortTag: 'BUILDER',
    badgeColor: '#34d399',
    description: 'Creative castle building & demolition inside the lobby with automatic saving.',
    canBuildLobby: true,
    canAdminBan: false,
    canManageServer: false,
  },
  player: {
    id: 'player',
    label: 'Player',
    shortTag: 'PLAYER',
    badgeColor: '#38bdf8',
    description: 'Standard adventurer view without staff moderation or lobby block editing.',
    canBuildLobby: false,
    canAdminBan: false,
    canManageServer: false,
  },
};

export const ROLE_STORAGE_KEY = 'skyforge_privilege_role_v1';
export const CASTLE_BUILD_STORAGE_KEY = 'skyforge_castle_build_v1';
export const BANNED_PLAYERS_STORAGE_KEY = 'skyforge_banned_players_v1';
export const OWNER_RANKED_OVERRIDE_KEY = 'skyforge_owner_ranked_override_v1';

export type CastleVoxelEdit = { kind: BlockKind; owner?: TeamId } | null;
export type CastleBuildEdits = Record<string, CastleVoxelEdit>;

export interface BannedPlayerRecord {
  name: string;
  email?: string | null;
  reason: string;
  bannedAt: number;
  bannedBy: string;
}

export interface BuilderPaletteSlotDef {
  slotKind: ItemSlotKind;
  blockKind: BlockKind;
  label: string;
  accentHex: string;
}

export const CASTLE_BUILDER_SLOTS: BuilderPaletteSlotDef[] = [
  { slotKind: 'block_stone_bricks', blockKind: 'stone_bricks', label: 'Stone Bricks', accentHex: '#94a3b8' },
  { slotKind: 'block_oak_log', blockKind: 'oak_log', label: 'Oak Timber', accentHex: '#92400e' },
  { slotKind: 'block_wood', blockKind: 'wood', label: 'Oak Planks', accentHex: '#d97706' },
  { slotKind: 'block_quartz', blockKind: 'quartz', label: 'Royal Quartz', accentHex: '#f8fafc' },
  { slotKind: 'block_glass', blockKind: 'glass', label: 'Stained Glass', accentHex: '#7dd3fc' },
  { slotKind: 'block_wool', blockKind: 'wool', label: 'Royal Wool', accentHex: '#ef4444' },
  { slotKind: 'block_obsidian', blockKind: 'obsidian', label: 'Obsidian', accentHex: '#312e81' },
  { slotKind: 'block_gold', blockKind: 'gold_block', label: 'Gold Block', accentHex: '#facc15' },
  { slotKind: 'block_lantern', blockKind: 'lantern', label: 'Lantern', accentHex: '#fb923c' },
];

export function createCastleBuilderHotbar(): (HotbarSlot | null)[] {
  return CASTLE_BUILDER_SLOTS.map((def) => ({
    kind: def.slotKind,
    label: def.label,
    count: 64,
  }));
}

export function canRoleBuildLobby(role: PrivilegeRole): boolean {
  return PRIVILEGE_ROLES[role]?.canBuildLobby ?? false;
}

export function canRoleAdminBan(role: PrivilegeRole): boolean {
  return PRIVILEGE_ROLES[role]?.canAdminBan ?? false;
}

export function canRoleManageServer(role: PrivilegeRole): boolean {
  return PRIVILEGE_ROLES[role]?.canManageServer ?? false;
}

export function sanitizePrivilegeRole(raw: unknown): PrivilegeRole {
  if (raw === 'owner' || raw === 'admin' || raw === 'builder' || raw === 'player') {
    return raw;
  }
  return 'player';
}

export function loadPrivilegeRole(): PrivilegeRole {
  try {
    const raw = window.localStorage.getItem(ROLE_STORAGE_KEY);
    if (!raw) return 'player';
    return sanitizePrivilegeRole(raw);
  } catch {
    return 'player';
  }
}

export function savePrivilegeRole(role: PrivilegeRole): PrivilegeRole {
  const clean = sanitizePrivilegeRole(role);
  try {
    window.localStorage.setItem(ROLE_STORAGE_KEY, clean);
  } catch {
    // Ignore storage quota errors
  }
  return clean;
}

const VALID_BLOCK_KINDS = new Set<BlockKind>([
  'bedrock',
  'grass',
  'stone',
  'stone_bricks',
  'oak_log',
  'quartz',
  'lantern',
  'wood',
  'wool',
  'clay',
  'endstone',
  'glass',
  'obsidian',
  'ladder',
  'diamond_block',
  'emerald_block',
  'diamond_ore',
  'emerald_ore',
  'iron_ore',
  'gold_ore',
  'forge_block',
  'snow_block',
  'packed_ice',
  'ice_bricks',
  'sandstone',
  'red_sandstone',
  'gold_block',
  'purpur_block',
  'nether_bricks',
  'magma_block',
]);

export function sanitizeCastleBuildEdits(raw: unknown): CastleBuildEdits {
  if (!raw || typeof raw !== 'object') return {};
  const out: CastleBuildEdits = {};
  for (const [key, val] of Object.entries(raw as Record<string, unknown>)) {
    if (!/^\d+,\d+,\d+$/.test(key)) continue;
    if (val === null) {
      out[key] = null;
      continue;
    }
    if (typeof val === 'object' && val !== null) {
      const rec = val as { kind?: unknown; owner?: unknown };
      if (typeof rec.kind === 'string' && VALID_BLOCK_KINDS.has(rec.kind as BlockKind)) {
        const owner =
          rec.owner === 'red' ||
          rec.owner === 'blue' ||
          rec.owner === 'green' ||
          rec.owner === 'yellow' ||
          rec.owner === 'purple'
            ? rec.owner
            : undefined;
        out[key] = owner ? { kind: rec.kind as BlockKind, owner } : { kind: rec.kind as BlockKind };
      }
    }
  }
  return out;
}

export function loadCastleBuildEdits(): CastleBuildEdits {
  try {
    const raw = window.localStorage.getItem(CASTLE_BUILD_STORAGE_KEY);
    if (!raw) return {};
    return sanitizeCastleBuildEdits(JSON.parse(raw));
  } catch {
    return {};
  }
}

export function saveCastleBuildEdits(edits: CastleBuildEdits): CastleBuildEdits {
  const clean = sanitizeCastleBuildEdits(edits);
  try {
    window.localStorage.setItem(CASTLE_BUILD_STORAGE_KEY, JSON.stringify(clean));
  } catch {
    // Ignore storage quota errors
  }
  return clean;
}

export function clearCastleBuildEdits(): CastleBuildEdits {
  try {
    window.localStorage.removeItem(CASTLE_BUILD_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
  return {};
}

export function normalizeBanName(name: string): string {
  return String(name || '').trim().slice(0, 24);
}

export function isPlayerBanned(
  name: string,
  email: string | null | undefined,
  bans: ReadonlyArray<BannedPlayerRecord>,
): boolean {
  if (isOwnerEmail(email)) return false;
  const targetName = normalizeBanName(name).toLowerCase();
  const targetEmail = String(email ?? '').trim().toLowerCase();
  return bans.some((b) => {
    if (targetEmail && b.email && b.email.trim().toLowerCase() === targetEmail) {
      return true;
    }
    return Boolean(targetName && b.name.trim().toLowerCase() === targetName);
  });
}

export function isPlayerNameBanned(name: string, bans: ReadonlyArray<BannedPlayerRecord>): boolean {
  const target = normalizeBanName(name).toLowerCase();
  if (!target) return false;
  return bans.some((b) => b.name.trim().toLowerCase() === target);
}

export function banPlayerInList(
  bans: ReadonlyArray<BannedPlayerRecord>,
  name: string,
  reason = 'Banned by Castle Staff',
  bannedBy = 'Owner',
  now = Date.now(),
  email?: string | null,
): BannedPlayerRecord[] {
  const cleanName = normalizeBanName(name);
  const cleanEmail = email ? String(email).trim().toLowerCase() : null;
  if (!cleanName || isOwnerEmail(cleanEmail)) return [...bans];
  const lower = cleanName.toLowerCase();
  const filtered = bans.filter(
    (b) =>
      b.name.trim().toLowerCase() !== lower &&
      !(cleanEmail && b.email && b.email.trim().toLowerCase() === cleanEmail),
  );
  const cleanReason = String(reason || 'Banned by Castle Staff').trim().slice(0, 80) || 'Banned by Castle Staff';
  return [
    {
      name: cleanName,
      email: cleanEmail,
      reason: cleanReason,
      bannedAt: now,
      bannedBy: normalizeBanName(bannedBy) || 'Owner',
    },
    ...filtered,
  ];
}

export function unbanPlayerInList(
  bans: ReadonlyArray<BannedPlayerRecord>,
  name: string,
): BannedPlayerRecord[] {
  const lower = normalizeBanName(name).toLowerCase();
  return bans.filter((b) => b.name.trim().toLowerCase() !== lower);
}

export function loadBannedPlayers(): BannedPlayerRecord[] {
  try {
    const raw = window.localStorage.getItem(BANNED_PLAYERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const out: BannedPlayerRecord[] = [];
    for (const item of parsed) {
      if (!item || typeof item !== 'object') continue;
      const rec = item as Partial<BannedPlayerRecord>;
      const name = normalizeBanName(String(rec.name ?? ''));
      if (!name) continue;
      out.push({
        name,
        email: typeof rec.email === 'string' && rec.email.trim() ? rec.email.trim().toLowerCase() : null,
        reason: String(rec.reason || 'Banned by Castle Staff').slice(0, 80),
        bannedAt: typeof rec.bannedAt === 'number' ? rec.bannedAt : Date.now(),
        bannedBy: normalizeBanName(String(rec.bannedBy || 'Owner')) || 'Owner',
      });
    }
    return out;
  } catch {
    return [];
  }
}

export function saveBannedPlayers(bans: ReadonlyArray<BannedPlayerRecord>): BannedPlayerRecord[] {
  const out = bans.filter((b) => normalizeBanName(b.name).length > 0);
  try {
    window.localStorage.setItem(BANNED_PLAYERS_STORAGE_KEY, JSON.stringify(out));
  } catch {
    // Ignore storage errors
  }
  return out;
}

export function loadOwnerRankedOverride(): boolean {
  try {
    return window.localStorage.getItem(OWNER_RANKED_OVERRIDE_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveOwnerRankedOverride(enabled: boolean): boolean {
  try {
    window.localStorage.setItem(OWNER_RANKED_OVERRIDE_KEY, enabled ? '1' : '0');
  } catch {
    // Ignore storage errors
  }
  return enabled;
}
