import React, { useState } from 'react';
import { type ControllerBrand, getControllerButtonLabels } from '../game/gamepad';

interface Props {
  label: string;
  initialValue: string;
  maxLength: number;
  uppercase?: boolean;
  brand: ControllerBrand;
  onConfirm: (nextValue: string) => void;
  onCancel: () => void;
}

const ROWS: string[][] = [
  ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'],
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', '_'],
  ['Z', 'X', 'C', 'V', 'B', 'N', 'M', '-', '!', '?'],
];

export const ControllerKeyboardModal: React.FC<Props> = ({
  label,
  initialValue,
  maxLength,
  uppercase = false,
  brand,
  onConfirm,
  onCancel,
}) => {
  const [value, setValue] = useState(initialValue);
  const [shift, setShift] = useState(true);
  const labels = getControllerButtonLabels(brand);

  const pushChar = (raw: string) => {
    const ch = uppercase ? raw.toUpperCase() : shift ? raw.toUpperCase() : raw.toLowerCase();
    setValue((prev) => (prev.length < maxLength ? prev + ch : prev));
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(5, 9, 18, 0.9)' }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="controller-kbd-title"
    >
      <div className="w-full max-w-xl rounded-2xl border border-slate-700 bg-slate-900 p-5 shadow-2xl text-slate-100 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 id="controller-kbd-title" className="font-display text-lg font-extrabold text-white">
              {label || 'Controller Text Input'}
            </h3>
            <p className="text-[11px] text-slate-400">
              {labels.confirm} Select Key · {labels.alt} Backspace · {labels.start} Done · {labels.back} Cancel
            </p>
          </div>
          <button
            type="button"
            data-controller-back="true"
            onClick={onCancel}
            className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1 text-xs font-bold text-slate-200 hover:bg-slate-700"
          >
            Cancel [{labels.back}]
          </button>
        </div>

        <div className="rounded-xl border border-slate-700 bg-slate-950 px-4 py-2.5 font-mono-num text-lg font-bold tracking-wider text-amber-300 min-h-[46px] flex items-center justify-between">
          <span>{value || <span className="text-slate-600">Empty...</span>}</span>
          <span className="text-xs text-slate-500">
            {value.length}/{maxLength}
          </span>
        </div>

        <div className="space-y-1.5">
          {ROWS.map((row, rIdx) => (
            <div key={rIdx} className="grid grid-cols-10 gap-1.5">
              {row.map((ch) => {
                const display = uppercase ? ch.toUpperCase() : shift ? ch.toUpperCase() : ch.toLowerCase();
                return (
                  <button
                    key={ch}
                    type="button"
                    onClick={() => pushChar(ch)}
                    className="rounded-lg border border-slate-700 bg-slate-800 py-2 font-mono-num text-sm font-bold text-white hover:border-amber-400 hover:bg-slate-700"
                  >
                    {display}
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-4 gap-2 pt-1">
          {!uppercase && (
            <button
              type="button"
              onClick={() => setShift((s) => !s)}
              className={`rounded-lg border px-3 py-2 text-xs font-bold ${
                shift
                  ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                  : 'border-slate-700 bg-slate-800 text-slate-300'
              }`}
            >
              Shift: {shift ? 'ABC' : 'abc'}
            </button>
          )}
          <button
            type="button"
            onClick={() => pushChar(' ')}
            className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-bold text-slate-200 hover:bg-slate-700"
          >
            Space
          </button>
          <button
            type="button"
            data-controller-alt="true"
            onClick={() => setValue((prev) => prev.slice(0, -1))}
            className="rounded-lg border border-rose-500/40 bg-rose-950/50 px-3 py-2 text-xs font-bold text-rose-200 hover:bg-rose-900/60"
          >
            Backspace [{labels.alt}]
          </button>
          <button
            type="button"
            data-controller-start="true"
            onClick={() => onConfirm(value)}
            className={`${uppercase ? 'col-span-2' : ''} rounded-lg bg-amber-500 px-3 py-2 text-xs font-extrabold text-slate-950 hover:bg-amber-400`}
          >
            Done [{labels.start}]
          </button>
        </div>
      </div>
    </div>
  );
};
