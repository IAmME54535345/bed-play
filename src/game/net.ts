import type { BannedPlayerRecord, PrivilegeRole } from './admin';
import type { AvatarConfig } from './avatar';
import type { PromoCodeDef } from './rewards';
import type {
  ClientToServerMsg,
  LobbyPlayerState,
  LobbyPoseInput,
  OnlineTransport,
  RoomChatMessage,
  RoomStatePayload,
  RoomSummary,
  RoomVisibility,
  ServerToClientMsg,
} from './netProtocol';
import { extractRoomCodeInput, sanitizePlayerName } from './netProtocol';
import type { GameMode, KitConfig, MapChoice, TeamId } from './types';

const NAME_STORAGE_KEY = 'skyforge_bedwars_player_name_v1';

export function loadPlayerName(): string {
  try {
    const raw = localStorage.getItem(NAME_STORAGE_KEY);
    return raw ? sanitizePlayerName(raw) : 'SkyPlayer';
  } catch {
    return 'SkyPlayer';
  }
}

export function savePlayerName(name: string): void {
  try {
    localStorage.setItem(NAME_STORAGE_KEY, sanitizePlayerName(name));
  } catch {
    // Ignore storage quota issues
  }
}

export interface NetCodeRedeemResult {
  ok: boolean;
  code: string;
  message: string;
  coinsGranted: number;
  gemsGranted: number;
  cratesGranted: number;
}

export interface NetClientListeners {
  onConnectionChange?: (connected: boolean) => void;
  onReconnected?: () => void;
  onLobbyState?: (selfId: string, players: LobbyPlayerState[]) => void;
  onRoomState?: (room: RoomStatePayload | null) => void;
  onRoomChat?: (msg: RoomChatMessage) => void;
  onRoomsListed?: (rooms: RoomSummary[]) => void;
  onError?: (message: string) => void;
  onStaffKicked?: (reason: string) => void;
  onStaffBanList?: (bans: BannedPlayerRecord[]) => void;
  onOwnerCodesList?: (codes: PromoCodeDef[]) => void;
  onCodeRedeemResult?: (result: NetCodeRedeemResult) => void;
  onMatchMessage?: (msg: ServerToClientMsg) => void;
  onPingUpdate?: (pingMs: number) => void;
}

export class BedWarsNetClient implements OnlineTransport {
  private ws: WebSocket | null = null;
  private connected = false;
  private hasConnectedOnce = false;
  private explicitlyClosed = false;
  private reconnectAttempt = 0;
  private reconnectTimer: number | null = null;
  private connectPromise: Promise<void> | null = null;
  private pingMs = 0;
  private pingTimer: number | null = null;
  private pendingMessages: ClientToServerMsg[] = [];
  private listeners: NetClientListeners = {};
  private currentRoom: RoomStatePayload | null = null;
  private visibilityListener: (() => void) | null = null;
  private onlineListener: (() => void) | null = null;

  public setListeners(listeners: NetClientListeners): void {
    this.listeners = listeners;
  }

  public isConnected(): boolean {
    return this.connected;
  }

  public getPingMs(): number {
    return this.pingMs;
  }

  public getCurrentRoom(): RoomStatePayload | null {
    return this.currentRoom;
  }

  private ensureWakeListeners(): void {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    if (!this.visibilityListener) {
      this.visibilityListener = () => {
        if (document.visibilityState === 'visible' && !this.explicitlyClosed && !this.connected) {
          this.connect().catch(() => {});
        }
      };
      document.addEventListener('visibilitychange', this.visibilityListener);
    }
    if (!this.onlineListener) {
      this.onlineListener = () => {
        if (!this.explicitlyClosed && !this.connected) {
          this.connect().catch(() => {});
        }
      };
      window.addEventListener('online', this.onlineListener);
    }
  }

  private clearReconnectTimer(): void {
    if (this.reconnectTimer !== null) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  private scheduleReconnect(): void {
    if (this.explicitlyClosed || this.reconnectTimer !== null || typeof window === 'undefined') return;
    const delay = Math.min(5000, 800 * Math.pow(1.6, this.reconnectAttempt));
    this.reconnectAttempt = Math.min(this.reconnectAttempt + 1, 6);
    this.reconnectTimer = window.setTimeout(() => {
      this.reconnectTimer = null;
      if (!this.explicitlyClosed && !this.connected) {
        this.connect().catch(() => {});
      }
    }, delay);
  }

  public connect(): Promise<void> {
    this.explicitlyClosed = false;
    this.ensureWakeListeners();

    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      return Promise.resolve();
    }
    if (this.connectPromise && this.ws && this.ws.readyState === WebSocket.CONNECTING) {
      return this.connectPromise;
    }

    const promise = new Promise<void>((resolve, reject) => {
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const url = `${proto}//${window.location.host}/ws`;
      const ws = new WebSocket(url);
      this.ws = ws;
      let settled = false;

      const onOpen = () => {
        const wasReconnect = this.hasConnectedOnce;
        this.hasConnectedOnce = true;
        this.connected = true;
        this.reconnectAttempt = 0;
        this.clearReconnectTimer();
        this.connectPromise = null;
        this.listeners.onConnectionChange?.(true);
        while (this.pendingMessages.length > 0) {
          const next = this.pendingMessages.shift()!;
          ws.send(JSON.stringify(next));
        }
        this.startPingLoop();
        if (wasReconnect) {
          this.listeners.onReconnected?.();
        }
        settled = true;
        resolve();
      };

      const onInitialError = () => {
        this.connectPromise = null;
        if (!settled) {
          settled = true;
          reject(new Error('Could not connect to multiplayer server'));
        }
      };

      ws.addEventListener('open', onOpen, { once: true });
      ws.addEventListener('error', onInitialError, { once: true });

      ws.addEventListener('message', (evt) => {
        let msg: ServerToClientMsg;
        try {
          msg = JSON.parse(String(evt.data)) as ServerToClientMsg;
        } catch {
          return;
        }
        if (!msg || typeof msg.type !== 'string') return;

        if (msg.type === 'pong') {
          this.pingMs = Math.max(1, Math.round(performance.now() - msg.t));
          this.listeners.onPingUpdate?.(this.pingMs);
          this.listeners.onMatchMessage?.(msg);
          return;
        }
        if (msg.type === 'error') {
          this.listeners.onError?.(msg.message);
          return;
        }
        if (msg.type === 'lobby:state') {
          this.listeners.onLobbyState?.(msg.selfId, msg.players);
          return;
        }
        if (msg.type === 'staff:kicked') {
          this.listeners.onStaffKicked?.(msg.reason);
          return;
        }
        if (msg.type === 'staff:ban_list') {
          this.listeners.onStaffBanList?.(msg.bans);
          return;
        }
        if (msg.type === 'codes:owner_list') {
          this.listeners.onOwnerCodesList?.(msg.codes);
          return;
        }
        if (msg.type === 'codes:redeem_result') {
          this.listeners.onCodeRedeemResult?.(msg);
          return;
        }
        if (msg.type === 'rooms:listed') {
          this.listeners.onRoomsListed?.(msg.rooms);
          return;
        }
        if (msg.type === 'room:state') {
          this.currentRoom = msg.room;
          this.listeners.onRoomState?.(msg.room);
          return;
        }
        if (msg.type === 'room:chat_msg') {
          if (this.currentRoom) {
            this.currentRoom = {
              ...this.currentRoom,
              chat: [...this.currentRoom.chat, msg.msg].slice(-30),
            };
          }
          this.listeners.onRoomChat?.(msg.msg);
          this.listeners.onMatchMessage?.(msg);
          return;
        }
        this.listeners.onMatchMessage?.(msg);
      });

      ws.addEventListener('close', () => {
        const wasConnected = this.connected;
        this.connected = false;
        if (this.ws === ws) {
          this.ws = null;
        }
        this.connectPromise = null;
        this.stopPingLoop();
        if (wasConnected) {
          this.listeners.onConnectionChange?.(false);
        }
        if (!settled) {
          settled = true;
          reject(new Error('WebSocket closed before opening'));
        }
        if (!this.explicitlyClosed) {
          this.scheduleReconnect();
        }
      });
    });

    this.connectPromise = promise;
    return promise;
  }

  private startPingLoop(): void {
    this.stopPingLoop();
    this.send({ type: 'ping', t: performance.now() });
    this.pingTimer = window.setInterval(() => {
      this.send({ type: 'ping', t: performance.now() });
    }, 3500);
  }

  private stopPingLoop(): void {
    if (this.pingTimer !== null) {
      clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
  }

  public send(msg: ClientToServerMsg): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(msg));
    } else if (
      this.ws &&
      this.ws.readyState === WebSocket.CONNECTING &&
      msg.type !== 'lobby:pose' &&
      msg.type !== 'match:pose' &&
      this.pendingMessages.length < 32
    ) {
      this.pendingMessages.push(msg);
    }
  }

  public async identifyAuth(opts: {
    name: string;
    email?: string | null;
    uid?: string | null;
    role?: PrivilegeRole;
  }): Promise<void> {
    await this.connect();
    this.send({
      type: 'auth:identify',
      name: sanitizePlayerName(opts.name),
      email: opts.email ?? null,
      uid: opts.uid ?? null,
      role: opts.role,
    });
  }

  public async syncOwnerSecretCodes(codes: PromoCodeDef[]): Promise<void> {
    await this.connect();
    this.send({ type: 'codes:sync_owner', codes });
  }

  public async createSecretCode(opts: {
    code: string;
    coins: number;
    gems: number;
    crates: number;
    label?: string;
  }): Promise<void> {
    await this.connect();
    this.send({
      type: 'codes:create',
      code: opts.code,
      coins: opts.coins,
      gems: opts.gems,
      crates: opts.crates,
      label: opts.label,
    });
  }

  public async deleteSecretCode(code: string): Promise<void> {
    await this.connect();
    this.send({ type: 'codes:delete', code });
  }

  public async redeemSecretCode(code: string, alreadyRedeemed: string[] = []): Promise<void> {
    await this.connect();
    this.send({ type: 'codes:redeem', code, alreadyRedeemed });
  }

  public async joinLobbyHub(opts: {
    name: string;
    email?: string | null;
    uid?: string | null;
    role?: PrivilegeRole;
    kitName?: string;
    avatar: AvatarConfig;
    pose: LobbyPoseInput;
  }): Promise<void> {
    await this.connect();
    this.send({
      type: 'lobby:join',
      name: sanitizePlayerName(opts.name),
      email: opts.email ?? null,
      uid: opts.uid ?? null,
      role: opts.role,
      kitName: String(opts.kitName || 'Standard').slice(0, 24),
      avatar: opts.avatar,
      pose: opts.pose,
    });
  }

  public sendLobbyPose(pose: LobbyPoseInput): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'lobby:pose', pose } satisfies ClientToServerMsg));
    }
  }

  public leaveLobbyHub(): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'lobby:leave' } satisfies ClientToServerMsg));
    }
  }

  public setPlayerRole(targetId: string, role: 'admin' | 'builder' | 'player'): void {
    this.send({ type: 'staff:set_role', targetId, role });
  }

  public kickLobbyPlayer(targetId: string, reason?: string): void {
    this.send({ type: 'staff:kick', targetId, reason });
  }

  public banLobbyPlayer(opts: {
    targetId?: string;
    name: string;
    email?: string | null;
    reason: string;
  }): void {
    this.send({
      type: 'staff:ban',
      targetId: opts.targetId,
      name: opts.name,
      email: opts.email ?? null,
      reason: opts.reason,
    });
  }

  public unbanLobbyPlayer(name: string): void {
    this.send({ type: 'staff:unban', name });
  }

  public async createRoom(opts: {
    name: string;
    email?: string | null;
    uid?: string | null;
    mode: GameMode;
    mapTheme?: MapChoice;
    visibility: RoomVisibility;
    fillWithBots: boolean;
    kit: KitConfig;
    avatar: AvatarConfig;
  }): Promise<void> {
    await this.connect();
    this.send({
      type: 'room:create',
      name: sanitizePlayerName(opts.name),
      email: opts.email ?? null,
      uid: opts.uid ?? null,
      mode: opts.mode,
      mapTheme: opts.mapTheme,
      visibility: opts.visibility,
      fillWithBots: opts.fillWithBots,
      kit: opts.kit,
      avatar: opts.avatar,
    });
  }

  public async joinRoom(opts: {
    code: string;
    name: string;
    email?: string | null;
    uid?: string | null;
    kit: KitConfig;
    avatar: AvatarConfig;
  }): Promise<void> {
    await this.connect();
    this.send({
      type: 'room:join',
      code: extractRoomCodeInput(opts.code),
      name: sanitizePlayerName(opts.name),
      email: opts.email ?? null,
      uid: opts.uid ?? null,
      kit: opts.kit,
      avatar: opts.avatar,
    });
  }

  public async quickMatch(opts: {
    name: string;
    email?: string | null;
    uid?: string | null;
    mode: GameMode;
    mapTheme?: MapChoice;
    kit: KitConfig;
    avatar: AvatarConfig;
  }): Promise<void> {
    await this.connect();
    this.send({
      type: 'room:quick_match',
      name: sanitizePlayerName(opts.name),
      email: opts.email ?? null,
      uid: opts.uid ?? null,
      mode: opts.mode,
      mapTheme: opts.mapTheme,
      kit: opts.kit,
      avatar: opts.avatar,
    });
  }

  public async listRooms(): Promise<void> {
    await this.connect();
    this.send({ type: 'rooms:list' });
  }

  public leaveRoom(): void {
    this.currentRoom = null;
    this.listeners.onRoomState?.(null);
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.send({ type: 'room:leave' });
    }
  }

  public setTeam(team: TeamId): void {
    this.send({ type: 'room:set_team', team });
  }

  public setMode(mode: GameMode, mapTheme?: MapChoice): void {
    this.send({ type: 'room:set_mode', mode, mapTheme });
  }

  public setMapTheme(mapTheme: MapChoice): void {
    this.send({ type: 'room:set_map', mapTheme });
  }

  public setFillBots(fillWithBots: boolean): void {
    this.send({ type: 'room:set_fill_bots', fillWithBots });
  }

  public sendChat(text: string): void {
    this.send({ type: 'room:chat', text });
  }

  public startMatch(): void {
    this.send({ type: 'room:start' });
  }

  public close(): void {
    this.explicitlyClosed = true;
    this.clearReconnectTimer();
    this.stopPingLoop();
    if (typeof document !== 'undefined' && this.visibilityListener) {
      document.removeEventListener('visibilitychange', this.visibilityListener);
      this.visibilityListener = null;
    }
    if (typeof window !== 'undefined' && this.onlineListener) {
      window.removeEventListener('online', this.onlineListener);
      this.onlineListener = null;
    }
    this.currentRoom = null;
    this.connectPromise = null;
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.connected = false;
  }
}
