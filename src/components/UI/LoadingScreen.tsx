'use client';

import React, { useEffect, useRef, useState } from 'react';
import { livePlayer, usePortfolioStore } from '@/store/usePortfolioStore';
import { introState } from '@/components/IntroAnimation/TransitionManager';

/**
 * Transparent monospace status overlay sitting directly over the live GPU ASCII 3D scene.
 * Pure #000000 only until WebGL paints its very first frame, then 100% transparent so the
 * real 3D samurai, trees, road, and hills shine directly through the ASCII post-processing shader.
 */
export function LoadingScreen() {
  const phase = usePortfolioStore((s) => s.phase);
  const loadingStage = usePortfolioStore((s) => s.loadingStage);
  const loadError = usePortfolioStore((s) => s.loadError);
  const retryLoading = usePortfolioStore((s) => s.retryLoading);

  const [hasFirstFrame, setHasFirstFrame] = useState(false);
  const [fadingOut, setFadingOut] = useState(false);
  const [mounted, setMounted] = useState(true);
  const desktopTextRef = useRef<HTMLSpanElement>(null);
  const mobileTextRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (phase === 'revealing') {
      setFadingOut(true);
      const t = setTimeout(() => setMounted(false), 380);
      return () => clearTimeout(t);
    }
    if (phase === 'world') {
      setMounted(false);
      return;
    }
    setMounted(true);
    setFadingOut(false);
  }, [phase]);

  // Update the bottom-left monospace progress bar straight via DOM ref in sync with introState.displayPct
  useEffect(() => {
    if (!mounted || loadingStage === 'ERROR') return;
    let raf = 0;
    const tick = () => {
      if (livePlayer.sceneReadyFlags.firstFrameRendered && !hasFirstFrame) {
        setHasFirstFrame(true);
      }
      const pct = Math.max(0, Math.min(100, introState.displayPct));
      const filled = Math.round((pct / 100) * 24);
      const bar = `${'#'.repeat(filled)}${'.'.repeat(24 - filled)}`;
      if (desktopTextRef.current) {
        desktopTextRef.current.textContent = `LOADING ANISH'S TIMELINE [${bar}] ${String(pct).padStart(2, ' ')}%`;
      }
      const mFilled = Math.round((pct / 100) * 12);
      const mBar = `${'#'.repeat(mFilled)}${'.'.repeat(12 - mFilled)}`;
      if (mobileTextRef.current) {
        mobileTextRef.current.textContent = `LOADING [${mBar}] ${pct}%`;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [mounted, loadingStage, hasFirstFrame]);

  if (!mounted) return null;

  return (
    <div
      className="fixed inset-0 z-50 select-none transition-colors duration-150"
      style={{
        backgroundColor: hasFirstFrame && loadingStage !== 'ERROR' ? 'transparent' : '#000000',
        pointerEvents: loadingStage === 'ERROR' ? 'auto' : 'none',
      }}
      aria-live="polite"
    >
      {loadingStage === 'ERROR' ? (
        <div className="fixed inset-0 flex flex-col items-center justify-center bg-black text-white px-6 text-center font-mono">
          <div className="text-red-400 text-xs uppercase tracking-widest mb-2">Initialization Error</div>
          <p className="text-sm text-neutral-300 max-w-md mb-6">
            {loadError ?? 'Could not initialize the 3D scene.'}
          </p>
          <button
            onClick={retryLoading}
            className="px-5 py-2 border border-white text-xs uppercase tracking-widest bg-white text-black hover:bg-neutral-200 cursor-pointer"
          >
            Retry Loading
          </button>
        </div>
      ) : (
        <div
          className="fixed bottom-2.5 left-2.5 z-10 bg-black px-2 py-1 font-mono text-[10px] sm:text-[11px] font-semibold tracking-[0.02em] text-white whitespace-nowrap max-w-[calc(100vw-20px)] overflow-hidden transition-opacity duration-300 ease-out"
          style={{ opacity: fadingOut ? 0 : 1 }}
        >
          <span ref={desktopTextRef} className="hidden sm:inline">
            LOADING ANISH&apos;S TIMELINE [........................]  0%
          </span>
          <span ref={mobileTextRef} className="sm:hidden">
            LOADING [............] 0%
          </span>
        </div>
      )}
    </div>
  );
}
