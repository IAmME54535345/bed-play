import React, { useEffect, useRef, useState } from 'react';
import {
  AVATAR_ACCESSORIES,
  AVATAR_CAPES,
  AVATAR_EYE_COLORS,
  AVATAR_HAIR_COLORS,
  AVATAR_HAIRSTYLES,
  AVATAR_OUTFIT_COLORS,
  AVATAR_OUTFITS,
  AVATAR_PANTS_COLORS,
  AVATAR_SKIN_TONES,
  type AvatarConfig,
  type CosmeticItemDef,
  DEFAULT_AVATAR,
  getCapeHex,
  getCosmeticDef,
  isCosmeticOwned,
  type MinecraftSkinData,
  type MinecraftSkinModel,
  randomizeAvatarConfig,
  sanitizeAvatarWithOwnership,
} from '../game/avatar';
import {
  importMinecraftSkinFile,
  renderMinecraftSkinBodyPreview,
  renderMinecraftSkinHeadCanvas,
} from '../game/mcSkin';

interface Props {
  initialAvatar: AvatarConfig;
  coins: number;
  gems: number;
  unlockedCosmetics: string[];
  onUnlockWithCoins: (cosmeticId: string) => { ok: boolean; reason?: string };
  onUnlockWithGems: (cosmeticId: string) => { ok: boolean; reason?: string };
  onClose: () => void;
  onSave: (avatar: AvatarConfig) => void;
}

type PreviewAngle = 'front' | 'side' | 'back';

const MinecraftSkinHeadBadge: React.FC<{ dataUrl: string; size: number }> = ({
  dataUrl,
  size,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    let cancelled = false;
    const img = new Image();
    img.onload = () => {
      if (cancelled || !canvasRef.current) return;
      renderMinecraftSkinHeadCanvas(canvasRef.current, img);
    };
    img.src = dataUrl;
    return () => {
      cancelled = true;
    };
  }, [dataUrl]);

  return (
    <canvas
      ref={canvasRef}
      width={16}
      height={16}
      aria-hidden="true"
      className="rounded-sm border border-slate-700 bg-slate-900 shrink-0"
      style={{ width: size, height: size, imageRendering: 'pixelated' }}
    />
  );
};

export const AvatarMiniBadge: React.FC<{ avatar: AvatarConfig; size?: number }> = ({
  avatar,
  size = 28,
}) =>
  avatar.minecraftSkin?.dataUrl ? (
    <MinecraftSkinHeadBadge dataUrl={avatar.minecraftSkin.dataUrl} size={size} />
  ) : (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
    <rect x="4" y="6" width="16" height="15" rx="1.5" fill={avatar.skinTone} stroke="#0f172a" strokeWidth="1.2" />
    {avatar.hairStyle !== 'none' && (
      <>
        <rect x="4" y="5" width="16" height="5" fill={avatar.hairColor} />
        {avatar.hairStyle === 'spiky' && (
          <>
            <rect x="6" y="3" width="3" height="2" fill={avatar.hairColor} />
            <rect x="11" y="2" width="3" height="3" fill={avatar.hairColor} />
            <rect x="15" y="3" width="3" height="2" fill={avatar.hairColor} />
          </>
        )}
        {avatar.hairStyle === 'swept' && <rect x="4" y="9" width="6" height="3" fill={avatar.hairColor} />}
        {avatar.hairStyle === 'long' && (
          <>
            <rect x="3" y="9" width="2.5" height="9" fill={avatar.hairColor} />
            <rect x="18.5" y="9" width="2.5" height="9" fill={avatar.hairColor} />
          </>
        )}
      </>
    )}
    {avatar.accessory === 'headband' && <rect x="4" y="8" width="16" height="2.4" fill="#ef4444" />}
    {avatar.accessory === 'crown' && (
      <path d="M5 5V1.5L8.5 3.5L12 1L15.5 3.5L19 1.5V5Z" fill="#facc15" stroke="#854d0e" strokeWidth="0.7" />
    )}
    {avatar.accessory === 'horns' && (
      <>
        <rect x="3" y="2" width="2.5" height="4.5" fill="#991b1b" />
        <rect x="18.5" y="2" width="2.5" height="4.5" fill="#991b1b" />
      </>
    )}
    {avatar.accessory === 'halo' && (
      <ellipse cx="12" cy="2.2" rx="6" ry="1.3" fill="none" stroke="#fde047" strokeWidth="1.3" />
    )}
    <rect x="6.5" y="12.5" width="3" height="2.5" fill={avatar.eyeColor} />
    <rect x="14.5" y="12.5" width="3" height="2.5" fill={avatar.eyeColor} />
    <rect x="9.5" y="17.2" width="5" height="1.4" fill="#9a5c3c" opacity="0.65" />
  </svg>
  );

const AvatarPreviewSvg: React.FC<{ avatar: AvatarConfig; angle: PreviewAngle }> = ({
  avatar,
  angle,
}) => {
  const capeHex = getCapeHex(avatar.cape, avatar.primaryColor);

  return (
    <svg
      width="180"
      height="240"
      viewBox="0 0 120 160"
      shapeRendering="crispEdges"
      aria-label={`Blocky avatar ${angle} preview`}
    >
      {/* Ground Shadow */}
      <ellipse cx="60" cy="148" rx="30" ry="6" fill="rgba(2, 6, 23, 0.55)" />

      {/* Back Cape (when angled back or side) */}
      {capeHex && angle === 'front' && (
        <rect x="38" y="54" width="44" height="58" rx="2" fill={capeHex} opacity="0.4" />
      )}

      {angle === 'front' && (
        <>
          {/* Legs */}
          <rect x="44" y="102" width="15" height="42" fill={avatar.pantsColor} stroke="#0f172a" strokeWidth="1.5" />
          <rect x="61" y="102" width="15" height="42" fill={avatar.pantsColor} stroke="#0f172a" strokeWidth="1.5" />
          <rect x="44" y="136" width="15" height="8" fill="#0f172a" opacity="0.45" />
          <rect x="61" y="136" width="15" height="8" fill="#0f172a" opacity="0.45" />

          {/* Arms */}
          <rect x="26" y="56" width="15" height="25" fill={avatar.primaryColor} stroke="#0f172a" strokeWidth="1.5" />
          <rect x="26" y="81" width="15" height="20" fill={avatar.skinTone} stroke="#0f172a" strokeWidth="1.5" />
          <rect x="79" y="56" width="15" height="25" fill={avatar.primaryColor} stroke="#0f172a" strokeWidth="1.5" />
          <rect x="79" y="81" width="15" height="20" fill={avatar.skinTone} stroke="#0f172a" strokeWidth="1.5" />

          {/* Torso */}
          <rect x="41" y="56" width="38" height="46" fill={avatar.primaryColor} stroke="#0f172a" strokeWidth="1.5" />
          {avatar.outfit === 'tunic' && (
            <>
              <rect x="52" y="56" width="16" height="8" fill={avatar.skinTone} />
              <rect x="41" y="92" width="38" height="6" fill="#0f172a" opacity="0.55" />
              <rect x="56" y="92" width="8" height="6" fill="#facc15" />
            </>
          )}
          {avatar.outfit === 'hoodie' && (
            <>
              <rect x="52" y="57" width="3" height="14" fill="#f8fafc" />
              <rect x="65" y="57" width="3" height="14" fill="#f8fafc" />
              <rect x="47" y="80" width="26" height="14" fill="#0f172a" opacity="0.28" />
            </>
          )}
          {avatar.outfit === 'knight' && (
            <>
              <rect x="41" y="56" width="38" height="10" fill="#cbd5e1" opacity="0.7" />
              <rect x="55" y="68" width="10" height="14" fill="#facc15" />
              <rect x="41" y="93" width="38" height="5" fill="#475569" />
            </>
          )}
          {avatar.outfit === 'cyber' && (
            <>
              <rect x="41" y="56" width="38" height="46" fill="#0f172a" opacity="0.4" />
              <rect x="53" y="67" width="14" height="14" fill="#38bdf8" stroke="#e0f2fe" strokeWidth="1.2" />
              <rect x="43" y="90" width="34" height="4" fill="#38bdf8" />
            </>
          )}

          {/* Head */}
          <rect x="41" y="18" width="38" height="38" fill={avatar.skinTone} stroke="#0f172a" strokeWidth="1.5" />
          {/* Eyes & Mouth */}
          <rect x="47" y="34" width="6" height="6" fill="#ffffff" />
          <rect x="49" y="34" width="4" height="6" fill={avatar.eyeColor} />
          <rect x="67" y="34" width="6" height="6" fill="#ffffff" />
          <rect x="67" y="34" width="4" height="6" fill={avatar.eyeColor} />
          <rect x="54" y="46" width="12" height="3" fill="#8b5a3c" opacity="0.6" />

          {/* Hair */}
          {avatar.hairStyle !== 'none' && (
            <>
              <rect x="41" y="17" width="38" height="10" fill={avatar.hairColor} />
              {avatar.hairStyle === 'spiky' && (
                <>
                  <rect x="44" y="10" width="7" height="7" fill={avatar.hairColor} />
                  <rect x="56" y="8" width="8" height="9" fill={avatar.hairColor} />
                  <rect x="68" y="11" width="7" height="6" fill={avatar.hairColor} />
                </>
              )}
              {avatar.hairStyle === 'swept' && (
                <>
                  <rect x="41" y="25" width="17" height="6" fill={avatar.hairColor} />
                  <rect x="41" y="27" width="6" height="10" fill={avatar.hairColor} />
                </>
              )}
              {avatar.hairStyle === 'long' && (
                <>
                  <rect x="37" y="22" width="6" height="28" fill={avatar.hairColor} />
                  <rect x="77" y="22" width="6" height="28" fill={avatar.hairColor} />
                </>
              )}
            </>
          )}
        </>
      )}

      {angle === 'back' && (
        <>
          {/* Legs */}
          <rect x="44" y="102" width="15" height="42" fill={avatar.pantsColor} stroke="#0f172a" strokeWidth="1.5" />
          <rect x="61" y="102" width="15" height="42" fill={avatar.pantsColor} stroke="#0f172a" strokeWidth="1.5" />
          {/* Arms */}
          <rect x="26" y="56" width="15" height="25" fill={avatar.primaryColor} stroke="#0f172a" strokeWidth="1.5" />
          <rect x="26" y="81" width="15" height="20" fill={avatar.skinTone} stroke="#0f172a" strokeWidth="1.5" />
          <rect x="79" y="56" width="15" height="25" fill={avatar.primaryColor} stroke="#0f172a" strokeWidth="1.5" />
          <rect x="79" y="81" width="15" height="20" fill={avatar.skinTone} stroke="#0f172a" strokeWidth="1.5" />
          {/* Torso */}
          <rect x="41" y="56" width="38" height="46" fill={avatar.primaryColor} stroke="#0f172a" strokeWidth="1.5" />
          {/* Cape (Back view star feature!) */}
          {capeHex && (
            <>
              <rect x="42" y="58" width="36" height="66" fill={capeHex} stroke="#0f172a" strokeWidth="1.5" />
              <rect x="54" y="70" width="12" height="28" fill="#ffffff" opacity="0.2" />
            </>
          )}
          {/* Head Back */}
          <rect x="41" y="18" width="38" height="38" fill={avatar.skinTone} stroke="#0f172a" strokeWidth="1.5" />
          {avatar.hairStyle !== 'none' && (
            <>
              <rect x="41" y="17" width="38" height="30" fill={avatar.hairColor} />
              {avatar.hairStyle === 'spiky' && (
                <>
                  <rect x="44" y="10" width="7" height="7" fill={avatar.hairColor} />
                  <rect x="56" y="8" width="8" height="9" fill={avatar.hairColor} />
                  <rect x="68" y="11" width="7" height="6" fill={avatar.hairColor} />
                </>
              )}
              {avatar.hairStyle === 'long' && (
                <rect x="38" y="45" width="44" height="18" fill={avatar.hairColor} />
              )}
            </>
          )}
        </>
      )}

      {angle === 'side' && (
        <>
          {/* Cape */}
          {capeHex && (
            <path d="M46 58L28 120L40 122L54 64Z" fill={capeHex} stroke="#0f172a" strokeWidth="1.5" />
          )}
          {/* Leg */}
          <rect x="51" y="102" width="18" height="42" fill={avatar.pantsColor} stroke="#0f172a" strokeWidth="1.5" />
          {/* Torso + Arm */}
          <rect x="48" y="56" width="24" height="46" fill={avatar.primaryColor} stroke="#0f172a" strokeWidth="1.5" />
          <rect x="52" y="58" width="16" height="24" fill={avatar.primaryColor} stroke="#0f172a" strokeWidth="1.5" />
          <rect x="52" y="82" width="16" height="20" fill={avatar.skinTone} stroke="#0f172a" strokeWidth="1.5" />
          {/* Head */}
          <rect x="43" y="18" width="36" height="38" fill={avatar.skinTone} stroke="#0f172a" strokeWidth="1.5" />
          <rect x="70" y="34" width="6" height="6" fill="#ffffff" />
          <rect x="72" y="34" width="4" height="6" fill={avatar.eyeColor} />
          {avatar.hairStyle !== 'none' && (
            <>
              <rect x="43" y="17" width="36" height="10" fill={avatar.hairColor} />
              <rect x="43" y="25" width="14" height="22" fill={avatar.hairColor} />
              {avatar.hairStyle === 'spiky' && (
                <>
                  <rect x="48" y="10" width="8" height="7" fill={avatar.hairColor} />
                  <rect x="61" y="9" width="9" height="8" fill={avatar.hairColor} />
                </>
              )}
              {avatar.hairStyle === 'long' && (
                <rect x="40" y="24" width="14" height="36" fill={avatar.hairColor} />
              )}
            </>
          )}
        </>
      )}

      {/* Accessories overlay */}
      {avatar.accessory === 'headband' && (
        <rect
          x={angle === 'side' ? 43 : 41}
          y="25"
          width={angle === 'side' ? 36 : 38}
          height="5"
          fill="#ef4444"
          stroke="#7f1d1d"
          strokeWidth="0.8"
        />
      )}
      {avatar.accessory === 'crown' && (
        <path
          d={
            angle === 'side'
              ? 'M45 18V8L54 13L62 7L70 13L77 8V18Z'
              : 'M43 18V7L52 13L60 6L68 13L77 7V18Z'
          }
          fill="#facc15"
          stroke="#854d0e"
          strokeWidth="1.5"
        />
      )}
      {avatar.accessory === 'horns' && (
        <>
          <path d="M41 24L33 10L44 17Z" fill="#991b1b" stroke="#0f172a" strokeWidth="1.2" />
          {angle !== 'side' && (
            <path d="M79 24L87 10L76 17Z" fill="#991b1b" stroke="#0f172a" strokeWidth="1.2" />
          )}
        </>
      )}
      {avatar.accessory === 'halo' && (
        <ellipse
          cx="60"
          cy="10"
          rx="18"
          ry="3.5"
          fill="none"
          stroke="#fde047"
          strokeWidth="2.8"
        />
      )}
    </svg>
  );
};

const MinecraftSkinBodyCanvas: React.FC<{
  skin: MinecraftSkinData;
  angle: PreviewAngle;
  capeHex: string | null;
}> = ({ skin, angle, capeHex }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    let cancelled = false;
    const img = new Image();
    img.onload = () => {
      if (cancelled || !canvasRef.current) return;
      renderMinecraftSkinBodyPreview(canvasRef.current, img, skin.model, angle, capeHex);
    };
    img.src = skin.dataUrl;
    return () => {
      cancelled = true;
    };
  }, [skin.dataUrl, skin.model, angle, capeHex]);

  return (
    <canvas
      ref={canvasRef}
      width={128}
      height={160}
      aria-label={`Imported Minecraft skin ${angle} preview`}
      style={{ width: 180, height: 240, imageRendering: 'pixelated' }}
    />
  );
};

export const AvatarModal: React.FC<Props> = ({
  initialAvatar,
  coins,
  gems,
  unlockedCosmetics,
  onUnlockWithCoins,
  onUnlockWithGems,
  onClose,
  onSave,
}) => {
  const [draft, setDraft] = useState<AvatarConfig>(() => ({ ...initialAvatar }));
  const [angle, setAngle] = useState<PreviewAngle>('front');
  const [skinError, setSkinError] = useState<string | null>(null);
  const [shopFeedback, setShopFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleSkinFile = async (file: File | undefined | null) => {
    if (!file) return;
    setSkinError(null);
    try {
      const skin = await importMinecraftSkinFile(file);
      setDraft((d) => ({ ...d, minecraftSkin: skin }));
    } catch (err) {
      setSkinError(err instanceof Error ? err.message : 'Failed to import Minecraft skin.');
    }
  };

  const importedSkin = draft.minecraftSkin ?? null;
  const capeHex = getCapeHex(draft.cape, draft.primaryColor);

  const lockedPreviewItems: CosmeticItemDef[] = (
    [
      { slot: 'hairStyle' as const, itemId: draft.hairStyle },
      { slot: 'accessory' as const, itemId: draft.accessory },
      { slot: 'outfit' as const, itemId: draft.outfit },
      { slot: 'cape' as const, itemId: draft.cape },
    ]
  )
    .filter(({ slot, itemId }) => !isCosmeticOwned(slot, itemId, unlockedCosmetics))
    .map(({ slot, itemId }) => getCosmeticDef(slot, itemId))
    .filter((d): d is CosmeticItemDef => Boolean(d));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(6, 10, 20, 0.84)' }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="avatar-modal-title"
      data-cosmetics-modal="true"
    >
      <div className="w-full max-w-4xl rounded-xl border border-slate-700 bg-slate-900 p-6 shadow-2xl text-slate-100 max-h-[92vh] overflow-y-auto">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
          <div>
            <h2 id="avatar-modal-title" className="font-display text-2xl font-bold text-white">
              Cosmetics Shop &amp; Wardrobe
            </h2>
            <p className="text-sm text-slate-400">
              Spend Coins &amp; Gems to unlock hairstyles, headgear, outfits &amp; capes, or import a Minecraft skin (.png).
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span
              data-cosmetics-coins="true"
              className="rounded-lg border border-yellow-500/40 bg-slate-950 px-3 py-1.5 font-mono-num text-xs font-extrabold text-yellow-300"
            >
              {coins}c
            </span>
            <span
              data-cosmetics-gems="true"
              className="rounded-lg border border-cyan-500/40 bg-slate-950 px-3 py-1.5 font-mono-num text-xs font-extrabold text-cyan-300"
            >
              {gems}g
            </span>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-sm font-medium text-slate-200 hover:bg-slate-700"
            >
              Cancel
            </button>
          </div>
        </div>

        <div className="mt-5 grid gap-6 md:grid-cols-[240px_1fr]">
          {/* Left Column: Live Turntable Preview */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragActive(false);
              void handleSkinFile(e.dataTransfer.files?.[0]);
            }}
            className={`flex flex-col items-center justify-between rounded-xl border p-4 transition-colors ${
              dragActive
                ? 'border-emerald-400 bg-emerald-950/25'
                : 'border-slate-800 bg-slate-950/90'
            }`}
          >
            <div className="flex w-full items-center justify-center gap-1.5">
              {(['front', 'side', 'back'] as PreviewAngle[]).map((a) => (
                <button
                  key={a}
                  type="button"
                  data-controller-subtab="true"
                  data-controller-active={angle === a ? 'true' : 'false'}
                  onClick={() => setAngle(a)}
                  className={`rounded-md px-2.5 py-1 text-xs font-semibold capitalize transition-colors ${
                    angle === a
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {a}
                </button>
              ))}
            </div>

            <div className="my-3 flex items-center justify-center">
              {importedSkin ? (
                <MinecraftSkinBodyCanvas skin={importedSkin} angle={angle} capeHex={capeHex} />
              ) : (
                <AvatarPreviewSvg avatar={draft} angle={angle} />
              )}
            </div>

            <div className="flex w-full gap-2">
              <button
                type="button"
                onClick={() => {
                  setSkinError(null);
                  setShopFeedback(null);
                  setDraft(randomizeAvatarConfig(unlockedCosmetics));
                }}
                className="flex-1 rounded-lg border border-sky-500/40 bg-sky-500/15 py-2 text-xs font-bold text-sky-300 hover:bg-sky-500/25"
              >
                Randomize
              </button>
              <button
                type="button"
                onClick={() => {
                  setSkinError(null);
                  setDraft({ ...DEFAULT_AVATAR, minecraftSkin: null });
                }}
                className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-700"
              >
                Reset
              </button>
            </div>
          </div>

          {/* Right Column: Style Controls */}
          <div className="space-y-4">
            {/* Import Minecraft Skin (.png) */}
            <div className="rounded-xl border border-emerald-500/35 bg-slate-950/85 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="block text-xs font-bold uppercase tracking-wider text-emerald-300">
                    Import Minecraft Skin (.png)
                  </span>
                  <span className="text-[11px] text-slate-400">
                    {importedSkin
                      ? `Loaded: ${importedSkin.name} (${importedSkin.model === 'slim' ? 'Slim 3px' : 'Classic 4px'} arms)`
                      : 'Upload or drag & drop a standard 64x64 or 64x32 Minecraft skin PNG'}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,.png"
                    aria-label="Import Minecraft Skin PNG"
                    data-skin-file-input="true"
                    className="hidden"
                    onChange={(e) => {
                      const input = e.currentTarget;
                      const f = input.files?.[0];
                      void handleSkinFile(f).finally(() => {
                        input.value = '';
                      });
                    }}
                  />
                  <button
                    type="button"
                    data-import-skin="true"
                    onClick={() => fileInputRef.current?.click()}
                    className="rounded-lg border border-emerald-400/60 bg-emerald-500/15 px-3 py-1.5 text-xs font-bold text-emerald-300 hover:bg-emerald-500/25 whitespace-nowrap"
                  >
                    {importedSkin ? 'Replace Skin PNG' : 'Import Skin PNG'}
                  </button>
                  {importedSkin && (
                    <button
                      type="button"
                      data-clear-skin="true"
                      onClick={() => {
                        setSkinError(null);
                        setDraft((d) => ({ ...d, minecraftSkin: null }));
                      }}
                      className="rounded-lg border border-rose-500/40 bg-rose-950/40 px-2.5 py-1.5 text-xs font-semibold text-rose-200 hover:bg-rose-950/70 whitespace-nowrap"
                    >
                      Remove Skin
                    </button>
                  )}
                </div>
              </div>

              {importedSkin && (
                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-2.5">
                  <span className="text-[11px] text-slate-300">
                    Arm Model:
                  </span>
                  <div className="flex items-center gap-1.5">
                    {(['classic', 'slim'] as MinecraftSkinModel[]).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() =>
                          setDraft((d) =>
                            d.minecraftSkin
                              ? { ...d, minecraftSkin: { ...d.minecraftSkin, model: m } }
                              : d,
                          )
                        }
                        className={`rounded-md border px-2.5 py-1 text-[11px] font-bold transition-colors ${
                          importedSkin.model === m
                            ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                            : 'border-slate-700 bg-slate-900 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {m === 'classic' ? 'Classic (Steve 4px)' : 'Slim (Alex 3px)'}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {skinError && (
                <div
                  role="alert"
                  className="mt-2.5 rounded-lg border border-rose-500/40 bg-rose-950/60 px-3 py-1.5 text-xs text-rose-200"
                >
                  {skinError}
                </div>
              )}
            </div>

            {importedSkin && (
              <div className="rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2 text-[11px] text-slate-400">
                Imported Minecraft skin overrides procedural colors &amp; outfit. Remove skin above to edit custom parts, or choose a Back Cape below.
              </div>
            )}

            <div className={importedSkin ? 'space-y-4 opacity-45 pointer-events-none select-none' : 'space-y-4'}>
            {/* Skin Tone & Eye Color */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <span className="block text-xs font-semibold text-slate-300 mb-2">Skin Tone</span>
                <div className="flex flex-wrap gap-2">
                  {AVATAR_SKIN_TONES.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      title={s.label}
                      aria-label={`Skin tone ${s.label}`}
                      onClick={() => setDraft((d) => ({ ...d, skinTone: s.hex }))}
                      className={`h-7 w-7 rounded-md border-2 transition-transform ${
                        draft.skinTone === s.hex ? 'border-white scale-110' : 'border-slate-700'
                      }`}
                      style={{ backgroundColor: s.hex }}
                    />
                  ))}
                </div>
              </div>

              <div>
                <span className="block text-xs font-semibold text-slate-300 mb-2">Eye Color</span>
                <div className="flex flex-wrap gap-2">
                  {AVATAR_EYE_COLORS.map((e) => (
                    <button
                      key={e.id}
                      type="button"
                      title={e.label}
                      aria-label={`Eye color ${e.label}`}
                      onClick={() => setDraft((d) => ({ ...d, eyeColor: e.hex }))}
                      className={`h-7 w-7 rounded-md border-2 transition-transform ${
                        draft.eyeColor === e.hex ? 'border-white scale-110' : 'border-slate-700'
                      }`}
                      style={{ backgroundColor: e.hex }}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Hairstyle + Hair Color */}
            <div>
              <span className="block text-xs font-semibold text-slate-300 mb-2">Hairstyle</span>
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                {AVATAR_HAIRSTYLES.map((h) => {
                  const def = getCosmeticDef('hairStyle', h.id);
                  const owned = isCosmeticOwned('hairStyle', h.id, unlockedCosmetics);
                  return (
                    <button
                      key={h.id}
                      type="button"
                      data-cosmetic-option={def?.id ?? `hairStyle:${h.id}`}
                      onClick={() => {
                        setShopFeedback(null);
                        setDraft((d) => ({ ...d, hairStyle: h.id }));
                      }}
                      className={`rounded-lg border px-2 py-2 text-left text-xs font-semibold transition-colors ${
                        draft.hairStyle === h.id
                          ? owned
                            ? 'border-amber-400 bg-slate-800 text-amber-300'
                            : 'border-sky-400 bg-slate-800 text-sky-200'
                          : 'border-slate-800 bg-slate-950 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      <div className="truncate">{h.label}</div>
                      <div className="mt-0.5 font-mono-num text-[10px]">
                        {owned ? (
                          <span className="text-emerald-400">{def && def.coinPrice > 0 ? 'OWNED' : 'FREE'}</span>
                        ) : (
                          <span className="text-yellow-300">{def?.coinPrice}c / {def?.gemPrice}g</span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
              {draft.hairStyle !== 'none' && (
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-medium text-slate-400 mr-1">Hair Color:</span>
                  {AVATAR_HAIR_COLORS.map((hc) => (
                    <button
                      key={hc.id}
                      type="button"
                      title={hc.label}
                      aria-label={`Hair color ${hc.label}`}
                      onClick={() => setDraft((d) => ({ ...d, hairColor: hc.hex }))}
                      className={`h-6 w-6 rounded-md border-2 ${
                        draft.hairColor === hc.hex ? 'border-white scale-110' : 'border-slate-700'
                      }`}
                      style={{ backgroundColor: hc.hex }}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* Headgear */}
            <div>
              <span className="block text-xs font-semibold text-slate-300 mb-2">
                Headgear & Crown
              </span>
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                {AVATAR_ACCESSORIES.map((acc) => {
                  const def = getCosmeticDef('accessory', acc.id);
                  const owned = isCosmeticOwned('accessory', acc.id, unlockedCosmetics);
                  return (
                    <button
                      key={acc.id}
                      type="button"
                      data-cosmetic-option={def?.id ?? `accessory:${acc.id}`}
                      onClick={() => {
                        setShopFeedback(null);
                        setDraft((d) => ({ ...d, accessory: acc.id }));
                      }}
                      className={`rounded-lg border px-2 py-2 text-left text-xs font-semibold transition-colors ${
                        draft.accessory === acc.id
                          ? owned
                            ? 'border-amber-400 bg-slate-800 text-amber-300'
                            : 'border-sky-400 bg-slate-800 text-sky-200'
                          : 'border-slate-800 bg-slate-950 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      <div className="truncate">{acc.label}</div>
                      <div className="mt-0.5 font-mono-num text-[10px]">
                        {owned ? (
                          <span className="text-emerald-400">{def && def.coinPrice > 0 ? 'OWNED' : 'FREE'}</span>
                        ) : (
                          <span className="text-yellow-300">{def?.coinPrice}c / {def?.gemPrice}g</span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Outfit Style & Colors */}
            <div>
              <span className="block text-xs font-semibold text-slate-300 mb-2">Outfit Style</span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {AVATAR_OUTFITS.map((o) => {
                  const def = getCosmeticDef('outfit', o.id);
                  const owned = isCosmeticOwned('outfit', o.id, unlockedCosmetics);
                  return (
                    <button
                      key={o.id}
                      type="button"
                      data-cosmetic-option={def?.id ?? `outfit:${o.id}`}
                      onClick={() => {
                        setShopFeedback(null);
                        setDraft((d) => ({ ...d, outfit: o.id }));
                      }}
                      className={`rounded-lg border p-2.5 text-left transition-colors ${
                        draft.outfit === o.id
                          ? owned
                            ? 'border-amber-400 bg-slate-800'
                            : 'border-sky-400 bg-slate-800'
                          : 'border-slate-800 bg-slate-950 hover:border-slate-600'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-bold text-white truncate">{o.label}</span>
                        <span className="font-mono-num text-[10px] shrink-0">
                          {owned ? (
                            <span className="text-emerald-400">{def && def.coinPrice > 0 ? 'OWNED' : 'FREE'}</span>
                          ) : (
                            <span className="text-yellow-300">{def?.coinPrice}c</span>
                          )}
                        </span>
                      </div>
                      <div className="mt-0.5 text-[10px] text-slate-400">{o.desc}</div>
                    </button>
                  );
                })}
              </div>

              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <div>
                  <span className="block text-[11px] font-medium text-slate-400 mb-1.5">
                    Outfit & Sleeve Color
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {AVATAR_OUTFIT_COLORS.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        title={c.label}
                        aria-label={`Outfit color ${c.label}`}
                        onClick={() => setDraft((d) => ({ ...d, primaryColor: c.hex }))}
                        className={`h-6 w-6 rounded-md border-2 ${
                          draft.primaryColor === c.hex ? 'border-white scale-110' : 'border-slate-700'
                        }`}
                        style={{ backgroundColor: c.hex }}
                      />
                    ))}
                  </div>
                </div>
                <div>
                  <span className="block text-[11px] font-medium text-slate-400 mb-1.5">
                    Pants Color
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {AVATAR_PANTS_COLORS.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        title={c.label}
                        aria-label={`Pants color ${c.label}`}
                        onClick={() => setDraft((d) => ({ ...d, pantsColor: c.hex }))}
                        className={`h-6 w-6 rounded-md border-2 ${
                          draft.pantsColor === c.hex ? 'border-white scale-110' : 'border-slate-700'
                        }`}
                        style={{ backgroundColor: c.hex }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>
            </div>

            {/* Cape */}
            <div>
              <span className="block text-xs font-semibold text-slate-300 mb-2">
                Back Cape {draft.cape !== 'none' && '(Switch to Back view to inspect)'}
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {AVATAR_CAPES.map((cp) => {
                  const def = getCosmeticDef('cape', cp.id);
                  const owned = isCosmeticOwned('cape', cp.id, unlockedCosmetics);
                  return (
                    <button
                      key={cp.id}
                      type="button"
                      data-cosmetic-option={def?.id ?? `cape:${cp.id}`}
                      onClick={() => {
                        setShopFeedback(null);
                        setDraft((d) => ({ ...d, cape: cp.id }));
                        if (cp.id !== 'none') setAngle('back');
                      }}
                      className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-xs font-semibold transition-colors ${
                        draft.cape === cp.id
                          ? owned
                            ? 'border-amber-400 bg-slate-800 text-amber-300'
                            : 'border-sky-400 bg-slate-800 text-sky-200'
                          : 'border-slate-800 bg-slate-950 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <span
                          className="h-3.5 w-3.5 rounded-sm border border-slate-600 shrink-0"
                          style={{ backgroundColor: cp.hex ?? 'transparent' }}
                        />
                        <span className="truncate">{cp.label}</span>
                      </span>
                      <span className="font-mono-num text-[10px] shrink-0">
                        {owned ? (
                          <span className="text-emerald-400">{def && def.coinPrice > 0 ? 'OWNED' : 'FREE'}</span>
                        ) : (
                          <span className="text-yellow-300">{def?.coinPrice}c</span>
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {shopFeedback && (
          <div
            role="status"
            className={`mt-4 rounded-lg border px-3 py-2 text-xs font-bold ${
              shopFeedback.ok
                ? 'border-emerald-500/40 bg-emerald-950/60 text-emerald-200'
                : 'border-rose-500/40 bg-rose-950/60 text-rose-200'
            }`}
          >
            {shopFeedback.text}
          </div>
        )}

        {lockedPreviewItems.length > 0 && (
          <div className="mt-4 space-y-2 rounded-xl border border-amber-500/40 bg-slate-950/90 p-3">
            <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
              Previewing Locked Cosmetics — Buy to Equip in Matches
            </div>
            {lockedPreviewItems.map((def) => (
              <div
                key={def.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-900/90 px-3 py-2 text-xs"
              >
                <div>
                  <span className="font-bold text-white">{def.label}</span>
                  <span className="ml-2 uppercase text-[10px] font-bold text-sky-300">
                    {def.rarity}
                  </span>
                  <div className="text-[11px] text-slate-400">{def.description}</div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    data-buy-cosmetic-coins={def.id}
                    disabled={coins < def.coinPrice}
                    onClick={() => {
                      const res = onUnlockWithCoins(def.id);
                      setShopFeedback({
                        ok: res.ok,
                        text: res.ok
                          ? `Unlocked ${def.label} for ${def.coinPrice} Coins!`
                          : res.reason ?? `Need ${def.coinPrice} Coins`,
                      });
                    }}
                    className={`rounded-lg px-3 py-1.5 font-mono-num text-xs font-extrabold transition-colors ${
                      coins >= def.coinPrice
                        ? 'bg-yellow-400 text-slate-950 hover:bg-yellow-300'
                        : 'border border-slate-700 bg-slate-900 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    Buy {def.coinPrice}c
                  </button>
                  <button
                    type="button"
                    data-buy-cosmetic-gems={def.id}
                    disabled={gems < def.gemPrice}
                    onClick={() => {
                      const res = onUnlockWithGems(def.id);
                      setShopFeedback({
                        ok: res.ok,
                        text: res.ok
                          ? `Unlocked ${def.label} for ${def.gemPrice} Gems!`
                          : res.reason ?? `Need ${def.gemPrice} Gems`,
                      });
                    }}
                    className={`rounded-lg px-3 py-1.5 font-mono-num text-xs font-extrabold transition-colors ${
                      gems >= def.gemPrice
                        ? 'bg-cyan-400 text-slate-950 hover:bg-cyan-300'
                        : 'border border-slate-700 bg-slate-900 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    Buy {def.gemPrice}g
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="mt-5 flex items-center justify-end gap-3 border-t border-slate-800 pt-4">
          <button
            type="button"
            data-controller-back="true"
            onClick={onClose}
            className="rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-slate-700"
          >
            Cancel
          </button>
          <button
            type="button"
            data-avatar-save="true"
            data-controller-start="true"
            onClick={() => onSave(sanitizeAvatarWithOwnership(draft, unlockedCosmetics))}
            className="rounded-lg bg-amber-500 px-6 py-2.5 text-sm font-extrabold text-slate-950 hover:bg-amber-400"
          >
            {lockedPreviewItems.length > 0 ? 'Save Owned & Equip' : 'Save & Equip Avatar'}
          </button>
        </div>
      </div>
    </div>
  );
};
