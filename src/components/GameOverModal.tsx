import React from 'react';
import type { CoinRewardBreakdown, HudSnapshot } from '../game/types';

interface Props {
  hud: HudSnapshot;
  coins: number;
  reward: CoinRewardBreakdown | null;
  onPlayAgain: () => void;
  onTitle: () => void;
}

export const GameOverModal: React.FC<Props> = ({
  hud,
  coins,
  reward,
  onPlayAgain,
  onTitle,
}) => {
  const isVictory = hud.outcome === 'victory';
  const mins = String(Math.floor(hud.matchTime / 60)).padStart(2, '0');
  const secs = String(hud.matchTime % 60).padStart(2, '0');

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(6, 10, 20, 0.84)' }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="gameover-modal-title"
    >
      <div className="w-full max-w-md rounded-xl border border-slate-700 bg-slate-900 p-6 text-center shadow-2xl">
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

        {reward && (
          <div className="mt-4 rounded-lg border border-yellow-500/40 bg-slate-950 p-3 text-left">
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
              {hud.stats.bedsBroken} / 3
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
            onClick={onTitle}
            className="flex-1 rounded-lg border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-700"
          >
            Kit Shop ({coins}c)
          </button>
        </div>
      </div>
    </div>
  );
};
