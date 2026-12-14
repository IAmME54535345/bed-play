import React, { useEffect } from 'react';
import {
  isKitUnlocked,
  KIT_ACTIVES,
  KIT_PASSIVES,
  KIT_STARTERS,
} from '../game/kits';
import type { AvatarConfig } from '../game/avatar';
import { type ControllerStatus, getControllerButtonLabels } from '../game/gamepad';
import { GAME_MODES, MAP_THEMES } from '../game/map';
import {
  getRankedWinsRemaining,
  getRankFromPoints,
  isRankedUnlocked,
  RANKED_REQUIRED_WINS,
  type RankProfile,
} from '../game/rank';
import { formatKeyCode, type GameSettings } from '../game/settings';
import type { GameMode, KitConfig, MapThemeId } from '../game/types';
import { AvatarMiniBadge } from './AvatarModal';
import { KitIcon } from './KitIcon';
import { RankEmblemSvg } from './RankBadge';

interface Props {
  kits: KitConfig[];
  selectedKitId: string;
  selectedMode: GameMode;
  selectedMapTheme: MapThemeId;
  unlockedKitIds: string[];
  coins: number;
  avatar: AvatarConfig;
  settings: GameSettings;
  rankProfile: RankProfile;
  isRanked: boolean;
  controllerStatus: ControllerStatus;
  onSelectKit: (id: string) => void;
  onSelectMode: (mode: GameMode) => void;
  onSelectRanked: (ranked: boolean) => void;
  onCycleMapTheme: () => void;
  onUnlockKit: (id: string) => void;
  onToggleMute: () => void;
  onToggleMusic: () => void;
  onOpenAvatarModal: () => void;
  onOpenOnlineModal: () => void;
  onOpenSettingsModal: () => void;
  onOpenRankModal: () => void;
  onStartMatch: () => void;
  onClose?: () => void;
  avatarOpen: boolean;
  onlineOpen: boolean;
  settingsOpen: boolean;
  rankOpen: boolean;
}

const CoinIcon: React.FC<{ size?: number }> = ({ size = 14 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none" aria-hidden="true">
    <circle cx="10" cy="10" r="8" fill="#facc15" stroke="#b45309" strokeWidth="2" />
    <circle cx="10" cy="10" r="4.2" stroke="#b45309" strokeWidth="1.4" />
  </svg>
);

const LockIcon: React.FC = () => (
  <svg width="12" height="12" viewBox="0 0 20 20" fill="none" aria-hidden="true">
    <rect x="4" y="9" width="12" height="8" rx="2" fill="#94a3b8" stroke="#0f172a" strokeWidth="1.5" />
    <path d="M7 9V6.5a3 3 0 0 1 6 0V9" stroke="#cbd5e1" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

const MODE_LIST: GameMode[] = ['1v1', 'solo', '2v2', '3v3', '4v4'];

export const TitleScreen: React.FC<Props> = ({
  kits,
  selectedKitId,
  selectedMode,
  selectedMapTheme,
  unlockedKitIds,
  coins,
  avatar,
  settings,
  rankProfile,
  isRanked,
  controllerStatus,
  onSelectKit,
  onSelectMode,
  onSelectRanked,
  onCycleMapTheme,
  onUnlockKit,
  onToggleMute,
  onToggleMusic,
  onOpenAvatarModal,
  onOpenOnlineModal,
  onOpenSettingsModal,
  onOpenRankModal,
  onStartMatch,
  onClose,
  avatarOpen,
  onlineOpen,
  settingsOpen,
  rankOpen,
}) => {
  const rank = getRankFromPoints(rankProfile.points);
  const rankedUnlocked = isRankedUnlocked(rankProfile);
  const winsRemaining = getRankedWinsRemaining(rankProfile);
  const effectiveRanked = isRanked && rankedUnlocked;
  const rankUnlockPct = Math.min(100, Math.round((rankProfile.wins / RANKED_REQUIRED_WINS) * 100));
  const selectedKit = kits.find((k) => k.id === selectedKitId) ?? kits[0];
  const selectedUnlocked = isKitUnlocked(selectedKit, unlockedKitIds);
  const selectedPrice = selectedKit.price ?? 0;
  const canAffordSelected = coins >= selectedPrice;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (avatarOpen || onlineOpen || settingsOpen || rankOpen) return;
      if (onClose && (e.code === 'Escape' || e.code === 'Tab')) {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.code === 'Enter' || (!onClose && e.code === 'Space')) {
        e.preventDefault();
        if (selectedUnlocked) {
          onStartMatch();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [avatarOpen, onlineOpen, settingsOpen, rankOpen, selectedUnlocked, onStartMatch, onClose]);

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between pointer-events-none">
      {/* Subtle left-weighted scrim over the live sky-island world tour */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(100deg, rgba(8,14,28,0.92) 0%, rgba(8,14,28,0.72) 52%, rgba(8,14,28,0.22) 100%)',
        }}
      />

      <div className="relative z-10 flex flex-1 items-center px-6 py-8 md:px-14">
        <div className="w-full max-w-2xl pointer-events-auto">
          {/* Custom SVG Title Emblem + Avatar Customizer Button */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <svg width="56" height="56" viewBox="0 0 56 56" fill="none" aria-hidden="true">
                <rect x="4" y="4" width="48" height="48" rx="12" fill="#172540" stroke="#f59e0b" strokeWidth="2.5" />
                <rect x="12" y="27" width="32" height="14" rx="2" fill="#78350f" stroke="#0f172a" strokeWidth="2" />
                <rect x="15" y="23" width="26" height="10" rx="2" fill="#ef4444" stroke="#0f172a" strokeWidth="1.5" />
                <rect x="17" y="19" width="10" height="7" rx="1.5" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.5" />
                <path d="M35 12L42 19L39 22L32 15L35 12Z" fill="#38bdf8" stroke="#0f172a" strokeWidth="1.5" />
              </svg>
              <div>
                <h1 className="font-display text-4xl md:text-5xl font-extrabold tracking-tight text-white">
                  Skyforge Bed Wars
                </h1>
                <p className="mt-1 text-sm text-slate-300">
                  <span className="font-semibold" style={{ color: MAP_THEMES[selectedMapTheme].accentHex }}>
                    {MAP_THEMES[selectedMapTheme].name}
                  </span>{' '}
                  · {GAME_MODES[selectedMode].description} · 5 Min Matches
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                data-open-rank="true"
                onClick={onOpenRankModal}
                aria-label={
                  rankedUnlocked
                    ? `View Ranked Division: ${rank.tier.name}`
                    : `Ranked Locked: ${rankProfile.wins} of ${RANKED_REQUIRED_WINS} wins`
                }
                className="flex items-center gap-2 rounded-xl border border-slate-600/80 bg-slate-900/90 px-3 py-1.5 text-left shadow-lg hover:border-amber-400 hover:bg-slate-800 whitespace-nowrap"
              >
                <RankEmblemSvg tier={rank.tier} size={26} />
                <div className="min-w-[92px]">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-extrabold leading-tight">
                    {rankedUnlocked ? (
                      <>
                        <span style={{ color: rank.tier.glowHex }}>{rank.tier.name}</span>
                        <span className="font-mono-num text-slate-200">
                          {rank.isMaxTier && rank.unrealStanding
                            ? `#${rank.unrealStanding}`
                            : `${rank.percentInTier}%`}
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="flex items-center gap-1 text-slate-300">
                          <LockIcon />
                          Ranked
                        </span>
                        <span className="font-mono-num text-amber-300">
                          {rankProfile.wins}/{RANKED_REQUIRED_WINS}
                        </span>
                      </>
                    )}
                  </div>
                  <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full"
                      style={{
                        width: `${rankedUnlocked ? rank.percentInTier : rankUnlockPct}%`,
                        backgroundColor: rankedUnlocked ? rank.tier.accentHex : '#f59e0b',
                      }}
                    />
                  </div>
                </div>
              </button>
              <button
                type="button"
                data-title-music-toggle="true"
                onClick={onToggleMusic}
                aria-label={settings.musicEnabled ? 'Mute Background Music' : 'Enable Background Music'}
                className={`flex items-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-bold shadow-lg whitespace-nowrap transition-colors ${
                  settings.musicEnabled && !settings.muted
                    ? 'border-sky-400/60 bg-slate-900/90 text-sky-200 hover:bg-slate-800'
                    : 'border-slate-700 bg-slate-900/80 text-slate-400 hover:text-slate-200'
                }`}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M9 18V5l12-2v13" />
                  <circle cx="6" cy="18" r="3" />
                  <circle cx="18" cy="16" r="3" />
                  {(!settings.musicEnabled || settings.muted) && (
                    <line x1="3" y1="3" x2="21" y2="21" />
                  )}
                </svg>
                <span>{settings.musicEnabled && !settings.muted ? 'Music On' : 'Music Off'}</span>
              </button>
              <button
                type="button"
                data-title-mute-toggle="true"
                onClick={onToggleMute}
                aria-label={settings.muted ? 'Unmute All Audio' : 'Mute All Audio'}
                className={`flex h-[38px] w-[38px] items-center justify-center rounded-xl border shadow-lg transition-colors ${
                  settings.muted
                    ? 'border-rose-500/60 bg-rose-950/70 text-rose-200 hover:bg-rose-900/70'
                    : 'border-slate-600/80 bg-slate-900/90 text-slate-200 hover:border-amber-400 hover:bg-slate-800'
                }`}
              >
                {settings.muted ? (
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <path d="M11 5L6 9H2v6h4l5 4V5z" />
                    <line x1="23" y1="9" x2="17" y2="15" />
                    <line x1="17" y1="9" x2="23" y2="15" />
                  </svg>
                ) : (
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <path d="M11 5L6 9H2v6h4l5 4V5z" />
                    <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                    <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
                  </svg>
                )}
              </button>
              <button
                type="button"
                data-open-settings="true"
                onClick={onOpenSettingsModal}
                className="flex items-center gap-2 rounded-xl border border-slate-600/80 bg-slate-900/90 px-3.5 py-2.5 text-xs font-bold text-slate-100 shadow-lg hover:border-amber-400 hover:bg-slate-800 whitespace-nowrap"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <circle cx="12" cy="12" r="3" />
                  <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.82 1 1.48 1H21a2 2 0 1 1 0 4h-.09c-.66 0-1.22.4-1.51 1Z" />
                </svg>
                <span>Settings</span>
              </button>
              <button
                type="button"
                data-open-avatar="true"
                onClick={onOpenAvatarModal}
                className="flex items-center gap-2.5 rounded-xl border border-sky-400/50 bg-slate-900/90 px-3.5 py-2 text-xs font-bold text-slate-100 shadow-lg hover:border-sky-300 hover:bg-slate-800 whitespace-nowrap"
              >
                <AvatarMiniBadge avatar={avatar} size={28} />
                <span>Customize Avatar</span>
              </button>
              {onClose && (
                <button
                  type="button"
                  data-close-lobby-menu="true"
                  data-controller-back="true"
                  onClick={onClose}
                  className="rounded-xl border border-amber-400/70 bg-slate-900/95 px-3.5 py-2.5 text-xs font-extrabold text-amber-200 shadow-lg hover:bg-slate-800 whitespace-nowrap"
                >
                  Back to 3D Lobby [Esc]
                </button>
              )}
            </div>
          </div>

          {/* Mode & Map Selector */}
          <div className="mt-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <span className="text-xs font-semibold text-slate-300">
                Choose Mode &amp; Arena Map
              </span>
              <button
                type="button"
                data-cycle-map="true"
                onClick={onCycleMapTheme}
                className="flex items-center gap-1.5 text-xs font-bold hover:underline underline-offset-2"
                style={{ color: MAP_THEMES[selectedMapTheme].accentHex }}
              >
                <span>Map: {MAP_THEMES[selectedMapTheme].name}</span>
                <span className="text-slate-300">↻ Next Map</span>
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2" role="group" aria-label="Game Mode">
              {MODE_LIST.map((m) => {
                const spec = GAME_MODES[m];
                const active = selectedMode === m;
                const cardTheme = MAP_THEMES[active ? selectedMapTheme : spec.defaultMap];
                return (
                  <button
                    key={m}
                    type="button"
                    data-mode-pick={m}
                    onClick={() => onSelectMode(m)}
                    className={`rounded-xl border px-2.5 py-2 text-left transition-colors ${
                      active
                        ? 'border-amber-400 bg-slate-800/95 text-white'
                        : 'border-slate-700/80 bg-slate-900/80 text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-display text-xs font-extrabold tracking-tight">
                        {spec.shortLabel}
                      </span>
                      <span className="font-mono-num text-[10px] text-amber-300 shrink-0">
                        {spec.baseSize}x{spec.baseSize}
                      </span>
                    </div>
                    <div
                      className="mt-0.5 truncate text-[10px] font-semibold"
                      style={{ color: active ? cardTheme.accentHex : '#94a3b8' }}
                    >
                      {cardTheme.name}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Kit Selector */}
          <div className="mt-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
              <h2 className="text-sm font-semibold text-slate-200">
                Select & Unlock Combat Kits
              </h2>
              <div
                className="flex items-center gap-1.5 rounded-lg border border-yellow-500/40 bg-slate-950/90 px-3 py-1.5 font-mono-num text-xs font-bold text-yellow-300"
                aria-label="Bed Wars Coins Balance"
              >
                <CoinIcon size={14} />
                <span>{coins} Coins</span>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {kits.map((kit) => {
                const active = kit.id === selectedKit.id;
                const unlocked = isKitUnlocked(kit, unlockedKitIds);
                const price = kit.price ?? 0;
                return (
                  <div
                    key={kit.id}
                    className={`relative rounded-xl border transition-colors ${
                      active
                        ? unlocked
                          ? 'border-amber-400 bg-slate-800/95'
                          : 'border-sky-400 bg-slate-800/90'
                        : unlocked
                          ? 'border-slate-700/80 bg-slate-900/85 hover:border-slate-500'
                          : 'border-slate-800 bg-slate-950/85 opacity-85 hover:border-slate-600'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectKit(kit.id)}
                      className="w-full p-3 text-left"
                    >
                      <div className="flex items-center justify-between gap-1 mb-1.5">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg"
                            style={{
                              backgroundColor: 'rgba(15, 23, 42, 0.9)',
                              border: `1px solid ${kit.accentColor}`,
                            }}
                          >
                            <KitIcon iconKey={kit.iconKey} color={kit.accentColor} size={15} />
                          </span>
                          <span className="truncate text-sm font-bold text-white">
                            {kit.name}
                          </span>
                        </div>
                        {unlocked ? (
                          <span className="shrink-0 font-mono-num text-[10px] font-bold text-emerald-400">
                            {price === 0 && !kit.isCustom ? 'FREE' : 'OWNED'}
                          </span>
                        ) : (
                          <span className="flex shrink-0 items-center gap-1 font-mono-num text-[11px] font-bold text-yellow-300">
                            <LockIcon />
                            {price}
                          </span>
                        )}
                      </div>
                      <div className="truncate text-[11px] text-slate-300">
                        {KIT_PASSIVES[kit.passive].name}
                      </div>
                      <div className="truncate text-[10px] text-slate-400">
                        {KIT_STARTERS[kit.starter].description}
                      </div>
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Selected Kit Breakdown + Unlock Action */}
            <div className="mt-3 rounded-xl border border-slate-800 bg-slate-950/85 p-3.5 text-xs text-slate-300">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div>
                    <strong className="text-white">Passive Buff:</strong>{' '}
                    {KIT_PASSIVES[selectedKit.passive].name} — {KIT_PASSIVES[selectedKit.passive].description}
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-slate-400">
                    <span>
                      <strong className="text-amber-300">Active [Q]:</strong>{' '}
                      {KIT_ACTIVES[selectedKit.active].name} ({KIT_ACTIVES[selectedKit.active].cooldown}s)
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      <strong className="text-sky-300">Starting Items:</strong>{' '}
                      {KIT_STARTERS[selectedKit.starter].description}
                    </span>
                  </div>
                </div>

                {!selectedUnlocked && (
                  <button
                    type="button"
                    disabled={!canAffordSelected}
                    onClick={() => onUnlockKit(selectedKit.id)}
                    className={`flex shrink-0 items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-extrabold transition-colors whitespace-nowrap ${
                      canAffordSelected
                        ? 'bg-yellow-400 text-slate-950 hover:bg-yellow-300'
                        : 'border border-slate-700 bg-slate-900 text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    <CoinIcon size={13} />
                    <span>
                      {canAffordSelected
                        ? `Unlock ${selectedKit.name} · ${selectedPrice} Coins`
                        : `Need ${selectedPrice - coins} More Coins`}
                    </span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Casual vs Ranked Queue (Ranked unlocks at 10 Wins) */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/85 px-3 py-2">
            <div className="flex items-center gap-2" role="group" aria-label="Match Queue">
              <button
                type="button"
                data-queue-pick="casual"
                onClick={() => onSelectRanked(false)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-extrabold transition-colors ${
                  !effectiveRanked
                    ? 'border-amber-400 bg-slate-800 text-white'
                    : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500'
                }`}
              >
                Casual
              </button>
              <button
                type="button"
                data-queue-pick="ranked"
                disabled={!rankedUnlocked}
                onClick={() => onSelectRanked(true)}
                title={
                  rankedUnlocked
                    ? 'Play Ranked matches to earn RP & climb divisions'
                    : `Win ${winsRemaining} more match${winsRemaining === 1 ? '' : 'es'} to unlock Ranked`
                }
                className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-extrabold transition-colors ${
                  !rankedUnlocked
                    ? 'border-slate-800 bg-slate-950 text-slate-500 cursor-not-allowed'
                    : effectiveRanked
                      ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                      : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500'
                }`}
              >
                {!rankedUnlocked && <LockIcon />}
                <span>Ranked</span>
                {!rankedUnlocked && (
                  <span className="font-mono-num text-[11px] text-amber-300">
                    {rankProfile.wins}/{RANKED_REQUIRED_WINS} Wins
                  </span>
                )}
              </button>
            </div>
            <span className="text-[11px] text-slate-400">
              {rankedUnlocked
                ? effectiveRanked
                  ? `Ranked Active · ${rank.tier.name}`
                  : 'Ranked Unlocked · Casual wins still count'
                : `Win ${winsRemaining} more match${winsRemaining === 1 ? '' : 'es'} to unlock Ranked`}
            </span>
          </div>

          {/* Primary Play CTA */}
          <div className="mt-3 flex flex-wrap items-center gap-3">
            {selectedUnlocked ? (
              <>
                <button
                  type="button"
                  data-start="true"
                  onClick={onStartMatch}
                  className={`rounded-xl px-7 py-3.5 font-display text-lg font-extrabold shadow-lg active:scale-[0.99] transition-transform whitespace-nowrap ${
                    effectiveRanked
                      ? 'bg-sky-400 text-slate-950 hover:bg-sky-300'
                      : 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                  }`}
                >
                  {effectiveRanked ? 'Start Ranked Match' : 'Start Match'}
                </button>
                <button
                  type="button"
                  data-open-online="true"
                  onClick={onOpenOnlineModal}
                  className="rounded-xl border border-sky-400/70 bg-sky-500/20 px-6 py-3.5 font-display text-lg font-extrabold text-sky-200 shadow-lg hover:bg-sky-500/30 active:scale-[0.99] transition-transform whitespace-nowrap"
                >
                  Play Online
                </button>
                <span className="text-xs text-slate-400">
                  {effectiveRanked ? 'Ranked' : 'Casual'} · {GAME_MODES[selectedMode].shortLabel} · Kit:{' '}
                  <strong className="text-slate-200">{selectedKit.name}</strong>
                </span>
              </>
            ) : (
              <>
                <button
                  type="button"
                  disabled={!canAffordSelected}
                  onClick={() => onUnlockKit(selectedKit.id)}
                  className={`flex items-center gap-2 rounded-xl px-7 py-3.5 font-display text-lg font-extrabold shadow-lg transition-colors whitespace-nowrap ${
                    canAffordSelected
                      ? 'bg-yellow-400 text-slate-950 hover:bg-yellow-300'
                      : 'border border-slate-700 bg-slate-900 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  <CoinIcon size={18} />
                  <span>
                    {canAffordSelected
                      ? `Buy ${selectedKit.name} (${selectedPrice} Coins)`
                      : `${selectedKit.name} Locked (${selectedPrice} Coins)`}
                  </span>
                </button>
                <button
                  type="button"
                  data-open-online="true"
                  onClick={onOpenOnlineModal}
                  className="rounded-xl border border-sky-400/70 bg-sky-500/20 px-5 py-3.5 font-display text-base font-extrabold text-sky-200 shadow-lg hover:bg-sky-500/30 whitespace-nowrap"
                >
                  Play Online
                </button>
                <button
                  type="button"
                  onClick={() => onSelectKit('warrior')}
                  className="text-xs font-semibold text-amber-300 hover:text-amber-200 underline underline-offset-2"
                >
                  Equip Free Warrior Kit Instead
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Bottom flat control hint */}
      <div className="relative z-10 px-6 pb-5 md:px-14">
        {controllerStatus.connected ? (
          (() => {
            const pad = getControllerButtonLabels(controllerStatus.brand);
            return (
              <p className="inline-block rounded-lg border border-slate-800/80 bg-slate-950/75 px-3 py-1.5 text-xs text-sky-200">
                <span className="font-bold text-amber-300">{pad.brandName} Controller Active:</span>{' '}
                D-Pad / L-Stick Navigate · {pad.confirm} Select · {pad.back} Back · {pad.start} Start Match · In-Game: L-Stick Move · R-Stick Aim · Hold {pad.confirm} Jump · {pad.rt}/{pad.lt} Attack/Build · {pad.lb}/{pad.rb} Slots · {pad.alt} Inv · {pad.special} Shop
              </p>
            );
          })()
        ) : (
          <p className="inline-block rounded-lg border border-slate-800/80 bg-slate-950/75 px-3 py-1.5 text-xs text-slate-200">
            {formatKeyCode(settings.keybinds.moveForward)}
            {formatKeyCode(settings.keybinds.moveLeft)}
            {formatKeyCode(settings.keybinds.moveBackward)}
            {formatKeyCode(settings.keybinds.moveRight)} Move · {formatKeyCode(settings.keybinds.sprint)} Sprint ·{' '}
            {formatKeyCode(settings.keybinds.sneak)} Sneak · Hold {formatKeyCode(settings.keybinds.jump)} Spam-Jump · Click Attack/Mine ·
            Spam/Hold Right-Click or {formatKeyCode(settings.keybinds.altUse)} Fast-Build · 1-9 Hotbar ·{' '}
            {formatKeyCode(settings.keybinds.inventory)} Inventory · Right-Click Shopkeeper at Base ·{' '}
            {formatKeyCode(settings.keybinds.ability)} Kit Skill ·{' '}
            {formatKeyCode(settings.keybinds.camera)} Camera · Esc Pause · PlayStation &amp; Xbox Controllers Supported
          </p>
        )}
      </div>
    </div>
  );
};
