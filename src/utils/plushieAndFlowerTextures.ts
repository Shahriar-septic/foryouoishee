import * as THREE from 'three';

export type PlushieKind =
  | 'rilakkuma'
  | 'korilakkuma'
  | 'chick'
  | 'bunny'
  | 'cat';

export type PurpleFlowerKind =
  | 'floatingLily'
  | 'lavender'
  | 'orchid'
  | 'wisteria'
  | 'iris'
  | 'lilac';

function makeCanvas(size = 512): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
} {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not acquire 2D canvas context for background sprite');
  }
  ctx.clearRect(0, 0, size, size);
  return { canvas, ctx };
}

function finalizeTexture(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function drawSoftHalo(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  rgbaInner: string,
): void {
  const g = ctx.createRadialGradient(cx, cy, radius * 0.1, cx, cy, radius);
  g.addColorStop(0, rgbaInner);
  g.addColorStop(0.55, rgbaInner.replace(/[\d.]+\)$/, '0.09)'));
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();
}

function drawPlushEllipse(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  topCol: string,
  midCol: string,
  darkCol: string,
  rimCol = 'rgba(255, 244, 224, 0.35)',
  rot = 0,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  const grad = ctx.createRadialGradient(-rx * 0.25, -ry * 0.35, Math.min(rx, ry) * 0.1, 0, 0, Math.max(rx, ry) * 1.15);
  grad.addColorStop(0, topCol);
  grad.addColorStop(0.62, midCol);
  grad.addColorStop(1, darkCol);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.lineWidth = 3;
  ctx.strokeStyle = rimCol;
  ctx.stroke();
  ctx.restore();
}

function drawBlush(ctx: CanvasRenderingContext2D, x: number, y: number, rx = 20, ry = 11): void {
  const g = ctx.createRadialGradient(x, y, 2, x, y, rx);
  g.addColorStop(0, 'rgba(255, 146, 178, 0.56)');
  g.addColorStop(1, 'rgba(255, 146, 178, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawRilakkuma(ctx: CanvasRenderingContext2D): void {
  drawSoftHalo(ctx, 256, 266, 215, 'rgba(220, 165, 98, 0.26)');

  // Ears
  drawPlushEllipse(ctx, 168, 128, 44, 42, '#c88d52', '#a86e39', '#6e431f', 'rgba(255,224,182,0.42)');
  drawPlushEllipse(ctx, 168, 130, 25, 24, '#f7d89c', '#e8b96a', '#c48f3e', 'rgba(255,245,214,0.35)');
  drawPlushEllipse(ctx, 344, 128, 44, 42, '#c88d52', '#a86e39', '#6e431f', 'rgba(255,224,182,0.42)');
  drawPlushEllipse(ctx, 344, 130, 25, 24, '#f7d89c', '#e8b96a', '#c48f3e', 'rgba(255,245,214,0.35)');

  // Little feet
  drawPlushEllipse(ctx, 206, 424, 34, 24, '#b87e45', '#935c2c', '#5f3717', 'rgba(255,224,182,0.22)', 0.15);
  drawPlushEllipse(ctx, 306, 424, 34, 24, '#b87e45', '#935c2c', '#5f3717', 'rgba(255,224,182,0.22)', -0.15);

  // Arms
  drawPlushEllipse(ctx, 150, 326, 36, 56, '#c4884c', '#9d6431', '#683e1c', 'rgba(255,224,182,0.32)', 0.55);
  drawPlushEllipse(ctx, 362, 326, 36, 56, '#c4884c', '#9d6431', '#683e1c', 'rgba(255,224,182,0.32)', -0.55);

  // Cozy plump body
  drawPlushEllipse(ctx, 256, 348, 96, 86, '#cb9054', '#a56b36', '#6b401e', 'rgba(255,224,182,0.40)');
  // Cream belly patch
  drawPlushEllipse(ctx, 256, 356, 56, 52, '#fff9ee', '#f6e7cb', '#dbc39b', 'rgba(255,255,255,0.45)');

  // Iconic wide cozy head
  drawPlushEllipse(ctx, 256, 212, 126, 102, '#d49a5d', '#ae723a', '#70441f', 'rgba(255,232,196,0.48)');

  // Cream muzzle
  drawPlushEllipse(ctx, 256, 232, 48, 36, '#fffdf7', '#f7ecd6', '#dec8a4', 'rgba(255,255,255,0.55)');

  // Blush cheeks
  drawBlush(ctx, 180, 224, 24, 13);
  drawBlush(ctx, 332, 224, 24, 13);

  // Calm round button eyes
  ctx.fillStyle = '#24140d';
  ctx.beginPath();
  ctx.arc(204, 200, 11.5, 0, Math.PI * 2);
  ctx.arc(308, 200, 11.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.82)';
  ctx.beginPath();
  ctx.arc(200, 196, 3.6, 0, Math.PI * 2);
  ctx.arc(304, 196, 3.6, 0, Math.PI * 2);
  ctx.fill();

  // Cute nose & calm gentle mouth
  ctx.fillStyle = '#2c180f';
  ctx.beginPath();
  ctx.ellipse(256, 221, 12, 8.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#331c12';
  ctx.lineWidth = 4.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(256, 229);
  ctx.lineTo(256, 238);
  ctx.moveTo(256, 238);
  ctx.quadraticCurveTo(240, 251, 229, 242);
  ctx.moveTo(256, 238);
  ctx.quadraticCurveTo(272, 251, 283, 242);
  ctx.stroke();

  // Tiny cozy yellow glowing heart held slightly over belly
  ctx.save();
  ctx.translate(256, 355);
  ctx.fillStyle = 'rgba(255, 224, 148, 0.85)';
  ctx.beginPath();
  ctx.moveTo(0, 12);
  ctx.bezierCurveTo(-18, -2, -20, -18, 0, -9);
  ctx.bezierCurveTo(20, -18, 18, -2, 0, 12);
  ctx.fill();
  ctx.restore();
}

function drawKorilakkuma(ctx: CanvasRenderingContext2D): void {
  drawSoftHalo(ctx, 256, 266, 212, 'rgba(255, 210, 232, 0.24)');

  // Cream ears with rosy pink inner
  drawPlushEllipse(ctx, 174, 130, 40, 39, '#ffffff', '#f3e8ec', '#c9b3be', 'rgba(255,232,245,0.52)');
  drawPlushEllipse(ctx, 174, 131, 22, 22, '#ffbfd6', '#f28eb6', '#cf6490', 'rgba(255,232,242,0.4)');
  drawPlushEllipse(ctx, 338, 130, 40, 39, '#ffffff', '#f3e8ec', '#c9b3be', 'rgba(255,232,245,0.52)');
  drawPlushEllipse(ctx, 338, 131, 22, 22, '#ffbfd6', '#f28eb6', '#cf6490', 'rgba(255,232,242,0.4)');

  // Feet & arms
  drawPlushEllipse(ctx, 210, 418, 30, 22, '#fffafd', '#eadce3', '#bea6b3', 'rgba(255,240,248,0.35)', 0.12);
  drawPlushEllipse(ctx, 302, 418, 30, 22, '#fffafd', '#eadce3', '#bea6b3', 'rgba(255,240,248,0.35)', -0.12);
  drawPlushEllipse(ctx, 158, 326, 32, 52, '#fffafc', '#eee0e7', '#c5aebc', 'rgba(255,240,248,0.42)', 0.58);
  drawPlushEllipse(ctx, 354, 326, 32, 52, '#fffafc', '#eee0e7', '#c5aebc', 'rgba(255,240,248,0.42)', -0.58);

  // Body
  drawPlushEllipse(ctx, 256, 344, 88, 82, '#ffffff', '#f4e8ee', '#cab4c0', 'rgba(255,236,248,0.5)');
  // Iconic sweet rose-red chest button
  ctx.save();
  ctx.fillStyle = '#e85b88';
  ctx.beginPath();
  ctx.arc(256, 314, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,220,235,0.85)';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = '#fff0f6';
  ctx.beginPath();
  ctx.arc(252, 311, 2.2, 0, Math.PI * 2);
  ctx.arc(260, 311, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Head
  drawPlushEllipse(ctx, 256, 212, 118, 98, '#ffffff', '#f6ebf0', '#cbb6c2', 'rgba(255,242,250,0.6)');
  drawPlushEllipse(ctx, 256, 232, 42, 32, '#ffffff', '#fff7fb', '#eedbe4', 'rgba(255,255,255,0.5)');

  drawBlush(ctx, 184, 224, 22, 12);
  drawBlush(ctx, 328, 224, 22, 12);

  // Eyes
  ctx.fillStyle = '#2a1622';
  ctx.beginPath();
  ctx.arc(208, 200, 10.5, 0, Math.PI * 2);
  ctx.arc(304, 200, 10.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(205, 196, 3.2, 0, Math.PI * 2);
  ctx.arc(301, 196, 3.2, 0, Math.PI * 2);
  ctx.fill();

  // Cute tiny nose & smile
  ctx.fillStyle = '#3a202f';
  ctx.beginPath();
  ctx.ellipse(256, 220, 9.5, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#3a202f';
  ctx.lineWidth = 4.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(256, 227);
  ctx.lineTo(256, 235);
  ctx.moveTo(256, 235);
  ctx.quadraticCurveTo(242, 246, 232, 238);
  ctx.moveTo(256, 235);
  ctx.quadraticCurveTo(270, 246, 280, 238);
  ctx.stroke();
}

function drawChick(ctx: CanvasRenderingContext2D): void {
  drawSoftHalo(ctx, 256, 276, 185, 'rgba(255, 214, 98, 0.25)');

  // Cute two top tuft hairs
  ctx.strokeStyle = '#2d1c0c';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(246, 134);
  ctx.quadraticCurveTo(232, 106, 240, 96);
  ctx.moveTo(266, 134);
  ctx.quadraticCurveTo(280, 104, 274, 96);
  ctx.stroke();

  // Little orange feet
  drawPlushEllipse(ctx, 218, 396, 26, 16, '#ffb25c', '#e6842c', '#aa520c', 'rgba(255,228,176,0.35)');
  drawPlushEllipse(ctx, 294, 396, 26, 16, '#ffb25c', '#e6842c', '#aa520c', 'rgba(255,228,176,0.35)');

  // Little stubby wings
  drawPlushEllipse(ctx, 136, 286, 28, 48, '#ffe97a', '#f2bf3c', '#bf8614', 'rgba(255,248,200,0.45)', 0.35);
  drawPlushEllipse(ctx, 376, 286, 28, 48, '#ffe97a', '#f2bf3c', '#bf8614', 'rgba(255,248,200,0.45)', -0.35);

  // Plump sunny round body
  drawPlushEllipse(ctx, 256, 266, 126, 128, '#fff29c', '#f5c742', '#bd8612', 'rgba(255,248,210,0.58)');

  drawBlush(ctx, 184, 274, 24, 14);
  drawBlush(ctx, 328, 274, 24, 14);

  // Button eyes
  ctx.fillStyle = '#24170c';
  ctx.beginPath();
  ctx.arc(204, 242, 11.5, 0, Math.PI * 2);
  ctx.arc(308, 242, 11.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(200, 238, 3.8, 0, Math.PI * 2);
  ctx.arc(304, 238, 3.8, 0, Math.PI * 2);
  ctx.fill();

  // Sweet beak
  drawPlushEllipse(ctx, 256, 270, 28, 18, '#ffbe6b', '#f28c2c', '#b85a10', 'rgba(255,232,190,0.55)');
  ctx.strokeStyle = '#91420a';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(234, 270);
  ctx.quadraticCurveTo(256, 278, 278, 270);
  ctx.stroke();
}

function drawBunny(ctx: CanvasRenderingContext2D): void {
  drawSoftHalo(ctx, 256, 276, 212, 'rgba(218, 178, 255, 0.24)');

  // Long floppy pastel ears
  drawPlushEllipse(ctx, 186, 128, 36, 92, '#fbf5ff', '#e4d4f2', '#b096c8', 'rgba(255,238,255,0.52)', -0.22);
  drawPlushEllipse(ctx, 188, 134, 18, 62, '#ffd0e6', '#eea2c8', '#c8729f', 'rgba(255,238,248,0.35)', -0.22);
  drawPlushEllipse(ctx, 326, 128, 36, 92, '#fbf5ff', '#e4d4f2', '#b096c8', 'rgba(255,238,255,0.52)', 0.22);
  drawPlushEllipse(ctx, 324, 134, 18, 62, '#ffd0e6', '#eea2c8', '#c8729f', 'rgba(255,238,248,0.35)', 0.22);

  // Body & paws
  drawPlushEllipse(ctx, 214, 422, 30, 22, '#faf4ff', '#dfd0ee', '#ac94c4', 'rgba(255,240,255,0.32)', 0.14);
  drawPlushEllipse(ctx, 298, 422, 30, 22, '#faf4ff', '#dfd0ee', '#ac94c4', 'rgba(255,240,255,0.32)', -0.14);
  drawPlushEllipse(ctx, 256, 356, 86, 78, '#ffffff', '#e6d8f4', '#b299cb', 'rgba(255,242,255,0.5)');
  drawPlushEllipse(ctx, 168, 336, 30, 48, '#fbf6ff', '#e4d4f2', '#b097c9', 'rgba(255,242,255,0.4)', 0.55);
  drawPlushEllipse(ctx, 344, 336, 30, 48, '#fbf6ff', '#e4d4f2', '#b097c9', 'rgba(255,242,255,0.4)', -0.55);

  // Chubby head
  drawPlushEllipse(ctx, 256, 236, 114, 92, '#ffffff', '#ecdef7', '#b69ece', 'rgba(255,246,255,0.58)');

  drawBlush(ctx, 186, 252, 24, 13);
  drawBlush(ctx, 326, 252, 24, 13);

  // Peaceful smiling eyes
  ctx.strokeStyle = '#321e42';
  ctx.lineWidth = 5.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(210, 232, 11, Math.PI * 1.15, Math.PI * 1.85);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(302, 232, 11, Math.PI * 1.15, Math.PI * 1.85);
  ctx.stroke();

  // Tiny pink heart nose & sweet mouth
  ctx.fillStyle = '#e878aa';
  ctx.beginPath();
  ctx.ellipse(256, 248, 8.5, 6.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#402652';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(256, 255);
  ctx.quadraticCurveTo(243, 267, 234, 260);
  ctx.moveTo(256, 255);
  ctx.quadraticCurveTo(269, 267, 278, 260);
  ctx.stroke();

  // Tiny glowing lilac heart held in front
  ctx.save();
  ctx.translate(256, 360);
  ctx.fillStyle = '#d898ff';
  ctx.beginPath();
  ctx.moveTo(0, 18);
  ctx.bezierCurveTo(-28, -2, -28, -26, 0, -12);
  ctx.bezierCurveTo(28, -26, 28, -2, 0, 18);
  ctx.fill();
  ctx.restore();
}

function drawCat(ctx: CanvasRenderingContext2D): void {
  drawSoftHalo(ctx, 256, 270, 206, 'rgba(192, 166, 248, 0.23)');

  // Cozy curled tail peeking behind right side
  ctx.strokeStyle = '#a997c9';
  ctx.lineWidth = 28;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(324, 386);
  ctx.bezierCurveTo(404, 392, 418, 308, 368, 288);
  ctx.stroke();

  // Triangular cat ears
  const drawEar = (x: number, flip: number) => {
    ctx.save();
    ctx.translate(x, 160);
    ctx.beginPath();
    ctx.moveTo(-42 * flip, 22);
    ctx.quadraticCurveTo(-18 * flip, -68, 8 * flip, -58);
    ctx.quadraticCurveTo(32 * flip, -26, 38 * flip, 22);
    ctx.closePath();
    const g = ctx.createLinearGradient(0, -60, 0, 22);
    g.addColorStop(0, '#f2ecff');
    g.addColorStop(1, '#b6a3d6');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = 'rgba(255,244,255,0.48)';
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-22 * flip, 10);
    ctx.quadraticCurveTo(-8 * flip, -36, 4 * flip, -30);
    ctx.quadraticCurveTo(18 * flip, -12, 22 * flip, 10);
    ctx.closePath();
    ctx.fillStyle = '#f2a4c8';
    ctx.fill();
    ctx.restore();
  };
  drawEar(176, 1);
  drawEar(336, -1);

  // Plump sleeping cat body
  drawPlushEllipse(ctx, 256, 348, 92, 80, '#f5effe', '#d6c6ee', '#9a84be', 'rgba(255,245,255,0.48)');
  drawPlushEllipse(ctx, 256, 362, 54, 46, '#ffffff', '#f5ecff', '#d8c8ef', 'rgba(255,255,255,0.35)');

  // Head
  drawPlushEllipse(ctx, 256, 228, 120, 96, '#faf6ff', '#dfd0f2', '#a38dc6', 'rgba(255,248,255,0.58)');

  drawBlush(ctx, 182, 244, 22, 12);
  drawBlush(ctx, 330, 244, 22, 12);

  // Sleepy happy closed curved eyes
  ctx.strokeStyle = '#332046';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(208, 224, 13, Math.PI * 0.12, Math.PI * 0.88);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(304, 224, 13, Math.PI * 0.12, Math.PI * 0.88);
  ctx.stroke();

  // Whiskers
  ctx.strokeStyle = 'rgba(72, 48, 98, 0.58)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(164, 238);
  ctx.lineTo(132, 232);
  ctx.moveTo(166, 250);
  ctx.lineTo(132, 254);
  ctx.moveTo(348, 238);
  ctx.lineTo(380, 232);
  ctx.moveTo(346, 250);
  ctx.lineTo(380, 254);
  ctx.stroke();

  // Rosy tiny nose & cat smile
  ctx.fillStyle = '#e87cb0';
  ctx.beginPath();
  ctx.arc(256, 238, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#332046';
  ctx.lineWidth = 3.8;
  ctx.beginPath();
  ctx.moveTo(256, 244);
  ctx.quadraticCurveTo(244, 258, 234, 249);
  ctx.moveTo(256, 244);
  ctx.quadraticCurveTo(268, 258, 278, 249);
  ctx.stroke();
}

function drawFloatingLily(ctx: CanvasRenderingContext2D): void {
  drawSoftHalo(ctx, 256, 256, 210, 'rgba(202, 122, 248, 0.34)');
  ctx.save();
  ctx.translate(256, 256);
  for (let i = 0; i < 6; i += 1) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 3);
    const g = ctx.createLinearGradient(0, -10, 0, -172);
    g.addColorStop(0, '#4f126b');
    g.addColorStop(0.45, '#b658e8');
    g.addColorStop(0.84, '#f0b8ff');
    g.addColorStop(1, '#ffffff');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.bezierCurveTo(-52, -48, -42, -132, 0, -176);
    ctx.bezierCurveTo(42, -132, 52, -48, 0, -8);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 224, 255, 0.48)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();
  }
  // Golden glowing stamen star center
  for (let s = 0; s < 6; s += 1) {
    const a = (s * Math.PI) / 3 + 0.25;
    ctx.strokeStyle = 'rgba(255, 232, 180, 0.78)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * 54, Math.sin(a) * 54);
    ctx.stroke();
    ctx.fillStyle = '#ffd26f';
    ctx.beginPath();
    ctx.arc(Math.cos(a) * 58, Math.sin(a) * 58, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawLavenderSprig(ctx: CanvasRenderingContext2D): void {
  drawSoftHalo(ctx, 256, 200, 190, 'rgba(154, 108, 255, 0.28)');

  // Slender arching stem
  ctx.strokeStyle = 'rgba(84, 174, 134, 0.85)';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(240, 476);
  ctx.quadraticCurveTo(256, 260, 268, 66);
  ctx.stroke();

  // Tiered whorls of royal-violet to soft-lilac florets
  for (let row = 0; row < 12; row += 1) {
    const t = row / 11;
    const y = 308 - t * 226;
    const x = 250 + Math.sin(t * 2.2) * 14;
    const spread = (1 - t * 0.62) * 34;
    const buds = row > 9 ? 2 : 4;
    for (let b = 0; b < buds; b += 1) {
      const bx = x + ((b / Math.max(1, buds - 1)) - 0.5) * spread * 2;
      const by = y + (b % 2 === 0 ? -6 : 6);
      const g = ctx.createRadialGradient(bx - 3, by - 4, 2, bx, by, 18);
      g.addColorStop(0, '#f2dcff');
      g.addColorStop(0.55, '#9d66f5');
      g.addColorStop(1, '#4c2094');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(bx, by, 13 * (1 - t * 0.22), 18 * (1 - t * 0.18), (bx - x) * 0.02, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawOrchid(ctx: CanvasRenderingContext2D): void {
  drawSoftHalo(ctx, 256, 256, 208, 'rgba(196, 98, 245, 0.34)');
  ctx.save();
  ctx.translate(256, 256);

  // Dorsal & lower sepals
  const sepals = [0, 2.38, -2.38];
  for (const ang of sepals) {
    ctx.save();
    ctx.rotate(ang);
    const g = ctx.createLinearGradient(0, 0, 0, -148);
    g.addColorStop(0, '#5a167a');
    g.addColorStop(0.6, '#b85ee8');
    g.addColorStop(1, '#f3d0ff');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, -82, 46, 78, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Broad graceful butterfly-winged lateral petals
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.scale(side, 1);
    const g = ctx.createRadialGradient(78, -24, 10, 86, -12, 128);
    g.addColorStop(0, '#fae0ff');
    g.addColorStop(0.5, '#c96ff5');
    g.addColorStop(1, '#6a2096');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(64, -108, 178, -96, 176, -8);
    ctx.bezierCurveTo(174, 72, 76, 86, 0, 12);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 224, 255, 0.45)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  // Sculptural velvet royal-purple lip with golden throat
  const lip = ctx.createRadialGradient(0, 24, 4, 0, 34, 62);
  lip.addColorStop(0, '#ffdc7d');
  lip.addColorStop(0.38, '#d948b8');
  lip.addColorStop(1, '#4c0b59');
  ctx.fillStyle = lip;
  ctx.beginPath();
  ctx.moveTo(0, -6);
  ctx.bezierCurveTo(-48, 8, -42, 74, 0, 82);
  ctx.bezierCurveTo(42, 74, 48, 8, 0, -6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawWisteria(ctx: CanvasRenderingContext2D): void {
  drawSoftHalo(ctx, 256, 236, 210, 'rgba(176, 126, 255, 0.28)');

  // Delicate hanging upper vine
  ctx.strokeStyle = 'rgba(92, 152, 122, 0.72)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(256, 12);
  ctx.quadraticCurveTo(252, 240, 258, 456);
  ctx.stroke();

  // Cascading layered lilac-to-violet raceme teardrops
  for (let row = 0; row < 15; row += 1) {
    const t = row / 14;
    const y = 52 + t * 392;
    const widthFactor = Math.sin(Math.pow(1 - t * 0.85, 0.8) * Math.PI * 0.92);
    const span = 18 + widthFactor * 98;
    const count = Math.max(2, Math.round(2 + widthFactor * 6));
    for (let i = 0; i < count; i += 1) {
      const f = count === 1 ? 0.5 : i / (count - 1);
      const x = 256 + (f - 0.5) * span * 2 + Math.sin(row * 1.9 + i) * 10;
      const py = y + Math.cos(i * 2.1 + row) * 8;
      const size = (1 - t * 0.38) * 26;
      const g = ctx.createLinearGradient(x, py - size * 0.6, x, py + size);
      g.addColorStop(0, t < 0.35 ? '#7c3aed' : '#b278ff');
      g.addColorStop(0.65, '#d8b4fe');
      g.addColorStop(1, '#fff4ff');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(x, py, size * 0.66, size, (f - 0.5) * 0.32, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawIris(ctx: CanvasRenderingContext2D): void {
  drawSoftHalo(ctx, 256, 250, 206, 'rgba(138, 86, 248, 0.32)');
  ctx.save();
  ctx.translate(256, 260);

  // Subtle emerald stem
  ctx.strokeStyle = 'rgba(72, 168, 124, 0.8)';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(0, 12);
  ctx.lineTo(0, 232);
  ctx.stroke();

  // Three upright luminous standards
  for (const ang of [-0.46, 0, 0.46]) {
    ctx.save();
    ctx.rotate(ang);
    const g = ctx.createLinearGradient(0, 0, 0, -172);
    g.addColorStop(0, '#3b157a');
    g.addColorStop(0.55, '#8b4ef2');
    g.addColorStop(1, '#dfc4ff');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-52, -56, -46, -158, 0, -178);
    ctx.bezierCurveTo(46, -158, 52, -56, 0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Three ruffled drooping amethyst falls with golden crests
  for (const ang of [-1.22, 0, 1.22]) {
    ctx.save();
    ctx.rotate(ang * 0.85);
    const g = ctx.createLinearGradient(0, 0, 0, 160);
    g.addColorStop(0, '#f0d8ff');
    g.addColorStop(0.28, '#7b2ce0');
    g.addColorStop(0.85, '#3b0e82');
    g.addColorStop(1, '#9d62f5');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, -4);
    ctx.bezierCurveTo(-66, 28, -68, 138, 0, 152);
    ctx.bezierCurveTo(68, 138, 66, 28, 0, -4);
    ctx.closePath();
    ctx.fill();

    // Signature golden iris beard
    ctx.fillStyle = '#ffd573';
    ctx.beginPath();
    ctx.ellipse(0, 44, 9, 28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function drawLilac(ctx: CanvasRenderingContext2D): void {
  drawSoftHalo(ctx, 256, 236, 204, 'rgba(208, 148, 255, 0.30)');

  // Lush conical panicle of tiny 4-petal star lilac florets
  const florets = 54;
  for (let i = 0; i < florets; i += 1) {
    const t = i / (florets - 1);
    const angle = i * 2.39996; // Golden angle packing!
    const y = 92 + t * 276;
    const coneR = (0.28 + 0.92 * Math.sin(t * Math.PI * 0.82)) * 108;
    const r = Math.sqrt((i % 7 + 1) / 7) * coneR;
    const x = 256 + Math.cos(angle) * r;
    const fy = y + Math.sin(angle) * r * 0.24;

    ctx.save();
    ctx.translate(x, fy);
    ctx.rotate(angle);
    const pLen = 19 + (i % 3) * 3;
    const pW = 9.5;
    for (let p = 0; p < 4; p += 1) {
      ctx.rotate(Math.PI / 2);
      const g = ctx.createRadialGradient(pLen * 0.5, 0, 1, pLen * 0.5, 0, pLen * 0.8);
      g.addColorStop(0, i % 3 === 0 ? '#ffffff' : '#f3d8ff');
      g.addColorStop(0.6, '#b876f2');
      g.addColorStop(1, '#682db0');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(pLen * 0.55, 0, pLen * 0.58, pW * 0.65, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#ffeeb8';
    ctx.beginPath();
    ctx.arc(0, 0, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

export function createPlushieTextures(): Record<PlushieKind, THREE.CanvasTexture> {
  const builders: Record<PlushieKind, (ctx: CanvasRenderingContext2D) => void> = {
    rilakkuma: drawRilakkuma,
    korilakkuma: drawKorilakkuma,
    chick: drawChick,
    bunny: drawBunny,
    cat: drawCat,
  };

  const out = {} as Record<PlushieKind, THREE.CanvasTexture>;
  (Object.keys(builders) as PlushieKind[]).forEach((key) => {
    const { canvas, ctx } = makeCanvas(512);
    builders[key](ctx);
    out[key] = finalizeTexture(canvas);
  });
  return out;
}

export function createPurpleFlowerTextures(): Record<PurpleFlowerKind, THREE.CanvasTexture> {
  const builders: Record<PurpleFlowerKind, (ctx: CanvasRenderingContext2D) => void> = {
    floatingLily: drawFloatingLily,
    lavender: drawLavenderSprig,
    orchid: drawOrchid,
    wisteria: drawWisteria,
    iris: drawIris,
    lilac: drawLilac,
  };

  const out = {} as Record<PurpleFlowerKind, THREE.CanvasTexture>;
  (Object.keys(builders) as PurpleFlowerKind[]).forEach((key) => {
    const { canvas, ctx } = makeCanvas(512);
    builders[key](ctx);
    out[key] = finalizeTexture(canvas);
  });
  return out;
}

export function createLoosePetalTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(128);
  const g = ctx.createLinearGradient(64, 112, 64, 16);
  g.addColorStop(0, 'rgba(130, 56, 212, 0.28)');
  g.addColorStop(0.55, 'rgba(198, 130, 255, 0.85)');
  g.addColorStop(1, 'rgba(255, 224, 255, 0.96)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(64, 116);
  ctx.bezierCurveTo(18, 86, 20, 32, 64, 12);
  ctx.bezierCurveTo(108, 32, 110, 86, 64, 116);
  ctx.closePath();
  ctx.fill();
  return finalizeTexture(canvas);
}
