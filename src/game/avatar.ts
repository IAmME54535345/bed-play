import type { TeamId } from './types';
import {
  type MinecraftSkinData,
  type MinecraftSkinModel,
  sanitizeMinecraftSkinData,
} from './mcSkin';

export type { MinecraftSkinData, MinecraftSkinModel };

export type AvatarHairStyleId = 'none' | 'classic' | 'spiky' | 'swept' | 'long';
export type AvatarAccessoryId = 'none' | 'crown' | 'headband' | 'horns' | 'halo';
export type AvatarOutfitId = 'tunic' | 'hoodie' | 'knight' | 'cyber';
export type AvatarCapeId = 'none' | 'team' | 'royal' | 'void';

export interface AvatarConfig {
  skinTone: string;
  eyeColor: string;
  hairStyle: AvatarHairStyleId;
  hairColor: string;
  accessory: AvatarAccessoryId;
  outfit: AvatarOutfitId;
  primaryColor: string;
  pantsColor: string;
  cape: AvatarCapeId;
  minecraftSkin?: MinecraftSkinData | null;
}

export interface AvatarSwatch {
  id: string;
  label: string;
  hex: string;
}

export const AVATAR_SKIN_TONES: AvatarSwatch[] = [
  { id: 'ivory', label: 'Porcelain', hex: '#fde2c8' },
  { id: 'peach', label: 'Warm Peach', hex: '#f3c69f' },
  { id: 'sunlit', label: 'Golden Tan', hex: '#e2a76f' },
  { id: 'caramel', label: 'Caramel', hex: '#c68642' },
  { id: 'umber', label: 'Chestnut', hex: '#8d5524' },
  { id: 'espresso', label: 'Deep Espresso', hex: '#59331d' },
  { id: 'frost', label: 'Frost Elf', hex: '#cfe8ff' },
  { id: 'emerald', label: 'Slime Tint', hex: '#7dd39e' },
];

export const AVATAR_EYE_COLORS: AvatarSwatch[] = [
  { id: 'obsidian', label: 'Obsidian', hex: '#1e293b' },
  { id: 'azure', label: 'Diamond Blue', hex: '#0284c7' },
  { id: 'emerald', label: 'Emerald', hex: '#10b981' },
  { id: 'amber', label: 'Gold Amber', hex: '#d97706' },
  { id: 'crimson', label: 'Crimson', hex: '#dc2626' },
  { id: 'amethyst', label: 'Ender Violet', hex: '#9333ea' },
  { id: 'cyan', label: 'Arcane Cyan', hex: '#06b6d4' },
];

export const AVATAR_HAIR_COLORS: AvatarSwatch[] = [
  { id: 'coal', label: 'Coal Black', hex: '#18181b' },
  { id: 'chestnut', label: 'Chestnut', hex: '#5c3317' },
  { id: 'blonde', label: 'Honey Gold', hex: '#eab308' },
  { id: 'auburn', label: 'Flame Red', hex: '#b91c1c' },
  { id: 'silver', label: 'Silver Frost', hex: '#cbd5e1' },
  { id: 'cobalt', label: 'Sky Blue', hex: '#2563eb' },
  { id: 'violet', label: 'Void Purple', hex: '#7c3aed' },
  { id: 'mint', label: 'Emerald Mint', hex: '#10b981' },
];

export const AVATAR_HAIRSTYLES: Array<{ id: AvatarHairStyleId; label: string }> = [
  { id: 'classic', label: 'Classic Cut' },
  { id: 'spiky', label: 'Spiky Hero' },
  { id: 'swept', label: 'Side Swept' },
  { id: 'long', label: 'Long Locks' },
  { id: 'none', label: 'Shaved' },
];

export const AVATAR_ACCESSORIES: Array<{ id: AvatarAccessoryId; label: string }> = [
  { id: 'none', label: 'None' },
  { id: 'crown', label: 'Gold Crown' },
  { id: 'headband', label: 'Ninja Band' },
  { id: 'horns', label: 'Dragon Horns' },
  { id: 'halo', label: 'Sky Halo' },
];

export const AVATAR_OUTFITS: Array<{ id: AvatarOutfitId; label: string; desc: string }> = [
  { id: 'tunic', label: 'Team Tunic', desc: 'Classic Bed Wars collar & sash' },
  { id: 'hoodie', label: 'Sky Hoodie', desc: 'Front pocket & contrast drawstrings' },
  { id: 'knight', label: 'Plate Vest', desc: 'Reinforced crest & pauldrons' },
  { id: 'cyber', label: 'Neon Core', desc: 'Glowing chest core & trim' },
];

export const AVATAR_OUTFIT_COLORS: AvatarSwatch[] = [
  { id: 'crimson', label: 'Red Team', hex: '#ef4444' },
  { id: 'amber', label: 'Solar Gold', hex: '#f59e0b' },
  { id: 'cobalt', label: 'Cobalt', hex: '#3b82f6' },
  { id: 'emerald', label: 'Jade', hex: '#10b981' },
  { id: 'violet', label: 'Royal Violet', hex: '#8b5cf6' },
  { id: 'slate', label: 'Shadow Slate', hex: '#334155' },
  { id: 'ivory', label: 'Arctic White', hex: '#e2e8f0' },
  { id: 'rose', label: 'Blaze Pink', hex: '#ec4899' },
];

export const AVATAR_PANTS_COLORS: AvatarSwatch[] = [
  { id: 'slate', label: 'Dark Slate', hex: '#1e293b' },
  { id: 'denim', label: 'Navy Denim', hex: '#1e3a8a' },
  { id: 'charcoal', label: 'Obsidian', hex: '#0f172a' },
  { id: 'khaki', label: 'Desert Khaki', hex: '#785a3c' },
  { id: 'crimson', label: 'Crimson', hex: '#7f1d1d' },
  { id: 'steel', label: 'Iron Grey', hex: '#475569' },
];

export const AVATAR_CAPES: Array<{ id: AvatarCapeId; label: string; hex: string | null }> = [
  { id: 'none', label: 'No Cape', hex: null },
  { id: 'team', label: 'Crimson Banner', hex: '#dc2626' },
  { id: 'royal', label: 'Royal Gold', hex: '#eab308' },
  { id: 'void', label: 'Ender Void', hex: '#6d28d9' },
];

export const DEFAULT_AVATAR: AvatarConfig = {
  skinTone: '#f3c69f',
  eyeColor: '#0284c7',
  hairStyle: 'spiky',
  hairColor: '#5c3317',
  accessory: 'none',
  outfit: 'tunic',
  primaryColor: '#ef4444',
  pantsColor: '#1e293b',
  cape: 'none',
};

export type CosmeticSlot = 'hairStyle' | 'accessory' | 'outfit' | 'cape';
export type CosmeticRarity = 'starter' | 'common' | 'rare' | 'epic' | 'legendary';

export interface CosmeticItemDef {
  id: string;
  slot: CosmeticSlot;
  itemId: string;
  label: string;
  description: string;
  coinPrice: number;
  gemPrice: number;
  rarity: CosmeticRarity;
}

export function cosmeticKey(slot: CosmeticSlot, itemId: string): string {
  return `${slot}:${itemId}`;
}

export const COSMETIC_CATALOG: CosmeticItemDef[] = [
  // Free Starters
  { id: 'hairStyle:classic', slot: 'hairStyle', itemId: 'classic', label: 'Classic Cut', description: 'Starter trim', coinPrice: 0, gemPrice: 0, rarity: 'starter' },
  { id: 'hairStyle:spiky', slot: 'hairStyle', itemId: 'spiky', label: 'Spiky Hero', description: 'Starter spikes', coinPrice: 0, gemPrice: 0, rarity: 'starter' },
  { id: 'hairStyle:none', slot: 'hairStyle', itemId: 'none', label: 'Shaved', description: 'Clean look', coinPrice: 0, gemPrice: 0, rarity: 'starter' },
  { id: 'accessory:none', slot: 'accessory', itemId: 'none', label: 'No Headgear', description: 'Unadorned', coinPrice: 0, gemPrice: 0, rarity: 'starter' },
  { id: 'outfit:tunic', slot: 'outfit', itemId: 'tunic', label: 'Team Tunic', description: 'Classic Bed Wars sash', coinPrice: 0, gemPrice: 0, rarity: 'starter' },
  { id: 'cape:none', slot: 'cape', itemId: 'none', label: 'No Cape', description: 'Standard back', coinPrice: 0, gemPrice: 0, rarity: 'starter' },

  // Purchasable Cosmetics
  { id: 'hairStyle:swept', slot: 'hairStyle', itemId: 'swept', label: 'Side Swept', description: 'Sleek hero hairstyle', coinPrice: 80, gemPrice: 12, rarity: 'common' },
  { id: 'hairStyle:long', slot: 'hairStyle', itemId: 'long', label: 'Long Locks', description: 'Flowing arena locks', coinPrice: 120, gemPrice: 18, rarity: 'common' },

  { id: 'accessory:headband', slot: 'accessory', itemId: 'headband', label: 'Ninja Band', description: 'Stealth cloth headband', coinPrice: 90, gemPrice: 14, rarity: 'common' },
  { id: 'accessory:crown', slot: 'accessory', itemId: 'crown', label: 'Gold Crown', description: 'Royal Bed Brawl crown', coinPrice: 250, gemPrice: 40, rarity: 'rare' },
  { id: 'accessory:horns', slot: 'accessory', itemId: 'horns', label: 'Dragon Horns', description: 'Obsidian sky horns', coinPrice: 350, gemPrice: 55, rarity: 'epic' },
  { id: 'accessory:halo', slot: 'accessory', itemId: 'halo', label: 'Sky Halo', description: 'Radiant floating ring', coinPrice: 500, gemPrice: 75, rarity: 'legendary' },

  { id: 'outfit:hoodie', slot: 'outfit', itemId: 'hoodie', label: 'Sky Hoodie', description: 'Streetwear hoodie & cords', coinPrice: 140, gemPrice: 22, rarity: 'common' },
  { id: 'outfit:knight', slot: 'outfit', itemId: 'knight', label: 'Plate Vest', description: 'Armored royal crest', coinPrice: 300, gemPrice: 45, rarity: 'rare' },
  { id: 'outfit:cyber', slot: 'outfit', itemId: 'cyber', label: 'Neon Core', description: 'Glowing prism chestplate', coinPrice: 450, gemPrice: 70, rarity: 'epic' },

  { id: 'cape:team', slot: 'cape', itemId: 'team', label: 'Team Banner Cape', description: 'Matches your active team', coinPrice: 160, gemPrice: 25, rarity: 'rare' },
  { id: 'cape:royal', slot: 'cape', itemId: 'royal', label: 'Royal Gold Cape', description: 'Gilded champion mantle', coinPrice: 400, gemPrice: 60, rarity: 'epic' },
  { id: 'cape:void', slot: 'cape', itemId: 'void', label: 'Ender Void Cape', description: 'Violet citadel shroud', coinPrice: 600, gemPrice: 90, rarity: 'legendary' },
];

export const DEFAULT_UNLOCKED_COSMETICS: string[] = COSMETIC_CATALOG.filter(
  (c) => c.coinPrice <= 0 && c.gemPrice <= 0,
).map((c) => c.id);

const VALID_COSMETIC_IDS = new Set(COSMETIC_CATALOG.map((c) => c.id));
const STORAGE_AVATAR_KEY = 'skyforge_bedwars_avatar_v1';
const STORAGE_UNLOCKED_COSMETICS_KEY = 'skyforge_bedwars_cosmetics_v1';

const isHexColor = (val: unknown): val is string =>
  typeof val === 'string' && /^#[0-9a-fA-F]{6}$/.test(val);

export function sanitizeUnlockedCosmetics(raw: unknown): string[] {
  const set = new Set<string>(DEFAULT_UNLOCKED_COSMETICS);
  if (Array.isArray(raw)) {
    for (const id of raw) {
      if (typeof id === 'string' && VALID_COSMETIC_IDS.has(id)) {
        set.add(id);
      }
    }
  }
  return [...set];
}

export function loadUnlockedCosmetics(): string[] {
  if (typeof localStorage === 'undefined') return [...DEFAULT_UNLOCKED_COSMETICS];
  try {
    const raw = localStorage.getItem(STORAGE_UNLOCKED_COSMETICS_KEY);
    if (!raw) return [...DEFAULT_UNLOCKED_COSMETICS];
    return sanitizeUnlockedCosmetics(JSON.parse(raw));
  } catch {
    return [...DEFAULT_UNLOCKED_COSMETICS];
  }
}

export function saveUnlockedCosmetics(ids: readonly string[]): string[] {
  const clean = sanitizeUnlockedCosmetics(ids);
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(STORAGE_UNLOCKED_COSMETICS_KEY, JSON.stringify(clean));
    } catch {
      // Ignore storage quota errors
    }
  }
  return clean;
}

export function getCosmeticDef(slot: CosmeticSlot, itemId: string): CosmeticItemDef | undefined {
  const key = cosmeticKey(slot, itemId);
  return COSMETIC_CATALOG.find((c) => c.id === key);
}

export function isCosmeticOwned(
  slot: CosmeticSlot,
  itemId: string,
  unlockedIds: readonly string[],
): boolean {
  const def = getCosmeticDef(slot, itemId);
  if (!def) return true;
  if (def.coinPrice <= 0 && def.gemPrice <= 0) return true;
  return unlockedIds.includes(def.id);
}

export function unlockCosmeticWithCoins(
  cosmeticId: string,
  coins: number,
  unlockedIds: readonly string[],
): { ok: boolean; coins: number; unlockedIds: string[]; item?: CosmeticItemDef; reason?: string } {
  const def = COSMETIC_CATALOG.find((c) => c.id === cosmeticId);
  if (!def) {
    return { ok: false, coins, unlockedIds: sanitizeUnlockedCosmetics(unlockedIds), reason: 'Unknown cosmetic' };
  }
  if (isCosmeticOwned(def.slot, def.itemId, unlockedIds)) {
    return { ok: true, coins, unlockedIds: sanitizeUnlockedCosmetics(unlockedIds), item: def };
  }
  if (coins < def.coinPrice) {
    return {
      ok: false,
      coins,
      unlockedIds: sanitizeUnlockedCosmetics(unlockedIds),
      item: def,
      reason: `Need ${def.coinPrice - coins} more Coins`,
    };
  }
  return {
    ok: true,
    coins: coins - def.coinPrice,
    unlockedIds: sanitizeUnlockedCosmetics([...unlockedIds, def.id]),
    item: def,
  };
}

export function unlockCosmeticWithGems(
  cosmeticId: string,
  gems: number,
  unlockedIds: readonly string[],
): { ok: boolean; gems: number; unlockedIds: string[]; item?: CosmeticItemDef; reason?: string } {
  const def = COSMETIC_CATALOG.find((c) => c.id === cosmeticId);
  if (!def) {
    return { ok: false, gems, unlockedIds: sanitizeUnlockedCosmetics(unlockedIds), reason: 'Unknown cosmetic' };
  }
  if (isCosmeticOwned(def.slot, def.itemId, unlockedIds)) {
    return { ok: true, gems, unlockedIds: sanitizeUnlockedCosmetics(unlockedIds), item: def };
  }
  if (gems < def.gemPrice) {
    return {
      ok: false,
      gems,
      unlockedIds: sanitizeUnlockedCosmetics(unlockedIds),
      item: def,
      reason: `Need ${def.gemPrice - gems} more Gems`,
    };
  }
  return {
    ok: true,
    gems: gems - def.gemPrice,
    unlockedIds: sanitizeUnlockedCosmetics([...unlockedIds, def.id]),
    item: def,
  };
}

export function sanitizeAvatarConfig(raw: Partial<AvatarConfig> | null | undefined): AvatarConfig {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_AVATAR };
  }
  const hairStyles = new Set<AvatarHairStyleId>(['none', 'classic', 'spiky', 'swept', 'long']);
  const accessories = new Set<AvatarAccessoryId>(['none', 'crown', 'headband', 'horns', 'halo']);
  const outfits = new Set<AvatarOutfitId>(['tunic', 'hoodie', 'knight', 'cyber']);
  const capes = new Set<AvatarCapeId>(['none', 'team', 'royal', 'void']);

  const cleanSkin = sanitizeMinecraftSkinData(raw.minecraftSkin);

  const out: AvatarConfig = {
    skinTone: isHexColor(raw.skinTone) ? raw.skinTone : DEFAULT_AVATAR.skinTone,
    eyeColor: isHexColor(raw.eyeColor) ? raw.eyeColor : DEFAULT_AVATAR.eyeColor,
    hairStyle: hairStyles.has(raw.hairStyle as AvatarHairStyleId)
      ? (raw.hairStyle as AvatarHairStyleId)
      : DEFAULT_AVATAR.hairStyle,
    hairColor: isHexColor(raw.hairColor) ? raw.hairColor : DEFAULT_AVATAR.hairColor,
    accessory: accessories.has(raw.accessory as AvatarAccessoryId)
      ? (raw.accessory as AvatarAccessoryId)
      : DEFAULT_AVATAR.accessory,
    outfit: outfits.has(raw.outfit as AvatarOutfitId)
      ? (raw.outfit as AvatarOutfitId)
      : DEFAULT_AVATAR.outfit,
    primaryColor: isHexColor(raw.primaryColor) ? raw.primaryColor : DEFAULT_AVATAR.primaryColor,
    pantsColor: isHexColor(raw.pantsColor) ? raw.pantsColor : DEFAULT_AVATAR.pantsColor,
    cape: capes.has(raw.cape as AvatarCapeId) ? (raw.cape as AvatarCapeId) : DEFAULT_AVATAR.cape,
  };
  if (cleanSkin) {
    out.minecraftSkin = cleanSkin;
  }
  return out;
}

export function sanitizeAvatarWithOwnership(
  raw: Partial<AvatarConfig> | null | undefined,
  unlockedIds: readonly string[],
): AvatarConfig {
  const clean = sanitizeAvatarConfig(raw);
  return {
    ...clean,
    hairStyle: isCosmeticOwned('hairStyle', clean.hairStyle, unlockedIds)
      ? clean.hairStyle
      : DEFAULT_AVATAR.hairStyle,
    accessory: isCosmeticOwned('accessory', clean.accessory, unlockedIds)
      ? clean.accessory
      : DEFAULT_AVATAR.accessory,
    outfit: isCosmeticOwned('outfit', clean.outfit, unlockedIds)
      ? clean.outfit
      : DEFAULT_AVATAR.outfit,
    cape: isCosmeticOwned('cape', clean.cape, unlockedIds)
      ? clean.cape
      : DEFAULT_AVATAR.cape,
  };
}

export function loadAvatarConfig(): AvatarConfig {
  if (typeof localStorage === 'undefined') return { ...DEFAULT_AVATAR };
  try {
    const raw = localStorage.getItem(STORAGE_AVATAR_KEY);
    if (!raw) return { ...DEFAULT_AVATAR };
    return sanitizeAvatarConfig(JSON.parse(raw) as Partial<AvatarConfig>);
  } catch {
    return { ...DEFAULT_AVATAR };
  }
}

export function saveAvatarConfig(config: AvatarConfig): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_AVATAR_KEY, JSON.stringify(sanitizeAvatarConfig(config)));
  } catch {
    // Ignore storage quota errors
  }
}

export function randomizeAvatarConfig(unlockedIds?: readonly string[]): AvatarConfig {
  const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
  const ownedHairs = unlockedIds
    ? AVATAR_HAIRSTYLES.filter((h) => isCosmeticOwned('hairStyle', h.id, unlockedIds))
    : AVATAR_HAIRSTYLES;
  const ownedAcc = unlockedIds
    ? AVATAR_ACCESSORIES.filter((a) => isCosmeticOwned('accessory', a.id, unlockedIds))
    : AVATAR_ACCESSORIES;
  const ownedOutfits = unlockedIds
    ? AVATAR_OUTFITS.filter((o) => isCosmeticOwned('outfit', o.id, unlockedIds))
    : AVATAR_OUTFITS;
  const ownedCapes = unlockedIds
    ? AVATAR_CAPES.filter((c) => isCosmeticOwned('cape', c.id, unlockedIds))
    : AVATAR_CAPES;

  return {
    skinTone: pick(AVATAR_SKIN_TONES).hex,
    eyeColor: pick(AVATAR_EYE_COLORS).hex,
    hairStyle: pick(ownedHairs.length > 0 ? ownedHairs : AVATAR_HAIRSTYLES).id,
    hairColor: pick(AVATAR_HAIR_COLORS).hex,
    accessory: pick(ownedAcc.length > 0 ? ownedAcc : AVATAR_ACCESSORIES).id,
    outfit: pick(ownedOutfits.length > 0 ? ownedOutfits : AVATAR_OUTFITS).id,
    primaryColor: pick(AVATAR_OUTFIT_COLORS).hex,
    pantsColor: pick(AVATAR_PANTS_COLORS).hex,
    cape: pick(ownedCapes.length > 0 ? ownedCapes : AVATAR_CAPES).id,
  };
}

export function getCapeHex(cape: AvatarCapeId, teamColor: string): string | null {
  if (cape === 'none') return null;
  if (cape === 'team') return teamColor;
  if (cape === 'royal') return '#eab308';
  return '#6d28d9';
}

export type MinecraftBotSkinId = 'steve' | 'alex';

export const BOT_RANDOM_NAMES: readonly string[] = [
  'BlazeKnight',
  'VoxelFox',
  'EnderWolf',
  'SkyStriker',
  'FrostByte',
  'PixelDrift',
  'NetherRex',
  'CobaltJay',
  'RubyHawk',
  'NovaSpark',
  'StormMiner',
  'JadeViper',
  'IronClaw',
  'ObsidianZ',
  'KitsunePvP',
  'ShadowLeaf',
  'CometCrafter',
  'PrismBear',
  'EchoRush',
  'AeroLynx',
  'QuarryKid',
  'SolarFang',
  'QuartzDash',
  'CinderWing',
  'TundraFox',
  'AmberBolt',
  'GlacierRay',
  'VortexMint',
  'RedstoneAce',
  'OnyxBlade',
  'Kestrel99',
  'ZephyrKid',
  'MithrilJay',
  'MagmaCub',
  'FalconBit',
  'BedBreaker',
];

export function getMinecraftBotSkin(actorId: string, team: TeamId): MinecraftBotSkinId | null {
  if (!actorId.startsWith('bot_')) return null;
  const baseEven = team === 'red' || team === 'green' || team === 'purple' ? 0 : 1;
  const indexedMatch = /^bot_[a-z]+_(\d+)$/.exec(actorId);
  const slotIdx = indexedMatch ? Number(indexedMatch[1]) : 0;
  return (baseEven + slotIdx) % 2 === 0 ? 'steve' : 'alex';
}

export function pickRandomBotName(usedNames?: Set<string>): string {
  const available = usedNames
    ? BOT_RANDOM_NAMES.filter((name) => !usedNames.has(name))
    : BOT_RANDOM_NAMES;
  const pool = available.length > 0 ? available : BOT_RANDOM_NAMES;
  let chosen = pool[Math.floor(Math.random() * pool.length)];
  if (usedNames && usedNames.has(chosen)) {
    let suffix = 2;
    while (usedNames.has(`${chosen}${suffix}`)) {
      suffix++;
    }
    chosen = `${chosen}${suffix}`;
  }
  usedNames?.add(chosen);
  return chosen;
}

export function getMinecraftBotName(_team: TeamId, _skinOverride?: MinecraftBotSkinId): string {
  return pickRandomBotName();
}

