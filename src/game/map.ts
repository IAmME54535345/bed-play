import type { GeneratorNode, TeamId, TeamState, VoxelBlock } from './types';

export const MAP_WIDTH = 45;
export const MAP_DEPTH = 45;
export const MAP_HEIGHT_Y = 22;
export const BASE_Y = 6; // Top of island floor blocks is y=6.0 (floor blocks occupy y=5)

export const TEAM_META: Record<
  TeamId,
  { name: string; shortTag: string; color: string; darkColor: string }
> = {
  red: { name: 'Red', shortTag: 'R', color: '#ef4444', darkColor: '#991b1b' },
  blue: { name: 'Blue', shortTag: 'B', color: '#3b82f6', darkColor: '#1e40af' },
  green: { name: 'Green', shortTag: 'G', color: '#10b981', darkColor: '#065f46' },
  yellow: { name: 'Yellow', shortTag: 'Y', color: '#eab308', darkColor: '#854d0e' },
};

export interface ArenaData {
  voxels: Map<string, VoxelBlock>;
  teams: Record<TeamId, TeamState>;
  generators: GeneratorNode[];
}

export function voxelKey(x: number, y: number, z: number): string {
  return `${x},${y},${z}`;
}

export function parseVoxelKey(key: string): { x: number; y: number; z: number } {
  const c1 = key.indexOf(',');
  const c2 = key.indexOf(',', c1 + 1);
  return {
    x: Number(key.slice(0, c1)),
    y: Number(key.slice(c1 + 1, c2)),
    z: Number(key.slice(c2 + 1)),
  };
}

export function inBounds(x: number, y: number, z: number): boolean {
  return x >= 0 && x < MAP_WIDTH && y >= 0 && y < MAP_HEIGHT_Y && z >= 0 && z < MAP_DEPTH;
}

export function isOpaqueVoxel(blk: VoxelBlock | undefined): boolean {
  return Boolean(blk && blk.kind !== 'glass' && blk.kind !== 'ladder' && !blk.bedTeam);
}

export function isVoxelOccluded(
  voxels: Map<string, VoxelBlock>,
  gx: number,
  gy: number,
  gz: number,
): boolean {
  return (
    isOpaqueVoxel(voxels.get(`${gx + 1},${gy},${gz}`)) &&
    isOpaqueVoxel(voxels.get(`${gx - 1},${gy},${gz}`)) &&
    isOpaqueVoxel(voxels.get(`${gx},${gy + 1},${gz}`)) &&
    isOpaqueVoxel(voxels.get(`${gx},${gy - 1},${gz}`)) &&
    isOpaqueVoxel(voxels.get(`${gx},${gy},${gz + 1}`)) &&
    isOpaqueVoxel(voxels.get(`${gx},${gy},${gz - 1}`))
  );
}

export function setProtectedBlock(
  voxels: Map<string, VoxelBlock>,
  x: number,
  y: number,
  z: number,
  kind: VoxelBlock['kind'],
  owner?: TeamId,
): void {
  if (!inBounds(x, y, z)) return;
  voxels.set(voxelKey(x, y, z), {
    kind,
    hp: 9999,
    maxHp: 9999,
    owner,
    protectedMap: true,
  });
}

function paintBox(
  voxels: Map<string, VoxelBlock>,
  x0: number,
  y0: number,
  z0: number,
  w: number,
  h: number,
  d: number,
  kind: VoxelBlock['kind'],
  owner?: TeamId,
): void {
  for (let y = y0; y < y0 + h; y++) {
    for (let z = z0; z < z0 + d; z++) {
      for (let x = x0; x < x0 + w; x++) {
        setProtectedBlock(voxels, x, y, z, kind, owner);
      }
    }
  }
}

export function buildArenaMap(): ArenaData {
  const voxels = new Map<string, VoxelBlock>();
  const generators: GeneratorNode[] = [];

  // 1. Central Emerald Mid Island (x: 18..26, z: 18..26 -> 9x9)
  paintBox(voxels, 18, 4, 18, 9, 1, 9, 'stone');
  paintBox(voxels, 18, 5, 18, 9, 1, 9, 'stone_bricks');
  paintBox(voxels, 19, 5, 19, 7, 1, 7, 'grass');
  // Mid emerald altar & decorative temple pillars
  paintBox(voxels, 21, 5, 21, 3, 1, 3, 'quartz');
  setProtectedBlock(voxels, 22, 5, 22, 'emerald_block');
  setProtectedBlock(voxels, 20, 5, 22, 'emerald_block');
  setProtectedBlock(voxels, 24, 5, 22, 'emerald_block');

  // Corner pillars & partial mid arch (Minecraft Bed Wars mid landmark)
  for (const [px, pz] of [
    [19, 19],
    [25, 19],
    [19, 25],
    [25, 25],
  ]) {
    paintBox(voxels, px, 6, pz, 1, 4, 1, 'quartz');
    setProtectedBlock(voxels, px, 10, pz, 'emerald_block');
  }
  // Center spire pillar
  paintBox(voxels, 22, 6, 22, 1, 4, 1, 'quartz');
  setProtectedBlock(voxels, 22, 10, 22, 'emerald_block');

  generators.push(
    { id: 'em_w', x: 20, y: BASE_Y, z: 22, type: 'emerald', timer: 12, interval: 18 },
    { id: 'em_e', x: 24, y: BASE_Y, z: 22, type: 'emerald', timer: 5, interval: 18 },
  );

  // 2. Four Diamond Outpost Islands (North, South, West, East)
  const diamondCenters = [
    { id: 'dia_n', x: 22, z: 8 },
    { id: 'dia_s', x: 22, z: 36 },
    { id: 'dia_w', x: 8, z: 22 },
    { id: 'dia_e', x: 36, z: 22 },
  ];

  for (const d of diamondCenters) {
    paintBox(voxels, d.x - 2, 4, d.z - 2, 5, 1, 5, 'stone');
    paintBox(voxels, d.x - 2, 5, d.z - 2, 5, 1, 5, 'quartz');
    paintBox(voxels, d.x - 1, 5, d.z - 1, 3, 1, 3, 'diamond_block');
    // Subtle corner bollards for Minecraft silhouette
    setProtectedBlock(voxels, d.x - 2, 6, d.z - 2, 'quartz');
    setProtectedBlock(voxels, d.x + 2, 6, d.z - 2, 'quartz');
    setProtectedBlock(voxels, d.x - 2, 6, d.z + 2, 'quartz');
    setProtectedBlock(voxels, d.x + 2, 6, d.z + 2, 'quartz');
    generators.push({
      id: d.id,
      x: d.x,
      y: BASE_Y,
      z: d.z,
      type: 'diamond',
      timer: 6,
      interval: 12,
    });
  }

  // 3. Four Corner Hypixel-Style Team Base Islands (11x11 footprint: u=0..10, v=0..10 from outer corner)
  // Layout orientation:
  // (u=0, v=0) is the outer back corner; (u=10, v=10) faces Mid (22, 22).
  // Back half: Covered Base Keep + Forge Hearth + Recessed Shop & Upgrades Stalls.
  // Front half: Open Grass & Stone Courtyard with 2-block Bed, Corner Banners & Bridge Exits.
  const baseDefs: Array<{
    id: TeamId;
    ox: number; // Outer back corner X
    oz: number; // Outer back corner Z
    dirX: number; // +1 on West side (facing East toward center), -1 on East side
    dirZ: number; // +1 on North side (facing South toward center), -1 on South side
  }> = [
    { id: 'red', ox: 1, oz: 1, dirX: 1, dirZ: 1 },
    { id: 'blue', ox: 43, oz: 1, dirX: -1, dirZ: 1 },
    { id: 'green', ox: 43, oz: 43, dirX: -1, dirZ: -1 },
    { id: 'yellow', ox: 1, oz: 43, dirX: 1, dirZ: -1 },
  ];

  const teams = {} as Record<TeamId, TeamState>;

  for (const b of baseDefs) {
    const uv = (u: number, v: number) => ({
      x: b.ox + b.dirX * u,
      z: b.oz + b.dirZ * v,
    });
    const setUV = (u: number, y: number, v: number, kind: VoxelBlock['kind'], owner?: TeamId) => {
      const p = uv(u, v);
      setProtectedBlock(voxels, p.x, y, p.z, kind, owner);
    };

    // A. Multi-tier Chunky Island Sub-Hull (y=2..4) & Walkable Deck (y=5)
    for (let u = 2; u <= 7; u++) {
      for (let v = 2; v <= 7; v++) {
        setUV(u, 2, v, 'stone');
      }
    }
    for (let u = 1; u <= 9; u++) {
      for (let v = 1; v <= 9; v++) {
        setUV(u, 3, v, 'stone');
      }
    }
    for (let u = 0; u <= 10; u++) {
      for (let v = 0; v <= 10; v++) {
        setUV(u, 4, v, 'stone');
        setUV(u, 5, v, 'stone_bricks');
      }
    }

    // Courtyard grass terrace (u=1..9, v=1..9)
    for (let u = 1; u <= 9; u++) {
      for (let v = 1; v <= 9; v++) {
        setUV(u, 5, v, 'grass');
      }
    }

    // Keep interior floor (u=0..4, v=0..4): inlaid stone_bricks & oak wood planks + Forge Hearth
    for (let u = 0; u <= 4; u++) {
      for (let v = 0; v <= 4; v++) {
        const isEdge = u === 0 || v === 0 || u === 4 || v === 4;
        setUV(u, 5, v, isEdge ? 'stone_bricks' : (u + v) % 2 === 0 ? 'wood' : 'stone_bricks');
      }
    }

    // Diagonal quartz & stone_bricks courtyard path from Keep spawn (3,3) -> Bed -> Bridge Exits
    for (let d = 3; d <= 9; d++) {
      setUV(d, 5, d, 'quartz');
      if (d < 9) setUV(d + 1, 5, d, 'stone_bricks');
      if (d < 9) setUV(d, 5, d + 1, 'stone_bricks');
    }
    // Bridge exit walkways at u=10,v=5 and u=5,v=10 (stay flat at y=5 so void bridging connects cleanly)
    for (let k = 6; k <= 10; k++) {
      setUV(k, 5, 5, 'stone_bricks');
      setUV(5, 5, k, 'stone_bricks');
    }

    // Bedrock Forge Hearth pit floor at back-corner (u=1..2, v=1..2)
    for (let u = 1; u <= 2; u++) {
      for (let v = 1; v <= 2; v++) {
        setUV(u, 5, v, 'bedrock');
      }
    }

    // B. Hypixel Base Keep Walls, Timber Framing, Team Wool Accents & Battlements (y=6..11)
    // Back fortress walls along u=0 (v=0..4) and v=0 (u=0..4)
    for (let i = 0; i <= 4; i++) {
      setUV(0, 6, i, 'stone_bricks');
      setUV(i, 6, 0, 'stone_bricks');

      const isAccent = i === 2;
      setUV(0, 7, i, isAccent ? 'wool' : 'wood', isAccent ? b.id : undefined);
      setUV(i, 7, 0, isAccent ? 'wool' : 'wood', isAccent ? b.id : undefined);

      setUV(0, 8, i, isAccent ? 'wool' : 'wood', isAccent ? b.id : undefined);
      setUV(i, 8, 0, isAccent ? 'wool' : 'wood', isAccent ? b.id : undefined);

      setUV(0, 9, i, 'stone_bricks');
      setUV(i, 9, 0, 'stone_bricks');
    }

    // Heavy oak_log corner & arch columns (leave (4,4) & (3,3) completely open!)
    for (const [pu, pv] of [
      [0, 0],
      [4, 0],
      [0, 4],
    ]) {
      for (let y = 6; y <= 9; y++) {
        setUV(pu, y, pv, 'oak_log');
      }
    }

    // Keep Archway Front Trim (at y=9 along u=4, v=0..3 and v=4, u=0..3) — high clearance (y=6..8 open!)
    for (let i = 1; i <= 3; i++) {
      setUV(4, 9, i, 'wood');
      setUV(i, 9, 4, 'wood');
    }
    setUV(4, 9, 4, 'oak_log');

    // Warm lanterns under the Keep ceiling corners
    setUV(1, 9, 3, 'lantern');
    setUV(3, 9, 1, 'lantern');
    setUV(1, 9, 1, 'lantern');

    // Stepped Hypixel Keep Roof (y=10 eaves + y=11 ridge crest with team wool stripe)
    for (let u = 0; u <= 4; u++) {
      for (let v = 0; v <= 4; v++) {
        const outerEdge = u === 0 || v === 0 || u === 4 || v === 4;
        setUV(u, 10, v, outerEdge ? 'stone_bricks' : 'wood');
      }
    }
    // Raised team-colored crest ridge on top of Keep roof (y=11)
    for (let u = 1; u <= 3; u++) {
      for (let v = 1; v <= 3; v++) {
        setUV(u, 11, v, u === v ? 'wool' : 'wood', u === v ? b.id : undefined);
      }
    }
    // Roof crenellation finials at back corners (y=11)
    setUV(0, 11, 0, 'stone_bricks');
    setUV(4, 11, 0, 'wool', b.id);
    setUV(0, 11, 4, 'wool', b.id);

    // C. Recessed Left & Right Merchant Stalls (Item Shop & Team Upgrades)
    // Shop Villager stands at (u=4, v=6) backed by a 3-wide Market Booth along v=7 (u=3..5)
    // Upgrades Villager stands at (u=6, v=4) backed by a 3-wide Scholar Booth along u=7 (v=3..5)
    const shopNpcPos = uv(4, 6);
    const upgradeNpcPos = uv(6, 4);
    setProtectedBlock(voxels, shopNpcPos.x, 5, shopNpcPos.z, 'quartz');
    setProtectedBlock(voxels, upgradeNpcPos.x, 5, upgradeNpcPos.z, 'quartz');

    // Shop Stall Frame, Back Wall & Striped Canopy (u=3..5, v=7)
    for (let y = 6; y <= 8; y++) {
      setUV(3, y, 7, 'oak_log');
      setUV(5, y, 7, 'oak_log');
    }
    setUV(4, 6, 7, 'stone_bricks');
    setUV(4, 7, 7, 'wood');
    setUV(4, 8, 7, 'wood');
    for (let u = 3; u <= 5; u++) {
      const isTeamStripe = u !== 4;
      setUV(u, 9, 7, isTeamStripe ? 'wool' : 'quartz', isTeamStripe ? b.id : undefined);
      setUV(u, 9, 6, isTeamStripe ? 'wool' : 'quartz', isTeamStripe ? b.id : undefined);
    }

    // Upgrades Stall Frame, Back Wall & Canopy (u=7, v=3..5)
    for (let y = 6; y <= 8; y++) {
      setUV(7, y, 3, 'oak_log');
      setUV(7, y, 5, 'oak_log');
    }
    setUV(7, 6, 4, 'stone_bricks');
    setUV(7, 7, 4, 'wood');
    setUV(7, 8, 4, 'wood');
    for (let v = 3; v <= 5; v++) {
      const isTeamStripe = v !== 4;
      setUV(7, 9, v, isTeamStripe ? 'wool' : 'quartz', isTeamStripe ? b.id : undefined);
      setUV(6, 9, v, isTeamStripe ? 'wool' : 'quartz', isTeamStripe ? b.id : undefined);
    }

    // Flanking Courtyard Lanterns on Keep Side Walls (cleanly clear of NPC nameplates)
    setUV(1, 7, 6, 'lantern');
    setUV(6, 7, 1, 'lantern');

    // D. Low Outer Courtyard Battlements & Team Flagpoles (keep bridge exits u=10,v=4..8 & u=4..8,v=10 completely open!)
    for (const [bu, bv] of [
      [0, 6],
      [0, 8],
      [0, 9],
      [0, 10],
      [2, 10],
      [6, 0],
      [8, 0],
      [9, 0],
      [10, 0],
      [10, 2],
      [10, 9],
      [9, 10],
    ]) {
      setUV(bu, 6, bv, 'stone_bricks');
    }
    // Twin Team Banner Flagpoles flanking the outer island corners
    for (const [fu, fv] of [
      [10, 1],
      [1, 10],
    ]) {
      setUV(fu, 6, fv, 'stone_bricks');
      setUV(fu, 7, fv, 'oak_log');
      setUV(fu, 8, fv, 'oak_log');
      setUV(fu, 9, fv, 'wool', b.id);
      setUV(fu === 10 ? 9 : 1, 9, fv === 10 ? 9 : 1, 'wool', b.id);
    }
    // Corner lanterns at front flanks
    setUV(10, 7, 0, 'lantern');
    setUV(0, 7, 10, 'lantern');

    // E. 2-Block Hypixel Bed in the Open Front Courtyard (u=7..8, v=7 -> full ring open for defenses!)
    const bedFootPos = uv(7, 7);
    const bedHeadPos = uv(8, 7);
    setProtectedBlock(voxels, bedFootPos.x, 5, bedFootPos.z, 'stone_bricks');
    setProtectedBlock(voxels, bedHeadPos.x, 5, bedHeadPos.z, 'stone_bricks');

    voxels.set(voxelKey(bedFootPos.x, BASE_Y, bedFootPos.z), {
      kind: 'wool',
      hp: 40,
      maxHp: 40,
      owner: b.id,
      bedTeam: b.id,
      bedPart: 'foot',
    });
    voxels.set(voxelKey(bedHeadPos.x, BASE_Y, bedHeadPos.z), {
      kind: 'wool',
      hp: 40,
      maxHp: 40,
      owner: b.id,
      bedTeam: b.id,
      bedPart: 'head',
    });

    const spawnPos = uv(3, 3);
    const forgePos = uv(1, 1);
    const spawnTile = { x: spawnPos.x, y: BASE_Y, z: spawnPos.z };
    const forgeTile = { x: forgePos.x, y: BASE_Y, z: forgePos.z };
    const shopNpcTile = { x: shopNpcPos.x, y: BASE_Y, z: shopNpcPos.z };
    const upgradeNpcTile = { x: upgradeNpcPos.x, y: BASE_Y, z: upgradeNpcPos.z };

    generators.push(
      {
        id: `${b.id}_iron`,
        x: forgeTile.x,
        y: BASE_Y,
        z: forgeTile.z,
        type: 'iron',
        team: b.id,
        timer: 0.25,
        interval: 1.25,
      },
      {
        id: `${b.id}_gold`,
        x: forgeTile.x,
        y: BASE_Y,
        z: forgeTile.z,
        type: 'gold',
        team: b.id,
        timer: 3.0,
        interval: 5.5,
      },
    );

    const meta = TEAM_META[b.id];
    teams[b.id] = {
      id: b.id,
      name: meta.name,
      shortTag: meta.shortTag,
      color: meta.color,
      darkColor: meta.darkColor,
      bedAlive: true,
      bedFoot: { x: bedFootPos.x, y: BASE_Y, z: bedFootPos.z },
      bedHead: { x: bedHeadPos.x, y: BASE_Y, z: bedHeadPos.z },
      spawnTile,
      shopNpcTile,
      upgradeNpcTile,
      forgeTile,
      eliminated: false,
      upgrades: {
        sharpness: 0,
        protection: 0,
        forge: 0,
        haste: 0,
        heal_pool: 0,
        dragon_buff: 0,
      },
      traps: [],
      trapCooldown: 0,
    };
  }

  return { voxels, teams, generators };
}
