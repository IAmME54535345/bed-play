import React from 'react';
import {
  getRankedWinsRemaining,
  isRankedUnlocked,
  RANKED_REQUIRED_WINS,
  type RankMatchResult,
  type RankProfile,
} from '../game/rank';
import { MATCH_DURATION_SECONDS } from '../game/rules';
import type { CoinRewardBreakdown, HudSnapshot } from '../game/types';
import { RankEmblemSvg } from './RankBadge';

interface Props {
  hud: HudSnapshot;
  coins: number;
  reward: CoinRewardBreakdown | null;
  rankResult: RankMatchResult | null;
  rankProfile: RankProfile;
  isRanked: boolean;
  onPlayAgain: () => void;
  onTitle: () => void;
}

export const GameOverModal: React.FC<Props> = ({
  hud,
  coins,
  reward,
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
          Kit: {hud.kitName} · Match Time {mins}:{secs}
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
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-yellow-300">
                Coins Earned
              </span>
              <span className="font-mono-num text-base font-extrabold text-yellow-300">
                +{reward.total} Coins
              </span>
            </div>
            <div className="mt-1.5 grid grid-cols-2 gap-x-4 gap-y-0.5 text-[11px] text-slate-400">
              <span>Match Bonus: +{reward.participationCoins}</span>
              <span>Victory Bonus: +{reward.victoryCoins}</span>
              <span>Kills: +{reward.killsCoins}</span>
              <span>Final Kills: +{reward.finalKillsCoins}</span>
              <span>Beds Broken: +{reward.bedsCoins}</span>
              <span className="font-mono-num font-bold text-slate-200">
                Total: {coins} Coins
              </span>
            </div>
          </div>
        )}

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
