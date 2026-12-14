import React from 'react';
import {
  canRoleBuildLobby,
  PRIVILEGE_ROLE_ORDER,
  PRIVILEGE_ROLES,
  type PrivilegeRole,
} from '../game/admin';
import type { AvatarConfig } from '../game/avatar';
import { type ControllerStatus, getControllerButtonLabels } from '../game/gamepad';
import { GAME_MODES, MAP_THEMES } from '../game/map';
import {
  getRankFromPoints,
  isRankedUnlocked,
  RANKED_REQUIRED_WINS,
  type RankProfile,
} from '../game/rank';
import { formatKeyCode, type GameSettings } from '../game/settings';
import type { GameMode, HudSnapshot, KitConfig, MapThemeId } from '../game/types';
import { AvatarMiniBadge } from './AvatarModal';
import { SlotGlyph } from './ItemIcons';
import { RankEmblemSvg } from './RankBadge';

interface Props {
  hud: HudSnapshot;
  selectedMode: GameMode;
  selectedMapTheme: MapThemeId;
  selectedKit: KitConfig;
  coins: number;
  avatar: AvatarConfig;
  settings: GameSettings;
  rankProfile: RankProfile;
  isRanked: boolean;
  privilegeRole: PrivilegeRole;
  controllerStatus: ControllerStatus;
  lobbyBanner: { title: string; subtitle: string; accent: string } | null;
  onOpenLobbyMenu: () => void;
  onOpenAdminModal: () => void;
  onChangeRole: (role: PrivilegeRole) => void;
  onSelectSlot: (idx: number) => void;
  onToggleFly: () => void;
  onStartMatch: () => void;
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
  selectedMode,
  selectedMapTheme,
  selectedKit,
  coins,
  avatar,
  settings,
  rankProfile,
  isRanked,
  privilegeRole,
  controllerStatus,
  lobbyBanner,
  onOpenLobbyMenu,
  onOpenAdminModal,
  onChangeRole,
  onSelectSlot,
  onToggleFly,
  onStartMatch,
  onOpenOnlineModal,
  onOpenAvatarModal,
  onOpenSettingsModal,
  onOpenRankModal,
  onToggleMusic,
  onToggleMute,
  onReplayIntro,
  onInteractTarget,
}) => {
  const roleMeta = PRIVILEGE_ROLES[privilegeRole];
  const canBuild = canRoleBuildLobby(privilegeRole);
  const modeSpec = GAME_MODES[selectedMode];
  const theme = MAP_THEMES[selectedMapTheme];
  const rank = getRankFromPoints(rankProfile.points);
  const rankedUnlocked = isRankedUnlocked(rankProfile);
  const effectiveRanked = isRanked && rankedUnlocked;
  const pad = controllerStatus.connected
    ? getControllerButtonLabels(controllerStatus.brand)
    : null;
  const cameraLabel =
    hud.cameraMode === 'third_person_back'
      ? '3rd Back'
      : hud.cameraMode === 'third_person_front'
        ? '3rd Front'
        : '1st Person';

  return (
    <div
      className="fixed inset-0 z-20 flex flex-col justify-between pointer-events-none select-none"
      data-lobby-hud="true"
    >
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 p-3 md:px-5 md:pt-4">
        {/* Top-Left Brand + Active Loadout Summary */}
        <div className="pointer-events-auto flex items-center gap-2.5 rounded-xl border border-slate-700/90 bg-slate-950/90 px-3 py-2 shadow-xl">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-amber-400/60 bg-slate-900">
            <svg width="20" height="20" viewBox="0 0 56 56" fill="none" aria-hidden="true">
              <rect x="8" y="28" width="40" height="16" rx="2" fill="#78350f" stroke="#0f172a" strokeWidth="2" />
              <rect x="12" y="23" width="32" height="12" rx="2" fill="#ef4444" stroke="#0f172a" strokeWidth="1.5" />
              <rect x="14" y="18" width="12" height="8" rx="1.5" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.5" />
              <path d="M36 10L44 18L40 22L32 14L36 10Z" fill="#38bdf8" stroke="#0f172a" strokeWidth="1.5" />
            </svg>
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span
                data-role-badge={privilegeRole}
                className="rounded px-1.5 py-0.5 font-mono-num text-[10px] font-extrabold text-slate-950"
                style={{ backgroundColor: roleMeta.badgeColor }}
              >
                {roleMeta.shortTag}
              </span>
              <span className="font-display text-sm font-extrabold tracking-tight text-white">
                Castle Lobby
              </span>
              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                by Legend
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-[11px] text-slate-300 whitespace-nowrap">
              <span className="font-bold text-amber-300">{modeSpec.shortLabel}</span>
              <span className="text-slate-500">·</span>
              <span className="font-semibold" style={{ color: theme.accentHex }}>
                {theme.name}
              </span>
              <span className="text-slate-500">·</span>
              <span>{selectedKit.name}</span>
              <span className="text-slate-500">·</span>
              <span className={effectiveRanked ? 'font-bold text-sky-300' : 'text-slate-300'}>
                {effectiveRanked ? 'Ranked' : 'Casual'}
              </span>
            </div>
          </div>
        </div>

        {/* Top-Right Compact Hub Toolbar */}
        <div className="pointer-events-auto flex flex-wrap items-center justify-end gap-1.5">
          <select
            aria-label="Privilege Mode"
            data-role-select="true"
            value={privilegeRole}
            onChange={(e) => onChangeRole(e.target.value as PrivilegeRole)}
            className="rounded-lg border border-slate-700 bg-slate-950/95 px-2 py-1.5 text-[11px] font-extrabold text-amber-300 shadow-lg hover:border-amber-400 focus:outline-none"
          >
            {PRIVILEGE_ROLE_ORDER.map((rId) => (
              <option key={rId} value={rId}>
                Mode: {PRIVILEGE_ROLES[rId].label}
              </option>
            ))}
          </select>

          <button
            type="button"
            data-open-admin="true"
            onClick={onOpenAdminModal}
            className="rounded-lg border border-rose-400/60 bg-slate-950/90 px-2.5 py-1.5 text-[11px] font-extrabold text-rose-200 shadow-lg hover:border-rose-400 hover:bg-slate-900 whitespace-nowrap"
          >
            Admin &amp; Build [F4]
          </button>

          {canBuild && (
            <button
              type="button"
              data-lobby-fly-btn="true"
              onClick={onToggleFly}
              className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-bold shadow-lg whitespace-nowrap ${
                hud.lobbyFlyMode
                  ? 'border-sky-400 bg-sky-500 text-slate-950'
                  : 'border-slate-700 bg-slate-950/90 text-sky-200 hover:border-sky-400'
              }`}
            >
              {hud.lobbyFlyMode ? 'Fly: ON [F]' : 'Fly [F]'}
            </button>
          )}

          <button
            type="button"
            data-open-rank="true"
            onClick={onOpenRankModal}
            className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950/90 px-2.5 py-1.5 text-[11px] font-bold text-slate-100 shadow-lg hover:border-amber-400 whitespace-nowrap"
          >
            <RankEmblemSvg tier={rank.tier} size={18} />
            <span style={{ color: rankedUnlocked ? rank.tier.glowHex : '#fbbf24' }}>
              {rankedUnlocked
                ? rank.tier.name
                : `${rankProfile.wins}/${RANKED_REQUIRED_WINS}`}
            </span>
          </button>

          <div className="flex items-center rounded-lg border border-yellow-500/40 bg-slate-950/90 px-2.5 py-1.5 font-mono-num text-[11px] font-bold text-yellow-300 shadow-lg whitespace-nowrap">
            <span>{coins}c</span>
          </div>

          <button
            type="button"
            data-open-lobby-menu="true"
            onClick={onOpenLobbyMenu}
            className="rounded-lg border border-amber-400/70 bg-slate-900/95 px-3 py-1.5 text-[11px] font-extrabold text-amber-200 shadow-lg hover:bg-slate-800 whitespace-nowrap"
          >
            Modes &amp; Kits [Tab]
          </button>

          <button
            type="button"
            data-open-online="true"
            onClick={onOpenOnlineModal}
            className="rounded-lg border border-sky-400/70 bg-slate-950/92 px-2.5 py-1.5 text-[11px] font-extrabold text-sky-300 shadow-lg hover:bg-slate-900 whitespace-nowrap"
          >
            Online
          </button>

          <button
            type="button"
            data-open-avatar="true"
            onClick={onOpenAvatarModal}
            className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950/90 px-2.5 py-1 text-[11px] font-bold text-slate-100 shadow-lg hover:border-sky-300 whitespace-nowrap"
          >
            <AvatarMiniBadge avatar={avatar} size={20} />
            <span className="hidden lg:inline">Avatar</span>
          </button>

          <button
            type="button"
            data-open-settings="true"
            onClick={onOpenSettingsModal}
            className="rounded-lg border border-slate-700 bg-slate-950/90 px-2.5 py-1.5 text-[11px] font-bold text-slate-200 shadow-lg hover:border-amber-400 whitespace-nowrap"
          >
            Settings
          </button>

          <button
            type="button"
            data-title-music-toggle="true"
            onClick={onToggleMusic}
            className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-bold shadow-lg whitespace-nowrap ${
              settings.musicEnabled && !settings.muted
                ? 'border-sky-400/60 bg-slate-950/90 text-sky-200'
                : 'border-slate-700 bg-slate-950/85 text-slate-400'
            }`}
          >
            {settings.musicEnabled && !settings.muted ? 'Music On' : 'Music Off'}
          </button>

          <button
            type="button"
            data-title-mute-toggle="true"
            onClick={onToggleMute}
            className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-bold shadow-lg whitespace-nowrap ${
              settings.muted
                ? 'border-rose-500/60 bg-rose-950/80 text-rose-200'
                : 'border-slate-700 bg-slate-950/90 text-slate-200 hover:border-amber-400'
            }`}
          >
            {settings.muted ? 'Muted' : 'SFX On'}
          </button>

          <button
            type="button"
            data-replay-intro="true"
            onClick={onReplayIntro}
            className="rounded-lg border border-slate-700 bg-slate-950/90 px-2.5 py-1.5 text-[11px] font-semibold text-slate-300 shadow-lg hover:border-amber-400 hover:text-white whitespace-nowrap"
          >
            Intro
          </button>

          <button
            type="button"
            data-lobby-play="true"
            onClick={onStartMatch}
            className={`rounded-lg px-4 py-1.5 font-display text-xs font-extrabold shadow-lg transition-colors whitespace-nowrap ${
              effectiveRanked
                ? 'bg-sky-400 text-slate-950 hover:bg-sky-300'
                : 'bg-amber-500 text-slate-950 hover:bg-amber-400'
            }`}
          >
            {effectiveRanked ? 'Play Ranked' : `Play ${modeSpec.shortLabel}`}
          </button>
        </div>
      </div>

      {/* Center Crosshair + Mode Switch Notification */}
      <div className="relative flex flex-1 items-center justify-center">
        <div
          className="h-2.5 w-2.5 rounded-full border-2 border-white/90 bg-slate-950/50 shadow"
          aria-hidden="true"
        />
        {lobbyBanner && (
          <div
            className="absolute top-6 rounded-xl border bg-slate-950/92 px-5 py-2.5 text-center shadow-2xl"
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

      {/* Bottom Interactive Prompt + Castle Builder Hotbar + Control Hint */}
      <div className="flex flex-col items-center gap-2 px-4 pb-4">
        {hud.lobbyTarget && (
          <button
            type="button"
            data-lobby-interact="true"
            onClick={onInteractTarget}
            className="pointer-events-auto flex items-center gap-3 rounded-xl border bg-slate-950/92 px-5 py-2.5 shadow-2xl transition-transform hover:scale-[1.02]"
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
          <div className="pointer-events-auto flex flex-col items-center gap-1">
            <div className="flex items-center gap-2 rounded-md border border-slate-700/80 bg-slate-950/85 px-2.5 py-0.5 text-[11px] font-bold text-slate-100">
              <span className="text-amber-300">
                {hud.hotbar[hud.selectedSlot]?.label ?? 'Builder Slot'}
              </span>
              <span className="text-slate-600">·</span>
              <span data-hud-castle-edits="true" className="font-mono-num text-emerald-300">
                Saved Edits: {hud.castleEditsCount ?? 0}
              </span>
            </div>
            <div
              data-builder-hotbar="true"
              className="flex items-center gap-1 rounded-lg border-2 border-amber-500/50 p-1 shadow-2xl"
              style={{ backgroundColor: 'rgba(12, 16, 26, 0.92)' }}
            >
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
                    className={`relative flex h-10 w-10 items-center justify-center rounded border-2 transition-colors ${
                      selected
                        ? 'border-amber-300 bg-slate-700/85'
                        : 'border-slate-800 bg-slate-950/85 hover:border-slate-600'
                    }`}
                  >
                    <span className="absolute left-1 top-0 font-mono-num text-[9px] text-slate-400">
                      {idx + 1}
                    </span>
                    {slot && <SlotGlyph slot={slot} teamColor="#ef4444" />}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="rounded-lg border border-slate-800/90 bg-slate-950/88 px-3.5 py-1.5 text-center text-xs text-slate-200 shadow-lg">
          {pad ? (
            <span>
              <span className="font-bold text-amber-300">{pad.brandName} Active:</span>{' '}
              L-Stick Walk · R-Stick Look · {pad.confirm} Jump · {pad.special}/{pad.rt} NPCs ·{' '}
              {canBuild ? `${pad.lt} Place · ` : ''}
              {pad.start}/{pad.alt} Modes &amp; Kits · D-Up Camera ({cameraLabel})
            </span>
          ) : canBuild ? (
            <span>
              <strong className="text-emerald-300">Castle Builder:</strong> 1-9 Blocks ·{' '}
              <strong className="text-white">L-Click</strong> Break ·{' '}
              <strong className="text-white">R-Click / C</strong> Place (Auto-Saved) ·{' '}
              <strong className="text-sky-300">F / 2×Space</strong> Fly ·{' '}
              <strong className="text-amber-300">E</strong> NPCs ·{' '}
              <strong className="text-rose-300">F4</strong> Staff · {formatKeyCode(settings.keybinds.camera)} ({cameraLabel})
            </span>
          ) : (
            <span>
              {formatKeyCode(settings.keybinds.moveForward)}
              {formatKeyCode(settings.keybinds.moveLeft)}
              {formatKeyCode(settings.keybinds.moveBackward)}
              {formatKeyCode(settings.keybinds.moveRight)} Walk · Hold{' '}
              {formatKeyCode(settings.keybinds.jump)} Jump · Click NPCs or Press{' '}
              <strong className="text-amber-300">E</strong> · Step Into{' '}
              <strong className="text-violet-300">North Portal</strong> to Play ·{' '}
              <strong className="text-amber-300">Tab</strong> Modes ·{' '}
              <strong className="text-rose-300">F4</strong> Staff · {formatKeyCode(settings.keybinds.camera)} ({cameraLabel})
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
