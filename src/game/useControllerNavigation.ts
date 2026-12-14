import { useEffect, useRef, useState } from 'react';
import {
  type ControllerBrand,
  type ControllerPreference,
  type ControllerStatus,
  detectControllerBrand,
  GAMEPAD_BUTTON,
  type NavDirection,
  pickSpatialFocusCandidate,
  pollFirstActiveGamepad,
  snapshotButtonStates,
} from './gamepad';

const FOCUSABLE_SELECTOR = [
  'button:not([disabled]):not([data-controller-skip="true"])',
  'input[type="range"]:not([disabled])',
  'input[type="checkbox"]:not([disabled])',
  'input[type="text"]:not([disabled])',
  'input[type="file"]:not([disabled])',
  'select:not([disabled])',
  'a[href]',
].join(',');

function isElementVisible(el: HTMLElement): boolean {
  if (el.offsetParent === null && getComputedStyle(el).position !== 'fixed') {
    return false;
  }
  const rect = el.getBoundingClientRect();
  return rect.width > 1 && rect.height > 1;
}

function getActiveUiRoot(): HTMLElement {
  const dialogs = Array.from(document.querySelectorAll<HTMLElement>('[role="dialog"]'));
  for (let i = dialogs.length - 1; i >= 0; i--) {
    if (isElementVisible(dialogs[i])) return dialogs[i];
  }
  return document.querySelector<HTMLElement>('main') ?? document.body;
}

function getFocusables(root: HTMLElement): HTMLElement[] {
  const raw = Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
  return raw.filter((el) => isElementVisible(el));
}

function adjustRangeInput(input: HTMLInputElement, deltaDir: -1 | 1): void {
  const min = Number(input.min || '0');
  const max = Number(input.max || '100');
  const rawStep = Number(input.step || '1');
  const step = rawStep > 0 ? Math.max(rawStep, (max - min) / 25) : (max - min) / 20;
  const current = Number(input.value || '0');
  const next = Math.max(min, Math.min(max, Math.round((current + deltaDir * step) * 1000) / 1000));
  if (next === current) return;

  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
  if (setter) {
    setter.call(input, String(next));
  } else {
    input.value = String(next);
  }
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.dispatchEvent(new Event('change', { bubbles: true }));
}

function cycleMarkedTabs(root: HTMLElement, attr: string, step: -1 | 1): boolean {
  const tabs = Array.from(root.querySelectorAll<HTMLElement>(`[${attr}]`)).filter(
    (el) => isElementVisible(el) && !(el as HTMLButtonElement).disabled,
  );
  if (tabs.length === 0) return false;
  let activeIdx = tabs.findIndex((el) => el.getAttribute('data-controller-active') === 'true');
  if (activeIdx === -1) activeIdx = 0;
  const nextIdx = (activeIdx + step + tabs.length) % tabs.length;
  tabs[nextIdx].click();
  return true;
}

function clearFocusMarker(): void {
  const prev = document.querySelectorAll<HTMLElement>('[data-controller-focus="true"]');
  prev.forEach((el) => el.removeAttribute('data-controller-focus'));
}

export function useGamepadStatus(preference: ControllerPreference): ControllerStatus {
  const [status, setStatus] = useState<ControllerStatus>(() => {
    const pad = pollFirstActiveGamepad();
    return {
      connected: Boolean(pad),
      brand: detectControllerBrand(pad?.id, preference),
      name: pad?.id || '',
      index: pad ? pad.index : null,
    };
  });

  useEffect(() => {
    const refresh = () => {
      const pad = pollFirstActiveGamepad();
      const nextBrand: ControllerBrand = detectControllerBrand(pad?.id, preference);
      setStatus((prev) => {
        const nextConnected = Boolean(pad);
        const nextName = pad?.id || '';
        const nextIdx = pad ? pad.index : null;
        if (
          prev.connected === nextConnected &&
          prev.brand === nextBrand &&
          prev.name === nextName &&
          prev.index === nextIdx
        ) {
          return prev;
        }
        return {
          connected: nextConnected,
          brand: nextBrand,
          name: nextName,
          index: nextIdx,
        };
      });
    };

    refresh();
    const id = window.setInterval(refresh, 450);
    window.addEventListener('gamepadconnected', refresh);
    window.addEventListener('gamepaddisconnected', refresh);
    return () => {
      window.clearInterval(id);
      window.removeEventListener('gamepadconnected', refresh);
      window.removeEventListener('gamepaddisconnected', refresh);
    };
  }, [preference]);

  return status;
}

export interface ControllerNavOptions {
  active: boolean;
  deadzone: number;
  onOpenTextEditor?: (target: HTMLInputElement) => void;
}

export function useControllerUiNavigation({
  active,
  deadzone,
  onOpenTextEditor,
}: ControllerNavOptions): void {
  const focusedElRef = useRef<HTMLElement | null>(null);
  const prevButtonsRef = useRef<boolean[]>([]);
  const holdNavDirRef = useRef<NavDirection | null>(null);
  const holdNavNextAtRef = useRef<number>(0);
  const openTextRef = useRef(onOpenTextEditor);
  openTextRef.current = onOpenTextEditor;
  const deadzoneRef = useRef(deadzone);
  deadzoneRef.current = deadzone;

  useEffect(() => {
    if (!active) {
      clearFocusMarker();
      focusedElRef.current = null;
      prevButtonsRef.current = [];
      holdNavDirRef.current = null;
      return;
    }

    const initialPad = pollFirstActiveGamepad();
    prevButtonsRef.current = initialPad ? snapshotButtonStates(initialPad.buttons) : [];

    const onPointerOrKey = () => {
      clearFocusMarker();
    };
    window.addEventListener('mousemove', onPointerOrKey, { passive: true });
    window.addEventListener('keydown', onPointerOrKey, { passive: true });

    let rafId = 0;

    const applyFocus = (el: HTMLElement | null) => {
      clearFocusMarker();
      focusedElRef.current = el;
      if (el && isElementVisible(el)) {
        el.setAttribute('data-controller-focus', 'true');
        try {
          el.focus({ preventScroll: true });
        } catch {
          // Ignore unfocusable elements
        }
        el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      }
    };

    const ensureValidFocus = (root: HTMLElement): HTMLElement | null => {
      const focusables = getFocusables(root);
      if (focusables.length === 0) {
        applyFocus(null);
        return null;
      }
      if (
        focusedElRef.current &&
        root.contains(focusedElRef.current) &&
        isElementVisible(focusedElRef.current)
      ) {
        return focusedElRef.current;
      }
      const preferred =
        focusables.find((el) => el.hasAttribute('data-controller-initial')) ??
        focusables.find((el) => el.hasAttribute('data-start')) ??
        focusables[0];
      applyFocus(preferred);
      return preferred;
    };

    const stepDirection = (dir: NavDirection, root: HTMLElement) => {
      const current = ensureValidFocus(root);
      if (!current) return;

      if (current instanceof HTMLInputElement && current.type === 'range') {
        if (dir === 'left') {
          adjustRangeInput(current, -1);
          return;
        }
        if (dir === 'right') {
          adjustRangeInput(current, 1);
          return;
        }
      }

      const focusables = getFocusables(root);
      const currentIdx = focusables.indexOf(current);
      const candidates = focusables
        .map((el, index) => ({ index, rect: el.getBoundingClientRect() }))
        .filter((item) => item.index !== currentIdx);

      const nextIdx = pickSpatialFocusCandidate(
        current.getBoundingClientRect(),
        candidates,
        dir,
      );
      if (nextIdx !== -1 && focusables[nextIdx]) {
        applyFocus(focusables[nextIdx]);
      }
    };

    let disposed = false;
    const stopLoop = () => {
      if (rafId !== 0) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const tick = () => {
      if (disposed) {
        rafId = 0;
        return;
      }
      const pad = pollFirstActiveGamepad();
      if (!pad) {
        prevButtonsRef.current = [];
        holdNavDirRef.current = null;
        rafId = 0;
        return;
      }

      const currButtons = snapshotButtonStates(pad.buttons);
      const prevButtons = prevButtonsRef.current;
      const just = (idx: number) => currButtons[idx] && !prevButtons[idx];

      // Wait until at least 1 button or stick movement has happened before showing focus marker
      const stickX = pad.axes[0] ?? 0;
      const stickY = pad.axes[1] ?? 0;
      const dz = Math.max(0.28, deadzoneRef.current + 0.16);
      let activeDir: NavDirection | null = null;
      if (currButtons[GAMEPAD_BUTTON.DPAD_UP] || stickY < -dz) activeDir = 'up';
      else if (currButtons[GAMEPAD_BUTTON.DPAD_DOWN] || stickY > dz) activeDir = 'down';
      else if (currButtons[GAMEPAD_BUTTON.DPAD_LEFT] || stickX < -dz) activeDir = 'left';
      else if (currButtons[GAMEPAD_BUTTON.DPAD_RIGHT] || stickX > dz) activeDir = 'right';

      const root = getActiveUiRoot();
      const now = performance.now();

      if (activeDir) {
        if (holdNavDirRef.current !== activeDir) {
          holdNavDirRef.current = activeDir;
          holdNavNextAtRef.current = now + 290;
          stepDirection(activeDir, root);
        } else if (now >= holdNavNextAtRef.current) {
          holdNavNextAtRef.current = now + 105;
          stepDirection(activeDir, root);
        }
      } else {
        holdNavDirRef.current = null;
      }

      // Smooth Right-Stick Y scrolling for tall modals (Settings, Ranks, Lobby, Avatar)
      const rightY = pad.axes[3] ?? 0;
      if (Math.abs(rightY) > Math.max(0.22, deadzoneRef.current)) {
        const scrollables = Array.from(root.querySelectorAll<HTMLElement>('*')).filter((el) => {
          const st = getComputedStyle(el);
          return (
            (st.overflowY === 'auto' || st.overflowY === 'scroll') &&
            el.scrollHeight > el.clientHeight + 8
          );
        });
        const targetScroll = scrollables[scrollables.length - 1] ?? root;
        targetScroll.scrollTop += rightY * 14;
      }

      // Confirm (A / Cross)
      if (just(GAMEPAD_BUTTON.CONFIRM)) {
        const target = ensureValidFocus(root);
        if (target) {
          if (target instanceof HTMLInputElement && target.type === 'text') {
            if (openTextRef.current) {
              openTextRef.current(target);
            } else {
              target.focus();
            }
          } else {
            target.click();
          }
        }
      }

      // Back / Cancel (B / Circle)
      if (just(GAMEPAD_BUTTON.BACK)) {
        const backBtn = root.querySelector<HTMLElement>('[data-controller-back="true"]');
        if (backBtn && isElementVisible(backBtn) && !(backBtn as HTMLButtonElement).disabled) {
          backBtn.click();
        }
      }

      // Start / Options shortcut (Start Match / Resume / Play Again / Confirm)
      if (just(GAMEPAD_BUTTON.START)) {
        const startBtn =
          root.querySelector<HTMLElement>('[data-controller-start="true"]') ??
          root.querySelector<HTMLElement>('[data-start="true"]');
        if (startBtn && isElementVisible(startBtn) && !(startBtn as HTMLButtonElement).disabled) {
          startBtn.click();
        }
      }

      // Alt Action (X / Square)
      if (just(GAMEPAD_BUTTON.ALT)) {
        const altBtn = root.querySelector<HTMLElement>('[data-controller-alt="true"]');
        if (altBtn && isElementVisible(altBtn) && !(altBtn as HTMLButtonElement).disabled) {
          altBtn.click();
        }
      }

      // Primary Tabs (LB/RB or L1/R1)
      if (just(GAMEPAD_BUTTON.LB)) {
        cycleMarkedTabs(root, 'data-controller-tab', -1);
      } else if (just(GAMEPAD_BUTTON.RB)) {
        cycleMarkedTabs(root, 'data-controller-tab', 1);
      }

      // Secondary Sub-tabs (LT/RT or L2/R2)
      if (just(GAMEPAD_BUTTON.LT)) {
        cycleMarkedTabs(root, 'data-controller-subtab', -1);
      } else if (just(GAMEPAD_BUTTON.RT)) {
        cycleMarkedTabs(root, 'data-controller-subtab', 1);
      }

      prevButtonsRef.current = currButtons;
      rafId = requestAnimationFrame(tick);
    };

    const startLoopIfNeeded = () => {
      if (disposed || rafId !== 0) return;
      if (pollFirstActiveGamepad()) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const onGamepadConnected = () => {
      if (!disposed && rafId === 0) {
        rafId = requestAnimationFrame(tick);
      }
    };

    window.addEventListener('gamepadconnected', onGamepadConnected);
    window.addEventListener('focus', startLoopIfNeeded);
    startLoopIfNeeded();

    return () => {
      disposed = true;
      stopLoop();
      window.removeEventListener('gamepadconnected', onGamepadConnected);
      window.removeEventListener('focus', startLoopIfNeeded);
      window.removeEventListener('mousemove', onPointerOrKey);
      window.removeEventListener('keydown', onPointerOrKey);
      clearFocusMarker();
    };
  }, [active]);
}
