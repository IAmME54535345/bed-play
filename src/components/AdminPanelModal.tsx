import React, { useEffect, useState } from 'react';
import {
  type BannedPlayerRecord,
  canRoleAdminBan,
  canRoleBuildLobby,
  canRoleManageServer,
  PRIVILEGE_ROLE_ORDER,
  PRIVILEGE_ROLES,
  type PrivilegeRole,
} from '../game/admin';
import type { LobbyPlayerState } from '../game/netProtocol';
import type { HudSnapshot } from '../game/types';

interface Props {
  hud: HudSnapshot;
  role: PrivilegeRole;
  isOwner: boolean;
  lobbyPlayers: LobbyPlayerState[];
  lobbySelfId: string | null;
  bannedPlayers: BannedPlayerRecord[];
  ownerRankedOverride: boolean;
  onChangeRole: (role: PrivilegeRole) => void;
  onPromotePlayer: (targetId: string, nextRole: 'admin' | 'builder' | 'player') => void;
  onKickLobbyPlayer: (targetId: string) => void;
  onBanLobbyPlayer: (lp: LobbyPlayerState, reason: string) => void;
  onBanPlayer: (name: string, reason: string) => void;
  onUnbanPlayer: (name: string) => void;
  onKickActor: (actorId: string) => void;
  onSlayActor: (actorId: string) => void;
  onHealActor: (actorId: string) => void;
  onToggleFly: () => void;
  onResetCastleBuild: () => void;
  onToggleGodMode: () => void;
  onToggleFrozenBots: () => void;
  onToggleOwnerRankedOverride: () => void;
  onGrantOwnerCoins: () => void;
  onGrantOwnerGems: () => void;
  onGrantMatchGear: () => void;
  onBreakEnemyBeds: () => void;
  onForceVictory: () => void;
  onBroadcast: (message: string) => void;
  onClose: () => void;
}

export const AdminPanelModal: React.FC<Props> = ({
  hud,
  role,
  isOwner,
  lobbyPlayers,
  lobbySelfId,
  bannedPlayers,
  ownerRankedOverride,
  onChangeRole,
  onPromotePlayer,
  onKickLobbyPlayer,
  onBanLobbyPlayer,
  onBanPlayer,
  onUnbanPlayer,
  onKickActor,
  onSlayActor,
  onHealActor,
  onToggleFly,
  onResetCastleBuild,
  onToggleGodMode,
  onToggleFrozenBots,
  onToggleOwnerRankedOverride,
  onGrantOwnerCoins,
  onGrantOwnerGems,
  onGrantMatchGear,
  onBreakEnemyBeds,
  onForceVictory,
  onBroadcast,
  onClose,
}) => {
  const [banName, setBanName] = useState('');
  const [banReason, setBanReason] = useState('');
  const [broadcastMsg, setBroadcastMsg] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  const canBuild = canRoleBuildLobby(role);
  const canBan = canRoleAdminBan(role);
  const canManage = isOwner && canRoleManageServer(role);
  const roleMeta = PRIVILEGE_ROLES[role];
  const roster = hud.roster ?? [];
  const editsCount = hud.castleEditsCount ?? 0;
  const inMatch = hud.phase === 'playing';

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape' || e.code === 'F4') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const submitBan = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = banName.trim();
    if (!trimmed) return;
    onBanPlayer(trimmed, banReason.trim() || 'Banned by Castle Staff');
    setBanName('');
    setBanReason('');
  };

  const submitBroadcast = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = broadcastMsg.trim();
    if (!trimmed) return;
    onBroadcast(trimmed);
    setBroadcastMsg('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(6, 10, 20, 0.84)' }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-console-title"
      data-admin-modal="true"
    >
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-amber-500/40 bg-slate-900 shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 bg-slate-950/90 px-5 py-4">
          <div className="flex items-center gap-3">
            <span
              className="rounded-md px-2.5 py-1 font-mono-num text-xs font-extrabold text-slate-950"
              style={{ backgroundColor: roleMeta.badgeColor }}
            >
              {roleMeta.shortTag}
            </span>
            <div>
              <h2 id="admin-console-title" className="font-display text-xl font-extrabold text-white">
                Castle Staff &amp; Role Console
              </h2>
              <p className="text-xs text-slate-400">{roleMeta.description}</p>
            </div>
          </div>

          <button
            type="button"
            data-close-admin="true"
            data-controller-back="true"
            onClick={onClose}
            className="rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-1.5 text-xs font-bold text-slate-200 hover:bg-slate-700"
          >
            Close [Esc]
          </button>
        </div>

        {/* Body */}
        <div className="grid flex-1 grid-cols-1 gap-4 overflow-y-auto p-5 lg:grid-cols-2">
          {/* Left Column: Role Modes + Castle Builder + Owner Overrides */}
          <div className="flex flex-col gap-4">
            {/* Role Mode Selector (Owner Only) */}
            {isOwner && (
              <section className="rounded-xl border border-slate-800 bg-slate-950/75 p-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-sm font-extrabold uppercase tracking-wider text-amber-300">
                    Owner Privilege Mode
                  </h3>
                  <span className="text-[11px] text-slate-400">Owner preview switch</span>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  {PRIVILEGE_ROLE_ORDER.map((rId) => {
                    const meta = PRIVILEGE_ROLES[rId];
                    const active = rId === role;
                    return (
                      <button
                        key={rId}
                        type="button"
                        data-role-btn={rId}
                        onClick={() => onChangeRole(rId)}
                        className={`rounded-lg border p-2.5 text-left transition-colors ${
                          active
                            ? 'border-amber-400 bg-slate-800 text-white'
                            : 'border-slate-800 bg-slate-900/90 text-slate-300 hover:border-slate-600'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-display text-sm font-extrabold">{meta.label}</span>
                          <span
                            className="rounded px-1.5 py-0.5 font-mono-num text-[10px] font-extrabold text-slate-950"
                            style={{ backgroundColor: meta.badgeColor }}
                          >
                            {meta.shortTag}
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] leading-snug text-slate-400">
                          {meta.canBuildLobby && meta.canAdminBan
                            ? 'Build + Ban + Promote'
                            : meta.canAdminBan
                              ? 'Ban / Kick / Match Mod'
                              : meta.canBuildLobby
                                ? 'Build & Edit Castle'
                                : 'Standard Player Mode'}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Castle Building Controls */}
            <section className="rounded-xl border border-slate-800 bg-slate-950/75 p-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-sm font-extrabold uppercase tracking-wider text-emerald-300">
                  Castle Building (Auto-Saved)
                </h3>
                <span
                  data-castle-edits-count="true"
                  className="font-mono-num text-xs font-bold text-slate-300"
                >
                  {editsCount} saved block{editsCount === 1 ? '' : 's'}
                </span>
              </div>
              {!canBuild ? (
                <p className="mt-2 rounded-lg border border-slate-800 bg-slate-900/80 p-3 text-xs text-slate-400">
                  {isOwner
                    ? 'Switch to Owner or Builder mode to place, break, and save blocks inside the Castle Lobby.'
                    : 'Only the Owner or promoted Builders can edit blocks inside the Castle Lobby.'}
                </p>
              ) : (
                <div className="mt-3 space-y-2.5">
                  <p className="text-xs text-slate-300">
                    Use slots <strong className="text-white">[1-9]</strong> in the Castle Lobby: Left-click breaks blocks, Right-click places blocks, and every change persists across reloads.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      data-toggle-fly="true"
                      disabled={hud.phase !== 'lobby'}
                      onClick={onToggleFly}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-bold ${
                        hud.lobbyFlyMode
                          ? 'border-sky-400 bg-sky-500 text-slate-950'
                          : 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700 disabled:opacity-50'
                      }`}
                    >
                      {hud.lobbyFlyMode ? 'Creative Flight: ON [F]' : 'Creative Flight: OFF [F]'}
                    </button>

                    {!confirmReset ? (
                      <button
                        type="button"
                        data-reset-castle="true"
                        onClick={() => setConfirmReset(true)}
                        className="rounded-lg border border-rose-500/50 bg-rose-950/60 px-3 py-1.5 text-xs font-bold text-rose-200 hover:bg-rose-900/70"
                      >
                        Reset Castle Build
                      </button>
                    ) : (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          data-confirm-reset-castle="true"
                          onClick={() => {
                            onResetCastleBuild();
                            setConfirmReset(false);
                          }}
                          className="rounded-lg bg-rose-500 px-3 py-1.5 text-xs font-extrabold text-slate-950 hover:bg-rose-400"
                        >
                          Confirm Reset
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmReset(false)}
                          className="rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-semibold text-slate-300"
                        >
                          Cancel
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </section>

            {/* Staff / Owner Powers */}
            <section className="rounded-xl border border-slate-800 bg-slate-950/75 p-4">
              <h3 className="font-display text-sm font-extrabold uppercase tracking-wider text-sky-300">
                Owner &amp; Admin Powers
              </h3>
              {!canBan ? (
                <p className="mt-2 rounded-lg border border-slate-800 bg-slate-900/80 p-3 text-xs text-slate-400">
                  Only the <strong className="text-amber-300">Owner</strong> and promoted{' '}
                  <strong className="text-rose-400">Admins</strong> can broadcast alerts and moderate matches.
                </p>
              ) : (
                <div className="mt-3 space-y-3">
                  <form onSubmit={submitBroadcast} className="flex gap-2">
                    <input
                      type="text"
                      value={broadcastMsg}
                      onChange={(e) => setBroadcastMsg(e.target.value)}
                      maxLength={80}
                      placeholder="Send Royal Banner announcement..."
                      aria-label="Broadcast message"
                      className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-extrabold text-slate-950 hover:bg-amber-400"
                    >
                      Broadcast
                    </button>
                  </form>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      data-toggle-god="true"
                      onClick={onToggleGodMode}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-bold ${
                        hud.godMode
                          ? 'border-amber-400 bg-amber-500 text-slate-950'
                          : 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700'
                      }`}
                    >
                      God Mode: {hud.godMode ? 'ON' : 'OFF'}
                    </button>

                    <button
                      type="button"
                      data-toggle-freeze="true"
                      onClick={onToggleFrozenBots}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-bold ${
                        hud.frozenBots
                          ? 'border-sky-400 bg-sky-500 text-slate-950'
                          : 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700'
                      }`}
                    >
                      Freeze Bots: {hud.frozenBots ? 'ON' : 'OFF'}
                    </button>

                    {canManage && (
                      <>
                        <button
                          type="button"
                          data-owner-ranked-override="true"
                          onClick={onToggleOwnerRankedOverride}
                          className={`rounded-lg border px-3 py-1.5 text-xs font-bold ${
                            ownerRankedOverride
                              ? 'border-violet-400 bg-violet-500 text-slate-950'
                              : 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700'
                          }`}
                        >
                          Owner Ranked Unlock: {ownerRankedOverride ? 'ON' : 'OFF'}
                        </button>
                        <button
                          type="button"
                          data-owner-coins="true"
                          onClick={onGrantOwnerCoins}
                          className="rounded-lg border border-yellow-500/60 bg-yellow-500/20 px-3 py-1.5 text-xs font-bold text-yellow-200 hover:bg-yellow-500/30"
                        >
                          +500 Coins
                        </button>
                        <button
                          type="button"
                          data-owner-gems="true"
                          onClick={onGrantOwnerGems}
                          className="rounded-lg border border-cyan-500/60 bg-cyan-500/20 px-3 py-1.5 text-xs font-bold text-cyan-200 hover:bg-cyan-500/30"
                        >
                          +100 Gems
                        </button>
                      </>
                    )}
                  </div>

                  {inMatch && (
                    <div className="flex flex-wrap gap-2 border-t border-slate-800 pt-2.5">
                      <button
                        type="button"
                        onClick={onGrantMatchGear}
                        className="rounded-lg border border-sky-500/60 bg-sky-500/20 px-3 py-1.5 text-xs font-bold text-sky-200 hover:bg-sky-500/30"
                      >
                        Give Diamond Gear
                      </button>
                      <button
                        type="button"
                        onClick={onBreakEnemyBeds}
                        className="rounded-lg border border-rose-500/60 bg-rose-500/20 px-3 py-1.5 text-xs font-bold text-rose-200 hover:bg-rose-500/30"
                      >
                        Break Enemy Beds
                      </button>
                      {canManage && (
                        <button
                          type="button"
                          onClick={onForceVictory}
                          className="rounded-lg border border-emerald-500/60 bg-emerald-500/20 px-3 py-1.5 text-xs font-bold text-emerald-200 hover:bg-emerald-500/30"
                        >
                          Force Victory
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}
            </section>
          </div>

          {/* Right Column: Ban Form + Live Roster + Banned Players */}
          <div className="flex flex-col gap-4">
            <section className="rounded-xl border border-slate-800 bg-slate-950/75 p-4">
              <h3 className="font-display text-sm font-extrabold uppercase tracking-wider text-rose-400">
                Ban &amp; Player Moderation
              </h3>
              {!canBan ? (
                <p className="mt-2 rounded-lg border border-slate-800 bg-slate-900/80 p-3 text-xs text-slate-400">
                  Only the <strong className="text-amber-300">Owner</strong> and promoted{' '}
                  <strong className="text-rose-400">Admins</strong> can view player emails, promote roles, or ban players.
                </p>
              ) : (
                <>
                  <form onSubmit={submitBan} className="mt-3 space-y-2">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        data-ban-input="true"
                        value={banName}
                        onChange={(e) => setBanName(e.target.value)}
                        maxLength={24}
                        placeholder="Player or bot name to ban..."
                        aria-label="Player name to ban"
                        className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:border-rose-400 focus:outline-none"
                      />
                      <button
                        type="submit"
                        data-ban-submit="true"
                        className="rounded-lg bg-rose-500 px-3.5 py-1.5 text-xs font-extrabold text-slate-950 hover:bg-rose-400"
                      >
                        Ban Player
                      </button>
                    </div>
                    <input
                      type="text"
                      data-ban-reason-input="true"
                      value={banReason}
                      onChange={(e) => setBanReason(e.target.value)}
                      maxLength={80}
                      placeholder="Reason (optional, e.g. Griefing / Teaming)"
                      aria-label="Ban reason"
                      className="w-full rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:border-rose-400 focus:outline-none"
                    />
                  </form>

                  {/* Online Connected Players (User & Email + Promotions) */}
                  <div className="mt-4">
                    <div className="mb-1.5 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-sky-300">
                      <span>Connected Players ({lobbyPlayers.length})</span>
                      <span>User · Email · Role</span>
                    </div>
                    {lobbyPlayers.length === 0 ? (
                      <div className="rounded-lg border border-dashed border-slate-800 bg-slate-900/60 p-3 text-center text-xs text-slate-400">
                        No online lobby players connected yet.
                      </div>
                    ) : (
                      <div
                        data-admin-lobby-players="true"
                        className="max-h-48 space-y-1.5 overflow-y-auto pr-1"
                      >
                        {lobbyPlayers.map((lp) => {
                          const lpRole = PRIVILEGE_ROLES[lp.role] ?? PRIVILEGE_ROLES.player;
                          const isSelf = lp.id === lobbySelfId;
                          const isTargetOwner = lp.role === 'owner';
                          return (
                            <div
                              key={lp.id}
                              data-admin-lobby-player={lp.id}
                              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-900/90 px-2.5 py-2 text-xs"
                            >
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5 font-bold text-white">
                                  <span
                                    className="rounded px-1.5 py-0.5 font-mono-num text-[9px] font-extrabold text-slate-950"
                                    style={{ backgroundColor: lpRole.badgeColor }}
                                  >
                                    {lpRole.shortTag}
                                  </span>
                                  <span className="truncate">{lp.name}</span>
                                  {isSelf && (
                                    <span className="rounded bg-amber-500/20 px-1.5 py-0.2 text-[10px] text-amber-300">
                                      YOU
                                    </span>
                                  )}
                                </div>
                                <div
                                  data-admin-player-email={lp.id}
                                  className="mt-0.5 truncate font-mono-num text-[11px] text-sky-300"
                                >
                                  {lp.email || 'Guest (Not signed in)'}
                                </div>
                              </div>

                              <div className="flex flex-wrap items-center gap-1">
                                {isOwner && !isSelf && !isTargetOwner && (
                                  <>
                                    <button
                                      type="button"
                                      data-promote-admin={lp.id}
                                      onClick={() => onPromotePlayer(lp.id, 'admin')}
                                      className={`rounded border px-2 py-0.5 text-[10px] font-bold ${
                                        lp.role === 'admin'
                                          ? 'border-rose-400 bg-rose-500 text-slate-950'
                                          : 'border-rose-500/40 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25'
                                      }`}
                                    >
                                      Admin
                                    </button>
                                    <button
                                      type="button"
                                      data-promote-builder={lp.id}
                                      onClick={() => onPromotePlayer(lp.id, 'builder')}
                                      className={`rounded border px-2 py-0.5 text-[10px] font-bold ${
                                        lp.role === 'builder'
                                          ? 'border-emerald-400 bg-emerald-500 text-slate-950'
                                          : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25'
                                      }`}
                                    >
                                      Builder
                                    </button>
                                    <button
                                      type="button"
                                      data-promote-player={lp.id}
                                      onClick={() => onPromotePlayer(lp.id, 'player')}
                                      className={`rounded border px-2 py-0.5 text-[10px] font-bold ${
                                        lp.role === 'player'
                                          ? 'border-sky-400 bg-sky-500 text-slate-950'
                                          : 'border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700'
                                      }`}
                                    >
                                      Player
                                    </button>
                                  </>
                                )}
                                {!isSelf && !isTargetOwner && (
                                  <>
                                    <button
                                      type="button"
                                      data-kick-lobby={lp.id}
                                      onClick={() => onKickLobbyPlayer(lp.id)}
                                      className="rounded border border-slate-600 bg-slate-800 px-2 py-0.5 text-[10px] font-bold text-slate-200 hover:bg-slate-700"
                                    >
                                      Kick
                                    </button>
                                    <button
                                      type="button"
                                      data-ban-lobby={lp.id}
                                      onClick={() => onBanLobbyPlayer(lp, 'Banned by Castle Staff')}
                                      className="rounded border border-rose-500/50 bg-rose-500/20 px-2 py-0.5 text-[10px] font-bold text-rose-300 hover:bg-rose-500/30"
                                    >
                                      Ban
                                    </button>
                                  </>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Live Match Session Roster */}
                  {roster.length > 0 && (
                    <div className="mt-4">
                      <div className="mb-1.5 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        <span>Match Actors ({roster.length})</span>
                        <span>HP · Actions</span>
                      </div>
                      <div className="max-h-40 space-y-1.5 overflow-y-auto pr-1">
                        {roster.map((actor) => (
                          <div
                            key={actor.id}
                            className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-900/90 px-2.5 py-1.5 text-xs"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 truncate font-bold text-white">
                                <span>{actor.name}</span>
                                {actor.isPlayer && (
                                  <span className="rounded bg-amber-500/20 px-1.5 py-0.2 text-[10px] text-amber-300">
                                    YOU
                                  </span>
                                )}
                                {actor.isBot && (
                                  <span className="rounded bg-slate-800 px-1.5 py-0.2 text-[10px] text-slate-400">
                                    BOT
                                  </span>
                                )}
                              </div>
                              <div className="font-mono-num text-[10px] text-slate-400">
                                {actor.team.toUpperCase()} · {actor.alive ? `${actor.hp}/${actor.maxHp} HP` : 'ELIMINATED'}
                              </div>
                            </div>

                            <div className="flex shrink-0 items-center gap-1">
                              <button
                                type="button"
                                onClick={() => onHealActor(actor.id)}
                                className="rounded border border-emerald-500/50 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300 hover:bg-emerald-500/25"
                              >
                                Heal
                              </button>
                              {!actor.isPlayer && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => onSlayActor(actor.id)}
                                    className="rounded border border-amber-500/50 bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-300 hover:bg-amber-500/25"
                                  >
                                    Slay
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => onKickActor(actor.id)}
                                    className="rounded border border-slate-600 bg-slate-800 px-2 py-0.5 text-[10px] font-bold text-slate-200 hover:bg-slate-700"
                                  >
                                    Kick
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => onBanPlayer(actor.name, 'Banned from match')}
                                    className="rounded border border-rose-500/50 bg-rose-500/20 px-2 py-0.5 text-[10px] font-bold text-rose-300 hover:bg-rose-500/30"
                                  >
                                    Ban
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </section>

            {/* Banned Players List */}
            <section
              data-banned-list="true"
              className="flex flex-1 flex-col rounded-xl border border-slate-800 bg-slate-950/75 p-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-sm font-extrabold uppercase tracking-wider text-slate-200">
                  Banned Players ({bannedPlayers.length})
                </h3>
                <span className="text-[11px] text-slate-500">Blocked from matches</span>
              </div>

              {bannedPlayers.length === 0 ? (
                <div className="mt-3 rounded-lg border border-dashed border-slate-800 bg-slate-900/60 p-4 text-center text-xs text-slate-400">
                  No banned players. Banned names and emails are prevented from spawning in matches or joining your lobby.
                </div>
              ) : (
                <div className="mt-2.5 max-h-48 space-y-1.5 overflow-y-auto pr-1">
                  {bannedPlayers.map((rec) => (
                    <div
                      key={rec.name}
                      className="flex items-center justify-between gap-2 rounded-lg border border-rose-900/50 bg-rose-950/25 px-3 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="truncate font-bold text-rose-200">{rec.name}</div>
                        <div className="truncate text-[11px] text-slate-400">
                          {rec.email ? `${rec.email} · ` : ''}
                          {rec.reason} · by {rec.bannedBy}
                        </div>
                      </div>
                      {canBan && (
                        <button
                          type="button"
                          data-unban-btn={rec.name}
                          onClick={() => onUnbanPlayer(rec.name)}
                          className="shrink-0 rounded-md border border-slate-700 bg-slate-800 px-2.5 py-1 text-[11px] font-bold text-slate-200 hover:border-emerald-400 hover:text-emerald-300"
                        >
                          Unban
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      </div>
    </div>
  );
};
