import * as THREE from 'three';

function makeCanvas(size = 16): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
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
  tntSide: THREE.CanvasTexture;
  tntTop: THREE.CanvasTexture;
  villagerSkin: THREE.CanvasTexture;
  villagerFace: THREE.CanvasTexture;
  villagerShopRobe: THREE.CanvasTexture;
  villagerShopApron: THREE.CanvasTexture;
  villagerUpgradeRobe: THREE.CanvasTexture;
  villagerUpgradeApron: THREE.CanvasTexture;
  villagerHatStraw: THREE.CanvasTexture;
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

  // 1. Grass Top
  const [gTopC, gTop] = makeCanvas(16);
  const randG = seededRand(101);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const r = randG();
      gTop.fillStyle = r < 0.25 ? '#4da83b' : r < 0.65 ? '#5cb844' : r < 0.9 ? '#6ec953' : '#7fd863';
      gTop.fillRect(x, y, 1, 1);
    }
  }
  const grassTop = reg(gTopC);

  // 2. Grass Side & Dirt Bottom
  const [gSideC, gSide] = makeCanvas(16);
  const [dirtC, dirt] = makeCanvas(16);
  const randD = seededRand(202);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const r = randD();
      const dCol = r < 0.25 ? '#6c492d' : r < 0.7 ? '#805737' : '#926643';
      dirt.fillStyle = dCol;
      dirt.fillRect(x, y, 1, 1);

      const grassDrop = 3 + Math.floor(randD() * 2);
      if (y < grassDrop) {
        gSide.fillStyle = y === 0 ? '#6ec953' : '#53ad3e';
      } else {
        gSide.fillStyle = dCol;
      }
      gSide.fillRect(x, y, 1, 1);
    }
  }
  const grassSide = reg(gSideC);
  const dirtBottom = reg(dirtC);

  // 3. Stone / Cobblestone
  const [stoneC, stoneCtx] = makeCanvas(16);
  const randS = seededRand(303);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const r = randS();
      stoneCtx.fillStyle = r < 0.2 ? '#737b85' : r < 0.6 ? '#8b949e' : r < 0.88 ? '#9ca5af' : '#aeb7c0';
      stoneCtx.fillRect(x, y, 1, 1);
    }
  }
  stoneCtx.fillStyle = 'rgba(0,0,0,0.14)';
  stoneCtx.fillRect(0, 7, 16, 1);
  stoneCtx.fillRect(7, 0, 1, 8);
  stoneCtx.fillRect(13, 8, 1, 8);
  const stone = reg(stoneC);

  // 3b. Stone Bricks (Minecraft Hypixel Castle Masonry)
  const [sbC, sbCtx] = makeCanvas(16);
  const randSB = seededRand(313);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const r = randSB();
      sbCtx.fillStyle = r < 0.25 ? '#757d87' : r < 0.72 ? '#87909a' : '#969fa9';
      sbCtx.fillRect(x, y, 1, 1);
    }
  }
  // Mortar seams + top bevel highlight
  sbCtx.fillStyle = '#535a63';
  sbCtx.fillRect(0, 7, 16, 1);
  sbCtx.fillRect(0, 15, 16, 1);
  sbCtx.fillRect(7, 0, 1, 8);
  sbCtx.fillRect(15, 8, 1, 8);
  sbCtx.fillStyle = '#acb5bf';
  sbCtx.fillRect(0, 0, 16, 1);
  sbCtx.fillRect(0, 8, 16, 1);
  const stoneBricks = reg(sbC);

  // 4. Bedrock
  const [bedC, bedCtx] = makeCanvas(16);
  const randB = seededRand(404);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const r = randB();
      bedCtx.fillStyle = r < 0.3 ? '#1f2937' : r < 0.7 ? '#334155' : '#4b5563';
      bedCtx.fillRect(x, y, 1, 1);
    }
  }
  const bedrock = reg(bedC);

  // 5. Oak Log
  const [logSC, logS] = makeCanvas(16);
  const [logTC, logT] = makeCanvas(16);
  const randL = seededRand(505);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const stripe = (x + Math.floor(randL() * 2)) % 3 === 0;
      logS.fillStyle = stripe ? '#4e3721' : randL() > 0.5 ? '#664a2d' : '#745636';
      logS.fillRect(x, y, 1, 1);
      const dist = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5));
      logT.fillStyle = dist > 6.2 ? '#593f25' : dist > 3.8 ? '#b38953' : '#9c7342';
      logT.fillRect(x, y, 1, 1);
    }
  }
  const oakLogSide = reg(logSC);
  const oakLogTop = reg(logTC);

  // 6. Quartz
  const [qC, qCtx] = makeCanvas(16);
  qCtx.fillStyle = '#ece9e2';
  qCtx.fillRect(0, 0, 16, 16);
  qCtx.strokeStyle = '#d5d0c5';
  qCtx.lineWidth = 1;
  qCtx.strokeRect(0.5, 0.5, 15, 15);
  qCtx.fillStyle = '#e0dcd2';
  qCtx.fillRect(3, 3, 10, 10);
  const quartz = reg(qC);

  // 6b. Base Lantern (dark iron frame + warm glowing amber core)
  const [lanC, lanCtx] = makeCanvas(16);
  lanCtx.fillStyle = '#27303f';
  lanCtx.fillRect(0, 0, 16, 16);
  lanCtx.fillStyle = '#f59e0b';
  lanCtx.fillRect(2, 2, 12, 12);
  lanCtx.fillStyle = '#fde047';
  lanCtx.fillRect(4, 4, 8, 8);
  lanCtx.fillStyle = '#fef9c3';
  lanCtx.fillRect(6, 6, 4, 4);
  lanCtx.fillStyle = '#334155';
  lanCtx.fillRect(7, 0, 2, 16);
  lanCtx.fillRect(0, 7, 16, 2);
  const lantern = reg(lanC);

  // 7. Oak Planks (Wood)
  const [wC, wCtx] = makeCanvas(16);
  const randW = seededRand(606);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      if (y % 4 === 0) {
        wCtx.fillStyle = '#735029';
      } else if ((y < 4 && x === 8) || (y >= 4 && y < 8 && x === 3) || (y >= 8 && y < 12 && x === 12) || (y >= 12 && x === 6)) {
        wCtx.fillStyle = '#7a552b';
      } else {
        const r = randW();
        wCtx.fillStyle = r < 0.35 ? '#9c7241' : r < 0.75 ? '#ae804a' : '#bc8c53';
      }
      wCtx.fillRect(x, y, 1, 1);
    }
  }
  const wood = reg(wC);

  // 8. Wool (neutral white woven pixels so setColorAt dyes cleanly to Red/Blue/Green/Yellow)
  const [woolC, woolCtx] = makeCanvas(16);
  const randWl = seededRand(707);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const r = randWl();
      woolCtx.fillStyle = r < 0.28 ? '#dcdcdc' : r < 0.72 ? '#efefef' : '#fbfbfb';
      woolCtx.fillRect(x, y, 1, 1);
    }
  }
  const wool = reg(woolC);

  // 9. Hardened Clay
  const [clayC, clayCtx] = makeCanvas(16);
  const randCl = seededRand(808);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const r = randCl();
      clayCtx.fillStyle = r < 0.3 ? '#d4d0cc' : r < 0.75 ? '#e4e0dc' : '#ede9e4';
      clayCtx.fillRect(x, y, 1, 1);
    }
  }
  const clay = reg(clayC);

  // 10. Endstone
  const [endC, endCtx] = makeCanvas(16);
  const randE = seededRand(909);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const r = randE();
      endCtx.fillStyle = r < 0.2 ? '#c9c68a' : r < 0.65 ? '#e5e2a8' : '#f1efbf';
      endCtx.fillRect(x, y, 1, 1);
    }
  }
  const endstone = reg(endC);

  // 11. Obsidian
  const [obsC, obsCtx] = makeCanvas(16);
  const randO = seededRand(1010);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const r = randO();
      obsCtx.fillStyle = r < 0.4 ? '#120c1f' : r < 0.78 ? '#1e1435' : r < 0.93 ? '#322058' : '#4b2f82';
      obsCtx.fillRect(x, y, 1, 1);
    }
  }
  const obsidian = reg(obsC);

  // 12. Blast-Proof Glass
  const [glC, glCtx] = makeCanvas(16);
  glCtx.fillStyle = 'rgba(186, 230, 253, 0.24)';
  glCtx.fillRect(0, 0, 16, 16);
  glCtx.strokeStyle = '#e0f2fe';
  glCtx.lineWidth = 1;
  glCtx.strokeRect(0.5, 0.5, 15, 15);
  glCtx.fillStyle = 'rgba(255,255,255,0.75)';
  glCtx.fillRect(3, 3, 2, 1);
  glCtx.fillRect(2, 4, 1, 2);
  glCtx.fillRect(10, 11, 3, 1);
  const glass = reg(glC);

  // 13. Ladder
  const [ladC, ladCtx] = makeCanvas(16);
  ladCtx.clearRect(0, 0, 16, 16);
  ladCtx.fillStyle = '#8b5a2b';
  ladCtx.fillRect(2, 0, 2, 16);
  ladCtx.fillRect(12, 0, 2, 16);
  for (const ry of [2, 6, 10, 14]) {
    ladCtx.fillStyle = '#a9743f';
    ladCtx.fillRect(1, ry, 14, 2);
  }
  const ladder = reg(ladC);

  // 14. Diamond Block & Emerald Block
  const [diaC, diaCtx] = makeCanvas(16);
  diaCtx.fillStyle = '#5eead4';
  diaCtx.fillRect(0, 0, 16, 16);
  diaCtx.fillStyle = '#2dd4bf';
  diaCtx.fillRect(1, 1, 14, 14);
  diaCtx.fillStyle = '#99f6e4';
  diaCtx.fillRect(3, 3, 4, 4);
  diaCtx.fillRect(10, 10, 3, 3);
  diaCtx.strokeStyle = '#0f766e';
  diaCtx.lineWidth = 1;
  diaCtx.strokeRect(0.5, 0.5, 15, 15);
  const diamondBlock = reg(diaC);

  const [emC, emCtx] = makeCanvas(16);
  emCtx.fillStyle = '#34d399';
  emCtx.fillRect(0, 0, 16, 16);
  emCtx.fillStyle = '#10b981';
  emCtx.fillRect(2, 2, 12, 12);
  emCtx.fillStyle = '#a7f3d0';
  emCtx.fillRect(4, 4, 3, 3);
  emCtx.fillRect(9, 9, 3, 3);
  emCtx.strokeStyle = '#047857';
  emCtx.lineWidth = 1;
  emCtx.strokeRect(0.5, 0.5, 15, 15);
  const emeraldBlock = reg(emC);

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
    tntSide,
    tntTop,
    villagerSkin,
    villagerFace,
    villagerShopRobe,
    villagerShopApron,
    villagerUpgradeRobe,
    villagerUpgradeApron,
    villagerHatStraw,
    crackStages,
    all,
  };
}
