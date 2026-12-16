import type { MatchStats } from './types';

export interface SeasonLevelProfile {
  xp: number;
  claimedMilestoneLevels: number[];
}

export interface SeasonTierBand {
  id: 'recruit' | 'striker' | 'knight' | 'vanguard' | 'mythic' | 'prismatic';
  label: string;
  minLevel: number;
  badgeHex: string;
  accentHex: string;
  trimHex: string;
}

export interface SeasonLevelProgress {
  level: number;
  totalXp: number;
  xpIntoLevel: number;
  xpForNextLevel: number;
  percent: number;
  band: SeasonTierBand;
  highestUnlockedTitle: string;
  nextMilestone: SeasonMilestoneDef | null;
}

export interface SeasonMilestoneDef {
  level: number;
  name: string;
  coins: number;
  gems: number;
  crateTickets: number;
  titleUnlock?: string;
  accentHex: string;
}

export interface MatchXpBreakdown {
  participationXp: number;
  victoryXp: number;
  killsXp: number;
  finalKillsXp: number;
  bedsXp: number;
  rankedBonusXp: number;
  totalXp: number;
}

export interface SeasonXpGrantResult {
  profile: SeasonLevelProfile;
  xpAdded: number;
  previousProgress: SeasonLevelProgress;
  newProgress: SeasonLevelProgress;
  levelsGained: number;
  coinsAwarded: number;
  gemsAwarded: number;
  crateTicketsAwarded: number;
  unlockedMilestones: SeasonMilestoneDef[];
}

export const SEASON_STORAGE_KEY = 'skyforge_season_level_v1';
export const SEASON_NAME = 'Chapter I · Skyforge Crown';
export const PER_LEVEL_COINS = 25;
export const PER_LEVEL_GEMS = 3;

export const XP_SOURCE_BONUSES = {
  dailyChest: 120,
  luckyCrate: 60,
  mythicCrate: 120,
  promoCode: 80,
} as const;

export const SEASON_TIER_BANDS: SeasonTierBand[] = [
  {
    id: 'recruit',
    label: 'Sky Recruit',
    minLevel: 1,
    badgeHex: '#64748b',
    accentHex: '#94a3b8',
    trimHex: '#e2e8f0',
  },
  {
    id: 'striker',
    label: 'Forge Striker',
    minLevel: 10,
    badgeHex: '#059669',
    accentHex: '#34d399',
    trimHex: '#a7f3d0',
  },
  {
    id: 'knight',
    label: 'Storm Knight',
    minLevel: 25,
    badgeHex: '#0284c7',
    accentHex: '#38bdf8',
    trimHex: '#bae6fd',
  },
  {
    id: 'vanguard',
    label: 'Solar Vanguard',
    minLevel: 50,
    badgeHex: '#d97706',
    accentHex: '#facc15',
    trimHex: '#fef08a',
  },
  {
    id: 'mythic',
    label: 'Void Mythic',
    minLevel: 75,
    badgeHex: '#7c3aed',
    accentHex: '#c084fc',
    trimHex: '#e9d5ff',
  },
  {
    id: 'prismatic',
    label: 'Prismatic Legend',
    minLevel: 100,
    badgeHex: '#be123c',
    accentHex: '#fb7185',
    trimHex: '#fde047',
  },
];

export const SEASON_MILESTONES: SeasonMilestoneDef[] = [
  {
    level: 2,
    name: 'First Sparks',
    coins: 75,
    gems: 5,
    crateTickets: 1,
    titleUnlock: 'Bridge Builder',
    accentHex: '#94a3b8',
  },
  {
    level: 5,
    name: 'Castle Raider',
    coins: 120,
    gems: 10,
    crateTickets: 1,
    accentHex: '#34d399',
  },
  {
    level: 10,
    name: 'Forge Striker Crest',
    coins: 180,
    gems: 16,
    crateTickets: 1,
    titleUnlock: 'Forge Striker',
    accentHex: '#34d399',
  },
  {
    level: 15,
    name: 'Emerald Hoarder',
    coins: 220,
    gems: 20,
    crateTickets: 2,
    accentHex: '#10b981',
  },
  {
    level: 20,
    name: 'Bed Shatterer',
    coins: 280,
    gems: 26,
    crateTickets: 2,
    titleUnlock: 'Bed Shatterer',
    accentHex: '#38bdf8',
  },
  {
    level: 25,
    name: 'Storm Knight Banner',
    coins: 350,
    gems: 32,
    crateTickets: 2,
    titleUnlock: 'Storm Knight',
    accentHex: '#38bdf8',
  },
  {
    level: 30,
    name: 'Royal Treasury',
    coins: 420,
    gems: 40,
    crateTickets: 3,
    accentHex: '#60a5fa',
  },
  {
    level: 40,
    name: 'Citadel Champion',
    coins: 550,
    gems: 55,
    crateTickets: 3,
    titleUnlock: 'Citadel Champion',
    accentHex: '#f59e0b',
  },
  {
    level: 50,
    name: 'Solar Superstyle',
    coins: 750,
    gems: 75,
    crateTickets: 4,
    titleUnlock: 'Solar Vanguard',
    accentHex: '#facc15',
  },
  {
    level: 60,
    name: 'Dragonforge Cache',
    coins: 900,
    gems: 90,
    crateTickets: 4,
    accentHex: '#fbbf24',
  },
  {
    level: 75,
    name: 'Void Mythic Superstyle',
    coins: 1200,
    gems: 125,
    crateTickets: 5,
    titleUnlock: 'Void Mythic',
    accentHex: '#c084fc',
  },
  {
    level: 100,
    name: 'Prismatic Crown (Tier 100)',
    coins: 2500,
    gems: 250,
    crateTickets: 8,
    titleUnlock: 'Prismatic Legend',
    accentHex: '#fb7185',
  },
];

export function createDefaultSeasonProfile(): SeasonLevelProfile {
  return {
    xp: 0,
    claimedMilestoneLevels: [],
  };
}

export function sanitizeSeasonProfile(
  raw: Partial<SeasonLevelProfile> | null | undefined,
): SeasonLevelProfile {
  if (!raw || typeof raw !== 'object') return createDefaultSeasonProfile();
  const xp =
    typeof raw.xp === 'number' && Number.isFinite(raw.xp) && raw.xp >= 0
      ? Math.floor(raw.xp)
      : 0;
  const claimedSet = new Set<number>();
  if (Array.isArray(raw.claimedMilestoneLevels)) {
    for (const lvl of raw.claimedMilestoneLevels) {
      if (typeof lvl === 'number' && Number.isFinite(lvl) && lvl >= 1) {
        claimedSet.add(Math.floor(lvl));
      }
    }
  }
  return {
    xp,
    claimedMilestoneLevels: [...claimedSet].sort((a, b) => a - b),
  };
}

export function xpRequiredForLevelStep(level: number): number {
  const safeLvl = Math.max(1, Math.floor(level));
  return Math.min(2000, 425 + safeLvl * 75);
}

export function getSeasonBandForLevel(level: number): SeasonTierBand {
  let chosen = SEASON_TIER_BANDS[0];
  for (const band of SEASON_TIER_BANDS) {
    if (level >= band.minLevel) {
      chosen = band;
    }
  }
  return chosen;
}

export function getSeasonLevelProgress(totalXpInput: number): SeasonLevelProgress {
  const totalXp = Math.max(0, Math.floor(Number.isFinite(totalXpInput) ? totalXpInput : 0));
  let level = 1;
  let remaining = totalXp;
  let stepCost = xpRequiredForLevelStep(level);

  while (remaining >= stepCost) {
    remaining -= stepCost;
    level += 1;
    stepCost = xpRequiredForLevelStep(level);
  }

  let highestUnlockedTitle = 'Sky Recruit';
  for (const m of SEASON_MILESTONES) {
    if (level >= m.level && m.titleUnlock) {
      highestUnlockedTitle = m.titleUnlock;
    }
  }

  const nextMilestone = SEASON_MILESTONES.find((m) => m.level > level) ?? null;

  return {
    level,
    totalXp,
    xpIntoLevel: remaining,
    xpForNextLevel: stepCost,
    percent: Math.min(100, Math.max(0, Math.round((remaining / Math.max(1, stepCost)) * 100))),
    band: getSeasonBandForLevel(level),
    highestUnlockedTitle,
    nextMilestone,
  };
}

export function computeMatchXpReward(
  stats: MatchStats,
  outcome: 'victory' | 'defeat' | null,
  options: { ranked?: boolean } = {},
): MatchXpBreakdown {
  const participationXp = 150;
  const victoryXp = outcome === 'victory' ? 300 : 0;
  const killsXp = Math.max(0, stats.kills) * 75;
  const finalKillsXp = Math.max(0, stats.finalKills) * 120;
  const bedsXp = Math.max(0, stats.bedsBroken) * 160;
  const subtotal = participationXp + victoryXp + killsXp + finalKillsXp + bedsXp;
  const rankedBonusXp = options.ranked ? Math.round(subtotal * 0.25) : 0;
  return {
    participationXp,
    victoryXp,
    killsXp,
    finalKillsXp,
    bedsXp,
    rankedBonusXp,
    totalXp: subtotal + rankedBonusXp,
  };
}

export function applyXpToSeasonProfile(
  prevInput: SeasonLevelProfile,
  xpGainInput: number,
): SeasonXpGrantResult {
  const prev = sanitizeSeasonProfile(prevInput);
  const xpAdded = Math.max(0, Math.floor(Number.isFinite(xpGainInput) ? xpGainInput : 0));
  const previousProgress = getSeasonLevelProgress(prev.xp);
  const nextXp = prev.xp + xpAdded;
  const newProgress = getSeasonLevelProgress(nextXp);
  const levelsGained = Math.max(0, newProgress.level - previousProgress.level);

  let coinsAwarded = levelsGained * PER_LEVEL_COINS;
  let gemsAwarded = levelsGained * PER_LEVEL_GEMS;
  let crateTicketsAwarded = 0;

  const claimedSet = new Set<number>(prev.claimedMilestoneLevels);
  const unlockedMilestones: SeasonMilestoneDef[] = [];

  for (const milestone of SEASON_MILESTONES) {
    if (newProgress.level >= milestone.level && !claimedSet.has(milestone.level)) {
      claimedSet.add(milestone.level);
      unlockedMilestones.push(milestone);
      coinsAwarded += milestone.coins;
      gemsAwarded += milestone.gems;
      crateTicketsAwarded += milestone.crateTickets;
    }
  }

  return {
    profile: {
      xp: nextXp,
      claimedMilestoneLevels: [...claimedSet].sort((a, b) => a - b),
    },
    xpAdded,
    previousProgress,
    newProgress,
    levelsGained,
    coinsAwarded,
    gemsAwarded,
    crateTicketsAwarded,
    unlockedMilestones,
  };
}

export function loadSeasonProfile(): SeasonLevelProfile {
  try {
    if (typeof localStorage === 'undefined') return createDefaultSeasonProfile();
    const raw = localStorage.getItem(SEASON_STORAGE_KEY);
    if (!raw) return createDefaultSeasonProfile();
    return sanitizeSeasonProfile(JSON.parse(raw));
  } catch {
    return createDefaultSeasonProfile();
  }
}

export function saveSeasonProfile(profile: SeasonLevelProfile): SeasonLevelProfile {
  const clean = sanitizeSeasonProfile(profile);
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(SEASON_STORAGE_KEY, JSON.stringify(clean));
    }
  } catch {
    // Ignore storage quota errors
  }
  return clean;
}
