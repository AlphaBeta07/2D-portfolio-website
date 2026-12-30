'use client';

import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { CHAPTERS } from '@/data/portfolioData';
import { livePlayer, usePortfolioStore } from '@/store/usePortfolioStore';
import { audioEngine } from '@/lib/audioEngine';

function yawToCompassDeg(yaw: number): { deg: number; card: string } {
  let deg = Math.round(((-yaw * 180) / Math.PI) % 360);
  if (deg < 0) deg += 360;
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const card = dirs[Math.round(deg / 45) % 8];
  return { deg, card };
}

export function CameraViewfinder() {
  const cameraOpen = usePortfolioStore((s) => s.cameraOpen);
  const setCameraOpen = usePortfolioStore((s) => s.setCameraOpen);
  const focalLength = usePortfolioStore((s) => s.focalLength);
  const setFocalLength = usePortfolioStore((s) => s.setFocalLength);
  const photoCount = usePortfolioStore((s) => s.photoCount);
  const focusChapterId = usePortfolioStore((s) => s.focusChapterId);
  const focusDistance = usePortfolioStore((s) => s.focusDistance);
  const shutterFlash = usePortfolioStore((s) => s.shutterFlash);
  const printingPolaroid = usePortfolioStore((s) => s.printingPolaroid);
  const dismissPrintingPolaroid = usePortfolioStore((s) => s.dismissPrintingPolaroid);
  const openScrapbook = usePortfolioStore((s) => s.openScrapbook);
  const isTouchDevice = usePortfolioStore((s) => s.isTouchDevice);

  const [compass, setCompass] = useState({ deg: 0, card: 'N' });
  const [isLevel, setIsLevel] = useState(true);

  useEffect(() => {
    if (!cameraOpen) return;
    const id = setInterval(() => {
      setCompass(yawToCompassDeg(livePlayer.camYaw));
      setIsLevel(Math.abs(livePlayer.camPitch) < 0.08);
    }, 90);
    return () => clearInterval(id);
  }, [cameraOpen]);

  const lockedChapter = focusChapterId ? CHAPTERS.find((c) => c.id === focusChapterId) : null;
  const lockedDist = lockedChapter
    ? Math.round(Math.hypot(livePlayer.x - lockedChapter.position[0], livePlayer.z - lockedChapter.position[1]))
    : null;

  return (
    <>
      {shutterFlash && (
        <div className="fixed inset-0 z-[70] bg-white pointer-events-none animate-shutter-flash" />
      )}

      {/* Sony A7C II EVF Overlay — ZERO background fill inside the 3:2 cutout! */}
      {cameraOpen && (
        <div className="fixed inset-0 z-[60] pointer-events-none flex items-center justify-center pb-12">
          <div
            className="relative font-display text-[#f4f4f4] pointer-events-none"
            style={{
              width: 'min(90vw, 114vh)',
              aspectRatio: '3 / 2',
              boxShadow: '0 0 0 100vmax #050505, inset 0 0 72px rgba(0,0,0,0.42)',
            }}
          >
            {/* White outer corner L-brackets */}
            <span className="absolute top-2 left-2 w-6 h-6 border-t-2 border-l-2 border-white/85" />
            <span className="absolute top-2 right-2 w-6 h-6 border-t-2 border-r-2 border-white/85" />
            <span className="absolute bottom-2 left-2 w-6 h-6 border-b-2 border-l-2 border-white/85" />
            <span className="absolute bottom-2 right-2 w-6 h-6 border-b-2 border-r-2 border-white/85" />

            {/* Rule of thirds grid */}
            <div className="absolute inset-0 opacity-22">
              <div className="absolute top-0 bottom-0 left-1/3 w-px bg-white" />
              <div className="absolute top-0 bottom-0 left-2/3 w-px bg-white" />
              <div className="absolute left-0 right-0 top-1/3 h-px bg-white" />
              <div className="absolute left-0 right-0 top-2/3 h-px bg-white" />
            </div>

            {/* Top EVF Status Strip */}
            <div className="absolute top-4 left-6 right-6 flex items-center justify-between text-[11px] sm:text-xs tracking-wider font-semibold drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
              <div className="flex items-center gap-2.5 sm:gap-3.5">
                <span className="border border-white/90 px-1.5 py-0.5 leading-none bg-black/25">P</span>
                <span>AF-C</span>
                <span className="hidden sm:inline border border-white/80 px-1.5 leading-none text-[10px]">&nbsp;</span>
                <span>3:2</span>
                <span className="hidden sm:inline">RAW+J</span>
                <span className="hidden sm:inline">AWB</span>
                <span className="hidden md:inline">DRO</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-[11px]">▣1</span>
                <span className="font-bold">{photoCount}</span>
                <span className="inline-flex items-center w-6 h-3 border border-white/90 p-0.5 bg-black/25">
                  <span className="block w-3/4 h-full bg-white" />
                </span>
              </div>
            </div>

            {/* Compass Tape */}
            <div className="absolute top-9 sm:top-10 left-1/2 -translate-x-1/2 flex flex-col items-center drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
              <div className="text-[10px] tracking-[0.2em] text-white/80 px-4 border-b border-white/25">
                E · · SE · · S · · SW · · W · · NW · · N · · NE
              </div>
              <div className="text-[11px] font-bold tracking-widest mt-0.5">
                {compass.card} {compass.deg}°
              </div>
            </div>

            {/* Left Rail */}
            <div className="absolute left-4 sm:left-6 top-1/2 -translate-y-1/2 flex flex-col gap-3 text-[10px] sm:text-[11px] leading-tight drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
              <div>
                <div className="text-white/75">ISO</div>
                <div className="font-bold">AUTO</div>
              </div>
              <div>
                <div className="text-white/75">((·))</div>
                <div className="font-bold">ON</div>
              </div>
              <div>
                <div className="text-white/75">PP</div>
                <div className="font-bold">OFF</div>
              </div>
              <div className="border-t border-white/40 pt-2 font-bold text-[#7dff8a]">
                {focusDistance.toFixed(1)}m
              </div>
            </div>

            {/* Right Rail: Minimalist thin vertical zoom slider */}
            <div className="absolute right-4 sm:right-6 top-1/2 -translate-y-1/2 flex flex-col items-center gap-2 text-[10px] pointer-events-auto drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
              <span>24</span>
              <input
                type="range"
                min={24}
                max={105}
                value={focalLength}
                onChange={(e) => setFocalLength(Number(e.target.value))}
                aria-label="Camera focal length zoom"
                className="evf-slider"
              />
              <span>105</span>
            </div>

            {/* Center Horizon Level */}
            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center gap-14 sm:gap-20">
              <span className={`w-6 h-0.5 shadow ${isLevel ? 'bg-[#7dff8a]' : 'bg-white/80'}`} />
              <span className={`w-6 h-0.5 shadow ${isLevel ? 'bg-[#7dff8a]' : 'bg-white/80'}`} />
            </div>

            {/* Autofocus Lock Brackets */}
            <div
              className="absolute left-1/2 top-1/2 transition-transform duration-150"
              style={{
                width: '13%',
                aspectRatio: '1 / 1',
                transform: `translate(-50%, -50%) scale(${lockedChapter ? 0.88 : 1})`,
              }}
            >
              <span className={`absolute top-0 left-0 w-3.5 h-3.5 border-t-2 border-l-2 ${lockedChapter ? 'border-[#7dff8a]' : 'border-white/85'}`} />
              <span className={`absolute top-0 right-0 w-3.5 h-3.5 border-t-2 border-r-2 ${lockedChapter ? 'border-[#7dff8a]' : 'border-white/85'}`} />
              <span className={`absolute bottom-0 left-0 w-3.5 h-3.5 border-b-2 border-l-2 ${lockedChapter ? 'border-[#7dff8a]' : 'border-white/85'}`} />
              <span className={`absolute bottom-0 right-0 w-3.5 h-3.5 border-b-2 border-r-2 ${lockedChapter ? 'border-[#7dff8a]' : 'border-white/85'}`} />
              {lockedChapter && (
                <div className="absolute top-full left-1/2 -translate-x-1/2 mt-2 whitespace-nowrap text-[10px] sm:text-[11px] font-bold tracking-wider px-2 py-0.5 bg-black/80 border border-[#7dff8a] text-[#7dff8a]">
                  CH {lockedChapter.num} · {lockedChapter.title.toUpperCase()} ({lockedDist}m)
                </div>
              )}
            </div>

            {/* Bottom Exposure Strip */}
            <div className="absolute bottom-4 left-8 right-8 flex items-center justify-center gap-4 sm:gap-7 text-[11px] sm:text-sm font-semibold tracking-wide drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
              <span>1/250</span>
              <span>F4.0</span>
              <span className="hidden sm:inline text-[10px] tracking-widest text-white/90">
                -3..2..1..0..1..2..3+
              </span>
              <span>ISO 400</span>
              <span>{focalLength}mm</span>
            </div>
          </div>

          {/* Fixed Bottom Hint Bar & Shutter / Close — ALWAYS visible! */}
          <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[65] flex items-center gap-3 sm:gap-4 pointer-events-auto text-white text-[11px] sm:text-[13px] font-display tracking-wide px-4 whitespace-nowrap">
            {isTouchDevice ? (
              <span>thumb stick walk · drag look · tap Snap</span>
            ) : (
              <span>
                <b>W A S D</b> walk · <b>drag / ← ↑ ↓ →</b> look · <b>scroll</b> zoom · <b>SPACE</b> shoot · <b>Esc</b> lower camera
              </span>
            )}
            <button
              onClick={() => window.dispatchEvent(new Event('anish-evf-shoot'))}
              className="px-3.5 py-1 bg-white text-black font-bold text-xs uppercase cursor-pointer hover:bg-neutral-200 border border-white"
            >
              Snap
            </button>
            <button
              onClick={() => setCameraOpen(false)}
              aria-label="Lower camera"
              className="w-8 h-8 rounded-full border border-white flex items-center justify-center hover:bg-white hover:text-black transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Polaroid Print Emergence Card */}
      {printingPolaroid && (
        <div className="fixed inset-0 z-[75] flex items-center justify-center bg-black/55 backdrop-blur-sm p-4">
          <div className="relative flex flex-col items-center">
            <div className="w-72 h-5 bg-[#18181b] rounded-full border border-white/30 shadow-xl z-10 flex items-center justify-center">
              <span className="w-24 h-1 rounded-full bg-black" />
            </div>
            <div className="animate-polaroid-print -mt-2 bg-white p-3.5 pb-5 shadow-2xl border border-neutral-300 w-64 sm:w-72">
              <img
                src={printingPolaroid.dataUrl}
                alt={printingPolaroid.caption}
                decoding="async"
                className="w-full aspect-[3/2] object-cover border border-neutral-200"
              />
              <div className="mt-3 text-center">
                <div className="font-hand text-2xl font-bold text-[#111] leading-none">
                  {printingPolaroid.caption}
                </div>
                <div className="font-display text-[10px] tracking-widest text-neutral-500 mt-1 uppercase">
                  {printingPolaroid.date} · Chapter Unlocked
                </div>
              </div>
            </div>
            <div className="mt-5 flex items-center gap-3">
              <button
                onClick={() => {
                  const ch = CHAPTERS.find((c) => c.id === printingPolaroid.chapterId);
                  audioEngine.playBookOpen();
                  openScrapbook(ch ? ch.spreadIndex : 0);
                }}
                className="font-display text-xs uppercase tracking-wider px-5 py-2.5 bg-white text-black font-bold border border-white cursor-pointer hover:bg-neutral-200"
              >
                View in Scrapbook →
              </button>
              <button
                onClick={dismissPrintingPolaroid}
                className="font-display text-xs uppercase tracking-wider px-4 py-2.5 bg-black/80 text-white border border-white/70 cursor-pointer hover:bg-white/15"
              >
                Keep Exploring
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
