export type RankGroup =
  | 'bronze'
  | 'silver'
  | 'gold'
  | 'platinum'
  | 'diamond'
  | 'elite'
  | 'champion'
  | 'unreal';

export interface RankTierDef {
  id: string;
  name: string;
  shortName: string;
  group: RankGroup;
  division: 0 | 1 | 2 | 3; // 1-3 for Bronze..Diamond, 0 for Elite/Champion/Unreal
  primaryHex: string;
  accentHex: string;
  glowHex: string;
  minPoints: number;
}

export interface RankProgress {
  tier: RankTierDef;
  index: number;
  points: number;
  percentInTier: number; // 0..99, or 100 if Unreal
  pointsToNext: number;
  isMaxTier: boolean;
  unrealStanding: number | null;
  nextTier: RankTierDef | null;
}

export interface RankMatchBreakdown {
  placement: number;
  kills: number;
  finalKills: number;
  bedsBroken: number;
}

export interface RankMatchResult {
  delta: number;
  oldPoints: number;
  newPoints: number;
  oldRank: RankProgress;
  newRank: RankProgress;
  promoted: boolean;
  demoted: boolean;
  breakdown: RankMatchBreakdown;
}

export interface RankProfile {
  points: number;
  peakPoints: number;
  matchesPlayed: number;
  wins: number;
  totalKills: number;
  totalBedsBroken: number;
}

export const POINTS_PER_RANK = 100;
export const RANKED_REQUIRED_WINS = 10;
export const RANK_STORAGE_KEY = 'skyforge_bedwars_rank_v1';

export function isRankedUnlocked(profile: Pick<RankProfile, 'wins'>): boolean {
  return Math.max(0, Math.floor(profile.wins || 0)) >= RANKED_REQUIRED_WINS;
}

export function getRankedWinsRemaining(profile: Pick<RankProfile, 'wins'>): number {
  const wins = Math.max(0, Math.floor(profile.wins || 0));
  return Math.max(0, RANKED_REQUIRED_WINS - wins);
}

export const RANK_TIERS: readonly RankTierDef[] = [
  {
    id: 'bronze_1',
    name: 'Bronze I',
    shortName: 'Bronze I',
    group: 'bronze',
    division: 1,
    primaryHex: '#92400e',
    accentHex: '#d97706',
    glowHex: '#f59e0b',
    minPoints: 0,
  },
  {
    id: 'bronze_2',
    name: 'Bronze II',
    shortName: 'Bronze II',
    group: 'bronze',
    division: 2,
    primaryHex: '#92400e',
    accentHex: '#f59e0b',
    glowHex: '#fbbf24',
    minPoints: 100,
  },
  {
    id: 'bronze_3',
    name: 'Bronze III',
    shortName: 'Bronze III',
    group: 'bronze',
    division: 3,
    primaryHex: '#b45309',
    accentHex: '#fbbf24',
    glowHex: '#fde68a',
    minPoints: 200,
  },
  {
    id: 'silver_1',
    name: 'Silver I',
    shortName: 'Silver I',
    group: 'silver',
    division: 1,
    primaryHex: '#475569',
    accentHex: '#cbd5e1',
    glowHex: '#e2e8f0',
    minPoints: 300,
  },
  {
    id: 'silver_2',
    name: 'Silver II',
    shortName: 'Silver II',
    group: 'silver',
    division: 2,
    primaryHex: '#64748b',
    accentHex: '#e2e8f0',
    glowHex: '#f8fafc',
    minPoints: 400,
  },
  {
    id: 'silver_3',
    name: 'Silver III',
    shortName: 'Silver III',
    group: 'silver',
    division: 3,
    primaryHex: '#64748b',
    accentHex: '#f1f5f9',
    glowHex: '#ffffff',
    minPoints: 500,
  },
  {
    id: 'gold_1',
    name: 'Gold I',
    shortName: 'Gold I',
    group: 'gold',
    division: 1,
    primaryHex: '#a16207',
    accentHex: '#eab308',
    glowHex: '#fde047',
    minPoints: 600,
  },
  {
    id: 'gold_2',
    name: 'Gold II',
    shortName: 'Gold II',
    group: 'gold',
    division: 2,
    primaryHex: '#ca8a04',
    accentHex: '#facc15',
    glowHex: '#fef08a',
    minPoints: 700,
  },
  {
    id: 'gold_3',
    name: 'Gold III',
    shortName: 'Gold III',
    group: 'gold',
    division: 3,
    primaryHex: '#eab308',
    accentHex: '#fde047',
    glowHex: '#fef9c3',
    minPoints: 800,
  },
  {
    id: 'platinum_1',
    name: 'Platinum I',
    shortName: 'Plat I',
    group: 'platinum',
    division: 1,
    primaryHex: '#0369a1',
    accentHex: '#38bdf8',
    glowHex: '#7dd3fc',
    minPoints: 900,
  },
  {
    id: 'platinum_2',
    name: 'Platinum II',
    shortName: 'Plat II',
    group: 'platinum',
    division: 2,
    primaryHex: '#0284c7',
    accentHex: '#7dd3fc',
    glowHex: '#bae6fd',
    minPoints: 1000,
  },
  {
    id: 'platinum_3',
    name: 'Platinum III',
    shortName: 'Plat III',
    group: 'platinum',
    division: 3,
    primaryHex: '#0ea5e9',
    accentHex: '#bae6fd',
    glowHex: '#e0f2fe',
    minPoints: 1100,
  },
  {
    id: 'diamond_1',
    name: 'Diamond I',
    shortName: 'Dia I',
    group: 'diamond',
    division: 1,
    primaryHex: '#1d4ed8',
    accentHex: '#60a5fa',
    glowHex: '#93c5fd',
    minPoints: 1200,
  },
  {
    id: 'diamond_2',
    name: 'Diamond II',
    shortName: 'Dia II',
    group: 'diamond',
    division: 2,
    primaryHex: '#2563eb',
    accentHex: '#93c5fd',
    glowHex: '#bfdbfe',
    minPoints: 1300,
  },
  {
    id: 'diamond_3',
    name: 'Diamond III',
    shortName: 'Dia III',
    group: 'diamond',
    division: 3,
    primaryHex: '#3b82f6',
    accentHex: '#bfdbfe',
    glowHex: '#dbeafe',
    minPoints: 1400,
  },
  {
    id: 'elite',
    name: 'Elite',
    shortName: 'Elite',
    group: 'elite',
    division: 0,
    primaryHex: '#047857',
    accentHex: '#34d399',
    glowHex: '#fde047',
    minPoints: 1500,
  },
  {
    id: 'champion',
    name: 'Champion',
    shortName: 'Champ',
    group: 'champion',
    division: 0,
    primaryHex: '#b91c1c',
    accentHex: '#fb7185',
    glowHex: '#facc15',
    minPoints: 1600,
  },
  {
    id: 'unreal',
    name: 'Unreal',
    shortName: 'Unreal',
    group: 'unreal',
    division: 0,
    primaryHex: '#6d28d9',
    accentHex: '#c084fc',
    glowHex: '#22d3ee',
    minPoints: 1700,
  },
];

export const DEFAULT_RANK_PROFILE: RankProfile = {
  points: 0,
  peakPoints: 0,
  matchesPlayed: 0,
  wins: 0,
  totalKills: 0,
  totalBedsBroken: 0,
};

export function getRankFromPoints(rawPoints: number): RankProgress {
  const points = Number.isFinite(rawPoints) ? Math.max(0, Math.floor(rawPoints)) : 0;
  const maxIdx = RANK_TIERS.length - 1;
  const index = Math.min(maxIdx, Math.floor(points / POINTS_PER_RANK));
  const tier = RANK_TIERS[index];
  const isMaxTier = index === maxIdx;
  const percentInTier = isMaxTier ? 100 : points - tier.minPoints;
  const pointsToNext = isMaxTier ? 0 : POINTS_PER_RANK - percentInTier;
  const nextTier = isMaxTier ? null : RANK_TIERS[index + 1];
  const unrealStanding = isMaxTier
    ? Math.max(1, 5000 - (points - tier.minPoints) * 7)
    : null;

  return {
    tier,
    index,
    points,
    percentInTier,
    pointsToNext,
    isMaxTier,
    unrealStanding,
    nextTier,
  };
}

export function computeMatchRankDelta(
  currentPoints: number,
  stats: { kills: number; finalKills: number; bedsBroken: number },
  outcome: 'victory' | 'defeat' | null,
): RankMatchResult {
  const oldPoints = Math.max(0, Math.floor(currentPoints));
  const oldRank = getRankFromPoints(oldPoints);

  const killPts = Math.min(42, Math.max(0, stats.kills) * 7);
  const finalKillPts = Math.min(48, Math.max(0, stats.finalKills) * 12);
  const bedPts = Math.min(72, Math.max(0, stats.bedsBroken) * 18);

  let placementPts = 0;
  if (outcome === 'victory') {
    const highTierDampen = Math.max(0, Math.floor((oldRank.index - 9) * 1.5));
    placementPts = Math.max(24, 38 - highTierDampen);
  } else if (outcome === 'defeat') {
    // Gentle Fortnite-style curve: Bronze is protected, Silver+ risks points without eliminations/beds
    if (oldRank.tier.group === 'bronze') placementPts = 0;
    else if (oldRank.tier.group === 'silver') placementPts = -4;
    else if (oldRank.tier.group === 'gold') placementPts = -8;
    else if (oldRank.tier.group === 'platinum') placementPts = -12;
    else if (oldRank.tier.group === 'diamond') placementPts = -16;
    else placementPts = -20;
  }

  const rawDelta = placementPts + killPts + finalKillPts + bedPts;
  const newPoints = Math.max(0, oldPoints + rawDelta);
  const delta = newPoints - oldPoints;
  const newRank = getRankFromPoints(newPoints);

  return {
    delta,
    oldPoints,
    newPoints,
    oldRank,
    newRank,
    promoted: newRank.index > oldRank.index,
    demoted: newRank.index < oldRank.index,
    breakdown: {
      placement: placementPts,
      kills: killPts,
      finalKills: finalKillPts,
      bedsBroken: bedPts,
    },
  };
}

export function sanitizeRankProfile(raw: unknown): RankProfile {
  const input = (raw && typeof raw === 'object' ? raw : {}) as Partial<RankProfile>;
  const safeNum = (val: unknown) =>
    typeof val === 'number' && Number.isFinite(val) && val >= 0 ? Math.floor(val) : 0;

  const points = safeNum(input.points);
  const peakPoints = Math.max(points, safeNum(input.peakPoints));

  return {
    points,
    peakPoints,
    matchesPlayed: safeNum(input.matchesPlayed),
    wins: safeNum(input.wins),
    totalKills: safeNum(input.totalKills),
    totalBedsBroken: safeNum(input.totalBedsBroken),
  };
}

export function loadRankProfile(): RankProfile {
  if (typeof localStorage === 'undefined') return { ...DEFAULT_RANK_PROFILE };
  try {
    const raw = localStorage.getItem(RANK_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_RANK_PROFILE };
    return sanitizeRankProfile(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_RANK_PROFILE };
  }
}

export function saveRankProfile(profile: RankProfile): RankProfile {
  const clean = sanitizeRankProfile(profile);
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(RANK_STORAGE_KEY, JSON.stringify(clean));
    } catch {
      // Ignore storage quota errors
    }
  }
  return clean;
}

export function applyMatchToRankProfile(
  profile: RankProfile,
  stats: { kills: number; finalKills: number; bedsBroken: number },
  outcome: 'victory' | 'defeat' | null,
  options: { ranked?: boolean } = {},
): { profile: RankProfile; result: RankMatchResult } {
  const isRankedMatch = options.ranked !== false;
  const oldPoints = Math.max(0, Math.floor(profile.points));
  const oldRank = getRankFromPoints(oldPoints);
  const result: RankMatchResult = isRankedMatch
    ? computeMatchRankDelta(oldPoints, stats, outcome)
    : {
        delta: 0,
        oldPoints,
        newPoints: oldPoints,
        oldRank,
        newRank: oldRank,
        promoted: false,
        demoted: false,
        breakdown: {
          placement: 0,
          kills: 0,
          finalKills: 0,
          bedsBroken: 0,
        },
      };
  const nextProfile: RankProfile = {
    points: result.newPoints,
    peakPoints: Math.max(profile.peakPoints, result.newPoints),
    matchesPlayed: profile.matchesPlayed + 1,
    wins: profile.wins + (outcome === 'victory' ? 1 : 0),
    totalKills: profile.totalKills + Math.max(0, stats.kills),
    totalBedsBroken: profile.totalBedsBroken + Math.max(0, stats.bedsBroken),
  };
  return { profile: nextProfile, result };
}
