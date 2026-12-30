'use client';

import React, { useEffect, useRef, useState } from 'react';
import { usePortfolioStore } from '@/store/usePortfolioStore';

// Exact character ramps inspired by pranaybisht.com steps/15/media_0.png:
// - Dense valley shading ramp (.,:;i1tfLCG0)
// - Sparse floating assembly glyphs on leading edge (+ % ] / & < > # \ | = { *)
const DENSE_RAMP = ' .,:;i1tfLCG0';
const SCATTER_GLYPHS = '+%]/&<>#\\|={*01-~:[]';

export function LoadingScreen() {
  const loadingStage = usePortfolioStore((s) => s.loadingStage);
  const progress = usePortfolioStore((s) => s.loadProgress);
  const loadError = usePortfolioStore((s) => s.loadError);
  const retryLoading = usePortfolioStore((s) => s.retryLoading);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [fadingOut, setFadingOut] = useState(false);
  const [mounted, setMounted] = useState(true);

  // Smooth cinematic auto-fade right as ENTERING_WORLD triggers mosaic dissolve (NO button click needed!)
  useEffect(() => {
    if (loadingStage === 'ENTERING_WORLD') {
      setFadingOut(true);
      const t = setTimeout(() => setMounted(false), 520);
      return () => clearTimeout(t);
    }
    if (loadingStage === 'WORLD_ACTIVE') {
      setMounted(false);
      return;
    }
    setMounted(true);
    setFadingOut(false);
  }, [loadingStage]);

  useEffect(() => {
    if (!mounted || loadingStage === 'ERROR') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;

    // Procedural luminance map mirroring our exact 3D spawn view:
    // pure #000 sky top ~42%, layered ridges, luminous dirt road wedge, flanking pines & birches, center samurai silhouette
    const sw = 220;
    const sh = 90;
    const sample = document.createElement('canvas');
    sample.width = sw;
    sample.height = sh;
    const sctx = sample.getContext('2d')!;
    sctx.fillStyle = '#000';
    sctx.fillRect(0, 0, sw, sh);

    // Subtle mountain ridge silhouette across upper horizon
    sctx.fillStyle = '#2d2d2d';
    sctx.beginPath();
    sctx.moveTo(0, 48);
    sctx.lineTo(36, 36);
    sctx.lineTo(68, 43);
    sctx.lineTo(108, 30);
    sctx.lineTo(148, 41);
    sctx.lineTo(186, 33);
    sctx.lineTo(sw, 45);
    sctx.lineTo(sw, sh);
    sctx.lineTo(0, sh);
    sctx.closePath();
    sctx.fill();

    // Rolling silver-grey valley meadow
    const meadow = sctx.createLinearGradient(0, 40, 0, sh);
    meadow.addColorStop(0, '#3e3e3e');
    meadow.addColorStop(0.55, '#8c8c8c');
    meadow.addColorStop(1, '#c4c4c4');
    sctx.fillStyle = meadow;
    sctx.fillRect(0, 42, sw, sh - 42);

    // Bright curving dirt road wedge leading toward center arch
    sctx.fillStyle = '#e6e6e6';
    sctx.beginPath();
    sctx.moveTo(96, 43);
    sctx.lineTo(116, 43);
    sctx.lineTo(154, sh);
    sctx.lineTo(68, sh);
    sctx.closePath();
    sctx.fill();

    // Left evergreen cottage & pine cluster
    sctx.fillStyle = '#1d1d1d';
    [[26, 52, 12], [44, 54, 15], [60, 50, 11]].forEach(([tx, ty, w]) => {
      sctx.beginPath();
      sctx.moveTo(tx, ty - w * 1.45);
      sctx.lineTo(tx - w, ty + 8);
      sctx.lineTo(tx + w, ty + 8);
      sctx.closePath();
      sctx.fill();
    });

    // Right birch canopy cluster
    sctx.fillStyle = '#b4b4b4';
    [[158, 42, 12], [176, 38, 15], [198, 45, 13]].forEach(([cx, cy, r]) => {
      sctx.beginPath();
      sctx.arc(cx, cy, r, 0, Math.PI * 2);
      sctx.fill();
    });
    // Dark birch trunks
    sctx.fillStyle = '#181818';
    [154, 168, 184, 198].forEach((tx) => {
      sctx.fillRect(tx, 46, 3, 22);
    });

    // Center dark samurai silhouette matching our exact spawn framing (~48%-84% Y)
    sctx.fillStyle = '#0e0e0e';
    sctx.fillRect(104, 52, 12, 22);
    sctx.fillRect(100, 53, 20, 9);
    sctx.beginPath();
    sctx.arc(110, 48, 6.2, 0, Math.PI * 2);
    sctx.fill();

    const imgData = sctx.getImageData(0, 0, sw, sh).data;

    const hash = (a: number, b: number) => {
      const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
      return s - Math.floor(s);
    };

    const render = (now: number) => {
      const w = (canvas.width = window.innerWidth);
      const h = (canvas.height = window.innerHeight);
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, w, h);

      const isMobile = w < 640;
      const cellH = isMobile ? 10 : Math.max(10, Math.floor(h / 66));
      const cellW = Math.max(6, Math.round(cellH * 0.58));
      const cols = Math.ceil(w / cellW);
      const rows = Math.ceil(h / cellH);

      const p = usePortfolioStore.getState().loadProgress / 100;
      const waveTop = Math.min(1.0, p * 0.92 + 0.08);
      const tStep = Math.floor(now / 95);

      ctx.font = `500 ${cellH - 1}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
      ctx.textBaseline = 'top';

      for (let r = 0; r < rows; r++) {
        // 0 = very bottom of screen, 1 = very top of screen
        const fromBottom = 1 - r / Math.max(1, rows - 1);
        const sy = Math.min(sh - 1, Math.floor((r / rows) * sh));

        // Pure black upper sky zone matching pranaybisht.com steps/15/media_0.png
        if (fromBottom > Math.min(0.68, waveTop + 0.22)) continue;

        for (let c = 0; c < cols; c++) {
          const sx = Math.min(sw - 1, Math.floor((c / cols) * sw));
          const lum = imgData[(sy * sw + sx) * 4] / 255;
          const rnd = hash(c, r);

          if (fromBottom > waveTop) {
            // Leading edge sparse floating matrix/code glyphs assembling upward
            const distAbove = (fromBottom - waveTop) / 0.22;
            const spark = hash(c + tStep * 0.3, r - tStep * 0.17);
            if (spark > 0.14 * (1 - distAbove)) continue;
            const ch = SCATTER_GLYPHS[Math.floor(hash(c + tStep, r) * SCATTER_GLYPHS.length)];
            const bright = Math.round(135 + (1 - distAbove) * 115);
            ctx.fillStyle = `rgb(${bright},${bright},${bright})`;
            ctx.fillText(ch, c * cellW, r * cellH);
          } else {
            // Dense shaded terrain ASCII art below the leading edge
            if (lum < 0.04 && rnd > 0.03) continue;
            const shimmer = (hash(c + tStep * 0.15, r) - 0.5) * 0.08;
            const ci = Math.min(
              DENSE_RAMP.length - 1,
              Math.max(1, Math.floor((lum + shimmer) * (DENSE_RAMP.length - 1)))
            );
            const ch = DENSE_RAMP[ci];
            const bright = Math.round(105 + lum * 150);
            ctx.fillStyle = `rgb(${bright},${bright},${bright})`;
            ctx.fillText(ch, c * cellW, r * cellH);
          }
        }
      }

      raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [mounted, loadingStage]);

  if (!mounted) return null;

  const totalBars = 24;
  const filled = Math.round((progress / 100) * totalBars);
  const bar = `${'#'.repeat(filled)}${'.'.repeat(totalBars - filled)}`;
  const isReady = loadingStage === 'READY' || progress >= 100;

  return (
    <div
      className="fixed inset-0 z-50 bg-black select-none transition-opacity duration-500 ease-out"
      style={{
        opacity: fadingOut ? 0 : 1,
        pointerEvents: fadingOut ? 'none' : 'auto',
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
        <>
          <canvas ref={canvasRef} className="fixed inset-0 w-full h-full pointer-events-none" />

          {/* Exact bottom-left bare monospace status line mirroring pranaybisht.com steps/15/media_0.png — ZERO button! */}
          <div
            className="fixed bottom-2.5 left-2.5 z-10 bg-black px-2 py-1 font-mono text-[10px] sm:text-[11px] font-semibold tracking-[0.02em] text-white whitespace-nowrap max-w-[calc(100vw-20px)] overflow-hidden"
          >
            <span className="hidden sm:inline">
              {isReady
                ? `READY TO EXPLORE [${bar}] 100%`
                : `LOADING ANISH'S TIMELINE [${bar}] ${String(progress).padStart(2, ' ')}%`}
            </span>
            <span className="sm:hidden">
              {isReady
                ? `READY TO EXPLORE 100%`
                : `LOADING [${'#'.repeat(Math.round((progress / 100) * 12))}${'.'.repeat(12 - Math.round((progress / 100) * 12))}] ${progress}%`}
            </span>
          </div>
        </>
      )}
    </div>
  );
}
