import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  ARMOR_TIER_HEX,
  buildArrowPalette,
  buildBowFramePalette,
  buildItemPalette,
  buildOrePalette,
  buildShearsPalette,
  buildStickPalette,
  buildSwordPalette,
  buildToolPalette,
  buildVoxelSpriteGeometry,
  classifyHeldItem,
  SPRITE_ARROW,
  SPRITE_AXE,
  SPRITE_BOW_FRAME,
  SPRITE_DIAMOND,
  SPRITE_EGG,
  SPRITE_EMERALD,
  SPRITE_FIREBALL,
  SPRITE_GOLDEN_APPLE,
  SPRITE_INGOT,
  SPRITE_LADDER,
  SPRITE_MILK,
  SPRITE_PEARL,
  SPRITE_PICKAXE,
  SPRITE_POTION,
  SPRITE_SHEARS,
  SPRITE_STICK,
  SPRITE_SWORD,
} from './items3d';
import {
  type AvatarAccessoryId,
  type AvatarConfig,
  type AvatarHairStyleId,
  type MinecraftBotSkinId,
  getCapeHex,
} from './avatar';
import {
  getMinecraftSkinUvLayout,
  type MinecraftSkinData,
  type SkinSliceRect,
  sliceToFaceCanvas,
} from './mcSkin';
import { createMinecraftTextures, type MinecraftTextures } from './textures3d';
import type { LeaderboardEntry } from './rewards';
import type { ArmorTier, BlockKind, ItemSlotKind, LobbyStationSpec, MapThemeId, ResourceType, SwordTier, ToolTier } from './types';

export const BLOCK_SIZE = 1.0;

export interface VoxelItemGeos {
  swords: Record<SwordTier, THREE.BufferGeometry>;
  pickaxes: Record<Exclude<ToolTier, 'none'>, THREE.BufferGeometry>;
  axes: Record<Exclude<ToolTier, 'none'>, THREE.BufferGeometry>;
  shears: THREE.BufferGeometry;
  stick: THREE.BufferGeometry;
  bowFrame: THREE.BufferGeometry;
  arrow: THREE.BufferGeometry;
  ladder: THREE.BufferGeometry;
  goldenApple: THREE.BufferGeometry;
  potionSpeed: THREE.BufferGeometry;
  potionJump: THREE.BufferGeometry;
  potionInvis: THREE.BufferGeometry;
  magicMilk: THREE.BufferGeometry;
  fireball: THREE.BufferGeometry;
  enderPearl: THREE.BufferGeometry;
  bridgeEgg: THREE.BufferGeometry;
  golemEgg: THREE.BufferGeometry;
  ironIngot: THREE.BufferGeometry;
  goldIngot: THREE.BufferGeometry;
  diamondGem: THREE.BufferGeometry;
  emeraldGem: THREE.BufferGeometry;
}

export interface SharedNpcBundle {
  robeMat: THREE.MeshStandardMaterial;
  apronMat: THREE.MeshStandardMaterial;
  skinMat: THREE.MeshStandardMaterial;
  noseMat: THREE.MeshStandardMaterial;
  headAtlasMat: THREE.MeshStandardMaterial;
  solidMat: THREE.MeshStandardMaterial;
  accentMat: THREE.MeshStandardMaterial;
  hatMat?: THREE.MeshStandardMaterial;
  labelMat: THREE.SpriteMaterial;
  bodyRobeGeo: THREE.BufferGeometry;
  bodySolidGeo: THREE.BufferGeometry;
  bodyAccentGeo: THREE.BufferGeometry;
  apronGeo: THREE.BufferGeometry;
  armsRobeGeo: THREE.BufferGeometry;
  sleeveTrimGeo: THREE.BufferGeometry;
  handBridgeGeo: THREE.BufferGeometry;
  headAtlasGeo: THREE.BufferGeometry;
  noseGeo: THREE.BufferGeometry;
  headSolidGeo: THREE.BufferGeometry;
  hatGeo?: THREE.BufferGeometry;
  crestGeo?: THREE.BufferGeometry;
}

export interface SharedForgeBundle {
  rimGeo: THREE.BufferGeometry;
  ringGeo: THREE.BufferGeometry;
  crystalGeo: THREE.BufferGeometry;
  rimMat: THREE.MeshStandardMaterial;
  ringMat: THREE.MeshStandardMaterial;
  crystalMat: THREE.MeshStandardMaterial;
  labelMat?: THREE.SpriteMaterial;
  isGem: boolean;
  baseY: number;
}

export interface SharedAssets3D {
  mcTex: MinecraftTextures;
  contactShadowTex: THREE.CanvasTexture;
  grassBlockGeo: THREE.BoxGeometry;
  oakLogBlockGeo: THREE.BoxGeometry;
  tntBlockGeo: THREE.BoxGeometry;
  cloudGeo: THREE.BufferGeometry;
  bedWoodGeo: THREE.BufferGeometry;
  bedPillowGeo: THREE.BufferGeometry;
  bedBlanketGeo: THREE.BoxGeometry;
  bedPillowMat: THREE.MeshStandardMaterial;
  steveHeadAtlasTex: THREE.CanvasTexture;
  steveTorsoAtlasTex: THREE.CanvasTexture;
  alexHeadAtlasTex: THREE.CanvasTexture;
  alexTorsoAtlasTex: THREE.CanvasTexture;
  botHeadAtlasGeo: THREE.BoxGeometry;
  botTorsoAtlasGeo: THREE.BoxGeometry;
  npcBundles: Record<'shop' | 'upgrades', SharedNpcBundle>;
  forgeBundles: Partial<Record<ResourceType, SharedForgeBundle>>;
  blockMats: Record<BlockKind, THREE.Material | THREE.Material[]>;
  tntMaterial: THREE.Material;
  crackMaterials: THREE.MeshBasicMaterial[];
  shadowMaterial: THREE.MeshBasicMaterial;
  rockMatDark: THREE.MeshStandardMaterial;
  rockMatMid: THREE.MeshStandardMaterial;
  woodMat: THREE.MeshStandardMaterial;
  cloudMat: THREE.MeshStandardMaterial;
  voxelItemMat: THREE.MeshStandardMaterial;
  voxelItemMetalMat: THREE.MeshStandardMaterial;
  voxelItemGemMat: THREE.MeshStandardMaterial;
  voxelItemGlowMat: THREE.MeshStandardMaterial;
  voxelItemEnchantedMat: THREE.MeshStandardMaterial;
  itemGeos: VoxelItemGeos;
  geometries: THREE.BufferGeometry[];
  materials: THREE.Material[];
  textures: THREE.Texture[];
}

const colorHexCache = new Map<string, number>();
export function getColorHexCached(color: string): number {
  let hex = colorHexCache.get(color);
  if (hex === undefined) {
    hex = new THREE.Color(color).getHex();
    colorHexCache.set(color, hex);
  }
  return hex;
}

const _tmpColor = new THREE.Color();
const _tmpMat4 = new THREE.Matrix4();
const _tmpQuat = new THREE.Quaternion();
const _tmpEuler = new THREE.Euler();
const _tmpPos = new THREE.Vector3();
const _tmpScale = new THREE.Vector3(1, 1, 1);

function getSourceImage(src: CanvasImageSource | THREE.Texture): CanvasImageSource {
  return src instanceof THREE.Texture ? (src.image as CanvasImageSource) : src;
}

export function createBoxAtlasTexture(
  faces: [
    CanvasImageSource | THREE.Texture,
    CanvasImageSource | THREE.Texture,
    CanvasImageSource | THREE.Texture,
    CanvasImageSource | THREE.Texture,
    CanvasImageSource | THREE.Texture,
    CanvasImageSource | THREE.Texture,
  ],
  texturesOut?: THREE.Texture[],
): THREE.CanvasTexture {
  let tile = 16;
  for (const face of faces) {
    const img = getSourceImage(face) as { width?: number; height?: number };
    const w = typeof img?.width === 'number' ? img.width : 16;
    const h = typeof img?.height === 'number' ? img.height : 16;
    tile = Math.max(tile, w, h);
  }
  const canvas = document.createElement('canvas');
  canvas.width = tile * 3;
  canvas.height = tile * 2;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  for (let f = 0; f < 6; f++) {
    const col = f % 3;
    const row = Math.floor(f / 3);
    ctx.drawImage(getSourceImage(faces[f]), col * tile, row * tile, tile, tile);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  if (texturesOut) texturesOut.push(tex);
  return tex;
}

export function createAtlasBoxGeometry(w: number, h: number, d: number): THREE.BoxGeometry {
  const geo = new THREE.BoxGeometry(w, h, d);
  const uv = geo.getAttribute('uv') as THREE.BufferAttribute;
  const eps = 0.0025;
  for (let f = 0; f < 6; f++) {
    const col = f % 3;
    const row = Math.floor(f / 3);
    const uMin = col / 3 + eps;
    const uMax = (col + 1) / 3 - eps;
    const vMin = (row === 0 ? 0.5 : 0.0) + eps;
    const vMax = (row === 0 ? 1.0 : 0.5) - eps;
    for (let v = 0; v < 4; v++) {
      const idx = f * 4 + v;
      const ou = uv.getX(idx);
      const ov = uv.getY(idx);
      uv.setXY(idx, uMin + ou * (uMax - uMin), vMin + ov * (vMax - vMin));
    }
  }
  uv.needsUpdate = true;
  geo.clearGroups();
  return geo;
}

function mergeTransformedGeometries(
  parts: Array<{
    geo: THREE.BufferGeometry;
    pos?: [number, number, number];
    rot?: [number, number, number];
    scale?: [number, number, number];
    disposeSource?: boolean;
  }>,
): THREE.BufferGeometry {
  const cloned: THREE.BufferGeometry[] = [];
  for (const p of parts) {
    const g = p.geo.clone();
    _tmpPos.set(p.pos?.[0] ?? 0, p.pos?.[1] ?? 0, p.pos?.[2] ?? 0);
    _tmpEuler.set(p.rot?.[0] ?? 0, p.rot?.[1] ?? 0, p.rot?.[2] ?? 0);
    _tmpQuat.setFromEuler(_tmpEuler);
    _tmpScale.set(p.scale?.[0] ?? 1, p.scale?.[1] ?? 1, p.scale?.[2] ?? 1);
    _tmpMat4.compose(_tmpPos, _tmpQuat, _tmpScale);
    g.applyMatrix4(_tmpMat4);
    cloned.push(g);
    if (p.disposeSource) p.geo.dispose();
  }
  const merged = mergeGeometries(cloned, false);
  for (const g of cloned) g.dispose();
  return merged;
}

function mergeColoredBoxes(
  parts: Array<{
    size: [number, number, number];
    pos: [number, number, number];
    rot?: [number, number, number];
    color: number;
  }>,
): THREE.BufferGeometry {
  const geos: THREE.BufferGeometry[] = [];
  for (const p of parts) {
    const g = new THREE.BoxGeometry(p.size[0], p.size[1], p.size[2]);
    _tmpPos.set(p.pos[0], p.pos[1], p.pos[2]);
    _tmpEuler.set(p.rot?.[0] ?? 0, p.rot?.[1] ?? 0, p.rot?.[2] ?? 0);
    _tmpQuat.setFromEuler(_tmpEuler);
    _tmpScale.set(1, 1, 1);
    _tmpMat4.compose(_tmpPos, _tmpQuat, _tmpScale);
    g.applyMatrix4(_tmpMat4);

    _tmpColor.setHex(p.color);
    const count = g.getAttribute('position').count;
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      colors[i * 3] = _tmpColor.r;
      colors[i * 3 + 1] = _tmpColor.g;
      colors[i * 3 + 2] = _tmpColor.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geos.push(g);
  }
  const merged = mergeGeometries(geos, false);
  for (const g of geos) g.dispose();
  return merged;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 3, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(6, 12, 24, 0.72)');
  grad.addColorStop(0.6, 'rgba(6, 12, 24, 0.3)');
  grad.addColorStop(1, 'rgba(6, 12, 24, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createTextSprite(
  text: string,
  colorHex: string,
  assets?: SharedAssets3D,
): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = 'rgba(10, 16, 30, 0.8)';
  ctx.fillRect(16, 12, 288, 40);
  ctx.font = '19px "Lemon", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = colorHex;
  ctx.fillText(text, 160, 33, 272);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
  });
  if (assets) {
    assets.textures.push(tex);
    assets.materials.push(mat);
  }
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.48, 0.34, 1);
  return sprite;
}

export function createSharedAssets3D(
  _renderer: THREE.WebGLRenderer,
  isSoftwareGl: boolean,
): SharedAssets3D {
  const mcTex = createMinecraftTextures();
  const contactShadowTex = createContactShadowTexture();
  const materials: THREE.Material[] = [];

  const std = (map: THREE.Texture, opts: Partial<THREE.MeshStandardMaterialParameters> = {}) => {
    const m = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map,
      roughness: 0.85,
      metalness: 0.04,
      ...opts,
    });
    materials.push(m);
    return m;
  };

  const textures: THREE.Texture[] = [...mcTex.all, contactShadowTex];

  const grassAtlasTex = createBoxAtlasTexture(
    [mcTex.grassSide, mcTex.grassSide, mcTex.grassTop, mcTex.dirtBottom, mcTex.grassSide, mcTex.grassSide],
    textures,
  );
  const oakLogAtlasTex = createBoxAtlasTexture(
    [mcTex.oakLogSide, mcTex.oakLogSide, mcTex.oakLogTop, mcTex.oakLogTop, mcTex.oakLogSide, mcTex.oakLogSide],
    textures,
  );
  const tntAtlasTex = createBoxAtlasTexture(
    [mcTex.tntSide, mcTex.tntSide, mcTex.tntTop, mcTex.tntTop, mcTex.tntSide, mcTex.tntSide],
    textures,
  );

  const grassMat = std(grassAtlasTex, { bumpMap: mcTex.stoneBump, bumpScale: 0.025, roughness: 0.86 });
  const oakLogMat = std(oakLogAtlasTex, { bumpMap: mcTex.woodBump, bumpScale: 0.04, roughness: 0.84 });

  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    map: mcTex.glass,
    roughness: 0.14,
    metalness: 0.18,
    transparent: true,
    opacity: 0.58,
    depthWrite: false,
  });
  materials.push(glassMat);

  const ladderMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: mcTex.ladder,
    transparent: true,
    alphaTest: 0.2,
    side: THREE.DoubleSide,
    roughness: 0.85,
  });
  materials.push(ladderMat);

  const blockMats: Record<BlockKind, THREE.Material | THREE.Material[]> = {
    grass: grassMat,
    stone: std(mcTex.stone, { bumpMap: mcTex.stoneBump, bumpScale: 0.048, roughness: 0.86 }),
    stone_bricks: std(mcTex.stoneBricks, {
      bumpMap: mcTex.stoneBricksBump,
      bumpScale: 0.068,
      roughness: 0.76,
    }),
    bedrock: std(mcTex.bedrock, { bumpMap: mcTex.stoneBump, bumpScale: 0.072, roughness: 0.9 }),
    oak_log: oakLogMat,
    quartz: std(mcTex.quartz, {
      bumpMap: mcTex.stoneBricksBump,
      bumpScale: 0.032,
      roughness: 0.56,
    }),
    lantern: std(mcTex.lantern, {
      bumpMap: mcTex.metalBump,
      bumpScale: 0.045,
      roughness: 0.34,
      emissive: 0xf59e0b,
      emissiveMap: mcTex.lantern,
      emissiveIntensity: 0.58,
    }),
    wood: std(mcTex.wood, { bumpMap: mcTex.woodBump, bumpScale: 0.046, roughness: 0.8 }),
    wool: std(mcTex.wool, { bumpMap: mcTex.fabricBump, bumpScale: 0.042, roughness: 0.9 }),
    clay: std(mcTex.clay, { bumpMap: mcTex.stoneBump, bumpScale: 0.032, roughness: 0.84 }),
    endstone: std(mcTex.endstone, { bumpMap: mcTex.stoneBump, bumpScale: 0.055, roughness: 0.85 }),
    glass: glassMat,
    obsidian: std(mcTex.obsidian, {
      bumpMap: mcTex.crystalBump,
      bumpScale: 0.058,
      roughness: 0.46,
      metalness: 0.24,
    }),
    ladder: ladderMat,
    diamond_block: std(mcTex.diamondBlock, {
      bumpMap: mcTex.crystalBump,
      bumpScale: 0.042,
      roughness: 0.22,
      metalness: 0.48,
    }),
    emerald_block: std(mcTex.emeraldBlock, {
      bumpMap: mcTex.crystalBump,
      bumpScale: 0.042,
      roughness: 0.22,
      metalness: 0.48,
    }),
    diamond_ore: std(mcTex.diamondOre, {
      bumpMap: mcTex.stoneBump,
      bumpScale: 0.052,
      roughness: 0.54,
      metalness: 0.16,
    }),
    emerald_ore: std(mcTex.emeraldOre, {
      bumpMap: mcTex.stoneBump,
      bumpScale: 0.052,
      roughness: 0.54,
      metalness: 0.16,
    }),
    iron_ore: std(mcTex.ironOre, {
      bumpMap: mcTex.stoneBump,
      bumpScale: 0.052,
      roughness: 0.7,
      metalness: 0.22,
    }),
    gold_ore: std(mcTex.goldOre, {
      bumpMap: mcTex.stoneBump,
      bumpScale: 0.052,
      roughness: 0.46,
      metalness: 0.42,
    }),
    forge_block: std(mcTex.forgeBlock, {
      bumpMap: mcTex.metalBump,
      bumpScale: 0.06,
      roughness: 0.44,
      metalness: 0.48,
      emissive: 0xf97316,
      emissiveMap: mcTex.forgeEmissive,
      emissiveIntensity: 0.88,
    }),
    snow_block: std(mcTex.snowBlock, {
      bumpMap: mcTex.fabricBump,
      bumpScale: 0.028,
      roughness: 0.88,
      metalness: 0.02,
    }),
    packed_ice: std(mcTex.packedIce, {
      bumpMap: mcTex.crystalBump,
      bumpScale: 0.036,
      roughness: 0.2,
      metalness: 0.16,
    }),
    ice_bricks: std(mcTex.iceBricks, {
      bumpMap: mcTex.stoneBricksBump,
      bumpScale: 0.045,
      roughness: 0.3,
      metalness: 0.14,
    }),
    sandstone: std(mcTex.sandstone, {
      bumpMap: mcTex.stoneBricksBump,
      bumpScale: 0.052,
      roughness: 0.84,
    }),
    red_sandstone: std(mcTex.redSandstone, {
      bumpMap: mcTex.stoneBricksBump,
      bumpScale: 0.052,
      roughness: 0.8,
    }),
    gold_block: std(mcTex.goldBlock, {
      bumpMap: mcTex.metalBump,
      bumpScale: 0.044,
      roughness: 0.22,
      metalness: 0.68,
    }),
    purpur_block: std(mcTex.purpurBlock, {
      bumpMap: mcTex.stoneBricksBump,
      bumpScale: 0.048,
      roughness: 0.66,
      metalness: 0.14,
    }),
    nether_bricks: std(mcTex.netherBricks, {
      bumpMap: mcTex.stoneBricksBump,
      bumpScale: 0.064,
      roughness: 0.76,
      metalness: 0.08,
    }),
    magma_block: std(mcTex.magmaBlock, {
      bumpMap: mcTex.stoneBump,
      bumpScale: 0.065,
      roughness: 0.65,
      emissive: 0xf97316,
      emissiveMap: mcTex.magmaEmissive,
      emissiveIntensity: 0.94,
    }),
  };

  const tntMaterial = std(tntAtlasTex);

  const crackMaterials = mcTex.crackStages.map((tex) => {
    const m = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    materials.push(m);
    return m;
  });

  const shadowMaterial = new THREE.MeshBasicMaterial({
    map: contactShadowTex,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
  });
  const rockMatDark = new THREE.MeshStandardMaterial({
    color: 0x3b485c,
    bumpMap: mcTex.stoneBump,
    bumpScale: 0.055,
    roughness: 0.9,
    metalness: 0.06,
    flatShading: true,
  });
  const rockMatMid = new THREE.MeshStandardMaterial({
    color: 0x526175,
    bumpMap: mcTex.stoneBump,
    bumpScale: 0.045,
    roughness: 0.86,
    metalness: 0.06,
    flatShading: true,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: mcTex.wood,
    bumpMap: mcTex.woodBump,
    bumpScale: 0.046,
    roughness: 0.8,
    metalness: 0.04,
  });
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xf1f8ff,
    roughness: 0.95,
    metalness: 0.0,
    transparent: true,
    opacity: 0.88,
  });
  const voxelItemMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.72,
    metalness: 0.08,
  });
  const voxelItemMetalMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.28,
    metalness: 0.58,
  });
  const voxelItemGemMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.16,
    metalness: 0.22,
  });
  const voxelItemGlowMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    emissive: 0xffffff,
    emissiveIntensity: 0.22,
    roughness: 0.35,
    metalness: 0.12,
  });
  const voxelItemEnchantedMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    emissive: 0x9333ea,
    emissiveIntensity: 0.32,
    roughness: 0.45,
    metalness: 0.25,
  });
  materials.push(
    shadowMaterial,
    rockMatDark,
    rockMatMid,
    woodMat,
    cloudMat,
    voxelItemMat,
    voxelItemMetalMat,
    voxelItemGemMat,
    voxelItemGlowMat,
    voxelItemEnchantedMat,
  );

  const px = 0.036;
  const th = 0.038;
  const toolTiers: Exclude<ToolTier, 'none'>[] = ['wood', 'stone', 'iron', 'diamond'];
  const swordTiers: SwordTier[] = ['wood', 'stone', 'iron', 'diamond'];

  const swords = {} as Record<SwordTier, THREE.BufferGeometry>;
  for (const t of swordTiers) {
    swords[t] = buildVoxelSpriteGeometry(SPRITE_SWORD, buildSwordPalette(t), px, th, 2, 13);
  }
  const pickaxes = {} as Record<Exclude<ToolTier, 'none'>, THREE.BufferGeometry>;
  const axes = {} as Record<Exclude<ToolTier, 'none'>, THREE.BufferGeometry>;
  for (const t of toolTiers) {
    pickaxes[t] = buildVoxelSpriteGeometry(SPRITE_PICKAXE, buildToolPalette(t), px, th, 2, 13);
    axes[t] = buildVoxelSpriteGeometry(SPRITE_AXE, buildToolPalette(t), px, th, 2, 13);
  }

  const itemGeos: VoxelItemGeos = {
    swords,
    pickaxes,
    axes,
    shears: buildVoxelSpriteGeometry(SPRITE_SHEARS, buildShearsPalette(), 0.032, th, 4, 12),
    stick: buildVoxelSpriteGeometry(SPRITE_STICK, buildStickPalette(), px, th, 2, 13),
    bowFrame: buildVoxelSpriteGeometry(SPRITE_BOW_FRAME, buildBowFramePalette(), 0.034, th, 4, 8),
    arrow: buildVoxelSpriteGeometry(SPRITE_ARROW, buildArrowPalette(), 0.03, 0.028, 8, 8),
    ladder: buildVoxelSpriteGeometry(SPRITE_LADDER, buildItemPalette('ladder'), 0.024, 0.03, 8, 8),
    goldenApple: buildVoxelSpriteGeometry(
      SPRITE_GOLDEN_APPLE,
      buildItemPalette('golden_apple'),
      0.024,
      0.036,
      8,
      8,
    ),
    potionSpeed: buildVoxelSpriteGeometry(
      SPRITE_POTION,
      buildItemPalette('potion_speed'),
      0.024,
      0.038,
      8,
      8,
    ),
    potionJump: buildVoxelSpriteGeometry(
      SPRITE_POTION,
      buildItemPalette('potion_jump'),
      0.024,
      0.038,
      8,
      8,
    ),
    potionInvis: buildVoxelSpriteGeometry(
      SPRITE_POTION,
      buildItemPalette('potion_invis'),
      0.024,
      0.038,
      8,
      8,
    ),
    magicMilk: buildVoxelSpriteGeometry(
      SPRITE_MILK,
      buildItemPalette('magic_milk'),
      0.024,
      0.038,
      8,
      8,
    ),
    fireball: buildVoxelSpriteGeometry(
      SPRITE_FIREBALL,
      buildItemPalette('fireball'),
      0.025,
      0.042,
      8,
      8,
    ),
    enderPearl: buildVoxelSpriteGeometry(
      SPRITE_PEARL,
      buildItemPalette('ender_pearl'),
      0.024,
      0.038,
      8,
      8,
    ),
    bridgeEgg: buildVoxelSpriteGeometry(
      SPRITE_EGG,
      buildItemPalette('bridge_egg'),
      0.024,
      0.038,
      8,
      8,
    ),
    golemEgg: buildVoxelSpriteGeometry(
      SPRITE_EGG,
      buildItemPalette('golem_egg'),
      0.024,
      0.038,
      8,
      8,
    ),
    ironIngot: buildVoxelSpriteGeometry(
      SPRITE_INGOT,
      buildOrePalette('iron'),
      0.021,
      0.038,
      8,
      8,
    ),
    goldIngot: buildVoxelSpriteGeometry(
      SPRITE_INGOT,
      buildOrePalette('gold'),
      0.021,
      0.038,
      8,
      8,
    ),
    diamondGem: buildVoxelSpriteGeometry(
      SPRITE_DIAMOND,
      buildOrePalette('diamond'),
      0.021,
      0.038,
      8,
      8,
    ),
    emeraldGem: buildVoxelSpriteGeometry(
      SPRITE_EMERALD,
      buildOrePalette('emerald'),
      0.021,
      0.038,
      8,
      8,
    ),
  };

  const grassBlockGeo = createAtlasBoxGeometry(1, 1, 1);
  const oakLogBlockGeo = grassBlockGeo;
  const tntBlockGeo = grassBlockGeo;

  const cloudGeo = mergeTransformedGeometries([
    { geo: new THREE.BoxGeometry(5.0, 0.95, 3.4), pos: [0, 0, 0], disposeSource: true },
    { geo: new THREE.BoxGeometry(3.1, 0.88, 2.5), pos: [-2.1, -0.1, 0.6], disposeSource: true },
    { geo: new THREE.BoxGeometry(3.3, 0.9, 2.6), pos: [2.2, -0.04, -0.4], disposeSource: true },
    { geo: new THREE.BoxGeometry(2.6, 0.72, 2.1), pos: [0.35, 0.62, 0.15], disposeSource: true },
    { geo: new THREE.BoxGeometry(2.0, 0.62, 1.8), pos: [-1.45, 0.36, -0.45], disposeSource: true },
    { geo: new THREE.BoxGeometry(2.2, 0.56, 1.9), pos: [1.55, -0.26, 0.75], disposeSource: true },
  ]);

  const bedWoodGeo = mergeTransformedGeometries([
    { geo: new THREE.BoxGeometry(0.18, 0.22, 0.18), pos: [-0.38, 0.11, -0.88], disposeSource: true },
    { geo: new THREE.BoxGeometry(0.18, 0.22, 0.18), pos: [0.38, 0.11, -0.88], disposeSource: true },
    { geo: new THREE.BoxGeometry(0.18, 0.22, 0.18), pos: [-0.38, 0.11, 0.88], disposeSource: true },
    { geo: new THREE.BoxGeometry(0.18, 0.22, 0.18), pos: [0.38, 0.11, 0.88], disposeSource: true },
    { geo: new THREE.BoxGeometry(0.98, 0.16, 1.98), pos: [0, 0.28, 0], disposeSource: true },
    { geo: new THREE.BoxGeometry(1.0, 0.4, 0.09), pos: [0, 0.5, 0.96], disposeSource: true },
    { geo: new THREE.BoxGeometry(0.12, 0.52, 0.12), pos: [-0.46, 0.56, 0.96], disposeSource: true },
    { geo: new THREE.BoxGeometry(0.12, 0.52, 0.12), pos: [0.46, 0.56, 0.96], disposeSource: true },
    { geo: new THREE.BoxGeometry(1.0, 0.24, 0.08), pos: [0, 0.4, -0.96], disposeSource: true },
  ]);
  const bedPillowGeo = mergeTransformedGeometries([
    { geo: new THREE.BoxGeometry(0.95, 0.23, 0.15), pos: [0, 0.465, 0.36], disposeSource: true },
    { geo: new THREE.BoxGeometry(0.94, 0.22, 0.54), pos: [0, 0.46, 0.69], disposeSource: true },
    { geo: new THREE.BoxGeometry(0.76, 0.12, 0.36), pos: [0, 0.58, 0.68], disposeSource: true },
  ]);
  const bedBlanketGeo = new THREE.BoxGeometry(0.94, 0.22, 1.38);
  const bedPillowMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    map: mcTex.wool,
    bumpMap: mcTex.fabricBump,
    bumpScale: 0.035,
    roughness: 0.88,
  });
  materials.push(bedPillowMat);

  const steveHeadAtlasTex = createBoxAtlasTexture(
    [
      mcTex.steveHeadSideRight,
      mcTex.steveHeadSideLeft,
      mcTex.steveHair,
      mcTex.steveSkin,
      mcTex.steveHair,
      mcTex.steveFace,
    ],
    textures,
  );
  const steveTorsoAtlasTex = createBoxAtlasTexture(
    [
      mcTex.steveTorsoSide,
      mcTex.steveTorsoSide,
      mcTex.steveTorsoSide,
      mcTex.stevePants,
      mcTex.steveTorsoBack,
      mcTex.steveTorsoFront,
    ],
    textures,
  );
  const alexHeadAtlasTex = createBoxAtlasTexture(
    [
      mcTex.alexHeadSideRight,
      mcTex.alexHeadSideLeft,
      mcTex.alexHair,
      mcTex.alexSkin,
      mcTex.alexHair,
      mcTex.alexFace,
    ],
    textures,
  );
  const alexTorsoAtlasTex = createBoxAtlasTexture(
    [
      mcTex.alexTorsoSide,
      mcTex.alexTorsoSide,
      mcTex.alexTorsoSide,
      mcTex.alexPants,
      mcTex.alexTorsoBack,
      mcTex.alexTorsoFront,
    ],
    textures,
  );
  const botHeadAtlasGeo = createAtlasBoxGeometry(0.46, 0.46, 0.46);
  const botTorsoAtlasGeo = createAtlasBoxGeometry(0.5, 0.66, 0.26);

  const geometries: THREE.BufferGeometry[] = [
    ...Object.values(itemGeos.swords),
    ...Object.values(itemGeos.pickaxes),
    ...Object.values(itemGeos.axes),
    itemGeos.shears,
    itemGeos.stick,
    itemGeos.bowFrame,
    itemGeos.arrow,
    itemGeos.ladder,
    itemGeos.goldenApple,
    itemGeos.potionSpeed,
    itemGeos.potionJump,
    itemGeos.potionInvis,
    itemGeos.magicMilk,
    itemGeos.fireball,
    itemGeos.enderPearl,
    itemGeos.bridgeEgg,
    itemGeos.golemEgg,
    itemGeos.ironIngot,
    itemGeos.goldIngot,
    itemGeos.diamondGem,
    itemGeos.emeraldGem,
    grassBlockGeo,
    oakLogBlockGeo,
    tntBlockGeo,
    cloudGeo,
    bedWoodGeo,
    bedPillowGeo,
    bedBlanketGeo,
    botHeadAtlasGeo,
    botTorsoAtlasGeo,
  ];

  const villagerHeadAtlasTex = createBoxAtlasTexture(
    [
      mcTex.villagerSkin,
      mcTex.villagerSkin,
      mcTex.villagerSkin,
      mcTex.villagerSkin,
      mcTex.villagerFace,
      mcTex.villagerSkin,
    ],
    textures,
  );
  const npcSkinMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: mcTex.villagerSkin,
    roughness: 0.78,
  });
  const npcNoseMat = new THREE.MeshStandardMaterial({
    color: 0xe6b58f,
    map: mcTex.villagerSkin,
    roughness: 0.8,
  });
  const npcHeadAtlasMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: villagerHeadAtlasTex,
    roughness: 0.76,
  });
  const npcSolidMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.82,
  });
  const npcHatMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: mcTex.villagerHatStraw,
    roughness: 0.88,
  });
  materials.push(npcSkinMat, npcNoseMat, npcHeadAtlasMat, npcSolidMat, npcHatMat);

  const npcHeadAtlasGeo = createAtlasBoxGeometry(0.5, 0.62, 0.5);
  const npcNoseGeo = new THREE.BoxGeometry(0.14, 0.24, 0.16);
  const npcApronGeo = new THREE.BoxGeometry(0.46, 0.72, 0.04);
  const npcBodyRobeGeo = mergeTransformedGeometries([
    { geo: new THREE.BoxGeometry(0.6, 0.44, 0.42), pos: [0, 0.34, 0], disposeSource: true },
    { geo: new THREE.BoxGeometry(0.56, 0.68, 0.38), pos: [0, 0.88, 0], disposeSource: true },
  ]);
  const npcArmsRobeGeo = mergeTransformedGeometries([
    {
      geo: new THREE.BoxGeometry(0.19, 0.42, 0.19),
      pos: [-0.34, -0.1, 0.1],
      rot: [-0.72, 0, -0.1],
      disposeSource: true,
    },
    {
      geo: new THREE.BoxGeometry(0.19, 0.42, 0.19),
      pos: [0.34, -0.1, 0.1],
      rot: [-0.72, 0, 0.1],
      disposeSource: true,
    },
    {
      geo: new THREE.BoxGeometry(0.56, 0.19, 0.21),
      pos: [0, -0.22, 0.24],
      rot: [-0.32, 0, 0],
      disposeSource: true,
    },
  ]);
  const npcSleeveTrimGeo = new THREE.BoxGeometry(0.28, 0.205, 0.225);
  const npcHandBridgeGeo = new THREE.BoxGeometry(0.2, 0.21, 0.235);
  const npcBodyAccentGeo = mergeTransformedGeometries([
    { geo: new THREE.BoxGeometry(0.14, 0.12, 0.04), pos: [0, 0.6, 0.265], disposeSource: true },
    { geo: new THREE.BoxGeometry(0.08, 0.08, 0.08), pos: [-0.35, 0.69, 0.15], disposeSource: true },
  ]);
  const npcUpgAccentGeo = mergeTransformedGeometries([
    { geo: new THREE.BoxGeometry(0.14, 0.12, 0.04), pos: [0, 0.6, 0.265], disposeSource: true },
    { geo: new THREE.BoxGeometry(0.08, 0.08, 0.08), pos: [0.35, 0.69, 0.15], disposeSource: true },
  ]);
  const npcShopHatGeo = mergeTransformedGeometries([
    { geo: new THREE.BoxGeometry(0.78, 0.055, 0.78), pos: [0, 0.56, 0], disposeSource: true },
    { geo: new THREE.BoxGeometry(0.54, 0.14, 0.54), pos: [0, 0.64, 0], disposeSource: true },
  ]);
  const npcUpgCrestGeo = new THREE.BoxGeometry(0.14, 0.14, 0.05);

  const buildNpcBundle = (role: 'shop' | 'upgrades'): SharedNpcBundle => {
    const isShop = role === 'shop';
    const ribbonHex = isShop ? 0x991b1b : 0x0f5168;
    const robeMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: isShop ? mcTex.villagerShopRobe : mcTex.villagerUpgradeRobe,
      roughness: 0.85,
    });
    const apronMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: isShop ? mcTex.villagerShopApron : mcTex.villagerUpgradeApron,
      roughness: 0.8,
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: isShop ? 0xfacc15 : 0x38bdf8,
      emissive: isShop ? 0x78350f : 0x0c4a6e,
      emissiveIntensity: 0.35,
      roughness: 0.25,
      metalness: 0.6,
    });
    materials.push(robeMat, apronMat, accentMat);

    const bodySolidGeo = mergeColoredBoxes([
      { size: [0.2, 0.14, 0.28], pos: [-0.14, 0.07, 0.03], color: 0x2a1a12 },
      { size: [0.2, 0.14, 0.28], pos: [0.14, 0.07, 0.03], color: 0x2a1a12 },
      { size: [0.62, 0.12, 0.44], pos: [0, 1.18, 0], color: ribbonHex },
      { size: [0.62, 0.1, 0.47], pos: [0, 0.6, 0.02], color: 0x452715 },
      {
        size: [0.14, 0.22, 0.22],
        pos: [isShop ? -0.33 : 0.33, 0.64, 0.06],
        color: isShop ? 0x452715 : ribbonHex,
      },
    ]);

    const headSolidParts: Array<{
      size: [number, number, number];
      pos: [number, number, number];
      color: number;
    }> = [{ size: [0.4, 0.05, 0.03], pos: [0, 0.43, 0.255], color: 0x3b2314 }];
    if (isShop) {
      headSolidParts.push({ size: [0.56, 0.055, 0.56], pos: [0, 0.6, 0], color: ribbonHex });
    } else {
      headSolidParts.push(
        { size: [0.54, 0.16, 0.54], pos: [0, 0.61, 0], color: ribbonHex },
        { size: [0.54, 0.05, 0.12], pos: [0, 0.55, 0.28], color: 0x452715 },
      );
    }
    const headSolidGeo = mergeColoredBoxes(headSolidParts);

    const labelSprite = createTextSprite(
      isShop ? 'ITEM SHOP' : 'UPGRADES',
      isShop ? '#fde047' : '#38bdf8',
    );
    const labelMat = labelSprite.material as THREE.SpriteMaterial;
    if (labelMat.map) textures.push(labelMat.map);
    materials.push(labelMat);

    geometries.push(bodySolidGeo, headSolidGeo);
    return {
      robeMat,
      apronMat,
      skinMat: npcSkinMat,
      noseMat: npcNoseMat,
      headAtlasMat: npcHeadAtlasMat,
      solidMat: npcSolidMat,
      accentMat,
      hatMat: isShop ? npcHatMat : undefined,
      labelMat,
      bodyRobeGeo: npcBodyRobeGeo,
      bodySolidGeo,
      bodyAccentGeo: isShop ? npcBodyAccentGeo : npcUpgAccentGeo,
      apronGeo: npcApronGeo,
      armsRobeGeo: npcArmsRobeGeo,
      sleeveTrimGeo: npcSleeveTrimGeo,
      handBridgeGeo: npcHandBridgeGeo,
      headAtlasGeo: npcHeadAtlasGeo,
      noseGeo: npcNoseGeo,
      headSolidGeo,
      hatGeo: isShop ? npcShopHatGeo : undefined,
      crestGeo: isShop ? undefined : npcUpgCrestGeo,
    };
  };

  geometries.push(
    npcHeadAtlasGeo,
    npcNoseGeo,
    npcApronGeo,
    npcBodyRobeGeo,
    npcArmsRobeGeo,
    npcSleeveTrimGeo,
    npcHandBridgeGeo,
    npcBodyAccentGeo,
    npcUpgAccentGeo,
    npcShopHatGeo,
    npcUpgCrestGeo,
  );

  const npcBundles: Record<'shop' | 'upgrades', SharedNpcBundle> = {
    shop: buildNpcBundle('shop'),
    upgrades: buildNpcBundle('upgrades'),
  };

  const assets: SharedAssets3D = {
    mcTex,
    contactShadowTex,
    grassBlockGeo,
    oakLogBlockGeo,
    tntBlockGeo,
    cloudGeo,
    bedWoodGeo,
    bedPillowGeo,
    bedBlanketGeo,
    bedPillowMat,
    steveHeadAtlasTex,
    steveTorsoAtlasTex,
    alexHeadAtlasTex,
    alexTorsoAtlasTex,
    botHeadAtlasGeo,
    botTorsoAtlasGeo,
    npcBundles,
    forgeBundles: {},
    blockMats,
    tntMaterial,
    crackMaterials,
    shadowMaterial,
    rockMatDark,
    rockMatMid,
    woodMat,
    cloudMat,
    voxelItemMat,
    voxelItemMetalMat,
    voxelItemGemMat,
    voxelItemGlowMat,
    voxelItemEnchantedMat,
    itemGeos,
    geometries,
    materials,
    textures,
  };
  return assets;
}

/**
 * Tapered floating island rocky underside anchored beneath y = 4.0.
 */
export function createIslandUndersideGroup(
  widthBlocks: number,
  depthBlocks: number,
  assets: SharedAssets3D,
  accentHex?: number,
): THREE.Group {
  const group = new THREE.Group();
  const radius = Math.max(widthBlocks, depthBlocks) * 0.56;
  const depth = Math.max(3.5, Math.min(8.5, radius * 1.1));

  const hullGeo = new THREE.ConeGeometry(radius * 0.92, depth, 7, 1);
  hullGeo.rotateX(Math.PI);
  hullGeo.rotateY(Math.PI / 7);
  assets.geometries.push(hullGeo);
  const hull = new THREE.Mesh(hullGeo, assets.rockMatDark);
  hull.position.set(0, 4.0 - depth * 0.5 + 0.04, 0);
  hull.scale.set(widthBlocks / (radius * 1.85), 1, depthBlocks / (radius * 1.85));
  group.add(hull);

  const baseCrag = new THREE.ConeGeometry(radius * 0.42, depth * 0.65, 6);
  baseCrag.rotateX(Math.PI);
  const cragGeo = mergeTransformedGeometries(
    (
      [
        [-0.28, -0.25, 0.56],
        [0.28, -0.22, 0.52],
        [-0.24, 0.28, 0.5],
        [0.26, 0.24, 0.54],
      ] as const
    ).map(([ox, oz, s]) => ({
      geo: baseCrag,
      pos: [ox * widthBlocks, 4.0 - depth * 0.3 + 0.04, oz * depthBlocks] as [number, number, number],
      scale: [s, 0.9 + (ox + 0.3) * 0.25, s] as [number, number, number],
    })),
  );
  baseCrag.dispose();
  assets.geometries.push(cragGeo);
  group.add(new THREE.Mesh(cragGeo, assets.rockMatMid));

  if (accentHex !== undefined) {
    const tipGeo = new THREE.OctahedronGeometry(radius * 0.18, 0);
    const tipMat = new THREE.MeshStandardMaterial({
      color: accentHex,
      emissive: accentHex,
      emissiveIntensity: 0.45,
      roughness: 0.2,
      metalness: 0.5,
    });
    assets.geometries.push(tipGeo);
    assets.materials.push(tipMat);
    const tip = new THREE.Mesh(tipGeo, tipMat);
    tip.position.set(0, 4.0 - depth * 0.95, 0);
    tip.scale.set(0.7, 1.5, 0.7);
    group.add(tip);
  }

  return group;
}

/**
 * 2-Block Authentic Minecraft Bed spanning bedFoot -> bedHead at y = 6.
 */
export function createBedModel(
  teamColor: string,
  foot: { x: number; y: number; z: number },
  head: { x: number; y: number; z: number },
  assets: SharedAssets3D,
): THREE.Group {
  const group = new THREE.Group();
  const cx = (foot.x + head.x + 1) * 0.5;
  const cz = (foot.z + head.z + 1) * 0.5;
  group.position.set(cx, foot.y, cz);
  group.rotation.y = Math.atan2(head.x - foot.x, head.z - foot.z);

  const blanketMat = new THREE.MeshStandardMaterial({
    color: getColorHexCached(teamColor),
    map: assets.mcTex.bedBlanket,
    bumpMap: assets.mcTex.fabricBump,
    bumpScale: 0.045,
    roughness: 0.84,
  });
  assets.materials.push(blanketMat);

  const woodMesh = new THREE.Mesh(assets.bedWoodGeo, assets.woodMat);
  woodMesh.castShadow = true;

  const blanket = new THREE.Mesh(assets.bedBlanketGeo, blanketMat);
  blanket.position.set(0, 0.46, -0.28);
  blanket.castShadow = true;

  const pillowMesh = new THREE.Mesh(assets.bedPillowGeo, assets.bedPillowMat);
  group.add(woodMesh, blanket, pillowMesh);

  return group;
}

/**
 * Classic Minecraft Villager NPC for in-match Item Shop and Team Upgrades.
 */
export function createNpcModel(
  role: 'shop' | 'upgrades',
  assets: SharedAssets3D,
): THREE.Group {
  const group = new THREE.Group();
  const b = assets.npcBundles[role];

  const bodyRobe = new THREE.Mesh(b.bodyRobeGeo, b.robeMat);
  bodyRobe.castShadow = true;
  const bodySolid = new THREE.Mesh(b.bodySolidGeo, b.solidMat);
  bodySolid.castShadow = true;
  const bodyAccent = new THREE.Mesh(b.bodyAccentGeo, b.accentMat);

  const apron = new THREE.Mesh(b.apronGeo, b.apronMat);
  apron.position.set(0, 0.74, 0.215);

  const armsPivot = new THREE.Group();
  armsPivot.position.set(0, 1.04, 0);
  const armsRobe = new THREE.Mesh(b.armsRobeGeo, b.robeMat);
  armsRobe.castShadow = true;
  const handBridge = new THREE.Mesh(b.handBridgeGeo, b.skinMat);
  handBridge.position.set(0, -0.22, 0.245);
  handBridge.rotation.x = -0.32;
  const sleeveL = new THREE.Mesh(b.sleeveTrimGeo, b.solidMat);
  sleeveL.position.set(-0.26, -0.18, 0.19);
  sleeveL.rotation.x = -0.45;
  const sleeveR = new THREE.Mesh(b.sleeveTrimGeo, b.solidMat);
  sleeveR.position.set(0.26, -0.18, 0.19);
  sleeveR.rotation.x = -0.45;
  armsPivot.add(armsRobe, handBridge, sleeveL, sleeveR);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.24, 0);
  const headAtlas = new THREE.Mesh(b.headAtlasGeo, b.headAtlasMat);
  headAtlas.position.set(0, 0.31, 0);
  headAtlas.castShadow = true;
  const nose = new THREE.Mesh(b.noseGeo, b.noseMat);
  nose.position.set(0, 0.15, 0.31);
  const headSolid = new THREE.Mesh(b.headSolidGeo, b.solidMat);
  headPivot.add(headAtlas, nose, headSolid);

  if (b.hatGeo && b.hatMat) {
    const hat = new THREE.Mesh(b.hatGeo, b.hatMat);
    hat.castShadow = true;
    headPivot.add(hat);
  }
  if (b.crestGeo) {
    const crest = new THREE.Mesh(b.crestGeo, b.accentMat);
    crest.position.set(0, 0.62, 0.28);
    headPivot.add(crest);
  }

  group.add(bodyRobe, bodySolid, bodyAccent, apron, armsPivot, headPivot);
  group.userData = { headPivot, armsPivot };

  const label = new THREE.Sprite(b.labelMat);
  label.scale.set(1.5, 0.36, 1);
  label.position.set(0, 2.28, 0);
  group.add(label);

  return group;
}

function buildLeaderboardBoardTexture(entries: LeaderboardEntry[]): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 384;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0b1222';
    ctx.fillRect(0, 0, 512, 384);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, 500, 372);
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2;
    ctx.strokeRect(12, 12, 488, 360);

    ctx.fillStyle = '#172554';
    ctx.fillRect(16, 16, 480, 58);
    ctx.fillStyle = '#fbbf24';
    ctx.font = '24px "Lemon", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('BED BRAWL TOP WINS', 256, 53);

    const rows = entries.slice(0, 6);
    rows.forEach((row, idx) => {
      const ry = 90 + idx * 45;
      ctx.fillStyle = row.isLocal
        ? 'rgba(251, 191, 36, 0.24)'
        : idx % 2 === 0
          ? 'rgba(30, 41, 59, 0.78)'
          : 'rgba(15, 23, 42, 0.85)';
      ctx.fillRect(20, ry, 472, 38);

      ctx.textAlign = 'left';
      ctx.font = '18px "Lemon", sans-serif';
      ctx.fillStyle = idx === 0 ? '#facc15' : idx === 1 ? '#e2e8f0' : idx === 2 ? '#fb923c' : '#94a3b8';
      ctx.fillText(`#${row.rank}`, 30, ry + 26);

      ctx.font = '18px "Lemon", sans-serif';
      ctx.fillStyle = row.isLocal ? '#fde68a' : '#f8fafc';
      const label = row.isLocal ? `${row.name} (YOU)` : row.name;
      ctx.fillText(label.slice(0, 14), 78, ry + 26);

      const lvl = Math.max(1, Math.floor(row.level ?? 1));
      ctx.fillStyle = 'rgba(14, 165, 233, 0.24)';
      ctx.fillRect(284, ry + 7, 58, 24);
      ctx.textAlign = 'center';
      ctx.font = '13px "Lemon", sans-serif';
      ctx.fillStyle = '#7dd3fc';
      ctx.fillText(`Lv${lvl}`, 313, ry + 24);

      ctx.textAlign = 'right';
      ctx.font = '17px "Lemon", sans-serif';
      ctx.fillStyle = '#34d399';
      ctx.fillText(`${row.wins}W`, 408, ry + 26);
      ctx.fillStyle = row.tierHex || '#38bdf8';
      ctx.fillText(`${row.points}RP`, 480, ry + 26);
    });
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createLobbyStationModel(
  station: LobbyStationSpec,
  assets: SharedAssets3D,
  leaderboardEntries: LeaderboardEntry[] = [],
): {
  group: THREE.Group;
  ringMesh: THREE.Mesh;
  portalCore?: THREE.Mesh;
} {
  const accentHex = getColorHexCached(station.accentHex);

  if (station.npcRole === 'portal') {
    const group = new THREE.Group();

    const curtainGeo = new THREE.BoxGeometry(4.8, 4.6, 0.24);
    const curtainMat = new THREE.MeshStandardMaterial({
      color: 0x7c3aed,
      emissive: 0x6d28d9,
      emissiveIntensity: 0.95,
      transparent: true,
      opacity: 0.62,
      roughness: 0.15,
      metalness: 0.2,
      depthWrite: false,
    });
    const curtain = new THREE.Mesh(curtainGeo, curtainMat);
    curtain.position.set(0, 2.35, 0);
    group.add(curtain);

    // Sculpted flanking quartz pillars + emerald rune capstones on portal edges
    const pillarGeo = new THREE.BoxGeometry(0.42, 4.8, 0.42);
    const pillarMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: assets.mcTex.quartz,
      bumpMap: assets.mcTex.stoneBricksBump,
      bumpScale: 0.04,
      roughness: 0.45,
    });
    const leftPillar = new THREE.Mesh(pillarGeo, pillarMat);
    leftPillar.position.set(-2.55, 2.4, 0.22);
    const rightPillar = new THREE.Mesh(pillarGeo, pillarMat);
    rightPillar.position.set(2.55, 2.4, 0.22);

    const capGeo = new THREE.OctahedronGeometry(0.28, 0);
    const capMat = new THREE.MeshStandardMaterial({
      color: 0x34d399,
      emissive: 0x10b981,
      emissiveIntensity: 0.72,
      roughness: 0.18,
      metalness: 0.45,
      flatShading: true,
    });
    const leftCap = new THREE.Mesh(capGeo, capMat);
    leftCap.position.set(-2.55, 5.05, 0.22);
    const rightCap = new THREE.Mesh(capGeo, capMat);
    rightCap.position.set(2.55, 5.05, 0.22);
    group.add(leftPillar, rightPillar, leftCap, rightCap);

    const coreGeo = new THREE.OctahedronGeometry(0.55, 0);
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0x34d399,
      emissive: 0x10b981,
      emissiveIntensity: 0.85,
      roughness: 0.15,
      metalness: 0.5,
      flatShading: true,
    });
    const portalCore = new THREE.Mesh(coreGeo, coreMat);
    portalCore.position.set(0, 2.35, 0.26);
    group.add(portalCore);

    // Signature Bed Brawl Giant Royal Bed Emblem mounted atop the Play Portal arch
    const crestGroup = new THREE.Group();
    crestGroup.position.set(0, 6.25, 0.1);
    crestGroup.rotation.y = Math.PI * 0.5;
    crestGroup.scale.setScalar(1.18);
    const blanketMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      map: assets.mcTex.bedBlanket,
      bumpMap: assets.mcTex.fabricBump,
      bumpScale: 0.045,
      roughness: 0.72,
    });
    const bedWood = new THREE.Mesh(assets.bedWoodGeo, assets.woodMat);
    const bedBlanket = new THREE.Mesh(assets.bedBlanketGeo, blanketMat);
    bedBlanket.position.set(0, 0.46, -0.28);
    const bedPillow = new THREE.Mesh(assets.bedPillowGeo, assets.bedPillowMat);
    crestGroup.add(bedWood, bedBlanket, bedPillow);
    group.add(crestGroup);

    const ringGeo = new THREE.TorusGeometry(1.15, 0.06, 6, 28);
    ringGeo.rotateX(Math.PI / 2);
    const ringMat = new THREE.MeshStandardMaterial({
      color: accentHex,
      emissive: accentHex,
      emissiveIntensity: 0.65,
      roughness: 0.2,
      metalness: 0.4,
    });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.position.y = 0.04;
    group.add(ringMesh);

    const label = createTextSprite('BED BRAWL × PLAY PORTAL', station.accentHex, assets);
    label.scale.set(2.8, 0.6, 1);
    label.position.set(0, 5.15, 0.25);
    group.add(label);

    assets.geometries.push(curtainGeo, pillarGeo, capGeo, coreGeo, ringGeo);
    assets.materials.push(curtainMat, pillarMat, capMat, coreMat, blanketMat, ringMat);
    return { group, ringMesh, portalCore };
  }

  if (station.npcRole === 'chest') {
    const group = new THREE.Group();
    const plinthGeo = new THREE.BoxGeometry(1.24, 0.22, 1.24);
    const plinthMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: assets.mcTex.goldBlock,
      bumpMap: assets.mcTex.metalBump,
      bumpScale: 0.045,
      roughness: 0.3,
      metalness: 0.32,
    });
    const plinth = new THREE.Mesh(plinthGeo, plinthMat);
    plinth.position.y = 0.11;

    const chestBaseGeo = new THREE.BoxGeometry(0.92, 0.52, 0.84);
    const chestWoodMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: assets.mcTex.wood,
      bumpMap: assets.mcTex.woodBump,
      bumpScale: 0.048,
      roughness: 0.72,
    });
    const chestBase = new THREE.Mesh(chestBaseGeo, chestWoodMat);
    chestBase.position.y = 0.48;

    const chestLidGeo = new THREE.BoxGeometry(0.96, 0.26, 0.88);
    const chestLid = new THREE.Mesh(chestLidGeo, chestWoodMat);
    chestLid.position.set(0, 0.84, -0.02);
    chestLid.rotation.x = -0.18;

    const trimGeo = new THREE.BoxGeometry(0.98, 0.12, 0.9);
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xb45309,
      emissiveIntensity: 0.32,
      bumpMap: assets.mcTex.metalBump,
      bumpScale: 0.035,
      roughness: 0.22,
      metalness: 0.52,
    });
    const trim = new THREE.Mesh(trimGeo, goldMat);
    trim.position.y = 0.72;

    const strapGeo = new THREE.BoxGeometry(0.14, 0.58, 0.88);
    const leftStrap = new THREE.Mesh(strapGeo, goldMat);
    leftStrap.position.set(-0.34, 0.5, 0);
    const rightStrap = new THREE.Mesh(strapGeo, goldMat);
    rightStrap.position.set(0.34, 0.5, 0);

    const lockGeo = new THREE.BoxGeometry(0.18, 0.22, 0.1);
    const lock = new THREE.Mesh(lockGeo, goldMat);
    lock.position.set(0, 0.7, 0.44);

    const gemGeo = new THREE.OctahedronGeometry(0.24, 0);
    const gemMat = new THREE.MeshStandardMaterial({
      color: 0xfde047,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.85,
      roughness: 0.14,
      metalness: 0.4,
      flatShading: true,
    });
    const gem = new THREE.Mesh(gemGeo, gemMat);
    gem.position.set(0, 1.38, 0);

    const ringGeo = new THREE.RingGeometry(0.68, 0.86, 24);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: accentHex,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.position.y = 0.025;

    const label = createTextSprite(station.title, station.accentHex, assets);
    label.scale.set(1.85, 0.46, 1);
    label.position.set(0, 2.05, 0);

    group.add(plinth, chestBase, chestLid, trim, leftStrap, rightStrap, lock, gem, ringMesh, label);
    assets.geometries.push(plinthGeo, chestBaseGeo, chestLidGeo, trimGeo, strapGeo, lockGeo, gemGeo, ringGeo);
    assets.materials.push(plinthMat, chestWoodMat, goldMat, gemMat, ringMat);
    return { group, ringMesh, portalCore: gem };
  }

  if (station.npcRole === 'gift') {
    const group = new THREE.Group();
    const plinthGeo = new THREE.BoxGeometry(1.16, 0.2, 1.16);
    const plinthMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: assets.mcTex.quartz,
      bumpMap: assets.mcTex.stoneBricksBump,
      bumpScale: 0.036,
      roughness: 0.42,
    });
    const plinth = new THREE.Mesh(plinthGeo, plinthMat);
    plinth.position.y = 0.1;

    const boxGeo = new THREE.BoxGeometry(0.84, 0.72, 0.84);
    const boxMat = new THREE.MeshStandardMaterial({
      color: 0xf43f5e,
      emissive: 0x881337,
      emissiveIntensity: 0.25,
      map: assets.mcTex.bedBlanket,
      bumpMap: assets.mcTex.fabricBump,
      bumpScale: 0.04,
      roughness: 0.5,
    });
    const box = new THREE.Mesh(boxGeo, boxMat);
    box.position.y = 0.56;

    const ribbonMat = new THREE.MeshStandardMaterial({
      color: 0xfde047,
      emissive: 0xd97706,
      emissiveIntensity: 0.4,
      roughness: 0.24,
      metalness: 0.35,
    });
    const ribXGeo = new THREE.BoxGeometry(0.88, 0.76, 0.16);
    const ribZGeo = new THREE.BoxGeometry(0.16, 0.76, 0.88);
    const ribX = new THREE.Mesh(ribXGeo, ribbonMat);
    ribX.position.y = 0.56;
    const ribZ = new THREE.Mesh(ribZGeo, ribbonMat);
    ribZ.position.y = 0.56;

    const bowGeo = new THREE.OctahedronGeometry(0.24, 0);
    const bow = new THREE.Mesh(bowGeo, ribbonMat);
    bow.position.set(0, 1.26, 0);

    const ringGeo = new THREE.RingGeometry(0.66, 0.84, 24);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: accentHex,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.position.y = 0.025;

    const label = createTextSprite(station.title, station.accentHex, assets);
    label.scale.set(1.85, 0.46, 1);
    label.position.set(0, 2.0, 0);

    group.add(plinth, box, ribX, ribZ, bow, ringMesh, label);
    assets.geometries.push(plinthGeo, boxGeo, ribXGeo, ribZGeo, bowGeo, ringGeo);
    assets.materials.push(plinthMat, boxMat, ribbonMat, ringMat);
    return { group, ringMesh, portalCore: bow };
  }

  if (station.npcRole === 'leaderboard') {
    const group = new THREE.Group();
    const basePlinthGeo = new THREE.BoxGeometry(3.32, 0.22, 0.96);
    const basePlinthMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: assets.mcTex.quartz,
      bumpMap: assets.mcTex.stoneBricksBump,
      bumpScale: 0.036,
      roughness: 0.42,
    });
    const basePlinth = new THREE.Mesh(basePlinthGeo, basePlinthMat);
    basePlinth.position.y = 0.11;

    const postGeo = new THREE.BoxGeometry(0.24, 2.55, 0.24);
    const postMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: assets.mcTex.oakLogSide,
      bumpMap: assets.mcTex.woodBump,
      bumpScale: 0.045,
      roughness: 0.78,
    });
    const leftPost = new THREE.Mesh(postGeo, postMat);
    leftPost.position.set(-1.35, 1.36, 0);
    const rightPost = new THREE.Mesh(postGeo, postMat);
    rightPost.position.set(1.35, 1.36, 0);

    const frameGeo = new THREE.BoxGeometry(2.96, 2.05, 0.16);
    const frameMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.42,
      metalness: 0.28,
    });
    const frame = new THREE.Mesh(frameGeo, frameMat);
    frame.position.set(0, 1.98, 0);

    const crownTrimGeo = new THREE.BoxGeometry(3.16, 0.16, 0.24);
    const crownTrimMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: assets.mcTex.goldBlock,
      bumpMap: assets.mcTex.metalBump,
      bumpScale: 0.04,
      roughness: 0.26,
      metalness: 0.52,
    });
    const crownTrim = new THREE.Mesh(crownTrimGeo, crownTrimMat);
    crownTrim.position.set(0, 3.04, 0);

    const boardTex = buildLeaderboardBoardTexture(leaderboardEntries);
    const screenGeo = new THREE.PlaneGeometry(2.74, 1.84);
    const screenMat = new THREE.MeshBasicMaterial({ map: boardTex });
    const frontScreen = new THREE.Mesh(screenGeo, screenMat);
    frontScreen.position.set(0, 1.98, 0.09);
    const backScreen = new THREE.Mesh(screenGeo, screenMat);
    backScreen.position.set(0, 1.98, -0.09);
    backScreen.rotation.y = Math.PI;

    const ringGeo = new THREE.RingGeometry(0.85, 1.06, 24);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: accentHex,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.position.y = 0.025;

    const label = createTextSprite(station.title, station.accentHex, assets);
    label.scale.set(2.05, 0.48, 1);
    label.position.set(0, 3.55, 0);

    group.add(
      basePlinth,
      leftPost,
      rightPost,
      frame,
      crownTrim,
      frontScreen,
      backScreen,
      ringMesh,
      label,
    );
    assets.geometries.push(basePlinthGeo, postGeo, frameGeo, crownTrimGeo, screenGeo, ringGeo);
    assets.materials.push(basePlinthMat, postMat, frameMat, crownTrimMat, screenMat, ringMat);
    assets.textures.push(boardTex);
    return { group, ringMesh };
  }

  const group = createNpcModel(station.npcRole, assets);
  // Replace default Shop/Upgrades sprite with station's custom title sprite
  const lastChild = group.children[group.children.length - 1];
  if (lastChild instanceof THREE.Sprite) {
    group.remove(lastChild);
  }
  const label = createTextSprite(station.title, station.accentHex, assets);
  label.scale.set(1.82, 0.45, 1);
  label.position.set(0, 2.28, 0);
  group.add(label);

  if (station.action.kind === 'mode') {
    const padGeo = new THREE.BoxGeometry(1.18, 0.08, 1.18);
    const padMat = new THREE.MeshStandardMaterial({
      color: accentHex,
      emissive: accentHex,
      emissiveIntensity: 0.25,
      roughness: 0.4,
    });
    const padMesh = new THREE.Mesh(padGeo, padMat);
    padMesh.position.y = 0.04;
    group.add(padMesh);
    assets.geometries.push(padGeo);
    assets.materials.push(padMat);
  }

  const ringGeo = new THREE.RingGeometry(0.58, 0.76, 24);
  ringGeo.rotateX(-Math.PI / 2);
  const ringMat = new THREE.MeshBasicMaterial({
    color: accentHex,
    transparent: true,
    opacity: 0.85,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const ringMesh = new THREE.Mesh(ringGeo, ringMat);
  ringMesh.position.y = 0.095;
  group.add(ringMesh);

  assets.geometries.push(ringGeo);
  assets.materials.push(ringMat);
  return { group, ringMesh };
}

/**
 * Floating Generator Crystal (Iron/Gold Forge Hearth or Diamond/Emerald Spawner).
 */
export function createForgeModel(
  type: ResourceType,
  assets: SharedAssets3D,
): { group: THREE.Group; crystal: THREE.Mesh; ring: THREE.Mesh; baseY: number } {
  let b = assets.forgeBundles[type];
  if (!b) {
    const colorMap: Record<ResourceType, number> = {
      iron: 0xe2e8f0,
      gold: 0xfacc15,
      diamond: 0x22d3ee,
      emerald: 0x10b981,
    };
    const col = colorMap[type];
    const isGem = type === 'diamond' || type === 'emerald';
    const crystalMat = isGem
      ? new THREE.MeshStandardMaterial({
          color: col,
          emissive: col,
          emissiveIntensity: 0.45,
          roughness: 0.16,
          metalness: 0.45,
          flatShading: true,
        })
      : assets.voxelItemMetalMat;
    const ringMat = new THREE.MeshStandardMaterial({
      color: col,
      emissive: col,
      emissiveIntensity: isGem ? 0.55 : 0.25,
      roughness: 0.22,
      metalness: 0.65,
    });
    const rimMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: isGem
        ? type === 'diamond'
          ? assets.mcTex.diamondOre
          : assets.mcTex.emeraldOre
        : assets.mcTex.forgeBlock,
      bumpMap: isGem ? assets.mcTex.crystalBump : assets.mcTex.metalBump,
      bumpScale: 0.055,
      roughness: 0.52,
      metalness: isGem ? 0.25 : 0.42,
    });
    assets.materials.push(ringMat, rimMat);
    if (isGem) assets.materials.push(crystalMat);

    const crystalGeo = isGem
      ? new THREE.OctahedronGeometry(0.38, 0)
      : type === 'gold'
        ? assets.itemGeos.goldIngot
        : assets.itemGeos.ironIngot;
    const ringGeo = new THREE.TorusGeometry(isGem ? 0.48 : 0.39, 0.04, 6, 20);
    ringGeo.rotateX(Math.PI / 2);
    const w = isGem ? 0.88 : 0.74;
    const rimGeo = mergeTransformedGeometries([
      { geo: new THREE.BoxGeometry(w, 0.09, w), pos: [0, 0.045, 0], disposeSource: true },
      { geo: new THREE.BoxGeometry(w * 0.68, 0.08, w * 0.68), pos: [0, 0.11, 0], disposeSource: true },
    ]);
    assets.geometries.push(ringGeo, rimGeo);
    if (isGem) assets.geometries.push(crystalGeo);

    let labelMat: THREE.SpriteMaterial | undefined;
    if (isGem) {
      const sprite = createTextSprite(
        type === 'diamond' ? 'DIAMOND' : 'EMERALD',
        type === 'diamond' ? '#38bdf8' : '#34d399',
        assets,
      );
      labelMat = sprite.material as THREE.SpriteMaterial;
    }

    b = {
      rimGeo,
      ringGeo,
      crystalGeo,
      rimMat,
      ringMat,
      crystalMat,
      labelMat,
      isGem,
      baseY: isGem ? 1.36 : 0.76,
    };
    assets.forgeBundles[type] = b;
  }

  const group = new THREE.Group();
  const rim = new THREE.Mesh(b.rimGeo, b.rimMat);
  rim.position.y = 0;
  group.add(rim);

  const crystal = new THREE.Mesh(b.crystalGeo, b.crystalMat);
  crystal.position.y = b.baseY;
  if (b.isGem) {
    crystal.scale.set(0.92, 1.35, 0.92);
  } else {
    crystal.scale.setScalar(1.45);
  }
  group.add(crystal);

  const ring = new THREE.Mesh(b.ringGeo, b.ringMat);
  ring.position.y = 0.14;
  group.add(ring);

  if (b.labelMat) {
    const label = new THREE.Sprite(b.labelMat);
    label.scale.set(1.38, 0.35, 1);
    label.position.set(0, 2.3, 0);
    group.add(label);
  }

  return { group, crystal, ring, baseY: b.baseY };
}

export interface ActorModelEquipCache {
  isInvis: boolean;
  isFlashing: boolean;
  armorTier: ArmorTier;
  swordTier: SwordTier;
  pickTier: ToolTier;
  axeTier: ToolTier;
  heldKind: ItemSlotKind | undefined;
  hasSharpness: boolean;
  isGolem: boolean;
  teamColor: string;
}

export interface ActorModelRig {
  group: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  headMesh: THREE.Mesh;
  torsoMesh: THREE.Mesh;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Mesh;
  leftHandMesh: THREE.Mesh;
  rightArm: THREE.Group;
  rightArmMesh: THREE.Mesh;
  rightHandMesh: THREE.Mesh;
  weaponSword: THREE.Mesh;
  weaponBow: THREE.Group;
  weaponTool: THREE.Mesh;
  weaponBlock: THREE.Mesh;
  weaponTnt: THREE.Mesh;
  weaponItem: THREE.Mesh;
  chestArmor: THREE.Mesh;
  helmetCap: THREE.Mesh;
  torsoTrim: THREE.Mesh | null;
  teamArmband: THREE.Mesh;
  capePivot: THREE.Group | null;
  alexHairAccent: THREE.Mesh | null;
  faceFeatureMeshes: THREE.Mesh[];
  hairGroups: Partial<Record<Exclude<AvatarHairStyleId, 'none'>, THREE.Object3D>>;
  accessoryGroups: Partial<Record<Exclude<AvatarAccessoryId, 'none'>, THREE.Object3D>>;
  armorMat: THREE.MeshStandardMaterial;
  blockMat: THREE.MeshStandardMaterial;
  tunicMat: THREE.MeshStandardMaterial;
  trimMat: THREE.MeshStandardMaterial | null;
  armbandMat: THREE.MeshStandardMaterial;
  pantsMat: THREE.MeshStandardMaterial;
  headMat: THREE.MeshStandardMaterial;
  eyeMat: THREE.MeshStandardMaterial | null;
  hairMat: THREE.MeshStandardMaterial | null;
  capeMat: THREE.MeshStandardMaterial | null;
  flashMats: THREE.MeshStandardMaterial[];
  shadowDisc: THREE.Mesh;
  hpBarBg: THREE.Mesh;
  hpBarFill: THREE.Mesh;
  nameTagSprite: THREE.Sprite | null;
  lastEquip?: ActorModelEquipCache;
}

interface SharedActorGeos {
  shadowGeoPlayer: THREE.CircleGeometry;
  shadowGeoGolem: THREE.CircleGeometry;
  legGeo: THREE.BoxGeometry;
  legAtlasGeo: THREE.BoxGeometry;
  torsoGeo: THREE.BoxGeometry;
  trimGeo: THREE.BoxGeometry;
  chestGeo: THREE.BoxGeometry;
  capeGeo: THREE.BoxGeometry;
  headGeo: THREE.BoxGeometry;
  helmetGeo: THREE.BoxGeometry;
  scleraPairGeo: THREE.BufferGeometry;
  eyePairGeo: THREE.BufferGeometry;
  hairGeos: Record<Exclude<AvatarHairStyleId, 'none'>, THREE.BufferGeometry>;
  alexHairMergedGeo: THREE.BufferGeometry;
  alexPonytailMat: THREE.MeshStandardMaterial;
  accessoryGeos: Record<Exclude<AvatarAccessoryId, 'none'>, THREE.BufferGeometry>;
  sleeveArmGeo: THREE.BoxGeometry;
  sleeveArmAtlasGeo: THREE.BoxGeometry;
  handArmGeo: THREE.BoxGeometry;
  handArmAtlasGeo: THREE.BoxGeometry;
  armbandGeo: THREE.BoxGeometry;
  blockGeo: THREE.BoxGeometry;
  hpBgGeo: THREE.PlaneGeometry;
  hpFillGeo: THREE.PlaneGeometry;
  hpBgMat: THREE.MeshBasicMaterial;
}

const sharedActorGeosCache = new WeakMap<SharedAssets3D, SharedActorGeos>();

function getSharedActorGeos(assets: SharedAssets3D): SharedActorGeos {
  const cached = sharedActorGeosCache.get(assets);
  if (cached) return cached;

  const shadowGeoPlayer = new THREE.CircleGeometry(0.42, 12);
  shadowGeoPlayer.rotateX(-Math.PI / 2);
  const shadowGeoGolem = new THREE.CircleGeometry(0.56, 12);
  shadowGeoGolem.rotateX(-Math.PI / 2);

  const legGeo = new THREE.BoxGeometry(0.22, 0.68, 0.24);
  const legAtlasGeo = createAtlasBoxGeometry(0.22, 0.68, 0.24);
  const torsoGeo = new THREE.BoxGeometry(0.5, 0.66, 0.26);
  const trimGeo = new THREE.BoxGeometry(0.22, 0.22, 0.275);
  const chestGeo = new THREE.BoxGeometry(0.55, 0.62, 0.31);
  const capeGeo = new THREE.BoxGeometry(0.46, 0.84, 0.045);

  const headGeo = new THREE.BoxGeometry(0.46, 0.46, 0.46);
  const helmetGeo = new THREE.BoxGeometry(0.5, 0.16, 0.5);

  const scleraPairGeo = mergeTransformedGeometries([
    { geo: new THREE.BoxGeometry(0.1, 0.075, 0.03), pos: [-0.115, 0.24, -0.222], disposeSource: true },
    { geo: new THREE.BoxGeometry(0.1, 0.075, 0.03), pos: [0.115, 0.24, -0.222], disposeSource: true },
  ]);
  const eyePairGeo = mergeTransformedGeometries([
    { geo: new THREE.BoxGeometry(0.065, 0.072, 0.038), pos: [-0.1, 0.24, -0.228], disposeSource: true },
    { geo: new THREE.BoxGeometry(0.065, 0.072, 0.038), pos: [0.1, 0.24, -0.228], disposeSource: true },
  ]);

  const baseHairParts = [
    { geo: new THREE.BoxGeometry(0.49, 0.1, 0.49), pos: [0, 0.44, 0] as [number, number, number], disposeSource: true },
    { geo: new THREE.BoxGeometry(0.49, 0.34, 0.1), pos: [0, 0.25, 0.21] as [number, number, number], disposeSource: true },
  ];
  const classicHairGeo = mergeTransformedGeometries([
    { geo: new THREE.BoxGeometry(0.49, 0.1, 0.49), pos: [0, 0.44, 0], disposeSource: true },
    { geo: new THREE.BoxGeometry(0.49, 0.34, 0.1), pos: [0, 0.25, 0.21], disposeSource: true },
  ]);
  const spikyHairGeo = mergeTransformedGeometries([
    { geo: new THREE.BoxGeometry(0.49, 0.1, 0.49), pos: [0, 0.44, 0], disposeSource: true },
    { geo: new THREE.BoxGeometry(0.49, 0.34, 0.1), pos: [0, 0.25, 0.21], disposeSource: true },
    ...(
      [
        [-0.14, 0.52, -0.06, -0.25],
        [0.14, 0.52, -0.06, -0.25],
        [0, 0.54, -0.08, -0.2],
        [-0.09, 0.51, 0.1, 0.25],
        [0.09, 0.51, 0.1, 0.25],
      ] as const
    ).map(([sx, sy, sz, rx]) => ({
      geo: new THREE.BoxGeometry(0.12, 0.14, 0.12),
      pos: [sx, sy, sz] as [number, number, number],
      rot: [rx, 0, 0] as [number, number, number],
      disposeSource: true,
    })),
  ]);
  const sweptHairGeo = mergeTransformedGeometries([
    { geo: new THREE.BoxGeometry(0.49, 0.1, 0.49), pos: [0, 0.44, 0], disposeSource: true },
    { geo: new THREE.BoxGeometry(0.49, 0.34, 0.1), pos: [0, 0.25, 0.21], disposeSource: true },
    { geo: new THREE.BoxGeometry(0.26, 0.08, 0.06), pos: [-0.1, 0.37, -0.23], rot: [0, 0, 0.22], disposeSource: true },
  ]);
  const longHairGeo = mergeTransformedGeometries([
    ...baseHairParts,
    { geo: new THREE.BoxGeometry(0.48, 0.42, 0.09), pos: [0, 0.02, 0.21], disposeSource: true },
    { geo: new THREE.BoxGeometry(0.08, 0.34, 0.2), pos: [-0.24, 0.2, 0.04], disposeSource: true },
    { geo: new THREE.BoxGeometry(0.08, 0.34, 0.2), pos: [0.24, 0.2, 0.04], disposeSource: true },
  ]);

  const alexHairMergedGeo = mergeTransformedGeometries([
    { geo: new THREE.BoxGeometry(0.14, 0.34, 0.08), pos: [0.08, -0.02, 0.245], disposeSource: true },
    { geo: new THREE.BoxGeometry(0.08, 0.22, 0.14), pos: [0.24, 0.06, 0.12], disposeSource: true },
  ]);
  const alexPonytailMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: assets.mcTex.alexHair,
    roughness: 0.85,
  });

  const crownGeo = mergeTransformedGeometries([
    { geo: new THREE.BoxGeometry(0.49, 0.09, 0.49), pos: [0, 0.5, 0], disposeSource: true },
    ...(
      [
        [-0.17, -0.17],
        [0.17, -0.17],
        [-0.17, 0.17],
        [0.17, 0.17],
        [0, -0.18],
      ] as const
    ).map(([px, pz]) => ({
      geo: new THREE.BoxGeometry(0.08, 0.11, 0.08),
      pos: [px, 0.58, pz] as [number, number, number],
      disposeSource: true,
    })),
  ]);
  const headbandGeo = mergeTransformedGeometries([
    { geo: new THREE.BoxGeometry(0.49, 0.075, 0.49), pos: [0, 0.34, 0], disposeSource: true },
  ]);
  const hornsGeo = mergeTransformedGeometries([
    { geo: new THREE.BoxGeometry(0.08, 0.2, 0.08), pos: [-0.22, 0.51, -0.05], rot: [-0.25, 0, 0.38], disposeSource: true },
    { geo: new THREE.BoxGeometry(0.08, 0.2, 0.08), pos: [0.22, 0.51, -0.05], rot: [-0.25, 0, -0.38], disposeSource: true },
  ]);
  const haloRaw = new THREE.TorusGeometry(0.22, 0.035, 8, 20);
  haloRaw.rotateX(Math.PI / 2);
  haloRaw.translate(0, 0.6, 0);

  const sleeveArmGeo = new THREE.BoxGeometry(0.2, 0.36, 0.22);
  const sleeveArmAtlasGeo = createAtlasBoxGeometry(0.2, 0.36, 0.22);
  const handArmGeo = new THREE.BoxGeometry(0.195, 0.26, 0.215);
  const handArmAtlasGeo = createAtlasBoxGeometry(0.195, 0.26, 0.215);
  const armbandGeo = new THREE.BoxGeometry(0.22, 0.095, 0.24);
  const blockGeo = new THREE.BoxGeometry(0.32, 0.32, 0.32);
  const hpBgGeo = new THREE.PlaneGeometry(0.95, 0.11);
  const hpFillGeo = new THREE.PlaneGeometry(0.89, 0.07);
  const hpBgMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });

  assets.geometries.push(
    shadowGeoPlayer,
    shadowGeoGolem,
    legGeo,
    legAtlasGeo,
    torsoGeo,
    trimGeo,
    chestGeo,
    capeGeo,
    headGeo,
    helmetGeo,
    scleraPairGeo,
    eyePairGeo,
    classicHairGeo,
    spikyHairGeo,
    sweptHairGeo,
    longHairGeo,
    alexHairMergedGeo,
    crownGeo,
    headbandGeo,
    hornsGeo,
    haloRaw,
    sleeveArmGeo,
    sleeveArmAtlasGeo,
    handArmGeo,
    handArmAtlasGeo,
    armbandGeo,
    blockGeo,
    hpBgGeo,
    hpFillGeo,
  );
  assets.materials.push(alexPonytailMat, hpBgMat);

  const built: SharedActorGeos = {
    shadowGeoPlayer,
    shadowGeoGolem,
    legGeo,
    legAtlasGeo,
    torsoGeo,
    trimGeo,
    chestGeo,
    capeGeo,
    headGeo,
    helmetGeo,
    scleraPairGeo,
    eyePairGeo,
    hairGeos: {
      classic: classicHairGeo,
      spiky: spikyHairGeo,
      swept: sweptHairGeo,
      long: longHairGeo,
    },
    alexHairMergedGeo,
    alexPonytailMat,
    accessoryGeos: {
      crown: crownGeo,
      headband: headbandGeo,
      horns: hornsGeo,
      halo: haloRaw,
    },
    sleeveArmGeo,
    sleeveArmAtlasGeo,
    handArmGeo,
    handArmAtlasGeo,
    armbandGeo,
    blockGeo,
    hpBgGeo,
    hpFillGeo,
    hpBgMat,
  };
  sharedActorGeosCache.set(assets, built);
  return built;
}

/**
 * 1.8-block tall Minecraft Player / Iron Golem rig (pivot bottom-center at y=0).
 * Forward direction is local -Z (matching Three.js Camera yaw = 0).
 */
export function createActorModelRig(
  teamColor: string,
  isPlayer: boolean,
  isGolem: boolean,
  assets: SharedAssets3D,
  options?: { needCustomOverlays?: boolean },
): ActorModelRig {
  const shared = getSharedActorGeos(assets);
  const needCustomOverlays = options?.needCustomOverlays ?? isPlayer;

  const group = new THREE.Group();
  const bodyGroup = new THREE.Group();
  group.add(bodyGroup);

  const scaleMult = isGolem ? 1.38 : 1.0;
  bodyGroup.scale.setScalar(scaleMult);

  const teamHex = getColorHexCached(teamColor);
  const tunicColor = isGolem ? 0xcbd5e1 : teamHex;
  const tunicMat = new THREE.MeshStandardMaterial({ color: tunicColor, roughness: 0.78 });
  const armorMat = new THREE.MeshStandardMaterial({
    color: ARMOR_TIER_HEX.leather,
    roughness: 0.32,
    metalness: 0.62,
  });
  const blockMat = new THREE.MeshStandardMaterial({
    color: teamHex,
    map: assets.mcTex.wool,
    roughness: 0.88,
  });
  const headMat = new THREE.MeshStandardMaterial({
    color: isGolem ? 0x94a3b8 : 0xfde68a,
    roughness: 0.7,
  });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });
  const armbandMat = new THREE.MeshStandardMaterial({
    color: teamHex,
    roughness: 0.7,
  });
  const hpFillMat = new THREE.MeshBasicMaterial({
    color: isPlayer ? 0x22c55e : teamHex,
  });
  assets.materials.push(tunicMat, armorMat, blockMat, headMat, pantsMat, armbandMat, hpFillMat);

  // Contact shadow disc
  const shadowDisc = new THREE.Mesh(
    isGolem ? shared.shadowGeoGolem : shared.shadowGeoPlayer,
    assets.shadowMaterial,
  );
  shadowDisc.position.y = 0.02;
  group.add(shadowDisc);

  // Legs (height 0.68)
  const leftLeg = new THREE.Mesh(shared.legGeo, pantsMat);
  leftLeg.position.set(-0.12, 0.34, 0);
  const rightLeg = new THREE.Mesh(shared.legGeo, pantsMat);
  rightLeg.position.set(0.12, 0.34, 0);
  bodyGroup.add(leftLeg, rightLeg);

  // Torso (height 0.66) + Optional Outfit Trim + Armor chestplate
  const torso = new THREE.Mesh(shared.torsoGeo, tunicMat);
  torso.position.set(0, 1.01, 0);
  torso.castShadow = true;
  const chestArmor = new THREE.Mesh(shared.chestGeo, armorMat);
  chestArmor.position.set(0, 1.02, 0);
  bodyGroup.add(torso, chestArmor);

  let torsoTrim: THREE.Mesh | null = null;
  let trimMat: THREE.MeshStandardMaterial | null = null;
  let capePivot: THREE.Group | null = null;
  let capeMat: THREE.MeshStandardMaterial | null = null;

  if (needCustomOverlays) {
    trimMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.55 });
    capeMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.75 });
    assets.materials.push(trimMat, capeMat);

    torsoTrim = new THREE.Mesh(shared.trimGeo, trimMat);
    torsoTrim.position.set(0, 1.02, 0);
    bodyGroup.add(torsoTrim);

    capePivot = new THREE.Group();
    capePivot.position.set(0, 1.32, 0.145);
    const capeMesh = new THREE.Mesh(shared.capeGeo, capeMat);
    capeMesh.position.set(0, -0.43, 0.025);
    capeMesh.castShadow = false;
    capePivot.add(capeMesh);
    capePivot.visible = false;
    bodyGroup.add(capePivot);
  }

  // Head Group (faces -Z)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.34, 0);
  bodyGroup.add(headGroup);

  const head = new THREE.Mesh(shared.headGeo, headMat);
  head.position.set(0, 0.23, 0);
  head.castShadow = true;
  const helmetCap = new THREE.Mesh(shared.helmetGeo, armorMat);
  helmetCap.position.set(0, 0.41, 0);
  headGroup.add(head, helmetCap);

  let eyeMat: THREE.MeshStandardMaterial | null = null;
  let hairMat: THREE.MeshStandardMaterial | null = null;
  const faceFeatureMeshes: THREE.Mesh[] = [];
  const hairGroups: Partial<Record<Exclude<AvatarHairStyleId, 'none'>, THREE.Object3D>> = {};
  const accessoryGroups: Partial<Record<Exclude<AvatarAccessoryId, 'none'>, THREE.Object3D>> = {};

  if (needCustomOverlays || isGolem) {
    eyeMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.45 });
    const scleraMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 });
    assets.materials.push(eyeMat, scleraMat);

    const scleraPair = new THREE.Mesh(shared.scleraPairGeo, scleraMat);
    const eyePair = new THREE.Mesh(shared.eyePairGeo, eyeMat);
    headGroup.add(scleraPair, eyePair);
    faceFeatureMeshes.push(scleraPair, eyePair);
  }

  if (needCustomOverlays) {
    hairMat = new THREE.MeshStandardMaterial({ color: 0x5c3317, roughness: 0.85 });
    const goldHatMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      roughness: 0.3,
      metalness: 0.65,
    });
    const bandMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.7 });
    const hornMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.5 });
    const haloMat = new THREE.MeshStandardMaterial({
      color: 0xfde047,
      emissive: 0xfacc15,
      emissiveIntensity: 0.8,
      roughness: 0.25,
    });
    assets.materials.push(hairMat, goldHatMat, bandMat, hornMat, haloMat);

    for (const style of ['classic', 'spiky', 'swept', 'long'] as const) {
      const m = new THREE.Mesh(shared.hairGeos[style], hairMat);
      m.visible = false;
      headGroup.add(m);
      hairGroups[style] = m;
    }

    const accMats: Record<Exclude<AvatarAccessoryId, 'none'>, THREE.Material> = {
      crown: goldHatMat,
      headband: bandMat,
      horns: hornMat,
      halo: haloMat,
    };
    for (const acc of ['crown', 'headband', 'horns', 'halo'] as const) {
      const m = new THREE.Mesh(shared.accessoryGeos[acc], accMats[acc]);
      m.visible = false;
      headGroup.add(m);
      accessoryGroups[acc] = m;
    }
  }

  // Alex 3D shoulder ponytail & bangs drape accent (merged single mesh, created for bots)
  let alexHairAccent: THREE.Mesh | null = null;
  if (!isPlayer && !isGolem) {
    alexHairAccent = new THREE.Mesh(shared.alexHairMergedGeo, shared.alexPonytailMat);
    alexHairAccent.visible = false;
    headGroup.add(alexHairAccent);
  }

  // Left arm (sleeve + skin hand + optional Bed Wars team armband)
  const leftArm = new THREE.Mesh(shared.sleeveArmGeo, tunicMat);
  leftArm.position.set(-0.36, 1.15, 0);
  const leftHand = new THREE.Mesh(shared.handArmGeo, headMat);
  leftHand.position.set(0, -0.31, 0);
  const teamArmband = new THREE.Mesh(shared.armbandGeo, armbandMat);
  teamArmband.position.set(0, -0.02, 0);
  teamArmband.visible = false;
  leftArm.add(leftHand, teamArmband);
  bodyGroup.add(leftArm);

  // Right arm pivot (sleeve + skin hand)
  const rightArm = new THREE.Group();
  rightArm.position.set(0.36, 1.24, 0);
  bodyGroup.add(rightArm);
  const rArmMesh = new THREE.Mesh(shared.sleeveArmGeo, tunicMat);
  rArmMesh.position.set(0, -0.11, -0.03);
  rArmMesh.rotation.x = 0.4;
  const rHandMesh = new THREE.Mesh(shared.handArmGeo, headMat);
  rHandMesh.position.set(0, -0.31, 0);
  rArmMesh.add(rHandMesh);
  rightArm.add(rArmMesh);

  // 3rd-person Held Minecraft Voxel Sword / Stick
  const weaponSword = new THREE.Mesh(assets.itemGeos.swords.wood, assets.voxelItemMat);
  weaponSword.position.set(0.02, -0.44, -0.22);
  weaponSword.rotation.set(-0.35, -Math.PI / 2, Math.PI / 4);
  weaponSword.scale.setScalar(1.22);
  rightArm.add(weaponSword);

  // 3rd-person Held Minecraft Voxel Bow + Arrow
  const weaponBow = new THREE.Group();
  weaponBow.position.set(0, -0.36, -0.26);
  weaponBow.rotation.set(0, -Math.PI / 2, 0);
  weaponBow.scale.setScalar(1.3);
  const bow3p = new THREE.Mesh(assets.itemGeos.bowFrame, assets.voxelItemMat);
  const arrow3p = new THREE.Mesh(assets.itemGeos.arrow, assets.voxelItemMat);
  arrow3p.rotation.z = Math.PI * 0.75;
  arrow3p.position.set(0.05, 0, 0);
  weaponBow.add(bow3p, arrow3p);
  weaponBow.visible = false;
  rightArm.add(weaponBow);

  // 3rd-person Held Minecraft Voxel Tools (Pickaxe / Axe / Shears)
  const weaponTool = new THREE.Mesh(assets.itemGeos.pickaxes.wood, assets.voxelItemMat);
  weaponTool.position.set(0.02, -0.44, -0.22);
  weaponTool.rotation.set(-0.35, -Math.PI / 2, Math.PI / 4);
  weaponTool.scale.setScalar(1.18);
  weaponTool.visible = false;
  rightArm.add(weaponTool);

  // 3rd-person Held Block / TNT / Sprite Item
  const weaponBlock = new THREE.Mesh(shared.blockGeo, blockMat);
  weaponBlock.position.set(0, -0.38, -0.24);
  weaponBlock.visible = false;
  rightArm.add(weaponBlock);

  const weaponTnt = new THREE.Mesh(assets.tntBlockGeo, assets.tntMaterial);
  weaponTnt.position.set(0, -0.38, -0.24);
  weaponTnt.scale.setScalar(0.32);
  weaponTnt.visible = false;
  rightArm.add(weaponTnt);

  const weaponItem = new THREE.Mesh(assets.itemGeos.goldenApple, assets.voxelItemMat);
  weaponItem.position.set(0, -0.38, -0.24);
  weaponItem.rotation.set(0, Math.PI / 4, 0);
  weaponItem.scale.setScalar(1.1);
  weaponItem.visible = false;
  rightArm.add(weaponItem);

  // Floating HP bar
  const hpBarBg = new THREE.Mesh(shared.hpBgGeo, shared.hpBgMat);
  hpBarBg.position.set(0, 2.02 * scaleMult, 0);
  const hpBarFill = new THREE.Mesh(shared.hpFillGeo, hpFillMat);
  hpBarFill.position.set(0, 0, 0.01);
  hpBarBg.add(hpBarFill);
  if (isPlayer) hpBarBg.visible = false;
  group.add(hpBarBg);

  return {
    group,
    bodyGroup,
    headGroup,
    headMesh: head,
    torsoMesh: torso,
    leftLeg,
    rightLeg,
    leftArm,
    leftHandMesh: leftHand,
    rightArm,
    rightArmMesh: rArmMesh,
    rightHandMesh: rHandMesh,
    weaponSword,
    weaponBow,
    weaponTool,
    weaponBlock,
    weaponTnt,
    weaponItem,
    chestArmor,
    helmetCap,
    torsoTrim,
    teamArmband,
    capePivot,
    alexHairAccent,
    faceFeatureMeshes,
    hairGroups,
    accessoryGroups,
    armorMat,
    blockMat,
    tunicMat,
    trimMat,
    armbandMat,
    pantsMat,
    headMat,
    eyeMat,
    hairMat,
    capeMat,
    flashMats: [tunicMat, headMat],
    shadowDisc,
    hpBarBg,
    hpBarFill,
    nameTagSprite: null,
  };
}

export function setRigNameTag(
  rig: ActorModelRig,
  displayName: string,
  colorHex: string,
  assets: SharedAssets3D,
): void {
  const cleanName = displayName.trim() || 'Player';
  const sig = `${cleanName}|${colorHex}`;
  if (rig.group.userData.nameTagSig === sig && rig.nameTagSprite) return;
  rig.group.userData.nameTagSig = sig;
  if (rig.nameTagSprite) {
    rig.nameTagSprite.parent?.remove(rig.nameTagSprite);
  }
  const sprite = createTextSprite(cleanName, colorHex, assets);
  sprite.scale.set(1.38, 0.32, 1);
  sprite.position.set(0, 2.26, 0);
  rig.group.add(sprite);
  rig.nameTagSprite = sprite;
}

export function applyMinecraftBotSkin(
  rig: ActorModelRig,
  variant: MinecraftBotSkinId,
  teamColor: string,
  displayName: string,
  assets: SharedAssets3D,
): void {
  const isAlex = variant === 'alex';
  const tex = assets.mcTex;

  const mkMat = (map: THREE.Texture) => {
    const m = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map,
      roughness: 0.82,
    });
    assets.materials.push(m);
    return m;
  };

  // Single UV-atlased material each for head and torso (1 draw call per mesh instead of 6!)
  const headMat = mkMat(isAlex ? assets.alexHeadAtlasTex : assets.steveHeadAtlasTex);
  const torsoMat = mkMat(isAlex ? assets.alexTorsoAtlasTex : assets.steveTorsoAtlasTex);
  const sleeveMat = mkMat(isAlex ? tex.alexSleeve : tex.steveSleeve);
  const skinMat = mkMat(isAlex ? tex.alexSkin : tex.steveSkin);
  const pantsMat = mkMat(isAlex ? tex.alexPants : tex.stevePants);

  rig.headMesh.geometry = assets.botHeadAtlasGeo;
  rig.torsoMesh.geometry = assets.botTorsoAtlasGeo;
  rig.headMesh.material = headMat;
  rig.torsoMesh.material = torsoMat;
  rig.leftArm.material = sleeveMat;
  rig.rightArmMesh.material = sleeveMat;
  rig.leftHandMesh.material = skinMat;
  rig.rightHandMesh.material = skinMat;
  rig.leftLeg.material = pantsMat;
  rig.rightLeg.material = pantsMat;

  rig.flashMats = [headMat, torsoMat, sleeveMat, skinMat, pantsMat];

  // Hide custom-avatar overlays if present
  for (const m of rig.faceFeatureMeshes) m.visible = false;
  for (const g of Object.values(rig.hairGroups)) {
    if (g) g.visible = false;
  }
  for (const g of Object.values(rig.accessoryGroups)) {
    if (g) g.visible = false;
  }
  if (rig.torsoTrim) rig.torsoTrim.visible = false;
  if (rig.capePivot) rig.capePivot.visible = false;

  // Alex has Minecraft's 3px slim arms + 3D ginger ponytail; Steve has classic 4px arms
  if (isAlex) {
    rig.leftArm.scale.x = 0.78;
    rig.leftArm.position.x = -0.335;
    rig.rightArmMesh.scale.x = 0.78;
    rig.rightArm.position.x = 0.335;
    if (rig.alexHairAccent) rig.alexHairAccent.visible = true;
  } else {
    rig.leftArm.scale.x = 1.0;
    rig.leftArm.position.x = -0.36;
    rig.rightArmMesh.scale.x = 1.0;
    rig.rightArm.position.x = 0.36;
    if (rig.alexHairAccent) rig.alexHairAccent.visible = false;
  }

  // Team-colored armband + floating nameplate above HP bar for instant Bed Wars team clarity
  rig.armbandMat.color.setHex(getColorHexCached(teamColor));
  rig.teamArmband.visible = true;

  setRigNameTag(rig, displayName.toUpperCase(), teamColor, assets);
  rig.lastEquip = undefined;
}

interface CachedMcSkinMaterials {
  head: THREE.MeshStandardMaterial;
  torso: THREE.MeshStandardMaterial;
  leftArmUpper: THREE.MeshStandardMaterial;
  leftArmLower: THREE.MeshStandardMaterial;
  rightArmUpper: THREE.MeshStandardMaterial;
  rightArmLower: THREE.MeshStandardMaterial;
  leftLeg: THREE.MeshStandardMaterial;
  rightLeg: THREE.MeshStandardMaterial;
  fpUpperTex: THREE.CanvasTexture;
  fpLowerTex: THREE.CanvasTexture;
  allMats: THREE.MeshStandardMaterial[];
}

const decodedSkinImages = new Map<string, HTMLImageElement>();
const cachedSkinSetsByAssets = new WeakMap<SharedAssets3D, Map<string, CachedMcSkinMaterials>>();

function loadSkinImage(dataUrl: string, onReady: (img: HTMLImageElement) => void): void {
  const existing = decodedSkinImages.get(dataUrl);
  if (existing && existing.complete && existing.naturalWidth > 0) {
    onReady(existing);
    return;
  }
  const img = new Image();
  img.onload = () => {
    decodedSkinImages.set(dataUrl, img);
    onReady(img);
  };
  img.src = dataUrl;
}

function getOrBuildMcSkinMaterials(
  skin: MinecraftSkinData,
  assets: SharedAssets3D,
  onReady: (mats: CachedMcSkinMaterials) => void,
): void {
  const key = `${skin.dataUrl}|${skin.model}`;
  let map = cachedSkinSetsByAssets.get(assets);
  if (!map) {
    map = new Map();
    cachedSkinSetsByAssets.set(assets, map);
  }
  const cached = map.get(key);
  if (cached) {
    onReady(cached);
    return;
  }

  loadSkinImage(skin.dataUrl, (img) => {
    const again = map!.get(key);
    if (again) {
      onReady(again);
      return;
    }

    const layout = getMinecraftSkinUvLayout(skin.model);
    const allMats: THREE.MeshStandardMaterial[] = [];

    const mkFaceTex = (slice: SkinSliceRect): THREE.CanvasTexture => {
      const c = sliceToFaceCanvas(img, slice);
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.magFilter = THREE.NearestFilter;
      tex.minFilter = THREE.NearestFilter;
      tex.generateMipmaps = false;
      assets.textures.push(tex);
      return tex;
    };

    const mkSegmentAtlasMat = (
      slices: [SkinSliceRect, SkinSliceRect, SkinSliceRect, SkinSliceRect, SkinSliceRect, SkinSliceRect],
    ): THREE.MeshStandardMaterial => {
      const faceCanvases = slices.map((s) => sliceToFaceCanvas(img, s)) as [
        HTMLCanvasElement,
        HTMLCanvasElement,
        HTMLCanvasElement,
        HTMLCanvasElement,
        HTMLCanvasElement,
        HTMLCanvasElement,
      ];
      const atlasTex = createBoxAtlasTexture(faceCanvases, assets.textures);
      const mat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: atlasTex,
        roughness: 0.82,
      });
      assets.materials.push(mat);
      allMats.push(mat);
      return mat;
    };

    const head = mkSegmentAtlasMat(layout.head);
    const torso = mkSegmentAtlasMat(layout.torso);
    const leftArmUpper = mkSegmentAtlasMat(layout.leftArmUpper);
    const leftArmLower = mkSegmentAtlasMat(layout.leftArmLower);
    const rightArmUpper = mkSegmentAtlasMat(layout.rightArmUpper);
    const rightArmLower = mkSegmentAtlasMat(layout.rightArmLower);
    const leftLeg = mkSegmentAtlasMat(layout.leftLeg);
    const rightLeg = mkSegmentAtlasMat(layout.rightLeg);

    const fpUpperTex = mkFaceTex(layout.rightArmUpper[5]);
    const fpLowerTex = mkFaceTex(layout.rightArmLower[5]);

    const built: CachedMcSkinMaterials = {
      head,
      torso,
      leftArmUpper,
      leftArmLower,
      rightArmUpper,
      rightArmLower,
      leftLeg,
      rightLeg,
      fpUpperTex,
      fpLowerTex,
      allMats,
    };
    map!.set(key, built);
    onReady(built);
  });
}

export function applyAvatarToActorRig(
  rig: ActorModelRig,
  avatar: AvatarConfig,
  teamColor: string,
  assets?: SharedAssets3D,
  onSkinLoaded?: () => void,
): void {
  const shared = assets ? getSharedActorGeos(assets) : null;
  if (rig.capePivot && rig.capeMat) {
    const capeHex = getCapeHex(avatar.cape, teamColor);
    if (capeHex) {
      rig.capePivot.visible = true;
      rig.capeMat.color.setHex(getColorHexCached(capeHex));
    } else {
      rig.capePivot.visible = false;
    }
  }

  const skin = avatar.minecraftSkin;
  if (skin && assets && shared) {
    const skinKey = `${skin.dataUrl}|${skin.model}`;
    rig.group.userData.appliedSkinKey = skinKey;

    for (const m of rig.faceFeatureMeshes) m.visible = false;
    for (const g of Object.values(rig.hairGroups)) {
      if (g) g.visible = false;
    }
    for (const g of Object.values(rig.accessoryGroups)) {
      if (g) g.visible = false;
    }
    if (rig.torsoTrim) rig.torsoTrim.visible = false;
    if (rig.alexHairAccent) rig.alexHairAccent.visible = false;
    rig.teamArmband.visible = false;

    if (skin.model === 'slim') {
      rig.leftArm.scale.x = 0.78;
      rig.leftArm.position.x = -0.335;
      rig.rightArmMesh.scale.x = 0.78;
      rig.rightArm.position.x = 0.335;
    } else {
      rig.leftArm.scale.x = 1.0;
      rig.leftArm.position.x = -0.36;
      rig.rightArmMesh.scale.x = 1.0;
      rig.rightArm.position.x = 0.36;
    }

    getOrBuildMcSkinMaterials(skin, assets, (mats) => {
      if (rig.group.userData.appliedSkinKey !== skinKey) return;
      rig.headMesh.geometry = assets.botHeadAtlasGeo;
      rig.torsoMesh.geometry = assets.botTorsoAtlasGeo;
      rig.leftArm.geometry = shared.sleeveArmAtlasGeo;
      rig.rightArmMesh.geometry = shared.sleeveArmAtlasGeo;
      rig.leftHandMesh.geometry = shared.handArmAtlasGeo;
      rig.rightHandMesh.geometry = shared.handArmAtlasGeo;
      rig.leftLeg.geometry = shared.legAtlasGeo;
      rig.rightLeg.geometry = shared.legAtlasGeo;

      rig.headMesh.material = mats.head;
      rig.torsoMesh.material = mats.torso;
      rig.leftArm.material = mats.leftArmUpper;
      rig.leftHandMesh.material = mats.leftArmLower;
      rig.rightArmMesh.material = mats.rightArmUpper;
      rig.rightHandMesh.material = mats.rightArmLower;
      rig.leftLeg.material = mats.leftLeg;
      rig.rightLeg.material = mats.rightLeg;
      rig.flashMats = mats.allMats;
      rig.lastEquip = undefined;
      onSkinLoaded?.();
    });
    return;
  }

  rig.group.userData.appliedSkinKey = '';
  if (shared) {
    rig.headMesh.geometry = shared.headGeo;
    rig.torsoMesh.geometry = shared.torsoGeo;
    rig.leftArm.geometry = shared.sleeveArmGeo;
    rig.rightArmMesh.geometry = shared.sleeveArmGeo;
    rig.leftHandMesh.geometry = shared.handArmGeo;
    rig.rightHandMesh.geometry = shared.handArmGeo;
    rig.leftLeg.geometry = shared.legGeo;
    rig.rightLeg.geometry = shared.legGeo;
  }
  rig.headMesh.material = rig.headMat;
  rig.torsoMesh.material = rig.tunicMat;
  rig.leftArm.material = rig.tunicMat;
  rig.rightArmMesh.material = rig.tunicMat;
  rig.leftHandMesh.material = rig.headMat;
  rig.rightHandMesh.material = rig.headMat;
  rig.leftLeg.material = rig.pantsMat;
  rig.rightLeg.material = rig.pantsMat;
  rig.flashMats = [rig.tunicMat, rig.headMat];

  rig.leftArm.scale.x = 1.0;
  rig.leftArm.position.x = -0.36;
  rig.rightArmMesh.scale.x = 1.0;
  rig.rightArm.position.x = 0.36;
  if (rig.alexHairAccent) rig.alexHairAccent.visible = false;
  rig.teamArmband.visible = false;
  if (rig.torsoTrim) rig.torsoTrim.visible = true;
  for (const m of rig.faceFeatureMeshes) m.visible = true;

  rig.headMat.color.setHex(getColorHexCached(avatar.skinTone));
  if (rig.eyeMat) rig.eyeMat.color.setHex(getColorHexCached(avatar.eyeColor));
  rig.tunicMat.color.setHex(getColorHexCached(avatar.primaryColor));
  rig.pantsMat.color.setHex(getColorHexCached(avatar.pantsColor));
  if (rig.hairMat) rig.hairMat.color.setHex(getColorHexCached(avatar.hairColor));

  // Outfit trim color/emissive
  if (rig.torsoTrim && rig.trimMat) {
    if (avatar.outfit === 'cyber') {
      rig.trimMat.color.setHex(0x38bdf8);
      rig.trimMat.emissive.setHex(0x0284c7);
      rig.trimMat.emissiveIntensity = 0.7;
      rig.torsoTrim.scale.set(0.75, 0.75, 1);
    } else if (avatar.outfit === 'knight') {
      rig.trimMat.color.setHex(0xcbd5e1);
      rig.trimMat.emissive.setHex(0x000000);
      rig.trimMat.emissiveIntensity = 0;
      rig.torsoTrim.scale.set(1.1, 0.85, 1);
    } else if (avatar.outfit === 'hoodie') {
      rig.trimMat.color.setHex(0xf8fafc);
      rig.trimMat.emissive.setHex(0x000000);
      rig.trimMat.emissiveIntensity = 0;
      rig.torsoTrim.scale.set(0.85, 0.45, 1);
    } else {
      rig.trimMat.color.setHex(0xfacc15);
      rig.trimMat.emissive.setHex(0x000000);
      rig.trimMat.emissiveIntensity = 0;
      rig.torsoTrim.scale.set(0.45, 0.45, 1);
    }
  }

  for (const [key, g] of Object.entries(rig.hairGroups)) {
    if (g) g.visible = avatar.hairStyle === key;
  }
  for (const [key, g] of Object.entries(rig.accessoryGroups)) {
    if (g) g.visible = avatar.accessory === key;
  }
  rig.lastEquip = undefined;
}

export function syncActorEquipmentVisuals(
  rig: ActorModelRig,
  armorTier: ArmorTier,
  swordTier: SwordTier,
  pickTier: ToolTier,
  axeTier: ToolTier,
  heldKind: ItemSlotKind | undefined,
  isFlashing: boolean,
  isInvis: boolean,
  teamColor: string,
  isGolem: boolean,
  assets: SharedAssets3D,
  hasSharpness = false,
): void {
  const c = rig.lastEquip;
  if (
    c &&
    c.isInvis === isInvis &&
    c.isFlashing === isFlashing &&
    c.armorTier === armorTier &&
    c.swordTier === swordTier &&
    c.pickTier === pickTier &&
    c.axeTier === axeTier &&
    c.heldKind === heldKind &&
    c.hasSharpness === hasSharpness &&
    c.isGolem === isGolem &&
    c.teamColor === teamColor
  ) {
    return;
  }

  if (!c) {
    rig.lastEquip = {
      isInvis,
      isFlashing,
      armorTier,
      swordTier,
      pickTier,
      axeTier,
      heldKind,
      hasSharpness,
      isGolem,
      teamColor,
    };
  } else {
    c.isInvis = isInvis;
    c.isFlashing = isFlashing;
    c.armorTier = armorTier;
    c.swordTier = swordTier;
    c.pickTier = pickTier;
    c.axeTier = axeTier;
    c.heldKind = heldKind;
    c.hasSharpness = hasSharpness;
    c.isGolem = isGolem;
    c.teamColor = teamColor;
  }

  if (isInvis) {
    rig.bodyGroup.visible = false;
    rig.hpBarBg.visible = false;
    return;
  }
  rig.bodyGroup.visible = true;

  if (isFlashing) {
    for (const m of rig.flashMats) {
      m.emissive.setHex(0xffffff);
      m.emissiveIntensity = 0.85;
    }
  } else {
    for (const m of rig.flashMats) {
      m.emissive.setHex(0x000000);
      m.emissiveIntensity = 0;
    }
  }

  const teamHex = getColorHexCached(teamColor);
  const armorHex = armorTier === 'leather' ? teamHex : ARMOR_TIER_HEX[armorTier];
  rig.armorMat.color.setHex(armorHex);
  rig.chestArmor.visible = armorTier !== 'leather' || isGolem;
  rig.helmetCap.visible = armorTier !== 'leather' || isGolem;

  const cat = classifyHeldItem(heldKind);
  rig.weaponSword.visible = false;
  rig.weaponBow.visible = false;
  rig.weaponTool.visible = false;
  rig.weaponBlock.visible = false;
  rig.weaponTnt.visible = false;
  rig.weaponItem.visible = false;

  if (cat === 'bow') {
    rig.weaponBow.visible = true;
  } else if (cat === 'pickaxe' || cat === 'axe' || cat === 'shears') {
    rig.weaponTool.visible = true;
    if (cat === 'shears') {
      rig.weaponTool.geometry = assets.itemGeos.shears;
      rig.weaponTool.material = assets.voxelItemMetalMat;
    } else if (cat === 'pickaxe') {
      const t = pickTier === 'none' ? 'wood' : pickTier;
      rig.weaponTool.geometry = assets.itemGeos.pickaxes[t];
      rig.weaponTool.material =
        t === 'iron' || t === 'diamond' ? assets.voxelItemMetalMat : assets.voxelItemMat;
    } else {
      const t = axeTier === 'none' ? 'wood' : axeTier;
      rig.weaponTool.geometry = assets.itemGeos.axes[t];
      rig.weaponTool.material =
        t === 'iron' || t === 'diamond' ? assets.voxelItemMetalMat : assets.voxelItemMat;
    }
  } else if (cat === 'tnt' || cat === 'popup_tower') {
    rig.weaponTnt.visible = true;
  } else if (cat === 'block') {
    rig.weaponBlock.visible = true;
    const isWool = heldKind === 'block_wool';
    rig.blockMat.color.setHex(
      isWool ? teamHex : heldKind === 'block_clay' ? 0xfca5a5 : 0xffffff,
    );
    rig.blockMat.map =
      heldKind === 'block_wood'
        ? assets.mcTex.wood
        : heldKind === 'block_endstone'
          ? assets.mcTex.endstone
          : heldKind === 'block_glass'
            ? assets.mcTex.glass
            : heldKind === 'block_obsidian'
              ? assets.mcTex.obsidian
              : heldKind === 'block_clay'
                ? assets.mcTex.clay
                : assets.mcTex.wool;
  } else if (
    cat === 'fireball' ||
    cat === 'golden_apple' ||
    cat === 'potion' ||
    cat === 'magic_milk' ||
    cat === 'ender_pearl' ||
    cat === 'bridge_egg' ||
    cat === 'golem_egg' ||
    cat === 'ladder' ||
    cat === 'arrow' ||
    cat === 'ore_ingot' ||
    cat === 'ore_gem'
  ) {
    rig.weaponItem.visible = true;
    rig.weaponItem.geometry =
      cat === 'ore_ingot'
        ? heldKind === 'ore_gold'
          ? assets.itemGeos.goldIngot
          : assets.itemGeos.ironIngot
        : cat === 'ore_gem'
          ? heldKind === 'ore_emerald'
            ? assets.itemGeos.emeraldGem
            : assets.itemGeos.diamondGem
          : cat === 'fireball'
            ? assets.itemGeos.fireball
            : cat === 'golden_apple'
              ? assets.itemGeos.goldenApple
              : cat === 'potion'
                ? heldKind === 'potion_jump'
                  ? assets.itemGeos.potionJump
                  : heldKind === 'potion_invis'
                    ? assets.itemGeos.potionInvis
                    : assets.itemGeos.potionSpeed
                : cat === 'magic_milk'
                  ? assets.itemGeos.magicMilk
                  : cat === 'ender_pearl'
                    ? assets.itemGeos.enderPearl
                    : cat === 'bridge_egg'
                      ? assets.itemGeos.bridgeEgg
                      : cat === 'golem_egg'
                        ? assets.itemGeos.golemEgg
                        : cat === 'ladder'
                          ? assets.itemGeos.ladder
                          : assets.itemGeos.arrow;
    rig.weaponItem.material =
      cat === 'fireball' || cat === 'potion' || cat === 'ender_pearl'
        ? assets.voxelItemGlowMat
        : cat === 'ore_gem'
          ? assets.voxelItemGemMat
          : cat === 'ore_ingot'
            ? assets.voxelItemMetalMat
            : assets.voxelItemMat;
  } else {
    // Sword or Knockback Stick (or default empty/sword silhouette)
    rig.weaponSword.visible = true;
    if (cat === 'knockback_stick') {
      rig.weaponSword.geometry = assets.itemGeos.stick;
      rig.weaponSword.material = assets.voxelItemEnchantedMat;
    } else {
      rig.weaponSword.geometry = assets.itemGeos.swords[swordTier];
      rig.weaponSword.material = hasSharpness
        ? assets.voxelItemEnchantedMat
        : swordTier === 'iron' || swordTier === 'diamond'
          ? assets.voxelItemMetalMat
          : assets.voxelItemMat;
    }
  }
}

/**
 * First-Person Camera-Mounted Right Hand & Held Minecraft Voxel Item Viewmodel!
 */
export interface FirstPersonViewModel {
  root: THREE.Group;
  swingPivot: THREE.Group;
  itemPivot: THREE.Group;
  armMesh: THREE.Mesh;
  skinMat: THREE.MeshStandardMaterial;
  sleeveMat: THREE.MeshStandardMaterial;
  swordGroup: THREE.Group;
  swordMesh: THREE.Mesh;
  toolGroup: THREE.Group;
  toolMesh: THREE.Mesh;
  bowGroup: THREE.Group;
  bowFrameMesh: THREE.Mesh;
  bowArrowMesh: THREE.Mesh;
  bowStringLine: THREE.Line;
  blockMesh: THREE.Mesh;
  tntMesh: THREE.Mesh;
  spriteItemMesh: THREE.Mesh;
  blockMat: THREE.MeshStandardMaterial;
  lastBowPull: number;
}

export function createFirstPersonViewModel(assets: SharedAssets3D): FirstPersonViewModel {
  const root = new THREE.Group();
  root.position.set(0.45, -0.37, -0.62);

  const swingPivot = new THREE.Group();
  root.add(swingPivot);

  const itemPivot = new THREE.Group();
  swingPivot.add(itemPivot);

  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xf3c69f,
    roughness: 0.78,
  });
  const sleeveMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.85 });
  const blockMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    map: assets.mcTex.wool,
    roughness: 0.88,
  });
  const stringMat = new THREE.LineBasicMaterial({ color: 0xe2e8f0 });
  assets.materials.push(skinMat, sleeveMat, blockMat, stringMat);

  // Classic Minecraft blocky first-person arm + sleeve cuff
  const armGeo = new THREE.BoxGeometry(0.15, 0.38, 0.15);
  const sleeveGeo = new THREE.BoxGeometry(0.165, 0.2, 0.165);
  assets.geometries.push(armGeo, sleeveGeo);
  const armMesh = new THREE.Mesh(armGeo, skinMat);
  armMesh.position.set(0.05, -0.15, 0.08);
  armMesh.rotation.set(0.95, -0.25, 0.18);
  const sleeve = new THREE.Mesh(sleeveGeo, sleeveMat);
  sleeve.position.set(0, -0.1, 0);
  armMesh.add(sleeve);
  swingPivot.add(armMesh);

  // 1. Minecraft 16x16 Voxel Sword / Knockback Stick (rotated upright + 3/4 view angle)
  const swordGroup = new THREE.Group();
  swordGroup.position.set(-0.01, -0.02, -0.05);
  swordGroup.rotation.set(-0.46, -0.92, 0.18);
  swordGroup.scale.setScalar(0.84);
  const swordMesh = new THREE.Mesh(assets.itemGeos.swords.stone, assets.voxelItemMat);
  swordMesh.rotation.z = Math.PI / 4;
  swordGroup.add(swordMesh);
  itemPivot.add(swordGroup);

  // 2. Minecraft 16x16 Voxel Tools (Pickaxe / Axe / Shears)
  const toolGroup = new THREE.Group();
  toolGroup.position.set(-0.01, -0.02, -0.05);
  toolGroup.rotation.set(-0.38, -0.96, 0.15);
  toolGroup.scale.setScalar(0.84);
  const toolMesh = new THREE.Mesh(assets.itemGeos.pickaxes.wood, assets.voxelItemMat);
  toolMesh.rotation.z = Math.PI / 4;
  toolGroup.add(toolMesh);
  toolGroup.visible = false;
  itemPivot.add(toolGroup);

  // 3. Minecraft Voxel Bow + Animated Bowstring + Nocked Arrow
  const bowGroup = new THREE.Group();
  bowGroup.position.set(-0.05, 0.06, -0.08);
  bowGroup.rotation.set(0.05, -Math.PI / 2 + 0.14, 0.06);
  const bowFrameMesh = new THREE.Mesh(assets.itemGeos.bowFrame, assets.voxelItemMat);
  const bowArrowMesh = new THREE.Mesh(assets.itemGeos.arrow, assets.voxelItemMat);
  bowArrowMesh.rotation.z = Math.PI * 0.75;
  bowArrowMesh.position.set(0.04, 0, 0.01);

  const bowStringGeo = new THREE.BufferGeometry();
  const bowStringVerts = new Float32Array([
    0.2, 0.22, 0,
    0.2, 0, 0,
    0.2, -0.22, 0,
  ]);
  bowStringGeo.setAttribute('position', new THREE.BufferAttribute(bowStringVerts, 3));
  assets.geometries.push(bowStringGeo);
  const bowStringLine = new THREE.Line(bowStringGeo, stringMat);
  bowGroup.add(bowFrameMesh, bowStringLine, bowArrowMesh);
  bowGroup.visible = false;
  itemPivot.add(bowGroup);

  // 4. Held Block Cube & TNT Cube (single-material UV-atlased TNT)
  const blockGeo = new THREE.BoxGeometry(0.28, 0.28, 0.28);
  assets.geometries.push(blockGeo);
  const blockMesh = new THREE.Mesh(blockGeo, blockMat);
  blockMesh.position.set(-0.03, 0.02, -0.06);
  blockMesh.rotation.set(0.22, 0.72, 0.12);
  blockMesh.visible = false;
  itemPivot.add(blockMesh);

  const tntMesh = new THREE.Mesh(assets.tntBlockGeo, assets.tntMaterial);
  tntMesh.position.set(-0.03, 0.02, -0.06);
  tntMesh.rotation.set(0.22, 0.72, 0.12);
  tntMesh.scale.setScalar(0.28);
  tntMesh.visible = false;
  itemPivot.add(tntMesh);

  // 5. Held 16x16 Voxel Consumables & Throwables
  const spriteItemMesh = new THREE.Mesh(assets.itemGeos.goldenApple, assets.voxelItemMat);
  spriteItemMesh.position.set(-0.03, 0.04, -0.06);
  spriteItemMesh.rotation.set(0.08, -0.58, 0.06);
  spriteItemMesh.visible = false;
  itemPivot.add(spriteItemMesh);

  return {
    root,
    swingPivot,
    itemPivot,
    armMesh,
    skinMat,
    sleeveMat,
    swordGroup,
    swordMesh,
    toolGroup,
    toolMesh,
    bowGroup,
    bowFrameMesh,
    bowArrowMesh,
    bowStringLine,
    blockMesh,
    tntMesh,
    spriteItemMesh,
    blockMat,
    lastBowPull: -1,
  };
}

export function applyAvatarToViewModel(
  vm: FirstPersonViewModel,
  avatar: AvatarConfig,
  assets?: SharedAssets3D,
  onSkinLoaded?: () => void,
): void {
  const skin = avatar.minecraftSkin;
  if (skin && assets) {
    const skinKey = `${skin.dataUrl}|${skin.model}`;
    vm.root.userData.appliedSkinKey = skinKey;
    const armScale = skin.model === 'slim' ? 0.78 : 1.0;
    vm.armMesh.scale.set(armScale, 1, armScale);
    getOrBuildMcSkinMaterials(skin, assets, (mats) => {
      if (vm.root.userData.appliedSkinKey !== skinKey) return;
      vm.skinMat.color.setHex(0xffffff);
      vm.skinMat.map = mats.fpLowerTex;
      vm.skinMat.needsUpdate = true;
      vm.sleeveMat.color.setHex(0xffffff);
      vm.sleeveMat.map = mats.fpUpperTex;
      vm.sleeveMat.needsUpdate = true;
      onSkinLoaded?.();
    });
    return;
  }

  vm.root.userData.appliedSkinKey = '';
  vm.armMesh.scale.set(1, 1, 1);
  vm.skinMat.map = null;
  vm.skinMat.color.setHex(getColorHexCached(avatar.skinTone));
  vm.skinMat.needsUpdate = true;
  vm.sleeveMat.map = null;
  vm.sleeveMat.color.setHex(getColorHexCached(avatar.primaryColor));
  vm.sleeveMat.needsUpdate = true;
}

export function createCloudCluster(assets: SharedAssets3D): THREE.Group {
  const group = new THREE.Group();
  const mesh = new THREE.Mesh(assets.cloudGeo, assets.cloudMat);
  group.add(mesh);
  return group;
}

export function createSkyDome(assets: SharedAssets3D): THREE.Mesh {
  const geo = new THREE.SphereGeometry(180, 28, 18);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x285bb5) },
      midColor: { value: new THREE.Color(0x63a4ff) },
      bottomColor: { value: new THREE.Color(0x9bd1ff) },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      varying vec3 vWorldPos;
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 bottomColor;
      void main() {
        vec3 dir = normalize(vWorldPos);
        float h = dir.y;
        vec3 col = mix(midColor, topColor, smoothstep(0.0, 0.65, max(0.0, h)));
        col = mix(col, bottomColor, smoothstep(0.0, -0.45, min(0.0, h)));
        float horizonGlow = pow(1.0 - min(1.0, abs(h)), 5.0);
        col = mix(col, bottomColor * 1.08 + vec3(0.06, 0.05, 0.03), horizonGlow * 0.28);
        vec3 sunDir = normalize(vec3(0.45, 0.56, 0.42));
        float sunAmt = max(dot(dir, sunDir), 0.0);
        col += vec3(1.0, 0.94, 0.78) * pow(sunAmt, 14.0) * 0.22;
        col += vec3(1.0, 0.98, 0.9) * smoothstep(0.992, 0.9985, sunAmt) * 0.65;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  assets.geometries.push(geo);
  assets.materials.push(mat);
  return new THREE.Mesh(geo, mat);
}

/**
 * Architectural Great Hall accents placed outside walkable courtyard paths:
 * heraldic wall shields/banners along east/west colonnade, forged iron corner braziers,
 * and chandelier crystal pendants overhead.
 */
export function createCastleHallDecorGroup(assets: SharedAssets3D): THREE.Group {
  const group = new THREE.Group();

  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    bumpMap: assets.mcTex.metalBump,
    bumpScale: 0.05,
    roughness: 0.42,
    metalness: 0.65,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    bumpMap: assets.mcTex.metalBump,
    bumpScale: 0.04,
    roughness: 0.26,
    metalness: 0.62,
  });
  const bannerMat = new THREE.MeshStandardMaterial({
    color: 0xb91c1c,
    map: assets.mcTex.bedBlanket,
    bumpMap: assets.mcTex.fabricBump,
    bumpScale: 0.04,
    roughness: 0.82,
  });
  const emberMat = new THREE.MeshStandardMaterial({
    color: 0xfb923c,
    emissive: 0xf97316,
    emissiveIntensity: 1.15,
    roughness: 0.35,
    flatShading: true,
  });
  const crystalMat = new THREE.MeshStandardMaterial({
    color: 0x34d399,
    emissive: 0x10b981,
    emissiveIntensity: 0.78,
    roughness: 0.16,
    metalness: 0.35,
    flatShading: true,
  });
  assets.materials.push(ironMat, goldMat, bannerMat, emberMat, crystalMat);

  const standGeo = new THREE.BoxGeometry(0.58, 0.24, 0.58);
  const legGeo = new THREE.BoxGeometry(0.42, 0.52, 0.42);
  const bowlGeo = new THREE.BoxGeometry(0.66, 0.18, 0.66);
  const flameGeo = new THREE.OctahedronGeometry(0.24, 0);
  const rodGeo = new THREE.BoxGeometry(0.12, 0.12, 1.35);
  const clothGeo = new THREE.BoxGeometry(0.08, 2.25, 1.05);
  const shieldGeo = new THREE.BoxGeometry(0.12, 0.68, 0.56);
  const dropGeo = new THREE.OctahedronGeometry(0.28, 0);
  assets.geometries.push(standGeo, legGeo, bowlGeo, flameGeo, rodGeo, clothGeo, shieldGeo, dropGeo);

  // 4 Sculpted Forged Iron Braziers in outer corners clear of paths & spawns
  const brazierCoords: Array<[number, number]> = [
    [8.5, 9.5],
    [26.5, 9.5],
    [8.5, 25.5],
    [26.5, 25.5],
  ];
  for (const [bx, bz] of brazierCoords) {
    const b = new THREE.Group();
    b.position.set(bx, 6, bz);
    const s = new THREE.Mesh(standGeo, ironMat);
    s.position.y = 0.12;
    const l = new THREE.Mesh(legGeo, ironMat);
    l.position.y = 0.5;
    const bowl = new THREE.Mesh(bowlGeo, ironMat);
    bowl.position.y = 0.85;
    const flame = new THREE.Mesh(flameGeo, emberMat);
    flame.position.y = 1.06;
    flame.scale.set(0.85, 1.3, 0.85);
    b.add(s, l, bowl, flame);
    group.add(b);
  }

  // 4 Royal Heraldic Banners + Gold Shields flanking the Great Hall colonnade
  const bannerPlacements: Array<[number, number, number]> = [
    [4.48, 12.5, 1],
    [4.48, 22.5, 1],
    [30.52, 12.5, -1],
    [30.52, 22.5, -1],
  ];
  for (const [wx, wz, dirX] of bannerPlacements) {
    const wg = new THREE.Group();
    wg.position.set(wx, 10.6, wz);
    const rod = new THREE.Mesh(rodGeo, goldMat);
    rod.position.set(dirX * 0.08, 1.18, 0);
    const cloth = new THREE.Mesh(clothGeo, bannerMat);
    cloth.position.set(dirX * 0.06, 0, 0);
    const shield = new THREE.Mesh(shieldGeo, goldMat);
    shield.position.set(dirX * 0.12, 0.28, 0);
    wg.add(rod, cloth, shield);
    group.add(wg);
  }

  // Overhead Emerald Skyforge Drops suspended from each Great Hall Chandelier
  for (const cz of [12.5, 18.5, 24.5]) {
    const gem = new THREE.Mesh(dropGeo, crystalMat);
    gem.position.set(17.5, 11.45, cz);
    gem.scale.set(0.82, 1.45, 0.82);
    group.add(gem);
  }

  return group;
}

/**
 * Biome-specific architectural corner monument placed at outer island corners.
 */
export function createBiomeCornerPillarModel(
  themeId: MapThemeId,
  accentHex: number,
  assets: SharedAssets3D,
): THREE.Group {
  const group = new THREE.Group();
  const accentMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 0.65,
    roughness: 0.2,
    metalness: 0.35,
    flatShading: true,
  });
  const baseMat =
    themeId === 'sakura_dojo'
      ? assets.blockMats.red_sandstone
      : themeId === 'frostspire'
        ? assets.blockMats.ice_bricks
        : themeId === 'sunstone'
          ? assets.blockMats.sandstone
          : themeId === 'void_citadel'
            ? assets.blockMats.purpur_block
            : themeId === 'obsidian_caldera'
              ? assets.blockMats.nether_bricks
              : themeId === 'emerald_jungle'
                ? assets.blockMats.stone_bricks
                : themeId === 'cyber_grid'
                  ? assets.blockMats.quartz
                  : assets.blockMats.stone_bricks;
  const shaftMat =
    themeId === 'sakura_dojo' || themeId === 'skyforge'
      ? assets.woodMat
      : themeId === 'frostspire'
        ? assets.blockMats.packed_ice
        : themeId === 'obsidian_caldera'
          ? assets.blockMats.obsidian
          : themeId === 'cyber_grid'
            ? assets.blockMats.diamond_block
            : Array.isArray(baseMat)
              ? assets.woodMat
              : baseMat;
  const matBase = Array.isArray(baseMat) ? assets.woodMat : baseMat;

  const plinthGeo = new THREE.BoxGeometry(0.84, 0.26, 0.84);
  const colGeo = new THREE.BoxGeometry(0.42, 1.55, 0.42);
  const capGeo = new THREE.BoxGeometry(0.72, 0.22, 0.72);
  const shardGeo = new THREE.OctahedronGeometry(0.24, 0);
  assets.geometries.push(plinthGeo, colGeo, capGeo, shardGeo);
  assets.materials.push(accentMat);

  const plinth = new THREE.Mesh(plinthGeo, matBase);
  plinth.position.y = 0.13;
  const col = new THREE.Mesh(colGeo, shaftMat);
  col.position.y = 1.02;
  const cap = new THREE.Mesh(capGeo, matBase);
  cap.position.y = 1.88;
  const shard = new THREE.Mesh(shardGeo, accentMat);
  shard.position.y = 2.34;
  shard.scale.set(0.85, 1.35, 0.85);

  group.add(plinth, col, cap, shard);
  return group;
}

/**
 * Team Keep Heraldic Corner Brazier-Banner landmark positioned on base keep outer corners.
 */
export function createTeamCornerBannerModel(
  teamColor: string,
  assets: SharedAssets3D,
): THREE.Group {
  const group = new THREE.Group();
  const hex = getColorHexCached(teamColor);

  const flagMat = new THREE.MeshStandardMaterial({
    color: hex,
    map: assets.mcTex.bedBlanket,
    bumpMap: assets.mcTex.fabricBump,
    bumpScale: 0.04,
    roughness: 0.82,
  });
  const gemMat = new THREE.MeshStandardMaterial({
    color: hex,
    emissive: hex,
    emissiveIntensity: 0.58,
    roughness: 0.2,
    metalness: 0.3,
    flatShading: true,
  });
  assets.materials.push(flagMat, gemMat);

  const plinthGeo = new THREE.BoxGeometry(0.68, 0.24, 0.68);
  const poleGeo = new THREE.BoxGeometry(0.16, 2.35, 0.16);
  const armGeo = new THREE.BoxGeometry(0.76, 0.12, 0.12);
  const flagGeo = new THREE.BoxGeometry(0.62, 1.25, 0.08);
  const finialGeo = new THREE.OctahedronGeometry(0.18, 0);
  assets.geometries.push(plinthGeo, poleGeo, armGeo, flagGeo, finialGeo);

  const matStone = Array.isArray(assets.blockMats.stone_bricks)
    ? assets.woodMat
    : assets.blockMats.stone_bricks;

  const plinth = new THREE.Mesh(plinthGeo, matStone);
  plinth.position.y = 0.12;
  const pole = new THREE.Mesh(poleGeo, assets.woodMat);
  pole.position.y = 1.32;
  const arm = new THREE.Mesh(armGeo, assets.woodMat);
  arm.position.set(0.32, 2.38, 0);
  const flag = new THREE.Mesh(flagGeo, flagMat);
  flag.position.set(0.36, 1.72, 0);
  const finial = new THREE.Mesh(finialGeo, gemMat);
  finial.position.y = 2.66;

  group.add(plinth, pole, arm, flag, finial);
  return group;
}
