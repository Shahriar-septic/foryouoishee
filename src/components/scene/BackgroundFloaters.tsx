import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  createLoosePetalTexture,
  createPurpleFlowerTextures,
  type PurpleFlowerKind,
} from '../../utils/plushieAndFlowerTextures';
import { KuromiModel3D, type KuromiVariant } from './KuromiModel3D';

interface SpriteNode {
  readonly pos: readonly [number, number, number];
  readonly scale: number;
  readonly baseRotZ: number;
  readonly rotY: number;
  readonly bobSpeed: number;
  readonly bobAmp: number;
  readonly swayAmp: number;
  readonly phase: number;
  readonly opacity: number;
  readonly atlasSlot: number;
}

const FLOWER_ORDER: readonly PurpleFlowerKind[] = [
  'floatingLily',
  'lavender',
  'orchid',
  'wisteria',
  'iris',
  'lilac',
];

/**
 * 7 stylized 3D Kuromi figures arranged in a FULL 360° celestial ring around the
 * bouquet so rotating left, right, or behind ALWAYS reveals a living 3D Kuromi world!
 */
const KUROMI_3D_PLACEMENTS: readonly {
  readonly id: string;
  readonly variant: KuromiVariant;
  readonly pos: readonly [number, number, number];
  readonly rot: readonly [number, number, number];
  readonly scale: number;
  readonly bobSpeed: number;
  readonly bobAmp: number;
  readonly spinAmp: number;
  readonly phase: number;
}[] = [
  // Cleanly spaced full 360° ring kept safely OUTSIDE the r=11.6 hero orbit sphere!
  { id: 'k-front-left', variant: 'classic', pos: [-4.8, 1.45, -5.2], rot: [0.04, 0.40, -0.08], scale: 0.88, bobSpeed: 0.48, bobAmp: 0.22, spinAmp: 0.16, phase: 0.0 },
  { id: 'k-front-right', variant: 'glasses', pos: [4.8, 1.40, -5.2], rot: [0.04, -0.40, 0.08], scale: 0.86, bobSpeed: 0.46, bobAmp: 0.22, spinAmp: 0.16, phase: 1.4 },
  { id: 'k-flank-right', variant: 'purple', pos: [15.4, -0.55, 2.4], rot: [0.04, -1.42, 0.08], scale: 1.06, bobSpeed: 0.44, bobAmp: 0.20, spinAmp: 0.14, phase: 2.5 },
  { id: 'k-flank-left', variant: 'glasses', pos: [-15.4, -0.50, 2.4], rot: [0.04, 1.42, -0.08], scale: 1.06, bobSpeed: 0.50, bobAmp: 0.20, spinAmp: 0.14, phase: 3.7 },
  { id: 'k-behind-left', variant: 'purple', pos: [-7.4, 1.75, 14.8], rot: [0.05, 2.68, -0.08], scale: 1.12, bobSpeed: 0.46, bobAmp: 0.24, spinAmp: 0.16, phase: 4.9 },
  { id: 'k-behind-right', variant: 'classic', pos: [7.4, 1.70, 14.6], rot: [0.04, -2.65, 0.08], scale: 1.12, bobSpeed: 0.42, bobAmp: 0.22, spinAmp: 0.16, phase: 5.6 },
  { id: 'k-crown-top', variant: 'classic', pos: [0.0, 6.25, -14.2], rot: [0.10, 0.0, 0.0], scale: 0.72, bobSpeed: 0.36, bobAmp: 0.18, spinAmp: 0.12, phase: 0.8 },
];

/** Builds a balanced 360° spherical ring of floating elements facing inward toward the center */
function build360Nodes(
  count: number,
  radiusMin: number,
  radiusMax: number,
  yMin: number,
  yMax: number,
  scaleMin: number,
  scaleMax: number,
  slots: number,
  seed: number,
  baseOpacity: number,
): SpriteNode[] {
  const nodes: SpriteNode[] = [];
  for (let i = 0; i < count; i += 1) {
    const f = (i + 0.5) * 1.6180339 + seed;
    const frac = (v: number) => v - Math.floor(v);
    const theta = (i / count) * Math.PI * 2 + (frac(f * 3.17) - 0.5) * 0.28;
    const rad = radiusMin + frac(f * 5.23) * (radiusMax - radiusMin);
    const y = yMin + frac(f * 7.41) * (yMax - yMin);
    const x = Math.cos(theta) * rad;
    const z = Math.sin(theta) * rad;
    // Face smoothly inward toward origin (0, 0, 0)
    const rotY = Math.atan2(-x, -z);
    nodes.push({
      pos: [x, y, z],
      scale: scaleMin + frac(f * 2.13) * (scaleMax - scaleMin),
      baseRotZ: (frac(f * 9.07) - 0.5) * 0.34,
      rotY,
      bobSpeed: 0.30 + frac(f * 4.09) * 0.30,
      bobAmp: 0.16 + frac(f * 6.31) * 0.20,
      swayAmp: 0.06 + frac(f * 8.13) * 0.06,
      phase: frac(f * 11.7) * Math.PI * 2,
      opacity: baseOpacity * (0.82 + 0.18 * frac(f * 1.91)),
      atlasSlot: i % slots,
    });
  }
  return nodes;
}

const CHARM_NODES: readonly SpriteNode[] = build360Nodes(18, 8.2, 13.8, -3.6, 5.2, 1.0, 1.95, 5, 1.7, 0.84);
const PURPLE_FLOWER_NODES: readonly SpriteNode[] = build360Nodes(32, 9.0, 15.8, -4.4, 6.2, 2.25, 3.85, 6, 4.3, 0.72);
const PETAL_COUNT = 120;
const AIR_LEAF_COUNT = 64;

function createAirLeafTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 192;
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('Could not create air leaf canvas');
  ctx.clearRect(0, 0, 128, 192);
  const g = ctx.createLinearGradient(64, 184, 64, 8);
  g.addColorStop(0, 'rgba(66, 128, 92, 0.25)');
  g.addColorStop(0.5, 'rgba(134, 206, 162, 0.86)');
  g.addColorStop(1, 'rgba(218, 248, 228, 0.96)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(64, 186);
  ctx.bezierCurveTo(14, 134, 16, 56, 64, 8);
  ctx.bezierCurveTo(112, 56, 114, 134, 64, 186);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(220, 255, 232, 0.55)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(64, 180);
  ctx.lineTo(64, 22);
  ctx.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function drawSkullIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  color: string,
  outlineColor: string,
  scale = 1,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  const glow = ctx.createRadialGradient(0, 0, 20, 0, 0, 175);
  glow.addColorStop(0, 'rgba(222, 136, 255, 0.36)');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 175, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = outlineColor;
  ctx.beginPath();
  ctx.ellipse(0, -18, 118, 96, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(-64, 48, 128, 72, 24);
  ctx.fill();

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -18, 102, 82, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(-50, 44, 100, 58, 18);
  ctx.fill();

  ctx.fillStyle = '#1b1124';
  ctx.beginPath();
  ctx.ellipse(-38, -14, 24, 30, -0.18, 0, Math.PI * 2);
  ctx.ellipse(38, -14, 24, 30, 0.18, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(0, 24, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-26, 70, 9, 34);
  ctx.fillRect(-4.5, 70, 9, 34);
  ctx.fillRect(17, 70, 9, 34);
  ctx.restore();
}

function drawKuromiHeartCharm(ctx: CanvasRenderingContext2D, cx: number, cy: number): void {
  ctx.save();
  ctx.translate(cx, cy);
  const glow = ctx.createRadialGradient(0, 0, 20, 0, 0, 175);
  glow.addColorStop(0, 'rgba(202, 128, 255, 0.38)');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 175, 0, Math.PI * 2);
  ctx.fill();

  const grad = ctx.createLinearGradient(0, -100, 0, 120);
  grad.addColorStop(0, '#ffacd6');
  grad.addColorStop(0.55, '#c074ff');
  grad.addColorStop(1, '#5e24a4');
  ctx.fillStyle = grad;
  ctx.strokeStyle = 'rgba(255, 236, 255, 0.9)';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(0, 108);
  ctx.bezierCurveTo(-152, 16, -156, -124, 0, -56);
  ctx.bezierCurveTo(156, -124, 152, 16, 0, 108);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawKuromiStickerHead(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  withGlasses: boolean,
): void {
  ctx.save();
  ctx.translate(cx, cy);

  const glow = ctx.createRadialGradient(0, 0, 40, 0, 0, 230);
  glow.addColorStop(0, 'rgba(200, 118, 255, 0.28)');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 230, 0, Math.PI * 2);
  ctx.fill();

  const drawHoodShape = (pad: number, fill: string) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.ellipse(0, 32, 158 + pad, 130 + pad, 0, 0, Math.PI * 2);
    ctx.fill();
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s * (70 + pad * 0.4), -36);
      ctx.lineTo(s * (198 + pad), -178 - pad);
      ctx.lineTo(s * (152 + pad), 12);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.arc(s * (198 + pad * 0.8), -174 - pad * 0.7, 26 + pad * 0.45, 0, Math.PI * 2);
      ctx.fill();
    }
  };
  drawHoodShape(14, 'rgba(238, 218, 255, 0.84)');
  drawHoodShape(0, '#18131f');

  ctx.fillStyle = '#fcf8ff';
  ctx.beginPath();
  ctx.ellipse(0, 62, 122, 86, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#18131f';
  ctx.beginPath();
  ctx.moveTo(-42, -16);
  ctx.lineTo(0, 24);
  ctx.lineTo(42, -16);
  ctx.closePath();
  ctx.fill();

  drawSkullIcon(ctx, 0, -40, '#ff8cc4', '#261b30', 0.44);

  ctx.fillStyle = 'rgba(255, 148, 198, 0.72)';
  ctx.beginPath();
  ctx.ellipse(-74, 88, 22, 12, 0, 0, Math.PI * 2);
  ctx.ellipse(74, 88, 22, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#18121f';
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(s * 54, 58, 16, 22, s * 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(s * 54 - 4, 50, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#18121f';
    ctx.strokeStyle = '#18121f';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(s * 64, 44);
    ctx.lineTo(s * 82, 32);
    ctx.stroke();
  }

  ctx.fillStyle = '#ff88c0';
  ctx.beginPath();
  ctx.ellipse(0, 82, 13, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  if (withGlasses) {
    ctx.strokeStyle = '#1d1426';
    ctx.lineWidth = 8;
    ctx.fillStyle = 'rgba(236, 220, 255, 0.24)';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(s * 54, 58, 40, 32, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(-14, 56);
    ctx.lineTo(14, 56);
    ctx.stroke();
  }
  ctx.restore();
}

function createKuromiCharmAtlas(): THREE.CanvasTexture {
  const cell = 512;
  const cols = 3;
  const rows = 2;
  const canvas = document.createElement('canvas');
  canvas.width = cell * cols;
  canvas.height = cell * rows;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not build Kuromi charm atlas');
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  drawSkullIcon(ctx, 256, 256, '#ff8cc4', '#261a30', 1.0);
  drawSkullIcon(ctx, 512 + 256, 256, '#cfa0ff', '#28173c', 1.0);
  drawKuromiHeartCharm(ctx, 1024 + 256, 256);
  drawKuromiStickerHead(ctx, 256, 512 + 256, true);
  drawKuromiStickerHead(ctx, 512 + 256, 512 + 256, false);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = 4;
  tex.flipY = true;
  tex.needsUpdate = true;
  return tex;
}

function packTexturesIntoGrid(textures: readonly THREE.CanvasTexture[]): THREE.CanvasTexture {
  const cell = 512;
  const cols = 3;
  const rows = 2;
  const canvas = document.createElement('canvas');
  canvas.width = cell * cols;
  canvas.height = cell * rows;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not build sprite atlas');
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  textures.forEach((t, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    ctx.drawImage(t.image as HTMLCanvasElement, col * cell, row * cell, cell, cell);
  });

  const atlas = new THREE.CanvasTexture(canvas);
  atlas.colorSpace = THREE.SRGBColorSpace;
  atlas.minFilter = THREE.LinearMipmapLinearFilter;
  atlas.magFilter = THREE.LinearFilter;
  atlas.anisotropy = 4;
  atlas.flipY = true;
  atlas.needsUpdate = true;
  return atlas;
}

function buildBatchedSpriteGeometry(nodes: readonly SpriteNode[]): THREE.BufferGeometry {
  const cols = 3;
  const rows = 2;
  const pos: number[] = [];
  const uv: number[] = [];
  const center: number[] = [];
  const anim0: number[] = [];
  const anim1: number[] = [];
  const idx: number[] = [];

  nodes.forEach((n, i) => {
    const col = n.atlasSlot % cols;
    const row = Math.floor(n.atlasSlot / cols);
    const pad = 0.006;
    const u0 = col / cols + pad;
    const u1 = (col + 1) / cols - pad;
    const v1 = 1 - row / rows - pad;
    const v0 = 1 - (row + 1) / rows + pad;

    const corners: readonly [number, number, number, number][] = [
      [-0.5, -0.5, u0, v0],
      [0.5, -0.5, u1, v0],
      [-0.5, 0.5, u0, v1],
      [0.5, 0.5, u1, v1],
    ];
    const base = i * 4;
    for (const [cx, cy, cu, cv] of corners) {
      pos.push(cx, cy, 0);
      uv.push(cu, cv);
      center.push(n.pos[0], n.pos[1], n.pos[2]);
      anim0.push(n.bobSpeed, n.bobAmp, n.swayAmp, n.rotY);
      anim1.push(n.baseRotZ, n.phase, n.opacity, n.scale);
    }
    idx.push(base, base + 1, base + 2, base + 2, base + 1, base + 3);
  });

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('aCenter', new THREE.Float32BufferAttribute(center, 3));
  g.setAttribute('aAnim0', new THREE.Float32BufferAttribute(anim0, 4));
  g.setAttribute('aAnim1', new THREE.Float32BufferAttribute(anim1, 4));
  g.setIndex(idx);
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 22);
  return g;
}

const SPRITE_VERTEX_SHADER = /* glsl */ `
  attribute vec3 aCenter;
  attribute vec4 aAnim0;
  attribute vec4 aAnim1;

  uniform float uTime;
  uniform float uReducedMotion;

  varying vec2 vUv;
  varying float vOpacity;

  void main() {
    float bobSpeed = aAnim0.x;
    float bobAmp = aAnim0.y;
    float swayAmp = aAnim0.z;
    float facingRotY = aAnim0.w;

    float baseRotZ = aAnim1.x;
    float phase = aAnim1.y;
    float nodeOpacity = aAnim1.z;
    float nodeScale = aAnim1.w;

    float motionAmt = 1.0 - uReducedMotion;
    float bob = motionAmt * sin(uTime * bobSpeed + phase) * bobAmp;
    float rotZ = baseRotZ + motionAmt * sin(uTime * bobSpeed * 0.78 + phase) * swayAmp;
    float rotY = facingRotY + motionAmt * sin(uTime * 0.28 + phase) * 0.14;

    vec2 p = position.xy * nodeScale;
    float cz = cos(rotZ);
    float sz = sin(rotZ);
    vec2 rp = vec2(p.x * cz - p.y * sz, p.x * sz + p.y * cz);

    float cy = cos(rotY);
    float sy = sin(rotY);
    vec3 worldOffset = vec3(rp.x * cy, rp.y, -rp.x * sy);

    gl_Position = projectionMatrix * modelViewMatrix * vec4(aCenter + vec3(0.0, bob, 0.0) + worldOffset, 1.0);
    vUv = uv;
    vOpacity = nodeOpacity;
  }
`;

const SPRITE_FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uAtlas;
  uniform float uMasterOpacity;

  varying vec2 vUv;
  varying float vOpacity;

  void main() {
    vec4 tex = texture2D(uAtlas, vUv);
    if (tex.a < 0.01) discard;
    gl_FragColor = vec4(tex.rgb, tex.a * vOpacity * uMasterOpacity);
  }
`;

const SKY_DOME_VERTEX_SHADER = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

/**
 * TRUE SEAMLESS 360° SPHERICAL 3D WORLD SKY DOME!
 * Rotating left, right, behind, up, or down ALWAYS reveals continuous dreamy
 * royal-purple Kuromi sky, amethyst argyle weave, twinkling stars, and the
 * user's uploaded Kuromi pattern wrapped smoothly around the horizon — ZERO black bars!
 */
const SKY_DOME_FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uPatternTex;
  uniform float uHasPattern;
  uniform float uTime;
  uniform float uReducedMotion;

  varying vec3 vDir;

  void main() {
    vec3 d = normalize(vDir);
    float elev = d.y; // -1 bottom -> 0 horizon -> +1 zenith
    float lon = atan(d.z, d.x) / (2.0 * 3.14159265) + 0.5; // seamless [0, 1]
    float lat = elev * 0.5 + 0.5;

    // Rich dark royal-amethyst linear sky (so blush flowers & silver/pink paper POP luxuriously!)
    vec3 cZenith = vec3(0.032, 0.008, 0.072);
    vec3 cHorizon = vec3(0.095, 0.028, 0.168);
    vec3 cBlushGlow = vec3(0.165, 0.048, 0.205);
    vec3 cGround = vec3(0.036, 0.010, 0.075);

    vec3 col = elev >= 0.0
      ? mix(cHorizon, cZenith, smoothstep(0.0, 0.85, elev))
      : mix(cHorizon, cGround, smoothstep(0.0, 0.82, -elev));

    // Soft rolling ethereal 3D violet-rose cloud bands drifting around the entire sphere
    float drift = (1.0 - uReducedMotion) * uTime * 0.014;
    float cloud = sin((lon + drift) * 18.84 + sin(lat * 9.0) * 1.1) * 0.5 + 0.5;
    float cloudBand = exp(-abs(elev + 0.06) * 3.6) * cloud;
    col = mix(col, cBlushGlow, cloudBand * 0.42);

    // Subtle gothic-cute seamless diamond argyle weave across the sky dome
    vec2 tile = fract(vec2(lon * 24.0, lat * 14.0));
    float diamond = abs(tile.x - 0.5) + abs(tile.y - 0.5);
    float argyle = smoothstep(0.45, 0.50, diamond) * 0.042;
    col += vec3(0.24, 0.09, 0.36) * argyle;

    // Blend the user's exact uploaded Kuromi pattern seamlessly around the 360° mid-horizon!
    if (uHasPattern > 0.5) {
      vec2 patUv = vec2(lon * 6.0, (elev + 0.55) * 1.25);
      vec3 rawPat = texture2D(uPatternTex, patUv).rgb;
      float luma = dot(rawPat, vec3(0.299, 0.587, 0.114));
      vec3 tinted = mix(vec3(0.03, 0.008, 0.06), vec3(0.26, 0.11, 0.38), luma);
      float pinkness = clamp((rawPat.r - rawPat.g) * 1.4, 0.0, 1.0);
      tinted = mix(tinted, vec3(0.38, 0.14, 0.28), pinkness * 0.58);
      float horizonMask = smoothstep(-0.62, -0.05, elev) * (1.0 - smoothstep(0.32, 0.72, elev));
      col = mix(col, tinted, horizonMask * 0.28);
    }

    // Gentle 360° twinkling lavender & pearl stars around the whole sky sphere
    vec2 cell = floor(vec2(lon * 48.0, lat * 26.0));
    vec2 sub = fract(vec2(lon * 48.0, lat * 26.0)) - 0.5;
    float h = fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5453);
    if (h > 0.88) {
      float twinkle = 0.45 + 0.55 * sin(uTime * (1.0 + h * 1.8) * (1.0 - uReducedMotion) + h * 62.8);
      float star = exp(-length(sub) * 15.0) * twinkle;
      col += vec3(0.85, 0.65, 1.0) * star * 0.48;
    }

    gl_FragColor = vec4(col, 1.0);
  }
`;

const GLOSSY_CARD_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const GLOSSY_CARD_FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uTex;
  uniform float uOpacity;
  uniform float uReady;
  varying vec2 vUv;

  void main() {
    if (uReady < 0.5) discard;
    // Soft rounded pillow-card corners with delicate glowing lilac border
    vec2 p = abs(vUv - 0.5) * 2.0;
    float d = length(max(p - vec2(0.76, 0.86), 0.0)) - 0.14;
    if (d > 0.0) discard;
    float edgeGlow = smoothstep(-0.045, 0.0, d);
    float alphaMask = 1.0 - smoothstep(-0.02, 0.005, d);

    vec3 texCol = texture2D(uTex, vUv).rgb;
    vec3 rim = vec3(0.95, 0.80, 1.0);
    vec3 col = mix(texCol, rim, edgeGlow * 0.72);
    gl_FragColor = vec4(col, alphaMask * 0.90 * uOpacity);
  }
`;

interface BackgroundFloatersProps {
  readonly opacityRef: React.MutableRefObject<number>;
  readonly paused: boolean;
  readonly reducedMotion: boolean;
}

export function BackgroundFloaters({
  opacityRef,
  paused,
  reducedMotion,
}: BackgroundFloatersProps) {
  const petalsRef = useRef<THREE.InstancedMesh | null>(null);
  const petalMatRef = useRef<THREE.MeshBasicMaterial | null>(null);
  const airLeavesRef = useRef<THREE.InstancedMesh | null>(null);
  const airLeafMatRef = useRef<THREE.MeshBasicMaterial | null>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const timeRef = useRef(0);
  const patternLoadedRef = useRef(false);
  const glossyRefLoadedRef = useRef(false);
  const cardRefs = useRef<(THREE.Mesh | null)[]>([]);

  const { charmAtlas, flowerAtlas, loosePetalTex, airLeafTex, patternTex, glossyRefTex } = useMemo(() => {
    const fDict = createPurpleFlowerTextures();
    const fAtlas = packTexturesIntoGrid(FLOWER_ORDER.map((k) => fDict[k]));
    Object.values(fDict).forEach((t) => t.dispose());

    const loader = new THREE.TextureLoader();
    const pTex = loader.load('/textures/kuromi-pattern.jpg', (loaded) => {
      loaded.wrapS = THREE.RepeatWrapping;
      loaded.wrapT = THREE.RepeatWrapping;
      loaded.colorSpace = THREE.SRGBColorSpace;
      loaded.needsUpdate = true;
      patternLoadedRef.current = true;
    });
    pTex.wrapS = THREE.RepeatWrapping;
    pTex.wrapT = THREE.RepeatWrapping;

    const gTex = loader.load('/textures/kuromi-glossy-ref.jpg', (loaded) => {
      loaded.colorSpace = THREE.SRGBColorSpace;
      loaded.minFilter = THREE.LinearMipmapLinearFilter;
      loaded.magFilter = THREE.LinearFilter;
      loaded.needsUpdate = true;
      glossyRefLoadedRef.current = true;
    });

    return {
      charmAtlas: createKuromiCharmAtlas(),
      flowerAtlas: fAtlas,
      loosePetalTex: createLoosePetalTexture(),
      airLeafTex: createAirLeafTexture(),
      patternTex: pTex,
      glossyRefTex: gTex,
    };
  }, []);

  const charmGeo = useMemo(() => buildBatchedSpriteGeometry(CHARM_NODES), []);
  const flowerGeo = useMemo(() => buildBatchedSpriteGeometry(PURPLE_FLOWER_NODES), []);
  const petalGeo = useMemo(() => new THREE.PlaneGeometry(0.32, 0.38), []);
  const airLeafGeo = useMemo(() => new THREE.PlaneGeometry(0.36, 0.56), []);
  const glossyCardGeo = useMemo(() => new THREE.PlaneGeometry(2.05, 3.65), []);
  // Huge seamless sphere enclosing the entire 3D camera orbit — ZERO black bars ever!
  const skyDomeGeo = useMemo(() => new THREE.SphereGeometry(48, 48, 32), []);

  const glossyCardMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: GLOSSY_CARD_VERTEX_SHADER,
        fragmentShader: GLOSSY_CARD_FRAGMENT_SHADER,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        uniforms: {
          uTex: { value: glossyRefTex },
          uOpacity: { value: 0 },
          uReady: { value: 0 },
        },
      }),
    [glossyRefTex],
  );

  const skyDomeMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: SKY_DOME_VERTEX_SHADER,
        fragmentShader: SKY_DOME_FRAGMENT_SHADER,
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: {
          uPatternTex: { value: patternTex },
          uHasPattern: { value: 0.0 },
          uTime: { value: 0 },
          uReducedMotion: { value: reducedMotion ? 1.0 : 0.0 },
        },
      }),
    [patternTex],
  );

  const charmMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: SPRITE_VERTEX_SHADER,
        fragmentShader: SPRITE_FRAGMENT_SHADER,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        uniforms: {
          uAtlas: { value: charmAtlas },
          uTime: { value: 0 },
          uMasterOpacity: { value: 0 },
          uReducedMotion: { value: reducedMotion ? 1.0 : 0.0 },
        },
      }),
    [charmAtlas],
  );

  const flowerMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: SPRITE_VERTEX_SHADER,
        fragmentShader: SPRITE_FRAGMENT_SHADER,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        uniforms: {
          uAtlas: { value: flowerAtlas },
          uTime: { value: 0 },
          uMasterOpacity: { value: 0 },
          uReducedMotion: { value: reducedMotion ? 1.0 : 0.0 },
        },
      }),
    [flowerAtlas],
  );

  // Multi-directional drifting air petals: left->right, right->left, up, and down!
  const petalSeeds = useMemo(() => {
    const arr: {
      x: number;
      y: number;
      z: number;
      vx: number;
      vy: number;
      rotSpeed: number;
      phase: number;
      scale: number;
    }[] = [];
    for (let i = 0; i < PETAL_COUNT; i += 1) {
      const f = (i + 0.37) * 1.6180339;
      const frac = (v: number) => v - Math.floor(v);
      const dirMode = i % 4; // 0: L->R, 1: R->L, 2: down, 3: up
      arr.push({
        x: (frac(f * 3.17) - 0.5) * 24.0,
        y: (frac(f * 7.41) - 0.5) * 14.0,
        z: (frac(f * 5.23) - 0.5) * 22.0,
        vx: dirMode === 0 ? 0.65 + frac(f * 2.1) * 0.55 : dirMode === 1 ? -(0.65 + frac(f * 2.1) * 0.55) : (frac(f * 4.1) - 0.5) * 0.25,
        vy: dirMode === 2 ? -(0.45 + frac(f * 2.9) * 0.38) : dirMode === 3 ? 0.45 + frac(f * 2.9) * 0.38 : (frac(f * 3.3) - 0.5) * 0.22,
        rotSpeed: (frac(f * 9.07) - 0.5) * 1.25,
        phase: frac(f * 11.7) * Math.PI * 2,
        scale: 0.62 + frac(f * 8.13) * 0.92,
      });
    }
    return arr;
  }, []);

  // Multi-directional floating background bloom leaves sweeping left/right/up/down in the air!
  const airLeafSeeds = useMemo(() => {
    const arr: {
      x: number;
      y: number;
      z: number;
      vx: number;
      vy: number;
      rotSpeed: number;
      phase: number;
      scale: number;
    }[] = [];
    for (let i = 0; i < AIR_LEAF_COUNT; i += 1) {
      const f = (i + 0.61) * 1.4142135;
      const frac = (v: number) => v - Math.floor(v);
      const dirMode = i % 4;
      // Keep central bouquet corridor slightly clearer so leaves gracefully frame the air around it
      const sideSign = i % 2 === 0 ? 1 : -1;
      arr.push({
        x: sideSign * (3.6 + frac(f * 3.71) * 10.5),
        y: (frac(f * 6.19) - 0.5) * 12.5,
        z: -11.0 + frac(f * 4.83) * 19.0,
        vx: dirMode === 0 ? 0.55 + frac(f * 1.9) * 0.45 : dirMode === 1 ? -(0.55 + frac(f * 1.9) * 0.45) : (frac(f * 3.1) - 0.5) * 0.2,
        vy: dirMode === 2 ? -(0.38 + frac(f * 2.5) * 0.34) : dirMode === 3 ? 0.38 + frac(f * 2.5) * 0.34 : (frac(f * 2.7) - 0.5) * 0.18,
        rotSpeed: (frac(f * 8.43) - 0.5) * 0.85,
        phase: frac(f * 10.3) * Math.PI * 2,
        scale: 0.72 + frac(f * 7.21) * 0.95,
      });
    }
    return arr;
  }, []);

  useEffect(() => {
    return () => {
      charmAtlas.dispose();
      flowerAtlas.dispose();
      loosePetalTex.dispose();
      airLeafTex.dispose();
      patternTex.dispose();
      glossyRefTex.dispose();
      charmGeo.dispose();
      flowerGeo.dispose();
      petalGeo.dispose();
      airLeafGeo.dispose();
      glossyCardGeo.dispose();
      skyDomeGeo.dispose();
      skyDomeMat.dispose();
      charmMat.dispose();
      flowerMat.dispose();
      glossyCardMat.dispose();
    };
  }, [
    charmAtlas,
    flowerAtlas,
    loosePetalTex,
    airLeafTex,
    patternTex,
    glossyRefTex,
    charmGeo,
    flowerGeo,
    petalGeo,
    airLeafGeo,
    glossyCardGeo,
    skyDomeGeo,
    skyDomeMat,
    charmMat,
    flowerMat,
    glossyCardMat,
  ]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    if (!paused && !reducedMotion) {
      timeRef.current += dt;
    }
    const t = timeRef.current;
    const masterOp = opacityRef.current;
    const redF = reducedMotion ? 1.0 : 0.0;

    if (skyDomeMat.uniforms.uTime) skyDomeMat.uniforms.uTime.value = t;
    if (skyDomeMat.uniforms.uReducedMotion) skyDomeMat.uniforms.uReducedMotion.value = redF;
    if (skyDomeMat.uniforms.uHasPattern)
      skyDomeMat.uniforms.uHasPattern.value = patternLoadedRef.current ? 1.0 : 0.0;

    if (charmMat.uniforms.uTime) charmMat.uniforms.uTime.value = t;
    if (charmMat.uniforms.uMasterOpacity) charmMat.uniforms.uMasterOpacity.value = masterOp;
    if (charmMat.uniforms.uReducedMotion) charmMat.uniforms.uReducedMotion.value = redF;

    if (flowerMat.uniforms.uTime) flowerMat.uniforms.uTime.value = t;
    if (flowerMat.uniforms.uMasterOpacity) flowerMat.uniforms.uMasterOpacity.value = masterOp;
    if (flowerMat.uniforms.uReducedMotion) flowerMat.uniforms.uReducedMotion.value = redF;

    if (glossyCardMat.uniforms.uOpacity) glossyCardMat.uniforms.uOpacity.value = masterOp;
    if (glossyCardMat.uniforms.uReady)
      glossyCardMat.uniforms.uReady.value = glossyRefLoadedRef.current ? 1.0 : 0.0;

    cardRefs.current.forEach((m, idx) => {
      if (!m || reducedMotion) return;
      const baseY = idx === 2 ? 1.55 : 2.35;
      m.position.y = baseY + Math.sin(t * 0.38 + idx * 1.9) * 0.22;
    });

    if (petalsRef.current && petalMatRef.current) {
      petalMatRef.current.opacity = 0.78 * masterOp;
      const wrapCoord = (val: number, span: number) => ((val + span * 0.5) % span + span) % span - span * 0.5;
      for (let i = 0; i < PETAL_COUNT; i += 1) {
        const p = petalSeeds[i];
        if (!p) continue;
        const m = reducedMotion ? 0 : t;
        const x = wrapCoord(p.x + m * p.vx + Math.sin(m * 0.7 + p.phase) * 0.45, 24.0);
        const y = wrapCoord(p.y + m * p.vy + Math.cos(m * 0.6 + p.phase) * 0.35, 14.0);
        dummy.position.set(x, y, p.z);
        dummy.rotation.set(
          p.phase + m * p.rotSpeed * 0.7,
          p.phase + m * p.rotSpeed * 0.5,
          p.phase + m * p.rotSpeed,
        );
        dummy.scale.setScalar(p.scale);
        dummy.updateMatrix();
        petalsRef.current.setMatrixAt(i, dummy.matrix);
      }
      petalsRef.current.instanceMatrix.needsUpdate = true;
    }

    if (airLeavesRef.current && airLeafMatRef.current) {
      airLeafMatRef.current.opacity = 0.74 * masterOp;
      const wrapCoord = (val: number, span: number) => ((val + span * 0.5) % span + span) % span - span * 0.5;
      for (let i = 0; i < AIR_LEAF_COUNT; i += 1) {
        const l = airLeafSeeds[i];
        if (!l) continue;
        const m = reducedMotion ? 0 : t;
        const x = wrapCoord(l.x + m * l.vx + Math.sin(m * 0.55 + l.phase) * 0.5, 28.0);
        const y = wrapCoord(l.y + m * l.vy + Math.cos(m * 0.5 + l.phase) * 0.4, 14.0);
        dummy.position.set(x, y, l.z);
        dummy.rotation.set(
          l.phase + m * l.rotSpeed * 0.45,
          l.phase + m * l.rotSpeed * 0.65,
          l.phase + m * l.rotSpeed,
        );
        dummy.scale.setScalar(l.scale);
        dummy.updateMatrix();
        airLeavesRef.current.setMatrixAt(i, dummy.matrix);
      }
      airLeavesRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group name="kuromi-360-world">
      {/* Seamless 360° purple Kuromi spherical world sky dome (ZERO black bars from any angle!) */}
      <mesh geometry={skyDomeGeo} material={skyDomeMat} renderOrder={-30} />

      {/* 360° ring of 32 floating purple botanicals (wisteria, orchids, lavender, irises, lilacs, lilies) */}
      <mesh geometry={flowerGeo} material={flowerMat} frustumCulled={false} renderOrder={-14} />

      {/* 360° ring of 18 Kuromi skulls, hearts & die-cut sticker cameos */}
      <mesh geometry={charmGeo} material={charmMat} frustumCulled={false} renderOrder={-12} />

      {/* 3 floating rounded glossy lilac keepsake cards well outside camera orbit radius */}
      {[
        { pos: [-8.6, 2.35, -10.8] as const, rot: [0.04, 0.52, -0.06] as const },
        { pos: [8.6, 2.35, -10.8] as const, rot: [0.04, -0.52, 0.06] as const },
        { pos: [0.0, 1.55, 18.2] as const, rot: [0.06, Math.PI, -0.04] as const },
      ].map((card, idx) => (
        <mesh
          key={`glossy-card-${idx}`}
          ref={(el) => {
            cardRefs.current[idx] = el;
          }}
          geometry={glossyCardGeo}
          material={glossyCardMat}
          position={card.pos}
          rotation={card.rot}
          scale={0.86}
          renderOrder={-13}
        />
      ))}

      {/* Full 360° celestial ring of 7 real 3D Kuromi figures! */}
      {KUROMI_3D_PLACEMENTS.map((k) => (
        <KuromiModel3D
          key={k.id}
          variant={k.variant}
          position={k.pos}
          rotation={k.rot}
          scale={k.scale}
          bobSpeed={k.bobSpeed}
          bobAmp={k.bobAmp}
          spinAmp={k.spinAmp}
          phase={k.phase}
          opacityRef={opacityRef}
          paused={paused}
          reducedMotion={reducedMotion}
        />
      ))}

      {/* 120 multi-directional drifting purple/white petals flowing L->R, R->L, up & down */}
      <instancedMesh
        ref={petalsRef}
        args={[petalGeo, undefined, PETAL_COUNT]}
        frustumCulled={false}
        renderOrder={-11}
      >
        <meshBasicMaterial
          ref={petalMatRef}
          map={loosePetalTex}
          transparent
          opacity={0}
          depthWrite={false}
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
        />
      </instancedMesh>

      {/* 64 floating detached bloom leaves gliding gracefully through the air around the bouquet */}
      <instancedMesh
        ref={airLeavesRef}
        args={[airLeafGeo, undefined, AIR_LEAF_COUNT]}
        frustumCulled={false}
        renderOrder={-10}
      >
        <meshBasicMaterial
          ref={airLeafMatRef}
          map={airLeafTex}
          transparent
          opacity={0}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </instancedMesh>
    </group>
  );
}
