import { BASE_Y, inBounds, MAP_DEPTH, MAP_WIDTH, voxelKey } from './map';
import type {
  Actor,
  ArmorTier,
  BlockKind,
  ItemSlotKind,
  KitConfig,
  SwordTier,
  TeamId,
  TeamState,
  ToolTier,
  VoxelBlock,
} from './types';

export const BLOCK_MAX_HP: Record<BlockKind, number> = {
  bedrock: 9999,
  grass: 9999,
  stone: 9999,
  stone_bricks: 9999,
  oak_log: 9999,
  quartz: 9999,
  lantern: 9999,
  diamond_block: 9999,
  emerald_block: 9999,
  wool: 24,
  ladder: 14,
  clay: 42,
  glass: 32,
  wood: 68,
  endstone: 105,
  obsidian: 280,
};

export const SWORD_BASE_DAMAGE: Record<SwordTier, number> = {
  wood: 18,
  stone: 26,
  iron: 34,
  diamond: 46,
};

export const ARMOR_REDUCTION: Record<ArmorTier, number> = {
  leather: 0,
  chain: 0.18,
  iron: 0.32,
  diamond: 0.48,
};

export interface ProgressionInfo {
  nextEventName: string;
  nextEventIn: number;
  diamondTier: number;
  emeraldTier: number;
  bedsGone: boolean;
  suddenDeath: boolean;
}

export function getMatchProgression(matchTime: number): ProgressionInfo {
  if (matchTime < 90) {
    return {
      nextEventName: 'Diamond II',
      nextEventIn: Math.ceil(90 - matchTime),
      diamondTier: 1,
      emeraldTier: 1,
      bedsGone: false,
      suddenDeath: false,
    };
  }
  if (matchTime < 180) {
    return {
      nextEventName: 'Emerald II',
      nextEventIn: Math.ceil(180 - matchTime),
      diamondTier: 2,
      emeraldTier: 1,
      bedsGone: false,
      suddenDeath: false,
    };
  }
  if (matchTime < 270) {
    return {
      nextEventName: 'Diamond III',
      nextEventIn: Math.ceil(270 - matchTime),
      diamondTier: 2,
      emeraldTier: 2,
      bedsGone: false,
      suddenDeath: false,
    };
  }
  if (matchTime < 360) {
    return {
      nextEventName: 'Emerald III',
      nextEventIn: Math.ceil(360 - matchTime),
      diamondTier: 3,
      emeraldTier: 2,
      bedsGone: false,
      suddenDeath: false,
    };
  }
  if (matchTime < 480) {
    return {
      nextEventName: 'Bed Destruction',
      nextEventIn: Math.ceil(480 - matchTime),
      diamondTier: 3,
      emeraldTier: 3,
      bedsGone: false,
      suddenDeath: false,
    };
  }
  if (matchTime < 600) {
    return {
      nextEventName: 'Sudden Death',
      nextEventIn: Math.ceil(600 - matchTime),
      diamondTier: 3,
      emeraldTier: 3,
      bedsGone: true,
      suddenDeath: false,
    };
  }
  return {
    nextEventName: 'Game End',
    nextEventIn: Math.max(0, Math.ceil(780 - matchTime)),
    diamondTier: 3,
    emeraldTier: 3,
    bedsGone: true,
    suddenDeath: true,
  };
}

export function createActorFromKit(
  id: string,
  name: string,
  team: TeamId,
  isPlayer: boolean,
  kit: KitConfig,
  spawnTile: { x: number; y: number; z: number },
): Actor {
  const maxHp = kit.passive === 'ember_ward' ? 110 : 100;
  // Face toward center of map (22.5, 22.5) where yaw=0 looks along -Z
  const dx = 22.5 - (spawnTile.x + 0.5);
  const dz = 22.5 - (spawnTile.z + 0.5);
  const yawToMid = Math.atan2(-dx, -dz);

  const actor: Actor = {
    id,
    name,
    team,
    isPlayer,
    x: spawnTile.x + 0.5,
    y: spawnTile.y,
    z: spawnTile.z + 0.5,
    vx: 0,
    vy: 0,
    vz: 0,
    grounded: true,
    yaw: yawToMid,
    pitch: -0.08,
    sprinting: false,
    sneaking: false,
    blocking: false,
    radius: 0.3,
    height: 1.8,
    hp: maxHp,
    maxHp,
    shieldHp: 0,
    alive: true,
    respawnTimer: 0,
    invulnTimer: 1.5,
    hitFlashTimer: 0,
    hurtCooldown: 0,
    attackCooldown: 0,
    attackSwingTimer: 0,
    walkPhase: 0,
    scaleX: 1,
    scaleY: 1,
    armorTier: kit.starter === 'chain_pack' ? 'chain' : 'leather',
    swordTier: kit.starter === 'iron_blade' ? 'stone' : 'wood',
    pickTier: kit.starter === 'builder_pack' ? 'stone' : 'none',
    axeTier: 'none',
    hasShears: false,
    bowPower: 0,
    kit,
    kitCooldown: 0,
    kitMaxCooldown: getKitCooldown(kit.active),
    rageStacks: 0,
    speedBoostTimer: 0,
    jumpBoostTimer: 0,
    invisTimer: 0,
    miningFatigueTimer: 0,
    magicMilkTimer: 0,
    slowTimer: 0,
    arrowRegenTimer: 0,
    regenTimer: 0,
    outOfCombatTimer: 4.0,
    wallet: { iron: 0, gold: 0, diamond: 0, emerald: 0 },
    hotbar: [
      {
        kind: 'sword',
        label: kit.starter === 'iron_blade' ? 'Stone Sword' : 'Wood Sword',
        count: 1,
        tier: kit.starter === 'iron_blade' ? 'stone' : 'wood',
      },
      null,
      null,
      null,
      null,
      null,
      null,
      null,
      null,
    ],
    selectedSlot: 0,
  };

  if (kit.starter === 'builder_pack') {
    actor.hotbar[1] = {
      kind: 'pickaxe',
      label: 'Stone Pickaxe',
      count: 1,
      tier: 'stone',
    };
    actor.hotbar[2] = {
      kind: 'block_wool',
      label: 'Wool',
      count: kit.passive === 'bulk_builder' ? 32 : 24,
    };
  } else if (kit.starter === 'archer_pack') {
    actor.hotbar[1] = {
      kind: 'void_bow',
      label: 'Bow',
      count: 1,
    };
    actor.hotbar[2] = {
      kind: 'block_wool',
      label: 'Wool',
      count: kit.passive === 'bulk_builder' ? 20 : 16,
    };
    actor.hotbar[3] = {
      kind: 'arrow',
      label: 'Arrows',
      count: 16,
    };
    actor.selectedSlot = 1;
  } else if (kit.starter === 'pyro_pack') {
    actor.hotbar[1] = { kind: 'block_wool', label: 'Wool', count: 12 };
    actor.hotbar[2] = { kind: 'fireball', label: 'Fireball', count: 1 };
  } else if (kit.starter === 'pearl_pack') {
    actor.hotbar[1] = { kind: 'block_wool', label: 'Wool', count: 12 };
    actor.hotbar[2] = { kind: 'ender_pearl', label: 'Ender Pearl', count: 1 };
  } else {
    actor.hotbar[1] = {
      kind: 'block_wool',
      label: 'Wool',
      count: kit.passive === 'bulk_builder' ? 16 : 8,
    };
  }

  return actor;
}

export function getKitCooldown(active: KitConfig['active']): number {
  switch (active) {
    case 'leap_slam':
      return 9;
    case 'instant_bridge':
      return 10;
    case 'arrow_volley':
      return 8;
    case 'fireball_volley':
      return 11;
    case 'blink_step':
      return 9;
    case 'healing_totem':
      return 14;
    case 'shockwave_push':
      return 8;
  }
}

export function computeBowDamage(attacker: Actor): number {
  let base = 26;
  if (attacker.bowPower > 0) base = Math.round(base * (1 + attacker.bowPower * 0.3));
  return attacker.kit.passive === 'eagle_eye' ? Math.round(base * 1.3) : base;
}

export function computeMeleeDamage(
  attacker: Actor,
  defender: Actor,
  attackerTeam: TeamState,
  defenderTeam: TeamState,
  options: { usingKnockbackStick?: boolean; isCrit?: boolean } = {},
): number {
  let raw = options.usingKnockbackStick ? 14 : SWORD_BASE_DAMAGE[attacker.swordTier];
  if (options.isCrit) raw *= 1.5;

  // Sharpness I team upgrade
  if (attackerTeam.upgrades.sharpness >= 1) raw *= 1.22;

  // Rage blade passive
  if (attacker.kit.passive === 'rage_blade' && attacker.rageStacks > 0) {
    raw *= 1 + attacker.rageStacks * 0.06;
  }

  // Defender armor, protection & sword-blocking
  const armorRed = ARMOR_REDUCTION[defender.armorTier];
  const protTier = defenderTeam.upgrades.protection;
  const protRed =
    protTier === 1
      ? 0.1
      : protTier === 2
        ? 0.2
        : protTier === 3
          ? 0.28
          : protTier >= 4
            ? 0.36
            : 0;
  const blockRed = defender.blocking ? 0.35 : 0;

  return Math.max(4, Math.round(raw * (1 - armorRed) * (1 - protRed) * (1 - blockRed)));
}

export function applyDamageToActor(target: Actor, amount: number): number {
  if (!target.alive || target.invulnTimer > 0) return 0;
  let remaining = amount;
  if (target.shieldHp > 0) {
    const absorbed = Math.min(target.shieldHp, remaining);
    target.shieldHp -= absorbed;
    remaining -= absorbed;
  }
  target.hp = Math.max(0, target.hp - remaining);
  target.hitFlashTimer = 0.12;
  target.outOfCombatTimer = 0;
  return amount;
}

export function stepActorRegeneration(
  actor: Actor,
  hasHealPoolNearBed: boolean,
  dt: number,
): { healed: number; passiveActive: boolean; regenActive: boolean } {
  if (!actor.alive) {
    return { healed: 0, passiveActive: false, regenActive: false };
  }
  const prevOut = actor.outOfCombatTimer;
  actor.outOfCombatTimer += dt;
  const prevHp = actor.hp;
  const regenActive = actor.regenTimer > 0;
  let healGain = 0;

  if (regenActive) {
    const activeSec = Math.min(dt, actor.regenTimer);
    actor.regenTimer = Math.max(0, actor.regenTimer - dt);
    healGain += 4.5 * activeSec; // Regen II from Golden Apple or Healing Totem
  } else if (actor.outOfCombatTimer > 4.0) {
    const passiveSec = prevOut >= 4.0 ? dt : actor.outOfCombatTimer - 4.0;
    healGain += 2.0 * passiveSec; // Natural out-of-combat passive regeneration
  }

  if (hasHealPoolNearBed) {
    healGain += 4.0 * dt; // Base Heal Pool diamond upgrade
  }

  if (healGain > 0 && actor.hp < actor.maxHp) {
    actor.hp = Math.min(actor.maxHp, actor.hp + healGain);
  }
  const healed = Math.max(0, actor.hp - prevHp);
  const passiveActive =
    actor.hp < actor.maxHp && (regenActive || actor.outOfCombatTimer >= 4.0 || hasHealPoolNearBed);
  return { healed, passiveActive, regenActive };
}

export function blockKindFromSlot(kind: ItemSlotKind): BlockKind | null {
  switch (kind) {
    case 'block_wool':
      return 'wool';
    case 'block_clay':
      return 'clay';
    case 'block_wood':
      return 'wood';
    case 'block_endstone':
      return 'endstone';
    case 'block_glass':
      return 'glass';
    case 'block_obsidian':
      return 'obsidian';
    case 'block_ladder':
      return 'ladder';
    default:
      return null;
  }
}

export function hasNeighborBlock(
  voxels: Map<string, VoxelBlock>,
  x: number,
  y: number,
  z: number,
): boolean {
  const dirs = [
    [1, 0, 0],
    [-1, 0, 0],
    [0, 1, 0],
    [0, -1, 0],
    [0, 0, 1],
    [0, 0, -1],
  ];
  for (const [dx, dy, dz] of dirs) {
    if (voxels.has(voxelKey(x + dx, y + dy, z + dz))) {
      return true;
    }
  }
  return false;
}

export function canPlaceVoxelAt(
  voxels: Map<string, VoxelBlock>,
  teams: Record<TeamId, TeamState>,
  x: number,
  y: number,
  z: number,
): boolean {
  if (!inBounds(x, y, z)) return false;
  if (y < 2) return false;
  if (voxels.has(voxelKey(x, y, z))) return false;

  // Prevent sealing team spawn/forge/NPC tiles inside solid walls (y == BASE_Y or BASE_Y + 1)
  if (y === BASE_Y || y === BASE_Y + 1) {
    for (const t of Object.values(teams)) {
      if (
        (t.spawnTile.x === x && t.spawnTile.z === z) ||
        (t.forgeTile.x === x && t.forgeTile.z === z) ||
        (t.shopNpcTile.x === x && t.shopNpcTile.z === z) ||
        (t.upgradeNpcTile.x === x && t.upgradeNpcTile.z === z)
      ) {
        return false;
      }
    }
  }

  return hasNeighborBlock(voxels, x, y, z);
}

export function placeVoxelAt(
  voxels: Map<string, VoxelBlock>,
  teams: Record<TeamId, TeamState>,
  x: number,
  y: number,
  z: number,
  kind: BlockKind,
  owner: TeamId,
): boolean {
  if (!canPlaceVoxelAt(voxels, teams, x, y, z)) return false;
  voxels.set(voxelKey(x, y, z), {
    kind,
    hp: BLOCK_MAX_HP[kind],
    maxHp: BLOCK_MAX_HP[kind],
    owner,
  });
  return true;
}

function tierMultiplier(tier: ToolTier): number {
  switch (tier) {
    case 'diamond':
      return 3.8;
    case 'iron':
      return 2.6;
    case 'stone':
      return 1.8;
    case 'wood':
      return 1.3;
    default:
      return 1.0;
  }
}

export function computeMiningRate(
  actor: Actor,
  team: TeamState,
  targetBlock: BlockKind | 'bed',
): number {
  let rate = 32; // Base bare-hand mining DPS
  const pickMult = tierMultiplier(actor.pickTier);
  const axeMult = tierMultiplier(actor.axeTier);

  if (targetBlock === 'wool') {
    rate *= actor.hasShears ? 4.2 : 1.05;
  } else if (targetBlock === 'wood') {
    rate *= axeMult > 1 ? axeMult * 1.15 : 0.9;
  } else if (targetBlock === 'obsidian') {
    rate *= actor.pickTier === 'diamond' ? 2.8 : actor.pickTier === 'iron' ? 0.8 : 0.25;
  } else if (targetBlock === 'endstone' || targetBlock === 'clay') {
    rate *= pickMult;
  } else if (targetBlock === 'bed') {
    rate *= Math.max(1.15, Math.max(pickMult, axeMult) * 0.7);
  } else {
    rate *= Math.max(pickMult, axeMult);
  }

  if (team.upgrades.haste === 1) rate *= 1.35;
  else if (team.upgrades.haste >= 2) rate *= 1.7;

  if (actor.miningFatigueTimer > 0) rate *= 0.45;

  return rate;
}

export function destroyBed(
  teams: Record<TeamId, TeamState>,
  voxels: Map<string, VoxelBlock>,
  victimTeamId: TeamId,
): boolean {
  const team = teams[victimTeamId];
  if (!team || !team.bedAlive) return false;
  team.bedAlive = false;
  voxels.delete(voxelKey(team.bedFoot.x, team.bedFoot.y, team.bedFoot.z));
  voxels.delete(voxelKey(team.bedHead.x, team.bedHead.y, team.bedHead.z));
  return true;
}

function downgradeToolTier(tier: ToolTier): ToolTier {
  if (tier === 'diamond') return 'iron';
  if (tier === 'iron') return 'stone';
  if (tier === 'stone') return 'wood';
  return tier;
}

export function handleActorDeath(
  victim: Actor,
  teams: Record<TeamId, TeamState>,
  killer?: Actor,
): { finalKill: boolean } {
  victim.alive = false;
  victim.hp = 0;
  victim.shieldHp = 0;
  victim.invisTimer = 0;
  victim.speedBoostTimer = 0;
  victim.jumpBoostTimer = 0;
  victim.miningFatigueTimer = 0;
  victim.magicMilkTimer = 0;
  victim.regenTimer = 0;
  victim.outOfCombatTimer = 4.0;

  const team = teams[victim.team];
  const finalKill = !team.bedAlive;

  if (finalKill) {
    team.eliminated = true;
    victim.respawnTimer = 0;
  } else {
    victim.respawnTimer = 5.0; // Authentic Hypixel 5s respawn countdown
    // Hypixel death rules: Sword resets to starter tier (wood, or stone for Warrior starter)
    const starterSword: SwordTier = victim.kit.starter === 'iron_blade' ? 'stone' : 'wood';
    victim.swordTier = starterSword;
    const swordSlot = victim.hotbar.find((s) => s && s.kind === 'sword');
    if (swordSlot) {
      swordSlot.tier = starterSword;
      swordSlot.label = starterSword === 'stone' ? 'Stone Sword' : 'Wood Sword';
    }
    // Tools downgrade 1 tier (never below wood)
    victim.pickTier = downgradeToolTier(victim.pickTier);
    const pickSlot = victim.hotbar.find((s) => s && s.kind === 'pickaxe');
    if (pickSlot && victim.pickTier !== 'none') {
      pickSlot.tier = victim.pickTier;
      pickSlot.label = `${victim.pickTier.charAt(0).toUpperCase() + victim.pickTier.slice(1)} Pickaxe`;
    }
    victim.axeTier = downgradeToolTier(victim.axeTier);
    const axeSlot = victim.hotbar.find((s) => s && s.kind === 'axe');
    if (axeSlot && victim.axeTier !== 'none') {
      axeSlot.tier = victim.axeTier;
      axeSlot.label = `${victim.axeTier.charAt(0).toUpperCase() + victim.axeTier.slice(1)} Axe`;
    }
  }

  // Transfer victim's resource inventory to killer (Hypixel rule!)
  if (killer && killer.id !== victim.id) {
    killer.wallet.iron += victim.wallet.iron;
    killer.wallet.gold += victim.wallet.gold;
    killer.wallet.diamond += victim.wallet.diamond;
    killer.wallet.emerald += victim.wallet.emerald;

    if (killer.kit.passive === 'rage_blade') {
      killer.rageStacks = Math.min(5, killer.rageStacks + 1);
    }
    if (killer.kit.passive === 'shadow_step') {
      killer.speedBoostTimer = Math.max(killer.speedBoostTimer, 4.0);
    }
    if (killer.kit.passive === 'vampiric_strikes') {
      killer.hp = Math.min(killer.maxHp, killer.hp + 20);
    }
  }
  victim.wallet = { iron: 0, gold: 0, diamond: 0, emerald: 0 };

  return { finalKill };
}

export function checkVictoryCondition(
  teams: Record<TeamId, TeamState>,
  playerTeamId: TeamId = 'red',
): 'victory' | 'defeat' | null {
  if (teams[playerTeamId].eliminated) {
    return 'defeat';
  }
  const aliveEnemies = (Object.values(teams) as TeamState[]).filter(
    (t) => t.id !== playerTeamId && !t.eliminated,
  );
  if (aliveEnemies.length === 0) {
    return 'victory';
  }
  return null;
}

export function hasSupportBelowActor(
  voxels: Map<string, VoxelBlock>,
  x: number,
  y: number,
  z: number,
  radius: number,
): boolean {
  const by = Math.floor(y - 0.15);
  const minX = Math.floor(x - radius);
  const maxX = Math.floor(x + radius);
  const minZ = Math.floor(z - radius);
  const maxZ = Math.floor(z + radius);
  for (let gx = minX; gx <= maxX; gx++) {
    for (let gz = minZ; gz <= maxZ; gz++) {
      if (voxels.has(voxelKey(gx, by, gz))) {
        return true;
      }
    }
  }
  return false;
}

export function isPointOverWalkableGround(
  voxels: Map<string, VoxelBlock>,
  x: number,
  z: number,
): boolean {
  const gx = Math.floor(x);
  const gz = Math.floor(z);
  if (gx < 0 || gx >= MAP_WIDTH || gz < 0 || gz >= MAP_DEPTH) return false;
  for (let y = BASE_Y - 1; y < 18; y++) {
    if (voxels.has(voxelKey(gx, y, gz))) return true;
  }
  return false;
}
