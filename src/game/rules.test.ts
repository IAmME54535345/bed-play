import test from 'node:test';
import assert from 'node:assert/strict';
import { BUILTIN_KITS, STANDARD_KIT } from './kits';
import { BASE_Y, buildArenaMap, voxelKey } from './map';
import {
  applyActorJump,
  applyDamageToActor,
  checkVictoryCondition,
  computeBowDamage,
  computeMeleeDamage,
  computeMiningRate,
  createActorFromKit,
  destroyBed,
  findBlockPlacementTarget,
  getMatchProgression,
  handleActorDeath,
  hasSupportBelowActor,
  isPointOverWalkableGround,
  organizeHotbar,
  placeVoxelAt,
  syncOreHotbarSlots,
  swapHotbarSlots,
} from './rules';
import { purchaseShopItem, purchaseTeamTrap, purchaseTeamUpgrade, SHOP_ITEMS } from './shop';

test('arena map spawns 5 teams with 2-block beds and generators', () => {
  const arena = buildArenaMap();
  assert.equal(Object.keys(arena.teams).length, 5);
  for (const team of Object.values(arena.teams)) {
    assert.equal(team.bedAlive, true);
    assert.equal(team.eliminated, false);
    const foot = arena.voxels.get(voxelKey(team.bedFoot.x, team.bedFoot.y, team.bedFoot.z));
    const head = arena.voxels.get(voxelKey(team.bedHead.x, team.bedHead.y, team.bedHead.z));
    assert.equal(foot?.bedTeam, team.id);
    assert.equal(head?.bedTeam, team.id);
    assert.equal(
      isPointOverWalkableGround(
        arena.voxels,
        team.spawnTile.x + 0.5,
        team.spawnTile.z + 0.5,
        arena.mapWidth,
        arena.mapDepth,
      ),
      true,
    );
  }
  assert.ok(arena.generators.length >= 15);
});

test('all players spawn with equal Standard Bed Brawl gear and no combat kits', () => {
  const arena = buildArenaMap();
  assert.equal(BUILTIN_KITS.length, 1);
  assert.equal(STANDARD_KIT.id, 'standard');
  assert.equal(STANDARD_KIT.passive, 'none');
  assert.equal(STANDARD_KIT.active, 'none');

  const p1 = createActorFromKit('p1', 'RedHero', 'red', true, STANDARD_KIT, arena.teams.red.spawnTile);
  const p2 = createActorFromKit('p2', 'BlueHero', 'blue', false, STANDARD_KIT, arena.teams.blue.spawnTile);

  assert.equal(p1.maxHp, 100);
  assert.equal(p2.maxHp, 100);
  assert.equal(p1.swordTier, 'wood');
  assert.equal(p2.swordTier, 'wood');
  assert.equal(p1.armorTier, 'leather');
  assert.equal(p1.hotbar.find((s) => s?.kind === 'block_wool')?.count, 8);
  assert.equal(p2.hotbar.find((s) => s?.kind === 'block_wool')?.count, 8);
  assert.equal(p1.kitCooldown, 0);
  assert.equal(computeBowDamage(p1), computeBowDamage(p2));
});

test('Hypixel shop handles tiered tools, blocks, and sword upgrades with equal gear', () => {
  const arena = buildArenaMap();
  const actor = createActorFromKit('p1', 'Player', 'red', true, STANDARD_KIT, arena.teams.red.spawnTile);
  actor.wallet.iron = 60;
  actor.wallet.gold = 20;

  const woolItem = SHOP_ITEMS.find((i) => i.id === 'wool_16')!;
  const prevWool = actor.hotbar.find((s) => s?.kind === 'block_wool')!.count;
  assert.equal(purchaseShopItem(actor, woolItem).ok, true);
  assert.equal(actor.hotbar.find((s) => s?.kind === 'block_wool')!.count, prevWool + 16);

  // Pickaxe starts at none -> Wood Pickaxe (10 Iron) -> Stone Pickaxe (10 Iron)
  const pickUpgrade = SHOP_ITEMS.find((i) => i.id === 'pickaxe_upgrade')!;
  assert.equal(purchaseShopItem(actor, pickUpgrade).ok, true);
  assert.equal(actor.pickTier, 'wood');
  assert.equal(purchaseShopItem(actor, pickUpgrade).ok, true);
  assert.equal(actor.pickTier, 'stone');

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
  const redBase = arena.baseRects.find((b) => b.id === 'red')!;
  const bridgeX = redBase.x + redBase.w;
  const bridgeZ = redBase.z + Math.floor(redBase.d / 2);

  // Cover directly on top of bed (y = BASE_Y + 1) and adjacent to bed
  assert.equal(
    placeVoxelAt(arena.voxels, arena.teams, redBed.x, BASE_Y + 1, redBed.z, 'endstone', 'red', arena.mapWidth, arena.mapDepth),
    true,
  );
  assert.equal(
    placeVoxelAt(arena.voxels, arena.teams, redBed.x, BASE_Y + 2, redBed.z, 'wool', 'red', arena.mapWidth, arena.mapDepth),
    true,
  );

  // Bridge extending off Red island edge
  assert.equal(
    placeVoxelAt(arena.voxels, arena.teams, bridgeX, BASE_Y - 1, bridgeZ, 'wool', 'red', arena.mapWidth, arena.mapDepth),
    true,
  );
  // Mid-air unconnected voxel fails
  assert.equal(
    placeVoxelAt(arena.voxels, arena.teams, 2, 12, 2, 'wool', 'red', arena.mapWidth, arena.mapDepth),
    false,
  );

  // Sneak edge support detects solid block under actor
  assert.equal(hasSupportBelowActor(arena.voxels, bridgeX + 0.5, BASE_Y, bridgeZ + 0.5, 0.3), true);
  assert.equal(hasSupportBelowActor(arena.voxels, 2.5, BASE_Y, 2.5, 0.3), false);
});

test('bed destruction, Hypixel tool downgrades on death, final kills, and victory', () => {
  const arena = buildArenaMap();
  const p1 = createActorFromKit('p1', 'Red', 'red', true, STANDARD_KIT, arena.teams.red.spawnTile);
  const blue = createActorFromKit('b1', 'Blue', 'blue', false, STANDARD_KIT, arena.teams.blue.spawnTile);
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
  arena.teams.purple.eliminated = true;
  assert.equal(checkVictoryCondition(arena.teams, 'red'), 'victory');
});

test('critical hits, blocking, mining tools, and progression events work accurately', () => {
  const arena = buildArenaMap();
  const attacker = createActorFromKit('p1', 'Red', 'red', true, STANDARD_KIT, arena.teams.red.spawnTile);
  const defender = createActorFromKit('b1', 'Blue', 'blue', false, STANDARD_KIT, arena.teams.blue.spawnTile);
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

test('cosmetics require Coins or Gems to unlock, block unowned equips, and match outcomes award Coins & Gems', async () => {
  const {
    DEFAULT_UNLOCKED_COSMETICS,
    isCosmeticOwned,
    sanitizeAvatarWithOwnership,
    unlockCosmeticWithCoins,
    unlockCosmeticWithGems,
  } = await import('./avatar');
  const { computeMatchCoinReward } = await import('./kits');

  assert.equal(isCosmeticOwned('hairStyle', 'classic', DEFAULT_UNLOCKED_COSMETICS), true);
  assert.equal(isCosmeticOwned('hairStyle', 'swept', DEFAULT_UNLOCKED_COSMETICS), false);
  assert.equal(isCosmeticOwned('accessory', 'crown', DEFAULT_UNLOCKED_COSMETICS), false);

  // Not enough coins for Gold Crown (250) when starting at 100
  const failCrown = unlockCosmeticWithCoins('accessory:crown', 100, DEFAULT_UNLOCKED_COSMETICS);
  assert.equal(failCrown.ok, false);
  assert.equal(failCrown.coins, 100);

  // Enough coins for Side Swept (80)
  const buySwept = unlockCosmeticWithCoins('hairStyle:swept', 100, DEFAULT_UNLOCKED_COSMETICS);
  assert.equal(buySwept.ok, true);
  assert.equal(buySwept.coins, 20);
  assert.equal(isCosmeticOwned('hairStyle', 'swept', buySwept.unlockedIds), true);

  // Gems can unlock Ninja Band (14g)
  const buyBand = unlockCosmeticWithGems('accessory:headband', 25, buySwept.unlockedIds);
  assert.equal(buyBand.ok, true);
  assert.equal(buyBand.gems, 11);
  assert.equal(isCosmeticOwned('accessory', 'headband', buyBand.unlockedIds), true);

  // Unowned cosmetics are stripped on save/sanitize while owned cosmetics persist
  const safeAvatar = sanitizeAvatarWithOwnership(
    { hairStyle: 'swept', accessory: 'crown', outfit: 'cyber', cape: 'void' },
    buyBand.unlockedIds,
  );
  assert.equal(safeAvatar.hairStyle, 'swept');
  assert.equal(safeAvatar.accessory, 'none');
  assert.equal(safeAvatar.outfit, 'tunic');
  assert.equal(safeAvatar.cape, 'none');

  // Match reward calculation
  const reward = computeMatchCoinReward({ kills: 3, finalKills: 2, bedsBroken: 2 }, 'victory');
  assert.equal(reward.total, 45 + 50 + 100 + 25 + 100);
  assert.ok(reward.gemsEarned > 0);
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

test('Minecraft skin validation, slim arm detection, UV layouts, and sanitization work', async () => {
  const { sanitizeAvatarConfig } = await import('./avatar');
  const {
    detectSlimArmsFromRgba,
    getMinecraftSkinUvLayout,
    isValidMinecraftSkinDimensions,
    sanitizeMinecraftSkinData,
  } = await import('./mcSkin');

  assert.equal(isValidMinecraftSkinDimensions(64, 64), true);
  assert.equal(isValidMinecraftSkinDimensions(64, 32), true);
  assert.equal(isValidMinecraftSkinDimensions(128, 128), true);
  assert.equal(isValidMinecraftSkinDimensions(128, 64), true);
  assert.equal(isValidMinecraftSkinDimensions(32, 32), false);
  assert.equal(isValidMinecraftSkinDimensions(100, 100), false);
  assert.equal(isValidMinecraftSkinDimensions(64, 48), false);

  // Detect classic vs slim 64x64 skins via arm strip alpha
  const classicRgba = new Uint8Array(64 * 64 * 4);
  classicRgba.fill(255);
  assert.equal(detectSlimArmsFromRgba(classicRgba, 64, 64), 'classic');

  const slimRgba = new Uint8Array(classicRgba);
  for (const [px, py] of [
    [54, 20],
    [55, 20],
    [54, 25],
    [55, 31],
  ]) {
    slimRgba[(py * 64 + px) * 4 + 3] = 0;
  }
  assert.equal(detectSlimArmsFromRgba(slimRgba, 64, 64), 'slim');

  // UV layouts respect classic (4px) vs slim (3px) arm widths & hat overlay coordinates
  const classicLayout = getMinecraftSkinUvLayout('classic');
  const slimLayout = getMinecraftSkinUvLayout('slim');
  assert.equal(classicLayout.head[5].sx, 8);
  assert.equal(classicLayout.head[5].ox, 40);
  assert.equal(classicLayout.rightArmUpper[5].sw, 4);
  assert.equal(slimLayout.rightArmUpper[5].sw, 3);

  // Valid PNG data URL preserved; unsafe/non-PNG rejected
  const samplePng = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
  const validSkin = sanitizeMinecraftSkinData({
    name: 'KnightSkin',
    dataUrl: samplePng,
    model: 'slim',
  });
  assert.ok(validSkin);
  assert.equal(validSkin.name, 'KnightSkin');
  assert.equal(validSkin.model, 'slim');

  assert.equal(
    sanitizeMinecraftSkinData({ name: 'bad', dataUrl: 'data:image/svg+xml;base64,PHN2Zz4=', model: 'classic' }),
    null,
  );
  assert.equal(
    sanitizeMinecraftSkinData({ name: 'huge', dataUrl: `data:image/png;base64,${'A'.repeat(60000)}`, model: 'classic' }),
    null,
  );

  const withSkin = sanitizeAvatarConfig({ minecraftSkin: validSkin });
  assert.equal(withSkin.minecraftSkin?.name, 'KnightSkin');
  assert.equal(withSkin.minecraftSkin?.model, 'slim');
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

test('bots keep Steve and Alex skins while getting unique random names without Steve or Alex', async () => {
  const {
    BOT_RANDOM_NAMES,
    getMinecraftBotName,
    getMinecraftBotSkin,
    pickRandomBotName,
  } = await import('./avatar');

  assert.equal(getMinecraftBotSkin('bot_red', 'red'), 'steve');
  assert.equal(getMinecraftBotSkin('bot_blue', 'blue'), 'alex');
  assert.equal(getMinecraftBotSkin('bot_green', 'green'), 'steve');
  assert.equal(getMinecraftBotSkin('bot_yellow', 'yellow'), 'alex');
  assert.equal(getMinecraftBotSkin('bot_purple', 'purple'), 'steve');

  assert.equal(getMinecraftBotSkin('player', 'red'), null);
  assert.equal(getMinecraftBotSkin('golem_1', 'red'), null);

  // Indexed multi-player bots alternate Steve and Alex skins
  assert.equal(getMinecraftBotSkin('bot_red_1', 'red'), 'alex');
  assert.equal(getMinecraftBotSkin('bot_red_2', 'red'), 'steve');
  assert.equal(getMinecraftBotSkin('bot_blue_1', 'blue'), 'steve');
  assert.equal(getMinecraftBotSkin('bot_blue_2', 'blue'), 'alex');

  // Bot name pool and generator never name bots Steve or Alex and pick unique names
  for (const name of BOT_RANDOM_NAMES) {
    assert.equal(/steve|alex/i.test(name), false, `Unexpected Steve/Alex in ${name}`);
  }
  const used = new Set<string>();
  for (let i = 0; i < 19; i++) {
    const picked = pickRandomBotName(used);
    assert.equal(/steve|alex/i.test(picked), false);
  }
  assert.equal(used.size, 19);
  assert.equal(/steve|alex/i.test(getMinecraftBotName('red')), false);
});

test('non-final death resets blocks, bought swords, bows, and consumables while keeping permanent armor', () => {
  const arena = buildArenaMap('solo');
  const killer = createActorFromKit('k', 'Killer', 'blue', false, STANDARD_KIT, arena.teams.blue.spawnTile);
  const victim = createActorFromKit('v', 'Builder', 'red', true, STANDARD_KIT, arena.teams.red.spawnTile);

  victim.wallet = { iron: 24, gold: 12, diamond: 3, emerald: 1 };
  victim.armorTier = 'iron';
  victim.swordTier = 'diamond';
  victim.pickTier = 'diamond';
  victim.axeTier = 'iron';
  victim.hasShears = true;
  victim.bowPower = 1;
  victim.invulnTimer = 0;
  victim.hotbar = [
    { kind: 'sword', label: 'Diamond Sword', count: 1, tier: 'diamond' },
    { kind: 'block_wool', label: 'Wool', count: 48 },
    { kind: 'block_endstone', label: 'Endstone', count: 12 },
    { kind: 'void_bow', label: 'Bow', count: 1 },
    { kind: 'arrow', label: 'Arrow', count: 16 },
    { kind: 'golden_apple', label: 'Golden Apple', count: 2 },
    { kind: 'fireball', label: 'Fireball', count: 2 },
    { kind: 'pickaxe', label: 'Diamond Pickaxe', count: 1, tier: 'diamond' },
    { kind: 'shears', label: 'Shears', count: 1 },
  ];

  const res = handleActorDeath(victim, arena.teams, killer, [killer, victim]);
  assert.equal(res.finalKill, false);
  assert.equal(victim.armorTier, 'iron'); // Permanent armor stays!
  assert.equal(victim.hasShears, true); // Permanent shears stay!
  assert.equal(victim.swordTier, 'wood'); // Bought sword lost, reset to wood!
  assert.equal(victim.bowPower, 0);
  assert.equal(victim.pickTier, 'iron'); // Tool downgrades 1 tier
  assert.equal(victim.axeTier, 'stone');
  assert.equal(victim.wallet.iron, 0);
  assert.equal(killer.wallet.gold, 12);

  // Blocks, bows, arrows, and consumables are stripped from hotbar
  assert.equal(victim.hotbar.some((s) => s?.kind.startsWith('block_')), false);
  assert.equal(victim.hotbar.some((s) => s?.kind === 'void_bow' || s?.kind === 'arrow'), false);
  assert.equal(victim.hotbar.some((s) => s?.kind === 'golden_apple' || s?.kind === 'fireball'), false);
  assert.equal(victim.hotbar[0]?.kind, 'sword');
  assert.equal(victim.hotbar[0]?.tier, 'wood');
});

test('1v1v1v1v1, 2v2v2v2v2, 3v3v3v3v3, and 4v4v4v4v4 modes scale 5-team pentagon maps with non-overlapping bases', () => {
  const m1 = buildArenaMap('solo');
  const m2 = buildArenaMap('2v2');
  const m3 = buildArenaMap('3v3');
  const m4 = buildArenaMap('4v4');

  assert.equal(m1.mapWidth, 55);
  assert.equal(m1.baseSize, 11);
  assert.deepEqual(m1.activeTeams, ['red', 'blue', 'green', 'yellow', 'purple']);

  assert.equal(m2.mapWidth, 63);
  assert.equal(m2.baseSize, 13);
  assert.equal(m2.midSize, 11);
  assert.equal(m2.playersPerTeam, 2);
  assert.deepEqual(m2.activeTeams, ['red', 'blue', 'green', 'yellow', 'purple']);

  assert.equal(m3.mapWidth, 71);
  assert.equal(m3.baseSize, 15);
  assert.equal(m3.midSize, 13);
  assert.equal(m3.playersPerTeam, 3);

  assert.equal(m4.mapWidth, 79);
  assert.equal(m4.baseSize, 17);
  assert.equal(m4.midSize, 15);
  assert.equal(m4.playersPerTeam, 4);

  // Verify no base islands overlap each other or Mid on any 5-team mode
  for (const arena of [m1, m2, m3, m4]) {
    assert.equal(arena.baseRects.length, 5);
    assert.equal(arena.diamondCenters.length, 5);
    for (let i = 0; i < arena.baseRects.length; i++) {
      const a = arena.baseRects[i];
      // Must not overlap Mid
      const overlapMid =
        a.x < arena.midRect.x + arena.midRect.w &&
        a.x + a.w > arena.midRect.x &&
        a.z < arena.midRect.z + arena.midRect.d &&
        a.z + a.d > arena.midRect.z;
      assert.equal(overlapMid, false, `${arena.mode} ${a.id} overlaps Mid`);
      for (let j = i + 1; j < arena.baseRects.length; j++) {
        const b = arena.baseRects[j];
        const overlapBase = a.x < b.x + b.w && a.x + a.w > b.x && a.z < b.z + b.d && a.z + a.d > b.z;
        assert.equal(overlapBase, false, `${arena.mode} ${a.id} overlaps ${b.id}`);
      }
      const sp = arena.teams[a.id].spawnTile;
      assert.equal(
        isPointOverWalkableGround(arena.voxels, sp.x + 0.5, sp.z + 0.5, arena.mapWidth, arena.mapDepth),
        true,
        `${arena.mode} ${a.id} spawn should be walkable`,
      );
    }
  }

  // Multi-teammate elimination check across 5 teams
  const red1 = createActorFromKit('r1', 'Red 1', 'red', true, STANDARD_KIT, m2.teams.red.spawnTile, m2.centerX, m2.centerZ);
  const red2 = createActorFromKit('r2', 'Red 2', 'red', false, STANDARD_KIT, m2.teams.red.spawnTile, m2.centerX, m2.centerZ);
  const blue1 = createActorFromKit('b1', 'Blue 1', 'blue', false, STANDARD_KIT, m2.teams.blue.spawnTile, m2.centerX, m2.centerZ);
  const all = [red1, red2, blue1];

  destroyBed(m2.teams, m2.voxels, 'red');
  const kill1 = handleActorDeath(red1, m2.teams, blue1, all);
  assert.equal(kill1.finalKill, true);
  assert.equal(m2.teams.red.eliminated, false); // red2 is still alive!
  assert.equal(checkVictoryCondition(m2.teams, 'blue'), null);

  const kill2 = handleActorDeath(red2, m2.teams, blue1, all);
  assert.equal(kill2.finalKill, true);
  assert.equal(m2.teams.red.eliminated, true); // Now entire Red squad eliminated!
  m2.teams.green.eliminated = true;
  m2.teams.yellow.eliminated = true;
  m2.teams.purple.eliminated = true;
  assert.equal(checkVictoryCondition(m2.teams, 'blue'), 'victory');
});

test('team spawn offsets fan teammates beside and behind slot 0 on walkable Keep floor', async () => {
  const { getTeamSpawnOffset } = await import('./rules');
  const m4 = buildArenaMap('4v4');
  for (const teamId of m4.activeTeams) {
    const sp = m4.teams[teamId].spawnTile;
    const toMidX = m4.centerX - (sp.x + 0.5);
    const toMidZ = m4.centerZ - (sp.z + 0.5);
    const len = Math.hypot(toMidX, toMidZ);
    const fx = toMidX / len;
    const fz = toMidZ / len;

    const coords: Array<{ x: number; z: number }> = [];
    for (let slot = 0; slot < 4; slot++) {
      const off = getTeamSpawnOffset(slot, sp, m4.centerX, m4.centerZ);
      if (slot > 0) {
        const forwardDot = off.dx * fx + off.dz * fz;
        assert.ok(forwardDot <= -0.7, `expected slot ${slot} behind slot 0, got dot=${forwardDot}`);
      }
      const wx = sp.x + 0.5 + off.dx;
      const wz = sp.z + 0.5 + off.dz;
      assert.equal(
        isPointOverWalkableGround(m4.voxels, wx, wz, m4.mapWidth, m4.mapDepth),
        true,
        `expected slot ${slot} on ${teamId} to be over walkable ground`,
      );
      for (const prev of coords) {
        assert.ok(Math.hypot(wx - prev.x, wz - prev.z) >= 0.9, 'teammates should not overlap');
      }
      coords.push({ x: wx, z: wz });
    }
  }
});

test('1v1 Duel mode builds Red vs Blue 1-player-per-team arena with Green, Yellow, and Purple eliminated', () => {
  const m1 = buildArenaMap('1v1');
  assert.equal(m1.mode, '1v1');
  assert.equal(m1.playersPerTeam, 1);
  assert.deepEqual(m1.activeTeams, ['red', 'blue']);
  assert.equal(m1.teams.red.bedAlive, true);
  assert.equal(m1.teams.blue.bedAlive, true);
  assert.equal(m1.teams.red.eliminated, false);
  assert.equal(m1.teams.blue.eliminated, false);
  assert.equal(m1.teams.green.eliminated, true);
  assert.equal(m1.teams.yellow.eliminated, true);
  assert.equal(m1.teams.purple.eliminated, true);
});

test('collected ores sync into hotbar, evict cleanly when full, transfer on kills, and swap slots', () => {
  const arena = buildArenaMap('solo');
  const killer = createActorFromKit('k', 'Killer', 'blue', false, BUILTIN_KITS[0], arena.teams.blue.spawnTile);
  const victim = createActorFromKit('v', 'Victim', 'red', true, BUILTIN_KITS[0], arena.teams.red.spawnTile);
  victim.invulnTimer = 0;

  // Pick up all 4 ore types -> synced into rightmost open hotbar slots
  victim.wallet = { iron: 14, gold: 6, diamond: 3, emerald: 2 };
  syncOreHotbarSlots(victim);
  assert.equal(victim.hotbar.find((s) => s?.kind === 'ore_iron')?.count, 14);
  assert.equal(victim.hotbar.find((s) => s?.kind === 'ore_gold')?.count, 6);
  assert.equal(victim.hotbar.find((s) => s?.kind === 'ore_diamond')?.count, 3);
  assert.equal(victim.hotbar.find((s) => s?.kind === 'ore_emerald')?.count, 2);

  // Fill remaining open slots so all 9 slots are occupied (with ores included)
  for (let i = 0; i < 9; i++) {
    if (!victim.hotbar[i]) {
      victim.hotbar[i] = { kind: 'golden_apple', label: 'Golden Apple', count: 1 };
    }
  }
  assert.equal(victim.hotbar.every((s) => s !== null), true);

  // Buying wool evicts lowest-priority ore (ore_iron) while keeping wallet iron for future purchases
  const woolItem = SHOP_ITEMS.find((i) => i.id === 'wool_16')!;
  assert.equal(purchaseShopItem(victim, woolItem).ok, true);
  assert.equal(victim.wallet.iron, 10);
  assert.ok(victim.hotbar.some((s) => s?.kind === 'block_wool'));

  // Swapping slots works & rejects out-of-bounds
  assert.equal(swapHotbarSlots(victim, 0, 8), true);
  assert.equal(swapHotbarSlots(victim, -1, 2), false);

  // Killing victim clears victim ore slots and syncs stolen ores into killer hotbar
  handleActorDeath(victim, arena.teams, killer, [killer, victim]);
  assert.equal(victim.hotbar.some((s) => s?.kind.startsWith('ore_')), false);
  assert.equal(killer.hotbar.find((s) => s?.kind === 'ore_iron')?.count, 10);
  assert.equal(killer.hotbar.find((s) => s?.kind === 'ore_gold')?.count, 6);
  assert.equal(killer.hotbar.find((s) => s?.kind === 'ore_diamond')?.count, 3);
  assert.equal(killer.hotbar.find((s) => s?.kind === 'ore_emerald')?.count, 2);
});

test('3D ore voxel sprites and arena ore blocks build cleanly', async () => {
  const {
    buildOrePalette,
    buildVoxelSpriteGeometry,
    classifyHeldItem,
    computeViewModelPose,
    SPRITE_DIAMOND,
    SPRITE_EMERALD,
    SPRITE_INGOT,
  } = await import('./items3d');

  assert.equal(classifyHeldItem('ore_iron'), 'ore_ingot');
  assert.equal(classifyHeldItem('ore_gold'), 'ore_ingot');
  assert.equal(classifyHeldItem('ore_diamond'), 'ore_gem');
  assert.equal(classifyHeldItem('ore_emerald'), 'ore_gem');

  const ironGeo = buildVoxelSpriteGeometry(SPRITE_INGOT, buildOrePalette('iron'), 0.025, 0.044, 8, 8);
  const diaGeo = buildVoxelSpriteGeometry(SPRITE_DIAMOND, buildOrePalette('diamond'), 0.026, 0.046, 8, 8);
  const emGeo = buildVoxelSpriteGeometry(SPRITE_EMERALD, buildOrePalette('emerald'), 0.026, 0.046, 8, 8);
  assert.ok(ironGeo.getAttribute('position').count > 24);
  assert.ok(diaGeo.getAttribute('position').count > 24);
  assert.ok(emGeo.getAttribute('position').count > 24);
  ironGeo.dispose();
  diaGeo.dispose();
  emGeo.dispose();

  const orePose = computeViewModelPose({
    category: 'ore_gem',
    timeSec: 1.5,
    walkPhase: 0,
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
  });
  assert.ok(Math.abs(orePose.itemExtraRotY) > 0);

  const arena = buildArenaMap('solo');
  const counts: Record<string, number> = {};
  for (const blk of arena.voxels.values()) {
    counts[blk.kind] = (counts[blk.kind] ?? 0) + 1;
  }
  assert.ok((counts.iron_ore ?? 0) >= 5);
  assert.ok((counts.gold_ore ?? 0) >= 5);
  assert.ok((counts.forge_block ?? 0) >= 10);
  assert.ok((counts.diamond_ore ?? 0) >= 40);
  assert.ok((counts.emerald_ore ?? 0) >= 4);
});

test('settings sanitization, keybind collision swapping, reserved key guard, and key labels work', async () => {
  const {
    DEFAULT_KEYBINDS,
    DEFAULT_SETTINGS,
    KEYBIND_ACTIONS,
    formatKeyCode,
    rebindAction,
    sanitizeSettings,
  } = await import('./settings');

  assert.equal(DEFAULT_SETTINGS.keybinds.inventory, 'KeyT');
  assert.equal(DEFAULT_SETTINGS.brightness, 1.0);
  assert.equal(formatKeyCode('KeyT'), 'T');
  assert.equal(formatKeyCode('ControlLeft'), 'L-Ctrl');
  assert.equal(formatKeyCode('ShiftLeft'), 'L-Shift');
  assert.equal('shop' in DEFAULT_KEYBINDS, false);
  assert.equal('upgrades' in DEFAULT_KEYBINDS, false);
  assert.equal(
    KEYBIND_ACTIONS.some((a) => (a.id as string) === 'shop' || (a.id as string) === 'upgrades'),
    false,
  );

  // Out-of-range sliders & invalid/reserved keys sanitize cleanly
  const clean = sanitizeSettings({
    masterVolume: 4,
    mouseSensitivity: 0.01,
    muted: true,
    invertY: true,
    brightness: 3.5,
    keybinds: {
      inventory: 'Digit1', // reserved -> reverts
      altUse: 'KeyN',
      camera: 'KeyN', // duplicate -> second reverts to default F5
    },
  });
  assert.equal(clean.masterVolume, 1);
  assert.equal(clean.mouseSensitivity, 0.2);
  assert.equal(clean.muted, true);
  assert.equal(clean.invertY, true);
  assert.equal(clean.brightness, 1.6);
  assert.equal(sanitizeSettings({ brightness: 0.1 }).brightness, 0.5);
  assert.equal(sanitizeSettings({ brightness: 1.25 }).brightness, 1.25);
  assert.equal(clean.keybinds.inventory, 'KeyT');
  assert.equal(clean.keybinds.altUse, 'KeyN');
  assert.equal(clean.keybinds.camera, 'F5');

  // Rebinding to a key used by another action swaps them cleanly
  const swapped = rebindAction(DEFAULT_SETTINGS, 'inventory', 'KeyF');
  assert.equal(swapped.keybinds.inventory, 'KeyF');
  assert.equal(swapped.keybinds.altUse, 'KeyT');

  // Reserved keys (Escape, Digit1..9) cannot be bound
  const blocked = rebindAction(DEFAULT_SETTINGS, 'inventory', 'Escape');
  assert.equal(blocked.keybinds.inventory, 'KeyT');
  const blockedDigit = rebindAction(DEFAULT_SETTINGS, 'altUse', 'Digit4');
  assert.equal(blockedDigit.keybinds.altUse, 'KeyF');
});

test('isActorAtAnyBase restricts shop and upgrades to active base islands while alive', async () => {
  const { isActorAtAnyBase } = await import('./rules');
  const arena = buildArenaMap('solo');
  const player = createActorFromKit(
    'p1',
    'Player',
    'red',
    true,
    BUILTIN_KITS[0],
    arena.teams.red.spawnTile,
  );

  // At own spawn on Red base
  assert.equal(isActorAtAnyBase(player, arena.baseRects, arena.teams), true);

  // At a rival base (Blue spawn)
  const blueRect = arena.baseRects.find((r) => r.id === 'blue')!;
  player.x = blueRect.x + blueRect.w * 0.5;
  player.z = blueRect.z + blueRect.d * 0.5;
  assert.equal(isActorAtAnyBase(player, arena.baseRects, arena.teams), true);

  // Out at Mid island -> not at any base
  player.x = arena.centerX;
  player.z = arena.centerZ;
  assert.equal(isActorAtAnyBase(player, arena.baseRects, arena.teams), false);

  // Dead even on a base -> cannot use shop
  player.x = blueRect.x + 2;
  player.z = blueRect.z + 2;
  player.alive = false;
  assert.equal(isActorAtAnyBase(player, arena.baseRects, arena.teams), false);
});

test('organizeHotbar sorts combat, blocks, tools, and right-aligned ores while tracking selected item', () => {
  const arena = buildArenaMap('solo');
  const actor = createActorFromKit('p1', 'Player', 'red', true, BUILTIN_KITS[0], arena.teams.red.spawnTile);
  actor.hotbar = [
    { kind: 'ore_iron', label: 'Iron Ingot', count: 12 },
    { kind: 'golden_apple', label: 'Golden Apple', count: 2 },
    { kind: 'pickaxe', label: 'Iron Pickaxe', count: 1, tier: 'iron' },
    { kind: 'block_wool', label: 'Wool', count: 32 },
    { kind: 'sword', label: 'Iron Sword', count: 1, tier: 'iron' },
    null,
    { kind: 'ore_emerald', label: 'Emerald', count: 3 },
    null,
    null,
  ];
  actor.selectedSlot = 3; // Holding Wool before sort

  organizeHotbar(actor);

  assert.equal(actor.hotbar[0]?.kind, 'sword');
  assert.equal(actor.hotbar[1]?.kind, 'block_wool');
  assert.equal(actor.hotbar[2]?.kind, 'pickaxe');
  assert.equal(actor.hotbar[3]?.kind, 'golden_apple');
  assert.equal(actor.hotbar[7]?.kind, 'ore_iron');
  assert.equal(actor.hotbar[8]?.kind, 'ore_emerald');
  assert.equal(actor.selectedSlot, 1); // Still holding Wool after auto-sort!
});

test('spam right-click placement supports direct hit, jump-pillar lift, and ledge bridge assist', () => {
  const arena = buildArenaMap('solo');
  const redBase = arena.baseRects.find((b) => b.id === 'red')!;
  const edgeX = redBase.x + redBase.w - 1;
  const edgeZ = redBase.z + Math.floor(redBase.d / 2);

  // 1. Standard raycast face placement
  const normal = findBlockPlacementTarget(
    arena.voxels,
    arena.teams,
    { x: edgeX - 1.5, y: BASE_Y, z: edgeZ + 0.5, vy: 0, height: 1.8 },
    { dx: 1, dy: -0.2, dz: 0 },
    { vx: edgeX, vy: BASE_Y - 1, vz: edgeZ, nx: 1, ny: 0, nz: 0 },
    arena.mapWidth,
    arena.mapDepth,
  );
  assert.deepEqual(normal, { x: edgeX + 1, y: BASE_Y - 1, z: edgeZ });

  // 2. Jump-pillar assist: jumping over top face lifts player safely onto placed block
  const pillar = findBlockPlacementTarget(
    arena.voxels,
    arena.teams,
    { x: edgeX + 0.5, y: BASE_Y + 0.72, z: edgeZ + 0.5, vy: 3.5, height: 1.8 },
    { dx: 0, dy: -0.98, dz: 0.1 },
    { vx: edgeX, vy: BASE_Y - 1, vz: edgeZ, nx: 0, ny: 1, nz: 0 },
    arena.mapWidth,
    arena.mapDepth,
  );
  assert.ok(pillar);
  assert.equal(pillar.x, edgeX);
  assert.equal(pillar.y, BASE_Y);
  assert.equal(pillar.z, edgeZ);
  assert.ok((pillar.liftPlayerY ?? 0) >= BASE_Y + 1);

  // 3. Bridge-edge assist when spamming right-click without rayHit over open void edge
  const bridgeAssist = findBlockPlacementTarget(
    arena.voxels,
    arena.teams,
    { x: edgeX + 0.65, y: BASE_Y, z: edgeZ + 0.5, vy: 0, height: 1.8 },
    { dx: 0.92, dy: -0.35, dz: 0 },
    null,
    arena.mapWidth,
    arena.mapDepth,
  );
  assert.ok(bridgeAssist);
  assert.equal(bridgeAssist.x, edgeX + 1);
  assert.equal(bridgeAssist.y, BASE_Y - 1);
  assert.equal(bridgeAssist.z, edgeZ);
});

test('Fortnite-style rank system maps Bronze I through Unreal, tracks promotion/loss, and sanitizes profiles', async () => {
  const {
    applyMatchToRankProfile,
    computeMatchRankDelta,
    DEFAULT_RANK_PROFILE,
    getRankFromPoints,
    RANK_TIERS,
    sanitizeRankProfile,
  } = await import('./rank');

  assert.equal(RANK_TIERS.length, 18);
  assert.equal(RANK_TIERS[0].name, 'Bronze I');
  assert.equal(RANK_TIERS[15].name, 'Elite');
  assert.equal(RANK_TIERS[16].name, 'Champion');
  assert.equal(RANK_TIERS[17].name, 'Unreal');

  const bronze1 = getRankFromPoints(42);
  assert.equal(bronze1.tier.name, 'Bronze I');
  assert.equal(bronze1.percentInTier, 42);
  assert.equal(bronze1.pointsToNext, 58);
  assert.equal(bronze1.nextTier?.name, 'Bronze II');

  const elite = getRankFromPoints(1535);
  assert.equal(elite.tier.name, 'Elite');
  assert.equal(elite.percentInTier, 35);

  const unreal = getRankFromPoints(1750);
  assert.equal(unreal.tier.name, 'Unreal');
  assert.equal(unreal.isMaxTier, true);
  assert.ok(unreal.unrealStanding && unreal.unrealStanding < 5000);

  // Victory + kills + bed break promotes Bronze I -> Bronze II
  const winRes = computeMatchRankDelta(40, { kills: 3, finalKills: 2, bedsBroken: 2 }, 'victory');
  assert.ok(winRes.delta >= 80);
  assert.equal(winRes.oldRank.tier.name, 'Bronze I');
  assert.equal(winRes.newRank.tier.name, 'Bronze II');
  assert.equal(winRes.promoted, true);
  assert.equal(winRes.demoted, false);

  // Bronze has defeat placement protection (never drops points with 0 kills)
  const bronzeLoss = computeMatchRankDelta(25, { kills: 0, finalKills: 0, bedsBroken: 0 }, 'defeat');
  assert.equal(bronzeLoss.delta, 0);
  assert.equal(bronzeLoss.newPoints, 25);

  // Platinum defeat with 0 kills/beds loses placement RP and can demote cleanly
  const platDemote = computeMatchRankDelta(905, { kills: 0, finalKills: 0, bedsBroken: 0 }, 'defeat');
  assert.equal(platDemote.delta, -12);
  assert.equal(platDemote.newRank.tier.name, 'Gold III');
  assert.equal(platDemote.demoted, true);

  // Applying match updates wins, kills, beds, and peakPoints
  const applied = applyMatchToRankProfile(
    DEFAULT_RANK_PROFILE,
    { kills: 4, finalKills: 1, bedsBroken: 1 },
    'victory',
  );
  assert.equal(applied.profile.matchesPlayed, 1);
  assert.equal(applied.profile.wins, 1);
  assert.equal(applied.profile.totalKills, 4);
  assert.equal(applied.profile.totalBedsBroken, 1);
  assert.equal(applied.profile.peakPoints, applied.profile.points);

  const clean = sanitizeRankProfile({ points: 320, peakPoints: 100, wins: -2, matchesPlayed: 5 });
  assert.equal(clean.points, 320);
  assert.equal(clean.peakPoints, 320);
  assert.equal(clean.wins, 0);
  assert.equal(clean.matchesPlayed, 5);
});

test('hold-to-spam-jump triggers on ground, ignores mid-air holds, and auto-jumps on every landing', () => {
  const actor = {
    alive: true,
    grounded: true,
    vy: 0,
    jumpBoostTimer: 0,
    scaleX: 1,
    scaleY: 1,
  };

  // Initial jump while holding jump key
  const first = applyActorJump(actor, { holdingJump: true, inLadder: false });
  assert.deepEqual(first, { jumped: true, mode: 'ground' });
  assert.equal(actor.vy, 9.2);
  assert.equal(actor.grounded, false);
  assert.equal(actor.scaleX, 0.85);
  assert.equal(actor.scaleY, 1.18);

  // Still airborne while holding jump key -> no mid-air double jump
  const midAir = applyActorJump(actor, { holdingJump: true, inLadder: false });
  assert.deepEqual(midAir, { jumped: false, mode: 'none' });
  assert.equal(actor.vy, 9.2);

  // Simulate landing and keeping jump key held -> immediate spam jump #2
  actor.grounded = true;
  actor.vy = 0;
  const second = applyActorJump(actor, { holdingJump: true, inLadder: false });
  assert.deepEqual(second, { jumped: true, mode: 'ground' });
  assert.equal(actor.vy, 9.2);
  assert.equal(actor.grounded, false);

  // Releasing jump key after landing stops jumping
  actor.grounded = true;
  actor.vy = 0;
  const released = applyActorJump(actor, { holdingJump: false, inLadder: false });
  assert.deepEqual(released, { jumped: false, mode: 'none' });
  assert.equal(actor.vy, 0);
  assert.equal(actor.grounded, true);

  // Jump Boost V launches higher, ladder climb lifts cleanly, dead actors cannot jump
  actor.jumpBoostTimer = 10;
  const boosted = applyActorJump(actor, { holdingJump: true, inLadder: false });
  assert.deepEqual(boosted, { jumped: true, mode: 'ground' });
  assert.equal(actor.vy, 13.0);

  actor.vy = 0;
  const ladder = applyActorJump(actor, { holdingJump: true, inLadder: true });
  assert.deepEqual(ladder, { jumped: true, mode: 'ladder' });
  assert.equal(actor.vy, 4.5);

  actor.alive = false;
  actor.grounded = true;
  assert.deepEqual(applyActorJump(actor, { holdingJump: true, inLadder: false }), {
    jumped: false,
    mode: 'none',
  });
});

test('PlayStation & Xbox controller brand detection, deadzone, aiming, gameplay actions, spatial UI nav, and settings work', async () => {
  const {
    applyRadialDeadzone,
    computeLookDelta,
    detectControllerBrand,
    GAMEPAD_BUTTON,
    getControllerButtonLabels,
    mapGamepadToGameplayState,
    pickSpatialFocusCandidate,
    snapshotButtonStates,
  } = await import('./gamepad');
  const { DEFAULT_SETTINGS, sanitizeSettings } = await import('./settings');

  // Brand detection (Auto + Manual preference)
  assert.equal(
    detectControllerBrand('DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)'),
    'playstation',
  );
  assert.equal(detectControllerBrand('Sony DualShock 4'), 'playstation');
  assert.equal(detectControllerBrand('Xbox Wireless Controller (Vendor: 045e Product: 0b13)'), 'xbox');
  assert.equal(detectControllerBrand('Xbox Wireless Controller', 'playstation'), 'playstation');
  assert.equal(detectControllerBrand('DualSense', 'xbox'), 'xbox');

  const psLabels = getControllerButtonLabels('playstation');
  const xbLabels = getControllerButtonLabels('xbox');
  assert.equal(psLabels.confirm, '✕');
  assert.equal(psLabels.back, '○');
  assert.equal(psLabels.rt, 'R2');
  assert.equal(xbLabels.confirm, 'A');
  assert.equal(xbLabels.back, 'B');
  assert.equal(xbLabels.rt, 'RT');

  // Radial deadzone filtering & smooth rescaling
  assert.deepEqual(applyRadialDeadzone(0.08, -0.09, 0.15), { x: 0, y: 0, magnitude: 0 });
  const outer = applyRadialDeadzone(1, 0, 0.15);
  assert.ok(Math.abs(outer.x - 1) < 1e-6);
  assert.ok(Math.abs(outer.magnitude - 1) < 1e-6);

  // Right-stick look signs & invertY
  const lookRightUp = computeLookDelta(0.8, -0.6, 0.15, 1.0, false, 0.05);
  assert.ok(lookRightUp.dyaw < 0); // Looking right decreases yaw
  assert.ok(lookRightUp.dpitch > 0); // Pushing stick up looks up when invertY is false
  const lookInverted = computeLookDelta(0, -0.6, 0.15, 1.0, true, 0.05);
  assert.ok(lookInverted.dpitch < 0); // invertY flips vertical look sign

  // Gameplay button/trigger/stick mapping + edge detection
  const mkButtons = (overrides: Partial<Record<number, { pressed: boolean; value?: number }>>) =>
    Array.from({ length: 16 }, (_, idx) => overrides[idx] ?? { pressed: false, value: 0 });

  const frame1Buttons = mkButtons({
    [GAMEPAD_BUTTON.CONFIRM]: { pressed: true, value: 1 },
    [GAMEPAD_BUTTON.RT]: { pressed: false, value: 0.7 },
    [GAMEPAD_BUTTON.LT]: { pressed: false, value: 0.8 },
    [GAMEPAD_BUTTON.RB]: { pressed: true, value: 1 },
    [GAMEPAD_BUTTON.DPAD_UP]: { pressed: true, value: 1 },
  });
  const gp1 = mapGamepadToGameplayState([0, -0.92, 0.5, 0], frame1Buttons, [], 0.15);
  assert.ok(gp1.moveY > 0.85);
  assert.equal(gp1.autoSprintStick, true);
  assert.equal(gp1.jumpHeld, true);
  assert.equal(gp1.jumpJustPressed, true);
  assert.equal(gp1.attackHeld, true);
  assert.equal(gp1.attackJustPressed, true);
  assert.equal(gp1.useHeld, true);
  assert.equal(gp1.useJustPressed, true);
  assert.equal(gp1.hotbarStep, 1);
  assert.equal(gp1.cameraJustPressed, true);

  const prevSnap = snapshotButtonStates(frame1Buttons);
  const frame2Buttons = mkButtons({
    [GAMEPAD_BUTTON.CONFIRM]: { pressed: true, value: 1 }, // Still held -> no justPressed
    [GAMEPAD_BUTTON.RT]: { pressed: false, value: 0.7 },
    [GAMEPAD_BUTTON.SPECIAL]: { pressed: true, value: 1 }, // Y/Triangle edge press
  });
  const gp2 = mapGamepadToGameplayState([0, 0, 0, 0], frame2Buttons, prevSnap, 0.15);
  assert.equal(gp2.jumpHeld, true);
  assert.equal(gp2.jumpJustPressed, false);
  assert.equal(gp2.useHeld, false);
  assert.equal(gp2.useJustReleased, true);
  assert.equal(gp2.interactShopJustPressed, true);

  // Latched sub-frame button tap (released before frame tick) still triggers edge action cleanly
  const latched = new Array<boolean>(16).fill(false);
  latched[GAMEPAD_BUTTON.ALT] = true;
  latched[GAMEPAD_BUTTON.START] = true;
  const gpLatched = mapGamepadToGameplayState([0, 0, 0, 0], mkButtons({}), [], 0.15, latched);
  assert.equal(gpLatched.openInventoryJustPressed, true);
  assert.equal(gpLatched.pauseJustPressed, true);

  // Spatial menu navigation across a 2x2 grid
  const rects = [
    { index: 0, rect: { left: 100, top: 100, width: 120, height: 40 } },
    { index: 1, rect: { left: 260, top: 100, width: 120, height: 40 } },
    { index: 2, rect: { left: 100, top: 180, width: 120, height: 40 } },
    { index: 3, rect: { left: 260, top: 180, width: 120, height: 40 } },
  ];
  assert.equal(pickSpatialFocusCandidate(rects[0].rect, rects.slice(1), 'right'), 1);
  assert.equal(pickSpatialFocusCandidate(rects[0].rect, rects.slice(1), 'down'), 2);
  assert.equal(pickSpatialFocusCandidate(rects[3].rect, rects.slice(0, 3), 'left'), 2);
  assert.equal(pickSpatialFocusCandidate(rects[3].rect, rects.slice(0, 3), 'up'), 1);

  // Controller settings sanitization
  const cleanPadSettings = sanitizeSettings({
    ...DEFAULT_SETTINGS,
    controllerPreference: 'playstation',
    controllerSensitivity: 9.9,
    controllerDeadzone: 0.01,
    controllerVibration: false,
  });
  assert.equal(cleanPadSettings.controllerPreference, 'playstation');
  assert.equal(cleanPadSettings.controllerSensitivity, 2.5);
  assert.equal(cleanPadSettings.controllerDeadzone, 0.05);
  assert.equal(cleanPadSettings.controllerVibration, false);
});

test('each game mode defaults to a distinct map theme with unique biome blocks and cycling works', async () => {
  const { GAME_MODES, getNextMapTheme, MAP_THEME_ORDER, MAP_THEMES } = await import('./map');
  const { getTeamSpawnOffset } = await import('./rules');

  const modes = ['solo', '1v1', '2v2', '3v3', '4v4'] as const;
  const defaultThemes = modes.map((m) => GAME_MODES[m].defaultMap);
  assert.equal(new Set(defaultThemes).size, 5, 'Every mode should default to a distinct map theme');

  assert.equal(GAME_MODES.solo.defaultMap, 'skyforge');
  assert.equal(GAME_MODES['1v1'].defaultMap, 'obsidian_caldera');
  assert.equal(GAME_MODES['2v2'].defaultMap, 'frostspire');
  assert.equal(GAME_MODES['3v3'].defaultMap, 'sunstone');
  assert.equal(GAME_MODES['4v4'].defaultMap, 'void_citadel');

  // Cycling wraps around all 5 themes cleanly
  let cur = MAP_THEME_ORDER[0];
  const visited = [cur];
  for (let i = 1; i < MAP_THEME_ORDER.length; i++) {
    cur = getNextMapTheme(cur);
    visited.push(cur);
  }
  assert.deepEqual(visited, MAP_THEME_ORDER);
  assert.equal(getNextMapTheme(cur), MAP_THEME_ORDER[0]);

  const countKinds = (arena: ReturnType<typeof buildArenaMap>) => {
    const counts: Record<string, number> = {};
    for (const blk of arena.voxels.values()) {
      counts[blk.kind] = (counts[blk.kind] ?? 0) + 1;
    }
    return counts;
  };

  const skyCounts = countKinds(buildArenaMap('solo', 'skyforge'));
  assert.ok((skyCounts.grass ?? 0) > 100);
  assert.ok((skyCounts.stone_bricks ?? 0) > 150);
  assert.ok((skyCounts.oak_log ?? 0) > 20);

  const frostCounts = countKinds(buildArenaMap('2v2', 'frostspire'));
  assert.ok((frostCounts.snow_block ?? 0) > 100);
  assert.ok((frostCounts.ice_bricks ?? 0) > 150);
  assert.ok((frostCounts.packed_ice ?? 0) > 50);

  const sunCounts = countKinds(buildArenaMap('3v3', 'sunstone'));
  assert.ok((sunCounts.sandstone ?? 0) > 200);
  assert.ok((sunCounts.red_sandstone ?? 0) > 80);
  assert.ok((sunCounts.gold_block ?? 0) > 20);

  const voidCounts = countKinds(buildArenaMap('4v4', 'void_citadel'));
  assert.ok((voidCounts.endstone ?? 0) > 200);
  assert.ok((voidCounts.purpur_block ?? 0) > 100);
  assert.ok((voidCounts.obsidian ?? 0) > 20);

  const calderaCounts = countKinds(buildArenaMap('1v1', 'obsidian_caldera'));
  assert.ok((calderaCounts.nether_bricks ?? 0) > 120);
  assert.ok((calderaCounts.magma_block ?? 0) > 20);
  assert.ok((calderaCounts.obsidian ?? 0) > 20);

  // Every (mode, theme) combo preserves non-overlapping islands, walkable spawns, NPC headroom, beds, and Keep roof
  for (const mode of modes) {
    const expectedTeams = mode === '1v1' ? 2 : 5;
    for (const theme of MAP_THEME_ORDER) {
      const arena = buildArenaMap(mode, theme);
      assert.equal(arena.mode, mode);
      assert.equal(arena.mapTheme, theme);
      assert.equal(arena.mapName, MAP_THEMES[theme].name);
      assert.equal(arena.activeTeams.length, expectedTeams);
      assert.equal(arena.baseRects.length, expectedTeams);

      for (let i = 0; i < arena.baseRects.length; i++) {
        const a = arena.baseRects[i];
        assert.ok(
          a.x + a.w <= arena.midRect.x ||
            arena.midRect.x + arena.midRect.w <= a.x ||
            a.z + a.d <= arena.midRect.z ||
            arena.midRect.z + arena.midRect.d <= a.z,
          `${mode}/${theme} base ${a.id} must not overlap mid`,
        );
        for (let j = i + 1; j < arena.baseRects.length; j++) {
          const b = arena.baseRects[j];
          assert.ok(
            a.x + a.w <= b.x || b.x + b.w <= a.x || a.z + a.d <= b.z || b.z + b.d <= a.z,
            `${mode}/${theme} bases ${a.id} & ${b.id} must not overlap`,
          );
        }
      }

      for (const teamId of arena.activeTeams) {
        const t = arena.teams[teamId];
        assert.equal(t.bedAlive, true);
        assert.equal(t.eliminated, false);
        assert.equal(
          isPointOverWalkableGround(
            arena.voxels,
            t.spawnTile.x + 0.5,
            t.spawnTile.z + 0.5,
            arena.mapWidth,
            arena.mapDepth,
          ),
          true,
          `${mode}/${theme} ${teamId} spawnTile must be walkable`,
        );

        // Open headroom at spawn and NPC positions
        for (const tile of [t.spawnTile, t.shopNpcTile, t.upgradeNpcTile]) {
          assert.equal(arena.voxels.has(voxelKey(tile.x, BASE_Y, tile.z)), false);
          assert.equal(arena.voxels.has(voxelKey(tile.x, BASE_Y + 1, tile.z)), false);
        }

        // Keep roof at BASE_Y + 4 above spawn
        assert.ok(
          arena.voxels.has(voxelKey(t.spawnTile.x, BASE_Y + 4, t.spawnTile.z)),
          `${mode}/${theme} ${teamId} spawn must sit beneath Keep roof`,
        );

        // 2-block bed intact
        const foot = arena.voxels.get(voxelKey(t.bedFoot.x, t.bedFoot.y, t.bedFoot.z));
        const head = arena.voxels.get(voxelKey(t.bedHead.x, t.bedHead.y, t.bedHead.z));
        assert.equal(foot?.bedTeam, teamId);
        assert.equal(head?.bedTeam, teamId);

        if (mode === '4v4') {
          const slots = [0, 1, 2, 3].map((slot) => {
            const off = getTeamSpawnOffset(slot, t.spawnTile, arena.centerX, arena.centerZ);
            return {
              x: t.spawnTile.x + 0.5 + off.dx,
              z: t.spawnTile.z + 0.5 + off.dz,
            };
          });
          for (const pos of slots) {
            assert.equal(
              isPointOverWalkableGround(arena.voxels, pos.x, pos.z, arena.mapWidth, arena.mapDepth),
              true,
              `4v4/${theme} ${teamId} teammate slot must be walkable`,
            );
          }
          assert.equal(new Set(slots.map((s) => `${s.x.toFixed(2)},${s.z.toFixed(2)}`)).size, 4);
        }
      }
    }
  }
});

test('modes use Solo/Duos/Trios/Squads labels and perspectives cycle 1st, 3rd back, and 3rd front', async () => {
  const { GAME_MODES } = await import('./map');
  const {
    CAMERA_MODE_ORDER,
    computeThirdPersonCameraOffset,
    cycleCameraMode,
    getCameraPerspectiveLabel,
  } = await import('./rules');
  const { DEFAULT_SETTINGS, sanitizeSettings } = await import('./settings');

  assert.equal(GAME_MODES.solo.shortLabel, 'Solo');
  assert.equal(GAME_MODES['2v2'].shortLabel, 'Duos');
  assert.equal(GAME_MODES['3v3'].shortLabel, 'Trios');
  assert.equal(GAME_MODES['4v4'].shortLabel, 'Squads');
  assert.equal(GAME_MODES['1v1'].shortLabel, '1v1');

  assert.deepEqual(CAMERA_MODE_ORDER, [
    'first_person',
    'third_person_back',
    'third_person_front',
  ]);
  assert.equal(cycleCameraMode('first_person'), 'third_person_back');
  assert.equal(cycleCameraMode('third_person_back'), 'third_person_front');
  assert.equal(cycleCameraMode('third_person_front'), 'first_person');

  assert.deepEqual(getCameraPerspectiveLabel('first_person'), {
    short: '1st',
    full: 'First-Person',
  });
  assert.deepEqual(getCameraPerspectiveLabel('third_person_back'), {
    short: '3rd Back',
    full: 'Third-Person Back',
  });
  assert.deepEqual(getCameraPerspectiveLabel('third_person_front'), {
    short: '3rd Front',
    full: 'Third-Person Front',
  });

  // With yaw=0, player faces -Z; third_person_back stands at +Z, third_person_front stands at -Z
  const back = computeThirdPersonCameraOffset(0, 0, 'third_person_back');
  const front = computeThirdPersonCameraOffset(0, 0, 'third_person_front');
  assert.ok(back.dz > 0.99);
  assert.ok(front.dz < -0.99);

  // Settings persistence + legacy 'third_person' migration
  assert.equal(DEFAULT_SETTINGS.cameraPerspective, 'first_person');
  assert.equal(
    sanitizeSettings({ cameraPerspective: 'third_person_front' }).cameraPerspective,
    'third_person_front',
  );
  assert.equal(
    sanitizeSettings({ cameraPerspective: 'third_person' }).cameraPerspective,
    'third_person_back',
  );
  assert.equal(
    sanitizeSettings({ cameraPerspective: 'invalid' }).cameraPerspective,
    'first_person',
  );
});

test('Uint8Array voxel occupancy grid matches isVoxelOccluded across Solo and Squads arenas', async () => {
  const {
    buildVoxelOccupancyGrid,
    fillVoxelOccupancyGrid,
    isVoxelOccluded,
    isVoxelOccludedInGrid,
    MAP_HEIGHT_Y,
    packVoxelIndex,
    parseVoxelKey,
  } = await import('./map');

  assert.equal(packVoxelIndex(-1, 5, 5, 45, 45), -1);
  assert.equal(packVoxelIndex(45, 5, 5, 45, 45), -1);
  assert.equal(packVoxelIndex(2, 3, 4, 45, 45), (3 * 45 + 4) * 45 + 2);

  for (const mode of ['solo', '4v4'] as const) {
    const arena = buildArenaMap(mode);
    const grid = buildVoxelOccupancyGrid(arena.voxels, arena.mapWidth, arena.mapDepth);
    assert.equal(grid.length, MAP_HEIGHT_Y * arena.mapWidth * arena.mapDepth);

    const cachedGrid = new Uint8Array(grid.length);
    const coordCache = new Map<string, number>();
    fillVoxelOccupancyGrid(cachedGrid, arena.voxels, arena.mapWidth, arena.mapDepth, coordCache);
    assert.deepEqual(cachedGrid, grid);

    let occludedCount = 0;
    for (const [key] of arena.voxels) {
      const { x, y, z } = parseVoxelKey(key);
      const expected = isVoxelOccluded(arena.voxels, x, y, z);
      const actual = isVoxelOccludedInGrid(grid, x, y, z, arena.mapWidth, arena.mapDepth);
      assert.equal(actual, expected, `Occlusion mismatch at ${mode} ${key}`);
      if (actual) occludedCount++;
    }
    assert.ok(occludedCount > 0);
  }

  // Non-opaque neighbors (glass, ladder, bedTeam) must never mark an adjacent solid block occluded
  const vox = new Map<string, import('./types').VoxelBlock>();
  const solid = (): import('./types').VoxelBlock => ({ kind: 'stone', hp: 10, maxHp: 10 });
  vox.set(voxelKey(5, 5, 5), solid());
  vox.set(voxelKey(4, 5, 5), solid());
  vox.set(voxelKey(6, 5, 5), solid());
  vox.set(voxelKey(5, 4, 5), solid());
  vox.set(voxelKey(5, 6, 5), solid());
  vox.set(voxelKey(5, 5, 4), solid());
  vox.set(voxelKey(5, 5, 6), { kind: 'glass', hp: 5, maxHp: 5 });

  let g = buildVoxelOccupancyGrid(vox, 12, 12);
  assert.equal(isVoxelOccludedInGrid(g, 5, 5, 5, 12, 12), false);

  vox.set(voxelKey(5, 5, 6), { kind: 'wool', hp: 40, maxHp: 40, bedTeam: 'red', bedPart: 'foot' });
  g = buildVoxelOccupancyGrid(vox, 12, 12);
  assert.equal(isVoxelOccludedInGrid(g, 5, 5, 5, 12, 12), false);

  vox.set(voxelKey(5, 5, 6), solid());
  g = buildVoxelOccupancyGrid(vox, 12, 12);
  assert.equal(isVoxelOccludedInGrid(g, 5, 5, 5, 12, 12), true);
});

test('all 25 (mode, theme) arenas fit comfortably within VOXEL_POOL_CAPACITIES without dropping blocks', async () => {
  const {
    buildVoxelOccupancyGrid,
    isVoxelOccludedInGrid,
    MAP_THEME_ORDER,
    parseVoxelKey,
    VOXEL_POOL_CAPACITIES,
  } = await import('./map');

  const modes = ['1v1', 'solo', '2v2', '3v3', '4v4'] as const;
  for (const mode of modes) {
    for (const theme of MAP_THEME_ORDER) {
      const arena = buildArenaMap(mode, theme);
      const grid = buildVoxelOccupancyGrid(arena.voxels, arena.mapWidth, arena.mapDepth);
      const visibleByKind: Partial<Record<import('./types').BlockKind, number>> = {};

      for (const [key, blk] of arena.voxels) {
        if (blk.bedTeam) continue;
        const { x, y, z } = parseVoxelKey(key);
        const visible =
          blk.kind === 'glass' ||
          blk.kind === 'ladder' ||
          !isVoxelOccludedInGrid(grid, x, y, z, arena.mapWidth, arena.mapDepth);
        if (visible) {
          visibleByKind[blk.kind] = (visibleByKind[blk.kind] ?? 0) + 1;
        }
      }

      for (const [kind, count] of Object.entries(visibleByKind) as Array<
        [import('./types').BlockKind, number]
      >) {
        const cap = VOXEL_POOL_CAPACITIES[kind];
        assert.ok(
          cap >= count,
          `${mode}/${theme} block "${kind}" visible=${count} exceeds VOXEL_POOL_CAPACITIES=${cap}`,
        );
      }
    }
  }
});

test('Ranked mode requires 10 wins to unlock and Casual matches do not alter Ranked RP', async () => {
  const {
    applyMatchToRankProfile,
    DEFAULT_RANK_PROFILE,
    getRankedWinsRemaining,
    isRankedUnlocked,
    RANKED_REQUIRED_WINS,
    sanitizeRankProfile,
  } = await import('./rank');

  assert.equal(RANKED_REQUIRED_WINS, 10);
  assert.equal(isRankedUnlocked(DEFAULT_RANK_PROFILE), false);
  assert.equal(getRankedWinsRemaining(DEFAULT_RANK_PROFILE), 10);

  for (let w = 0; w < 10; w++) {
    const p = sanitizeRankProfile({ ...DEFAULT_RANK_PROFILE, wins: w, matchesPlayed: w });
    assert.equal(isRankedUnlocked(p), false, `wins=${w} should keep Ranked locked`);
    assert.equal(getRankedWinsRemaining(p), 10 - w);
  }

  const unlocked = sanitizeRankProfile({ ...DEFAULT_RANK_PROFILE, wins: 10, matchesPlayed: 14 });
  assert.equal(isRankedUnlocked(unlocked), true);
  assert.equal(getRankedWinsRemaining(unlocked), 0);

  // Casual victory increments wins toward 10-win gate while leaving RP unchanged
  let prog = DEFAULT_RANK_PROFILE;
  const casualWin = applyMatchToRankProfile(
    prog,
    { kills: 5, finalKills: 2, bedsBroken: 3 },
    'victory',
    { ranked: false },
  );
  assert.equal(casualWin.result.delta, 0);
  assert.equal(casualWin.profile.points, DEFAULT_RANK_PROFILE.points);
  assert.equal(casualWin.profile.wins, 1);
  assert.equal(casualWin.profile.matchesPlayed, 1);

  // Ranked victory updates RP once unlocked
  prog = unlocked;
  const rankedWin = applyMatchToRankProfile(
    prog,
    { kills: 3, finalKills: 1, bedsBroken: 1 },
    'victory',
    { ranked: true },
  );
  assert.ok(rankedWin.result.delta > 0);
  assert.ok(rankedWin.profile.points > unlocked.points);
  assert.equal(rankedWin.profile.wins, 11);
});

test('every match runs on a 5-minute (300s) schedule with scaled progression and timeout winner resolution', async () => {
  const { MATCH_DURATION_SECONDS, resolveTimeoutWinner } = await import('./rules');

  assert.equal(MATCH_DURATION_SECONDS, 300);
  assert.equal(getMatchProgression(0).nextEventName, 'Diamond II');
  assert.equal(getMatchProgression(0).nextEventIn, 45);
  assert.equal(getMatchProgression(45).nextEventName, 'Emerald II');
  assert.equal(getMatchProgression(90).nextEventName, 'Diamond III');
  assert.equal(getMatchProgression(135).nextEventName, 'Emerald III');
  assert.equal(getMatchProgression(180).nextEventName, 'Bed Destruction');
  assert.equal(getMatchProgression(180).bedsGone, false);
  assert.equal(getMatchProgression(225).bedsGone, true);
  assert.equal(getMatchProgression(225).nextEventName, 'Sudden Death');
  assert.equal(getMatchProgression(255).suddenDeath, true);
  assert.equal(getMatchProgression(255).nextEventName, 'Match End');
  assert.equal(getMatchProgression(255).nextEventIn, 45);
  assert.equal(getMatchProgression(300).nextEventIn, 0);

  // Timeout winner prioritizes bedAlive -> alive count -> total HP -> preferred team
  const arena = buildArenaMap('1v1');
  const red = createActorFromKit('r1', 'Red', 'red', true, BUILTIN_KITS[0], arena.teams.red.spawnTile);
  const blue = createActorFromKit('b1', 'Blue', 'blue', false, BUILTIN_KITS[0], arena.teams.blue.spawnTile);

  // Blue still has bed, Red lost bed -> Blue wins
  arena.teams.red.bedAlive = false;
  arena.teams.blue.bedAlive = true;
  assert.equal(resolveTimeoutWinner(arena.teams, [red, blue], arena.activeTeams, 'red'), 'blue');

  // Both beds gone, Red has more HP -> Red wins
  arena.teams.blue.bedAlive = false;
  red.hp = 90;
  blue.hp = 45;
  assert.equal(resolveTimeoutWinner(arena.teams, [red, blue], arena.activeTeams, 'blue'), 'red');

  // Exact tie -> preferredTieTeamId wins
  blue.hp = 90;
  assert.equal(resolveTimeoutWinner(arena.teams, [red, blue], arena.activeTeams, 'red'), 'red');
});

test('background music synthesizer patterns, theme transposition, dual Music/SFX buses, and audio settings work', async () => {
  const {
    buildMusicPattern,
    computeEffectiveChannelGain,
    getThemeSemitoneShift,
    midiToFreq,
    SoundEngine,
  } = await import('./audio');
  const { DEFAULT_SETTINGS, sanitizeSettings } = await import('./settings');

  // Pitch conversion (A4 = 440Hz, A3 = 220Hz)
  assert.ok(Math.abs(midiToFreq(69) - 440) < 1e-6);
  assert.ok(Math.abs(midiToFreq(57) - 220) < 1e-6);

  // Music modes escalate BPM cleanly: Title (96) -> Battle (126) -> Intense (138)
  const titlePat = buildMusicPattern('title', 'skyforge');
  const battlePat = buildMusicPattern('battle', 'skyforge');
  const intensePat = buildMusicPattern('intense', 'skyforge');
  assert.equal(titlePat.bpm, 96);
  assert.equal(battlePat.bpm, 126);
  assert.equal(intensePat.bpm, 138);
  assert.equal(titlePat.events.length, 32);
  assert.equal(battlePat.events.length, 32);
  assert.equal(intensePat.events.length, 32);
  assert.ok(titlePat.events.some((e) => e.chordMidis.length >= 4 && e.leadMidi !== null));
  assert.ok(battlePat.events.some((e) => e.kick && e.bassMidi !== null));
  assert.ok(intensePat.events.every((e) => e.hat));

  // Theme transposition shifts battle/intense keys distinctly while keeping title prelude consistent
  const calderaBattle = buildMusicPattern('battle', 'obsidian_caldera');
  assert.equal(getThemeSemitoneShift('obsidian_caldera'), -5);
  assert.equal(calderaBattle.events[0].bassMidi! - battlePat.events[0].bassMidi!, -5);

  // Effective channel gain respects master, channel, mute, and enable flags
  assert.ok(Math.abs(computeEffectiveChannelGain(0.8, 0.5, false, true) - 0.4) < 1e-6);
  assert.equal(computeEffectiveChannelGain(0.8, 0.5, true, true), 0);
  assert.equal(computeEffectiveChannelGain(0.8, 0.5, false, false), 0);

  // Audio settings defaults and clamping
  assert.equal(DEFAULT_SETTINGS.musicEnabled, true);
  assert.equal(DEFAULT_SETTINGS.musicVolume, 0.55);
  assert.equal(DEFAULT_SETTINGS.sfxVolume, 0.85);
  const cleanAudio = sanitizeSettings({
    masterVolume: 0.9,
    musicVolume: 2.5,
    sfxVolume: -0.4,
    musicEnabled: false,
    muted: false,
  });
  assert.equal(cleanAudio.musicVolume, 1);
  assert.equal(cleanAudio.sfxVolume, 0);
  assert.equal(cleanAudio.musicEnabled, false);

  // SoundEngine runs cleanly in headless Node without Web Audio
  const sound = new SoundEngine();
  sound.setVolume(0.9);
  sound.setMusicVolume(0.6);
  sound.setSfxVolume(0.75);
  sound.setMusicEnabled(true);
  sound.setMusicDucked(true);
  sound.setMusicMode('battle', 'frostspire');
  assert.equal(sound.getMusicMode(), 'battle');
  sound.playUiClick();
  sound.playMatchStart();
  sound.playRespawn();
  sound.playSuddenDeath();
  sound.playTimerWarning();
  sound.setMusicMode('intense', 'obsidian_caldera');
  assert.equal(sound.getMusicMode(), 'intense');
  sound.destroy();
});

test('voxel line-of-sight blocks melee hits through solid walls and floors while allowing windows, low barriers, and ladders', async () => {
  const { hasActorMeleeLineOfSight, hasVoxelLineOfSight } = await import('./rules');
  const voxels = new Map<string, import('./types').VoxelBlock>();
  const solid = (kind: import('./types').BlockKind = 'stone_bricks'): import('./types').VoxelBlock => ({
    kind,
    hp: 30,
    maxHp: 30,
  });

  // Floor at BASE_Y - 1 across a 20x20 area
  for (let x = 2; x < 18; x++) {
    for (let z = 2; z < 18; z++) {
      voxels.set(voxelKey(x, BASE_Y - 1, z), solid('stone'));
    }
  }

  const attacker = { x: 8.5, y: BASE_Y, z: 10.5, height: 1.8 };
  const target = { x: 11.5, y: BASE_Y, z: 10.5, height: 1.8 };

  // 1. Open air sightline -> allowed
  assert.equal(hasVoxelLineOfSight(voxels, 8.5, BASE_Y + 1.5, 10.5, 11.5, BASE_Y + 1.5, 10.5, 24, 24), true);
  assert.equal(hasActorMeleeLineOfSight(voxels, attacker, target, 24, 24), true);

  // 2. 1-block low barrier at feet height -> eye-to-eye clears cleanly above it
  voxels.set(voxelKey(10, BASE_Y, 10), solid('wool'));
  assert.equal(hasActorMeleeLineOfSight(voxels, attacker, target, 24, 24), true);

  // 3. Full 2-block-tall wall between actors -> completely blocked!
  voxels.set(voxelKey(10, BASE_Y + 1, 10), solid('stone_bricks'));
  assert.equal(hasVoxelLineOfSight(voxels, 8.5, BASE_Y + 1.5, 10.5, 11.5, BASE_Y + 1.5, 10.5, 24, 24), false);
  assert.equal(hasActorMeleeLineOfSight(voxels, attacker, target, 24, 24), false);

  // 4. Open window at head height (foot block solid, head block air) -> melee clears window
  voxels.delete(voxelKey(10, BASE_Y + 1, 10));
  assert.equal(hasActorMeleeLineOfSight(voxels, attacker, target, 24, 24), true);

  // 5. Ladders on the wall tile do not block melee sightlines
  voxels.delete(voxelKey(10, BASE_Y, 10));
  voxels.set(voxelKey(10, BASE_Y, 10), solid('ladder'));
  voxels.set(voxelKey(10, BASE_Y + 1, 10), solid('ladder'));
  assert.equal(hasActorMeleeLineOfSight(voxels, attacker, target, 24, 24), true);

  // 6. Solid ceiling/floor slab between upper and lower actors blocks vertical hits through floors
  voxels.delete(voxelKey(10, BASE_Y, 10));
  voxels.delete(voxelKey(10, BASE_Y + 1, 10));
  voxels.set(voxelKey(8, BASE_Y + 2, 10), solid('obsidian'));
  const upperTarget = { x: 8.5, y: BASE_Y + 3, z: 10.5, height: 1.8 };
  assert.equal(hasActorMeleeLineOfSight(voxels, attacker, upperTarget, 24, 24), false);
});

test('buildLobbyMap creates walkable villager-free Skyforge Hub with open-courtyard Leaderboard and Portal', async () => {
  const { buildLobbyMap } = await import('./map');
  const { findClosestLobbyStation } = await import('./rules');

  for (const themeId of ['skyforge', 'frostspire', 'obsidian_caldera'] as const) {
    const lobby = buildLobbyMap(themeId);
    assert.equal(lobby.mapTheme, themeId);

    // Spawn tile is walkable with open headroom
    assert.equal(
      isPointOverWalkableGround(
        lobby.voxels,
        lobby.spawnTile.x + 0.5,
        lobby.spawnTile.z + 0.5,
        lobby.mapWidth,
        lobby.mapDepth,
      ),
      true,
    );
    assert.equal(
      lobby.voxels.has(voxelKey(lobby.spawnTile.x, lobby.spawnTile.y, lobby.spawnTile.z)),
      false,
    );
    assert.equal(
      lobby.voxels.has(voxelKey(lobby.spawnTile.x, lobby.spawnTile.y + 1, lobby.spawnTile.z)),
      false,
    );

    // Zero villager NPCs in the castle lobby; only non-villager stations exist
    assert.equal(lobby.stations.length, 4);
    const kinds = new Set(lobby.stations.map((s) => s.action.kind));
    assert.deepEqual([...kinds].sort(), ['codes', 'crates', 'portal', 'rank']);
    assert.ok(
      lobby.stations.every(
        (s) =>
          s.npcRole === 'chest' ||
          s.npcRole === 'gift' ||
          s.npcRole === 'leaderboard' ||
          s.npcRole === 'portal',
      ),
    );

    // Leaderboard monument is freestanding in open courtyard (far from west/east castle walls x=3,31)
    const leaderboardStation = lobby.stations.find((s) => s.npcRole === 'leaderboard')!;
    assert.ok(leaderboardStation);
    assert.ok(leaderboardStation.x >= 10 && leaderboardStation.x <= 15);
    assert.ok(leaderboardStation.z >= 10 && leaderboardStation.z <= 16);
    const lbTileX = Math.floor(leaderboardStation.x);
    const lbTileZ = Math.floor(leaderboardStation.z);
    for (let dx = -2; dx <= 2; dx++) {
      assert.equal(
        lobby.voxels.has(voxelKey(lbTileX + dx, BASE_Y, lbTileZ)),
        false,
        `Leaderboard tile (${lbTileX + dx}, ${lbTileZ}) must be clear of castle wall blocks`,
      );
    }

    // Castle Interior Great Hall perimeter walls, stained glass, roof & chandeliers
    assert.equal(lobby.voxels.get(voxelKey(3, BASE_Y + 2, 17))?.kind, 'stone_bricks');
    assert.equal(lobby.voxels.get(voxelKey(31, BASE_Y + 2, 17))?.kind, 'stone_bricks');
    assert.equal(lobby.voxels.get(voxelKey(3, BASE_Y + 4, 15))?.kind, 'glass');
    assert.equal(lobby.voxels.get(voxelKey(17, BASE_Y + 11, 17))?.kind, 'glass');
    assert.ok(
      Array.from(lobby.voxels.values()).some((b) => b.kind === 'lantern'),
      'Castle Great Hall should include hanging lantern chandeliers/sconces',
    );

    // Visible lobby block counts stay comfortably within VOXEL_POOL_CAPACITIES
    const {
      fillVoxelOccupancyGrid,
      isVoxelOccludedInGrid,
      MAP_HEIGHT_Y,
      parseVoxelKey,
      VOXEL_POOL_CAPACITIES,
    } = await import('./map');
    const occ = new Uint8Array(lobby.mapWidth * MAP_HEIGHT_Y * lobby.mapDepth);
    fillVoxelOccupancyGrid(occ, lobby.voxels, lobby.mapWidth, lobby.mapDepth);
    const counts: Partial<Record<import('./types').BlockKind, number>> = {};
    for (const [key, blk] of lobby.voxels.entries()) {
      const { x, y, z } = parseVoxelKey(key);
      if (blk.kind !== 'glass' && blk.kind !== 'ladder' && isVoxelOccludedInGrid(occ, x, y, z, lobby.mapWidth, lobby.mapDepth)) {
        continue;
      }
      counts[blk.kind] = (counts[blk.kind] ?? 0) + 1;
    }
    for (const [kind, cnt] of Object.entries(counts) as Array<[import('./types').BlockKind, number]>) {
      assert.ok(
        VOXEL_POOL_CAPACITIES[kind] >= cnt,
        `Lobby ${themeId} ${kind} visible=${cnt} exceeds pool=${VOXEL_POOL_CAPACITIES[kind]}`,
      );
    }

    // Every lobby voxel is protected against breaking in matches
    for (const blk of lobby.voxels.values()) {
      assert.equal(blk.protectedMap, true);
    }

    // Proximity finder detects Play Portal and Leaderboard cleanly
    const portalStation = lobby.stations.find((s) => s.action.kind === 'portal')!;
    assert.equal(
      findClosestLobbyStation(portalStation.x + 0.8, portalStation.y, portalStation.z + 0.8, lobby.stations)?.id,
      portalStation.id,
    );
    assert.equal(
      findClosestLobbyStation(portalStation.x, portalStation.y + 5, portalStation.z, lobby.stations),
      null,
    );
    assert.equal(
      findClosestLobbyStation(0, BASE_Y, 0, lobby.stations, 2.0),
      null,
    );
  }
});

test('PrivilegeRole permissions, Owner-only email check, builder hotbar, and email/name ban list rules work accurately', async () => {
  const {
    banPlayerInList,
    canRoleAdminBan,
    canRoleBuildLobby,
    canRoleManageServer,
    CASTLE_BUILDER_SLOTS,
    createCastleBuilderHotbar,
    isOwnerEmail,
    isPlayerBanned,
    isPlayerNameBanned,
    OWNER_EMAIL,
    sanitizeCastleBuildEdits,
    sanitizePrivilegeRole,
    unbanPlayerInList,
  } = await import('./admin');
  const { blockKindFromSlot } = await import('./rules');

  // Unknown/default role defaults strictly to player; only OWNER_EMAIL holds owner status
  assert.equal(sanitizePrivilegeRole('unknown_role'), 'player');
  assert.equal(isOwnerEmail(OWNER_EMAIL), true);
  assert.equal(isOwnerEmail('  ALHARETH.SULTAN@AYATAMPA.COM  '), true);
  assert.equal(isOwnerEmail('random@gmail.com'), false);
  assert.equal(isOwnerEmail(null), false);

  assert.equal(canRoleBuildLobby('owner'), true);
  assert.equal(canRoleAdminBan('owner'), true);
  assert.equal(canRoleManageServer('owner'), true);

  assert.equal(canRoleBuildLobby('admin'), false);
  assert.equal(canRoleAdminBan('admin'), true);
  assert.equal(canRoleManageServer('admin'), false);

  assert.equal(canRoleBuildLobby('builder'), true);
  assert.equal(canRoleAdminBan('builder'), false);
  assert.equal(canRoleManageServer('builder'), false);

  assert.equal(canRoleBuildLobby('player'), false);
  assert.equal(canRoleAdminBan('player'), false);
  assert.equal(canRoleManageServer('player'), false);

  // Builder hotbar provides 9 castle materials that all map cleanly to BlockKind
  const hotbar = createCastleBuilderHotbar();
  assert.equal(hotbar.length, 9);
  assert.equal(CASTLE_BUILDER_SLOTS.length, 9);
  for (const slot of hotbar) {
    assert.ok(slot);
    assert.ok(blockKindFromSlot(slot!.kind), `Slot ${slot!.kind} must map to a valid BlockKind`);
  }

  // Castle build diff sanitization keeps valid place/break diffs and drops invalid keys/blocks
  const sanitized = sanitizeCastleBuildEdits({
    '17,6,22': { kind: 'gold_block', owner: 'red' },
    '15,7,20': null,
    'bad_key': { kind: 'stone_bricks' },
    '10,6,10': { kind: 'not_a_block' },
  });
  assert.deepEqual(sanitized, {
    '17,6,22': { kind: 'gold_block', owner: 'red' },
    '15,7,20': null,
  });

  // Ban list matches by name or email, prevents banning the Owner, and unbans cleanly
  let bans = banPlayerInList([], 'RogueBot', 'Griefing Castle', 'Owner', 1000, 'rogue@example.com');
  assert.equal(isPlayerNameBanned('roguebot', bans), true);
  assert.equal(isPlayerBanned('AltAccount', 'ROGUE@example.com', bans), true);
  assert.equal(isPlayerBanned('Owner', OWNER_EMAIL, bans), false);
  assert.equal(isPlayerNameBanned('FriendlyKnight', bans), false);

  bans = banPlayerInList(bans, 'roguebot', 'Updated reason', 'Admin', 2000);
  assert.equal(bans.length, 1);
  assert.equal(bans[0].reason, 'Updated reason');

  bans = unbanPlayerInList(bans, 'ROGUEBOT');
  assert.equal(bans.length, 0);
  assert.equal(isPlayerNameBanned('RogueBot', bans), false);
});

test('Bed Brawl secret codes, Gems currency, crates, and Cosmetics Shop work cleanly', async () => {
  const {
    COSMETIC_CATALOG,
    DEFAULT_UNLOCKED_COSMETICS,
    unlockCosmeticWithGems,
  } = await import('./avatar');
  const {
    buildLobbyLeaderboardEntries,
    claimDailyCrate,
    createOwnerSecretCode,
    DEFAULT_REWARDS_STATE,
    deleteOwnerSecretCode,
    openCrateRoll,
    redeemPromoCode,
  } = await import('./rewards');
  const { DEFAULT_RANK_PROFILE } = await import('./rank');
  const { computeMatchCoinReward } = await import('./kits');

  // 0. Equal kit + Gems match rewards + cosmetic unlocking
  assert.equal(BUILTIN_KITS.length, 1);
  const rewardBreakdown = computeMatchCoinReward(
    { kills: 2, finalKills: 1, bedsBroken: 1 },
    'victory',
  );
  assert.ok(rewardBreakdown.gemsEarned >= 8);

  const failedGemUnlock = unlockCosmeticWithGems('accessory:crown', 10, DEFAULT_UNLOCKED_COSMETICS);
  assert.equal(failedGemUnlock.ok, false);
  const okGemUnlock = unlockCosmeticWithGems('accessory:crown', 50, DEFAULT_UNLOCKED_COSMETICS);
  assert.equal(okGemUnlock.ok, true);
  assert.equal(okGemUnlock.gems, 10);
  assert.ok(okGemUnlock.unlockedIds.includes('accessory:crown'));

  // 1. Secret code creation (Owner) + redemption grants Coins, Gems & Crates and blocks duplicates
  const okRedeem = redeemPromoCode(DEFAULT_REWARDS_STATE, '  legend  ');
  assert.equal(okRedeem.ok, true);
  assert.equal(okRedeem.coinsGranted, 500);
  assert.equal(okRedeem.gemsGranted, 35);
  assert.equal(okRedeem.cratesGranted, 1);
  assert.equal(okRedeem.state.crateTickets, 2);

  const createdCustom = createOwnerSecretCode([], 'vip777', 400, 30, 1);
  assert.equal(createdCustom.ok, true);
  const customRedeem = redeemPromoCode(okRedeem.state, 'VIP777', createdCustom.codes);
  assert.equal(customRedeem.ok, true);
  assert.equal(customRedeem.coinsGranted, 400);
  assert.equal(customRedeem.gemsGranted, 30);
  const afterDelete = deleteOwnerSecretCode(createdCustom.codes, 'VIP777');
  assert.equal(afterDelete.length, 0);

  const dupRedeem = redeemPromoCode(okRedeem.state, 'LEGEND');
  assert.equal(dupRedeem.ok, false);

  const badRedeem = redeemPromoCode(okRedeem.state, 'NOT_A_CODE');
  assert.equal(badRedeem.ok, false);

  // 2. Daily Royal Chest awards coins + gems + ticket and enforces 12h cooldown
  const daily1 = claimDailyCrate(okRedeem.state, 1_000_000);
  assert.equal(daily1.ok, true);
  assert.equal(daily1.coinsGranted, 100);
  assert.equal(daily1.gemsGranted, 10);
  assert.equal(daily1.state.crateTickets, 3);
  const dailyBlocked = claimDailyCrate(daily1.state, 1_000_000 + 60_000);
  assert.equal(dailyBlocked.ok, false);

  // 3. Lucky & Mythic Crates spend ticket / coins / gems cleanly and drop Cosmetics
  const cosmeticUnlock = openCrateRoll(
    'lucky',
    600,
    DEFAULT_UNLOCKED_COSMETICS,
    daily1.state,
    COSMETIC_CATALOG,
    () => 0.05,
  );
  assert.equal(cosmeticUnlock.ok, true);
  assert.equal(cosmeticUnlock.usedTicket, true);
  assert.equal(cosmeticUnlock.coinsSpent, 0);
  assert.ok(cosmeticUnlock.unlockedCosmetic);
  assert.ok(cosmeticUnlock.gemsWon > 0);
  assert.ok(cosmeticUnlock.nextUnlockedIds.includes(cosmeticUnlock.unlockedCosmetic!.id));
  assert.equal(cosmeticUnlock.nextState.crateTickets, 2);

  const gemRoll = openCrateRoll(
    'mythic',
    0,
    DEFAULT_UNLOCKED_COSMETICS,
    cosmeticUnlock.nextState,
    COSMETIC_CATALOG,
    () => 0.85,
    { gems: 40, payWith: 'gems' },
  );
  assert.equal(gemRoll.ok, true);
  assert.equal(gemRoll.gemsSpent, 35);
  assert.equal(gemRoll.nextGems, 40 - 35 + gemRoll.gemsWon);

  // 4. Leaderboard includes player sorted accurately by wins and RP
  const board = buildLobbyLeaderboardEntries(
    { ...DEFAULT_RANK_PROFILE, wins: 50, totalKills: 220, points: 1400 },
    'BedChampion',
  );
  const localRow = board.find((r) => r.isLocal);
  assert.ok(localRow);
  assert.equal(localRow!.name, 'BedChampion');
  assert.equal(localRow!.rank, 3);
});

test('new maps (sakura_dojo, emerald_jungle, cyber_grid), random map helpers, and Castle Lobby coordinate sanitization work cleanly', async () => {
  const {
    getNextMapChoice,
    MAP_THEME_ORDER,
    MAP_THEMES,
    pickRandomMapTheme,
    resolveMapTheme,
  } = await import('./map');
  const { sanitizeLobbyNumber } = await import('./netProtocol');

  assert.equal(MAP_THEME_ORDER.length, 8);
  for (const newId of ['sakura_dojo', 'emerald_jungle', 'cyber_grid'] as const) {
    assert.ok(MAP_THEME_ORDER.includes(newId));
    assert.ok(MAP_THEMES[newId]);
    const arena = buildArenaMap('solo', newId);
    assert.equal(arena.mapTheme, newId);
    assert.equal(arena.mapName, MAP_THEMES[newId].name);
  }

  // getNextMapChoice cycles random -> skyforge -> ... -> cyber_grid -> random
  let choice = getNextMapChoice('random');
  assert.equal(choice, MAP_THEME_ORDER[0]);
  for (let i = 1; i < MAP_THEME_ORDER.length; i++) {
    choice = getNextMapChoice(choice);
    assert.equal(choice, MAP_THEME_ORDER[i]);
  }
  assert.equal(getNextMapChoice(choice), 'random');

  // resolveMapTheme honors pinned maps and picks a random non-repeating map for 'random'
  assert.equal(resolveMapTheme('cyber_grid', () => 0, 'cyber_grid'), 'cyber_grid');
  const firstPicked = pickRandomMapTheme(() => 0);
  assert.equal(firstPicked, MAP_THEME_ORDER[0]);
  const nonRepeat = pickRandomMapTheme(() => 0, MAP_THEME_ORDER[0]);
  assert.notEqual(nonRepeat, MAP_THEME_ORDER[0]);
  assert.ok(MAP_THEME_ORDER.includes(resolveMapTheme('random', () => 0.99)));

  // Castle Lobby coordinate sanitizer clamps outliers and handles NaN/undefined safely
  assert.equal(sanitizeLobbyNumber(18.5, -8, 44, 17.5), 18.5);
  assert.equal(sanitizeLobbyNumber(-500, -8, 44, 17.5), -8);
  assert.equal(sanitizeLobbyNumber(999, -8, 44, 17.5), 44);
  assert.equal(sanitizeLobbyNumber('not-a-number', -8, 44, 17.5), 17.5);
  assert.equal(sanitizeLobbyNumber(Infinity, -8, 44, 17.5), 17.5);
});

test('Google account helpers sanitize names, merge cloud/local progression, and format Firebase auth errors', async () => {
  const {
    formatFirebaseAuthError,
    mergeCloudAndLocalSnapshot,
    sanitizeDisplayNameForGame,
  } = await import('./account');
  const { DEFAULT_AVATAR } = await import('./avatar');
  const { DEFAULT_RANK_PROFILE } = await import('./rank');
  const { DEFAULT_REWARDS_STATE } = await import('./rewards');

  // Name sanitization handles long names, empty names, and email fallback
  assert.equal(sanitizeDisplayNameForGame('Alhareth Sultan Super Long', 'test@example.com'), 'Alhareth Sultan');
  assert.equal(sanitizeDisplayNameForGame('', 'skylegend99@gmail.com'), 'skylegend99');
  assert.equal(sanitizeDisplayNameForGame(null, null), 'SkyPlayer');

  // Cloud + local merge preserves unlocked cosmetics, redeemed codes, and highest currency/rank stats
  const local = {
    playerName: 'SkyPlayer',
    coins: 200,
    gems: 40,
    unlockedCosmetics: ['hairStyle:swept'],
    rankProfile: { ...DEFAULT_RANK_PROFILE, wins: 3, points: 140 },
    rewardsState: { ...DEFAULT_REWARDS_STATE, redeemedCodes: ['BEDBRAWL'], crateTickets: 1 },
    avatar: DEFAULT_AVATAR,
    updatedAt: 1000,
  };
  const cloud = {
    playerName: 'LegendUser',
    coins: 550,
    gems: 15,
    unlockedCosmetics: ['accessory:crown'],
    rankProfile: { ...DEFAULT_RANK_PROFILE, wins: 8, points: 320, totalKills: 25 },
    rewardsState: { ...DEFAULT_REWARDS_STATE, redeemedCodes: ['LEGEND'], crateTickets: 2 },
    avatar: DEFAULT_AVATAR,
    updatedAt: 2000,
  };

  const merged = mergeCloudAndLocalSnapshot(local, cloud);
  assert.equal(merged.playerName, 'LegendUser');
  assert.equal(merged.coins, 550);
  assert.equal(merged.gems, 40);
  assert.ok(merged.unlockedCosmetics.includes('hairStyle:swept'));
  assert.ok(merged.unlockedCosmetics.includes('accessory:crown'));
  assert.equal(merged.rankProfile.wins, 8);
  assert.equal(merged.rankProfile.points, 320);
  assert.equal(merged.rankProfile.totalKills, 25);
  assert.ok(merged.rewardsState.redeemedCodes.includes('BEDBRAWL'));
  assert.ok(merged.rewardsState.redeemedCodes.includes('LEGEND'));

  // Auth error formatter surfaces domain-authorization instructions cleanly
  const domainErr = formatFirebaseAuthError(
    { code: 'auth/unauthorized-domain', message: 'Firebase: Error (auth/unauthorized-domain).' },
    'ais-dev-demo.run.app',
  );
  assert.equal(domainErr.needsDomainAuth, true);
  assert.equal(domainErr.domainToAuthorize, 'ais-dev-demo.run.app');
  assert.match(domainErr.message, /Authorized domains/i);

  const popupErr = formatFirebaseAuthError({ code: 'auth/popup-blocked' }, 'localhost');
  assert.equal(popupErr.needsDomainAuth, false);
  assert.match(popupErr.message, /pop-up/i);
});

test('cross-device invite URL parsing and server secret code sync helpers work cleanly', async () => {
  const { extractRoomCodeInput } = await import('./netProtocol');
  const {
    applyServerRedeemedCode,
    DEFAULT_REWARDS_STATE,
    mergePromoCodeLists,
    sanitizePromoCodeList,
  } = await import('./rewards');

  // 1. Pasting a full invite URL or raw code extracts normalized 5-6 char room code
  assert.equal(
    extractRoomCodeInput('https://ais-dev-demo.run.app/?room=sky42'),
    'SKY42',
  );
  assert.equal(
    extractRoomCodeInput('https://bedwars.example.com/play?foo=1&room=AB9CD&mode=1v1'),
    'AB9CD',
  );
  assert.equal(extractRoomCodeInput('  k7-p2m!  '), 'K7P2M');
  assert.equal(extractRoomCodeInput(''), '');

  // 2. Server promo code sanitization strips invalid, built-in, zero-reward, or duplicate entries
  const sanitized = sanitizePromoCodeList([
    { code: ' vip777 ', coins: 300, gems: 25, crates: 1, label: 'VIP Drop' },
    { code: 'LEGEND', coins: 999, gems: 999, crates: 5 }, // collides with built-in PROMO_CODES
    { code: 'A', coins: 100, gems: 0, crates: 0 }, // too short (<3)
    { code: 'ZERO', coins: 0, gems: 0, crates: 0 }, // no rewards
    { code: 'vip777', coins: 10, gems: 0, crates: 0 }, // duplicate
  ]);
  assert.equal(sanitized.length, 1);
  assert.equal(sanitized[0].code, 'VIP777');
  assert.equal(sanitized[0].coins, 300);
  assert.equal(sanitized[0].isCustom, true);

  // 3. Merging server + local Owner code lists prefers primary and keeps unique custom codes
  const merged = mergePromoCodeLists(
    [{ code: 'VIP777', coins: 500, gems: 40, crates: 2, label: 'Updated VIP', isCustom: true }],
    [
      { code: 'VIP777', coins: 300, gems: 25, crates: 1, label: 'Old VIP', isCustom: true },
      { code: 'FRIENDS99', coins: 150, gems: 10, crates: 0, label: 'Friends', isCustom: true },
    ],
  );
  assert.equal(merged.length, 2);
  assert.equal(merged.find((c) => c.code === 'VIP777')?.coins, 500);
  assert.equal(merged.find((c) => c.code === 'FRIENDS99')?.coins, 150);

  // 4. Server-confirmed code redemption applies crates/code once and blocks duplicate apply
  const firstApply = applyServerRedeemedCode(DEFAULT_REWARDS_STATE, 'vip777', 2);
  assert.equal(firstApply.applied, true);
  assert.equal(firstApply.state.crateTickets, DEFAULT_REWARDS_STATE.crateTickets + 2);
  assert.ok(firstApply.state.redeemedCodes.includes('VIP777'));

  const dupApply = applyServerRedeemedCode(firstApply.state, 'VIP777', 2);
  assert.equal(dupApply.applied, false);
  assert.equal(dupApply.state.crateTickets, firstApply.state.crateTickets);
});

test('Fortnite-style season levels, match XP breakdown, milestone payouts, and cloud merge work cleanly', async () => {
  const {
    applyXpToSeasonProfile,
    computeMatchXpReward,
    createDefaultSeasonProfile,
    getSeasonLevelProgress,
    PER_LEVEL_COINS,
    PER_LEVEL_GEMS,
    SEASON_MILESTONES,
    xpRequiredForLevelStep,
  } = await import('./levels');
  const { mergeCloudAndLocalSnapshot } = await import('./account');
  const { DEFAULT_AVATAR } = await import('./avatar');
  const { DEFAULT_RANK_PROFILE } = await import('./rank');
  const { DEFAULT_REWARDS_STATE } = await import('./rewards');

  // 1. Level progression starts at Level 1 with 0 XP and advances cleanly at exact step boundary
  const base = createDefaultSeasonProfile();
  const lvl1 = getSeasonLevelProgress(0);
  assert.equal(lvl1.level, 1);
  assert.equal(lvl1.xpIntoLevel, 0);
  assert.equal(lvl1.xpForNextLevel, xpRequiredForLevelStep(1));
  assert.equal(lvl1.band.id, 'recruit');

  const exactLvl2 = getSeasonLevelProgress(xpRequiredForLevelStep(1));
  assert.equal(exactLvl2.level, 2);
  assert.equal(exactLvl2.xpIntoLevel, 0);

  // 2. Match XP breakdown calculates casual vs ranked (+25%) accurately
  const stats = { kills: 3, finalKills: 1, bedsBroken: 2, blocksPlaced: 40, deaths: 1 };
  const casualXp = computeMatchXpReward(stats, 'victory', { ranked: false });
  assert.equal(casualXp.participationXp, 150);
  assert.equal(casualXp.victoryXp, 300);
  assert.equal(casualXp.killsXp, 225);
  assert.equal(casualXp.finalKillsXp, 120);
  assert.equal(casualXp.bedsXp, 320);
  assert.equal(casualXp.rankedBonusXp, 0);
  assert.equal(casualXp.totalXp, 1115);

  const rankedXp = computeMatchXpReward(stats, 'victory', { ranked: true });
  assert.equal(rankedXp.rankedBonusXp, Math.round(1115 * 0.25));
  assert.equal(rankedXp.totalXp, 1115 + rankedXp.rankedBonusXp);

  // 3. Multi-level jump awards per-level Coins/Gems AND Level 2 milestone payout once only
  const firstGrant = applyXpToSeasonProfile(base, rankedXp.totalXp);
  assert.ok(firstGrant.newProgress.level >= 3);
  assert.equal(firstGrant.levelsGained, firstGrant.newProgress.level - 1);
  const lvl2Milestone = SEASON_MILESTONES.find((m) => m.level === 2)!;
  assert.equal(firstGrant.unlockedMilestones.length, 1);
  assert.equal(firstGrant.unlockedMilestones[0].level, 2);
  assert.equal(
    firstGrant.coinsAwarded,
    firstGrant.levelsGained * PER_LEVEL_COINS + lvl2Milestone.coins,
  );
  assert.equal(
    firstGrant.gemsAwarded,
    firstGrant.levelsGained * PER_LEVEL_GEMS + lvl2Milestone.gems,
  );
  assert.equal(firstGrant.crateTicketsAwarded, lvl2Milestone.crateTickets);

  // Small subsequent XP with 0 level gain grants 0 coins/milestones and preserves claimed level 2
  const secondGrant = applyXpToSeasonProfile(firstGrant.profile, 50);
  assert.equal(secondGrant.levelsGained, 0);
  assert.equal(secondGrant.coinsAwarded, 0);
  assert.equal(secondGrant.unlockedMilestones.length, 0);
  assert.deepEqual(secondGrant.profile.claimedMilestoneLevels, [2]);

  // 4. Merging cloud & local snapshots retains max XP and union of claimed milestones
  const merged = mergeCloudAndLocalSnapshot(
    {
      playerName: 'LocalPlayer',
      coins: 100,
      gems: 10,
      unlockedCosmetics: [],
      rankProfile: DEFAULT_RANK_PROFILE,
      rewardsState: DEFAULT_REWARDS_STATE,
      seasonProfile: { xp: 600, claimedMilestoneLevels: [2] },
      avatar: DEFAULT_AVATAR,
      updatedAt: 100,
    },
    {
      playerName: 'CloudPlayer',
      coins: 100,
      gems: 10,
      unlockedCosmetics: [],
      rankProfile: DEFAULT_RANK_PROFILE,
      rewardsState: DEFAULT_REWARDS_STATE,
      seasonProfile: { xp: 3400, claimedMilestoneLevels: [2, 5] },
      avatar: DEFAULT_AVATAR,
      updatedAt: 200,
    },
  );
  assert.equal(merged.seasonProfile?.xp, 3400);
  assert.deepEqual(merged.seasonProfile?.claimedMilestoneLevels, [2, 5]);
});



