import React, { useEffect } from 'react';
import { GAME_MODES, MAP_THEMES } from '../game/map';
import {
  getRankedWinsRemaining,
  isRankedUnlocked,
  RANKED_REQUIRED_WINS,
  type RankProfile,
} from '../game/rank';
import type { GameMode, MapChoice } from '../game/types';

interface Props {
  coins: number;
  gems: number;
  selectedMode: GameMode;
  selectedMapChoice: MapChoice;
  rankProfile: RankProfile;
  isRanked: boolean;
  hasRankedAccess: boolean;
  onSelectMode: (mode: GameMode) => void;
  onCycleMapTheme: () => void;
  onSelectRanked: (ranked: boolean) => void;
  onOpenCosmetics?: () => void;
  onConfirmPlay: () => void;
  onClose: () => void;
}

const MODE_OPTIONS: Array<{ id: GameMode; label: string }> = [
  { id: '1v1', label: '1v1' },
  { id: 'solo', label: 'Solo' },
  { id: '2v2', label: 'Duos' },
  { id: '3v3', label: 'Trios' },
  { id: '4v4', label: 'Squads' },
];

export const KitSelectModal: React.FC<Props> = ({
  coins,
  gems,
  selectedMode,
  selectedMapChoice,
  rankProfile,
  isRanked,
  hasRankedAccess,
  onSelectMode,
  onCycleMapTheme,
  onSelectRanked,
  onOpenCosmetics,
  onConfirmPlay,
  onClose,
}) => {
  const modeSpec = GAME_MODES[selectedMode];
  const mapDisplay =
    selectedMapChoice === 'random'
      ? { name: 'Random', accentHex: '#38bdf8' }
      : MAP_THEMES[selectedMapChoice];
  const rankedUnlocked = isRankedUnlocked(rankProfile);
  const winsRemaining = getRankedWinsRemaining(rankProfile);
  const effectiveRanked = isRanked && (rankedUnlocked || hasRankedAccess);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.code === 'Enter') {
        e.preventDefault();
        onConfirmPlay();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, onConfirmPlay]);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(6, 10, 20, 0.84)' }}
      data-kit-select-modal="true"
      data-play-launcher-modal="true"
    >
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border-2 border-amber-400/70 bg-slate-950 shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 bg-slate-900/90 px-5 py-3.5">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded bg-amber-400 px-2 py-0.5 font-mono-num text-[10px] font-extrabold uppercase tracking-wider text-slate-950">
                Choose Mode &amp; Map
              </span>
              <h2 className="font-display text-xl font-extrabold tracking-tight text-white">
                Ready to Battle
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-slate-300">
              {effectiveRanked ? (
                <span className="font-bold text-sky-300">Ranked</span>
              ) : (
                <span className="font-bold text-amber-300">Casual</span>
              )}{' '}
              · {modeSpec.shortLabel} ·{' '}
              <span style={{ color: mapDisplay.accentHex }}>{mapDisplay.name}</span> · Equal Gear
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="rounded-lg border border-yellow-500/50 bg-slate-950 px-3 py-1.5 font-mono-num text-xs font-extrabold text-yellow-300">
              {coins} Coins
            </div>
            <div className="rounded-lg border border-cyan-400/50 bg-slate-950 px-3 py-1.5 font-mono-num text-xs font-extrabold text-cyan-300">
              {gems} Gems
            </div>
            <button
              type="button"
              data-close-kit-select="true"
              data-controller-back="true"
              onClick={onClose}
              className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-bold text-slate-200 hover:border-slate-500 hover:text-white"
            >
              Back
            </button>
          </div>
        </div>

        {/* Mode Grid */}
        <div className="space-y-4 overflow-y-auto p-5">
          <div>
            <div className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">
              Select Team Mode
            </div>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
              {MODE_OPTIONS.map((m) => {
                const active = selectedMode === m.id;
                const spec = GAME_MODES[m.id];
                return (
                  <button
                    key={m.id}
                    type="button"
                    data-play-mode={m.id}
                    onClick={() => onSelectMode(m.id)}
                    className={`rounded-xl border-2 p-3 text-left transition-colors ${
                      active
                        ? 'border-amber-400 bg-slate-800 text-white'
                        : 'border-slate-800 bg-slate-900/90 text-slate-300 hover:border-slate-600 hover:text-white'
                    }`}
                  >
                    <div className="font-display text-base font-extrabold">{m.label}</div>
                    <div className="mt-1 text-[11px] text-slate-400">{spec.description}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Map & Queue */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Arena Map
              </div>
              <div className="mt-2 flex items-center justify-between gap-2">
                <span
                  className="font-display text-base font-extrabold"
                  style={{ color: mapDisplay.accentHex }}
                >
                  {mapDisplay.name}
                </span>
                <button
                  type="button"
                  data-play-cycle-map="true"
                  onClick={onCycleMapTheme}
                  className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-bold text-slate-200 hover:border-amber-400"
                >
                  Switch Map ↻
                </button>
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Match Queue
              </div>
              <div className="mt-2 flex items-center gap-2">
                <button
                  type="button"
                  data-play-queue="casual"
                  onClick={() => onSelectRanked(false)}
                  className={`flex-1 rounded-lg px-3 py-1.5 text-xs font-extrabold ${
                    !effectiveRanked
                      ? 'bg-amber-400 text-slate-950'
                      : 'border border-slate-700 bg-slate-950 text-slate-300 hover:text-white'
                  }`}
                >
                  Casual
                </button>
                <button
                  type="button"
                  data-play-queue="ranked"
                  disabled={!rankedUnlocked && !hasRankedAccess}
                  title={
                    rankedUnlocked || hasRankedAccess
                      ? 'Ranked Queue'
                      : `Win ${winsRemaining} more match${winsRemaining === 1 ? '' : 'es'} (${rankProfile.wins}/${RANKED_REQUIRED_WINS})`
                  }
                  onClick={() => onSelectRanked(true)}
                  className={`flex-1 rounded-lg px-3 py-1.5 text-xs font-extrabold ${
                    !rankedUnlocked && !hasRankedAccess
                      ? 'border border-slate-800 bg-slate-950 text-slate-600 cursor-not-allowed'
                      : effectiveRanked
                        ? 'bg-sky-400 text-slate-950'
                        : 'border border-slate-700 bg-slate-950 text-slate-300 hover:text-white'
                  }`}
                >
                  {rankedUnlocked || hasRankedAccess
                    ? 'Ranked'
                    : `Ranked (${rankProfile.wins}/${RANKED_REQUIRED_WINS}W)`}
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sky-500/30 bg-sky-950/20 px-4 py-3 text-xs text-slate-300">
            <div>
              <strong className="text-sky-300">Fair Play Arena:</strong> Every player spawns with
              equal gear (Wood Sword + 8 Team Wool). Spend Coins &amp; Gems on outfits, headgear,
              and capes in the Cosmetics Shop!
            </div>
            {onOpenCosmetics && (
              <button
                type="button"
                data-open-cosmetics-from-play="true"
                onClick={onOpenCosmetics}
                className="shrink-0 rounded-lg border border-sky-400/60 bg-sky-500/15 px-3 py-1.5 text-xs font-extrabold text-sky-200 hover:bg-sky-500/25"
              >
                Cosmetics Shop
              </button>
            )}
          </div>
        </div>

        {/* Bottom Deploy CTA */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-800 bg-slate-900 px-5 py-3.5">
          <div className="text-xs text-slate-300">
            <strong className="text-white">{modeSpec.label}</strong> ·{' '}
            <span style={{ color: mapDisplay.accentHex }}>{mapDisplay.name}</span> ·{' '}
            <span className="text-slate-400">Starter: Wood Sword + 8 Team Wool</span>
          </div>

          <button
            type="button"
            data-confirm-kit-play="true"
            data-controller-start="true"
            onClick={onConfirmPlay}
            className={`rounded-xl px-8 py-3 font-display text-base font-extrabold shadow-lg transition-transform active:scale-[0.98] whitespace-nowrap ${
              effectiveRanked
                ? 'bg-sky-400 text-slate-950 hover:bg-sky-300'
                : 'bg-emerald-400 text-slate-950 hover:bg-emerald-300'
            }`}
          >
            {effectiveRanked
              ? `Play Ranked · ${modeSpec.shortLabel}`
              : `Play ${modeSpec.shortLabel}`}
          </button>
        </div>
      </div>
    </div>
  );
};
