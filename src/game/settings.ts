import type { ControllerPreference } from './gamepad';
import type { CameraMode } from './types';

export type KeybindAction =
  | 'moveForward'
  | 'moveBackward'
  | 'moveLeft'
  | 'moveRight'
  | 'jump'
  | 'sprint'
  | 'sneak'
  | 'inventory'
  | 'ability'
  | 'camera'
  | 'mute'
  | 'altUse';

export type KeybindMap = Record<KeybindAction, string>;

export interface GameSettings {
  masterVolume: number; // 0..1
  musicVolume: number; // 0..1
  sfxVolume: number; // 0..1
  musicEnabled: boolean;
  muted: boolean;
  mouseSensitivity: number; // 0.2..2.5
  invertY: boolean;
  brightness: number; // 0.5..1.6
  cameraPerspective: CameraMode;
  controllerPreference: ControllerPreference;
  controllerSensitivity: number; // 0.3..2.5
  controllerDeadzone: number; // 0.05..0.35
  controllerVibration: boolean;
  keybinds: KeybindMap;
}

export const SETTINGS_STORAGE_KEY = 'skyforge_settings_v1';

export const DEFAULT_KEYBINDS: KeybindMap = {
  moveForward: 'KeyW',
  moveBackward: 'KeyS',
  moveLeft: 'KeyA',
  moveRight: 'KeyD',
  jump: 'Space',
  sprint: 'ControlLeft',
  sneak: 'ShiftLeft',
  inventory: 'KeyT',
  ability: 'KeyQ',
  camera: 'F5',
  mute: 'KeyM',
  altUse: 'KeyF',
};

export const DEFAULT_SETTINGS: GameSettings = {
  masterVolume: 0.85,
  musicVolume: 0.55,
  sfxVolume: 0.85,
  musicEnabled: true,
  muted: false,
  mouseSensitivity: 1.0,
  invertY: false,
  brightness: 1.0,
  cameraPerspective: 'first_person',
  controllerPreference: 'auto',
  controllerSensitivity: 1.0,
  controllerDeadzone: 0.15,
  controllerVibration: true,
  keybinds: { ...DEFAULT_KEYBINDS },
};

export interface KeybindActionMeta {
  id: KeybindAction;
  label: string;
  group: 'Movement' | 'Menus & Actions';
}

export const KEYBIND_ACTIONS: KeybindActionMeta[] = [
  { id: 'moveForward', label: 'Move Forward', group: 'Movement' },
  { id: 'moveBackward', label: 'Move Backward', group: 'Movement' },
  { id: 'moveLeft', label: 'Strafe Left', group: 'Movement' },
  { id: 'moveRight', label: 'Strafe Right', group: 'Movement' },
  { id: 'jump', label: 'Jump', group: 'Movement' },
  { id: 'sprint', label: 'Sprint', group: 'Movement' },
  { id: 'sneak', label: 'Sneak / Bridge Edge', group: 'Movement' },
  { id: 'inventory', label: 'Edit Inventory', group: 'Menus & Actions' },
  { id: 'ability', label: 'Kit Ability', group: 'Menus & Actions' },
  { id: 'altUse', label: 'Place / Use Alt Key', group: 'Menus & Actions' },
  { id: 'camera', label: 'Toggle Perspective', group: 'Menus & Actions' },
  { id: 'mute', label: 'Mute Audio', group: 'Menus & Actions' },
];

const RESERVED_KEYS = new Set<string>([
  'Escape',
  'Digit1',
  'Digit2',
  'Digit3',
  'Digit4',
  'Digit5',
  'Digit6',
  'Digit7',
  'Digit8',
  'Digit9',
]);

export function isReservedKeyCode(code: string): boolean {
  return !code || RESERVED_KEYS.has(code);
}

export function clampNumber(value: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, value));
}

export function sanitizeSettings(raw: unknown): GameSettings {
  const input = (raw && typeof raw === 'object' ? raw : {}) as Partial<GameSettings>;
  const rawKeys =
    input.keybinds && typeof input.keybinds === 'object'
      ? (input.keybinds as Partial<KeybindMap>)
      : {};

  const keybinds: KeybindMap = { ...DEFAULT_KEYBINDS };
  const used = new Set<string>();
  for (const meta of KEYBIND_ACTIONS) {
    const candidate = rawKeys[meta.id];
    const valid =
      typeof candidate === 'string' &&
      candidate.length > 0 &&
      !isReservedKeyCode(candidate) &&
      !used.has(candidate);
    const chosen = valid ? candidate : DEFAULT_KEYBINDS[meta.id];
    keybinds[meta.id] = chosen;
    used.add(chosen);
  }

  const pref = input.controllerPreference;
  const controllerPreference: ControllerPreference =
    pref === 'playstation' || pref === 'xbox' || pref === 'auto'
      ? pref
      : DEFAULT_SETTINGS.controllerPreference;

  const rawPerspective = input.cameraPerspective as string | undefined;
  const cameraPerspective: CameraMode =
    rawPerspective === 'first_person' ||
    rawPerspective === 'third_person_back' ||
    rawPerspective === 'third_person_front'
      ? rawPerspective
      : rawPerspective === 'third_person'
        ? 'third_person_back'
        : DEFAULT_SETTINGS.cameraPerspective;

  return {
    masterVolume: clampNumber(Number(input.masterVolume), 0, 1, DEFAULT_SETTINGS.masterVolume),
    musicVolume: clampNumber(Number(input.musicVolume), 0, 1, DEFAULT_SETTINGS.musicVolume),
    sfxVolume: clampNumber(Number(input.sfxVolume), 0, 1, DEFAULT_SETTINGS.sfxVolume),
    musicEnabled:
      typeof input.musicEnabled === 'boolean'
        ? input.musicEnabled
        : DEFAULT_SETTINGS.musicEnabled,
    muted: typeof input.muted === 'boolean' ? input.muted : DEFAULT_SETTINGS.muted,
    mouseSensitivity: clampNumber(
      Number(input.mouseSensitivity),
      0.2,
      2.5,
      DEFAULT_SETTINGS.mouseSensitivity,
    ),
    invertY: typeof input.invertY === 'boolean' ? input.invertY : DEFAULT_SETTINGS.invertY,
    brightness: clampNumber(
      Number(input.brightness),
      0.5,
      1.6,
      DEFAULT_SETTINGS.brightness,
    ),
    cameraPerspective,
    controllerPreference,
    controllerSensitivity: clampNumber(
      Number(input.controllerSensitivity),
      0.3,
      2.5,
      DEFAULT_SETTINGS.controllerSensitivity,
    ),
    controllerDeadzone: clampNumber(
      Number(input.controllerDeadzone),
      0.05,
      0.35,
      DEFAULT_SETTINGS.controllerDeadzone,
    ),
    controllerVibration:
      typeof input.controllerVibration === 'boolean'
        ? input.controllerVibration
        : DEFAULT_SETTINGS.controllerVibration,
    keybinds,
  };
}

export function rebindAction(
  settings: GameSettings,
  action: KeybindAction,
  newCode: string,
): GameSettings {
  if (isReservedKeyCode(newCode)) {
    return settings;
  }
  const nextKeys: KeybindMap = { ...settings.keybinds };
  const prevCode = nextKeys[action];
  if (prevCode === newCode) {
    return settings;
  }
  // If another action already uses newCode, swap them cleanly
  for (const meta of KEYBIND_ACTIONS) {
    if (meta.id !== action && nextKeys[meta.id] === newCode) {
      nextKeys[meta.id] = prevCode;
      break;
    }
  }
  nextKeys[action] = newCode;
  return {
    ...settings,
    keybinds: nextKeys,
  };
}

export function formatKeyCode(code: string): string {
  if (!code) return '?';
  if (code.startsWith('Key')) return code.slice(3).toUpperCase();
  if (code.startsWith('Digit')) return code.slice(5);
  const special: Record<string, string> = {
    Space: 'Space',
    ControlLeft: 'L-Ctrl',
    ControlRight: 'R-Ctrl',
    ShiftLeft: 'L-Shift',
    ShiftRight: 'R-Shift',
    AltLeft: 'L-Alt',
    AltRight: 'R-Alt',
    Tab: 'Tab',
    Enter: 'Enter',
    Backspace: 'Back',
    ArrowUp: 'Up',
    ArrowDown: 'Down',
    ArrowLeft: 'Left',
    ArrowRight: 'Right',
    Backquote: '`',
    BracketLeft: '[',
    BracketRight: ']',
    Semicolon: ';',
    Quote: "'",
    Comma: ',',
    Period: '.',
    Slash: '/',
    Backslash: '\\',
    Minus: '-',
    Equal: '=',
  };
  return special[code] ?? code;
}

export function loadSettings(): GameSettings {
  if (typeof window === 'undefined' || !window.localStorage) {
    return sanitizeSettings(null);
  }
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return sanitizeSettings(null);
    return sanitizeSettings(JSON.parse(raw));
  } catch {
    return sanitizeSettings(null);
  }
}

export function saveSettings(settings: GameSettings): GameSettings {
  const clean = sanitizeSettings(settings);
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(clean));
    } catch {
      // Ignore storage quota errors
    }
  }
  return clean;
}
