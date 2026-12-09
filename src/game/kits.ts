import type {
  CoinRewardBreakdown,
  KitActiveId,
  KitConfig,
  KitIconKey,
  KitPassiveId,
  StarterId,
} from './types';

export interface PassiveDef {
  id: KitPassiveId;
  name: string;
  description: string;
}

export interface ActiveDef {
  id: KitActiveId;
  name: string;
  description: string;
  cooldown: number;
}

export interface StarterDef {
  id: StarterId;
  name: string;
  description: string;
}

export const KIT_PASSIVES: Record<KitPassiveId, PassiveDef> = {
  rage_blade: {
    id: 'rage_blade',
    name: 'Rage Blade',
    description: '+6% melee damage per takedown (stacks up to 5x).',
  },
  bulk_builder: {
    id: 'bulk_builder',
    name: 'Master Mason',
    description: 'Start with extra Wool and gain +25% bonus blocks on every purchase.',
  },
  eagle_eye: {
    id: 'eagle_eye',
    name: 'Eagle Eye',
    description: '+30% bow projectile damage, faster draw speed, and +10% move speed.',
  },
  ember_ward: {
    id: 'ember_ward',
    name: 'Ember Ward',
    description: 'Take 50% reduced explosion damage and gain +10 max HP.',
  },
  shadow_step: {
    id: 'shadow_step',
    name: 'Shadow Step',
    description: 'Gain 40% movement speed for 4s after breaking a bed or scoring a kill.',
  },
  forge_overclock: {
    id: 'forge_overclock',
    name: 'Forge Overclock',
    description: 'Collect +35% bonus Iron and Gold from forge pickups.',
  },
  vampiric_strikes: {
    id: 'vampiric_strikes',
    name: 'Siphon Edge',
    description: 'Melee hits restore 4 HP and takedowns restore 20 HP.',
  },
};

export const KIT_ACTIVES: Record<KitActiveId, ActiveDef> = {
  leap_slam: {
    id: 'leap_slam',
    name: 'Leap Slam',
    description: 'Vault forward and slam the ground for 24 AoE damage + knockback.',
    cooldown: 9,
  },
  instant_bridge: {
    id: 'instant_bridge',
    name: 'Instant Bridge',
    description: 'Lay down 5 Wool bridge tiles straight ahead in your aim direction.',
    cooldown: 10,
  },
  arrow_volley: {
    id: 'arrow_volley',
    name: 'Volley Shot',
    description: 'Loose a 3-arrow fan across the skybridge to knock rivals into the void.',
    cooldown: 8,
  },
  fireball_volley: {
    id: 'fireball_volley',
    name: 'Blaze Bolt',
    description: 'Launch an explosive Ember bolt without spending Iron.',
    cooldown: 11,
  },
  blink_step: {
    id: 'blink_step',
    name: 'Void Blink',
    description: 'Dash instantly 4.5 tiles forward across gaps or enemy defenses.',
    cooldown: 9,
  },
  healing_totem: {
    id: 'healing_totem',
    name: 'Rally Surge',
    description: 'Restore 36 HP immediately and gain 12 absorption shield.',
    cooldown: 14,
  },
  shockwave_push: {
    id: 'shockwave_push',
    name: 'Gale Pulse',
    description: 'Blast nearby enemies away with heavy void-edge knockback.',
    cooldown: 8,
  },
};

export const KIT_STARTERS: Record<StarterId, StarterDef> = {
  iron_blade: {
    id: 'iron_blade',
    name: 'Vanguard Blade',
    description: 'Stone Sword + 8 Team Wool',
  },
  builder_pack: {
    id: 'builder_pack',
    name: 'Siege Architect',
    description: '24 Team Wool + Stone Pickaxe',
  },
  archer_pack: {
    id: 'archer_pack',
    name: 'Ranger Quiver',
    description: 'Bow + 16 Arrows + 16 Wool',
  },
  pyro_pack: {
    id: 'pyro_pack',
    name: 'Pyro Satchel',
    description: '1 Fireball + 12 Team Wool',
  },
  pearl_pack: {
    id: 'pearl_pack',
    name: 'Scout Kit',
    description: '1 Ender Pearl + 12 Team Wool',
  },
  chain_pack: {
    id: 'chain_pack',
    name: 'Bulwark Mail',
    description: 'Chainmail Armor + 8 Team Wool',
  },
};

export const BUILTIN_KITS: KitConfig[] = [
  {
    id: 'warrior',
    name: 'Warrior',
    tagline: 'Rage Blade · Leap Slam',
    accentColor: '#ef4444',
    iconKey: 'sword',
    passive: 'rage_blade',
    active: 'leap_slam',
    starter: 'iron_blade',
    price: 0,
  },
  {
    id: 'builder',
    name: 'Builder',
    tagline: 'Master Mason · Instant Bridge',
    accentColor: '#f59e0b',
    iconKey: 'bricks',
    passive: 'bulk_builder',
    active: 'instant_bridge',
    starter: 'builder_pack',
    price: 100,
  },
  {
    id: 'archer',
    name: 'Archer',
    tagline: 'Eagle Eye · Volley Shot',
    accentColor: '#06b6d4',
    iconKey: 'bow',
    passive: 'eagle_eye',
    active: 'arrow_volley',
    starter: 'archer_pack',
    price: 150,
  },
  {
    id: 'pyromancer',
    name: 'Pyromancer',
    tagline: 'Ember Ward · Blaze Bolt',
    accentColor: '#f97316',
    iconKey: 'flame',
    passive: 'ember_ward',
    active: 'fireball_volley',
    starter: 'pyro_pack',
    price: 250,
  },
  {
    id: 'assassin',
    name: 'Void Stalker',
    tagline: 'Shadow Step · Void Blink',
    accentColor: '#8b5cf6',
    iconKey: 'ghost',
    passive: 'shadow_step',
    active: 'blink_step',
    starter: 'pearl_pack',
    price: 350,
  },
  {
    id: 'tactician',
    name: 'Skyforger',
    tagline: 'Forge Overclock · Rally Surge',
    accentColor: '#10b981',
    iconKey: 'wrench',
    passive: 'forge_overclock',
    active: 'healing_totem',
    starter: 'chain_pack',
    price: 450,
  },
];

export const STARTING_COINS = 100;
export const CUSTOM_KIT_FORGE_COST = 200;

const CUSTOM_KITS_STORAGE_KEY = 'skyforge_bedwars_custom_kits_v1';
const SELECTED_KIT_STORAGE_KEY = 'skyforge_bedwars_selected_kit_v1';
const COINS_STORAGE_KEY = 'skyforge_bedwars_coins_v1';
const UNLOCKED_KITS_STORAGE_KEY = 'skyforge_bedwars_unlocked_kits_v1';

export const CUSTOM_KIT_COLORS = [
  '#e11d48',
  '#f97316',
  '#eab308',
  '#10b981',
  '#06b6d4',
  '#6366f1',
];

export const CUSTOM_KIT_ICONS: Array<{ id: KitIconKey; label: string }> = [
  { id: 'crown', label: 'Crown' },
  { id: 'sword', label: 'Blade' },
  { id: 'bricks', label: 'Fortress' },
  { id: 'bow', label: 'Bow' },
  { id: 'flame', label: 'Ember' },
  { id: 'ghost', label: 'Void' },
  { id: 'wrench', label: 'Forge' },
];

export function formatCustomKitTagline(passive: KitPassiveId, active: KitActiveId): string {
  return `${KIT_PASSIVES[passive].name} · ${KIT_ACTIVES[active].name}`;
}

export function loadCustomKits(): KitConfig[] {
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem(CUSTOM_KITS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (k): k is KitConfig =>
        k &&
        typeof k.id === 'string' &&
        typeof k.name === 'string' &&
        k.passive in KIT_PASSIVES &&
        k.active in KIT_ACTIVES &&
        k.starter in KIT_STARTERS,
    );
  } catch {
    return [];
  }
}

export function saveCustomKits(kits: KitConfig[]): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(CUSTOM_KITS_STORAGE_KEY, JSON.stringify(kits));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadSelectedKitId(): string {
  try {
    if (typeof localStorage === 'undefined') return BUILTIN_KITS[0].id;
    return localStorage.getItem(SELECTED_KIT_STORAGE_KEY) || BUILTIN_KITS[0].id;
  } catch {
    return BUILTIN_KITS[0].id;
  }
}

export function saveSelectedKitId(id: string): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(SELECTED_KIT_STORAGE_KEY, id);
  } catch {
    // Ignore storage errors
  }
}

export function loadCoins(): number {
  try {
    if (typeof localStorage === 'undefined') return STARTING_COINS;
    const raw = localStorage.getItem(COINS_STORAGE_KEY);
    if (raw === null) return STARTING_COINS;
    const n = Number(raw);
    return Number.isFinite(n) && n >= 0 ? Math.floor(n) : STARTING_COINS;
  } catch {
    return STARTING_COINS;
  }
}

export function saveCoins(coins: number): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(COINS_STORAGE_KEY, String(Math.max(0, Math.floor(coins))));
  } catch {
    // Ignore storage errors
  }
}

export function loadUnlockedKitIds(): string[] {
  try {
    if (typeof localStorage === 'undefined') return ['warrior'];
    const raw = localStorage.getItem(UNLOCKED_KITS_STORAGE_KEY);
    if (!raw) return ['warrior'];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return ['warrior'];
    const set = new Set<string>(['warrior', ...parsed.filter((x): x is string => typeof x === 'string')]);
    return [...set];
  } catch {
    return ['warrior'];
  }
}

export function saveUnlockedKitIds(ids: string[]): void {
  try {
    if (typeof localStorage === 'undefined') return;
    const set = new Set<string>(['warrior', ...ids]);
    localStorage.setItem(UNLOCKED_KITS_STORAGE_KEY, JSON.stringify([...set]));
  } catch {
    // Ignore storage errors
  }
}

export function isKitUnlocked(kit: KitConfig, unlockedIds: readonly string[]): boolean {
  if ((kit.price ?? 0) <= 0 || kit.isCustom) return true;
  return unlockedIds.includes(kit.id);
}

export function unlockKitWithCoins(
  kit: KitConfig,
  coins: number,
  unlockedIds: readonly string[],
): { ok: boolean; coins: number; unlockedIds: string[]; reason?: string } {
  if (isKitUnlocked(kit, unlockedIds)) {
    return { ok: true, coins, unlockedIds: [...unlockedIds] };
  }
  const price = kit.price ?? 0;
  if (coins < price) {
    return {
      ok: false,
      coins,
      unlockedIds: [...unlockedIds],
      reason: `Need ${price - coins} more Coins`,
    };
  }
  return {
    ok: true,
    coins: coins - price,
    unlockedIds: [...unlockedIds, kit.id],
  };
}

export function computeMatchCoinReward(
  stats: { kills: number; finalKills: number; bedsBroken: number },
  outcome: 'victory' | 'defeat' | null,
): CoinRewardBreakdown {
  const killsCoins = stats.kills * 15;
  const finalKillsCoins = stats.finalKills * 25;
  const bedsCoins = stats.bedsBroken * 50;
  const participationCoins = 25;
  const victoryCoins = outcome === 'victory' ? 100 : 0;
  return {
    killsCoins,
    finalKillsCoins,
    bedsCoins,
    participationCoins,
    victoryCoins,
    total: killsCoins + finalKillsCoins + bedsCoins + participationCoins + victoryCoins,
  };
}
