import React, { useEffect, useState } from 'react';
import { type ControllerPreference, getControllerButtonLabels } from '../game/gamepad';
import {
  DEFAULT_SETTINGS,
  formatKeyCode,
  type GameSettings,
  isReservedKeyCode,
  KEYBIND_ACTIONS,
  type KeybindAction,
  rebindAction,
} from '../game/settings';
import { useGamepadStatus } from '../game/useControllerNavigation';
import type { CameraMode } from '../game/types';

interface PanelProps {
  settings: GameSettings;
  onChange: (next: GameSettings) => void;
}

export const SettingsPanel: React.FC<PanelProps> = ({ settings, onChange }) => {
  const [listeningFor, setListeningFor] = useState<KeybindAction | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const controllerStatus = useGamepadStatus(settings.controllerPreference);
  const padLabels = getControllerButtonLabels(controllerStatus.brand);

  useEffect(() => {
    if (!listeningFor) {
      delete document.body.dataset.rebinding;
      return;
    }
    document.body.dataset.rebinding = '1';
    const onKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.code === 'Escape') {
        setListeningFor(null);
        setNotice(null);
        return;
      }
      if (isReservedKeyCode(e.code)) {
        setNotice(`"${formatKeyCode(e.code)}" is reserved for hotbar/menu navigation.`);
        return;
      }
      const next = rebindAction(settings, listeningFor, e.code);
      onChange(next);
      setListeningFor(null);
      setNotice(null);
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      delete document.body.dataset.rebinding;
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [listeningFor, settings, onChange]);

  const movementBinds = KEYBIND_ACTIONS.filter((k) => k.group === 'Movement');
  const actionBinds = KEYBIND_ACTIONS.filter((k) => k.group === 'Menus & Actions');

  const renderBindRow = (meta: (typeof KEYBIND_ACTIONS)[number]) => {
    const active = listeningFor === meta.id;
    const keyLabel = formatKeyCode(settings.keybinds[meta.id]);
    return (
      <div
        key={meta.id}
        className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-950/90 px-3 py-1.5"
      >
        <span className="text-xs font-semibold text-slate-200">{meta.label}</span>
        <button
          type="button"
          data-rebind={meta.id}
          onClick={() => {
            setNotice(null);
            setListeningFor(active ? null : meta.id);
          }}
          className={`min-w-[84px] rounded-md border px-2.5 py-0.5 font-mono-num text-xs font-bold transition-colors ${
            active
              ? 'border-amber-400 bg-amber-500 text-slate-950 animate-pulse'
              : 'border-slate-700 bg-slate-900 text-sky-300 hover:border-sky-400 hover:text-white'
          }`}
        >
          {active ? 'Press Key...' : keyLabel}
        </button>
      </div>
    );
  };

  return (
    <div className="space-y-3 overflow-y-auto pr-1">
      {/* Audio, Sensitivity & Brightness */}
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-800 bg-slate-950/85 p-3 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-300 whitespace-nowrap">Audio</span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                data-toggle-music="true"
                onClick={() => onChange({ ...settings, musicEnabled: !settings.musicEnabled })}
                className={`shrink-0 whitespace-nowrap rounded-md border px-2 py-0.5 text-[11px] font-bold transition-colors ${
                  settings.musicEnabled && !settings.muted
                    ? 'border-sky-500/50 bg-sky-950/60 text-sky-200'
                    : 'border-slate-700 bg-slate-900 text-slate-400'
                }`}
              >
                {settings.musicEnabled ? 'Music On' : 'Music Off'}
              </button>
              <button
                type="button"
                data-controller-initial="true"
                onClick={() => onChange({ ...settings, muted: !settings.muted })}
                className={`shrink-0 whitespace-nowrap rounded-md border px-2 py-0.5 text-[11px] font-bold transition-colors ${
                  settings.muted
                    ? 'border-rose-500/60 bg-rose-950/60 text-rose-200'
                    : 'border-emerald-500/50 bg-emerald-950/50 text-emerald-300'
                }`}
              >
                {settings.muted ? 'Muted' : 'Sound On'}
              </button>
            </div>
          </div>
          <div>
            <div className="mb-0.5 flex items-center justify-between text-[11px]">
              <label htmlFor="settings-volume-slider" className="text-slate-300 font-semibold">
                Master Volume
              </label>
              <span className="font-mono-num font-bold text-white">
                {Math.round(settings.masterVolume * 100)}%
              </span>
            </div>
            <input
              id="settings-volume-slider"
              type="range"
              min={0}
              max={100}
              step={1}
              value={Math.round(settings.masterVolume * 100)}
              onChange={(e) =>
                onChange({
                  ...settings,
                  masterVolume: Number(e.target.value) / 100,
                  muted: Number(e.target.value) === 0 ? true : false,
                })
              }
              className="w-full accent-amber-400 cursor-pointer"
            />
          </div>
          <div>
            <div className="mb-0.5 flex items-center justify-between text-[11px]">
              <label htmlFor="settings-music-slider" className="text-slate-300 font-semibold">
                Music Volume
              </label>
              <span className="font-mono-num font-bold text-sky-300">
                {Math.round(settings.musicVolume * 100)}%
              </span>
            </div>
            <input
              id="settings-music-slider"
              type="range"
              min={0}
              max={100}
              step={1}
              value={Math.round(settings.musicVolume * 100)}
              onChange={(e) => {
                const nextVol = Number(e.target.value) / 100;
                onChange({
                  ...settings,
                  musicVolume: nextVol,
                  musicEnabled: nextVol > 0,
                });
              }}
              className="w-full accent-sky-400 cursor-pointer"
            />
          </div>
          <div>
            <div className="mb-0.5 flex items-center justify-between text-[11px]">
              <label htmlFor="settings-sfx-slider" className="text-slate-300 font-semibold">
                SFX Volume
              </label>
              <span className="font-mono-num font-bold text-emerald-300">
                {Math.round(settings.sfxVolume * 100)}%
              </span>
            </div>
            <input
              id="settings-sfx-slider"
              type="range"
              min={0}
              max={100}
              step={1}
              value={Math.round(settings.sfxVolume * 100)}
              onChange={(e) =>
                onChange({
                  ...settings,
                  sfxVolume: Number(e.target.value) / 100,
                })
              }
              className="w-full accent-emerald-400 cursor-pointer"
            />
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-950/85 p-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-sky-300 whitespace-nowrap">
              Sensitivity
            </span>
            <button
              type="button"
              onClick={() => onChange({ ...settings, invertY: !settings.invertY })}
              className={`shrink-0 whitespace-nowrap rounded-md border px-2.5 py-1 text-[11px] font-bold transition-colors ${
                settings.invertY
                  ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                  : 'border-slate-700 bg-slate-900 text-slate-400 hover:text-slate-200'
              }`}
            >
              Invert Y: {settings.invertY ? 'ON' : 'OFF'}
            </button>
          </div>
          <div>
            <div className="mb-1 flex items-center justify-between text-xs">
              <label htmlFor="settings-sens-slider" className="text-slate-300 font-semibold">
                Mouse Sensitivity
              </label>
              <span className="font-mono-num font-bold text-white">
                {settings.mouseSensitivity.toFixed(2)}x
              </span>
            </div>
            <input
              id="settings-sens-slider"
              type="range"
              min={20}
              max={250}
              step={5}
              value={Math.round(settings.mouseSensitivity * 100)}
              onChange={(e) =>
                onChange({
                  ...settings,
                  mouseSensitivity: Number(e.target.value) / 100,
                })
              }
              className="w-full accent-sky-400 cursor-pointer"
            />
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-950/85 p-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-300 whitespace-nowrap">
              Display
            </span>
            <button
              type="button"
              onClick={() => onChange({ ...settings, brightness: 1.0 })}
              className="shrink-0 whitespace-nowrap rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] font-bold text-slate-300 hover:border-emerald-400 hover:text-white"
            >
              Default
            </button>
          </div>
          <div>
            <div className="mb-1 flex items-center justify-between text-xs">
              <label htmlFor="settings-brightness-slider" className="text-slate-300 font-semibold">
                Brightness
              </label>
              <span className="font-mono-num font-bold text-white">
                {Math.round(settings.brightness * 100)}%
              </span>
            </div>
            <input
              id="settings-brightness-slider"
              type="range"
              min={50}
              max={160}
              step={5}
              value={Math.round(settings.brightness * 100)}
              onChange={(e) =>
                onChange({
                  ...settings,
                  brightness: Number(e.target.value) / 100,
                })
              }
              className="w-full accent-emerald-400 cursor-pointer"
            />
          </div>
          <div>
            <div className="mb-1 text-xs font-semibold text-slate-300">Perspective</div>
            <div className="grid grid-cols-3 gap-1 rounded-lg border border-slate-800 bg-slate-900 p-0.5 text-[11px] font-bold">
              {(
                [
                  { id: 'first_person', label: '1st', title: 'First-Person' },
                  { id: 'third_person_back', label: '3rd Back', title: 'Third-Person Back' },
                  { id: 'third_person_front', label: '3rd Front', title: 'Third-Person Front' },
                ] as Array<{ id: CameraMode; label: string; title: string }>
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  title={opt.title}
                  data-setting-perspective={opt.id}
                  onClick={() => onChange({ ...settings, cameraPerspective: opt.id })}
                  className={`rounded-md px-1 py-1 transition-colors whitespace-nowrap ${
                    settings.cameraPerspective === opt.id
                      ? 'bg-emerald-400 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Controller (PlayStation & Xbox) */}
      <div className="rounded-xl border border-slate-800 bg-slate-950/85 p-3 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="text-xs font-bold uppercase tracking-wider text-sky-300 whitespace-nowrap">
              Controller (PlayStation &amp; Xbox)
            </span>
            <span
              className={`rounded-md border px-2 py-0.5 text-[10px] font-bold ${
                controllerStatus.connected
                  ? 'border-emerald-500/50 bg-emerald-950/50 text-emerald-300'
                  : 'border-slate-700 bg-slate-900 text-slate-400'
              }`}
            >
              {controllerStatus.connected
                ? `${padLabels.brandName} Connected`
                : 'Ready — Press any controller button'}
            </span>
          </div>

          <button
            type="button"
            onClick={() =>
              onChange({ ...settings, controllerVibration: !settings.controllerVibration })
            }
            className={`shrink-0 whitespace-nowrap rounded-md border px-2.5 py-1 text-[11px] font-bold transition-colors ${
              settings.controllerVibration
                ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                : 'border-slate-700 bg-slate-900 text-slate-400 hover:text-slate-200'
            }`}
          >
            Rumble: {settings.controllerVibration ? 'ON' : 'OFF'}
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <div className="mb-1 text-xs font-semibold text-slate-300">Button Prompts</div>
            <div className="grid grid-cols-3 gap-1 rounded-lg border border-slate-800 bg-slate-900 p-0.5 text-[11px] font-bold">
              {(
                [
                  { id: 'auto', label: 'Auto' },
                  { id: 'playstation', label: 'PS ✕○□△' },
                  { id: 'xbox', label: 'Xbox ABXY' },
                ] as Array<{ id: ControllerPreference; label: string }>
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChange({ ...settings, controllerPreference: opt.id })}
                  className={`rounded-md px-1.5 py-1 transition-colors whitespace-nowrap ${
                    settings.controllerPreference === opt.id
                      ? 'bg-sky-500 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between text-xs">
              <label htmlFor="settings-pad-sens-slider" className="text-slate-300 font-semibold">
                Stick Aim Sensitivity
              </label>
              <span className="font-mono-num font-bold text-white">
                {settings.controllerSensitivity.toFixed(2)}x
              </span>
            </div>
            <input
              id="settings-pad-sens-slider"
              type="range"
              min={30}
              max={250}
              step={5}
              value={Math.round(settings.controllerSensitivity * 100)}
              onChange={(e) =>
                onChange({
                  ...settings,
                  controllerSensitivity: Number(e.target.value) / 100,
                })
              }
              className="w-full accent-sky-400 cursor-pointer"
            />
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between text-xs">
              <label htmlFor="settings-pad-deadzone-slider" className="text-slate-300 font-semibold">
                Stick Deadzone
              </label>
              <span className="font-mono-num font-bold text-white">
                {Math.round(settings.controllerDeadzone * 100)}%
              </span>
            </div>
            <input
              id="settings-pad-deadzone-slider"
              type="range"
              min={5}
              max={35}
              step={1}
              value={Math.round(settings.controllerDeadzone * 100)}
              onChange={(e) =>
                onChange({
                  ...settings,
                  controllerDeadzone: Number(e.target.value) / 100,
                })
              }
              className="w-full accent-amber-400 cursor-pointer"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-3 gap-y-1 rounded-lg border border-slate-800/80 bg-slate-900/75 px-3 py-2 text-[11px] text-slate-300">
          <span>
            <strong className="text-white">L-Stick:</strong> Move (Push to Sprint)
          </span>
          <span>
            <strong className="text-white">R-Stick:</strong> Aim Camera
          </span>
          <span>
            <strong className="text-amber-300">{padLabels.confirm} (Hold):</strong> Spam-Jump
          </span>
          <span>
            <strong className="text-sky-300">{padLabels.rt} / {padLabels.lt}:</strong> Attack/Mine &amp; Build
          </span>
          <span>
            <strong className="text-white">{padLabels.lb} / {padLabels.rb}:</strong> Hotbar Slots
          </span>
          <span>
            <strong className="text-white">{padLabels.back} / {padLabels.rs}:</strong> Hold / Toggle Sneak
          </span>
          <span>
            <strong className="text-emerald-300">{padLabels.alt}:</strong> Inventory
          </span>
          <span>
            <strong className="text-amber-300">{padLabels.special}:</strong> Shop (at Base)
          </span>
          <span>
            <strong className="text-white">D-Pad:</strong> Cam · Skill · Mute · Sort
          </span>
        </div>
      </div>

      {/* Keybinds */}
      <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-emerald-300">
              Keybinds
            </div>
            <div className="text-[11px] text-slate-400">
              Click any key button, then press a new key · Esc cancels · Hotbar 1–9 stay on number keys
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setListeningFor(null);
              setNotice(null);
              onChange({
                ...DEFAULT_SETTINGS,
                keybinds: { ...DEFAULT_SETTINGS.keybinds },
              });
            }}
            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-bold text-slate-200 hover:border-amber-400 hover:text-white"
          >
            Reset Defaults
          </button>
        </div>

        {notice && (
          <div className="mb-3 rounded-lg border border-rose-500/40 bg-rose-950/50 px-3 py-1.5 text-xs text-rose-200">
            {notice}
          </div>
        )}

        <div className="grid gap-3 md:grid-cols-2">
          <div className="space-y-1.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Movement
            </div>
            {movementBinds.map(renderBindRow)}
          </div>
          <div className="space-y-1.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Menus &amp; Actions
            </div>
            {actionBinds.map(renderBindRow)}
          </div>
        </div>
      </div>
    </div>
  );
};

interface ModalProps {
  settings: GameSettings;
  onChange: (next: GameSettings) => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<ModalProps> = ({ settings, onChange, onClose }) => {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (document.body.dataset.rebinding === '1') return;
      if (e.code === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(6, 10, 20, 0.82)' }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
    >
      <div className="w-full max-w-3xl rounded-xl border border-slate-700 bg-slate-900 p-5 shadow-2xl text-slate-100 max-h-[88vh] flex flex-col">
        <div className="flex items-center justify-between gap-3 border-b border-slate-800 pb-3.5 mb-3.5">
          <div>
            <h2 id="settings-modal-title" className="font-display text-2xl font-bold text-white">
              Game Settings
            </h2>
            <p className="text-xs text-slate-400">
              Customize keybinds, audio volume, mouse sensitivity, and brightness · Saved automatically
            </p>
          </div>
          <button
            type="button"
            data-controller-back="true"
            onClick={onClose}
            className="rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-slate-700"
          >
            Done [Esc]
          </button>
        </div>

        <SettingsPanel settings={settings} onChange={onChange} />
      </div>
    </div>
  );
};
