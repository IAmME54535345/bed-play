import * as THREE from 'three';
import type { ArmorTier, ItemSlotKind, ResourceType, SwordTier, ToolTier } from './types';

export type HeldCategory =
  | 'sword'
  | 'knockback_stick'
  | 'pickaxe'
  | 'axe'
  | 'shears'
  | 'bow'
  | 'block'
  | 'ladder'
  | 'tnt'
  | 'fireball'
  | 'golden_apple'
  | 'potion'
  | 'magic_milk'
  | 'ender_pearl'
  | 'bridge_egg'
  | 'golem_egg'
  | 'popup_tower'
  | 'arrow'
  | 'ore_ingot'
  | 'ore_gem'
  | 'none';

export function classifyHeldItem(kind: ItemSlotKind | undefined): HeldCategory {
  if (!kind) return 'none';
  if (kind === 'sword') return 'sword';
  if (kind === 'knockback_stick') return 'knockback_stick';
  if (kind === 'pickaxe') return 'pickaxe';
  if (kind === 'axe') return 'axe';
  if (kind === 'shears') return 'shears';
  if (kind === 'void_bow') return 'bow';
  if (kind === 'arrow') return 'arrow';
  if (kind === 'ore_iron' || kind === 'ore_gold') return 'ore_ingot';
  if (kind === 'ore_diamond' || kind === 'ore_emerald') return 'ore_gem';
  if (kind === 'block_ladder') return 'ladder';
  if (kind.startsWith('block_')) return 'block';
  if (kind === 'tnt') return 'tnt';
  if (kind === 'fireball') return 'fireball';
  if (kind === 'golden_apple') return 'golden_apple';
  if (kind.startsWith('potion_')) return 'potion';
  if (kind === 'magic_milk') return 'magic_milk';
  if (kind === 'ender_pearl') return 'ender_pearl';
  if (kind === 'bridge_egg') return 'bridge_egg';
  if (kind === 'golem_egg') return 'golem_egg';
  if (kind === 'popup_tower') return 'popup_tower';
  return 'none';
}

export interface MaterialTierPalette {
  outline: number;
  highlight: number;
  base: number;
  shade: number;
}

export const TIER_PALETTES: Record<SwordTier | Exclude<ToolTier, 'none'>, MaterialTierPalette> = {
  wood: {
    outline: 0x3b2310,
    highlight: 0xc29354,
    base: 0x9c6e37,
    shade: 0x744e23,
  },
  stone: {
    outline: 0x2f3640,
    highlight: 0xc8d0da,
    base: 0x96a0ab,
    shade: 0x6b747e,
  },
  iron: {
    outline: 0x334155,
    highlight: 0xffffff,
    base: 0xdce4ee,
    shade: 0x9aa6b5,
  },
  diamond: {
    outline: 0x0f4c5c,
    highlight: 0xa5f3fc,
    base: 0x2dd4bf,
    shade: 0x0891b2,
  },
};

export const ARMOR_TIER_HEX: Record<ArmorTier, number> = {
  leather: 0x92400e,
  chain: 0x94a3b8,
  iron: 0xe2e8f0,
  diamond: 0x22d3ee,
};

// Classic Minecraft 16x16 Item Pixel Grids ('.' = transparent)
export const SPRITE_SWORD: string[] = [
  '.............OOO',
  '............OHBO',
  '...........OHBBO',
  '..........OHBBDO',
  '.........OHBBDO.',
  '........OHBBDO..',
  '.......OHBBDO...',
  '..GG..OHBBDO....',
  '..GPG.OHBDO.....',
  '...GPGGHDO......',
  '....GWWGG.......',
  '...GWWGGPG......',
  '..GWW...GG......',
  '.GWG............',
  '.GPG............',
  '.OO.............',
];

export const SPRITE_PICKAXE: string[] = [
  '......OOOOOO....',
  '....OOHBBBBHO...',
  '...OHBBDDDDDBO..',
  '..OBBO....OOBBO.',
  '...........OWBO.',
  '..........OWWBO.',
  '.........OWW.BO.',
  '........OWW..BO.',
  '.......OWW...O..',
  '......OWW.......',
  '.....OWW........',
  '....OWW.........',
  '...OWW..........',
  '..OWW...........',
  '.OWW............',
  '.OO.............',
];

export const SPRITE_AXE: string[] = [
  '........OOOOO...',
  '.......OHBBBBO..',
  '......OHBDDDDBO.',
  '.....OHBDDO.OBO.',
  '.....OHBBO..OWO.',
  '......OOO..OWWO.',
  '..........OWWO..',
  '.........OWWO...',
  '........OWWO....',
  '.......OWWO.....',
  '......OWWO......',
  '.....OWWO.......',
  '....OWWO........',
  '...OWWO.........',
  '..OWWO..........',
  '..OOO...........',
];

export const SPRITE_SHEARS: string[] = [
  '..........OOOO..',
  '.........OBBBO..',
  '........OBHHO...',
  '.......OBHHO....',
  '......OBHHO..OO.',
  '.....OBBBO..OBO.',
  '....OGGO...OBHO.',
  '...OGWWG..OBHO..',
  '..OGW..GGOBBO...',
  '.OGW....GGGO....',
  '.OGW...GWWO.....',
  '..GGG.GWWG......',
  '.....GW..G......',
  '....GW...G......',
  '....GGGGGG......',
  '................',
];

export const SPRITE_STICK: string[] = [
  '................',
  '.............OO.',
  '............OHW.',
  '...........OHWO.',
  '..........OWWO..',
  '.........OHWO...',
  '........OWWO....',
  '.......OHWO.....',
  '......OWWO......',
  '.....OHWO.......',
  '....OWWO........',
  '...OHWO.........',
  '..OWWO..........',
  '.OWWO...........',
  '.OOO............',
  '................',
];

export const SPRITE_BOW_FRAME: string[] = [
  '.......OOOO.....',
  '.....OOWWWWO....',
  '....OWWHHHWWO...',
  '...OWWH...WWWO..',
  '..OWWH.....WWO..',
  '..OWW...........',
  '.OWW............',
  '.OWG............',
  '.OWG............',
  '.OWW............',
  '..OWW...........',
  '..OWWH.....WWO..',
  '...OWWH...WWWO..',
  '....OWWHHHWWO...',
  '.....OOWWWWO....',
  '.......OOOO.....',
];

export const SPRITE_ARROW: string[] = [
  '............OOOO',
  '...........OBBBO',
  '..........OBHHO.',
  '.........OOWBBO.',
  '........OWWO.OO.',
  '.......OWWO.....',
  '......OWWO......',
  '.....OWWO.......',
  '....OWWO........',
  '...OWWO.........',
  '..OFFO..........',
  '.OFFFO..........',
  '.OFFO...........',
  '.OFO............',
  '.OO.............',
  '................',
];

export const SPRITE_GOLDEN_APPLE: string[] = [
  '........OO......',
  '.......OSSO.....',
  '......OSS.......',
  '....OOOOOOOO....',
  '..OOHHHHHGGGOO..',
  '.OHHHHGGGGGGGGO.',
  '.OHHHGGGGGGGGGO.',
  '.OHHGGGGGGGGDGO.',
  '.OHGGGGGGGGGDGO.',
  '.OGGGGGGGGGDDGO.',
  '.OGGGGGGGGGDDGO.',
  '..OGGGGGGGDDGO..',
  '..OGGGGGDDDGO...',
  '...OGGGDDDGO....',
  '....OOOOOOO.....',
  '................',
];

export const SPRITE_POTION: string[] = [
  '......OOOO......',
  '.....OCCCCO.....',
  '.....OCCCCO.....',
  '......OOOO......',
  '.....OSSSSO.....',
  '.....OSSSSO.....',
  '....OSSSSSSO....',
  '..OOSSLLLLSSOO..',
  '.OSSLLLLHLLLSSO.',
  '.OSLLLLHHLLLLSO.',
  '.OSLLLLLLLLLLSO.',
  '.OSLLLLLLLLLLSO.',
  '.OSLLDDDDDDLLSO.',
  '..OOSDDDDDDSOO..',
  '....OOOOOOOO....',
  '................',
];

export const SPRITE_MILK: string[] = [
  '....OOOOOOOO....',
  '...OMMMMMMMMO...',
  '..OMMWWWWWWWMO..',
  '..OMWWWWWWWWMO..',
  '..OIIIIIIIIIIO..',
  '..OIIHIIIIIIIO..',
  '..OIIHIIIIIIIO..',
  '..OIIIIIIIIIIDO.',
  '..OIIIIIIIIIIDO.',
  '...OIIIIIIIIIDO.',
  '...OIIIIIIIIDO..',
  '...OIIIIIIIIDO..',
  '....OIIIIIDDO...',
  '....OIIIIIDDO...',
  '.....OOOOOOO....',
  '................',
];

export const SPRITE_FIREBALL: string[] = [
  '.....OOOOOO.....',
  '...OORRRRRROO...',
  '..ORRFFYYFFRRO..',
  '.ORRFFYYYYFFRRO.',
  '.ORFYYYYYYYYFRO.',
  'ORRFYYWWWWYYFRRO',
  'ORFYYWWYYWWYYFRO',
  'ORFYYWYYYYWYYFRO',
  'ORFYYWYYYYWYYFRO',
  'ORRFYYWWWWYYFRRO',
  '.ORFYYYYYYYYFRO.',
  '.ORRFFYYYYFFRRO.',
  '..ORRFFYYFFRRO..',
  '...OORRRRRROO...',
  '.....OOOOOO.....',
  '................',
];

export const SPRITE_PEARL: string[] = [
  '.....OOOOOO.....',
  '...OODDDDDDOO...',
  '..ODDBBBBBBDD0..'.replace('0', 'O'),
  '.ODDBBHHHHBBDD0.'.replace('0', 'O'),
  '.ODBHHCCCCCHBDO.',
  'ODDBHCCWWWCHBDDO',
  'ODDBHCWWWWCHBDDO',
  'ODDBHCWWWWCHBDDO',
  'ODDBHCCWWCCHBDDO',
  'ODDBBCCCCCCBBDDO',
  '.ODBBBBBBBBBBDO.',
  '.ODDBBBBBBBBDD0.'.replace('0', 'O'),
  '..ODDBBBBBBDD0..'.replace('0', 'O'),
  '...OODDDDDDOO...',
  '.....OOOOOO.....',
  '................',
];

export const SPRITE_EGG: string[] = [
  '......OOOO......',
  '.....OHHHHO.....',
  '....OHHBBBB0....'.replace('0', 'O'),
  '...OHHBBBBBB0...'.replace('0', 'O'),
  '..OHHBBBBBBBBO..',
  '..OHBBSSBBBBBO..',
  '..OBBSSSSBBBDO..',
  '..OBBBSSBBBBDO..',
  '..OBBBBBBBSSDO..',
  '..OBBSSBSSSSDO..',
  '...OBSSBBBBDO...',
  '...OBBBBBDDDO...',
  '....OBBDDDDO....',
  '.....OOOOOO.....',
  '................',
  '................',
];

export const SPRITE_LADDER: string[] = [
  '..OO........OO..',
  '..OW........WO..',
  '.OOROOOOOOOOORO.',
  '.ORRRRRRRRRRRRO.',
  '..OW........WO..',
  '..OW........WO..',
  '.OOROOOOOOOOORO.',
  '.ORRRRRRRRRRRRO.',
  '..OW........WO..',
  '..OW........WO..',
  '.OOROOOOOOOOORO.',
  '.ORRRRRRRRRRRRO.',
  '..OW........WO..',
  '..OW........WO..',
  '..OO........OO..',
  '................',
];

export const SPRITE_INGOT: string[] = [
  '................',
  '................',
  '........OOOOO...',
  '......OOHHHHBO..',
  '....OOHHHBBBBDO.',
  '...OHHHBBBBBBDO.',
  '..OHHBBBBMMMDBO.',
  '..OBBBBMMMMMDDO.',
  '..OBBMMMMMMMDDO.',
  '..OMMMMMMMMDDDO.',
  '..OMMMMMDDDDDO..',
  '...ODDDDDDDOO...',
  '....OOOOOOO.....',
  '................',
  '................',
  '................',
];

export const SPRITE_DIAMOND: string[] = [
  '................',
  '.....OOOOOO.....',
  '....OHHHHHBO....',
  '...OHWWBBBBBO...',
  '..OHWWBBBBBBDO..',
  '..OBBBBBBBBBDO..',
  '..OBBBHHBBBBDO..',
  '..OBBHHHBBBBDO..',
  '..OBBBBBBBBBDO..',
  '..OBBBBBBBDDDO..',
  '...OBBBBBDDDO...',
  '....OBBDDDDO....',
  '.....OODDDO.....',
  '.......OOO......',
  '................',
  '................',
];

export const SPRITE_EMERALD: string[] = [
  '................',
  '......OOOO......',
  '....OOHHHHOO....',
  '...OHWWBBBBOO...',
  '...OHWBBBBBBDO..',
  '..OHHBBBBBBBDO..',
  '..OBBBHHBBBBDO..',
  '..OBBHHHBBBBDO..',
  '..OBBBBBBBDDDO..',
  '..OBBBBBDDDDDO..',
  '...OBBDDDDDDO...',
  '...OODDDDDDOO...',
  '....OODDDDOO....',
  '......OOOO......',
  '................',
  '................',
];

const _tmpColor = new THREE.Color();

interface FaceDef {
  dir: [number, number, number];
  corners: [
    [number, number, number],
    [number, number, number],
    [number, number, number],
    [number, number, number],
  ];
  shade: number;
}

const VOXEL_FACES: FaceDef[] = [
  {
    // +Z front
    dir: [0, 0, 1],
    corners: [
      [0, 0, 1],
      [1, 0, 1],
      [1, 1, 1],
      [0, 1, 1],
    ],
    shade: 1.0,
  },
  {
    // -Z back
    dir: [0, 0, -1],
    corners: [
      [1, 0, 0],
      [0, 0, 0],
      [0, 1, 0],
      [1, 1, 0],
    ],
    shade: 0.92,
  },
  {
    // +X right
    dir: [1, 0, 0],
    corners: [
      [1, 0, 1],
      [1, 0, 0],
      [1, 1, 0],
      [1, 1, 1],
    ],
    shade: 0.84,
  },
  {
    // -X left
    dir: [-1, 0, 0],
    corners: [
      [0, 0, 0],
      [0, 0, 1],
      [0, 1, 1],
      [0, 1, 0],
    ],
    shade: 0.84,
  },
  {
    // +Y top
    dir: [0, 1, 0],
    corners: [
      [0, 1, 1],
      [1, 1, 1],
      [1, 1, 0],
      [0, 1, 0],
    ],
    shade: 0.96,
  },
  {
    // -Y bottom
    dir: [0, -1, 0],
    corners: [
      [0, 0, 0],
      [1, 0, 0],
      [1, 0, 1],
      [0, 0, 1],
    ],
    shade: 0.76,
  },
];

/**
 * Builds a single merged, vertex-colored 3D voxel-extruded BufferGeometry
 * from a 16x16 pixel sprite matrix with zero coplanar internal faces.
 */
export function buildVoxelSpriteGeometry(
  rows: string[],
  palette: Record<string, number>,
  pixelSize: number,
  thickness: number,
  pivotCol = 8,
  pivotRow = 8,
): THREE.BufferGeometry {
  const height = rows.length;
  const width = rows[0]?.length ?? 16;

  const isFilled = (c: number, r: number): boolean => {
    if (r < 0 || r >= height || c < 0 || c >= width) return false;
    const ch = rows[r][c];
    return ch !== '.' && ch !== ' ' && palette[ch] !== undefined;
  };

  const positions: number[] = [];
  const normals: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  for (let r = 0; r < height; r++) {
    for (let c = 0; c < width; c++) {
      const ch = rows[r][c];
      const hex = palette[ch];
      if (ch === '.' || ch === ' ' || hex === undefined) continue;

      _tmpColor.setHex(hex);
      const baseX = (c - pivotCol) * pixelSize;
      const baseY = (height - 1 - r - (height - 1 - pivotRow)) * pixelSize;
      const baseZ = -thickness * 0.5;

      for (const face of VOXEL_FACES) {
        const [nx, ny, nz] = face.dir;
        if (nz === 0 && isFilled(c + nx, r - ny)) {
          continue; // Internal occluded side face
        }

        const vertBase = positions.length / 3;
        const cr = _tmpColor.r * face.shade;
        const cg = _tmpColor.g * face.shade;
        const cb = _tmpColor.b * face.shade;

        for (const [cx, cy, cz] of face.corners) {
          positions.push(
            baseX + cx * pixelSize,
            baseY + cy * pixelSize,
            baseZ + cz * thickness,
          );
          normals.push(nx, ny, nz);
          colors.push(cr, cg, cb);
        }

        indices.push(vertBase, vertBase + 1, vertBase + 2, vertBase, vertBase + 2, vertBase + 3);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}

export function buildSwordPalette(tier: SwordTier): Record<string, number> {
  const p = TIER_PALETTES[tier];
  return {
    O: p.outline,
    H: p.highlight,
    B: p.base,
    D: p.shade,
    G: 0x3b2310,
    P: tier === 'diamond' ? 0x67e8f9 : tier === 'iron' ? 0xe2e8f0 : 0x785028,
    W: 0x9c6e37,
  };
}

export function buildToolPalette(tier: Exclude<ToolTier, 'none'>): Record<string, number> {
  const p = TIER_PALETTES[tier];
  return {
    O: p.outline,
    H: p.highlight,
    B: p.base,
    D: p.shade,
    W: 0x9c6e37,
  };
}

export function buildShearsPalette(): Record<string, number> {
  return {
    O: 0x334155,
    H: 0xffffff,
    B: 0xdce4ee,
    G: 0x475569,
    W: 0x94a3b8,
  };
}

export function buildStickPalette(): Record<string, number> {
  return {
    O: 0x45220e,
    H: 0xc89658,
    W: 0x9a6532,
  };
}

export function buildBowFramePalette(): Record<string, number> {
  return {
    O: 0x3b210d,
    W: 0x8f5d2e,
    H: 0xbc864b,
    G: 0x5c3a1e,
  };
}

export function buildArrowPalette(): Record<string, number> {
  return {
    O: 0x334155,
    B: 0xcbd5e1,
    H: 0xf8fafc,
    W: 0x9c6e37,
    F: 0xf1f5f9,
  };
}

export function buildItemPalette(
  kind: 'golden_apple' | 'potion_speed' | 'potion_jump' | 'potion_invis' | 'magic_milk' | 'fireball' | 'ender_pearl' | 'bridge_egg' | 'golem_egg' | 'ladder',
): Record<string, number> {
  switch (kind) {
    case 'golden_apple':
      return { O: 0x78350f, S: 0x92400e, H: 0xfef08a, G: 0xfacc15, D: 0xca8a04 };
    case 'potion_speed':
    case 'potion_jump':
    case 'potion_invis': {
      const liq =
        kind === 'potion_speed'
          ? { L: 0x38bdf8, H: 0xbae6fd, D: 0x0284c7 }
          : kind === 'potion_jump'
            ? { L: 0x4ade80, H: 0xbbf7d0, D: 0x16a34a }
            : { L: 0xc4b5fd, H: 0xf5f3ff, D: 0x7c3aed };
      return {
        O: 0x334155,
        C: 0x9c6e37,
        S: 0xcbd5e1,
        ...liq,
      };
    }
    case 'magic_milk':
      return {
        O: 0x334155,
        M: 0xe2e8f0,
        W: 0xffffff,
        I: 0x94a3b8,
        H: 0xf1f5f9,
        D: 0x64748b,
      };
    case 'fireball':
      return {
        O: 0x450a0a,
        R: 0xdc2626,
        F: 0xf97316,
        Y: 0xfacc15,
        W: 0xfef9c3,
      };
    case 'ender_pearl':
      return {
        O: 0x042f2e,
        D: 0x0f766e,
        B: 0x14b8a6,
        H: 0x5eead4,
        C: 0x99f6e4,
        W: 0xf0fdfa,
      };
    case 'bridge_egg':
      return {
        O: 0x713f12,
        H: 0xfef9c3,
        B: 0xfef08a,
        S: 0xeab308,
        D: 0xca8a04,
      };
    case 'golem_egg':
      return {
        O: 0x334155,
        H: 0xf1f5f9,
        B: 0xcbd5e1,
        S: 0xef4444,
        D: 0x22c55e,
      };
    case 'ladder':
      return {
        O: 0x45220e,
        W: 0x8f5d2e,
        R: 0xb57f48,
      };
  }
}

export function buildOrePalette(resource: ResourceType): Record<string, number> {
  switch (resource) {
    case 'iron':
      return {
        O: 0x334155,
        H: 0xffffff,
        B: 0xe2e8f0,
        M: 0xcbd5e1,
        D: 0x64748b,
      };
    case 'gold':
      return {
        O: 0x713f12,
        H: 0xfef9c3,
        B: 0xfacc15,
        M: 0xeab308,
        D: 0xa16207,
      };
    case 'diamond':
      return {
        O: 0x0e4f5c,
        W: 0xffffff,
        H: 0xa5f3fc,
        B: 0x22d3ee,
        D: 0x0891b2,
      };
    case 'emerald':
      return {
        O: 0x064e3b,
        W: 0xffffff,
        H: 0xa7f3d0,
        B: 0x10b981,
        D: 0x047857,
      };
  }
}

export interface ViewModelAnimInput {
  category: HeldCategory;
  timeSec: number;
  walkPhase: number;
  bobScale: number;
  sprinting: boolean;
  blocking: boolean;
  isMining: boolean;
  swingTimer: number; // 0..0.18
  useTimer: number; // 0..0.22
  consumeTimer: number; // 0..0.34
  equipTimer: number; // 0..0.22
  bowDraw: number; // 0..1
  bowReleaseTimer: number; // 0..0.18
}

export interface ViewModelPose {
  rootX: number;
  rootY: number;
  rootZ: number;
  pivotRotX: number;
  pivotRotY: number;
  pivotRotZ: number;
  itemExtraRotX: number;
  itemExtraRotY: number;
  itemExtraRotZ: number;
  itemExtraPosX: number;
  itemExtraPosY: number;
  itemExtraPosZ: number;
  bowStringPull: number;
}

/**
 * Pure frame-accurate pose solver for 1st-person held weapons, tools, blocks, and items.
 * Keeps camera stable while giving distinct Minecraft-style animations to every item type.
 */
export function computeViewModelPose(a: ViewModelAnimInput): ViewModelPose {
  const sprintMult = a.sprinting ? 1.28 : 1.0;
  const walkBobX = Math.cos(a.walkPhase) * 0.018 * a.bobScale * sprintMult;
  const walkBobY = Math.abs(Math.sin(a.walkPhase)) * 0.022 * a.bobScale * sprintMult;
  const idleSwayY = Math.sin(a.timeSec * 2.1) * 0.007;
  const idleSwayZ = Math.cos(a.timeSec * 1.6) * 0.012;

  // Equip pop-up dip when switching hotbar slots
  const equipT = Math.max(0, Math.min(1, a.equipTimer / 0.22));
  const equipDip = equipT * equipT;

  let rootX = 0.45 + walkBobX;
  let rootY = -0.37 - walkBobY + idleSwayY - equipDip * 0.18;
  let rootZ = -0.62;

  let pivotRotX = -equipDip * 0.48;
  let pivotRotY = 0;
  let pivotRotZ = idleSwayZ;

  let itemExtraRotX = 0;
  let itemExtraRotY = 0;
  let itemExtraRotZ = 0;
  let itemExtraPosX = 0;
  let itemExtraPosY = 0;
  let itemExtraPosZ = 0;
  let bowStringPull = 0;

  const swingProgress = a.swingTimer > 0 ? Math.max(0, Math.min(1, 1 - a.swingTimer / 0.16)) : 0;
  const swingArc = Math.sin(swingProgress * Math.PI);

  if (a.category === 'sword' || a.category === 'knockback_stick') {
    if (a.blocking && a.category === 'sword') {
      // Classic Minecraft 1.8 inward diagonal sword block + block-hit chop!
      rootX = 0.28 + walkBobX * 0.5;
      rootY = -0.28 - walkBobY * 0.5 - equipDip * 0.3;
      rootZ = -0.56;
      pivotRotX = -0.42 - swingArc * 0.65;
      pivotRotY = 0.78 + swingArc * 0.18;
      pivotRotZ = 0.62 - swingArc * 0.25;
      itemExtraPosZ = -swingArc * 0.08;
    } else if (swingArc > 0) {
      // Crisp 1.8 diagonal sword slash across screen
      pivotRotX = -swingArc * 1.18 - equipDip * 0.4;
      pivotRotY = swingArc * 0.42;
      pivotRotZ = swingArc * 0.36;
      itemExtraPosX = -swingArc * 0.14;
      itemExtraPosY = -swingArc * 0.05;
      itemExtraPosZ = -swingArc * 0.14;
    }
  } else if (a.category === 'pickaxe' || a.category === 'axe' || a.category === 'shears') {
    if (a.isMining) {
      // Continuous rapid Minecraft digging/chopping rhythm while breaking blocks
      const digOsc = (Math.sin(a.timeSec * 22) + 1) * 0.5;
      if (a.category === 'pickaxe') {
        pivotRotX = -0.25 - digOsc * 0.95;
        pivotRotY = 0.12;
        pivotRotZ = 0.16 * digOsc;
        itemExtraPosZ = -digOsc * 0.1;
      } else if (a.category === 'axe') {
        pivotRotX = -0.2 - digOsc * 0.72;
        pivotRotY = 0.32 * digOsc;
        pivotRotZ = 0.45 * digOsc;
        itemExtraPosX = -digOsc * 0.08;
      } else {
        // Shears rapid snip-jab
        pivotRotX = -0.3 * digOsc;
        pivotRotZ = 0.28 * Math.sin(a.timeSec * 28);
        itemExtraPosZ = -digOsc * 0.14;
      }
    } else if (swingArc > 0) {
      if (a.category === 'axe') {
        pivotRotX = -swingArc * 0.98;
        pivotRotY = swingArc * 0.46;
        pivotRotZ = swingArc * 0.5;
      } else if (a.category === 'shears') {
        pivotRotX = -swingArc * 0.52;
        pivotRotZ = Math.sin(swingProgress * Math.PI * 2) * 0.32;
        itemExtraPosZ = -swingArc * 0.14;
      } else {
        pivotRotX = -swingArc * 1.12;
        pivotRotY = swingArc * 0.2;
        itemExtraPosZ = -swingArc * 0.11;
      }
    }
  } else if (a.category === 'bow') {
    const draw = Math.max(0, Math.min(1, a.bowDraw));
    const releaseT = a.bowReleaseTimer > 0 ? Math.sin((a.bowReleaseTimer / 0.18) * Math.PI) : 0;
    const fullShake = draw > 0.85 ? Math.sin(a.timeSec * 52) * 0.004 : 0;
    rootX = 0.45 - draw * 0.18 + walkBobX * 0.6 + fullShake;
    rootY = -0.35 + draw * 0.09 - walkBobY * 0.5 - equipDip * 0.34;
    rootZ = -0.62 - draw * 0.08 + releaseT * 0.09;
    pivotRotX = draw * 0.08 - releaseT * 0.22 - equipDip * 0.4;
    pivotRotY = draw * 0.16;
    pivotRotZ = draw * 0.1;
    bowStringPull = draw;
  } else if (
    a.category === 'golden_apple' ||
    a.category === 'potion' ||
    a.category === 'magic_milk'
  ) {
    // Subtle bottle swirl on idle
    if (a.category === 'potion' || a.category === 'magic_milk') {
      itemExtraRotZ = Math.sin(a.timeSec * 2.4) * 0.07;
    }
    if (a.consumeTimer > 0) {
      // Bring toward center-mouth and oscillate rapidly (eat/drink animation)
      const cProg = Math.max(0, Math.min(1, a.consumeTimer / 0.34));
      const cEnv = Math.sin(cProg * Math.PI);
      const chomp = Math.sin(a.timeSec * 34) * 0.045;
      rootX = 0.45 - cEnv * 0.28;
      rootY = -0.37 + cEnv * 0.17 + chomp;
      rootZ = -0.62 + cEnv * 0.11;
      pivotRotX = cEnv * (a.category === 'golden_apple' ? 0.35 : 0.65);
      pivotRotY = cEnv * 0.4;
    }
  } else if (
    a.category === 'fireball' ||
    a.category === 'ender_pearl' ||
    a.category === 'bridge_egg' ||
    a.category === 'golem_egg'
  ) {
    // Living item idle motion (fireball float/spin, pearl shimmer)
    itemExtraPosY = Math.sin(a.timeSec * 3.8) * 0.012;
    if (a.category === 'fireball') {
      itemExtraRotY = Math.sin(a.timeSec * 2.5) * 0.18;
      itemExtraRotZ = Math.cos(a.timeSec * 3.1) * 0.1;
    } else if (a.category === 'ender_pearl') {
      itemExtraRotY = Math.sin(a.timeSec * 1.9) * 0.2;
    }
    if (a.useTimer > 0) {
      // Snappy wrist-throw flick forward
      const uProg = Math.sin((1 - a.useTimer / 0.22) * Math.PI);
      pivotRotX = -uProg * 1.05;
      pivotRotZ = uProg * 0.28;
      itemExtraPosZ = -uProg * 0.16;
      itemExtraPosY += uProg * 0.06;
    }
  } else if (
    a.category === 'block' ||
    a.category === 'ladder' ||
    a.category === 'tnt' ||
    a.category === 'popup_tower'
  ) {
    if (a.category === 'tnt') {
      itemExtraRotY = Math.sin(a.timeSec * 2.2) * 0.06;
    }
    const actionT = Math.max(swingArc, a.useTimer > 0 ? Math.sin((1 - a.useTimer / 0.22) * Math.PI) : 0);
    if (actionT > 0) {
      pivotRotX = -actionT * 0.72;
      pivotRotY = actionT * 0.24;
      itemExtraPosZ = -actionT * 0.11;
      itemExtraPosY = -actionT * 0.05;
    }
  } else if (a.category === 'ore_ingot' || a.category === 'ore_gem') {
    itemExtraPosY = Math.sin(a.timeSec * 3.0) * 0.01;
    itemExtraRotY = Math.sin(a.timeSec * 1.7) * 0.14;
    itemExtraRotZ = a.category === 'ore_gem' ? Math.cos(a.timeSec * 2.1) * 0.06 : 0;
    if (swingArc > 0) {
      pivotRotX = -swingArc * 0.65;
      pivotRotZ = swingArc * 0.22;
      itemExtraPosZ = -swingArc * 0.09;
    }
  }

  return {
    rootX,
    rootY,
    rootZ,
    pivotRotX,
    pivotRotY,
    pivotRotZ,
    itemExtraRotX,
    itemExtraRotY,
    itemExtraRotZ,
    itemExtraPosX,
    itemExtraPosY,
    itemExtraPosZ,
    bowStringPull,
  };
}
