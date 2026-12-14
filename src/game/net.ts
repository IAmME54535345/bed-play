import type { AvatarConfig } from './avatar';
import type {
  ClientToServerMsg,
  OnlineTransport,
  RoomChatMessage,
  RoomStatePayload,
  RoomSummary,
  RoomVisibility,
  ServerToClientMsg,
} from './netProtocol';
import { normalizeRoomCode, sanitizePlayerName } from './netProtocol';
import type { GameMode, KitConfig, MapThemeId, TeamId } from './types';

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

export interface NetClientListeners {
  onConnectionChange?: (connected: boolean) => void;
  onRoomState?: (room: RoomStatePayload | null) => void;
  onRoomChat?: (msg: RoomChatMessage) => void;
  onRoomsListed?: (rooms: RoomSummary[]) => void;
  onError?: (message: string) => void;
  onMatchMessage?: (msg: ServerToClientMsg) => void;
  onPingUpdate?: (pingMs: number) => void;
}

export class BedWarsNetClient implements OnlineTransport {
  private ws: WebSocket | null = null;
  private connected = false;
  private pingMs = 0;
  private pingTimer: number | null = null;
  private pendingMessages: ClientToServerMsg[] = [];
  private listeners: NetClientListeners = {};
  private currentRoom: RoomStatePayload | null = null;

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

  public connect(): Promise<void> {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      return Promise.resolve();
    }
    if (this.ws && this.ws.readyState === WebSocket.CONNECTING) {
      return new Promise((resolve, reject) => {
        const ws = this.ws!;
        const onOpen = () => {
          cleanup();
          resolve();
        };
        const onErr = () => {
          cleanup();
          reject(new Error('WebSocket connection failed'));
        };
        const cleanup = () => {
          ws.removeEventListener('open', onOpen);
          ws.removeEventListener('error', onErr);
        };
        ws.addEventListener('open', onOpen);
        ws.addEventListener('error', onErr);
      });
    }

    return new Promise((resolve, reject) => {
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const url = `${proto}//${window.location.host}/ws`;
      const ws = new WebSocket(url);
      this.ws = ws;

      const onOpen = () => {
        this.connected = true;
        this.listeners.onConnectionChange?.(true);
        while (this.pendingMessages.length > 0) {
          const next = this.pendingMessages.shift()!;
          ws.send(JSON.stringify(next));
        }
        this.startPingLoop();
        resolve();
      };

      const onInitialError = () => {
        if (!this.connected) {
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
        this.connected = false;
        this.ws = null;
        this.stopPingLoop();
        this.listeners.onConnectionChange?.(false);
      });
    });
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
    } else if (this.ws && this.ws.readyState === WebSocket.CONNECTING) {
      this.pendingMessages.push(msg);
    }
  }

  public async createRoom(opts: {
    name: string;
    mode: GameMode;
    mapTheme?: MapThemeId;
    visibility: RoomVisibility;
    fillWithBots: boolean;
    kit: KitConfig;
    avatar: AvatarConfig;
  }): Promise<void> {
    await this.connect();
    this.send({
      type: 'room:create',
      name: sanitizePlayerName(opts.name),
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
    kit: KitConfig;
    avatar: AvatarConfig;
  }): Promise<void> {
    await this.connect();
    this.send({
      type: 'room:join',
      code: normalizeRoomCode(opts.code),
      name: sanitizePlayerName(opts.name),
      kit: opts.kit,
      avatar: opts.avatar,
    });
  }

  public async quickMatch(opts: {
    name: string;
    mode: GameMode;
    mapTheme?: MapThemeId;
    kit: KitConfig;
    avatar: AvatarConfig;
  }): Promise<void> {
    await this.connect();
    this.send({
      type: 'room:quick_match',
      name: sanitizePlayerName(opts.name),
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

  public setMode(mode: GameMode, mapTheme?: MapThemeId): void {
    this.send({ type: 'room:set_mode', mode, mapTheme });
  }

  public setMapTheme(mapTheme: MapThemeId): void {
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
    this.stopPingLoop();
    this.currentRoom = null;
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.connected = false;
  }
}
