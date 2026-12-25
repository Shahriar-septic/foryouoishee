import * as THREE from 'three';
import { LOVE_LANGUAGES } from '../data/loveLanguages';
import type { TileRect } from './textAtlas';

export interface BloomPlacement {
  readonly id: number;
  readonly pos: readonly [number, number, number];
  /** Euler XYZ orientation facing outward/forward */
  readonly rot: readonly [number, number, number];
  readonly scale: number;
  /** Phase 3 unfurling delay (0 = central hero lily in Phase 1) */
  readonly bloomOrder: number;
  /** Tint shift (-0.5 cooler amethyst .. +0.5 richer stargazer rose) */
  readonly hueShift: number;
  /** Offset into the 143-language list so every bloom highlights diverse scripts */
  readonly languageOffset: number;
  /** Stem bend midpoint offset relative to straight line from base to waist */
  readonly stemBow: readonly [number, number, number];
}

export interface BudPlacement {
  readonly id: number;
  readonly pos: readonly [number, number, number];
  readonly rot: readonly [number, number, number];
  readonly scale: number;
  readonly openness: number;
  readonly languageOffset: number;
  readonly stemBow: readonly [number, number, number];
}

/** Waist tie position where all 13 stems & pleated silver wrap cinch tightly */
export const BOUQUET_WAIST_Y = -1.62;
export const BOUQUET_SKIRT_Y = -3.65;

/**
 * 9 balanced lush Oriental / Stargazer lily blooms packed tightly into an iconic
 * rounded hand-tied florist dome matching the reference bouquet silhouette!
 * Bloom 0 is the central hero bloom featured in Phase 1 close-up unfurling.
 */
export const BLOOM_PLACEMENTS: readonly BloomPlacement[] = [
  {
    id: 0,
    pos: [0.0, 1.24, 0.56],
    rot: [0.58, 0.0, 0.0],
    scale: 1.18,
    bloomOrder: 0,
    hueShift: 0.14,
    languageOffset: 0,
    stemBow: [0.0, -0.05, 0.12],
  },
  {
    id: 1,
    pos: [-1.18, 1.02, 0.58],
    rot: [0.62, -0.56, 0.28],
    scale: 0.98,
    bloomOrder: 1,
    hueShift: -0.26,
    languageOffset: 16,
    stemBow: [-0.22, -0.04, 0.14],
  },
  {
    id: 2,
    pos: [1.20, 1.00, 0.54],
    rot: [0.60, 0.58, -0.26],
    scale: 1.0,
    bloomOrder: 2,
    hueShift: 0.28,
    languageOffset: 32,
    stemBow: [0.22, -0.04, 0.12],
  },
  {
    id: 3,
    pos: [-0.66, 0.44, 1.26],
    rot: [0.88, -0.34, 0.16],
    scale: 0.92,
    bloomOrder: 3,
    hueShift: 0.18,
    languageOffset: 48,
    stemBow: [-0.14, 0.0, 0.28],
  },
  {
    id: 4,
    pos: [0.68, 0.46, 1.24],
    rot: [0.86, 0.36, -0.16],
    scale: 0.94,
    bloomOrder: 4,
    hueShift: -0.18,
    languageOffset: 64,
    stemBow: [0.14, 0.0, 0.26],
  },
  {
    id: 5,
    pos: [-0.96, 1.84, -0.36],
    rot: [0.30, -0.52, 0.28],
    scale: 0.94,
    bloomOrder: 5,
    hueShift: -0.40,
    languageOffset: 80,
    stemBow: [-0.24, 0.0, -0.14],
  },
  {
    id: 6,
    pos: [0.94, 1.88, -0.34],
    rot: [0.28, 0.50, -0.26],
    scale: 0.95,
    bloomOrder: 6,
    hueShift: 0.36,
    languageOffset: 96,
    stemBow: [0.22, 0.0, -0.14],
  },
  {
    id: 7,
    pos: [0.02, 2.08, -0.78],
    rot: [0.08, 0.02, 0.0],
    scale: 0.96,
    bloomOrder: 7,
    hueShift: -0.12,
    languageOffset: 112,
    stemBow: [0.02, 0.04, -0.24],
  },
  {
    id: 8,
    pos: [0.0, 0.16, 1.48],
    rot: [1.04, 0.0, 0.0],
    scale: 0.86,
    bloomOrder: 8,
    hueShift: 0.38,
    languageOffset: 127,
    stemBow: [0.0, 0.02, 0.34],
  },
];

/** 4 sculptural closed/cracking lily buds framing the tight upper dome crown */
export const BUD_PLACEMENTS: readonly BudPlacement[] = [
  {
    id: 0,
    pos: [-1.58, 1.64, -0.06],
    rot: [0.32, -0.76, 0.44],
    scale: 0.68,
    openness: 0.06,
    languageOffset: 10,
    stemBow: [-0.34, 0.0, -0.02],
  },
  {
    id: 1,
    pos: [1.56, 1.68, -0.08],
    rot: [0.30, 0.78, -0.44],
    scale: 0.70,
    openness: 0.10,
    languageOffset: 42,
    stemBow: [0.34, 0.0, -0.02],
  },
  {
    id: 2,
    pos: [-0.54, 2.48, -0.26],
    rot: [0.08, -0.24, 0.22],
    scale: 0.66,
    openness: 0.09,
    languageOffset: 74,
    stemBow: [-0.14, 0.0, -0.10],
  },
  {
    id: 3,
    pos: [0.62, 2.46, -0.24],
    rot: [0.10, 0.26, -0.20],
    scale: 0.64,
    openness: 0.12,
    languageOffset: 106,
    stemBow: [0.16, 0.0, -0.10],
  },
];

/**
 * Shared GLSL parametric evaluation for a single lily petal/tepal.
 * Evaluates exact 3D position on the recurved petal surface from:
 * - u in [0, 1] (base throat -> pointed tip)
 * - v in [-1, 1] (left rim -> midrib -> right rim)
 * - tier (0.0 = inner wider petal, 1.0 = outer slightly narrower tepal)
 * - open in [0, 1] (0.0 = tight closed bud, 1.0 = lush recurved bloom)
 */
export const LILY_PETAL_GLSL = /* glsl */ `
  vec3 evalLilyPetal(
    float u,
    float v,
    float petalAngle,
    float tier,
    float open,
    float ripple
  ) {
    float len = mix(1.36, 1.48, tier);
    float maxHalfW = mix(0.45, 0.37, tier);

    // Narrow base, generous rounded belly, gracefully pointed lily tip
    // Clamp base of every pow() away from 0.0 to prevent undefined NaN on Apple Metal / Safari WebKit
    float uSafe = max(u, 0.0001);
    float wProfile = pow(max(sin(pow(uSafe, 0.72) * 3.14159265), 0.0001), 0.74);
    float marginWave = 1.0 + 0.065 * sin(u * 13.0 + tier * 1.9) * open;
    float halfW = maxHalfW * wProfile * marginWave;

    // Closed bud arches outward slightly then kisses shut near tip
    float budAngle = 0.42 * (1.0 - 1.55 * pow(uSafe, 1.15));
    // Open bloom flares into a sensual trumpet then recurves outward dramatically
    float openFlare = mix(0.42, 1.24, pow(uSafe, 0.80));
    float recurve = mix(0.58, 0.84, tier) * smoothstep(0.46, 1.0, u) * pow(max(u - 0.36, 0.0001), 1.35);
    float slopeAngle = mix(budAngle, openFlare + recurve, open) + ripple * 0.14 * u;

    // Approximate centerline arc (radial out r, vertical up y)
    // Integrate along a quick 5-step midpoint curve for ultra-faithful curvature
    float ds = u / 5.0;
    float r = mix(0.06, 0.085, tier);
    float y = mix(0.0, -0.02, tier);
    for (int i = 0; i < 5; i++) {
      float su = max((float(i) + 0.5) * ds, 0.0001);
      float sBud = 0.42 * (1.0 - 1.55 * pow(su, 1.15));
      float sFlare = mix(0.42, 1.24, pow(su, 0.80));
      float sRec = mix(0.58, 0.84, tier) * smoothstep(0.46, 1.0, su) * pow(max(su - 0.36, 0.0001), 1.35);
      float ang = mix(sBud, sFlare + sRec, open) + ripple * 0.14 * su;
      r += sin(ang) * len * ds;
      y += cos(ang) * len * ds;
    }

    // Concave midrib trough near base relaxing to gentle arch near recurved tip
    float cupDepth = mix(0.115, 0.055, u) * mix(1.0, 0.88, open);
    float ruffle = 0.042 * sin(u * 15.0 + v * 3.14159 + tier * 2.4) * v * v * open * smoothstep(0.18, 0.85, u);
    float lateralCup = (v * v - 0.25) * cupDepth + ruffle;

    // Build orthonormal radial frame around stem axis
    float ca = cos(petalAngle);
    float sa = sin(petalAngle);
    vec3 radial = vec3(ca, 0.0, sa);
    vec3 side = vec3(-sa, 0.0, ca);
    vec3 outNormal = vec3(ca * cos(slopeAngle), -sin(slopeAngle), sa * cos(slopeAngle));

    vec3 center = radial * r + vec3(0.0, y, 0.0);
    // Offset slightly inward along outNormal at midrib for crisp cupped sculptural form
    return center + side * (v * halfW) - outNormal * lateralCup + outNormal * (ripple * 0.03 * sin(u * 7.0));
  }
`;

export interface PetalRibbonGeometryData {
  readonly geometry: THREE.BufferGeometry;
  readonly petalMetaList: readonly { langId: number; petalIndex: number }[];
}

/**
 * Deterministic seeded PRNG for reproducible gorgeous bouquet composition.
 */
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

/**
 * Builds the 100% typographic 6-petal geometry for a single lily bloom (or bud).
 * Every petal consists of 19 curved longitudinal phrase ribbons packed cleanly
 * along the petal surface veins — zero opaque meshes!
 */
export function buildTypographicLilyGeometry(
  tiles: readonly TileRect[],
  languageOffset: number,
  seed: number,
  options?: {
    ribbonsPerPetal?: number;
    segmentsPerRibbon?: number;
    isBud?: boolean;
    fixedOpenness?: number;
  },
): THREE.BufferGeometry {
  const ribbonsPerPetal = options?.ribbonsPerPetal ?? 11;
  const segments = options?.segmentsPerRibbon ?? 24;
  const isBud = options?.isBud ?? false;
  const fixedOpenness = options?.fixedOpenness ?? 0.08;
  const rand = mulberry32(seed);

  const positions: number[] = [];
  const uvLocal: number[] = []; // (s along tile, t across glyph height)
  const tileUvBounds: number[] = []; // (u0, v0, u1, v1)
  const petalMeta: number[] = []; // (petalAngle, tier, atlasIdx, ribbonNorm)
  const paramUV: number[] = []; // (u along petal, v across petal, halfRibbonW, sideSign)
  const langIdAttr: number[] = []; // 1..143 for spotlight highlighting
  const budAttr: number[] = []; // (isBud ? 1 : 0, fixedOpenness, randSeed)
  const indices: number[] = [];

  const totalLangs = LOVE_LANGUAGES.length;
  let vertexOffset = 0;

  for (let petalIdx = 0; petalIdx < 6; petalIdx += 1) {
    const isOuter = petalIdx % 2 === 1;
    const tier = isOuter ? 1.0 : 0.0;
    const petalAngle = (petalIdx * Math.PI) / 3;

    for (let rIdx = 0; rIdx < ribbonsPerPetal; rIdx += 1) {
      const rNorm = ribbonsPerPetal === 1 ? 0.5 : rIdx / (ribbonsPerPetal - 1);
      const vLane = (rNorm - 0.5) * 1.92; // [-0.96, 0.96]

      // Inner veins span nearly full length; outer rim veins hug gracefully toward belly-to-tip
      const edgeDist = Math.abs(vLane);
      const uStart = 0.03 + edgeDist * edgeDist * 0.045;
      const uEnd = 0.99 - edgeDist * edgeDist * 0.025;

      // Distribute all 143 languages organically across petals and lanes
      const langIdx = (languageOffset + petalIdx * 7 + rIdx) % totalLangs;
      const tile = tiles[langIdx] ?? tiles[0];
      const langEntry = LOVE_LANGUAGES[langIdx];
      if (!tile || !langEntry) continue;

      // Well-spaced non-overlapping ribbons so every single letter & bullet "•" reads razor-sharp!
      const isRim = rIdx === 0 || rIdx === ribbonsPerPetal - 1;
      const isMidrib = rIdx === Math.floor(ribbonsPerPetal / 2);
      const halfWidth = isBud
        ? 0.032 + (1 - edgeDist) * 0.008
        : isRim
          ? 0.028
          : isMidrib
            ? 0.036
            : 0.030 + (1 - edgeDist) * 0.006;

      // Exact natural repeat ratio along petal length so glyphs stay 1:1 unstretched!
      const repeatS = isBud ? 1.8 : 2.0;
      const phaseSeed = rand();

      for (let seg = 0; seg <= segments; seg += 1) {
        const f = seg / segments;
        const u = uStart + (uEnd - uStart) * f;
        const sTile = f * repeatS;

        for (let side = -1; side <= 1; side += 2) {
          positions.push(0, 0, 0); // Computed analytically in vertex shader
          uvLocal.push(sTile, side > 0 ? 1.0 : 0.0);
          tileUvBounds.push(tile.u0, tile.v0, tile.u1, tile.v1);
          petalMeta.push(petalAngle, tier, tile.atlasIndex, rNorm);
          paramUV.push(u, vLane, halfWidth, side);
          langIdAttr.push(langEntry.id);
          budAttr.push(isBud ? 1.0 : 0.0, fixedOpenness, phaseSeed);
        }
      }

      for (let seg = 0; seg < segments; seg += 1) {
        const a = vertexOffset + seg * 2;
        const b = a + 1;
        const c = a + 2;
        const d = a + 3;
        indices.push(a, c, b, b, c, d);
      }

      vertexOffset += (segments + 1) * 2;
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('aUvLocal', new THREE.Float32BufferAttribute(uvLocal, 2));
  geometry.setAttribute('aTileUv', new THREE.Float32BufferAttribute(tileUvBounds, 4));
  geometry.setAttribute('aPetalMeta', new THREE.Float32BufferAttribute(petalMeta, 4));
  geometry.setAttribute('aParam', new THREE.Float32BufferAttribute(paramUV, 4));
  geometry.setAttribute('aLangId', new THREE.Float32BufferAttribute(langIdAttr, 1));
  geometry.setAttribute('aBudMeta', new THREE.Float32BufferAttribute(budAttr, 3));
  geometry.setIndex(indices);
  // Generous bounding sphere so frustum culling never clips animated petals
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.7, 0), 2.8);
  return geometry;
}

/**
 * Merges multiple transformed bud geometries into a single low-draw-call geometry.
 */
export function buildMergedBudsGeometry(tiles: readonly TileRect[]): THREE.BufferGeometry {
  const dummy = new THREE.Object3D();
  const mat = new THREE.Matrix4();

  const positions: number[] = [];
  const uvLocal: number[] = [];
  const tileUvBounds: number[] = [];
  const petalMeta: number[] = [];
  const paramUV: number[] = [];
  const langIdAttr: number[] = [];
  const budAttr: number[] = [];
  const indices: number[] = [];
  // Per-bud world transform baked into attributes so vertex shader evaluates locally then transforms!
  const matCol0: number[] = [];
  const matCol1: number[] = [];
  const matCol2: number[] = [];
  const matCol3: number[] = [];

  let offset = 0;
  for (const bud of BUD_PLACEMENTS) {
    const g = buildTypographicLilyGeometry(tiles, bud.languageOffset, 900 + bud.id * 31, {
      ribbonsPerPetal: 7,
      segmentsPerRibbon: 16,
      isBud: true,
      fixedOpenness: bud.openness,
    });
    dummy.position.set(bud.pos[0], bud.pos[1], bud.pos[2]);
    dummy.rotation.set(bud.rot[0], bud.rot[1], bud.rot[2]);
    dummy.scale.setScalar(bud.scale);
    dummy.updateMatrix();
    mat.copy(dummy.matrix);
    const e = mat.elements;

    const pArr = g.getAttribute('position').array as Float32Array;
    const uvArr = g.getAttribute('aUvLocal').array as Float32Array;
    const tArr = g.getAttribute('aTileUv').array as Float32Array;
    const pmArr = g.getAttribute('aPetalMeta').array as Float32Array;
    const prArr = g.getAttribute('aParam').array as Float32Array;
    const lArr = g.getAttribute('aLangId').array as Float32Array;
    const bArr = g.getAttribute('aBudMeta').array as Float32Array;
    const idxArr = g.getIndex()?.array;
    if (!idxArr) continue;

    const vCount = pArr.length / 3;
    for (let i = 0; i < vCount; i += 1) {
      positions.push(pArr[i * 3] ?? 0, pArr[i * 3 + 1] ?? 0, pArr[i * 3 + 2] ?? 0);
      uvLocal.push(uvArr[i * 2] ?? 0, uvArr[i * 2 + 1] ?? 0);
      tileUvBounds.push(
        tArr[i * 4] ?? 0,
        tArr[i * 4 + 1] ?? 0,
        tArr[i * 4 + 2] ?? 0,
        tArr[i * 4 + 3] ?? 0,
      );
      petalMeta.push(
        pmArr[i * 4] ?? 0,
        pmArr[i * 4 + 1] ?? 0,
        pmArr[i * 4 + 2] ?? 0,
        pmArr[i * 4 + 3] ?? 0,
      );
      paramUV.push(
        prArr[i * 4] ?? 0,
        prArr[i * 4 + 1] ?? 0,
        prArr[i * 4 + 2] ?? 0,
        prArr[i * 4 + 3] ?? 0,
      );
      langIdAttr.push(lArr[i] ?? 1);
      budAttr.push(bArr[i * 3] ?? 1, bArr[i * 3 + 1] ?? 0.08, bArr[i * 3 + 2] ?? 0);

      matCol0.push(e[0] ?? 1, e[1] ?? 0, e[2] ?? 0, e[3] ?? 0);
      matCol1.push(e[4] ?? 0, e[5] ?? 1, e[6] ?? 0, e[7] ?? 0);
      matCol2.push(e[8] ?? 0, e[9] ?? 0, e[10] ?? 1, e[11] ?? 0);
      matCol3.push(e[12] ?? 0, e[13] ?? 0, e[14] ?? 0, e[15] ?? 1);
    }

    for (let i = 0; i < idxArr.length; i += 1) {
      indices.push((idxArr[i] ?? 0) + offset);
    }
    offset += vCount;
    g.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  merged.setAttribute('aUvLocal', new THREE.Float32BufferAttribute(uvLocal, 2));
  merged.setAttribute('aTileUv', new THREE.Float32BufferAttribute(tileUvBounds, 4));
  merged.setAttribute('aPetalMeta', new THREE.Float32BufferAttribute(petalMeta, 4));
  merged.setAttribute('aParam', new THREE.Float32BufferAttribute(paramUV, 4));
  merged.setAttribute('aLangId', new THREE.Float32BufferAttribute(langIdAttr, 1));
  merged.setAttribute('aBudMeta', new THREE.Float32BufferAttribute(budAttr, 3));
  merged.setAttribute('aMatCol0', new THREE.Float32BufferAttribute(matCol0, 4));
  merged.setAttribute('aMatCol1', new THREE.Float32BufferAttribute(matCol1, 4));
  merged.setAttribute('aMatCol2', new THREE.Float32BufferAttribute(matCol2, 4));
  merged.setAttribute('aMatCol3', new THREE.Float32BufferAttribute(matCol3, 4));
  merged.setIndex(indices);
  merged.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 2.1, -0.2), 3.6);
  return merged;
}

/**
 * Helper to append a curved ribbon strip along a 3D curve into raw attribute arrays.
 */
function appendCurveRibbon(
  curve: THREE.Curve<THREE.Vector3>,
  segments: number,
  widthFn: (t: number) => number,
  normalHint: THREE.Vector3,
  tile: TileRect,
  langId: number,
  meta0: number,
  meta1: number,
  buffers: {
    pos: number[];
    uv: number[];
    tileUv: number[];
    meta: number[]; // (atlasIdx, meta0, meta1, t)
    langId: number[];
    idx: number[];
  },
  vertexCursor: { value: number },
  sideTwist = 0,
): void {
  const start = vertexCursor.value;
  const pt = new THREE.Vector3();
  const tan = new THREE.Vector3();
  const side = new THREE.Vector3();
  const rotAxis = new THREE.Vector3();

  // Compute natural UV tile repeat along curve length so glyphs stay razor-sharp and unstretched
  const curveLen = curve.getLength();
  const avgFullWidth = Math.max(0.02, (widthFn(0.15) + widthFn(0.5) + widthFn(0.85)) * (2 / 3));
  const repeatS = Math.max(1, Math.round(curveLen / (avgFullWidth * tile.tileAspect)));

  for (let i = 0; i <= segments; i += 1) {
    const t = i / segments;
    curve.getPointAt(t, pt);
    curve.getTangentAt(t, tan).normalize();

    side.crossVectors(tan, normalHint);
    if (side.lengthSq() < 1e-4) {
      side.crossVectors(tan, new THREE.Vector3(1, 0, 0));
    }
    side.normalize();

    if (sideTwist !== 0) {
      rotAxis.copy(tan);
      side.applyAxisAngle(rotAxis, sideTwist * t);
    }

    const hw = widthFn(t);

    // Bottom edge
    buffers.pos.push(pt.x - side.x * hw, pt.y - side.y * hw, pt.z - side.z * hw);
    buffers.uv.push(t * repeatS, 0.0);
    buffers.tileUv.push(tile.u0, tile.v0, tile.u1, tile.v1);
    buffers.meta.push(tile.atlasIndex, meta0, meta1, t);
    buffers.langId.push(langId);

    // Top edge
    buffers.pos.push(pt.x + side.x * hw, pt.y + side.y * hw, pt.z + side.z * hw);
    buffers.uv.push(t * repeatS, 1.0);
    buffers.tileUv.push(tile.u0, tile.v0, tile.u1, tile.v1);
    buffers.meta.push(tile.atlasIndex, meta0, meta1, t);
    buffers.langId.push(langId);
  }

  for (let i = 0; i < segments; i += 1) {
    const a = start + i * 2;
    buffers.idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
  }
  vertexCursor.value += (segments + 1) * 2;
}

/**
 * Builds ALL 13 converging slender stems (9 blooms + 4 buds) as helically wrapped
 * emerald-to-mint typographic phrase ribbons converging tightly at the bow waist.
 */
export function buildBouquetStemsGeometry(tiles: readonly TileRect[]): THREE.BufferGeometry {
  const buffers = {
    pos: [] as number[],
    uv: [] as number[],
    tileUv: [] as number[],
    meta: [] as number[],
    langId: [] as number[],
    idx: [] as number[],
  };
  const cursor = { value: 0 };
  const allHeads = [
    ...BLOOM_PLACEMENTS.map((b, i) => ({
      pos: b.pos,
      bow: b.stemBow,
      langBase: b.languageOffset,
      spreadX: Math.cos(i * 0.72) * 0.42,
      spreadZ: Math.sin(i * 0.72) * 0.34,
    })),
    ...BUD_PLACEMENTS.map((b, i) => ({
      pos: b.pos,
      bow: b.stemBow,
      langBase: b.languageOffset + 12,
      spreadX: Math.cos(i * 1.45 + 0.5) * 0.38,
      spreadZ: Math.sin(i * 1.45 + 0.5) * 0.32,
    })),
  ];

  const totalLangs = LOVE_LANGUAGES.length;

  allHeads.forEach((head, idx) => {
    const p0 = new THREE.Vector3(head.pos[0], head.pos[1] - 0.06, head.pos[2]);
    const p1 = new THREE.Vector3(
      head.pos[0] * 0.62 + head.bow[0],
      (head.pos[1] + BOUQUET_WAIST_Y) * 0.52 + head.bow[1],
      head.pos[2] * 0.60 + head.bow[2],
    );
    const p2 = new THREE.Vector3(
      (head.pos[0] * 0.12),
      BOUQUET_WAIST_Y + 0.12,
      (head.pos[2] * 0.10),
    );
    const p3 = new THREE.Vector3(
      -head.pos[0] * 0.24 + head.spreadX * 0.35,
      BOUQUET_SKIRT_Y + 0.32 + (idx % 3) * 0.12,
      -head.pos[2] * 0.22 + head.spreadZ * 0.35,
    );

    const curve = new THREE.CatmullRomCurve3([p0, p1, p2, p3]);
    // 3 braided typographic strands wrapping each stem so stems look 100% solid-free & 3D from 360°
    for (let strand = 0; strand < 3; strand += 1) {
      const langIdx = (head.langBase + strand * 11 + idx * 3) % totalLangs;
      const tile = tiles[langIdx] ?? tiles[0];
      const entry = LOVE_LANGUAGES[langIdx];
      if (!tile || !entry) continue;

      const angle = (strand * Math.PI * 2) / 3;
      const normalHint = new THREE.Vector3(Math.cos(angle), 0.15, Math.sin(angle)).normalize();
      appendCurveRibbon(
        curve,
        24,
        (t) => 0.036 * (1 - 0.14 * t),
        normalHint,
        tile,
        entry.id,
        0.0, // type 0 = stem
        strand / 3,
        buffers,
        cursor,
        Math.PI * 2.2,
      );
    }
  });

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(buffers.pos, 3));
  g.setAttribute('aUvLocal', new THREE.Float32BufferAttribute(buffers.uv, 2));
  g.setAttribute('aTileUv', new THREE.Float32BufferAttribute(buffers.tileUv, 4));
  g.setAttribute('aMeta', new THREE.Float32BufferAttribute(buffers.meta, 4));
  g.setAttribute('aLangId', new THREE.Float32BufferAttribute(buffers.langId, 1));
  g.setIndex(buffers.idx);
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, -0.4, 0), 5.0);
  return g;
}

/**
 * Builds 44 dense arching lance-shaped lily leaves fanning tightly into a rich
 * velvety emerald collar cradling the pink lily dome right inside the pleated wrap!
 */
export function buildBouquetLeavesGeometry(tiles: readonly TileRect[]): THREE.BufferGeometry {
  const buffers = {
    pos: [] as number[],
    uv: [] as number[],
    tileUv: [] as number[],
    meta: [] as number[],
    langId: [] as number[],
    idx: [] as number[],
  };
  const cursor = { value: 0 };
  const rand = mulberry32(4207);
  const totalLangs = LOVE_LANGUAGES.length;

  const leafCount = 34;
  for (let i = 0; i < leafCount; i += 1) {
    const tier = i < 19 ? 0 : 1;
    const perRing = tier === 0 ? 19 : 15;
    const angle =
      ((i % perRing) / perRing) * Math.PI * 2 + tier * 0.18 + (rand() - 0.5) * 0.12;
    const baseY = tier === 0 ? -1.02 + rand() * 0.52 : -0.35 + rand() * 0.80;
    const baseR = tier === 0 ? 0.38 + rand() * 0.18 : 0.48 + rand() * 0.24;
    const leafLen = tier === 0 ? 1.85 + rand() * 0.65 : 1.32 + rand() * 0.55;
    const maxLeafW = tier === 0 ? 0.36 + rand() * 0.08 : 0.28 + rand() * 0.06;
    const droop = tier === 0 ? 0.82 + rand() * 0.36 : 0.46 + rand() * 0.34;

    const dirX = Math.cos(angle);
    const dirZ = Math.sin(angle);
    const sideX = -dirZ;
    const sideZ = dirX;

    // 5 well-spaced legible emerald typography lanes per leaf (clean gaps between lines!)
    const lanes = 5;
    for (let l = 0; l < lanes; l += 1) {
      const lNorm = l / (lanes - 1);
      const vLane = (lNorm - 0.5) * 2.0; // [-1, 1]
      const laneEdge = Math.abs(vLane);

      const pts: THREE.Vector3[] = [];
      for (let s = 0; s <= 6; s += 1) {
        const u = s / 6;
        const outDist = baseR + leafLen * (0.86 * u + 0.16 * Math.sin(u * Math.PI));
        const y = baseY + leafLen * (0.64 * u - droop * u * u * 0.68);
        const w = maxLeafW * Math.sin(Math.pow(u, 0.7) * Math.PI);
        const cup = (1 - vLane * vLane) * 0.048 * Math.sin(u * Math.PI);
        pts.push(
          new THREE.Vector3(
            dirX * outDist + sideX * vLane * w,
            y - cup,
            dirZ * outDist + sideZ * vLane * w,
          ),
        );
      }

      const curve = new THREE.CatmullRomCurve3(pts);
      const langIdx = (i * 5 + l * 3) % totalLangs;
      const tile = tiles[langIdx] ?? tiles[0];
      const entry = LOVE_LANGUAGES[langIdx];
      if (!tile || !entry) continue;

      const normalHint = new THREE.Vector3(-dirX * 0.25, 1.0, -dirZ * 0.25).normalize();
      appendCurveRibbon(
        curve,
        16,
        () => 0.032 + (1 - laneEdge) * 0.008,
        normalHint,
        tile,
        entry.id,
        1.0, // type 1 = leaf
        laneEdge,
        buffers,
        cursor,
      );
    }
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(buffers.pos, 3));
  g.setAttribute('aUvLocal', new THREE.Float32BufferAttribute(buffers.uv, 2));
  g.setAttribute('aTileUv', new THREE.Float32BufferAttribute(buffers.tileUv, 4));
  g.setAttribute('aMeta', new THREE.Float32BufferAttribute(buffers.meta, 4));
  g.setAttribute('aLangId', new THREE.Float32BufferAttribute(buffers.langId, 1));
  g.setIndex(buffers.idx);
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.2, 0), 4.4);
  return g;
}

/**
 * Builds the iconic SCULPTED PLEATED SILVER-WHITE TYPOGRAPHIC WRAPPING PAPER
 * inspired directly by the reference bouquet:
 * - Dense packed glowing typographic ribbons forming real folded accordion paper
 *   (zero sparse wireframe cage look!)
 * - Lower cinched cylinder skirt below the waist bow (-3.65 to -1.62)
 * - Upper flaring chalice cup scooping softly down in front to reveal the dense
 *   green leaf & baby's-breath collar while fanning out luxuriously at sides/back
 * - Baked pleat crest/valley lighting in aMeta.z so folds read unmistakably as 3D paper!
 */
export function buildWrapMeshGeometry(tiles: readonly TileRect[]): THREE.BufferGeometry {
  const buffers = {
    pos: [] as number[],
    uv: [] as number[],
    tileUv: [] as number[],
    meta: [] as number[],
    langId: [] as number[],
    idx: [] as number[],
  };
  const cursor = { value: 0 };
  const totalLangs = LOVE_LANGUAGES.length;

  const numPleats = 12;

  const evalWrapPoint = (
    t: number,
    theta: number,
  ): { pt: THREE.Vector3; crestShade: number; isUpper: number } => {
    const waistT = 0.50;
    const isLower = t < waistT;
    const pleatWave = Math.cos(theta * numPleats + (isLower ? 0.0 : (t - waistT) * 2.2));
    const subPleat = Math.sin(theta * (numPleats * 0.5) + 0.8);

    // Classic florist silhouette: slim tucked waist (r = 0.36), slightly flared base (r = 0.58),
    // dramatic curved chalice flaring out to r = 2.38 cradling the bouquet!
    let r: number;
    let y: number;
    let pleatDepth: number;

    if (isLower) {
      const f = (waistT - t) / waistT; // 0 at waist -> 1 at bottom cut
      r = 0.36 + f * 0.22 + Math.pow(f, 1.8) * 0.06;
      y = BOUQUET_WAIST_Y - f * (BOUQUET_WAIST_Y - BOUQUET_SKIRT_Y);
      pleatDepth = 0.045 + f * 0.055;
    } else {
      const f = (t - waistT) / (1.0 - waistT); // 0 at waist -> 1 at top collar rim
      // Graceful curved tulip/chalice trumpet flare (matching reference swooping side panels!)
      r = 0.36 + Math.pow(f, 1.24) * 2.02;
      // Front scoops nicely lower (sin(theta) > 0 is +Z), sides sweep upward, back rises gently
      const frontScoop = Math.max(0, Math.sin(theta)) * 0.58 * f;
      const sideLift = Math.abs(Math.cos(theta)) * 0.42 * f;
      const backLift = Math.max(0, -Math.sin(theta)) * 0.62 * f;
      y = BOUQUET_WAIST_Y + f * 1.98 + sideLift + backLift - frontScoop;
      pleatDepth = 0.05 + f * 0.16;
    }

    const rFinal = r + pleatWave * pleatDepth + subPleat * pleatDepth * 0.28;
    // Normalized fold lighting: 1.0 on raised glowing silver ridges, 0.0 in deep cool valleys
    const crestShade = THREE.MathUtils.clamp(0.5 + 0.46 * pleatWave + 0.14 * subPleat, 0.0, 1.0);
    return {
      pt: new THREE.Vector3(Math.cos(theta) * rFinal, y, Math.sin(theta) * rFinal),
      crestShade,
      isUpper: isLower ? 0.0 : 1.0,
    };
  };

  // 48 well-spaced pleated paper strips wrapped cleanly around 360° with crisp dark breathing gaps
  const strips = 48;
  const vSegs = 28;
  for (let s = 0; s < strips; s += 1) {
    const theta = (s / strips) * Math.PI * 2;
    const pts: THREE.Vector3[] = [];
    const shades: number[] = [];

    for (let k = 0; k <= 12; k += 1) {
      const t = k / 12;
      const twist = t > 0.5 ? Math.sin(theta * 2.0) * 0.06 * (t - 0.5) * 2.0 : 0;
      const info = evalWrapPoint(t, theta + twist);
      pts.push(info.pt);
      shades.push(info.crestShade);
    }

    const curve = new THREE.CatmullRomCurve3(pts);
    const langIdx = (s * 3) % totalLangs;
    const tile = tiles[langIdx] ?? tiles[0];
    const entry = LOVE_LANGUAGES[langIdx];
    if (!tile || !entry) continue;

    // Outward tangent perpendicular to radial direction so ribbon lies FLAT along paper surface!
    const normalHint = new THREE.Vector3(Math.cos(theta), -0.35, Math.sin(theta)).normalize();

    const start = cursor.value;
    const curveLen = curve.getLength();
    const repeatS = Math.max(1, Math.round(curveLen / (0.14 * tile.tileAspect)));
    const p = new THREE.Vector3();
    const tan = new THREE.Vector3();
    const side = new THREE.Vector3();

    for (let i = 0; i <= vSegs; i += 1) {
      const t = i / vSegs;
      curve.getPointAt(t, p);
      curve.getTangentAt(t, tan).normalize();
      side.crossVectors(tan, normalHint);
      if (side.lengthSq() < 1e-4) side.set(-Math.sin(theta), 0, Math.cos(theta));
      side.normalize();

      // Leave crisp breathing gap between neighboring pleated paper typography lines!
      const localCircumference = 2 * Math.PI * Math.hypot(p.x, p.z);
      const hw = Math.max(0.026, (localCircumference / strips) * 0.41);

      const sPos = t * 12;
      const s0 = Math.min(11, Math.floor(sPos));
      const sf = sPos - s0;
      const shade = (shades[s0] ?? 0.5) * (1 - sf) + (shades[s0 + 1] ?? 0.5) * sf;

      buffers.pos.push(p.x - side.x * hw, p.y - side.y * hw, p.z - side.z * hw);
      buffers.uv.push(t * repeatS, 0.0);
      buffers.tileUv.push(tile.u0, tile.v0, tile.u1, tile.v1);
      buffers.meta.push(tile.atlasIndex, 0.0, shade, t);
      buffers.langId.push(entry.id);

      buffers.pos.push(p.x + side.x * hw, p.y + side.y * hw, p.z + side.z * hw);
      buffers.uv.push(t * repeatS, 1.0);
      buffers.tileUv.push(tile.u0, tile.v0, tile.u1, tile.v1);
      buffers.meta.push(tile.atlasIndex, 0.0, shade, t);
      buffers.langId.push(entry.id);
    }

    for (let i = 0; i < vSegs; i += 1) {
      const a = start + i * 2;
      buffers.idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
    cursor.value += (vSegs + 1) * 2;
  }

  // Crisp glowing top scalloped edge rim, mid-paper cuff fold, and bottom skirt hem!
  const trimSpecs: readonly { t: number; width: number }[] = [
    { t: 0.99, width: 0.058 },
    { t: 0.92, width: 0.044 },
    { t: 0.02, width: 0.048 },
  ];
  trimSpecs.forEach((spec, idx) => {
    const pts: THREE.Vector3[] = [];
    for (let k = 0; k <= 40; k += 1) {
      const theta = (k / 40) * Math.PI * 2;
      pts.push(evalWrapPoint(spec.t, theta).pt);
    }
    const curve = new THREE.CatmullRomCurve3(pts, true);
    const tile = tiles[(idx * 31 + 5) % totalLangs] ?? tiles[0];
    const entry = LOVE_LANGUAGES[(idx * 31 + 5) % totalLangs];
    if (!tile || !entry) return;

    appendCurveRibbon(
      curve,
      64,
      () => spec.width,
      new THREE.Vector3(0, 1, 0),
      tile,
      entry.id,
      2.0, // type 2 = crisp bright edge trim
      1.0,
      buffers,
      cursor,
    );
  });

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(buffers.pos, 3));
  g.setAttribute('aUvLocal', new THREE.Float32BufferAttribute(buffers.uv, 2));
  g.setAttribute('aTileUv', new THREE.Float32BufferAttribute(buffers.tileUv, 4));
  g.setAttribute('aMeta', new THREE.Float32BufferAttribute(buffers.meta, 4));
  g.setAttribute('aLangId', new THREE.Float32BufferAttribute(buffers.langId, 1));
  g.setIndex(buffers.idx);
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, -1.5, 0), 4.6);
  return g;
}

/**
 * Builds the iconic shimmering butterfly ribbon bow inspired by the reference video:
 * - Snug waist cinch bands tightly hugging the pleated paper waist
 * - Two arched puffed symmetrical butterfly loops with hollow teardrop openings
 * - Compact gathered center knot
 * - Two curved splayed flowing tails sweeping down toward the bottom skirt hem!
 */
export function buildBowRibbonGeometry(): THREE.BufferGeometry {
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  let cursor = 0;

  const pushRibbon = (
    curve: THREE.Curve<THREE.Vector3>,
    segs: number,
    widthFn: (t: number) => number,
    upHint: THREE.Vector3,
    uvRepeat = 1,
    twist = 0,
  ) => {
    const start = cursor;
    const p = new THREE.Vector3();
    const tan = new THREE.Vector3();
    const side = new THREE.Vector3();

    for (let i = 0; i <= segs; i += 1) {
      const t = i / segs;
      curve.getPointAt(t, p);
      curve.getTangentAt(t, tan).normalize();
      side.crossVectors(tan, upHint);
      if (side.lengthSq() < 1e-4) side.crossVectors(tan, new THREE.Vector3(0, 0, 1));
      side.normalize();
      if (twist !== 0) side.applyAxisAngle(tan, twist * t);
      const hw = widthFn(t);

      pos.push(p.x - side.x * hw, p.y - side.y * hw, p.z - side.z * hw);
      uv.push(t * uvRepeat, 0);
      pos.push(p.x + side.x * hw, p.y + side.y * hw, p.z + side.z * hw);
      uv.push(t * uvRepeat, 1);
    }
    for (let i = 0; i < segs; i += 1) {
      const a = start + i * 2;
      idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
    cursor += (segs + 1) * 2;
  };

  // Snug double waist cinch band wrapping tightly around waist paper pleats
  for (const dy of [-0.07, 0.06]) {
    const waistPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 28; i += 1) {
      const a = (i / 28) * Math.PI * 2;
      waistPts.push(
        new THREE.Vector3(Math.cos(a) * 0.44, BOUQUET_WAIST_Y + dy, Math.sin(a) * 0.44),
      );
    }
    pushRibbon(new THREE.CatmullRomCurve3(waistPts, true), 40, () => 0.11, new THREE.Vector3(0, 1, 0), 3);
  }

  // Symmetrical arched butterfly bow loops with unmistakable hollow center openings!
  for (let side = -1; side <= 1; side += 2) {
    const loopPts = [
      new THREE.Vector3(0.0, BOUQUET_WAIST_Y + 0.02, 0.48),
      new THREE.Vector3(side * 0.42, BOUQUET_WAIST_Y + 0.42, 0.62),
      new THREE.Vector3(side * 0.92, BOUQUET_WAIST_Y + 0.48, 0.56),
      new THREE.Vector3(side * 1.12, BOUQUET_WAIST_Y + 0.18, 0.50),
      new THREE.Vector3(side * 0.88, BOUQUET_WAIST_Y - 0.16, 0.54),
      new THREE.Vector3(side * 0.36, BOUQUET_WAIST_Y - 0.08, 0.52),
      new THREE.Vector3(0.0, BOUQUET_WAIST_Y - 0.02, 0.48),
    ];
    pushRibbon(
      new THREE.CatmullRomCurve3(loopPts),
      40,
      (t) => 0.085 + 0.115 * Math.sin(t * Math.PI),
      new THREE.Vector3(0, 0, 1),
      2.6,
    );

    // Graceful splayed flowing ribbon tails descending all the way to the bottom wrap edge!
    const tailPts = [
      new THREE.Vector3(side * 0.06, BOUQUET_WAIST_Y - 0.06, 0.53),
      new THREE.Vector3(side * 0.24, BOUQUET_WAIST_Y - 0.48, 0.64),
      new THREE.Vector3(side * 0.48, BOUQUET_WAIST_Y - 1.02, 0.68),
      new THREE.Vector3(side * 0.64, BOUQUET_WAIST_Y - 1.56, 0.64),
      new THREE.Vector3(side * 0.72, BOUQUET_WAIST_Y - 2.02, 0.66),
    ];
    pushRibbon(
      new THREE.CatmullRomCurve3(tailPts),
      32,
      (t) => 0.135 + 0.032 * Math.sin(t * Math.PI),
      new THREE.Vector3(0, 0, 1),
      3.0,
      side * 0.22,
    );
  }

  // Compact gathered center knot sitting crisply in front
  const knotPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 16; i += 1) {
    const a = -Math.PI * 0.46 + (i / 16) * Math.PI * 0.92;
    knotPts.push(
      new THREE.Vector3(Math.sin(a) * 0.12, BOUQUET_WAIST_Y + Math.cos(a) * 0.17 - 0.02, 0.52 + Math.cos(a) * 0.14),
    );
  }
  pushRibbon(new THREE.CatmullRomCurve3(knotPts), 18, () => 0.125, new THREE.Vector3(1, 0, 0), 1.2);

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, BOUQUET_WAIST_Y - 0.7, 0.55), 2.8);
  return g;
}

/**
 * Generates stamen filament ribbon data & golden pollen anther transforms
 * for all 9 blooms (6 curved stamens + 1 graceful central pistil per bloom).
 */
export interface StamenAndAntherBuffers {
  readonly filamentsGeometry: THREE.BufferGeometry;
  readonly antherMatrices: Float32Array;
  readonly antherColors: Float32Array;
  readonly antherCount: number;
  readonly spotMatrices: Float32Array;
  readonly spotColors: Float32Array;
  readonly spotCount: number;
}

export function buildStamensPistilsAndSpots(
  tiles: readonly TileRect[],
): StamenAndAntherBuffers {
  const buffers = {
    pos: [] as number[],
    uv: [] as number[],
    tileUv: [] as number[],
    meta: [] as number[],
    langId: [] as number[],
    idx: [] as number[],
  };
  const cursor = { value: 0 };
  const rand = mulberry32(7717);
  const dummy = new THREE.Object3D();
  const bloomMatrix = new THREE.Matrix4();
  const worldVec = new THREE.Vector3();
  const tmpEuler = new THREE.Euler();

  const antherMats: number[] = [];
  const antherCols: number[] = [];
  const spotMats: number[] = [];
  const spotCols: number[] = [];
  const cTmp = new THREE.Color();

  for (const bloom of BLOOM_PLACEMENTS) {
    tmpEuler.set(bloom.rot[0], bloom.rot[1], bloom.rot[2]);
    bloomMatrix.compose(
      new THREE.Vector3(bloom.pos[0], bloom.pos[1], bloom.pos[2]),
      new THREE.Quaternion().setFromEuler(tmpEuler),
      new THREE.Vector3(bloom.scale, bloom.scale, bloom.scale),
    );

    // 6 graceful arched stamens
    for (let s = 0; s < 6; s += 1) {
      const ang = (s * Math.PI) / 3 + 0.24;
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      const len = 0.88 + rand() * 0.14;
      const flare = 0.34 + rand() * 0.08;

      const pts = [
        new THREE.Vector3(ca * 0.04, 0.04, sa * 0.04),
        new THREE.Vector3(ca * (flare * 0.38), len * 0.42, sa * (flare * 0.38)),
        new THREE.Vector3(ca * (flare * 0.82), len * 0.78, sa * (flare * 0.82)),
        new THREE.Vector3(ca * flare, len * 0.96, sa * flare),
      ].map((p) => p.applyMatrix4(bloomMatrix));

      const curve = new THREE.CatmullRomCurve3(pts);
      const tile = tiles[(bloom.languageOffset + s * 4) % LOVE_LANGUAGES.length] ?? tiles[0];
      if (tile) {
        appendCurveRibbon(
          curve,
          10,
          () => 0.016 * bloom.scale,
          new THREE.Vector3(-sa, 0.4, ca),
          tile,
          bloom.id + 1,
          0.0, // filament
          bloom.bloomOrder,
          buffers,
          cursor,
        );
      }

      // Golden glowing pollen anther capsule built from 10 micro-sparkle/glyph quads
      const tip = pts[3];
      if (tip) {
        for (let k = 0; k < 10; k += 1) {
          const along = (k / 9 - 0.5) * 0.18 * bloom.scale;
          const jitter = 0.028 * bloom.scale;
          dummy.position.set(
            tip.x + -sa * along + (rand() - 0.5) * jitter,
            tip.y + (rand() - 0.5) * jitter + Math.abs(along) * 0.1,
            tip.z + ca * along + (rand() - 0.5) * jitter,
          );
          dummy.rotation.set(rand() * 3, rand() * 3, rand() * 3);
          dummy.scale.setScalar((0.055 + rand() * 0.032) * bloom.scale);
          dummy.updateMatrix();
          for (let m = 0; m < 16; m += 1) antherMats.push(dummy.matrix.elements[m] ?? 0);
          // Warm golden-amber HDR pollen tips!
          cTmp.setHex(k % 2 === 0 ? 0xffd26f : 0xffeaa8).multiplyScalar(1.38);
          antherCols.push(cTmp.r, cTmp.g, cTmp.b);
        }
      }
    }

    // 1 central taller pistil with 3-lobed pearlescent amethyst stigma
    const pistilPts = [
      new THREE.Vector3(0, 0.04, 0),
      new THREE.Vector3(0.02, 0.42, 0.03),
      new THREE.Vector3(0.05, 0.84, 0.06),
      new THREE.Vector3(0.07, 1.08, 0.08),
    ].map((p) => p.applyMatrix4(bloomMatrix));
    const pistilCurve = new THREE.CatmullRomCurve3(pistilPts);
    const pTile = tiles[(bloom.languageOffset + 21) % LOVE_LANGUAGES.length] ?? tiles[0];
    if (pTile) {
      appendCurveRibbon(
        pistilCurve,
        10,
        () => 0.020 * bloom.scale,
        new THREE.Vector3(1, 0, 0),
        pTile,
        bloom.id + 1,
        1.0, // pistil
        bloom.bloomOrder,
        buffers,
        cursor,
      );
    }
    const pTip = pistilPts[3];
    if (pTip) {
      for (let lobe = 0; lobe < 3; lobe += 1) {
        const la = (lobe * Math.PI * 2) / 3;
        dummy.position.set(
          pTip.x + Math.cos(la) * 0.04 * bloom.scale,
          pTip.y + 0.015 * bloom.scale,
          pTip.z + Math.sin(la) * 0.04 * bloom.scale,
        );
        dummy.scale.setScalar(0.072 * bloom.scale);
        dummy.updateMatrix();
        for (let m = 0; m < 16; m += 1) antherMats.push(dummy.matrix.elements[m] ?? 0);
        cTmp.setHex(0xe8d0ff).multiplyScalar(1.22);
        antherCols.push(cTmp.r, cTmp.g, cTmp.b);
      }
    }

    // Stargazer luminous throat freckles/spots scattered along open inner petal faces
    for (let p = 0; p < 6; p += 1) {
      const pAng = (p * Math.PI) / 3;
      const tier = p % 2;
      const ca = Math.cos(pAng);
      const sa = Math.sin(pAng);
      for (let k = 0; k < 10; k += 1) {
        const u = 0.14 + rand() * 0.44;
        const v = (rand() - 0.5) * 1.15;
        const len = tier === 1 ? 1.48 : 1.36;
        const maxW = tier === 1 ? 0.37 : 0.45;
        const hw = maxW * Math.pow(Math.sin(Math.pow(u, 0.72) * Math.PI), 0.74);
        const flare = 0.42 + (1.24 - 0.42) * Math.pow(u, 0.80);
        const r = (tier === 1 ? 0.085 : 0.06) + Math.sin(flare * 0.78) * len * u * 0.82;
        const y = Math.cos(flare * 0.78) * len * u * 0.88;
        worldVec
          .set(ca * r - sa * v * hw, y - (v * v - 0.25) * 0.08, sa * r + ca * v * hw)
          .applyMatrix4(bloomMatrix);

        dummy.position.copy(worldVec);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar((0.026 + rand() * 0.018) * bloom.scale);
        dummy.updateMatrix();
        for (let m = 0; m < 16; m += 1) spotMats.push(dummy.matrix.elements[m] ?? 0);
        cTmp.setHex(k % 3 === 0 ? 0xff9ad6 : 0xd43898).multiplyScalar(1.25);
        spotCols.push(cTmp.r, cTmp.g, cTmp.b);
      }
    }
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(buffers.pos, 3));
  g.setAttribute('aUvLocal', new THREE.Float32BufferAttribute(buffers.uv, 2));
  g.setAttribute('aTileUv', new THREE.Float32BufferAttribute(buffers.tileUv, 4));
  g.setAttribute('aMeta', new THREE.Float32BufferAttribute(buffers.meta, 4));
  g.setAttribute('aLangId', new THREE.Float32BufferAttribute(buffers.langId, 1));
  g.setIndex(buffers.idx);
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.3, 0.4), 4.2);

  return {
    filamentsGeometry: g,
    antherMatrices: new Float32Array(antherMats),
    antherColors: new Float32Array(antherCols),
    antherCount: antherMats.length / 16,
    spotMatrices: new Float32Array(spotMats),
    spotColors: new Float32Array(spotCols),
    spotCount: spotMats.length / 16,
  };
}

/**
 * Generates delicate baby's-breath filler sparkle sprays ringing the upper collar
 * right above the pleated silver paper rim and tucked softly among the green leaves!
 */
export function buildBabysBreathSparkles(): {
  readonly matrices: Float32Array;
  readonly colors: Float32Array;
  readonly count: number;
} {
  const rand = mulberry32(2026);
  const dummy = new THREE.Object3D();
  const matrices: number[] = [];
  const colors: number[] = [];
  const c = new THREE.Color();

  // Ring of lush sparkling gypsophila clouds hugging the pleated paper rim & leaf collar
  const sprays = 68;
  for (let s = 0; s < sprays; s += 1) {
    const theta = (s / sprays) * Math.PI * 2 + (rand() - 0.5) * 0.18;
    const isRim = s < 44;
    const rad = isRim ? 1.55 + rand() * 0.72 : 0.72 + rand() * 1.15;
    const frontScoop = Math.max(0, Math.sin(theta)) * 0.42;
    const cy = isRim
      ? -0.22 + rand() * 0.92 - frontScoop
      : 0.15 + rand() * 1.75;
    const cx = Math.cos(theta) * rad;
    const cz = Math.sin(theta) * rad * 0.86;
    const dots = 6 + Math.floor(rand() * 4);
    for (let d = 0; d < dots; d += 1) {
      dummy.position.set(
        cx + (rand() - 0.5) * 0.36,
        cy + (rand() - 0.5) * 0.28,
        cz + (rand() - 0.5) * 0.36,
      );
      dummy.scale.setScalar(0.032 + rand() * 0.042);
      dummy.updateMatrix();
      for (let m = 0; m < 16; m += 1) matrices.push(dummy.matrix.elements[m] ?? 0);
      const tint = rand();
      if (tint < 0.65) c.setHex(0xffffff).multiplyScalar(1.26);
      else if (tint < 0.88) c.setHex(0xffd8f0).multiplyScalar(1.16);
      else c.setHex(0xcbe8ff).multiplyScalar(1.06);
      colors.push(c.r, c.g, c.b);
    }
  }

  return {
    matrices: new Float32Array(matrices),
    colors: new Float32Array(colors),
    count: matrices.length / 16,
  };
}
