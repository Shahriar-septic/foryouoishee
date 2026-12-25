import { useEffect, useState } from 'react';
import { LOVE_LETTER } from '../../data/loveLetter';
import {
  TOUR_STOPS,
  type InputControlsState,
} from '../../hooks/useInputControls';

const SIGNATURE_TEXT = 'Forever yours, Rafi';

interface OverlayHUDProps {
  readonly controls: InputControlsState;
}

function IconReplay() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
      <path d="M3 3v5h5" />
    </svg>
  );
}

function IconEnvelope() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="2" y="4" width="20" height="16" rx="2" />
      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
    </svg>
  );
}

function IconPause({ paused }: { readonly paused: boolean }) {
  return paused ? (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polygon points="6 4 20 12 6 20 6 4" />
    </svg>
  ) : (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="6" y="4" width="4" height="16" rx="1" />
      <rect x="14" y="4" width="4" height="16" rx="1" />
    </svg>
  );
}

function IconMotion({ reduced }: { readonly reduced: boolean }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="4" />
      {!reduced && (
        <>
          <path d="M12 2v3" />
          <path d="M12 19v3" />
          <path d="m4.9 4.9 2.1 2.1" />
          <path d="m17 17 2.1 2.1" />
          <path d="M2 12h3" />
          <path d="M19 12h3" />
        </>
      )}
      {reduced && <line x1="4" y1="20" x2="20" y2="4" />}
    </svg>
  );
}

function IconHelp() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3" />
      <path d="M12 17h.01" />
    </svg>
  );
}

function IconEye({ hidden }: { readonly hidden: boolean }) {
  return hidden ? (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  ) : (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9.9 4.2A9.1 9.1 0 0 1 12 4c7 0 10 8 10 8a18.5 18.5 0 0 1-2.2 3.2" />
      <path d="M6.6 6.6A18.3 18.3 0 0 0 2 12s3 8 10 8a9.8 9.8 0 0 0 5.4-1.6" />
      <line x1="2" y1="2" x2="22" y2="22" />
    </svg>
  );
}

function IconClose() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </svg>
  );
}

export function OverlayHUD({ controls }: OverlayHUDProps) {
  const [typedLen, setTypedLen] = useState(0);

  useEffect(() => {
    if (!controls.signatureStarted) {
      setTypedLen(0);
      return;
    }
    if (controls.reducedMotion) {
      setTypedLen(SIGNATURE_TEXT.length);
      return;
    }

    let current = 0;
    const stepMs = 95;
    const timer = window.setInterval(() => {
      current += 1;
      setTypedLen(current);
      if (current >= SIGNATURE_TEXT.length) {
        window.clearInterval(timer);
      }
    }, stepMs);

    return () => window.clearInterval(timer);
  }, [controls.signatureStarted, controls.reducedMotion, controls.replayNonce]);

  const typedDone = typedLen >= SIGNATURE_TEXT.length;

  return (
    <div className="safe-area-inset pointer-events-none fixed inset-0 z-20 flex flex-col justify-end">
      {/* Screen-reader live region */}
      <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {controls.announcement}
      </div>

      {/* Bottom area: Scroll tour (mobile/tablet inline above signature; desktop left edge),
          signature centered, and minimal corner control bar */}
      <div className="relative flex w-full flex-col items-center px-4 pb-4 sm:pb-6">
        {!controls.uiHidden && (
          <aside
            aria-label="Interactive bouquet scroll tour"
            className="hud-glass pointer-events-auto mb-2.5 flex flex-col items-center gap-1.5 rounded-2xl px-3 py-2 lg:fixed lg:top-1/2 lg:left-5 lg:mb-0 lg:-translate-y-1/2 lg:items-start lg:gap-2 lg:px-3.5 lg:py-3"
          >
            <div className="flex items-center gap-1.5 lg:flex-col lg:items-start lg:gap-1.5">
              {TOUR_STOPS.map((stop, idx) => {
                const active = controls.activeStopIndex === idx;
                return (
                  <button
                    key={stop.id}
                    type="button"
                    onClick={() => controls.jumpToStop(idx)}
                    aria-current={active ? 'step' : undefined}
                    className={`hud-focus flex items-center gap-2 rounded-full px-2 py-1 text-[11px] transition lg:w-full lg:px-2.5 lg:py-1.5 ${
                      active
                        ? 'bg-pink-500/32 font-medium text-white ring-1 ring-pink-200/50'
                        : 'text-pink-100/65 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`h-2 w-2 shrink-0 rounded-full transition ${
                        active ? 'bg-pink-200 shadow-[0_0_8px_#ffd6ee]' : 'bg-pink-200/35'
                      }`}
                    />
                    <span className="hidden whitespace-nowrap sm:inline">{stop.label}</span>
                  </button>
                );
              })}
            </div>
            <label className="flex w-full items-center gap-2 px-1">
              <span className="sr-only">Scroll bouquet tour progress</span>
              <input
                type="range"
                min={0}
                max={1000}
                value={Math.round(controls.scrollProgress * 1000)}
                onChange={(e) => controls.scrubTour(Number(e.target.value) / 1000)}
                className="h-1 w-40 cursor-pointer appearance-none rounded-full bg-pink-100/20 accent-pink-300 lg:w-32"
              />
            </label>
            <p className="hidden max-w-[148px] px-1 text-[10px] leading-snug text-pink-100/70 lg:block">
              {TOUR_STOPS[controls.activeStopIndex]?.caption}
            </p>
          </aside>
        )}

        {/* Closing Signature: "Forever yours, Rafi" */}
        <div
          className={`mb-2 text-center transition-opacity duration-700 sm:mb-1 ${
            controls.signatureStarted ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <p
            className="font-display-serif text-[22px] tracking-[0.06em] text-pink-50 sm:text-[26px] md:text-[30px]"
            style={{
              textShadow:
                '0 0 18px rgba(232, 74, 154, 0.55), 0 0 38px rgba(192, 108, 245, 0.28)',
            }}
          >
            <span className="italic">{SIGNATURE_TEXT.slice(0, typedLen)}</span>
            {controls.signatureStarted && !typedDone && (
              <span
                aria-hidden="true"
                className="cursor-blink font-mono-refined ml-0.5 inline-block h-[1.05em] w-[1.5px] translate-y-[2px] bg-pink-200"
              />
            )}
          </p>
          <p className="font-mono-refined mt-1 text-[10px] tracking-[0.18em] text-pink-100/70 uppercase">
            A SECRET LOVE LETTER HIDDEN IN THE PAPER · ZOOM TO REVEAL · DRAG 360°
          </p>
        </div>

        {/* Minimal corner control bar (44x44 min touch targets for iPad/iPhone) */}
        {!controls.uiHidden ? (
          <nav
            aria-label="Bouquet controls"
            className="hud-glass pointer-events-auto flex items-center gap-1 rounded-2xl p-1.5 lg:absolute lg:right-5 lg:bottom-5"
          >
            <button
              type="button"
              onClick={controls.replayBloom}
              title="Replay bloom (R)"
              aria-label="Replay bloom choreography"
              className="hud-focus flex h-11 w-11 items-center justify-center rounded-xl text-pink-100/85 transition hover:bg-white/10 hover:text-white active:scale-95"
            >
              <IconReplay />
            </button>
            <button
              type="button"
              onClick={controls.toggleLetter}
              title="Read Full Letter"
              aria-label="Read the hidden love letter"
              aria-expanded={controls.letterOpen}
              className={`hud-focus flex h-11 w-11 items-center justify-center rounded-xl transition active:scale-95 ${
                controls.letterOpen
                  ? 'bg-pink-400/28 text-white'
                  : 'text-pink-100/85 hover:bg-white/10 hover:text-white'
              }`}
            >
              <IconEnvelope />
            </button>
            <button
              type="button"
              onClick={controls.togglePause}
              title="Pause or resume motion (Space)"
              aria-label={controls.paused ? 'Resume ambient motion' : 'Pause ambient motion'}
              aria-pressed={controls.paused}
              className={`hud-focus flex h-11 w-11 items-center justify-center rounded-xl transition active:scale-95 ${
                controls.paused
                  ? 'bg-fuchsia-400/25 text-white'
                  : 'text-pink-100/85 hover:bg-white/10 hover:text-white'
              }`}
            >
              <IconPause paused={controls.paused} />
            </button>
            <button
              type="button"
              onClick={controls.toggleReducedMotion}
              title="Toggle reduced motion"
              aria-label={
                controls.reducedMotion ? 'Disable reduced motion' : 'Enable reduced motion'
              }
              aria-pressed={controls.reducedMotion}
              className={`hud-focus flex h-11 w-11 items-center justify-center rounded-xl transition active:scale-95 ${
                controls.reducedMotion
                  ? 'bg-purple-400/25 text-white'
                  : 'text-pink-100/85 hover:bg-white/10 hover:text-white'
              }`}
            >
              <IconMotion reduced={controls.reducedMotion} />
            </button>
            <button
              type="button"
              onClick={controls.toggleHelp}
              title="Keyboard shortcuts (?)"
              aria-label="Open keyboard shortcuts help"
              aria-expanded={controls.helpOpen}
              className={`hud-focus flex h-11 w-11 items-center justify-center rounded-xl transition active:scale-95 ${
                controls.helpOpen
                  ? 'bg-pink-400/25 text-white'
                  : 'text-pink-100/85 hover:bg-white/10 hover:text-white'
              }`}
            >
              <IconHelp />
            </button>
            <button
              type="button"
              onClick={controls.toggleUiHidden}
              title="Hide controls (H)"
              aria-label="Hide interface controls"
              className="hud-focus flex h-11 w-11 items-center justify-center rounded-xl text-pink-100/85 transition hover:bg-white/10 hover:text-white active:scale-95"
            >
              <IconEye hidden={false} />
            </button>
          </nav>
        ) : (
          <button
            type="button"
            onClick={controls.toggleUiHidden}
            aria-label="Show controls"
            title="Show controls (H)"
            className="hud-glass hud-focus pointer-events-auto fixed right-4 bottom-4 flex h-11 w-11 items-center justify-center rounded-full text-pink-100/75 transition hover:text-white"
          >
            <IconEye hidden={true} />
          </button>
        )}
      </div>

      {/* Serene iPad-friendly Glassmorphic "Read Full Letter" Modal */}
      {controls.letterOpen && !controls.uiHidden && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Hidden love letter for Oishee"
          className="safe-area-inset pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-[#180728]/68 p-4 backdrop-blur-md sm:p-6"
          onClick={() => controls.setLetterOpen(false)}
        >
          <article
            className="relative flex max-h-[88dvh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-[#e7d6f5]/30 bg-[#f6effb]/94 text-[#3d284d] shadow-[0_24px_80px_rgba(14,4,28,0.68)]"
            onClick={(e) => e.stopPropagation()}
          >
            <header className="flex items-center justify-between border-b border-[#3d284d]/12 px-6 py-4 sm:px-9 sm:py-5">
              <div>
                <p className="font-mono-refined text-[10px] tracking-[0.22em] text-[#6d4e85] uppercase">
                  Hidden Inside The Bouquet Paper
                </p>
                <h2 className="font-display-serif mt-0.5 text-xl font-semibold text-[#3d284d] sm:text-2xl">
                  A Letter For Oishee
                </h2>
              </div>
              <button
                type="button"
                onClick={() => controls.setLetterOpen(false)}
                aria-label="Close love letter"
                className="hud-focus flex h-11 w-11 items-center justify-center rounded-full text-[#3d284d]/75 transition hover:bg-[#3d284d]/10 hover:text-[#3d284d]"
              >
                <IconClose />
              </button>
            </header>

            <div
              className="drawer-scroll font-display-serif flex-1 space-y-5 overflow-y-auto px-6 py-6 text-[17px] leading-[1.78] sm:px-10 sm:py-8 sm:text-[19px]"
              style={{ hyphens: 'none', WebkitHyphens: 'none', overflowWrap: 'break-word' }}
            >
              <p className="text-[22px] italic font-semibold text-[#3d284d] sm:text-[25px]">
                {LOVE_LETTER.salutation}
              </p>

              {LOVE_LETTER.paragraphs.map((paragraph, idx) => (
                <p key={idx} className="select-text text-[#3d284d]/92">
                  {paragraph}
                </p>
              ))}

              <div className="pt-4 italic text-[#3d284d]">
                <p className="text-[19px] sm:text-[21px]">{LOVE_LETTER.closing}</p>
                <p className="mt-1 text-[24px] font-semibold sm:text-[27px]">
                  {LOVE_LETTER.signature}
                </p>
              </div>
            </div>
          </article>
        </div>
      )}

      {/* Keyboard & Interaction Help Modal */}
      {controls.helpOpen && !controls.uiHidden && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Keyboard shortcuts and gestures"
          className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-black/72 p-4 backdrop-blur-sm"
          onClick={() => controls.setHelpOpen(false)}
        >
          <div
            className="hud-glass w-full max-w-md rounded-3xl p-6 text-pink-50"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display-serif text-2xl text-white">Controls & Gestures</h2>
              <button
                type="button"
                onClick={() => controls.setHelpOpen(false)}
                aria-label="Close help modal"
                className="hud-focus flex h-10 w-10 items-center justify-center rounded-xl text-pink-100/80 transition hover:bg-white/10 hover:text-white"
              >
                <IconClose />
              </button>
            </div>
            <dl className="space-y-2.5 text-sm">
              {[
                ['Scroll / Scrubber', 'Tour each part of the bouquet (Lilies → Paper → Full)'],
                ['1–6 / [ ]', 'Jump to tour stops (Lilies, Crown, Paper, Bow, World, Full)'],
                ['Drag / Touch', 'Orbit 360° around the bouquet & read the wrapped letter'],
                ['Pinch / + / -', 'Zoom closely onto the wrapping paper to reveal the ink'],
                ['L', 'Open / close the Read Full Letter overlay'],
                ['Space', 'Pause / resume ambient motion'],
                ['R', 'Replay bloom choreography'],
                ['H', 'Hide / show UI controls'],
                ['Esc', 'Close overlay or reset camera to Full View'],
              ].map(([keyLabel, desc]) => (
                <div key={keyLabel} className="flex items-center justify-between gap-4 border-b border-pink-100/10 pb-2 last:border-b-0">
                  <dt className="font-mono-refined rounded-lg bg-white/8 px-2.5 py-1 text-xs text-pink-100">
                    {keyLabel}
                  </dt>
                  <dd className="text-right text-pink-100/80">{desc}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      )}
    </div>
  );
}
