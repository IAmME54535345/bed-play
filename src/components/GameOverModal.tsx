import React from 'react';
import {
  getSeasonLevelProgress,
  type MatchXpBreakdown,
  type SeasonLevelProfile,
  type SeasonXpGrantResult,
} from '../game/levels';
import {
  getRankedWinsRemaining,
  isRankedUnlocked,
  RANKED_REQUIRED_WINS,
  type RankMatchResult,
  type RankProfile,
} from '../game/rank';
import { MATCH_DURATION_SECONDS } from '../game/rules';
import type { CoinRewardBreakdown, HudSnapshot } from '../game/types';
import { RankEmblemSvg, SeasonLevelBadge } from './RankBadge';

interface Props {
  hud: HudSnapshot;
  coins: number;
  gems: number;
  reward: CoinRewardBreakdown | null;
  xpResult: SeasonXpGrantResult | null;
  xpBreakdown: MatchXpBreakdown | null;
  seasonProfile: SeasonLevelProfile;
  rankResult: RankMatchResult | null;
  rankProfile: RankProfile;
  isRanked: boolean;
  onPlayAgain: () => void;
  onTitle: () => void;
}

export const GameOverModal: React.FC<Props> = ({
  hud,
  coins,
  gems,
  reward,
  xpResult,
  xpBreakdown,
  seasonProfile,
  rankResult,
  rankProfile,
  isRanked,
  onPlayAgain,
  onTitle,
}) => {
  const isVictory = hud.outcome === 'victory';
  const clampedTime = Math.min(MATCH_DURATION_SECONDS, Math.max(0, hud.matchTime));
  const mins = String(Math.floor(clampedTime / 60)).padStart(2, '0');
  const secs = String(clampedTime % 60).padStart(2, '0');
  const rankedUnlocked = isRankedUnlocked(rankProfile);
  const winsRemaining = getRankedWinsRemaining(rankProfile);
  const unlockPct = Math.min(100, Math.round((rankProfile.wins / RANKED_REQUIRED_WINS) * 100));
  const seasonProgress = xpResult ? xpResult.newProgress : getSeasonLevelProgress(seasonProfile.xp);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(6, 10, 20, 0.84)' }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="gameover-modal-title"
    >
      <div className="w-full max-w-lg rounded-xl border border-slate-700 bg-slate-900 p-6 text-center shadow-2xl">
        <h2
          id="gameover-modal-title"
          className={`font-display text-3xl font-extrabold ${
            isVictory ? 'text-amber-400' : 'text-rose-400'
          }`}
        >
          {isVictory ? 'Victory! Skyforge Claimed' : 'Bed & Team Eliminated'}
        </h2>
        <p className="mt-1 text-sm text-slate-300">
          Map: {hud.mapName} · Match Time {mins}:{secs}
        </p>

        {isRanked && rankResult ? (
          <div className="mt-4 rounded-xl border border-sky-500/40 bg-slate-950 p-3.5 text-left">
            <div className="flex items-center gap-3">
              <RankEmblemSvg tier={rankResult.newRank.tier} size={46} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className="font-display text-lg font-extrabold"
                      style={{ color: rankResult.newRank.tier.glowHex }}
                    >
                      {rankResult.newRank.tier.name}
                    </span>
                    {rankResult.promoted && (
                      <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-extrabold uppercase text-emerald-300">
                        Rank Up!
                      </span>
                    )}
                    {rankResult.demoted && (
                      <span className="rounded bg-rose-500/20 px-1.5 py-0.5 text-[10px] font-extrabold uppercase text-rose-300">
                        Rank Down
                      </span>
                    )}
                  </div>
                  <span
                    className={`font-mono-num text-sm font-extrabold ${
                      rankResult.delta >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {rankResult.delta >= 0 ? `+${rankResult.delta}%` : `${rankResult.delta}%`}
                  </span>
                </div>

                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full border border-slate-800 bg-slate-900">
                  <div
                    className="h-full transition-all duration-300"
                    style={{
                      width: `${rankResult.newRank.percentInTier}%`,
                      backgroundColor: rankResult.newRank.tier.accentHex,
                    }}
                  />
                </div>

                <div className="mt-1.5 flex flex-wrap items-center justify-between gap-x-3 text-[11px] text-slate-400">
                  <span>
                    {rankResult.newRank.isMaxTier && rankResult.newRank.unrealStanding
                      ? `Unreal Global #${rankResult.newRank.unrealStanding}`
                      : `${rankResult.newRank.percentInTier}%${
                          rankResult.newRank.nextTier
                            ? ` (${rankResult.newRank.pointsToNext}% to ${rankResult.newRank.nextTier.name})`
                            : ''
                        }`}
                  </span>
                  <span className="font-mono-num text-[10px] text-slate-400">
                    Win/Loss {rankResult.breakdown.placement >= 0 ? '+' : ''}
                    {rankResult.breakdown.placement}% · Kills +{rankResult.breakdown.kills + rankResult.breakdown.finalKills}% · Beds +{rankResult.breakdown.bedsBroken}%
                  </span>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-4 rounded-xl border border-slate-700/80 bg-slate-950 p-3.5 text-left">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className={`font-extrabold ${rankedUnlocked ? 'text-emerald-300' : 'text-amber-300'}`}>
                {rankedUnlocked
                  ? 'Ranked Mode Unlocked!'
                  : `Ranked Unlock Progress (${rankProfile.wins}/${RANKED_REQUIRED_WINS} Wins)`}
              </span>
              <span className="font-mono-num text-slate-300">
                {rankedUnlocked
                  ? 'Switch to Ranked on Lobby'
                  : `${winsRemaining} more win${winsRemaining === 1 ? '' : 's'} needed`}
              </span>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full border border-slate-800 bg-slate-900">
              <div
                className="h-full transition-all duration-300"
                style={{
                  width: `${unlockPct}%`,
                  backgroundColor: rankedUnlocked ? '#10b981' : '#f59e0b',
                }}
              />
            </div>
          </div>
        )}

        {reward && (
          <div className="mt-3 rounded-lg border border-yellow-500/40 bg-slate-950 p-3 text-left">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-yellow-300">
                Match Rewards
              </span>
              <div className="flex items-center gap-3 font-mono-num text-sm font-extrabold">
                <span className="text-yellow-300">+{reward.total} Coins</span>
                <span className="text-cyan-300">+{reward.gemsEarned} Gems</span>
              </div>
            </div>
            <div className="mt-1.5 grid grid-cols-2 gap-x-4 gap-y-0.5 text-[11px] text-slate-400">
              <span>Match Bonus: +{reward.participationCoins}c</span>
              <span>Victory Bonus: +{reward.victoryCoins}c</span>
              <span>Kills: +{reward.killsCoins}c</span>
              <span>Final Kills: +{reward.finalKillsCoins}c</span>
              <span>Beds Broken: +{reward.bedsCoins}c</span>
              <span className="font-mono-num font-bold text-slate-200">
                Vault: {coins}c · {gems}g
              </span>
            </div>
          </div>
        )}

        {/* Fortnite-Style Season XP Card */}
        <div
          data-gameover-xp="true"
          className="mt-3 rounded-xl border bg-slate-950 p-3 text-left"
          style={{ borderColor: `${seasonProgress.band.accentHex}70` }}
        >
          <div className="flex items-center gap-3">
            <SeasonLevelBadge level={seasonProgress.level} size={42} />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className="font-display text-sm font-extrabold"
                    style={{ color: seasonProgress.band.trimHex }}
                  >
                    {xpResult && xpResult.levelsGained > 0
                      ? `LVL ${xpResult.previousProgress.level} → LVL ${seasonProgress.level}`
                      : `Season LVL ${seasonProgress.level}`}
                  </span>
                  {xpResult && xpResult.levelsGained > 0 && (
                    <span className="rounded bg-emerald-400 px-1.5 py-0.5 text-[10px] font-extrabold uppercase text-slate-950">
                      Level Up!
                    </span>
                  )}
                </div>
                <span className="font-mono-num text-xs font-extrabold text-sky-300">
                  +{xpResult?.xpAdded ?? xpBreakdown?.totalXp ?? 0} XP
                </span>
              </div>

              <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full border border-slate-800 bg-slate-900">
                <div
                  className="h-full transition-all duration-300"
                  style={{
                    width: `${seasonProgress.percent}%`,
                    backgroundColor: seasonProgress.band.accentHex,
                  }}
                />
              </div>

              <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-400">
                <span>
                  {seasonProgress.xpIntoLevel} / {seasonProgress.xpForNextLevel} XP ({seasonProgress.band.label})
                </span>
                {xpBreakdown && (
                  <span className="font-mono-num">
                    Match +{xpBreakdown.participationXp} · Win +{xpBreakdown.victoryXp} · Combat +{xpBreakdown.killsXp + xpBreakdown.finalKillsXp + xpBreakdown.bedsXp}
                  </span>
                )}
              </div>

              {xpResult && xpResult.levelsGained > 0 && (
                <div className="mt-1.5 rounded bg-emerald-950/50 px-2 py-1 text-[10px] font-bold text-emerald-300">
                  Level Up Bonus: +{xpResult.coinsAwarded}c · +{xpResult.gemsAwarded}g
                  {xpResult.crateTicketsAwarded > 0 ? ` · +${xpResult.crateTicketsAwarded} Crate Ticket` : ''}
                  {xpResult.unlockedMilestones.length > 0
                    ? ` (${xpResult.unlockedMilestones.map((m) => m.name).join(', ')})`
                    : ''}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5 text-left">
          <div className="rounded-lg border border-slate-800 bg-slate-950 p-3">
            <div className="text-xs text-slate-400">Beds Destroyed</div>
            <div className="font-mono-num text-xl font-bold text-white">
              {hud.stats.bedsBroken} / {Math.max(1, hud.teams.length - 1)}
            </div>
          </div>
          <div className="rounded-lg border border-slate-800 bg-slate-950 p-3">
            <div className="text-xs text-slate-400">Eliminations</div>
            <div className="font-mono-num text-xl font-bold text-white">
              {hud.stats.kills}{' '}
              <span className="text-xs font-normal text-amber-300">
                ({hud.stats.finalKills} Final)
              </span>
            </div>
          </div>
          <div className="rounded-lg border border-slate-800 bg-slate-950 p-3">
            <div className="text-xs text-slate-400">Blocks Placed</div>
            <div className="font-mono-num text-xl font-bold text-white">
              {hud.stats.blocksPlaced}
            </div>
          </div>
          <div className="rounded-lg border border-slate-800 bg-slate-950 p-3">
            <div className="text-xs text-slate-400">Deaths</div>
            <div className="font-mono-num text-xl font-bold text-white">
              {hud.stats.deaths}
            </div>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-center gap-3">
          <button
            type="button"
            data-start="true"
            onClick={onPlayAgain}
            className="flex-1 rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-400"
          >
            {hud.onlineRoomCode ? 'Return to Room' : 'Play Again'}
          </button>
          <button
            type="button"
            data-controller-back="true"
            onClick={onTitle}
            className="flex-1 rounded-lg border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-700"
          >
            Back to Lobby ({coins}c)
          </button>
        </div>
      </div>
    </div>
  );
};
