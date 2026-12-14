import type {
  Actor,
  ItemSlotKind,
  ShopItem,
  TeamState,
  TeamUpgradeDef,
  TeamUpgradeId,
  TeamUpgradesState,
  ToolTier,
  TrapDef,
  TrapId,
  Wallet,
} from './types';
import { isOreSlotKind, syncOreHotbarSlots } from './rules';

export const SHOP_ITEMS: ShopItem[] = [
  // Blocks
  {
    id: 'wool_16',
    name: 'Wool x16',
    description: 'Fast bridging & light bed defense',
    category: 'blocks',
    quickBuy: true,
    costResource: 'iron',
    costAmount: 4,
    grantKind: 'hotbar_item',
    slotKind: 'block_wool',
    quantity: 16,
  },
  {
    id: 'clay_16',
    name: 'Hardened Clay x16',
    description: 'Sturdy colored shell · Faster with Pickaxe',
    category: 'blocks',
    costResource: 'iron',
    costAmount: 12,
    grantKind: 'hotbar_item',
    slotKind: 'block_clay',
    quantity: 16,
  },
  {
    id: 'glass_4',
    name: 'Blast-Proof Glass x4',
    description: 'Immune to Fireballs and TNT explosions',
    category: 'blocks',
    quickBuy: true,
    costResource: 'iron',
    costAmount: 12,
    grantKind: 'hotbar_item',
    slotKind: 'block_glass',
    quantity: 4,
  },
  {
    id: 'endstone_12',
    name: 'End Stone x12',
    description: 'Dense bed shell · Resists Fireballs',
    category: 'blocks',
    quickBuy: true,
    costResource: 'iron',
    costAmount: 24,
    grantKind: 'hotbar_item',
    slotKind: 'block_endstone',
    quantity: 12,
  },
  {
    id: 'ladder_8',
    name: 'Ladder x8',
    description: 'Scale walls, clutch falls & climb towers',
    category: 'blocks',
    costResource: 'iron',
    costAmount: 4,
    grantKind: 'hotbar_item',
    slotKind: 'block_ladder',
    quantity: 8,
  },
  {
    id: 'wood_16',
    name: 'Oak Wood Planks x16',
    description: 'Strong against hands & picks · Weak to Axes',
    category: 'blocks',
    quickBuy: true,
    costResource: 'gold',
    costAmount: 4,
    grantKind: 'hotbar_item',
    slotKind: 'block_wood',
    quantity: 16,
  },
  {
    id: 'obsidian_4',
    name: 'Obsidian x4',
    description: 'Maximum bed protection · Needs Diamond Pickaxe',
    category: 'blocks',
    costResource: 'emerald',
    costAmount: 4,
    grantKind: 'hotbar_item',
    slotKind: 'block_obsidian',
    quantity: 4,
  },

  // Melee
  {
    id: 'stone_sword',
    name: 'Stone Sword',
    description: '26 melee damage · Replaces Wood Sword',
    category: 'melee',
    quickBuy: true,
    costResource: 'iron',
    costAmount: 10,
    grantKind: 'sword',
    swordTier: 'stone',
  },
  {
    id: 'iron_sword',
    name: 'Iron Sword',
    description: '34 melee damage · Strong duel blade',
    category: 'melee',
    quickBuy: true,
    costResource: 'gold',
    costAmount: 7,
    grantKind: 'sword',
    swordTier: 'iron',
  },
  {
    id: 'diamond_sword',
    name: 'Diamond Sword',
    description: '46 melee damage · End-game blade',
    category: 'melee',
    costResource: 'emerald',
    costAmount: 4,
    grantKind: 'sword',
    swordTier: 'diamond',
  },
  {
    id: 'knockback_stick',
    name: 'Knockback Stick',
    description: 'Knockback I · Sends bridge enemies into the void',
    category: 'melee',
    quickBuy: true,
    costResource: 'gold',
    costAmount: 5,
    grantKind: 'hotbar_item',
    slotKind: 'knockback_stick',
    quantity: 1,
  },

  // Armor (Permanent)
  {
    id: 'chain_armor',
    name: 'Permanent Chainmail',
    description: 'Permanent -18% incoming damage across respawns',
    category: 'armor',
    quickBuy: true,
    costResource: 'iron',
    costAmount: 40,
    grantKind: 'armor',
    armorTier: 'chain',
  },
  {
    id: 'iron_armor',
    name: 'Permanent Iron Armor',
    description: 'Permanent -32% incoming damage across respawns',
    category: 'armor',
    quickBuy: true,
    costResource: 'gold',
    costAmount: 12,
    grantKind: 'armor',
    armorTier: 'iron',
  },
  {
    id: 'diamond_armor',
    name: 'Permanent Diamond Armor',
    description: 'Permanent -48% incoming damage across respawns',
    category: 'armor',
    costResource: 'emerald',
    costAmount: 6,
    grantKind: 'armor',
    armorTier: 'diamond',
  },

  // Tools (Hypixel progressive upgradeable Pickaxe & Axe + Permanent Shears)
  {
    id: 'shears',
    name: 'Permanent Shears',
    description: 'Shreds Wool instantly · Kept forever',
    category: 'tools',
    quickBuy: true,
    costResource: 'iron',
    costAmount: 20,
    grantKind: 'shears',
  },
  {
    id: 'pickaxe_upgrade',
    name: 'Pickaxe Upgrade',
    description: 'Upgrades Wood -> Stone -> Iron -> Diamond Pickaxe',
    category: 'tools',
    quickBuy: true,
    costResource: 'iron',
    costAmount: 10, // Dynamic cost computed by getToolUpgradeCost()
    grantKind: 'pickaxe_upgrade',
  },
  {
    id: 'axe_upgrade',
    name: 'Axe Upgrade',
    description: 'Upgrades Wood -> Stone -> Iron -> Diamond Axe (shreds Wood)',
    category: 'tools',
    quickBuy: true,
    costResource: 'iron',
    costAmount: 10, // Dynamic cost computed by getToolUpgradeCost()
    grantKind: 'axe_upgrade',
  },

  // Ranged
  {
    id: 'void_bow',
    name: 'Bow',
    description: 'Long-range knockback shots · Uses Arrows',
    category: 'ranged',
    costResource: 'gold',
    costAmount: 12,
    grantKind: 'hotbar_item',
    slotKind: 'void_bow',
    quantity: 1,
    bowPower: 0,
  },
  {
    id: 'power_bow',
    name: 'Bow (Power I)',
    description: 'Boosted +30% arrow damage',
    category: 'ranged',
    costResource: 'gold',
    costAmount: 24,
    grantKind: 'hotbar_item',
    slotKind: 'void_bow',
    quantity: 1,
    bowPower: 1,
  },
  {
    id: 'arrows_8',
    name: 'Arrows x8',
    description: 'Ammunition for Bows',
    category: 'ranged',
    costResource: 'gold',
    costAmount: 2,
    grantKind: 'hotbar_item',
    slotKind: 'arrow',
    quantity: 8,
  },

  // Potions
  {
    id: 'potion_speed',
    name: 'Speed II Potion (45s)',
    description: '+40% sprint & strafe speed',
    category: 'potions',
    costResource: 'emerald',
    costAmount: 1,
    grantKind: 'hotbar_item',
    slotKind: 'potion_speed',
    quantity: 1,
  },
  {
    id: 'potion_jump',
    name: 'Jump V Potion (45s)',
    description: 'Leap over 3-block walls and bridges',
    category: 'potions',
    costResource: 'emerald',
    costAmount: 1,
    grantKind: 'hotbar_item',
    slotKind: 'potion_jump',
    quantity: 1,
  },
  {
    id: 'potion_invis',
    name: 'Invisibility Potion (30s)',
    description: 'Hides your player & armor for stealth bed rushes',
    category: 'potions',
    costResource: 'emerald',
    costAmount: 2,
    grantKind: 'hotbar_item',
    slotKind: 'potion_invis',
    quantity: 1,
  },

  // Utility
  {
    id: 'golden_apple',
    name: 'Golden Apple',
    description: 'Restores 50 HP + 20 absorption shield',
    category: 'utility',
    quickBuy: true,
    costResource: 'gold',
    costAmount: 3,
    grantKind: 'hotbar_item',
    slotKind: 'golden_apple',
    quantity: 1,
  },
  {
    id: 'fireball',
    name: 'Fireball',
    description: 'Explodes blocks & launches players (supports fireball jump!)',
    category: 'utility',
    quickBuy: true,
    costResource: 'iron',
    costAmount: 40,
    grantKind: 'hotbar_item',
    slotKind: 'fireball',
    quantity: 1,
  },
  {
    id: 'tnt',
    name: 'TNT',
    description: 'Auto-ignites on placement · Shatters Endstone & Wood',
    category: 'utility',
    quickBuy: true,
    costResource: 'gold',
    costAmount: 4,
    grantKind: 'hotbar_item',
    slotKind: 'tnt',
    quantity: 1,
  },
  {
    id: 'popup_tower',
    name: 'Compact Pop-Up Tower',
    description: 'Deploys a multi-layer 3D Wool fortress tower with ladder',
    category: 'utility',
    costResource: 'iron',
    costAmount: 24,
    grantKind: 'hotbar_item',
    slotKind: 'popup_tower',
    quantity: 1,
  },
  {
    id: 'bridge_egg',
    name: 'Bridge Egg',
    description: 'Throws an egg that builds a 3D wool skybridge in mid-air',
    category: 'utility',
    costResource: 'emerald',
    costAmount: 1,
    grantKind: 'hotbar_item',
    slotKind: 'bridge_egg',
    quantity: 1,
  },
  {
    id: 'magic_milk',
    name: 'Magic Milk',
    description: 'Avoid triggering enemy base traps for 30s',
    category: 'utility',
    costResource: 'gold',
    costAmount: 4,
    grantKind: 'hotbar_item',
    slotKind: 'magic_milk',
    quantity: 1,
  },
  {
    id: 'ender_pearl',
    name: 'Ender Pearl',
    description: 'Teleports to impact point for clutch saves or rushes',
    category: 'utility',
    costResource: 'emerald',
    costAmount: 4,
    grantKind: 'hotbar_item',
    slotKind: 'ender_pearl',
    quantity: 1,
  },
  {
    id: 'golem_egg',
    name: 'Dream Defender (Iron Golem)',
    description: 'Spawns an armored Iron Golem to guard your base',
    category: 'utility',
    costResource: 'iron',
    costAmount: 120,
    grantKind: 'hotbar_item',
    slotKind: 'golem_egg',
    quantity: 1,
  },
];

export const TEAM_UPGRADES: TeamUpgradeDef[] = [
  {
    id: 'sharpness',
    name: 'Sharpened Swords',
    description: 'Your team permanently gains Sharpness I (+22% melee damage).',
    maxTier: 1,
    costs: [4],
  },
  {
    id: 'protection',
    name: 'Reinforced Armor',
    description: 'Your team permanently gains Protection I-IV (-10% to -36% dmg).',
    maxTier: 4,
    costs: [2, 4, 8, 16],
  },
  {
    id: 'haste',
    name: 'Maniac Miner',
    description: 'All teammates gain Haste I / II (+35% / +70% block breaking).',
    maxTier: 2,
    costs: [2, 4],
  },
  {
    id: 'forge',
    name: 'Iron / Molten Forge',
    description: 'Upgrade island generator speed (+50% / +100% / Emeralds / +200%).',
    maxTier: 4,
    costs: [2, 4, 6, 8],
  },
  {
    id: 'heal_pool',
    name: 'Heal Pool',
    description: 'Creates a Regeneration field (+4 HP/s) around your island.',
    maxTier: 1,
    costs: [1],
  },
  {
    id: 'dragon_buff',
    name: 'Dragon Buff',
    description: 'Your team gains +20% Void Surge during Sudden Death.',
    maxTier: 1,
    costs: [5],
  },
];

export const TEAM_TRAPS: TrapDef[] = [
  {
    id: 'its_a_trap',
    name: "It's a Trap!",
    description: 'Inflicts Slowness & disorientation for 6s when an enemy enters base.',
  },
  {
    id: 'counter_offensive',
    name: 'Counter-Offensive Trap',
    description: 'Grants Speed II & Jump Boost to defenders when triggered.',
  },
  {
    id: 'miner_fatigue',
    name: 'Miner Fatigue Trap',
    description: 'Inflicts Mining Fatigue (-55% break speed) for 10s on intruders.',
  },
];

const ARMOR_RANK: Record<string, number> = { leather: 0, chain: 1, iron: 2, diamond: 3 };
const SWORD_RANK: Record<string, number> = { wood: 0, stone: 1, iron: 2, diamond: 3 };
const TOOL_NEXT: Record<ToolTier, { next: ToolTier; resource: keyof Wallet; amount: number } | null> = {
  none: { next: 'wood', resource: 'iron', amount: 10 },
  wood: { next: 'stone', resource: 'iron', amount: 10 },
  stone: { next: 'iron', resource: 'gold', amount: 3 },
  iron: { next: 'diamond', resource: 'gold', amount: 6 },
  diamond: null,
};

export function getToolUpgradeInfo(current: ToolTier): {
  next: ToolTier | null;
  resource: keyof Wallet;
  amount: number;
} {
  const step = TOOL_NEXT[current];
  if (!step) return { next: null, resource: 'gold', amount: 0 };
  return step;
}

export function getNextTrapCost(team: { traps: TrapId[] }): number | null {
  if (team.traps.length >= 3) return null;
  if (team.traps.length === 0) return 1;
  if (team.traps.length === 1) return 2;
  return 4;
}

export const ITEM_LABELS: Record<ItemSlotKind, string> = {
  sword: 'Sword',
  knockback_stick: 'KB Stick',
  void_bow: 'Bow',
  arrow: 'Arrows',
  pickaxe: 'Pickaxe',
  axe: 'Axe',
  shears: 'Shears',
  block_wool: 'Wool',
  block_clay: 'Hard Clay',
  block_wood: 'Oak Planks',
  block_endstone: 'End Stone',
  block_glass: 'Blast Glass',
  block_obsidian: 'Obsidian',
  block_ladder: 'Ladder',
  block_stone_bricks: 'Stone Bricks',
  block_oak_log: 'Oak Timber',
  block_quartz: 'Royal Quartz',
  block_gold: 'Gold Block',
  block_lantern: 'Lantern',
  fireball: 'Fireball',
  tnt: 'TNT',
  golden_apple: 'Golden Apple',
  potion_speed: 'Speed II',
  potion_jump: 'Jump V',
  potion_invis: 'Invisibility',
  magic_milk: 'Magic Milk',
  bridge_egg: 'Bridge Egg',
  ender_pearl: 'Ender Pearl',
  popup_tower: 'Pop-Up Tower',
  golem_egg: 'Iron Golem',
  ore_iron: 'Iron Ingot',
  ore_gold: 'Gold Ingot',
  ore_diamond: 'Diamond',
  ore_emerald: 'Emerald',
};

export function canAfford(wallet: Wallet, resource: keyof Wallet, amount: number): boolean {
  return wallet[resource] >= amount;
}

export function addHotbarItem(
  actor: Actor,
  kind: ItemSlotKind,
  quantity: number,
  tier?: string,
): boolean {
  // Stackable unless tool/sword/bow
  const nonStack =
    kind === 'sword' ||
    kind === 'pickaxe' ||
    kind === 'axe' ||
    kind === 'shears' ||
    kind === 'void_bow' ||
    kind === 'knockback_stick';
  if (!nonStack) {
    const existing = actor.hotbar.find((s) => s && s.kind === kind);
    if (existing) {
      existing.count += quantity;
      return true;
    }
  } else {
    const existing = actor.hotbar.find((s) => s && s.kind === kind);
    if (existing) {
      if (tier) existing.tier = tier;
      return true;
    }
  }
  let emptyIdx = actor.hotbar.findIndex((s) => s === null);
  if (emptyIdx === -1 && !isOreSlotKind(kind)) {
    // Move an ore stack out of hotbar (still preserved in wallet & Backpack UI) so gear purchases succeed
    const orePriority: ItemSlotKind[] = ['ore_iron', 'ore_gold', 'ore_diamond', 'ore_emerald'];
    for (const oreKind of orePriority) {
      const idx = actor.hotbar.findIndex((s) => s?.kind === oreKind);
      if (idx !== -1) {
        actor.hotbar[idx] = null;
        emptyIdx = idx;
        break;
      }
    }
  }
  if (emptyIdx === -1) return false;
  actor.hotbar[emptyIdx] = {
    kind,
    label: tier ? `${tier.charAt(0).toUpperCase() + tier.slice(1)} ${ITEM_LABELS[kind]}` : ITEM_LABELS[kind],
    count: quantity,
    tier,
  };
  return true;
}

export function purchaseShopItem(
  actor: Actor,
  item: ShopItem,
): { ok: boolean; reason?: string } {
  if (item.grantKind === 'pickaxe_upgrade') {
    const info = getToolUpgradeInfo(actor.pickTier);
    if (!info.next) return { ok: false, reason: 'Diamond Pickaxe already owned' };
    if (!canAfford(actor.wallet, info.resource, info.amount)) {
      return { ok: false, reason: `Need ${info.amount} ${info.resource}` };
    }
    actor.wallet[info.resource] -= info.amount;
    actor.pickTier = info.next;
    const slot = actor.hotbar.find((s) => s && s.kind === 'pickaxe');
    const lbl = `${info.next.charAt(0).toUpperCase() + info.next.slice(1)} Pickaxe`;
    if (slot) {
      slot.tier = info.next;
      slot.label = lbl;
    } else {
      addHotbarItem(actor, 'pickaxe', 1, info.next);
    }
    syncOreHotbarSlots(actor);
    return { ok: true };
  }

  if (item.grantKind === 'axe_upgrade') {
    const info = getToolUpgradeInfo(actor.axeTier);
    if (!info.next) return { ok: false, reason: 'Diamond Axe already owned' };
    if (!canAfford(actor.wallet, info.resource, info.amount)) {
      return { ok: false, reason: `Need ${info.amount} ${info.resource}` };
    }
    actor.wallet[info.resource] -= info.amount;
    actor.axeTier = info.next;
    const slot = actor.hotbar.find((s) => s && s.kind === 'axe');
    const lbl = `${info.next.charAt(0).toUpperCase() + info.next.slice(1)} Axe`;
    if (slot) {
      slot.tier = info.next;
      slot.label = lbl;
    } else {
      addHotbarItem(actor, 'axe', 1, info.next);
    }
    syncOreHotbarSlots(actor);
    return { ok: true };
  }

  if (!canAfford(actor.wallet, item.costResource, item.costAmount)) {
    return { ok: false, reason: `Need ${item.costAmount} ${item.costResource}` };
  }

  if (item.grantKind === 'armor' && item.armorTier) {
    if (ARMOR_RANK[actor.armorTier] >= ARMOR_RANK[item.armorTier]) {
      return { ok: false, reason: 'Already equipped or higher armor' };
    }
    actor.wallet[item.costResource] -= item.costAmount;
    actor.armorTier = item.armorTier;
    syncOreHotbarSlots(actor);
    return { ok: true };
  }

  if (item.grantKind === 'sword' && item.swordTier) {
    if (SWORD_RANK[actor.swordTier] >= SWORD_RANK[item.swordTier]) {
      return { ok: false, reason: 'Already own equal or better sword' };
    }
    actor.wallet[item.costResource] -= item.costAmount;
    actor.swordTier = item.swordTier;
    const swordSlot = actor.hotbar.find((s) => s && s.kind === 'sword');
    if (swordSlot) {
      swordSlot.tier = item.swordTier;
      swordSlot.label =
        item.swordTier.charAt(0).toUpperCase() + item.swordTier.slice(1) + ' Sword';
    }
    syncOreHotbarSlots(actor);
    return { ok: true };
  }

  if (item.grantKind === 'shears') {
    if (actor.hasShears) {
      return { ok: false, reason: 'Already own Shears' };
    }
    actor.wallet[item.costResource] -= item.costAmount;
    actor.hasShears = true;
    addHotbarItem(actor, 'shears', 1);
    syncOreHotbarSlots(actor);
    return { ok: true };
  }

  if (item.grantKind === 'hotbar_item' && item.slotKind) {
    if (item.slotKind === 'void_bow') {
      const targetPower = item.bowPower ?? 0;
      const existingBow = actor.hotbar.find((s) => s && s.kind === 'void_bow');
      if (existingBow && actor.bowPower >= targetPower) {
        return { ok: false, reason: 'Already own equal or stronger Bow' };
      }
      const hasSlotOrOre =
        Boolean(existingBow) || actor.hotbar.some((s) => s === null || isOreSlotKind(s.kind));
      if (!hasSlotOrOre) {
        return { ok: false, reason: 'Hotbar is full (9 slots)' };
      }
      actor.wallet[item.costResource] -= item.costAmount;
      actor.bowPower = Math.max(actor.bowPower, targetPower);
      if (existingBow) {
        existingBow.label = targetPower > 0 ? 'Bow (Power I)' : 'Bow';
      } else {
        addHotbarItem(actor, 'void_bow', 1);
      }
      syncOreHotbarSlots(actor);
      return { ok: true };
    }

    let qty = item.quantity ?? 1;
    if (actor.kit.passive === 'bulk_builder' && item.category === 'blocks') {
      qty = Math.ceil(qty * 1.25);
    }
    const existing = actor.hotbar.find((s) => s && s.kind === item.slotKind);
    const hasEmptyOrOre = actor.hotbar.some((s) => s === null || isOreSlotKind(s.kind));
    if (!existing && !hasEmptyOrOre) {
      return { ok: false, reason: 'Hotbar is full (9 slots)' };
    }
    actor.wallet[item.costResource] -= item.costAmount;
    addHotbarItem(actor, item.slotKind, qty);
    syncOreHotbarSlots(actor);
    return { ok: true };
  }

  return { ok: false, reason: 'Invalid item' };
}

export function purchaseTeamUpgrade(
  wallet: Wallet,
  upgrades: TeamUpgradesState,
  upgradeId: TeamUpgradeId,
): { ok: boolean; newTier?: number; reason?: string } {
  const def = TEAM_UPGRADES.find((u) => u.id === upgradeId);
  if (!def) return { ok: false, reason: 'Unknown upgrade' };
  const currentTier = upgrades[upgradeId];
  if (currentTier >= def.maxTier) {
    return { ok: false, reason: 'Max tier reached' };
  }
  const cost = def.costs[currentTier];
  if (wallet.diamond < cost) {
    return { ok: false, reason: `Need ${cost} Diamonds` };
  }
  wallet.diamond -= cost;
  upgrades[upgradeId] = currentTier + 1;
  return { ok: true, newTier: currentTier + 1 };
}

export function purchaseTeamTrap(
  wallet: Wallet,
  team: TeamState,
  trapId: TrapId,
): { ok: boolean; reason?: string } {
  const cost = getNextTrapCost(team);
  if (cost === null) {
    return { ok: false, reason: 'Trap queue full (max 3)' };
  }
  if (wallet.diamond < cost) {
    return { ok: false, reason: `Need ${cost} Diamond${cost > 1 ? 's' : ''}` };
  }
  wallet.diamond -= cost;
  team.traps.push(trapId);
  return { ok: true };
}
