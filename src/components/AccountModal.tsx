import React, { useEffect, useState } from 'react';
import type { AuthUserSummary, FormattedAuthError } from '../game/account';
import type { AvatarConfig } from '../game/avatar';
import { AvatarMiniBadge } from './AvatarModal';

interface Props {
  user: AuthUserSummary | null;
  authReady: boolean;
  authBusy: boolean;
  authError: FormattedAuthError | null;
  cloudSynced: boolean;
  playerName: string;
  avatar: AvatarConfig;
  coins: number;
  gems: number;
  wins: number;
  onChangePlayerName: (name: string) => void;
  onGoogleSignIn: () => void;
  onSignOut: () => void;
  onClearError: () => void;
  onClose: () => void;
}

export const GoogleGlyph: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill="#EA4335"
      d="M12 5c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 1.19 14.97 0 12 0 7.31 0 3.25 2.69 1.28 6.61l3.68 2.86C5.83 6.87 8.66 5 12 5Z"
    />
    <path
      fill="#4285F4"
      d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58l3.7 2.87c2.16-2 3.72-4.94 3.72-8.69Z"
    />
    <path
      fill="#FBBC05"
      d="M4.96 14.53A7.19 7.19 0 0 1 4.58 12c0-.88.15-1.73.38-2.53L1.28 6.61A11.98 11.98 0 0 0 0 12c0 1.94.46 3.77 1.28 5.39l3.68-2.86Z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.7-2.87c-1.08.72-2.45 1.16-4.23 1.16-3.34 0-6.17-2.25-7.18-5.28l-3.68 2.86C3.25 21.31 7.31 24 12 24Z"
    />
  </svg>
);

export const AccountModal: React.FC<Props> = ({
  user,
  authReady,
  authBusy,
  authError,
  cloudSynced,
  playerName,
  avatar,
  coins,
  gems,
  wins,
  onChangePlayerName,
  onGoogleSignIn,
  onSignOut,
  onClearError,
  onClose,
}) => {
  const [nameDraft, setNameDraft] = useState(playerName);
  const [copiedHost, setCopiedHost] = useState(false);
  const [photoFailed, setPhotoFailed] = useState(false);

  useEffect(() => {
    setNameDraft(playerName);
  }, [playerName]);

  useEffect(() => {
    setPhotoFailed(false);
  }, [user?.photoURL]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const commitName = () => {
    const trimmed = nameDraft.trim().slice(0, 16) || 'SkyPlayer';
    setNameDraft(trimmed);
    if (trimmed !== playerName) {
      onChangePlayerName(trimmed);
    }
  };

  const handleCopyDomain = () => {
    const domain = authError?.domainToAuthorize || window.location.hostname;
    if (!domain) return;
    navigator.clipboard?.writeText(domain).catch(() => {});
    setCopiedHost(true);
    window.setTimeout(() => setCopiedHost(false), 1800);
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/88 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="account-modal-title"
      data-account-modal="true"
    >
      <div className="w-full max-w-md overflow-hidden rounded-2xl border-2 border-amber-400/50 bg-slate-900 text-slate-100 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 bg-slate-950/70 px-5 py-4">
          <div className="flex items-center gap-3">
            {user?.photoURL && !photoFailed ? (
              <img
                src={user.photoURL}
                alt={user.displayName}
                referrerPolicy="no-referrer"
                onError={() => setPhotoFailed(true)}
                className="h-9 w-9 rounded-xl border border-emerald-400/70 object-cover"
              />
            ) : (
              <AvatarMiniBadge avatar={avatar} size={36} />
            )}
            <div>
              <h2 id="account-modal-title" className="font-display text-lg text-white">
                {user ? 'Google Account' : 'Sign In to Bed Brawl'}
              </h2>
              <p className="text-[11px] text-slate-400">
                {user
                  ? cloudSynced
                    ? 'Synced to Firebase & Device'
                    : 'Signed in · Saved to Account Cache'
                  : 'Save Coins, Gems, Cosmetics & Rank across devices'}
              </p>
            </div>
          </div>

          <button
            type="button"
            data-controller-back="true"
            onClick={onClose}
            className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs text-slate-200 hover:bg-slate-700"
          >
            Close
          </button>
        </div>

        <div className="space-y-4 p-5">
          {authError && (
            <div
              role="alert"
              data-auth-error="true"
              className="space-y-2 rounded-xl border border-rose-500/60 bg-rose-950/60 p-3 text-xs text-rose-100"
            >
              <div className="flex items-start justify-between gap-2">
                <span>{authError.message}</span>
                <button
                  type="button"
                  onClick={onClearError}
                  className="shrink-0 rounded px-1.5 py-0.5 text-[11px] text-rose-300 hover:bg-rose-900/60 hover:text-white"
                >
                  Dismiss
                </button>
              </div>
              {authError.needsDomainAuth && authError.domainToAuthorize && (
                <div className="flex items-center justify-between gap-2 rounded-lg border border-rose-400/40 bg-slate-950/80 px-2.5 py-1.5">
                  <code className="truncate font-mono-num text-[11px] text-amber-300">
                    {authError.domainToAuthorize}
                  </code>
                  <button
                    type="button"
                    onClick={handleCopyDomain}
                    className="shrink-0 rounded bg-amber-400 px-2 py-0.5 text-[10px] text-slate-950 hover:bg-amber-300"
                  >
                    {copiedHost ? 'Copied' : 'Copy Domain'}
                  </button>
                </div>
              )}
            </div>
          )}

          {user ? (
            <div className="rounded-xl border border-emerald-500/40 bg-slate-950/75 p-4">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-sm text-white">{user.displayName}</span>
                    <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] text-emerald-300">
                      Google
                    </span>
                  </div>
                  {user.email && (
                    <div className="mt-0.5 truncate text-xs text-slate-400">{user.email}</div>
                  )}
                </div>

                <button
                  type="button"
                  data-google-signout="true"
                  disabled={authBusy}
                  onClick={onSignOut}
                  className="shrink-0 rounded-lg border border-rose-500/60 bg-rose-950/70 px-3 py-1.5 text-xs text-rose-200 hover:bg-rose-900/80 disabled:opacity-50"
                >
                  {authBusy ? 'Signing out...' : 'Sign Out'}
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-4 text-center">
              <p className="mb-3 text-xs text-slate-300">
                Sign in with Google to use your Google name in the Castle Lobby and protect your
                Coins, Gems, Cosmetics, and Wins.
              </p>
              <button
                type="button"
                data-google-signin="true"
                disabled={!authReady || authBusy}
                onClick={onGoogleSignIn}
                className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 shadow-lg transition-transform hover:bg-slate-100 active:scale-[0.99] disabled:opacity-60"
              >
                <GoogleGlyph size={18} />
                <span>
                  {!authReady
                    ? 'Connecting Firebase...'
                    : authBusy
                      ? 'Waiting for Google...'
                      : 'Continue with Google'}
                </span>
              </button>
              <button
                type="button"
                data-continue-guest="true"
                onClick={onClose}
                className="mt-2.5 w-full rounded-xl border border-slate-700 bg-slate-900 px-4 py-2 text-xs font-bold text-slate-300 hover:border-slate-500 hover:text-white"
              >
                Continue as Guest
              </button>
            </div>
          )}

          {/* Profile Stats & Bed Brawl Name */}
          <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-950/70 p-4">
            <div>
              <label
                htmlFor="account-player-name"
                className="mb-1 block text-xs text-slate-300"
              >
                In-Game Name
              </label>
              <div className="flex gap-2">
                <input
                  id="account-player-name"
                  type="text"
                  maxLength={16}
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  onBlur={commitName}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      commitName();
                    }
                  }}
                  placeholder="SkyPlayer"
                  className="flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white outline-none focus:border-amber-400"
                />
                <button
                  type="button"
                  onClick={commitName}
                  className="rounded-lg border border-amber-400/60 bg-amber-500/15 px-3 py-2 text-xs text-amber-200 hover:bg-amber-500/25"
                >
                  Save
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-1 text-center">
              <div className="rounded-lg border border-slate-800 bg-slate-900/90 px-2 py-2">
                <div className="font-mono-num text-sm text-yellow-300">{coins}</div>
                <div className="text-[10px] text-slate-400">Coins</div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-900/90 px-2 py-2">
                <div className="font-mono-num text-sm text-cyan-300">{gems}</div>
                <div className="text-[10px] text-slate-400">Gems</div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-900/90 px-2 py-2">
                <div className="font-mono-num text-sm text-emerald-300">{wins}</div>
                <div className="text-[10px] text-slate-400">Wins</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
