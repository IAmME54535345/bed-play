import React, { useEffect } from 'react';
import {
  CUSTOM_KIT_FORGE_COST,
  isKitUnlocked,
  KIT_ACTIVES,
  KIT_PASSIVES,
  KIT_STARTERS,
} from '../game/kits';
import type { AvatarConfig } from '../game/avatar';
import type { KitConfig } from '../game/types';
import { AvatarMiniBadge } from './AvatarModal';
import { KitIcon } from './KitIcon';

interface Props {
  kits: KitConfig[];
  selectedKitId: string;
  unlockedKitIds: string[];
  coins: number;
  avatar: AvatarConfig;
  onSelectKit: (id: string) => void;
  onUnlockKit: (id: string) => void;
  onDeleteCustomKit: (id: string) => void;
  onOpenKitForge: () => void;
  onOpenAvatarModal: () => void;
  onOpenOnlineModal: () => void;
  onStartMatch: () => void;
  forgeOpen: boolean;
  avatarOpen: boolean;
  onlineOpen: boolean;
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

export const TitleScreen: React.FC<Props> = ({
  kits,
  selectedKitId,
  unlockedKitIds,
  coins,
  avatar,
  onSelectKit,
  onUnlockKit,
  onDeleteCustomKit,
  onOpenKitForge,
  onOpenAvatarModal,
  onOpenOnlineModal,
  onStartMatch,
  forgeOpen,
  avatarOpen,
  onlineOpen,
}) => {
  const selectedKit = kits.find((k) => k.id === selectedKitId) ?? kits[0];
  const selectedUnlocked = isKitUnlocked(selectedKit, unlockedKitIds);
  const selectedPrice = selectedKit.price ?? 0;
  const canAffordSelected = coins >= selectedPrice;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (forgeOpen || avatarOpen || onlineOpen) return;
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        if (selectedUnlocked) {
          onStartMatch();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [forgeOpen, avatarOpen, onlineOpen, selectedUnlocked, onStartMatch]);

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
                  4 Sky Islands · Guard Your Bed · Earn Coins to Unlock Kits
                </p>
              </div>
            </div>

            <button
              type="button"
              data-open-avatar="true"
              onClick={onOpenAvatarModal}
              className="flex items-center gap-2.5 rounded-xl border border-sky-400/50 bg-slate-900/90 px-3.5 py-2 text-xs font-bold text-slate-100 shadow-lg hover:border-sky-300 hover:bg-slate-800 whitespace-nowrap"
            >
              <AvatarMiniBadge avatar={avatar} size={28} />
              <span>Customize Avatar</span>
            </button>
          </div>

          {/* Kit Selector */}
          <div className="mt-6">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h2 className="text-sm font-semibold text-slate-200">
                Select & Unlock Combat Kits
              </h2>
              <div className="flex items-center gap-2.5">
                <div
                  className="flex items-center gap-1.5 rounded-lg border border-yellow-500/40 bg-slate-950/90 px-3 py-1.5 font-mono-num text-xs font-bold text-yellow-300"
                  aria-label="Bed Wars Coins Balance"
                >
                  <CoinIcon size={14} />
                  <span>{coins} Coins</span>
                </div>
                <button
                  type="button"
                  onClick={onOpenKitForge}
                  className="flex items-center gap-1.5 rounded-lg border border-amber-400/60 bg-amber-500/15 px-3 py-1.5 text-xs font-semibold text-amber-300 hover:bg-amber-500/25 whitespace-nowrap"
                >
                  <span>+ Forge Custom Kit</span>
                  <span className="font-mono-num text-yellow-200">({CUSTOM_KIT_FORGE_COST})</span>
                </button>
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
                    {kit.isCustom && (
                      <button
                        type="button"
                        onClick={() => onDeleteCustomKit(kit.id)}
                        aria-label={`Delete custom kit ${kit.name}`}
                        className="absolute right-2 bottom-2 rounded px-1.5 py-0.5 text-xs text-slate-400 hover:bg-slate-700 hover:text-rose-300"
                      >
                        ×
                      </button>
                    )}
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

          {/* Primary Play CTA */}
          <div className="mt-5 flex flex-wrap items-center gap-3">
            {selectedUnlocked ? (
              <>
                <button
                  type="button"
                  data-start="true"
                  onClick={onStartMatch}
                  className="rounded-xl bg-amber-500 px-7 py-3.5 font-display text-lg font-extrabold text-slate-950 shadow-lg hover:bg-amber-400 active:scale-[0.99] transition-transform whitespace-nowrap"
                >
                  Start Match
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
                  Kit: <strong className="text-slate-200">{selectedKit.name}</strong> · Enter/Space for Solo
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
        <p className="text-xs text-slate-400">
          WASD Move · Ctrl Sprint · Shift Sneak/Bridge · Space Jump · Click Attack/Mine · Right-Click/F Place/Block · 1-9 Hotbar · F5 Camera · Q Kit Skill · B Shop · U Upgrades · Esc Pause
        </p>
      </div>
    </div>
  );
};
