import { BASE_Y, inBounds, MAP_DEPTH, MAP_WIDTH, voxelKey } from './map';
import type {
  Actor,
  ArmorTier,
  BlockKind,
  CameraMode,
  HotbarSlot,
  ItemSlotKind,
  KitConfig,
  LobbyStationSpec,
  ResourceType,
  SwordTier,
  TeamId,
  TeamState,
  ToolTier,
  VoxelBlock,
} from './types';

export const ORE_SLOT_META: Record<ResourceType, { kind: ItemSlotKind; label: string }> = {
  iron: { kind: 'ore_iron', label: 'Iron Ingot' },
  gold: { kind: 'ore_gold', label: 'Gold Ingot' },
  diamond: { kind: 'ore_diamond', label: 'Diamond' },
  emerald: { kind: 'ore_emerald', label: 'Emerald' },
};

export function isOreSlotKind(kind: ItemSlotKind | undefined): boolean {
  return (
    kind === 'ore_iron' ||
    kind === 'ore_gold' ||
    kind === 'ore_diamond' ||
    kind === 'ore_emerald'
  );
}

/**
 * Synchronizes collected wallet ores (Iron, Gold, Diamond, Emerald) into the actor's
 * 9-slot Minecraft hotbar so ores are always visible, equippable in-hand, and updated on buy/death.
 */
export function syncOreHotbarSlots(actor: Actor): void {
  const resources: ResourceType[] = ['iron', 'gold', 'diamond', 'emerald'];
  for (const res of resources) {
    const meta = ORE_SLOT_META[res];
    const count = Math.max(0, Math.floor(actor.wallet[res] || 0));
    const matchIndices: number[] = [];
    for (let i = 0; i < actor.hotbar.length; i++) {
      if (actor.hotbar[i]?.kind === meta.kind) {
        matchIndices.push(i);
      }
    }

    if (count <= 0) {
      for (const idx of matchIndices) {
        actor.hotbar[idx] = null;
      }
      continue;
    }

    if (matchIndices.length > 0) {
      const keepIdx = matchIndices[0];
      actor.hotbar[keepIdx] = {
        kind: meta.kind,
        label: meta.label,
        count,
      };
      for (let j = 1; j < matchIndices.length; j++) {
        actor.hotbar[matchIndices[j]] = null;
      }
    } else {
      // Fill from rightmost open hotbar slot (9 -> 1) so combat/block slots on left stay clean
      for (let i = actor.hotbar.length - 1; i >= 0; i--) {
        if (actor.hotbar[i] === null) {
          actor.hotbar[i] = {
            kind: meta.kind,
            label: meta.label,
            count,
          };
          break;
        }
      }
    }
  }
}

export function swapHotbarSlots(actor: Actor, fromIdx: number, toIdx: number): boolean {
  if (
    fromIdx < 0 ||
    fromIdx >= actor.hotbar.length ||
    toIdx < 0 ||
    toIdx >= actor.hotbar.length ||
    fromIdx === toIdx
  ) {
    return false;
  }
  const tmp = actor.hotbar[fromIdx];
  actor.hotbar[fromIdx] = actor.hotbar[toIdx];
  actor.hotbar[toIdx] = tmp;
  return true;
}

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
  diamond_ore: 9999,
  emerald_ore: 9999,
  iron_ore: 9999,
  gold_ore: 9999,
  forge_block: 9999,
  snow_block: 9999,
  packed_ice: 9999,
  ice_bricks: 9999,
  sandstone: 9999,
  red_sandstone: 9999,
  gold_block: 9999,
  purpur_block: 9999,
  nether_bricks: 9999,
  magma_block: 9999,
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

export const MATCH_DURATION_SECONDS = 300;

export interface ProgressionInfo {
  nextEventName: string;
  nextEventIn: number;
  diamondTier: number;
  emeraldTier: number;
  bedsGone: boolean;
  suddenDeath: boolean;
}

export function getMatchProgression(matchTime: number): ProgressionInfo {
  if (matchTime < 45) {
    return {
      nextEventName: 'Diamond II',
      nextEventIn: Math.ceil(45 - matchTime),
      diamondTier: 1,
      emeraldTier: 1,
      bedsGone: false,
      suddenDeath: false,
    };
  }
  if (matchTime < 90) {
    return {
      nextEventName: 'Emerald II',
      nextEventIn: Math.ceil(90 - matchTime),
      diamondTier: 2,
      emeraldTier: 1,
      bedsGone: false,
      suddenDeath: false,
    };
  }
  if (matchTime < 135) {
    return {
      nextEventName: 'Diamond III',
      nextEventIn: Math.ceil(135 - matchTime),
      diamondTier: 2,
      emeraldTier: 2,
      bedsGone: false,
      suddenDeath: false,
    };
  }
  if (matchTime < 180) {
    return {
      nextEventName: 'Emerald III',
      nextEventIn: Math.ceil(180 - matchTime),
      diamondTier: 3,
      emeraldTier: 2,
      bedsGone: false,
      suddenDeath: false,
    };
  }
  if (matchTime < 225) {
    return {
      nextEventName: 'Bed Destruction',
      nextEventIn: Math.ceil(225 - matchTime),
      diamondTier: 3,
      emeraldTier: 3,
      bedsGone: false,
      suddenDeath: false,
    };
  }
  if (matchTime < 255) {
    return {
      nextEventName: 'Sudden Death',
      nextEventIn: Math.ceil(255 - matchTime),
      diamondTier: 3,
      emeraldTier: 3,
      bedsGone: true,
      suddenDeath: false,
    };
  }
  return {
    nextEventName: 'Match End',
    nextEventIn: Math.max(0, Math.ceil(MATCH_DURATION_SECONDS - matchTime)),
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
  mapCenterX = 22.5,
  mapCenterZ = 22.5,
): Actor {
  const maxHp = kit.passive === 'ember_ward' ? 110 : 100;
  // Face toward center of map where yaw=0 looks along -Z
  const dx = mapCenterX - (spawnTile.x + 0.5);
  const dz = mapCenterZ - (spawnTile.z + 0.5);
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
    case 'block_stone_bricks':
      return 'stone_bricks';
    case 'block_oak_log':
      return 'oak_log';
    case 'block_quartz':
      return 'quartz';
    case 'block_gold':
      return 'gold_block';
    case 'block_lantern':
      return 'lantern';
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
  mapWidth = MAP_WIDTH,
  mapDepth = MAP_DEPTH,
): boolean {
  if (!inBounds(x, y, z, mapWidth, mapDepth)) return false;
  if (y < 2) return false;
  if (voxels.has(voxelKey(x, y, z))) return false;

  // Prevent sealing team spawn/forge/NPC tiles inside solid walls (y == BASE_Y or BASE_Y + 1)
  if (y === BASE_Y || y === BASE_Y + 1) {
    for (const t of Object.values(teams)) {
      if (t.eliminated && !t.bedAlive) continue;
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
  mapWidth = MAP_WIDTH,
  mapDepth = MAP_DEPTH,
): boolean {
  if (!canPlaceVoxelAt(voxels, teams, x, y, z, mapWidth, mapDepth)) return false;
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
  allActors?: Actor[],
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
  victim.blocking = false;
  victim.bowDrawProgress = 0;
  victim.bowReleaseTimer = 0;

  const team = teams[victim.team];
  const finalKill = !team.bedAlive;

  if (finalKill) {
    victim.respawnTimer = 0;
    const hasRemainingTeammate = allActors
      ? allActors.some(
          (a) =>
            a.id !== victim.id &&
            a.team === victim.team &&
            a.policy !== 'golem' &&
            (a.alive || a.respawnTimer > 0),
        )
      : false;
    if (!hasRemainingTeammate) {
      team.eliminated = true;
    }
  } else {
    victim.respawnTimer = 5.0; // Authentic Hypixel 5s respawn countdown
    // Hypixel death rules: Lose blocks, bought swords, bows & consumables; keep permanent armor,
    // permanent shears, and 1-tier downgraded tools.
    const starterSword: SwordTier = victim.kit.starter === 'iron_blade' ? 'stone' : 'wood';
    victim.swordTier = starterSword;
    victim.bowPower = 0;
    victim.pickTier = downgradeToolTier(victim.pickTier);
    victim.axeTier = downgradeToolTier(victim.axeTier);

    const rebuiltHotbar: (HotbarSlot | null)[] = Array(9).fill(null);
    let slotIdx = 0;
    rebuiltHotbar[slotIdx++] = {
      kind: 'sword',
      label: starterSword === 'stone' ? 'Stone Sword' : 'Wood Sword',
      count: 1,
      tier: starterSword,
    };
    if (victim.pickTier !== 'none') {
      rebuiltHotbar[slotIdx++] = {
        kind: 'pickaxe',
        label: `${victim.pickTier.charAt(0).toUpperCase() + victim.pickTier.slice(1)} Pickaxe`,
        count: 1,
        tier: victim.pickTier,
      };
    }
    if (victim.axeTier !== 'none') {
      rebuiltHotbar[slotIdx++] = {
        kind: 'axe',
        label: `${victim.axeTier.charAt(0).toUpperCase() + victim.axeTier.slice(1)} Axe`,
        count: 1,
        tier: victim.axeTier,
      };
    }
    if (victim.hasShears) {
      rebuiltHotbar[slotIdx++] = {
        kind: 'shears',
        label: 'Shears',
        count: 1,
      };
    }
    victim.hotbar = rebuiltHotbar;
    victim.selectedSlot = 0;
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
    syncOreHotbarSlots(killer);
  }
  victim.wallet = { iron: 0, gold: 0, diamond: 0, emerald: 0 };
  syncOreHotbarSlots(victim);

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

export function resolveTimeoutWinner(
  teams: Record<TeamId, TeamState>,
  actors: ReadonlyArray<Pick<Actor, 'team' | 'alive' | 'hp' | 'shieldHp' | 'policy'>>,
  activeTeams: ReadonlyArray<TeamId>,
  preferredTieTeamId?: TeamId,
): TeamId | null {
  const aliveTeams = activeTeams.filter((id) => teams[id] && !teams[id].eliminated);
  if (aliveTeams.length === 0) return null;
  if (aliveTeams.length === 1) return aliveTeams[0];

  const scored = aliveTeams.map((id) => {
    const team = teams[id];
    const teamActors = actors.filter(
      (a) => a.team === id && a.alive && a.policy !== 'golem',
    );
    const totalHp = teamActors.reduce(
      (sum, a) => sum + Math.max(0, a.hp) + Math.max(0, a.shieldHp),
      0,
    );
    return {
      id,
      bedScore: team.bedAlive ? 1 : 0,
      aliveCount: teamActors.length,
      totalHp,
      prefer: id === preferredTieTeamId ? 1 : 0,
    };
  });

  scored.sort(
    (a, b) =>
      b.bedScore - a.bedScore ||
      b.aliveCount - a.aliveCount ||
      b.totalHp - a.totalHp ||
      b.prefer - a.prefer,
  );
  return scored[0].id;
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
  mapWidth = MAP_WIDTH,
  mapDepth = MAP_DEPTH,
): boolean {
  const gx = Math.floor(x);
  const gz = Math.floor(z);
  if (gx < 0 || gx >= mapWidth || gz < 0 || gz >= mapDepth) return false;
  for (let y = BASE_Y - 1; y < 18; y++) {
    if (voxels.has(voxelKey(gx, y, gz))) return true;
  }
  return false;
}

const TEAM_SPAWN_LOCAL_OFFSETS: ReadonlyArray<{ fwd: number; lat: number }> = [
  { fwd: 0, lat: 0 },
  { fwd: -0.75, lat: -1.15 },
  { fwd: -0.75, lat: 1.15 },
  { fwd: -1.45, lat: 0 },
];

export function getTeamSpawnOffset(
  slotIdx: number,
  spawnTile: { x: number; z: number },
  mapCenterX: number,
  mapCenterZ: number,
): { dx: number; dz: number } {
  const local = TEAM_SPAWN_LOCAL_OFFSETS[Math.max(0, slotIdx) % TEAM_SPAWN_LOCAL_OFFSETS.length];
  if (local.fwd === 0 && local.lat === 0) return { dx: 0, dz: 0 };
  const toMidX = mapCenterX - (spawnTile.x + 0.5);
  const toMidZ = mapCenterZ - (spawnTile.z + 0.5);
  const len = Math.hypot(toMidX, toMidZ) || 1;
  const fx = toMidX / len;
  const fz = toMidZ / len;
  const rx = -fz;
  const rz = fx;
  return {
    dx: fx * local.fwd + rx * local.lat,
    dz: fz * local.fwd + rz * local.lat,
  };
}

export interface BlockPlacementCandidate {
  x: number;
  y: number;
  z: number;
  liftPlayerY?: number;
}

export function findBlockPlacementTarget(
  voxels: Map<string, VoxelBlock>,
  teams: Record<TeamId, TeamState>,
  actor: Pick<Actor, 'x' | 'y' | 'z' | 'vy' | 'height'>,
  aimDir: { dx: number; dy: number; dz: number },
  rayHit: { vx: number; vy: number; vz: number; nx: number; ny: number; nz: number } | null,
  mapWidth = MAP_WIDTH,
  mapDepth = MAP_DEPTH,
): BlockPlacementCandidate | null {
  if (rayHit) {
    const px = rayHit.vx + rayHit.nx;
    const py = rayHit.vy + rayHit.ny;
    const pz = rayHit.vz + rayHit.nz;
    const horizOverlap =
      Math.abs(actor.x - (px + 0.5)) < 0.78 && Math.abs(actor.z - (pz + 0.5)) < 0.78;
    const overlapsBody =
      horizOverlap && actor.y < py + 0.92 && actor.y + actor.height > py + 0.05;

    // Jump-pillar assist: allow placing directly below feet while ascending/hovering above top face
    if (
      overlapsBody &&
      rayHit.ny === 1 &&
      actor.vy > -1.2 &&
      actor.y >= py + 0.58 &&
      canPlaceVoxelAt(voxels, teams, px, py, pz, mapWidth, mapDepth)
    ) {
      return { x: px, y: py, z: pz, liftPlayerY: Math.max(actor.y, py + 1.01) };
    }

    if (!overlapsBody && canPlaceVoxelAt(voxels, teams, px, py, pz, mapWidth, mapDepth)) {
      return { x: px, y: py, z: pz };
    }
  }

  // Bridge-edge spam-build assist: when aiming horizontally or downward near a ledge,
  // snap onto the adjacent air cell in front of the player at foot-support level.
  if (aimDir.dy > 0.35) return null;
  const hLen = Math.hypot(aimDir.dx, aimDir.dz);
  if (hLen < 0.05) return null;
  const hdx = aimDir.dx / hLen;
  const hdz = aimDir.dz / hLen;

  const supportY = Math.floor(actor.y - 0.08);
  const yLevels = aimDir.dy < -0.55 ? [supportY, supportY - 1] : [supportY];
  const seen = new Set<string>();

  for (const ty of yLevels) {
    for (const dist of [0.85, 1.35, 1.85]) {
      const cx = Math.floor(actor.x + hdx * dist);
      const cz = Math.floor(actor.z + hdz * dist);
      const k = `${cx},${ty},${cz}`;
      if (seen.has(k)) continue;
      seen.add(k);

      const overlaps =
        Math.abs(actor.x - (cx + 0.5)) < 0.72 &&
        Math.abs(actor.z - (cz + 0.5)) < 0.72 &&
        actor.y < ty + 0.92 &&
        actor.y + actor.height > ty + 0.05;
      if (overlaps) continue;

      if (canPlaceVoxelAt(voxels, teams, cx, ty, cz, mapWidth, mapDepth)) {
        return { x: cx, y: ty, z: cz };
      }
    }
  }

  return null;
}

const HOTBAR_SORT_ORDER: Record<ItemSlotKind, number> = {
  sword: 1,
  knockback_stick: 2,
  block_wool: 10,
  block_wood: 11,
  block_endstone: 12,
  block_clay: 13,
  block_glass: 14,
  block_obsidian: 15,
  block_ladder: 16,
  block_stone_bricks: 17,
  block_oak_log: 18,
  block_quartz: 19,
  block_gold: 19,
  block_lantern: 19,
  pickaxe: 20,
  axe: 21,
  shears: 22,
  void_bow: 30,
  fireball: 31,
  tnt: 32,
  popup_tower: 33,
  golden_apple: 40,
  potion_speed: 41,
  potion_jump: 42,
  potion_invis: 43,
  magic_milk: 44,
  ender_pearl: 45,
  bridge_egg: 46,
  golem_egg: 47,
  arrow: 55,
  ore_iron: 90,
  ore_gold: 91,
  ore_diamond: 92,
  ore_emerald: 93,
};

export function organizeHotbar(actor: Actor): void {
  const nonEmpty = actor.hotbar.filter((s): s is HotbarSlot => Boolean(s && s.count > 0));
  const selectedRef = actor.hotbar[actor.selectedSlot];

  const items = nonEmpty.filter((s) => !isOreSlotKind(s.kind));
  const ores = nonEmpty.filter((s) => isOreSlotKind(s.kind));

  items.sort((a, b) => (HOTBAR_SORT_ORDER[a.kind] ?? 50) - (HOTBAR_SORT_ORDER[b.kind] ?? 50));
  ores.sort((a, b) => (HOTBAR_SORT_ORDER[a.kind] ?? 95) - (HOTBAR_SORT_ORDER[b.kind] ?? 95));

  const next: (HotbarSlot | null)[] = Array(9).fill(null);
  for (let i = 0; i < Math.min(9, items.length); i++) {
    next[i] = items[i];
  }
  // Place collected ores right-aligned in empty trailing slots (9 -> 8 -> ...)
  let oreWrite = 8;
  for (let i = ores.length - 1; i >= 0; i--) {
    while (oreWrite >= 0 && next[oreWrite] !== null) {
      oreWrite--;
    }
    if (oreWrite >= 0) {
      next[oreWrite] = ores[i];
      oreWrite--;
    }
  }

  actor.hotbar = next;
  if (selectedRef) {
    const newIdx = actor.hotbar.indexOf(selectedRef);
    if (newIdx !== -1) actor.selectedSlot = newIdx;
  }
}

export function isActorAtAnyBase(
  actor: Pick<Actor, 'x' | 'z' | 'alive'>,
  baseRects: ReadonlyArray<{ id: TeamId; x: number; z: number; w: number; d: number }>,
  teams: Record<TeamId, TeamState>,
): boolean {
  if (!actor.alive) return false;
  for (const r of baseRects) {
    const team = teams[r.id];
    if (!team) continue;
    if (
      actor.x >= r.x - 1.2 &&
      actor.x <= r.x + r.w + 1.2 &&
      actor.z >= r.z - 1.2 &&
      actor.z <= r.z + r.d + 1.2
    ) {
      return true;
    }
  }
  return false;
}

export interface JumpStepResult {
  jumped: boolean;
  mode: 'none' | 'ground' | 'ladder';
}

export function applyActorJump(
  actor: Pick<Actor, 'alive' | 'grounded' | 'vy' | 'jumpBoostTimer' | 'scaleX' | 'scaleY'>,
  options: {
    holdingJump: boolean;
    inLadder: boolean;
  },
): JumpStepResult {
  if (!actor.alive || !options.holdingJump) {
    return { jumped: false, mode: 'none' };
  }
  if (options.inLadder) {
    actor.vy = Math.max(actor.vy, 4.5);
    return { jumped: true, mode: 'ladder' };
  }
  if (!actor.grounded) {
    return { jumped: false, mode: 'none' };
  }
  actor.vy = actor.jumpBoostTimer > 0 ? 13.0 : 9.2;
  actor.grounded = false;
  actor.scaleX = 0.85;
  actor.scaleY = 1.18;
  return { jumped: true, mode: 'ground' };
}

export const CAMERA_MODE_ORDER: CameraMode[] = [
  'first_person',
  'third_person_back',
  'third_person_front',
];

export function cycleCameraMode(current: CameraMode): CameraMode {
  const idx = CAMERA_MODE_ORDER.indexOf(current);
  return CAMERA_MODE_ORDER[(idx + 1) % CAMERA_MODE_ORDER.length];
}

export function getCameraPerspectiveLabel(mode: CameraMode): { short: string; full: string } {
  switch (mode) {
    case 'third_person_back':
      return { short: '3rd Back', full: 'Third-Person Back' };
    case 'third_person_front':
      return { short: '3rd Front', full: 'Third-Person Front' };
    default:
      return { short: '1st', full: 'First-Person' };
  }
}

export function computeThirdPersonCameraOffset(
  yaw: number,
  pitch: number,
  mode: 'third_person_back' | 'third_person_front',
): { dx: number; dy: number; dz: number } {
  const cp = Math.cos(pitch);
  const backX = Math.sin(yaw) * cp;
  const backY = -Math.sin(pitch);
  const backZ = Math.cos(yaw) * cp;
  if (mode === 'third_person_front') {
    return { dx: -backX, dy: backY, dz: -backZ };
  }
  return { dx: backX, dy: backY, dz: backZ };
}

export function hasVoxelLineOfSight(
  voxels: Map<string, VoxelBlock>,
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  mapWidth = MAP_WIDTH,
  mapDepth = MAP_DEPTH,
): boolean {
  const dx = bx - ax;
  const dy = by - ay;
  const dz = bz - az;
  const totalDist = Math.hypot(dx, dy, dz);
  if (totalDist < 1e-4) return true;

  const ux = dx / totalDist;
  const uy = dy / totalDist;
  const uz = dz / totalDist;

  // Nudge origin slightly along ray so exact integer boundaries enter the traversed voxel
  const ox = ax + ux * 1e-4;
  const oy = ay + uy * 1e-4;
  const oz = az + uz * 1e-4;

  let x = Math.floor(ox);
  let y = Math.floor(oy);
  let z = Math.floor(oz);

  const endX = Math.floor(bx - ux * 1e-4);
  const endY = Math.floor(by - uy * 1e-4);
  const endZ = Math.floor(bz - uz * 1e-4);

  const stepX = ux > 0 ? 1 : ux < 0 ? -1 : 0;
  const stepY = uy > 0 ? 1 : uy < 0 ? -1 : 0;
  const stepZ = uz > 0 ? 1 : uz < 0 ? -1 : 0;

  const tDeltaX = stepX !== 0 ? Math.abs(1 / ux) : 1e9;
  const tDeltaY = stepY !== 0 ? Math.abs(1 / uy) : 1e9;
  const tDeltaZ = stepZ !== 0 ? Math.abs(1 / uz) : 1e9;

  let tMaxX =
    stepX > 0
      ? (x + 1 - ox) * tDeltaX
      : stepX < 0
        ? (ox - x) * tDeltaX
        : 1e9;
  let tMaxY =
    stepY > 0
      ? (y + 1 - oy) * tDeltaY
      : stepY < 0
        ? (oy - y) * tDeltaY
        : 1e9;
  let tMaxZ =
    stepZ > 0
      ? (z + 1 - oz) * tDeltaZ
      : stepZ < 0
        ? (oz - z) * tDeltaZ
        : 1e9;

  const limitDist = totalDist - 1e-3;
  for (let i = 0; i < 64; i++) {
    if (inBounds(x, y, z, mapWidth, mapDepth)) {
      const blk = voxels.get(voxelKey(x, y, z));
      if (blk && blk.kind !== 'ladder') {
        return false;
      }
    }
    if (x === endX && y === endY && z === endZ) {
      return true;
    }
    if (tMaxX <= tMaxY && tMaxX <= tMaxZ) {
      if (tMaxX > limitDist) break;
      x += stepX;
      tMaxX += tDeltaX;
    } else if (tMaxY <= tMaxZ) {
      if (tMaxY > limitDist) break;
      y += stepY;
      tMaxY += tDeltaY;
    } else {
      if (tMaxZ > limitDist) break;
      z += stepZ;
      tMaxZ += tDeltaZ;
    }
  }
  return true;
}

export function hasActorMeleeLineOfSight(
  voxels: Map<string, VoxelBlock>,
  attacker: Pick<Actor, 'x' | 'y' | 'z' | 'height'>,
  target: Pick<Actor, 'x' | 'y' | 'z' | 'height'>,
  mapWidth = MAP_WIDTH,
  mapDepth = MAP_DEPTH,
): boolean {
  const aEye = attacker.y + attacker.height * 0.85;
  const aChest = attacker.y + attacker.height * 0.55;
  const tEye = target.y + target.height * 0.85;
  const tChest = target.y + target.height * 0.55;

  return (
    hasVoxelLineOfSight(
      voxels,
      attacker.x,
      aEye,
      attacker.z,
      target.x,
      tEye,
      target.z,
      mapWidth,
      mapDepth,
    ) ||
    hasVoxelLineOfSight(
      voxels,
      attacker.x,
      aEye,
      attacker.z,
      target.x,
      tChest,
      target.z,
      mapWidth,
      mapDepth,
    ) ||
    hasVoxelLineOfSight(
      voxels,
      attacker.x,
      aChest,
      attacker.z,
      target.x,
      tChest,
      target.z,
      mapWidth,
      mapDepth,
    )
  );
}

export function findClosestLobbyStation(
  playerX: number,
  playerY: number,
  playerZ: number,
  stations: LobbyStationSpec[],
  maxDist = 3.4,
): LobbyStationSpec | null {
  let best: LobbyStationSpec | null = null;
  let bestDist = maxDist;
  for (const st of stations) {
    if (Math.abs(playerY - st.y) > 2.4) continue;
    const d = Math.hypot(st.x - playerX, st.z - playerZ);
    if (d < bestDist) {
      bestDist = d;
      best = st;
    }
  }
  return best;
}




