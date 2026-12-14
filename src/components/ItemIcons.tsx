import React from 'react';
import type { HotbarSlot, ItemSlotKind, ResourceType } from '../game/types';

export const TIER_COLORS: Record<string, string> = {
  wood: '#b45309',
  stone: '#94a3b8',
  iron: '#f8fafc',
  diamond: '#22d3ee',
};

export const OreIconSvg: React.FC<{ resource: ResourceType; size?: number }> = ({
  resource,
  size = 18,
}) => {
  if (resource === 'iron') {
    return (
      <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
        <rect x="8" y="2" width="5" height="1" fill="#334155" />
        <rect x="6" y="3" width="8" height="1" fill="#334155" />
        <rect x="4" y="4" width="11" height="2" fill="#334155" />
        <rect x="2" y="6" width="13" height="4" fill="#334155" />
        <rect x="2" y="10" width="12" height="1" fill="#334155" />
        <rect x="3" y="11" width="9" height="1" fill="#334155" />
        <rect x="4" y="12" width="7" height="1" fill="#334155" />
        <rect x="8" y="3" width="4" height="1" fill="#ffffff" />
        <rect x="6" y="4" width="4" height="1" fill="#ffffff" />
        <rect x="4" y="5" width="3" height="1" fill="#ffffff" />
        <rect x="3" y="6" width="2" height="1" fill="#ffffff" />
        <rect x="10" y="4" width="4" height="1" fill="#e2e8f0" />
        <rect x="7" y="5" width="7" height="1" fill="#e2e8f0" />
        <rect x="5" y="6" width="6" height="1" fill="#e2e8f0" />
        <rect x="3" y="7" width="5" height="2" fill="#e2e8f0" />
        <rect x="8" y="7" width="5" height="2" fill="#cbd5e1" />
        <rect x="11" y="6" width="3" height="1" fill="#cbd5e1" />
        <rect x="3" y="9" width="8" height="1" fill="#cbd5e1" />
        <rect x="3" y="10" width="6" height="1" fill="#cbd5e1" />
        <rect x="11" y="9" width="3" height="1" fill="#64748b" />
        <rect x="9" y="10" width="4" height="1" fill="#64748b" />
        <rect x="4" y="11" width="7" height="1" fill="#64748b" />
      </svg>
    );
  }

  if (resource === 'gold') {
    return (
      <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
        <rect x="8" y="2" width="5" height="1" fill="#713f12" />
        <rect x="6" y="3" width="8" height="1" fill="#713f12" />
        <rect x="4" y="4" width="11" height="2" fill="#713f12" />
        <rect x="2" y="6" width="13" height="4" fill="#713f12" />
        <rect x="2" y="10" width="12" height="1" fill="#713f12" />
        <rect x="3" y="11" width="9" height="1" fill="#713f12" />
        <rect x="4" y="12" width="7" height="1" fill="#713f12" />
        <rect x="8" y="3" width="4" height="1" fill="#fef9c3" />
        <rect x="6" y="4" width="4" height="1" fill="#fef9c3" />
        <rect x="4" y="5" width="3" height="1" fill="#fef9c3" />
        <rect x="3" y="6" width="2" height="1" fill="#fef9c3" />
        <rect x="10" y="4" width="4" height="1" fill="#facc15" />
        <rect x="7" y="5" width="7" height="1" fill="#facc15" />
        <rect x="5" y="6" width="6" height="1" fill="#facc15" />
        <rect x="3" y="7" width="5" height="2" fill="#facc15" />
        <rect x="8" y="7" width="5" height="2" fill="#eab308" />
        <rect x="11" y="6" width="3" height="1" fill="#eab308" />
        <rect x="3" y="9" width="8" height="1" fill="#eab308" />
        <rect x="3" y="10" width="6" height="1" fill="#eab308" />
        <rect x="11" y="9" width="3" height="1" fill="#a16207" />
        <rect x="9" y="10" width="4" height="1" fill="#a16207" />
        <rect x="4" y="11" width="7" height="1" fill="#a16207" />
      </svg>
    );
  }

  if (resource === 'diamond') {
    return (
      <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
        <rect x="5" y="1" width="6" height="1" fill="#0e4f5c" />
        <rect x="4" y="2" width="8" height="1" fill="#0e4f5c" />
        <rect x="3" y="3" width="10" height="1" fill="#0e4f5c" />
        <rect x="2" y="4" width="12" height="5" fill="#0e4f5c" />
        <rect x="2" y="9" width="12" height="1" fill="#0e4f5c" />
        <rect x="3" y="10" width="10" height="1" fill="#0e4f5c" />
        <rect x="4" y="11" width="8" height="1" fill="#0e4f5c" />
        <rect x="5" y="12" width="6" height="1" fill="#0e4f5c" />
        <rect x="7" y="13" width="2" height="1" fill="#0e4f5c" />
        <rect x="5" y="2" width="5" height="1" fill="#a5f3fc" />
        <rect x="4" y="3" width="8" height="1" fill="#22d3ee" />
        <rect x="3" y="4" width="10" height="5" fill="#22d3ee" />
        <rect x="3" y="9" width="9" height="1" fill="#22d3ee" />
        <rect x="4" y="10" width="7" height="1" fill="#22d3ee" />
        <rect x="5" y="11" width="4" height="1" fill="#22d3ee" />
        <rect x="4" y="3" width="2" height="2" fill="#ffffff" />
        <rect x="6" y="6" width="2" height="1" fill="#a5f3fc" />
        <rect x="5" y="7" width="3" height="1" fill="#a5f3fc" />
        <rect x="12" y="4" width="1" height="5" fill="#0891b2" />
        <rect x="11" y="9" width="2" height="1" fill="#0891b2" />
        <rect x="9" y="10" width="3" height="1" fill="#0891b2" />
        <rect x="7" y="11" width="4" height="1" fill="#0891b2" />
        <rect x="6" y="12" width="4" height="1" fill="#0891b2" />
      </svg>
    );
  }

  return (
    <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
      <rect x="6" y="1" width="4" height="1" fill="#064e3b" />
      <rect x="4" y="2" width="8" height="1" fill="#064e3b" />
      <rect x="3" y="3" width="10" height="2" fill="#064e3b" />
      <rect x="2" y="5" width="12" height="5" fill="#064e3b" />
      <rect x="3" y="10" width="10" height="2" fill="#064e3b" />
      <rect x="4" y="12" width="8" height="1" fill="#064e3b" />
      <rect x="6" y="13" width="4" height="1" fill="#064e3b" />
      <rect x="6" y="2" width="4" height="1" fill="#a7f3d0" />
      <rect x="4" y="3" width="7" height="2" fill="#10b981" />
      <rect x="3" y="5" width="10" height="5" fill="#10b981" />
      <rect x="4" y="10" width="8" height="1" fill="#10b981" />
      <rect x="5" y="11" width="6" height="1" fill="#10b981" />
      <rect x="4" y="3" width="2" height="1" fill="#ffffff" />
      <rect x="4" y="4" width="1" height="1" fill="#ffffff" />
      <rect x="6" y="6" width="2" height="1" fill="#a7f3d0" />
      <rect x="5" y="7" width="3" height="1" fill="#a7f3d0" />
      <rect x="11" y="4" width="2" height="6" fill="#047857" />
      <rect x="10" y="8" width="2" height="2" fill="#047857" />
      <rect x="6" y="9" width="6" height="2" fill="#047857" />
      <rect x="5" y="11" width="6" height="1" fill="#047857" />
      <rect x="6" y="12" width="4" height="1" fill="#047857" />
    </svg>
  );
};

export const SlotGlyph: React.FC<{ slot: HotbarSlot; teamColor: string }> = ({ slot, teamColor }) => {
  const kind: ItemSlotKind = slot.kind;
  const tierCol = TIER_COLORS[slot.tier ?? 'wood'] ?? '#f8fafc';

  if (kind === 'ore_iron') return <OreIconSvg resource="iron" size={24} />;
  if (kind === 'ore_gold') return <OreIconSvg resource="gold" size={24} />;
  if (kind === 'ore_diamond') return <OreIconSvg resource="diamond" size={24} />;
  if (kind === 'ore_emerald') return <OreIconSvg resource="emerald" size={24} />;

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
    if (kind === 'block_lantern') {
      return (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M12 3V6" stroke="#475569" strokeWidth="2.2" />
          <rect x="7" y="6" width="10" height="12" rx="2" fill="#f59e0b" stroke="#1e293b" strokeWidth="2" />
          <rect x="9.5" y="9" width="5" height="6" fill="#fef08a" />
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
                : kind === 'block_stone_bricks'
                  ? '#94a3b8'
                  : kind === 'block_oak_log'
                    ? '#78350f'
                    : kind === 'block_quartz'
                      ? '#f8fafc'
                      : kind === 'block_gold'
                        ? '#facc15'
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
