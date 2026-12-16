import {
  type AvatarConfig,
  sanitizeAvatarWithOwnership,
  sanitizeUnlockedCosmetics,
} from './avatar';
import { sanitizeRankProfile, type RankProfile } from './rank';
import {
  createDefaultSeasonProfile,
  sanitizeSeasonProfile,
  type SeasonLevelProfile,
} from './levels';
import { sanitizeRewardsState, type RewardsState } from './rewards';

export interface AuthUserSummary {
  uid: string;
  displayName: string;
  email: string | null;
  photoURL: string | null;
  provider: 'google';
}

export interface CloudPlayerSnapshot {
  playerName: string;
  coins: number;
  gems: number;
  unlockedCosmetics: string[];
  rankProfile: RankProfile;
  seasonProfile?: SeasonLevelProfile;
  rewardsState: RewardsState;
  avatar: AvatarConfig;
  updatedAt: number;
}

export interface FormattedAuthError {
  code: string;
  message: string;
  needsDomainAuth: boolean;
  domainToAuthorize?: string;
}

const ACCOUNT_CACHE_PREFIX = 'skyforge_account_cache_v1_';

export function sanitizeDisplayNameForGame(
  rawName: string | null | undefined,
  email?: string | null,
): string {
  const fromName = String(rawName ?? '')
    .replace(/\s+/g, ' ')
    .trim();
  const emailBase = email ? String(email).split('@')[0]?.trim() || '' : '';
  const picked = fromName || emailBase || 'SkyPlayer';
  const cleaned = picked.replace(/[^\w\s-]/g, '').trim() || picked;
  return cleaned.slice(0, 16).trim() || 'SkyPlayer';
}

export function sanitizeCloudPlayerSnapshot(
  raw: Partial<CloudPlayerSnapshot> | null | undefined,
  fallback: CloudPlayerSnapshot,
): CloudPlayerSnapshot {
  if (!raw || typeof raw !== 'object') return fallback;

  const mergedCosmetics = sanitizeUnlockedCosmetics([
    ...fallback.unlockedCosmetics,
    ...(Array.isArray(raw.unlockedCosmetics) ? raw.unlockedCosmetics : []),
  ]);

  return {
    playerName:
      typeof raw.playerName === 'string' && raw.playerName.trim()
        ? raw.playerName.trim().slice(0, 16)
        : fallback.playerName,
    coins:
      typeof raw.coins === 'number' && Number.isFinite(raw.coins) && raw.coins >= 0
        ? Math.floor(raw.coins)
        : fallback.coins,
    gems:
      typeof raw.gems === 'number' && Number.isFinite(raw.gems) && raw.gems >= 0
        ? Math.floor(raw.gems)
        : fallback.gems,
    unlockedCosmetics: mergedCosmetics,
    rankProfile: raw.rankProfile
      ? sanitizeRankProfile(raw.rankProfile)
      : fallback.rankProfile,
    seasonProfile: raw.seasonProfile
      ? sanitizeSeasonProfile(raw.seasonProfile)
      : sanitizeSeasonProfile(fallback.seasonProfile ?? createDefaultSeasonProfile()),
    rewardsState: raw.rewardsState
      ? sanitizeRewardsState(raw.rewardsState)
      : fallback.rewardsState,
    avatar: raw.avatar
      ? sanitizeAvatarWithOwnership(raw.avatar, mergedCosmetics)
      : fallback.avatar,
    updatedAt:
      typeof raw.updatedAt === 'number' && Number.isFinite(raw.updatedAt) && raw.updatedAt > 0
        ? Math.floor(raw.updatedAt)
        : fallback.updatedAt,
  };
}

export function mergeCloudAndLocalSnapshot(
  local: CloudPlayerSnapshot,
  cloudRaw: Partial<CloudPlayerSnapshot> | null | undefined,
): CloudPlayerSnapshot {
  if (!cloudRaw || typeof cloudRaw !== 'object') {
    return local;
  }
  const cloud = sanitizeCloudPlayerSnapshot(cloudRaw, local);

  const unlockedCosmetics = sanitizeUnlockedCosmetics([
    ...local.unlockedCosmetics,
    ...cloud.unlockedCosmetics,
  ]);
  const redeemed = new Set<string>([
    ...local.rewardsState.redeemedCodes,
    ...cloud.rewardsState.redeemedCodes,
  ]);

  const preferCloud = (cloud.updatedAt ?? 0) >= (local.updatedAt ?? 0);

  return {
    playerName: preferCloud
      ? cloud.playerName
      : local.playerName !== 'SkyPlayer'
        ? local.playerName
        : cloud.playerName,
    coins: Math.max(local.coins, cloud.coins),
    gems: Math.max(local.gems, cloud.gems),
    unlockedCosmetics,
    rankProfile: {
      points: Math.max(local.rankProfile.points, cloud.rankProfile.points),
      peakPoints: Math.max(local.rankProfile.peakPoints, cloud.rankProfile.peakPoints),
      matchesPlayed: Math.max(local.rankProfile.matchesPlayed, cloud.rankProfile.matchesPlayed),
      wins: Math.max(local.rankProfile.wins, cloud.rankProfile.wins),
      totalKills: Math.max(local.rankProfile.totalKills, cloud.rankProfile.totalKills),
      totalBedsBroken: Math.max(
        local.rankProfile.totalBedsBroken,
        cloud.rankProfile.totalBedsBroken,
      ),
    },
    seasonProfile: (() => {
      const locSeason = sanitizeSeasonProfile(local.seasonProfile);
      const cldSeason = sanitizeSeasonProfile(cloud.seasonProfile);
      const claimed = new Set<number>([
        ...locSeason.claimedMilestoneLevels,
        ...cldSeason.claimedMilestoneLevels,
      ]);
      return {
        xp: Math.max(locSeason.xp, cldSeason.xp),
        claimedMilestoneLevels: [...claimed].sort((a, b) => a - b),
      };
    })(),
    rewardsState: {
      crateTickets: Math.max(local.rewardsState.crateTickets, cloud.rewardsState.crateTickets),
      redeemedCodes: [...redeemed],
      lastDailyClaimAt: Math.max(
        local.rewardsState.lastDailyClaimAt,
        cloud.rewardsState.lastDailyClaimAt,
      ),
      totalCratesOpened: Math.max(
        local.rewardsState.totalCratesOpened,
        cloud.rewardsState.totalCratesOpened,
      ),
    },
    avatar: sanitizeAvatarWithOwnership(
      preferCloud ? cloud.avatar : local.avatar,
      unlockedCosmetics,
    ),
    updatedAt: Math.max(local.updatedAt, cloud.updatedAt, Date.now()),
  };
}

export function loadAccountSnapshotCache(uid: string): Partial<CloudPlayerSnapshot> | null {
  if (!uid || typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(`${ACCOUNT_CACHE_PREFIX}${uid}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Partial<CloudPlayerSnapshot>) : null;
  } catch {
    return null;
  }
}

export function saveAccountSnapshotCache(uid: string, snapshot: CloudPlayerSnapshot): void {
  if (!uid || typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(`${ACCOUNT_CACHE_PREFIX}${uid}`, JSON.stringify(snapshot));
  } catch {
    // Ignore storage quota errors
  }
}

export function formatFirebaseAuthError(
  err: unknown,
  currentHost?: string,
): FormattedAuthError {
  const rec = (err && typeof err === 'object' ? err : {}) as {
    code?: unknown;
    message?: unknown;
  };
  const code = typeof rec.code === 'string' ? rec.code : 'auth/unknown';
  const host = currentHost?.trim() || undefined;

  if (code === 'auth/unauthorized-domain') {
    return {
      code,
      needsDomainAuth: true,
      domainToAuthorize: host,
      message: host
        ? `Domain "${host}" is not authorized in Firebase yet. Add it under Firebase Console → Authentication → Settings → Authorized domains.`
        : 'This app domain is not authorized in Firebase yet. Add it under Firebase Console → Authentication → Settings → Authorized domains.',
    };
  }
  if (code === 'auth/popup-blocked') {
    return {
      code,
      needsDomainAuth: false,
      message: 'Pop-up was blocked by your browser. Allow pop-ups for this site and click Continue with Google again.',
    };
  }
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return {
      code,
      needsDomainAuth: false,
      message: 'Google Sign-In pop-up was closed before finishing.',
    };
  }
  if (code === 'auth/operation-not-allowed') {
    return {
      code,
      needsDomainAuth: false,
      message: 'Google Sign-In is disabled in your Firebase project. Enable Google under Authentication → Sign-in method.',
    };
  }
  if (code === 'auth/network-request-failed') {
    return {
      code,
      needsDomainAuth: false,
      message: 'Network error reaching Firebase Auth. Check your connection and try again.',
    };
  }

  const rawMsg = typeof rec.message === 'string' ? rec.message.trim() : '';
  return {
    code,
    needsDomainAuth: false,
    message: rawMsg || 'Could not complete Google Sign-In. Please try again.',
  };
}
