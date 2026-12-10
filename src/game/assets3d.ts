import * as THREE from 'three';
import {
  ARMOR_TIER_HEX,
  buildArrowPalette,
  buildBowFramePalette,
  buildItemPalette,
  buildShearsPalette,
  buildStickPalette,
  buildSwordPalette,
  buildToolPalette,
  buildVoxelSpriteGeometry,
  classifyHeldItem,
  SPRITE_ARROW,
  SPRITE_AXE,
  SPRITE_BOW_FRAME,
  SPRITE_EGG,
  SPRITE_FIREBALL,
  SPRITE_GOLDEN_APPLE,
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
  getCapeHex,
} from './avatar';
import { createMinecraftTextures, type MinecraftTextures } from './textures3d';
import type { ArmorTier, BlockKind, ItemSlotKind, ResourceType, SwordTier, ToolTier } from './types';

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
}

export interface SharedAssets3D {
  mcTex: MinecraftTextures;
  contactShadowTex: THREE.CanvasTexture;
  blockMats: Record<BlockKind, THREE.Material | THREE.Material[]>;
  tntMaterial: THREE.Material[];
  crackMaterials: THREE.MeshBasicMaterial[];
  shadowMaterial: THREE.MeshBasicMaterial;
  rockMatDark: THREE.MeshStandardMaterial;
  rockMatMid: THREE.MeshStandardMaterial;
  woodMat: THREE.MeshStandardMaterial;
  cloudMat: THREE.MeshStandardMaterial;
  voxelItemMat: THREE.MeshStandardMaterial;
  voxelItemMetalMat: THREE.MeshStandardMaterial;
  voxelItemGlowMat: THREE.MeshStandardMaterial;
  voxelItemEnchantedMat: THREE.MeshStandardMaterial;
  itemGeos: VoxelItemGeos;
  geometries: THREE.BufferGeometry[];
  materials: THREE.Material[];
  textures: THREE.Texture[];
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
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = 'rgba(10, 16, 30, 0.78)';
  ctx.fillRect(32, 14, 192, 36);
  ctx.font = 'bold 21px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = colorHex;
  ctx.fillText(text, 128, 33);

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
  sprite.scale.set(1.38, 0.35, 1);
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

  const grassSideMat = std(mcTex.grassSide);
  const grassTopMat = std(mcTex.grassTop);
  const dirtMat = std(mcTex.dirtBottom);

  const oakLogSideMat = std(mcTex.oakLogSide);
  const oakLogTopMat = std(mcTex.oakLogTop);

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
    grass: [grassSideMat, grassSideMat, grassTopMat, dirtMat, grassSideMat, grassSideMat],
    stone: std(mcTex.stone),
    stone_bricks: std(mcTex.stoneBricks, { roughness: 0.78 }),
    bedrock: std(mcTex.bedrock),
    oak_log: [oakLogSideMat, oakLogSideMat, oakLogTopMat, oakLogTopMat, oakLogSideMat, oakLogSideMat],
    quartz: std(mcTex.quartz, { roughness: 0.65 }),
    lantern: std(mcTex.lantern, {
      roughness: 0.35,
      emissive: 0xf59e0b,
      emissiveMap: mcTex.lantern,
      emissiveIntensity: 0.55,
    }),
    wood: std(mcTex.wood, { roughness: 0.82 }),
    wool: std(mcTex.wool, { roughness: 0.92 }),
    clay: std(mcTex.clay, { roughness: 0.88 }),
    endstone: std(mcTex.endstone, { roughness: 0.86 }),
    glass: glassMat,
    obsidian: std(mcTex.obsidian, { roughness: 0.52, metalness: 0.2 }),
    ladder: ladderMat,
    diamond_block: std(mcTex.diamondBlock, { roughness: 0.25, metalness: 0.45 }),
    emerald_block: std(mcTex.emeraldBlock, { roughness: 0.25, metalness: 0.45 }),
  };

  const tntSideMat = std(mcTex.tntSide);
  const tntTopMat = std(mcTex.tntTop);
  const tntMaterial = [tntSideMat, tntSideMat, tntTopMat, tntTopMat, tntSideMat, tntSideMat];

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
    roughness: 0.92,
    metalness: 0.05,
    flatShading: true,
  });
  const rockMatMid = new THREE.MeshStandardMaterial({
    color: 0x526175,
    roughness: 0.88,
    metalness: 0.05,
    flatShading: true,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x8b5a2b,
    roughness: 0.84,
    metalness: 0.04,
  });
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xf1f8ff,
    roughness: 0.96,
    metalness: 0.0,
    transparent: true,
    opacity: 0.85,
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
  };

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
  ];

  return {
    mcTex,
    contactShadowTex,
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
    voxelItemGlowMat,
    voxelItemEnchantedMat,
    itemGeos,
    geometries,
    materials,
    textures: [...mcTex.all, contactShadowTex],
  };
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

  const cragGeo = new THREE.ConeGeometry(radius * 0.42, depth * 0.65, 6);
  cragGeo.rotateX(Math.PI);
  assets.geometries.push(cragGeo);
  for (const [ox, oz, s] of [
    [-0.28, -0.25, 0.56],
    [0.28, -0.22, 0.52],
    [-0.24, 0.28, 0.5],
    [0.26, 0.24, 0.54],
  ]) {
    const crag = new THREE.Mesh(cragGeo, assets.rockMatMid);
    crag.position.set(ox * widthBlocks, 4.0 - depth * 0.3 + 0.04, oz * depthBlocks);
    crag.scale.set(s, 0.9 + (ox + 0.3) * 0.25, s);
    group.add(crag);
  }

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
  // Orient local +Z from foot -> head
  const ang = Math.atan2(head.x - foot.x, head.z - foot.z);
  group.rotation.y = ang;

  const blanketMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(teamColor),
    map: assets.mcTex.wool,
    roughness: 0.85,
  });
  const pillowMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    map: assets.mcTex.wool,
    roughness: 0.9,
  });
  assets.materials.push(blanketMat, pillowMat);

  // 4 Wooden legs
  const legGeo = new THREE.BoxGeometry(0.18, 0.22, 0.18);
  assets.geometries.push(legGeo);
  for (const [lx, lz] of [
    [-0.38, -0.88],
    [0.38, -0.88],
    [-0.38, 0.88],
    [0.38, 0.88],
  ]) {
    const leg = new THREE.Mesh(legGeo, assets.woodMat);
    leg.position.set(lx, 0.11, lz);
    group.add(leg);
  }

  // Plank base
  const frameGeo = new THREE.BoxGeometry(0.96, 0.16, 1.96);
  assets.geometries.push(frameGeo);
  const frame = new THREE.Mesh(frameGeo, assets.woodMat);
  frame.position.set(0, 0.28, 0);
  frame.castShadow = true;
  group.add(frame);

  // Team colored blanket (foot + torso)
  const blanketGeo = new THREE.BoxGeometry(0.94, 0.22, 1.38);
  assets.geometries.push(blanketGeo);
  const blanket = new THREE.Mesh(blanketGeo, blanketMat);
  blanket.position.set(0, 0.46, -0.28);
  blanket.castShadow = true;
  group.add(blanket);

  // White pillow (head end)
  const pillowGeo = new THREE.BoxGeometry(0.94, 0.22, 0.56);
  assets.geometries.push(pillowGeo);
  const pillow = new THREE.Mesh(pillowGeo, pillowMat);
  pillow.position.set(0, 0.46, 0.69);
  pillow.castShadow = true;
  group.add(pillow);

  return group;
}

/**
 * Detailed Hypixel Minecraft Villager NPC (Item Shopkeeper or Team Upgrades NPC).
 */
export function createNpcModel(
  role: 'shop' | 'upgrades',
  assets: SharedAssets3D,
): THREE.Group {
  const group = new THREE.Group();
  const isShop = role === 'shop';

  const robeMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: isShop ? assets.mcTex.villagerShopRobe : assets.mcTex.villagerUpgradeRobe,
    roughness: 0.85,
  });
  const apronMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: isShop ? assets.mcTex.villagerShopApron : assets.mcTex.villagerUpgradeApron,
    roughness: 0.8,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: assets.mcTex.villagerSkin,
    roughness: 0.78,
  });
  const faceMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: assets.mcTex.villagerFace,
    roughness: 0.76,
  });
  const noseMat = new THREE.MeshStandardMaterial({
    color: 0xe6b58f,
    map: assets.mcTex.villagerSkin,
    roughness: 0.8,
  });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x2a1a12, roughness: 0.9 });
  const beltMat = new THREE.MeshStandardMaterial({ color: 0x452715, roughness: 0.84 });
  const accentMat = new THREE.MeshStandardMaterial({
    color: isShop ? 0xfacc15 : 0x38bdf8,
    emissive: isShop ? 0x78350f : 0x0c4a6e,
    emissiveIntensity: 0.35,
    roughness: 0.25,
    metalness: 0.6,
  });
  const hatMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: assets.mcTex.villagerHatStraw,
    roughness: 0.88,
  });
  const ribbonMat = new THREE.MeshStandardMaterial({
    color: isShop ? 0x991b1b : 0x0f5168,
    roughness: 0.75,
  });
  assets.materials.push(
    robeMat,
    apronMat,
    skinMat,
    faceMat,
    noseMat,
    bootMat,
    beltMat,
    accentMat,
    hatMat,
    ribbonMat,
  );

  // 1. Boots peeking under robe hem
  const bootGeo = new THREE.BoxGeometry(0.2, 0.14, 0.28);
  assets.geometries.push(bootGeo);
  const bootL = new THREE.Mesh(bootGeo, bootMat);
  bootL.position.set(-0.14, 0.07, 0.03);
  const bootR = new THREE.Mesh(bootGeo, bootMat);
  bootR.position.set(0.14, 0.07, 0.03);
  group.add(bootL, bootR);

  // 2. Lower Robe Skirt + Upper Coat + Textured Front Apron + Belt & Buckle
  const skirtGeo = new THREE.BoxGeometry(0.6, 0.44, 0.42);
  const torsoGeo = new THREE.BoxGeometry(0.56, 0.68, 0.38);
  const apronGeo = new THREE.BoxGeometry(0.46, 0.72, 0.04);
  const collarGeo = new THREE.BoxGeometry(0.62, 0.12, 0.44);
  const beltGeo = new THREE.BoxGeometry(0.62, 0.1, 0.47);
  const buckleGeo = new THREE.BoxGeometry(0.14, 0.12, 0.04);
  assets.geometries.push(skirtGeo, torsoGeo, apronGeo, collarGeo, beltGeo, buckleGeo);

  const skirt = new THREE.Mesh(skirtGeo, robeMat);
  skirt.position.set(0, 0.34, 0);
  skirt.castShadow = true;

  const torso = new THREE.Mesh(torsoGeo, robeMat);
  torso.position.set(0, 0.88, 0);
  torso.castShadow = true;

  const apron = new THREE.Mesh(apronGeo, apronMat);
  apron.position.set(0, 0.74, 0.225);

  const collar = new THREE.Mesh(collarGeo, ribbonMat);
  collar.position.set(0, 1.18, 0);

  const belt = new THREE.Mesh(beltGeo, beltMat);
  belt.position.set(0, 0.6, 0.02);

  const buckle = new THREE.Mesh(buckleGeo, accentMat);
  buckle.position.set(0, 0.6, 0.265);

  group.add(skirt, torso, apron, collar, belt, buckle);

  // 3. Role Hip Prop (Merchant Coin/Emerald Satchel or Scholarly Tome)
  const propGeo = new THREE.BoxGeometry(0.14, 0.22, 0.22);
  const gemGeo = new THREE.BoxGeometry(0.08, 0.08, 0.08);
  assets.geometries.push(propGeo, gemGeo);
  const hipProp = new THREE.Mesh(propGeo, isShop ? beltMat : ribbonMat);
  hipProp.position.set(isShop ? -0.33 : 0.33, 0.64, 0.06);
  const hipAccent = new THREE.Mesh(gemGeo, accentMat);
  hipAccent.position.set(isShop ? -0.35 : 0.35, 0.69, 0.15);
  group.add(hipProp, hipAccent);

  // 4. Authentic Folded Minecraft Villager Arms ("Hmm" pose)
  const armsPivot = new THREE.Group();
  armsPivot.position.set(0, 1.04, 0.06);
  group.add(armsPivot);

  const upperArmGeo = new THREE.BoxGeometry(0.19, 0.42, 0.19);
  const forearmGeo = new THREE.BoxGeometry(0.56, 0.19, 0.21);
  const sleeveTrimGeo = new THREE.BoxGeometry(0.28, 0.205, 0.225);
  const cuffGeo = new THREE.BoxGeometry(0.2, 0.21, 0.235);
  assets.geometries.push(upperArmGeo, forearmGeo, sleeveTrimGeo, cuffGeo);

  const armL = new THREE.Mesh(upperArmGeo, robeMat);
  armL.position.set(-0.34, -0.1, 0.1);
  armL.rotation.set(-0.72, 0, -0.1);

  const armR = new THREE.Mesh(upperArmGeo, robeMat);
  armR.position.set(0.34, -0.1, 0.1);
  armR.rotation.set(-0.72, 0, 0.1);

  const crossedForearms = new THREE.Mesh(forearmGeo, robeMat);
  crossedForearms.position.set(0, -0.22, 0.24);
  crossedForearms.rotation.x = -0.32;

  const sleeveTrim = new THREE.Mesh(sleeveTrimGeo, ribbonMat);
  sleeveTrim.position.set(0, -0.22, 0.245);
  sleeveTrim.rotation.x = -0.32;

  const handBridge = new THREE.Mesh(cuffGeo, skinMat);
  handBridge.position.set(0, -0.22, 0.255);
  handBridge.rotation.x = -0.32;

  armsPivot.add(armL, armR, crossedForearms, sleeveTrim, handBridge);

  // 5. Detailed Minecraft Villager Head + 3D Nose + Role Hat/Crown
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.24, 0);
  group.add(headPivot);

  const headGeo = new THREE.BoxGeometry(0.5, 0.62, 0.5);
  const noseGeo = new THREE.BoxGeometry(0.14, 0.24, 0.16);
  const browGeo = new THREE.BoxGeometry(0.4, 0.05, 0.03);
  assets.geometries.push(headGeo, noseGeo, browGeo);

  const head = new THREE.Mesh(headGeo, [
    skinMat,
    skinMat,
    skinMat,
    skinMat,
    faceMat,
    skinMat,
  ]);
  head.position.set(0, 0.31, 0);
  head.castShadow = true;

  const browMat = new THREE.MeshStandardMaterial({ color: 0x3b2314, roughness: 0.9 });
  assets.materials.push(browMat);
  const browRidge = new THREE.Mesh(browGeo, browMat);
  browRidge.position.set(0, 0.43, 0.255);

  const nose = new THREE.Mesh(noseGeo, noseMat);
  nose.position.set(0, 0.18, 0.29);

  headPivot.add(head, browRidge, nose);

  if (isShop) {
    // Wide-brimmed Minecraft Merchant Straw Hat
    const brimGeo = new THREE.BoxGeometry(0.78, 0.055, 0.78);
    const crownGeo = new THREE.BoxGeometry(0.54, 0.14, 0.54);
    const hatBandGeo = new THREE.BoxGeometry(0.56, 0.055, 0.56);
    assets.geometries.push(brimGeo, crownGeo, hatBandGeo);
    const brim = new THREE.Mesh(brimGeo, hatMat);
    brim.position.set(0, 0.56, 0);
    brim.castShadow = true;
    const crown = new THREE.Mesh(crownGeo, hatMat);
    crown.position.set(0, 0.64, 0);
    const band = new THREE.Mesh(hatBandGeo, ribbonMat);
    band.position.set(0, 0.6, 0);
    headPivot.add(brim, crown, band);
  } else {
    // Upgrades Scholar / Armorer Cap with Glowing Diamond Crest
    const capGeo = new THREE.BoxGeometry(0.54, 0.16, 0.54);
    const visorGeo = new THREE.BoxGeometry(0.54, 0.05, 0.12);
    const crestGeo = new THREE.BoxGeometry(0.14, 0.14, 0.05);
    assets.geometries.push(capGeo, visorGeo, crestGeo);
    const cap = new THREE.Mesh(capGeo, ribbonMat);
    cap.position.set(0, 0.61, 0);
    const visor = new THREE.Mesh(visorGeo, beltMat);
    visor.position.set(0, 0.55, 0.28);
    const crest = new THREE.Mesh(crestGeo, accentMat);
    crest.position.set(0, 0.63, 0.28);
    crest.rotation.z = Math.PI / 4;
    headPivot.add(cap, visor, crest);
  }

  group.userData = { headPivot, armsPivot };

  const label = createTextSprite(
    isShop ? 'ITEM SHOP' : 'UPGRADES',
    isShop ? '#fde047' : '#38bdf8',
    assets,
  );
  label.position.set(0, 2.2, 0);
  group.add(label);

  return group;
}

/**
 * Floating Generator Crystal (Iron/Gold Forge or Diamond/Emerald Spawner).
 */
export function createForgeModel(
  type: ResourceType,
  assets: SharedAssets3D,
): { group: THREE.Group; crystal: THREE.Mesh; ring: THREE.Mesh } {
  const group = new THREE.Group();
  const colorMap: Record<ResourceType, number> = {
    iron: 0xe2e8f0,
    gold: 0xfacc15,
    diamond: 0x38bdf8,
    emerald: 0x34d399,
  };
  const col = colorMap[type];

  const crystalMat = new THREE.MeshStandardMaterial({
    color: col,
    emissive: col,
    emissiveIntensity: type === 'diamond' || type === 'emerald' ? 0.55 : 0.22,
    roughness: 0.22,
    metalness: 0.6,
  });
  assets.materials.push(crystalMat);

  const crystalGeo =
    type === 'diamond' || type === 'emerald'
      ? new THREE.BoxGeometry(0.58, 0.58, 0.58)
      : new THREE.BoxGeometry(0.42, 0.22, 0.24);
  const ringGeo = new THREE.TorusGeometry(0.42, 0.035, 6, 16);
  ringGeo.rotateX(Math.PI / 2);
  assets.geometries.push(crystalGeo, ringGeo);

  const crystal = new THREE.Mesh(crystalGeo, crystalMat);
  crystal.position.y = type === 'diamond' || type === 'emerald' ? 1.35 : 0.65;
  group.add(crystal);

  const ring = new THREE.Mesh(ringGeo, crystalMat);
  ring.position.y = 0.14;
  group.add(ring);

  if (type === 'diamond' || type === 'emerald') {
    const label = createTextSprite(
      type === 'diamond' ? 'DIAMOND' : 'EMERALD',
      type === 'diamond' ? '#38bdf8' : '#34d399',
      assets,
    );
    label.position.set(0, 2.25, 0);
    group.add(label);
  }

  return { group, crystal, ring };
}

export interface ActorModelRig {
  group: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArm: THREE.Group;
  weaponSword: THREE.Mesh;
  weaponBow: THREE.Group;
  weaponTool: THREE.Mesh;
  weaponBlock: THREE.Mesh;
  weaponTnt: THREE.Mesh;
  weaponItem: THREE.Mesh;
  chestArmor: THREE.Mesh;
  helmetCap: THREE.Mesh;
  torsoTrim: THREE.Mesh;
  capePivot: THREE.Group;
  hairGroups: Record<Exclude<AvatarHairStyleId, 'none'>, THREE.Group>;
  accessoryGroups: Record<Exclude<AvatarAccessoryId, 'none'>, THREE.Group>;
  armorMat: THREE.MeshStandardMaterial;
  blockMat: THREE.MeshStandardMaterial;
  tunicMat: THREE.MeshStandardMaterial;
  trimMat: THREE.MeshStandardMaterial;
  pantsMat: THREE.MeshStandardMaterial;
  headMat: THREE.MeshStandardMaterial;
  eyeMat: THREE.MeshStandardMaterial;
  hairMat: THREE.MeshStandardMaterial;
  capeMat: THREE.MeshStandardMaterial;
  shadowDisc: THREE.Mesh;
  hpBarBg: THREE.Mesh;
  hpBarFill: THREE.Mesh;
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
): ActorModelRig {
  const group = new THREE.Group();
  const bodyGroup = new THREE.Group();
  group.add(bodyGroup);

  const scaleMult = isGolem ? 1.38 : 1.0;
  bodyGroup.scale.setScalar(scaleMult);

  const tunicColor = isGolem ? 0xcbd5e1 : new THREE.Color(teamColor).getHex();
  const tunicMat = new THREE.MeshStandardMaterial({ color: tunicColor, roughness: 0.78 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.55 });
  const armorMat = new THREE.MeshStandardMaterial({
    color: ARMOR_TIER_HEX.leather,
    roughness: 0.32,
    metalness: 0.62,
  });
  const blockMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(teamColor).getHex(),
    map: assets.mcTex.wool,
    roughness: 0.88,
  });
  const headMat = new THREE.MeshStandardMaterial({
    color: isGolem ? 0x94a3b8 : 0xfde68a,
    roughness: 0.7,
  });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.45 });
  const scleraMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x5c3317, roughness: 0.85 });
  const capeMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.75 });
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

  const hpFillMat = new THREE.MeshBasicMaterial({
    color: isPlayer ? 0x22c55e : new THREE.Color(teamColor).getHex(),
  });
  const hpBgMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
  assets.materials.push(
    tunicMat,
    trimMat,
    armorMat,
    blockMat,
    headMat,
    pantsMat,
    eyeMat,
    scleraMat,
    hairMat,
    capeMat,
    goldHatMat,
    bandMat,
    hornMat,
    haloMat,
    hpFillMat,
    hpBgMat,
  );

  // Contact shadow disc
  const shadowGeo = new THREE.CircleGeometry(isGolem ? 0.56 : 0.42, 14);
  shadowGeo.rotateX(-Math.PI / 2);
  assets.geometries.push(shadowGeo);
  const shadowDisc = new THREE.Mesh(shadowGeo, assets.shadowMaterial);
  shadowDisc.position.y = 0.02;
  group.add(shadowDisc);

  // Legs (height 0.68)
  const legGeo = new THREE.BoxGeometry(0.22, 0.68, 0.24);
  assets.geometries.push(legGeo);
  const leftLeg = new THREE.Mesh(legGeo, pantsMat);
  leftLeg.position.set(-0.12, 0.34, 0);
  const rightLeg = new THREE.Mesh(legGeo, pantsMat);
  rightLeg.position.set(0.12, 0.34, 0);
  bodyGroup.add(leftLeg, rightLeg);

  // Torso (height 0.66) + Outfit Trim + Armor chestplate
  const torsoGeo = new THREE.BoxGeometry(0.5, 0.66, 0.26);
  const trimGeo = new THREE.BoxGeometry(0.22, 0.22, 0.275);
  const chestGeo = new THREE.BoxGeometry(0.55, 0.62, 0.31);
  assets.geometries.push(torsoGeo, trimGeo, chestGeo);
  const torso = new THREE.Mesh(torsoGeo, tunicMat);
  torso.position.set(0, 1.01, 0);
  torso.castShadow = true;
  const torsoTrim = new THREE.Mesh(trimGeo, trimMat);
  torsoTrim.position.set(0, 1.02, 0);
  const chestArmor = new THREE.Mesh(chestGeo, armorMat);
  chestArmor.position.set(0, 1.02, 0);
  bodyGroup.add(torso, torsoTrim, chestArmor);

  // Back Cape Pivot
  const capePivot = new THREE.Group();
  capePivot.position.set(0, 1.32, 0.145);
  const capeGeo = new THREE.BoxGeometry(0.46, 0.84, 0.045);
  assets.geometries.push(capeGeo);
  const capeMesh = new THREE.Mesh(capeGeo, capeMat);
  capeMesh.position.set(0, -0.43, 0.025);
  capeMesh.castShadow = true;
  capePivot.add(capeMesh);
  capePivot.visible = false;
  bodyGroup.add(capePivot);

  // Head Group (faces -Z)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.34, 0);
  bodyGroup.add(headGroup);

  const headGeo = new THREE.BoxGeometry(0.46, 0.46, 0.46);
  const helmetGeo = new THREE.BoxGeometry(0.5, 0.16, 0.5);
  const scleraGeo = new THREE.BoxGeometry(0.1, 0.075, 0.03);
  const eyeGeo = new THREE.BoxGeometry(0.065, 0.072, 0.038);
  assets.geometries.push(headGeo, helmetGeo, scleraGeo, eyeGeo);

  const head = new THREE.Mesh(headGeo, headMat);
  head.position.set(0, 0.23, 0);
  head.castShadow = true;
  const helmetCap = new THREE.Mesh(helmetGeo, armorMat);
  helmetCap.position.set(0, 0.41, 0);

  const scleraL = new THREE.Mesh(scleraGeo, scleraMat);
  scleraL.position.set(-0.115, 0.24, -0.222);
  const scleraR = new THREE.Mesh(scleraGeo, scleraMat);
  scleraR.position.set(0.115, 0.24, -0.222);
  const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
  eyeL.position.set(-0.1, 0.24, -0.228);
  const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
  eyeR.position.set(0.1, 0.24, -0.228);
  headGroup.add(head, helmetCap, scleraL, scleraR, eyeL, eyeR);

  // Hairstyles (attached to headGroup)
  const hairTopGeo = new THREE.BoxGeometry(0.49, 0.1, 0.49);
  const hairBackGeo = new THREE.BoxGeometry(0.49, 0.34, 0.1);
  const hairSpikeGeo = new THREE.BoxGeometry(0.12, 0.14, 0.12);
  const hairFringeGeo = new THREE.BoxGeometry(0.26, 0.08, 0.06);
  const hairSideLockGeo = new THREE.BoxGeometry(0.08, 0.34, 0.2);
  const hairLongBackGeo = new THREE.BoxGeometry(0.48, 0.42, 0.09);
  assets.geometries.push(
    hairTopGeo,
    hairBackGeo,
    hairSpikeGeo,
    hairFringeGeo,
    hairSideLockGeo,
    hairLongBackGeo,
  );

  const makeBaseHair = () => {
    const g = new THREE.Group();
    const top = new THREE.Mesh(hairTopGeo, hairMat);
    top.position.set(0, 0.44, 0);
    const back = new THREE.Mesh(hairBackGeo, hairMat);
    back.position.set(0, 0.25, 0.21);
    g.add(top, back);
    g.visible = false;
    headGroup.add(g);
    return g;
  };

  const classicHair = makeBaseHair();
  const spikyHair = makeBaseHair();
  for (const [sx, sy, sz, rx] of [
    [-0.14, 0.52, -0.06, -0.25],
    [0.14, 0.52, -0.06, -0.25],
    [0, 0.54, -0.08, -0.2],
    [-0.09, 0.51, 0.1, 0.25],
    [0.09, 0.51, 0.1, 0.25],
  ]) {
    const sp = new THREE.Mesh(hairSpikeGeo, hairMat);
    sp.position.set(sx, sy, sz);
    sp.rotation.x = rx;
    spikyHair.add(sp);
  }
  const sweptHair = makeBaseHair();
  const fringe = new THREE.Mesh(hairFringeGeo, hairMat);
  fringe.position.set(-0.1, 0.37, -0.23);
  fringe.rotation.z = 0.22;
  sweptHair.add(fringe);

  const longHair = makeBaseHair();
  const longBack = new THREE.Mesh(hairLongBackGeo, hairMat);
  longBack.position.set(0, 0.02, 0.21);
  const lockL = new THREE.Mesh(hairSideLockGeo, hairMat);
  lockL.position.set(-0.24, 0.2, 0.04);
  const lockR = new THREE.Mesh(hairSideLockGeo, hairMat);
  lockR.position.set(0.24, 0.2, 0.04);
  longHair.add(longBack, lockL, lockR);

  const hairGroups: Record<Exclude<AvatarHairStyleId, 'none'>, THREE.Group> = {
    classic: classicHair,
    spiky: spikyHair,
    swept: sweptHair,
    long: longHair,
  };

  // Headgear / Accessories (sits cleanly above helmetCap at y >= 0.49 or wraps brow)
  const crownBandGeo = new THREE.BoxGeometry(0.49, 0.09, 0.49);
  const crownProngGeo = new THREE.BoxGeometry(0.08, 0.11, 0.08);
  const headbandGeo = new THREE.BoxGeometry(0.49, 0.075, 0.49);
  const hornGeo = new THREE.BoxGeometry(0.08, 0.2, 0.08);
  const haloGeo = new THREE.TorusGeometry(0.22, 0.035, 8, 20);
  haloGeo.rotateX(Math.PI / 2);
  assets.geometries.push(crownBandGeo, crownProngGeo, headbandGeo, hornGeo, haloGeo);

  const crownGroup = new THREE.Group();
  const cBase = new THREE.Mesh(crownBandGeo, goldHatMat);
  cBase.position.set(0, 0.5, 0);
  crownGroup.add(cBase);
  for (const [px, pz] of [
    [-0.17, -0.17],
    [0.17, -0.17],
    [-0.17, 0.17],
    [0.17, 0.17],
    [0, -0.18],
  ]) {
    const pr = new THREE.Mesh(crownProngGeo, goldHatMat);
    pr.position.set(px, 0.58, pz);
    crownGroup.add(pr);
  }
  crownGroup.visible = false;
  headGroup.add(crownGroup);

  const headbandGroup = new THREE.Group();
  const hb = new THREE.Mesh(headbandGeo, bandMat);
  hb.position.set(0, 0.34, 0);
  headbandGroup.add(hb);
  headbandGroup.visible = false;
  headGroup.add(headbandGroup);

  const hornsGroup = new THREE.Group();
  const hornL = new THREE.Mesh(hornGeo, hornMat);
  hornL.position.set(-0.22, 0.51, -0.05);
  hornL.rotation.set(-0.25, 0, 0.38);
  const hornR = new THREE.Mesh(hornGeo, hornMat);
  hornR.position.set(0.22, 0.51, -0.05);
  hornR.rotation.set(-0.25, 0, -0.38);
  hornsGroup.add(hornL, hornR);
  hornsGroup.visible = false;
  headGroup.add(hornsGroup);

  const haloGroup = new THREE.Group();
  const haloMesh = new THREE.Mesh(haloGeo, haloMat);
  haloMesh.position.set(0, 0.6, 0);
  haloGroup.add(haloMesh);
  haloGroup.visible = false;
  headGroup.add(haloGroup);

  const accessoryGroups: Record<Exclude<AvatarAccessoryId, 'none'>, THREE.Group> = {
    crown: crownGroup,
    headband: headbandGroup,
    horns: hornsGroup,
    halo: haloGroup,
  };

  // Left arm (sleeve + skin hand)
  const sleeveArmGeo = new THREE.BoxGeometry(0.2, 0.36, 0.22);
  const handArmGeo = new THREE.BoxGeometry(0.195, 0.26, 0.215);
  assets.geometries.push(sleeveArmGeo, handArmGeo);
  const leftArm = new THREE.Mesh(sleeveArmGeo, tunicMat);
  leftArm.position.set(-0.36, 1.15, 0);
  const leftHand = new THREE.Mesh(handArmGeo, headMat);
  leftHand.position.set(0, -0.31, 0);
  leftArm.add(leftHand);
  bodyGroup.add(leftArm);

  // Right arm pivot (sleeve + skin hand)
  const rightArm = new THREE.Group();
  rightArm.position.set(0.36, 1.24, 0);
  bodyGroup.add(rightArm);
  const rArmMesh = new THREE.Mesh(sleeveArmGeo, tunicMat);
  rArmMesh.position.set(0, -0.11, -0.03);
  rArmMesh.rotation.x = 0.4;
  const rHandMesh = new THREE.Mesh(handArmGeo, headMat);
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
  const blockGeo = new THREE.BoxGeometry(0.32, 0.32, 0.32);
  assets.geometries.push(blockGeo);
  const weaponBlock = new THREE.Mesh(blockGeo, blockMat);
  weaponBlock.position.set(0, -0.38, -0.24);
  weaponBlock.visible = false;
  rightArm.add(weaponBlock);

  const weaponTnt = new THREE.Mesh(blockGeo, assets.tntMaterial);
  weaponTnt.position.set(0, -0.38, -0.24);
  weaponTnt.visible = false;
  rightArm.add(weaponTnt);

  const weaponItem = new THREE.Mesh(assets.itemGeos.goldenApple, assets.voxelItemMat);
  weaponItem.position.set(0, -0.38, -0.24);
  weaponItem.rotation.set(0, Math.PI / 4, 0);
  weaponItem.scale.setScalar(1.1);
  weaponItem.visible = false;
  rightArm.add(weaponItem);

  // Floating HP bar
  const bgGeo = new THREE.PlaneGeometry(0.95, 0.11);
  const fillGeo = new THREE.PlaneGeometry(0.89, 0.07);
  assets.geometries.push(bgGeo, fillGeo);
  const hpBarBg = new THREE.Mesh(bgGeo, hpBgMat);
  hpBarBg.position.set(0, 2.02 * scaleMult, 0);
  const hpBarFill = new THREE.Mesh(fillGeo, hpFillMat);
  hpBarFill.position.set(0, 0, 0.01);
  hpBarBg.add(hpBarFill);
  if (isPlayer) hpBarBg.visible = false; // Hide own bar in 1st/3rd person
  group.add(hpBarBg);

  return {
    group,
    bodyGroup,
    headGroup,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    weaponSword,
    weaponBow,
    weaponTool,
    weaponBlock,
    weaponTnt,
    weaponItem,
    chestArmor,
    helmetCap,
    torsoTrim,
    capePivot,
    hairGroups,
    accessoryGroups,
    armorMat,
    blockMat,
    tunicMat,
    trimMat,
    pantsMat,
    headMat,
    eyeMat,
    hairMat,
    capeMat,
    shadowDisc,
    hpBarBg,
    hpBarFill,
  };
}

export function applyAvatarToActorRig(
  rig: ActorModelRig,
  avatar: AvatarConfig,
  teamColor: string,
): void {
  rig.headMat.color.set(avatar.skinTone);
  rig.eyeMat.color.set(avatar.eyeColor);
  rig.tunicMat.color.set(avatar.primaryColor);
  rig.pantsMat.color.set(avatar.pantsColor);
  rig.hairMat.color.set(avatar.hairColor);

  // Outfit trim color/emissive
  if (avatar.outfit === 'cyber') {
    rig.trimMat.color.set('#38bdf8');
    rig.trimMat.emissive.set('#0284c7');
    rig.trimMat.emissiveIntensity = 0.7;
    rig.torsoTrim.scale.set(0.75, 0.75, 1);
  } else if (avatar.outfit === 'knight') {
    rig.trimMat.color.set('#cbd5e1');
    rig.trimMat.emissive.setHex(0x000000);
    rig.trimMat.emissiveIntensity = 0;
    rig.torsoTrim.scale.set(1.1, 0.85, 1);
  } else if (avatar.outfit === 'hoodie') {
    rig.trimMat.color.set('#f8fafc');
    rig.trimMat.emissive.setHex(0x000000);
    rig.trimMat.emissiveIntensity = 0;
    rig.torsoTrim.scale.set(0.85, 0.45, 1);
  } else {
    rig.trimMat.color.set('#facc15');
    rig.trimMat.emissive.setHex(0x000000);
    rig.trimMat.emissiveIntensity = 0;
    rig.torsoTrim.scale.set(0.45, 0.45, 1);
  }

  for (const [key, g] of Object.entries(rig.hairGroups)) {
    g.visible = avatar.hairStyle === key;
  }
  for (const [key, g] of Object.entries(rig.accessoryGroups)) {
    g.visible = avatar.accessory === key;
  }

  const capeHex = getCapeHex(avatar.cape, teamColor);
  if (capeHex) {
    rig.capePivot.visible = true;
    rig.capeMat.color.set(capeHex);
  } else {
    rig.capePivot.visible = false;
  }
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
  if (isInvis) {
    rig.bodyGroup.visible = false;
    rig.hpBarBg.visible = false;
    return;
  }
  rig.bodyGroup.visible = true;

  if (isFlashing) {
    rig.tunicMat.emissive.setHex(0xffffff);
    rig.tunicMat.emissiveIntensity = 0.85;
    rig.headMat.emissive.setHex(0xffffff);
    rig.headMat.emissiveIntensity = 0.85;
  } else {
    rig.tunicMat.emissive.setHex(0x000000);
    rig.tunicMat.emissiveIntensity = 0;
    rig.headMat.emissive.setHex(0x000000);
    rig.headMat.emissiveIntensity = 0;
  }

  const armorHex =
    armorTier === 'leather' ? new THREE.Color(teamColor).getHex() : ARMOR_TIER_HEX[armorTier];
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
      isWool
        ? new THREE.Color(teamColor).getHex()
        : heldKind === 'block_clay'
          ? 0xfca5a5
          : 0xffffff,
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
    cat === 'arrow'
  ) {
    rig.weaponItem.visible = true;
    rig.weaponItem.geometry =
      cat === 'fireball'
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
  swordMesh.rotation.z = Math.PI / 4; // Point diagonal sprite straight up +Y from grip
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
  // Point arrow toward -X (which maps to -Z forward in camera view after bowGroup rotY)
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

  // 4. Held Block Cube & TNT Cube
  const blockGeo = new THREE.BoxGeometry(0.28, 0.28, 0.28);
  assets.geometries.push(blockGeo);
  const blockMesh = new THREE.Mesh(blockGeo, blockMat);
  blockMesh.position.set(-0.03, 0.02, -0.06);
  blockMesh.rotation.set(0.22, 0.72, 0.12);
  blockMesh.visible = false;
  itemPivot.add(blockMesh);

  const tntMesh = new THREE.Mesh(blockGeo, assets.tntMaterial);
  tntMesh.position.set(-0.03, 0.02, -0.06);
  tntMesh.rotation.set(0.22, 0.72, 0.12);
  tntMesh.visible = false;
  itemPivot.add(tntMesh);

  // 5. Held 16x16 Voxel Consumables & Throwables (Fireball, Apple, Potion, Milk, Pearl, Eggs, Ladder, Arrow)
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

export function applyAvatarToViewModel(vm: FirstPersonViewModel, avatar: AvatarConfig): void {
  vm.skinMat.color.set(avatar.skinTone);
  vm.sleeveMat.color.set(avatar.primaryColor);
}

export function createCloudCluster(assets: SharedAssets3D): THREE.Group {
  const group = new THREE.Group();
  for (const [x, y, z, w, h, d] of [
    [0, 0, 0, 4.5, 0.9, 3.2],
    [-2.0, -0.1, 0.6, 2.8, 0.8, 2.2],
    [2.1, 0, -0.4, 3.0, 0.85, 2.4],
  ]) {
    const geo = new THREE.BoxGeometry(w, h, d);
    assets.geometries.push(geo);
    const mesh = new THREE.Mesh(geo, assets.cloudMat);
    mesh.position.set(x, y, z);
    group.add(mesh);
  }
  return group;
}

export function createSkyDome(assets: SharedAssets3D): THREE.Mesh {
  const geo = new THREE.SphereGeometry(180, 24, 16);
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
        float h = normalize(vWorldPos).y;
        vec3 col = mix(midColor, topColor, smoothstep(0.0, 0.65, max(0.0, h)));
        col = mix(col, bottomColor, smoothstep(0.0, -0.45, min(0.0, h)));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  assets.geometries.push(geo);
  assets.materials.push(mat);
  return new THREE.Mesh(geo, mat);
}
