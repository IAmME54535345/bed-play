import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { WebSocket, WebSocketServer } from 'ws';
import { register as registerTsx } from 'tsx/esm/api';

// Enable extensionless TS imports from src/game/* even when launched via `node server.ts`.
try {
  registerTsx();
} catch {
  // Already registered under `tsx server.ts`.
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);

async function bootstrap() {
  const [
    { DEFAULT_AVATAR, getMinecraftBotSkin, pickRandomBotName, sanitizeAvatarConfig },
    { BUILTIN_KITS },
    { BASE_Y, buildArenaMap, GAME_MODES, inBounds, MAP_THEMES, voxelKey },
    {
      generateRoomCode,
      normalizeRoomCode,
      sanitizeChatText,
      sanitizePlayerName,
    },
    {
      applyDamageToActor,
      blockKindFromSlot,
      canPlaceVoxelAt,
      checkVictoryCondition,
      computeBowDamage,
      computeMeleeDamage,
      createActorFromKit,
      destroyBed,
      getKitCooldown,
      getMatchProgression,
      getTeamSpawnOffset,
      handleActorDeath,
      hasActorMeleeLineOfSight,
      isActorAtAnyBase,
      MATCH_DURATION_SECONDS,
      placeVoxelAt,
      resolveTimeoutWinner,
      stepActorRegeneration,
      syncOreHotbarSlots,
      swapHotbarSlots,
    },
    { addHotbarItem, purchaseShopItem, purchaseTeamTrap, purchaseTeamUpgrade, SHOP_ITEMS },
  ] = await Promise.all([
    import('./src/game/avatar'),
    import('./src/game/kits'),
    import('./src/game/map'),
    import('./src/game/netProtocol'),
    import('./src/game/rules'),
    import('./src/game/shop'),
  ]);

  type AvatarConfig = import('./src/game/avatar').AvatarConfig;
  type ClientToServerMsg = import('./src/game/netProtocol').ClientToServerMsg;
  type NetActorState = import('./src/game/netProtocol').NetActorState;
  type RoomChatMessage = import('./src/game/netProtocol').RoomChatMessage;
  type RoomMemberInfo = import('./src/game/netProtocol').RoomMemberInfo;
  type RoomSummary = import('./src/game/netProtocol').RoomSummary;
  type RoomVisibility = import('./src/game/netProtocol').RoomVisibility;
  type ServerToClientMsg = import('./src/game/netProtocol').ServerToClientMsg;
  type Actor = import('./src/game/types').Actor;
  type BlockKind = import('./src/game/types').BlockKind;
  type GameMode = import('./src/game/types').GameMode;
  type GeneratorNode = import('./src/game/types').GeneratorNode;
  type KitConfig = import('./src/game/types').KitConfig;
  type MapThemeId = import('./src/game/types').MapThemeId;
  type Projectile = import('./src/game/types').Projectile;
  type ResourceDrop = import('./src/game/types').ResourceDrop;
  type TeamId = import('./src/game/types').TeamId;
  type TeamState = import('./src/game/types').TeamState;
  type TntEntity = import('./src/game/types').TntEntity;
  type VoxelBlock = import('./src/game/types').VoxelBlock;

  function sanitizeMode(raw: unknown): GameMode {
    return raw === '1v1' || raw === '2v2' || raw === '3v3' || raw === '4v4' ? raw : 'solo';
  }

  function sanitizeMapTheme(raw: unknown, mode: GameMode): MapThemeId {
    if (typeof raw === 'string' && raw in MAP_THEMES) {
      return raw as MapThemeId;
    }
    return GAME_MODES[mode].defaultMap;
  }

  function sanitizeKit(raw: unknown): KitConfig {
    const fallback = BUILTIN_KITS[0];
    if (!raw || typeof raw !== 'object') return fallback;
    const obj = raw as Partial<KitConfig>;
    const byId = typeof obj.id === 'string' ? BUILTIN_KITS.find((k) => k.id === obj.id) : undefined;
    if (byId) return byId;
    const validPassives = new Set([
      'rage_blade',
      'bulk_builder',
      'eagle_eye',
      'ember_ward',
      'shadow_step',
      'forge_overclock',
      'vampiric_strikes',
    ]);
    const validActives = new Set([
      'leap_slam',
      'instant_bridge',
      'arrow_volley',
      'fireball_volley',
      'blink_step',
      'healing_totem',
      'shockwave_push',
    ]);
    const validStarters = new Set([
      'iron_blade',
      'builder_pack',
      'archer_pack',
      'pyro_pack',
      'pearl_pack',
      'chain_pack',
    ]);
    return {
      id: typeof obj.id === 'string' ? obj.id.slice(0, 32) : fallback.id,
      name: sanitizePlayerName(String(obj.name || fallback.name)),
      tagline: String(obj.tagline || fallback.tagline).slice(0, 64),
      accentColor: /^#[0-9a-fA-F]{6}$/.test(String(obj.accentColor))
        ? String(obj.accentColor)
        : fallback.accentColor,
      iconKey: fallback.iconKey,
      passive: validPassives.has(String(obj.passive))
        ? (obj.passive as KitConfig['passive'])
        : fallback.passive,
      active: validActives.has(String(obj.active))
        ? (obj.active as KitConfig['active'])
        : fallback.active,
      starter: validStarters.has(String(obj.starter))
        ? (obj.starter as KitConfig['starter'])
        : fallback.starter,
    };
  }

  interface ClientSession {
    id: string;
    ws: WebSocket;
    roomCode: string | null;
    name: string;
    kit: KitConfig;
    avatar: AvatarConfig;
  }

  interface RoomMember {
    client: ClientSession;
    team: TeamId;
  }

  interface PlayerStats {
    kills: number;
    finalKills: number;
    bedsBroken: number;
    blocksPlaced: number;
    deaths: number;
  }

  class ServerMatch {
    public mode: GameMode;
    public mapTheme: MapThemeId;
    public mapWidth: number;
    public mapDepth: number;
    public centerX: number;
    public centerZ: number;
    public activeTeams: TeamId[];
    public voxels: Map<string, VoxelBlock>;
    public baseRects: Array<{ id: TeamId; x: number; z: number; w: number; d: number }>;
    public teams: Record<TeamId, TeamState>;
    public generators: GeneratorNode[];
    public drops: ResourceDrop[] = [];
    public actors: Actor[] = [];
    public projectiles: Projectile[] = [];
    public tnts: TntEntity[] = [];
    public actorAvatars = new Map<string, AvatarConfig>();
    public actorStats = new Map<string, PlayerStats>();
    public selfDirty = new Set<string>();
    public matchTime = 0;
    public nextId = 1;
    public ended = false;
    private lastDiamondTier = 1;
    private lastEmeraldTier = 1;
    private bedsAutoBroken = false;
    private suddenDeathTimer = 0;
    private selfSyncAccum = 0;
    private interval: NodeJS.Timeout | null = null;

    constructor(
      private room: RoomInstance,
      members: RoomMember[],
      fillWithBots: boolean,
    ) {
      const arena = buildArenaMap(room.mode, room.mapTheme);
      this.mode = arena.mode;
      this.mapTheme = arena.mapTheme;
      this.mapWidth = arena.mapWidth;
      this.mapDepth = arena.mapDepth;
      this.centerX = arena.centerX;
      this.centerZ = arena.centerZ;
      this.activeTeams = [...arena.activeTeams];
      this.voxels = arena.voxels;
      this.baseRects = arena.baseRects;
      this.teams = arena.teams;
      this.generators = arena.generators;

      const teamCounts: Record<TeamId, number> = { red: 0, blue: 0, green: 0, yellow: 0, purple: 0 };
      const occupiedTeams = new Set<TeamId>();
      for (const m of members) {
        occupiedTeams.add(m.team);
        const idx = teamCounts[m.team]++;
        const sp = this.teams[m.team].spawnTile;
        const off = getTeamSpawnOffset(idx, sp, this.centerX, this.centerZ);
        const actor = createActorFromKit(
          m.client.id,
          m.client.name,
          m.team,
          false,
          m.client.kit,
          sp,
          this.centerX,
          this.centerZ,
        );
        actor.x += off.dx;
        actor.z += off.dz;
        this.actors.push(actor);
        this.actorAvatars.set(actor.id, m.client.avatar);
        this.actorStats.set(actor.id, {
          kills: 0,
          finalKills: 0,
          bedsBroken: 0,
          blocksPlaced: 0,
          deaths: 0,
        });
      }

      const shouldSpawnBots = this.mode !== '1v1' && (fillWithBots || occupiedTeams.size <= 1);
      const botKits = [BUILTIN_KITS[0], BUILTIN_KITS[1], BUILTIN_KITS[3], BUILTIN_KITS[2]];
      const botPolicies: Array<Actor['policy']> = ['rusher', 'juggernaut', 'saboteur', 'rusher'];

      const usedBotNames = new Set<string>(this.actors.map((a) => a.name));

      for (const teamId of this.activeTeams) {
        const humanCount = teamCounts[teamId];
        if (!shouldSpawnBots && humanCount === 0) {
          destroyBed(this.teams, this.voxels, teamId);
          this.teams[teamId].eliminated = true;
          continue;
        }
        if (!shouldSpawnBots) continue;

        const targetPerTeam = this.mode === 'solo' ? (humanCount > 0 ? humanCount : 1) : arena.playersPerTeam;
        for (let slot = humanCount; slot < targetPerTeam; slot++) {
          const sp = this.teams[teamId].spawnTile;
          const off = getTeamSpawnOffset(slot, sp, this.centerX, this.centerZ);
          const botId = slot === 0 ? `bot_${teamId}` : `bot_${teamId}_${slot}`;
          const botName = pickRandomBotName(usedBotNames);
          const bot = createActorFromKit(
            botId,
            botName,
            teamId,
            false,
            botKits[(slot + (teamId === 'blue' ? 1 : 0)) % botKits.length],
            this.teams[teamId].spawnTile,
            this.centerX,
            this.centerZ,
          );
          bot.x += off.dx;
          bot.z += off.dz;
          bot.policy = botPolicies[(slot + (teamId === 'blue' ? 1 : 0)) % botPolicies.length];
          bot.aiState = slot % 2 === 0 ? 'gather' : 'defend';
          bot.aiTimer = 2.0 + slot * 0.6;
          this.actors.push(bot);
        }
      }
    }

    public start(): void {
      const actorDtos = this.actors.map((a) => this.toActorDto(a));
      const teamDtos = this.toTeamDtos();
      for (const m of this.room.members) {
        const selfActor = this.actors.find((a) => a.id === m.client.id)!;
        this.sendTo(m.client, {
          type: 'match:started',
          init: {
            roomCode: this.room.code,
            mode: this.mode,
            mapTheme: this.mapTheme,
            selfId: m.client.id,
            localTeam: m.team,
            actors: actorDtos,
            teams: teamDtos,
            selfWallet: { ...selfActor.wallet },
            selfHotbar: selfActor.hotbar.map((s) => (s ? { ...s } : null)),
            selfSelectedSlot: selfActor.selectedSlot,
          },
        });
      }

      this.interval = setInterval(() => this.step(0.05), 50);
    }

    public stop(): void {
      if (this.interval) {
        clearInterval(this.interval);
        this.interval = null;
      }
      this.ended = true;
    }

    private sendTo(client: ClientSession, msg: ServerToClientMsg): void {
      if (client.ws.readyState === WebSocket.OPEN) {
        client.ws.send(JSON.stringify(msg));
      }
    }

    private broadcast(msg: ServerToClientMsg): void {
      const raw = JSON.stringify(msg);
      for (const m of this.room.members) {
        if (m.client.ws.readyState === WebSocket.OPEN) {
          m.client.ws.send(raw);
        }
      }
    }

    private toActorDto(a: Actor): NetActorState {
      return {
        id: a.id,
        name: a.name,
        team: a.team,
        isBot: a.id.startsWith('bot_') || a.policy === 'golem',
        policy: a.policy,
        avatar: this.actorAvatars.get(a.id),
        kit: a.kit,
        x: a.x,
        y: a.y,
        z: a.z,
        vx: a.vx,
        vy: a.vy,
        vz: a.vz,
        yaw: a.yaw,
        pitch: a.pitch,
        sprinting: a.sprinting,
        sneaking: a.sneaking,
        blocking: a.blocking,
        alive: a.alive,
        hp: Math.round(a.hp),
        maxHp: a.maxHp,
        shieldHp: Math.round(a.shieldHp),
        respawnTimer: Number(a.respawnTimer.toFixed(1)),
        invulnTimer: Number(a.invulnTimer.toFixed(2)),
        hitFlashTimer: Number(a.hitFlashTimer.toFixed(2)),
        attackSwingTimer: Number(a.attackSwingTimer.toFixed(2)),
        useAnimTimer: Number((a.useAnimTimer ?? 0).toFixed(2)),
        consumeAnimTimer: Number((a.consumeAnimTimer ?? 0).toFixed(2)),
        bowDrawProgress: Number((a.bowDrawProgress ?? 0).toFixed(2)),
        armorTier: a.armorTier,
        swordTier: a.swordTier,
        pickTier: a.pickTier,
        axeTier: a.axeTier,
        hasShears: a.hasShears,
        selectedSlot: a.selectedSlot,
        heldKind: a.hotbar[a.selectedSlot]?.kind,
        speedBoostTimer: Math.ceil(a.speedBoostTimer),
        jumpBoostTimer: Math.ceil(a.jumpBoostTimer),
        invisTimer: Math.ceil(a.invisTimer),
        miningFatigueTimer: Math.ceil(a.miningFatigueTimer),
        magicMilkTimer: Math.ceil(a.magicMilkTimer),
        slowTimer: Math.ceil(a.slowTimer),
        regenTimer: Math.ceil(a.regenTimer),
        kitCooldown: Number(a.kitCooldown.toFixed(1)),
        kitMaxCooldown: a.kitMaxCooldown,
        rageStacks: a.rageStacks,
      };
    }

    private toTeamDtos() {
      return this.activeTeams.map((id) => ({
        id,
        bedAlive: this.teams[id].bedAlive,
        eliminated: this.teams[id].eliminated,
        upgrades: { ...this.teams[id].upgrades },
        traps: [...this.teams[id].traps],
      }));
    }

    public removeHuman(clientId: string): void {
      const actor = this.actors.find((a) => a.id === clientId);
      this.actors = this.actors.filter((a) => a.id !== clientId);
      if (!actor || this.ended) return;

      const remainingTeammates = this.actors.filter(
        (a) => a.team === actor.team && a.policy !== 'golem',
      );
      if (remainingTeammates.length === 0 && !this.teams[actor.team].eliminated) {
        destroyBed(this.teams, this.voxels, actor.team);
        this.teams[actor.team].eliminated = true;
      }
      this.broadcast({
        type: 'match:killed',
        victimId: actor.id,
        victimName: actor.name,
        victimTeam: actor.team,
        cause: 'disconnected',
        finalKill: remainingTeammates.length === 0,
      });

      const aliveTeams = this.activeTeams
        .map((id) => this.teams[id])
        .filter((t) => !t.eliminated);
      if (aliveTeams.length <= 1) {
        const winner = aliveTeams[0] ?? null;
        this.stop();
        this.room.inMatch = false;
        this.room.match = null;
        this.broadcast({
          type: 'match:over',
          winnerTeam: winner ? winner.id : null,
          winnerName: winner ? winner.name : 'Draw',
        });
        this.room.broadcastRoomState();
      }
    }

    public handleClientMessage(client: ClientSession, msg: ClientToServerMsg): void {
      if (this.ended) return;
      const actor = this.actors.find((a) => a.id === client.id);
      if (!actor) return;

      switch (msg.type) {
        case 'match:pose': {
          if (!actor.alive) return;
          const p = msg.pose;
          if (
            !Number.isFinite(p.x) ||
            !Number.isFinite(p.y) ||
            !Number.isFinite(p.z) ||
            !Number.isFinite(p.yaw) ||
            !Number.isFinite(p.pitch)
          ) {
            return;
          }
          // Reject impossible teleports while allowing normal jumps, pearls, and knockback.
          if (Math.hypot(p.x - actor.x, p.z - actor.z) <= 12 && Math.abs(p.y - actor.y) <= 10) {
            actor.x = Math.max(-6, Math.min(this.mapWidth + 6, p.x));
            actor.y = Math.max(-6, Math.min(34, p.y));
            actor.z = Math.max(-6, Math.min(this.mapDepth + 6, p.z));
          }
          actor.vx = Math.max(-25, Math.min(25, Number(p.vx) || 0));
          actor.vy = Math.max(-35, Math.min(25, Number(p.vy) || 0));
          actor.vz = Math.max(-25, Math.min(25, Number(p.vz) || 0));
          actor.yaw = p.yaw;
          actor.pitch = Math.max(-1.5, Math.min(1.5, p.pitch));
          actor.sprinting = Boolean(p.sprinting);
          actor.sneaking = Boolean(p.sneaking);
          actor.blocking = Boolean(p.blocking);
          actor.selectedSlot = Math.max(0, Math.min(8, Math.floor(p.selectedSlot || 0)));
          actor.bowDrawProgress = Math.max(0, Math.min(1, Number(p.bowDrawProgress) || 0));
          if (p.swinging) actor.attackSwingTimer = Math.max(actor.attackSwingTimer, 0.14);
          break;
        }
        case 'match:place_block': {
          if (!actor.alive) return;
          const slotIdx = Math.max(0, Math.min(8, Math.floor(msg.slot)));
          const slot = actor.hotbar[slotIdx];
          if (!slot || slot.count <= 0) return;
          const expectedKind = blockKindFromSlot(slot.kind);
          if (!expectedKind || expectedKind !== msg.kind) return;
          const dist = Math.hypot(actor.x - (msg.x + 0.5), actor.z - (msg.z + 0.5));
          if (dist > 6.5 || Math.abs(actor.y + 1 - msg.y) > 6.5) return;
          if (placeVoxelAt(this.voxels, this.teams, msg.x, msg.y, msg.z, expectedKind, actor.team, this.mapWidth, this.mapDepth)) {
            this.consumeSlot(actor, slotIdx);
            const st = this.actorStats.get(actor.id);
            if (st) st.blocksPlaced += 1;
            this.selfDirty.add(actor.id);
            this.broadcast({
              type: 'match:block_placed',
              x: msg.x,
              y: msg.y,
              z: msg.z,
              kind: expectedKind,
              owner: actor.team,
            });
          }
          break;
        }
        case 'match:place_popup_tower': {
          if (!actor.alive) return;
          const slotIdx = Math.max(0, Math.min(8, Math.floor(msg.slot)));
          const slot = actor.hotbar[slotIdx];
          if (!slot || slot.kind !== 'popup_tower' || slot.count <= 0) return;
          const cx = Math.floor(msg.cx);
          const by = Math.floor(msg.by);
          const cz = Math.floor(msg.cz);
          if (Math.hypot(actor.x - (cx + 0.5), actor.z - (cz + 0.5)) > 6.5) return;
          let count = 0;
          for (let h = 0; h < 4; h++) {
            for (let dz = -1; dz <= 1; dz++) {
              for (let dx = -1; dx <= 1; dx++) {
                const isEdge = Math.abs(dx) === 1 || Math.abs(dz) === 1;
                if (!isEdge) continue;
                if (h === 0 && dz === -Math.round(msg.fdz) && dx === -Math.round(msg.fdx)) continue;
                if (h === 3 && (Math.abs(dx) + Math.abs(dz)) % 2 === 1) continue;
                if (placeVoxelAt(this.voxels, this.teams, cx + dx, by + h, cz + dz, 'wool', actor.team, this.mapWidth, this.mapDepth)) {
                  count++;
                  this.broadcast({
                    type: 'match:block_placed',
                    x: cx + dx,
                    y: by + h,
                    z: cz + dz,
                    kind: 'wool',
                    owner: actor.team,
                  });
                }
              }
            }
            if (h < 3 && placeVoxelAt(this.voxels, this.teams, cx, by + h, cz, 'ladder', actor.team, this.mapWidth, this.mapDepth)) {
              this.broadcast({
                type: 'match:block_placed',
                x: cx,
                y: by + h,
                z: cz,
                kind: 'ladder',
                owner: actor.team,
              });
            }
          }
          if (count > 0) {
            this.consumeSlot(actor, slotIdx);
            const st = this.actorStats.get(actor.id);
            if (st) st.blocksPlaced += count;
            this.selfDirty.add(actor.id);
          }
          break;
        }
        case 'match:mine_break': {
          if (!actor.alive) return;
          const key = voxelKey(msg.x, msg.y, msg.z);
          const blk = this.voxels.get(key);
          if (!blk || blk.protectedMap) return;
          const dist = Math.hypot(actor.x - (msg.x + 0.5), actor.z - (msg.z + 0.5));
          if (dist > 6.5 || Math.abs(actor.y + 1 - msg.y) > 6.5) return;
          if (blk.bedTeam) {
            if (blk.bedTeam === actor.team) return;
            this.breakTeamBed(blk.bedTeam, actor);
          } else {
            this.voxels.delete(key);
            this.broadcast({
              type: 'match:block_broken',
              x: msg.x,
              y: msg.y,
              z: msg.z,
              kind: blk.kind,
            });
          }
          break;
        }
        case 'match:melee': {
          if (!actor.alive || actor.attackCooldown > 0.04) return;
          const target = this.actors.find((a) => a.id === msg.targetId);
          if (!target || !target.alive || target.team === actor.team) return;
          const dist = Math.hypot(target.x - actor.x, target.z - actor.z);
          if (dist > 5.0 || Math.abs(target.y - actor.y) > 3.5) return;
          if (!hasActorMeleeLineOfSight(this.voxels, actor, target, this.mapWidth, this.mapDepth)) return;
          actor.attackCooldown = 0.2;
          actor.attackSwingTimer = 0.16;
          const slot = actor.hotbar[actor.selectedSlot];
          const usingKb = Boolean(msg.usingKb) && slot?.kind === 'knockback_stick';
          const dmg = computeMeleeDamage(actor, target, this.teams[actor.team], this.teams[target.team], {
            usingKnockbackStick: usingKb,
            isCrit: Boolean(msg.isCrit),
          });
          const knock = usingKb ? 12.5 : actor.sprinting ? 8.8 : 6.2;
          this.damageAndKnock(actor, target, dmg, knock, Boolean(msg.isCrit));
          if (actor.kit.passive === 'vampiric_strikes') {
            actor.hp = Math.min(actor.maxHp, actor.hp + 4);
            this.selfDirty.add(actor.id);
          }
          break;
        }
        case 'match:fire_proj': {
          if (!actor.alive) return;
          const slotIdx = Math.max(0, Math.min(8, Math.floor(msg.slot)));
          const slot = actor.hotbar[slotIdx];
          if (msg.kind === 'arrow') {
            if (!slot || slot.kind !== 'void_bow' || actor.attackCooldown > 0.04) return;
            const arrowIdx = actor.hotbar.findIndex((s) => s?.kind === 'arrow' && s.count > 0);
            if (arrowIdx === -1 && actor.kit.passive !== 'eagle_eye') return;
            if (arrowIdx !== -1) this.consumeSlot(actor, arrowIdx);
            const charge = Math.max(0, Math.min(1, Number(msg.charge) || 0.75));
            const powerScale = 0.72 + charge * 0.48;
            actor.attackCooldown = actor.kit.passive === 'eagle_eye' ? 0.28 : 0.4;
            this.spawnProjectile(
              'arrow',
              actor,
              msg.yaw,
              msg.pitch,
              24 + powerScale * 8,
              Math.round(computeBowDamage(actor) * powerScale),
              2.0,
            );
            this.selfDirty.add(actor.id);
          } else if (msg.kind === 'fireball' && slot?.kind === 'fireball' && slot.count > 0) {
            this.consumeSlot(actor, slotIdx);
            this.spawnProjectile('fireball', actor, msg.yaw, msg.pitch, 18, 28, 2.8);
            this.selfDirty.add(actor.id);
          } else if (msg.kind === 'pearl' && slot?.kind === 'ender_pearl' && slot.count > 0) {
            this.consumeSlot(actor, slotIdx);
            this.spawnProjectile('pearl', actor, msg.yaw, msg.pitch, 21, 0, 1.8);
            this.selfDirty.add(actor.id);
          } else if (msg.kind === 'bridge_egg' && slot?.kind === 'bridge_egg' && slot.count > 0) {
            this.consumeSlot(actor, slotIdx);
            this.spawnProjectile('bridge_egg', actor, msg.yaw, msg.pitch, 15, 0, 1.5);
            this.selfDirty.add(actor.id);
          }
          break;
        }
        case 'match:place_tnt': {
          if (!actor.alive) return;
          const slotIdx = Math.max(0, Math.min(8, Math.floor(msg.slot)));
          const slot = actor.hotbar[slotIdx];
          if (!slot || slot.kind !== 'tnt' || slot.count <= 0) return;
          if (Math.hypot(actor.x - msg.x, actor.z - msg.z) > 6.8) return;
          this.consumeSlot(actor, slotIdx);
          this.tnts.push({
            id: this.nextId++,
            team: actor.team,
            ownerId: actor.id,
            x: msg.x,
            y: msg.y,
            z: msg.z,
            vy: 0,
            fuse: 2.2,
            maxFuse: 2.2,
          });
          this.selfDirty.add(actor.id);
          break;
        }
        case 'match:spawn_golem': {
          if (!actor.alive) return;
          const slotIdx = Math.max(0, Math.min(8, Math.floor(msg.slot)));
          const slot = actor.hotbar[slotIdx];
          if (!slot || slot.kind !== 'golem_egg' || slot.count <= 0) return;
          this.consumeSlot(actor, slotIdx);
          const golem = createActorFromKit(
            `bot_golem_${this.nextId++}`,
            'Iron Golem',
            actor.team,
            false,
            BUILTIN_KITS[5],
            this.teams[actor.team].bedFoot,
            this.centerX,
            this.centerZ,
          );
          golem.policy = 'golem';
          golem.maxHp = 180;
          golem.hp = 180;
          golem.radius = 0.48;
          golem.height = 2.4;
          golem.x = msg.x;
          golem.y = msg.y;
          golem.z = msg.z;
          this.actors.push(golem);
          this.selfDirty.add(actor.id);
          break;
        }
        case 'match:consume': {
          if (!actor.alive) return;
          const slotIdx = Math.max(0, Math.min(8, Math.floor(msg.slot)));
          const slot = actor.hotbar[slotIdx];
          if (!slot || slot.count <= 0) return;
          if (slot.kind === 'golden_apple') {
            actor.hp = Math.min(actor.maxHp, actor.hp + 40);
            actor.shieldHp = Math.min(30, actor.shieldHp + 20);
            actor.regenTimer = Math.max(actor.regenTimer, 6.0);
            actor.consumeAnimTimer = 0.34;
            this.consumeSlot(actor, slotIdx);
            this.selfDirty.add(actor.id);
          } else if (slot.kind === 'potion_speed') {
            actor.speedBoostTimer = Math.max(actor.speedBoostTimer, 45);
            actor.consumeAnimTimer = 0.34;
            this.consumeSlot(actor, slotIdx);
            this.selfDirty.add(actor.id);
          } else if (slot.kind === 'potion_jump') {
            actor.jumpBoostTimer = Math.max(actor.jumpBoostTimer, 45);
            actor.consumeAnimTimer = 0.34;
            this.consumeSlot(actor, slotIdx);
            this.selfDirty.add(actor.id);
          } else if (slot.kind === 'potion_invis') {
            actor.invisTimer = Math.max(actor.invisTimer, 30);
            actor.consumeAnimTimer = 0.34;
            this.consumeSlot(actor, slotIdx);
            this.selfDirty.add(actor.id);
          } else if (slot.kind === 'magic_milk') {
            actor.magicMilkTimer = Math.max(actor.magicMilkTimer, 30);
            actor.consumeAnimTimer = 0.34;
            this.consumeSlot(actor, slotIdx);
            this.selfDirty.add(actor.id);
          }
          break;
        }
        case 'match:kit_active': {
          if (!actor.alive || actor.kitCooldown > 0.05) return;
          actor.kitCooldown = getKitCooldown(actor.kit.active);
          const cp = Math.cos(msg.pitch);
          const dx = -Math.sin(msg.yaw) * cp;
          const dy = Math.sin(msg.pitch);
          const dz = -Math.cos(msg.yaw) * cp;

          switch (actor.kit.active) {
            case 'leap_slam': {
              this.sendTo(client, {
                type: 'match:damaged',
                targetId: actor.id,
                damage: 0,
                knockVx: dx * 11.5,
                knockVy: 6.2,
                knockVz: dz * 11.5,
                isCrit: false,
              });
              for (const other of this.actors) {
                if (other.team === actor.team || !other.alive) continue;
                if (Math.hypot(other.x - actor.x, other.z - actor.z) < 4.2) {
                  this.damageAndKnock(actor, other, 22, 9.5, false);
                }
              }
              break;
            }
            case 'instant_bridge': {
              const fdx = -Math.sin(msg.yaw);
              const fdz = -Math.cos(msg.yaw);
              const by = Math.floor(actor.y - 0.5);
              let placed = 0;
              for (let s = 1; s <= 5; s++) {
                const bx = Math.floor(actor.x + fdx * s);
                const bz = Math.floor(actor.z + fdz * s);
                if (inBounds(bx, by, bz, this.mapWidth, this.mapDepth) && !this.voxels.has(voxelKey(bx, by, bz))) {
                  this.voxels.set(voxelKey(bx, by, bz), {
                    kind: 'wool',
                    hp: 24,
                    maxHp: 24,
                    owner: actor.team,
                  });
                  placed++;
                  this.broadcast({
                    type: 'match:block_placed',
                    x: bx,
                    y: by,
                    z: bz,
                    kind: 'wool',
                    owner: actor.team,
                  });
                }
              }
              const st = this.actorStats.get(actor.id);
              if (st) st.blocksPlaced += placed;
              break;
            }
            case 'arrow_volley': {
              const dmg = computeBowDamage(actor);
              for (const off of [-0.14, 0, 0.14]) {
                this.spawnProjectile('arrow', actor, msg.yaw + off, msg.pitch, 28, dmg, 1.8);
              }
              break;
            }
            case 'fireball_volley': {
              this.spawnProjectile('fireball', actor, msg.yaw, msg.pitch, 19, 28, 2.6);
              break;
            }
            case 'blink_step': {
              for (let dist = 6.0; dist >= 1.5; dist -= 0.75) {
                const tx = actor.x + dx * dist;
                const tz = actor.z + dz * dist;
                const ty = Math.max(BASE_Y, Math.round(actor.y + dy * dist));
                if (inBounds(Math.floor(tx), ty, Math.floor(tz), this.mapWidth, this.mapDepth) && !this.collidesVoxelBox(tx, ty, tz, actor.radius, actor.height)) {
                  actor.x = tx;
                  actor.y = ty;
                  actor.z = tz;
                  actor.speedBoostTimer = Math.max(actor.speedBoostTimer, 2.0);
                  this.broadcast({ type: 'match:teleport', targetId: actor.id, x: tx, y: ty, z: tz });
                  break;
                }
              }
              break;
            }
            case 'healing_totem': {
              actor.hp = Math.min(actor.maxHp, actor.hp + 32);
              actor.shieldHp = Math.min(30, actor.shieldHp + 12);
              actor.regenTimer = Math.max(actor.regenTimer, 5.0);
              break;
            }
            case 'shockwave_push': {
              for (const other of this.actors) {
                if (other.team === actor.team || !other.alive) continue;
                if (Math.hypot(other.x - actor.x, other.z - actor.z) < 4.5) {
                  this.damageAndKnock(actor, other, 12, 12.0, false);
                }
              }
              break;
            }
          }
          this.selfDirty.add(actor.id);
          break;
        }
        case 'match:shop_buy': {
          if (!isActorAtAnyBase(actor, this.baseRects, this.teams)) {
            this.sendTo(client, { type: 'error', message: 'You can only use the Item Shop at a base!' });
            return;
          }
          const item = SHOP_ITEMS.find((i) => i.id === msg.itemId);
          if (!item) return;
          const res = purchaseShopItem(actor, item);
          if (res.ok) {
            this.selfDirty.add(actor.id);
          } else {
            this.sendTo(client, { type: 'error', message: res.reason || 'Purchase failed' });
          }
          break;
        }
        case 'match:upgrade_buy': {
          if (!isActorAtAnyBase(actor, this.baseRects, this.teams)) {
            this.sendTo(client, { type: 'error', message: 'You can only use Team Upgrades at a base!' });
            return;
          }
          const team = this.teams[actor.team];
          const res = purchaseTeamUpgrade(
            actor.wallet,
            team.upgrades,
            msg.upgradeId as keyof TeamState['upgrades'],
          );
          if (res.ok) {
            syncOreHotbarSlots(actor);
            this.selfDirty.add(actor.id);
            this.broadcast({
              type: 'match:feed',
              text: `${team.name} unlocked ${msg.upgradeId.replace('_', ' ')} Tier ${res.newTier}!`,
              color: '#38bdf8',
            });
          }
          break;
        }
        case 'match:trap_buy': {
          if (!isActorAtAnyBase(actor, this.baseRects, this.teams)) {
            this.sendTo(client, { type: 'error', message: 'You can only buy Base Traps at a base!' });
            return;
          }
          const team = this.teams[actor.team];
          const res = purchaseTeamTrap(actor.wallet, team, msg.trapId);
          if (res.ok) {
            syncOreHotbarSlots(actor);
            this.selfDirty.add(actor.id);
            this.broadcast({
              type: 'match:feed',
              text: `${team.name} armed a Base Trap (${team.traps.length}/3)!`,
              color: '#38bdf8',
            });
          }
          break;
        }
        case 'match:swap_slot': {
          if (swapHotbarSlots(actor, msg.from, msg.to)) {
            this.selfDirty.add(actor.id);
          }
          break;
        }
      }
    }

    private consumeSlot(actor: Actor, idx: number): void {
      const slot = actor.hotbar[idx];
      if (!slot) return;
      slot.count -= 1;
      if (slot.count <= 0) {
        actor.hotbar[idx] = null;
        if (actor.selectedSlot === idx) actor.selectedSlot = 0;
      }
    }

    private spawnProjectile(
      kind: Projectile['kind'],
      owner: Actor,
      yaw: number,
      pitch: number,
      speed: number,
      damage: number,
      maxLife: number,
    ): void {
      const cp = Math.cos(pitch);
      const dx = -Math.sin(yaw) * cp;
      const dy = Math.sin(pitch);
      const dz = -Math.cos(yaw) * cp;
      this.projectiles.push({
        id: this.nextId++,
        kind,
        ownerId: owner.id,
        team: owner.team,
        x: owner.x + dx * 0.75,
        y: owner.y + 1.45 + dy * 0.5,
        z: owner.z + dz * 0.75,
        vx: dx * speed,
        vy: dy * speed + (kind === 'pearl' || kind === 'bridge_egg' ? 2.5 : 0),
        vz: dz * speed,
        life: maxLife,
        maxLife,
        damage,
      });
    }

    private step(dt: number): void {
      if (this.ended) return;
      this.matchTime += dt;
      this.stepProgression(dt);
      this.stepGenerators(dt);
      this.stepActors(dt);
      this.stepProjectiles(dt);
      this.stepTnts(dt);

      this.broadcast({
        type: 'match:state',
        state: {
          matchTime: Math.floor(this.matchTime),
          actors: this.actors.map((a) => this.toActorDto(a)),
          teams: this.toTeamDtos(),
          drops: this.drops.map((d) => ({
            id: d.id,
            x: Number(d.x.toFixed(2)),
            y: Number(d.y.toFixed(2)),
            z: Number(d.z.toFixed(2)),
            type: d.type,
            amount: d.amount,
          })),
          projectiles: this.projectiles.map((p) => ({
            id: p.id,
            kind: p.kind,
            ownerId: p.ownerId,
            team: p.team,
            x: Number(p.x.toFixed(2)),
            y: Number(p.y.toFixed(2)),
            z: Number(p.z.toFixed(2)),
            vx: Number(p.vx.toFixed(2)),
            vy: Number(p.vy.toFixed(2)),
            vz: Number(p.vz.toFixed(2)),
          })),
          tnts: this.tnts.map((t) => ({
            id: t.id,
            team: t.team,
            ownerId: t.ownerId,
            x: Number(t.x.toFixed(2)),
            y: Number(t.y.toFixed(2)),
            z: Number(t.z.toFixed(2)),
            fuse: Number(t.fuse.toFixed(2)),
            maxFuse: t.maxFuse,
          })),
        },
      });

      this.selfSyncAccum += dt;
      if (this.selfSyncAccum >= 0.25 || this.selfDirty.size > 0) {
        const pushAll = this.selfSyncAccum >= 0.25;
        if (pushAll) this.selfSyncAccum = 0;
        for (const m of this.room.members) {
          if (!pushAll && !this.selfDirty.has(m.client.id)) continue;
          const actor = this.actors.find((a) => a.id === m.client.id);
          if (!actor) continue;
          const st = this.actorStats.get(actor.id) ?? {
            kills: 0,
            finalKills: 0,
            bedsBroken: 0,
            blocksPlaced: 0,
            deaths: 0,
          };
          this.sendTo(m.client, {
            type: 'match:self',
            self: {
              wallet: { ...actor.wallet },
              hotbar: actor.hotbar.map((s) => (s ? { ...s } : null)),
              selectedSlot: actor.selectedSlot,
              armorTier: actor.armorTier,
              swordTier: actor.swordTier,
              pickTier: actor.pickTier,
              axeTier: actor.axeTier,
              hasShears: actor.hasShears,
              hp: Math.round(actor.hp),
              maxHp: actor.maxHp,
              shieldHp: Math.round(actor.shieldHp),
              kitCooldown: Number(actor.kitCooldown.toFixed(1)),
              rageStacks: actor.rageStacks,
              stats: st,
            },
          });
        }
        this.selfDirty.clear();
      }
    }

    private stepProgression(dt: number): void {
      const prog = getMatchProgression(this.matchTime);
      if (prog.diamondTier > this.lastDiamondTier) {
        this.lastDiamondTier = prog.diamondTier;
        this.broadcast({
          type: 'match:alert',
          title: `DIAMOND TIER ${prog.diamondTier === 2 ? 'II' : 'III'}`,
          subtitle: 'Diamond generators upgraded!',
          color: '#38bdf8',
          duration: 2.5,
        });
        this.broadcast({ type: 'match:sound', sound: 'tier' });
      }
      if (prog.emeraldTier > this.lastEmeraldTier) {
        this.lastEmeraldTier = prog.emeraldTier;
        this.broadcast({
          type: 'match:alert',
          title: `EMERALD TIER ${prog.emeraldTier === 2 ? 'II' : 'III'}`,
          subtitle: 'Emerald generators upgraded!',
          color: '#34d399',
          duration: 2.5,
        });
        this.broadcast({ type: 'match:sound', sound: 'tier' });
      }
      if (prog.bedsGone && !this.bedsAutoBroken) {
        this.bedsAutoBroken = true;
        for (const t of Object.values(this.teams)) {
          if (t.bedAlive) {
            destroyBed(this.teams, this.voxels, t.id);
          }
        }
        this.broadcast({
          type: 'match:alert',
          title: 'ALL BEDS DESTROYED!',
          subtitle: 'Final kills active across the arena!',
          color: '#ef4444',
          duration: 3.4,
        });
      }
      if (prog.suddenDeath) {
        this.suddenDeathTimer += dt;
        if (this.suddenDeathTimer >= 6.0) {
          this.suddenDeathTimer = 0;
          const alive = this.actors.filter((a) => a.alive && a.policy !== 'golem');
          if (alive.length > 0) {
            const target = alive[Math.floor(Math.random() * alive.length)];
            this.explodeAt(target.x, target.y + 0.5, target.z, 2.0, 14, 'green', 'sudden_death', false);
          }
        }
      }
      if (this.matchTime >= MATCH_DURATION_SECONDS && !this.ended) {
        this.matchTime = MATCH_DURATION_SECONDS;
        const winnerTeamId = resolveTimeoutWinner(this.teams, this.actors, this.activeTeams);
        const winner = winnerTeamId ? this.teams[winnerTeamId] : null;
        this.stop();
        this.room.inMatch = false;
        this.room.match = null;
        this.broadcast({
          type: 'match:over',
          winnerTeam: winner ? winner.id : null,
          winnerName: winner ? winner.name : 'Draw',
        });
        this.room.broadcastRoomState();
      }
    }

    private stepGenerators(dt: number): void {
      const prog = getMatchProgression(this.matchTime);
      for (const gen of this.generators) {
        let mult = 1;
        if (gen.team) {
          const ft = this.teams[gen.team].upgrades.forge;
          mult = ft === 1 ? 1.5 : ft === 2 ? 2.0 : ft === 3 ? 2.5 : ft >= 4 ? 3.0 : 1;
        } else if (gen.type === 'diamond') {
          mult = prog.diamondTier === 2 ? 1.5 : prog.diamondTier >= 3 ? 2.2 : 1;
        } else if (gen.type === 'emerald') {
          mult = prog.emeraldTier === 2 ? 1.5 : prog.emeraldTier >= 3 ? 2.2 : 1;
        }
        gen.timer -= dt * mult;
        if (gen.timer <= 0) {
          gen.timer = gen.interval;
          const gx = gen.x + 0.5;
          const gz = gen.z + 0.5;
          let total = 0;
          let first: ResourceDrop | null = null;
          for (const d of this.drops) {
            if (d.type === gen.type && Math.hypot(d.x - gx, d.z - gz) < 1.2) {
              total += d.amount;
              if (!first) first = d;
            }
          }
          const cap = gen.type === 'iron' ? 48 : gen.type === 'gold' ? 16 : gen.type === 'diamond' ? 4 : 3;
          if (total < cap) {
            if (first) {
              first.amount += 1;
            } else {
              this.drops.push({
                id: this.nextId++,
                x: gx + (Math.random() - 0.5) * 0.4,
                y: gen.y + 0.25,
                z: gz + (Math.random() - 0.5) * 0.4,
                type: gen.type,
                amount: 1,
                bobPhase: 0,
              });
            }
          }
        }
      }
    }

    private stepActors(dt: number): void {
      for (const actor of [...this.actors]) {
        if (!actor.alive) {
          if (this.teams[actor.team].eliminated || actor.respawnTimer <= 0) continue;
          actor.respawnTimer -= dt;
          if (actor.respawnTimer <= 0) {
            actor.alive = true;
            actor.hp = actor.maxHp;
            actor.shieldHp = 0;
            actor.rageStacks = 0;
            actor.regenTimer = 0;
            actor.outOfCombatTimer = 4.0;
            actor.invulnTimer = 1.5;
            const sp = this.teams[actor.team].spawnTile;
            const teamSlot = this.actors
              .filter((a) => a.team === actor.team && a.policy !== 'golem')
              .findIndex((a) => a.id === actor.id);
            const off = getTeamSpawnOffset(
              Math.max(0, teamSlot),
              sp,
              this.centerX,
              this.centerZ,
            );
            actor.x = sp.x + 0.5 + off.dx;
            actor.y = sp.y;
            actor.z = sp.z + 0.5 + off.dz;
            actor.vx = 0;
            actor.vy = 0;
            actor.vz = 0;
            actor.grounded = true;
            this.selfDirty.add(actor.id);
            if (!actor.id.startsWith('bot_')) {
              this.broadcast({
                type: 'match:teleport',
                targetId: actor.id,
                x: actor.x,
                y: actor.y,
                z: actor.z,
              });
            }
          }
          continue;
        }

        actor.invulnTimer = Math.max(0, actor.invulnTimer - dt);
        actor.hitFlashTimer = Math.max(0, actor.hitFlashTimer - dt);
        actor.hurtCooldown = Math.max(0, actor.hurtCooldown - dt);
        actor.attackCooldown = Math.max(0, actor.attackCooldown - dt);
        actor.attackSwingTimer = Math.max(0, actor.attackSwingTimer - dt);
        actor.useAnimTimer = Math.max(0, (actor.useAnimTimer ?? 0) - dt);
        actor.consumeAnimTimer = Math.max(0, (actor.consumeAnimTimer ?? 0) - dt);
        actor.kitCooldown = Math.max(0, actor.kitCooldown - dt);
        actor.speedBoostTimer = Math.max(0, actor.speedBoostTimer - dt);
        actor.jumpBoostTimer = Math.max(0, actor.jumpBoostTimer - dt);
        actor.invisTimer = Math.max(0, actor.invisTimer - dt);
        actor.miningFatigueTimer = Math.max(0, actor.miningFatigueTimer - dt);
        actor.magicMilkTimer = Math.max(0, actor.magicMilkTimer - dt);
        actor.slowTimer = Math.max(0, actor.slowTimer - dt);

        if (actor.kit.passive === 'eagle_eye') {
          actor.arrowRegenTimer += dt;
          if (actor.arrowRegenTimer >= 4.0) {
            actor.arrowRegenTimer = 0;
            const arrows = actor.hotbar.find((s) => s?.kind === 'arrow');
            if (!arrows || arrows.count < 16) {
              addHotbarItem(actor, 'arrow', 1);
              this.selfDirty.add(actor.id);
            }
          }
        }

        const team = this.teams[actor.team];
        const nearHealPool =
          team.upgrades.heal_pool > 0 &&
          Math.hypot(actor.x - (team.bedFoot.x + 0.5), actor.z - (team.bedFoot.z + 0.5)) < 6.5;
        stepActorRegeneration(actor, nearHealPool, dt);

        // Traps
        if (actor.magicMilkTimer <= 0 && actor.policy !== 'golem') {
          for (const otherTeam of Object.values(this.teams)) {
            if (otherTeam.id === actor.team || otherTeam.traps.length === 0 || otherTeam.eliminated) continue;
            if (otherTeam.trapCooldown > 0) continue;
            const dist = Math.hypot(
              actor.x - (otherTeam.bedFoot.x + 0.5),
              actor.z - (otherTeam.bedFoot.z + 0.5),
            );
            if (dist < 6.2) {
              const trap = otherTeam.traps.shift()!;
              otherTeam.trapCooldown = 10;
              if (trap === 'its_a_trap') actor.slowTimer = 6.0;
              else if (trap === 'miner_fatigue') actor.miningFatigueTimer = 10.0;
              else if (trap === 'counter_offensive') {
                for (const ally of this.actors) {
                  if (ally.team === otherTeam.id && ally.alive) {
                    ally.speedBoostTimer = Math.max(ally.speedBoostTimer, 10);
                    ally.jumpBoostTimer = Math.max(ally.jumpBoostTimer, 10);
                  }
                }
              }
              this.broadcast({
                type: 'match:feed',
                text: `${otherTeam.name}'s ${trap.replace(/_/g, ' ')} triggered!`,
                color: '#38bdf8',
              });
              this.broadcast({ type: 'match:sound', sound: 'trap' });
            }
          }
        }

        // Bot AI + Physics on server for bots & golems
        if (actor.id.startsWith('bot_')) {
          this.stepBot(actor, dt);
        }

        // Drop pickups
        for (let i = this.drops.length - 1; i >= 0; i--) {
          const d = this.drops[i];
          if (Math.hypot(actor.x - d.x, actor.z - d.z) < 1.45 && Math.abs(actor.y - d.y) < 1.9) {
            let amt = d.amount;
            if (actor.kit.passive === 'forge_overclock' && (d.type === 'iron' || d.type === 'gold')) {
              amt = Math.max(amt + 1, Math.ceil(amt * 1.35));
            }
            actor.wallet[d.type] += amt;
            syncOreHotbarSlots(actor);
            this.selfDirty.add(actor.id);
            const ownerMember = this.room.members.find((m) => m.client.id === actor.id);
            if (ownerMember) {
              this.sendTo(ownerMember.client, { type: 'match:sound', sound: 'pickup', extra: d.type });
            }
            this.drops.splice(i, 1);
          }
        }

        if (actor.y < -3.0) {
          this.processKill(actor, undefined, 'fell into the void');
        }
      }

      for (const t of Object.values(this.teams)) {
        if (t.trapCooldown > 0) t.trapCooldown = Math.max(0, t.trapCooldown - dt);
      }
    }

    private collidesVoxelBox(x: number, y: number, z: number, radius: number, height: number): boolean {
      const minX = Math.floor(x - radius);
      const maxX = Math.floor(x + radius);
      const minY = Math.floor(y + 0.0005);
      const maxY = Math.floor(y + height - 0.0005);
      const minZ = Math.floor(z - radius);
      const maxZ = Math.floor(z + radius);
      for (let gy = minY; gy <= maxY; gy++) {
        for (let gz = minZ; gz <= maxZ; gz++) {
          for (let gx = minX; gx <= maxX; gx++) {
            const blk = this.voxels.get(voxelKey(gx, gy, gz));
            if (blk && blk.kind !== 'ladder') return true;
          }
        }
      }
      return false;
    }

    private stepBot(bot: Actor, dt: number): void {
      const team = this.teams[bot.team];
      const policy = bot.policy ?? 'rusher';

      if (policy !== 'golem') {
        if (bot.wallet.iron >= 12 && bot.swordTier === 'wood') {
          purchaseShopItem(bot, SHOP_ITEMS.find((i) => i.id === 'stone_sword')!);
        }
        if (bot.wallet.iron >= 40 && bot.armorTier === 'leather') {
          purchaseShopItem(bot, SHOP_ITEMS.find((i) => i.id === 'chain_armor')!);
        }
        if (bot.wallet.iron >= 4) {
          purchaseShopItem(bot, SHOP_ITEMS.find((i) => i.id === 'wool_16')!);
        }
        bot.aiTimer = (bot.aiTimer ?? 0) - dt;

        const nearEnemy = this.actors
          .filter((a) => a.team !== bot.team && a.alive && a.invisTimer <= 0)
          .map((a) => {
            const d = Math.hypot(a.x - bot.x, a.z - bot.z);
            const los =
              d < 7.5
                ? hasActorMeleeLineOfSight(this.voxels, bot, a, this.mapWidth, this.mapDepth)
                : false;
            return { actor: a, dist: d, score: d + (los ? 0 : 4.0) };
          })
          .sort((a, b) => a.score - b.score)[0]?.actor;

        if (nearEnemy && Math.hypot(nearEnemy.x - bot.x, nearEnemy.z - bot.z) < 7.5) {
          const dist = Math.hypot(nearEnemy.x - bot.x, nearEnemy.z - bot.z);
          const hasLos = hasActorMeleeLineOfSight(this.voxels, bot, nearEnemy, this.mapWidth, this.mapDepth);
          bot.yaw = Math.atan2(-(nearEnemy.x - bot.x), -(nearEnemy.z - bot.z));
          if (hasLos && dist < 2.6 && Math.abs(nearEnemy.y - bot.y) < 1.8) {
            if (bot.attackCooldown <= 0) {
              bot.attackCooldown = 0.65;
              bot.attackSwingTimer = 0.16;
              const dmg = computeMeleeDamage(bot, nearEnemy, team, this.teams[nearEnemy.team]);
              this.damageAndKnock(bot, nearEnemy, dmg, 6.2, false);
            }
          } else {
            this.steerBot(bot, nearEnemy.x, nearEnemy.z, 3.8, dt, true);
          }
        } else if (this.matchTime < 9 || (bot.aiState === 'gather' && (bot.aiTimer ?? 0) > 0)) {
          this.steerBot(bot, team.forgeTile.x + 0.5, team.forgeTile.z + 0.5, 3.5, dt, false);
          if (this.matchTime >= 9 && (bot.aiTimer ?? 0) <= 0) {
            bot.aiState = 'raid_bed';
            bot.aiTimer = 8;
          }
        } else {
          const bedTargets = Object.values(this.teams).filter((t) => t.id !== bot.team && !t.eliminated && t.bedAlive);
          let gx = this.centerX;
          let gz = this.centerZ;
          if (bedTargets.length > 0) {
            bedTargets.sort(
              (a, b) => Math.hypot(a.bedFoot.x - bot.x, a.bedFoot.z - bot.z) - Math.hypot(b.bedFoot.x - bot.x, b.bedFoot.z - bot.z),
            );
            gx = bedTargets[0].bedFoot.x + 0.5;
            gz = bedTargets[0].bedFoot.z + 0.5;
          } else {
            const targetActor = this.actors.find((a) => a.team !== bot.team && a.alive && a.policy !== 'golem');
            if (targetActor) {
              gx = targetActor.x;
              gz = targetActor.z;
            }
          }
          const spd = policy === 'rusher' ? 4.0 : policy === 'juggernaut' ? 3.4 : 3.7;
          this.steerBot(bot, gx, gz, spd, dt, true);
        }
      } else {
        const target = this.actors.find(
          (a) => a.team !== bot.team && a.alive && a.invisTimer <= 0 && Math.hypot(a.x - bot.x, a.z - bot.z) < 9,
        );
        const gx = target ? target.x : team.bedFoot.x + 0.5;
        const gz = target ? target.z : team.bedFoot.z + 0.5;
        this.steerBot(bot, gx, gz, 3.1, dt, false);
        if (
          target &&
          Math.hypot(target.x - bot.x, target.z - bot.z) < 2.2 &&
          Math.abs(target.y - bot.y) < 2.0 &&
          hasActorMeleeLineOfSight(this.voxels, bot, target, this.mapWidth, this.mapDepth) &&
          bot.attackCooldown <= 0
        ) {
          bot.attackCooldown = 0.7;
          bot.attackSwingTimer = 0.16;
          this.damageAndKnock(bot, target, 16, 9.5, false);
        }
      }

      // Apply bot physics
      const nx = bot.x + bot.vx * dt;
      if (!this.collidesVoxelBox(nx, bot.y, bot.z, bot.radius, bot.height)) bot.x = nx;
      else bot.vx = 0;

      const nz = bot.z + bot.vz * dt;
      if (!this.collidesVoxelBox(bot.x, bot.y, nz, bot.radius, bot.height)) bot.z = nz;
      else bot.vz = 0;

      if (bot.grounded && bot.vy <= 0 && this.collidesVoxelBox(bot.x, bot.y - 0.025, bot.z, bot.radius, bot.height)) {
        bot.vy = 0;
      } else {
        bot.vy -= 26 * dt;
        bot.grounded = false;
      }
      if (bot.vy !== 0) {
        const ny = bot.y + bot.vy * dt;
        if (!this.collidesVoxelBox(bot.x, ny, bot.z, bot.radius, bot.height)) {
          bot.y = ny;
          bot.grounded = false;
        } else {
          if (bot.vy < 0) {
            bot.y = Math.floor(ny + 0.0005) + 1;
            bot.grounded = true;
          }
          bot.vy = 0;
        }
      }
      const damp = Math.exp((bot.grounded ? -14 : -4) * dt);
      bot.vx *= damp;
      bot.vz *= damp;
    }

    private steerBot(bot: Actor, gx: number, gz: number, speed: number, dt: number, allowBridge: boolean): void {
      const dx = gx - bot.x;
      const dz = gz - bot.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.65) return;
      bot.yaw = Math.atan2(-dx, -dz);
      const fx = dx / dist;
      const fz = dz / dist;
      const ax = Math.floor(bot.x + fx * 0.85);
      const az = Math.floor(bot.z + fz * 0.85);
      const by = Math.floor(bot.y);

      const rawFoot = this.voxels.get(voxelKey(ax, by, az));
      const frontBlk = rawFoot && rawFoot.kind !== 'ladder' ? rawFoot : undefined;
      const rawHead = this.voxels.get(voxelKey(ax, by + 1, az));
      const frontHeadBlk = rawHead && rawHead.kind !== 'ladder' ? rawHead : undefined;

      if (frontBlk && !frontBlk.protectedMap) {
        if (frontBlk.bedTeam && frontBlk.bedTeam !== bot.team) {
          this.breakTeamBed(frontBlk.bedTeam, bot);
          bot.attackSwingTimer = 0.14;
          return;
        }
        if (!frontHeadBlk && !this.voxels.has(voxelKey(ax, by + 2, az))) {
          if (bot.grounded) {
            bot.vy = 9.0;
            bot.grounded = false;
          }
        } else {
          frontBlk.hp -= 18 * dt;
          bot.attackSwingTimer = 0.14;
          if (frontBlk.hp <= 0) {
            this.voxels.delete(voxelKey(ax, by, az));
            this.broadcast({ type: 'match:block_broken', x: ax, y: by, z: az, kind: frontBlk.kind });
          }
          return;
        }
      } else if (!frontBlk && frontHeadBlk && !frontHeadBlk.protectedMap) {
        frontHeadBlk.hp -= 18 * dt;
        bot.attackSwingTimer = 0.14;
        if (frontHeadBlk.hp <= 0) {
          this.voxels.delete(voxelKey(ax, by + 1, az));
          this.broadcast({ type: 'match:block_broken', x: ax, y: by + 1, z: az, kind: frontHeadBlk.kind });
        }
        return;
      }

      if ((frontBlk && frontBlk.protectedMap) || (frontHeadBlk && frontHeadBlk.protectedMap)) {
        const angles = [
          Math.PI * 0.32,
          -Math.PI * 0.32,
          Math.PI * 0.55,
          -Math.PI * 0.55,
          Math.PI * 0.78,
          -Math.PI * 0.78,
        ];
        let bestDirX = 0;
        let bestDirZ = 0;
        let bestScore = -1e9;
        for (const ang of angles) {
          const c = Math.cos(ang);
          const s = Math.sin(ang);
          const sx = fx * c - fz * s;
          const sz = fx * s + fz * c;
          const cx = Math.floor(bot.x + sx * 0.9);
          const cz = Math.floor(bot.z + sz * 0.9);
          const footCell = this.voxels.get(voxelKey(cx, by, cz));
          const headCell = this.voxels.get(voxelKey(cx, by + 1, cz));
          if ((footCell && footCell.kind !== 'ladder') || (headCell && headCell.kind !== 'ladder')) {
            continue;
          }
          const hasFloor =
            this.voxels.has(voxelKey(cx, by - 1, cz)) || this.voxels.has(voxelKey(cx, by - 2, cz));
          if (!hasFloor) continue;
          const forwardAlign = sx * fx + sz * fz;
          const momentumBias = (bot.vx * sx + bot.vz * sz) * 0.35;
          const score = forwardAlign + momentumBias;
          if (score > bestScore) {
            bestScore = score;
            bestDirX = sx;
            bestDirZ = sz;
          }
        }
        if (bestScore > -1e8) {
          bot.yaw = Math.atan2(-bestDirX, -bestDirZ);
          bot.vx += (bestDirX * speed - bot.vx) * Math.min(1, dt * 10);
          bot.vz += (bestDirZ * speed - bot.vz) * Math.min(1, dt * 10);
        }
        return;
      }

      if (!this.voxels.has(voxelKey(ax, by - 1, az)) && !this.voxels.has(voxelKey(ax, by - 2, az))) {
        if (allowBridge) {
          const woolSlot = bot.hotbar.find((s) => s?.kind === 'block_wool');
          if (woolSlot && woolSlot.count > 0 && canPlaceVoxelAt(this.voxels, this.teams, ax, BASE_Y - 1, az, this.mapWidth, this.mapDepth)) {
            placeVoxelAt(this.voxels, this.teams, ax, BASE_Y - 1, az, 'wool', bot.team, this.mapWidth, this.mapDepth);
            woolSlot.count -= 1;
            this.broadcast({
              type: 'match:block_placed',
              x: ax,
              y: BASE_Y - 1,
              z: az,
              kind: 'wool',
              owner: bot.team,
            });
          } else {
            return;
          }
        } else {
          return;
        }
      }
      bot.vx += (fx * speed - bot.vx) * Math.min(1, dt * 10);
      bot.vz += (fz * speed - bot.vz) * Math.min(1, dt * 10);
    }

    private stepProjectiles(dt: number): void {
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const pr = this.projectiles[i];
        pr.life -= dt;
        pr.x += pr.vx * dt;
        pr.y += pr.vy * dt;
        pr.z += pr.vz * dt;
        if (pr.kind === 'pearl' || pr.kind === 'bridge_egg' || pr.kind === 'arrow') {
          pr.vy -= (pr.kind === 'arrow' ? 7.5 : 14) * dt;
        }

        const gx = Math.floor(pr.x);
        const gy = Math.floor(pr.y);
        const gz = Math.floor(pr.z);

        if (pr.kind === 'bridge_egg' && inBounds(gx, gy - 1, gz, this.mapWidth, this.mapDepth)) {
          const key = voxelKey(gx, gy - 1, gz);
          if (pr.lastTileKey !== key) {
            pr.lastTileKey = key;
            if (!this.voxels.has(key) && gy - 1 >= 3) {
              this.voxels.set(key, { kind: 'wool', hp: 24, maxHp: 24, owner: pr.team });
              this.broadcast({
                type: 'match:block_placed',
                x: gx,
                y: gy - 1,
                z: gz,
                kind: 'wool',
                owner: pr.team,
              });
            }
          }
        }

        let hit = pr.life <= 0 || pr.y < 0;
        if (inBounds(gx, gy, gz, this.mapWidth, this.mapDepth) && this.voxels.has(voxelKey(gx, gy, gz)) && pr.kind !== 'bridge_egg') {
          hit = true;
        }

        if (pr.kind === 'fireball' || pr.kind === 'arrow') {
          for (const a of this.actors) {
            if (a.team === pr.team || !a.alive) continue;
            if (Math.hypot(a.x - pr.x, a.z - pr.z) <= a.radius + 0.45 && Math.abs(pr.y - (a.y + 0.9)) <= 1.05) {
              hit = true;
              if (pr.kind === 'arrow') {
                const owner = this.actors.find((o) => o.id === pr.ownerId) ?? null;
                this.damageAndKnock(owner, a, pr.damage, 6.2, false);
                if (owner) {
                  const m = this.room.members.find((mm) => mm.client.id === owner.id);
                  if (m) this.sendTo(m.client, { type: 'match:sound', sound: 'arrow_hit' });
                }
              }
              break;
            }
          }
        }

        if (hit) {
          if (pr.kind === 'fireball') {
            this.explodeAt(pr.x, pr.y, pr.z, 2.4, pr.damage, pr.team, pr.ownerId, false);
          } else if (pr.kind === 'pearl') {
            const owner = this.actors.find((o) => o.id === pr.ownerId);
            if (owner && owner.alive && pr.y >= 1) {
              owner.x = pr.x;
              owner.y = Math.max(BASE_Y, Math.ceil(pr.y));
              owner.z = pr.z;
              owner.vy = 0;
              this.broadcast({ type: 'match:teleport', targetId: owner.id, x: owner.x, y: owner.y, z: owner.z });
              this.broadcast({ type: 'match:sound', sound: 'pearl' });
            }
          }
          this.projectiles.splice(i, 1);
        }
      }
    }

    private stepTnts(dt: number): void {
      for (let i = this.tnts.length - 1; i >= 0; i--) {
        const t = this.tnts[i];
        t.fuse -= dt;
        t.vy -= 22 * dt;
        const ny = t.y + t.vy * dt;
        if (this.voxels.has(voxelKey(Math.floor(t.x), Math.floor(ny - 0.48), Math.floor(t.z)))) {
          t.vy = 0;
        } else {
          t.y = ny;
        }
        if (t.fuse <= 0 || t.y < -2) {
          this.explodeAt(t.x, t.y, t.z, 3.0, 48, t.team, t.ownerId, true);
          this.tnts.splice(i, 1);
        }
      }
    }

    private explodeAt(
      wx: number,
      wy: number,
      wz: number,
      radiusBlocks: number,
      damage: number,
      team: TeamId,
      ownerId: string,
      breakEndstone: boolean,
    ): void {
      const blocksRemoved: string[] = [];
      const cx = Math.floor(wx);
      const cy = Math.floor(wy);
      const cz = Math.floor(wz);
      const r = Math.ceil(radiusBlocks);
      for (let dy = -r; dy <= r; dy++) {
        for (let dz = -r; dz <= r; dz++) {
          for (let dx = -r; dx <= r; dx++) {
            if (Math.hypot(dx, dy, dz) > radiusBlocks + 0.25) continue;
            const key = voxelKey(cx + dx, cy + dy, cz + dz);
            const blk = this.voxels.get(key);
            if (!blk || blk.protectedMap || blk.bedTeam) continue;
            if (blk.kind === 'glass' || blk.kind === 'obsidian') continue;
            if (blk.kind === 'endstone' && !breakEndstone) continue;
            this.voxels.delete(key);
            blocksRemoved.push(key);
          }
        }
      }

      this.broadcast({
        type: 'match:explode',
        x: wx,
        y: wy,
        z: wz,
        radius: radiusBlocks,
        breakEndstone,
        blocksRemoved,
      });

      const owner = this.actors.find((a) => a.id === ownerId) ?? null;
      for (const actor of this.actors) {
        if (!actor.alive) continue;
        const dist = Math.hypot(actor.x - wx, actor.y + 0.9 - wy, actor.z - wz);
        const blastR = radiusBlocks * 1.45;
        if (dist <= blastR) {
          const falloff = Math.max(0.25, 1 - dist / (blastR * 1.2));
          if (actor.team === team && actor.id !== ownerId) continue;

          let finalDmg = Math.round(damage * falloff);
          if (actor.kit.passive === 'ember_ward') finalDmg = Math.round(finalDmg * 0.5);
          if (actor.id === ownerId) finalDmg = Math.min(10, Math.round(finalDmg * 0.28));

          const dx = actor.x - wx;
          const dz = actor.z - wz;
          const hLen = Math.hypot(dx, dz) || 1;
          const push = (actor.id === ownerId ? 13.5 : 11.5) * falloff;
          const knockVx = (dx / hLen) * push;
          const knockVz = (dz / hLen) * push;
          const knockVy = (actor.id === ownerId ? 10.5 : 8.2) * falloff;
          actor.vx += knockVx;
          actor.vz += knockVz;
          actor.vy = Math.max(actor.vy, knockVy);
          actor.grounded = false;

          if (finalDmg > 0) {
            applyDamageToActor(actor, finalDmg);
          }
          this.broadcast({
            type: 'match:damaged',
            targetId: actor.id,
            attackerId: ownerId,
            damage: finalDmg,
            knockVx,
            knockVy,
            knockVz,
            isCrit: false,
          });
          if (actor.hp <= 0) {
            this.processKill(actor, owner ?? undefined, 'blown up');
          }
        }
      }
    }

    private breakTeamBed(victimTeam: TeamId, breaker: Actor): void {
      if (!destroyBed(this.teams, this.voxels, victimTeam)) return;
      const st = this.actorStats.get(breaker.id);
      if (st) st.bedsBroken += 1;
      if (breaker.kit.passive === 'shadow_step') {
        breaker.speedBoostTimer = Math.max(breaker.speedBoostTimer, 4.0);
      }
      this.selfDirty.add(breaker.id);
      this.broadcast({
        type: 'match:bed_broken',
        victimTeam,
        breakerId: breaker.id,
        breakerName: breaker.name,
      });
    }

    private damageAndKnock(
      attacker: Actor | null,
      victim: Actor,
      damage: number,
      knockImpulse: number,
      isCrit: boolean,
    ): void {
      if (victim.hurtCooldown > 0) return;
      const dealt = applyDamageToActor(victim, damage);
      if (dealt <= 0) return;
      victim.hurtCooldown = 0.35;

      let kx = 0;
      let kz = 0;
      if (attacker) {
        const dx = victim.x - attacker.x;
        const dz = victim.z - attacker.z;
        const len = Math.hypot(dx, dz) || 1;
        kx = dx / len;
        kz = dz / len;
      } else {
        kx = Math.sin(victim.yaw);
        kz = Math.cos(victim.yaw);
      }
      const knockVx = kx * knockImpulse;
      const knockVz = kz * knockImpulse;
      const knockVy = 4.4;
      victim.vx += knockVx;
      victim.vz += knockVz;
      victim.vy = Math.max(victim.vy, knockVy);
      victim.grounded = false;
      this.selfDirty.add(victim.id);

      this.broadcast({
        type: 'match:damaged',
        targetId: victim.id,
        attackerId: attacker?.id,
        damage: dealt,
        knockVx,
        knockVy,
        knockVz,
        isCrit,
      });

      if (victim.hp <= 0) {
        this.processKill(victim, attacker ?? undefined, 'slain');
      }
    }

    private processKill(victim: Actor, killer?: Actor, cause = 'slain'): void {
      const { finalKill } = handleActorDeath(victim, this.teams, killer, this.actors);
      if (victim.policy === 'golem') {
        this.actors = this.actors.filter((a) => a.id !== victim.id);
        return;
      }
      const vStats = this.actorStats.get(victim.id);
      if (vStats) vStats.deaths += 1;
      if (killer) {
        const kStats = this.actorStats.get(killer.id);
        if (kStats) {
          kStats.kills += 1;
          if (finalKill) kStats.finalKills += 1;
        }
        this.selfDirty.add(killer.id);
      }
      this.selfDirty.add(victim.id);

      this.broadcast({
        type: 'match:killed',
        victimId: victim.id,
        victimName: victim.name,
        victimTeam: victim.team,
        killerId: killer?.id,
        killerName: killer?.name,
        cause,
        finalKill,
      });

      // Check victory across active teams: at most 1 non-eliminated team remaining
      const aliveTeams = this.activeTeams
        .map((id) => this.teams[id])
        .filter((t) => !t.eliminated);
      if (aliveTeams.length <= 1) {
        const winner = aliveTeams[0] ?? null;
        this.stop();
        this.room.inMatch = false;
        this.room.match = null;
        this.broadcast({
          type: 'match:over',
          winnerTeam: winner ? winner.id : null,
          winnerName: winner ? winner.name : 'Draw',
        });
        this.room.broadcastRoomState();
      }
    }
  }

  class RoomInstance {
    public members: RoomMember[] = [];
    public chat: RoomChatMessage[] = [];
    public hostId: string;
    public inMatch = false;
    public match: ServerMatch | null = null;
    private nextChatId = 1;

    constructor(
      public code: string,
      public visibility: RoomVisibility,
      public mode: GameMode,
      public mapTheme: MapThemeId,
      public fillWithBots: boolean,
      hostClient: ClientSession,
    ) {
      if (this.mode === '1v1') {
        this.fillWithBots = false;
      }
      this.hostId = hostClient.id;
      this.members.push({ client: hostClient, team: 'red' });
      hostClient.roomCode = code;
    }

    public maxPlayers(): number {
      const spec = GAME_MODES[this.mode];
      return spec.activeTeams.length * spec.playersPerTeam;
    }

    public setMode(nextMode: GameMode, nextMapTheme?: MapThemeId): void {
      this.mode = nextMode;
      this.mapTheme = sanitizeMapTheme(nextMapTheme, nextMode);
      if (nextMode === '1v1') {
        this.fillWithBots = false;
      }
      const spec = GAME_MODES[nextMode];
      const counts: Record<TeamId, number> = { red: 0, blue: 0, green: 0, yellow: 0, purple: 0 };
      const kept: RoomMember[] = [];
      const relocate: RoomMember[] = [];

      for (const m of this.members) {
        if (spec.activeTeams.includes(m.team) && counts[m.team] < spec.playersPerTeam) {
          counts[m.team]++;
          kept.push(m);
        } else {
          relocate.push(m);
        }
      }
      for (const m of relocate) {
        let bestTeam = spec.activeTeams[0];
        let bestCount = Infinity;
        for (const t of spec.activeTeams) {
          if (counts[t] < bestCount) {
            bestCount = counts[t];
            bestTeam = t;
          }
        }
        counts[bestTeam]++;
        m.team = bestTeam;
        kept.push(m);
      }
      this.members = kept;
    }

    public pickOpenTeam(): TeamId | null {
      const spec = GAME_MODES[this.mode];
      const counts: Record<TeamId, number> = { red: 0, blue: 0, green: 0, yellow: 0, purple: 0 };
      for (const m of this.members) {
        counts[m.team] += 1;
      }
      let best: TeamId | null = null;
      let bestCount = Infinity;
      for (const t of spec.activeTeams) {
        if (counts[t] < spec.playersPerTeam && counts[t] < bestCount) {
          best = t;
          bestCount = counts[t];
        }
      }
      return best;
    }

    public addChat(senderId: string, senderName: string, team: TeamId | undefined, text: string): RoomChatMessage | null {
      const clean = sanitizeChatText(text);
      if (!clean) return null;
      const msg: RoomChatMessage = {
        id: this.nextChatId++,
        senderId,
        senderName,
        team,
        text: clean,
        at: Date.now(),
      };
      this.chat.push(msg);
      if (this.chat.length > 30) this.chat.shift();
      return msg;
    }

    public toSummary(): RoomSummary {
      const host = this.members.find((m) => m.client.id === this.hostId) ?? this.members[0];
      return {
        code: this.code,
        hostName: host?.client.name ?? 'Host',
        mode: this.mode,
        mapTheme: this.mapTheme,
        playerCount: this.members.length,
        maxPlayers: this.maxPlayers(),
        visibility: this.visibility,
        inMatch: this.inMatch,
        fillWithBots: this.fillWithBots,
      };
    }

    public broadcastRoomState(): void {
      const memberInfos: RoomMemberInfo[] = this.members.map((m) => ({
        id: m.client.id,
        name: m.client.name,
        team: m.team,
        kitName: m.client.kit.name,
        avatar: m.client.avatar,
        isHost: m.client.id === this.hostId,
      }));
      for (const m of this.members) {
        if (m.client.ws.readyState === WebSocket.OPEN) {
          m.client.ws.send(
            JSON.stringify({
              type: 'room:state',
              room: {
                code: this.code,
                visibility: this.visibility,
                mode: this.mode,
                mapTheme: this.mapTheme,
                hostId: this.hostId,
                selfId: m.client.id,
                fillWithBots: this.fillWithBots,
                inMatch: this.inMatch,
                members: memberInfos,
                chat: this.chat,
              },
            } satisfies ServerToClientMsg),
          );
        }
      }
    }

    public broadcastMsg(msg: ServerToClientMsg): void {
      const raw = JSON.stringify(msg);
      for (const m of this.members) {
        if (m.client.ws.readyState === WebSocket.OPEN) {
          m.client.ws.send(raw);
        }
      }
    }
  }

  const rooms = new Map<string, RoomInstance>();
  let nextClientSeq = 1;

  function send(ws: WebSocket, msg: ServerToClientMsg): void {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(msg));
    }
  }

  function leaveCurrentRoom(client: ClientSession): void {
    if (!client.roomCode) return;
    const room = rooms.get(client.roomCode);
    client.roomCode = null;
    if (!room) return;

    if (room.match) {
      room.match.removeHuman(client.id);
    }
    room.members = room.members.filter((m) => m.client.id !== client.id);
    if (room.members.length === 0) {
      room.match?.stop();
      rooms.delete(room.code);
      return;
    }
    if (room.hostId === client.id) {
      room.hostId = room.members[0].client.id;
    }
    room.broadcastRoomState();
  }

  function publicRoomsList(): RoomSummary[] {
    const out: RoomSummary[] = [];
    for (const room of rooms.values()) {
      if (room.visibility === 'public' && !room.inMatch && room.members.length < room.maxPlayers()) {
        out.push(room.toSummary());
        if (out.length >= 20) break;
      }
    }
    return out;
  }

  const app = express();
  app.set('trust proxy', 1);

  let serverReady = false;
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, ready: serverReady, rooms: rooms.size });
  });

  let resolveReady!: () => void;
  let rejectReady!: (err: unknown) => void;
  const readyPromise = new Promise<void>((resolve, reject) => {
    resolveReady = resolve;
    rejectReady = reject;
  });

  app.use(async (_req, _res, next) => {
    try {
      await readyPromise;
      next();
    } catch (err) {
      next(err);
    }
  });

  const httpServer = http.createServer(app);
  httpServer.on('error', (err) => {
    console.error('HTTP server failed:', err);
    process.exit(1);
  });

  const wss = new WebSocketServer({ noServer: true, maxPayload: 64 * 1024 });

  httpServer.on('upgrade', (req, socket, head) => {
    const urlPath = (req.url || '/').split('?')[0];
    if (urlPath !== '/ws') {
      socket.destroy();
      return;
    }
    readyPromise
      .then(() => {
        wss.handleUpgrade(req, socket, head, (ws) => {
          wss.emit('connection', ws);
        });
      })
      .catch(() => {
        socket.destroy();
      });
  });

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Skyforge Bed Wars server listening on http://0.0.0.0:${PORT}`);
  });

  (async () => {
    try {
      if (process.env.NODE_ENV !== 'production') {
        const vite = await import('vite');
        const viteServer = await vite.createServer({
          server: { middlewareMode: true, hmr: false },
          appType: 'spa',
        });
        app.use(viteServer.middlewares);
      } else {
        const distDir = path.resolve(__dirname, 'dist');
        app.use(express.static(distDir));
        app.get('*', (_req, res) => {
          res.sendFile(path.join(distDir, 'index.html'));
        });
      }
      serverReady = true;
      resolveReady();
    } catch (err) {
      rejectReady(err);
      console.error('Frontend middleware startup failed:', err);
      process.exit(1);
    }
  })();

  wss.on('connection', (ws) => {
    const client: ClientSession = {
      id: `p_${nextClientSeq++}`,
      ws,
      roomCode: null,
      name: 'Player',
      kit: BUILTIN_KITS[0],
      avatar: DEFAULT_AVATAR,
    };

    ws.on('message', (rawBuf) => {
      let msg: ClientToServerMsg;
      try {
        msg = JSON.parse(rawBuf.toString('utf8')) as ClientToServerMsg;
      } catch {
        return;
      }
      if (!msg || typeof msg.type !== 'string') return;

      if (msg.type === 'ping') {
        send(ws, { type: 'pong', t: Number(msg.t) || 0 });
        return;
      }

      if (msg.type === 'rooms:list') {
        send(ws, { type: 'rooms:listed', rooms: publicRoomsList() });
        return;
      }

      if (msg.type === 'room:create') {
        leaveCurrentRoom(client);
        client.name = sanitizePlayerName(msg.name);
        client.kit = sanitizeKit(msg.kit);
        client.avatar = sanitizeAvatarConfig(msg.avatar);
        let code = generateRoomCode();
        while (rooms.has(code)) code = generateRoomCode();
        const vis: RoomVisibility = msg.visibility === 'public' ? 'public' : 'private';
        const mode = sanitizeMode(msg.mode);
        const mapTheme = sanitizeMapTheme(msg.mapTheme, mode);
        const fillBots = mode === '1v1' ? false : Boolean(msg.fillWithBots);
        const room = new RoomInstance(code, vis, mode, mapTheme, fillBots, client);
        rooms.set(code, room);
        room.broadcastRoomState();
        return;
      }

      if (msg.type === 'room:join') {
        const code = normalizeRoomCode(msg.code);
        const room = rooms.get(code);
        if (!room) {
          send(ws, { type: 'error', message: `Room "${code}" not found.` });
          return;
        }
        if (room.inMatch) {
          send(ws, { type: 'error', message: 'Match already in progress in that room.' });
          return;
        }
        const maxPlayers = room.maxPlayers();
        if (room.members.length >= maxPlayers) {
          send(ws, { type: 'error', message: `Room is full (${maxPlayers}/${maxPlayers} players).` });
          return;
        }
        leaveCurrentRoom(client);
        client.name = sanitizePlayerName(msg.name);
        client.kit = sanitizeKit(msg.kit);
        client.avatar = sanitizeAvatarConfig(msg.avatar);
        const team = room.pickOpenTeam();
        if (!team) {
          send(ws, { type: 'error', message: 'Room is full.' });
          return;
        }
        room.members.push({ client, team });
        client.roomCode = room.code;
        room.broadcastRoomState();
        return;
      }

      if (msg.type === 'room:quick_match') {
        leaveCurrentRoom(client);
        client.name = sanitizePlayerName(msg.name);
        client.kit = sanitizeKit(msg.kit);
        client.avatar = sanitizeAvatarConfig(msg.avatar);
        const mode = sanitizeMode(msg.mode);
        const mapTheme = sanitizeMapTheme(msg.mapTheme, mode);
        const open = Array.from(rooms.values()).find(
          (r) => r.visibility === 'public' && !r.inMatch && r.mode === mode && r.members.length < r.maxPlayers(),
        );
        if (open) {
          const team = open.pickOpenTeam()!;
          open.members.push({ client, team });
          client.roomCode = open.code;
          open.broadcastRoomState();
        } else {
          let code = generateRoomCode();
          while (rooms.has(code)) code = generateRoomCode();
          const room = new RoomInstance(code, 'public', mode, mapTheme, mode !== '1v1', client);
          rooms.set(code, room);
          room.broadcastRoomState();
        }
        return;
      }

      if (msg.type === 'room:leave') {
        leaveCurrentRoom(client);
        return;
      }

      const room = client.roomCode ? rooms.get(client.roomCode) : undefined;
      if (!room) return;

      if (msg.type === 'room:set_mode') {
        if (room.inMatch || room.hostId !== client.id) return;
        const nextMode = sanitizeMode(msg.mode);
        room.setMode(nextMode, msg.mapTheme);
        room.broadcastRoomState();
        return;
      }

      if (msg.type === 'room:set_map') {
        if (room.inMatch || room.hostId !== client.id) return;
        room.mapTheme = sanitizeMapTheme(msg.mapTheme, room.mode);
        room.broadcastRoomState();
        return;
      }

      if (msg.type === 'room:set_team') {
        const spec = GAME_MODES[room.mode];
        if (room.inMatch || !spec.activeTeams.includes(msg.team)) return;
        const countOnTeam = room.members.filter(
          (m) => m.team === msg.team && m.client.id !== client.id,
        ).length;
        if (countOnTeam >= spec.playersPerTeam) {
          send(ws, { type: 'error', message: 'That team is full.' });
          return;
        }
        const me = room.members.find((m) => m.client.id === client.id);
        if (me) {
          me.team = msg.team;
          room.broadcastRoomState();
        }
        return;
      }

      if (msg.type === 'room:set_fill_bots') {
        if (room.inMatch || room.hostId !== client.id || room.mode === '1v1') return;
        room.fillWithBots = Boolean(msg.fillWithBots);
        room.broadcastRoomState();
        return;
      }

      if (msg.type === 'room:set_profile') {
        client.name = sanitizePlayerName(msg.name);
        client.kit = sanitizeKit(msg.kit);
        client.avatar = sanitizeAvatarConfig(msg.avatar);
        room.broadcastRoomState();
        return;
      }

      if (msg.type === 'room:chat') {
        const me = room.members.find((m) => m.client.id === client.id);
        const chatMsg = room.addChat(client.id, client.name, me?.team, msg.text);
        if (chatMsg) {
          room.broadcastMsg({ type: 'room:chat_msg', msg: chatMsg });
        }
        return;
      }

      if (msg.type === 'room:start') {
        if (room.inMatch || room.hostId !== client.id) return;
        if (room.mode === '1v1') {
          const occupied = new Set(room.members.map((m) => m.team));
          if (room.members.length < 2 || occupied.size < 2) {
            send(ws, {
              type: 'error',
              message: '1v1 Duel is players-only (no bots). Share the invite code so your friend can join!',
            });
            return;
          }
        }
        room.inMatch = true;
        room.match = new ServerMatch(
          room,
          room.members,
          room.mode === '1v1' ? false : room.fillWithBots,
        );
        room.match.start();
        room.broadcastRoomState();
        return;
      }

      if (room.inMatch && room.match) {
        room.match.handleClientMessage(client, msg);
      }
    });

    ws.on('close', () => {
      leaveCurrentRoom(client);
    });
  });
}

bootstrap().catch((err) => {
  console.error('Fatal server error:', err);
  process.exit(1);
});
