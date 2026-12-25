import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { Bloom, EffectComposer, ToneMapping } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import gsap from 'gsap';
import * as THREE from 'three';
import { RealisticBouquetFlowers } from './RealisticBouquetFlowers';
import { BouquetWrapAndBow } from './BouquetWrapAndBow';
import { BackgroundFloaters } from './BackgroundFloaters';

export interface CameraActionHandle {
  readonly replay: () => void;
  readonly resetCamera: () => void;
  readonly nudgeOrbit: (dAzimuth: number, dPolar: number) => void;
  readonly zoomBy: (factor: number) => void;
  readonly setTourProgress: (progress: number) => void;
}

interface InnerSceneProps {
  readonly paused: boolean;
  readonly reducedMotion: boolean;
  readonly replayNonce: number;
  readonly letterOpen: boolean;
  readonly helpOpen: boolean;
  readonly onSignaturePhase: (started: boolean) => void;
  readonly onScrollProgressChange: (progress: number) => void;
  readonly onControlsReady: (handle: CameraActionHandle) => void;
}

function computeAdaptiveHeroCamera(aspect: number): {
  fov: number;
  dist: number;
  targetY: number;
} {
  if (aspect < 0.6) {
    return { fov: 44, dist: 15.8, targetY: -0.28 };
  }
  if (aspect < 0.86) {
    return { fov: 42, dist: 13.4, targetY: -0.24 };
  }
  if (aspect < 1.25) {
    return { fov: 40, dist: 12.2, targetY: -0.20 };
  }
  return { fov: 38, dist: 11.6, targetY: -0.16 };
}

function InnerBouquetScene({
  paused,
  reducedMotion,
  replayNonce,
  letterOpen,
  helpOpen,
  onSignaturePhase,
  onScrollProgressChange,
  onControlsReady,
}: InnerSceneProps) {
  const { camera, size, gl } = useThree();
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const bouquetGroupRef = useRef<THREE.Group | null>(null);

  const bloomProgressRef = useRef<number>(reducedMotion ? 1.0 : 0.15);
  const masterOpacityRef = useRef<number>(1.0);
  const wrapOpacityRef = useRef<number>(reducedMotion ? 1.0 : 0.0);
  const bgOpacityRef = useRef<number>(reducedMotion ? 1.0 : 0.0);
  const introActiveRef = useRef<boolean>(!reducedMotion);
  const tourActiveRef = useRef<boolean>(false);
  const targetTourRef = useRef<number>(1.0);
  const currentTourRef = useRef<number>(1.0);
  const pointerTiltRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const timeRef = useRef<number>(0);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  const tmpCamPos = useMemo(() => new THREE.Vector3(), []);
  const tmpCamTarget = useMemo(() => new THREE.Vector3(), []);

  const aspect = size.width / Math.max(1, size.height);
  const heroFraming = useMemo(() => computeAdaptiveHeroCamera(aspect), [aspect]);

  // Smooth 6-stop 3D tour splines:
  // Stop 2 (0.40) zooms closely onto the blush wrapping paper to reveal ALL 143 secret languages!
  const { camPosCurve, camTargetCurve } = useMemo(() => {
    const secretZ = aspect < 0.6 ? 7.25 : aspect < 0.86 ? 6.45 : aspect < 1.25 ? 5.15 : 4.45;
    const posCurve = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(0.24, 1.72, 4.15), // 0: Purple & White Lilies & Tulips close-up
        new THREE.Vector3(-2.35, 2.52, 5.45), // 1: Bouquet Crown dome
        new THREE.Vector3(0.0, -0.32, secretZ), // 2: Secret Paper close-up (Column 1 "My dearest Oishee,")
        new THREE.Vector3(0.55, -1.78, 4.95), // 3: Volumetric 3D Satin Bow & "You deserve the world" tag
        new THREE.Vector3(-4.85, 1.05, 8.25), // 4: Seamless 360° Purple Kuromi 3D World
        new THREE.Vector3(0.0, 0.28, heroFraming.dist), // 5: Full Bouquet Finale
      ],
      false,
      'catmullrom',
      0.42,
    );
    const tgtCurve = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(0.0, 1.38, 0.25), // 0: Hero Lilies & Tulips
        new THREE.Vector3(0.0, 1.28, 0.08), // 1: Crown dome
        new THREE.Vector3(0.0, -0.36, 0.96), // 2: Front lavender paper letter column 1
        new THREE.Vector3(0.38, -1.86, 0.42), // 3: 3D Bow & hanging tag
        new THREE.Vector3(0.0, 0.22, -1.8), // 4: 3D World panoramic focus
        new THREE.Vector3(0.0, heroFraming.targetY, 0.0), // 5: Full Bouquet
      ],
      false,
      'catmullrom',
      0.42,
    );
    return { camPosCurve: posCurve, camTargetCurve: tgtCurve };
  }, [aspect, heroFraming.dist, heroFraming.targetY]);

  useEffect(() => {
    gl.setClearColor('#2a1146', 1);
  }, [gl]);

  useEffect(() => {
    if (camera instanceof THREE.PerspectiveCamera) {
      camera.fov = heroFraming.fov;
      camera.updateProjectionMatrix();
    }
  }, [camera, heroFraming.fov]);

  const playChoreography = useCallback(() => {
    timelineRef.current?.kill();
    const persp = camera as THREE.PerspectiveCamera;
    const ctrl = controlsRef.current;

    if (reducedMotion) {
      introActiveRef.current = false;
      bloomProgressRef.current = 1.0;
      wrapOpacityRef.current = 1.0;
      bgOpacityRef.current = 1.0;
      masterOpacityRef.current = 1.0;
      persp.position.set(0, 0.32, heroFraming.dist);
      if (ctrl) {
        ctrl.target.set(0, heroFraming.targetY, 0);
        ctrl.update();
      }
      onScrollProgressChange(1.0);
      onSignaturePhase(true);
      return;
    }

    const params = new URLSearchParams(window.location.search);
    const stopParam = params.get('stop');
    if (stopParam !== null && replayNonce === 0) {
      const idx = THREE.MathUtils.clamp(Number(stopParam), 0, 5);
      const tProg = Number.isFinite(idx) ? idx / 5 : 1.0;
      introActiveRef.current = false;
      bloomProgressRef.current = 1.0;
      wrapOpacityRef.current = 1.0;
      bgOpacityRef.current = 1.0;
      masterOpacityRef.current = 1.0;
      tourActiveRef.current = true;
      targetTourRef.current = tProg;
      currentTourRef.current = tProg;
      camPosCurve.getPoint(tProg, tmpCamPos);
      camTargetCurve.getPoint(tProg, tmpCamTarget);
      persp.position.copy(tmpCamPos);
      if (ctrl) {
        ctrl.target.copy(tmpCamTarget);
        ctrl.update();
      }
      onScrollProgressChange(tProg);
      onSignaturePhase(true);
      return;
    }

    introActiveRef.current = true;
    tourActiveRef.current = false;
    onSignaturePhase(false);
    onScrollProgressChange(0.0);
    masterOpacityRef.current = 1.0;
    bloomProgressRef.current = 0.25;
    wrapOpacityRef.current = 0.0;
    bgOpacityRef.current = 0.0;

    // Start close on the lush wavy blush dahlias
    persp.position.set(0.28, 1.48, 3.65);
    if (ctrl) {
      ctrl.target.set(0.0, 0.95, 0.45);
      ctrl.update();
    }

    const camState = { px: 0.28, py: 1.48, pz: 3.65, tx: 0.0, ty: 0.95, tz: 0.45 };
    const applyCam = () => {
      persp.position.set(camState.px, camState.py, camState.pz);
      if (ctrl) {
        ctrl.target.set(camState.tx, camState.ty, camState.tz);
        ctrl.update();
      }
    };

    const tl = gsap.timeline({
      onComplete: () => {
        introActiveRef.current = false;
        currentTourRef.current = 1.0;
        targetTourRef.current = 1.0;
        onScrollProgressChange(1.0);
      },
    });
    timelineRef.current = tl;

    // Phase 1: Wavy bloom unfurling close-up
    const bloomObj = { v: 0.25 };
    tl.to(
      bloomObj,
      {
        v: 1.0,
        duration: 2.5,
        ease: 'power2.out',
        onUpdate: () => {
          bloomProgressRef.current = bloomObj.v;
        },
      },
      0.0,
    );
    tl.to(
      camState,
      { px: -0.24, py: 1.42, pz: 4.1, duration: 2.5, ease: 'sine.inOut', onUpdate: applyCam },
      0.0,
    );

    // Phase 2: Reveal layered blush wrapping paper, satin bow, silk ribbon & 360° Kuromi world
    tl.to(wrapOpacityRef, { current: 1.0, duration: 2.0, ease: 'power2.out' }, 1.6);
    tl.to(bgOpacityRef, { current: 1.0, duration: 2.6, ease: 'power2.out' }, 1.8);
    tl.to(
      camState,
      {
        px: 0.0,
        py: 0.32,
        pz: heroFraming.dist,
        tx: 0.0,
        ty: heroFraming.targetY,
        tz: 0.0,
        duration: 3.4,
        ease: 'power3.inOut',
        onUpdate: applyCam,
      },
      2.4,
    );

    // Phase 3: Signature reveal ("Forever yours, Rafi")
    tl.call(() => onSignaturePhase(true), [], 5.6);
  }, [camPosCurve, camTargetCurve, camera, heroFraming.dist, heroFraming.targetY, onScrollProgressChange, onSignaturePhase, reducedMotion, replayNonce, tmpCamPos, tmpCamTarget]);

  useEffect(() => {
    playChoreography();
    return () => {
      timelineRef.current?.kill();
    };
  }, [replayNonce, playChoreography]);

  // Expose unified camera actions
  useEffect(() => {
    const revealAllImmediately = () => {
      if (introActiveRef.current) {
        timelineRef.current?.kill();
        introActiveRef.current = false;
      }
      bloomProgressRef.current = 1.0;
      wrapOpacityRef.current = 1.0;
      bgOpacityRef.current = 1.0;
      masterOpacityRef.current = 1.0;
      onSignaturePhase(true);
    };

    const handle: CameraActionHandle = {
      replay: () => {
        tourActiveRef.current = false;
        playChoreography();
      },
      resetCamera: () => {
        revealAllImmediately();
        tourActiveRef.current = true;
        targetTourRef.current = 1.0;
        if (reducedMotion) {
          currentTourRef.current = 1.0;
          camPosCurve.getPoint(1.0, tmpCamPos);
          camTargetCurve.getPoint(1.0, tmpCamTarget);
          camera.position.copy(tmpCamPos);
          controlsRef.current?.target.copy(tmpCamTarget);
          controlsRef.current?.update();
        }
        onScrollProgressChange(1.0);
      },
      nudgeOrbit: (dAzimuth, dPolar) => {
        tourActiveRef.current = false;
        const ctrl = controlsRef.current;
        if (!ctrl) return;
        const offset = new THREE.Vector3().subVectors(camera.position, ctrl.target);
        const spherical = new THREE.Spherical().setFromVector3(offset);
        spherical.theta += dAzimuth;
        spherical.phi = THREE.MathUtils.clamp(spherical.phi + dPolar, 0.22, Math.PI - 0.28);
        offset.setFromSpherical(spherical);
        camera.position.copy(ctrl.target).add(offset);
        ctrl.update();
      },
      zoomBy: (factor) => {
        tourActiveRef.current = false;
        const ctrl = controlsRef.current;
        if (!ctrl) return;
        const offset = new THREE.Vector3().subVectors(camera.position, ctrl.target);
        offset.setLength(THREE.MathUtils.clamp(offset.length() * factor, 2.0, 16.5));
        camera.position.copy(ctrl.target).add(offset);
        ctrl.update();
      },
      setTourProgress: (progress) => {
        revealAllImmediately();
        const clamped = THREE.MathUtils.clamp(progress, 0, 1);
        tourActiveRef.current = true;
        targetTourRef.current = clamped;
        if (reducedMotion) {
          currentTourRef.current = clamped;
          camPosCurve.getPoint(clamped, tmpCamPos);
          camTargetCurve.getPoint(clamped, tmpCamTarget);
          camera.position.copy(tmpCamPos);
          controlsRef.current?.target.copy(tmpCamTarget);
          controlsRef.current?.update();
        }
      },
    };
    onControlsReady(handle);
  }, [
    camPosCurve,
    camTargetCurve,
    camera,
    onControlsReady,
    onScrollProgressChange,
    onSignaturePhase,
    playChoreography,
    reducedMotion,
    tmpCamPos,
    tmpCamTarget,
  ]);

  // Interactive scroll tour + trackpad pinch & 2-finger touch zoom
  useEffect(() => {
    const onWheel = (ev: WheelEvent) => {
      if (letterOpen || helpOpen) return;
      const target = ev.target as HTMLElement | null;
      if (target && target.closest('aside, [role="dialog"]')) return;

      ev.preventDefault();
      if (introActiveRef.current) {
        timelineRef.current?.kill();
        introActiveRef.current = false;
        bloomProgressRef.current = 1.0;
        wrapOpacityRef.current = 1.0;
        bgOpacityRef.current = 1.0;
        masterOpacityRef.current = 1.0;
        onSignaturePhase(true);
      }

      if (ev.ctrlKey || ev.metaKey) {
        tourActiveRef.current = false;
        const ctrl = controlsRef.current;
        if (!ctrl) return;
        const offset = new THREE.Vector3().subVectors(camera.position, ctrl.target);
        const factor = ev.deltaY > 0 ? 1.06 : 0.94;
        offset.setLength(THREE.MathUtils.clamp(offset.length() * factor, 2.0, 16.5));
        camera.position.copy(ctrl.target).add(offset);
        ctrl.update();
        return;
      }

      tourActiveRef.current = true;
      const step = THREE.MathUtils.clamp(ev.deltaY * 0.00075, -0.09, 0.09);
      targetTourRef.current = THREE.MathUtils.clamp(targetTourRef.current + step, 0, 1);
      onScrollProgressChange(targetTourRef.current);
    };

    let lastPinchDist: number | null = null;
    const onTouchMove = (ev: TouchEvent) => {
      if (letterOpen || helpOpen || ev.touches.length !== 2) {
        lastPinchDist = null;
        return;
      }
      const t0 = ev.touches[0];
      const t1 = ev.touches[1];
      if (!t0 || !t1) return;
      const dist = Math.hypot(t0.clientX - t1.clientX, t0.clientY - t1.clientY);
      if (lastPinchDist !== null && Math.abs(dist - lastPinchDist) > 1) {
        tourActiveRef.current = false;
        const ctrl = controlsRef.current;
        if (ctrl) {
          const offset = new THREE.Vector3().subVectors(camera.position, ctrl.target);
          const ratio = lastPinchDist / Math.max(10, dist);
          offset.setLength(THREE.MathUtils.clamp(offset.length() * ratio, 2.0, 16.5));
          camera.position.copy(ctrl.target).add(offset);
          ctrl.update();
        }
      }
      lastPinchDist = dist;
    };
    const onTouchEnd = () => {
      lastPinchDist = null;
    };

    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    return () => {
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
    };
  }, [camera, letterOpen, helpOpen, onScrollProgressChange, onSignaturePhase]);

  useEffect(() => {
    const onMove = (ev: PointerEvent) => {
      if (reducedMotion) return;
      pointerTiltRef.current.x = (ev.clientX / Math.max(1, window.innerWidth) - 0.5) * 2.0;
      pointerTiltRef.current.y = (ev.clientY / Math.max(1, window.innerHeight) - 0.5) * 2.0;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [reducedMotion]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    if (!paused && !reducedMotion) {
      timeRef.current += dt;
    }
    const t = timeRef.current;

    if (tourActiveRef.current && controlsRef.current) {
      currentTourRef.current = THREE.MathUtils.lerp(
        currentTourRef.current,
        targetTourRef.current,
        reducedMotion ? 1.0 : Math.min(1, dt * 6.5),
      );
      const tp = THREE.MathUtils.clamp(currentTourRef.current, 0, 1);
      camPosCurve.getPoint(tp, tmpCamPos);
      camTargetCurve.getPoint(tp, tmpCamTarget);
      camera.position.lerp(tmpCamPos, reducedMotion ? 1.0 : Math.min(1, dt * 8.0));
      controlsRef.current.target.lerp(tmpCamTarget, reducedMotion ? 1.0 : Math.min(1, dt * 8.0));
      controlsRef.current.update();
    }

    // Gentle living breeze & pointer tilt on the entire 3D bouquet
    if (bouquetGroupRef.current) {
      const targetRotY = reducedMotion ? 0 : pointerTiltRef.current.x * 0.12 + Math.sin(t * 0.34) * 0.04;
      const targetRotX = reducedMotion ? 0 : pointerTiltRef.current.y * 0.07 + Math.cos(t * 0.42) * 0.025;
      bouquetGroupRef.current.rotation.y = THREE.MathUtils.lerp(
        bouquetGroupRef.current.rotation.y,
        targetRotY,
        dt * 3.0,
      );
      bouquetGroupRef.current.rotation.x = THREE.MathUtils.lerp(
        bouquetGroupRef.current.rotation.x,
        targetRotX,
        dt * 3.0,
      );
      bouquetGroupRef.current.position.y = reducedMotion ? 0 : Math.sin(t * 0.62) * 0.045;
    }
  });

  return (
    <>
      <color attach="background" args={['#2a1146']} />

      {/* Editorial soft studio + lacquer specular rim lighting for 3D flowers, satin bow & glossy Kuromi figures */}
      <hemisphereLight args={['#f8e2ff', '#4b2369', 1.55]} />
      <directionalLight position={[4.5, 6.5, 7.5]} intensity={2.15} color="#ffffff" />
      <directionalLight position={[-6.0, 4.2, -5.0]} intensity={1.75} color="#e0adff" />
      <directionalLight position={[0.0, -4.0, 5.0]} intensity={0.75} color="#ffdaeb" />
      <pointLight position={[2.2, 3.8, 3.6]} intensity={2.2} distance={18} color="#fff7ff" />

      {/* Seamless 360° purple Kuromi 3D world dome + orbiting Kuromi figures & botanicals */}
      <BackgroundFloaters
        opacityRef={bgOpacityRef}
        paused={paused}
        reducedMotion={reducedMotion}
      />

      {/* Hero 3D Animated Wavy Airy Bouquet + Secret 143-Language Blush Wrapping Paper */}
      <group ref={bouquetGroupRef} name="hero-blush-3d-bouquet">
        <RealisticBouquetFlowers
          bloomProgressRef={bloomProgressRef}
          masterOpacityRef={masterOpacityRef}
          paused={paused}
          reducedMotion={reducedMotion}
        />
        <BouquetWrapAndBow
          wrapOpacityRef={wrapOpacityRef}
          paused={paused}
          reducedMotion={reducedMotion}
        />
      </group>

      {/* Unrestricted 360° orbit inside the r=48 sky sphere — zero black bars anywhere! */}
      <OrbitControls
        ref={controlsRef}
        makeDefault
        enableDamping
        dampingFactor={0.055}
        enablePan={false}
        enableZoom={false}
        rotateSpeed={0.64}
        minDistance={2.0}
        maxDistance={16.5}
        minPolarAngle={0.22}
        maxPolarAngle={Math.PI - 0.28}
        target={[0, heroFraming.targetY, 0]}
        onStart={() => {
          tourActiveRef.current = false;
          if (introActiveRef.current) {
            timelineRef.current?.progress(1.0);
            introActiveRef.current = false;
            onSignaturePhase(true);
          }
        }}
      />

      {/* Ultra-delicate selective bloom keeping petals & hidden paper calligraphy razor crisp */}
      <EffectComposer multisampling={0}>
        <Bloom
          mipmapBlur
          luminanceThreshold={1.15}
          luminanceSmoothing={0.22}
          intensity={0.16}
          radius={0.34}
        />
        <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      </EffectComposer>
    </>
  );
}

export interface BouquetSceneProps {
  readonly paused: boolean;
  readonly reducedMotion: boolean;
  readonly replayNonce: number;
  readonly letterOpen: boolean;
  readonly helpOpen: boolean;
  readonly onSignaturePhase: (started: boolean) => void;
  readonly onScrollProgressChange: (progress: number) => void;
  readonly onControlsReady: (handle: CameraActionHandle) => void;
}

export function BouquetScene(props: BouquetSceneProps) {
  const [contextLost, setContextLost] = useState(false);

  return (
    <div className="fixed inset-0 h-dvh w-screen overflow-hidden bg-[#2a1146]">
      <Canvas
        dpr={[1, 2]}
        style={{ width: '100%', height: '100%', display: 'block' }}
        resize={{ debounce: 0 }}
        camera={{ fov: 38, near: 0.1, far: 120, position: [0.28, 1.48, 3.65] }}
        gl={{
          antialias: true,
          alpha: false,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.05,
        }}
        onCreated={({ gl }) => {
          gl.setClearColor('#2a1146', 1);
          const canvas = gl.domElement;
          canvas.addEventListener(
            'webglcontextlost',
            (e) => {
              e.preventDefault();
              setContextLost(true);
            },
            false,
          );
          canvas.addEventListener(
            'webglcontextrestored',
            () => {
              setContextLost(false);
            },
            false,
          );
        }}
      >
        <InnerBouquetScene {...props} />
      </Canvas>

      {contextLost && (
        <div
          role="alert"
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#2a1146] p-6 text-center"
        >
          <p className="font-display-serif text-2xl text-pink-100">
            Restoring the bouquet...
          </p>
          <p className="mt-2 max-w-sm text-sm text-pink-200/70">
            Graphics context was temporarily paused by your device. It will resume automatically.
          </p>
        </div>
      )}
    </div>
  );
}
