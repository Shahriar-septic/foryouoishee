import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

/**
 * Multi-kind botanical vertex shader supporting:
 * - Kind 0: Stargazer Pink/Magenta-White Oriental Lily (wavy recurved tepals)
 * - Kind 1: Pure White Casablanca Oriental Lily (creamy white + lime nectar throat)
 * - Kind 2: Spiral Garden / Spray Rose (dusty mauve, magenta, blush, peach buds)
 * - Kind 3: Fluted Lime-Green Closed Lily Bud (3-lobed longitudinal sepal ridges)
 * - Kind 4: Glossy Dark Forest-Emerald Foliage Leaf
 */
const PETAL_VERTEX_SHADER = /* glsl */ `
  attribute vec3 aColorCore;
  attribute vec3 aColorTip;
  attribute vec4 aPetalMeta; // x = u (0 base -> 1 tip), y = phase, z = waveAmp, w = kind

  uniform float uTime;
  uniform float uBloomProgress;
  uniform float uReducedMotion;

  varying vec3 vNormalView;
  varying vec3 vViewDir;
  varying vec3 vColorCore;
  varying vec3 vColorTip;
  varying float vU;
  varying float vKind;
  varying float vPhase;
  varying vec2 vLocalUv;

  void main() {
    float u = aPetalMeta.x;
    float phase = aPetalMeta.y;
    float waveAmp = aPetalMeta.z;
    float kind = aPetalMeta.w;
    float motionAmt = 1.0 - uReducedMotion;

    vec3 p = position;
    vec3 safeNorm = normalize(normal + vec3(0.0, 0.0001, 0.0));

    // Gentle autonomous organic breathing & silk edge flutter
    float flutter = motionAmt * waveAmp * u * u;
    float wave1 = sin(uTime * 1.15 + phase + uv.x * 5.4 + u * 3.6);
    float wave2 = cos(uTime * 0.82 + phase * 1.7 + uv.y * 4.5);
    p += safeNorm * (wave1 * 0.026 + wave2 * 0.015) * flutter;
    p.y += motionAmt * sin(uTime * 0.68 + phase) * 0.012 * u;

    float unfold = mix(0.42, 1.0, smoothstep(0.0, 1.0, uBloomProgress));
    p.xz *= mix(0.80, 1.0, unfold);

    vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mvPos;

    vNormalView = normalize(normalMatrix * safeNorm + vec3(0.0, 0.0, 0.0001));
    vViewDir = normalize(-mvPos.xyz + vec3(0.0, 0.0, 0.0001));
    vColorCore = aColorCore;
    vColorTip = aColorTip;
    vU = u;
    vKind = kind;
    vPhase = phase;
    vLocalUv = uv;
  }
`;

/**
 * Resolution-independent procedural botanical shader capturing real florist detail:
 * - Feathered Stargazer crimson/raspberry/blush stripe + white rim + burgundy papillae freckles
 * - Pure white Casablanca creamy ivory shading + chartreuse-lime nectar throat star
 * - Spiral velvet roses with glowing rolled outer petal edges & inner rosette AO
 * - Fluted banana-shaped lime-green closed lily buds with longitudinal rib shading
 * - Glossy emerald leaves with central midrib & angled pinnate side veins
 */
const PETAL_FRAGMENT_SHADER = /* glsl */ `
  uniform float uOpacity;

  varying vec3 vNormalView;
  varying vec3 vViewDir;
  varying vec3 vColorCore;
  varying vec3 vColorTip;
  varying float vU;
  varying float vKind;
  varying float vPhase;
  varying vec2 vLocalUv;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float noise2(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  void main() {
    vec3 n = normalize(vNormalView + vec3(0.0, 0.0, 0.0001));
    if (!gl_FrontFacing) n = -n;
    vec3 v = normalize(vViewDir + vec3(0.0, 0.0, 0.0001));

    // Soft daylight-atelier three-point botanical lighting + subsurface translucency
    vec3 keyDir = normalize(vec3(0.42, 0.78, 0.62));
    vec3 fillDir = normalize(vec3(-0.62, 0.28, 0.56));
    vec3 rimDir = normalize(vec3(-0.18, 0.45, -0.82));

    float diffKey = dot(n, keyDir) * 0.5 + 0.5;
    float diffFill = max(dot(n, fillDir), 0.0);
    float sss = pow(max(dot(v, -keyDir + n * 0.42), 0.0001), 2.3);
    float rimLight = pow(max(1.0 - abs(dot(n, v)), 0.0001), 2.2);
    float backGlow = pow(max(dot(v, -rimDir), 0.0001), 3.0);

    // Distance from central midrib [0 at centerline -> 1 at outer petal margin]
    float midDist = abs(vLocalUv.x - 0.5) * 2.0;
    float organic = noise2(vec2(vLocalUv.x * 11.0 + vPhase, vU * 8.0)) - 0.5;
    float fineVeins = sin(vLocalUv.x * 52.0 + organic * 2.8) * 0.5 + 0.5;
    float midribGroove = 1.0 - smoothstep(0.0, 0.13, midDist);

    vec3 baseCol = vColorTip;
    float baseAO = mix(0.56, 1.0, smoothstep(0.0, 0.46, vU));
    float specAmt = 0.16;
    float sssStrength = 0.26;
    vec3 sssTint = vec3(1.0, 0.94, 0.98);

    if (vKind < 0.5) {
      // === KIND 0: STARGAZER ORIENTAL LILY (Photos 1, 2, 3) ===
      // Pure white outer border melting organically into RICH feathered raspberry/crimson stripe!
      float veinBreak = (noise2(vec2(vLocalUv.x * 22.0 + vPhase * 0.7, vU * 14.0)) - 0.5) * 0.28;
      float stripeMask = (1.0 - smoothstep(0.32, 0.88 + veinBreak * 0.5, midDist + vU * 0.20))
        * (1.0 - smoothstep(0.64, 0.96, vU + midDist * 0.14));
      stripeMask = clamp(stripeMask + midribGroove * (1.0 - smoothstep(0.62, 0.94, vU)) * 0.36, 0.0, 1.0);

      vec3 deepStripe = vColorCore;
      vec3 midBlush = mix(vColorCore, vColorTip, 0.34);
      vec3 stripeCol = mix(midBlush, deepStripe, smoothstep(0.14, 0.86, stripeMask));
      baseCol = mix(vColorTip, stripeCol, smoothstep(0.06, 0.90, stripeMask));

      // Soft blended lime-chartreuse nectar throat star fading gently into the lower midrib
      float throat = (1.0 - smoothstep(0.0, 0.24, vU)) * (1.0 - smoothstep(0.05, 0.58, midDist));
      baseCol = mix(baseCol, vec3(0.56, 0.72, 0.26), throat * 0.78);

      // Raised cream central midrib vein highlight
      baseCol = mix(baseCol, mix(vec3(0.84, 0.90, 0.68), vec3(1.0, 0.96, 0.98), smoothstep(0.12, 0.65, vU)), midribGroove * 0.34);

      // Authentic dark burgundy papillae freckles on inner petal body
      vec2 dotGrid = vec2(vLocalUv.x * 16.0, vU * 20.0);
      vec2 cellId = floor(dotGrid + vPhase * 3.1);
      vec2 cellUv = fract(dotGrid) - 0.5;
      float dotProb = step(0.58, hash21(cellId));
      vec2 jitter = vec2(hash21(cellId + 7.1) - 0.5, hash21(cellId + 13.7) - 0.5) * 0.52;
      float dotDist = length(cellUv - jitter);
      float freckleZone = smoothstep(0.12, 0.22, vU) * (1.0 - smoothstep(0.50, 0.74, vU)) * (1.0 - smoothstep(0.32, 0.80, midDist));
      float dotMask = (1.0 - smoothstep(0.10, 0.19, dotDist)) * dotProb * freckleZone;
      baseCol = mix(baseCol, vColorCore * vec3(0.38, 0.08, 0.22), dotMask * 0.88);

      baseCol *= 0.92 + 0.08 * fineVeins;
      sssTint = mix(vec3(1.0, 0.80, 0.90), vec3(1.0, 1.0, 0.98), 1.0 - stripeMask);
      sssStrength = 0.26;
      specAmt = 0.20;
    } else if (vKind < 1.5) {
      // === KIND 1: PURE WHITE CASABLANCA LILY (Photo 1 right hero) ===
      float blushWash = (1.0 - smoothstep(0.0, 0.42, vU)) * 0.28;
      vec3 ivoryCore = mix(vColorCore, vec3(0.84, 0.90, 0.74), 0.32);
      baseCol = mix(ivoryCore, vColorTip, smoothstep(0.06, 0.58, vU + midDist * 0.24));
      float throat = (1.0 - smoothstep(0.0, 0.24, vU)) * (1.0 - smoothstep(0.04, 0.62, midDist));
      baseCol = mix(baseCol, vec3(0.62, 0.76, 0.32), throat * 0.72);
      baseCol = mix(baseCol, vec3(0.95, 0.97, 0.89), midribGroove * 0.42 + blushWash * 0.2);
      baseCol *= 0.95 + 0.05 * fineVeins;
      baseAO = mix(0.66, 1.0, smoothstep(0.0, 0.42, vU));
      sssTint = vec3(1.0, 0.99, 0.94);
      sssStrength = 0.28;
      specAmt = 0.22;
    } else if (vKind < 2.5) {
      // === KIND 2: SPIRAL GARDEN & SPRAY ROSES (mauve, magenta, blush, peach) ===
      // Velvet jewel-deep center rising to delicate rolled luminous outer petal edge!
      float rolledRim = smoothstep(0.76, 1.0, vU);
      baseCol = mix(vColorCore, vColorTip, smoothstep(0.14, 0.88, vU + organic * 0.14));
      baseCol = mix(baseCol, mix(vColorTip, vec3(1.0, 0.98, 1.0), 0.38), rolledRim * 0.56);
      baseCol *= 0.92 + 0.08 * fineVeins;
      baseAO = mix(0.46, 1.0, smoothstep(0.0, 0.56, vU));
      sssTint = mix(vColorTip, vec3(1.0, 0.92, 0.98), 0.5);
      sssStrength = 0.24;
      specAmt = 0.12;
    } else if (vKind < 3.5) {
      // === KIND 3: FLUTED LIME-GREEN CLOSED LILY BUDS (Photos 1, 2, 3) ===
      float ribShade = sin(vLocalUv.x * 3.14159265);
      baseCol = mix(vColorCore, vColorTip, smoothstep(0.10, 0.88, vU) * (0.72 + 0.28 * ribShade));
      baseCol = mix(baseCol, vColorCore * 0.72, (1.0 - ribShade) * 0.38);
      baseCol *= 0.94 + 0.06 * fineVeins;
      baseAO = mix(0.62, 1.0, smoothstep(0.0, 0.36, vU));
      sssTint = vec3(0.86, 0.94, 0.56);
      sssStrength = 0.22;
      specAmt = 0.28;
    } else {
      // === KIND 4: GLOSSY DARK FOREST-EMERALD FOLIAGE ===
      float latCoord = abs(vLocalUv.y * 8.0 - midDist * 2.2);
      float pinnate = smoothstep(0.12, 0.0, abs(fract(latCoord) - 0.5)) * 0.16;
      baseCol = mix(vColorCore, vColorTip, smoothstep(0.05, 0.92, vU));
      baseCol = mix(baseCol, mix(vColorTip, vec3(0.76, 0.88, 0.62), 0.45), midribGroove * 0.44 + pinnate);
      baseAO = mix(0.52, 1.0, smoothstep(0.0, 0.45, vU));
      sssTint = vec3(0.56, 0.78, 0.34);
      sssStrength = 0.18;
      specAmt = 0.36;
    }

    vec3 shadowTint = baseCol * (vKind > 3.5 ? vec3(0.32, 0.42, 0.34) : vec3(0.54, 0.42, 0.56));
    vec3 halfVec = normalize(keyDir + v + vec3(0.0, 0.0, 0.0001));
    float spec = pow(max(dot(n, halfVec), 0.0001), vKind > 3.5 ? 28.0 : 18.0) * specAmt;

    vec3 lit = mix(shadowTint, baseCol * vec3(1.03, 1.01, 1.02), diffKey * 0.86 + diffFill * 0.22);
    lit *= baseAO;
    lit += sssTint * (sss * sssStrength + backGlow * 0.08) + vec3(0.99, 0.96, 1.0) * (rimLight * 0.18 + spec);

    float rimThin = smoothstep(0.92, 1.0, vU);
    float alpha = clamp(uOpacity * (1.0 - rimThin * 0.04), 0.0, 1.0);
    gl_FragColor = vec4(lit, alpha);
  }
`;

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface PetalBuffers {
  pos: number[];
  uv: number[];
  colCore: number[];
  colTip: number[];
  meta: number[];
  idx: number[];
  cursor: number;
}

function appendLilyTepal(
  buf: PetalBuffers,
  matrix: THREE.Matrix4,
  length: number,
  maxWidth: number,
  recurveStrength: number,
  cupDepth: number,
  ruffleAmp: number,
  colorCore: THREE.Color,
  colorTip: THREE.Color,
  phase: number,
  waveAmp: number,
  kind: number,
  uSegs = 14,
  vSegs = 8,
): void {
  const start = buf.cursor;
  const p = new THREE.Vector3();

  for (let iu = 0; iu <= uSegs; iu += 1) {
    const u = iu / uSegs;
    const wProfile = Math.max(0.04, Math.pow(Math.sin(Math.pow(Math.max(u, 0.001), 0.70) * Math.PI), 0.72));
    const halfW = maxWidth * wProfile * 0.5;
    const rOut = Math.pow(u, 1.12) * length * (0.48 + 0.44 * recurveStrength * u);
    const yUp = u * length * (0.94 - 0.62 * recurveStrength * Math.pow(u, 1.60));

    for (let iv = 0; iv <= vSegs; iv += 1) {
      const vf = iv / vSegs;
      const v = vf * 2 - 1;
      // Central midrib crease channel + lush outward curl edges
      const midCrease = Math.exp(-v * v * 12.0) * 0.028 * (1 - u * 0.65);
      const cup = (1 - v * v) * cupDepth * (1 - u * 0.48);
      const ruffle =
        Math.sin(u * 17.0 + v * 3.14 + phase) * ruffleAmp * Math.pow(Math.abs(v), 1.6) * Math.sin(u * Math.PI);
      p.set(v * halfW, yUp, rOut - cup - midCrease + ruffle).applyMatrix4(matrix);

      buf.pos.push(p.x, p.y, p.z);
      buf.uv.push(vf, u);
      buf.colCore.push(colorCore.r, colorCore.g, colorCore.b);
      buf.colTip.push(colorTip.r, colorTip.g, colorTip.b);
      buf.meta.push(u, phase, waveAmp, kind);
    }
  }

  const rowStride = vSegs + 1;
  for (let iu = 0; iu < uSegs; iu += 1) {
    for (let iv = 0; iv < vSegs; iv += 1) {
      const a = start + iu * rowStride + iv;
      const b = a + 1;
      const c = a + rowStride;
      const d = c + 1;
      buf.idx.push(a, c, b, b, c, d);
    }
  }
  buf.cursor += (uSegs + 1) * rowStride;
}

/** Authentic rounded, gently lip-rolled spiral rose petal */
function appendRosePetal(
  buf: PetalBuffers,
  matrix: THREE.Matrix4,
  height: number,
  maxWidth: number,
  cupRadius: number,
  lipCurl: number,
  colorCore: THREE.Color,
  colorTip: THREE.Color,
  phase: number,
  waveAmp: number,
  uSegs = 8,
  vSegs = 6,
): void {
  const start = buf.cursor;
  const p = new THREE.Vector3();

  for (let iu = 0; iu <= uSegs; iu += 1) {
    const u = iu / uSegs;
    const wProfile = Math.max(0.14, Math.pow(Math.sin(Math.pow(Math.max(u, 0.001), 0.56) * Math.PI), 0.78));
    const halfW = maxWidth * wProfile * 0.5;
    const curlBack = Math.pow(Math.max(0, u - 0.56) / 0.44, 1.8) * lipCurl;
    const zBow = Math.sin(u * Math.PI * 0.85) * cupRadius * 0.46 + curlBack;
    const yUp = u * height - curlBack * 0.25;

    for (let iv = 0; iv <= vSegs; iv += 1) {
      const vf = iv / vSegs;
      const v = vf * 2 - 1;
      const wrapArc = (1 - v * v) * cupRadius * (0.42 + 0.58 * Math.sin(u * Math.PI * 0.9));
      const heartDip = -Math.exp(-v * v * 9.0) * 0.022 * Math.pow(u, 2.2);
      const subtleRuffle = Math.sin(v * 5.0 + phase) * 0.012 * u * u;
      p.set(v * halfW, yUp + heartDip, zBow - wrapArc + subtleRuffle).applyMatrix4(matrix);

      buf.pos.push(p.x, p.y, p.z);
      buf.uv.push(vf, u);
      buf.colCore.push(colorCore.r, colorCore.g, colorCore.b);
      buf.colTip.push(colorTip.r, colorTip.g, colorTip.b);
      buf.meta.push(u, phase, waveAmp, 2.0);
    }
  }

  const rowStride = vSegs + 1;
  for (let iu = 0; iu < uSegs; iu += 1) {
    for (let iv = 0; iv < vSegs; iv += 1) {
      const a = start + iu * rowStride + iv;
      const b = a + 1;
      const c = a + rowStride;
      const d = c + 1;
      buf.idx.push(a, c, b, b, c, d);
    }
  }
  buf.cursor += (uSegs + 1) * rowStride;
}

/** Authentic fluted banana/torpedo-shaped lime-green closed lily bud lobe */
function appendLilyBudLobe(
  buf: PetalBuffers,
  matrix: THREE.Matrix4,
  height: number,
  maxWidth: number,
  bellyRadius: number,
  colorCore: THREE.Color,
  colorTip: THREE.Color,
  phase: number,
): void {
  const start = buf.cursor;
  const p = new THREE.Vector3();
  const uSegs = 10;
  const vSegs = 5;

  for (let iu = 0; iu <= uSegs; iu += 1) {
    const u = iu / uSegs;
    const wProfile = Math.max(0.06, Math.sin(Math.pow(Math.max(u, 0.001), 0.68) * Math.PI));
    const halfW = maxWidth * wProfile * 0.5;
    // Narrow stem neck -> rounded fluted belly -> slender pointed green tip
    const zBelly = Math.sin(Math.pow(Math.max(u, 0.001), 0.72) * Math.PI) * bellyRadius;
    const yUp = u * height;

    for (let iv = 0; iv <= vSegs; iv += 1) {
      const vf = iv / vSegs;
      const v = vf * 2 - 1;
      const ribBulge = Math.cos(v * Math.PI * 0.5) * 0.048 * Math.sin(u * Math.PI);
      p.set(v * halfW, yUp, zBelly + ribBulge).applyMatrix4(matrix);

      buf.pos.push(p.x, p.y, p.z);
      buf.uv.push(vf, u);
      buf.colCore.push(colorCore.r, colorCore.g, colorCore.b);
      buf.colTip.push(colorTip.r, colorTip.g, colorTip.b);
      buf.meta.push(u, phase, 0.14, 3.0);
    }
  }

  const rowStride = vSegs + 1;
  for (let iu = 0; iu < uSegs; iu += 1) {
    for (let iv = 0; iv < vSegs; iv += 1) {
      const a = start + iu * rowStride + iv;
      const b = a + 1;
      const c = a + rowStride;
      const d = c + 1;
      buf.idx.push(a, c, b, b, c, d);
    }
  }
  buf.cursor += (uSegs + 1) * rowStride;
}

interface LilyStamenRecord {
  readonly pos: THREE.Vector3;
  readonly rot: THREE.Euler;
  readonly scale: number;
  readonly isWhite: boolean;
}

function addOrientalLily(
  buf: PetalBuffers,
  center: THREE.Vector3,
  euler: THREE.Euler,
  scale: number,
  coreHex: number,
  tipHex: number,
  kind: 0 | 1,
  seed: number,
  stamenRecords: LilyStamenRecord[],
): void {
  const rand = mulberry32(seed);
  const rootMat = new THREE.Matrix4().compose(
    center,
    new THREE.Quaternion().setFromEuler(euler),
    new THREE.Vector3(scale, scale, scale),
  );
  const local = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const cCore = new THREE.Color(coreHex);
  const cTip = new THREE.Color(tipHex);

  for (let i = 0; i < 6; i += 1) {
    const isOuter = i % 2 === 1;
    const ang = (i * Math.PI) / 3 + (rand() - 0.5) * 0.04;
    e.set(isOuter ? 0.44 : 0.30, -ang + Math.PI * 0.5, (rand() - 0.5) * 0.04, 'YXZ');
    q.setFromEuler(e);
    local.compose(
      new THREE.Vector3(Math.cos(ang) * 0.042, isOuter ? -0.02 : 0.02, Math.sin(ang) * 0.042),
      q,
      new THREE.Vector3(1, 1, 1),
    );
    local.premultiply(rootMat);

    appendLilyTepal(
      buf,
      local,
      isOuter ? 1.24 : 1.14,
      isOuter ? 0.46 : 0.56,
      isOuter ? 0.94 : 0.74,
      0.14,
      kind === 1 ? 0.048 : 0.042,
      cCore,
      cTip,
      rand() * Math.PI * 2,
      0.66,
      kind,
    );
  }

  stamenRecords.push({ pos: center.clone(), rot: euler.clone(), scale, isWhite: kind === 1 });
}

/** Multi-ring golden-angle spiral garden & spray rose (18 sculpted overlapping petals!) */
function addGardenRose(
  buf: PetalBuffers,
  center: THREE.Vector3,
  euler: THREE.Euler,
  scale: number,
  coreHex: number,
  tipHex: number,
  openness: number,
  seed: number,
): void {
  const rand = mulberry32(seed);
  const rootMat = new THREE.Matrix4().compose(
    center,
    new THREE.Quaternion().setFromEuler(euler),
    new THREE.Vector3(scale, scale, scale),
  );
  const local = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const cCore = new THREE.Color(coreHex);
  const cTip = new THREE.Color(tipHex);
  const goldenAngle = 2.399963229728653;
  const petalCount = 18;

  for (let i = 0; i < petalCount; i += 1) {
    const f = i / (petalCount - 1); // 0 tight inner rosette core -> 1 rolled outer guard petal
    const ang = i * goldenAngle + (rand() - 0.5) * 0.08;
    const rad = THREE.MathUtils.lerp(0.025, 0.14 + openness * 0.08, Math.pow(f, 1.08));
    const tilt = THREE.MathUtils.lerp(0.10, 0.42 + openness * 0.48, Math.pow(f, 1.15));
    e.set(tilt, -ang + Math.PI * 0.5, (rand() - 0.5) * 0.06, 'YXZ');
    q.setFromEuler(e);
    local.compose(
      new THREE.Vector3(Math.cos(ang) * rad, THREE.MathUtils.lerp(0.08, -0.04, f), Math.sin(ang) * rad),
      q,
      new THREE.Vector3(1, 1, 1),
    );
    local.premultiply(rootMat);

    const pCore = cCore.clone().lerp(cTip, f * 0.28);
    const pTip = cTip.clone().lerp(new THREE.Color('#fff9fd'), f * 0.14);

    appendRosePetal(
      buf,
      local,
      THREE.MathUtils.lerp(0.28, 0.46, Math.pow(f, 0.72)),
      THREE.MathUtils.lerp(0.18, 0.44, Math.pow(f, 0.75)),
      THREE.MathUtils.lerp(0.08, 0.16, f),
      THREE.MathUtils.lerp(0.02, 0.14 + openness * 0.06, Math.pow(f, 1.3)),
      pCore,
      pTip,
      rand() * Math.PI * 2,
      THREE.MathUtils.lerp(0.10, 0.28, f),
    );
  }
}

function addFlutedGreenLilyBud(
  buf: PetalBuffers,
  center: THREE.Vector3,
  euler: THREE.Euler,
  scale: number,
  coreHex: number,
  tipHex: number,
  seed: number,
): void {
  const rand = mulberry32(seed);
  const rootMat = new THREE.Matrix4().compose(
    center,
    new THREE.Quaternion().setFromEuler(euler),
    new THREE.Vector3(scale, scale, scale),
  );
  const local = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const cCore = new THREE.Color(coreHex);
  const cTip = new THREE.Color(tipHex);

  for (let i = 0; i < 6; i += 1) {
    const isOuter = i % 2 === 1;
    const ang = (i * Math.PI) / 3;
    e.set(isOuter ? 0.02 : -0.02, -ang + Math.PI * 0.5, 0, 'YXZ');
    q.setFromEuler(e);
    local.compose(
      new THREE.Vector3(Math.cos(ang) * (isOuter ? 0.026 : 0.014), 0, Math.sin(ang) * (isOuter ? 0.026 : 0.014)),
      q,
      new THREE.Vector3(1, 1, 1),
    );
    local.premultiply(rootMat);
    appendLilyBudLobe(buf, local, 1.06, isOuter ? 0.20 : 0.18, isOuter ? 0.15 : 0.13, cCore, cTip, rand() * 6.28);
  }
}

function addBouquetLeaf(
  buf: PetalBuffers,
  base: THREE.Vector3,
  euler: THREE.Euler,
  len: number,
  w: number,
  coreHex: number,
  tipHex: number,
  seed: number,
): void {
  const mat = new THREE.Matrix4().compose(
    base,
    new THREE.Quaternion().setFromEuler(euler),
    new THREE.Vector3(1, 1, 1),
  );
  appendLilyTepal(
    buf,
    mat,
    len,
    w,
    0.50,
    0.08,
    0.020,
    new THREE.Color(coreHex),
    new THREE.Color(tipHex),
    (seed * 1.3) % 6.28,
    0.42,
    4.0,
    9,
    5,
  );
}

function pushTube(
  positions: number[],
  normals: number[],
  indices: number[],
  cursorRef: { v: number },
  curve: THREE.CatmullRomCurve3,
  radius: number,
  tubularSegs: number,
  radialSegs: number,
  matrix?: THREE.Matrix4,
): void {
  const tube = new THREE.TubeGeometry(curve, tubularSegs, radius, radialSegs, false);
  const tp = tube.getAttribute('position').array as Float32Array;
  const tn = tube.getAttribute('normal').array as Float32Array;
  const ti = tube.getIndex()?.array;
  const tmpV = new THREE.Vector3();
  const tmpN = new THREE.Vector3();
  if (ti) {
    for (let k = 0; k < tp.length / 3; k += 1) {
      tmpV.set(tp[k * 3] ?? 0, tp[k * 3 + 1] ?? 0, tp[k * 3 + 2] ?? 0);
      tmpN.set(tn[k * 3] ?? 0, tn[k * 3 + 1] ?? 0, tn[k * 3 + 2] ?? 0);
      if (matrix) {
        tmpV.applyMatrix4(matrix);
        tmpN.transformDirection(matrix);
      }
      positions.push(tmpV.x, tmpV.y, tmpV.z);
      normals.push(tmpN.x, tmpN.y, tmpN.z);
    }
    for (let k = 0; k < ti.length; k += 1) {
      indices.push((ti[k] ?? 0) + cursorRef.v);
    }
    cursorRef.v += tp.length / 3;
  }
  tube.dispose();
}

/** Tiny 5-petal star cluster geometry for Baby's Breath (`Gypsophila`) & Stock (`Matthiola`) */
function buildBlossomClusterGeometry(petalRadius: number, cupLift: number): THREE.BufferGeometry {
  const pos: number[] = [];
  const idx: number[] = [];
  let cursor = 0;
  for (let p = 0; p < 5; p += 1) {
    const a = (p / 5) * Math.PI * 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const pa = a + Math.PI * 0.5;
    const cx = Math.cos(pa) * petalRadius * 0.52;
    const cz = Math.sin(pa) * petalRadius * 0.52;

    pos.push(
      0, 0, 0,
      ca * petalRadius * 0.6 + cx * 0.7, cupLift * 0.55, sa * petalRadius * 0.6 + cz * 0.7,
      ca * petalRadius * 1.15, cupLift, sa * petalRadius * 1.15,
      ca * petalRadius * 0.6 - cx * 0.7, cupLift * 0.55, sa * petalRadius * 0.6 - cz * 0.7,
    );
    idx.push(cursor, cursor + 1, cursor + 2, cursor, cursor + 2, cursor + 3);
    cursor += 4;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

interface RealisticBouquetFlowersProps {
  readonly bloomProgressRef: React.MutableRefObject<number>;
  readonly masterOpacityRef: React.MutableRefObject<number>;
  readonly paused: boolean;
  readonly reducedMotion: boolean;
}

/**
 * Editorial luxury florist bouquet faithfully capturing the details from all 3 reference photos:
 * - 7 Oriental & Stargazer Lilies (pure white Casablanca hero, deep raspberry-magenta & blush
 *   Stargazers with lime nectar throats, burgundy papillae freckles, stamens, rust anthers & pistils)
 * - 11 Multi-ring Spiral Garden & Spray Roses (dusty lavender-mauve, fuchsia-magenta, soft blush, peach buds)
 * - 5 Tall Fluted Lime-Green Closed Lily Buds rising gracefully above the crown
 * - Airy clouds of White Baby's Breath (`Gypsophila`), Lavender Stock (`Matthiola`) spires,
 *   & feathery bright-green Solidago sprigs
 * - Broad glossy forest-emerald foliage & real curved stems connecting every bloom to the waist!
 */
export function RealisticBouquetFlowers({
  bloomProgressRef,
  masterOpacityRef,
  paused,
  reducedMotion,
}: RealisticBouquetFlowersProps) {
  const timeRef = useRef(0);
  const babyMeshRef = useRef<THREE.InstancedMesh | null>(null);
  const stockMeshRef = useRef<THREE.InstancedMesh | null>(null);
  const fernMeshRef = useRef<THREE.InstancedMesh | null>(null);

  const {
    flowersGeo,
    stemsGeo,
    stamensGeo,
    anthersGeo,
    pistilsGeo,
    babyFloretGeo,
    stockFloretGeo,
    fernTipGeo,
    babyMatrices,
    stockMatrices,
    stockColors,
    fernMatrices,
  } = useMemo(() => {
    const buf: PetalBuffers = {
      pos: [],
      uv: [],
      colCore: [],
      colTip: [],
      meta: [],
      idx: [],
      cursor: 0,
    };
    const stamenRecords: LilyStamenRecord[] = [];
    const stemHeads: THREE.Vector3[] = [];

    // === 7 HERO ORIENTAL & STARGAZER LILIES (Directly inspired by Photos 1, 2, 3) ===
    const lilies: readonly {
      p: [number, number, number];
      r: [number, number, number];
      s: number;
      kind: 0 | 1;
      core: number;
      tip: number;
      seed: number;
    }[] = [
      // Front-Right Hero Pure White Casablanca Lily (Photo 1 signature focal point!)
      { p: [0.76, 1.24, 0.46], r: [0.88, 0.30, -0.16], s: 1.08, kind: 1, core: 0xe4e8d2, tip: 0xffffff, seed: 101 },
      // Front-Center-Left Deep Stargazer Magenta-White Lily (Photo 1 bold raspberry!)
      { p: [-0.80, 1.38, 0.34], r: [0.80, -0.34, 0.14], s: 1.02, kind: 0, core: 0x860b44, tip: 0xfff8fb, seed: 202 },
      // Center Blush-Rose Stargazer Lily (Photo 2 & 3 dreamy blush!)
      { p: [-0.04, 1.62, 0.34], r: [0.74, -0.06, 0.04], s: 1.00, kind: 0, core: 0xae2460, tip: 0xfff4f8, seed: 303 },
      // Upper-Right Bold Stargazer Crimson-Plum Lily (Photo 1 top right!)
      { p: [0.66, 2.00, -0.14], r: [0.46, 0.26, -0.14], s: 0.96, kind: 0, core: 0x7a083d, tip: 0xfff6fa, seed: 404 },
      // Side-Left Soft Pink-White Lily framing left side profile
      { p: [-1.32, 1.72, -0.14], r: [0.54, -0.58, 0.22], s: 0.90, kind: 0, core: 0x9b2462, tip: 0xfdf5ff, seed: 505 },
      // Side-Right Blush-Lavender Lily framing right side profile
      { p: [1.34, 1.68, -0.14], r: [0.52, 0.58, -0.22], s: 0.88, kind: 0, core: 0x9a2e72, tip: 0xfcf4ff, seed: 606 },
      // Upper-Rear Pure White Casablanca Lily for lush 360° back & side beauty
      { p: [-0.14, 2.28, -0.50], r: [0.28, -0.14, 0.05], s: 0.94, kind: 1, core: 0xe6e4da, tip: 0xffffff, seed: 707 },
    ];
    lilies.forEach((l) => {
      const vp = new THREE.Vector3(...l.p);
      addOrientalLily(buf, vp, new THREE.Euler(...l.r), l.s, l.core, l.tip, l.kind, l.seed, stamenRecords);
      stemHeads.push(vp);
    });

    // === 11 MULTI-RING SPIRAL GARDEN & SPRAY ROSES (Photos 1, 2, 3) ===
    const roses: readonly {
      p: [number, number, number];
      r: [number, number, number];
      s: number;
      core: number;
      tip: number;
      open: number;
    }[] = [
      // Dusty lavender-mauve garden roses (Photos 1 & 3 — tilted forward to show spiral centers!)
      { p: [0.16, 1.18, 0.62], r: [1.14, 0.08, -0.04], s: 1.06, core: 0x5c366d, tip: 0xdcc4e8, open: 0.72 },
      { p: [-1.06, 1.08, 0.34], r: [1.06, -0.46, 0.18], s: 1.00, core: 0x623b72, tip: 0xe2ccf0, open: 0.68 },
      { p: [0.94, 1.76, -0.28], r: [0.58, 0.42, -0.16], s: 0.94, core: 0x5a346a, tip: 0xdcc4e8, open: 0.65 },
      // Vibrant fuchsia-magenta cupped spray roses (Photo 1 center-left!)
      { p: [-0.48, 1.14, 0.62], r: [1.16, -0.20, 0.08], s: 1.04, core: 0x6a0944, tip: 0xe4529e, open: 0.62 },
      { p: [-0.14, 0.92, 0.66], r: [1.22, -0.06, 0.02], s: 0.96, core: 0x62083d, tip: 0xdc4492, open: 0.56 },
      { p: [1.24, 1.24, 0.28], r: [1.04, 0.48, -0.18], s: 0.94, core: 0x72104e, tip: 0xe85aa4, open: 0.58 },
      // Soft blush-pink sweetheart roses (Photo 2!)
      { p: [-0.62, 1.98, 0.00], r: [0.62, -0.28, 0.14], s: 1.00, core: 0xb23468, tip: 0xffd6e6, open: 0.66 },
      { p: [0.34, 1.92, 0.14], r: [0.68, 0.16, -0.10], s: 0.94, core: 0xb83c70, tip: 0xffdce8, open: 0.64 },
      { p: [-1.00, 2.00, -0.34], r: [0.56, -0.42, 0.18], s: 0.88, core: 0xaa3064, tip: 0xffd4e4, open: 0.60 },
      // Pastel peach-blush mini rose buds (Photo 1 left accent!)
      { p: [-1.26, 1.42, 0.10], r: [0.84, -0.52, 0.22], s: 0.72, core: 0xcc5a70, tip: 0xffece8, open: 0.30 },
      { p: [1.18, 1.90, -0.18], r: [0.60, 0.52, -0.20], s: 0.70, core: 0xb83c76, tip: 0xffe0ee, open: 0.28 },
    ];
    roses.forEach((ro, idx) => {
      const vp = new THREE.Vector3(...ro.p);
      addGardenRose(buf, vp, new THREE.Euler(...ro.r), ro.s, ro.core, ro.tip, ro.open, 1200 + idx * 43);
      stemHeads.push(vp);
    });

    // === 5 TALL FLUTED LIME-GREEN CLOSED LILY BUDS (Signature silhouette of Photos 1, 2, 3!) ===
    const buds: readonly { p: [number, number, number]; r: [number, number, number]; s: number; tip: number }[] = [
      { p: [-0.24, 1.88, 0.16], r: [0.22, -0.10, 0.08], s: 0.88, tip: 0xdde690 },
      { p: [-0.84, 2.28, -0.28], r: [0.16, -0.34, 0.24], s: 0.96, tip: 0xd8e486 },
      { p: [0.44, 2.40, -0.34], r: [0.12, 0.20, -0.14], s: 0.98, tip: 0xe6e698 },
      { p: [-1.38, 2.12, -0.34], r: [0.22, -0.52, 0.34], s: 0.86, tip: 0xd8e284 },
      { p: [1.24, 2.18, -0.38], r: [0.18, 0.48, -0.28], s: 0.86, tip: 0xe8d8c8 },
    ];
    buds.forEach((bd, idx) => {
      const vp = new THREE.Vector3(...bd.p);
      addFlutedGreenLilyBud(buf, vp, new THREE.Euler(...bd.r), bd.s, 0x628028, bd.tip, 1900 + idx * 29);
      stemHeads.push(vp);
    });

    // === 20 BROAD GLOSSY DARK-EMERALD LEAVES TUCKED BETWEEN BLOOMS (Safely inside rim!) ===
    const leafRand = mulberry32(2718);
    for (let i = 0; i < 20; i += 1) {
      const ang = (i / 20) * Math.PI * 2 + (leafRand() - 0.5) * 0.18;
      const isBack = Math.sin(ang) < 0.0;
      const rad = isBack ? 1.06 : 0.88;
      const y = isBack ? 1.24 + (i % 4) * 0.18 : 0.92 + (i % 3) * 0.14;
      const z = isBack ? -0.32 - Math.abs(Math.sin(ang)) * 0.26 : 0.08 + (i % 2) * 0.10;
      addBouquetLeaf(
        buf,
        new THREE.Vector3(Math.cos(ang) * rad * 0.78, y, z),
        new THREE.Euler(isBack ? 0.48 : 0.72, -ang + Math.PI * 0.5, (leafRand() - 0.5) * 0.16),
        0.82 + (i % 3) * 0.12,
        0.30 + (i % 2) * 0.06,
        0x163c20,
        0x44783c,
        2100 + i * 23,
      );
    }

    const fGeo = new THREE.BufferGeometry();
    fGeo.setAttribute('position', new THREE.Float32BufferAttribute(buf.pos, 3));
    fGeo.setAttribute('uv', new THREE.Float32BufferAttribute(buf.uv, 2));
    fGeo.setAttribute('aColorCore', new THREE.Float32BufferAttribute(buf.colCore, 3));
    fGeo.setAttribute('aColorTip', new THREE.Float32BufferAttribute(buf.colTip, 3));
    fGeo.setAttribute('aPetalMeta', new THREE.Float32BufferAttribute(buf.meta, 4));
    fGeo.setIndex(buf.idx);
    fGeo.computeVertexNormals();
    fGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.3, 0.15), 4.0);

    // === LILY STAMENS, CENTRAL PISTILS & RUST-AMBER POLLEN ANTHERS (Photos 1, 2, 3!) ===
    const filPos: number[] = [];
    const filNorm: number[] = [];
    const filIdx: number[] = [];
    const filCur = { v: 0 };

    const pistPos: number[] = [];
    const pistNorm: number[] = [];
    const pistIdx: number[] = [];
    const pistCur = { v: 0 };

    const anthPos: number[] = [];
    const anthNorm: number[] = [];
    const anthIdx: number[] = [];
    let anthCur = 0;

    const antherUnit = new THREE.CapsuleGeometry(0.022, 0.10, 5, 8);
    const aPosArr = antherUnit.getAttribute('position').array as Float32Array;
    const aNormArr = antherUnit.getAttribute('normal').array as Float32Array;
    const aIdxArr = antherUnit.getIndex()?.array;
    const stigmaUnit = new THREE.SphereGeometry(0.036, 8, 6);
    const sgPos = stigmaUnit.getAttribute('position').array as Float32Array;
    const sgNorm = stigmaUnit.getAttribute('normal').array as Float32Array;
    const sgIdx = stigmaUnit.getIndex()?.array;

    const lilyMat = new THREE.Matrix4();
    const tmpV = new THREE.Vector3();
    const tmpN = new THREE.Vector3();
    const tmpM = new THREE.Matrix4();
    const tmpQ = new THREE.Quaternion();

    for (const rec of stamenRecords) {
      lilyMat.compose(rec.pos, new THREE.Quaternion().setFromEuler(rec.rot), new THREE.Vector3(rec.scale, rec.scale, rec.scale));

      // 6 curved pale-green filaments + warm cinnamon-amber anthers
      for (let s = 0; s < 6; s += 1) {
        const ang = (s * Math.PI) / 3 + 0.24;
        const ca = Math.cos(ang);
        const sa = Math.sin(ang);
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(ca * 0.02, 0.02, sa * 0.02),
          new THREE.Vector3(ca * 0.13, 0.30, sa * 0.13),
          new THREE.Vector3(ca * 0.23, 0.60, sa * 0.23),
          new THREE.Vector3(ca * 0.28, 0.78, sa * 0.28),
        ]);
        pushTube(filPos, filNorm, filIdx, filCur, curve, 0.011, 9, 5, lilyMat);

        if (aIdxArr) {
          tmpQ.setFromEuler(new THREE.Euler(0.32, ang, Math.PI * 0.44));
          tmpM.compose(new THREE.Vector3(ca * 0.28, 0.79, sa * 0.28), tmpQ, new THREE.Vector3(1, 1, 1)).premultiply(lilyMat);
          for (let k = 0; k < aPosArr.length / 3; k += 1) {
            tmpV.set(aPosArr[k * 3] ?? 0, aPosArr[k * 3 + 1] ?? 0, aPosArr[k * 3 + 2] ?? 0).applyMatrix4(tmpM);
            anthPos.push(tmpV.x, tmpV.y, tmpV.z);
            tmpN.set(aNormArr[k * 3] ?? 0, aNormArr[k * 3 + 1] ?? 0, aNormArr[k * 3 + 2] ?? 0).transformDirection(tmpM);
            anthNorm.push(tmpN.x, tmpN.y, tmpN.z);
          }
          for (let k = 0; k < aIdxArr.length; k += 1) anthIdx.push((aIdxArr[k] ?? 0) + anthCur);
          anthCur += aPosArr.length / 3;
        }
      }

      // Central green pistil + tiny glossy tri-lobed stigma cap
      const pCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.02, 0),
        new THREE.Vector3(0.01, 0.34, 0.01),
        new THREE.Vector3(0.02, 0.68, 0.02),
        new THREE.Vector3(0.02, 0.86, 0.02),
      ]);
      pushTube(pistPos, pistNorm, pistIdx, pistCur, pCurve, 0.014, 8, 6, lilyMat);
      if (sgIdx) {
        tmpM.compose(new THREE.Vector3(0.02, 0.88, 0.02), new THREE.Quaternion(), new THREE.Vector3(1.15, 0.85, 1.15)).premultiply(lilyMat);
        for (let k = 0; k < sgPos.length / 3; k += 1) {
          tmpV.set(sgPos[k * 3] ?? 0, sgPos[k * 3 + 1] ?? 0, sgPos[k * 3 + 2] ?? 0).applyMatrix4(tmpM);
          pistPos.push(tmpV.x, tmpV.y, tmpV.z);
          tmpN.set(sgNorm[k * 3] ?? 0, sgNorm[k * 3 + 1] ?? 0, sgNorm[k * 3 + 2] ?? 0).transformDirection(tmpM);
          pistNorm.push(tmpN.x, tmpN.y, tmpN.z);
        }
        for (let k = 0; k < sgIdx.length; k += 1) pistIdx.push((sgIdx[k] ?? 0) + pistCur.v);
        pistCur.v += sgPos.length / 3;
      }
    }
    antherUnit.dispose();
    stigmaUnit.dispose();

    const filGeo = new THREE.BufferGeometry();
    filGeo.setAttribute('position', new THREE.Float32BufferAttribute(filPos, 3));
    filGeo.setAttribute('normal', new THREE.Float32BufferAttribute(filNorm, 3));
    filGeo.setIndex(filIdx);

    const pisGeo = new THREE.BufferGeometry();
    pisGeo.setAttribute('position', new THREE.Float32BufferAttribute(pistPos, 3));
    pisGeo.setAttribute('normal', new THREE.Float32BufferAttribute(pistNorm, 3));
    pisGeo.setIndex(pistIdx);

    const antGeo = new THREE.BufferGeometry();
    antGeo.setAttribute('position', new THREE.Float32BufferAttribute(anthPos, 3));
    antGeo.setAttribute('normal', new THREE.Float32BufferAttribute(anthNorm, 3));
    antGeo.setIndex(anthIdx);

    // === AIRY FILLERS: BABY'S BREATH, LAVENDER STOCK SPIRES & FEATHERY GREEN SPRIGS ===
    const stemPositions: number[] = [];
    const stemNormals: number[] = [];
    const stemIndices: number[] = [];
    const sCur = { v: 0 };
    const fRand = mulberry32(4242);
    const dummy = new THREE.Object3D();

    // 1. Creamy-white Baby's Breath (`Gypsophila`) clouds nestled gently around lilies & roses (Photo 2!)
    const babyM: THREE.Matrix4[] = [];
    const babyAnchors: readonly [number, number, number][] = [
      [-1.02, 1.56, 0.30], [1.06, 1.48, 0.28], [-0.46, 1.68, 0.36], [0.46, 1.62, 0.38],
      [-0.78, 0.98, 0.52], [0.36, 0.96, 0.60], [-1.26, 1.24, 0.14], [1.26, 1.28, 0.10],
      [-0.08, 0.78, 0.64], [0.52, 0.82, 0.58], [-0.62, 0.80, 0.56],
      [0.02, 2.08, 0.04], [-0.72, 2.18, -0.16], [0.76, 2.16, -0.18], [-0.26, 2.42, -0.40],
      [0.24, 2.42, -0.42], [-1.18, 1.94, -0.22], [1.18, 1.94, -0.22],
    ];
    for (const [ax, ay, az] of babyAnchors) {
      for (let k = 0; k < 18; k += 1) {
        const ox = (fRand() - 0.5) * 0.46;
        const oy = (fRand() - 0.5) * 0.34;
        const oz = (fRand() - 0.5) * 0.36;
        dummy.position.set(ax + ox, ay + oy, az + oz);
        dummy.rotation.set((fRand() - 0.5) * 1.4, fRand() * Math.PI * 2, (fRand() - 0.5) * 1.4);
        const sc = 0.72 + fRand() * 0.58;
        dummy.scale.set(sc, sc, sc);
        dummy.updateMatrix();
        babyM.push(dummy.matrix.clone());
      }
      // Slender twig connecting cluster down into bouquet body
      pushTube(
        stemPositions,
        stemNormals,
        stemIndices,
        sCur,
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(ax, ay, az),
          new THREE.Vector3(ax * 0.55, ay - 0.7, az * 0.55),
          new THREE.Vector3(ax * 0.14, -1.25, az * 0.14),
        ]),
        0.011,
        8,
        4,
      );
    }

    // 2. Lavender-lilac Stock (`Matthiola`) / Sea Lavender spires rising airily (Photos 1 & 3!)
    const stockM: THREE.Matrix4[] = [];
    const stockC: THREE.Color[] = [];
    const stockPalette = [new THREE.Color('#c8a8ec'), new THREE.Color('#b68be0'), new THREE.Color('#dec8f6'), new THREE.Color('#a87ed8')];
    const stockSpires: readonly { base: [number, number, number]; top: [number, number, number] }[] = [
      { base: [-0.92, 1.56, -0.18], top: [-1.18, 2.58, -0.46] },
      { base: [0.84, 1.58, -0.18], top: [1.10, 2.66, -0.48] },
      { base: [-0.26, 1.78, -0.32], top: [-0.36, 2.86, -0.62] },
      { base: [0.22, 1.82, -0.36], top: [0.36, 2.82, -0.64] },
      { base: [-1.42, 1.38, -0.14], top: [-1.72, 2.18, -0.34] },
      { base: [1.42, 1.38, -0.14], top: [1.74, 2.14, -0.36] },
      { base: [-0.62, 1.62, -0.38], top: [-0.72, 2.62, -0.74] },
      { base: [0.58, 1.60, -0.40], top: [0.74, 2.56, -0.76] },
    ];
    for (const sp of stockSpires) {
      const b = new THREE.Vector3(...sp.base);
      const t = new THREE.Vector3(...sp.top);
      const mid = b.clone().lerp(t, 0.5).add(new THREE.Vector3((fRand() - 0.5) * 0.14, 0.08, (fRand() - 0.5) * 0.10));
      const spireCurve = new THREE.CatmullRomCurve3([b, mid, t]);
      pushTube(stemPositions, stemNormals, stemIndices, sCur, spireCurve, 0.015, 10, 4);

      const florets = 16;
      for (let f = 0; f < florets; f += 1) {
        const u = 0.24 + (f / (florets - 1)) * 0.76;
        const pt = spireCurve.getPoint(u);
        const ang = f * 2.4 + fRand() * 0.35;
        const spread = (1 - u * 0.55) * 0.12;
        dummy.position.set(pt.x + Math.cos(ang) * spread, pt.y + (fRand() - 0.5) * 0.04, pt.z + Math.sin(ang) * spread);
        dummy.rotation.set((fRand() - 0.5) * 0.8 + 0.4, ang, (fRand() - 0.5) * 0.8);
        const sc = THREE.MathUtils.lerp(1.15, 0.55, u) * (0.85 + fRand() * 0.3);
        dummy.scale.set(sc, sc, sc);
        dummy.updateMatrix();
        stockM.push(dummy.matrix.clone());
        stockC.push((stockPalette[Math.floor(fRand() * stockPalette.length)] ?? stockPalette[0]!).clone());
      }
    }

    // 3. Feathery bright-green Solidago / Fern sprigs peeking airily between blooms (Photos 1 & 3!)
    const fernM: THREE.Matrix4[] = [];
    const sprigList: readonly { base: [number, number, number]; top: [number, number, number] }[] = [
      { base: [-1.18, 1.18, 0.16], top: [-1.72, 1.88, 0.10] },
      { base: [1.18, 1.22, 0.14], top: [1.74, 1.92, 0.08] },
      { base: [-0.66, 1.48, 0.18], top: [-0.94, 2.38, 0.04] },
      { base: [0.64, 1.48, 0.16], top: [0.96, 2.34, 0.02] },
      { base: [-0.22, 1.04, 0.52], top: [-0.52, 1.54, 0.62] },
      { base: [0.34, 1.06, 0.54], top: [0.62, 1.48, 0.64] },
      { base: [-1.36, 1.56, -0.22], top: [-1.86, 2.28, -0.34] },
      { base: [1.34, 1.54, -0.24], top: [1.86, 2.24, -0.36] },
      { base: [0.0, 1.66, -0.26], top: [-0.14, 2.66, -0.46] },
      { base: [0.24, 1.66, -0.32], top: [0.46, 2.62, -0.52] },
    ];
    for (const sr of sprigList) {
      const b = new THREE.Vector3(...sr.base);
      const t = new THREE.Vector3(...sr.top);
      const mid = b.clone().lerp(t, 0.52).add(new THREE.Vector3((fRand() - 0.5) * 0.16, 0.08, (fRand() - 0.5) * 0.12));
      const curve = new THREE.CatmullRomCurve3([b, mid, t]);
      pushTube(stemPositions, stemNormals, stemIndices, sCur, curve, 0.011, 8, 4);

      const tips = 14;
      for (let k = 0; k < tips; k += 1) {
        const u = 0.20 + (k / (tips - 1)) * 0.80;
        const pt = curve.getPoint(u);
        const side = k % 2 === 0 ? 1 : -1;
        dummy.position.set(pt.x + side * (0.04 + fRand() * 0.05), pt.y, pt.z + (fRand() - 0.5) * 0.05);
        dummy.rotation.set(0.35 + fRand() * 0.6, side * 0.9 + fRand() * 0.5, side * 0.5);
        const sc = THREE.MathUtils.lerp(1.0, 0.48, u);
        dummy.scale.set(sc, sc * 1.4, sc);
        dummy.updateMatrix();
        fernM.push(dummy.matrix.clone());
      }
    }

    // === REAL CURVED GREEN STEMS CONNECTING EVERY LILY, ROSE & BUD TO THE WAIST ===
    const rand = mulberry32(3141);
    stemHeads.forEach((head, i) => {
      const ang = (i / stemHeads.length) * Math.PI * 2 + (rand() - 0.5) * 0.14;
      const waistR = 0.07 + (i % 3) * 0.065;
      const waistPt = new THREE.Vector3(Math.cos(ang) * waistR, -1.42, Math.sin(ang) * waistR);
      const bottomPt = new THREE.Vector3(
        Math.cos(ang) * (waistR * 1.42) - head.x * 0.05,
        -3.44 + (i % 3) * 0.08,
        Math.sin(ang) * (waistR * 1.42) - head.z * 0.05,
      );
      const midPt = new THREE.Vector3(head.x * 0.32, (head.y - 1.42) * 0.44 - 0.58, head.z * 0.32);
      pushTube(
        stemPositions,
        stemNormals,
        stemIndices,
        sCur,
        new THREE.CatmullRomCurve3([head, midPt, waistPt, bottomPt]),
        0.036,
        16,
        6,
      );
    });

    const sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute('position', new THREE.Float32BufferAttribute(stemPositions, 3));
    sGeo.setAttribute('normal', new THREE.Float32BufferAttribute(stemNormals, 3));
    sGeo.setIndex(stemIndices);

    const bGeo = buildBlossomClusterGeometry(0.072, 0.028);
    const stGeo = buildBlossomClusterGeometry(0.104, 0.040);
    const fnGeo = new THREE.ConeGeometry(0.028, 0.11, 4);
    fnGeo.translate(0, 0.055, 0);

    return {
      flowersGeo: fGeo,
      stemsGeo: sGeo,
      stamensGeo: filGeo,
      anthersGeo: antGeo,
      pistilsGeo: pisGeo,
      babyFloretGeo: bGeo,
      stockFloretGeo: stGeo,
      fernTipGeo: fnGeo,
      babyMatrices: babyM,
      stockMatrices: stockM,
      stockColors: stockC,
      fernMatrices: fernM,
    };
  }, []);

  useEffect(() => {
    const bm = babyMeshRef.current;
    if (bm) {
      babyMatrices.forEach((m, i) => bm.setMatrixAt(i, m));
      bm.instanceMatrix.needsUpdate = true;
    }
    const sm = stockMeshRef.current;
    if (sm) {
      stockMatrices.forEach((m, i) => {
        sm.setMatrixAt(i, m);
        const col = stockColors[i];
        if (col) sm.setColorAt(i, col);
      });
      sm.instanceMatrix.needsUpdate = true;
      if (sm.instanceColor) sm.instanceColor.needsUpdate = true;
    }
    const fm = fernMeshRef.current;
    if (fm) {
      fernMatrices.forEach((m, i) => fm.setMatrixAt(i, m));
      fm.instanceMatrix.needsUpdate = true;
    }
  }, [babyMatrices, stockMatrices, stockColors, fernMatrices]);

  const flowersMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: PETAL_VERTEX_SHADER,
        fragmentShader: PETAL_FRAGMENT_SHADER,
        transparent: true,
        side: THREE.DoubleSide,
        uniforms: {
          uTime: { value: 0 },
          uBloomProgress: { value: 1.0 },
          uReducedMotion: { value: reducedMotion ? 1.0 : 0.0 },
          uOpacity: { value: 1.0 },
        },
      }),
    [],
  );

  useEffect(() => {
    return () => {
      flowersGeo.dispose();
      stemsGeo.dispose();
      stamensGeo.dispose();
      anthersGeo.dispose();
      pistilsGeo.dispose();
      babyFloretGeo.dispose();
      stockFloretGeo.dispose();
      fernTipGeo.dispose();
      flowersMat.dispose();
    };
  }, [
    flowersGeo,
    stemsGeo,
    stamensGeo,
    anthersGeo,
    pistilsGeo,
    babyFloretGeo,
    stockFloretGeo,
    fernTipGeo,
    flowersMat,
  ]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    if (!paused && !reducedMotion) {
      timeRef.current += dt;
    }
    if (flowersMat.uniforms.uTime) flowersMat.uniforms.uTime.value = timeRef.current;
    if (flowersMat.uniforms.uBloomProgress)
      flowersMat.uniforms.uBloomProgress.value = reducedMotion ? 1.0 : bloomProgressRef.current;
    if (flowersMat.uniforms.uReducedMotion)
      flowersMat.uniforms.uReducedMotion.value = reducedMotion ? 1.0 : 0.0;
    if (flowersMat.uniforms.uOpacity)
      flowersMat.uniforms.uOpacity.value = masterOpacityRef.current;
  });

  return (
    <group name="realistic-stargazer-casablanca-lily-and-rose-bouquet">
      {/* 7 Stargazer & Casablanca lilies + 11 spiral garden roses + 5 fluted lime buds + 20 emerald leaves */}
      <mesh geometry={flowersGeo} material={flowersMat} renderOrder={2} />

      {/* Curved pale-green lily stamen filaments */}
      <mesh geometry={stamensGeo} renderOrder={3}>
        <meshStandardMaterial color="#e6f0c8" roughness={0.42} />
      </mesh>

      {/* Central lily pistils & glossy tri-lobed stigmas */}
      <mesh geometry={pistilsGeo} renderOrder={3}>
        <meshStandardMaterial color="#9ec26a" roughness={0.34} />
      </mesh>

      {/* Warm cinnamon-amber / rust-gold pollen anthers */}
      <mesh geometry={anthersGeo} renderOrder={3}>
        <meshStandardMaterial color="#c46a1f" emissive="#6c2c04" emissiveIntensity={0.28} roughness={0.56} />
      </mesh>

      {/* Airy white Baby's Breath (`Gypsophila`) clouds */}
      <instancedMesh
        ref={babyMeshRef}
        args={[babyFloretGeo, undefined, babyMatrices.length]}
        renderOrder={2}
      >
        <meshStandardMaterial color="#fffdf7" roughness={0.62} side={THREE.DoubleSide} />
      </instancedMesh>

      {/* Lavender-lilac Stock (`Matthiola`) spires */}
      <instancedMesh
        ref={stockMeshRef}
        args={[stockFloretGeo, undefined, stockMatrices.length]}
        renderOrder={2}
      >
        <meshStandardMaterial vertexColors={false} roughness={0.56} side={THREE.DoubleSide} />
      </instancedMesh>

      {/* Feathery bright lime-green Solidago / fern sprigs */}
      <instancedMesh
        ref={fernMeshRef}
        args={[fernTipGeo, undefined, fernMatrices.length]}
        renderOrder={2}
      >
        <meshStandardMaterial color="#7da23c" roughness={0.54} />
      </instancedMesh>

      {/* Continuous curved stems + delicate filler twigs tucked into the waist */}
      <mesh geometry={stemsGeo} renderOrder={0}>
        <meshStandardMaterial color="#426a36" roughness={0.66} metalness={0.02} />
      </mesh>
    </group>
  );
}
