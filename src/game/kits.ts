import type { CoinRewardBreakdown, KitConfig } from './types';

export const STANDARD_KIT: KitConfig = {
  id: 'standard',
  name: 'Standard',
  tagline: 'Equal Gear · Wood Sword + 8 Wool',
  accentColor: '#38bdf8',
  iconKey: 'sword',
  passive: 'none',
  active: 'none',
  starter: 'standard_pack',
  price: 0,
};

export const BUILTIN_KITS: KitConfig[] = [STANDARD_KIT];

export const STARTING_COINS = 100;
export const STARTING_GEMS = 25;

const COINS_STORAGE_KEY = 'skyforge_bedwars_coins_v1';
const GEMS_STORAGE_KEY = 'skyforge_bedwars_gems_v1';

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

export function loadGems(): number {
  try {
    if (typeof localStorage === 'undefined') return STARTING_GEMS;
    const raw = localStorage.getItem(GEMS_STORAGE_KEY);
    if (raw === null) return STARTING_GEMS;
    const n = Number(raw);
    return Number.isFinite(n) && n >= 0 ? Math.floor(n) : STARTING_GEMS;
  } catch {
    return STARTING_GEMS;
  }
}

export function saveGems(gems: number): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(GEMS_STORAGE_KEY, String(Math.max(0, Math.floor(gems))));
  } catch {
    // Ignore storage errors
  }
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
  const gemsEarned =
    5 + stats.finalKills * 2 + stats.bedsBroken * 3 + (outcome === 'victory' ? 15 : 0);
  return {
    killsCoins,
    finalKillsCoins,
    bedsCoins,
    participationCoins,
    victoryCoins,
    total: killsCoins + finalKillsCoins + bedsCoins + participationCoins + victoryCoins,
    gemsEarned,
  };
}
