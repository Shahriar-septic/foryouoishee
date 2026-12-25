import * as THREE from 'three';
import { LOVE_LANGUAGES, type LoveTranslation } from '../data/loveLanguages';

export const ATLAS_WIDTH = 2048;
export const ATLAS_HEIGHT = 4096;
export const TILE_COLS = 2;
export const TILE_ROWS = 36;
export const TILES_PER_ATLAS = TILE_COLS * TILE_ROWS; // 72 tiles per atlas -> 144 total across 2 atlases
export const TILE_WIDTH = ATLAS_WIDTH / TILE_COLS; // 1024 px
export const TILE_HEIGHT = Math.floor(ATLAS_HEIGHT / TILE_ROWS); // 113 px — 2x sharper glyph resolution!

export interface TileRect {
  readonly atlasIndex: 0 | 1;
  readonly u0: number;
  readonly v0: number;
  readonly u1: number;
  readonly v1: number;
  /** Ratio of natural phrase+separator tile span width vs tile height */
  readonly tileAspect: number;
}

export interface TextAtlasBundle {
  readonly atlases: readonly [THREE.CanvasTexture, THREE.CanvasTexture];
  readonly tiles: readonly TileRect[];
  readonly accentTile: TileRect;
  readonly dispose: () => void;
}

/**
 * Multi-script system font stack tailored for Safari/WebKit (iPadOS/iOS/macOS)
 * as well as Windows/Android/Linux so complex ligatures (Arabic, Bengali,
 * Devanagari, Thai, CJK, Tibetan, Malayalam, Khmer, Cherokee, Inuktitut)
 * shape accurately with zero external font downloads.
 */
const MULTI_SCRIPT_FONT_STACK = [
  'system-ui',
  '-apple-system',
  '"SF Pro Display"',
  '"Geeza Pro"',
  '"Damascus"',
  '"Kohinoor Bangla"',
  '"Nirmala UI"',
  '"Kohinoor Devanagari"',
  '"Kohinoor Telugu"',
  '"Kohinoor Gujarati"',
  '"Tamil Sangam MN"',
  '"Malayalam Sangam MN"',
  '"Kannada Sangam MN"',
  '"Gurmukhi MN"',
  '"Oriya Sangam MN"',
  '"Sinhala Sangam MN"',
  '"Thonburi"',
  '"Myanmar Sangam MN"',
  '"Khmer Sangam MN"',
  '"Lao Sangam MN"',
  '"Kailasa"',
  '"Kefa"',
  '"Euphemia UCAS"',
  '"Plantagenet Cherokee"',
  '"Hiragino Sans"',
  '"PingFang SC"',
  '"PingFang TC"',
  '"PingFang HK"',
  '"Apple SD Gothic Neo"',
  '"Microsoft YaHei"',
  '"Malgun Gothic"',
  '"Yu Gothic"',
  '"Segoe UI"',
  '"Noto Sans"',
  '"Noto Sans Arabic"',
  '"Noto Sans Bengali"',
  '"Noto Sans Devanagari"',
  'sans-serif',
].join(', ');

const TALL_SCRIPTS = new Set([
  'Arabic',
  'Bengali',
  'Devanagari',
  'Thai',
  'Tibetan',
  'Malayalam',
  'Tamil',
  'Telugu',
  'Kannada',
  'Gujarati',
  'Gurmukhi',
  'Odia',
  'Sinhala',
  'Myanmar',
  'Khmer',
  'Lao',
  'Thaana',
]);

function drawLanguagePairTile(
  ctx: CanvasRenderingContext2D,
  primary: LoveTranslation,
  secondary: LoveTranslation,
  originX: number,
  originY: number,
): void {
  const padX = 22;
  const maxTotalW = TILE_WIDTH - padX * 2;
  const maxGlyphH = TILE_HEIGHT - 22;
  const bulletGap = 54; // Crisp generous gap around centered bullet separator

  const baseTall = TALL_SCRIPTS.has(primary.script) || TALL_SCRIPTS.has(secondary.script);
  let fontSize = baseTall ? 46 : 50;

  const measurePair = (size: number) => {
    ctx.font = `700 ${size}px ${MULTI_SCRIPT_FONT_STACK}`;
    ctx.direction = primary.dir;
    const mA = ctx.measureText(primary.text);
    ctx.direction = secondary.dir;
    const mB = ctx.measureText(secondary.text);
    const totalW = mA.width + bulletGap + mB.width;
    const maxH = Math.max(
      (mA.actualBoundingBoxAscent || size * 0.78) + (mA.actualBoundingBoxDescent || size * 0.28),
      (mB.actualBoundingBoxAscent || size * 0.78) + (mB.actualBoundingBoxDescent || size * 0.28),
    );
    return { mA, mB, totalW, maxH };
  };

  let measured = measurePair(fontSize);
  while (fontSize > 22 && (measured.totalW > maxTotalW || measured.maxH > maxGlyphH)) {
    fontSize -= 2;
    measured = measurePair(fontSize);
  }

  // If even at 22px both phrases together exceed tile width (e.g. very long phrase),
  // draw the primary phrase large & crisp centered with tiny bullet caps on each end.
  ctx.save();
  ctx.beginPath();
  ctx.rect(originX + 4, originY + 4, TILE_WIDTH - 8, TILE_HEIGHT - 8);
  ctx.clip();

  const centerY = originY + TILE_HEIGHT * 0.5;
  ctx.fillStyle = '#ffffff';

  if (measured.totalW <= maxTotalW) {
    // Center the full (Language A  •  Language B) pair independently respecting each script's RTL/LTR direction!
    const startX = originX + (TILE_WIDTH - measured.totalW) * 0.5;
    const aCenterX = startX + measured.mA.width * 0.5;
    const bulletX = startX + measured.mA.width + bulletGap * 0.5;
    const bCenterX = startX + measured.mA.width + bulletGap + measured.mB.width * 0.5;

    ctx.font = `700 ${fontSize}px ${MULTI_SCRIPT_FONT_STACK}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';

    const ascA = measured.mA.actualBoundingBoxAscent || fontSize * 0.76;
    const descA = measured.mA.actualBoundingBoxDescent || fontSize * 0.24;
    ctx.direction = primary.dir;
    ctx.fillText(primary.text, aCenterX, centerY + (ascA - descA) * 0.5);

    const ascB = measured.mB.actualBoundingBoxAscent || fontSize * 0.76;
    const descB = measured.mB.actualBoundingBoxDescent || fontSize * 0.24;
    ctx.direction = secondary.dir;
    ctx.fillText(secondary.text, bCenterX, centerY + (ascB - descB) * 0.5);

    // Crisp luminous centered bullet separator dot between the two languages
    ctx.beginPath();
    ctx.arc(bulletX, centerY, Math.max(5.5, fontSize * 0.145), 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Fit single primary phrase generously with flanking center bullets separating neighbors on the ribbon
    let singleSize = baseTall ? 48 : 52;
    ctx.font = `700 ${singleSize}px ${MULTI_SCRIPT_FONT_STACK}`;
    ctx.direction = primary.dir;
    let mSingle = ctx.measureText(primary.text);
    const singleMaxW = maxTotalW - 64;
    while (singleSize > 24 && mSingle.width > singleMaxW) {
      singleSize -= 2;
      ctx.font = `700 ${singleSize}px ${MULTI_SCRIPT_FONT_STACK}`;
      mSingle = ctx.measureText(primary.text);
    }
    const asc = mSingle.actualBoundingBoxAscent || singleSize * 0.76;
    const desc = mSingle.actualBoundingBoxDescent || singleSize * 0.24;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(primary.text, originX + TILE_WIDTH * 0.5, centerY + (asc - desc) * 0.5);

    // Flanking bullet dots so adjacent tile phrases always separate cleanly with "•"
    ctx.beginPath();
    ctx.arc(originX + 18, centerY, 6.2, 0, Math.PI * 2);
    ctx.arc(originX + TILE_WIDTH - 18, centerY, 6.2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawAccentTile(
  ctx: CanvasRenderingContext2D,
  originX: number,
  originY: number,
): void {
  const pattern = '✦  •  ✧  •  ✦  •  ✧  •  ✦  •  ✧  •  ✦';
  ctx.save();
  ctx.beginPath();
  ctx.rect(originX + 4, originY + 4, TILE_WIDTH - 8, TILE_HEIGHT - 8);
  ctx.clip();
  ctx.font = `600 48px ${MULTI_SCRIPT_FONT_STACK}`;
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.direction = 'ltr';
  ctx.fillText(pattern, originX + TILE_WIDTH * 0.5, originY + TILE_HEIGHT * 0.5 + 1);
  ctx.restore();
}

function configureAtlasTexture(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = 4;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.flipY = true;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates two high-DPI 2048x2048 WebGL texture atlases holding all 143
 * multilingual phrases plus one decorative accent sparkle strip.
 */
export function createMultilingualTextAtlases(): TextAtlasBundle {
  const canvases: [HTMLCanvasElement, HTMLCanvasElement] = [
    document.createElement('canvas'),
    document.createElement('canvas'),
  ];
  canvases[0].width = ATLAS_WIDTH;
  canvases[0].height = ATLAS_HEIGHT;
  canvases[1].width = ATLAS_WIDTH;
  canvases[1].height = ATLAS_HEIGHT;

  const ctx0 = canvases[0].getContext('2d');
  const ctx1 = canvases[1].getContext('2d');
  if (!ctx0 || !ctx1) {
    throw new Error('Could not initialize 2D canvas contexts for text atlas');
  }
  const contexts: readonly [CanvasRenderingContext2D, CanvasRenderingContext2D] = [ctx0, ctx1];

  ctx0.clearRect(0, 0, ATLAS_WIDTH, ATLAS_HEIGHT);
  ctx1.clearRect(0, 0, ATLAS_WIDTH, ATLAS_HEIGHT);

  const tiles: TileRect[] = [];

  for (let i = 0; i < LOVE_LANGUAGES.length; i += 1) {
    const primary = LOVE_LANGUAGES[i];
    // Pair each language with a contrasting script neighbor separated by a crisp centered "•" bullet!
    const secondary = LOVE_LANGUAGES[(i + 17) % LOVE_LANGUAGES.length] ?? primary;
    if (!primary || !secondary) continue;
    const atlasIndex: 0 | 1 = i < TILES_PER_ATLAS ? 0 : 1;
    const localIdx = i % TILES_PER_ATLAS;
    const col = localIdx % TILE_COLS;
    const row = Math.floor(localIdx / TILE_COLS);
    const px = col * TILE_WIDTH;
    const py = row * TILE_HEIGHT;

    drawLanguagePairTile(contexts[atlasIndex], primary, secondary, px, py);

    // Inset padding to completely eliminate mipmap bleeding between neighboring language lines
    const insetX = 3;
    const insetY = 3;
    const u0 = (px + insetX) / ATLAS_WIDTH;
    const u1 = (px + TILE_WIDTH - insetX) / ATLAS_WIDTH;
    const v1 = 1 - (py + insetY) / ATLAS_HEIGHT;
    const v0 = 1 - (py + TILE_HEIGHT - insetY) / ATLAS_HEIGHT;

    tiles.push({
      atlasIndex,
      u0,
      v0,
      u1,
      v1,
      tileAspect: (TILE_WIDTH - insetX * 2) / (TILE_HEIGHT - insetY * 2),
    });
  }

  // Slot 143 (index 71 in atlas 1) holds decorative luminous floral accents
  const accentCol = 71 % TILE_COLS;
  const accentRow = Math.floor(71 / TILE_COLS);
  const apx = accentCol * TILE_WIDTH;
  const apy = accentRow * TILE_HEIGHT;
  drawAccentTile(contexts[1], apx, apy);

  const accentTile: TileRect = {
    atlasIndex: 1,
    u0: (apx + 3) / ATLAS_WIDTH,
    v0: 1 - (apy + TILE_HEIGHT - 3) / ATLAS_HEIGHT,
    u1: (apx + TILE_WIDTH - 3) / ATLAS_WIDTH,
    v1: 1 - (apy + 3) / ATLAS_HEIGHT,
    tileAspect: (TILE_WIDTH - 6) / (TILE_HEIGHT - 6),
  };

  const tex0 = configureAtlasTexture(canvases[0]);
  const tex1 = configureAtlasTexture(canvases[1]);

  return {
    atlases: [tex0, tex1],
    tiles,
    accentTile,
    dispose: () => {
      tex0.dispose();
      tex1.dispose();
    },
  };
}

/**
 * Generates an ultra-crisp dark-charcoal keepsake hanging gift tag matching the
 * reference silhouette: sleek rounded rectangle, thin glowing silver-white border,
 * tiny eyelet hole on the left edge, and crisp legible "You deserve the world".
 */
export function createBowInscriptionTexture(): THREE.CanvasTexture {
  const width = 1024;
  const height = 276;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize bow inscription canvas');
  }

  ctx.clearRect(0, 0, width, height);

  const rx = 20;
  const ry = 22;
  const rw = width - rx * 2;
  const rh = height - ry * 2;
  const radius = 26;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(rx + radius, ry);
  ctx.lineTo(rx + rw - radius, ry);
  ctx.quadraticCurveTo(rx + rw, ry, rx + rw, ry + radius);
  ctx.lineTo(rx + rw, ry + rh - radius);
  ctx.quadraticCurveTo(rx + rw, ry + rh, rx + rw - radius, ry + rh);
  ctx.lineTo(rx + radius, ry + rh);
  ctx.quadraticCurveTo(rx, ry + rh, rx, ry + rh - radius);
  ctx.lineTo(rx, ry + radius);
  ctx.quadraticCurveTo(rx, ry, rx + radius, ry);
  ctx.closePath();

  // Deep pitch-charcoal matte tag fill for maximum contrast over pure black & wrap
  const bgGrad = ctx.createLinearGradient(rx, ry, rx + rw, ry + rh);
  bgGrad.addColorStop(0, 'rgba(18, 16, 22, 0.96)');
  bgGrad.addColorStop(0.5, 'rgba(10, 9, 13, 0.97)');
  bgGrad.addColorStop(1, 'rgba(16, 13, 20, 0.96)');
  ctx.fillStyle = bgGrad;
  ctx.fill();

  // Crisp luminous silver-white hairline frame
  ctx.lineWidth = 4.2;
  ctx.strokeStyle = 'rgba(226, 232, 244, 0.92)';
  ctx.stroke();

  // Tiny inner hairline bevel
  const inset = 10;
  const ir = 18;
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = 'rgba(255, 238, 248, 0.24)';
  ctx.beginPath();
  ctx.moveTo(rx + inset + ir, ry + inset);
  ctx.lineTo(rx + rw - inset - ir, ry + inset);
  ctx.quadraticCurveTo(rx + rw - inset, ry + inset, rx + rw - inset, ry + inset + ir);
  ctx.lineTo(rx + rw - inset, ry + rh - inset - ir);
  ctx.quadraticCurveTo(
    rx + rw - inset,
    ry + rh - inset,
    rx + rw - inset - ir,
    ry + rh - inset,
  );
  ctx.lineTo(rx + inset + ir, ry + rh - inset);
  ctx.quadraticCurveTo(rx + inset, ry + rh - inset, rx + inset, ry + rh - inset - ir);
  ctx.lineTo(rx + inset, ry + inset + ir);
  ctx.quadraticCurveTo(rx + inset, ry + inset, rx + inset + ir, ry + inset);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();

  // Eyelet punch hole ring on the left side (where hanging cord ties!)
  const holeX = rx + 62;
  const holeY = height * 0.5;
  ctx.fillStyle = '#000000';
  ctx.beginPath();
  ctx.arc(holeX, holeY, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 3.8;
  ctx.strokeStyle = 'rgba(232, 236, 248, 0.92)';
  ctx.stroke();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(180, 188, 206, 0.55)';
  ctx.beginPath();
  ctx.arc(holeX, holeY, 22, 0, Math.PI * 2);
  ctx.stroke();

  // Crisp luminous mono/serif inscription: "You deserve the world"
  const textX = rx + 114 + (rw - 144) * 0.5;
  ctx.font =
    '500 62px "Iowan Old Style", "Palatino Linotype", "Book Antiqua", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(255, 220, 242, 0.38)';
  ctx.shadowBlur = 10;
  ctx.fillStyle = '#f8f5fc';
  ctx.fillText('You deserve the world', textX, height * 0.52);
  ctx.shadowBlur = 0;

  ctx.fillStyle = '#ffffff';
  ctx.fillText('You deserve the world', textX, height * 0.52);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a densely glittering silver-white micro-typographic ribbon mesh texture
 * matching the sparkling woven ASCII bow & tails from the reference bouquet.
 */
export function createRibbonPhraseTexture(): THREE.CanvasTexture {
  const width = 512;
  const height = 160;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize ribbon phrase canvas');
  }

  ctx.clearRect(0, 0, width, height);

  // Dark satin under-tint so glittering characters pop cleanly with solid ribbon volume
  const baseGrad = ctx.createLinearGradient(0, 0, 0, height);
  baseGrad.addColorStop(0, 'rgba(130, 136, 152, 0.42)');
  baseGrad.addColorStop(0.18, 'rgba(72, 76, 88, 0.52)');
  baseGrad.addColorStop(0.5, 'rgba(105, 110, 124, 0.62)');
  baseGrad.addColorStop(0.82, 'rgba(72, 76, 88, 0.52)');
  baseGrad.addColorStop(1, 'rgba(130, 136, 152, 0.42)');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, width, height);

  // Dense glittering rows of micro ASCII/love glyphs & characters across the ribbon width
  const glyphPool = '.:+*#@%8=-~·✦✧°';
  const phrase = 'You deserve the world · I love you my honeybun · ';
  let seed = 1337;
  const nextRand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';

  const rows = 9;
  for (let r = 0; r < rows; r += 1) {
    const y = 12 + (r / (rows - 1)) * (height - 24);
    const isEdge = r === 0 || r === rows - 1;
    const isInnerEdge = r === 1 || r === rows - 2;
    const isCenterPhrase = r === 4;

    if (isCenterPhrase) {
      ctx.font = '600 18px "SFMono-Regular", Consolas, monospace';
      ctx.fillStyle = 'rgba(255, 250, 255, 0.94)';
      ctx.fillText(phrase, 4, y);
      continue;
    }

    ctx.font = isEdge
      ? '700 16px "SFMono-Regular", Consolas, monospace'
      : '600 14px "SFMono-Regular", Consolas, monospace';
    let x = 0;
    while (x < width) {
      const ch = glyphPool[Math.floor(nextRand() * glyphPool.length)] ?? '+';
      const bright = isEdge
        ? 0.92 + nextRand() * 0.08
        : isInnerEdge
          ? 0.68 + nextRand() * 0.28
          : 0.42 + nextRand() * 0.46;
      const tone = Math.round(215 + bright * 40);
      ctx.fillStyle = `rgba(${tone}, ${Math.min(255, tone + 2)}, 255, ${bright.toFixed(2)})`;
      ctx.fillText(ch, x, y + (nextRand() - 0.5) * 2);
      x += 9 + Math.floor(nextRand() * 4);
    }
  }

  // Crisp bright silk selvage edges top and bottom
  ctx.fillStyle = 'rgba(250, 252, 255, 0.88)';
  ctx.fillRect(0, 2, width, 4);
  ctx.fillRect(0, height - 6, width, 4);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a crisp luminous micro-sparkle / glyph star sprite texture for
 * baby's-breath filler sparkles, pollen anthers, and stargazer spots.
 */
export function createSparkleGlyphTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize sparkle texture');
  }

  ctx.clearRect(0, 0, size, size);
  const cx = size * 0.5;
  const cy = size * 0.5;

  const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, size * 0.44);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.28, 'rgba(255,255,255,0.85)');
  grad.addColorStop(0.62, 'rgba(255,255,255,0.22)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.44, 0, Math.PI * 2);
  ctx.fill();

  // Crisp tiny four-point star overlay
  ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
  ctx.beginPath();
  const outer = size * 0.42;
  const inner = size * 0.08;
  for (let i = 0; i < 8; i += 1) {
    const angle = (i * Math.PI) / 4;
    const r = i % 2 === 0 ? outer : inner;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
