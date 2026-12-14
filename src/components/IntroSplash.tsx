import React, { useEffect, useState } from 'react';
import legendCrestImg from '../assets/images/legend_presents_crest_1797259165157.jpg';
import skyforgeBannerImg from '../assets/images/skyforge_intro_banner_1797259164600.jpg';

interface Props {
  onFinish: () => void;
  onUnlockAudio?: () => void;
}

export const IntroSplash: React.FC<Props> = ({ onFinish, onUnlockAudio }) => {
  const [stage, setStage] = useState<'brand' | 'keyart'>('brand');
  const [crestFailed, setCrestFailed] = useState(false);
  const [bannerFailed, setBannerFailed] = useState(false);
  const [exiting, setExiting] = useState(false);

  const finishWithFade = () => {
    if (exiting) return;
    setExiting(true);
    onUnlockAudio?.();
    window.setTimeout(onFinish, 280);
  };

  useEffect(() => {
    if (stage === 'brand') {
      const tStage = window.setTimeout(() => setStage('keyart'), 2400);
      return () => window.clearTimeout(tStage);
    }
    const tDone = window.setTimeout(() => finishWithFade(), 12000);
    return () => window.clearTimeout(tDone);
  }, [stage]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Enter' || e.code === 'Space' || e.code === 'Escape') {
        e.preventDefault();
        finishWithFade();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [exiting]);

  useEffect(() => {
    let prevConfirm = false;
    let raf = 0;
    const poll = () => {
      const pads = navigator.getGamepads?.() ?? [];
      for (const gp of pads) {
        if (!gp || !gp.connected) continue;
        const pressed = Boolean(gp.buttons[0]?.pressed || gp.buttons[9]?.pressed);
        if (pressed && !prevConfirm) {
          finishWithFade();
          return;
        }
        prevConfirm = pressed;
        break;
      }
      raf = requestAnimationFrame(poll);
    };
    raf = requestAnimationFrame(poll);
    return () => cancelAnimationFrame(raf);
  }, [exiting]);

  return (
    <div
      data-intro-splash="true"
      data-intro-stage={stage}
      onClick={onUnlockAudio}
      className={`fixed inset-0 z-50 flex flex-col justify-between overflow-hidden bg-[#060b18] transition-opacity duration-300 ${
        exiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Background Layer: Act 1 Obsidian-Gold Forge Halo -> Act 2 Illustrated Key Art */}
      <div
        className="absolute inset-0 transition-opacity duration-700"
        style={{
          opacity: stage === 'brand' ? 1 : 0,
          background:
            'radial-gradient(circle at 50% 44%, rgba(245, 158, 11, 0.16) 0%, rgba(16, 185, 129, 0.08) 28%, rgba(6, 11, 24, 1) 70%)',
        }}
      />

      <div
        className={`absolute inset-0 transition-opacity duration-700 ${
          stage === 'keyart' ? 'opacity-100' : 'opacity-0'
        }`}
      >
        {!bannerFailed ? (
          <img
            src={skyforgeBannerImg}
            alt="Skyforge Bed Wars floating castle fortress illustration"
            referrerPolicy="no-referrer"
            onError={() => setBannerFailed(true)}
            className="h-full w-full object-cover transition-transform duration-[4200ms] ease-out"
            style={{
              transform: stage === 'keyart' ? 'scale(1.06)' : 'scale(1.0)',
            }}
          />
        ) : (
          <div
            className="h-full w-full"
            style={{
              background:
                'radial-gradient(circle at 30% 35%, rgba(245, 158, 11, 0.35), transparent 55%), linear-gradient(160deg, #0b1e3f 0%, #172554 55%, #060b18 100%)',
            }}
          />
        )}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(6,11,24,0.48) 0%, rgba(6,11,24,0.18) 42%, rgba(6,11,24,0.88) 82%, rgba(6,11,24,0.98) 100%)',
          }}
        />
      </div>

      {/* Top Skip Bar */}
      <div className="relative z-10 flex items-center justify-between px-6 pt-5 md:px-12">
        <div className="flex items-center gap-2.5 text-xs font-semibold tracking-wider text-slate-300">
          <span className="text-amber-300 font-bold">LEGEND</span>
          <span aria-hidden="true">·</span>
          <span>Skyforge Bed Wars</span>
        </div>
        <button
          type="button"
          data-skip-intro="true"
          onClick={finishWithFade}
          className="rounded-lg border border-white/20 bg-slate-950/75 px-4 py-2 text-xs font-bold text-slate-100 transition-colors hover:border-amber-400 hover:bg-slate-900 whitespace-nowrap"
        >
          Skip Intro [Enter]
        </button>
      </div>

      {/* Center Stage: Act 1 Legend Emblem Presentation */}
      {stage === 'brand' && (
        <div className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 text-center">
          <div className="relative h-44 w-44 md:h-52 md:w-52 overflow-hidden rounded-full border-2 border-amber-400/60 bg-slate-950 shadow-[0_0_60px_rgba(245,158,11,0.28)]">
            {!crestFailed ? (
              <img
                src={legendCrestImg}
                alt="Legend studio winged anvil and diamond swords crest"
                referrerPolicy="no-referrer"
                onError={() => setCrestFailed(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <svg viewBox="0 0 120 120" className="h-full w-full p-5" fill="none" aria-hidden="true">
                <circle cx="60" cy="60" r="52" stroke="#f59e0b" strokeWidth="3" fill="#0f172a" />
                <path d="M34 46L60 28L86 46L76 82H44L34 46Z" fill="#fbbf24" stroke="#34d399" strokeWidth="2" />
              </svg>
            )}
          </div>
          <h1 className="mt-6 font-display text-4xl md:text-6xl font-extrabold tracking-[0.22em] text-amber-300">
            LEGEND
          </h1>
          <p className="mt-2 text-sm md:text-base font-medium tracking-[0.36em] text-slate-300">
            presents
          </p>
        </div>
      )}

      {/* Bottom Title Reveal: Act 2 Illustrated Key Art */}
      {stage === 'keyart' && (
        <div className="relative z-10 flex flex-1 flex-col justify-end px-6 pb-10 md:px-14 md:pb-14">
          <div className="max-w-3xl">
            <p className="text-xs md:text-sm font-bold tracking-[0.26em] text-amber-300">
              LEGEND PRESENTS
            </p>
            <h1
              className="mt-2 font-display text-4xl md:text-6xl font-extrabold tracking-tight text-white"
              style={{ textWrap: 'balance' }}
            >
              Skyforge Bed Wars
            </h1>
            <p className="mt-3 max-w-xl text-sm md:text-base text-slate-200 leading-relaxed">
              Spawn in the Skyforge Hub, choose your mode and arena biome, forge bridges across floating islands, and defend your bed.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                data-enter-lobby="true"
                onClick={finishWithFade}
                className="rounded-xl bg-amber-400 px-7 py-3.5 font-display text-base font-extrabold text-slate-950 shadow-lg transition-transform hover:bg-amber-300 active:scale-[0.99] whitespace-nowrap"
              >
                Enter Skyforge Lobby
              </button>
              <button
                type="button"
                onClick={() => setStage('brand')}
                className="rounded-xl border border-white/20 bg-slate-950/75 px-4 py-3.5 text-xs font-bold text-slate-200 transition-colors hover:border-amber-300 hover:bg-slate-900 whitespace-nowrap"
              >
                Replay Crest
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Progress Track Footer */}
      <div className="relative z-10 px-6 pb-5 md:px-14">
        <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1.5">
          <span>{stage === 'brand' ? 'Legend Studio Crest' : 'Illustrated World Key Art'}</span>
          <span>Click anywhere or press Enter to spawn in lobby</span>
        </div>
        <div className="h-1 w-full overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full bg-amber-400 transition-all duration-700"
            style={{ width: stage === 'brand' ? '42%' : '100%' }}
          />
        </div>
      </div>
    </div>
  );
};
