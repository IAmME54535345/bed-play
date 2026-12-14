import React from 'react';
import { canRoleAdminBan, type PrivilegeRole } from '../game/admin';
import { type ControllerStatus, getControllerButtonLabels } from '../game/gamepad';
import { GAME_MODES, MAP_THEMES } from '../game/map';
import { getRankFromPoints, RANKED_REQUIRED_WINS, type RankProfile } from '../game/rank';
import { getCameraPerspectiveLabel, MATCH_DURATION_SECONDS } from '../game/rules';
import { formatKeyCode, type GameSettings } from '../game/settings';
import type { ArmorTier, HudSnapshot } from '../game/types';
import { OreIconSvg, SlotGlyph } from './ItemIcons';
import { RankEmblemSvg } from './RankBadge';

interface Props {
  hud: HudSnapshot;
  settings: GameSettings;
  rankProfile: RankProfile;
  isRanked: boolean;
  privilegeRole?: PrivilegeRole;
  controllerStatus: ControllerStatus;
  muted: boolean;
  musicEnabled: boolean;
  onSelectSlot: (idx: number) => void;
  onTriggerAbility: () => void;
  onOpenShop: (mode: 'items' | 'upgrades' | 'inventory' | 'settings') => void;
  onOpenAdmin?: () => void;
  onToggleCamera: () => void;
  onToggleMusic: () => void;
  onToggleMute: () => void;
  onTogglePause: () => void;
}

const ARMOR_POINTS: Record<ArmorTier, number> = {
  leather: 4,
  chain: 10,
  iron: 14,
  diamond: 18,
};

const toRoman = (n: number): string => (n === 1 ? 'I' : n === 2 ? 'II' : n === 3 ? 'III' : `${n}`);

const HeartIcon: React.FC<{ state: 'full' | 'half' | 'empty' | 'gold' }> = ({ state }) => {
  const path =
    'M12 20.3L4.4 12.8C2.5 10.9 2.5 7.7 4.4 5.8C6 4.2 8.7 4.3 10.3 6L12 7.8L13.7 6C15.3 4.3 18 4.2 19.6 5.8C21.5 7.7 21.5 10.9 19.6 12.8L12 20.3Z';
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d={path} fill="#1e293b" stroke="#020617" strokeWidth="2.2" />
      {state === 'full' && <path d={path} fill="#ef4444" />}
      {state === 'gold' && <path d={path} fill="#facc15" />}
      {state === 'half' && (
        <path
          d="M12 20.3L4.4 12.8C2.5 10.9 2.5 7.7 4.4 5.8C6 4.2 8.7 4.3 10.3 6L12 7.8V20.3Z"
          fill="#ef4444"
        />
      )}
    </svg>
  );
};

const ArmorIcon: React.FC<{ filled: boolean }> = ({ filled }) => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M5 4H9L12 7L15 4H19L21 9L18 11V20H6V11L3 9L5 4Z"
      fill={filled ? '#cbd5e1' : '#1e293b'}
      stroke="#020617"
      strokeWidth="2"
    />
  </svg>
);

export const GameHud: React.FC<Props> = React.memo(({
  hud,
  settings,
  rankProfile,
  isRanked,
  privilegeRole = 'player',
  controllerStatus,
  muted,
  musicEnabled,
  onSelectSlot,
  onTriggerAbility,
  onOpenShop,
  onOpenAdmin,
  onToggleCamera,
  onToggleMusic,
  onToggleMute,
  onTogglePause,
}) => {
  const padLabels = getControllerButtonLabels(controllerStatus.brand);
  const rank = getRankFromPoints(rankProfile.points);
  const camKey = formatKeyCode(settings.keybinds.camera);
  const invKey = formatKeyCode(settings.keybinds.inventory);
  const skillKey = formatKeyCode(settings.keybinds.ability);
  const muteKey = formatKeyCode(settings.keybinds.mute);
  const myTeam = hud.teams.find((t) => t.id === hud.localTeam) ?? hud.teams[0];
  const eventMins = String(Math.floor(hud.nextEventIn / 60)).padStart(2, '0');
  const eventSecs = String(hud.nextEventIn % 60).padStart(2, '0');
  const timeLeft = Math.max(0, MATCH_DURATION_SECONDS - hud.matchTime);
  const leftMins = String(Math.floor(timeLeft / 60)).padStart(2, '0');
  const leftSecs = String(timeLeft % 60).padStart(2, '0');

  const skillReady = hud.kitCooldown <= 0;
  const skillProgress =
    hud.kitMaxCooldown > 0
      ? Math.max(0, Math.min(1, 1 - hud.kitCooldown / hud.kitMaxCooldown))
      : 1;

  const armorPoints = ARMOR_POINTS[hud.armorTier];
  const absorptionHearts = Math.ceil(hud.shieldHp / 10);

  return (
    <div className="fixed inset-0 z-10 pointer-events-none select-none">
      {/* CENTER MINECRAFT CROSSHAIR + MINING PROGRESS + HITMARKERS */}
      {hud.shopMode === 'none' && hud.alive && (
        <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none">
          <div className="relative flex h-8 w-8 items-center justify-center">
            <div className="absolute h-4 w-0.5 bg-white/95 shadow-[0_0_2px_#000]" />
            <div className="absolute h-0.5 w-4 bg-white/95 shadow-[0_0_2px_#000]" />
            {hud.hitConfirm && (
              <>
                <div className="absolute h-2.5 w-0.5 rotate-45 -translate-x-2 -translate-y-2 bg-rose-400" />
                <div className="absolute h-2.5 w-0.5 -rotate-45 translate-x-2 -translate-y-2 bg-rose-400" />
                <div className="absolute h-2.5 w-0.5 -rotate-45 -translate-x-2 translate-y-2 bg-rose-400" />
                <div className="absolute h-2.5 w-0.5 rotate-45 translate-x-2 translate-y-2 bg-rose-400" />
              </>
            )}
          </div>
          {hud.miningRatio > 0 && (
            <div className="mt-1 h-1.5 w-14 overflow-hidden rounded-full border border-black/80 bg-slate-900/90">
              <div
                className="h-full bg-amber-400"
                style={{ width: `${Math.round(hud.miningRatio * 100)}%` }}
              />
            </div>
          )}
        </div>
      )}

      {/* TOP-LEFT: Kill Feed + Active Potion Effects */}
      <div className="fixed left-3 top-3 flex flex-col gap-1.5 max-w-xs">
        {hud.killFeed.slice(0, 4).map((entry) => (
          <div
            key={entry.id}
            className="rounded-md border border-slate-800/80 px-2.5 py-1 text-xs font-semibold shadow"
            style={{ backgroundColor: 'rgba(8, 14, 28, 0.8)', color: entry.color }}
          >
            {entry.text}
          </div>
        ))}

        {(hud.speedBoostTimer > 0 ||
          hud.jumpBoostTimer > 0 ||
          hud.invisTimer > 0 ||
          hud.magicMilkTimer > 0 ||
          hud.regenTimer > 0 ||
          hud.miningFatigueTimer > 0) && (
          <div className="mt-1 flex flex-wrap gap-1.5">
            {hud.regenTimer > 0 && (
              <span
                className="rounded border border-emerald-400/60 px-2 py-0.5 font-mono-num text-[11px] font-bold text-emerald-300"
                style={{ backgroundColor: 'rgba(8, 14, 28, 0.84)' }}
              >
                Regen II {hud.regenTimer}s
              </span>
            )}
            {hud.speedBoostTimer > 0 && (
              <span
                className="rounded border border-sky-400/50 px-2 py-0.5 font-mono-num text-[11px] font-bold text-sky-300"
                style={{ backgroundColor: 'rgba(8, 14, 28, 0.84)' }}
              >
                Speed II {hud.speedBoostTimer}s
              </span>
            )}
            {hud.jumpBoostTimer > 0 && (
              <span
                className="rounded border border-emerald-400/50 px-2 py-0.5 font-mono-num text-[11px] font-bold text-emerald-300"
                style={{ backgroundColor: 'rgba(8, 14, 28, 0.84)' }}
              >
                Jump V {hud.jumpBoostTimer}s
              </span>
            )}
            {hud.invisTimer > 0 && (
              <span
                className="rounded border border-slate-400/50 px-2 py-0.5 font-mono-num text-[11px] font-bold text-slate-200"
                style={{ backgroundColor: 'rgba(8, 14, 28, 0.84)' }}
              >
                Invis {hud.invisTimer}s
              </span>
            )}
            {hud.magicMilkTimer > 0 && (
              <span
                className="rounded border border-amber-200/50 px-2 py-0.5 font-mono-num text-[11px] font-bold text-amber-100"
                style={{ backgroundColor: 'rgba(8, 14, 28, 0.84)' }}
              >
                Magic Milk {hud.magicMilkTimer}s
              </span>
            )}
            {hud.miningFatigueTimer > 0 && (
              <span
                className="rounded border border-rose-500/60 px-2 py-0.5 font-mono-num text-[11px] font-bold text-rose-300"
                style={{ backgroundColor: 'rgba(8, 14, 28, 0.84)' }}
              >
                Fatigue {hud.miningFatigueTimer}s
              </span>
            )}
          </div>
        )}
      </div>

      {/* TOP-RIGHT: Wallet & Action Buttons */}
      <div className="fixed right-3 top-3 pointer-events-auto flex flex-wrap items-center justify-end gap-2">
        <div
          className="flex items-center gap-3 rounded-xl border border-slate-700/80 px-3 py-1.5 shadow-lg"
          style={{ backgroundColor: 'rgba(8, 14, 28, 0.86)' }}
        >
          <div className="flex items-center gap-1.5" title="Iron Ingots">
            <OreIconSvg resource="iron" size={16} />
            <span className="font-mono-num text-xs font-bold text-slate-100">{hud.wallet.iron}</span>
          </div>
          <div className="flex items-center gap-1.5" title="Gold Ingots">
            <OreIconSvg resource="gold" size={16} />
            <span className="font-mono-num text-xs font-bold text-yellow-300">{hud.wallet.gold}</span>
          </div>
          <div className="flex items-center gap-1.5" title="Diamonds">
            <OreIconSvg resource="diamond" size={16} />
            <span className="font-mono-num text-xs font-bold text-sky-300">{hud.wallet.diamond}</span>
          </div>
          <div className="flex items-center gap-1.5" title="Emeralds">
            <OreIconSvg resource="emerald" size={16} />
            <span className="font-mono-num text-xs font-bold text-emerald-300">{hud.wallet.emerald}</span>
          </div>
        </div>

        {(() => {
          const persp = getCameraPerspectiveLabel(hud.cameraMode);
          return (
            <button
              type="button"
              tabIndex={-1}
              data-perspective-toggle="true"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleCamera();
              }}
              aria-label={`Perspective: ${persp.full} [${camKey}]`}
              title={`Cycle Perspective (${persp.full}) [${camKey}]`}
              className="rounded-xl border border-slate-700 bg-slate-900/90 px-2.5 py-1.5 text-xs font-bold text-slate-200 hover:bg-slate-800 whitespace-nowrap"
            >
              {persp.short} [{camKey}]
            </button>
          );
        })()}

        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => {
            e.currentTarget.blur();
            onOpenShop('inventory');
          }}
          aria-label={`Open Inventory Editor [${invKey}]`}
          className="rounded-xl border border-slate-700 bg-slate-900/90 px-2.5 py-1.5 text-xs font-bold text-slate-200 hover:bg-slate-800 whitespace-nowrap"
        >
          Inventory [{invKey}]
        </button>

        <button
          type="button"
          tabIndex={-1}
          disabled={!hud.nearShop}
          onClick={(e) => {
            e.currentTarget.blur();
            onOpenShop('items');
          }}
          title={hud.nearShop ? 'Open Item Shop' : 'Shop is only usable at a base'}
          aria-label="Open Item Shop (Base Only)"
          className={`rounded-xl border px-3 py-1.5 text-xs font-bold shadow-lg transition-colors whitespace-nowrap ${
            hud.nearShop
              ? 'border-amber-400 bg-amber-500 text-slate-950 hover:bg-amber-400'
              : 'border-slate-800 bg-slate-950/75 text-slate-500 opacity-60 cursor-not-allowed'
          }`}
        >
          Shop
        </button>

        <button
          type="button"
          tabIndex={-1}
          disabled={!hud.nearShop}
          onClick={(e) => {
            e.currentTarget.blur();
            onOpenShop('upgrades');
          }}
          title={hud.nearShop ? 'Open Team Upgrades' : 'Upgrades are only usable at a base'}
          aria-label="Open Team Upgrades (Base Only)"
          className={`rounded-xl border px-3 py-1.5 text-xs font-bold shadow-lg transition-colors whitespace-nowrap ${
            hud.nearShop
              ? 'border-sky-400 bg-sky-500 text-slate-950 hover:bg-sky-400'
              : 'border-slate-800 bg-slate-950/75 text-slate-500 opacity-60 cursor-not-allowed'
          }`}
        >
          Upgrades
        </button>

        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => {
            e.currentTarget.blur();
            onOpenShop('settings');
          }}
          aria-label="Open Settings"
          className="flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-900/90 px-2.5 py-1.5 text-xs font-bold text-slate-200 hover:bg-slate-800 whitespace-nowrap"
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.82 1 1.48 1H21a2 2 0 1 1 0 4h-.09c-.66 0-1.22.4-1.51 1Z" />
          </svg>
          <span>Settings</span>
        </button>

        {canRoleAdminBan(privilegeRole) && onOpenAdmin && (
          <button
            type="button"
            tabIndex={-1}
            data-open-admin="true"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenAdmin();
            }}
            aria-label="Open Admin Console [F4]"
            className="rounded-xl border border-rose-500/60 bg-slate-900/90 px-2.5 py-1.5 text-xs font-extrabold text-rose-200 hover:bg-slate-800 whitespace-nowrap"
          >
            Admin [F4]
          </button>
        )}

        <button
          type="button"
          tabIndex={-1}
          data-hud-music-toggle="true"
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleMusic();
          }}
          aria-label={musicEnabled ? 'Disable Background Music' : 'Enable Background Music'}
          className={`flex h-8 w-8 items-center justify-center rounded-xl border transition-colors ${
            musicEnabled && !muted
              ? 'border-sky-500/50 bg-slate-900/90 text-sky-300 hover:bg-slate-800'
              : 'border-slate-700 bg-slate-900/90 text-slate-500 hover:bg-slate-800'
          }`}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M9 18V5l12-2v13" />
            <circle cx="6" cy="18" r="3" />
            <circle cx="18" cy="16" r="3" />
            {(!musicEnabled || muted) && <line x1="3" y1="3" x2="21" y2="21" />}
          </svg>
        </button>

        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleMute();
          }}
          aria-label={muted ? `Unmute Audio [${muteKey}]` : `Mute Audio [${muteKey}]`}
          className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-700 bg-slate-900/90 text-slate-200 hover:bg-slate-800"
        >
          {muted ? (
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M11 5L6 9H2v6h4l5 4V5z" />
              <line x1="23" y1="9" x2="17" y2="15" />
              <line x1="17" y1="9" x2="23" y2="15" />
            </svg>
          ) : (
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M11 5L6 9H2v6h4l5 4V5z" />
              <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
            </svg>
          )}
        </button>

        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => {
            e.currentTarget.blur();
            onTogglePause();
          }}
          aria-label="Pause Game [P]"
          className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-700 bg-slate-900/90 text-slate-200 hover:bg-slate-800"
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
            <rect x="6" y="4" width="4" height="16" rx="1" />
            <rect x="14" y="4" width="4" height="16" rx="1" />
          </svg>
        </button>
      </div>

      {/* RIGHT-SIDE AUTHENTIC HYPIXEL BED WARS SCOREBOARD */}
      <aside
        aria-label="Hypixel Bed Wars Scoreboard"
        className="fixed right-3 top-16 w-48 rounded-lg border border-slate-700/80 px-3 py-2.5 text-xs shadow-xl"
        style={{ backgroundColor: 'rgba(8, 12, 24, 0.82)' }}
      >
        <div className="flex items-center justify-center gap-1.5 font-display text-sm font-extrabold tracking-wider text-yellow-300">
          <span>BED WARS</span>
          <span className="rounded bg-amber-500/20 px-1.5 py-0.5 font-mono-num text-[10px] font-extrabold text-amber-300">
            {GAME_MODES[hud.mode]?.shortLabel.toUpperCase() ?? 'SOLO'}
          </span>
        </div>
        <div
          className="mt-0.5 text-center text-[10px] font-bold truncate"
          style={{ color: MAP_THEMES[hud.mapTheme]?.accentHex ?? '#38bdf8' }}
        >
          {hud.mapName}
        </div>
        {hud.onlineRoomCode && (
          <div className="mt-0.5 flex items-center justify-between text-[10px] font-mono-num text-sky-300">
            <span>ROOM {hud.onlineRoomCode}</span>
            {typeof hud.pingMs === 'number' && <span>{hud.pingMs}ms</span>}
          </div>
        )}
        <div className="mt-1 border-b border-slate-700/70 pb-1.5 text-[11px] text-slate-200">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-slate-300">Match Clock</span>
            <span
              data-match-clock="true"
              className={`font-mono-num font-bold ${
                timeLeft <= 15
                  ? 'text-rose-400'
                  : timeLeft <= 60
                    ? 'text-amber-300'
                    : 'text-sky-300'
              }`}
            >
              {leftMins}:{leftSecs}
            </span>
          </div>
          <div className="mt-0.5 flex items-center justify-between">
            <span className="truncate font-semibold">{hud.nextEventName}</span>
            <span className="font-mono-num font-bold text-emerald-400">
              {eventMins}:{eventSecs}
            </span>
          </div>
          <div className="mt-0.5 flex items-center justify-between text-[10px] text-slate-400">
            <span>Dia {toRoman(hud.diamondTier)} · Em {toRoman(hud.emeraldTier)}</span>
            <span className="text-amber-300">{hud.kitName}</span>
          </div>
          <div className="mt-1 flex items-center justify-between text-[10px]">
            {isRanked ? (
              <>
                <span className="flex items-center gap-1 font-bold" style={{ color: rank.tier.glowHex }}>
                  <RankEmblemSvg tier={rank.tier} size={14} />
                  <span>{rank.tier.name}</span>
                </span>
                <span className="font-mono-num text-slate-300">
                  {rank.isMaxTier && rank.unrealStanding
                    ? `#${rank.unrealStanding}`
                    : `${rank.percentInTier}%`}
                </span>
              </>
            ) : (
              <>
                <span className="font-bold text-slate-300">Casual</span>
                <span className="font-mono-num text-amber-300">
                  {rankProfile.wins >= RANKED_REQUIRED_WINS
                    ? 'Ranked Ready'
                    : `Ranked ${rankProfile.wins}/${RANKED_REQUIRED_WINS}W`}
                </span>
              </>
            )}
          </div>
        </div>

        <div className="mt-1.5 space-y-1">
          {hud.teams.map((t) => (
            <div key={t.id} className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-1.5">
                <span className="font-bold" style={{ color: t.color }}>
                  [{t.shortTag}]
                </span>
                <span className={`font-semibold ${t.eliminated ? 'text-slate-500 line-through' : 'text-slate-100'}`}>
                  {t.name}
                </span>
                {t.id === hud.localTeam && (
                  <span className="text-[10px] font-bold text-slate-400">(YOU)</span>
                )}
              </div>
              <span className="font-mono-num font-bold">
                {t.bedAlive ? (
                  <span className="text-emerald-400">✓</span>
                ) : t.eliminated ? (
                  <span className="text-rose-500">✗</span>
                ) : (
                  <span className="text-amber-300">{t.alivePlayers}</span>
                )}
              </span>
            </div>
          ))}
        </div>

        <div className="mt-2 border-t border-slate-700/70 pt-1.5 space-y-0.5 text-[11px] text-slate-300">
          <div className="flex justify-between">
            <span>Kills:</span>
            <span className="font-mono-num font-bold text-emerald-300">{hud.stats.kills}</span>
          </div>
          <div className="flex justify-between">
            <span>Final Kills:</span>
            <span className="font-mono-num font-bold text-amber-300">{hud.stats.finalKills}</span>
          </div>
          <div className="flex justify-between">
            <span>Beds Broken:</span>
            <span className="font-mono-num font-bold text-sky-300">{hud.stats.bedsBroken}</span>
          </div>
        </div>
      </aside>

      {/* CENTER HYPIXEL TITLE ALERT */}
      {hud.titleAlert && (
        <div className="fixed inset-x-0 top-24 flex justify-center pointer-events-none px-4">
          <div className="text-center">
            <div
              className="font-display text-3xl md:text-4xl font-extrabold tracking-wide hud-text-stroke"
              style={{ color: hud.titleAlert.color }}
            >
              {hud.titleAlert.title}
            </div>
            {hud.titleAlert.subtitle && (
              <div className="mt-0.5 text-sm font-bold text-white hud-text-stroke">
                {hud.titleAlert.subtitle}
              </div>
            )}
          </div>
        </div>
      )}

      {/* RESPAWN COUNTDOWN */}
      {!hud.alive && hud.phase === 'playing' && (
        <div className="fixed inset-x-0 top-1/3 flex justify-center">
          <div
            className="rounded-xl border border-rose-500/60 px-6 py-4 text-center shadow-2xl"
            style={{ backgroundColor: 'rgba(9, 17, 31, 0.9)' }}
          >
            <div className="font-display text-2xl font-extrabold text-rose-400">YOU DIED!</div>
            <div className="mt-1 font-mono-num text-sm text-slate-200">
              Respawning in {hud.respawnTimer.toFixed(1)}s
            </div>
          </div>
        </div>
      )}

      {/* BOTTOM-RIGHT NON-BLOCKING CONTROL HINT */}
      {!hud.pointerLocked && hud.shopMode === 'none' && (
        <div
          className="fixed bottom-3 right-3 hidden md:block rounded-lg border border-slate-700/70 px-2.5 py-1.5 text-[11px] text-slate-300"
          style={{ backgroundColor: 'rgba(8, 14, 28, 0.8)' }}
        >
          {controllerStatus.connected
            ? `${padLabels.brandName}: L-Stick Move · R-Stick Aim · ${padLabels.confirm} Jump · ${padLabels.rt}/${padLabels.lt} Mine/Build · ${padLabels.lb}/${padLabels.rb} Slots · ${padLabels.alt} Inv · ${padLabels.special} Shop`
            : 'Click canvas to lock mouse look · Arrows also turn'}
        </div>
      )}

      {/* BOTTOM-CENTER AUTHENTIC MINECRAFT VITALS + SKILL XP BAR + 9-SLOT HOTBAR */}
      <div className="fixed inset-x-0 bottom-3 flex flex-col items-center gap-1 pointer-events-none">
        {hud.hotbar[hud.selectedSlot] && (
          <div
            className="rounded px-2.5 py-0.5 text-xs font-semibold text-white hud-text-stroke"
            style={{ backgroundColor: 'rgba(8, 14, 28, 0.72)' }}
          >
            {hud.hotbar[hud.selectedSlot]!.label}
          </div>
        )}

        {/* Hearts, Armor, Traps & Movement Status */}
        <div className="flex w-[430px] max-w-[95vw] items-end justify-between px-1">
          <div className="flex flex-col gap-0.5">
            {/* 10 Armor Icons */}
            <div className="flex items-center gap-0.5">
              {Array.from({ length: 10 }).map((_, i) => (
                <ArmorIcon key={i} filled={armorPoints >= (i + 1) * 2} />
              ))}
            </div>
            {/* 10 Hearts + Golden Absorption */}
            <div className="flex items-center gap-0.5">
              {Array.from({ length: 10 }).map((_, i) => {
                const fullThreshold = (i + 1) * 10;
                const halfThreshold = i * 10 + 5;
                const state =
                  hud.hp >= fullThreshold ? 'full' : hud.hp >= halfThreshold ? 'half' : 'empty';
                return <HeartIcon key={i} state={state} />;
              })}
              {Array.from({ length: Math.min(4, absorptionHearts) }).map((_, i) => (
                <HeartIcon key={`abs_${i}`} state="gold" />
              ))}
            </div>
          </div>

          <div className="flex items-center gap-1.5 text-[10px] font-bold">
            {hud.blocking && (
              <span className="rounded bg-sky-500/80 px-1.5 py-0.5 text-slate-950">BLOCKING</span>
            )}
            {hud.sneaking && (
              <span className="rounded bg-amber-400/85 px-1.5 py-0.5 text-slate-950">SNEAK</span>
            )}
            {hud.sprinting && (
              <span className="rounded bg-emerald-400/85 px-1.5 py-0.5 text-slate-950">SPRINT</span>
            )}
            {hud.passiveRegenActive && (
              <span className="rounded bg-emerald-500/85 px-1.5 py-0.5 text-slate-950">
                +REGEN
              </span>
            )}
            {hud.rageStacks > 0 && (
              <span className="rounded bg-rose-500/85 px-1.5 py-0.5 text-white">
                RAGE x{hud.rageStacks}
              </span>
            )}
            {myTeam.traps.length > 0 && (
              <span className="rounded border border-sky-400/50 bg-slate-900/90 px-1.5 py-0.5 text-sky-300">
                Traps {myTeam.traps.length}/3
              </span>
            )}
          </div>
        </div>

        {/* Minecraft XP Bar -> Kit [Q] Active Cooldown */}
        <div className="pointer-events-auto flex w-[430px] max-w-[95vw] items-center gap-2 px-1">
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onTriggerAbility();
            }}
            aria-label={`Activate ${hud.kitName} skill ${skillKey}`}
            className="relative h-2.5 flex-1 overflow-hidden rounded-full border border-slate-950 bg-slate-900"
          >
            <div
              className="h-full transition-all duration-100"
              style={{
                width: `${Math.round(skillProgress * 100)}%`,
                backgroundColor: skillReady ? '#84cc16' : '#f59e0b',
              }}
            />
          </button>
          <span
            className={`font-mono-num text-[11px] font-bold hud-text-stroke ${
              skillReady ? 'text-lime-400' : 'text-amber-300'
            }`}
          >
            [{skillKey}] {skillReady ? 'READY' : `${hud.kitCooldown.toFixed(1)}s`}
          </span>
        </div>

        {/* 9-Slot Minecraft Hotbar */}
        <div
          className="pointer-events-auto flex items-center gap-1 rounded-lg border-2 border-slate-700 p-1 shadow-2xl"
          style={{ backgroundColor: 'rgba(12, 16, 26, 0.9)' }}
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
                aria-label={slot ? `Slot ${idx + 1}: ${slot.label}` : `Empty Slot ${idx + 1}`}
                className={`relative flex h-11 w-11 items-center justify-center rounded border-2 transition-colors ${
                  selected
                    ? 'border-white bg-slate-700/80'
                    : 'border-slate-800 bg-slate-950/85 hover:border-slate-600'
                }`}
              >
                <span className="absolute left-1 top-0 font-mono-num text-[9px] text-slate-500">
                  {idx + 1}
                </span>
                {slot && <SlotGlyph slot={slot} teamColor={myTeam.color} />}
                {slot && slot.count > 1 && (
                  <span className="absolute bottom-0 right-1 font-mono-num text-[11px] font-extrabold text-white hud-text-stroke">
                    {slot.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
});
