import React, { useEffect, useState } from 'react';
import {
  getNextTrapCost,
  getToolUpgradeInfo,
  SHOP_ITEMS,
  TEAM_TRAPS,
  TEAM_UPGRADES,
} from '../game/shop';
import type {
  HudSnapshot,
  ResourceType,
  ShopCategory,
  ShopItem,
  TeamUpgradeId,
  TrapId,
} from '../game/types';

interface Props {
  hud: HudSnapshot;
  onBuyItem: (itemId: string) => { ok: boolean; reason?: string };
  onBuyUpgrade: (upgradeId: TeamUpgradeId) => { ok: boolean; reason?: string };
  onBuyTrap: (trapId: TrapId) => { ok: boolean; reason?: string };
  onSwitchMode: (mode: 'items' | 'upgrades') => void;
  onClose: () => void;
}

const ITEM_TABS: Array<{ id: ShopCategory; label: string }> = [
  { id: 'quick_buy', label: 'Quick Buy' },
  { id: 'blocks', label: 'Blocks' },
  { id: 'melee', label: 'Melee' },
  { id: 'armor', label: 'Armor' },
  { id: 'tools', label: 'Tools' },
  { id: 'ranged', label: 'Ranged' },
  { id: 'potions', label: 'Potions' },
  { id: 'utility', label: 'Utility' },
];

const COST_COLOR: Record<ResourceType, string> = {
  iron: 'text-slate-200',
  gold: 'text-yellow-300',
  diamond: 'text-sky-300',
  emerald: 'text-emerald-300',
};

const ARMOR_RANK: Record<string, number> = { leather: 0, chain: 1, iron: 2, diamond: 3 };
const SWORD_RANK: Record<string, number> = { wood: 0, stone: 1, iron: 2, diamond: 3 };

export const ShopModal: React.FC<Props> = ({
  hud,
  onBuyItem,
  onBuyUpgrade,
  onBuyTrap,
  onSwitchMode,
  onClose,
}) => {
  const [itemTab, setItemTab] = useState<ShopCategory>('quick_buy');
  const [feedback, setFeedback] = useState<string | null>(null);

  const redTeam = hud.teams.find((t) => t.id === 'red')!;
  const isUpgrades = hud.shopMode === 'upgrades';
  const nextTrapCost = getNextTrapCost(redTeam);

  useEffect(() => {
    setFeedback(null);
  }, [hud.shopMode]);

  const handleBuy = (id: string) => {
    if (!hud.nearShop) {
      setFeedback('Return to your Red home island to buy from the Shopkeeper.');
      return;
    }
    const res = onBuyItem(id);
    if (!res.ok) {
      setFeedback(res.reason || 'Cannot purchase item.');
    } else {
      setFeedback(null);
    }
  };

  const handleUpgrade = (id: TeamUpgradeId) => {
    if (!hud.nearShop) {
      setFeedback('Return to your Red home island to unlock Team Upgrades.');
      return;
    }
    const res = onBuyUpgrade(id);
    if (!res.ok) {
      setFeedback(res.reason || 'Cannot purchase upgrade.');
    } else {
      setFeedback(null);
    }
  };

  const handleTrap = (id: TrapId) => {
    if (!hud.nearShop) {
      setFeedback('Return to your Red home island to queue Base Traps.');
      return;
    }
    const res = onBuyTrap(id);
    if (!res.ok) {
      setFeedback(res.reason || 'Cannot queue trap.');
    } else {
      setFeedback(null);
    }
  };

  const getItemDisplayCost = (
    item: ShopItem,
  ): { resource: ResourceType; amount: number; label: string; maxed?: boolean; owned?: boolean } => {
    if (item.grantKind === 'pickaxe_upgrade') {
      const info = getToolUpgradeInfo(hud.pickTier);
      if (!info.next) {
        return { resource: 'gold', amount: 0, label: 'Diamond Pickaxe (MAX)', maxed: true };
      }
      return {
        resource: info.resource,
        amount: info.amount,
        label: `Upgrade Pickaxe -> ${info.next.toUpperCase()}`,
      };
    }
    if (item.grantKind === 'axe_upgrade') {
      const info = getToolUpgradeInfo(hud.axeTier);
      if (!info.next) {
        return { resource: 'gold', amount: 0, label: 'Diamond Axe (MAX)', maxed: true };
      }
      return {
        resource: info.resource,
        amount: info.amount,
        label: `Upgrade Axe -> ${info.next.toUpperCase()}`,
      };
    }
    const owned =
      (item.grantKind === 'armor' &&
        item.armorTier &&
        ARMOR_RANK[hud.armorTier] >= ARMOR_RANK[item.armorTier]) ||
      (item.grantKind === 'sword' &&
        item.swordTier &&
        SWORD_RANK[hud.swordTier] >= SWORD_RANK[item.swordTier]) ||
      (item.grantKind === 'shears' && hud.hasShears);

    return {
      resource: item.costResource,
      amount: item.costAmount,
      label: item.name,
      owned: Boolean(owned),
    };
  };

  const visibleItems =
    itemTab === 'quick_buy'
      ? SHOP_ITEMS.filter((i) => i.quickBuy)
      : SHOP_ITEMS.filter((i) => i.category === itemTab);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(6, 10, 20, 0.78)' }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="shop-modal-title"
    >
      <div className="w-full max-w-4xl rounded-xl border border-slate-700 bg-slate-900 p-5 shadow-2xl text-slate-100 max-h-[88vh] flex flex-col">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3.5">
          <div className="flex items-center gap-3">
            <div>
              <h2 id="shop-modal-title" className="font-display text-2xl font-bold text-white">
                {isUpgrades ? 'Solo / Team Upgrades & Traps' : 'Hypixel Item Shop'}
              </h2>
              <p className="text-xs text-slate-400">
                {hud.nearShop
                  ? 'In NPC range · Click any affordable item to buy'
                  : 'Browsing catalog · Return to your home island NPCs to purchase'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex rounded-lg border border-slate-700 bg-slate-950 p-0.5 text-xs font-bold">
              <button
                type="button"
                onClick={() => onSwitchMode('items')}
                className={`rounded-md px-3 py-1 transition-colors ${
                  !isUpgrades ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                Item Shop [B]
              </button>
              <button
                type="button"
                onClick={() => onSwitchMode('upgrades')}
                className={`rounded-md px-3 py-1 transition-colors ${
                  isUpgrades ? 'bg-sky-500 text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                Upgrades [U]
              </button>
            </div>

            <div className="flex items-center gap-3 rounded-lg border border-slate-800 bg-slate-950 px-3 py-1.5 font-mono-num text-xs font-bold">
              <span className="text-slate-200">{hud.wallet.iron} Iron</span>
              <span className="text-yellow-300">{hud.wallet.gold} Gold</span>
              <span className="text-sky-300">{hud.wallet.diamond} Dia</span>
              <span className="text-emerald-300">{hud.wallet.emerald} Em</span>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-700"
            >
              Close [Esc]
            </button>
          </div>
        </div>

        {/* Sub-Tabs for Item Shop */}
        {!isUpgrades && (
          <div className="mt-3 flex flex-wrap gap-1.5 rounded-lg bg-slate-950 p-1">
            {ITEM_TABS.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  setItemTab(c.id);
                  setFeedback(null);
                }}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  itemTab === c.id
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
        )}

        {feedback && (
          <div className="mt-3 rounded-lg border border-rose-500/40 bg-rose-950/50 px-3 py-2 text-xs text-rose-200">
            {feedback}
          </div>
        )}

        {/* Shop Content */}
        {!isUpgrades ? (
          <div className="mt-3.5 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3 overflow-y-auto pr-1">
            {visibleItems.map((item) => {
              const info = getItemDisplayCost(item);
              const canPay = !info.maxed && !info.owned && hud.wallet[info.resource] >= info.amount;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleBuy(item.id)}
                  className={`flex items-center justify-between gap-2.5 rounded-xl border p-3 text-left transition-colors ${
                    info.maxed || info.owned
                      ? 'border-emerald-500/40 bg-emerald-950/25 opacity-80'
                      : canPay && hud.nearShop
                        ? 'border-slate-700 bg-slate-800/85 hover:border-amber-400 hover:bg-slate-800'
                        : 'border-slate-800 bg-slate-950/75 opacity-75 hover:border-slate-700'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="truncate text-sm font-bold text-white">{info.label}</div>
                    <div className="mt-0.5 line-clamp-2 text-[11px] text-slate-400">
                      {item.description}
                    </div>
                  </div>
                  <div
                    className={`shrink-0 font-mono-num text-xs font-bold uppercase ${
                      info.maxed || info.owned ? 'text-emerald-400' : COST_COLOR[info.resource]
                    }`}
                  >
                    {info.maxed ? 'MAX' : info.owned ? 'OWNED' : `${info.amount} ${info.resource}`}
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="mt-3.5 space-y-4 overflow-y-auto pr-1">
            {/* Team Upgrades */}
            <div>
              <div className="mb-2 text-xs font-bold uppercase tracking-wider text-sky-300">
                Permanent Team Upgrades (Diamonds)
              </div>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {TEAM_UPGRADES.map((u) => {
                  const tier = redTeam.upgrades[u.id];
                  const maxed = tier >= u.maxTier;
                  const nextCost = maxed ? 0 : u.costs[tier];
                  const canPay = !maxed && hud.wallet.diamond >= nextCost;
                  return (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => handleUpgrade(u.id)}
                      className={`flex items-center justify-between gap-3 rounded-xl border p-3 text-left transition-colors ${
                        maxed
                          ? 'border-emerald-500/40 bg-emerald-950/25'
                          : canPay && hud.nearShop
                            ? 'border-sky-500/50 bg-slate-800/85 hover:border-sky-400'
                            : 'border-slate-800 bg-slate-950/75 opacity-75'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-white">{u.name}</span>
                          <span className="font-mono-num text-[11px] text-sky-300">
                            Tier {tier}/{u.maxTier}
                          </span>
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-400">{u.description}</div>
                      </div>
                      <div className="shrink-0 font-mono-num text-xs font-bold text-sky-300">
                        {maxed ? 'MAX' : `${nextCost} Dia`}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Queued Traps */}
            <div>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-amber-300">
                  Base Trap Queue ({redTeam.traps.length}/3 Armed)
                </span>
                <div className="flex items-center gap-1.5 text-[11px]">
                  {[0, 1, 2].map((idx) => {
                    const id = redTeam.traps[idx];
                    const def = id ? TEAM_TRAPS.find((t) => t.id === id) : null;
                    return (
                      <span
                        key={idx}
                        className={`rounded border px-2 py-0.5 font-semibold ${
                          def
                            ? 'border-amber-400/60 bg-amber-500/20 text-amber-200'
                            : 'border-slate-800 bg-slate-950 text-slate-500'
                        }`}
                      >
                        #{idx + 1} {def ? def.name.replace(' Trap', '') : 'Empty'}
                      </span>
                    );
                  })}
                </div>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-3">
                {TEAM_TRAPS.map((trap) => {
                  const canPay = nextTrapCost !== null && hud.wallet.diamond >= nextTrapCost;
                  return (
                    <button
                      key={trap.id}
                      type="button"
                      onClick={() => handleTrap(trap.id)}
                      className={`flex flex-col justify-between gap-2 rounded-xl border p-3 text-left transition-colors ${
                        canPay && hud.nearShop
                          ? 'border-amber-500/50 bg-slate-800/85 hover:border-amber-400'
                          : 'border-slate-800 bg-slate-950/75 opacity-75'
                      }`}
                    >
                      <div>
                        <div className="text-sm font-bold text-white">{trap.name}</div>
                        <div className="mt-0.5 text-[11px] text-slate-400">{trap.description}</div>
                      </div>
                      <div className="font-mono-num text-xs font-bold text-sky-300">
                        {nextTrapCost === null ? 'QUEUE FULL' : `${nextTrapCost} Diamond${nextTrapCost > 1 ? 's' : ''}`}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
