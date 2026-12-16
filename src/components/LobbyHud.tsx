import React, { useState } from 'react';
import {
  canRoleAdminBan,
  canRoleBuildLobby,
  PRIVILEGE_ROLE_ORDER,
  PRIVILEGE_ROLES,
  type PrivilegeRole,
} from '../game/admin';
import { type AuthUserSummary } from '../game/account';
import { type AvatarConfig } from '../game/avatar';
import { type ControllerStatus, getControllerButtonLabels } from '../game/gamepad';
import type { LobbyPlayerState } from '../game/netProtocol';
import {
  getSeasonLevelProgress,
  type SeasonLevelProfile,
} from '../game/levels';
import {
  getRankFromPoints,
  isRankedUnlocked,
  RANKED_REQUIRED_WINS,
  type RankProfile,
} from '../game/rank';
import { type GameSettings } from '../game/settings';
import type { HudSnapshot } from '../game/types';
import { GoogleGlyph } from './AccountModal';
import { AvatarMiniBadge } from './AvatarModal';
import { SlotGlyph } from './ItemIcons';
import { RankEmblemSvg, SeasonLevelBadge } from './RankBadge';

interface Props {
  hud: HudSnapshot;
  coins: number;
  gems: number;
  avatar: AvatarConfig;
  authUser: AuthUserSummary | null;
  isOwner: boolean;
  settings: GameSettings;
  rankProfile: RankProfile;
  seasonProfile: SeasonLevelProfile;
  privilegeRole: PrivilegeRole;
  crateTickets: number;
  lobbyPlayers: LobbyPlayerState[];
  lobbyConnected: boolean;
  controllerStatus: ControllerStatus;
  lobbyBanner: { title: string; subtitle: string; accent: string } | null;
  onOpenLobbyMenu: () => void;
  onOpenAdminModal: () => void;
  onOpenAccountModal: () => void;
  onOpenCrates: () => void;
  onOpenCodes: () => void;
  onChangeRole: (role: PrivilegeRole) => void;
  onSelectSlot: (idx: number) => void;
  onToggleFly: () => void;
  onPlayClick: () => void;
  onOpenOnlineModal: () => void;
  onOpenAvatarModal: () => void;
  onOpenSettingsModal: () => void;
  onOpenRankModal: () => void;
  onToggleMusic: () => void;
  onToggleMute: () => void;
  onReplayIntro: () => void;
  onInteractTarget: () => void;
}

export const LobbyHud: React.FC<Props> = ({
  hud,
  coins,
  gems,
  avatar,
  authUser,
  isOwner,
  settings,
  rankProfile,
  seasonProfile,
  privilegeRole,
  crateTickets,
  lobbyPlayers,
  lobbyConnected,
  controllerStatus,
  lobbyBanner,
  onOpenLobbyMenu,
  onOpenAdminModal,
  onOpenAccountModal,
  onOpenCrates,
  onOpenCodes,
  onChangeRole,
  onSelectSlot,
  onToggleFly,
  onPlayClick,
  onOpenOnlineModal,
  onOpenAvatarModal,
  onOpenSettingsModal,
  onOpenRankModal,
  onToggleMusic,
  onToggleMute,
  onReplayIntro,
  onInteractTarget,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [rosterOpen, setRosterOpen] = useState(false);

  const roleMeta = PRIVILEGE_ROLES[privilegeRole];
  const canBuild = canRoleBuildLobby(privilegeRole);
  const canOpenStaff =
    isOwner || canRoleBuildLobby(privilegeRole) || canRoleAdminBan(privilegeRole);
  const rank = getRankFromPoints(rankProfile.points);
  const season = getSeasonLevelProgress(seasonProfile.xp);
  const rankedUnlocked = isRankedUnlocked(rankProfile);
  const pad = controllerStatus.connected
    ? getControllerButtonLabels(controllerStatus.brand)
    : null;

  return (
    <div
      className="fixed inset-0 z-20 flex flex-col justify-between pointer-events-none select-none"
      data-lobby-hud="true"
    >
      {/* Minimal Top Corners */}
      <div className="flex flex-wrap items-start justify-between gap-2 p-2.5 sm:p-3 md:px-5 md:pt-4">
        {/* Top-Left: Coins + Gems + Rank + Codes + Crates */}
        <div className="pointer-events-auto flex min-w-0 flex-wrap items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            data-open-rank="true"
            onClick={onOpenRankModal}
            className="flex flex-col rounded-xl border border-slate-700/90 bg-slate-950/90 px-3 py-1.5 shadow-lg hover:border-amber-400"
          >
            <div className="flex items-center gap-2">
              <SeasonLevelBadge level={season.level} size={20} />
              <span
                data-hud-level="true"
                className="font-mono-num text-xs font-extrabold"
                style={{ color: season.band.trimHex }}
              >
                LVL {season.level}
              </span>
              <span className="text-slate-600">·</span>
              <RankEmblemSvg tier={rank.tier} size={18} />
              <span data-hud-coins="true" className="font-mono-num text-xs font-extrabold text-yellow-300">
                {coins}c
              </span>
              <span className="text-slate-600">·</span>
              <span data-hud-gems="true" className="font-mono-num text-xs font-extrabold text-cyan-300">
                {gems}g
              </span>
              <span className="hidden sm:inline text-slate-600">·</span>
              <span
                className="hidden sm:inline text-[11px] font-bold"
                style={{ color: rankedUnlocked ? rank.tier.glowHex : '#cbd5e1' }}
              >
                {rankedUnlocked
                  ? rank.tier.name
                  : `${rankProfile.wins}/${RANKED_REQUIRED_WINS}W`}
              </span>
            </div>
            <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-slate-800/90">
              <div
                className="h-full transition-all duration-300"
                style={{
                  width: `${Math.max(4, season.percent)}%`,
                  backgroundColor: season.band.accentHex,
                }}
              />
            </div>
          </button>

          <button
            type="button"
            data-open-codes="true"
            onClick={onOpenCodes}
            className="rounded-xl border border-rose-400/70 bg-slate-950/90 px-3 py-2 text-xs font-extrabold text-rose-200 shadow-lg hover:bg-rose-950/80 whitespace-nowrap"
          >
            Codes
          </button>

          <button
            type="button"
            data-open-crates="true"
            onClick={onOpenCrates}
            className="rounded-xl border border-amber-400/70 bg-slate-950/90 px-3 py-2 text-xs font-extrabold text-amber-200 shadow-lg hover:bg-slate-900 whitespace-nowrap"
          >
            Crates{crateTickets > 0 ? ` (${crateTickets})` : ''}
          </button>

          <div className="relative">
            <button
              type="button"
              data-lobby-players-btn="true"
              onClick={() => setRosterOpen((prev) => !prev)}
              className="flex items-center gap-1.5 rounded-xl border border-emerald-400/60 bg-slate-950/90 px-3 py-2 text-xs font-extrabold text-emerald-200 shadow-lg hover:bg-slate-900 whitespace-nowrap"
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  lobbyConnected ? 'bg-emerald-400' : 'bg-amber-400'
                }`}
              />
              <span data-lobby-players-count="true" className="font-mono-num">
                {Math.max(1, lobbyPlayers.length)} in Castle
              </span>
            </button>

            {rosterOpen && (
              <div
                data-lobby-players-roster="true"
                className="absolute left-0 top-11 z-30 w-60 rounded-2xl border border-slate-700 bg-slate-950/96 p-2.5 shadow-2xl"
              >
                <div className="mb-1.5 flex items-center justify-between text-[11px] font-bold text-slate-300">
                  <span>Castle Lobby ({Math.max(1, lobbyPlayers.length)})</span>
                  <span className="text-emerald-300">
                    {lobbyConnected ? 'Live Sync' : 'Connecting...'}
                  </span>
                </div>
                {lobbyPlayers.length === 0 ? (
                  <div className="rounded-lg bg-slate-900/90 px-2.5 py-2 text-xs text-slate-400">
                    Waiting for lobby sync...
                  </div>
                ) : (
                  <div className="max-h-48 space-y-1 overflow-y-auto">
                    {lobbyPlayers.map((lp) => {
                      const lpRole = PRIVILEGE_ROLES[lp.role] ?? PRIVILEGE_ROLES.player;
                      return (
                        <div
                          key={lp.id}
                          className="flex items-center justify-between gap-2 rounded-lg bg-slate-900/90 px-2 py-1.5 text-xs"
                        >
                          <div className="flex min-w-0 items-center gap-1.5">
                            <AvatarMiniBadge avatar={lp.avatar} size={18} />
                            {lp.role !== 'player' && (
                              <span
                                className="rounded px-1 py-0.5 font-mono-num text-[9px] font-extrabold text-slate-950"
                                style={{ backgroundColor: lpRole.badgeColor }}
                              >
                                {lpRole.shortTag}
                              </span>
                            )}
                            <span className="truncate font-bold text-white">{lp.name}</span>
                          </div>
                          <span className="font-mono-num text-[10px] font-bold text-sky-300 shrink-0">
                            Lv{lp.level ?? 1}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Top-Right: Role (Owner/Promoted Staff Only), Audio & Menu */}
        <div className="pointer-events-auto relative ml-auto flex flex-wrap items-center justify-end gap-1.5">
          {isOwner ? (
            <div className="flex items-center gap-1 rounded-xl border border-slate-700/90 bg-slate-950/90 px-2 py-1 shadow-lg">
              <span
                data-role-badge={privilegeRole}
                className="rounded px-1.5 py-0.5 font-mono-num text-[10px] font-extrabold text-slate-950"
                style={{ backgroundColor: roleMeta.badgeColor }}
              >
                {roleMeta.shortTag}
              </span>
              <select
                aria-label="Privilege Mode"
                data-role-select="true"
                value={privilegeRole}
                onChange={(e) => onChangeRole(e.target.value as PrivilegeRole)}
                className="bg-transparent pr-1 text-xs font-extrabold text-amber-300 focus:outline-none"
              >
                {PRIVILEGE_ROLE_ORDER.map((rId) => (
                  <option key={rId} value={rId} className="bg-slate-950 text-white">
                    {PRIVILEGE_ROLES[rId].label}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            privilegeRole !== 'player' && (
              <span
                data-role-badge={privilegeRole}
                className="rounded-xl border border-slate-700/90 bg-slate-950/90 px-2.5 py-1.5 font-mono-num text-[11px] font-extrabold shadow-lg"
                style={{ color: roleMeta.badgeColor }}
              >
                {roleMeta.shortTag}
              </span>
            )
          )}

          {canOpenStaff && (
            <button
              type="button"
              data-open-admin="true"
              onClick={onOpenAdminModal}
              className="rounded-xl border border-rose-400/70 bg-slate-950/90 px-3 py-2 text-xs font-extrabold text-rose-200 shadow-lg hover:border-rose-400 hover:bg-slate-900 whitespace-nowrap"
            >
              Staff [F4]
            </button>
          )}

          {canBuild && (
            <button
              type="button"
              data-lobby-fly-btn="true"
              onClick={onToggleFly}
              className={`rounded-xl border px-2.5 py-2 text-xs font-extrabold shadow-lg whitespace-nowrap ${
                hud.lobbyFlyMode
                  ? 'border-sky-400 bg-sky-500 text-slate-950'
                  : 'border-slate-700 bg-slate-950/90 text-sky-200 hover:border-sky-400'
              }`}
            >
              {hud.lobbyFlyMode ? 'Fly: ON' : 'Fly'}
            </button>
          )}

          <button
            type="button"
            data-title-mute-toggle="true"
            onClick={onToggleMute}
            aria-label={settings.muted ? 'Unmute All Audio' : 'Mute All Audio'}
            className={`flex h-9 w-9 items-center justify-center rounded-xl border shadow-lg transition-colors ${
              settings.muted
                ? 'border-rose-500/70 bg-rose-950/85 text-rose-200'
                : 'border-slate-700 bg-slate-950/90 text-slate-200 hover:border-amber-400'
            }`}
          >
            {settings.muted ? (
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M11 5L6 9H2v6h4l5 4V5z" />
                <line x1="23" y1="9" x2="17" y2="15" />
                <line x1="17" y1="9" x2="23" y2="15" />
              </svg>
            ) : (
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M11 5L6 9H2v6h4l5 4V5z" />
                <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
              </svg>
            )}
          </button>

          <button
            type="button"
            data-open-account="true"
            onClick={onOpenAccountModal}
            aria-label={authUser ? `Google Account: ${authUser.displayName}` : 'Sign in with Google'}
            className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-extrabold shadow-lg whitespace-nowrap ${
              authUser
                ? 'border-emerald-400/70 bg-slate-950/92 text-emerald-200 hover:border-emerald-300'
                : 'border-slate-600 bg-slate-950/92 text-white hover:border-sky-400'
            }`}
          >
            {authUser ? (
              <>
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                <span className="max-w-[96px] truncate">{authUser.displayName}</span>
              </>
            ) : (
              <>
                <GoogleGlyph size={14} />
                <span>Sign In</span>
              </>
            )}
          </button>

          <button
            type="button"
            data-lobby-drawer-btn="true"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950/92 px-3 py-1.5 text-xs font-extrabold text-slate-100 shadow-lg hover:border-amber-400"
          >
            <AvatarMiniBadge avatar={avatar} size={20} />
            <span>Menu</span>
          </button>

          {menuOpen && (
            <div
              data-lobby-drawer="true"
              className="absolute right-0 top-12 z-30 flex w-52 flex-col gap-1 rounded-2xl border border-slate-700 bg-slate-950/96 p-2 shadow-2xl"
            >
              <button
                type="button"
                data-open-lobby-menu="true"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenLobbyMenu();
                }}
                className="flex items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-bold text-amber-200 hover:bg-slate-800"
              >
                <span>Modes &amp; Maps</span>
                <span className="font-mono-num text-[10px] text-slate-400">Tab</span>
              </button>
              <button
                type="button"
                data-open-avatar="true"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenAvatarModal();
                }}
                className="rounded-lg px-3 py-2 text-left text-xs font-bold text-emerald-300 hover:bg-slate-800"
              >
                Cosmetics Shop
              </button>
              <button
                type="button"
                data-open-online="true"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenOnlineModal();
                }}
                className="rounded-lg px-3 py-2 text-left text-xs font-bold text-sky-300 hover:bg-slate-800"
              >
                Online Multiplayer
              </button>
              <button
                type="button"
                data-open-account-drawer="true"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenAccountModal();
                }}
                className="flex items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-bold text-white hover:bg-slate-800"
              >
                <span>{authUser ? 'Google Account' : 'Sign In (Google)'}</span>
                <GoogleGlyph size={13} />
              </button>
              <button
                type="button"
                data-open-settings="true"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenSettingsModal();
                }}
                className="rounded-lg px-3 py-2 text-left text-xs font-bold text-slate-200 hover:bg-slate-800"
              >
                Settings &amp; Keybinds
              </button>
              <button
                type="button"
                data-title-music-toggle="true"
                onClick={onToggleMusic}
                className="flex items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-bold text-slate-200 hover:bg-slate-800"
              >
                <span>Background Music</span>
                <span className={settings.musicEnabled && !settings.muted ? 'text-sky-300' : 'text-slate-500'}>
                  {settings.musicEnabled && !settings.muted ? 'ON' : 'OFF'}
                </span>
              </button>
              <button
                type="button"
                data-replay-intro="true"
                onClick={() => {
                  setMenuOpen(false);
                  onReplayIntro();
                }}
                className="rounded-lg px-3 py-2 text-left text-xs font-semibold text-slate-300 hover:bg-slate-800"
              >
                Replay Intro
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Center Crosshair + Banner */}
      <div className="relative flex flex-1 items-center justify-center">
        <div
          className="h-2.5 w-2.5 rounded-full border-2 border-white/90 bg-slate-950/50 shadow"
          aria-hidden="true"
        />
        {lobbyBanner && (
          <div
            className="absolute top-4 rounded-xl border bg-slate-950/92 px-5 py-2.5 text-center shadow-2xl"
            style={{ borderColor: lobbyBanner.accent }}
          >
            <div
              className="font-display text-base font-extrabold tracking-wide"
              style={{ color: lobbyBanner.accent }}
            >
              {lobbyBanner.title}
            </div>
            <div className="text-xs text-slate-200">{lobbyBanner.subtitle}</div>
          </div>
        )}
      </div>

      {/* Bottom Area: Interact Prompt + Optional Builder Bar + Clean PLAY UI */}
      <div className="flex flex-col items-center gap-2 px-4 pb-4">
        {hud.lobbyTarget && (
          <button
            type="button"
            data-lobby-interact="true"
            onClick={onInteractTarget}
            className="pointer-events-auto flex items-center gap-3 rounded-xl border bg-slate-950/94 px-4 py-2 shadow-2xl transition-transform hover:scale-[1.02]"
            style={{ borderColor: hud.lobbyTarget.accentHex }}
          >
            <span
              className="rounded-md px-2 py-0.5 font-mono-num text-xs font-extrabold text-slate-950"
              style={{ backgroundColor: hud.lobbyTarget.accentHex }}
            >
              {pad ? `${pad.special} / ${pad.rt}` : 'E / Click'}
            </span>
            <div className="text-left">
              <div className="font-display text-sm font-extrabold text-white">
                {hud.lobbyTarget.label}
              </div>
              <div className="text-[11px] text-slate-300">{hud.lobbyTarget.hint}</div>
            </div>
          </button>
        )}

        {canBuild && (
          <div className="pointer-events-auto flex items-center gap-1 rounded-xl border border-amber-500/50 bg-slate-950/92 p-1 shadow-xl">
            {Array.from({ length: 9 }).map((_, idx) => {
              const slot = hud.hotbar[idx] ?? null;
              const selected = hud.selectedSlot === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onSelectSlot(idx);
                  }}
                  aria-label={slot ? `Builder Slot ${idx + 1}: ${slot.label}` : `Empty Slot ${idx + 1}`}
                  className={`relative flex h-9 w-9 items-center justify-center rounded border-2 transition-colors ${
                    selected
                      ? 'border-amber-300 bg-slate-700/90'
                      : 'border-slate-800 bg-slate-950 hover:border-slate-600'
                  }`}
                >
                  <span className="absolute left-1 top-0 font-mono-num text-[9px] text-slate-400">
                    {idx + 1}
                  </span>
                  {slot && <SlotGlyph slot={slot} teamColor="#ef4444" />}
                </button>
              );
            })}
            <span
              data-hud-castle-edits="true"
              className="px-2 font-mono-num text-[10px] font-bold text-emerald-300"
            >
              {hud.castleEditsCount ?? 0} saved
            </span>
          </div>
        )}

        {/* Uncluttered Bed Brawl PLAY UI */}
        <div
          data-lobby-play-bar="true"
          className="pointer-events-auto flex items-center gap-2.5 rounded-2xl border-2 border-amber-400/55 bg-slate-950/92 px-3.5 py-2.5 shadow-2xl"
        >
          <button
            type="button"
            data-lobby-play="true"
            onClick={onPlayClick}
            className="flex items-center gap-3 rounded-xl border-2 border-emerald-200 bg-emerald-400 px-10 py-2.5 font-display text-2xl font-black tracking-wide text-slate-950 shadow-xl transition-transform hover:bg-emerald-300 active:scale-[0.98]"
          >
            <span>PLAY</span>
          </button>

          <button
            type="button"
            data-lobby-online-quick="true"
            onClick={onOpenOnlineModal}
            className="rounded-xl border border-sky-400/60 bg-slate-900 px-4 py-3 font-display text-xs font-extrabold text-sky-300 hover:bg-sky-950/70"
          >
            Online
          </button>
        </div>
      </div>
    </div>
  );
};
