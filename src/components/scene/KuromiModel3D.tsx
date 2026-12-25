import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

export type KuromiVariant = 'classic' | 'glasses' | 'purple';

export interface KuromiModel3DProps {
  readonly variant: KuromiVariant;
  readonly position: readonly [number, number, number];
  readonly rotation?: readonly [number, number, number];
  readonly scale?: number;
  readonly bobSpeed?: number;
  readonly bobAmp?: number;
  readonly spinAmp?: number;
  readonly phase?: number;
  readonly opacityRef: React.MutableRefObject<number>;
  readonly paused: boolean;
  readonly reducedMotion: boolean;
}

interface SharedKuromiGeos {
  readonly sphere: THREE.SphereGeometry;
  readonly box: THREE.BoxGeometry;
  readonly cone: THREE.ConeGeometry;
  readonly torus: THREE.TorusGeometry;
  readonly halfArc: THREE.TorusGeometry;
  readonly earLeft: THREE.BufferGeometry;
  readonly earRight: THREE.BufferGeometry;
  readonly tailTube: THREE.TubeGeometry;
  readonly heart: THREE.ExtrudeGeometry;
  readonly star4: THREE.ExtrudeGeometry;
}

function createHeartGeometry(): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, -0.34);
  s.bezierCurveTo(-0.46, -0.02, -0.52, 0.36, -0.18, 0.36);
  s.bezierCurveTo(-0.04, 0.36, 0, 0.22, 0, 0.16);
  s.bezierCurveTo(0, 0.22, 0.04, 0.36, 0.18, 0.36);
  s.bezierCurveTo(0.52, 0.36, 0.46, -0.02, 0, -0.34);
  const g = new THREE.ExtrudeGeometry(s, {
    depth: 0.18,
    bevelEnabled: true,
    bevelSegments: 8,
    steps: 2,
    bevelSize: 0.11,
    bevelThickness: 0.12,
  });
  g.center();
  return g;
}

function createFourPointStarGeometry(): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  const outer = 0.24;
  const inner = 0.075;
  for (let i = 0; i < 8; i += 1) {
    const a = (i * Math.PI) / 4;
    const r = i % 2 === 0 ? outer : inner;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) s.moveTo(x, y);
    else s.lineTo(x, y);
  }
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, {
    depth: 0.08,
    bevelEnabled: true,
    bevelSegments: 5,
    bevelSize: 0.04,
    bevelThickness: 0.05,
  });
  g.center();
  return g;
}

/** Smooth puffy sculpted curved jester ear matching the glossy inflated reference silhouette */
function createPuffyEarGeometry(side: -1 | 1): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(side * 0.40, 0.36, -0.02),
    new THREE.Vector3(side * 0.72, 0.74, -0.04),
    new THREE.Vector3(side * 0.96, 1.18, -0.06),
    new THREE.Vector3(side * 1.12, 1.54, -0.08),
  ]);
  const g = new THREE.TubeGeometry(curve, 18, 0.44, 16, false);
  const pos = g.getAttribute('position');
  const p = new THREE.Vector3();
  const c = new THREE.Vector3();
  for (let i = 0; i < pos.count; i += 1) {
    const ringIdx = Math.floor(i / 17);
    const t = Math.min(1, ringIdx / 18);
    curve.getPointAt(t, c);
    p.fromBufferAttribute(pos, i).sub(c);
    // Swollen plump base tapering gracefully to crisp pointed puffy tip!
    const taper = Math.pow(1 - t * 0.86, 0.76);
    p.multiplyScalar(taper);
    p.z *= 0.68; // Softly flattened front-to-back like the reference pillow vinyl
    p.add(c);
    pos.setXYZ(i, p.x, p.y, p.z);
  }
  g.computeVertexNormals();
  return g;
}

function createSharedGeos(): SharedKuromiGeos {
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.32, -1.04, -0.14),
    new THREE.Vector3(0.76, -1.16, -0.18),
    new THREE.Vector3(1.06, -0.98, -0.14),
    new THREE.Vector3(1.16, -0.74, -0.08),
  ]);
  return {
    sphere: new THREE.SphereGeometry(1, 28, 20),
    box: new THREE.BoxGeometry(1, 1, 1),
    cone: new THREE.ConeGeometry(0.45, 1.0, 18),
    torus: new THREE.TorusGeometry(0.14, 0.028, 12, 26),
    halfArc: new THREE.TorusGeometry(0.14, 0.029, 12, 24, Math.PI),
    earLeft: createPuffyEarGeometry(-1),
    earRight: createPuffyEarGeometry(1),
    tailTube: new THREE.TubeGeometry(tailCurve, 20, 0.068, 10, false),
    heart: createHeartGeometry(),
    star4: createFourPointStarGeometry(),
  };
}

/**
 * Exact glossy puffy-vinyl 3D rework of the user's reference Kuromi image:
 * - Lacquered shiny inflated black jester hood (`clearcoat: 1.0`, crisp white specular sheen!)
 * - Huge wide curved pointed ears tipped with shiny black pom-poms
 * - Glossy lilac-purple WINKING skull emblem (left oval eye + right winking arc + teeth!)
 * - Happy closed curved smiling eyes with delicate double outer eyelashes, rosy blush & U-smile
 * - Shy sitting pose: clasped puffy white hands tucked under chin + curled white knees/feet
 * - Flared black pointed jester collar tipped with 4 shiny lilac-lavender spheres
 * - Curved glossy black devil tail + floating glossy 3D royal-purple hearts & 4-point stars!
 */
export function KuromiModel3D({
  variant,
  position,
  rotation = [0, 0, 0],
  scale = 1,
  bobSpeed = 0.55,
  bobAmp = 0.22,
  spinAmp = 0.22,
  phase = 0,
  opacityRef,
  paused,
  reducedMotion,
}: KuromiModel3DProps) {
  const groupRef = useRef<THREE.Group | null>(null);
  const heartsRef = useRef<THREE.Group | null>(null);
  const timeRef = useRef(0);

  const geos = useMemo(() => createSharedGeos(), []);

  const palette = useMemo(() => {
    if (variant === 'purple') {
      return {
        hood: '#191026',
        hoodEmissive: '#1e0836',
        face: '#fefcff',
        skull: '#cf8cff',
        bobble: '#e2a6ff',
        heart: '#7a22a0',
      };
    }
    return {
      hood: '#0d0912',
      hoodEmissive: '#12051f',
      face: '#ffffff',
      skull: '#c782fa',
      bobble: '#d998ff',
      heart: '#6c198e',
    };
  }, [variant]);

  const mats = useMemo(() => {
    return {
      hood: new THREE.MeshPhysicalMaterial({
        color: palette.hood,
        emissive: palette.hoodEmissive,
        emissiveIntensity: 0.28,
        roughness: 0.14,
        metalness: 0.18,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
        transparent: true,
        opacity: 0,
      }),
      face: new THREE.MeshPhysicalMaterial({
        color: palette.face,
        emissive: '#382048',
        emissiveIntensity: 0.08,
        roughness: 0.18,
        metalness: 0.02,
        clearcoat: 0.92,
        clearcoatRoughness: 0.10,
        transparent: true,
        opacity: 0,
      }),
      skull: new THREE.MeshPhysicalMaterial({
        color: palette.skull,
        emissive: palette.skull,
        emissiveIntensity: 0.22,
        roughness: 0.16,
        metalness: 0.08,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
        transparent: true,
        opacity: 0,
      }),
      bobble: new THREE.MeshPhysicalMaterial({
        color: palette.bobble,
        emissive: palette.bobble,
        emissiveIntensity: 0.24,
        roughness: 0.12,
        metalness: 0.10,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
        transparent: true,
        opacity: 0,
      }),
      heart: new THREE.MeshPhysicalMaterial({
        color: palette.heart,
        emissive: '#4e0d6e',
        emissiveIntensity: 0.34,
        roughness: 0.12,
        metalness: 0.14,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
        transparent: true,
        opacity: 0,
      }),
      ink: new THREE.MeshBasicMaterial({
        color: '#100a16',
        transparent: true,
        opacity: 0,
      }),
      nose: new THREE.MeshPhysicalMaterial({
        color: '#ff8ec8',
        emissive: '#ff70b8',
        emissiveIntensity: 0.18,
        roughness: 0.15,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
        transparent: true,
        opacity: 0,
      }),
      blush: new THREE.MeshBasicMaterial({
        color: '#ffa2d0',
        transparent: true,
        opacity: 0,
      }),
      starFill: new THREE.MeshPhysicalMaterial({
        color: '#76289e',
        emissive: '#380a52',
        emissiveIntensity: 0.32,
        roughness: 0.14,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
        transparent: true,
        opacity: 0,
      }),
      lens: new THREE.MeshBasicMaterial({
        color: '#f2e0ff',
        transparent: true,
        opacity: 0,
        depthWrite: false,
      }),
    };
  }, [palette]);

  useEffect(() => {
    return () => {
      Object.values(geos).forEach((g) => g.dispose());
      Object.values(mats).forEach((m) => m.dispose());
    };
  }, [geos, mats]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    if (!paused && !reducedMotion) {
      timeRef.current += dt;
    }
    const t = timeRef.current;
    const op = opacityRef.current;

    const solidDepth = op > 0.85;
    mats.hood.opacity = op;
    mats.hood.depthWrite = solidDepth;
    mats.face.opacity = op;
    mats.face.depthWrite = solidDepth;
    mats.skull.opacity = op;
    mats.skull.depthWrite = solidDepth;
    mats.bobble.opacity = op;
    mats.bobble.depthWrite = solidDepth;
    mats.heart.opacity = op;
    mats.heart.depthWrite = solidDepth;
    mats.nose.opacity = op;
    mats.nose.depthWrite = solidDepth;
    mats.starFill.opacity = op;
    mats.starFill.depthWrite = solidDepth;
    mats.ink.opacity = op;
    mats.blush.opacity = op * 0.78;
    mats.lens.opacity = op * 0.22;

    if (groupRef.current) {
      const active = reducedMotion ? 0 : 1;
      groupRef.current.position.set(
        position[0],
        position[1] + active * Math.sin(t * bobSpeed + phase) * bobAmp,
        position[2],
      );
      groupRef.current.rotation.set(
        rotation[0] + active * Math.sin(t * bobSpeed * 0.65 + phase) * 0.07,
        rotation[1] + active * Math.sin(t * bobSpeed * 0.54 + phase) * spinAmp,
        rotation[2] + active * Math.cos(t * bobSpeed * 0.58 + phase) * 0.06,
      );
    }

    if (heartsRef.current && !reducedMotion) {
      heartsRef.current.position.y = Math.sin(t * (bobSpeed * 1.35) + phase) * 0.09;
    }
  });

  const isGlasses = variant === 'glasses';

  return (
    <group
      ref={groupRef}
      position={position}
      rotation={rotation}
      scale={scale}
      name={`kuromi-glossy-3d-${variant}`}
    >
      {/* Glossy puffy inflated black jester hood */}
      <mesh geometry={geos.sphere} material={mats.hood} scale={[1.08, 0.86, 0.78]} position={[0, 0.06, -0.02]} />

      {/* Huge wide curved puffy pointed jester ears with shiny black pom-pom tips! */}
      <mesh geometry={geos.earLeft} material={mats.hood} />
      <mesh geometry={geos.earRight} material={mats.hood} />
      <mesh geometry={geos.sphere} material={mats.hood} scale={0.145} position={[-1.18, 1.58, -0.08]} />
      <mesh geometry={geos.sphere} material={mats.hood} scale={0.145} position={[1.18, 1.58, -0.08]} />

      {/* Puffy glossy snow-white wide chibi face + chubby cheeks */}
      <mesh geometry={geos.sphere} material={mats.face} scale={[0.88, 0.60, 0.44]} position={[0, -0.14, 0.44]} />
      <mesh geometry={geos.sphere} material={mats.face} scale={[0.30, 0.30, 0.28]} position={[-0.64, -0.22, 0.40]} />
      <mesh geometry={geos.sphere} material={mats.face} scale={[0.30, 0.30, 0.28]} position={[0.64, -0.22, 0.40]} />

      {/* Rounded forehead hood frame wrapping around the lilac winking skull */}
      <mesh geometry={geos.sphere} material={mats.hood} scale={[0.39, 0.35, 0.26]} position={[0, 0.40, 0.56]} />

      {/* ICONIC glossy lilac-purple WINKING skull emblem matching reference image! */}
      <group position={[0, 0.38, 0.74]} rotation={[-0.18, 0, 0]}>
        <mesh geometry={geos.sphere} material={mats.skull} scale={[0.27, 0.21, 0.14]} />
        <mesh geometry={geos.box} material={mats.skull} scale={[0.23, 0.12, 0.12]} position={[0, -0.16, 0.01]} />
        {/* Left skull eye: dark oval */}
        <mesh geometry={geos.sphere} material={mats.ink} scale={[0.056, 0.068, 0.03]} position={[-0.095, -0.01, 0.13]} rotation={[0, 0, -0.10]} />
        {/* Right skull eye: crisp semicircular winking arc matching reference photo! */}
        <mesh geometry={geos.halfArc} material={mats.ink} scale={[0.42, 0.34, 0.38]} position={[0.095, -0.025, 0.13]} rotation={[0, 0, 0.08]} />
        {/* Tiny nose + 3 vertical teeth notches */}
        <mesh geometry={geos.sphere} material={mats.ink} scale={[0.024, 0.022, 0.02]} position={[0, -0.085, 0.135]} />
        {[-0.056, 0, 0.056].map((tx) => (
          <mesh key={`sk-t-${tx}`} geometry={geos.box} material={mats.ink} scale={[0.02, 0.072, 0.02]} position={[tx, -0.19, 0.078]} />
        ))}
      </group>

      {/* Happy closed curved smiling eyes (︵ ︵) with crisp semicircular arcs & double eyelashes! */}
      {[-1, 1].map((side) => (
        <group key={`eye-happy-${side}`} position={[side * 0.37, -0.13, 0.85]} rotation={[0, side * 0.24, side * -0.06]}>
          <mesh geometry={geos.halfArc} material={mats.ink} scale={[1.02, 0.72, 0.58]} />
          {/* Cute double outer eyelash flicks */}
          <mesh geometry={geos.box} material={mats.ink} scale={[0.10, 0.026, 0.022]} position={[side * 0.16, 0.08, 0.0]} rotation={[0, 0, side * 0.56]} />
          <mesh geometry={geos.box} material={mats.ink} scale={[0.08, 0.024, 0.022]} position={[side * 0.19, 0.02, 0.0]} rotation={[0, 0, side * 0.22]} />
        </group>
      ))}

      {/* Soft rosy pink blush cheeks */}
      <mesh geometry={geos.sphere} material={mats.blush} scale={[0.135, 0.065, 0.025]} position={[-0.50, -0.24, 0.74]} rotation={[0, -0.32, 0]} />
      <mesh geometry={geos.sphere} material={mats.blush} scale={[0.135, 0.065, 0.025]} position={[0.50, -0.24, 0.74]} rotation={[0, 0.32, 0]} />

      {/* Glossy pink oval nose + sweet U-smile arc */}
      <mesh geometry={geos.sphere} material={mats.nose} scale={[0.072, 0.056, 0.04]} position={[0, -0.18, 0.89]} />
      <mesh geometry={geos.halfArc} material={mats.ink} scale={[0.54, 0.44, 0.40]} position={[0, -0.27, 0.86]} rotation={[0, 0, Math.PI]} />

      {/* Optional round glasses variant (subtle homage to first Kuromi photo!) */}
      {isGlasses && (
        <group position={[0, -0.09, 0.93]}>
          {[-1, 1].map((side) => (
            <group key={`lens-${side}`} position={[side * 0.34, 0, 0]}>
              <mesh geometry={geos.torus} material={mats.ink} scale={[1.38, 1.24, 0.85]} />
              <mesh geometry={geos.sphere} material={mats.lens} scale={[0.185, 0.165, 0.02]} />
            </group>
          ))}
          <mesh geometry={geos.box} material={mats.ink} scale={[0.28, 0.032, 0.03]} position={[0, 0.02, 0.01]} />
        </group>
      )}

      {/* Wide flared glossy black jester collar with 4 SHINY lilac-purple pom-pom balls! */}
      <group position={[0, -0.66, 0.12]}>
        {[
          { x: -0.78, y: -0.06, rz: -1.16, z: -0.06, ball: [-0.94, -0.14, 0.02] as const },
          { x: -0.44, y: -0.26, rz: -0.58, z: 0.12, ball: [-0.52, -0.42, 0.18] as const },
          { x: 0.44, y: -0.26, rz: 0.58, z: 0.12, ball: [0.52, -0.42, 0.18] as const },
          { x: 0.78, y: -0.06, rz: 1.16, z: -0.06, ball: [0.94, -0.14, 0.02] as const },
        ].map((tip, i) => (
          <group key={`collar-tip-${i}`}>
            <mesh
              geometry={geos.cone}
              material={mats.hood}
              scale={[0.42, 0.62, 0.28]}
              position={[tip.x * 0.74, tip.y * 0.52 + 0.04, tip.z]}
              rotation={[0.2, 0, tip.rz]}
            />
            <mesh
              geometry={geos.sphere}
              material={mats.bobble}
              scale={0.115}
              position={tip.ball}
            />
          </group>
        ))}
        {/* Snug collar neck wrap */}
        <mesh geometry={geos.sphere} material={mats.hood} scale={[0.56, 0.16, 0.42]} position={[0, 0.02, -0.06]} />
      </group>

      {/* Shy seated puffy white body, clasped paws tucked under chin & curled little legs! */}
      <mesh geometry={geos.sphere} material={mats.face} scale={[0.46, 0.48, 0.38]} position={[0, -1.04, 0.04]} />
      {/* Clasped happy little white hands right under chin matching exact reference pose! */}
      {[-1, 1].map((side) => (
        <group key={`hand-${side}`} position={[side * 0.19, -0.68, 0.44]} rotation={[0.24, side * -0.18, side * 0.18]}>
          <mesh geometry={geos.sphere} material={mats.face} scale={[0.16, 0.17, 0.14]} position={[0, 0.04, 0]} />
          <mesh geometry={geos.sphere} material={mats.face} scale={[0.14, 0.18, 0.13]} position={[side * 0.03, -0.14, -0.06]} />
        </group>
      ))}
      {/* Tucked shy seated legs / rounded white feet */}
      {[-1, 1].map((side) => (
        <group key={`leg-${side}`} position={[side * 0.22, -1.16, 0.24]}>
          <mesh geometry={geos.sphere} material={mats.face} scale={[0.21, 0.24, 0.22]} position={[0, 0.04, 0]} rotation={[0.28, 0, side * -0.22]} />
          <mesh geometry={geos.sphere} material={mats.face} scale={[0.20, 0.16, 0.24]} position={[side * -0.04, -0.20, 0.08]} rotation={[0.1, 0, side * 0.14]} />
        </group>
      ))}

      {/* Glossy curved black devil tail sweeping out to the right with arrowhead tip! */}
      <mesh geometry={geos.tailTube} material={mats.hood} />
      <mesh
        geometry={geos.cone}
        material={mats.hood}
        scale={[0.34, 0.28, 0.18]}
        position={[1.19, -0.66, -0.06]}
        rotation={[0, 0, -0.34]}
      />

      {/* Signature floating glossy puffy 3D royal-purple hearts & diamond stars orbiting right above Kuromi! */}
      <group ref={heartsRef}>
        <mesh geometry={geos.heart} material={mats.heart} position={[-0.78, 2.08, 0.12]} rotation={[0.1, 0.18, 0.18]} scale={0.58} />
        <mesh geometry={geos.heart} material={mats.heart} position={[0.18, 2.26, -0.06]} rotation={[0.08, -0.14, -0.12]} scale={0.40} />
        <mesh geometry={geos.heart} material={mats.heart} position={[-0.18, 1.56, 0.22]} rotation={[0.08, 0.12, 0.14]} scale={0.68} />
        <mesh geometry={geos.star4} material={mats.starFill} position={[0.88, 2.08, 0.04]} scale={0.72} />
        <mesh geometry={geos.star4} material={mats.starFill} position={[1.18, 1.24, 0.18]} scale={0.56} />
        <mesh geometry={geos.star4} material={mats.starFill} position={[-1.24, -0.96, 0.16]} scale={0.58} />
      </group>
    </group>
  );
}
