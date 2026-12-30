'use client';

import React, { useEffect, useRef } from 'react';
import { usePortfolioStore } from '@/store/usePortfolioStore';
import { audioEngine } from '@/lib/audioEngine';

const ASCII_CHARS = ' .,:;i1tfLCG08#@';

export function LoadingScreen() {
  const phase = usePortfolioStore((s) => s.phase);
  const progress = usePortfolioStore((s) => s.loadProgress);
  const loadLabel = usePortfolioStore((s) => s.loadLabel);
  const assetsReady = usePortfolioStore((s) => s.assetsReady);
  const enterWorld = usePortfolioStore((s) => s.enterWorld);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (phase !== 'loading') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;

    // Pre-render a crisp procedural landscape + samurai silhouette onto an offscreen canvas for real ASCII luminance sampling
    const sample = document.createElement('canvas');
    sample.width = 160;
    sample.height = 70;
    const sctx = sample.getContext('2d')!;
    sctx.fillStyle = '#000';
    sctx.fillRect(0, 0, 160, 70);

    // Distant mountain range silhouette
    sctx.fillStyle = '#3d3d3d';
    sctx.beginPath();
    sctx.moveTo(0, 42);
    sctx.lineTo(24, 24);
    sctx.lineTo(48, 34);
    sctx.lineTo(78, 17);
    sctx.lineTo(106, 30);
    sctx.lineTo(136, 20);
    sctx.lineTo(160, 38);
    sctx.lineTo(160, 70);
    sctx.lineTo(0, 70);
    sctx.closePath();
    sctx.fill();

    // Rolling valley grass ground
    const g = sctx.createLinearGradient(0, 34, 0, 70);
    g.addColorStop(0, '#5a5a5a');
    g.addColorStop(1, '#c8c8c8');
    sctx.fillStyle = g;
    sctx.fillRect(0, 38, 160, 32);

    // Winding path perspective wedge
    sctx.fillStyle = '#e8e8e8';
    sctx.beginPath();
    sctx.moveTo(76, 38);
    sctx.lineTo(84, 38);
    sctx.lineTo(118, 70);
    sctx.lineTo(44, 70);
    sctx.closePath();
    sctx.fill();

    // Left pine trees & right birch grove silhouettes
    sctx.fillStyle = '#202020';
    [22, 34, 46].forEach((tx, i) => {
      const h = 16 + i * 3;
      sctx.beginPath();
      sctx.moveTo(tx, 46 - h);
      sctx.lineTo(tx - 8, 46);
      sctx.lineTo(tx + 8, 46);
      sctx.closePath();
      sctx.fill();
    });
    // Right canopy puffs
    sctx.fillStyle = '#999999';
    [[118, 30, 9], [132, 26, 11], [146, 32, 9]].forEach(([cx, cy, r]) => {
      sctx.beginPath();
      sctx.arc(cx, cy, r, 0, Math.PI * 2);
      sctx.fill();
    });
    // Center samurai silhouette
    sctx.fillStyle = '#101010';
    sctx.fillRect(76, 46, 8, 14);
    sctx.beginPath();
    sctx.arc(80, 42, 4.5, 0, Math.PI * 2);
    sctx.fill();

    const imgData = sctx.getImageData(0, 0, 160, 70).data;

    const render = (now: number) => {
      const w = (canvas.width = window.innerWidth);
      const h = (canvas.height = window.innerHeight);
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, w, h);

      const cellW = Math.max(7, Math.floor(w / 140));
      const cellH = Math.max(10, Math.floor(h / 56));
      const cols = Math.ceil(w / cellW);
      const rows = Math.ceil(h / cellH);
      const currentProgress = usePortfolioStore.getState().loadProgress / 100;

      ctx.font = `${cellH - 1}px ui-monospace, SFMono-Regular, Menlo, monospace`;
      ctx.textBaseline = 'top';

      for (let r = 0; r < rows; r++) {
        const fromBottom = 1 - r / Math.max(1, rows - 1);
        if (fromBottom > currentProgress + 0.14) continue;

        const sy = Math.min(69, Math.floor((r / rows) * 70));
        for (let c = 0; c < cols; c++) {
          const sx = Math.min(159, Math.floor((c / cols) * 160));
          const idx = (sy * 160 + sx) * 4;
          const lum = imgData[idx] / 255;

          const shimmer = Math.sin(now * 0.002 + c * 0.25 + r * 0.4) * 0.05;
          const visible = fromBottom <= currentProgress || (Math.sin(c * 12.9 + r * 78.2) * 0.5 + 0.5) < (currentProgress + 0.14 - fromBottom) * 5;
          if (!visible) continue;

          const ci = Math.min(
            ASCII_CHARS.length - 1,
            Math.max(0, Math.floor((lum + shimmer) * (ASCII_CHARS.length - 1)))
          );
          const ch = ASCII_CHARS[ci];
          if (ch === ' ') continue;

          const bright = Math.round(90 + lum * 165);
          ctx.fillStyle = `rgb(${bright},${bright},${bright})`;
          ctx.fillText(ch, c * cellW, r * cellH);
        }
      }

      raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [phase]);

  if (phase !== 'loading') return null;

  const totalBars = 24;
  const filled = Math.round((progress / 100) * totalBars);
  const bar = `${'#'.repeat(filled)}${'.'.repeat(totalBars - filled)}`;

  const handleEnter = () => {
    audioEngine.unlockAndStartAmbience();
    enterWorld();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black flex flex-col justify-end select-none">
      <canvas ref={canvasRef} className="fixed inset-0 w-full h-full pointer-events-none" />

      <div className="relative z-10 p-4 sm:p-7 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 bg-gradient-to-t from-black/95 via-black/60 to-transparent">
        <div className="font-mono text-[10px] sm:text-sm text-white tracking-wide sm:tracking-wider bg-black/92 border border-white/25 px-3 py-2 sm:px-3.5 sm:py-2.5 shadow-lg max-w-full overflow-hidden">
          <div className="text-neutral-300 text-[9px] sm:text-[10px] mb-1 uppercase tracking-widest">{loadLabel}</div>
          <div className="font-semibold hidden sm:block whitespace-pre">
            {`LOADING ANISH'S TIMELINE [${bar}] ${String(progress).padStart(2, ' ')}%`}
          </div>
          <div className="font-semibold sm:hidden flex items-center gap-2">
            <span>LOADING</span>
            <span className="flex-1 h-2 bg-neutral-800 border border-white/40 overflow-hidden">
              <span className="block h-full bg-white transition-all" style={{ width: `${progress}%` }} />
            </span>
            <span>{progress}%</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {assetsReady ? (
            <button
              onClick={handleEnter}
              className="font-display uppercase tracking-widest text-xs sm:text-sm font-bold px-6 py-2.5 bg-white text-black border-2 border-white hover:bg-neutral-200 transition-colors cursor-pointer shadow-[0_0_24px_rgba(255,255,255,0.28)]"
            >
              Enter World →
            </button>
          ) : (
            <span className="font-mono text-[11px] text-neutral-400 uppercase animate-pulse">
              Preparing scene…
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
