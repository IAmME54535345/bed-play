export type MinecraftSkinModel = 'classic' | 'slim';

export interface MinecraftSkinData {
  name: string;
  dataUrl: string;
  model: MinecraftSkinModel;
}

export interface SkinSliceRect {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  ox?: number;
  oy?: number;
  ow?: number;
  oh?: number;
  flipX?: boolean;
}

export interface MinecraftSkinUvLayout {
  head: [SkinSliceRect, SkinSliceRect, SkinSliceRect, SkinSliceRect, SkinSliceRect, SkinSliceRect];
  torso: [SkinSliceRect, SkinSliceRect, SkinSliceRect, SkinSliceRect, SkinSliceRect, SkinSliceRect];
  rightArmUpper: [SkinSliceRect, SkinSliceRect, SkinSliceRect, SkinSliceRect, SkinSliceRect, SkinSliceRect];
  rightArmLower: [SkinSliceRect, SkinSliceRect, SkinSliceRect, SkinSliceRect, SkinSliceRect, SkinSliceRect];
  leftArmUpper: [SkinSliceRect, SkinSliceRect, SkinSliceRect, SkinSliceRect, SkinSliceRect, SkinSliceRect];
  leftArmLower: [SkinSliceRect, SkinSliceRect, SkinSliceRect, SkinSliceRect, SkinSliceRect, SkinSliceRect];
  rightLeg: [SkinSliceRect, SkinSliceRect, SkinSliceRect, SkinSliceRect, SkinSliceRect, SkinSliceRect];
  leftLeg: [SkinSliceRect, SkinSliceRect, SkinSliceRect, SkinSliceRect, SkinSliceRect, SkinSliceRect];
}

export const MAX_MINECRAFT_SKIN_DATA_URL_LEN = 48_000;
export const MAX_MINECRAFT_SKIN_FILE_BYTES = 2 * 1024 * 1024;

export function isValidMinecraftSkinDimensions(width: number, height: number): boolean {
  if (!Number.isInteger(width) || !Number.isInteger(height)) return false;
  if (width < 64 || width > 512 || width % 64 !== 0) return false;
  return height === width || height * 2 === width;
}

/**
 * Checks whether a 64x64 (or scaled multiple) Minecraft skin uses 3px slim ("Alex") arms
 * by testing the rightmost arm pixels (x=54..55, y=20..31) for transparency.
 */
export function detectSlimArmsFromRgba(
  rgba: ArrayLike<number>,
  width: number,
  height: number,
): MinecraftSkinModel {
  if (!isValidMinecraftSkinDimensions(width, height) || height * 2 === width) {
    return 'classic';
  }
  const scale = width / 64;
  const checkPoints: Array<[number, number]> = [
    [Math.floor(54 * scale), Math.floor(20 * scale)],
    [Math.floor(55 * scale), Math.floor(20 * scale)],
    [Math.floor(54 * scale), Math.floor(25 * scale)],
    [Math.floor(55 * scale), Math.floor(31 * scale)],
  ];
  let transparentCount = 0;
  for (const [px, py] of checkPoints) {
    const idx = (py * width + px) * 4;
    if (idx + 3 < rgba.length && rgba[idx + 3] === 0) {
      transparentCount++;
    }
  }
  return transparentCount >= 3 ? 'slim' : 'classic';
}

export function sanitizeMinecraftSkinData(raw: unknown): MinecraftSkinData | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Partial<MinecraftSkinData>;
  if (
    typeof obj.dataUrl !== 'string' ||
    obj.dataUrl.length === 0 ||
    obj.dataUrl.length > MAX_MINECRAFT_SKIN_DATA_URL_LEN ||
    !/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(obj.dataUrl)
  ) {
    return null;
  }
  const cleanName =
    typeof obj.name === 'string' && obj.name.trim().length > 0
      ? obj.name.trim().slice(0, 32)
      : 'Custom Skin';
  const model: MinecraftSkinModel = obj.model === 'slim' ? 'slim' : 'classic';
  return {
    name: cleanName,
    dataUrl: obj.dataUrl,
    model,
  };
}

/**
 * BoxGeometry material order for ActorModelRig (faces -Z):
 * 0: +X, 1: -X, 2: +Y (top), 3: -Y (bottom), 4: +Z (back), 5: -Z (front)
 */
export function getMinecraftSkinUvLayout(model: MinecraftSkinModel): MinecraftSkinUvLayout {
  const armW = model === 'slim' ? 3 : 4;

  // Head (8x8x8)
  const head: MinecraftSkinUvLayout['head'] = [
    { sx: 16, sy: 8, sw: 8, sh: 8, ox: 48, oy: 8, ow: 8, oh: 8 }, // +X (actor left)
    { sx: 0, sy: 8, sw: 8, sh: 8, ox: 32, oy: 8, ow: 8, oh: 8 }, // -X (actor right)
    { sx: 8, sy: 0, sw: 8, sh: 8, ox: 40, oy: 0, ow: 8, oh: 8 }, // +Y (top)
    { sx: 16, sy: 0, sw: 8, sh: 8, ox: 48, oy: 0, ow: 8, oh: 8 }, // -Y (bottom)
    { sx: 24, sy: 8, sw: 8, sh: 8, ox: 56, oy: 8, ow: 8, oh: 8 }, // +Z (back)
    { sx: 8, sy: 8, sw: 8, sh: 8, ox: 40, oy: 8, ow: 8, oh: 8 }, // -Z (front)
  ];

  // Torso (8x12x4)
  const torso: MinecraftSkinUvLayout['torso'] = [
    { sx: 28, sy: 20, sw: 4, sh: 12, ox: 28, oy: 36, ow: 4, oh: 12 }, // +X
    { sx: 16, sy: 20, sw: 4, sh: 12, ox: 16, oy: 36, ow: 4, oh: 12 }, // -X
    { sx: 20, sy: 16, sw: 8, sh: 4, ox: 20, oy: 32, ow: 8, oh: 4 }, // +Y
    { sx: 28, sy: 16, sw: 8, sh: 4, ox: 28, oy: 32, ow: 8, oh: 4 }, // -Y
    { sx: 32, sy: 20, sw: 8, sh: 12, ox: 32, oy: 36, ow: 8, oh: 12 }, // +Z (back)
    { sx: 20, sy: 20, sw: 8, sh: 12, ox: 20, oy: 36, ow: 8, oh: 12 }, // -Z (front)
  ];

  const makeArmFaces = (
    bx: number,
    by: number,
    oxBase: number,
    oyBase: number,
    rowOffset: number,
    rowH: number,
  ): [SkinSliceRect, SkinSliceRect, SkinSliceRect, SkinSliceRect, SkinSliceRect, SkinSliceRect] => {
    const topY = by;
    const bodyY = by + 4 + rowOffset;
    const oTopY = oyBase;
    const oBodyY = oyBase + 4 + rowOffset;
    return [
      { sx: bx + 4 + armW, sy: bodyY, sw: 4, sh: rowH, ox: oxBase + 4 + armW, oy: oBodyY, ow: 4, oh: rowH }, // +X
      { sx: bx, sy: bodyY, sw: 4, sh: rowH, ox: oxBase, oy: oBodyY, ow: 4, oh: rowH }, // -X
      { sx: bx + 4, sy: topY, sw: armW, sh: 4, ox: oxBase + 4, oy: oTopY, ow: armW, oh: 4 }, // +Y
      { sx: bx + 4 + armW, sy: topY, sw: armW, sh: 4, ox: oxBase + 4 + armW, oy: oTopY, ow: armW, oh: 4 }, // -Y
      { sx: bx + 8 + armW, sy: bodyY, sw: armW, sh: rowH, ox: oxBase + 8 + armW, oy: oBodyY, ow: armW, oh: rowH }, // +Z (back)
      { sx: bx + 4, sy: bodyY, sw: armW, sh: rowH, ox: oxBase + 4, oy: oBodyY, ow: armW, oh: rowH }, // -Z (front)
    ];
  };

  // Left side on rig is at -X (skin Left Arm 32,48 + overlay 48,48)
  // Right side on rig is at +X (skin Right Arm 40,16 + overlay 40,32)
  const leftArmUpper = makeArmFaces(32, 48, 48, 48, 0, 7);
  const leftArmLower = makeArmFaces(32, 48, 48, 48, 7, 5);
  const rightArmUpper = makeArmFaces(40, 16, 40, 32, 0, 7);
  const rightArmLower = makeArmFaces(40, 16, 40, 32, 7, 5);

  const makeLegFaces = (
    bx: number,
    by: number,
    oxBase: number,
    oyBase: number,
  ): [SkinSliceRect, SkinSliceRect, SkinSliceRect, SkinSliceRect, SkinSliceRect, SkinSliceRect] => [
    { sx: bx + 8, sy: by + 4, sw: 4, sh: 12, ox: oxBase + 8, oy: oyBase + 4, ow: 4, oh: 12 }, // +X
    { sx: bx, sy: by + 4, sw: 4, sh: 12, ox: oxBase, oy: oyBase + 4, ow: 4, oh: 12 }, // -X
    { sx: bx + 4, sy: by, sw: 4, sh: 4, ox: oxBase + 4, oy: oyBase, ow: 4, oh: 4 }, // +Y
    { sx: bx + 8, sy: by, sw: 4, sh: 4, ox: oxBase + 8, oy: oyBase, ow: 4, oh: 4 }, // -Y
    { sx: bx + 12, sy: by + 4, sw: 4, sh: 12, ox: oxBase + 12, oy: oyBase + 4, ow: 4, oh: 12 }, // +Z (back)
    { sx: bx + 4, sy: by + 4, sw: 4, sh: 12, ox: oxBase + 4, oy: oyBase + 4, ow: 4, oh: 12 }, // -Z (front)
  ];

  const leftLeg = makeLegFaces(16, 48, 0, 48);
  const rightLeg = makeLegFaces(0, 16, 0, 32);

  return {
    head,
    torso,
    rightArmUpper,
    rightArmLower,
    leftArmUpper,
    leftArmLower,
    rightLeg,
    leftLeg,
  };
}

/**
 * Reads an uploaded Minecraft skin PNG file, validates its dimensions (64x64, 64x32, 128x128, etc.),
 * upgrades legacy 64x32 skins to 64x64, auto-detects slim vs classic arms, and outputs a compact 64x64 PNG.
 */
export async function importMinecraftSkinFile(file: File): Promise<MinecraftSkinData> {
  if (!file) {
    throw new Error('No file selected.');
  }
  if (file.size > MAX_MINECRAFT_SKIN_FILE_BYTES) {
    throw new Error('Skin file is too large (max 2 MB).');
  }
  const lowerName = file.name.toLowerCase();
  if (file.type && file.type !== 'image/png' && !lowerName.endsWith('.png')) {
    throw new Error('Please upload a standard Minecraft .png skin file.');
  }

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Could not read file contents.'));
    };
    reader.onerror = () => reject(new Error('Failed to read skin file.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Invalid PNG image.'));
    image.src = rawDataUrl;
  });

  if (!isValidMinecraftSkinDimensions(img.width, img.height)) {
    throw new Error(
      `Invalid skin dimensions (${img.width}x${img.height}). Use a standard 64x64 or 64x32 Minecraft skin PNG.`,
    );
  }

  // Analyze pixels at native resolution to detect classic (4px) vs slim (3px) arms
  const detectCanvas = document.createElement('canvas');
  detectCanvas.width = img.width;
  detectCanvas.height = img.height;
  const detectCtx = detectCanvas.getContext('2d')!;
  detectCtx.imageSmoothingEnabled = false;
  detectCtx.drawImage(img, 0, 0);
  const rgba = detectCtx.getImageData(0, 0, img.width, img.height).data;
  const model = detectSlimArmsFromRgba(rgba, img.width, img.height);

  // Normalize onto crisp 64x64 canvas (upgrading 64x32 legacy skins by mirroring right limbs)
  const outCanvas = document.createElement('canvas');
  outCanvas.width = 64;
  outCanvas.height = 64;
  const outCtx = outCanvas.getContext('2d')!;
  outCtx.imageSmoothingEnabled = false;

  const isLegacy = img.height * 2 === img.width;
  if (isLegacy) {
    outCtx.drawImage(img, 0, 0, img.width, img.height, 0, 0, 64, 32);
    // Copy Right Leg -> Left Leg and Right Arm -> Left Arm for legacy 64x32 sheets
    outCtx.drawImage(outCanvas, 0, 16, 16, 16, 16, 48, 16, 16);
    outCtx.drawImage(outCanvas, 40, 16, 16, 16, 32, 48, 16, 16);
  } else {
    outCtx.drawImage(img, 0, 0, img.width, img.height, 0, 0, 64, 64);
  }

  const normalizedUrl = outCanvas.toDataURL('image/png');
  const displayName =
    file.name
      .replace(/\.png$/i, '')
      .trim()
      .slice(0, 32) || 'Imported Skin';

  const sanitized = sanitizeMinecraftSkinData({
    name: displayName,
    dataUrl: normalizedUrl,
    model,
  });
  if (!sanitized) {
    throw new Error('Skin image exceeded storage limits. Try a standard 64x64 Minecraft PNG.');
  }
  return sanitized;
}

export function drawSkinSliceToCanvas(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  slice: SkinSliceRect,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
): void {
  ctx.imageSmoothingEnabled = false;
  ctx.save();
  if (slice.flipX) {
    ctx.translate(dx + dw, dy);
    ctx.scale(-1, 1);
    ctx.drawImage(img, slice.sx, slice.sy, slice.sw, slice.sh, 0, 0, dw, dh);
    if (slice.ox !== undefined && slice.oy !== undefined && slice.ow && slice.oh) {
      ctx.drawImage(img, slice.ox, slice.oy, slice.ow, slice.oh, 0, 0, dw, dh);
    }
  } else {
    ctx.drawImage(img, slice.sx, slice.sy, slice.sw, slice.sh, dx, dy, dw, dh);
    if (slice.ox !== undefined && slice.oy !== undefined && slice.ow && slice.oh) {
      ctx.drawImage(img, slice.ox, slice.oy, slice.ow, slice.oh, dx, dy, dw, dh);
    }
  }
  ctx.restore();
}

export function sliceToFaceCanvas(img: HTMLImageElement, slice: SkinSliceRect): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = slice.sw * 2;
  c.height = slice.sh * 2;
  const ctx = c.getContext('2d')!;
  drawSkinSliceToCanvas(ctx, img, slice, 0, 0, c.width, c.height);
  return c;
}

export function renderMinecraftSkinHeadCanvas(
  canvas: HTMLCanvasElement,
  img: HTMLImageElement,
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingEnabled = false;
  // Base head + outer hat layer
  ctx.drawImage(img, 8, 8, 8, 8, 0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 40, 8, 8, 8, 0, 0, canvas.width, canvas.height);
}

export function renderMinecraftSkinBodyPreview(
  canvas: HTMLCanvasElement,
  img: HTMLImageElement,
  model: MinecraftSkinModel,
  angle: 'front' | 'side' | 'back',
  capeHex: string | null,
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  ctx.imageSmoothingEnabled = false;

  const px = 4; // 1 Minecraft pixel = 4x4 canvas pixels (24x32 skin grid inside 128x160)
  const cx = Math.floor(w / 2);
  const headY = 18;
  const torsoY = headY + 8 * px;
  const legY = torsoY + 12 * px;
  const armW = (model === 'slim' ? 3 : 4) * px;

  // Ground shadow
  ctx.fillStyle = 'rgba(2, 6, 23, 0.55)';
  ctx.beginPath();
  ctx.ellipse(cx, h - 10, 32, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  const layout = getMinecraftSkinUvLayout(model);

  if (angle === 'front') {
    if (capeHex) {
      ctx.save();
      ctx.globalAlpha = 0.45;
      ctx.fillStyle = capeHex;
      ctx.fillRect(cx - 5 * px, torsoY - 2, 10 * px, 15 * px);
      ctx.restore();
    }
    // Head
    drawSkinSliceToCanvas(ctx, img, layout.head[5], cx - 4 * px, headY, 8 * px, 8 * px);
    // Torso
    drawSkinSliceToCanvas(ctx, img, layout.torso[5], cx - 4 * px, torsoY, 8 * px, 12 * px);
    // Right Arm (viewer's left) & Left Arm (viewer's right)
    drawSkinSliceToCanvas(ctx, img, { sx: 44, sy: 20, sw: model === 'slim' ? 3 : 4, sh: 12, ox: 44, oy: 36, ow: model === 'slim' ? 3 : 4, oh: 12 }, cx - 4 * px - armW, torsoY, armW, 12 * px);
    drawSkinSliceToCanvas(ctx, img, { sx: 36, sy: 52, sw: model === 'slim' ? 3 : 4, sh: 12, ox: 52, oy: 52, ow: model === 'slim' ? 3 : 4, oh: 12 }, cx + 4 * px, torsoY, armW, 12 * px);
    // Legs
    drawSkinSliceToCanvas(ctx, img, layout.rightLeg[5], cx - 4 * px, legY, 4 * px, 12 * px);
    drawSkinSliceToCanvas(ctx, img, layout.leftLeg[5], cx, legY, 4 * px, 12 * px);
  } else if (angle === 'back') {
    drawSkinSliceToCanvas(ctx, img, layout.head[4], cx - 4 * px, headY, 8 * px, 8 * px);
    drawSkinSliceToCanvas(ctx, img, layout.torso[4], cx - 4 * px, torsoY, 8 * px, 12 * px);
    drawSkinSliceToCanvas(ctx, img, { sx: 36 + (model === 'slim' ? 7 : 8), sy: 52, sw: model === 'slim' ? 3 : 4, sh: 12, ox: 52 + (model === 'slim' ? 7 : 8), oy: 52, ow: model === 'slim' ? 3 : 4, oh: 12 }, cx - 4 * px - armW, torsoY, armW, 12 * px);
    drawSkinSliceToCanvas(ctx, img, { sx: 44 + (model === 'slim' ? 7 : 8), sy: 20, sw: model === 'slim' ? 3 : 4, sh: 12, ox: 44 + (model === 'slim' ? 7 : 8), oy: 36, ow: model === 'slim' ? 3 : 4, oh: 12 }, cx + 4 * px, torsoY, armW, 12 * px);
    drawSkinSliceToCanvas(ctx, img, layout.leftLeg[4], cx - 4 * px, legY, 4 * px, 12 * px);
    drawSkinSliceToCanvas(ctx, img, layout.rightLeg[4], cx, legY, 4 * px, 12 * px);
    if (capeHex) {
      ctx.fillStyle = capeHex;
      ctx.fillRect(cx - 5 * px + 2, torsoY + 2, 10 * px - 4, 16 * px);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.strokeRect(cx - 5 * px + 2, torsoY + 2, 10 * px - 4, 16 * px);
    }
  } else {
    // Side view (facing right)
    if (capeHex) {
      ctx.fillStyle = capeHex;
      ctx.beginPath();
      ctx.moveTo(cx - 2 * px, torsoY + 2);
      ctx.lineTo(cx - 7 * px, legY + 6 * px);
      ctx.lineTo(cx - 4 * px, legY + 7 * px);
      ctx.lineTo(cx - 1 * px, torsoY + 8);
      ctx.closePath();
      ctx.fill();
    }
    drawSkinSliceToCanvas(ctx, img, layout.head[1], cx - 4 * px, headY, 8 * px, 8 * px);
    drawSkinSliceToCanvas(ctx, img, layout.rightLeg[1], cx - 2 * px, legY, 4 * px, 12 * px);
    drawSkinSliceToCanvas(ctx, img, { sx: 40, sy: 20, sw: 4, sh: 12, ox: 40, oy: 36, ow: 4, oh: 12 }, cx - 2 * px, torsoY, 4 * px, 12 * px);
  }
}
