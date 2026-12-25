import * as THREE from 'three';
import { LOVE_LETTER } from '../data/loveLetter';

const EDITORIAL_SERIF_FONT =
  '"Cormorant Garamond", "Playfair Display", "Iowan Old Style", "Palatino Linotype", Georgia, serif';

export interface SecretPaperTextureBundle {
  /** High-DPI 4096x2048 ink mask (white crisp editorial glyphs on transparent ground) */
  readonly textMaskTex: THREE.CanvasTexture;
  /** Subtle cotton/crepe paper fiber grain texture */
  readonly paperGrainTex: THREE.CanvasTexture;
  readonly dispose: () => void;
}

interface LayoutLine {
  readonly text: string;
  readonly italic: boolean;
  readonly isSalutation: boolean;
  readonly isClosing: boolean;
  readonly isSignature: boolean;
  readonly gapBefore: number;
}

/**
 * Strict whole-word Canvas 2D line wrapper — NEVER breaks a word or inserts hyphens.
 */
function wrapParagraphWholeWords(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  font: string,
): string[] {
  ctx.font = font;
  const words = text.split(' ');
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    if (!word) continue;
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

interface ColumnPlacement {
  readonly col: number;
  readonly y: number;
  readonly line: LayoutLine;
}

/**
 * Flows the entire verbatim love letter into 4 balanced vertical columns arranged
 * left-to-right across the 4096x2048 wrapping paper texture with generous top/bottom
 * safe padding so NO line clips against the top folds or hides behind the 3D bow.
 */
function layoutLetterColumns(
  ctx: CanvasRenderingContext2D,
  fontSize: number,
  colCount: number,
  colWidth: number,
  padTop: number,
  usableHeight: number,
): { placements: ColumnPlacement[]; fits: boolean; overflow: number } {
  const lineHeight = fontSize * 1.38;
  const paraGap = fontSize * 0.56;
  const bodyFont = `500 ${fontSize}px ${EDITORIAL_SERIF_FONT}`;
  const italicFont = `italic 600 ${Math.round(fontSize * 1.12)}px ${EDITORIAL_SERIF_FONT}`;

  const allLines: LayoutLine[] = [];

  // Opening salutation (italic)
  for (const line of wrapParagraphWholeWords(ctx, LOVE_LETTER.salutation, colWidth, italicFont)) {
    allLines.push({
      text: line,
      italic: true,
      isSalutation: true,
      isClosing: false,
      isSignature: false,
      gapBefore: 0,
    });
  }

  // All verbatim body paragraphs (upright, clean spacing between paragraphs)
  LOVE_LETTER.paragraphs.forEach((para, pIdx) => {
    const wrapped = wrapParagraphWholeWords(ctx, para, colWidth, bodyFont);
    wrapped.forEach((line, lIdx) => {
      allLines.push({
        text: line,
        italic: false,
        isSalutation: false,
        isClosing: false,
        isSignature: false,
        gapBefore: lIdx === 0 ? (pIdx === 0 ? paraGap * 1.15 : paraGap) : 0,
      });
    });
  });

  // Closing & signature (italic, kept together!)
  allLines.push({
    text: LOVE_LETTER.closing,
    italic: true,
    isSalutation: false,
    isClosing: true,
    isSignature: false,
    gapBefore: paraGap * 1.25,
  });
  allLines.push({
    text: LOVE_LETTER.signature,
    italic: true,
    isSalutation: false,
    isClosing: false,
    isSignature: true,
    gapBefore: lineHeight * 0.12,
  });

  // Calculate total vertical height to balance columns harmoniously
  const totalHeight = allLines.reduce(
    (sum, item) => sum + item.gapBefore + lineHeight * (item.isSalutation || item.isSignature ? 1.12 : 1.0),
    0,
  );
  const targetColHeight = Math.min(usableHeight, Math.max(usableHeight * 0.86, totalHeight / colCount + lineHeight * 1.6));

  const placements: ColumnPlacement[] = [];
  let col = 0;
  let yCursor = 0;
  let overflow = 0;

  for (let i = 0; i < allLines.length; i += 1) {
    const item = allLines[i];
    if (!item) continue;
    const h = lineHeight * (item.isSalutation || item.isSignature ? 1.12 : 1.0);
    const needed = (yCursor === 0 ? 0 : item.gapBefore) + h;

    // Keep closing + signature together inside final column (avoid orphaned signature)
    const nextItem = allLines[i + 1];
    const extraForSign =
      item.isClosing && nextItem
        ? nextItem.gapBefore + lineHeight * 1.12
        : 0;

    if (yCursor > 0 && yCursor + needed + extraForSign > targetColHeight && col < colCount - 1) {
      col += 1;
      yCursor = 0;
    }

    const gap = yCursor === 0 ? 0 : item.gapBefore;
    if (yCursor + gap + h > usableHeight) {
      overflow += 1;
    }
    placements.push({
      col,
      y: padTop + yCursor + gap + h * 0.5,
      line: item,
    });
    yCursor += gap + h;
  }

  return {
    placements,
    fits: overflow === 0 && col === colCount - 1,
    overflow,
  };
}

/**
 * Generates a high-DPI 4096x2048 Canvas 2D editorial typography mask containing
 * the entire verbatim love letter from Rafi to Oishee arranged in 4 balanced
 * left-to-right columns around the 360° bouquet wrapping paper cone.
 */
export function createSecretPaperTextures(maxAnisotropy = 4): SecretPaperTextureBundle {
  // 4096x1024 (power-of-two, WebKit-safe) matches the exact physical circumference:height
  // ratio (~3.4–4.0:1) of the 3D bouquet cone so serif glyphs render 1:1 unstretched!
  const width = 4096;
  const height = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not acquire 2D canvas context for secret love letter paper');
  }

  ctx.clearRect(0, 0, width, height);

  const colCount = 4;
  const marginX = 96;
  const colGap = 118;
  const colWidth = (width - marginX * 2 - colGap * (colCount - 1)) / colCount;
  // Generous top & bottom safe margins so top folds & bottom 3D purple bow NEVER clip or overlap text
  const padTop = 62;
  const padBottom = 188;
  const usableHeight = height - padTop - padBottom;

  // Pick the largest crisp font size that fits cleanly across all 4 balanced columns with zero overflow
  let chosenSize = 24;
  let chosenPlacements: ColumnPlacement[] = [];
  for (let size = 34; size >= 15; size -= 1) {
    const res = layoutLetterColumns(ctx, size, colCount, colWidth, padTop, usableHeight);
    if (res.fits) {
      chosenSize = size;
      chosenPlacements = res.placements;
      break;
    }
    if (size === 15) {
      chosenSize = size;
      chosenPlacements = res.placements;
    }
  }

  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';

  const bodyFont = `500 ${chosenSize}px ${EDITORIAL_SERIF_FONT}`;
  const italicFont = `italic 600 ${Math.round(chosenSize * 1.12)}px ${EDITORIAL_SERIF_FONT}`;
  const signatureFont = `italic 700 ${Math.round(chosenSize * 1.18)}px ${EDITORIAL_SERIF_FONT}`;

  for (const p of chosenPlacements) {
    const x = marginX + p.col * (colWidth + colGap);
    if (p.line.isSignature) {
      ctx.font = signatureFont;
    } else if (p.line.italic) {
      ctx.font = italicFont;
    } else {
      ctx.font = bodyFont;
    }
    ctx.fillText(p.line.text, x, p.y);
  }

  // Delicate hairline vertical rule accents separating the 4 columns around the bouquet cone
  ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
  for (let c = 1; c < colCount; c += 1) {
    const rx = marginX + c * colWidth + (c - 0.5) * colGap;
    ctx.fillRect(rx - 1, padTop + 12, 2, usableHeight - 24);
  }

  // Subtle decorative horizontal hairline borders framing top & bottom safe margins
  ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.fillRect(marginX, padTop - 24, width - marginX * 2, 2);
  ctx.fillRect(marginX, height - padBottom + 22, width - marginX * 2, 2);

  const textMaskTex = new THREE.CanvasTexture(canvas);
  textMaskTex.colorSpace = THREE.NoColorSpace;
  textMaskTex.wrapS = THREE.RepeatWrapping;
  textMaskTex.wrapT = THREE.ClampToEdgeWrapping;
  textMaskTex.minFilter = THREE.LinearMipmapLinearFilter;
  textMaskTex.magFilter = THREE.LinearFilter;
  textMaskTex.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
  textMaskTex.generateMipmaps = true;
  textMaskTex.needsUpdate = true;

  // Delicate tactile matte cotton/crepe paper fiber grain
  const grainSize = 512;
  const gCanvas = document.createElement('canvas');
  gCanvas.width = grainSize;
  gCanvas.height = grainSize;
  const gCtx = gCanvas.getContext('2d');
  if (!gCtx) {
    throw new Error('Could not acquire 2D canvas context for paper grain');
  }
  const img = gCtx.createImageData(grainSize, grainSize);
  let seed = 9187;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 216 + Math.floor(rand() * 39);
    img.data[i] = v;
    img.data[i + 1] = v;
    img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  gCtx.putImageData(img, 0, 0);

  gCtx.strokeStyle = 'rgba(176, 152, 188, 0.14)';
  gCtx.lineWidth = 1;
  for (let y = -grainSize; y < grainSize * 2; y += 6) {
    gCtx.beginPath();
    gCtx.moveTo(0, y);
    gCtx.lineTo(grainSize, y + grainSize * 0.25);
    gCtx.stroke();
  }

  const paperGrainTex = new THREE.CanvasTexture(gCanvas);
  paperGrainTex.wrapS = THREE.RepeatWrapping;
  paperGrainTex.wrapT = THREE.RepeatWrapping;
  paperGrainTex.repeat.set(3, 3);
  paperGrainTex.needsUpdate = true;

  return {
    textMaskTex,
    paperGrainTex,
    dispose: () => {
      textMaskTex.dispose();
      paperGrainTex.dispose();
    },
  };
}
