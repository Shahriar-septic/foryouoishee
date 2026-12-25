import { useEffect, useMemo, useRef } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import {
  LILY_PETAL_GLSL,
  buildTypographicLilyGeometry,
  type BloomPlacement,
} from '../../utils/lilyGeometry';
import type { TextAtlasBundle } from '../../utils/textAtlas';
import { LOVE_LANGUAGES } from '../../data/loveLanguages';

const PETAL_VERTEX_SHADER = /* glsl */ `
  attribute vec2 aUvLocal;
  attribute vec4 aTileUv;
  attribute vec4 aPetalMeta;
  attribute vec4 aParam;
  attribute float aLangId;
  attribute vec3 aBudMeta;

  uniform float uBloomOpen;
  uniform float uTime;
  uniform float uRipple;
  uniform float uHighlightLangId;
  uniform float uReducedMotion;

  varying vec2 vUvLocal;
  varying vec4 vTileUv;
  varying float vAtlasIdx;
  varying float vU;
  varying float vV;
  varying float vTier;
  varying float vRibbonNorm;
  varying float vLangId;
  varying float vOpen;
  varying float vFacing;
  varying float vPhaseSeed;

  ${LILY_PETAL_GLSL}

  void main() {
    float petalAngle = aPetalMeta.x;
    float tier = aPetalMeta.y;
    float atlasIdx = aPetalMeta.z;
    float ribbonNorm = aPetalMeta.w;

    float u = aParam.x;
    float v = aParam.y;
    float halfW = aParam.z;
    float sideSign = aParam.w;

    float isBud = aBudMeta.x;
    float open = mix(uBloomOpen, aBudMeta.y, isBud);
    float seed = aBudMeta.z;

    // Gentle organic wind ripple radiating along outer petal tips
    float breath = (1.0 - uReducedMotion) * sin(uTime * 1.15 + petalAngle * 2.0 + seed * 6.2831) * 0.14;
    float rippleVal = breath + uRipple * sin(uTime * 5.2 - u * 4.5 + petalAngle) * 0.9;

    vec3 p = evalLilyPetal(u, v, petalAngle, tier, open, rippleVal);
    vec3 pNext = evalLilyPetal(min(u + 0.018, 1.0), v, petalAngle, tier, open, rippleVal);
    vec3 pSide = evalLilyPetal(u, v + (v > 0.7 ? -0.04 : 0.04), petalAngle, tier, open, rippleVal);
    vec3 dirU = normalize(pNext - p + vec3(0.0, 0.0001, 0.0));
    vec3 dirV = normalize((v > 0.7 ? (p - pSide) : (pSide - p)) + vec3(0.0001, 0.0, 0.0));
    vec3 surfNormal = normalize(cross(dirU, dirV));

    // Slightly boost ribbon legibility so every letter & bullet reads crisply on zoom & mid-view
    float bellyBoost = 0.90 + 0.24 * sin(u * 3.14159265);
    vec3 finalPos = p + dirV * (sideSign * halfW * bellyBoost);

    // Subtle highlight pop when this ribbon carries the spotlight language
    float isSpot = 1.0 - step(0.5, abs(aLangId - uHighlightLangId));
    finalPos += surfNormal * (isSpot * 0.025);

    vec4 mvPos = modelViewMatrix * vec4(finalPos, 1.0);
    gl_Position = projectionMatrix * mvPos;

    vec3 viewDir = normalize(-mvPos.xyz);
    vec3 viewNormal = normalize(normalMatrix * surfNormal);

    vUvLocal = aUvLocal;
    vTileUv = aTileUv;
    vAtlasIdx = atlasIdx;
    vU = u;
    vV = v;
    vTier = tier;
    vRibbonNorm = ribbonNorm;
    vLangId = aLangId;
    vOpen = open;
    vFacing = abs(dot(viewNormal, viewDir));
    vPhaseSeed = seed;
  }
`;

const PETAL_FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uAtlas0;
  uniform sampler2D uAtlas1;
  uniform float uHueShift;
  uniform float uHighlightLangId;
  uniform float uHasHighlight;
  uniform float uMasterOpacity;
  uniform float uTime;
  uniform float uBloomOpen;
  uniform float uReducedMotion;

  varying vec2 vUvLocal;
  varying vec4 vTileUv;
  varying float vAtlasIdx;
  varying float vU;
  varying float vV;
  varying float vTier;
  varying float vRibbonNorm;
  varying float vLangId;
  varying float vOpen;
  varying float vFacing;
  varying float vPhaseSeed;

  void main() {
    float sWrapped = clamp(fract(vUvLocal.x), 0.002, 0.998);
    float tx = mix(vTileUv.x, vTileUv.z, sWrapped);
    float ty = mix(vTileUv.y, vTileUv.w, clamp(vUvLocal.y, 0.0, 1.0));
    vec4 tex = vAtlasIdx < 0.5
      ? texture2D(uAtlas0, vec2(tx, ty))
      : texture2D(uAtlas1, vec2(tx, ty));

    float glyphAlpha = smoothstep(0.10, 0.42, tex.a);
    if (glyphAlpha < 0.03) discard;

    // Brightened sculptural palette so every single letter pops clearly against purple Kuromi backdrop!
    vec3 cPlum = vec3(0.460, 0.095, 0.310);
    vec3 cDeepMagenta = vec3(0.760, 0.190, 0.500);
    vec3 cStargazer = vec3(1.000, 0.400, 0.720);
    vec3 cAmethyst = vec3(0.840, 0.520, 1.000);
    vec3 cBlush = vec3(1.000, 0.880, 0.960);
    vec3 cWhite = vec3(1.000, 0.995, 1.000);

    float amethystMix = clamp(0.28 - uHueShift * 0.55 + vTier * 0.14 + sin(vRibbonNorm * 14.0) * 0.10, 0.0, 1.0);
    vec3 midTone = mix(cStargazer, cAmethyst, amethystMix);

    vec3 col = mix(cPlum, cDeepMagenta, smoothstep(0.0, 0.22, vU));
    col = mix(col, midTone, smoothstep(0.14, 0.50, vU));

    float edge = abs(vV);
    float rimMask = smoothstep(0.74, 0.99, edge);
    float tipMask = smoothstep(0.68, 0.99, vU);
    float midribMask = 1.0 - smoothstep(0.0, 0.10, edge);

    col = mix(col, cBlush, clamp(rimMask * 0.86 + tipMask * 0.72 + midribMask * 0.44, 0.0, 1.0));
    col = mix(col, cWhite, smoothstep(0.84, 1.0, edge) * 0.72 + smoothstep(0.85, 1.0, vU) * 0.62);

    // Subtle shimmer & high readability luminance without blooming/blurring letters together
    float shimmer = 0.95 + 0.05 * sin(uTime * 1.6 * (1.0 - uReducedMotion) + vPhaseSeed * 6.28 + vU * 6.0);
    float luminance = mix(0.88, 1.12, smoothstep(0.0, 0.42, vU));
    luminance *= mix(0.92, 1.08, vFacing);
    float bloomBoost = 1.0 + rimMask * 0.26 + tipMask * 0.18 + midribMask * 0.10;
    col *= shimmer * luminance * bloomBoost;

    // Language discovery spotlight highlight
    float isSpot = 1.0 - step(0.5, abs(vLangId - uHighlightLangId));
    float dimNonSpot = mix(1.0, mix(0.32, 1.0, isSpot), uHasHighlight);
    vec3 spotTint = vec3(1.28, 1.18, 1.32);
    col = mix(col * dimNonSpot, spotTint, isSpot * uHasHighlight);

    float fadeEnds = smoothstep(0.015, 0.06, vU) * (1.0 - smoothstep(0.97, 1.0, vU) * 0.15);
    float alpha = glyphAlpha * fadeEnds * uMasterOpacity * 0.98;
    alpha *= mix(0.62, 1.0, smoothstep(0.0, 0.30, uBloomOpen + 0.28));

    gl_FragColor = vec4(col, alpha);
  }
`;

interface TypographicLilyProps {
  readonly bloom: BloomPlacement;
  readonly atlasBundle: TextAtlasBundle;
  readonly bloomProgressRef: React.MutableRefObject<number[]>;
  readonly masterOpacityRef: React.MutableRefObject<number>;
  readonly rippleRef: React.MutableRefObject<number>;
  readonly highlightLangId: number | null;
  readonly paused: boolean;
  readonly reducedMotion: boolean;
  readonly onSelectLanguage: (langId: number) => void;
  readonly onHoverRipple: (intensity: number) => void;
}

export function TypographicLily({
  bloom,
  atlasBundle,
  bloomProgressRef,
  masterOpacityRef,
  rippleRef,
  highlightLangId,
  paused,
  reducedMotion,
  onSelectLanguage,
  onHoverRipple,
}: TypographicLilyProps) {
  const clickCycleRef = useRef(0);
  const localRippleRef = useRef(0);
  const timeRef = useRef(0);

  const geometry = useMemo(
    () =>
      buildTypographicLilyGeometry(atlasBundle.tiles, bloom.languageOffset, 100 + bloom.id * 97, {
        ribbonsPerPetal: 11,
        segmentsPerRibbon: 24,
      }),
    [atlasBundle.tiles, bloom.id, bloom.languageOffset],
  );

  const hitSphereGeo = useMemo(() => new THREE.SphereGeometry(1.08, 12, 10), []);

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: PETAL_VERTEX_SHADER,
        fragmentShader: PETAL_FRAGMENT_SHADER,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.NormalBlending,
        uniforms: {
          uAtlas0: { value: atlasBundle.atlases[0] },
          uAtlas1: { value: atlasBundle.atlases[1] },
          uBloomOpen: { value: reducedMotion ? 1.0 : 0.06 },
          uTime: { value: 0 },
          uRipple: { value: 0 },
          uHueShift: { value: bloom.hueShift },
          uHighlightLangId: { value: highlightLangId ?? -1 },
          uHasHighlight: { value: highlightLangId !== null ? 1 : 0 },
          uMasterOpacity: { value: 1.0 },
          uReducedMotion: { value: reducedMotion ? 1.0 : 0.0 },
        },
      }),
    [atlasBundle.atlases, bloom.hueShift],
  );

  useEffect(() => {
    return () => {
      geometry.dispose();
      hitSphereGeo.dispose();
      material.dispose();
    };
  }, [geometry, hitSphereGeo, material]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    if (!paused && !reducedMotion) {
      timeRef.current += dt;
    }
    localRippleRef.current = THREE.MathUtils.lerp(localRippleRef.current, 0, dt * 3.0);

    const openVal = reducedMotion ? 1.0 : (bloomProgressRef.current[bloom.id] ?? 1.0);
    const u = material.uniforms;
    if (u.uBloomOpen) u.uBloomOpen.value = openVal;
    if (u.uTime) u.uTime.value = timeRef.current;
    if (u.uRipple) u.uRipple.value = rippleRef.current * 0.55 + localRippleRef.current;
    if (u.uHighlightLangId) u.uHighlightLangId.value = highlightLangId ?? -1;
    if (u.uHasHighlight) u.uHasHighlight.value = highlightLangId !== null ? 1.0 : 0.0;
    if (u.uMasterOpacity) u.uMasterOpacity.value = masterOpacityRef.current;
    if (u.uReducedMotion) u.uReducedMotion.value = reducedMotion ? 1.0 : 0.0;
  });

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    const step = clickCycleRef.current;
    clickCycleRef.current += 1;
    const idx = (bloom.languageOffset + step * 3) % LOVE_LANGUAGES.length;
    const chosen = LOVE_LANGUAGES[idx];
    if (chosen) {
      onSelectLanguage(chosen.id);
      localRippleRef.current = 1.0;
    }
  };

  const handlePointerOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    localRippleRef.current = Math.max(localRippleRef.current, 0.72);
    onHoverRipple(0.8);
    document.body.style.cursor = 'pointer';
  };

  const handlePointerOut = () => {
    document.body.style.cursor = '';
  };

  return (
    <group
      name={`typographic-lily-${bloom.id}`}
      position={bloom.pos}
      rotation={bloom.rot}
      scale={bloom.scale}
    >
      <mesh geometry={geometry} material={material} frustumCulled={false} renderOrder={2} />
      <mesh
        geometry={hitSphereGeo}
        position={[0, 0.65, 0]}
        onClick={handleClick}
        onPointerOver={handlePointerOver}
        onPointerOut={handlePointerOut}
      >
        <meshBasicMaterial colorWrite={false} depthWrite={false} transparent opacity={0} />
      </mesh>
    </group>
  );
}
