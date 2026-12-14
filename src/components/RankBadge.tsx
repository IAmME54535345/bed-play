import React, { useEffect } from 'react';
import {
  getRankedWinsRemaining,
  getRankFromPoints,
  isRankedUnlocked,
  RANK_TIERS,
  RANKED_REQUIRED_WINS,
  type RankProfile,
  type RankTierDef,
} from '../game/rank';

interface EmblemProps {
  tier: RankTierDef;
  size?: number;
}

export const RankEmblemSvg: React.FC<EmblemProps> = ({ tier, size = 32 }) => {
  const isPrestige =
    tier.group === 'elite' || tier.group === 'champion' || tier.group === 'unreal';
  const showWings =
    tier.group === 'gold' ||
    tier.group === 'platinum' ||
    tier.group === 'diamond' ||
    isPrestige;
  const roman = tier.division === 1 ? 'I' : tier.division === 2 ? 'II' : tier.division === 3 ? 'III' : '';

  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true">
      {/* Outer angular Fortnite-inspired wings for Gold+ ranks */}
      {showWings && (
        <>
          <path
            d="M7 13L2 10L4 19L8 21Z"
            fill={tier.accentHex}
            stroke="#0f172a"
            strokeWidth="1.2"
          />
          <path
            d="M33 13L38 10L36 19L32 21Z"
            fill={tier.accentHex}
            stroke="#0f172a"
            strokeWidth="1.2"
          />
        </>
      )}

      {/* Main Crest Shield */}
      <path
        d="M20 4L32 9.5V20.5C32 27.8 26.8 33.4 20 36C13.2 33.4 8 27.8 8 20.5V9.5L20 4Z"
        fill={tier.primaryHex}
        stroke={tier.glowHex}
        strokeWidth="2"
      />
      <path
        d="M20 7.2L29 11.4V20.4C29 26.1 25.1 30.5 20 32.7C14.9 30.5 11 26.1 11 20.4V11.4L20 7.2Z"
        fill="#0f172a"
        fillOpacity="0.45"
      />

      {/* Top Crown / Star Accent for Prestige Tiers */}
      {tier.group === 'unreal' ? (
        <>
          <polygon
            points="20,9 23.2,16.5 30,19.5 23.2,22.5 20,30 16.8,22.5 10,19.5 16.8,16.5"
            fill={tier.glowHex}
            stroke="#0f172a"
            strokeWidth="1.2"
          />
          <circle cx="20" cy="19.5" r="3" fill="#ffffff" />
        </>
      ) : tier.group === 'champion' ? (
        <>
          <path
            d="M13 24L15.5 14L20 18.5L24.5 14L27 24H13Z"
            fill={tier.glowHex}
            stroke="#0f172a"
            strokeWidth="1.2"
          />
          <circle cx="20" cy="11.5" r="2.2" fill={tier.accentHex} />
        </>
      ) : tier.group === 'elite' ? (
        <polygon
          points="20,10 26.5,19.5 20,29 13.5,19.5"
          fill={tier.accentHex}
          stroke={tier.glowHex}
          strokeWidth="1.5"
        />
      ) : (
        <>
          {/* Center chevron & Roman division marker */}
          <path
            d="M14 14L20 10.5L26 14"
            stroke={tier.glowHex}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <text
            x="20"
            y="25.5"
            textAnchor="middle"
            fill="#ffffff"
            fontSize="10.5"
            fontWeight="800"
            fontFamily="monospace"
          >
            {roman}
          </text>
        </>
      )}
    </svg>
  );
};

interface ModalProps {
  profile: RankProfile;
  onClose: () => void;
}

export const RankModal: React.FC<ModalProps> = ({ profile, onClose }) => {
  const current = getRankFromPoints(profile.points);
  const peak = getRankFromPoints(profile.peakPoints);
  const rankedUnlocked = isRankedUnlocked(profile);
  const winsRemaining = getRankedWinsRemaining(profile);
  const unlockPct = Math.min(100, Math.round((profile.wins / RANKED_REQUIRED_WINS) * 100));
  const winRate =
    profile.matchesPlayed > 0
      ? Math.round((profile.wins / profile.matchesPlayed) * 100)
      : 0;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(6, 10, 20, 0.84)' }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="rank-modal-title"
    >
      <div className="w-full max-w-4xl rounded-xl border border-slate-700 bg-slate-900 p-5 shadow-2xl text-slate-100 max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-800 pb-3.5 mb-4">
          <div className="flex items-center gap-3">
            <RankEmblemSvg tier={current.tier} size={46} />
            <div>
              <h2 id="rank-modal-title" className="font-display text-2xl font-bold text-white">
                Ranked Bed Wars Division
              </h2>
              <p className="text-xs text-slate-400">
                Earn Rank % with wins, eliminations, final kills, and beds destroyed
              </p>
            </div>
          </div>
          <button
            type="button"
            data-controller-back="true"
            onClick={onClose}
            className="rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-slate-700"
          >
            Close [Esc]
          </button>
        </div>

        <div className="space-y-4 overflow-y-auto pr-1">
          {/* Ranked Mode Unlock Gate */}
          <div
            className={`rounded-xl border p-3.5 ${
              rankedUnlocked
                ? 'border-emerald-500/40 bg-emerald-950/30'
                : 'border-amber-500/40 bg-amber-950/25'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className={`font-extrabold ${rankedUnlocked ? 'text-emerald-300' : 'text-amber-300'}`}>
                {rankedUnlocked
                  ? `Ranked Mode Unlocked (${profile.wins} Wins)`
                  : `Ranked Locked — Win ${RANKED_REQUIRED_WINS} Matches to Unlock (${profile.wins}/${RANKED_REQUIRED_WINS})`}
              </span>
              <span className="font-mono-num text-slate-300">
                {rankedUnlocked
                  ? 'Eligible for Ranked Queue'
                  : `${winsRemaining} win${winsRemaining === 1 ? '' : 's'} remaining`}
              </span>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full border border-slate-800 bg-slate-950">
              <div
                className="h-full transition-all duration-300"
                style={{
                  width: `${unlockPct}%`,
                  backgroundColor: rankedUnlocked ? '#10b981' : '#f59e0b',
                }}
              />
            </div>
          </div>

          {/* Current Rank Progress & Career Stats */}
          <div className="grid gap-3 md:grid-cols-2">
            <div className="rounded-xl border border-slate-800 bg-slate-950/90 p-4 flex items-center gap-4">
              <RankEmblemSvg tier={current.tier} size={64} />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <span
                    className="font-display text-2xl font-extrabold"
                    style={{ color: current.tier.glowHex }}
                  >
                    {current.tier.name}
                  </span>
                  <span className="font-mono-num text-sm font-bold text-white">
                    {current.isMaxTier && current.unrealStanding
                      ? `#${current.unrealStanding} Global`
                      : `${current.percentInTier}%`}
                  </span>
                </div>
                <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full border border-slate-800 bg-slate-900">
                  <div
                    className="h-full transition-all duration-300"
                    style={{
                      width: `${current.percentInTier}%`,
                      backgroundColor: current.tier.accentHex,
                    }}
                  />
                </div>
                <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-400">
                  <span>
                    {current.nextTier
                      ? `${current.pointsToNext}% to ${current.nextTier.name}`
                      : 'Highest Rank Achieved'}
                  </span>
                  <span className="font-mono-num text-slate-300">
                    Peak: {peak.tier.name}
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <div className="rounded-xl border border-slate-800 bg-slate-950/90 p-3 text-center">
                <div className="text-[11px] text-slate-400">Matches</div>
                <div className="mt-1 font-mono-num text-xl font-extrabold text-white">
                  {profile.matchesPlayed}
                </div>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-950/90 p-3 text-center">
                <div className="text-[11px] text-slate-400">Wins</div>
                <div className="mt-1 font-mono-num text-xl font-extrabold text-amber-300">
                  {profile.wins}
                </div>
                <div className="text-[10px] text-slate-500">{winRate}% Win</div>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-950/90 p-3 text-center">
                <div className="text-[11px] text-slate-400">Eliminations</div>
                <div className="mt-1 font-mono-num text-xl font-extrabold text-emerald-300">
                  {profile.totalKills}
                </div>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-950/90 p-3 text-center">
                <div className="text-[11px] text-slate-400">Beds Broken</div>
                <div className="mt-1 font-mono-num text-xl font-extrabold text-sky-300">
                  {profile.totalBedsBroken}
                </div>
              </div>
            </div>
          </div>

          {/* 18-Tier Progression Ladder */}
          <div className="rounded-xl border border-slate-800 bg-slate-950/85 p-3.5">
            <div className="mb-2.5 flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-300">
                All 18 Ranked Divisions
              </span>
              <span className="text-[11px] text-slate-400">
                Win +38% · Bed +18% · Final Kill +12% · Elim +7%
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
              {RANK_TIERS.map((tier, idx) => {
                const isCurrent = idx === current.index;
                const unlocked = idx <= current.index;
                return (
                  <div
                    key={tier.id}
                    className={`flex flex-col items-center rounded-lg border p-2 text-center transition-colors ${
                      isCurrent
                        ? 'border-amber-400 bg-slate-800/95 shadow-lg'
                        : unlocked
                          ? 'border-slate-700 bg-slate-900/90'
                          : 'border-slate-800/80 bg-slate-950/70 opacity-60'
                    }`}
                  >
                    <RankEmblemSvg tier={tier} size={34} />
                    <div
                      className="mt-1 text-xs font-bold truncate max-w-full"
                      style={{ color: isCurrent || unlocked ? tier.glowHex : '#94a3b8' }}
                    >
                      {tier.name}
                    </div>
                    <div className="font-mono-num text-[10px] text-slate-400">
                      {isCurrent
                        ? 'CURRENT'
                        : `${tier.minPoints} RP`}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
