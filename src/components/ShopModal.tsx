import React, { useEffect, useState } from 'react';
import {
  getNextTrapCost,
  getToolUpgradeInfo,
  SHOP_ITEMS,
  TEAM_TRAPS,
  TEAM_UPGRADES,
} from '../game/shop';
import { formatKeyCode, type GameSettings } from '../game/settings';
import { OreIconSvg, SlotGlyph } from './ItemIcons';
import { SettingsPanel } from './SettingsPanel';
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
  settings: GameSettings;
  onBuyItem: (itemId: string) => { ok: boolean; reason?: string };
  onBuyUpgrade: (upgradeId: TeamUpgradeId) => { ok: boolean; reason?: string };
  onBuyTrap: (trapId: TrapId) => { ok: boolean; reason?: string };
  onSwapSlot: (fromIdx: number, toIdx: number) => void;
  onOrganizeHotbar: () => void;
  onSelectSlot: (idx: number) => void;
  onUpdateSettings: (next: GameSettings) => void;
  onSwitchMode: (mode: 'items' | 'upgrades' | 'inventory' | 'settings') => void;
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
  settings,
  onBuyItem,
  onBuyUpgrade,
  onBuyTrap,
  onSwapSlot,
  onOrganizeHotbar,
  onSelectSlot,
  onUpdateSettings,
  onSwitchMode,
  onClose,
}) => {
  const [itemTab, setItemTab] = useState<ShopCategory>('quick_buy');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [swapSourceIdx, setSwapSourceIdx] = useState<number | null>(null);
  const [hoveredSlotIdx, setHoveredSlotIdx] = useState<number | null>(null);

  const localTeam = hud.teams.find((t) => t.id === hud.localTeam) ?? hud.teams[0];
  const isUpgrades = hud.shopMode === 'upgrades';
  const isInventory = hud.shopMode === 'inventory';
  const isSettings = hud.shopMode === 'settings';
  const nextTrapCost = getNextTrapCost(localTeam);
  const invKey = formatKeyCode(settings.keybinds.inventory);

  useEffect(() => {
    setFeedback(null);
    setSwapSourceIdx(null);
    setHoveredSlotIdx(null);
  }, [hud.shopMode]);

  // Classic Minecraft inventory shortcut: hover or hold a slot and press 1-9 to swap!
  useEffect(() => {
    if (!isInventory) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (!e.code.startsWith('Digit')) return;
      const targetIdx = parseInt(e.code.replace('Digit', ''), 10) - 1;
      if (targetIdx < 0 || targetIdx > 8) return;
      const srcIdx = swapSourceIdx ?? hoveredSlotIdx;
      if (srcIdx !== null && srcIdx !== targetIdx) {
        e.preventDefault();
        onSwapSlot(srcIdx, targetIdx);
        setSwapSourceIdx(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isInventory, swapSourceIdx, hoveredSlotIdx, onSwapSlot]);

  const handleBuy = (id: string) => {
    if (!hud.nearShop) {
      setFeedback(`Return to your ${localTeam.name} home island to buy from the Shopkeeper.`);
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
      setFeedback(`Return to your ${localTeam.name} home island to unlock Team Upgrades.`);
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
      setFeedback(`Return to your ${localTeam.name} home island to queue Base Traps.`);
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
      <div className="w-full max-w-4xl rounded-xl border border-slate-700 bg-slate-900 p-4 sm:p-5 shadow-2xl text-slate-100 max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3.5">
          <div className="flex items-center gap-3">
            <div>
              <h2 id="shop-modal-title" className="font-display text-2xl font-bold text-white">
                {isInventory
                  ? 'Minecraft Inventory Editor'
                  : isSettings
                    ? 'Game Settings'
                    : isUpgrades
                      ? 'Solo / Team Upgrades & Traps'
                      : 'Hypixel Item Shop'}
              </h2>
              <p className="text-xs text-slate-400">
                {isInventory
                  ? `Click a slot to pick up & move, hover + press 1–9 to quick-swap, or double-click to equip · Press [${invKey}] or Esc to close`
                  : isSettings
                    ? 'Rebind keys, adjust audio volume, and tune mouse sensitivity'
                    : hud.nearShop
                      ? 'In NPC range · Click any affordable item to buy'
                      : 'Not at a base · Visit a base to use Shop & Upgrades'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex rounded-lg border border-slate-700 bg-slate-950 p-0.5 text-xs font-bold">
              <button
                type="button"
                data-controller-tab="true"
                data-controller-active={isInventory ? 'true' : 'false'}
                onClick={() => onSwitchMode('inventory')}
                className={`rounded-md px-3 py-1 transition-colors ${
                  isInventory ? 'bg-emerald-500 text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                Inventory [{invKey}]
              </button>
              <button
                type="button"
                data-controller-tab="true"
                data-controller-active={!isUpgrades && !isInventory && !isSettings ? 'true' : 'false'}
                disabled={!hud.nearShop}
                title={hud.nearShop ? 'Open Item Shop' : 'Return to a base to use the Shop'}
                onClick={() => onSwitchMode('items')}
                className={`rounded-md px-3 py-1 transition-colors ${
                  !isUpgrades && !isInventory && !isSettings
                    ? 'bg-amber-500 text-slate-950'
                    : hud.nearShop
                      ? 'text-slate-300 hover:text-white'
                      : 'text-slate-600 cursor-not-allowed'
                }`}
              >
                Shop
              </button>
              <button
                type="button"
                data-controller-tab="true"
                data-controller-active={isUpgrades ? 'true' : 'false'}
                disabled={!hud.nearShop}
                title={hud.nearShop ? 'Open Team Upgrades' : 'Return to a base to use Upgrades'}
                onClick={() => onSwitchMode('upgrades')}
                className={`rounded-md px-3 py-1 transition-colors ${
                  isUpgrades
                    ? 'bg-sky-500 text-slate-950'
                    : hud.nearShop
                      ? 'text-slate-300 hover:text-white'
                      : 'text-slate-600 cursor-not-allowed'
                }`}
              >
                Upgrades
              </button>
              <button
                type="button"
                data-controller-tab="true"
                data-controller-active={isSettings ? 'true' : 'false'}
                onClick={() => onSwitchMode('settings')}
                className={`rounded-md px-3 py-1 transition-colors ${
                  isSettings ? 'bg-violet-400 text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                Settings
              </button>
            </div>

            <div className="flex items-center gap-3 rounded-lg border border-slate-800 bg-slate-950 px-3 py-1.5 font-mono-num text-xs font-bold">
              <span className="flex items-center gap-1 text-slate-200">
                <OreIconSvg resource="iron" size={14} /> {hud.wallet.iron}
              </span>
              <span className="flex items-center gap-1 text-yellow-300">
                <OreIconSvg resource="gold" size={14} /> {hud.wallet.gold}
              </span>
              <span className="flex items-center gap-1 text-sky-300">
                <OreIconSvg resource="diamond" size={14} /> {hud.wallet.diamond}
              </span>
              <span className="flex items-center gap-1 text-emerald-300">
                <OreIconSvg resource="emerald" size={14} /> {hud.wallet.emerald}
              </span>
            </div>

            <button
              type="button"
              data-controller-back="true"
              onClick={onClose}
              className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-700"
            >
              Close [Esc]
            </button>
          </div>
        </div>

        {/* Sub-Tabs for Item Shop */}
        {!isUpgrades && !isInventory && !isSettings && (
          <div className="mt-3 flex flex-wrap gap-1.5 rounded-lg bg-slate-950 p-1">
            {ITEM_TABS.map((c) => (
              <button
                key={c.id}
                type="button"
                data-controller-subtab="true"
                data-controller-active={itemTab === c.id ? 'true' : 'false'}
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

        {/* Main Modal Body */}
        {isInventory ? (
          <div className="mt-3.5 space-y-4 overflow-y-auto pr-1">
            {/* Collected Ores & Gems Bag */}
            <div>
              <div className="mb-2 text-xs font-bold uppercase tracking-wider text-emerald-300">
                Collected Ores &amp; Ingots
              </div>
              <div className="grid gap-2.5 grid-cols-2 sm:grid-cols-4">
                {(
                  [
                    {
                      res: 'iron' as ResourceType,
                      label: 'Iron Ingot',
                      slotKind: 'ore_iron',
                      col: 'border-slate-600/80 text-slate-100',
                    },
                    {
                      res: 'gold' as ResourceType,
                      label: 'Gold Ingot',
                      slotKind: 'ore_gold',
                      col: 'border-amber-500/50 text-yellow-300',
                    },
                    {
                      res: 'diamond' as ResourceType,
                      label: 'Diamond',
                      slotKind: 'ore_diamond',
                      col: 'border-sky-500/50 text-sky-300',
                    },
                    {
                      res: 'emerald' as ResourceType,
                      label: 'Emerald',
                      slotKind: 'ore_emerald',
                      col: 'border-emerald-500/50 text-emerald-300',
                    },
                  ]
                ).map((entry) => {
                  const qty = hud.wallet[entry.res];
                  const inHotbarIdx = hud.hotbar.findIndex((s) => s?.kind === entry.slotKind);
                  return (
                    <div
                      key={entry.res}
                      className={`flex items-center gap-3 rounded-xl border bg-slate-950/85 p-3 ${entry.col}`}
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-800 bg-slate-900">
                        <OreIconSvg resource={entry.res} size={26} />
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-xs font-bold text-white">{entry.label}</div>
                        <div className="font-mono-num text-lg font-extrabold leading-tight">
                          {qty}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {inHotbarIdx !== -1
                            ? `Hotbar Slot #${inHotbarIdx + 1}`
                            : qty > 0
                              ? 'Stored in Bag'
                              : 'Empty'}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Interactive 9-Slot Minecraft Hotbar Editor */}
            <div>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-amber-300">
                  Hotbar Slots (Click to Pick Up &amp; Place · Hover + 1–9 Swap)
                </span>
                <div className="flex items-center gap-2">
                  {swapSourceIdx !== null && hud.hotbar[swapSourceIdx] && (
                    <span className="rounded border border-sky-400/50 bg-sky-950/70 px-2 py-0.5 text-xs font-semibold text-sky-200">
                      Holding: {hud.hotbar[swapSourceIdx]!.label} (Slot #{swapSourceIdx + 1})
                    </span>
                  )}
                  <button
                    type="button"
                    data-controller-alt="true"
                    onClick={() => {
                      setSwapSourceIdx(null);
                      onOrganizeHotbar();
                    }}
                    className="rounded-lg border border-emerald-500/50 bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-300 hover:bg-emerald-500/25"
                  >
                    Auto-Sort
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-9 gap-2 rounded-xl border border-slate-800 bg-slate-950/85 p-3">
                {Array.from({ length: 9 }).map((_, idx) => {
                  const slot = hud.hotbar[idx] ?? null;
                  const isSource = swapSourceIdx === idx;
                  const isSelected = hud.selectedSlot === idx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      data-controller-initial={idx === 0 ? 'true' : undefined}
                      onMouseEnter={() => setHoveredSlotIdx(idx)}
                      onMouseLeave={() => setHoveredSlotIdx((prev) => (prev === idx ? null : prev))}
                      onDoubleClick={() => {
                        setSwapSourceIdx(null);
                        onSelectSlot(idx);
                      }}
                      onClick={() => {
                        if (swapSourceIdx === null) {
                          if (slot) setSwapSourceIdx(idx);
                        } else if (swapSourceIdx === idx) {
                          setSwapSourceIdx(null);
                        } else {
                          onSwapSlot(swapSourceIdx, idx);
                          setSwapSourceIdx(null);
                        }
                      }}
                      aria-label={
                        slot
                          ? `Inventory Slot ${idx + 1}: ${slot.label} (${slot.count})`
                          : `Empty Inventory Slot ${idx + 1}`
                      }
                      className={`relative flex h-16 flex-col items-center justify-center rounded-lg border-2 p-1 transition-colors ${
                        isSource
                          ? 'border-sky-400 bg-sky-950/60 scale-[1.03]'
                          : isSelected
                            ? 'border-amber-400/80 bg-slate-800/85 hover:border-white'
                            : 'border-slate-800 bg-slate-900/90 hover:border-slate-600'
                      }`}
                    >
                      <span className="absolute left-1.5 top-0.5 font-mono-num text-[10px] text-slate-500">
                        {idx + 1}
                      </span>
                      {isSelected && (
                        <span className="absolute left-1.5 bottom-0.5 text-[8px] font-bold uppercase text-amber-300">
                          Hand
                        </span>
                      )}
                      {slot ? (
                        <>
                          <SlotGlyph slot={slot} teamColor={localTeam.color} />
                          <span className="mt-0.5 max-w-full truncate text-[9px] font-semibold text-slate-300">
                            {slot.label.replace(' Ingot', '')}
                          </span>
                          {slot.count > 1 && (
                            <span className="absolute right-1.5 top-0.5 font-mono-num text-[11px] font-extrabold text-white">
                              {slot.count}
                            </span>
                          )}
                        </>
                      ) : (
                        <span className="text-[10px] text-slate-600">Empty</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Permanent Equipment & Team Upgrades Summary */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3">
                <div className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">
                  Equipped Loadout
                </div>
                <div className="grid grid-cols-2 gap-1.5 text-xs">
                  <div className="rounded bg-slate-900 px-2.5 py-1.5">
                    <span className="text-slate-400">Armor: </span>
                    <span className="font-bold capitalize text-sky-300">{hud.armorTier}</span>
                  </div>
                  <div className="rounded bg-slate-900 px-2.5 py-1.5">
                    <span className="text-slate-400">Sword: </span>
                    <span className="font-bold capitalize text-amber-300">{hud.swordTier}</span>
                  </div>
                  <div className="rounded bg-slate-900 px-2.5 py-1.5">
                    <span className="text-slate-400">Pickaxe: </span>
                    <span className="font-bold capitalize text-slate-200">{hud.pickTier}</span>
                  </div>
                  <div className="rounded bg-slate-900 px-2.5 py-1.5">
                    <span className="text-slate-400">Axe / Shears: </span>
                    <span className="font-bold capitalize text-slate-200">
                      {hud.axeTier}
                      {hud.hasShears ? ' + Shears' : ''}
                    </span>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3">
                <div className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">
                  {localTeam.name} Permanent Buffs
                </div>
                <div className="grid grid-cols-2 gap-1.5 text-xs">
                  {TEAM_UPGRADES.map((u) => {
                    const tier = localTeam.upgrades[u.id];
                    return (
                      <div key={u.id} className="rounded bg-slate-900 px-2.5 py-1.5 flex justify-between">
                        <span className="text-slate-300 truncate">{u.name}</span>
                        <span className={`font-mono-num font-bold ${tier > 0 ? 'text-emerald-300' : 'text-slate-500'}`}>
                          {tier}/{u.maxTier}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        ) : isSettings ? (
          <div className="mt-3.5 overflow-y-auto pr-1">
            <SettingsPanel settings={settings} onChange={onUpdateSettings} />
          </div>
        ) : !isUpgrades ? (
          <div className="mt-3.5 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3 overflow-y-auto pr-1">
            {visibleItems.map((item, idx) => {
              const info = getItemDisplayCost(item);
              const canPay = !info.maxed && !info.owned && hud.wallet[info.resource] >= info.amount;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-controller-initial={idx === 0 ? 'true' : undefined}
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
                    className={`shrink-0 flex items-center gap-1 font-mono-num text-xs font-bold uppercase ${
                      info.maxed || info.owned ? 'text-emerald-400' : COST_COLOR[info.resource]
                    }`}
                  >
                    {info.maxed ? (
                      'MAX'
                    ) : info.owned ? (
                      'OWNED'
                    ) : (
                      <>
                        <OreIconSvg resource={info.resource} size={14} />
                        <span>{info.amount}</span>
                      </>
                    )}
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
                {TEAM_UPGRADES.map((u, idx) => {
                  const tier = localTeam.upgrades[u.id];
                  const maxed = tier >= u.maxTier;
                  const nextCost = maxed ? 0 : u.costs[tier];
                  const canPay = !maxed && hud.wallet.diamond >= nextCost;
                  return (
                    <button
                      key={u.id}
                      type="button"
                      data-controller-initial={idx === 0 ? 'true' : undefined}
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
                      <div className="shrink-0 flex items-center gap-1 font-mono-num text-xs font-bold text-sky-300">
                        {maxed ? (
                          'MAX'
                        ) : (
                          <>
                            <OreIconSvg resource="diamond" size={14} />
                            <span>{nextCost}</span>
                          </>
                        )}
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
                  Base Trap Queue ({localTeam.traps.length}/3 Armed)
                </span>
                <div className="flex items-center gap-1.5 text-[11px]">
                  {[0, 1, 2].map((idx) => {
                    const id = localTeam.traps[idx];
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
                      <div className="flex items-center gap-1 font-mono-num text-xs font-bold text-sky-300">
                        {nextTrapCost === null ? (
                          'QUEUE FULL'
                        ) : (
                          <>
                            <OreIconSvg resource="diamond" size={14} />
                            <span>
                              {nextTrapCost} Diamond{nextTrapCost > 1 ? 's' : ''}
                            </span>
                          </>
                        )}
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
