import * as THREE from 'three';

function makeCanvas(w = 16, h = w): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function makeNearestTex(canvas: HTMLCanvasElement, isColor = true): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  return tex;
}

function seededRand(seedInit: number): () => number {
  let seed = seedInit;
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

export interface MinecraftTextures {
  grassTop: THREE.CanvasTexture;
  grassSide: THREE.CanvasTexture;
  dirtBottom: THREE.CanvasTexture;
  stone: THREE.CanvasTexture;
  stoneBricks: THREE.CanvasTexture;
  bedrock: THREE.CanvasTexture;
  oakLogSide: THREE.CanvasTexture;
  oakLogTop: THREE.CanvasTexture;
  quartz: THREE.CanvasTexture;
  lantern: THREE.CanvasTexture;
  wood: THREE.CanvasTexture;
  wool: THREE.CanvasTexture;
  bedBlanket: THREE.CanvasTexture;
  clay: THREE.CanvasTexture;
  endstone: THREE.CanvasTexture;
  obsidian: THREE.CanvasTexture;
  glass: THREE.CanvasTexture;
  ladder: THREE.CanvasTexture;
  diamondBlock: THREE.CanvasTexture;
  emeraldBlock: THREE.CanvasTexture;
  ironOre: THREE.CanvasTexture;
  goldOre: THREE.CanvasTexture;
  diamondOre: THREE.CanvasTexture;
  emeraldOre: THREE.CanvasTexture;
  forgeBlock: THREE.CanvasTexture;
  forgeEmissive: THREE.CanvasTexture;
  snowBlock: THREE.CanvasTexture;
  packedIce: THREE.CanvasTexture;
  iceBricks: THREE.CanvasTexture;
  sandstone: THREE.CanvasTexture;
  redSandstone: THREE.CanvasTexture;
  goldBlock: THREE.CanvasTexture;
  purpurBlock: THREE.CanvasTexture;
  netherBricks: THREE.CanvasTexture;
  magmaBlock: THREE.CanvasTexture;
  magmaEmissive: THREE.CanvasTexture;
  tntSide: THREE.CanvasTexture;
  tntTop: THREE.CanvasTexture;
  stoneBump: THREE.CanvasTexture;
  stoneBricksBump: THREE.CanvasTexture;
  woodBump: THREE.CanvasTexture;
  fabricBump: THREE.CanvasTexture;
  metalBump: THREE.CanvasTexture;
  crystalBump: THREE.CanvasTexture;
  villagerSkin: THREE.CanvasTexture;
  villagerFace: THREE.CanvasTexture;
  villagerShopRobe: THREE.CanvasTexture;
  villagerShopApron: THREE.CanvasTexture;
  villagerUpgradeRobe: THREE.CanvasTexture;
  villagerUpgradeApron: THREE.CanvasTexture;
  villagerHatStraw: THREE.CanvasTexture;
  steveSkin: THREE.CanvasTexture;
  steveHair: THREE.CanvasTexture;
  steveFace: THREE.CanvasTexture;
  steveHeadSideRight: THREE.CanvasTexture;
  steveHeadSideLeft: THREE.CanvasTexture;
  steveTorsoFront: THREE.CanvasTexture;
  steveTorsoBack: THREE.CanvasTexture;
  steveTorsoSide: THREE.CanvasTexture;
  steveSleeve: THREE.CanvasTexture;
  stevePants: THREE.CanvasTexture;
  alexSkin: THREE.CanvasTexture;
  alexHair: THREE.CanvasTexture;
  alexFace: THREE.CanvasTexture;
  alexHeadSideRight: THREE.CanvasTexture;
  alexHeadSideLeft: THREE.CanvasTexture;
  alexTorsoFront: THREE.CanvasTexture;
  alexTorsoBack: THREE.CanvasTexture;
  alexTorsoSide: THREE.CanvasTexture;
  alexSleeve: THREE.CanvasTexture;
  alexPants: THREE.CanvasTexture;
  crackStages: THREE.CanvasTexture[];
  all: THREE.Texture[];
}

export function createMinecraftTextures(): MinecraftTextures {
  const all: THREE.Texture[] = [];
  const reg = (c: HTMLCanvasElement, isColor = true) => {
    const t = makeNearestTex(c, isColor);
    all.push(t);
    return t;
  };

  const gVal = (v: number) => `rgb(${v},${v},${v})`;

  // 1. Grass Top (32x32 lush clover tufts, varied blades & subtle sunlight dappling)
  const [gTopC, gTop] = makeCanvas(32);
  const randG = seededRand(101);
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const r = randG();
      const tuft = (x * 5 + y * 7) % 13 === 0 && r > 0.35;
      const flower = (x * 11 + y * 3) % 47 === 0 && r > 0.68;
      gTop.fillStyle = flower
        ? '#bae6fd'
        : tuft
          ? '#92ee6f'
          : r < 0.2
            ? '#3e9230'
            : r < 0.55
              ? '#54b03e'
              : r < 0.85
                ? '#68c34c'
                : '#7cd65e';
      gTop.fillRect(x, y, 1, 1);
    }
  }
  const grassTop = reg(gTopC);

  // 2. Grass Side & Dirt Bottom (32x32 pebbled rich earth + layered grass fringe + under-lip shadow)
  const [gSideC, gSide] = makeCanvas(32);
  const [dirtC, dirt] = makeCanvas(32);
  const randD = seededRand(202);
  const overhang32 = [
    6, 7, 8, 7, 5, 4, 6, 8, 9, 7, 5, 6, 8, 7, 6, 5,
    4, 6, 8, 7, 5, 6, 7, 9, 8, 6, 5, 7, 8, 6, 5, 6,
  ];
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const r = randD();
      const isPebble = r > 0.92;
      const isRoot = !isPebble && r < 0.08 && y > 6;
      const dCol = isPebble
        ? '#9ca3af'
        : isRoot
          ? '#52341d'
          : r < 0.24
            ? '#644127'
            : r < 0.56
              ? '#795132'
              : r < 0.84
                ? '#8b5e3c'
                : '#9b6d48';
      dirt.fillStyle = dCol;
      dirt.fillRect(x, y, 1, 1);

      const grassDrop = overhang32[x] ?? 6;
      if (y < grassDrop) {
        gSide.fillStyle =
          y <= 1
            ? randD() > 0.35
              ? '#80da62'
              : '#68c34c'
            : y === grassDrop - 1
              ? '#3f8c30'
              : '#55b03e';
      } else if (y === grassDrop) {
        gSide.fillStyle = '#482d18';
      } else {
        gSide.fillStyle = dCol;
      }
      gSide.fillRect(x, y, 1, 1);
    }
  }
  const grassSide = reg(gSideC);
  const dirtBottom = reg(dirtC);

  // 3. Cobblestone / Stone + Stone Bump Map (32x32 faceted stones + mortar channels)
  const [stoneC, stoneCtx] = makeCanvas(32);
  const [stBumpC, stBump] = makeCanvas(32);
  const randS = seededRand(303);
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const r = randS();
      const lum = r < 0.2 ? 170 : r < 0.55 ? 195 : r < 0.85 ? 215 : 235;
      stoneCtx.fillStyle = r < 0.18 ? '#69727d' : r < 0.55 ? '#828b96' : r < 0.85 ? '#96a0ab' : '#aab4bf';
      stoneCtx.fillRect(x, y, 1, 1);
      stBump.fillStyle = gVal(lum);
      stBump.fillRect(x, y, 1, 1);
    }
  }
  const cobbleMortarH = [0, 8, 16, 24];
  for (const my of cobbleMortarH) {
    stoneCtx.fillStyle = '#535b66';
    stoneCtx.fillRect(0, my, 32, 1);
    stoneCtx.fillStyle = '#bac3cd';
    stoneCtx.fillRect(0, (my + 1) % 32, 32, 1);
    stBump.fillStyle = gVal(55);
    stBump.fillRect(0, my, 32, 2);
    stBump.fillStyle = gVal(245);
    stBump.fillRect(0, (my + 2) % 32, 32, 1);
  }
  for (const [vx, vy, vh] of [
    [10, 0, 8],
    [22, 0, 8],
    [5, 8, 8],
    [18, 8, 8],
    [13, 16, 8],
    [27, 16, 8],
    [7, 24, 8],
    [21, 24, 8],
  ]) {
    stoneCtx.fillStyle = '#535b66';
    stoneCtx.fillRect(vx, vy, 2, vh);
    stBump.fillStyle = gVal(55);
    stBump.fillRect(vx, vy, 2, vh);
  }
  const stone = reg(stoneC);
  const stoneBump = reg(stBumpC, false);

  // 3b. Stone Bricks + Stone Bricks Bump Map (32x32 Royal Castle Masonry with bevels, cracks & moss fleck)
  const [sbC, sbCtx] = makeCanvas(32);
  const [sbBumpC, sbBump] = makeCanvas(32);
  const randSB = seededRand(313);
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const r = randSB();
      sbCtx.fillStyle = r < 0.2 ? '#6f7884' : r < 0.65 ? '#848e9a' : r < 0.9 ? '#96a0ac' : '#a3adb8';
      sbCtx.fillRect(x, y, 1, 1);
      const bVal = r < 0.25 ? 190 : r < 0.72 ? 215 : 235;
      sbBump.fillStyle = gVal(bVal);
      sbBump.fillRect(x, y, 1, 1);
    }
  }
  // Horizontal & staggered vertical mortar courses (16px tall bricks)
  for (const my of [14, 30]) {
    sbCtx.fillStyle = '#474f58';
    sbCtx.fillRect(0, my, 32, 2);
    sbCtx.fillStyle = '#b9c2cd';
    sbCtx.fillRect(0, (my + 2) % 32, 32, 2);
    sbCtx.fillStyle = '#5d6671';
    sbCtx.fillRect(0, (my - 1 + 32) % 32, 32, 1);

    sbBump.fillStyle = gVal(35);
    sbBump.fillRect(0, my, 32, 2);
    sbBump.fillStyle = gVal(252);
    sbBump.fillRect(0, (my + 2) % 32, 32, 2);
  }
  sbCtx.fillStyle = '#474f58';
  sbCtx.fillRect(14, 0, 2, 15);
  sbCtx.fillRect(30, 16, 2, 15);
  sbCtx.fillStyle = '#b9c2cd';
  sbCtx.fillRect(16, 2, 1, 12);
  sbCtx.fillRect(0, 18, 1, 12);
  sbBump.fillStyle = gVal(35);
  sbBump.fillRect(14, 0, 2, 15);
  sbBump.fillRect(30, 16, 2, 15);
  // Crisp masonry cracks
  sbCtx.fillStyle = '#555d68';
  sbCtx.fillRect(5, 4, 2, 4);
  sbCtx.fillRect(7, 7, 3, 2);
  sbCtx.fillRect(21, 20, 2, 4);
  sbCtx.fillRect(23, 23, 3, 1);
  sbBump.fillStyle = gVal(70);
  sbBump.fillRect(5, 4, 2, 4);
  sbBump.fillRect(7, 7, 3, 2);
  sbBump.fillRect(21, 20, 2, 4);
  const stoneBricks = reg(sbC);
  const stoneBricksBump = reg(sbBumpC, false);

  // 4. Bedrock (32x32 deep basalt striations)
  const [bedC, bedCtx] = makeCanvas(32);
  const randB = seededRand(404);
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const r = randB();
      bedCtx.fillStyle = r < 0.25 ? '#121822' : r < 0.55 ? '#232e3f' : r < 0.85 ? '#394659' : '#536377';
      bedCtx.fillRect(x, y, 1, 1);
    }
  }
  bedCtx.fillStyle = '#0e131c';
  bedCtx.fillRect(4, 6, 8, 3);
  bedCtx.fillRect(18, 19, 9, 3);
  const bedrock = reg(bedC);

  // 5. Oak Log (32x32 deep bark furrows on side, detailed concentric rings on top)
  const [logSC, logS] = makeCanvas(32);
  const [logTC, logT] = makeCanvas(32);
  const randL = seededRand(505);
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const ridge = x % 6 === 0 || (x % 6 === 3 && y % 9 <= 1);
      const r = randL();
      logS.fillStyle = ridge
        ? '#422c19'
        : x % 6 === 1
          ? '#7f5e3a'
          : r < 0.35
            ? '#593e24'
            : r < 0.78
              ? '#6c4d2e'
              : '#7a5937';
      logS.fillRect(x, y, 1, 1);

      const dist = Math.max(Math.abs(x - 15.5), Math.abs(y - 15.5));
      logT.fillStyle =
        dist > 13
          ? '#47301b'
          : dist > 11
            ? '#644628'
            : dist > 8.5
              ? '#c5a56f'
              : dist > 5.5
                ? '#a17744'
                : dist > 3
                  ? '#be9259'
                  : '#825b30';
      logT.fillRect(x, y, 1, 1);
    }
  }
  const oakLogSide = reg(logSC);
  const oakLogTop = reg(logTC);

  // 6. Quartz (32x32 carved Royal Marble with chamfered frame & fine hairline veining)
  const [qC, qCtx] = makeCanvas(32);
  qCtx.fillStyle = '#f4f0e8';
  qCtx.fillRect(0, 0, 32, 32);
  qCtx.fillStyle = '#dcd5c6';
  qCtx.fillRect(0, 30, 32, 2);
  qCtx.fillRect(30, 0, 2, 32);
  qCtx.fillStyle = '#ffffff';
  qCtx.fillRect(0, 0, 30, 2);
  qCtx.fillRect(0, 0, 2, 30);
  qCtx.fillStyle = '#e4dfd3';
  qCtx.fillRect(5, 5, 22, 22);
  qCtx.fillStyle = '#efeae0';
  qCtx.fillRect(7, 7, 18, 18);
  // Subtle marble vein
  qCtx.fillStyle = '#dcd6c8';
  qCtx.fillRect(9, 12, 6, 1);
  qCtx.fillRect(14, 13, 5, 1);
  qCtx.fillRect(18, 14, 4, 1);
  const quartz = reg(qC);

  // 6b. Base Lantern (32x32 wrought-iron lattice & glowing warm amber hearth core)
  const [lanC, lanCtx] = makeCanvas(32);
  lanCtx.fillStyle = '#182232';
  lanCtx.fillRect(0, 0, 32, 32);
  lanCtx.fillStyle = '#475569';
  lanCtx.fillRect(2, 2, 2, 2);
  lanCtx.fillRect(28, 2, 2, 2);
  lanCtx.fillRect(2, 28, 2, 2);
  lanCtx.fillRect(28, 28, 2, 2);
  lanCtx.fillStyle = '#d97706';
  lanCtx.fillRect(4, 4, 24, 24);
  lanCtx.fillStyle = '#fbbf24';
  lanCtx.fillRect(6, 6, 20, 20);
  lanCtx.fillStyle = '#fef08a';
  lanCtx.fillRect(9, 9, 14, 14);
  lanCtx.fillStyle = '#ffffff';
  lanCtx.fillRect(13, 13, 6, 6);
  lanCtx.fillStyle = '#1e293b';
  lanCtx.fillRect(14, 0, 4, 32);
  lanCtx.fillRect(0, 14, 32, 4);
  lanCtx.fillStyle = '#475569';
  lanCtx.fillRect(15, 0, 1, 32);
  lanCtx.fillRect(0, 15, 32, 1);
  const lantern = reg(lanC);

  // 7. Oak Planks + Wood Bump Map (32x32 timber grain, bevel grooves, knots & pegs)
  const [wC, wCtx] = makeCanvas(32);
  const [wBumpC, wBump] = makeCanvas(32);
  const randW = seededRand(606);
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const plankRow = Math.floor(y / 8);
      const jointX = plankRow === 0 ? 16 : plankRow === 1 ? 6 : plankRow === 2 ? 24 : 12;
      if (y % 8 === 0) {
        wCtx.fillStyle = '#5e3e1e';
        wBump.fillStyle = gVal(35);
      } else if (x === jointX || x === jointX + 1) {
        wCtx.fillStyle = '#684522';
        wBump.fillStyle = gVal(55);
      } else if (y % 8 === 1) {
        wCtx.fillStyle = randW() > 0.35 ? '#cca064' : '#bd8e54';
        wBump.fillStyle = gVal(246);
      } else {
        const grain = ((x + plankRow * 5) % 9 === 0 && randW() > 0.35);
        const r = randW();
        wCtx.fillStyle = grain ? '#8b6335' : r < 0.32 ? '#986e3d' : r < 0.72 ? '#aa7c47' : '#bb8b52';
        wBump.fillStyle = gVal(grain ? 165 : r < 0.45 ? 195 : 225);
      }
      wCtx.fillRect(x, y, 1, 1);
      wBump.fillRect(x, y, 1, 1);
    }
  }
  const wood = reg(wC);
  const woodBump = reg(wBumpC, false);

  // 8. Wool + Fabric Bump + Quilted Bed Blanket (32x32 woven fibers)
  const [woolC, woolCtx] = makeCanvas(32);
  const [fabBumpC, fabBump] = makeCanvas(32);
  const randWl = seededRand(707);
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const r = randWl();
      const weave = (x % 4 === 0 && y % 2 === 0) || (y % 4 === 0 && x % 2 === 1);
      woolCtx.fillStyle = weave
        ? '#d4d4d8'
        : r < 0.25
          ? '#e4e4e7'
          : r < 0.68
            ? '#f4f4f5'
            : '#ffffff';
      woolCtx.fillRect(x, y, 1, 1);
      fabBump.fillStyle = gVal(weave ? 110 : r < 0.5 ? 185 : 230);
      fabBump.fillRect(x, y, 1, 1);
    }
  }
  const wool = reg(woolC);
  const fabricBump = reg(fabBumpC, false);

  // 8b. Quilted Bed Blanket (32x32 neutral white diamond quilt + stitched hem)
  const [bbC, bbCtx] = makeCanvas(32);
  bbCtx.drawImage(woolC, 0, 0);
  bbCtx.fillStyle = '#d4d4d8';
  for (let i = 0; i < 32; i++) {
    bbCtx.fillRect(i, i, 1, 1);
    bbCtx.fillRect(31 - i, i, 1, 1);
    bbCtx.fillRect((i + 16) % 32, i, 1, 1);
    bbCtx.fillRect((31 - i + 16) % 32, i, 1, 1);
  }
  bbCtx.fillStyle = '#ffffff';
  bbCtx.fillRect(0, 0, 32, 3);
  bbCtx.fillRect(0, 29, 32, 3);
  const bedBlanket = reg(bbC);

  // 9. Hardened Clay (32x32 chamfered terracotta)
  const [clayC, clayCtx] = makeCanvas(32);
  const randCl = seededRand(808);
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const r = randCl();
      clayCtx.fillStyle = r < 0.28 ? '#d1cbc5' : r < 0.72 ? '#e2ddd7' : '#efebe6';
      clayCtx.fillRect(x, y, 1, 1);
    }
  }
  clayCtx.fillStyle = 'rgba(0,0,0,0.1)';
  clayCtx.fillRect(0, 30, 32, 2);
  clayCtx.fillRect(30, 0, 2, 32);
  clayCtx.fillStyle = 'rgba(255,255,255,0.28)';
  clayCtx.fillRect(0, 0, 30, 2);
  const clay = reg(clayC);

  // 10. Endstone (32x32 pitted cream craters)
  const [endC, endCtx] = makeCanvas(32);
  const randE = seededRand(909);
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const r = randE();
      endCtx.fillStyle = r < 0.16 ? '#bab679' : r < 0.55 ? '#dfdca0' : r < 0.85 ? '#ebe8b4' : '#f7f5cc';
      endCtx.fillRect(x, y, 1, 1);
    }
  }
  for (const [cx, cy, cw, ch] of [
    [4, 6, 5, 4],
    [18, 4, 4, 4],
    [10, 18, 6, 4],
    [22, 22, 5, 4],
  ]) {
    endCtx.fillStyle = '#c1bd7d';
    endCtx.fillRect(cx, cy, cw, ch);
    endCtx.fillStyle = '#f8f6d2';
    endCtx.fillRect(cx, cy + ch, cw, 1);
  }
  const endstone = reg(endC);

  // 11. Obsidian (32x32 volcanic glass + bright amethyst crystalline veins)
  const [obsC, obsCtx] = makeCanvas(32);
  const randO = seededRand(1010);
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const r = randO();
      obsCtx.fillStyle =
        r < 0.36 ? '#0e0918' : r < 0.7 ? '#1b1230' : r < 0.88 ? '#311f57' : r < 0.96 ? '#53328f' : '#8b5cf6';
      obsCtx.fillRect(x, y, 1, 1);
    }
  }
  obsCtx.fillStyle = '#7c3aed';
  obsCtx.fillRect(5, 6, 5, 2);
  obsCtx.fillRect(8, 8, 4, 2);
  obsCtx.fillRect(19, 20, 5, 2);
  obsCtx.fillRect(22, 22, 4, 2);
  obsCtx.fillStyle = '#ddd6fe';
  obsCtx.fillRect(6, 6, 2, 1);
  obsCtx.fillRect(20, 20, 2, 1);
  const obsidian = reg(obsC);

  // 12. Blast-Proof Glass (32x32 crisp corner rivets + frosted bevel + sheen streaks)
  const [glC, glCtx] = makeCanvas(32);
  glCtx.fillStyle = 'rgba(186, 230, 253, 0.22)';
  glCtx.fillRect(0, 0, 32, 32);
  glCtx.strokeStyle = '#e0f2fe';
  glCtx.lineWidth = 2;
  glCtx.strokeRect(1, 1, 30, 30);
  glCtx.fillStyle = '#93c5fd';
  glCtx.fillRect(3, 3, 2, 2);
  glCtx.fillRect(27, 3, 2, 2);
  glCtx.fillRect(3, 27, 2, 2);
  glCtx.fillRect(27, 27, 2, 2);
  glCtx.fillStyle = 'rgba(255,255,255,0.85)';
  glCtx.fillRect(6, 6, 4, 2);
  glCtx.fillRect(4, 8, 4, 2);
  glCtx.fillRect(19, 22, 5, 2);
  glCtx.fillRect(22, 20, 4, 2);
  const glass = reg(glC);

  // 13. Ladder
  const [ladC, ladCtx] = makeCanvas(16);
  ladCtx.clearRect(0, 0, 16, 16);
  ladCtx.fillStyle = '#7c4e24';
  ladCtx.fillRect(2, 0, 2, 16);
  ladCtx.fillRect(12, 0, 2, 16);
  for (const ry of [2, 6, 10, 14]) {
    ladCtx.fillStyle = '#b47c44';
    ladCtx.fillRect(1, ry, 14, 1);
    ladCtx.fillStyle = '#8b5a2b';
    ladCtx.fillRect(1, ry + 1, 14, 1);
  }
  const ladder = reg(ladC);

  // Shared Metal & Crystal Bump Maps (32x32)
  const [metBumpC, metBump] = makeCanvas(32);
  metBump.fillStyle = gVal(215);
  metBump.fillRect(0, 0, 32, 32);
  metBump.fillStyle = gVal(85);
  metBump.fillRect(0, 0, 32, 2);
  metBump.fillRect(0, 30, 32, 2);
  metBump.fillRect(0, 0, 2, 32);
  metBump.fillRect(30, 0, 2, 32);
  metBump.fillStyle = gVal(140);
  metBump.fillRect(5, 5, 22, 22);
  metBump.fillStyle = gVal(240);
  metBump.fillRect(7, 7, 18, 18);
  const metalBump = reg(metBumpC, false);

  const [cryBumpC, cryBump] = makeCanvas(32);
  const randCry = seededRand(1122);
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const diag = Math.abs((x - y + 32) % 16 - 8);
      const val = Math.max(90, Math.min(250, 140 + diag * 11 + Math.round((randCry() - 0.5) * 30)));
      cryBump.fillStyle = gVal(val);
      cryBump.fillRect(x, y, 1, 1);
    }
  }
  const crystalBump = reg(cryBumpC, false);

  // 14. Diamond Block, Emerald Block & Authentic Minecraft Ore Blocks (32x32 faceted shine)
  const [diaC, diaCtx] = makeCanvas(32);
  diaCtx.fillStyle = '#0d9488';
  diaCtx.fillRect(0, 0, 32, 32);
  diaCtx.fillStyle = '#2dd4bf';
  diaCtx.fillRect(2, 2, 28, 28);
  diaCtx.fillStyle = '#67e8f9';
  diaCtx.fillRect(4, 4, 24, 24);
  diaCtx.fillStyle = '#22d3ee';
  diaCtx.fillRect(8, 8, 16, 16);
  diaCtx.fillStyle = '#cffafe';
  diaCtx.fillRect(5, 5, 9, 3);
  diaCtx.fillRect(5, 5, 3, 9);
  diaCtx.fillRect(19, 20, 7, 5);
  diaCtx.fillStyle = '#ffffff';
  diaCtx.fillRect(6, 6, 4, 2);
  diaCtx.fillRect(22, 22, 2, 2);
  diaCtx.strokeStyle = '#0f766e';
  diaCtx.lineWidth = 2;
  diaCtx.strokeRect(1, 1, 30, 30);
  const diamondBlock = reg(diaC);

  const [emC, emCtx] = makeCanvas(32);
  emCtx.fillStyle = '#047857';
  emCtx.fillRect(0, 0, 32, 32);
  emCtx.fillStyle = '#10b981';
  emCtx.fillRect(2, 2, 28, 28);
  emCtx.fillStyle = '#34d399';
  emCtx.fillRect(4, 4, 24, 24);
  emCtx.fillStyle = '#059669';
  emCtx.fillRect(8, 8, 16, 16);
  emCtx.fillStyle = '#a7f3d0';
  emCtx.fillRect(6, 6, 8, 3);
  emCtx.fillRect(6, 6, 3, 8);
  emCtx.fillRect(18, 18, 6, 6);
  emCtx.fillStyle = '#ffffff';
  emCtx.fillRect(7, 7, 3, 2);
  emCtx.fillRect(20, 20, 2, 2);
  emCtx.strokeStyle = '#064e3b';
  emCtx.lineWidth = 2;
  emCtx.strokeRect(1, 1, 30, 30);
  const emeraldBlock = reg(emC);

  const paintStoneBase32 = (ctx: CanvasRenderingContext2D, seedNum: number) => {
    const rnd = seededRand(seedNum);
    for (let y = 0; y < 32; y++) {
      for (let x = 0; x < 32; x++) {
        const r = rnd();
        ctx.fillStyle = r < 0.22 ? '#6b7280' : r < 0.62 ? '#7f8793' : r < 0.88 ? '#919aa6' : '#9ca5b1';
        ctx.fillRect(x, y, 1, 1);
      }
    }
    ctx.fillStyle = '#555d68';
    ctx.fillRect(4, 3, 5, 2);
    ctx.fillRect(20, 26, 7, 2);
    ctx.fillRect(2, 18, 2, 6);
  };

  // 14b. Iron Ore (32x32)
  const [irOreC, irOreCtx] = makeCanvas(32);
  paintStoneBase32(irOreCtx, 1811);
  for (const [ox, oy, w, h] of [
    [4, 6, 7, 5],
    [18, 4, 8, 4],
    [12, 14, 9, 6],
    [4, 22, 6, 5],
    [20, 21, 7, 6],
  ]) {
    irOreCtx.fillStyle = '#474f5c';
    irOreCtx.fillRect(ox - 1, oy - 1, w + 2, h + 2);
    irOreCtx.fillStyle = '#b48363';
    irOreCtx.fillRect(ox, oy, w, h);
    irOreCtx.fillStyle = '#e4bc9f';
    irOreCtx.fillRect(ox, oy, Math.max(2, w - 2), Math.max(2, h - 2));
    irOreCtx.fillStyle = '#fae5d3';
    irOreCtx.fillRect(ox, oy, 2, 2);
  }
  const ironOre = reg(irOreC);

  // 14c. Gold Ore (32x32)
  const [auOreC, auOreCtx] = makeCanvas(32);
  paintStoneBase32(auOreCtx, 1822);
  for (const [ox, oy, w, h] of [
    [5, 4, 6, 5],
    [19, 6, 8, 5],
    [10, 14, 8, 6],
    [4, 21, 7, 4],
    [20, 20, 6, 7],
  ]) {
    auOreCtx.fillStyle = '#47505e';
    auOreCtx.fillRect(ox - 1, oy - 1, w + 2, h + 2);
    auOreCtx.fillStyle = '#b45309';
    auOreCtx.fillRect(ox, oy, w, h);
    auOreCtx.fillStyle = '#facc15';
    auOreCtx.fillRect(ox, oy, Math.max(2, w - 2), Math.max(2, h - 2));
    auOreCtx.fillStyle = '#fef9c3';
    auOreCtx.fillRect(ox, oy, 2, 2);
  }
  const goldOre = reg(auOreC);

  // 14d. Diamond Ore (32x32)
  const [diaOreC, diaOreCtx] = makeCanvas(32);
  paintStoneBase32(diaOreCtx, 1833);
  for (const [ox, oy, w, h] of [
    [4, 4, 6, 6],
    [20, 6, 7, 5],
    [12, 12, 8, 8],
    [4, 20, 6, 6],
    [20, 21, 6, 6],
  ]) {
    diaOreCtx.fillStyle = '#3f4756';
    diaOreCtx.fillRect(ox - 1, oy - 1, w + 2, h + 2);
    diaOreCtx.fillStyle = '#0891b2';
    diaOreCtx.fillRect(ox, oy, w, h);
    diaOreCtx.fillStyle = '#22d3ee';
    diaOreCtx.fillRect(ox, oy, Math.max(2, w - 2), Math.max(2, h - 2));
    diaOreCtx.fillStyle = '#cffafe';
    diaOreCtx.fillRect(ox, oy, 3, 2);
    diaOreCtx.fillStyle = '#ffffff';
    diaOreCtx.fillRect(ox, oy, 2, 1);
  }
  const diamondOre = reg(diaOreC);

  // 14e. Emerald Ore (32x32)
  const [emOreC, emOreCtx] = makeCanvas(32);
  paintStoneBase32(emOreCtx, 1844);
  for (const [ox, oy, w, h] of [
    [6, 4, 6, 7],
    [19, 6, 6, 6],
    [12, 14, 7, 7],
    [4, 21, 6, 6],
    [21, 19, 6, 7],
  ]) {
    emOreCtx.fillStyle = '#3f4756';
    emOreCtx.fillRect(ox - 1, oy - 1, w + 2, h + 2);
    emOreCtx.fillStyle = '#047857';
    emOreCtx.fillRect(ox, oy, w, h);
    emOreCtx.fillStyle = '#10b981';
    emOreCtx.fillRect(ox, oy, Math.max(2, w - 2), Math.max(2, h - 2));
    emOreCtx.fillStyle = '#a7f3d0';
    emOreCtx.fillRect(ox, oy, 2, 3);
    emOreCtx.fillStyle = '#ffffff';
    emOreCtx.fillRect(ox, oy, 2, 1);
  }
  const emeraldOre = reg(emOreC);

  // 14f. Biome Architectural Blocks (32x32 Glacier, Sunstone, End Purpur, Nether Caldera)
  const [snowC, snowCtx] = makeCanvas(32);
  const randSn = seededRand(1901);
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const r = randSn();
      snowCtx.fillStyle = r < 0.2 ? '#dbeafe' : r < 0.55 ? '#eff6ff' : r < 0.86 ? '#f8fafc' : '#ffffff';
      snowCtx.fillRect(x, y, 1, 1);
    }
  }
  snowCtx.fillStyle = '#bfdbfe';
  snowCtx.fillRect(0, 30, 32, 2);
  const snowBlock = reg(snowC);

  const [pIceC, pIceCtx] = makeCanvas(32);
  const randPI = seededRand(1902);
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const r = randPI();
      pIceCtx.fillStyle = r < 0.22 ? '#60a5fa' : r < 0.58 ? '#7dd3fc' : r < 0.85 ? '#93c5fd' : '#bae6fd';
      pIceCtx.fillRect(x, y, 1, 1);
    }
  }
  pIceCtx.fillStyle = '#e0f2fe';
  pIceCtx.fillRect(4, 4, 8, 2);
  pIceCtx.fillRect(6, 6, 6, 2);
  pIceCtx.fillRect(18, 20, 8, 2);
  pIceCtx.fillRect(20, 22, 6, 2);
  const packedIce = reg(pIceC);

  const [ibC, ibCtx] = makeCanvas(32);
  const randIB = seededRand(1903);
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const r = randIB();
      ibCtx.fillStyle = r < 0.25 ? '#93c5fd' : r < 0.7 ? '#bae6fd' : '#e0f2fe';
      ibCtx.fillRect(x, y, 1, 1);
    }
  }
  ibCtx.fillStyle = '#2563eb';
  ibCtx.fillRect(0, 14, 32, 2);
  ibCtx.fillRect(0, 30, 32, 2);
  ibCtx.fillRect(14, 0, 2, 16);
  ibCtx.fillRect(30, 16, 2, 16);
  ibCtx.fillStyle = '#ffffff';
  ibCtx.fillRect(0, 0, 14, 2);
  ibCtx.fillRect(16, 0, 16, 2);
  ibCtx.fillRect(0, 16, 30, 2);
  const iceBricks = reg(ibC);

  const [sandC, sandCtx] = makeCanvas(32);
  const randSd = seededRand(1904);
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const r = randSd();
      const band = y <= 5 ? 0.16 : y === 6 || y === 7 ? -0.22 : 0;
      const v = r + band;
      sandCtx.fillStyle = v < 0.24 ? '#c79c59' : v < 0.62 ? '#deb978' : v < 0.88 ? '#ebd098' : '#f7e4b6';
      sandCtx.fillRect(x, y, 1, 1);
    }
  }
  sandCtx.fillStyle = '#a87636';
  sandCtx.fillRect(0, 6, 32, 2);
  sandCtx.fillRect(0, 22, 32, 2);
  sandCtx.fillStyle = '#f9ebc9';
  sandCtx.fillRect(0, 0, 32, 2);
  const sandstone = reg(sandC);

  const [rsC, rsCtx] = makeCanvas(32);
  const randRS = seededRand(1905);
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const r = randRS();
      rsCtx.fillStyle = r < 0.25 ? '#9a3412' : r < 0.68 ? '#c2410c' : '#ea580c';
      rsCtx.fillRect(x, y, 1, 1);
    }
  }
  rsCtx.fillStyle = '#7c2d12';
  rsCtx.fillRect(0, 14, 32, 2);
  rsCtx.fillRect(0, 30, 32, 2);
  rsCtx.fillRect(14, 0, 2, 16);
  rsCtx.fillRect(30, 16, 2, 16);
  rsCtx.fillStyle = '#fdba74';
  rsCtx.fillRect(0, 0, 14, 2);
  rsCtx.fillRect(16, 0, 16, 2);
  rsCtx.fillRect(0, 16, 30, 2);
  const redSandstone = reg(rsC);

  const [auBlkC, auBlkCtx] = makeCanvas(32);
  auBlkCtx.fillStyle = '#eab308';
  auBlkCtx.fillRect(0, 0, 32, 32);
  auBlkCtx.fillStyle = '#fef08a';
  auBlkCtx.fillRect(0, 0, 30, 2);
  auBlkCtx.fillRect(0, 0, 2, 30);
  auBlkCtx.fillRect(6, 6, 20, 20);
  auBlkCtx.fillStyle = '#fde047';
  auBlkCtx.fillRect(8, 8, 16, 16);
  auBlkCtx.fillStyle = '#ffffff';
  auBlkCtx.fillRect(8, 8, 4, 4);
  auBlkCtx.fillStyle = '#a16207';
  auBlkCtx.fillRect(0, 30, 32, 2);
  auBlkCtx.fillRect(30, 0, 2, 32);
  auBlkCtx.strokeStyle = '#854d0e';
  auBlkCtx.lineWidth = 2;
  auBlkCtx.strokeRect(1, 1, 30, 30);
  const goldBlock = reg(auBlkC);

  const [purC, purCtx] = makeCanvas(32);
  const randPr = seededRand(1906);
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const r = randPr();
      purCtx.fillStyle = r < 0.25 ? '#7e3f8f' : r < 0.7 ? '#a864b8' : '#c084cf';
      purCtx.fillRect(x, y, 1, 1);
    }
  }
  purCtx.fillStyle = '#582468';
  purCtx.fillRect(0, 14, 32, 2);
  purCtx.fillRect(0, 30, 32, 2);
  purCtx.fillRect(14, 0, 2, 32);
  purCtx.fillRect(30, 0, 2, 32);
  purCtx.fillStyle = '#e4b7f0';
  purCtx.fillRect(0, 0, 14, 2);
  purCtx.fillRect(16, 0, 14, 2);
  purCtx.fillRect(0, 16, 14, 2);
  purCtx.fillRect(16, 16, 14, 2);
  const purpurBlock = reg(purC);

  const [nbC, nbCtx] = makeCanvas(32);
  const randNB = seededRand(1907);
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const r = randNB();
      nbCtx.fillStyle = r < 0.3 ? '#281319' : r < 0.72 ? '#3d1c24' : '#532530';
      nbCtx.fillRect(x, y, 1, 1);
    }
  }
  nbCtx.fillStyle = '#15080c';
  for (const ry of [6, 14, 22, 30]) {
    nbCtx.fillRect(0, ry, 32, 2);
  }
  nbCtx.fillRect(14, 0, 2, 8);
  nbCtx.fillRect(6, 8, 2, 8);
  nbCtx.fillRect(22, 16, 2, 8);
  nbCtx.fillRect(10, 24, 2, 8);
  const netherBricks = reg(nbC);

  const [magC, magCtx] = makeCanvas(32);
  const [magEmC, magEmCtx] = makeCanvas(32);
  magEmCtx.fillStyle = '#000000';
  magEmCtx.fillRect(0, 0, 32, 32);
  const randMg = seededRand(1908);
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const r = randMg();
      magCtx.fillStyle = r < 0.4 ? '#1f1112' : r < 0.78 ? '#3b1817' : '#572219';
      magCtx.fillRect(x, y, 1, 1);
    }
  }
  for (const [vx, vy, vw, vh] of [
    [4, 4, 6, 2],
    [8, 6, 4, 4],
    [20, 2, 4, 6],
    [12, 12, 8, 4],
    [18, 16, 6, 2],
    [4, 20, 6, 4],
    [22, 24, 6, 4],
    [10, 26, 4, 4],
  ]) {
    magCtx.fillStyle = '#f97316';
    magCtx.fillRect(vx, vy, vw, vh);
    magCtx.fillStyle = '#fde047';
    magCtx.fillRect(vx, vy, Math.max(2, vw - 2), 2);
    magEmCtx.fillStyle = '#ea580c';
    magEmCtx.fillRect(vx, vy, vw, vh);
    magEmCtx.fillStyle = '#facc15';
    magEmCtx.fillRect(vx, vy, Math.max(2, vw - 2), 2);
  }
  const magmaBlock = reg(magC);
  const magmaEmissive = reg(magEmC);

  // 14g. Hypixel Forge Hearth Block (32x32 riveted steel frame + bright molten grates)
  const [fgC, fgCtx] = makeCanvas(32);
  const [fgEmC, fgEmCtx] = makeCanvas(32);
  fgEmCtx.fillStyle = '#000000';
  fgEmCtx.fillRect(0, 0, 32, 32);
  const randFG = seededRand(1855);
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const r = randFG();
      fgCtx.fillStyle = r < 0.35 ? '#1f2937' : r < 0.72 ? '#334155' : '#475569';
      fgCtx.fillRect(x, y, 1, 1);
    }
  }
  fgCtx.strokeStyle = '#94a3b8';
  fgCtx.lineWidth = 2;
  fgCtx.strokeRect(1, 1, 30, 30);
  fgCtx.fillStyle = '#cbd5e1';
  for (const [rx, ry] of [
    [3, 3],
    [27, 3],
    [3, 27],
    [27, 27],
  ]) {
    fgCtx.fillRect(rx, ry, 2, 2);
  }
  fgCtx.fillStyle = '#0f172a';
  fgCtx.fillRect(6, 6, 20, 20);
  for (const gy of [8, 14, 20]) {
    fgCtx.fillStyle = '#ea580c';
    fgCtx.fillRect(8, gy, 16, 4);
    fgCtx.fillStyle = '#facc15';
    fgCtx.fillRect(10, gy + 1, 12, 2);
    fgCtx.fillStyle = '#fef9c3';
    fgCtx.fillRect(14, gy + 1, 4, 2);

    fgEmCtx.fillStyle = '#ea580c';
    fgEmCtx.fillRect(8, gy, 16, 4);
    fgEmCtx.fillStyle = '#fde047';
    fgEmCtx.fillRect(10, gy + 1, 12, 2);
  }
  const forgeBlock = reg(fgC);
  const forgeEmissive = reg(fgEmC);

  // 15. TNT
  const [tntSC, tntS] = makeCanvas(16);
  tntS.fillStyle = '#dc2626';
  tntS.fillRect(0, 0, 16, 16);
  tntS.fillStyle = '#b91c1c';
  for (let x = 0; x < 16; x += 3) {
    tntS.fillRect(x, 0, 1, 16);
  }
  tntS.fillStyle = '#f8fafc';
  tntS.fillRect(0, 5, 16, 6);
  tntS.fillStyle = '#0f172a';
  // Pixel "TNT"
  tntS.fillRect(2, 6, 3, 1); tntS.fillRect(3, 7, 1, 3);
  tntS.fillRect(6, 6, 1, 4); tntS.fillRect(7, 7, 1, 1); tntS.fillRect(8, 8, 1, 1); tntS.fillRect(9, 6, 1, 4);
  tntS.fillRect(11, 6, 3, 1); tntS.fillRect(12, 7, 1, 3);
  const tntSide = reg(tntSC);

  const [tntTC, tntT] = makeCanvas(16);
  tntT.fillStyle = '#991b1b';
  tntT.fillRect(0, 0, 16, 16);
  tntT.fillStyle = '#334155';
  tntT.fillRect(5, 5, 6, 6);
  tntT.fillStyle = '#fde047';
  tntT.fillRect(7, 7, 2, 2);
  const tntTop = reg(tntTC);

  // 16. Villager Pixel-Art Textures
  const [vSkinC, vSkin] = makeCanvas(16);
  const randVS = seededRand(1212);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const r = randVS();
      vSkin.fillStyle = r < 0.25 ? '#c6895e' : r < 0.72 ? '#d5996e' : '#e0a97f';
      vSkin.fillRect(x, y, 1, 1);
    }
  }
  const villagerSkin = reg(vSkinC);

  const [vFaceC, vFace] = makeCanvas(16);
  vFace.drawImage(vSkinC, 0, 0);
  // Subtle forehead & cheek pixel shadows
  vFace.fillStyle = '#bc7e53';
  vFace.fillRect(0, 0, 16, 2);
  vFace.fillRect(0, 2, 1, 14);
  vFace.fillRect(15, 2, 1, 14);
  vFace.fillRect(6, 13, 4, 1); // mouth line
  // Unibrow
  vFace.fillStyle = '#3b2314';
  vFace.fillRect(2, 4, 12, 2);
  vFace.fillRect(6, 5, 4, 2);
  // White sclera + emerald green Minecraft Villager eyes
  vFace.fillStyle = '#f8fafc';
  vFace.fillRect(3, 6, 3, 2);
  vFace.fillRect(10, 6, 3, 2);
  vFace.fillStyle = '#16a34a';
  vFace.fillRect(4, 6, 2, 2);
  vFace.fillRect(10, 6, 2, 2);
  vFace.fillStyle = '#064e3b';
  vFace.fillRect(4, 6, 1, 1);
  vFace.fillRect(11, 6, 1, 1);
  const villagerFace = reg(vFaceC);

  // Item Shopkeeper Coat & Apron
  const [vsRC, vsR] = makeCanvas(16);
  const randSR = seededRand(1313);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const r = randSR();
      vsR.fillStyle = r < 0.25 ? '#6e1912' : r < 0.7 ? '#882118' : '#9c2b20';
      vsR.fillRect(x, y, 1, 1);
    }
  }
  vsR.fillStyle = '#f59e0b';
  vsR.fillRect(0, 14, 16, 2); // gold bottom hem trim
  vsR.fillStyle = '#45120d';
  vsR.fillRect(7, 0, 2, 14); // coat seam
  const villagerShopRobe = reg(vsRC);

  const [vsAC, vsA] = makeCanvas(16);
  const randSA = seededRand(1414);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const r = randSA();
      vsA.fillStyle = r < 0.3 ? '#d6c39c' : r < 0.75 ? '#e6d5b2' : '#f2e5ca';
      vsA.fillRect(x, y, 1, 1);
    }
  }
  vsA.fillStyle = '#b45309';
  vsA.fillRect(0, 0, 16, 1);
  vsA.fillRect(2, 10, 5, 4); // merchant pouch
  vsA.fillStyle = '#facc15';
  vsA.fillRect(4, 11, 1, 1);
  const villagerShopApron = reg(vsAC);

  // Upgrades Villager Coat & Apron
  const [vuRC, vuR] = makeCanvas(16);
  const randUR = seededRand(1515);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const r = randUR();
      vuR.fillStyle = r < 0.25 ? '#0b3c4d' : r < 0.7 ? '#0f5168' : '#166884';
      vuR.fillRect(x, y, 1, 1);
    }
  }
  vuR.fillStyle = '#38bdf8';
  vuR.fillRect(0, 14, 16, 2); // cyan rune trim
  vuR.fillStyle = '#082c38';
  vuR.fillRect(7, 0, 2, 14);
  const villagerUpgradeRobe = reg(vuRC);

  const [vuAC, vuA] = makeCanvas(16);
  const randUA = seededRand(1616);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const r = randUA();
      vuA.fillStyle = r < 0.3 ? '#1e293b' : r < 0.75 ? '#293548' : '#334155';
      vuA.fillRect(x, y, 1, 1);
    }
  }
  vuA.fillStyle = '#38bdf8';
  vuA.fillRect(3, 3, 10, 1);
  vuA.fillRect(6, 7, 4, 4); // diamond rune emblem
  vuA.fillStyle = '#bae6fd';
  vuA.fillRect(7, 8, 2, 2);
  const villagerUpgradeApron = reg(vuAC);

  // Straw Hat weave
  const [hatC, hatCtx] = makeCanvas(16);
  const randH = seededRand(1717);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const weave = (x + y) % 2 === 0;
      hatCtx.fillStyle = weave ? (randH() > 0.5 ? '#e7bf58' : '#dab046') : '#c99c34';
      hatCtx.fillRect(x, y, 1, 1);
    }
  }
  const villagerHatStraw = reg(hatC);

  // 17. Crack Stages (4 stages for progressive mining overlay)
  const crackStages: THREE.CanvasTexture[] = [];
  for (let stage = 1; stage <= 4; stage++) {
    const [crC, crCtx] = makeCanvas(16);
    crCtx.clearRect(0, 0, 16, 16);
    crCtx.fillStyle = 'rgba(0,0,0,0.68)';
    for (let i = 0; i < stage * 7; i++) {
      const px = Math.floor(seededRand(stage * 97 + i)() * 14) + 1;
      const py = Math.floor(seededRand(stage * 53 + i)() * 14) + 1;
      crCtx.fillRect(px, py, 2, 1);
      crCtx.fillRect(px, py, 1, 2);
    }
    crackStages.push(reg(crC));
  }

  // 18. Minecraft Steve & Alex Classic Pixel-Art Skins
  const paintGrid = (
    w: number,
    h: number,
    rows: string[],
    palette: Record<string, string>,
  ): THREE.CanvasTexture => {
    const [cv, ctx] = makeCanvas(w, h);
    for (let y = 0; y < h; y++) {
      const row = rows[y] ?? '';
      for (let x = 0; x < w; x++) {
        const ch = row[x] ?? '.';
        ctx.fillStyle = palette[ch] ?? '#ff00ff';
        ctx.fillRect(x, y, 1, 1);
      }
    }
    return reg(cv);
  };

  const stevePalette: Record<string, string> = {
    h: '#2f1d12', // dark brown hair
    H: '#3a2417', // hair highlight
    s: '#c48d68', // steve tan skin
    S: '#b47c58', // steve shadow skin
    n: '#996244', // steve nose bridge
    w: '#ffffff', // white sclera
    e: '#4a379a', // steve indigo-blue eye
    b: '#3b2316', // beard dark
    m: '#7c4c34', // mouth
    t: '#00a8a8', // classic cyan shirt
    T: '#009393', // cyan shirt shade
    c: '#0ebbbb', // cyan shirt highlight
    j: '#34308a', // indigo jeans
    J: '#29256e', // jeans shade
    k: '#52525c', // grey shoes
    K: '#3a3a42', // dark sole
  };

  const steveSkin = paintGrid(
    4,
    6,
    ['sSsS', 'ssSs', 'SsSs', 'ssSs', 'sSss', 'SsSs'],
    stevePalette,
  );
  const steveHair = paintGrid(
    8,
    8,
    [
      'hHhHhHhh',
      'HhHhHhHh',
      'hhHhHhhH',
      'HhhhHhHh',
      'hhHhHhhh',
      'HhHhhhHh',
      'hhhHhHhH',
      'hHhHhhhH',
    ],
    stevePalette,
  );
  const steveFace = paintGrid(
    8,
    8,
    [
      'hHhHhHhh',
      'HhHhHhHh',
      'hssssssH',
      'ssSssSss',
      'swewswew',
      'sssnhsss'.replace('nh', 'nn'),
      'ssbmmbss',
      'ssbbbbss',
    ],
    stevePalette,
  );
  // +X side: left (u=0..4) is +Z BACK hair, right (u=5..7) is -Z FRONT skin
  const steveHeadSideRight = paintGrid(
    8,
    8,
    [
      'hHhHhHhh',
      'HhHhHhHh',
      'hHhHhhsS',
      'hHhhssSs',
      'hhhsSsss',
      'hHssssSs',
      'hhsSssss',
      'ssssssss',
    ],
    stevePalette,
  );
  // -X side: left (u=0..2) is -Z FRONT skin, right (u=3..7) is +Z BACK hair
  const steveHeadSideLeft = paintGrid(
    8,
    8,
    [
      'hHhHhHhh',
      'HhHhHhHh',
      'SshHhHhH',
      'sSsshhHh',
      'sssSshhh',
      'sSssssHh',
      'ssssSshh',
      'ssssssss',
    ],
    stevePalette,
  );
  const steveTorsoFront = paintGrid(
    8,
    12,
    [
      'ttssSstt',
      'tttSsttt',
      'tccttcct',
      'tcttttct',
      'ttTttTtt',
      'tcttttct',
      'ttTttTtt',
      'tttttttt',
      'tTttttTt',
      'ttTttTtt',
      'jJttttJj',
      'jJjJJjJj',
    ],
    stevePalette,
  );
  const steveTorsoBack = paintGrid(
    8,
    12,
    [
      'tTttttTt',
      'tttttttt',
      'tccttcct',
      'tttTtttt',
      'tTttttTt',
      'ttttTttt',
      'tTttttTt',
      'ttttTttt',
      'ttTttTtt',
      'tTttttTt',
      'jjTttTjj',
      'jJjJJjJj',
    ],
    stevePalette,
  );
  const steveTorsoSide = paintGrid(
    4,
    12,
    [
      'tTtt',
      'tttt',
      'tcct',
      'ttTt',
      'tTtt',
      'tttt',
      'ttTt',
      'tTtt',
      'tttt',
      'ttTt',
      'jtTj',
      'jJjJ',
    ],
    stevePalette,
  );
  const steveSleeve = paintGrid(
    4,
    6,
    ['tTtt', 'tcct', 'ttTt', 'tTtt', 'sSsS', 'ssSs'],
    stevePalette,
  );
  const stevePants = paintGrid(
    4,
    12,
    [
      'jJjJ',
      'jjJj',
      'JjJj',
      'jJjj',
      'jjJj',
      'JjJj',
      'jJjj',
      'jjJj',
      'JjjJ',
      'kKkK',
      'kkKk',
      'KKKK',
    ],
    stevePalette,
  );

  const alexPalette: Record<string, string> = {
    h: '#c75e24', // ginger hair
    H: '#dc7331', // bright ginger highlight
    d: '#9f4416', // deep ginger shade
    s: '#f4c9a6', // alex fair skin
    S: '#e6b793', // alex skin shade
    n: '#dda983', // nose
    w: '#ffffff', // white sclera
    e: '#3f7f24', // alex emerald green eye
    l: '#d18175', // soft lips
    g: '#5b8534', // alex mossy green tunic
    G: '#6e9c40', // tunic highlight
    v: '#476a26', // tunic shade
    u: '#dce0c6', // cream undershirt V-neck
    z: '#4a301a', // leather belt
    y: '#caa340', // gold buckle
    p: '#493b32', // brown leggings
    P: '#3a2e26', // leggings shade
    k: '#31231b', // dark boots
    K: '#5a4130', // boot cuff
  };

  const alexSkin = paintGrid(
    4,
    6,
    ['sSsS', 'ssSs', 'SsSs', 'ssSs', 'sSss', 'SsSs'],
    alexPalette,
  );
  const alexHair = paintGrid(
    8,
    8,
    [
      'hHhHhHdh',
      'HhHhHhHh',
      'dhHhHhhH',
      'HhdhHhHh',
      'hhHhHdhh',
      'HhHhdhHh',
      'dhhHhHhH',
      'hHhHdhhH',
    ],
    alexPalette,
  );
  const alexFace = paintGrid(
    8,
    8,
    [
      'hHhHhHdh',
      'HHHhhdhh',
      'hHssssHh',
      'Hsssssss',
      'swewswew',
      'sssnnsss',
      'sssllsss',
      'ssSssSss',
    ],
    alexPalette,
  );
  // +X side: left (u=0..4) is +Z BACK hair, right (u=5..7) is -Z FRONT skin
  const alexHeadSideRight = paintGrid(
    8,
    8,
    [
      'hHhHhHdh',
      'HhHhHhHh',
      'dHhHhhsS',
      'hHhhHsss',
      'hHhhhsSs',
      'dhHhssss',
      'hHhhssSs',
      'hHhsssss',
    ],
    alexPalette,
  );
  // -X side: left (u=0..2) is -Z FRONT skin, right (u=3..7) is +Z BACK hair
  const alexHeadSideLeft = paintGrid(
    8,
    8,
    [
      'hHhHhHdh',
      'HhHhHhHh',
      'SshHhHhd',
      'sssHhHhh',
      'sSshhhHh',
      'sssshHhd',
      'sSsshhHh',
      'ssssshHh',
    ],
    alexPalette,
  );
  const alexTorsoFront = paintGrid(
    8,
    12,
    [
      'gguuUugg',
      'gggUuggg',
      'gGGggGGg',
      'gGggggGg',
      'ggvggvgg',
      'gGggggGg',
      'ggvggvgg',
      'gggggggg',
      'gvggggvg',
      'zzzyyzzz',
      'ggvggvgg',
      'vGGggGGv',
    ],
    alexPalette,
  );
  const alexTorsoBack = paintGrid(
    8,
    12,
    [
      'gvggggvg',
      'gggggggg',
      'gGGggGGg',
      'gggvhggg'.replace('h', 'g'),
      'gvggggvg',
      'ggggvggg',
      'gvggggvg',
      'gggggggg',
      'ggvggvgg',
      'zzzzzzzz',
      'ggvggvgg',
      'vGGggGGv',
    ],
    alexPalette,
  );
  const alexTorsoSide = paintGrid(
    4,
    12,
    [
      'gvgg',
      'gggg',
      'gGGg',
      'ggvg',
      'gvgg',
      'gggg',
      'ggvg',
      'gvgg',
      'gggg',
      'zzzz',
      'gvgg',
      'vGGv',
    ],
    alexPalette,
  );
  const alexSleeve = paintGrid(
    4,
    6,
    ['gvgg', 'gGGg', 'ggvg', 'gvgg', 'sSsS', 'ssSs'],
    alexPalette,
  );
  const alexPants = paintGrid(
    4,
    12,
    [
      'pPpP',
      'ppPp',
      'PpPp',
      'pPpp',
      'ppPp',
      'PpPp',
      'pPpp',
      'KKKK',
      'kKkK',
      'kkKk',
      'kKkK',
      'kkkk',
    ],
    alexPalette,
  );

  return {
    grassTop,
    grassSide,
    dirtBottom,
    stone,
    stoneBricks,
    bedrock,
    oakLogSide,
    oakLogTop,
    quartz,
    lantern,
    wood,
    wool,
    bedBlanket,
    clay,
    endstone,
    obsidian,
    glass,
    ladder,
    diamondBlock,
    emeraldBlock,
    ironOre,
    goldOre,
    diamondOre,
    emeraldOre,
    forgeBlock,
    forgeEmissive,
    snowBlock,
    packedIce,
    iceBricks,
    sandstone,
    redSandstone,
    goldBlock,
    purpurBlock,
    netherBricks,
    magmaBlock,
    magmaEmissive,
    tntSide,
    tntTop,
    stoneBump,
    stoneBricksBump,
    woodBump,
    fabricBump,
    metalBump,
    crystalBump,
    villagerSkin,
    villagerFace,
    villagerShopRobe,
    villagerShopApron,
    villagerUpgradeRobe,
    villagerUpgradeApron,
    villagerHatStraw,
    steveSkin,
    steveHair,
    steveFace,
    steveHeadSideRight,
    steveHeadSideLeft,
    steveTorsoFront,
    steveTorsoBack,
    steveTorsoSide,
    steveSleeve,
    stevePants,
    alexSkin,
    alexHair,
    alexFace,
    alexHeadSideRight,
    alexHeadSideLeft,
    alexTorsoFront,
    alexTorsoBack,
    alexTorsoSide,
    alexSleeve,
    alexPants,
    crackStages,
    all,
  };
}
