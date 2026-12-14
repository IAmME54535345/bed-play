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

  // 1. Grass Top (lush layered pixel blades & subtle highlights)
  const [gTopC, gTop] = makeCanvas(16);
  const randG = seededRand(101);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const r = randG();
      const cluster = ((x * 3 + y * 5) % 7 === 0) && r > 0.45;
      gTop.fillStyle = cluster
        ? '#86e266'
        : r < 0.22
          ? '#469c35'
          : r < 0.58
            ? '#57b340'
            : r < 0.86
              ? '#6ac44e'
              : '#7bd45e';
      gTop.fillRect(x, y, 1, 1);
    }
  }
  const grassTop = reg(gTopC);

  // 2. Grass Side & Dirt Bottom (pebbled dirt + organic overhanging grass lip + under-lip shadow)
  const [gSideC, gSide] = makeCanvas(16);
  const [dirtC, dirt] = makeCanvas(16);
  const randD = seededRand(202);
  const overhangHeights = [3, 4, 3, 2, 3, 4, 5, 3, 2, 3, 4, 4, 3, 2, 3, 4];
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const r = randD();
      const isPebble = r > 0.91;
      const dCol = isPebble
        ? '#9b948c'
        : r < 0.22
          ? '#634127'
          : r < 0.55
            ? '#795132'
            : r < 0.82
              ? '#8a5e3c'
              : '#996a46';
      dirt.fillStyle = dCol;
      dirt.fillRect(x, y, 1, 1);

      const grassDrop = overhangHeights[x] ?? 3;
      if (y < grassDrop) {
        gSide.fillStyle =
          y === 0
            ? (randD() > 0.4 ? '#7bd45e' : '#6ac44e')
            : y === grassDrop - 1
              ? '#428e33'
              : '#56b13f';
      } else if (y === grassDrop) {
        gSide.fillStyle = '#4e321d';
      } else {
        gSide.fillStyle = dCol;
      }
      gSide.fillRect(x, y, 1, 1);
    }
  }
  const grassSide = reg(gSideC);
  const dirtBottom = reg(dirtC);

  // 3. Stone / Cobblestone (faceted cobble outlines & subtle mineral grain)
  const [stoneC, stoneCtx] = makeCanvas(16);
  const randS = seededRand(303);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const r = randS();
      stoneCtx.fillStyle = r < 0.18 ? '#6d757f' : r < 0.55 ? '#848d98' : r < 0.85 ? '#96a0ab' : '#a8b2bd';
      stoneCtx.fillRect(x, y, 1, 1);
    }
  }
  stoneCtx.fillStyle = '#5c636d';
  stoneCtx.fillRect(0, 4, 16, 1);
  stoneCtx.fillRect(0, 11, 16, 1);
  stoneCtx.fillRect(5, 0, 1, 5);
  stoneCtx.fillRect(12, 4, 1, 7);
  stoneCtx.fillRect(3, 11, 1, 5);
  stoneCtx.fillRect(10, 11, 1, 5);
  stoneCtx.fillStyle = '#b9c2cc';
  stoneCtx.fillRect(1, 5, 10, 1);
  stoneCtx.fillRect(1, 12, 8, 1);
  const stone = reg(stoneC);

  // 3b. Stone Bricks (Minecraft Hypixel Castle Masonry with bevel + cracks)
  const [sbC, sbCtx] = makeCanvas(16);
  const randSB = seededRand(313);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const r = randSB();
      sbCtx.fillStyle = r < 0.22 ? '#6e7680' : r < 0.68 ? '#828b96' : '#949ea8';
      sbCtx.fillRect(x, y, 1, 1);
    }
  }
  // Mortar seams
  sbCtx.fillStyle = '#4c535c';
  sbCtx.fillRect(0, 7, 16, 1);
  sbCtx.fillRect(0, 15, 16, 1);
  sbCtx.fillRect(7, 0, 1, 8);
  sbCtx.fillRect(15, 8, 1, 8);
  // Top bevel highlight + bottom shadow along each brick course
  sbCtx.fillStyle = '#aeb7c2';
  sbCtx.fillRect(0, 0, 7, 1);
  sbCtx.fillRect(8, 0, 8, 1);
  sbCtx.fillRect(0, 8, 15, 1);
  sbCtx.fillStyle = '#606872';
  sbCtx.fillRect(0, 6, 16, 1);
  sbCtx.fillRect(0, 14, 16, 1);
  // Subtle brick crack accent
  sbCtx.fillStyle = '#58606a';
  sbCtx.fillRect(3, 2, 1, 2);
  sbCtx.fillRect(4, 4, 2, 1);
  sbCtx.fillRect(11, 10, 1, 2);
  const stoneBricks = reg(sbC);

  // 4. Bedrock (interlocking dark basalt veins)
  const [bedC, bedCtx] = makeCanvas(16);
  const randB = seededRand(404);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const r = randB();
      bedCtx.fillStyle = r < 0.25 ? '#141a24' : r < 0.55 ? '#263142' : r < 0.85 ? '#3a4759' : '#536275';
      bedCtx.fillRect(x, y, 1, 1);
    }
  }
  bedCtx.fillStyle = '#111827';
  bedCtx.fillRect(2, 3, 4, 2);
  bedCtx.fillRect(9, 10, 5, 2);
  const bedrock = reg(bedC);

  // 5. Oak Log (deep bark ridges on side, concentric growth rings + heartwood on top)
  const [logSC, logS] = makeCanvas(16);
  const [logTC, logT] = makeCanvas(16);
  const randL = seededRand(505);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const ridge = x % 4 === 0 || (x % 4 === 2 && y % 5 === 0);
      const r = randL();
      logS.fillStyle = ridge
        ? '#452f1b'
        : r < 0.35
          ? '#593e24'
          : r < 0.78
            ? '#6c4d2e'
            : '#7a5937';
      logS.fillRect(x, y, 1, 1);

      const dist = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5));
      logT.fillStyle =
        dist > 6.3
          ? '#4b331d'
          : dist > 5.2
            ? '#634528'
            : dist > 3.9
              ? '#bfa06b'
              : dist > 2.4
                ? '#9f7543'
                : dist > 1.2
                  ? '#b88d55'
                  : '#845d31';
      logT.fillRect(x, y, 1, 1);
    }
  }
  const oakLogSide = reg(logSC);
  const oakLogTop = reg(logTC);

  // 6. Quartz (smooth carved marble frame with inner shadow & corner gleam)
  const [qC, qCtx] = makeCanvas(16);
  qCtx.fillStyle = '#f3efe6';
  qCtx.fillRect(0, 0, 16, 16);
  qCtx.fillStyle = '#ddd7ca';
  qCtx.fillRect(0, 15, 16, 1);
  qCtx.fillRect(15, 0, 1, 16);
  qCtx.fillStyle = '#ffffff';
  qCtx.fillRect(0, 0, 15, 1);
  qCtx.fillRect(0, 0, 1, 15);
  qCtx.fillStyle = '#e2ddd1';
  qCtx.fillRect(3, 3, 10, 10);
  qCtx.fillStyle = '#ebe6db';
  qCtx.fillRect(4, 4, 8, 8);
  const quartz = reg(qC);

  // 6b. Base Lantern (iron frame, rivets & warm glowing amber core)
  const [lanC, lanCtx] = makeCanvas(16);
  lanCtx.fillStyle = '#1e293b';
  lanCtx.fillRect(0, 0, 16, 16);
  lanCtx.fillStyle = '#475569';
  lanCtx.fillRect(1, 1, 1, 1);
  lanCtx.fillRect(14, 1, 1, 1);
  lanCtx.fillRect(1, 14, 1, 1);
  lanCtx.fillRect(14, 14, 1, 1);
  lanCtx.fillStyle = '#d97706';
  lanCtx.fillRect(2, 2, 12, 12);
  lanCtx.fillStyle = '#fbbf24';
  lanCtx.fillRect(3, 3, 10, 10);
  lanCtx.fillStyle = '#fef08a';
  lanCtx.fillRect(5, 5, 6, 6);
  lanCtx.fillStyle = '#ffffff';
  lanCtx.fillRect(7, 7, 2, 2);
  lanCtx.fillStyle = '#334155';
  lanCtx.fillRect(7, 0, 2, 16);
  lanCtx.fillRect(0, 7, 16, 2);
  const lantern = reg(lanC);

  // 7. Oak Planks (Wood with dark grooves, top bevel highlights, staggered plank joints)
  const [wC, wCtx] = makeCanvas(16);
  const randW = seededRand(606);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      if (y % 4 === 0) {
        wCtx.fillStyle = '#684522';
      } else if (
        (y < 4 && x === 8) ||
        (y >= 4 && y < 8 && x === 3) ||
        (y >= 8 && y < 12 && x === 12) ||
        (y >= 12 && x === 6)
      ) {
        wCtx.fillStyle = '#6f4b26';
      } else if (y % 4 === 1) {
        wCtx.fillStyle = randW() > 0.35 ? '#c6965c' : '#b7884f';
      } else {
        const r = randW();
        wCtx.fillStyle = r < 0.32 ? '#986e3d' : r < 0.72 ? '#aa7c47' : '#b88850';
      }
      wCtx.fillRect(x, y, 1, 1);
    }
  }
  const wood = reg(wC);

  // 8. Wool (neutral white cross-stitch weave so setColorAt dyes vividly to Red/Blue/Green/Yellow)
  const [woolC, woolCtx] = makeCanvas(16);
  const randWl = seededRand(707);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const r = randWl();
      const stitch = ((x + y) % 2 === 0 && (x % 4 === 0 || y % 4 === 0));
      woolCtx.fillStyle = stitch
        ? '#cfcfcf'
        : r < 0.25
          ? '#dedede'
          : r < 0.68
            ? '#f0f0f0'
            : '#ffffff';
      woolCtx.fillRect(x, y, 1, 1);
    }
  }
  const wool = reg(woolC);

  // 9. Hardened Clay (chamfered smooth terracotta tile)
  const [clayC, clayCtx] = makeCanvas(16);
  const randCl = seededRand(808);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const r = randCl();
      clayCtx.fillStyle = r < 0.28 ? '#d1cbc5' : r < 0.72 ? '#e2ddd7' : '#efebe6';
      clayCtx.fillRect(x, y, 1, 1);
    }
  }
  clayCtx.fillStyle = 'rgba(0,0,0,0.09)';
  clayCtx.fillRect(0, 15, 16, 1);
  clayCtx.fillRect(15, 0, 1, 16);
  clayCtx.fillStyle = 'rgba(255,255,255,0.25)';
  clayCtx.fillRect(0, 0, 15, 1);
  const clay = reg(clayC);

  // 10. Endstone (pitted craters + cream sandstone palette)
  const [endC, endCtx] = makeCanvas(16);
  const randE = seededRand(909);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const r = randE();
      endCtx.fillStyle = r < 0.16 ? '#bab679' : r < 0.55 ? '#dfdca0' : r < 0.85 ? '#ebe8b4' : '#f7f5cc';
      endCtx.fillRect(x, y, 1, 1);
    }
  }
  endCtx.fillStyle = '#c4c082';
  endCtx.fillRect(2, 3, 3, 2);
  endCtx.fillRect(9, 2, 2, 2);
  endCtx.fillRect(5, 9, 3, 2);
  endCtx.fillRect(11, 11, 3, 2);
  const endstone = reg(endC);

  // 11. Obsidian (deep volcanic basalt with amethyst crystalline veins)
  const [obsC, obsCtx] = makeCanvas(16);
  const randO = seededRand(1010);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const r = randO();
      obsCtx.fillStyle =
        r < 0.36 ? '#0e0918' : r < 0.7 ? '#1b1230' : r < 0.88 ? '#311f57' : r < 0.96 ? '#53328f' : '#7c4dff';
      obsCtx.fillRect(x, y, 1, 1);
    }
  }
  obsCtx.fillStyle = '#6d3fc9';
  obsCtx.fillRect(3, 3, 2, 1);
  obsCtx.fillRect(4, 4, 2, 1);
  obsCtx.fillRect(10, 10, 2, 1);
  obsCtx.fillRect(11, 11, 2, 1);
  const obsidian = reg(obsC);

  // 12. Blast-Proof Glass (crisp beveled frame + corner studs + diagonal streaks)
  const [glC, glCtx] = makeCanvas(16);
  glCtx.fillStyle = 'rgba(186, 230, 253, 0.22)';
  glCtx.fillRect(0, 0, 16, 16);
  glCtx.strokeStyle = '#e0f2fe';
  glCtx.lineWidth = 1;
  glCtx.strokeRect(0.5, 0.5, 15, 15);
  glCtx.fillStyle = '#93c5fd';
  glCtx.fillRect(1, 1, 1, 1);
  glCtx.fillRect(14, 1, 1, 1);
  glCtx.fillRect(1, 14, 1, 1);
  glCtx.fillRect(14, 14, 1, 1);
  glCtx.fillStyle = 'rgba(255,255,255,0.82)';
  glCtx.fillRect(3, 3, 2, 1);
  glCtx.fillRect(2, 4, 2, 1);
  glCtx.fillRect(9, 11, 3, 1);
  glCtx.fillRect(11, 10, 2, 1);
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

  // 14. Diamond Block, Emerald Block & Authentic Minecraft Ore Blocks
  const [diaC, diaCtx] = makeCanvas(16);
  diaCtx.fillStyle = '#14b8a6';
  diaCtx.fillRect(0, 0, 16, 16);
  diaCtx.fillStyle = '#2dd4bf';
  diaCtx.fillRect(1, 1, 14, 14);
  diaCtx.fillStyle = '#67e8f9';
  diaCtx.fillRect(2, 2, 12, 12);
  diaCtx.fillStyle = '#22d3ee';
  diaCtx.fillRect(4, 4, 8, 8);
  diaCtx.fillStyle = '#cffafe';
  diaCtx.fillRect(2, 2, 5, 2);
  diaCtx.fillRect(2, 2, 2, 5);
  diaCtx.fillRect(9, 10, 4, 3);
  diaCtx.fillStyle = '#ffffff';
  diaCtx.fillRect(3, 3, 2, 1);
  diaCtx.fillRect(11, 11, 1, 1);
  diaCtx.fillStyle = '#0e7490';
  diaCtx.fillRect(0, 15, 16, 1);
  diaCtx.fillRect(15, 0, 1, 16);
  diaCtx.strokeStyle = '#0f766e';
  diaCtx.lineWidth = 1;
  diaCtx.strokeRect(0.5, 0.5, 15, 15);
  const diamondBlock = reg(diaC);

  const [emC, emCtx] = makeCanvas(16);
  emCtx.fillStyle = '#047857';
  emCtx.fillRect(0, 0, 16, 16);
  emCtx.fillStyle = '#10b981';
  emCtx.fillRect(1, 1, 14, 14);
  emCtx.fillStyle = '#34d399';
  emCtx.fillRect(2, 2, 12, 12);
  emCtx.fillStyle = '#059669';
  emCtx.fillRect(4, 4, 8, 8);
  emCtx.fillStyle = '#a7f3d0';
  emCtx.fillRect(3, 3, 4, 2);
  emCtx.fillRect(3, 3, 2, 4);
  emCtx.fillRect(9, 9, 3, 3);
  emCtx.fillStyle = '#ffffff';
  emCtx.fillRect(4, 4, 1, 1);
  emCtx.fillRect(10, 10, 1, 1);
  emCtx.fillStyle = '#065f46';
  emCtx.fillRect(0, 15, 16, 1);
  emCtx.fillRect(15, 0, 1, 16);
  emCtx.strokeStyle = '#064e3b';
  emCtx.lineWidth = 1;
  emCtx.strokeRect(0.5, 0.5, 15, 15);
  const emeraldBlock = reg(emC);

  const paintStoneBase = (ctx: CanvasRenderingContext2D, seedNum: number) => {
    const rnd = seededRand(seedNum);
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const r = rnd();
        ctx.fillStyle = r < 0.22 ? '#6b7280' : r < 0.62 ? '#7f8793' : r < 0.88 ? '#919aa6' : '#9ca5b1';
        ctx.fillRect(x, y, 1, 1);
      }
    }
    // Stone micro-cracks
    ctx.fillStyle = '#5b626d';
    ctx.fillRect(2, 1, 3, 1);
    ctx.fillRect(10, 14, 4, 1);
    ctx.fillRect(1, 10, 1, 3);
  };

  // 14b. Iron Ore (Minecraft raw iron peach-tan mineral nuggets in stone)
  const [irOreC, irOreCtx] = makeCanvas(16);
  paintStoneBase(irOreCtx, 1811);
  for (const [ox, oy, w, h] of [
    [2, 3, 4, 3],
    [9, 2, 4, 2],
    [6, 7, 5, 3],
    [2, 11, 3, 3],
    [10, 11, 4, 3],
  ]) {
    irOreCtx.fillStyle = '#525864';
    irOreCtx.fillRect(ox - 1, oy - 1, w + 1, h + 1);
    irOreCtx.fillStyle = '#af8265';
    irOreCtx.fillRect(ox, oy, w, h);
    irOreCtx.fillStyle = '#e2b99b';
    irOreCtx.fillRect(ox, oy, Math.max(1, w - 1), Math.max(1, h - 1));
    irOreCtx.fillStyle = '#f6dfcc';
    irOreCtx.fillRect(ox, oy, 1, 1);
  }
  const ironOre = reg(irOreC);

  // 14c. Gold Ore (gleaming golden nuggets embedded in stone)
  const [auOreC, auOreCtx] = makeCanvas(16);
  paintStoneBase(auOreCtx, 1822);
  for (const [ox, oy, w, h] of [
    [3, 2, 3, 3],
    [10, 3, 4, 3],
    [5, 7, 4, 3],
    [2, 11, 4, 2],
    [10, 10, 3, 4],
  ]) {
    auOreCtx.fillStyle = '#4b5563';
    auOreCtx.fillRect(ox - 1, oy, w + 1, h + 1);
    auOreCtx.fillStyle = '#b45309';
    auOreCtx.fillRect(ox, oy, w, h);
    auOreCtx.fillStyle = '#facc15';
    auOreCtx.fillRect(ox, oy, Math.max(1, w - 1), Math.max(1, h - 1));
    auOreCtx.fillStyle = '#fef9c3';
    auOreCtx.fillRect(ox, oy, 1, 1);
  }
  const goldOre = reg(auOreC);

  // 14d. Diamond Ore (sparkling aqua crystals in stone)
  const [diaOreC, diaOreCtx] = makeCanvas(16);
  paintStoneBase(diaOreCtx, 1833);
  for (const [ox, oy, w, h] of [
    [2, 2, 3, 3],
    [10, 3, 4, 2],
    [6, 6, 4, 4],
    [2, 10, 3, 3],
    [10, 11, 3, 3],
  ]) {
    diaOreCtx.fillStyle = '#475569';
    diaOreCtx.fillRect(ox - 1, oy - 1, w + 1, h + 1);
    diaOreCtx.fillStyle = '#0891b2';
    diaOreCtx.fillRect(ox, oy, w, h);
    diaOreCtx.fillStyle = '#22d3ee';
    diaOreCtx.fillRect(ox, oy, Math.max(1, w - 1), Math.max(1, h - 1));
    diaOreCtx.fillStyle = '#cffafe';
    diaOreCtx.fillRect(ox, oy, 2, 1);
    diaOreCtx.fillStyle = '#ffffff';
    diaOreCtx.fillRect(ox, oy, 1, 1);
  }
  const diamondOre = reg(diaOreC);

  // 14e. Emerald Ore (beveled vibrant green gems in stone)
  const [emOreC, emOreCtx] = makeCanvas(16);
  paintStoneBase(emOreCtx, 1844);
  for (const [ox, oy, w, h] of [
    [3, 2, 3, 4],
    [10, 3, 3, 3],
    [6, 7, 4, 4],
    [2, 11, 3, 3],
    [11, 10, 3, 4],
  ]) {
    emOreCtx.fillStyle = '#475569';
    emOreCtx.fillRect(ox - 1, oy - 1, w + 1, h + 1);
    emOreCtx.fillStyle = '#047857';
    emOreCtx.fillRect(ox, oy, w, h);
    emOreCtx.fillStyle = '#10b981';
    emOreCtx.fillRect(ox, oy, Math.max(1, w - 1), Math.max(1, h - 1));
    emOreCtx.fillStyle = '#a7f3d0';
    emOreCtx.fillRect(ox, oy, 1, 2);
    emOreCtx.fillStyle = '#ffffff';
    emOreCtx.fillRect(ox, oy, 1, 1);
  }
  const emeraldOre = reg(emOreC);

  // 14f. Biome Architectural Blocks (Glacier, Desert Sunstone, End Purpur, Nether Caldera)
  // Snow Block
  const [snowC, snowCtx] = makeCanvas(16);
  const randSn = seededRand(1901);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const r = randSn();
      snowCtx.fillStyle = r < 0.2 ? '#dbeafe' : r < 0.55 ? '#eff6ff' : r < 0.86 ? '#f8fafc' : '#ffffff';
      snowCtx.fillRect(x, y, 1, 1);
    }
  }
  snowCtx.fillStyle = '#bfdbfe';
  snowCtx.fillRect(0, 15, 16, 1);
  const snowBlock = reg(snowC);

  // Packed Ice
  const [pIceC, pIceCtx] = makeCanvas(16);
  const randPI = seededRand(1902);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const r = randPI();
      pIceCtx.fillStyle = r < 0.22 ? '#60a5fa' : r < 0.58 ? '#7dd3fc' : r < 0.85 ? '#93c5fd' : '#bae6fd';
      pIceCtx.fillRect(x, y, 1, 1);
    }
  }
  pIceCtx.fillStyle = '#e0f2fe';
  pIceCtx.fillRect(2, 2, 4, 1);
  pIceCtx.fillRect(3, 3, 3, 1);
  pIceCtx.fillRect(9, 10, 4, 1);
  pIceCtx.fillRect(10, 11, 3, 1);
  const packedIce = reg(pIceC);

  // Ice Bricks (frosted glacial masonry)
  const [ibC, ibCtx] = makeCanvas(16);
  const randIB = seededRand(1903);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const r = randIB();
      ibCtx.fillStyle = r < 0.25 ? '#94d2f8' : r < 0.7 ? '#bae6fd' : '#e0f2fe';
      ibCtx.fillRect(x, y, 1, 1);
    }
  }
  ibCtx.fillStyle = '#3b82f6';
  ibCtx.fillRect(0, 7, 16, 1);
  ibCtx.fillRect(0, 15, 16, 1);
  ibCtx.fillRect(7, 0, 1, 8);
  ibCtx.fillRect(15, 8, 1, 8);
  ibCtx.fillStyle = '#ffffff';
  ibCtx.fillRect(0, 0, 7, 1);
  ibCtx.fillRect(8, 0, 8, 1);
  ibCtx.fillRect(0, 8, 15, 1);
  const iceBricks = reg(ibC);

  // Sandstone (stratified warm desert sandstone with frieze band)
  const [sandC, sandCtx] = makeCanvas(16);
  const randSd = seededRand(1904);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const r = randSd();
      const band = y <= 2 ? 0.15 : y === 3 ? -0.2 : 0;
      const v = r + band;
      sandCtx.fillStyle = v < 0.24 ? '#c79c59' : v < 0.62 ? '#deb978' : v < 0.88 ? '#ebd098' : '#f7e4b6';
      sandCtx.fillRect(x, y, 1, 1);
    }
  }
  sandCtx.fillStyle = '#b48342';
  sandCtx.fillRect(0, 3, 16, 1);
  sandCtx.fillRect(0, 11, 16, 1);
  sandCtx.fillStyle = '#f9ebc9';
  sandCtx.fillRect(0, 0, 16, 1);
  const sandstone = reg(sandC);

  // Red Sandstone / Carved Terracotta Bricks
  const [rsC, rsCtx] = makeCanvas(16);
  const randRS = seededRand(1905);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const r = randRS();
      rsCtx.fillStyle = r < 0.25 ? '#9a3412' : r < 0.68 ? '#c2410c' : '#ea580c';
      rsCtx.fillRect(x, y, 1, 1);
    }
  }
  rsCtx.fillStyle = '#7c2d12';
  rsCtx.fillRect(0, 7, 16, 1);
  rsCtx.fillRect(0, 15, 16, 1);
  rsCtx.fillRect(7, 0, 1, 8);
  rsCtx.fillRect(15, 8, 1, 8);
  rsCtx.fillStyle = '#fdba74';
  rsCtx.fillRect(0, 0, 7, 1);
  rsCtx.fillRect(8, 0, 8, 1);
  rsCtx.fillRect(0, 8, 15, 1);
  const redSandstone = reg(rsC);

  // Gold Block (gilded beveled temple plate)
  const [auBlkC, auBlkCtx] = makeCanvas(16);
  auBlkCtx.fillStyle = '#facc15';
  auBlkCtx.fillRect(0, 0, 16, 16);
  auBlkCtx.fillStyle = '#fef08a';
  auBlkCtx.fillRect(0, 0, 15, 1);
  auBlkCtx.fillRect(0, 0, 1, 15);
  auBlkCtx.fillRect(3, 3, 10, 10);
  auBlkCtx.fillStyle = '#fde047';
  auBlkCtx.fillRect(4, 4, 8, 8);
  auBlkCtx.fillStyle = '#ffffff';
  auBlkCtx.fillRect(4, 4, 2, 2);
  auBlkCtx.fillStyle = '#ca8a04';
  auBlkCtx.fillRect(0, 15, 16, 1);
  auBlkCtx.fillRect(15, 0, 1, 16);
  auBlkCtx.strokeStyle = '#a16207';
  auBlkCtx.lineWidth = 1;
  auBlkCtx.strokeRect(0.5, 0.5, 15, 15);
  const goldBlock = reg(auBlkC);

  // Purpur Block (iconic End-City purple quartered masonry)
  const [purC, purCtx] = makeCanvas(16);
  const randPr = seededRand(1906);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const r = randPr();
      purCtx.fillStyle = r < 0.25 ? '#7e3f8f' : r < 0.7 ? '#a864b8' : '#c084cf';
      purCtx.fillRect(x, y, 1, 1);
    }
  }
  purCtx.fillStyle = '#582468';
  purCtx.fillRect(0, 7, 16, 1);
  purCtx.fillRect(0, 15, 16, 1);
  purCtx.fillRect(7, 0, 1, 16);
  purCtx.fillRect(15, 0, 1, 16);
  purCtx.fillStyle = '#e4b7f0';
  purCtx.fillRect(0, 0, 7, 1);
  purCtx.fillRect(8, 0, 7, 1);
  purCtx.fillRect(0, 8, 7, 1);
  purCtx.fillRect(8, 8, 7, 1);
  const purpurBlock = reg(purC);

  // Nether Bricks (dark crimson-charcoal fortress brickwork)
  const [nbC, nbCtx] = makeCanvas(16);
  const randNB = seededRand(1907);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const r = randNB();
      nbCtx.fillStyle = r < 0.3 ? '#281319' : r < 0.72 ? '#3d1c24' : '#4f242e';
      nbCtx.fillRect(x, y, 1, 1);
    }
  }
  nbCtx.fillStyle = '#180a0e';
  nbCtx.fillRect(0, 3, 16, 1);
  nbCtx.fillRect(0, 7, 16, 1);
  nbCtx.fillRect(0, 11, 16, 1);
  nbCtx.fillRect(0, 15, 16, 1);
  nbCtx.fillRect(7, 0, 1, 4);
  nbCtx.fillRect(3, 4, 1, 4);
  nbCtx.fillRect(11, 8, 1, 4);
  nbCtx.fillRect(5, 12, 1, 4);
  const netherBricks = reg(nbC);

  // Magma Block (charred basalt + glowing molten orange veins)
  const [magC, magCtx] = makeCanvas(16);
  const [magEmC, magEmCtx] = makeCanvas(16);
  magEmCtx.fillStyle = '#000000';
  magEmCtx.fillRect(0, 0, 16, 16);
  const randMg = seededRand(1908);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const r = randMg();
      magCtx.fillStyle = r < 0.4 ? '#1f1112' : r < 0.78 ? '#3b1817' : '#572219';
      magCtx.fillRect(x, y, 1, 1);
    }
  }
  for (const [vx, vy, vw, vh] of [
    [2, 2, 3, 1],
    [4, 3, 2, 2],
    [10, 1, 2, 3],
    [6, 6, 4, 2],
    [9, 8, 3, 1],
    [2, 10, 3, 2],
    [11, 12, 3, 2],
    [5, 13, 2, 2],
  ]) {
    magCtx.fillStyle = '#f97316';
    magCtx.fillRect(vx, vy, vw, vh);
    magCtx.fillStyle = '#fde047';
    magCtx.fillRect(vx, vy, Math.max(1, vw - 1), 1);
    magEmCtx.fillStyle = '#ea580c';
    magEmCtx.fillRect(vx, vy, vw, vh);
    magEmCtx.fillStyle = '#facc15';
    magEmCtx.fillRect(vx, vy, Math.max(1, vw - 1), 1);
  }
  const magmaBlock = reg(magC);
  const magmaEmissive = reg(magEmC);

  // 14g. Hypixel Forge Hearth Block (dark riveted blast furnace stone + molten ember grates)
  const [fgC, fgCtx] = makeCanvas(16);
  const [fgEmC, fgEmCtx] = makeCanvas(16);
  fgEmCtx.fillStyle = '#000000';
  fgEmCtx.fillRect(0, 0, 16, 16);
  const randFG = seededRand(1855);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const r = randFG();
      fgCtx.fillStyle = r < 0.35 ? '#1f2937' : r < 0.72 ? '#334155' : '#475569';
      fgCtx.fillRect(x, y, 1, 1);
    }
  }
  // Iron bezel & corner rivets
  fgCtx.strokeStyle = '#64748b';
  fgCtx.lineWidth = 1;
  fgCtx.strokeRect(0.5, 0.5, 15, 15);
  fgCtx.fillStyle = '#94a3b8';
  for (const [rx, ry] of [
    [1, 1],
    [14, 1],
    [1, 14],
    [14, 14],
  ]) {
    fgCtx.fillRect(rx, ry, 1, 1);
  }
  // Molten grate hearth core + emissive map
  fgCtx.fillStyle = '#111827';
  fgCtx.fillRect(3, 3, 10, 10);
  for (const gy of [4, 7, 10]) {
    fgCtx.fillStyle = '#ea580c';
    fgCtx.fillRect(4, gy, 8, 2);
    fgCtx.fillStyle = '#facc15';
    fgCtx.fillRect(5, gy, 6, 1);
    fgCtx.fillStyle = '#fef9c3';
    fgCtx.fillRect(7, gy, 2, 1);

    fgEmCtx.fillStyle = '#ea580c';
    fgEmCtx.fillRect(4, gy, 8, 2);
    fgEmCtx.fillStyle = '#fde047';
    fgEmCtx.fillRect(5, gy, 6, 1);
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
