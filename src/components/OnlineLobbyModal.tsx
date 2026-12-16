import React, { useEffect, useState } from 'react';
import type { AuthUserSummary } from '../game/account';
import type { AvatarConfig } from '../game/avatar';
import { GAME_MODES, getNextMapChoice, MAP_THEMES } from '../game/map';
import type {
  RoomChatMessage,
  RoomStatePayload,
  RoomSummary,
} from '../game/netProtocol';
import { extractRoomCodeInput } from '../game/netProtocol';
import {
  getRankedWinsRemaining,
  isRankedUnlocked,
  RANKED_REQUIRED_WINS,
  type RankProfile,
} from '../game/rank';
import type { GameMode, MapChoice, TeamId } from '../game/types';
import { GoogleGlyph } from './AccountModal';
import { AvatarMiniBadge } from './AvatarModal';

interface Props {
  playerName: string;
  onChangePlayerName: (name: string) => void;
  authUser: AuthUserSummary | null;
  onOpenAccountModal: () => void;
  selectedMode: GameMode;
  selectedMapChoice: MapChoice;
  rankProfile: RankProfile;
  isRanked: boolean;
  onSelectMode: (mode: GameMode) => void;
  onSelectMapTheme: (mapTheme: MapChoice) => void;
  onSelectRanked: (ranked: boolean) => void;
  avatar: AvatarConfig;
  connected: boolean;
  pingMs: number;
  room: RoomStatePayload | null;
  chatMessages: RoomChatMessage[];
  publicRooms: RoomSummary[];
  errorMsg: string | null;
  onClearError: () => void;
  onCreateRoom: (visibility: 'private' | 'public', fillWithBots: boolean, modeOverride?: GameMode) => void;
  onJoinRoom: (code: string) => void;
  onQuickMatch: () => void;
  onRefreshRooms: () => void;
  onLeaveRoom: () => void;
  onSetMode: (mode: GameMode) => void;
  onSetMapTheme: (mapTheme: MapChoice) => void;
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
  purple: { label: 'Purple', hex: '#a855f7' },
};

const MODE_LIST: GameMode[] = ['1v1', 'solo', '2v2', '3v3', '4v4'];

export const OnlineLobbyModal: React.FC<Props> = ({
  playerName,
  onChangePlayerName,
  authUser,
  onOpenAccountModal,
  selectedMode,
  selectedMapChoice,
  rankProfile,
  isRanked,
  onSelectMode,
  onSelectMapTheme,
  onSelectRanked,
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
  onSetMode,
  onSetMapTheme,
  onSetTeam,
  onToggleFillBots,
  onSendChat,
  onStartOnlineMatch,
  onClose,
}) => {
  const [joinCode, setJoinCode] = useState('');
  const [fillBots, setFillBots] = useState(true);
  const [chatInput, setChatInput] = useState('');
  const [copiedKind, setCopiedKind] = useState<'code' | 'link' | null>(null);

  useEffect(() => {
    if (!room) {
      onRefreshRooms();
    }
  }, [room, onRefreshRooms]);

  const copyTextSafely = (text: string, kind: 'code' | 'link') => {
    const done = () => {
      setCopiedKind(kind);
      window.setTimeout(() => setCopiedKind((prev) => (prev === kind ? null : prev)), 1800);
    };
    if (navigator.clipboard?.writeText) {
      navigator.clipboard
        .writeText(text)
        .then(done)
        .catch(() => {
          try {
            const ta = document.createElement('textarea');
            ta.value = text;
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            ta.select();
            document.execCommand('copy');
            document.body.removeChild(ta);
            done();
          } catch {
            // Ignore clipboard errors
          }
        });
      return;
    }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      done();
    } catch {
      // Ignore clipboard errors
    }
  };

  const handleCopyCode = () => {
    if (!room) return;
    copyTextSafely(room.code, 'code');
  };

  const handleCopyInvite = () => {
    if (!room) return;
    const url = `${window.location.origin}${window.location.pathname}?room=${room.code}`;
    copyTextSafely(url, 'link');
  };

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = chatInput.trim();
    if (!trimmed) return;
    onSendChat(trimmed);
    setChatInput('');
  };

  const isHost = Boolean(room && room.hostId === room.selfId);
  const rankedUnlocked = isRankedUnlocked(rankProfile);
  const winsRemaining = getRankedWinsRemaining(rankProfile);
  const effectiveRanked = isRanked && rankedUnlocked;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/85 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="online-modal-title"
    >
      <div className="w-full max-w-3xl rounded-2xl border border-slate-700 bg-slate-900 text-slate-100 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 bg-slate-950/60 px-6 py-4">
          <div className="flex items-center gap-3">
            <AvatarMiniBadge avatar={avatar} size={34} />
            <div>
              <h2 id="online-modal-title" className="font-display text-xl font-extrabold text-white">
                Online Multiplayer
              </h2>
              <p className="text-xs text-slate-400">
                Play private rooms with friends or jump into public Bed Wars lobbies
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {connected ? (
              <span className="font-mono-num text-xs text-emerald-400">
                {pingMs > 0 ? `Online · ${pingMs}ms` : 'Online'}
              </span>
            ) : (
              <span className="font-mono-num text-xs text-amber-300">
                Connecting...
              </span>
            )}
            <button
              type="button"
              data-controller-back="true"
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
              {/* Profile & Mode Row */}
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
                    data-controller-initial="true"
                    type="text"
                    maxLength={16}
                    value={playerName}
                    onChange={(e) => onChangePlayerName(e.target.value)}
                    placeholder="Your name..."
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white outline-none focus:border-sky-400"
                  />
                </div>
                <div className="flex items-center gap-3 text-right">
                  <button
                    type="button"
                    data-online-account-btn="true"
                    onClick={onOpenAccountModal}
                    className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs ${
                      authUser
                        ? 'border-emerald-500/50 bg-emerald-950/40 text-emerald-200 hover:border-emerald-400'
                        : 'border-slate-600 bg-slate-900 text-slate-200 hover:border-sky-400'
                    }`}
                  >
                    <GoogleGlyph size={14} />
                    <span>{authUser ? authUser.displayName : 'Google Login'}</span>
                  </button>
                  <div>
                    <div className="text-[11px] text-slate-400">Loadout</div>
                    <div className="mt-0.5 text-sm font-bold text-sky-300">
                      Equal Gear
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-300">Match Mode &amp; Arena Map</span>
                    <button
                      type="button"
                      onClick={() => onSelectRanked(false)}
                      className={`rounded border px-2 py-0.5 text-[10px] font-bold ${
                        !effectiveRanked
                          ? 'border-amber-400 bg-slate-800 text-white'
                          : 'border-slate-700 bg-slate-900 text-slate-400'
                      }`}
                    >
                      Casual
                    </button>
                    <button
                      type="button"
                      disabled={!rankedUnlocked}
                      onClick={() => onSelectRanked(true)}
                      title={
                        rankedUnlocked
                          ? 'Play Ranked online matches'
                          : `Win ${winsRemaining} more match${winsRemaining === 1 ? '' : 'es'} to unlock Ranked`
                      }
                      className={`rounded border px-2 py-0.5 text-[10px] font-bold ${
                        !rankedUnlocked
                          ? 'border-slate-800 bg-slate-950 text-slate-500 cursor-not-allowed'
                          : effectiveRanked
                            ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                            : 'border-slate-700 bg-slate-900 text-slate-400'
                      }`}
                    >
                      {rankedUnlocked
                        ? 'Ranked'
                        : `Ranked Locked (${rankProfile.wins}/${RANKED_REQUIRED_WINS}W)`}
                    </button>
                  </div>
                  {(() => {
                    const mapDisp =
                      selectedMapChoice === 'random'
                        ? { name: 'Random (All 8)', accentHex: '#38bdf8' }
                        : MAP_THEMES[selectedMapChoice];
                    return (
                      <button
                        type="button"
                        onClick={() => onSelectMapTheme(getNextMapChoice(selectedMapChoice))}
                        className="text-[11px] font-bold hover:underline"
                        style={{ color: mapDisp.accentHex }}
                      >
                        {mapDisp.name} · Next Map ↻
                      </button>
                    );
                  })()}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {MODE_LIST.map((m) => {
                    const active = selectedMode === m;
                    const theme =
                      active && selectedMapChoice === 'random'
                        ? { name: 'Random Arena', accentHex: '#38bdf8' }
                        : MAP_THEMES[
                            active && selectedMapChoice !== 'random'
                              ? selectedMapChoice
                              : GAME_MODES[m].defaultMap
                          ];
                    return (
                      <button
                        key={m}
                        type="button"
                        data-online-mode={m}
                        onClick={() => onSelectMode(m)}
                        className={`rounded-lg border px-2 py-1.5 text-left transition-colors ${
                          active
                            ? 'border-amber-400 bg-slate-800 text-amber-300'
                            : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-600'
                        }`}
                      >
                        <div className="text-[11px] font-bold truncate">{GAME_MODES[m].shortLabel}</div>
                        <div className="text-[10px] truncate" style={{ color: active ? theme.accentHex : '#94a3b8' }}>
                          {theme.name}
                        </div>
                      </button>
                    );
                  })}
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

                  {selectedMode === '1v1' ? (
                    <div className="rounded-lg border border-sky-500/40 bg-sky-500/10 px-3 py-1.5 text-xs font-semibold text-sky-200">
                      1v1 Duel is players-only — zero AI bots.
                    </div>
                  ) : (
                    <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={fillBots}
                        onChange={(e) => setFillBots(e.target.checked)}
                        className="rounded border-slate-600 bg-slate-800 accent-amber-500"
                      />
                      <span>Fill empty teams with AI bots</span>
                    </label>
                  )}

                  <div className="space-y-2">
                    <button
                      type="button"
                      data-create-private="true"
                      data-controller-start="true"
                      onClick={() => onCreateRoom('private', selectedMode === '1v1' ? false : fillBots)}
                      className="w-full rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-extrabold text-slate-950 hover:bg-amber-400"
                    >
                      {selectedMode === '1v1' ? 'Create 1v1 Friend Duel (No Bots)' : 'Create Friend Room'}
                    </button>
                    {selectedMode !== '1v1' && (
                      <button
                        type="button"
                        data-create-1v1="true"
                        onClick={() => onCreateRoom('private', false, '1v1')}
                        className="w-full rounded-xl border border-sky-400/50 bg-sky-500/15 px-4 py-2 text-xs font-extrabold text-sky-200 hover:bg-sky-500/25"
                      >
                        Create 1v1 Friend Duel (No Bots)
                      </button>
                    )}
                  </div>

                  <div className="pt-2 border-t border-slate-800">
                    <label
                      htmlFor="join-room-code"
                      className="block text-xs font-semibold text-slate-300 mb-1.5"
                    >
                      Have a Friend&apos;s Room Code or Invite Link?
                    </label>
                    <div className="flex gap-2">
                      <input
                        id="join-room-code"
                        type="text"
                        value={joinCode}
                        onChange={(e) => setJoinCode(extractRoomCodeInput(e.target.value))}
                        placeholder="Code or invite link..."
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
                      data-controller-alt="true"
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
                              <span className="ml-2 font-mono-num text-amber-300">
                                {GAME_MODES[r.mode]?.shortLabel.toUpperCase() ?? 'SOLO'}
                              </span>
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
                  <div className="mt-0.5 flex flex-wrap items-center gap-2">
                    <span
                      data-testid="room-code"
                      className="font-mono-num text-2xl font-extrabold tracking-widest text-amber-300"
                    >
                      {room.code}
                    </span>
                    <button
                      type="button"
                      data-copy-code-btn="true"
                      onClick={handleCopyCode}
                      className="rounded-lg border border-amber-400/50 bg-amber-500/15 px-2.5 py-1.5 text-xs font-bold text-amber-200 hover:bg-amber-500/25"
                    >
                      {copiedKind === 'code' ? 'Copied Code!' : 'Copy Code'}
                    </button>
                    <button
                      type="button"
                      data-copy-invite-btn="true"
                      onClick={handleCopyInvite}
                      className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-bold text-slate-200 hover:bg-slate-700"
                    >
                      {copiedKind === 'link' ? 'Copied Link!' : 'Copy Invite Link'}
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {room.mode === '1v1' ? (
                    <span className="rounded-lg border border-sky-500/40 bg-sky-500/15 px-3 py-1.5 text-xs font-bold text-sky-200">
                      Players Only · No Bots
                    </span>
                  ) : (
                    isHost && (
                      <label className="flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs text-slate-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={room.fillWithBots}
                          onChange={(e) => onToggleFillBots(e.target.checked)}
                          className="accent-amber-500"
                        />
                        <span>Fill Empty Teams w/ Bots</span>
                      </label>
                    )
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

              {/* Mode & Map Picker + Players */}
              {(() => {
                const roomMapChoice: MapChoice = room.mapTheme ?? 'random';
                const roomTheme =
                  roomMapChoice === 'random'
                    ? { name: 'Random Arena', accentHex: '#38bdf8' }
                    : MAP_THEMES[roomMapChoice];
                return (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/60 px-4 py-2.5">
                    <div className="text-xs text-slate-300">
                      <span className="font-bold text-amber-300">{GAME_MODES[room.mode].label}</span>
                      <span className="ml-2 font-semibold" style={{ color: roomTheme.accentHex }}>
                        {roomTheme.name}
                      </span>
                      {isHost && (
                        <button
                          type="button"
                          onClick={() => onSetMapTheme(getNextMapChoice(roomMapChoice))}
                          className="ml-2 text-[11px] font-semibold text-slate-300 hover:text-white underline underline-offset-2"
                        >
                          ↻ Switch Map
                        </button>
                      )}
                    </div>
                    {isHost && (
                      <div className="flex items-center gap-1.5">
                        {MODE_LIST.map((m) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() => onSetMode(m)}
                            className={`rounded-md border px-2.5 py-1 text-[11px] font-bold ${
                              room.mode === m
                                ? 'border-amber-400 bg-slate-800 text-amber-300'
                                : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500'
                            }`}
                          >
                            {GAME_MODES[m].shortLabel}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })()}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-2 max-h-72 overflow-y-auto">
                  <div className="text-xs font-bold text-slate-300">
                    Choose Your Team ({room.members.length}/{GAME_MODES[room.mode].activeTeams.length * GAME_MODES[room.mode].playersPerTeam} Players)
                  </div>
                  {GAME_MODES[room.mode].activeTeams.map((tid) => {
                    const teamMembers = room.members.filter((m) => m.team === tid);
                    const cap = GAME_MODES[room.mode].playersPerTeam;
                    const isSelfTeam = teamMembers.some((m) => m.id === room.selfId);
                    const isFull = teamMembers.length >= cap;
                    const meta = TEAM_STYLES[tid];
                    return (
                      <button
                        key={tid}
                        type="button"
                        data-team-pick={tid}
                        disabled={isFull && !isSelfTeam}
                        onClick={() => onSetTeam(tid)}
                        className={`w-full rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                          isSelfTeam
                            ? 'border-amber-400 bg-slate-800'
                            : isFull
                              ? 'border-slate-800 bg-slate-900/90 opacity-90 cursor-default'
                              : 'border-slate-800 bg-slate-900/60 hover:border-slate-600'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span
                              className="h-3.5 w-3.5 rounded-sm shrink-0"
                              style={{ backgroundColor: meta.hex }}
                            />
                            <span className="font-bold text-white">{meta.label}</span>
                            <span className="font-mono-num text-[10px] text-slate-400">
                              ({teamMembers.length}/{cap})
                            </span>
                          </div>
                          <span className="text-[11px] font-semibold text-slate-400">
                            {isSelfTeam ? 'Your Team' : isFull ? 'Full' : 'Join Team'}
                          </span>
                        </div>
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {teamMembers.map((holder) => (
                            <div
                              key={holder.id}
                              className="flex items-center gap-1 rounded bg-slate-900/90 px-1.5 py-0.5 text-[11px]"
                            >
                              <AvatarMiniBadge avatar={holder.avatar} size={16} />
                              <span className="font-semibold text-slate-200">{holder.name}</span>
                              {holder.isHost && (
                                <span className="text-[9px] font-bold text-amber-300">HOST</span>
                              )}
                            </div>
                          ))}
                          {teamMembers.length < cap && (
                            <span className="text-[11px] text-slate-500">
                              {room.mode === '1v1'
                                ? '+ Waiting for Friend'
                                : room.fillWithBots
                                  ? `+ ${cap - teamMembers.length} AI Bot`
                                  : `+ ${cap - teamMembers.length} Open`}
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Room Chat */}
                <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 flex flex-col justify-between h-72">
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
                  {room.mode === '1v1'
                    ? room.members.length < 2
                      ? 'Share your invite code or link — 1v1 Duel starts once your friend joins!'
                      : 'Both players ready for 1v1 Duel (no AI bots).'
                    : room.fillWithBots
                      ? 'Empty team islands will spawn AI rivals.'
                      : 'Only joined human teams will compete.'}
                </div>
                {isHost ? (
                  <button
                    type="button"
                    data-start-online="true"
                    data-controller-start="true"
                    disabled={room.mode === '1v1' && room.members.length < 2}
                    onClick={onStartOnlineMatch}
                    className="rounded-xl bg-amber-500 px-7 py-3 font-display text-base font-extrabold text-slate-950 shadow-lg hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 disabled:shadow-none"
                  >
                    {room.mode === '1v1' && room.members.length < 2
                      ? 'Waiting for Friend (1/2)...'
                      : 'Start Online Match'}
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
