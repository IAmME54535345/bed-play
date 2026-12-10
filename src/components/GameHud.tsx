import React from 'react';
import type { ArmorTier, HotbarSlot, HudSnapshot, ItemSlotKind } from '../game/types';

interface Props {
  hud: HudSnapshot;
  muted: boolean;
  onSelectSlot: (idx: number) => void;
  onTriggerAbility: () => void;
  onOpenShop: (mode: 'items' | 'upgrades') => void;
  onToggleCamera: () => void;
  onToggleMute: () => void;
  onTogglePause: () => void;
}

const TIER_COLORS: Record<string, string> = {
  wood: '#b45309',
  stone: '#94a3b8',
  iron: '#f8fafc',
  diamond: '#22d3ee',
};

const ARMOR_POINTS: Record<ArmorTier, number> = {
  leather: 4,
  chain: 10,
  iron: 14,
  diamond: 18,
};

const toRoman = (n: number): string => (n === 1 ? 'I' : n === 2 ? 'II' : n === 3 ? 'III' : `${n}`);

const SlotGlyph: React.FC<{ slot: HotbarSlot; teamColor: string }> = ({ slot, teamColor }) => {
  const kind: ItemSlotKind = slot.kind;
  const tierCol = TIER_COLORS[slot.tier ?? 'wood'] ?? '#f8fafc';

  if (kind === 'sword') {
    return (
      <svg width="24" height="24" viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
        <rect x="12" y="1" width="3" height="3" fill={tierCol} />
        <rect x="10" y="3" width="3" height="3" fill={tierCol} />
        <rect x="8" y="5" width="3" height="3" fill={tierCol} />
        <rect x="6" y="7" width="3" height="3" fill={tierCol} />
        <rect x="13" y="1" width="1" height="1" fill="#ffffff" opacity="0.65" />
        <rect x="11" y="3" width="1" height="1" fill="#ffffff" opacity="0.55" />
        <rect x="9" y="5" width="1" height="1" fill="#ffffff" opacity="0.55" />
        <rect x="4" y="7" width="2" height="2" fill="#78350f" />
        <rect x="7" y="10" width="2" height="2" fill="#78350f" />
        <rect x="5" y="9" width="2" height="2" fill="#b45309" />
        <rect x="3" y="11" width="2" height="2" fill="#92400e" />
        <rect x="1" y="13" width="2" height="2" fill="#78350f" />
      </svg>
    );
  }
  if (kind === 'knockback_stick') {
    return (
      <svg width="24" height="24" viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
        <rect x="11" y="2" width="2" height="2" fill="#c084fc" />
        <rect x="9" y="4" width="2" height="2" fill="#b45309" />
        <rect x="7" y="6" width="2" height="2" fill="#92400e" />
        <rect x="5" y="8" width="2" height="2" fill="#b45309" />
        <rect x="3" y="10" width="2" height="2" fill="#92400e" />
        <rect x="2" y="12" width="2" height="2" fill="#78350f" />
      </svg>
    );
  }
  if (kind === 'pickaxe') {
    return (
      <svg width="24" height="24" viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
        <rect x="5" y="1" width="6" height="2" fill={tierCol} />
        <rect x="3" y="2" width="3" height="2" fill={tierCol} />
        <rect x="11" y="2" width="2" height="3" fill={tierCol} />
        <rect x="12" y="4" width="2" height="4" fill={tierCol} />
        <rect x="9" y="5" width="2" height="2" fill="#92400e" />
        <rect x="7" y="7" width="2" height="2" fill="#92400e" />
        <rect x="5" y="9" width="2" height="2" fill="#92400e" />
        <rect x="3" y="11" width="2" height="2" fill="#78350f" />
        <rect x="2" y="13" width="2" height="2" fill="#78350f" />
      </svg>
    );
  }
  if (kind === 'axe') {
    return (
      <svg width="24" height="24" viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
        <rect x="8" y="1" width="5" height="2" fill={tierCol} />
        <rect x="7" y="3" width="6" height="3" fill={tierCol} />
        <rect x="11" y="6" width="2" height="2" fill={tierCol} />
        <rect x="8" y="6" width="2" height="2" fill="#92400e" />
        <rect x="6" y="8" width="2" height="2" fill="#92400e" />
        <rect x="4" y="10" width="2" height="2" fill="#92400e" />
        <rect x="2" y="12" width="2" height="3" fill="#78350f" />
      </svg>
    );
  }
  if (kind === 'shears') {
    return (
      <svg width="24" height="24" viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
        <rect x="10" y="1" width="3" height="3" fill="#e2e8f0" />
        <rect x="8" y="3" width="3" height="3" fill="#cbd5e1" />
        <rect x="11" y="5" width="3" height="3" fill="#e2e8f0" />
        <rect x="9" y="7" width="3" height="2" fill="#cbd5e1" />
        <rect x="4" y="6" width="3" height="3" fill="#64748b" />
        <rect x="2" y="8" width="3" height="3" fill="#475569" />
        <rect x="6" y="9" width="3" height="3" fill="#64748b" />
        <rect x="4" y="12" width="3" height="2" fill="#475569" />
      </svg>
    );
  }
  if (kind.startsWith('block_')) {
    if (kind === 'block_ladder') {
      return (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M7 4V20M17 4V20M7 8H17M7 12H17M7 16H17" stroke="#d97706" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    }
    const col =
      kind === 'block_wool'
        ? teamColor
        : kind === 'block_clay'
          ? '#fb7185'
          : kind === 'block_wood'
            ? '#d97706'
            : kind === 'block_endstone'
              ? '#fde047'
              : kind === 'block_glass'
                ? '#7dd3fc'
                : '#312e81';
    return (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect x="4" y="4" width="16" height="16" rx="2" fill={col} stroke="#0f172a" strokeWidth="1.8" />
        <rect x="7" y="7" width="10" height="5" fill="rgba(255,255,255,0.22)" />
      </svg>
    );
  }
  if (kind === 'void_bow') {
    return (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M5 19C5 11.5 11.5 5 19 5" stroke="#b45309" strokeWidth="2.6" strokeLinecap="round" />
        <line x1="5.5" y1="18.5" x2="18.5" y2="5.5" stroke="#cbd5e1" strokeWidth="1.4" />
        <path d="M8 16L19 5M19 5H15M19 5V9" stroke="#f8fafc" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  }
  if (kind === 'arrow') {
    return (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M5 19L19 5" stroke="#92400e" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M19 5L14 6L18 10Z" fill="#cbd5e1" />
        <path d="M4 20L7 17" stroke="#f8fafc" strokeWidth="2.6" />
      </svg>
    );
  }
  if (kind === 'fireball') {
    return (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="12" cy="12" r="7" fill="#f97316" stroke="#0f172a" strokeWidth="1.5" />
        <circle cx="12" cy="12" r="3.5" fill="#fef08a" />
      </svg>
    );
  }
  if (kind === 'tnt') {
    return (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect x="4" y="4" width="16" height="16" rx="1.5" fill="#dc2626" stroke="#0f172a" strokeWidth="1.6" />
        <rect x="4" y="9" width="16" height="6" fill="#f8fafc" />
        <text x="12" y="13.8" textAnchor="middle" fill="#0f172a" fontSize="5.2" fontWeight="bold">TNT</text>
      </svg>
    );
  }
  if (kind === 'golden_apple') {
    return (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="12" cy="13" r="6.5" fill="#facc15" stroke="#0f172a" strokeWidth="1.5" />
        <path d="M12 6.5V4" stroke="#78350f" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }
  if (kind === 'potion_speed' || kind === 'potion_jump' || kind === 'potion_invis') {
    const col =
      kind === 'potion_speed' ? '#38bdf8' : kind === 'potion_jump' ? '#4ade80' : '#cbd5e1';
    return (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect x="9" y="3" width="6" height="4" rx="1" fill="#92400e" />
        <circle cx="12" cy="14" r="6.5" fill={col} stroke="#0f172a" strokeWidth="1.5" />
        <circle cx="10" cy="12" r="1.8" fill="#ffffff" opacity="0.6" />
      </svg>
    );
  }
  if (kind === 'magic_milk') {
    return (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M6 7H18L16.5 19H7.5L6 7Z" fill="#f8fafc" stroke="#475569" strokeWidth="1.6" />
        <path d="M7 10H17" stroke="#cbd5e1" strokeWidth="1.6" />
      </svg>
    );
  }
  if (kind === 'bridge_egg') {
    return (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <ellipse cx="12" cy="12.5" rx="5.5" ry="7" fill="#fef3c7" stroke="#0f172a" strokeWidth="1.5" />
      </svg>
    );
  }
  if (kind === 'ender_pearl') {
    return (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="12" cy="12" r="7" fill="#0d9488" stroke="#0f172a" strokeWidth="1.5" />
        <circle cx="10" cy="10" r="2.2" fill="#99f6e4" />
      </svg>
    );
  }
  if (kind === 'popup_tower') {
    return (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect x="6" y="7" width="12" height="13" fill="#e2e8f0" stroke="#0f172a" strokeWidth="1.5" />
        <path d="M5 7H8V5H10.5V7H13.5V5H16V7H19" stroke="#ef4444" strokeWidth="2.2" />
      </svg>
    );
  }
  if (kind === 'golem_egg') {
    return (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <ellipse cx="12" cy="12.5" rx="6" ry="7.5" fill="#cbd5e1" stroke="#0f172a" strokeWidth="1.5" />
        <circle cx="10" cy="11" r="1.4" fill="#ef4444" />
        <circle cx="14" cy="13" r="1.2" fill="#22c55e" />
      </svg>
    );
  }
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="5" y="5" width="14" height="14" rx="3" fill="#38bdf8" stroke="#0f172a" strokeWidth="1.5" />
    </svg>
  );
};

const HeartIcon: React.FC<{ state: 'full' | 'half' | 'empty' | 'gold' }> = ({ state }) => {
  const path =
    'M12 20.3L4.4 12.8C2.5 10.9 2.5 7.7 4.4 5.8C6 4.2 8.7 4.3 10.3 6L12 7.8L13.7 6C15.3 4.3 18 4.2 19.6 5.8C21.5 7.7 21.5 10.9 19.6 12.8L12 20.3Z';
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d={path} fill="#1e293b" stroke="#020617" strokeWidth="2.2" />
      {state === 'full' && <path d={path} fill="#ef4444" />}
      {state === 'gold' && <path d={path} fill="#facc15" />}
      {state === 'half' && (
        <path
          d="M12 20.3L4.4 12.8C2.5 10.9 2.5 7.7 4.4 5.8C6 4.2 8.7 4.3 10.3 6L12 7.8V20.3Z"
          fill="#ef4444"
        />
      )}
    </svg>
  );
};

const ArmorIcon: React.FC<{ filled: boolean }> = ({ filled }) => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M5 4H9L12 7L15 4H19L21 9L18 11V20H6V11L3 9L5 4Z"
      fill={filled ? '#cbd5e1' : '#1e293b'}
      stroke="#020617"
      strokeWidth="2"
    />
  </svg>
);

export const GameHud: React.FC<Props> = React.memo(({
  hud,
  muted,
  onSelectSlot,
  onTriggerAbility,
  onOpenShop,
  onToggleCamera,
  onToggleMute,
  onTogglePause,
}) => {
  const myTeam = hud.teams.find((t) => t.id === hud.localTeam) ?? hud.teams[0];
  const eventMins = String(Math.floor(hud.nextEventIn / 60)).padStart(2, '0');
  const eventSecs = String(hud.nextEventIn % 60).padStart(2, '0');

  const skillReady = hud.kitCooldown <= 0;
  const skillProgress =
    hud.kitMaxCooldown > 0
      ? Math.max(0, Math.min(1, 1 - hud.kitCooldown / hud.kitMaxCooldown))
      : 1;

  const armorPoints = ARMOR_POINTS[hud.armorTier];
  const absorptionHearts = Math.ceil(hud.shieldHp / 10);

  return (
    <div className="fixed inset-0 z-10 pointer-events-none select-none">
      {/* CENTER MINECRAFT CROSSHAIR + MINING PROGRESS + HITMARKERS */}
      {hud.shopMode === 'none' && hud.alive && (
        <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none">
          <div className="relative flex h-8 w-8 items-center justify-center">
            <div className="absolute h-4 w-0.5 bg-white/95 shadow-[0_0_2px_#000]" />
            <div className="absolute h-0.5 w-4 bg-white/95 shadow-[0_0_2px_#000]" />
            {hud.hitConfirm && (
              <>
                <div className="absolute h-2.5 w-0.5 rotate-45 -translate-x-2 -translate-y-2 bg-rose-400" />
                <div className="absolute h-2.5 w-0.5 -rotate-45 translate-x-2 -translate-y-2 bg-rose-400" />
                <div className="absolute h-2.5 w-0.5 -rotate-45 -translate-x-2 translate-y-2 bg-rose-400" />
                <div className="absolute h-2.5 w-0.5 rotate-45 translate-x-2 translate-y-2 bg-rose-400" />
              </>
            )}
          </div>
          {hud.miningRatio > 0 && (
            <div className="mt-1 h-1.5 w-14 overflow-hidden rounded-full border border-black/80 bg-slate-900/90">
              <div
                className="h-full bg-amber-400"
                style={{ width: `${Math.round(hud.miningRatio * 100)}%` }}
              />
            </div>
          )}
        </div>
      )}

      {/* TOP-LEFT: Kill Feed + Active Potion Effects */}
      <div className="fixed left-3 top-3 flex flex-col gap-1.5 max-w-xs">
        {hud.killFeed.slice(0, 4).map((entry) => (
          <div
            key={entry.id}
            className="rounded-md border border-slate-800/80 px-2.5 py-1 text-xs font-semibold shadow"
            style={{ backgroundColor: 'rgba(8, 14, 28, 0.8)', color: entry.color }}
          >
            {entry.text}
          </div>
        ))}

        {(hud.speedBoostTimer > 0 ||
          hud.jumpBoostTimer > 0 ||
          hud.invisTimer > 0 ||
          hud.magicMilkTimer > 0 ||
          hud.regenTimer > 0 ||
          hud.miningFatigueTimer > 0) && (
          <div className="mt-1 flex flex-wrap gap-1.5">
            {hud.regenTimer > 0 && (
              <span
                className="rounded border border-emerald-400/60 px-2 py-0.5 font-mono-num text-[11px] font-bold text-emerald-300"
                style={{ backgroundColor: 'rgba(8, 14, 28, 0.84)' }}
              >
                Regen II {hud.regenTimer}s
              </span>
            )}
            {hud.speedBoostTimer > 0 && (
              <span
                className="rounded border border-sky-400/50 px-2 py-0.5 font-mono-num text-[11px] font-bold text-sky-300"
                style={{ backgroundColor: 'rgba(8, 14, 28, 0.84)' }}
              >
                Speed II {hud.speedBoostTimer}s
              </span>
            )}
            {hud.jumpBoostTimer > 0 && (
              <span
                className="rounded border border-emerald-400/50 px-2 py-0.5 font-mono-num text-[11px] font-bold text-emerald-300"
                style={{ backgroundColor: 'rgba(8, 14, 28, 0.84)' }}
              >
                Jump V {hud.jumpBoostTimer}s
              </span>
            )}
            {hud.invisTimer > 0 && (
              <span
                className="rounded border border-slate-400/50 px-2 py-0.5 font-mono-num text-[11px] font-bold text-slate-200"
                style={{ backgroundColor: 'rgba(8, 14, 28, 0.84)' }}
              >
                Invis {hud.invisTimer}s
              </span>
            )}
            {hud.magicMilkTimer > 0 && (
              <span
                className="rounded border border-amber-200/50 px-2 py-0.5 font-mono-num text-[11px] font-bold text-amber-100"
                style={{ backgroundColor: 'rgba(8, 14, 28, 0.84)' }}
              >
                Magic Milk {hud.magicMilkTimer}s
              </span>
            )}
            {hud.miningFatigueTimer > 0 && (
              <span
                className="rounded border border-rose-500/60 px-2 py-0.5 font-mono-num text-[11px] font-bold text-rose-300"
                style={{ backgroundColor: 'rgba(8, 14, 28, 0.84)' }}
              >
                Fatigue {hud.miningFatigueTimer}s
              </span>
            )}
          </div>
        )}
      </div>

      {/* TOP-RIGHT: Wallet & Action Buttons */}
      <div className="fixed right-3 top-3 pointer-events-auto flex flex-wrap items-center justify-end gap-2">
        <div
          className="flex items-center gap-3 rounded-xl border border-slate-700/80 px-3 py-1.5 shadow-lg"
          style={{ backgroundColor: 'rgba(8, 14, 28, 0.86)' }}
        >
          <div className="flex items-center gap-1.5" title="Iron">
            <span className="h-2.5 w-2.5 rounded-sm bg-slate-200 border border-slate-500 inline-block" />
            <span className="font-mono-num text-xs font-bold text-slate-100">{hud.wallet.iron}</span>
          </div>
          <div className="flex items-center gap-1.5" title="Gold">
            <span className="h-2.5 w-2.5 rounded-sm bg-yellow-400 border border-amber-700 inline-block" />
            <span className="font-mono-num text-xs font-bold text-yellow-300">{hud.wallet.gold}</span>
          </div>
          <div className="flex items-center gap-1.5" title="Diamonds">
            <span className="h-2.5 w-2.5 rotate-45 bg-sky-400 border border-sky-700 inline-block" />
            <span className="font-mono-num text-xs font-bold text-sky-300">{hud.wallet.diamond}</span>
          </div>
          <div className="flex items-center gap-1.5" title="Emeralds">
            <span className="h-2.5 w-2.5 rotate-45 bg-emerald-400 border border-emerald-700 inline-block" />
            <span className="font-mono-num text-xs font-bold text-emerald-300">{hud.wallet.emerald}</span>
          </div>
        </div>

        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleCamera();
          }}
          aria-label="Toggle Camera Perspective [F5]"
          className="rounded-xl border border-slate-700 bg-slate-900/90 px-2.5 py-1.5 text-xs font-bold text-slate-200 hover:bg-slate-800 whitespace-nowrap"
        >
          {hud.cameraMode === 'first_person' ? '1st [F5]' : '3rd [F5]'}
        </button>

        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => {
            e.currentTarget.blur();
            onOpenShop('items');
          }}
          aria-label="Open Item Shop [B]"
          className={`rounded-xl border px-3 py-1.5 text-xs font-bold shadow-lg transition-colors whitespace-nowrap ${
            hud.nearShop
              ? 'border-amber-400 bg-amber-500 text-slate-950 hover:bg-amber-400'
              : 'border-slate-700 bg-slate-900/90 text-slate-200 hover:bg-slate-800'
          }`}
        >
          Shop [B]
        </button>

        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => {
            e.currentTarget.blur();
            onOpenShop('upgrades');
          }}
          aria-label="Open Team Upgrades [U]"
          className={`rounded-xl border px-3 py-1.5 text-xs font-bold shadow-lg transition-colors whitespace-nowrap ${
            hud.nearShop
              ? 'border-sky-400 bg-sky-500 text-slate-950 hover:bg-sky-400'
              : 'border-slate-700 bg-slate-900/90 text-slate-200 hover:bg-slate-800'
          }`}
        >
          Upgrades [U]
        </button>

        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleMute();
          }}
          aria-label={muted ? 'Unmute Audio [M]' : 'Mute Audio [M]'}
          className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-700 bg-slate-900/90 text-slate-200 hover:bg-slate-800"
        >
          {muted ? (
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M11 5L6 9H2v6h4l5 4V5z" />
              <line x1="23" y1="9" x2="17" y2="15" />
              <line x1="17" y1="9" x2="23" y2="15" />
            </svg>
          ) : (
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M11 5L6 9H2v6h4l5 4V5z" />
              <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
            </svg>
          )}
        </button>

        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => {
            e.currentTarget.blur();
            onTogglePause();
          }}
          aria-label="Pause Game [P]"
          className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-700 bg-slate-900/90 text-slate-200 hover:bg-slate-800"
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
            <rect x="6" y="4" width="4" height="16" rx="1" />
            <rect x="14" y="4" width="4" height="16" rx="1" />
          </svg>
        </button>
      </div>

      {/* RIGHT-SIDE AUTHENTIC HYPIXEL BED WARS SCOREBOARD */}
      <aside
        aria-label="Hypixel Bed Wars Scoreboard"
        className="fixed right-3 top-16 w-48 rounded-lg border border-slate-700/80 px-3 py-2.5 text-xs shadow-xl"
        style={{ backgroundColor: 'rgba(8, 12, 24, 0.82)' }}
      >
        <div className="text-center font-display text-sm font-extrabold tracking-wider text-yellow-300">
          BED WARS
        </div>
        {hud.onlineRoomCode && (
          <div className="mt-0.5 flex items-center justify-between text-[10px] font-mono-num text-sky-300">
            <span>ROOM {hud.onlineRoomCode}</span>
            {typeof hud.pingMs === 'number' && <span>{hud.pingMs}ms</span>}
          </div>
        )}
        <div className="mt-1 border-b border-slate-700/70 pb-1.5 text-[11px] text-slate-200">
          <div className="flex items-center justify-between">
            <span className="truncate font-semibold">{hud.nextEventName}</span>
            <span className="font-mono-num font-bold text-emerald-400">
              {eventMins}:{eventSecs}
            </span>
          </div>
          <div className="mt-0.5 flex items-center justify-between text-[10px] text-slate-400">
            <span>Dia {toRoman(hud.diamondTier)} · Em {toRoman(hud.emeraldTier)}</span>
            <span className="text-amber-300">{hud.kitName}</span>
          </div>
        </div>

        <div className="mt-1.5 space-y-1">
          {hud.teams.map((t) => (
            <div key={t.id} className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-1.5">
                <span className="font-bold" style={{ color: t.color }}>
                  [{t.shortTag}]
                </span>
                <span className={`font-semibold ${t.eliminated ? 'text-slate-500 line-through' : 'text-slate-100'}`}>
                  {t.name}
                </span>
                {t.id === hud.localTeam && (
                  <span className="text-[10px] font-bold text-slate-400">(YOU)</span>
                )}
              </div>
              <span className="font-mono-num font-bold">
                {t.bedAlive ? (
                  <span className="text-emerald-400">✓</span>
                ) : t.eliminated ? (
                  <span className="text-rose-500">✗</span>
                ) : (
                  <span className="text-amber-300">{t.alivePlayers}</span>
                )}
              </span>
            </div>
          ))}
        </div>

        <div className="mt-2 border-t border-slate-700/70 pt-1.5 space-y-0.5 text-[11px] text-slate-300">
          <div className="flex justify-between">
            <span>Kills:</span>
            <span className="font-mono-num font-bold text-emerald-300">{hud.stats.kills}</span>
          </div>
          <div className="flex justify-between">
            <span>Final Kills:</span>
            <span className="font-mono-num font-bold text-amber-300">{hud.stats.finalKills}</span>
          </div>
          <div className="flex justify-between">
            <span>Beds Broken:</span>
            <span className="font-mono-num font-bold text-sky-300">{hud.stats.bedsBroken}</span>
          </div>
        </div>
      </aside>

      {/* CENTER HYPIXEL TITLE ALERT */}
      {hud.titleAlert && (
        <div className="fixed inset-x-0 top-24 flex justify-center pointer-events-none px-4">
          <div className="text-center">
            <div
              className="font-display text-3xl md:text-4xl font-extrabold tracking-wide hud-text-stroke"
              style={{ color: hud.titleAlert.color }}
            >
              {hud.titleAlert.title}
            </div>
            {hud.titleAlert.subtitle && (
              <div className="mt-0.5 text-sm font-bold text-white hud-text-stroke">
                {hud.titleAlert.subtitle}
              </div>
            )}
          </div>
        </div>
      )}

      {/* RESPAWN COUNTDOWN */}
      {!hud.alive && hud.phase === 'playing' && (
        <div className="fixed inset-x-0 top-1/3 flex justify-center">
          <div
            className="rounded-xl border border-rose-500/60 px-6 py-4 text-center shadow-2xl"
            style={{ backgroundColor: 'rgba(9, 17, 31, 0.9)' }}
          >
            <div className="font-display text-2xl font-extrabold text-rose-400">YOU DIED!</div>
            <div className="mt-1 font-mono-num text-sm text-slate-200">
              Respawning in {hud.respawnTimer.toFixed(1)}s
            </div>
          </div>
        </div>
      )}

      {/* BOTTOM-LEFT TACTICAL ISLAND RADAR */}
      <div
        className="fixed bottom-3 left-3 hidden sm:block rounded-xl border border-slate-700/80 p-1.5 shadow-xl"
        style={{ backgroundColor: 'rgba(8, 14, 28, 0.84)' }}
        aria-label="Arena Minimap"
      >
        <svg width="112" height="112" viewBox="0 0 45 45" className="block rounded-lg bg-slate-950/90">
          <rect x="2" y="2" width="11" height="11" rx="1" fill="#334155" />
          <rect x="32" y="2" width="11" height="11" rx="1" fill="#334155" />
          <rect x="32" y="32" width="11" height="11" rx="1" fill="#334155" />
          <rect x="2" y="32" width="11" height="11" rx="1" fill="#334155" />
          <rect x="20" y="6" width="5" height="5" rx="0.8" fill="#0ea5e9" opacity="0.55" />
          <rect x="20" y="34" width="5" height="5" rx="0.8" fill="#0ea5e9" opacity="0.55" />
          <rect x="6" y="20" width="5" height="5" rx="0.8" fill="#0ea5e9" opacity="0.55" />
          <rect x="34" y="20" width="5" height="5" rx="0.8" fill="#0ea5e9" opacity="0.55" />
          <rect x="19" y="19" width="7" height="7" rx="1" fill="#10b981" opacity="0.65" />

          {hud.teams.map((t) =>
            t.bedAlive ? (
              <rect
                key={`bed_${t.id}`}
                x={t.bedTile.x - 1}
                y={t.bedTile.z - 1}
                width="2.5"
                height="2.5"
                rx="0.4"
                fill={t.color}
                stroke="#0f172a"
                strokeWidth="0.4"
              />
            ) : null,
          )}

          {hud.minimapActors
            .filter((a) => !a.invis || a.isPlayer)
            .map((a, idx) => (
              <circle
                key={idx}
                cx={a.tx}
                cy={a.tz}
                r={a.isPlayer ? 1.8 : 1.3}
                fill={a.isPlayer ? '#ffffff' : a.color}
                stroke="#0f172a"
                strokeWidth="0.35"
              />
            ))}
        </svg>
      </div>

      {/* BOTTOM-RIGHT NON-BLOCKING POINTER LOCK HINT */}
      {!hud.pointerLocked && hud.shopMode === 'none' && (
        <div
          className="fixed bottom-3 right-3 hidden md:block rounded-lg border border-slate-700/70 px-2.5 py-1.5 text-[11px] text-slate-300"
          style={{ backgroundColor: 'rgba(8, 14, 28, 0.8)' }}
        >
          Click canvas to lock mouse look · Arrows also turn
        </div>
      )}

      {/* BOTTOM-CENTER AUTHENTIC MINECRAFT VITALS + SKILL XP BAR + 9-SLOT HOTBAR */}
      <div className="fixed inset-x-0 bottom-3 flex flex-col items-center gap-1 pointer-events-none">
        {hud.hotbar[hud.selectedSlot] && (
          <div
            className="rounded px-2.5 py-0.5 text-xs font-semibold text-white hud-text-stroke"
            style={{ backgroundColor: 'rgba(8, 14, 28, 0.72)' }}
          >
            {hud.hotbar[hud.selectedSlot]!.label}
          </div>
        )}

        {/* Hearts, Armor, Traps & Movement Status */}
        <div className="flex w-[430px] max-w-[95vw] items-end justify-between px-1">
          <div className="flex flex-col gap-0.5">
            {/* 10 Armor Icons */}
            <div className="flex items-center gap-0.5">
              {Array.from({ length: 10 }).map((_, i) => (
                <ArmorIcon key={i} filled={armorPoints >= (i + 1) * 2} />
              ))}
            </div>
            {/* 10 Hearts + Golden Absorption */}
            <div className="flex items-center gap-0.5">
              {Array.from({ length: 10 }).map((_, i) => {
                const fullThreshold = (i + 1) * 10;
                const halfThreshold = i * 10 + 5;
                const state =
                  hud.hp >= fullThreshold ? 'full' : hud.hp >= halfThreshold ? 'half' : 'empty';
                return <HeartIcon key={i} state={state} />;
              })}
              {Array.from({ length: Math.min(4, absorptionHearts) }).map((_, i) => (
                <HeartIcon key={`abs_${i}`} state="gold" />
              ))}
            </div>
          </div>

          <div className="flex items-center gap-1.5 text-[10px] font-bold">
            {hud.blocking && (
              <span className="rounded bg-sky-500/80 px-1.5 py-0.5 text-slate-950">BLOCKING</span>
            )}
            {hud.sneaking && (
              <span className="rounded bg-amber-400/85 px-1.5 py-0.5 text-slate-950">SNEAK</span>
            )}
            {hud.sprinting && (
              <span className="rounded bg-emerald-400/85 px-1.5 py-0.5 text-slate-950">SPRINT</span>
            )}
            {hud.passiveRegenActive && (
              <span className="rounded bg-emerald-500/85 px-1.5 py-0.5 text-slate-950">
                +REGEN
              </span>
            )}
            {hud.rageStacks > 0 && (
              <span className="rounded bg-rose-500/85 px-1.5 py-0.5 text-white">
                RAGE x{hud.rageStacks}
              </span>
            )}
            {myTeam.traps.length > 0 && (
              <span className="rounded border border-sky-400/50 bg-slate-900/90 px-1.5 py-0.5 text-sky-300">
                Traps {myTeam.traps.length}/3
              </span>
            )}
          </div>
        </div>

        {/* Minecraft XP Bar -> Kit [Q] Active Cooldown */}
        <div className="pointer-events-auto flex w-[430px] max-w-[95vw] items-center gap-2 px-1">
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onTriggerAbility();
            }}
            aria-label={`Activate ${hud.kitName} skill Q`}
            className="relative h-2.5 flex-1 overflow-hidden rounded-full border border-slate-950 bg-slate-900"
          >
            <div
              className="h-full transition-all duration-100"
              style={{
                width: `${Math.round(skillProgress * 100)}%`,
                backgroundColor: skillReady ? '#84cc16' : '#f59e0b',
              }}
            />
          </button>
          <span
            className={`font-mono-num text-[11px] font-bold hud-text-stroke ${
              skillReady ? 'text-lime-400' : 'text-amber-300'
            }`}
          >
            [Q] {skillReady ? 'READY' : `${hud.kitCooldown.toFixed(1)}s`}
          </span>
        </div>

        {/* 9-Slot Minecraft Hotbar */}
        <div
          className="pointer-events-auto flex items-center gap-1 rounded-lg border-2 border-slate-700 p-1 shadow-2xl"
          style={{ backgroundColor: 'rgba(12, 16, 26, 0.9)' }}
        >
          {Array.from({ length: 9 }).map((_, idx) => {
            const slot = hud.hotbar[idx] ?? null;
            const selected = hud.selectedSlot === idx;
            return (
              <button
                key={idx}
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onSelectSlot(idx);
                }}
                aria-label={slot ? `Slot ${idx + 1}: ${slot.label}` : `Empty Slot ${idx + 1}`}
                className={`relative flex h-11 w-11 items-center justify-center rounded border-2 transition-colors ${
                  selected
                    ? 'border-white bg-slate-700/80'
                    : 'border-slate-800 bg-slate-950/85 hover:border-slate-600'
                }`}
              >
                <span className="absolute left-1 top-0 font-mono-num text-[9px] text-slate-500">
                  {idx + 1}
                </span>
                {slot && <SlotGlyph slot={slot} teamColor={myTeam.color} />}
                {slot && slot.count > 1 && (
                  <span className="absolute bottom-0 right-1 font-mono-num text-[11px] font-extrabold text-white hud-text-stroke">
                    {slot.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
});
