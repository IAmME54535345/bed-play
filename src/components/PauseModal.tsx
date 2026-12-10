import React from 'react';

interface Props {
  isOnline?: boolean;
  onResume: () => void;
  onRestart: () => void;
  onTitle: () => void;
}

export const PauseModal: React.FC<Props> = ({
  isOnline = false,
  onResume,
  onRestart,
  onTitle,
}) => {
  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(6, 10, 20, 0.8)' }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-modal-title"
    >
      <div className="w-full max-w-sm rounded-xl border border-slate-700 bg-slate-900 p-6 text-center shadow-2xl">
        <h2 id="pause-modal-title" className="font-display text-2xl font-bold text-white">
          {isOnline ? 'Match Menu' : 'Match Paused'}
        </h2>
        <p className="mt-1 text-xs text-slate-400">
          {isOnline
            ? 'Online multiplayer match continues live on the server.'
            : 'Skyforge arena simulation is paused.'}
        </p>

        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="w-full rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-400"
          >
            Resume Match
          </button>
          {!isOnline && (
            <button
              type="button"
              onClick={onRestart}
              className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-700"
            >
              Restart Match
            </button>
          )}
          <button
            type="button"
            onClick={onTitle}
            className="w-full rounded-lg border border-slate-800 bg-slate-950 px-4 py-2.5 text-sm font-medium text-slate-300 hover:bg-slate-800"
          >
            {isOnline ? 'Leave Online Match' : 'Change Kit / Title'}
          </button>
        </div>
      </div>
    </div>
  );
};
