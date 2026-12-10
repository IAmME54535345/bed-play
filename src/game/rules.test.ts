import test from 'node:test';
import assert from 'node:assert/strict';
import { BUILTIN_KITS, formatCustomKitTagline } from './kits';
import { BASE_Y, buildArenaMap, voxelKey } from './map';
import {
  applyDamageToActor,
  checkVictoryCondition,
  computeBowDamage,
  computeMeleeDamage,
  computeMiningRate,
  createActorFromKit,
  destroyBed,
  getMatchProgression,
  handleActorDeath,
  hasSupportBelowActor,
  isPointOverWalkableGround,
  placeVoxelAt,
} from './rules';
import { purchaseShopItem, purchaseTeamTrap, purchaseTeamUpgrade, SHOP_ITEMS } from './shop';
import type { KitConfig } from './types';

test('arena map spawns 4 teams with 2-block beds and generators', () => {
  const arena = buildArenaMap();
  assert.equal(Object.keys(arena.teams).length, 4);
  for (const team of Object.values(arena.teams)) {
    assert.equal(team.bedAlive, true);
    assert.equal(team.eliminated, false);
    const foot = arena.voxels.get(voxelKey(team.bedFoot.x, team.bedFoot.y, team.bedFoot.z));
    const head = arena.voxels.get(voxelKey(team.bedHead.x, team.bedHead.y, team.bedHead.z));
    assert.equal(foot?.bedTeam, team.id);
    assert.equal(head?.bedTeam, team.id);
    assert.equal(
      isPointOverWalkableGround(arena.voxels, team.spawnTile.x + 0.5, team.spawnTile.z + 0.5),
      true,
    );
  }
  assert.ok(arena.generators.length >= 12);
});

test('lobby includes Warrior, Builder, and Archer kits with unique starters and passives', () => {
  const arena = buildArenaMap();
  const warrior = BUILTIN_KITS.find((k) => k.id === 'warrior');
  const builder = BUILTIN_KITS.find((k) => k.id === 'builder');
  const archer = BUILTIN_KITS.find((k) => k.id === 'archer');
  assert.ok(warrior && builder && archer);

  const wActor = createActorFromKit('w', 'Warrior', 'red', true, warrior, arena.teams.red.spawnTile);
  assert.equal(wActor.swordTier, 'stone');

  const bActor = createActorFromKit('b', 'Builder', 'red', true, builder, arena.teams.red.spawnTile);
  assert.equal(bActor.pickTier, 'stone');
  assert.equal(bActor.hotbar.find((s) => s?.kind === 'block_wool')?.count, 32);

  const aActor = createActorFromKit('a', 'Archer', 'red', true, archer, arena.teams.red.spawnTile);
  assert.ok(aActor.hotbar.some((s) => s?.kind === 'void_bow'));
  assert.equal(aActor.hotbar.find((s) => s?.kind === 'arrow')?.count, 16);
  assert.equal(aActor.hotbar.find((s) => s?.kind === 'block_wool')?.count, 16);
  assert.ok(computeBowDamage(aActor) > computeBowDamage(wActor));
});

test('custom kit configuration applies passives and starter loadout', () => {
  const customKit: KitConfig = {
    id: 'custom_test',
    name: 'Sky Warden',
    tagline: formatCustomKitTagline('bulk_builder', 'instant_bridge'),
    accentColor: '#06b6d4',
    iconKey: 'crown',
    passive: 'bulk_builder',
    active: 'instant_bridge',
    starter: 'builder_pack',
    isCustom: true,
  };
  const arena = buildArenaMap();
  const actor = createActorFromKit('p1', 'Player', 'red', true, customKit, arena.teams.red.spawnTile);
  assert.equal(actor.pickTier, 'stone');
  const woolSlot = actor.hotbar.find((s) => s?.kind === 'block_wool');
  assert.ok(woolSlot);
  assert.equal(woolSlot.count, 32); // 24 + bulk_builder bonus
});

test('Hypixel shop handles tiered tools, bulk_builder blocks, and sword upgrades', () => {
  const arena = buildArenaMap();
  const builderKit = BUILTIN_KITS.find((k) => k.id === 'builder')!;
  const actor = createActorFromKit('p1', 'Player', 'red', true, builderKit, arena.teams.red.spawnTile);
  actor.wallet.iron = 60;
  actor.wallet.gold = 20;

  const woolItem = SHOP_ITEMS.find((i) => i.id === 'wool_16')!;
  const prevWool = actor.hotbar.find((s) => s?.kind === 'block_wool')!.count;
  assert.equal(purchaseShopItem(actor, woolItem).ok, true);
  assert.equal(actor.hotbar.find((s) => s?.kind === 'block_wool')!.count, prevWool + 20);

  // Pickaxe starts at stone for Builder -> next upgrade is Iron Pickaxe (3 Gold)
  const pickUpgrade = SHOP_ITEMS.find((i) => i.id === 'pickaxe_upgrade')!;
  assert.equal(purchaseShopItem(actor, pickUpgrade).ok, true);
  assert.equal(actor.pickTier, 'iron');

  // Axe starts at none -> Wood Axe (10 Iron)
  const axeUpgrade = SHOP_ITEMS.find((i) => i.id === 'axe_upgrade')!;
  assert.equal(purchaseShopItem(actor, axeUpgrade).ok, true);
  assert.equal(actor.axeTier, 'wood');

  const ironSword = SHOP_ITEMS.find((i) => i.id === 'iron_sword')!;
  assert.equal(purchaseShopItem(actor, ironSword).ok, true);
  assert.equal(actor.swordTier, 'iron');
});

test('team diamond upgrades & 3-slot Hypixel trap queue work accurately', () => {
  const arena = buildArenaMap();
  const team = arena.teams.red;
  const wallet = { iron: 0, gold: 0, diamond: 12, emerald: 0 };

  assert.equal(purchaseTeamUpgrade(wallet, team.upgrades, 'sharpness').ok, true);
  assert.equal(wallet.diamond, 8);
  assert.equal(purchaseTeamUpgrade(wallet, team.upgrades, 'sharpness').ok, false); // Sharpness max 1

  assert.equal(purchaseTeamTrap(wallet, team, 'its_a_trap').ok, true); // costs 1 -> 7 left
  assert.equal(purchaseTeamTrap(wallet, team, 'counter_offensive').ok, true); // costs 2 -> 5 left
  assert.equal(purchaseTeamTrap(wallet, team, 'miner_fatigue').ok, true); // costs 4 -> 1 left
  assert.equal(team.traps.length, 3);
  assert.equal(purchaseTeamTrap(wallet, team, 'its_a_trap').ok, false); // queue full
});

test('3D voxel stacking allows multi-layer bed cover and void bridge placement', () => {
  const arena = buildArenaMap();
  const redBed = arena.teams.red.bedFoot;

  // Cover directly on top of bed (y = BASE_Y + 1) and adjacent to bed
  assert.equal(placeVoxelAt(arena.voxels, arena.teams, redBed.x, BASE_Y + 1, redBed.z, 'endstone', 'red'), true);
  assert.equal(placeVoxelAt(arena.voxels, arena.teams, redBed.x, BASE_Y + 2, redBed.z, 'wool', 'red'), true);

  // Bridge extending off Red island (x=12, y=BASE_Y-1, z=6 is adjacent to x=11)
  assert.equal(placeVoxelAt(arena.voxels, arena.teams, 12, BASE_Y - 1, 6, 'wool', 'red'), true);
  // Mid-air unconnected voxel fails
  assert.equal(placeVoxelAt(arena.voxels, arena.teams, 22, 10, 15, 'wool', 'red'), false);

  // Sneak edge support detects solid block under actor
  assert.equal(hasSupportBelowActor(arena.voxels, 12.5, BASE_Y, 6.5, 0.3), true);
  assert.equal(hasSupportBelowActor(arena.voxels, 15.5, BASE_Y, 15.5, 0.3), false);
});

test('bed destruction, Hypixel tool downgrades on death, final kills, and victory', () => {
  const arena = buildArenaMap();
  const p1 = createActorFromKit('p1', 'Red', 'red', true, BUILTIN_KITS[0], arena.teams.red.spawnTile);
  const blue = createActorFromKit('b1', 'Blue', 'blue', false, BUILTIN_KITS[1], arena.teams.blue.spawnTile);
  blue.swordTier = 'diamond';
  blue.pickTier = 'diamond';
  blue.invulnTimer = 0;

  const death1 = handleActorDeath(blue, arena.teams, p1);
  assert.equal(death1.finalKill, false);
  assert.equal(blue.respawnTimer, 5.0);
  // Hypixel death rules: sword resets to wood, pickaxe downgrades diamond -> iron
  assert.equal(blue.swordTier, 'wood');
  assert.equal(blue.pickTier, 'iron');

  blue.alive = true;
  assert.equal(destroyBed(arena.teams, arena.voxels, 'blue'), true);
  assert.equal(arena.teams.blue.bedAlive, false);

  const death2 = handleActorDeath(blue, arena.teams, p1);
  assert.equal(death2.finalKill, true);
  assert.equal(arena.teams.blue.eliminated, true);

  arena.teams.green.eliminated = true;
  arena.teams.yellow.eliminated = true;
  assert.equal(checkVictoryCondition(arena.teams, 'red'), 'victory');
});

test('critical hits, blocking, mining tools, and progression events work accurately', () => {
  const arena = buildArenaMap();
  const attacker = createActorFromKit('p1', 'Red', 'red', true, BUILTIN_KITS[0], arena.teams.red.spawnTile);
  const defender = createActorFromKit('b1', 'Blue', 'blue', false, BUILTIN_KITS[5], arena.teams.blue.spawnTile);
  defender.invulnTimer = 0;

  const normalDmg = computeMeleeDamage(attacker, defender, arena.teams.red, arena.teams.blue);
  const critDmg = computeMeleeDamage(attacker, defender, arena.teams.red, arena.teams.blue, { isCrit: true });
  assert.ok(critDmg > normalDmg);

  defender.blocking = true;
  const blockedDmg = computeMeleeDamage(attacker, defender, arena.teams.red, arena.teams.blue);
  assert.ok(blockedDmg < normalDmg);

  applyDamageToActor(defender, critDmg);
  assert.equal(defender.hp, defender.maxHp - critDmg);

  const bareWoodRate = computeMiningRate(attacker, arena.teams.red, 'wood');
  attacker.axeTier = 'iron';
  const axeWoodRate = computeMiningRate(attacker, arena.teams.red, 'wood');
  assert.ok(axeWoodRate > bareWoodRate * 2);

  assert.equal(getMatchProgression(10).nextEventName, 'Diamond II');
  assert.equal(getMatchProgression(500).bedsGone, true);
});

test('kits require coins to unlock and match outcomes award coins', async () => {
  const { computeMatchCoinReward, isKitUnlocked, unlockKitWithCoins } = await import('./kits');
  const warrior = BUILTIN_KITS.find((k) => k.id === 'warrior')!;
  const builder = BUILTIN_KITS.find((k) => k.id === 'builder')!;
  const archer = BUILTIN_KITS.find((k) => k.id === 'archer')!;

  assert.equal(isKitUnlocked(warrior, ['warrior']), true);
  assert.equal(isKitUnlocked(builder, ['warrior']), false);
  assert.equal(isKitUnlocked(archer, ['warrior']), false);

  // Not enough coins for Archer (150) when starting at 100
  const failArcher = unlockKitWithCoins(archer, 100, ['warrior']);
  assert.equal(failArcher.ok, false);
  assert.equal(failArcher.coins, 100);

  // Enough coins for Builder (100)
  const buyBuilder = unlockKitWithCoins(builder, 100, ['warrior']);
  assert.equal(buyBuilder.ok, true);
  assert.equal(buyBuilder.coins, 0);
  assert.equal(isKitUnlocked(builder, buyBuilder.unlockedIds), true);

  // Match reward calculation
  const reward = computeMatchCoinReward({ kills: 3, finalKills: 2, bedsBroken: 2 }, 'victory');
  assert.equal(reward.total, 45 + 50 + 100 + 25 + 100);
});

test('Minecraft voxel item geometry and animations work for swords, tools, bow, and consumables', async () => {
  const {
    buildItemPalette,
    buildSwordPalette,
    buildToolPalette,
    buildVoxelSpriteGeometry,
    classifyHeldItem,
    computeViewModelPose,
    SPRITE_AXE,
    SPRITE_GOLDEN_APPLE,
    SPRITE_PICKAXE,
    SPRITE_SWORD,
  } = await import('./items3d');

  const swordGeo = buildVoxelSpriteGeometry(SPRITE_SWORD, buildSwordPalette('diamond'), 0.036, 0.038, 2, 13);
  assert.ok(swordGeo.getAttribute('position').count > 24);
  assert.ok(swordGeo.getAttribute('color').count === swordGeo.getAttribute('position').count);
  assert.ok(swordGeo.getIndex() && swordGeo.getIndex()!.count > 0);
  swordGeo.dispose();

  const pickGeo = buildVoxelSpriteGeometry(SPRITE_PICKAXE, buildToolPalette('iron'), 0.036, 0.038, 2, 13);
  const axeGeo = buildVoxelSpriteGeometry(SPRITE_AXE, buildToolPalette('stone'), 0.036, 0.038, 2, 13);
  const appleGeo = buildVoxelSpriteGeometry(SPRITE_GOLDEN_APPLE, buildItemPalette('golden_apple'), 0.024, 0.036, 8, 8);
  assert.ok(pickGeo.getAttribute('position').count > 24);
  assert.ok(axeGeo.getAttribute('position').count > 24);
  assert.ok(appleGeo.getAttribute('position').count > 24);
  pickGeo.dispose();
  axeGeo.dispose();
  appleGeo.dispose();

  assert.equal(classifyHeldItem('sword'), 'sword');
  assert.equal(classifyHeldItem('shears'), 'shears');
  assert.equal(classifyHeldItem('potion_speed'), 'potion');
  assert.equal(classifyHeldItem('magic_milk'), 'magic_milk');

  const baseInput = {
    category: 'sword' as const,
    timeSec: 1.2,
    walkPhase: 0.5,
    bobScale: 0,
    sprinting: false,
    blocking: false,
    isMining: false,
    swingTimer: 0,
    useTimer: 0,
    consumeTimer: 0,
    equipTimer: 0,
    bowDraw: 0,
    bowReleaseTimer: 0,
  };
  const idleSword = computeViewModelPose(baseInput);
  const blockSword = computeViewModelPose({ ...baseInput, blocking: true });
  const swingSword = computeViewModelPose({ ...baseInput, swingTimer: 0.08 });
  assert.ok(blockSword.rootX < idleSword.rootX);
  assert.ok(swingSword.pivotRotX < idleSword.pivotRotX);

  const bowPull = computeViewModelPose({ ...baseInput, category: 'bow', bowDraw: 0.9 });
  assert.equal(bowPull.bowStringPull, 0.9);
  assert.ok(bowPull.rootX < idleSword.rootX);

  const eatPose = computeViewModelPose({ ...baseInput, category: 'golden_apple', consumeTimer: 0.17 });
  assert.ok(eatPose.rootY > idleSword.rootY);
});

test('Hypixel base islands include fortress keeps, stalls, lanterns, open spawn-to-bed sightlines, and safe SoundEngine', async () => {
  const arena = buildArenaMap();
  let stoneBricksCount = 0;
  let lanternCount = 0;
  for (const blk of arena.voxels.values()) {
    if (blk.kind === 'stone_bricks') stoneBricksCount++;
    if (blk.kind === 'lantern') lanternCount++;
  }
  assert.ok(stoneBricksCount >= 200);
  assert.ok(lanternCount >= 20);

  for (const team of Object.values(arena.teams)) {
    // Spawn & NPC positions must be clear air at feet and head height
    assert.equal(arena.voxels.has(voxelKey(team.spawnTile.x, BASE_Y, team.spawnTile.z)), false);
    assert.equal(arena.voxels.has(voxelKey(team.spawnTile.x, BASE_Y + 1, team.spawnTile.z)), false);
    assert.equal(arena.voxels.has(voxelKey(team.shopNpcTile.x, BASE_Y, team.shopNpcTile.z)), false);
    assert.equal(arena.voxels.has(voxelKey(team.upgradeNpcTile.x, BASE_Y, team.upgradeNpcTile.z)), false);
    // Keep roof must exist above spawn at y=10 (high enough for 1st and 3rd person cameras)
    assert.ok(arena.voxels.has(voxelKey(team.spawnTile.x, BASE_Y + 4, team.spawnTile.z)));
  }

  const { SoundEngine } = await import('./audio');
  const sfx = new SoundEngine();
  sfx.setMuted(false);
  sfx.setAmbientActive(true);
  sfx.playFootstep('stone_bricks', true);
  sfx.playJump();
  sfx.playLand(10);
  sfx.playHit(true, false);
  sfx.playHurt();
  sfx.playBowDraw();
  sfx.playBowRelease(0.9);
  sfx.playArrowHit();
  sfx.playVillagerTalk();
  sfx.playConsume('golden_apple');
  sfx.playThrow('fireball');
  sfx.playPearlTeleport();
  sfx.playTntFuse();
  sfx.playTrapTriggered();
  sfx.playTierUpgrade();
  sfx.destroy();
  assert.equal(sfx.muted, false);
});

test('health regeneration handles combat cooldown, out-of-combat passive regen, Regen II, and Heal Pool', async () => {
  const { stepActorRegeneration } = await import('./rules');
  const arena = buildArenaMap();
  const actor = createActorFromKit('p1', 'Red', 'red', true, BUILTIN_KITS[0], arena.teams.red.spawnTile);
  actor.invulnTimer = 0;

  // Taking damage resets outOfCombatTimer to 0
  applyDamageToActor(actor, 40);
  assert.equal(actor.hp, 60);
  assert.equal(actor.outOfCombatTimer, 0);

  // During 4s combat cooldown without Heal Pool or Regen II, no natural regen
  const duringCombat = stepActorRegeneration(actor, false, 1.0);
  assert.equal(duringCombat.healed, 0);
  assert.equal(actor.hp, 60);

  // After 4s out of combat, natural passive regen (+2 HP/s) kicks in
  stepActorRegeneration(actor, false, 3.0);
  const afterCooldown = stepActorRegeneration(actor, false, 2.0);
  assert.equal(afterCooldown.healed, 4);
  assert.equal(actor.hp, 64);

  // Golden Apple / Regen II heals faster (+4.5 HP/s) even if recently hit
  applyDamageToActor(actor, 10);
  assert.equal(actor.hp, 54);
  actor.regenTimer = 3.0;
  const regenTick = stepActorRegeneration(actor, false, 2.0);
  assert.equal(regenTick.regenActive, true);
  assert.equal(actor.hp, 63);

  // Clamps cleanly at maxHp even with Heal Pool active
  stepActorRegeneration(actor, true, 12.0);
  assert.equal(actor.hp, actor.maxHp);
});

test('avatar customization provides valid defaults, presets, sanitization, and cape lookup', async () => {
  const {
    AVATAR_ACCESSORIES,
    AVATAR_CAPES,
    AVATAR_HAIRSTYLES,
    AVATAR_OUTFITS,
    DEFAULT_AVATAR,
    getCapeHex,
    randomizeAvatarConfig,
    sanitizeAvatarConfig,
  } = await import('./avatar');

  assert.ok(AVATAR_HAIRSTYLES.length >= 5);
  assert.ok(AVATAR_ACCESSORIES.length >= 5);
  assert.ok(AVATAR_OUTFITS.length >= 4);
  assert.ok(AVATAR_CAPES.length >= 4);

  const sanitized = sanitizeAvatarConfig({
    skinTone: 'invalid-color',
    hairStyle: 'bogus' as unknown as typeof DEFAULT_AVATAR.hairStyle,
    accessory: 'crown',
    cape: 'royal',
  });
  assert.equal(sanitized.skinTone, DEFAULT_AVATAR.skinTone);
  assert.equal(sanitized.hairStyle, DEFAULT_AVATAR.hairStyle);
  assert.equal(sanitized.accessory, 'crown');
  assert.equal(sanitized.cape, 'royal');

  assert.equal(getCapeHex('none', '#ef4444'), null);
  assert.equal(getCapeHex('team', '#ef4444'), '#ef4444');
  assert.equal(getCapeHex('royal', '#ef4444'), '#eab308');

  const rand = randomizeAvatarConfig();
  assert.match(rand.skinTone, /^#[0-9a-fA-F]{6}$/);
  assert.match(rand.primaryColor, /^#[0-9a-fA-F]{6}$/);
});

test('voxel occlusion culling skips buried blocks while keeping glass-adjacent and exposed faces', async () => {
  const { isVoxelOccluded, parseVoxelKey } = await import('./map');
  const parsed = parseVoxelKey('12,5,34');
  assert.deepEqual(parsed, { x: 12, y: 5, z: 34 });

  const arena = buildArenaMap();
  let totalVoxels = 0;
  let visibleVoxels = 0;
  for (const [key, blk] of arena.voxels) {
    if (blk.bedTeam) continue;
    totalVoxels++;
    const p = parseVoxelKey(key);
    if (blk.kind === 'glass' || blk.kind === 'ladder' || !isVoxelOccluded(arena.voxels, p.x, p.y, p.z)) {
      visibleVoxels++;
    }
  }
  // Base islands have multi-layer stone/grass cores that must cull cleanly
  assert.ok(visibleVoxels < totalVoxels);
  assert.ok(visibleVoxels > 0);
});

test('multiplayer protocol helpers normalize room codes and sanitize names and chat', async () => {
  const {
    generateRoomCode,
    normalizeRoomCode,
    sanitizeChatText,
    sanitizePlayerName,
  } = await import('./netProtocol');

  const code = generateRoomCode();
  assert.equal(code.length, 5);
  assert.match(code, /^[A-Z2-9]{5}$/);

  assert.equal(normalizeRoomCode(' sky-42! '), 'SKY42');
  assert.equal(sanitizePlayerName('  <Alex>\n  '), 'Alex');
  assert.equal(sanitizePlayerName('   '), 'Player');
  assert.equal(sanitizeChatText('  gg\nwp  '), 'gg wp');
});

