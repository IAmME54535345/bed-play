import React, { useState } from 'react';
import {
  CUSTOM_KIT_COLORS,
  CUSTOM_KIT_ICONS,
  formatCustomKitTagline,
  KIT_ACTIVES,
  KIT_PASSIVES,
  KIT_STARTERS,
} from '../game/kits';
import type {
  KitActiveId,
  KitConfig,
  KitIconKey,
  KitPassiveId,
  StarterId,
} from '../game/types';
import { KitIcon } from './KitIcon';

interface Props {
  coins: number;
  forgeCost: number;
  onClose: () => void;
  onSave: (kit: KitConfig) => void;
}

export const CustomKitModal: React.FC<Props> = ({ coins, forgeCost, onClose, onSave }) => {
  const [name, setName] = useState('Sky Warden');
  const [passive, setPassive] = useState<KitPassiveId>('rage_blade');
  const [active, setActive] = useState<KitActiveId>('instant_bridge');
  const [starter, setStarter] = useState<StarterId>('iron_blade');
  const [accentColor, setAccentColor] = useState<string>(CUSTOM_KIT_COLORS[0]);
  const [iconKey, setIconKey] = useState<KitIconKey>('crown');
  const [error, setError] = useState<string | null>(null);

  const canAfford = coins >= forgeCost;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canAfford) {
      setError(`You need ${forgeCost} Coins to forge a custom kit (${coins} owned).`);
      return;
    }
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Enter a kit name before saving.');
      return;
    }
    const kit: KitConfig = {
      id: `custom_${Date.now()}`,
      name: trimmed.slice(0, 22),
      tagline: formatCustomKitTagline(passive, active),
      accentColor,
      iconKey,
      passive,
      active,
      starter,
      price: forgeCost,
      isCustom: true,
    };
    onSave(kit);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(6, 10, 20, 0.82)' }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="custom-kit-title"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-2xl rounded-xl border border-slate-700 bg-slate-900 p-6 shadow-2xl text-slate-100 max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div>
            <h2 id="custom-kit-title" className="font-display text-2xl font-bold text-white">
              Forge Custom Kit
            </h2>
            <p className="text-sm text-slate-400">
              Costs <span className="font-mono-num font-bold text-yellow-300">{forgeCost} Coins</span> · Balance:{' '}
              <span className="font-mono-num font-bold text-white">{coins} Coins</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-sm font-medium text-slate-200 hover:bg-slate-700"
          >
            Cancel
          </button>
        </div>

        <div className="mt-5 space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="kit-name-input" className="block text-xs font-semibold text-slate-300 mb-1.5">
                Kit Name
              </label>
              <input
                id="kit-name-input"
                type="text"
                maxLength={22}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setError(null);
                }}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
                placeholder="e.g. Sky Warden"
              />
              {error && <p className="mt-1 text-xs text-rose-400">{error}</p>}
            </div>

            <div>
              <span className="block text-xs font-semibold text-slate-300 mb-1.5">
                Emblem & Accent
              </span>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  {CUSTOM_KIT_ICONS.map((ic) => (
                    <button
                      key={ic.id}
                      type="button"
                      aria-label={`Select ${ic.label} emblem`}
                      onClick={() => setIconKey(ic.id)}
                      className={`flex h-9 w-9 items-center justify-center rounded-lg border transition-colors ${
                        iconKey === ic.id
                          ? 'border-amber-400 bg-slate-800'
                          : 'border-slate-700 bg-slate-950 hover:border-slate-500'
                      }`}
                    >
                      <KitIcon iconKey={ic.id} color={accentColor} size={18} />
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-1.5">
                  {CUSTOM_KIT_COLORS.map((col) => (
                    <button
                      key={col}
                      type="button"
                      aria-label={`Select color ${col}`}
                      onClick={() => setAccentColor(col)}
                      className={`h-6 w-6 rounded-md border-2 ${
                        accentColor === col ? 'border-white scale-110' : 'border-transparent'
                      }`}
                      style={{ backgroundColor: col }}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div>
            <span className="block text-xs font-semibold text-slate-300 mb-2">
              Passive Trait
            </span>
            <div className="grid gap-2 sm:grid-cols-2">
              {Object.values(KIT_PASSIVES).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPassive(p.id)}
                  className={`rounded-lg border p-3 text-left transition-colors ${
                    passive === p.id
                      ? 'border-amber-400 bg-slate-800/90'
                      : 'border-slate-800 bg-slate-950/70 hover:border-slate-700'
                  }`}
                >
                  <div className="text-sm font-semibold text-white">{p.name}</div>
                  <div className="mt-0.5 text-xs text-slate-400">{p.description}</div>
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="block text-xs font-semibold text-slate-300 mb-2">
              Active Ability [Q]
            </span>
            <div className="grid gap-2 sm:grid-cols-2">
              {Object.values(KIT_ACTIVES).map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => setActive(a.id)}
                  className={`rounded-lg border p-3 text-left transition-colors ${
                    active === a.id
                      ? 'border-amber-400 bg-slate-800/90'
                      : 'border-slate-800 bg-slate-950/70 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-white">{a.name}</span>
                    <span className="font-mono-num text-xs text-amber-300">{a.cooldown}s CD</span>
                  </div>
                  <div className="mt-0.5 text-xs text-slate-400">{a.description}</div>
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="block text-xs font-semibold text-slate-300 mb-2">
              Starting Loadout
            </span>
            <div className="grid gap-2 sm:grid-cols-3">
              {Object.values(KIT_STARTERS).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setStarter(s.id)}
                  className={`rounded-lg border p-2.5 text-left transition-colors ${
                    starter === s.id
                      ? 'border-amber-400 bg-slate-800/90'
                      : 'border-slate-800 bg-slate-950/70 hover:border-slate-700'
                  }`}
                >
                  <div className="text-sm font-semibold text-white">{s.name}</div>
                  <div className="mt-0.5 text-xs text-slate-400">{s.description}</div>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-between gap-3 border-t border-slate-800 pt-4">
          <span className="text-xs text-slate-400">
            {canAfford
              ? `Forge cost: ${forgeCost} Coins`
              : `Earn ${forgeCost - coins} more Coins in matches to forge a custom kit.`}
          </span>
          <button
            type="submit"
            disabled={!canAfford}
            className={`rounded-lg px-5 py-2.5 text-sm font-bold whitespace-nowrap ${
              canAfford
                ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                : 'border border-slate-700 bg-slate-800 text-slate-500 cursor-not-allowed'
            }`}
          >
            {canAfford ? `Forge & Equip (${forgeCost} Coins)` : `Need ${forgeCost} Coins`}
          </button>
        </div>
      </form>
    </div>
  );
};
