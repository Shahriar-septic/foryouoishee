import { useCallback, useEffect, useRef, useState } from 'react';
import type { CameraActionHandle } from '../components/scene/BouquetScene';

export interface TourStop {
  readonly id: number;
  readonly progress: number;
  readonly label: string;
  readonly caption: string;
}

export const TOUR_STOPS: readonly TourStop[] = [
  { id: 0, progress: 0.0, label: 'Lilies & Roses', caption: 'Stargazer & Casablanca lilies, mauve roses, fluted buds & baby\'s breath' },
  { id: 1, progress: 0.2, label: 'Crown', caption: 'Layered lilies, spray roses, lavender stock & feathery sprigs' },
  { id: 2, progress: 0.4, label: 'Secret Paper', caption: 'Zoom in & drag 360° to read the hidden letter' },
  { id: 3, progress: 0.6, label: '3D Bow & Tag', caption: 'Volumetric 3D satin bow, stems & "You deserve the world" tag' },
  { id: 4, progress: 0.8, label: '3D World', caption: 'Seamless 360° purple Kuromi world & drifting air leaves' },
  { id: 5, progress: 1.0, label: 'Full View', caption: 'Complete bouquet & "Forever yours, Rafi"' },
];

export interface InputControlsState {
  readonly paused: boolean;
  readonly reducedMotion: boolean;
  readonly uiHidden: boolean;
  readonly letterOpen: boolean;
  readonly helpOpen: boolean;
  readonly signatureStarted: boolean;
  readonly replayNonce: number;
  readonly scrollProgress: number;
  readonly activeStopIndex: number;
  readonly announcement: string;
  readonly togglePause: () => void;
  readonly toggleReducedMotion: () => void;
  readonly toggleUiHidden: () => void;
  readonly toggleLetter: () => void;
  readonly setLetterOpen: (open: boolean) => void;
  readonly toggleHelp: () => void;
  readonly setHelpOpen: (open: boolean) => void;
  readonly replayBloom: () => void;
  readonly resetCamera: () => void;
  readonly scrubTour: (progress: number) => void;
  readonly jumpToStop: (stopIndex: number) => void;
  readonly handleSceneScrollProgress: (progress: number) => void;
  readonly setSignatureStarted: (started: boolean) => void;
  readonly registerCameraActions: (handle: CameraActionHandle) => void;
}

function getInitialReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function useInputControls(): InputControlsState {
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState<boolean>(getInitialReducedMotion);
  const [uiHidden, setUiHidden] = useState(false);
  const [letterOpen, setLetterOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [signatureStarted, setSignatureStarted] = useState(false);
  const [replayNonce, setReplayNonce] = useState(0);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [announcement, setAnnouncement] = useState('');

  const cameraActionsRef = useRef<CameraActionHandle | null>(null);

  const registerCameraActions = useCallback((handle: CameraActionHandle) => {
    cameraActionsRef.current = handle;
  }, []);

  const activeStopIndex = TOUR_STOPS.reduce((best, stop, idx) => {
    const bestStop = TOUR_STOPS[best] ?? TOUR_STOPS[0];
    if (!bestStop) return 0;
    return Math.abs(stop.progress - scrollProgress) <
      Math.abs(bestStop.progress - scrollProgress)
      ? idx
      : best;
  }, 0);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (ev: MediaQueryListEvent) => setReducedMotion(ev.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const togglePause = useCallback(() => {
    setPaused((prev) => {
      const next = !prev;
      setAnnouncement(next ? 'Ambient motion paused' : 'Ambient motion resumed');
      return next;
    });
  }, []);

  const toggleReducedMotion = useCallback(() => {
    setReducedMotion((prev) => {
      const next = !prev;
      setAnnouncement(next ? 'Reduced motion enabled' : 'Reduced motion disabled');
      return next;
    });
  }, []);

  const toggleUiHidden = useCallback(() => {
    setUiHidden((prev) => {
      const next = !prev;
      if (next) {
        setLetterOpen(false);
        setHelpOpen(false);
      }
      setAnnouncement(next ? 'Controls hidden. Press H to restore.' : 'Controls visible');
      return next;
    });
  }, []);

  const toggleLetter = useCallback(() => {
    setHelpOpen(false);
    setLetterOpen((prev) => {
      const next = !prev;
      setAnnouncement(next ? 'Opened full love letter' : 'Closed full love letter');
      return next;
    });
  }, []);

  const toggleHelp = useCallback(() => {
    setLetterOpen(false);
    setHelpOpen((prev) => !prev);
  }, []);

  const replayBloom = useCallback(() => {
    setSignatureStarted(false);
    setReplayNonce((n) => n + 1);
    setAnnouncement('Replaying bloom choreography');
  }, []);

  const resetCamera = useCallback(() => {
    setScrollProgress(1.0);
    cameraActionsRef.current?.resetCamera();
    setAnnouncement('Camera reset to full bouquet view');
  }, []);

  const scrubTour = useCallback((progress: number) => {
    const clamped = Math.max(0, Math.min(1, progress));
    setScrollProgress(clamped);
    cameraActionsRef.current?.setTourProgress(clamped);
  }, []);

  const jumpToStop = useCallback((stopIndex: number) => {
    const safeIdx = Math.max(0, Math.min(TOUR_STOPS.length - 1, stopIndex));
    const stop = TOUR_STOPS[safeIdx];
    if (!stop) return;
    setScrollProgress(stop.progress);
    cameraActionsRef.current?.setTourProgress(stop.progress);
    setAnnouncement(`View ${safeIdx + 1} of ${TOUR_STOPS.length}: ${stop.label} — ${stop.caption}`);
  }, []);

  const handleSceneScrollProgress = useCallback((progress: number) => {
    setScrollProgress(progress);
  }, []);

  useEffect(() => {
    const onKeyDown = (ev: KeyboardEvent) => {
      const target = ev.target as HTMLElement | null;
      const isTyping =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target?.isContentEditable;

      if (ev.key === 'Escape') {
        if (helpOpen) {
          setHelpOpen(false);
          return;
        }
        if (letterOpen) {
          setLetterOpen(false);
          return;
        }
        resetCamera();
        return;
      }

      if (isTyping || ev.metaKey || ev.ctrlKey || ev.altKey) return;

      const k = ev.key.toLowerCase();
      switch (k) {
        case 'arrowleft':
        case 'a':
          ev.preventDefault();
          cameraActionsRef.current?.nudgeOrbit(0.14, 0);
          break;
        case 'arrowright':
        case 'd':
          ev.preventDefault();
          cameraActionsRef.current?.nudgeOrbit(-0.14, 0);
          break;
        case 'arrowup':
        case 'w':
          ev.preventDefault();
          cameraActionsRef.current?.nudgeOrbit(0, -0.1);
          break;
        case 'arrowdown':
        case 's':
          ev.preventDefault();
          cameraActionsRef.current?.nudgeOrbit(0, 0.1);
          break;
        case '+':
        case '=':
          ev.preventDefault();
          cameraActionsRef.current?.zoomBy(0.86);
          break;
        case '-':
        case '_':
          ev.preventDefault();
          cameraActionsRef.current?.zoomBy(1.16);
          break;
        case ' ':
          ev.preventDefault();
          togglePause();
          break;
        case 'r':
          ev.preventDefault();
          replayBloom();
          break;
        case 'l':
          ev.preventDefault();
          toggleLetter();
          break;
        case 'h':
          ev.preventDefault();
          toggleUiHidden();
          break;
        case '?':
          ev.preventDefault();
          toggleHelp();
          break;
        case '1':
        case '2':
        case '3':
        case '4':
        case '5':
        case '6':
          ev.preventDefault();
          jumpToStop(Number(k) - 1);
          break;
        case '[':
          ev.preventDefault();
          jumpToStop(activeStopIndex - 1);
          break;
        case ']':
          ev.preventDefault();
          jumpToStop(activeStopIndex + 1);
          break;
        default:
          break;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeStopIndex,
    helpOpen,
    jumpToStop,
    letterOpen,
    replayBloom,
    resetCamera,
    toggleHelp,
    toggleLetter,
    togglePause,
    toggleUiHidden,
  ]);

  return {
    paused,
    reducedMotion,
    uiHidden,
    letterOpen,
    helpOpen,
    signatureStarted,
    replayNonce,
    scrollProgress,
    activeStopIndex,
    announcement,
    togglePause,
    toggleReducedMotion,
    toggleUiHidden,
    toggleLetter,
    setLetterOpen,
    toggleHelp,
    setHelpOpen,
    replayBloom,
    resetCamera,
    scrubTour,
    jumpToStop,
    handleSceneScrollProgress,
    setSignatureStarted,
    registerCameraActions,
  };
}
