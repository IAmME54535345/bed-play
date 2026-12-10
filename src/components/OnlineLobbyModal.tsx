import React, { useEffect, useState } from 'react';
import type { AvatarConfig } from '../game/avatar';
import type {
  RoomChatMessage,
  RoomStatePayload,
  RoomSummary,
} from '../game/netProtocol';
import { normalizeRoomCode } from '../game/netProtocol';
import type { KitConfig, TeamId } from '../game/types';
import { AvatarMiniBadge } from './AvatarModal';

interface Props {
  playerName: string;
  onChangePlayerName: (name: string) => void;
  selectedKit: KitConfig;
  avatar: AvatarConfig;
  connected: boolean;
  pingMs: number;
  room: RoomStatePayload | null;
  chatMessages: RoomChatMessage[];
  publicRooms: RoomSummary[];
  errorMsg: string | null;
  onClearError: () => void;
  onCreateRoom: (visibility: 'private' | 'public', fillWithBots: boolean) => void;
  onJoinRoom: (code: string) => void;
  onQuickMatch: () => void;
  onRefreshRooms: () => void;
  onLeaveRoom: () => void;
  onSetTeam: (team: TeamId) => void;
  onToggleFillBots: (fillWithBots: boolean) => void;
  onSendChat: (text: string) => void;
  onStartOnlineMatch: () => void;
  onClose: () => void;
}

const TEAM_STYLES: Record<TeamId, { label: string; hex: string }> = {
  red: { label: 'Red', hex: '#ef4444' },
  blue: { label: 'Blue', hex: '#3b82f6' },
  green: { label: 'Green', hex: '#10b981' },
  yellow: { label: 'Yellow', hex: '#eab308' },
};

export const OnlineLobbyModal: React.FC<Props> = ({
  playerName,
  onChangePlayerName,
  selectedKit,
  avatar,
  connected,
  pingMs,
  room,
  chatMessages,
  publicRooms,
  errorMsg,
  onClearError,
  onCreateRoom,
  onJoinRoom,
  onQuickMatch,
  onRefreshRooms,
  onLeaveRoom,
  onSetTeam,
  onToggleFillBots,
  onSendChat,
  onStartOnlineMatch,
  onClose,
}) => {
  const [joinCode, setJoinCode] = useState('');
  const [fillBots, setFillBots] = useState(true);
  const [chatInput, setChatInput] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!room) {
      onRefreshRooms();
    }
  }, [room, onRefreshRooms]);

  const handleCopyInvite = () => {
    if (!room) return;
    const url = `${window.location.origin}${window.location.pathname}?room=${room.code}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = chatInput.trim();
    if (!trimmed) return;
    onSendChat(trimmed);
    setChatInput('');
  };

  const isHost = Boolean(room && room.hostId === room.selfId);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
      <div className="w-full max-w-3xl rounded-2xl border border-slate-700 bg-slate-900 text-slate-100 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 bg-slate-950/60 px-6 py-4">
          <div className="flex items-center gap-3">
            <AvatarMiniBadge avatar={avatar} size={34} />
            <div>
              <h2 className="font-display text-xl font-extrabold text-white">
                Online Multiplayer
              </h2>
              <p className="text-xs text-slate-400">
                Play private rooms with friends or jump into public Bed Wars lobbies
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {connected && (
              <span className="font-mono-num text-xs text-emerald-400">
                {pingMs > 0 ? `${pingMs}ms` : 'Connected'}
              </span>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-700"
            >
              Close
            </button>
          </div>
        </div>

        <div className="p-6 max-h-[82vh] overflow-y-auto space-y-5">
          {errorMsg && (
            <div className="flex items-center justify-between rounded-xl border border-rose-500/50 bg-rose-500/15 px-4 py-2.5 text-xs text-rose-200">
              <span>{errorMsg}</span>
              <button
                type="button"
                onClick={onClearError}
                className="ml-3 text-rose-300 hover:text-white font-bold"
              >
                Dismiss
              </button>
            </div>
          )}

          {!room ? (
            <>
              {/* Profile Row */}
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-800 bg-slate-950/60 p-4">
                <div className="flex-1 min-w-[200px]">
                  <label
                    htmlFor="online-player-name"
                    className="block text-xs font-semibold text-slate-300 mb-1.5"
                  >
                    Display Name
                  </label>
                  <input
                    id="online-player-name"
                    type="text"
                    maxLength={16}
                    value={playerName}
                    onChange={(e) => onChangePlayerName(e.target.value)}
                    placeholder="Your name..."
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white outline-none focus:border-sky-400"
                  />
                </div>
                <div className="text-right">
                  <div className="text-[11px] text-slate-400">Active Combat Kit</div>
                  <div className="mt-0.5 text-sm font-bold text-amber-300">
                    {selectedKit.name}
                  </div>
                </div>
              </div>

              {/* Friends vs Public Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Play with Friends */}
                <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-3.5">
                  <div>
                    <h3 className="text-sm font-extrabold text-white">
                      Play With Friends (Private Room)
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Share an invite code or link so only your friends join.
                    </p>
                  </div>

                  <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={fillBots}
                      onChange={(e) => setFillBots(e.target.checked)}
                      className="rounded border-slate-600 bg-slate-800 accent-amber-500"
                    />
                    <span>Fill empty teams with AI bots</span>
                  </label>

                  <button
                    type="button"
                    data-create-private="true"
                    onClick={() => onCreateRoom('private', fillBots)}
                    className="w-full rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-extrabold text-slate-950 hover:bg-amber-400"
                  >
                    Create Friend Room
                  </button>

                  <div className="pt-2 border-t border-slate-800">
                    <label
                      htmlFor="join-room-code"
                      className="block text-xs font-semibold text-slate-300 mb-1.5"
                    >
                      Have a Friend&apos;s Room Code?
                    </label>
                    <div className="flex gap-2">
                      <input
                        id="join-room-code"
                        type="text"
                        maxLength={6}
                        value={joinCode}
                        onChange={(e) => setJoinCode(normalizeRoomCode(e.target.value))}
                        placeholder="e.g. SKY42"
                        className="flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 font-mono-num text-sm uppercase tracking-wider text-white outline-none focus:border-sky-400"
                      />
                      <button
                        type="button"
                        data-join-code-btn="true"
                        disabled={joinCode.length < 4}
                        onClick={() => onJoinRoom(joinCode)}
                        className="rounded-lg bg-sky-500 px-4 py-2 text-xs font-extrabold text-slate-950 hover:bg-sky-400 disabled:bg-slate-800 disabled:text-slate-500"
                      >
                        Join
                      </button>
                    </div>
                  </div>
                </div>

                {/* Play Online Public */}
                <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 flex flex-col justify-between space-y-3.5">
                  <div>
                    <h3 className="text-sm font-extrabold text-white">
                      Play Public Match
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Matchmake with other players online or host an open lobby.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <button
                      type="button"
                      data-quick-match="true"
                      onClick={onQuickMatch}
                      className="w-full rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-extrabold text-slate-950 hover:bg-emerald-400"
                    >
                      Quick Match (Auto-Find Game)
                    </button>
                    <button
                      type="button"
                      onClick={() => onCreateRoom('public', fillBots)}
                      className="w-full rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-bold text-slate-200 hover:bg-slate-700"
                    >
                      Host Public Room
                    </button>
                  </div>

                  {/* Public Room Browser */}
                  <div className="pt-2 border-t border-slate-800">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-semibold text-slate-300">
                        Open Public Rooms ({publicRooms.length})
                      </span>
                      <button
                        type="button"
                        onClick={onRefreshRooms}
                        className="text-[11px] font-semibold text-sky-400 hover:text-sky-300"
                      >
                        Refresh
                      </button>
                    </div>
                    {publicRooms.length === 0 ? (
                      <div className="rounded-lg border border-dashed border-slate-800 px-3 py-3 text-center text-xs text-slate-500">
                        No open public lobbies yet — click Quick Match or Host Public Room.
                      </div>
                    ) : (
                      <div className="space-y-1.5 max-h-32 overflow-y-auto">
                        {publicRooms.map((r) => (
                          <div
                            key={r.code}
                            className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-xs"
                          >
                            <div>
                              <span className="font-bold text-white">{r.hostName}</span>
                              <span className="ml-2 font-mono-num text-slate-400">
                                {r.code} · {r.playerCount}/{r.maxPlayers}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => onJoinRoom(r.code)}
                              className="rounded bg-sky-500 px-2.5 py-1 text-[11px] font-bold text-slate-950 hover:bg-sky-400"
                            >
                              Join
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </>
          ) : (
            /* Waiting Room Lobby */
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-400/40 bg-slate-950/80 p-4">
                <div>
                  <div className="text-[11px] font-semibold text-slate-400">
                    {room.visibility === 'private' ? 'Private Friend Room' : 'Public Lobby'} · Share Code
                  </div>
                  <div className="mt-0.5 flex items-center gap-3">
                    <span
                      data-testid="room-code"
                      className="font-mono-num text-2xl font-extrabold tracking-widest text-amber-300"
                    >
                      {room.code}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyInvite}
                      className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-bold text-slate-200 hover:bg-slate-700"
                    >
                      {copied ? 'Copied Link!' : 'Copy Invite Link'}
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {isHost && (
                    <label className="flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={room.fillWithBots}
                        onChange={(e) => onToggleFillBots(e.target.checked)}
                        className="accent-amber-500"
                      />
                      <span>Fill Empty Teams w/ Bots</span>
                    </label>
                  )}
                  <button
                    type="button"
                    onClick={onLeaveRoom}
                    className="rounded-lg border border-rose-500/40 bg-rose-500/15 px-3 py-1.5 text-xs font-bold text-rose-200 hover:bg-rose-500/25"
                  >
                    Leave Room
                  </button>
                </div>
              </div>

              {/* Team Picker + Players */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-2.5">
                  <div className="text-xs font-bold text-slate-300">
                    Choose Your Team ({room.members.length}/4 Players)
                  </div>
                  {(['red', 'blue', 'green', 'yellow'] as TeamId[]).map((tid) => {
                    const holder = room.members.find((m) => m.team === tid);
                    const isSelf = holder?.id === room.selfId;
                    const meta = TEAM_STYLES[tid];
                    return (
                      <button
                        key={tid}
                        type="button"
                        data-team-pick={tid}
                        disabled={Boolean(holder && !isSelf)}
                        onClick={() => onSetTeam(tid)}
                        className={`w-full flex items-center justify-between rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                          isSelf
                            ? 'border-amber-400 bg-slate-800'
                            : holder
                              ? 'border-slate-800 bg-slate-900/90 opacity-90 cursor-default'
                              : 'border-slate-800 bg-slate-900/60 hover:border-slate-600'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className="h-3.5 w-3.5 rounded-sm shrink-0"
                            style={{ backgroundColor: meta.hex }}
                          />
                          <span className="font-bold text-white">{meta.label}</span>
                          {holder ? (
                            <div className="flex items-center gap-1.5 ml-1 min-w-0">
                              <AvatarMiniBadge avatar={holder.avatar} size={20} />
                              <span className="truncate font-semibold text-slate-200">
                                {holder.name}
                              </span>
                              {holder.isHost && (
                                <span className="text-[10px] font-bold text-amber-300">
                                  HOST
                                </span>
                              )}
                            </div>
                          ) : (
                            <span className="text-slate-500">
                              {room.fillWithBots ? 'Open (or AI Bot)' : 'Open Slot'}
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] font-semibold text-slate-400 shrink-0">
                          {holder ? holder.kitName : 'Join Team'}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Room Chat */}
                <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 flex flex-col justify-between h-64">
                  <div className="text-xs font-bold text-slate-300 mb-2">
                    Lobby Chat
                  </div>
                  <div className="flex-1 overflow-y-auto space-y-1.5 pr-1 text-xs">
                    {chatMessages.length === 0 ? (
                      <div className="text-slate-500 italic">
                        Say hello to your lobby...
                      </div>
                    ) : (
                      chatMessages.map((m) => (
                        <div key={m.id} className="leading-snug">
                          <span
                            className="font-bold mr-1.5"
                            style={{
                              color: m.team ? TEAM_STYLES[m.team].hex : '#e2e8f0',
                            }}
                          >
                            {m.senderName}:
                          </span>
                          <span className="text-slate-200">{m.text}</span>
                        </div>
                      ))
                    )}
                  </div>
                  <form onSubmit={handleChatSubmit} className="mt-2 flex gap-2">
                    <input
                      type="text"
                      maxLength={120}
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      placeholder="Message lobby..."
                      className="flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-white outline-none focus:border-sky-400"
                    />
                    <button
                      type="submit"
                      className="rounded-lg bg-slate-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-600"
                    >
                      Send
                    </button>
                  </form>
                </div>
              </div>

              {/* Start Match Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="text-xs text-slate-400">
                  {room.fillWithBots
                    ? 'Empty team islands will spawn AI rivals.'
                    : 'Only joined human teams will compete.'}
                </div>
                {isHost ? (
                  <button
                    type="button"
                    data-start-online="true"
                    onClick={onStartOnlineMatch}
                    className="rounded-xl bg-amber-500 px-7 py-3 font-display text-base font-extrabold text-slate-950 shadow-lg hover:bg-amber-400"
                  >
                    Start Online Match
                  </button>
                ) : (
                  <div className="rounded-xl border border-slate-700 bg-slate-800/80 px-5 py-2.5 text-xs font-bold text-sky-300">
                    Waiting for host to start the match...
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
