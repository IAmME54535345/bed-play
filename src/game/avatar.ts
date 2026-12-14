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

const STORAGE_AVATAR_KEY = 'skyforge_bedwars_avatar_v1';

const isHexColor = (val: unknown): val is string =>
  typeof val === 'string' && /^#[0-9a-fA-F]{6}$/.test(val);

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

export function randomizeAvatarConfig(): AvatarConfig {
  const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
  return {
    skinTone: pick(AVATAR_SKIN_TONES).hex,
    eyeColor: pick(AVATAR_EYE_COLORS).hex,
    hairStyle: pick(AVATAR_HAIRSTYLES).id,
    hairColor: pick(AVATAR_HAIR_COLORS).hex,
    accessory: pick(AVATAR_ACCESSORIES).id,
    outfit: pick(AVATAR_OUTFITS).id,
    primaryColor: pick(AVATAR_OUTFIT_COLORS).hex,
    pantsColor: pick(AVATAR_PANTS_COLORS).hex,
    cape: pick(AVATAR_CAPES).id,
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

