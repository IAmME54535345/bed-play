import {
  COSMETIC_CATALOG,
  type CosmeticItemDef,
  sanitizeUnlockedCosmetics,
} from './avatar';
import { getRankFromPoints, type RankProfile } from './rank';

export interface PromoCodeDef {
  code: string;
  coins: number;
  gems: number;
  crates: number;
  label: string;
  isCustom?: boolean;
}

export const PROMO_CODES: Record<string, PromoCodeDef> = {
  BEDBRAWL: {
    code: 'BEDBRAWL',
    coins: 250,
    gems: 15,
    crates: 1,
    label: 'Bed Brawl Starter Pack',
  },
  STARIUM: {
    code: 'STARIUM',
    coins: 300,
    gems: 20,
    crates: 0,
    label: 'Starium Games Tribute',
  },
  LEGEND: {
    code: 'LEGEND',
    coins: 500,
    gems: 35,
    crates: 1,
    label: 'Legend Royal Vault',
  },
  SKYFORGE: {
    code: 'SKYFORGE',
    coins: 200,
    gems: 10,
    crates: 0,
    label: 'Skyforge Founders Bonus',
  },
  MEGAUPDATE: {
    code: 'MEGAUPDATE',
    coins: 150,
    gems: 25,
    crates: 2,
    label: 'Mega Update Crates',
  },
};

export interface RewardsState {
  crateTickets: number;
  redeemedCodes: string[];
  lastDailyClaimAt: number;
  totalCratesOpened: number;
}

export const DEFAULT_REWARDS_STATE: RewardsState = {
  crateTickets: 1,
  redeemedCodes: [],
  lastDailyClaimAt: 0,
  totalCratesOpened: 0,
};

export const DAILY_CRATE_COOLDOWN_MS = 12 * 60 * 60 * 1000;
export const LUCKY_CRATE_COST = 100;
export const MYTHIC_CRATE_COST = 250;
export const LUCKY_CRATE_GEM_COST = 15;
export const MYTHIC_CRATE_GEM_COST = 35;

const REWARDS_STORAGE_KEY = 'skyforge_rewards_v1';
const OWNER_CODES_STORAGE_KEY = 'skyforge_owner_codes_v1';

export function sanitizePromoCodeKey(raw: string): string {
  return raw.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 20);
}

export function loadOwnerSecretCodes(): PromoCodeDef[] {
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem(OWNER_CODES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is Partial<PromoCodeDef> => Boolean(item && typeof item === 'object'))
      .map((item) => ({
        code: sanitizePromoCodeKey(String(item.code || '')),
        coins: Math.max(0, Math.min(10000, Math.floor(Number(item.coins) || 0))),
        gems: Math.max(0, Math.min(2000, Math.floor(Number(item.gems) || 0))),
        crates: Math.max(0, Math.min(20, Math.floor(Number(item.crates) || 0))),
        label: String(item.label || 'Owner Drop').trim().slice(0, 40) || 'Owner Drop',
        isCustom: true,
      }))
      .filter((c) => c.code.length >= 2 && !(c.code in PROMO_CODES));
  } catch {
    return [];
  }
}

export function saveOwnerSecretCodes(codes: readonly PromoCodeDef[]): PromoCodeDef[] {
  const seen = new Set<string>();
  const clean: PromoCodeDef[] = [];
  for (const c of codes) {
    const code = sanitizePromoCodeKey(c.code);
    if (code.length < 2 || code in PROMO_CODES || seen.has(code)) continue;
    seen.add(code);
    clean.push({
      code,
      coins: Math.max(0, Math.min(10000, Math.floor(c.coins || 0))),
      gems: Math.max(0, Math.min(2000, Math.floor(c.gems || 0))),
      crates: Math.max(0, Math.min(20, Math.floor(c.crates || 0))),
      label: (c.label || 'Owner Drop').trim().slice(0, 40) || 'Owner Drop',
      isCustom: true,
    });
  }
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(OWNER_CODES_STORAGE_KEY, JSON.stringify(clean));
    }
  } catch {
    // Ignore storage errors
  }
  return clean;
}

export function createOwnerSecretCode(
  existing: readonly PromoCodeDef[],
  rawCode: string,
  coins: number,
  gems: number,
  crates: number,
  label = 'Owner Secret Code',
): { ok: boolean; message: string; codes: PromoCodeDef[]; created?: PromoCodeDef } {
  const code = sanitizePromoCodeKey(rawCode);
  if (code.length < 3) {
    return {
      ok: false,
      message: 'Code must be at least 3 letters/numbers.',
      codes: [...existing],
    };
  }
  if (code in PROMO_CODES) {
    return {
      ok: false,
      message: `"${code}" is already a built-in vault code.`,
      codes: [...existing],
    };
  }
  const cleanCoins = Math.max(0, Math.min(10000, Math.floor(coins || 0)));
  const cleanGems = Math.max(0, Math.min(2000, Math.floor(gems || 0)));
  const cleanCrates = Math.max(0, Math.min(20, Math.floor(crates || 0)));
  if (cleanCoins === 0 && cleanGems === 0 && cleanCrates === 0) {
    return {
      ok: false,
      message: 'Grant at least Coins, Gems, or a Crate Ticket.',
      codes: [...existing],
    };
  }
  const created: PromoCodeDef = {
    code,
    coins: cleanCoins,
    gems: cleanGems,
    crates: cleanCrates,
    label: label.trim().slice(0, 40) || 'Owner Secret Code',
    isCustom: true,
  };
  const next = saveOwnerSecretCodes([...existing.filter((c) => c.code !== code), created]);
  return {
    ok: true,
    message: `Secret code "${code}" is live — share it with players!`,
    codes: next,
    created,
  };
}

export function deleteOwnerSecretCode(
  existing: readonly PromoCodeDef[],
  code: string,
): PromoCodeDef[] {
  const cleanKey = sanitizePromoCodeKey(code);
  return saveOwnerSecretCodes(existing.filter((c) => c.code !== cleanKey));
}

export function sanitizePromoCodeList(raw: unknown): PromoCodeDef[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const clean: PromoCodeDef[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const partial = item as Partial<PromoCodeDef>;
    const code = sanitizePromoCodeKey(String(partial.code || ''));
    if (code.length < 3 || code in PROMO_CODES || seen.has(code)) continue;
    const coins = Math.max(0, Math.min(10000, Math.floor(Number(partial.coins) || 0)));
    const gems = Math.max(0, Math.min(2000, Math.floor(Number(partial.gems) || 0)));
    const crates = Math.max(0, Math.min(20, Math.floor(Number(partial.crates) || 0)));
    if (coins === 0 && gems === 0 && crates === 0) continue;
    seen.add(code);
    clean.push({
      code,
      coins,
      gems,
      crates,
      label: String(partial.label || 'Owner Drop').trim().slice(0, 40) || 'Owner Drop',
      isCustom: true,
    });
  }
  return clean;
}

export function mergePromoCodeLists(
  primary: readonly PromoCodeDef[],
  secondary: readonly PromoCodeDef[],
): PromoCodeDef[] {
  const byCode = new Map<string, PromoCodeDef>();
  for (const item of sanitizePromoCodeList(secondary)) {
    byCode.set(item.code, item);
  }
  for (const item of sanitizePromoCodeList(primary)) {
    byCode.set(item.code, item);
  }
  return Array.from(byCode.values());
}

export function getAllSecretCodes(customCodes: readonly PromoCodeDef[] = []): PromoCodeDef[] {
  return [...Object.values(PROMO_CODES), ...customCodes];
}

export function applyServerRedeemedCode(
  state: RewardsState,
  rawCode: string,
  cratesGranted: number,
): { state: RewardsState; applied: boolean } {
  const code = sanitizePromoCodeKey(rawCode);
  if (!code || state.redeemedCodes.includes(code)) {
    return { state, applied: false };
  }
  const cleanCrates = Math.max(0, Math.min(20, Math.floor(Number(cratesGranted) || 0)));
  return {
    applied: true,
    state: {
      ...state,
      crateTickets: state.crateTickets + cleanCrates,
      redeemedCodes: [...state.redeemedCodes, code],
    },
  };
}

export function sanitizeRewardsState(raw: unknown): RewardsState {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_REWARDS_STATE };
  const obj = raw as Partial<RewardsState>;
  const redeemedCodes = Array.isArray(obj.redeemedCodes)
    ? Array.from(
        new Set(
          obj.redeemedCodes
            .filter((c): c is string => typeof c === 'string')
            .map((c) => sanitizePromoCodeKey(c))
            .filter((c) => c.length >= 2),
        ),
      )
    : [];
  return {
    crateTickets:
      typeof obj.crateTickets === 'number' && Number.isFinite(obj.crateTickets) && obj.crateTickets >= 0
        ? Math.floor(obj.crateTickets)
        : DEFAULT_REWARDS_STATE.crateTickets,
    redeemedCodes,
    lastDailyClaimAt:
      typeof obj.lastDailyClaimAt === 'number' && Number.isFinite(obj.lastDailyClaimAt) && obj.lastDailyClaimAt >= 0
        ? Math.floor(obj.lastDailyClaimAt)
        : 0,
    totalCratesOpened:
      typeof obj.totalCratesOpened === 'number' && Number.isFinite(obj.totalCratesOpened) && obj.totalCratesOpened >= 0
        ? Math.floor(obj.totalCratesOpened)
        : 0,
  };
}

export function loadRewardsState(): RewardsState {
  try {
    if (typeof localStorage === 'undefined') return { ...DEFAULT_REWARDS_STATE };
    const raw = localStorage.getItem(REWARDS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_REWARDS_STATE };
    return sanitizeRewardsState(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_REWARDS_STATE };
  }
}

export function saveRewardsState(state: RewardsState): RewardsState {
  const clean = sanitizeRewardsState(state);
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(REWARDS_STORAGE_KEY, JSON.stringify(clean));
    }
  } catch {
    // Ignore storage errors
  }
  return clean;
}

export function redeemPromoCode(
  state: RewardsState,
  rawInput: string,
  customCodes: readonly PromoCodeDef[] = [],
): {
  ok: boolean;
  message: string;
  coinsGranted: number;
  gemsGranted: number;
  cratesGranted: number;
  state: RewardsState;
} {
  const code = sanitizePromoCodeKey(rawInput);
  if (!code) {
    return {
      ok: false,
      message: 'Enter a secret code from the Owner first.',
      coinsGranted: 0,
      gemsGranted: 0,
      cratesGranted: 0,
      state,
    };
  }
  const def = PROMO_CODES[code] ?? customCodes.find((c) => c.code === code);
  if (!def) {
    return {
      ok: false,
      message: `Invalid code "${code}". Ask the Owner for active codes.`,
      coinsGranted: 0,
      gemsGranted: 0,
      cratesGranted: 0,
      state,
    };
  }
  if (state.redeemedCodes.includes(code)) {
    return {
      ok: false,
      message: `Code "${code}" has already been redeemed.`,
      coinsGranted: 0,
      gemsGranted: 0,
      cratesGranted: 0,
      state,
    };
  }
  const next: RewardsState = {
    ...state,
    crateTickets: state.crateTickets + def.crates,
    redeemedCodes: [...state.redeemedCodes, code],
  };
  const rewardParts: string[] = [];
  if (def.coins > 0) rewardParts.push(`+${def.coins} Coins`);
  if (def.gems > 0) rewardParts.push(`+${def.gems} Gems`);
  if (def.crates > 0) rewardParts.push(`+${def.crates} Lucky Crate${def.crates > 1 ? 's' : ''}`);
  return {
    ok: true,
    message: `${def.label}: ${rewardParts.join(' & ')}!`,
    coinsGranted: def.coins,
    gemsGranted: def.gems,
    cratesGranted: def.crates,
    state: next,
  };
}

export function canClaimDailyCrate(state: RewardsState, nowMs = Date.now()): boolean {
  if (state.lastDailyClaimAt <= 0) return true;
  return nowMs - state.lastDailyClaimAt >= DAILY_CRATE_COOLDOWN_MS;
}

export function getDailyCrateRemainingMs(state: RewardsState, nowMs = Date.now()): number {
  if (state.lastDailyClaimAt <= 0) return 0;
  return Math.max(0, DAILY_CRATE_COOLDOWN_MS - (nowMs - state.lastDailyClaimAt));
}

export function claimDailyCrate(
  state: RewardsState,
  nowMs = Date.now(),
): {
  ok: boolean;
  coinsGranted: number;
  gemsGranted: number;
  cratesGranted: number;
  state: RewardsState;
  message: string;
} {
  if (!canClaimDailyCrate(state, nowMs)) {
    const remMin = Math.ceil(getDailyCrateRemainingMs(state, nowMs) / 60000);
    return {
      ok: false,
      coinsGranted: 0,
      gemsGranted: 0,
      cratesGranted: 0,
      state,
      message: `Daily chest recharges in ${remMin}m.`,
    };
  }
  return {
    ok: true,
    coinsGranted: 100,
    gemsGranted: 10,
    cratesGranted: 1,
    state: {
      ...state,
      crateTickets: state.crateTickets + 1,
      lastDailyClaimAt: nowMs,
    },
    message: 'Daily Royal Chest claimed: +100 Coins, +10 Gems & +1 Lucky Crate!',
  };
}

export interface CrateRollResult {
  ok: boolean;
  reason?: string;
  tier: 'lucky' | 'mythic';
  usedTicket: boolean;
  coinsSpent: number;
  gemsSpent: number;
  coinsWon: number;
  gemsWon: number;
  unlockedCosmetic?: CosmeticItemDef;
  nextCoins: number;
  nextGems: number;
  nextUnlockedIds: string[];
  nextState: RewardsState;
  headline: string;
  detail: string;
}

export function openCrateRoll(
  tier: 'lucky' | 'mythic',
  coins: number,
  unlockedIds: readonly string[],
  state: RewardsState,
  catalog: readonly CosmeticItemDef[] = COSMETIC_CATALOG,
  rng: () => number = Math.random,
  options: { gems?: number; payWith?: 'coins' | 'gems' } = {},
): CrateRollResult {
  const gems = options.gems ?? 0;
  const payWith = options.payWith ?? 'coins';
  const canUseTicket = tier === 'lucky' && state.crateTickets > 0;
  const coinCost = canUseTicket || payWith === 'gems' ? 0 : tier === 'mythic' ? MYTHIC_CRATE_COST : LUCKY_CRATE_COST;
  const gemCost = canUseTicket || payWith !== 'gems' ? 0 : tier === 'mythic' ? MYTHIC_CRATE_GEM_COST : LUCKY_CRATE_GEM_COST;
  const cleanUnlocked = sanitizeUnlockedCosmetics(unlockedIds);

  if (coins < coinCost || gems < gemCost) {
    return {
      ok: false,
      reason: payWith === 'gems' ? `Need ${gemCost - gems} more Gems` : `Need ${coinCost - coins} more Coins`,
      tier,
      usedTicket: false,
      coinsSpent: 0,
      gemsSpent: 0,
      coinsWon: 0,
      gemsWon: 0,
      nextCoins: coins,
      nextGems: gems,
      nextUnlockedIds: cleanUnlocked,
      nextState: state,
      headline: payWith === 'gems' ? 'Not Enough Gems' : 'Not Enough Coins',
      detail:
        payWith === 'gems'
          ? `Need ${gemCost} Gems to open this crate.`
          : `Need ${coinCost} Coins or a Lucky Crate ticket.`,
    };
  }

  const lockedCosmetics = catalog.filter(
    (item) => (item.coinPrice > 0 || item.gemPrice > 0) && !cleanUnlocked.includes(item.id),
  );
  const dropChance = tier === 'mythic' ? 0.55 : 0.28;
  const roll = Math.max(0, Math.min(0.9999, rng()));

  let unlockedCosmetic: CosmeticItemDef | undefined;
  let coinsWon = 0;
  let gemsWon = tier === 'mythic' ? 12 : 4;

  if (lockedCosmetics.length > 0 && roll < dropChance) {
    const idx = Math.min(
      lockedCosmetics.length - 1,
      Math.floor((roll / dropChance) * lockedCosmetics.length),
    );
    unlockedCosmetic = lockedCosmetics[idx];
  } else {
    const jackpotPool =
      tier === 'mythic' ? [200, 320, 450, 600] : [75, 120, 175, 260];
    const idx = Math.min(jackpotPool.length - 1, Math.floor(rng() * jackpotPool.length));
    coinsWon = jackpotPool[idx];
    gemsWon = tier === 'mythic' ? 18 : 6;
  }

  const nextCoins = coins - coinCost + coinsWon;
  const nextGems = gems - gemCost + gemsWon;
  const nextUnlockedIds = unlockedCosmetic
    ? sanitizeUnlockedCosmetics([...cleanUnlocked, unlockedCosmetic.id])
    : cleanUnlocked;
  const nextState: RewardsState = {
    ...state,
    crateTickets: canUseTicket ? Math.max(0, state.crateTickets - 1) : state.crateTickets,
    totalCratesOpened: state.totalCratesOpened + 1,
  };

  return {
    ok: true,
    tier,
    usedTicket: canUseTicket,
    coinsSpent: coinCost,
    gemsSpent: gemCost,
    coinsWon,
    gemsWon,
    unlockedCosmetic,
    nextCoins,
    nextGems,
    nextUnlockedIds,
    nextState,
    headline: unlockedCosmetic
      ? `UNLOCKED: ${unlockedCosmetic.label.toUpperCase()}!`
      : `+${coinsWon} COINS & +${gemsWon} GEMS!`,
    detail: unlockedCosmetic
      ? `${unlockedCosmetic.description} · Equip in Cosmetics (+${gemsWon} bonus Gems!)`
      : `Added ${coinsWon} Coins and ${gemsWon} Gems to your Bed Brawl vault.`,
  };
}

export interface LeaderboardEntry {
  rank: number;
  name: string;
  wins: number;
  kills: number;
  beds: number;
  points: number;
  level?: number;
  tierName: string;
  tierHex: string;
  isLocal?: boolean;
}

const SEEDED_CHAMPIONS: Array<{
  name: string;
  wins: number;
  kills: number;
  beds: number;
  points: number;
  level: number;
}> = [
  { name: 'Legend', wins: 84, kills: 412, beds: 168, points: 1740, level: 92 },
  { name: 'StariumKing', wins: 61, kills: 295, beds: 121, points: 1560, level: 74 },
  { name: 'VoidKnight', wins: 43, kills: 210, beds: 86, points: 1320, level: 55 },
  { name: 'BedBreaker99', wins: 29, kills: 148, beds: 72, points: 1040, level: 38 },
  { name: 'SkyWarden', wins: 16, kills: 89, beds: 40, points: 720, level: 22 },
  { name: 'BuilderPro', wins: 8, kills: 42, beds: 18, points: 410, level: 12 },
];

export function buildLobbyLeaderboardEntries(
  profile: RankProfile,
  playerName: string,
  localLevel = 1,
): LeaderboardEntry[] {
  const cleanName = playerName.trim() || 'You';
  const combined = [
    ...SEEDED_CHAMPIONS.map((c) => ({ ...c, isLocal: false })),
    {
      name: cleanName,
      wins: profile.wins,
      kills: profile.totalKills,
      beds: profile.totalBedsBroken,
      points: profile.points,
      level: Math.max(1, Math.floor(localLevel)),
      isLocal: true,
    },
  ];
  combined.sort((a, b) => {
    if (b.wins !== a.wins) return b.wins - a.wins;
    if (b.points !== a.points) return b.points - a.points;
    return b.kills - a.kills;
  });

  return combined.map((row, idx) => {
    const tier = getRankFromPoints(row.points).tier;
    return {
      rank: idx + 1,
      name: row.name,
      wins: row.wins,
      kills: row.kills,
      beds: row.beds,
      points: row.points,
      level: row.level,
      tierName: tier.name,
      tierHex: tier.glowHex,
      isLocal: row.isLocal,
    };
  });
}
