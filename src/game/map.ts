import type {
  BlockKind,
  GameMode,
  GeneratorNode,
  LobbyStationSpec,
  MapThemeId,
  TeamId,
  TeamState,
  VoxelBlock,
} from './types';

export const MAP_WIDTH = 45;
export const MAP_DEPTH = 45;
export const MAP_HEIGHT_Y = 22;
export const BASE_Y = 6; // Top of island floor blocks is y=6.0 (floor blocks occupy y=5)

export const VOXEL_POOL_CAPACITIES: Record<BlockKind, number> = {
  grass: 2400,
  stone: 4800,
  stone_bricks: 4400,
  bedrock: 1400,
  oak_log: 2200,
  quartz: 3600,
  lantern: 640,
  wood: 3200,
  wool: 4800,
  clay: 2800,
  endstone: 2800,
  glass: 2200,
  obsidian: 4800,
  ladder: 640,
  diamond_block: 160,
  emerald_block: 160,
  diamond_ore: 240,
  emerald_ore: 160,
  iron_ore: 160,
  gold_ore: 160,
  forge_block: 160,
  snow_block: 2800,
  packed_ice: 4200,
  ice_bricks: 2800,
  sandstone: 5200,
  red_sandstone: 2800,
  gold_block: 1200,
  purpur_block: 1800,
  nether_bricks: 5200,
  magma_block: 800,
};

export interface GameModeSpec {
  id: GameMode;
  label: string;
  shortLabel: string;
  description: string;
  defaultMap: MapThemeId;
  playersPerTeam: number;
  activeTeams: TeamId[];
  mapSize: number;
  baseSize: number;
  midSize: number;
  diamondSize: number;
}

export interface MapThemeSpec {
  id: MapThemeId;
  name: string;
  tagline: string;
  accentHex: string;
  skyTop: number;
  skyMid: number;
  skyBottom: number;
  fogColor: number;
  fogDensity: number;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  dirColor: number;
  dirIntensity: number;
  rimColor: number;
  rimIntensity: number;
  cloudColor: number;
  cloudOpacity: number;
  rockDark: number;
  rockMid: number;
  midCrystalHex: number;
  diamondCrystalHex: number;
}

export const MAP_THEME_ORDER: MapThemeId[] = [
  'skyforge',
  'frostspire',
  'sunstone',
  'void_citadel',
  'obsidian_caldera',
  'sakura_dojo',
  'emerald_jungle',
  'cyber_grid',
];

export const MAP_THEMES: Record<MapThemeId, MapThemeSpec> = {
  skyforge: {
    id: 'skyforge',
    name: 'Skyforge Sanctum',
    tagline: 'Emerald Meadows · Timber Castle Keeps',
    accentHex: '#34d399',
    skyTop: 0x285bb5,
    skyMid: 0x63a4ff,
    skyBottom: 0x9bd1ff,
    fogColor: 0x63a4ff,
    fogDensity: 0.0055,
    hemiSky: 0xdbeafe,
    hemiGround: 0x334155,
    hemiIntensity: 1.25,
    dirColor: 0xfff5de,
    dirIntensity: 2.3,
    rimColor: 0x93c5fd,
    rimIntensity: 0.55,
    cloudColor: 0xf1f8ff,
    cloudOpacity: 0.85,
    rockDark: 0x3b485c,
    rockMid: 0x526175,
    midCrystalHex: 0x34d399,
    diamondCrystalHex: 0x38bdf8,
  },
  frostspire: {
    id: 'frostspire',
    name: 'Frostspire Glacier',
    tagline: 'Arctic Ice Arches · Frosted Crystal Spires',
    accentHex: '#38bdf8',
    skyTop: 0x0f274a,
    skyMid: 0x38bdf8,
    skyBottom: 0xbae6fd,
    fogColor: 0x7dd3fc,
    fogDensity: 0.006,
    hemiSky: 0xe0f2fe,
    hemiGround: 0x1e3a5f,
    hemiIntensity: 1.32,
    dirColor: 0xe6f7ff,
    dirIntensity: 2.15,
    rimColor: 0x67e8f9,
    rimIntensity: 0.72,
    cloudColor: 0xf8fdff,
    cloudOpacity: 0.9,
    rockDark: 0x1e3a5f,
    rockMid: 0x3b6e9c,
    midCrystalHex: 0x67e8f9,
    diamondCrystalHex: 0x7dd3fc,
  },
  sunstone: {
    id: 'sunstone',
    name: 'Sunstone Ziggurat',
    tagline: 'Desert Pyramid · Gilded Sandstone Keeps',
    accentHex: '#fbbf24',
    skyTop: 0x9a3412,
    skyMid: 0xf59e0b,
    skyBottom: 0xfde68a,
    fogColor: 0xfbbf24,
    fogDensity: 0.0052,
    hemiSky: 0xfef3c7,
    hemiGround: 0x78350f,
    hemiIntensity: 1.28,
    dirColor: 0xffedd5,
    dirIntensity: 2.45,
    rimColor: 0xfdba74,
    rimIntensity: 0.65,
    cloudColor: 0xfffbeb,
    cloudOpacity: 0.72,
    rockDark: 0x78350f,
    rockMid: 0xb45309,
    midCrystalHex: 0xfacc15,
    diamondCrystalHex: 0xfbbf24,
  },
  void_citadel: {
    id: 'void_citadel',
    name: 'Ender Void Citadel',
    tagline: 'Endstone Sky-Bridges · Twin Purpur Towers',
    accentHex: '#c084fc',
    skyTop: 0x160a33,
    skyMid: 0x4c1d95,
    skyBottom: 0x7e22ce,
    fogColor: 0x4c1d95,
    fogDensity: 0.0058,
    hemiSky: 0xf3e8ff,
    hemiGround: 0x2e1065,
    hemiIntensity: 1.4,
    dirColor: 0xf5f3ff,
    dirIntensity: 2.2,
    rimColor: 0xd8b4fe,
    rimIntensity: 0.9,
    cloudColor: 0xa855f7,
    cloudOpacity: 0.5,
    rockDark: 0x261447,
    rockMid: 0x581c87,
    midCrystalHex: 0xa855f7,
    diamondCrystalHex: 0xc084fc,
  },
  obsidian_caldera: {
    id: 'obsidian_caldera',
    name: 'Obsidian Caldera',
    tagline: 'Volcanic Magma Piers · Nether Coliseum',
    accentHex: '#fb7185',
    skyTop: 0x280a0b,
    skyMid: 0x9a3412,
    skyBottom: 0xfb923c,
    fogColor: 0x9a3412,
    fogDensity: 0.0056,
    hemiSky: 0xffedd5,
    hemiGround: 0x451a12,
    hemiIntensity: 1.48,
    dirColor: 0xfff7ed,
    dirIntensity: 2.55,
    rimColor: 0xfdba74,
    rimIntensity: 0.95,
    cloudColor: 0x7c2d12,
    cloudOpacity: 0.58,
    rockDark: 0x3b1814,
    rockMid: 0x6b271c,
    midCrystalHex: 0xf97316,
    diamondCrystalHex: 0xf43f5e,
  },
  sakura_dojo: {
    id: 'sakura_dojo',
    name: 'Cherry Pagoda',
    tagline: 'Blossom Courtyards · Lantern Torii Shrines',
    accentHex: '#f472b6',
    skyTop: 0x4a1942,
    skyMid: 0xdb2777,
    skyBottom: 0xfbcfe8,
    fogColor: 0xe879f9,
    fogDensity: 0.0049,
    hemiSky: 0xfce7f3,
    hemiGround: 0x4c1d3d,
    hemiIntensity: 1.32,
    dirColor: 0xfff1f2,
    dirIntensity: 2.35,
    rimColor: 0xf9a8d4,
    rimIntensity: 0.72,
    cloudColor: 0xfdf2f8,
    cloudOpacity: 0.85,
    rockDark: 0x3f273d,
    rockMid: 0x6b3e62,
    midCrystalHex: 0xf472b6,
    diamondCrystalHex: 0xfbbf24,
  },
  emerald_jungle: {
    id: 'emerald_jungle',
    name: 'Jade Temple',
    tagline: 'Mossy Stone Ruins · Emerald Step Pyramid',
    accentHex: '#4ade80',
    skyTop: 0x064e3b,
    skyMid: 0x10b981,
    skyBottom: 0xa7f3d0,
    fogColor: 0x34d399,
    fogDensity: 0.0054,
    hemiSky: 0xd1fae5,
    hemiGround: 0x14532d,
    hemiIntensity: 1.3,
    dirColor: 0xfefce8,
    dirIntensity: 2.38,
    rimColor: 0x6ee7b7,
    rimIntensity: 0.68,
    cloudColor: 0xecfdf5,
    cloudOpacity: 0.82,
    rockDark: 0x1e3a2f,
    rockMid: 0x2f5e46,
    midCrystalHex: 0x10b981,
    diamondCrystalHex: 0x22d3ee,
  },
  cyber_grid: {
    id: 'cyber_grid',
    name: 'Neon Prism Vault',
    tagline: 'Quartz Horizon · Cyber Glass Citadels',
    accentHex: '#22d3ee',
    skyTop: 0x061028,
    skyMid: 0x0284c7,
    skyBottom: 0x67e8f9,
    fogColor: 0x0369a1,
    fogDensity: 0.0052,
    hemiSky: 0xcffafe,
    hemiGround: 0x0f172a,
    hemiIntensity: 1.42,
    dirColor: 0xe0f2fe,
    dirIntensity: 2.35,
    rimColor: 0x38bdf8,
    rimIntensity: 0.92,
    cloudColor: 0x38bdf8,
    cloudOpacity: 0.45,
    rockDark: 0x0f172a,
    rockMid: 0x1e293b,
    midCrystalHex: 0x22d3ee,
    diamondCrystalHex: 0xa855f7,
  },
};

export function getNextMapTheme(current: MapThemeId): MapThemeId {
  const idx = MAP_THEME_ORDER.indexOf(current);
  return MAP_THEME_ORDER[(idx + 1) % MAP_THEME_ORDER.length];
}

export function pickRandomMapTheme(
  rng: () => number = Math.random,
  exclude?: MapThemeId,
): MapThemeId {
  const pool =
    exclude && MAP_THEME_ORDER.length > 1
      ? MAP_THEME_ORDER.filter((id) => id !== exclude)
      : MAP_THEME_ORDER;
  const idx = Math.floor(rng() * pool.length) % pool.length;
  return pool[Math.max(0, idx)];
}

export function resolveMapTheme(
  choice: MapThemeId | 'random',
  rng: () => number = Math.random,
  exclude?: MapThemeId,
): MapThemeId {
  if (choice !== 'random' && choice in MAP_THEMES) {
    return choice;
  }
  return pickRandomMapTheme(rng, exclude);
}

export function getNextMapChoice(current: MapThemeId | 'random'): MapThemeId | 'random' {
  if (current === 'random') return MAP_THEME_ORDER[0];
  const idx = MAP_THEME_ORDER.indexOf(current);
  if (idx === -1 || idx === MAP_THEME_ORDER.length - 1) return 'random';
  return MAP_THEME_ORDER[idx + 1];
}

export const GAME_MODES: Record<GameMode, GameModeSpec> = {
  solo: {
    id: 'solo',
    label: 'Solo',
    shortLabel: 'Solo',
    description: '5 Teams · 11x11 Bases · 9x9 Mid',
    defaultMap: 'skyforge',
    playersPerTeam: 1,
    activeTeams: ['red', 'blue', 'green', 'yellow', 'purple'],
    mapSize: 55,
    baseSize: 11,
    midSize: 9,
    diamondSize: 5,
  },
  '1v1': {
    id: '1v1',
    label: '1v1 Duel (No Bots)',
    shortLabel: '1v1',
    description: 'Friend Duel · No Bots · 11x11 Bases',
    defaultMap: 'obsidian_caldera',
    playersPerTeam: 1,
    activeTeams: ['red', 'blue'],
    mapSize: 45,
    baseSize: 11,
    midSize: 9,
    diamondSize: 5,
  },
  '2v2': {
    id: '2v2',
    label: 'Duos',
    shortLabel: 'Duos',
    description: '5 Teams · 13x13 Bases · 11x11 Mid',
    defaultMap: 'frostspire',
    playersPerTeam: 2,
    activeTeams: ['red', 'blue', 'green', 'yellow', 'purple'],
    mapSize: 63,
    baseSize: 13,
    midSize: 11,
    diamondSize: 5,
  },
  '3v3': {
    id: '3v3',
    label: 'Trios',
    shortLabel: 'Trios',
    description: '5 Teams · 15x15 Bases · 13x13 Mid',
    defaultMap: 'sunstone',
    playersPerTeam: 3,
    activeTeams: ['red', 'blue', 'green', 'yellow', 'purple'],
    mapSize: 71,
    baseSize: 15,
    midSize: 13,
    diamondSize: 7,
  },
  '4v4': {
    id: '4v4',
    label: 'Squads',
    shortLabel: 'Squads',
    description: '5 Teams · 17x17 Bases · 15x15 Mid',
    defaultMap: 'void_citadel',
    playersPerTeam: 4,
    activeTeams: ['red', 'blue', 'green', 'yellow', 'purple'],
    mapSize: 79,
    baseSize: 17,
    midSize: 15,
    diamondSize: 7,
  },
};

export const TEAM_META: Record<
  TeamId,
  { name: string; shortTag: string; color: string; darkColor: string }
> = {
  red: { name: 'Red', shortTag: 'R', color: '#ef4444', darkColor: '#991b1b' },
  blue: { name: 'Blue', shortTag: 'B', color: '#3b82f6', darkColor: '#1e40af' },
  green: { name: 'Green', shortTag: 'G', color: '#10b981', darkColor: '#065f46' },
  yellow: { name: 'Yellow', shortTag: 'Y', color: '#eab308', darkColor: '#854d0e' },
  purple: { name: 'Purple', shortTag: 'P', color: '#a855f7', darkColor: '#6b21a8' },
};

export interface ArenaBaseRect {
  id: TeamId;
  x: number;
  z: number;
  w: number;
  d: number;
  cx: number;
  cz: number;
}

export interface ArenaData {
  mode: GameMode;
  mapTheme: MapThemeId;
  mapName: string;
  mapWidth: number;
  mapDepth: number;
  centerX: number;
  centerZ: number;
  baseSize: number;
  midSize: number;
  diamondSize: number;
  activeTeams: TeamId[];
  playersPerTeam: number;
  voxels: Map<string, VoxelBlock>;
  teams: Record<TeamId, TeamState>;
  generators: GeneratorNode[];
  baseRects: ArenaBaseRect[];
  midRect: { x: number; z: number; w: number; d: number };
  diamondCenters: Array<{ id: string; x: number; z: number }>;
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

export function inBounds(
  x: number,
  y: number,
  z: number,
  mapWidth = MAP_WIDTH,
  mapDepth = MAP_DEPTH,
): boolean {
  return x >= 0 && x < mapWidth && y >= 0 && y < MAP_HEIGHT_Y && z >= 0 && z < mapDepth;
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

export function packVoxelIndex(
  x: number,
  y: number,
  z: number,
  mapWidth = MAP_WIDTH,
  mapDepth = MAP_DEPTH,
): number {
  if (x < 0 || x >= mapWidth || y < 0 || y >= MAP_HEIGHT_Y || z < 0 || z >= mapDepth) {
    return -1;
  }
  return (y * mapDepth + z) * mapWidth + x;
}

export function fillVoxelOccupancyGrid(
  grid: Uint8Array,
  voxels: Map<string, VoxelBlock>,
  mapWidth = MAP_WIDTH,
  mapDepth = MAP_DEPTH,
  coordCache?: Map<string, number>,
): void {
  grid.fill(0);
  const strideZ = mapWidth;
  const strideY = mapWidth * mapDepth;
  for (const [key, blk] of voxels) {
    let gx: number;
    let gy: number;
    let gz: number;
    const cached = coordCache?.get(key);
    if (cached !== undefined) {
      gx = cached & 0xff;
      gz = (cached >> 8) & 0xff;
      gy = cached >> 16;
    } else {
      const parsed = parseVoxelKey(key);
      gx = parsed.x;
      gy = parsed.y;
      gz = parsed.z;
      if (
        coordCache &&
        gx >= 0 &&
        gx < 256 &&
        gz >= 0 &&
        gz < 256 &&
        gy >= 0 &&
        gy < 256
      ) {
        coordCache.set(key, (gy << 16) | (gz << 8) | gx);
      }
    }
    if (!isOpaqueVoxel(blk)) continue;
    if (gx >= 0 && gx < mapWidth && gy >= 0 && gy < MAP_HEIGHT_Y && gz >= 0 && gz < mapDepth) {
      grid[gy * strideY + gz * strideZ + gx] = 1;
    }
  }
}

export function buildVoxelOccupancyGrid(
  voxels: Map<string, VoxelBlock>,
  mapWidth = MAP_WIDTH,
  mapDepth = MAP_DEPTH,
): Uint8Array {
  const grid = new Uint8Array(MAP_HEIGHT_Y * mapWidth * mapDepth);
  fillVoxelOccupancyGrid(grid, voxels, mapWidth, mapDepth);
  return grid;
}

export function isVoxelOccludedInGrid(
  grid: Uint8Array,
  gx: number,
  gy: number,
  gz: number,
  mapWidth = MAP_WIDTH,
  mapDepth = MAP_DEPTH,
): boolean {
  if (
    gx <= 0 ||
    gx >= mapWidth - 1 ||
    gy <= 0 ||
    gy >= MAP_HEIGHT_Y - 1 ||
    gz <= 0 ||
    gz >= mapDepth - 1
  ) {
    return false;
  }
  const strideZ = mapWidth;
  const strideY = mapWidth * mapDepth;
  const idx = gy * strideY + gz * strideZ + gx;
  return Boolean(
    grid[idx + 1] &&
      grid[idx - 1] &&
      grid[idx + strideZ] &&
      grid[idx - strideZ] &&
      grid[idx + strideY] &&
      grid[idx - strideY],
  );
}

export function setProtectedBlock(
  voxels: Map<string, VoxelBlock>,
  x: number,
  y: number,
  z: number,
  kind: BlockKind,
  owner?: TeamId,
  mapWidth = MAP_WIDTH,
  mapDepth = MAP_DEPTH,
): void {
  if (!inBounds(x, y, z, mapWidth, mapDepth)) return;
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
  kind: BlockKind,
  owner?: TeamId,
  mapWidth = MAP_WIDTH,
  mapDepth = MAP_DEPTH,
): void {
  for (let y = y0; y < y0 + h; y++) {
    for (let z = z0; z < z0 + d; z++) {
      for (let x = x0; x < x0 + w; x++) {
        setProtectedBlock(voxels, x, y, z, kind, owner, mapWidth, mapDepth);
      }
    }
  }
}

function makeInactiveTeam(id: TeamId, centerCoord: number): TeamState {
  const meta = TEAM_META[id];
  const pt = { x: centerCoord, y: BASE_Y, z: centerCoord };
  return {
    id,
    name: meta.name,
    shortTag: meta.shortTag,
    color: meta.color,
    darkColor: meta.darkColor,
    bedAlive: false,
    bedFoot: { ...pt },
    bedHead: { ...pt },
    spawnTile: { ...pt },
    shopNpcTile: { ...pt },
    upgradeNpcTile: { ...pt },
    forgeTile: { ...pt },
    eliminated: true,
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

interface BiomePalette {
  subHull: BlockKind;
  midRim: BlockKind;
  midSurface: BlockKind;
  midAccent: BlockKind;
  midPillar: BlockKind;
  midCap: BlockKind;
  diaSub: BlockKind;
  diaSurface: BlockKind;
  diaPillar: BlockKind;
  baseRim: BlockKind;
  baseCourtyard: BlockKind;
  baseKeepFloorA: BlockKind;
  baseKeepFloorB: BlockKind;
  basePath: BlockKind;
  basePathTrim: BlockKind;
  keepBase: BlockKind;
  keepWall: BlockKind;
  keepPillar: BlockKind;
  keepRoofTrim: BlockKind;
  keepRoofFill: BlockKind;
  stallPillar: BlockKind;
  stallWall: BlockKind;
  stallCanopyCenter: BlockKind;
  parapet: BlockKind;
  flagPole: BlockKind;
  bedPlinth: BlockKind;
}

const BIOME_PALETTES: Record<MapThemeId, BiomePalette> = {
  skyforge: {
    subHull: 'stone',
    midRim: 'stone_bricks',
    midSurface: 'grass',
    midAccent: 'quartz',
    midPillar: 'quartz',
    midCap: 'emerald_block',
    diaSub: 'stone',
    diaSurface: 'quartz',
    diaPillar: 'quartz',
    baseRim: 'stone_bricks',
    baseCourtyard: 'grass',
    baseKeepFloorA: 'wood',
    baseKeepFloorB: 'stone_bricks',
    basePath: 'quartz',
    basePathTrim: 'stone_bricks',
    keepBase: 'stone_bricks',
    keepWall: 'wood',
    keepPillar: 'oak_log',
    keepRoofTrim: 'stone_bricks',
    keepRoofFill: 'wood',
    stallPillar: 'oak_log',
    stallWall: 'wood',
    stallCanopyCenter: 'quartz',
    parapet: 'stone_bricks',
    flagPole: 'oak_log',
    bedPlinth: 'stone_bricks',
  },
  frostspire: {
    subHull: 'packed_ice',
    midRim: 'ice_bricks',
    midSurface: 'snow_block',
    midAccent: 'packed_ice',
    midPillar: 'packed_ice',
    midCap: 'diamond_block',
    diaSub: 'packed_ice',
    diaSurface: 'snow_block',
    diaPillar: 'ice_bricks',
    baseRim: 'ice_bricks',
    baseCourtyard: 'snow_block',
    baseKeepFloorA: 'quartz',
    baseKeepFloorB: 'ice_bricks',
    basePath: 'packed_ice',
    basePathTrim: 'ice_bricks',
    keepBase: 'ice_bricks',
    keepWall: 'quartz',
    keepPillar: 'packed_ice',
    keepRoofTrim: 'ice_bricks',
    keepRoofFill: 'glass',
    stallPillar: 'packed_ice',
    stallWall: 'ice_bricks',
    stallCanopyCenter: 'glass',
    parapet: 'ice_bricks',
    flagPole: 'packed_ice',
    bedPlinth: 'ice_bricks',
  },
  sunstone: {
    subHull: 'sandstone',
    midRim: 'red_sandstone',
    midSurface: 'sandstone',
    midAccent: 'gold_block',
    midPillar: 'red_sandstone',
    midCap: 'gold_block',
    diaSub: 'sandstone',
    diaSurface: 'sandstone',
    diaPillar: 'red_sandstone',
    baseRim: 'red_sandstone',
    baseCourtyard: 'sandstone',
    baseKeepFloorA: 'sandstone',
    baseKeepFloorB: 'red_sandstone',
    basePath: 'gold_block',
    basePathTrim: 'red_sandstone',
    keepBase: 'red_sandstone',
    keepWall: 'sandstone',
    keepPillar: 'red_sandstone',
    keepRoofTrim: 'red_sandstone',
    keepRoofFill: 'sandstone',
    stallPillar: 'red_sandstone',
    stallWall: 'sandstone',
    stallCanopyCenter: 'gold_block',
    parapet: 'sandstone',
    flagPole: 'red_sandstone',
    bedPlinth: 'red_sandstone',
  },
  void_citadel: {
    subHull: 'obsidian',
    midRim: 'obsidian',
    midSurface: 'endstone',
    midAccent: 'purpur_block',
    midPillar: 'purpur_block',
    midCap: 'emerald_block',
    diaSub: 'obsidian',
    diaSurface: 'endstone',
    diaPillar: 'purpur_block',
    baseRim: 'obsidian',
    baseCourtyard: 'endstone',
    baseKeepFloorA: 'endstone',
    baseKeepFloorB: 'purpur_block',
    basePath: 'purpur_block',
    basePathTrim: 'obsidian',
    keepBase: 'obsidian',
    keepWall: 'purpur_block',
    keepPillar: 'obsidian',
    keepRoofTrim: 'obsidian',
    keepRoofFill: 'purpur_block',
    stallPillar: 'obsidian',
    stallWall: 'purpur_block',
    stallCanopyCenter: 'glass',
    parapet: 'purpur_block',
    flagPole: 'purpur_block',
    bedPlinth: 'obsidian',
  },
  obsidian_caldera: {
    subHull: 'nether_bricks',
    midRim: 'obsidian',
    midSurface: 'nether_bricks',
    midAccent: 'magma_block',
    midPillar: 'obsidian',
    midCap: 'magma_block',
    diaSub: 'nether_bricks',
    diaSurface: 'nether_bricks',
    diaPillar: 'obsidian',
    baseRim: 'obsidian',
    baseCourtyard: 'nether_bricks',
    baseKeepFloorA: 'nether_bricks',
    baseKeepFloorB: 'obsidian',
    basePath: 'magma_block',
    basePathTrim: 'obsidian',
    keepBase: 'obsidian',
    keepWall: 'nether_bricks',
    keepPillar: 'obsidian',
    keepRoofTrim: 'obsidian',
    keepRoofFill: 'nether_bricks',
    stallPillar: 'obsidian',
    stallWall: 'nether_bricks',
    stallCanopyCenter: 'magma_block',
    parapet: 'nether_bricks',
    flagPole: 'nether_bricks',
    bedPlinth: 'obsidian',
  },
  sakura_dojo: {
    subHull: 'stone',
    midRim: 'quartz',
    midSurface: 'clay',
    midAccent: 'gold_block',
    midPillar: 'oak_log',
    midCap: 'gold_block',
    diaSub: 'stone',
    diaSurface: 'quartz',
    diaPillar: 'clay',
    baseRim: 'clay',
    baseCourtyard: 'quartz',
    baseKeepFloorA: 'wood',
    baseKeepFloorB: 'quartz',
    basePath: 'clay',
    basePathTrim: 'oak_log',
    keepBase: 'quartz',
    keepWall: 'wood',
    keepPillar: 'oak_log',
    keepRoofTrim: 'clay',
    keepRoofFill: 'wood',
    stallPillar: 'oak_log',
    stallWall: 'clay',
    stallCanopyCenter: 'gold_block',
    parapet: 'clay',
    flagPole: 'oak_log',
    bedPlinth: 'quartz',
  },
  emerald_jungle: {
    subHull: 'stone',
    midRim: 'stone_bricks',
    midSurface: 'grass',
    midAccent: 'emerald_block',
    midPillar: 'oak_log',
    midCap: 'emerald_block',
    diaSub: 'stone',
    diaSurface: 'grass',
    diaPillar: 'stone_bricks',
    baseRim: 'stone_bricks',
    baseCourtyard: 'grass',
    baseKeepFloorA: 'stone_bricks',
    baseKeepFloorB: 'wood',
    basePath: 'wood',
    basePathTrim: 'oak_log',
    keepBase: 'stone_bricks',
    keepWall: 'stone_bricks',
    keepPillar: 'oak_log',
    keepRoofTrim: 'oak_log',
    keepRoofFill: 'stone_bricks',
    stallPillar: 'oak_log',
    stallWall: 'wood',
    stallCanopyCenter: 'emerald_block',
    parapet: 'stone_bricks',
    flagPole: 'oak_log',
    bedPlinth: 'stone_bricks',
  },
  cyber_grid: {
    subHull: 'obsidian',
    midRim: 'quartz',
    midSurface: 'obsidian',
    midAccent: 'diamond_block',
    midPillar: 'glass',
    midCap: 'diamond_block',
    diaSub: 'obsidian',
    diaSurface: 'quartz',
    diaPillar: 'glass',
    baseRim: 'quartz',
    baseCourtyard: 'obsidian',
    baseKeepFloorA: 'quartz',
    baseKeepFloorB: 'obsidian',
    basePath: 'glass',
    basePathTrim: 'quartz',
    keepBase: 'obsidian',
    keepWall: 'quartz',
    keepPillar: 'obsidian',
    keepRoofTrim: 'quartz',
    keepRoofFill: 'glass',
    stallPillar: 'obsidian',
    stallWall: 'quartz',
    stallCanopyCenter: 'diamond_block',
    parapet: 'quartz',
    flagPole: 'obsidian',
    bedPlinth: 'quartz',
  },
};

export function buildArenaMap(
  mode: GameMode = 'solo',
  mapThemeOverride?: MapThemeId,
): ArenaData {
  const spec = GAME_MODES[mode] ?? GAME_MODES.solo;
  const themeId: MapThemeId =
    mapThemeOverride && MAP_THEMES[mapThemeOverride]
      ? mapThemeOverride
      : spec.defaultMap;
  const theme = MAP_THEMES[themeId];
  const pal = BIOME_PALETTES[themeId];

  const mapWidth = spec.mapSize;
  const mapDepth = spec.mapSize;
  const centerCoord = Math.floor(spec.mapSize / 2);
  const centerX = spec.mapSize * 0.5;
  const centerZ = spec.mapSize * 0.5;
  const midSize = spec.midSize;
  const baseSize = spec.baseSize;
  const diamondSize = spec.diamondSize;
  const midStart = centerCoord - Math.floor(midSize / 2);

  const voxels = new Map<string, VoxelBlock>();
  const generators: GeneratorNode[] = [];

  const setMapBlock = (
    x: number,
    y: number,
    z: number,
    kind: BlockKind,
    owner?: TeamId,
  ) => setProtectedBlock(voxels, x, y, z, kind, owner, mapWidth, mapDepth);

  const paintMapBox = (
    x0: number,
    y0: number,
    z0: number,
    w: number,
    h: number,
    d: number,
    kind: BlockKind,
    owner?: TeamId,
  ) => paintBox(voxels, x0, y0, z0, w, h, d, kind, owner, mapWidth, mapDepth);

  // =========================================================================
  // 1. CENTRAL EMERALD MID ISLAND (Distinct Architecture Per Map Theme)
  // =========================================================================
  if (midSize >= 13) {
    paintMapBox(midStart + 1, 3, midStart + 1, midSize - 2, 1, midSize - 2, pal.subHull);
  }
  paintMapBox(midStart, 4, midStart, midSize, 1, midSize, pal.subHull);
  paintMapBox(midStart, 5, midStart, midSize, 1, midSize, pal.midRim);
  paintMapBox(midStart + 1, 5, midStart + 1, midSize - 2, 1, midSize - 2, pal.midSurface);

  const emOffset = midSize >= 13 ? 3 : 2;
  const pillarOffset = Math.floor(midSize / 2) - 1;
  const altarHalf = midSize >= 13 ? 2 : 1;

  if (themeId === 'skyforge') {
    // Classic Emerald Meadow Sanctum: Quartz altar + 4 quartz columns + center spire
    paintMapBox(
      centerCoord - altarHalf,
      5,
      centerCoord - altarHalf,
      altarHalf * 2 + 1,
      1,
      altarHalf * 2 + 1,
      'quartz',
    );
    for (const [px, pz] of [
      [centerCoord - pillarOffset, centerCoord - pillarOffset],
      [centerCoord + pillarOffset, centerCoord - pillarOffset],
      [centerCoord - pillarOffset, centerCoord + pillarOffset],
      [centerCoord + pillarOffset, centerCoord + pillarOffset],
    ]) {
      paintMapBox(px, 6, pz, 1, 4, 1, 'quartz');
      setMapBlock(px, 10, pz, 'emerald_block');
    }
    if (midSize >= 13) {
      for (const [lx, lz] of [
        [centerCoord - pillarOffset, centerCoord],
        [centerCoord + pillarOffset, centerCoord],
        [centerCoord, centerCoord - pillarOffset],
        [centerCoord, centerCoord + pillarOffset],
      ]) {
        setMapBlock(lx, 6, lz, 'stone_bricks');
        setMapBlock(lx, 7, lz, 'lantern');
      }
    }
    paintMapBox(centerCoord, 6, centerCoord, 1, 4, 1, 'quartz');
    setMapBlock(centerCoord, 10, centerCoord, 'emerald_block');
  } else if (themeId === 'frostspire') {
    // Frostspire Glacier: Ice-rink altar, 4 frosted ice spires + overhead glass/ice ring canopy
    paintMapBox(
      centerCoord - altarHalf,
      5,
      centerCoord - altarHalf,
      altarHalf * 2 + 1,
      1,
      altarHalf * 2 + 1,
      'packed_ice',
    );
    // Frosted snow corners chamfering outer Mid edge
    for (const [cx, cz] of [
      [midStart, midStart],
      [midStart + midSize - 1, midStart],
      [midStart, midStart + midSize - 1],
      [midStart + midSize - 1, midStart + midSize - 1],
    ]) {
      setMapBlock(cx, 6, cz, 'packed_ice');
      setMapBlock(cx, 7, cz, 'glass');
    }
    for (const [px, pz] of [
      [centerCoord - pillarOffset, centerCoord - pillarOffset],
      [centerCoord + pillarOffset, centerCoord - pillarOffset],
      [centerCoord - pillarOffset, centerCoord + pillarOffset],
      [centerCoord + pillarOffset, centerCoord + pillarOffset],
    ]) {
      paintMapBox(px, 6, pz, 1, 3, 1, 'ice_bricks');
      paintMapBox(px, 9, pz, 1, 3, 1, 'packed_ice');
      setMapBlock(px, 12, pz, 'glass');
      setMapBlock(px, 13, pz, 'diamond_block');
    }
    // Elevated Frosted Glass + Ice Arch Canopy above center
    for (let u = -pillarOffset; u <= pillarOffset; u++) {
      setMapBlock(centerCoord + u, 11, centerCoord - pillarOffset, u === 0 ? 'lantern' : 'glass');
      setMapBlock(centerCoord + u, 11, centerCoord + pillarOffset, u === 0 ? 'lantern' : 'glass');
      setMapBlock(centerCoord - pillarOffset, 11, centerCoord + u, u === 0 ? 'lantern' : 'glass');
      setMapBlock(centerCoord + pillarOffset, 11, centerCoord + u, u === 0 ? 'lantern' : 'glass');
    }
    // Central Frozen Crystal Spire
    paintMapBox(centerCoord, 6, centerCoord, 1, 3, 1, 'packed_ice');
    paintMapBox(centerCoord, 9, centerCoord, 1, 3, 1, 'glass');
    setMapBlock(centerCoord, 12, centerCoord, 'emerald_block');
    setMapBlock(centerCoord, 13, centerCoord, 'lantern');
  } else if (themeId === 'sunstone') {
    // Sunstone Ziggurat: Climbable sandstone steps on diagonals + elevated pyramid canopy + golden obelisk
    paintMapBox(
      centerCoord - altarHalf,
      5,
      centerCoord - altarHalf,
      altarHalf * 2 + 1,
      1,
      altarHalf * 2 + 1,
      'gold_block',
    );
    // Four diagonal stepped pyramid buttresses (leaving cardinal emerald generator tiles at BASE_Y clear!)
    for (const [sx, sz] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ]) {
      // Base step (y=6)
      setMapBlock(centerCoord + sx * (pillarOffset - 1), 6, centerCoord + sz * pillarOffset, 'sandstone');
      setMapBlock(centerCoord + sx * pillarOffset, 6, centerCoord + sz * (pillarOffset - 1), 'sandstone');
      setMapBlock(centerCoord + sx * pillarOffset, 6, centerCoord + sz * pillarOffset, 'red_sandstone');
      // Corner brazier column (y=7..9)
      setMapBlock(centerCoord + sx * pillarOffset, 7, centerCoord + sz * pillarOffset, 'sandstone');
      setMapBlock(centerCoord + sx * pillarOffset, 8, centerCoord + sz * pillarOffset, 'gold_block');
      setMapBlock(centerCoord + sx * pillarOffset, 9, centerCoord + sz * pillarOffset, 'lantern');
      // Inner pyramid step tier (y=6..7) around center obelisk
      if (pillarOffset >= 3) {
        setMapBlock(centerCoord + sx * 2, 6, centerCoord + sz * 2, 'sandstone');
        setMapBlock(centerCoord + sx * 2, 7, centerCoord + sz * 2, 'red_sandstone');
      }
      setMapBlock(centerCoord + sx, 6, centerCoord + sz, 'sandstone');
      setMapBlock(centerCoord + sx, 7, centerCoord + sz, 'red_sandstone');
      setMapBlock(centerCoord + sx, 8, centerCoord + sz, 'gold_block');
    }
    // Grand Pyramid Capstone Roof (y=9..12) supported over central altar
    paintMapBox(centerCoord - 1, 9, centerCoord - 1, 3, 1, 3, 'sandstone');
    setMapBlock(centerCoord, 10, centerCoord, 'red_sandstone');
    setMapBlock(centerCoord, 11, centerCoord, 'gold_block');
    setMapBlock(centerCoord, 12, centerCoord, 'emerald_block');
    // Cardinal gold floor inlay & lantern bollards on mid-edges
    for (const [lx, lz] of [
      [midStart + 1, centerCoord],
      [midStart + midSize - 2, centerCoord],
      [centerCoord, midStart + 1],
      [centerCoord, midStart + midSize - 2],
    ]) {
      setMapBlock(lx, 5, lz, 'red_sandstone');
    }
  } else if (themeId === 'void_citadel') {
    // Ender Void Citadel: Obsidian octagon floor, 4 towering Purpur End-City towers + sky-bridges
    paintMapBox(
      centerCoord - altarHalf,
      5,
      centerCoord - altarHalf,
      altarHalf * 2 + 1,
      1,
      altarHalf * 2 + 1,
      'obsidian',
    );
    // 4 Towering Purpur Gate Towers
    for (const [px, pz] of [
      [centerCoord - pillarOffset, centerCoord - pillarOffset],
      [centerCoord + pillarOffset, centerCoord - pillarOffset],
      [centerCoord - pillarOffset, centerCoord + pillarOffset],
      [centerCoord + pillarOffset, centerCoord + pillarOffset],
    ]) {
      paintMapBox(px, 6, pz, 1, 2, 1, 'obsidian');
      paintMapBox(px, 8, pz, 1, 4, 1, 'purpur_block');
      setMapBlock(px, 12, pz, 'glass');
      setMapBlock(px, 13, pz, 'lantern');
    }
    // Overhead Purpur & Glass Sky-Cross Bridges at y=11 (clear walk space below)
    for (let u = -pillarOffset + 1; u <= pillarOffset - 1; u++) {
      setMapBlock(centerCoord + u, 11, centerCoord, u === 0 ? 'emerald_block' : 'purpur_block');
      setMapBlock(centerCoord, 11, centerCoord + u, u === 0 ? 'emerald_block' : 'purpur_block');
      setMapBlock(centerCoord + u, 11, centerCoord - pillarOffset, 'glass');
      setMapBlock(centerCoord + u, 11, centerCoord + pillarOffset, 'glass');
      setMapBlock(centerCoord - pillarOffset, 11, centerCoord + u, 'glass');
      setMapBlock(centerCoord + pillarOffset, 11, centerCoord + u, 'glass');
    }
    // Central Floating Void Core Beacon
    paintMapBox(centerCoord, 6, centerCoord, 1, 2, 1, 'obsidian');
    paintMapBox(centerCoord, 8, centerCoord, 1, 2, 1, 'glass');
    setMapBlock(centerCoord, 10, centerCoord, 'purpur_block');
    setMapBlock(centerCoord, 12, centerCoord, 'emerald_block');
    setMapBlock(centerCoord, 13, centerCoord, 'lantern');
  } else if (themeId === 'sakura_dojo') {
    // Cherry Pagoda: Tiered Pagoda Pavilion + Golden Lantern Eaves
    paintMapBox(
      centerCoord - altarHalf,
      5,
      centerCoord - altarHalf,
      altarHalf * 2 + 1,
      1,
      altarHalf * 2 + 1,
      'quartz',
    );
    for (const [px, pz] of [
      [centerCoord - pillarOffset, centerCoord - pillarOffset],
      [centerCoord + pillarOffset, centerCoord - pillarOffset],
      [centerCoord - pillarOffset, centerCoord + pillarOffset],
      [centerCoord + pillarOffset, centerCoord + pillarOffset],
    ]) {
      paintMapBox(px, 6, pz, 1, 4, 1, 'oak_log');
      setMapBlock(px, 10, pz, 'clay');
      setMapBlock(px, 11, pz, 'lantern');
    }
    // Overhanging Pagoda Roof Tier above Mid (y=10..12)
    for (let u = -pillarOffset + 1; u <= pillarOffset - 1; u++) {
      setMapBlock(centerCoord + u, 10, centerCoord - pillarOffset, 'clay');
      setMapBlock(centerCoord + u, 10, centerCoord + pillarOffset, 'clay');
      setMapBlock(centerCoord - pillarOffset, 10, centerCoord + u, 'clay');
      setMapBlock(centerCoord + pillarOffset, 10, centerCoord + u, 'clay');
    }
    paintMapBox(centerCoord - 1, 11, centerCoord - 1, 3, 1, 3, 'wood');
    setMapBlock(centerCoord, 6, centerCoord, 'quartz');
    paintMapBox(centerCoord, 7, centerCoord, 1, 2, 1, 'clay');
    setMapBlock(centerCoord, 12, centerCoord, 'gold_block');
    setMapBlock(centerCoord, 13, centerCoord, 'emerald_block');
  } else if (themeId === 'emerald_jungle') {
    // Jade Temple: Mossy Ruins & Stepped Jade Emerald Shrine
    paintMapBox(
      centerCoord - altarHalf,
      5,
      centerCoord - altarHalf,
      altarHalf * 2 + 1,
      1,
      altarHalf * 2 + 1,
      'stone_bricks',
    );
    for (const [px, pz] of [
      [centerCoord - pillarOffset, centerCoord - pillarOffset],
      [centerCoord + pillarOffset, centerCoord - pillarOffset],
      [centerCoord - pillarOffset, centerCoord + pillarOffset],
      [centerCoord + pillarOffset, centerCoord + pillarOffset],
    ]) {
      paintMapBox(px, 6, pz, 1, 3, 1, 'stone_bricks');
      paintMapBox(px, 9, pz, 1, 2, 1, 'oak_log');
      setMapBlock(px, 11, pz, 'emerald_block');
    }
    // Ancient Vine-Stone Arches & Jade Canopy
    for (const [sx, sz] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ]) {
      setMapBlock(centerCoord + sx, 6, centerCoord + sz, 'stone_bricks');
      setMapBlock(centerCoord + sx, 7, centerCoord + sz, 'emerald_ore');
    }
    paintMapBox(centerCoord - 1, 10, centerCoord - 1, 3, 1, 3, 'stone_bricks');
    setMapBlock(centerCoord, 11, centerCoord, 'emerald_block');
    setMapBlock(centerCoord, 12, centerCoord, 'lantern');
  } else if (themeId === 'cyber_grid') {
    // Neon Prism Vault: Glass Cyber Columns & Suspended Diamond-Core Halo
    paintMapBox(
      centerCoord - altarHalf,
      5,
      centerCoord - altarHalf,
      altarHalf * 2 + 1,
      1,
      altarHalf * 2 + 1,
      'quartz',
    );
    for (let u = -pillarOffset; u <= pillarOffset; u++) {
      if (Math.abs(u) >= 2 && Math.abs(u) !== emOffset) {
        setMapBlock(centerCoord + u, 5, centerCoord, 'glass');
        setMapBlock(centerCoord, 5, centerCoord + u, 'glass');
      }
    }
    for (const [px, pz] of [
      [centerCoord - pillarOffset, centerCoord - pillarOffset],
      [centerCoord + pillarOffset, centerCoord - pillarOffset],
      [centerCoord - pillarOffset, centerCoord + pillarOffset],
      [centerCoord + pillarOffset, centerCoord + pillarOffset],
    ]) {
      setMapBlock(px, 6, pz, 'obsidian');
      paintMapBox(px, 7, pz, 1, 3, 1, 'glass');
      setMapBlock(px, 10, pz, 'diamond_block');
      setMapBlock(px, 11, pz, 'lantern');
    }
    for (let u = -pillarOffset + 1; u <= pillarOffset - 1; u++) {
      setMapBlock(centerCoord + u, 11, centerCoord - pillarOffset, 'quartz');
      setMapBlock(centerCoord + u, 11, centerCoord + pillarOffset, 'quartz');
      setMapBlock(centerCoord - pillarOffset, 11, centerCoord + u, 'quartz');
      setMapBlock(centerCoord + pillarOffset, 11, centerCoord + u, 'quartz');
    }
    paintMapBox(centerCoord, 6, centerCoord, 1, 2, 1, 'obsidian');
    paintMapBox(centerCoord, 8, centerCoord, 1, 2, 1, 'glass');
    setMapBlock(centerCoord, 10, centerCoord, 'diamond_block');
    setMapBlock(centerCoord, 11, centerCoord, 'emerald_block');
    setMapBlock(centerCoord, 12, centerCoord, 'lantern');
  } else {
    // Obsidian Caldera: Volcanic magma channels, overhead obsidian battle arch & ruined bridge piers
    paintMapBox(
      centerCoord - altarHalf,
      5,
      centerCoord - altarHalf,
      altarHalf * 2 + 1,
      1,
      altarHalf * 2 + 1,
      'obsidian',
    );
    // Glowing magma channels across Mid
    for (let u = -pillarOffset; u <= pillarOffset; u++) {
      if (Math.abs(u) >= 2 && Math.abs(u) !== emOffset) {
        setMapBlock(centerCoord + u, 5, centerCoord, 'magma_block');
        setMapBlock(centerCoord, 5, centerCoord + u, 'magma_block');
      }
    }
    // Jagged Obsidian Volcano Pillars at corners
    for (const [px, pz] of [
      [centerCoord - pillarOffset, centerCoord - pillarOffset],
      [centerCoord + pillarOffset, centerCoord - pillarOffset],
      [centerCoord - pillarOffset, centerCoord + pillarOffset],
      [centerCoord + pillarOffset, centerCoord + pillarOffset],
    ]) {
      paintMapBox(px, 6, pz, 1, 3, 1, 'nether_bricks');
      setMapBlock(px, 9, pz, 'magma_block');
      setMapBlock(px, 10, pz, 'obsidian');
      setMapBlock(px, 11, pz, 'lantern');
    }
    // High Diagonal Obsidian Battle Arch overhead
    for (let d = -pillarOffset + 1; d <= pillarOffset - 1; d++) {
      setMapBlock(centerCoord + d, 10, centerCoord + d, Math.abs(d) <= 1 ? 'magma_block' : 'obsidian');
      setMapBlock(centerCoord + d, 10, centerCoord - d, Math.abs(d) <= 1 ? 'magma_block' : 'obsidian');
    }
    setMapBlock(centerCoord, 6, centerCoord, 'magma_block');
    paintMapBox(centerCoord, 7, centerCoord, 1, 3, 1, 'obsidian');
    setMapBlock(centerCoord, 11, centerCoord, 'emerald_block');

    // Short ruined Nether-brick piers extending 2 blocks off Mid cardinal flanks (well clear of baseRects)
    for (const [dx, dz] of [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ]) {
      const edgeDist = Math.floor(midSize / 2) + 1;
      for (let step = 0; step < 2; step++) {
        const px = centerCoord + dx * (edgeDist + step);
        const pz = centerCoord + dz * (edgeDist + step);
        setMapBlock(px, 5, pz, step === 0 ? 'nether_bricks' : 'obsidian');
      }
    }
  }

  // Emerald Altar Inlay & Emerald Generators (consistent reachable BASE_Y tiles!)
  setMapBlock(centerCoord, 5, centerCoord, 'emerald_block');
  setMapBlock(centerCoord - 1, 5, centerCoord, 'emerald_ore');
  setMapBlock(centerCoord + 1, 5, centerCoord, 'emerald_ore');
  setMapBlock(centerCoord, 5, centerCoord - 1, 'emerald_ore');
  setMapBlock(centerCoord, 5, centerCoord + 1, 'emerald_ore');
  setMapBlock(centerCoord - emOffset, 5, centerCoord, 'emerald_block');
  setMapBlock(centerCoord + emOffset, 5, centerCoord, 'emerald_block');
  if (midSize >= 13) {
    setMapBlock(centerCoord, 5, centerCoord - emOffset, 'emerald_block');
    setMapBlock(centerCoord, 5, centerCoord + emOffset, 'emerald_block');
  }

  generators.push(
    { id: 'em_w', x: centerCoord - emOffset, y: BASE_Y, z: centerCoord, type: 'emerald', timer: 12, interval: 18 },
    { id: 'em_e', x: centerCoord + emOffset, y: BASE_Y, z: centerCoord, type: 'emerald', timer: 5, interval: 18 },
  );
  if (midSize >= 13) {
    generators.push(
      { id: 'em_n', x: centerCoord, y: BASE_Y, z: centerCoord - emOffset, type: 'emerald', timer: 9, interval: 18 },
      { id: 'em_s', x: centerCoord, y: BASE_Y, z: centerCoord + emOffset, type: 'emerald', timer: 15, interval: 18 },
    );
  }

  // =========================================================================
  // 2. DIAMOND OUTPOST ISLANDS (Distinct Shrine Silhouettes Per Theme)
  // =========================================================================
  const diaHalf = Math.floor(diamondSize / 2);
  const pentagonRadius =
    baseSize === 11 ? 20 : baseSize === 13 ? 23 : baseSize === 15 ? 26 : 29;
  const diamondCenters: Array<{ id: string; x: number; z: number }> = [];

  if (spec.activeTeams.length === 5) {
    const diaRadius = Math.round(pentagonRadius * 0.72);
    for (let k = 0; k < 5; k++) {
      const ang = -Math.PI / 2 + (k + 0.5) * ((Math.PI * 2) / 5);
      diamondCenters.push({
        id: `dia_${k}`,
        x: Math.round(centerCoord + Math.cos(ang) * diaRadius),
        z: Math.round(centerCoord + Math.sin(ang) * diaRadius),
      });
    }
  } else {
    const diaDistFromEdge = 6 + diaHalf;
    diamondCenters.push(
      { id: 'dia_n', x: centerCoord, z: diaDistFromEdge },
      { id: 'dia_s', x: centerCoord, z: mapDepth - 1 - diaDistFromEdge },
      { id: 'dia_w', x: diaDistFromEdge, z: centerCoord },
      { id: 'dia_e', x: mapWidth - 1 - diaDistFromEdge, z: centerCoord },
    );
  }

  for (const d of diamondCenters) {
    paintMapBox(d.x - diaHalf, 4, d.z - diaHalf, diamondSize, 1, diamondSize, pal.diaSub);
    paintMapBox(d.x - diaHalf, 5, d.z - diaHalf, diamondSize, 1, diamondSize, pal.diaSurface);
    paintMapBox(d.x - 1, 5, d.z - 1, 3, 1, 3, 'diamond_ore');
    setMapBlock(d.x, 5, d.z, 'diamond_block');

    if (themeId === 'skyforge') {
      setMapBlock(d.x - diaHalf, 6, d.z - diaHalf, 'quartz');
      setMapBlock(d.x + diaHalf, 6, d.z - diaHalf, 'quartz');
      setMapBlock(d.x - diaHalf, 6, d.z + diaHalf, 'quartz');
      setMapBlock(d.x + diaHalf, 6, d.z + diaHalf, 'quartz');
    } else if (themeId === 'frostspire') {
      // Twin Frozen Arch Columns over the Diamond Outpost
      for (const sx of [-diaHalf, diaHalf]) {
        paintMapBox(d.x + sx, 6, d.z - diaHalf, 1, 3, 1, 'packed_ice');
        paintMapBox(d.x + sx, 6, d.z + diaHalf, 1, 3, 1, 'packed_ice');
        setMapBlock(d.x + sx, 9, d.z - diaHalf, 'glass');
        setMapBlock(d.x + sx, 9, d.z + diaHalf, 'glass');
      }
      for (let oz = -diaHalf + 1; oz <= diaHalf - 1; oz++) {
        setMapBlock(d.x - diaHalf, 9, d.z + oz, 'ice_bricks');
        setMapBlock(d.x + diaHalf, 9, d.z + oz, 'ice_bricks');
      }
    } else if (themeId === 'sunstone') {
      // Desert Sun Obelisk Pillars with gold tips
      for (const [ox, oz] of [
        [d.x - diaHalf, d.z - diaHalf],
        [d.x + diaHalf, d.z - diaHalf],
        [d.x - diaHalf, d.z + diaHalf],
        [d.x + diaHalf, d.z + diaHalf],
      ]) {
        setMapBlock(ox, 6, oz, 'red_sandstone');
        setMapBlock(ox, 7, oz, 'sandstone');
        setMapBlock(ox, 8, oz, 'gold_block');
      }
    } else if (themeId === 'void_citadel') {
      // End-City Purpur & Glass Halo Pylons
      for (const [ox, oz] of [
        [d.x - diaHalf, d.z - diaHalf],
        [d.x + diaHalf, d.z - diaHalf],
        [d.x - diaHalf, d.z + diaHalf],
        [d.x + diaHalf, d.z + diaHalf],
      ]) {
        setMapBlock(ox, 6, oz, 'obsidian');
        setMapBlock(ox, 7, oz, 'purpur_block');
        setMapBlock(ox, 8, oz, 'purpur_block');
        setMapBlock(ox, 9, oz, 'lantern');
      }
    } else if (themeId === 'sakura_dojo') {
      // Blossom Torii Corner Posts with Golden Lantern Caps
      for (const [ox, oz] of [
        [d.x - diaHalf, d.z - diaHalf],
        [d.x + diaHalf, d.z - diaHalf],
        [d.x - diaHalf, d.z + diaHalf],
        [d.x + diaHalf, d.z + diaHalf],
      ]) {
        setMapBlock(ox, 6, oz, 'oak_log');
        setMapBlock(ox, 7, oz, 'clay');
        setMapBlock(ox, 8, oz, 'lantern');
      }
    } else if (themeId === 'emerald_jungle') {
      // Overgrown Stone-Brick Ruin Columns & Emerald Trim
      for (const [ox, oz] of [
        [d.x - diaHalf, d.z - diaHalf],
        [d.x + diaHalf, d.z - diaHalf],
        [d.x - diaHalf, d.z + diaHalf],
        [d.x + diaHalf, d.z + diaHalf],
      ]) {
        setMapBlock(ox, 6, oz, 'stone_bricks');
        setMapBlock(ox, 7, oz, 'oak_log');
        setMapBlock(ox, 8, oz, 'emerald_block');
      }
    } else if (themeId === 'cyber_grid') {
      // Neon Glass & Quartz Diamond Beacon Posts
      for (const [ox, oz] of [
        [d.x - diaHalf, d.z - diaHalf],
        [d.x + diaHalf, d.z - diaHalf],
        [d.x - diaHalf, d.z + diaHalf],
        [d.x + diaHalf, d.z + diaHalf],
      ]) {
        setMapBlock(ox, 6, oz, 'obsidian');
        setMapBlock(ox, 7, oz, 'glass');
        setMapBlock(ox, 8, oz, 'diamond_block');
        setMapBlock(ox, 9, oz, 'lantern');
      }
    } else {
      // Obsidian Caldera: Jagged Obsidian & Magma Brazier Spires
      for (const [ox, oz] of [
        [d.x - diaHalf, d.z - diaHalf],
        [d.x + diaHalf, d.z - diaHalf],
        [d.x - diaHalf, d.z + diaHalf],
        [d.x + diaHalf, d.z + diaHalf],
      ]) {
        setMapBlock(ox, 6, oz, 'magma_block');
        setMapBlock(ox, 7, oz, 'obsidian');
        setMapBlock(ox, 8, oz, 'lantern');
      }
    }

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

  // =========================================================================
  // 3. TEAM BASE ISLANDS (Distinct Biome Keeps, Roofs, & Courtyards)
  // =========================================================================
  const uMax = baseSize - 1;
  const maxIdx = mapWidth - 2;
  const baseHalfFloor = Math.floor(baseSize / 2);
  const cornerDefs: Record<
    TeamId,
    { id: TeamId; ox: number; oz: number; dirX: number; dirZ: number }
  > = {
    red: { id: 'red', ox: 1, oz: 1, dirX: 1, dirZ: 1 },
    blue: { id: 'blue', ox: maxIdx, oz: maxIdx, dirX: -1, dirZ: -1 },
    green: { id: 'green', ox: maxIdx, oz: maxIdx, dirX: -1, dirZ: -1 },
    yellow: { id: 'yellow', ox: 1, oz: maxIdx, dirX: 1, dirZ: -1 },
    purple: { id: 'purple', ox: centerCoord - baseHalfFloor, oz: 1, dirX: 1, dirZ: 1 },
  };

  if (spec.activeTeams.length === 5) {
    const pentagonOrder: TeamId[] = ['purple', 'blue', 'green', 'yellow', 'red'];
    for (let k = 0; k < pentagonOrder.length; k++) {
      const tid = pentagonOrder[k];
      const ang = -Math.PI / 2 + k * ((Math.PI * 2) / 5);
      const cx = Math.round(centerCoord + Math.cos(ang) * pentagonRadius);
      const cz = Math.round(centerCoord + Math.sin(ang) * pentagonRadius);
      const rx = Math.max(1, Math.min(mapWidth - 1 - baseSize, cx - baseHalfFloor));
      const rz = Math.max(1, Math.min(mapDepth - 1 - baseSize, cz - baseHalfFloor));
      const dirX = cx <= centerCoord ? 1 : -1;
      const dirZ = cz <= centerCoord ? 1 : -1;
      cornerDefs[tid] = {
        id: tid,
        ox: dirX > 0 ? rx : rx + uMax,
        oz: dirZ > 0 ? rz : rz + uMax,
        dirX,
        dirZ,
      };
    }
  }

  const teams = {} as Record<TeamId, TeamState>;
  for (const tid of ['red', 'blue', 'green', 'yellow', 'purple'] as TeamId[]) {
    if (!spec.activeTeams.includes(tid)) {
      teams[tid] = makeInactiveTeam(tid, centerCoord);
    }
  }

  const keepMax = uMax >= 14 ? 5 : 4;
  const exitCoord = Math.floor(uMax / 2); // 5 (Solo), 6 (2v2), 7 (3v3), 8 (4v4)
  const baseRects: ArenaBaseRect[] = [];

  for (const tid of spec.activeTeams) {
    const b = cornerDefs[tid];
    const uv = (u: number, v: number) => ({
      x: b.ox + b.dirX * u,
      z: b.oz + b.dirZ * v,
    });
    const setUV = (u: number, y: number, v: number, kind: BlockKind, owner?: TeamId) => {
      const p = uv(u, v);
      setMapBlock(p.x, y, p.z, kind, owner);
    };

    const cornerA = uv(0, 0);
    const cornerB = uv(uMax, uMax);
    const rx = Math.min(cornerA.x, cornerB.x);
    const rz = Math.min(cornerA.z, cornerB.z);
    baseRects.push({
      id: b.id,
      x: rx,
      z: rz,
      w: baseSize,
      d: baseSize,
      cx: rx + baseSize * 0.5,
      cz: rz + baseSize * 0.5,
    });

    // A. Multi-tier Island Sub-Hull (y=2..4) & Walkable Biome Deck (y=5)
    for (let u = 2; u <= uMax - 3; u++) {
      for (let v = 2; v <= uMax - 3; v++) {
        setUV(u, 2, v, pal.subHull);
      }
    }
    for (let u = 1; u <= uMax - 1; u++) {
      for (let v = 1; v <= uMax - 1; v++) {
        setUV(u, 3, v, pal.subHull);
      }
    }
    for (let u = 0; u <= uMax; u++) {
      for (let v = 0; v <= uMax; v++) {
        setUV(u, 4, v, pal.subHull);
        setUV(u, 5, v, pal.baseRim);
      }
    }

    // Courtyard terrain surface (u=1..uMax-1, v=1..uMax-1)
    for (let u = 1; u <= uMax - 1; u++) {
      for (let v = 1; v <= uMax - 1; v++) {
        setUV(u, 5, v, pal.baseCourtyard);
      }
    }

    // Keep interior floor (u=0..keepMax, v=0..keepMax) — completely solid & flat at y=5
    for (let u = 0; u <= keepMax; u++) {
      for (let v = 0; v <= keepMax; v++) {
        const isEdge = u === 0 || v === 0 || u === keepMax || v === keepMax;
        setUV(
          u,
          5,
          v,
          isEdge ? pal.baseRim : (u + v) % 2 === 0 ? pal.baseKeepFloorA : pal.baseKeepFloorB,
        );
      }
    }

    // Diagonal walkway from Keep spawn -> Bed -> Bridge Exits
    for (let d = 3; d <= uMax - 1; d++) {
      setUV(d, 5, d, pal.basePath);
      if (d < uMax - 1) setUV(d + 1, 5, d, pal.basePathTrim);
      if (d < uMax - 1) setUV(d, 5, d + 1, pal.basePathTrim);
    }
    // Bridge exit walkways along outer deck center (stay flat at y=5 for void bridging)
    for (let k = keepMax + 2; k <= uMax; k++) {
      setUV(k, 5, exitCoord, pal.basePathTrim);
      setUV(exitCoord, 5, k, pal.basePathTrim);
    }

    // Forge Hearth pit floor at back-corner (u=1..2, v=1..2)
    setUV(1, 5, 1, 'forge_block');
    setUV(2, 5, 1, 'iron_ore');
    setUV(1, 5, 2, 'gold_ore');
    setUV(2, 5, 2, 'forge_block');

    // B. Biome-Specific Base Keep Architecture (y=6..12)
    // Back Keep Walls (u=0 or v=0)
    for (let i = 0; i <= keepMax; i++) {
      setUV(0, 6, i, pal.keepBase);
      setUV(i, 6, 0, pal.keepBase);

      const isAccent = i === 2 || (keepMax >= 5 && i === 3);
      setUV(0, 7, i, isAccent ? 'wool' : pal.keepWall, isAccent ? b.id : undefined);
      setUV(i, 7, 0, isAccent ? 'wool' : pal.keepWall, isAccent ? b.id : undefined);

      setUV(0, 8, i, isAccent ? 'wool' : pal.keepWall, isAccent ? b.id : undefined);
      setUV(i, 8, 0, isAccent ? 'wool' : pal.keepWall, isAccent ? b.id : undefined);

      setUV(0, 9, i, pal.keepBase);
      setUV(i, 9, 0, pal.keepBase);
    }

    // Corner & Arch Columns
    for (const [pu, pv] of [
      [0, 0],
      [keepMax, 0],
      [0, keepMax],
    ]) {
      for (let y = 6; y <= 9; y++) {
        setUV(pu, y, pv, pal.keepPillar);
      }
    }

    // Keep Archway Front Trim (y=9)
    for (let i = 1; i <= keepMax - 1; i++) {
      setUV(keepMax, 9, i, pal.keepWall);
      setUV(i, 9, keepMax, pal.keepWall);
    }
    setUV(keepMax, 9, keepMax, pal.keepPillar);

    // Warm lanterns under the Keep ceiling corners
    setUV(1, 9, keepMax - 1, 'lantern');
    setUV(keepMax - 1, 9, 1, 'lantern');
    setUV(1, 9, 1, 'lantern');

    // Theme-Distinct Keep Roofs & Silhouettes!
    for (let u = 0; u <= keepMax; u++) {
      for (let v = 0; v <= keepMax; v++) {
        const outerEdge = u === 0 || v === 0 || u === keepMax || v === keepMax;
        if (themeId === 'frostspire') {
          // Frostspire: Ice-brick eaves with glowing frosted glass skylight ceiling
          setUV(u, 10, v, outerEdge ? 'ice_bricks' : (u === 3 && v === 3 ? 'ice_bricks' : 'glass'));
        } else if (themeId === 'sunstone') {
          // Sunstone: Flat sandstone parapet roof with gold center block & crenellated corner merlons
          setUV(u, 10, v, outerEdge ? 'red_sandstone' : (u === 3 && v === 3 ? 'gold_block' : 'sandstone'));
        } else if (themeId === 'void_citadel') {
          // Void Citadel: Obsidian eaves + Purpur vaulted roof
          setUV(u, 10, v, outerEdge ? 'obsidian' : (u === 3 && v === 3 ? 'purpur_block' : 'purpur_block'));
        } else if (themeId === 'obsidian_caldera') {
          // Obsidian Caldera: Obsidian eaves + Nether-brick roof + glowing magma keystone
          setUV(u, 10, v, outerEdge ? 'obsidian' : (u === 3 && v === 3 ? 'magma_block' : 'nether_bricks'));
        } else {
          setUV(u, 10, v, outerEdge ? pal.keepRoofTrim : pal.keepRoofFill);
        }
      }
    }

    if (themeId === 'skyforge') {
      // Classic peaked wooden gable roof
      for (let u = 1; u <= keepMax - 1; u++) {
        for (let v = 1; v <= keepMax - 1; v++) {
          setUV(u, 11, v, u === v ? 'wool' : 'wood', u === v ? b.id : undefined);
        }
      }
      setUV(0, 11, 0, 'stone_bricks');
      setUV(keepMax, 11, 0, 'wool', b.id);
      setUV(0, 11, keepMax, 'wool', b.id);
    } else if (themeId === 'frostspire') {
      // Tall Nordic Ice Turret Spires at the 3 Keep corners
      for (const [tu, tv] of [
        [0, 0],
        [keepMax, 0],
        [0, keepMax],
      ]) {
        setUV(tu, 11, tv, 'packed_ice');
        setUV(tu, 12, tv, 'packed_ice');
        setUV(tu, 13, tv, 'glass');
      }
      setUV(keepMax, 11, keepMax, 'wool', b.id);
      setUV(2, 11, 2, 'lantern');
    } else if (themeId === 'sunstone') {
      // Crenellated Desert Parapets & Gilded Sun Crown
      for (let i = 0; i <= keepMax; i += 2) {
        setUV(i, 11, 0, 'sandstone');
        setUV(0, 11, i, 'sandstone');
        setUV(i, 11, keepMax, 'red_sandstone');
        setUV(keepMax, 11, i, 'red_sandstone');
      }
      setUV(2, 11, 2, 'gold_block');
      setUV(2, 12, 2, 'lantern');
    } else if (themeId === 'void_citadel') {
      // Stepped End-City Purpur Spire + Obsidian Pinnacles
      for (let u = 1; u <= keepMax - 1; u++) {
        for (let v = 1; v <= keepMax - 1; v++) {
          setUV(u, 11, v, u === v ? 'wool' : 'purpur_block', u === v ? b.id : undefined);
        }
      }
      for (const [tu, tv] of [
        [0, 0],
        [keepMax, 0],
        [0, keepMax],
        [keepMax, keepMax],
      ]) {
        setUV(tu, 11, tv, 'obsidian');
        setUV(tu, 12, tv, 'lantern');
      }
      setUV(2, 12, 2, 'purpur_block');
      setUV(2, 13, 2, 'glass');
    } else if (themeId === 'sakura_dojo') {
      // Cherry Pagoda: Curved Clay Eaves + Gold Finial
      for (let u = 1; u <= keepMax - 1; u++) {
        for (let v = 1; v <= keepMax - 1; v++) {
          setUV(u, 11, v, u === v ? 'wool' : 'clay', u === v ? b.id : undefined);
        }
      }
      setUV(2, 12, 2, 'gold_block');
      setUV(2, 13, 2, 'lantern');
    } else if (themeId === 'emerald_jungle') {
      // Jade Temple: Stepped Moss-Stone Ruin Pyramid + Emerald Keystone
      for (let i = 0; i <= keepMax; i += 2) {
        setUV(i, 11, 0, 'stone_bricks');
        setUV(0, 11, i, 'stone_bricks');
      }
      setUV(2, 11, 2, 'emerald_block');
      setUV(2, 12, 2, 'lantern');
    } else if (themeId === 'cyber_grid') {
      // Neon Prism Vault: Glass Skylight Roof & Diamond Crown
      for (let u = 1; u <= keepMax - 1; u++) {
        for (let v = 1; v <= keepMax - 1; v++) {
          setUV(u, 11, v, u === 2 && v === 2 ? 'diamond_block' : 'glass');
        }
      }
      setUV(2, 12, 2, 'lantern');
    } else {
      // Obsidian Caldera: Jagged Nether Fortress Spikes & Glowing Magma Crest
      for (let i = 0; i <= keepMax; i += 2) {
        setUV(i, 11, 0, 'obsidian');
        setUV(0, 11, i, 'obsidian');
      }
      setUV(0, 12, 0, 'magma_block');
      setUV(keepMax, 11, 0, 'magma_block');
      setUV(0, 11, keepMax, 'magma_block');
      setUV(2, 11, 2, 'nether_bricks');
      setUV(2, 12, 2, 'lantern');
    }

    // C. Recessed Left & Right Merchant Stalls (Item Shop & Team Upgrades)
    const shopU = keepMax;
    const shopV = keepMax + 2;
    const upgU = keepMax + 2;
    const upgV = keepMax;
    const shopNpcPos = uv(shopU, shopV);
    const upgradeNpcPos = uv(upgU, upgV);
    setMapBlock(shopNpcPos.x, 5, shopNpcPos.z, 'quartz');
    setMapBlock(upgradeNpcPos.x, 5, upgradeNpcPos.z, 'quartz');

    // Shop Stall Frame, Back Wall & Striped Canopy
    for (let y = 6; y <= 8; y++) {
      setUV(shopU - 1, y, shopV + 1, pal.stallPillar);
      setUV(shopU + 1, y, shopV + 1, pal.stallPillar);
    }
    setUV(shopU, 6, shopV + 1, pal.keepBase);
    setUV(shopU, 7, shopV + 1, pal.stallWall);
    setUV(shopU, 8, shopV + 1, pal.stallWall);
    for (let u = shopU - 1; u <= shopU + 1; u++) {
      const isTeamStripe = u !== shopU;
      setUV(
        u,
        9,
        shopV + 1,
        isTeamStripe ? 'wool' : pal.stallCanopyCenter,
        isTeamStripe ? b.id : undefined,
      );
      setUV(
        u,
        9,
        shopV,
        isTeamStripe ? 'wool' : pal.stallCanopyCenter,
        isTeamStripe ? b.id : undefined,
      );
    }

    // Upgrades Stall Frame, Back Wall & Canopy
    for (let y = 6; y <= 8; y++) {
      setUV(upgU + 1, y, upgV - 1, pal.stallPillar);
      setUV(upgU + 1, y, upgV + 1, pal.stallPillar);
    }
    setUV(upgU + 1, 6, upgV, pal.keepBase);
    setUV(upgU + 1, 7, upgV, pal.stallWall);
    setUV(upgU + 1, 8, upgV, pal.stallWall);
    for (let v = upgV - 1; v <= upgV + 1; v++) {
      const isTeamStripe = v !== upgV;
      setUV(
        upgU + 1,
        9,
        v,
        isTeamStripe ? 'wool' : pal.stallCanopyCenter,
        isTeamStripe ? b.id : undefined,
      );
      setUV(
        upgU,
        9,
        v,
        isTeamStripe ? 'wool' : pal.stallCanopyCenter,
        isTeamStripe ? b.id : undefined,
      );
    }

    // Flanking Courtyard Lanterns on Keep Side Walls
    setUV(1, 7, keepMax + 2, 'lantern');
    setUV(keepMax + 2, 7, 1, 'lantern');

    // D. Low Outer Courtyard Battlements & Team Flagpoles (leaving bridge exits open!)
    for (let k = keepMax + 2; k <= uMax; k++) {
      if (k === keepMax + 3) continue; // small crenellation gap
      setUV(0, 6, k, pal.parapet);
      setUV(k, 6, 0, pal.parapet);
    }
    setUV(2, 6, uMax, pal.parapet);
    setUV(uMax, 6, 2, pal.parapet);
    setUV(uMax, 6, uMax - 1, pal.parapet);
    setUV(uMax - 1, 6, uMax, pal.parapet);

    // Twin Team Banner Flagpoles flanking outer island corners
    for (const [fu, fv] of [
      [uMax, 1],
      [1, uMax],
    ]) {
      setUV(fu, 6, fv, pal.keepBase);
      setUV(fu, 7, fv, pal.flagPole);
      setUV(fu, 8, fv, pal.flagPole);
      setUV(fu, 9, fv, 'wool', b.id);
      setUV(fu === uMax ? uMax - 1 : 1, 9, fv === uMax ? uMax - 1 : 1, 'wool', b.id);
    }
    // Corner lanterns at front flanks
    setUV(uMax, 7, 0, 'lantern');
    setUV(0, 7, uMax, 'lantern');

    // E. 2-Block Bed in the Open Front Courtyard (full ring open for defenses!)
    const bedU = uMax - 3; // 7 (Solo), 9 (2v2), 11 (3v3), 13 (4v4)
    const bedV = uMax - 3;
    const bedFootPos = uv(bedU, bedV);
    const bedHeadPos = uv(bedU + 1, bedV);
    setMapBlock(bedFootPos.x, 5, bedFootPos.z, pal.bedPlinth);
    setMapBlock(bedHeadPos.x, 5, bedHeadPos.z, pal.bedPlinth);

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

    const forgeFactor = spec.playersPerTeam > 1 ? 0.8 : 1.0;
    generators.push(
      {
        id: `${b.id}_iron`,
        x: forgeTile.x,
        y: BASE_Y,
        z: forgeTile.z,
        type: 'iron',
        team: b.id,
        timer: 0.25,
        interval: 1.25 * forgeFactor,
      },
      {
        id: `${b.id}_gold`,
        x: forgeTile.x,
        y: BASE_Y,
        z: forgeTile.z,
        type: 'gold',
        team: b.id,
        timer: 3.0,
        interval: 5.5 * forgeFactor,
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

  return {
    mode: spec.id,
    mapTheme: theme.id,
    mapName: theme.name,
    mapWidth,
    mapDepth,
    centerX,
    centerZ,
    baseSize,
    midSize,
    diamondSize,
    activeTeams: [...spec.activeTeams],
    playersPerTeam: spec.playersPerTeam,
    voxels,
    teams,
    generators,
    baseRects,
    midRect: { x: midStart, z: midStart, w: midSize, d: midSize },
    diamondCenters,
  };
}

export interface LobbyMapData {
  mapTheme: MapThemeId;
  mapName: string;
  mapWidth: number;
  mapDepth: number;
  centerX: number;
  centerZ: number;
  spawnTile: { x: number; y: number; z: number };
  portalPos: { x: number; y: number; z: number };
  stations: LobbyStationSpec[];
  voxels: Map<string, VoxelBlock>;
  teams: Record<TeamId, TeamState>;
}

/**
 * Walkable 3D Skyforge Royal Castle Great Hall Lobby where players spawn inside
 * an enclosed castle keep, choose modes/kits, use Admin/Owner tools, or build.
 */
export function buildLobbyMap(mapThemeId: MapThemeId = 'skyforge'): LobbyMapData {
  const theme = MAP_THEMES[mapThemeId] ?? MAP_THEMES.skyforge;
  const pal = BIOME_PALETTES[theme.id];
  const mapWidth = 35;
  const mapDepth = 35;
  const centerX = 17.5;
  const centerZ = 17.5;

  const voxels = new Map<string, VoxelBlock>();
  const setLobbyBlock = (x: number, y: number, z: number, kind: BlockKind, owner?: TeamId) => {
    if (!inBounds(x, y, z, mapWidth, mapDepth)) return;
    voxels.set(voxelKey(x, y, z), {
      kind,
      hp: 9999,
      maxHp: 9999,
      owner,
      protectedMap: true,
    });
  };
  const delLobbyBlock = (x: number, y: number, z: number) => {
    voxels.delete(voxelKey(x, y, z));
  };

  // 1. Solid Royal Castle Foundation & Great Hall Floor (x/z in 2..32, y = 3..5)
  for (let z = 2; z <= 32; z++) {
    for (let x = 2; x <= 32; x++) {
      setLobbyBlock(x, 3, z, 'bedrock');
      setLobbyBlock(x, 4, z, 'stone');

      const isOuter = x === 2 || x === 32 || z === 2 || z === 32;
      const isWallBase = x === 3 || x === 31 || z === 3 || z === 31;
      const isCarpet = x === 17 && z >= 6 && z <= 27;
      const isCarpetTrim = (x === 16 || x === 18) && z >= 6 && z <= 27;
      const isCrossAisle = Math.abs(z - 16) <= 1 && x >= 5 && x <= 29;
      const isSideWing = (x <= 9 || x >= 25) && z >= 6 && z <= 28;
      const isCheckQuartz = (x + z) % 2 === 0;

      let floorKind: BlockKind = isCheckQuartz ? 'quartz' : 'stone_bricks';
      if (isOuter || isWallBase) floorKind = 'stone_bricks';
      else if (isCarpet) floorKind = 'wool';
      else if (isCarpetTrim) floorKind = z % 3 === 0 ? 'gold_block' : 'quartz';
      else if (isCrossAisle) floorKind = 'quartz';
      else if (isSideWing) floorKind = (x + z) % 2 === 0 ? 'wood' : 'stone_bricks';

      setLobbyBlock(x, 5, z, floorKind, isCarpet ? 'red' : undefined);
    }
  }

  // 2. Enclosed Castle Perimeter Walls (x = 3, 31 and z = 3, 31; y = 6..15)
  for (let y = 6; y <= 15; y++) {
    for (let i = 3; i <= 31; i++) {
      setLobbyBlock(i, y, 3, 'stone_bricks');
      setLobbyBlock(i, y, 31, 'stone_bricks');
      setLobbyBlock(3, y, i, 'stone_bricks');
      setLobbyBlock(31, y, i, 'stone_bricks');
    }
  }

  // Battlement Merlons along outer castle parapet (y = 16)
  for (let i = 3; i <= 31; i += 2) {
    setLobbyBlock(i, 16, 3, 'stone_bricks');
    setLobbyBlock(i, 16, 31, 'stone_bricks');
    setLobbyBlock(3, 16, i, 'stone_bricks');
    setLobbyBlock(31, 16, i, 'stone_bricks');
  }

  // 3. Tall Stained-Glass Lancet Windows along East & West Castle Walls
  const lancetZ = [9, 10, 15, 16, 21, 22, 26, 27];
  for (const wz of lancetZ) {
    for (let y = 8; y <= 12; y++) {
      setLobbyBlock(3, y, wz, 'glass');
      setLobbyBlock(31, y, wz, 'glass');
    }
    setLobbyBlock(3, 13, wz, 'quartz');
    setLobbyBlock(31, 13, wz, 'quartz');
  }
  // Wall Sconce Lanterns & Timber Pilasters between East/West windows
  for (const bz of [7, 13, 19, 24, 29]) {
    for (let y = 6; y <= 15; y++) {
      setLobbyBlock(4, y, bz, y === 15 ? 'gold_block' : 'oak_log');
      setLobbyBlock(30, y, bz, y === 15 ? 'gold_block' : 'oak_log');
    }
    setLobbyBlock(5, 9, bz, 'lantern');
    setLobbyBlock(29, 9, bz, 'lantern');
  }

  // 4. South Castle Gatehouse Wall (z = 31, behind player spawn) with Rose Window & Banners
  for (let y = 9; y <= 12; y++) {
    for (let x = 15; x <= 19; x++) {
      const edge = x === 15 || x === 19 || y === 9 || y === 12;
      setLobbyBlock(x, y, 31, edge ? 'quartz' : 'glass');
    }
  }
  for (let y = 6; y <= 11; y++) {
    setLobbyBlock(14, y, 30, 'oak_log');
    setLobbyBlock(20, y, 30, 'oak_log');
  }
  for (let x = 15; x <= 19; x++) {
    setLobbyBlock(x, 7, 30, x === 17 ? 'gold_block' : 'oak_log');
  }
  setLobbyBlock(13, 6, 29, 'stone_bricks');
  setLobbyBlock(13, 7, 29, 'lantern');
  setLobbyBlock(21, 6, 29, 'stone_bricks');
  setLobbyBlock(21, 7, 29, 'lantern');
  // Royal crimson wall banners on South & North walls
  for (const bx of [8, 9, 25, 26]) {
    for (let y = 8; y <= 13; y++) {
      setLobbyBlock(bx, y, 30, y === 13 ? 'gold_block' : 'wool', 'red');
      setLobbyBlock(bx, y, 4, y === 13 ? 'gold_block' : 'wool', 'red');
    }
  }

  // 5. Four Corner Castle Bastion Towers (y = 6..18) with Interior Arches
  const towerCorners: Array<[number, number]> = [
    [2, 2],
    [28, 2],
    [2, 28],
    [28, 28],
  ];
  for (const [tx, tz] of towerCorners) {
    for (let y = 6; y <= 18; y++) {
      for (let dz = 0; dz <= 4; dz++) {
        for (let dx = 0; dx <= 4; dx++) {
          const isShell = dx === 0 || dx === 4 || dz === 0 || dz === 4;
          if (!isShell) continue;
          const isCorner = (dx === 0 || dx === 4) && (dz === 0 || dz === 4);
          setLobbyBlock(tx + dx, y, tz + dz, isCorner ? 'oak_log' : 'stone_bricks');
        }
      }
    }
    // Tower roof floor & crenellated crown + beacon lantern
    for (let dz = 0; dz <= 4; dz++) {
      for (let dx = 0; dx <= 4; dx++) {
        setLobbyBlock(tx + dx, 18, tz + dz, 'stone_bricks');
        if ((dx === 0 || dx === 4 || dz === 0 || dz === 4) && (dx + dz) % 2 === 0) {
          setLobbyBlock(tx + dx, 19, tz + dz, 'gold_block');
        }
      }
    }
    setLobbyBlock(tx + 2, 19, tz + 2, 'lantern');
    // Open interior corner doorway into the Great Hall
    const doorX = tx === 2 ? tx + 4 : tx;
    const doorZ = tz === 2 ? tz + 4 : tz;
    for (let y = 6; y <= 8; y++) {
      delLobbyBlock(doorX, y, tz + 2);
      delLobbyBlock(tx + 2, y, doorZ);
    }
  }

  // 6. Grand North Royal Throne & Play Portal Sanctum (x = 14..20, z = 4..5)
  for (let x = 13; x <= 21; x++) {
    setLobbyBlock(x, 5, 4, 'gold_block');
    setLobbyBlock(x, 5, 5, pal.basePath);
  }
  for (let y = 6; y <= 10; y++) {
    setLobbyBlock(14, y, 5, y === 10 ? 'gold_block' : 'obsidian');
    setLobbyBlock(20, y, 5, y === 10 ? 'gold_block' : 'obsidian');
  }
  for (let x = 14; x <= 20; x++) {
    setLobbyBlock(x, 11, 5, x === 17 ? 'emerald_block' : 'gold_block');
  }
  setLobbyBlock(13, 6, 6, 'stone_bricks');
  setLobbyBlock(13, 7, 6, 'lantern');
  setLobbyBlock(21, 6, 6, 'stone_bricks');
  setLobbyBlock(21, 7, 6, 'lantern');

  // 7. Interior Nave Columns, Vaulted Timber Roof Arches & Glass Skylight Ceiling
  const navPillars: Array<[number, number]> = [
    [10, 9],
    [24, 9],
    [10, 15],
    [24, 15],
    [10, 21],
    [24, 21],
    [10, 26],
    [24, 26],
  ];
  for (const [px, pz] of navPillars) {
    for (let y = 6; y <= 14; y++) {
      setLobbyBlock(
        px,
        y,
        pz,
        y === 6 || y === 14 ? 'stone_bricks' : 'oak_log',
      );
    }
    setLobbyBlock(px + (px < 17 ? 1 : -1), 10, pz, 'lantern');
  }

  // Side-aisle wood-and-stone Castle Ceiling Canopy (y = 15)
  for (let z = 4; z <= 30; z++) {
    for (let x = 4; x <= 30; x++) {
      const inCentralSkylight = x >= 11 && x <= 23 && z >= 8 && z <= 27;
      if (!inCentralSkylight) {
        setLobbyBlock(x, 15, z, (x + z) % 2 === 0 ? 'wood' : 'stone_bricks');
      }
    }
  }

  // Vaulted Cross-Hall Arch Ribs (oak_log & stone_bricks) + Raised Glass Skylight Atrium (y = 16..17)
  for (const rz of [9, 15, 21, 26]) {
    for (let x = 10; x <= 24; x++) {
      const distCenter = Math.abs(x - 17);
      const archY = distCenter <= 3 ? 16 : 15;
      setLobbyBlock(x, archY, rz, distCenter % 3 === 0 ? 'gold_block' : 'oak_log');
      if (archY === 16) {
        setLobbyBlock(x, 17, rz, 'stone_bricks');
      }
    }
  }
  for (let z = 8; z <= 27; z++) {
    setLobbyBlock(11, 16, z, 'stone_bricks');
    setLobbyBlock(23, 16, z, 'stone_bricks');
    for (let x = 12; x <= 22; x++) {
      if (z === 9 || z === 15 || z === 21 || z === 26) continue;
      setLobbyBlock(x, 17, z, 'glass');
    }
  }

  // 8. Hanging Royal Lantern Chandeliers suspended along the Great Hall Nave
  for (const cz of [12, 18, 24]) {
    setLobbyBlock(17, 16, cz, 'oak_log');
    setLobbyBlock(17, 15, cz, 'oak_log');
    setLobbyBlock(17, 14, cz, 'gold_block');
    setLobbyBlock(16, 13, cz, 'gold_block');
    setLobbyBlock(18, 13, cz, 'gold_block');
    setLobbyBlock(17, 13, cz - 1, 'gold_block');
    setLobbyBlock(17, 13, cz + 1, 'gold_block');
    setLobbyBlock(16, 12, cz, 'lantern');
    setLobbyBlock(18, 12, cz, 'lantern');
    setLobbyBlock(17, 12, cz - 1, 'lantern');
    setLobbyBlock(17, 12, cz + 1, 'lantern');
  }

  // Decorative Royal Armory Crates / Pedestals tucked against walls (not blocking NPCs or paths)
  setLobbyBlock(5, 6, 17, 'wood');
  setLobbyBlock(5, 6, 18, 'oak_log');
  setLobbyBlock(5, 7, 17, 'lantern');
  setLobbyBlock(29, 6, 17, 'wood');
  setLobbyBlock(29, 6, 18, 'oak_log');
  setLobbyBlock(29, 7, 17, 'lantern');

  // 9. Bed Brawl Courtyard Stations (No Villager NPCs — Portal, Crates, Codes & Leaderboard)
  const stations: LobbyStationSpec[] = [];

  const courtyardStations: Array<{
    id: string;
    tx: number;
    tz: number;
    padBlock: BlockKind;
    padOwner?: TeamId;
    title: string;
    subtitle: string;
    accentHex: string;
    action: LobbyStationSpec['action'];
    npcRole: LobbyStationSpec['npcRole'];
  }> = [
    {
      id: 'station_crates',
      tx: 14,
      tz: 20,
      padBlock: 'gold_block',
      title: 'LUCKY CRATES',
      subtitle: 'Daily Chest & Cosmetic Crates',
      accentHex: '#facc15',
      action: { kind: 'crates' },
      npcRole: 'chest',
    },
    {
      id: 'station_codes',
      tx: 20,
      tz: 20,
      padBlock: 'wool',
      padOwner: 'red',
      title: 'CODES & GIFTS',
      subtitle: 'Redeem Owner Secret Codes',
      accentHex: '#fb7185',
      action: { kind: 'codes' },
      npcRole: 'gift',
    },
    {
      id: 'station_leaderboard',
      tx: 13,
      tz: 13,
      padBlock: 'diamond_block',
      title: 'LEADERBOARD',
      subtitle: 'Top Bed Brawl Wins & Rank',
      accentHex: '#38bdf8',
      action: { kind: 'rank' },
      npcRole: 'leaderboard',
    },
    {
      id: 'station_portal',
      tx: 17,
      tz: 5,
      padBlock: 'emerald_block',
      title: 'PLAY PORTAL',
      subtitle: 'Step Through to Choose Mode & Map',
      accentHex: '#a78bfa',
      action: { kind: 'portal' },
      npcRole: 'portal',
    },
  ];

  for (const st of courtyardStations) {
    setLobbyBlock(st.tx, 5, st.tz, st.padBlock, st.padOwner);
    stations.push({
      id: st.id,
      x: st.tx + 0.5,
      y: BASE_Y,
      z: st.tz + 0.5,
      title: st.title,
      subtitle: st.subtitle,
      accentHex: st.accentHex,
      action: st.action,
      npcRole: st.npcRole,
    });
  }

  const teams: Record<TeamId, TeamState> = {
    red: makeInactiveTeam('red', 17),
    blue: makeInactiveTeam('blue', 17),
    green: makeInactiveTeam('green', 17),
    yellow: makeInactiveTeam('yellow', 17),
    purple: makeInactiveTeam('purple', 17),
  };
  teams.red.eliminated = false;
  teams.red.spawnTile = { x: 17, y: BASE_Y, z: 26 };

  return {
    mapTheme: theme.id,
    mapName: theme.name,
    mapWidth,
    mapDepth,
    centerX,
    centerZ,
    spawnTile: { x: 17, y: BASE_Y, z: 26 },
    portalPos: { x: 17.5, y: BASE_Y, z: 5.5 },
    stations,
    voxels,
    teams,
  };
}
