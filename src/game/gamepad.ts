export type ControllerBrand = 'xbox' | 'playstation';
export type ControllerPreference = 'auto' | ControllerBrand;

export interface ControllerStatus {
  connected: boolean;
  brand: ControllerBrand;
  name: string;
  index: number | null;
}

export interface ControllerButtonLabels {
  brandName: string;
  confirm: string;
  back: string;
  alt: string;
  special: string;
  lb: string;
  rb: string;
  lt: string;
  rt: string;
  ls: string;
  rs: string;
  start: string;
  select: string;
}

export interface GamepadButtonLike {
  pressed: boolean;
  value?: number;
}

export interface GamepadGameplayState {
  moveX: number;
  moveY: number;
  lookRawX: number;
  lookRawY: number;
  jumpHeld: boolean;
  jumpJustPressed: boolean;
  attackHeld: boolean;
  attackJustPressed: boolean;
  useHeld: boolean;
  useJustPressed: boolean;
  useJustReleased: boolean;
  sneakHeld: boolean;
  sneakToggleJustPressed: boolean;
  sprintToggleJustPressed: boolean;
  autoSprintStick: boolean;
  hotbarStep: -1 | 0 | 1;
  openInventoryJustPressed: boolean;
  interactShopJustPressed: boolean;
  cameraJustPressed: boolean;
  abilityJustPressed: boolean;
  muteJustPressed: boolean;
  organizeJustPressed: boolean;
  pauseJustPressed: boolean;
}

export type NavDirection = 'up' | 'down' | 'left' | 'right';

export interface RectLike {
  left: number;
  top: number;
  width: number;
  height: number;
}

export const GAMEPAD_BUTTON = {
  CONFIRM: 0, // A / Cross
  BACK: 1, // B / Circle
  ALT: 2, // X / Square
  SPECIAL: 3, // Y / Triangle
  LB: 4, // LB / L1
  RB: 5, // RB / R1
  LT: 6, // LT / L2
  RT: 7, // RT / R2
  SELECT: 8, // View / Create
  START: 9, // Menu / Options
  LS: 10, // L3
  RS: 11, // R3
  DPAD_UP: 12,
  DPAD_DOWN: 13,
  DPAD_LEFT: 14,
  DPAD_RIGHT: 15,
} as const;

export function detectControllerBrand(
  gamepadId: string | null | undefined,
  preference: ControllerPreference = 'auto',
): ControllerBrand {
  if (preference === 'playstation' || preference === 'xbox') {
    return preference;
  }
  const id = (gamepadId || '').toLowerCase();
  if (
    id.includes('dualsense') ||
    id.includes('dualshock') ||
    id.includes('playstation') ||
    id.includes('sony') ||
    id.includes('054c') ||
    /\bps[345]\b/.test(id)
  ) {
    return 'playstation';
  }
  if (
    id.includes('xbox') ||
    id.includes('xinput') ||
    id.includes('microsoft') ||
    id.includes('045e')
  ) {
    return 'xbox';
  }
  if (id.includes('wireless controller')) {
    return 'playstation';
  }
  return 'xbox';
}

export function getControllerButtonLabels(brand: ControllerBrand): ControllerButtonLabels {
  if (brand === 'playstation') {
    return {
      brandName: 'PlayStation',
      confirm: '✕',
      back: '○',
      alt: '□',
      special: '△',
      lb: 'L1',
      rb: 'R1',
      lt: 'L2',
      rt: 'R2',
      ls: 'L3',
      rs: 'R3',
      start: 'Options',
      select: 'Create',
    };
  }
  return {
    brandName: 'Xbox',
    confirm: 'A',
    back: 'B',
    alt: 'X',
    special: 'Y',
    lb: 'LB',
    rb: 'RB',
    lt: 'LT',
    rt: 'RT',
    ls: 'LS',
    rs: 'RS',
    start: 'Menu',
    select: 'View',
  };
}

export function applyRadialDeadzone(
  x: number,
  y: number,
  deadzone = 0.15,
): { x: number; y: number; magnitude: number } {
  const dz = Math.max(0.02, Math.min(0.45, deadzone));
  const rawX = Number.isFinite(x) ? x : 0;
  const rawY = Number.isFinite(y) ? y : 0;
  const len = Math.hypot(rawX, rawY);
  if (len <= dz || len === 0) {
    return { x: 0, y: 0, magnitude: 0 };
  }
  const scaled = Math.min(1, (len - dz) / (1 - dz));
  return {
    x: (rawX / len) * scaled,
    y: (rawY / len) * scaled,
    magnitude: scaled,
  };
}

export function computeLookDelta(
  rawX: number,
  rawY: number,
  deadzone: number,
  sensitivity: number,
  invertY: boolean,
  dt: number,
): { dyaw: number; dpitch: number } {
  const dz = applyRadialDeadzone(rawX, rawY, deadzone);
  if (dz.magnitude === 0) {
    return { dyaw: 0, dpitch: 0 };
  }
  const curve = Math.pow(dz.magnitude, 1.55);
  const nx = dz.x / dz.magnitude;
  const ny = dz.y / dz.magnitude;
  const sens = Math.max(0.2, Math.min(3, sensitivity));
  const yawRate = 3.15 * sens;
  const pitchRate = 2.15 * sens;
  const ySign = invertY ? -1 : 1;
  return {
    dyaw: -nx * curve * yawRate * dt,
    dpitch: -ny * curve * pitchRate * ySign * dt,
  };
}

function isBtnDown(
  buttons: readonly GamepadButtonLike[],
  idx: number,
  triggerThreshold = 0.35,
): boolean {
  const b = buttons[idx];
  if (!b) return false;
  if (idx === GAMEPAD_BUTTON.LT || idx === GAMEPAD_BUTTON.RT) {
    return Boolean(b.pressed || (b.value ?? 0) >= triggerThreshold);
  }
  return Boolean(b.pressed || (b.value ?? 0) >= 0.5);
}

export function snapshotButtonStates(buttons: readonly GamepadButtonLike[]): boolean[] {
  const out = new Array<boolean>(Math.max(16, buttons.length)).fill(false);
  for (let i = 0; i < out.length; i++) {
    out[i] = isBtnDown(buttons, i);
  }
  return out;
}

export function mapGamepadToGameplayState(
  currAxes: readonly number[],
  currButtons: readonly GamepadButtonLike[],
  prevButtons: readonly boolean[],
  deadzone = 0.15,
  latchedPresses?: readonly boolean[],
): GamepadGameplayState {
  const move = applyRadialDeadzone(currAxes[0] ?? 0, currAxes[1] ?? 0, deadzone);
  const moveX = move.x;
  const moveY = -move.y;

  const down = (idx: number) => isBtnDown(currButtons, idx);
  const just = (idx: number) =>
    (down(idx) && !prevButtons[idx]) || Boolean(latchedPresses?.[idx]);
  const released = (idx: number) => !down(idx) && Boolean(prevButtons[idx]);

  let hotbarStep: -1 | 0 | 1 = 0;
  if (just(GAMEPAD_BUTTON.LB) && !just(GAMEPAD_BUTTON.RB)) hotbarStep = -1;
  else if (just(GAMEPAD_BUTTON.RB) && !just(GAMEPAD_BUTTON.LB)) hotbarStep = 1;

  return {
    moveX,
    moveY,
    lookRawX: currAxes[2] ?? 0,
    lookRawY: currAxes[3] ?? 0,
    jumpHeld: down(GAMEPAD_BUTTON.CONFIRM),
    jumpJustPressed: just(GAMEPAD_BUTTON.CONFIRM),
    attackHeld: down(GAMEPAD_BUTTON.RT),
    attackJustPressed: just(GAMEPAD_BUTTON.RT),
    useHeld: down(GAMEPAD_BUTTON.LT),
    useJustPressed: just(GAMEPAD_BUTTON.LT),
    useJustReleased: released(GAMEPAD_BUTTON.LT),
    sneakHeld: down(GAMEPAD_BUTTON.BACK),
    sneakToggleJustPressed: just(GAMEPAD_BUTTON.RS),
    sprintToggleJustPressed: just(GAMEPAD_BUTTON.LS),
    autoSprintStick: moveY > 0.78 && Math.abs(moveX) < 0.65,
    hotbarStep,
    openInventoryJustPressed: just(GAMEPAD_BUTTON.ALT) || just(GAMEPAD_BUTTON.SELECT),
    interactShopJustPressed: just(GAMEPAD_BUTTON.SPECIAL),
    cameraJustPressed: just(GAMEPAD_BUTTON.DPAD_UP),
    abilityJustPressed: just(GAMEPAD_BUTTON.DPAD_DOWN),
    muteJustPressed: just(GAMEPAD_BUTTON.DPAD_LEFT),
    organizeJustPressed: just(GAMEPAD_BUTTON.DPAD_RIGHT),
    pauseJustPressed: just(GAMEPAD_BUTTON.START),
  };
}

export function pickSpatialFocusCandidate(
  currentRect: RectLike | null,
  candidates: ReadonlyArray<{ index: number; rect: RectLike }>,
  dir: NavDirection,
): number {
  if (candidates.length === 0) return -1;
  if (!currentRect) return candidates[0].index;

  const cx = currentRect.left + currentRect.width / 2;
  const cy = currentRect.top + currentRect.height / 2;

  let bestIndex = -1;
  let bestScore = Number.POSITIVE_INFINITY;

  for (const cand of candidates) {
    const tx = cand.rect.left + cand.rect.width / 2;
    const ty = cand.rect.top + cand.rect.height / 2;
    const dx = tx - cx;
    const dy = ty - cy;

    let primary = 0;
    let cross = 0;
    if (dir === 'right') {
      if (dx <= 4) continue;
      primary = dx;
      cross = Math.abs(dy);
    } else if (dir === 'left') {
      if (dx >= -4) continue;
      primary = -dx;
      cross = Math.abs(dy);
    } else if (dir === 'down') {
      if (dy <= 4) continue;
      primary = dy;
      cross = Math.abs(dx);
    } else {
      if (dy >= -4) continue;
      primary = -dy;
      cross = Math.abs(dx);
    }

    const score = primary + cross * 2.25;
    if (score < bestScore) {
      bestScore = score;
      bestIndex = cand.index;
    }
  }

  return bestIndex;
}

export function pollFirstActiveGamepad(): Gamepad | null {
  if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') {
    return null;
  }
  const pads = navigator.getGamepads();
  if (!pads) return null;
  let fallback: Gamepad | null = null;
  for (let i = 0; i < pads.length; i++) {
    const pad = pads[i];
    if (!pad || !pad.connected) continue;
    if (!fallback) fallback = pad;
    const anyPressed = pad.buttons.some((b) => b.pressed || b.value > 0.3);
    const anyAxis = pad.axes.some((a) => Math.abs(a) > 0.25);
    if (anyPressed || anyAxis) return pad;
  }
  return fallback;
}

export function triggerControllerRumble(
  pad: Gamepad | null,
  weakMagnitude: number,
  strongMagnitude: number,
  durationMs: number,
): void {
  if (!pad) return;
  try {
    const actuator = (
      pad as Gamepad & {
        vibrationActuator?: {
          playEffect?: (
            type: string,
            params: {
              startDelay?: number;
              duration: number;
              weakMagnitude: number;
              strongMagnitude: number;
            },
          ) => Promise<unknown>;
        };
      }
    ).vibrationActuator;
    if (actuator?.playEffect) {
      void actuator
        .playEffect('dual-rumble', {
          startDelay: 0,
          duration: Math.max(20, Math.min(500, Math.round(durationMs))),
          weakMagnitude: Math.max(0, Math.min(1, weakMagnitude)),
          strongMagnitude: Math.max(0, Math.min(1, strongMagnitude)),
        })
        .catch(() => {});
    }
  } catch {
    // Ignore unsupported vibration actuators
  }
}
