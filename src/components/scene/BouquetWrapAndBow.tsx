import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { createSecretPaperTextures } from '../../utils/secretPaperTexture';
import { createBowInscriptionTexture } from '../../utils/textAtlas';

const PAPER_VERTEX_SHADER = /* glsl */ `
  attribute float aLayerShade;

  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewDir;
  varying float vDist;
  varying float vLayerShade;

  void main() {
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPos;
    vUv = uv;
    vNormalView = normalize(normalMatrix * normal + vec3(0.0, 0.0, 0.0001));
    vViewDir = normalize(-mvPos.xyz + vec3(0.0, 0.0, 0.0001));
    vDist = length(mvPos.xyz);
    vLayerShade = aLayerShade;
  }
`;

/**
 * Creamy lavender-tinted matte luxury wrapping paper shader carrying the FULL
 * verbatim love letter from Rafi to Oishee in 4 balanced un-mirrored columns.
 * - Full View: delicate whispered plum-charcoal text woven into the paper (~16%)
 * - Zoomed In / Secret Paper: crisp, sharp #3d284d editorial serif (~84%)
 */
const PAPER_FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uTextMask;
  uniform sampler2D uGrain;
  uniform float uOpacity;
  uniform float uPaperAlpha;
  uniform float uShowText;
  uniform float uRimGold;
  uniform vec3 uBaseColor;
  uniform vec3 uShadowColor;
  uniform vec3 uInkColor;

  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewDir;
  varying float vDist;
  varying float vLayerShade;

  void main() {
    vec3 n = normalize(vNormalView + vec3(0.0, 0.0, 0.0001));
    if (!gl_FrontFacing) n = -n;
    vec3 v = normalize(vViewDir + vec3(0.0, 0.0, 0.0001));

    vec3 keyDir = normalize(vec3(0.42, 0.72, 0.65));
    float diff = dot(n, keyDir) * 0.5 + 0.5;
    float fresnel = pow(max(1.0 - abs(dot(n, v)), 0.0001), 2.2);

    float grain = texture2D(uGrain, vUv * vec2(4.0, 2.0)).r;
    vec3 paperCol = mix(uShadowColor, uBaseColor, clamp(diff * 0.74 + vLayerShade * 0.34, 0.0, 1.0));
    paperCol *= mix(0.95, 1.03, grain);
    paperCol += vec3(0.97, 0.92, 1.0) * fresnel * 0.12;

    if (uRimGold > 0.5) {
      // Subtle Korean florist metallic champagne-rose-gold foil trim along the top edge (Photos 1 & 3)
      float topTrim = smoothstep(0.955, 0.972, vUv.y);
      vec3 foil = mix(vec3(0.76, 0.58, 0.52), vec3(0.98, 0.88, 0.78), clamp(diff * 0.65 + fresnel * 0.65, 0.0, 1.0));
      paperCol = mix(paperCol, foil, topTrim * 0.88);
    }

    if (uShowText > 0.5) {
      // Delicate whispered presence at Full View (~0.16), razor-sharp #3d284d ink (~0.84) when zoomed!
      float zoomReveal = mix(0.16, 0.84, 1.0 - smoothstep(2.9, 8.2, vDist));
      float textAlpha = texture2D(uTextMask, vUv).a;
      paperCol = mix(paperCol, uInkColor, textAlpha * zoomReveal);
    }

    gl_FragColor = vec4(paperCol, uPaperAlpha * uOpacity);
  }
`;

/**
 * Builds 5 sculpted pleated origami lavender-white florist backing peaks cradling
 * the REAR half of the blooms only (so side ±90° views reveal the lush lilies & tulips
 * cleanly without a solid white wall or jagged step ledge!).
 * Lower anchor pinches inside the cone throat down to the stems; upper peaks flare
 * gently behind/outside the flower crown so zero petals poke through.
 */
function buildBackFanPaperGeometry(): THREE.BufferGeometry {
  const pos: number[] = [];
  const uv: number[] = [];
  const shade: number[] = [];
  const idx: number[] = [];
  let cursor = 0;

  const peakCount = 5;
  const phiStart = Math.PI * 0.62;
  const phiEnd = Math.PI * 1.38;
  const segU = 10;
  const segV = 14;

  for (let pIdx = 0; pIdx < peakCount; pIdx += 1) {
    const start = cursor;
    const pFrac = pIdx / (peakCount - 1);
    const phiMid = THREE.MathUtils.lerp(phiStart, phiEnd, pFrac);
    const halfSpan = ((phiEnd - phiStart) / (peakCount - 1)) * 0.68;
    const centerBias = Math.sin(pFrac * Math.PI);
    const peakTopY = 2.02 + centerBias * 0.68;
    const shadeVal = 0.72 + (pIdx % 2) * 0.16;

    for (let iv = 0; iv <= segV; iv += 1) {
      const v = iv / segV; // 0 pinched inside cone waist -> 1 sculpted folded peak behind blooms
      for (let iu = 0; iu <= segU; iu += 1) {
        const u = iu / segU;
        const uc = (u - 0.5) * 2.0; // [-1, 1]
        const phi = phiMid + uc * halfSpan * (0.36 + 0.64 * v);

        // Stay cleanly behind the flower crown AND blend smoothly into the outer cone rim
        const baseR = THREE.MathUtils.lerp(0.32, 2.48 + centerBias * 0.20, Math.pow(v, 0.86));
        const pleatOut = (1 - Math.abs(uc)) * 0.14 * v + (pIdx % 2 === 0 ? 0.06 : -0.02) * v;
        const r = baseR + pleatOut;

        const peakLift = (1.0 - Math.abs(uc)) * 0.34 * v * v;
        const y = THREE.MathUtils.lerp(-1.34, peakTopY, v) + peakLift;

        const x = Math.sin(phi) * r;
        const z = Math.cos(phi) * r * 0.96;

        pos.push(x, y, z);
        uv.push(pFrac * 0.85 + u * 0.15, v);
        shade.push(shadeVal * (0.84 + 0.16 * (1 - Math.abs(uc))));
      }
    }

    const row = segU + 1;
    for (let iv = 0; iv < segV; iv += 1) {
      for (let iu = 0; iu < segU; iu += 1) {
        const a = start + iv * row + iu;
        idx.push(a, a + 1, a + row, a + 1, a + row + 1, a + row);
      }
    }
    cursor += (segV + 1) * row;
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('aLayerShade', new THREE.Float32BufferAttribute(shade, 1));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/**
 * Builds the pleated lower wrapping-paper skirt below the cinched satin waist ribbon,
 * sealing the stem-to-cone junction cleanly from all 360° angles including underneath.
 */
function buildLowerWrapSkirtGeometry(): THREE.BufferGeometry {
  const pos: number[] = [];
  const uv: number[] = [];
  const shade: number[] = [];
  const idx: number[] = [];

  const segU = 64;
  const segV = 12;

  for (let iv = 0; iv <= segV; iv += 1) {
    const v = iv / segV; // 0 pinched inside bow waist -> 1 flared pleated Korean florist skirt hem
    for (let iu = 0; iu <= segU; iu += 1) {
      const u = iu / segU;
      const phi = u * Math.PI * 2;
      const ruffle = Math.sin(phi * 8.0) * 0.055 * v;
      const r = THREE.MathUtils.lerp(0.35, 0.64, Math.pow(v, 0.90)) + ruffle;
      const hemWave = Math.cos(phi * 5.0) * 0.065 * v;
      const y = THREE.MathUtils.lerp(-1.38, -2.18, v) + hemWave;

      pos.push(Math.sin(phi) * r, y, Math.cos(phi) * r * 0.95);
      uv.push(u, v);
      shade.push(THREE.MathUtils.clamp(0.72 + 0.24 * Math.sin(phi * 8.0) * v, 0.0, 1.0));
    }
  }

  const row = segU + 1;
  for (let iv = 0; iv < segV; iv += 1) {
    for (let iu = 0; iu < segU; iu += 1) {
      const a = iv * row + iu;
      idx.push(a, a + row, a + 1, a + 1, a + row, a + row + 1);
    }
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('aLayerShade', new THREE.Float32BufferAttribute(shade, 1));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/**
 * Builds a seamless 360° conical wrapping-paper sleeve where:
 * - x = sin(phi) * r, z = cos(phi) * r, phi increases from phiStart by +2π
 *   so looking at ANY outer side (front, right, back, left) reads LEFT -> RIGHT upright!
 * - Column 1 ("My dearest Oishee,") centers cleanly at the front (+Z)!
 * - Bottom waist cinches snugly around the green stem bundle (r = 0.36) with ZERO hollow gap!
 * - FrontSide renders the readable outer print; a separate plain BackSide inner liner
 *   prevents any mirrored text from showing on the inside of the cone.
 */
function buildFull360WrapConeGeometry(): THREE.BufferGeometry {
  const pos: number[] = [];
  const uv: number[] = [];
  const shade: number[] = [];
  const idx: number[] = [];

  const segU = 96;
  const segV = 30;
  // Center Column 1 (u ≈ 0.132) dead-on front center (+Z -> phi = 0)
  const phiStart = -0.132 * Math.PI * 2;

  for (let iv = 0; iv <= segV; iv += 1) {
    const v = iv / segV; // 0 bottom waist (cinched tight at bow) -> 1 upper rim
    for (let iu = 0; iu <= segU; iu += 1) {
      const u = iu / segU;
      const phi = phiStart + u * Math.PI * 2;

      const softFold = Math.sin(phi * 6.0) * 0.02 * v;
      // Tight waist pinch (0.36) flaring smoothly outward (2.06) to cradle all blooms & stems
      const r = THREE.MathUtils.lerp(0.36, 2.06, Math.pow(v, 0.88)) + softFold;
      // Smooth continuous lift toward the back so there is zero harsh shelf cut from the sides
      const backLift = (1.0 - Math.cos(phi)) * 0.24 * v;
      const yTop = 0.58 + backLift;
      const y = THREE.MathUtils.lerp(-1.42, yTop, v);

      const x = Math.sin(phi) * r;
      const z = Math.cos(phi) * r * 0.96;

      pos.push(x, y, z);
      uv.push(u, v);
      shade.push(THREE.MathUtils.clamp(0.76 + 0.22 * Math.cos(phi * 3.0) * v, 0.0, 1.0));
    }
  }

  const row = segU + 1;
  for (let iv = 0; iv < segV; iv += 1) {
    for (let iu = 0; iu < segU; iu += 1) {
      const a = iv * row + iu;
      idx.push(a, a + 1, a + row, a + 1, a + row + 1, a + row);
    }
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('aLayerShade', new THREE.Float32BufferAttribute(shade, 1));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/**
 * Helper to create a genuinely thick, rounded-edge, volumetric 3D satin ribbon
 * along any 3D Catmull-Rom curve.
 */
function createVolumetric3DRibbon(
  curve: THREE.CatmullRomCurve3,
  widthFn: (t: number) => number,
  thickness: number,
  lengthSegs = 44,
  profileSegs = 12,
  twist = 0,
  normalHint = new THREE.Vector3(0, 0, 1),
  notchedEnd = false,
): THREE.BufferGeometry {
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];

  const pt = new THREE.Vector3();
  const tan = new THREE.Vector3();
  const widthDir = new THREE.Vector3();
  const thickDir = new THREE.Vector3();

  for (let i = 0; i <= lengthSegs; i += 1) {
    const t = i / lengthSegs;
    curve.getPointAt(t, pt);
    curve.getTangentAt(t, tan).normalize();

    widthDir.crossVectors(tan, normalHint);
    if (widthDir.lengthSq() < 1e-4) widthDir.crossVectors(tan, new THREE.Vector3(1, 0, 0));
    widthDir.normalize();
    if (twist !== 0) widthDir.applyAxisAngle(tan, twist * t);
    thickDir.crossVectors(widthDir, tan).normalize();

    const hw = widthFn(t);
    const ht = thickness * (notchedEnd && t > 0.92 ? 1 - ((t - 0.92) / 0.08) * 0.4 : 1);

    for (let j = 0; j <= profileSegs; j += 1) {
      const a = (j / profileSegs) * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const px = Math.sign(ca) * Math.pow(Math.abs(ca), 0.72) * hw;
      const py = Math.sign(sa) * Math.pow(Math.abs(sa), 0.72) * ht;

      let notchShift = 0;
      if (notchedEnd && t > 0.86) {
        const edgeFrac = Math.abs(px) / Math.max(0.01, hw);
        notchShift = -(1 - edgeFrac) * 0.16 * ((t - 0.86) / 0.14);
      }

      pos.push(
        pt.x + widthDir.x * px + thickDir.x * py + tan.x * notchShift,
        pt.y + widthDir.y * px + thickDir.y * py + tan.y * notchShift,
        pt.z + widthDir.z * px + thickDir.z * py + tan.z * notchShift,
      );
      uv.push(t, j / profileSegs);
    }
  }

  const ring = profileSegs + 1;
  for (let i = 0; i < lengthSegs; i += 1) {
    for (let j = 0; j < profileSegs; j += 1) {
      const a = i * ring + j;
      const b = a + 1;
      const c = a + ring;
      const d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

interface BouquetWrapAndBowProps {
  readonly wrapOpacityRef: React.MutableRefObject<number>;
  readonly paused: boolean;
  readonly reducedMotion: boolean;
}

export function BouquetWrapAndBow({
  wrapOpacityRef,
  paused,
  reducedMotion,
}: BouquetWrapAndBowProps) {
  const { gl } = useThree();
  const tagGroupRef = useRef<THREE.Group | null>(null);
  const tagMatRef = useRef<THREE.MeshBasicMaterial | null>(null);
  const cordMatRef = useRef<THREE.MeshBasicMaterial | null>(null);
  const streamerGroupRef = useRef<THREE.Group | null>(null);
  const timeRef = useRef(0);

  const maxAnisotropy = useMemo(() => gl.capabilities.getMaxAnisotropy(), [gl]);
  const secretPaper = useMemo(() => createSecretPaperTextures(maxAnisotropy), [maxAnisotropy]);
  const backFanGeo = useMemo(() => buildBackFanPaperGeometry(), []);
  const lowerSkirtGeo = useMemo(() => buildLowerWrapSkirtGeometry(), []);
  const wrapConeGeo = useMemo(() => buildFull360WrapConeGeometry(), []);
  const inscriptionTex = useMemo(() => createBowInscriptionTexture(), []);

  // === TRUE VOLUMETRIC 3D SATIN RIBBON BOW ===
  const bowGeos = useMemo(() => {
    const wy = -1.42;
    const geos: THREE.BufferGeometry[] = [];

    // Snug flat satin waist band hugging the cinched cone waist cleanly (zero floating donut lip!)
    const waistCurve = new THREE.CatmullRomCurve3(
      Array.from({ length: 32 }, (_, i) => {
        const a = (i / 32) * Math.PI * 2;
        return new THREE.Vector3(Math.cos(a) * 0.39, wy, Math.sin(a) * 0.37);
      }),
      true,
    );
    geos.push(createVolumetric3DRibbon(waistCurve, () => 0.145, 0.024, 48, 12, 0, new THREE.Vector3(0, 1, 0)));

    for (const s of [-1, 1]) {
      const mainLoop = new THREE.CatmullRomCurve3([
        new THREE.Vector3(s * 0.06, wy + 0.02, 0.35),
        new THREE.Vector3(s * 0.44, wy + 0.34, 0.56),
        new THREE.Vector3(s * 0.96, wy + 0.28, 0.46),
        new THREE.Vector3(s * 1.06, wy - 0.08, 0.38),
        new THREE.Vector3(s * 0.62, wy - 0.32, 0.48),
        new THREE.Vector3(s * 0.08, wy - 0.06, 0.36),
      ]);
      geos.push(
        createVolumetric3DRibbon(
          mainLoop,
          (t) => 0.092 + 0.122 * Math.sin(t * Math.PI),
          0.048,
          44,
          12,
          s * 0.16,
          new THREE.Vector3(0, 0, 1),
        ),
      );

      const innerLoop = new THREE.CatmullRomCurve3([
        new THREE.Vector3(s * 0.05, wy + 0.01, 0.38),
        new THREE.Vector3(s * 0.30, wy + 0.22, 0.62),
        new THREE.Vector3(s * 0.64, wy + 0.14, 0.56),
        new THREE.Vector3(s * 0.54, wy - 0.14, 0.54),
        new THREE.Vector3(s * 0.07, wy - 0.05, 0.42),
      ]);
      geos.push(
        createVolumetric3DRibbon(
          innerLoop,
          (t) => 0.072 + 0.088 * Math.sin(t * Math.PI),
          0.042,
          34,
          10,
          s * -0.10,
          new THREE.Vector3(0, 0, 1),
        ),
      );

      const tailCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(s * 0.08, wy - 0.08, 0.42),
        new THREE.Vector3(s * 0.28, wy - 0.56, 0.58),
        new THREE.Vector3(s * 0.48, wy - 1.18, 0.50),
        new THREE.Vector3(s * 0.56, wy - 1.72, 0.40),
        new THREE.Vector3(s * 0.68, wy - 2.18, 0.44),
      ]);
      geos.push(
        createVolumetric3DRibbon(
          tailCurve,
          (t) => 0.148 + 0.03 * Math.sin(t * Math.PI * 0.9),
          0.03,
          36,
          10,
          s * 0.32,
          new THREE.Vector3(0, 0, 1),
          true,
        ),
      );
    }

    const knotCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, wy + 0.18, 0.42),
      new THREE.Vector3(0, wy + 0.02, 0.64),
      new THREE.Vector3(0, wy - 0.18, 0.44),
    ]);
    geos.push(createVolumetric3DRibbon(knotCurve, (t) => 0.11 + 0.045 * Math.sin(t * Math.PI), 0.068, 18, 12, 0, new THREE.Vector3(1, 0, 0)));

    // Two graceful tapered satin side streamers anchored directly behind the waist ribbon
    const streamers: THREE.BufferGeometry[] = [];
    for (const s of [-1, 1]) {
      const sideFlow = new THREE.CatmullRomCurve3([
        new THREE.Vector3(s * 0.34, wy - 0.02, -0.08),
        new THREE.Vector3(s * 0.88, wy - 0.18, -0.46),
        new THREE.Vector3(s * 1.48, wy + 0.06, -0.68),
        new THREE.Vector3(s * 2.08, wy + 0.34, -0.44),
        new THREE.Vector3(s * 2.48, wy + 0.56, -0.18),
      ]);
      streamers.push(
        createVolumetric3DRibbon(
          sideFlow,
          (t) => THREE.MathUtils.lerp(0.085, 0.018, Math.pow(t, 1.35)) * (0.9 + 0.25 * Math.sin(t * Math.PI)),
          0.02,
          40,
          10,
          s * 0.55,
          new THREE.Vector3(0, 1, 0),
          false,
        ),
      );
    }

    return { parts: geos, streamers };
  }, []);

  const satinRibbonMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: '#c486da',
        emissive: '#38154e',
        emissiveIntensity: 0.12,
        roughness: 0.46,
        metalness: 0.08,
        clearcoat: 0.22,
        clearcoatRoughness: 0.36,
        sheen: 1.0,
        sheenRoughness: 0.48,
        sheenColor: new THREE.Color('#fff2ff'),
        transparent: true,
        opacity: 1,
      }),
    [],
  );

  const tagGeo = useMemo(() => new THREE.PlaneGeometry(1.56, 0.42), []);
  const cordGeo = useMemo(() => {
    const c = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.06, -1.44, 0.44),
      new THREE.Vector3(0.38, -1.72, 0.56),
      new THREE.Vector3(0.74, -1.88, 0.64),
      new THREE.Vector3(0.94, -2.02, 0.66),
    ]);
    return new THREE.TubeGeometry(c, 22, 0.011, 6, false);
  }, []);

  // Outer 360° wrapping paper carrying the FULL un-mirrored verbatim love letter!
  const outerLetterMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: PAPER_VERTEX_SHADER,
        fragmentShader: PAPER_FRAGMENT_SHADER,
        transparent: true,
        side: THREE.FrontSide,
        uniforms: {
          uTextMask: { value: secretPaper.textMaskTex },
          uGrain: { value: secretPaper.paperGrainTex },
          uOpacity: { value: 1 },
          uPaperAlpha: { value: 0.96 },
          uShowText: { value: 1.0 },
          uRimGold: { value: 0.0 },
          uBaseColor: { value: new THREE.Color('#f1e6f4') },
          uShadowColor: { value: new THREE.Color('#b69ec8') },
          uInkColor: { value: new THREE.Color('#3d284d') },
        },
      }),
    [secretPaper],
  );

  // Plain inner liner + rear origami peaks (no mirrored text visible on inner faces!)
  const plainPaperMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: PAPER_VERTEX_SHADER,
        fragmentShader: PAPER_FRAGMENT_SHADER,
        transparent: true,
        side: THREE.BackSide,
        uniforms: {
          uTextMask: { value: secretPaper.textMaskTex },
          uGrain: { value: secretPaper.paperGrainTex },
          uOpacity: { value: 1 },
          uPaperAlpha: { value: 0.94 },
          uShowText: { value: 0.0 },
          uRimGold: { value: 0.0 },
          uBaseColor: { value: new THREE.Color('#e6d9ef') },
          uShadowColor: { value: new THREE.Color('#9f8ab4') },
          uInkColor: { value: new THREE.Color('#3d284d') },
        },
      }),
    [secretPaper],
  );

  const fanPaperMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: PAPER_VERTEX_SHADER,
        fragmentShader: PAPER_FRAGMENT_SHADER,
        transparent: true,
        side: THREE.DoubleSide,
        uniforms: {
          uTextMask: { value: secretPaper.textMaskTex },
          uGrain: { value: secretPaper.paperGrainTex },
          uOpacity: { value: 1 },
          uPaperAlpha: { value: 0.98 },
          uShowText: { value: 0.0 },
          uRimGold: { value: 1.0 },
          uBaseColor: { value: new THREE.Color('#ede0f2') },
          uShadowColor: { value: new THREE.Color('#a488b4') },
          uInkColor: { value: new THREE.Color('#3d284d') },
        },
      }),
    [secretPaper],
  );

  useEffect(() => {
    return () => {
      secretPaper.dispose();
      backFanGeo.dispose();
      lowerSkirtGeo.dispose();
      wrapConeGeo.dispose();
      bowGeos.parts.forEach((g) => g.dispose());
      bowGeos.streamers.forEach((g) => g.dispose());
      tagGeo.dispose();
      cordGeo.dispose();
      inscriptionTex.dispose();
      satinRibbonMat.dispose();
      outerLetterMat.dispose();
      plainPaperMat.dispose();
      fanPaperMat.dispose();
    };
  }, [
    secretPaper,
    backFanGeo,
    lowerSkirtGeo,
    wrapConeGeo,
    bowGeos,
    tagGeo,
    cordGeo,
    inscriptionTex,
    satinRibbonMat,
    outerLetterMat,
    plainPaperMat,
    fanPaperMat,
  ]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    if (!paused && !reducedMotion) {
      timeRef.current += dt;
    }
    const op = wrapOpacityRef.current;

    if (outerLetterMat.uniforms.uOpacity) outerLetterMat.uniforms.uOpacity.value = op;
    if (plainPaperMat.uniforms.uOpacity) plainPaperMat.uniforms.uOpacity.value = op;
    if (fanPaperMat.uniforms.uOpacity) fanPaperMat.uniforms.uOpacity.value = op;

    satinRibbonMat.opacity = op;
    satinRibbonMat.depthWrite = op > 0.85;
    if (tagMatRef.current) tagMatRef.current.opacity = 0.96 * op;
    if (cordMatRef.current) cordMatRef.current.opacity = 0.88 * op;

    if (streamerGroupRef.current && !reducedMotion) {
      streamerGroupRef.current.rotation.y = Math.sin(timeRef.current * 0.42) * 0.09;
      streamerGroupRef.current.position.y = Math.sin(timeRef.current * 0.68) * 0.06;
    }

    if (tagGroupRef.current && !reducedMotion) {
      tagGroupRef.current.rotation.z = -0.32 + Math.sin(timeRef.current * 0.85) * 0.032;
      tagGroupRef.current.rotation.y = -0.05 + Math.sin(timeRef.current * 0.58) * 0.035;
    }
  });

  return (
    <group name="secret-love-letter-paper-wrap-and-3d-bow">
      {/* Folded origami back fan paper framing the top of the lilies & tulips */}
      <mesh geometry={backFanGeo} material={fanPaperMat} renderOrder={1} />

      {/* Lower ruffled florist paper skirt sealing the cinched waist junction over the stems */}
      <mesh geometry={lowerSkirtGeo} material={fanPaperMat} renderOrder={2} />

      {/* Plain inner cone liner so inside never displays mirrored text */}
      <mesh geometry={wrapConeGeo} material={plainPaperMat} renderOrder={2} />

      {/* Seamless 360° OUTER cone carrying the verbatim 4-column love letter (left-to-right, upright!) */}
      <mesh geometry={wrapConeGeo} material={outerLetterMat} renderOrder={3} />

      {/* True volumetric 3D satin lavender-lilac ribbon bow with puffed loops, knot & swallowtails */}
      <group>
        {bowGeos.parts.map((g, i) => (
          <mesh key={`bow-part-${i}`} geometry={g} material={satinRibbonMat} renderOrder={4} />
        ))}
      </group>

      {/* Subtle billowing 3D satin accent streamers anchored cleanly behind the waist ribbon */}
      <group ref={streamerGroupRef}>
        {bowGeos.streamers.map((g, i) => (
          <mesh key={`bow-streamer-${i}`} geometry={g} material={satinRibbonMat} renderOrder={0} />
        ))}
      </group>

      {/* Delicate cord & tilted keepsake tag: "You deserve the world" */}
      <mesh geometry={cordGeo} renderOrder={5}>
        <meshBasicMaterial ref={cordMatRef} color="#f5eaff" transparent depthWrite={false} />
      </mesh>
      <group
        ref={tagGroupRef}
        position={[0.94, -2.02, 0.66]}
        rotation={[0, -0.05, -0.32]}
        renderOrder={6}
      >
        <mesh geometry={tagGeo} position={[0.66, 0, 0]}>
          <meshBasicMaterial
            ref={tagMatRef}
            map={inscriptionTex}
            transparent
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      </group>
    </group>
  );
}
