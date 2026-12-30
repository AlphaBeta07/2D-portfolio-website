'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { BookOpen, Camera, Music, Volume2, VolumeX, Wind, X } from 'lucide-react';
import { CHAPTERS } from '@/data/portfolioData';
import { livePlayer, usePortfolioStore } from '@/store/usePortfolioStore';
import { audioEngine } from '@/lib/audioEngine';
import { Minimap } from './Minimap';

// Mobile virtual thumbstick matching pranaybisht.com steps/146/media_0.png
function VirtualJoystick() {
  const baseRef = useRef<HTMLDivElement>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const activeRef = useRef(false);

  const handleMove = (clientX: number, clientY: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const d = Math.hypot(dx, dy);
    if (d > maxR) {
      dx = (dx / d) * maxR;
      dy = (dy / d) * maxR;
    }
    setKnob({ x: dx, y: dy });
    livePlayer.mobileJoyX = dx / maxR;
    livePlayer.mobileJoyY = dy / maxR;
  };

  const reset = () => {
    activeRef.current = false;
    setKnob({ x: 0, y: 0 });
    livePlayer.mobileJoyX = 0;
    livePlayer.mobileJoyY = 0;
  };

  return (
    <div
      ref={baseRef}
      onPointerDown={(e) => {
        activeRef.current = true;
        e.currentTarget.setPointerCapture(e.pointerId);
        handleMove(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => {
        if (!activeRef.current) return;
        handleMove(e.clientX, e.clientY);
      }}
      onPointerUp={reset}
      onPointerCancel={reset}
      className="relative w-28 h-28 rounded-full border-2 border-white/75 bg-black/25 backdrop-blur-[2px] flex items-center justify-center touch-none pointer-events-auto"
      aria-label="Touch movement joystick"
    >
      <div className="w-16 h-16 rounded-full border border-dashed border-white/50 pointer-events-none" />
      <div
        className="absolute w-11 h-11 rounded-full bg-white/95 shadow-lg pointer-events-none"
        style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
      />
    </div>
  );
}

export function WorldHUD() {
  const phase = usePortfolioStore((s) => s.phase);
  const colorMode = usePortfolioStore((s) => s.colorMode);
  const toggleColorMode = usePortfolioStore((s) => s.toggleColorMode);
  const setColorMode = usePortfolioStore((s) => s.setColorMode);
  const unlockedChapters = usePortfolioStore((s) => s.unlockedChapters);
  const activeChapterId = usePortfolioStore((s) => s.activeChapterId);
  const activeDistance = usePortfolioStore((s) => s.activeDistance);
  const cameraOpen = usePortfolioStore((s) => s.cameraOpen);
  const toggleCamera = usePortfolioStore((s) => s.toggleCamera);
  const scrapbookOpen = usePortfolioStore((s) => s.scrapbookOpen);
  const openScrapbook = usePortfolioStore((s) => s.openScrapbook);
  const selfieBoothOpen = usePortfolioStore((s) => s.selfieBoothOpen);
  const setSelfieBoothOpen = usePortfolioStore((s) => s.setSelfieBoothOpen);
  const colourPopoverOpen = usePortfolioStore((s) => s.colourPopoverOpen);
  const setColourPopoverOpen = usePortfolioStore((s) => s.setColourPopoverOpen);
  const volumePopoverOpen = usePortfolioStore((s) => s.volumePopoverOpen);
  const setVolumePopoverOpen = usePortfolioStore((s) => s.setVolumePopoverOpen);
  const volume = usePortfolioStore((s) => s.volume);
  const setVolume = usePortfolioStore((s) => s.setVolume);
  const musicVolume = usePortfolioStore((s) => s.musicVolume);
  const setMusicVolume = usePortfolioStore((s) => s.setMusicVolume);
  const muted = usePortfolioStore((s) => s.muted);
  const toggleMute = usePortfolioStore((s) => s.toggleMute);
  const triggerWindGust = usePortfolioStore((s) => s.triggerWindGust);
  const toastMessage = usePortfolioStore((s) => s.toastMessage);
  const nearbyInteract = usePortfolioStore((s) => s.nearbyInteract);
  const isTouchDevice = usePortfolioStore((s) => s.isTouchDevice);
  const controlHintVisible = usePortfolioStore((s) => s.controlHintVisible);

  const waypointRef = useRef<HTMLDivElement>(null);
  const [hudShown, setHudShown] = useState(false);

  // Fade the HUD smoothly in right after the ASCII reveal completes (matches pranaybisht.com 00:05.50!)
  useEffect(() => {
    if (phase === 'world') {
      const id = requestAnimationFrame(() => setHudShown(true));
      return () => cancelAnimationFrame(id);
    }
    setHudShown(false);
  }, [phase]);

  // Sync Web Audio volume changes
  useEffect(() => {
    audioEngine.setVolume(volume, muted);
  }, [volume, muted]);

  // Auto-dismiss initial "Too black and white?" popover after 9s once in world
  useEffect(() => {
    if (phase !== 'world' || !colourPopoverOpen) return;
    const t = setTimeout(() => setColourPopoverOpen(false), 9500);
    return () => clearTimeout(t);
  }, [phase, colourPopoverOpen, setColourPopoverOpen]);

  // Project live 3D waypoint position straight to DOM without triggering React state rerenders!
  useEffect(() => {
    let raf = 0;
    const loop = () => {
      const el = waypointRef.current;
      if (el) {
        const wp = livePlayer.waypoint;
        if (wp.visible) {
          el.style.opacity = '1';
          el.style.transform = `translate3d(${wp.x}px, ${wp.y}px, 0) translate(-50%, -50%)`;
          const numEl = el.querySelector('[data-wp-num]');
          const distEl = el.querySelector('[data-wp-dist]');
          if (numEl) numEl.textContent = wp.num;
          if (distEl) distEl.textContent = `${wp.dist} m`;
        } else {
          el.style.opacity = '0';
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  if (phase !== 'world' || cameraOpen || scrapbookOpen || selfieBoothOpen) {
    return null;
  }

  const activeCh = CHAPTERS.find((c) => c.id === activeChapterId) ?? CHAPTERS[0];
  const allDone = unlockedChapters.length === 6;

  return (
    <div
      className="fixed inset-0 z-10 pointer-events-none transition-opacity duration-500 ease-out"
      style={{ opacity: hudShown ? 1 : 0 }}
    >
      {/* Projected World Red-Diamond Waypoint Badge */}
      <div
        ref={waypointRef}
        className="fixed top-0 left-0 flex flex-col items-center pointer-events-none transition-opacity duration-200"
        style={{ opacity: 0 }}
      >
        <div className="w-7 h-7 rotate-45 bg-[#dc2626] border border-white shadow-[0_3px_10px_rgba(0,0,0,0.6)] flex items-center justify-center">
          <span data-wp-num className="-rotate-45 font-display text-[11px] font-bold text-white leading-none">
            01
          </span>
        </div>
        <span
          data-wp-dist
          className="mt-1.5 font-display text-[11px] font-bold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]"
        >
          44 m
        </span>
      </div>

      {/* DESKTOP HUD */}
      {!isTouchDevice ? (
        <>
          {/* Top-left Display Title */}
          <div className="fixed top-5 left-6">
            <h1 className="world-title text-[32px] lg:text-[36px]">Anish&apos;s Timeline</h1>
          </div>

          {/* Top-center Objective Banner */}
          <div className="fixed top-5 left-1/2 -translate-x-1/2">
            <div className="bg-black/75 border border-white/55 px-4 py-1.5 flex items-center gap-2.5 text-white font-display text-xs lg:text-[13px] tracking-wide shadow-lg whitespace-nowrap">
              <span className="inline-block w-2.5 h-2.5 rotate-45 bg-[#dc2626] shrink-0" />
              {allDone ? (
                <span>All 6 chapters unlocked · Browse scrapbook</span>
              ) : (
                <>
                  <span>
                    Walk to <b>Chapter {activeCh.num} · {activeCh.title}</b>
                  </span>
                  <span className="text-neutral-300 font-semibold ml-1">{activeDistance} m</span>
                </>
              )}
            </div>
          </div>

          {/* Top-right Circular Controls + Skip to Simple Version */}
          <div className="fixed top-5 right-6 flex items-center gap-2.5 pointer-events-auto">
            {/* Scrapbook */}
            <button
              onClick={() => {
                audioEngine.playBookOpen();
                openScrapbook();
              }}
              aria-label="Open the scrapbook"
              title="Scrapbook (B)"
              className="w-10 h-10 rounded-full bg-black/70 border border-white/80 text-white hover:bg-white hover:text-black flex items-center justify-center transition-colors cursor-pointer"
            >
              <BookOpen className="w-4 h-4" />
            </button>

            {/* Guiding Wind Gust */}
            <button
              onClick={() => {
                audioEngine.playWindGust();
                triggerWindGust();
              }}
              aria-label="Wind gust toward next chapter"
              title="Wind gust (G)"
              className="w-10 h-10 rounded-full bg-black/70 border border-white/80 text-white hover:bg-white hover:text-black flex items-center justify-center transition-colors cursor-pointer"
            >
              <Wind className="w-4 h-4" />
            </button>

            {/* Volume + Popover */}
            <div className="relative">
              <button
                onClick={() => {
                  setVolumePopoverOpen(!volumePopoverOpen);
                  setColourPopoverOpen(false);
                }}
                aria-label="Volume controls"
                title="Volume (M to mute)"
                className={`w-10 h-10 rounded-full border border-white/80 flex items-center justify-center transition-colors cursor-pointer ${
                  volumePopoverOpen ? 'bg-white text-black' : 'bg-black/70 text-white hover:bg-white hover:text-black'
                }`}
              >
                {muted || volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              {volumePopoverOpen && (
                <div className="absolute right-0 mt-2.5 w-60 rounded-xl bg-black/92 border border-white/50 p-3.5 shadow-xl text-white flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-[10px] uppercase tracking-wider text-neutral-300">Master</span>
                    <button
                      onClick={() => {
                        audioEngine.unlockAndStartAmbience();
                        toggleMute();
                      }}
                      className="font-display text-[10px] uppercase px-2.5 py-0.5 rounded-full border border-white/70 text-white hover:bg-white hover:text-black cursor-pointer"
                    >
                      {muted ? 'Unmute' : 'Mute'}
                    </button>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={muted ? 0 : volume}
                    onChange={(e) => {
                      audioEngine.unlockAndStartAmbience();
                      setVolume(Number(e.target.value));
                    }}
                    className="w-full accent-white cursor-pointer"
                    aria-label="Master audio volume slider"
                  />
                  <div className="flex items-center justify-between gap-2 pt-1 border-t border-white/15">
                    <span className="font-display text-[10px] uppercase tracking-wider text-neutral-300 flex items-center gap-1.5">
                      <Music className="w-3 h-3" />
                      Music
                    </span>
                    <span className="font-display text-[10px] text-neutral-400 tabular-nums">{muted ? 0 : musicVolume}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={muted ? 0 : musicVolume}
                    onChange={(e) => {
                      audioEngine.unlockAndStartAmbience();
                      setMusicVolume(Number(e.target.value));
                    }}
                    className="w-full accent-white cursor-pointer"
                    aria-label="Background music volume slider"
                  />
                </div>
              )}
            </div>

            {/* Colour Toggle (rainbow wheel <-> contrast half-circle) + Popover */}
            <div className="relative">
              <button
                onClick={toggleColorMode}
                aria-label="Toggle colour mode"
                title="Colour on/off (V)"
                className="w-10 h-10 rounded-full bg-black/75 border-2 border-white flex items-center justify-center transition-transform hover:scale-105 cursor-pointer"
              >
                {colorMode === 'bw' ? (
                  <span className="w-6 h-6 rounded-full rainbow-ring border border-white/60" />
                ) : (
                  <span className="w-6 h-6 rounded-full border border-white overflow-hidden flex">
                    <span className="w-1/2 h-full bg-white" />
                    <span className="w-1/2 h-full bg-black" />
                  </span>
                )}
              </button>

              {colourPopoverOpen && (
                <div className="absolute right-0 mt-3 w-64 bg-[#111111]/95 border border-white/80 p-4 shadow-2xl text-white">
                  <div className="absolute -top-2 right-3 w-3.5 h-3.5 bg-[#111111] border-t border-l border-white/80 rotate-45" />
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-display font-bold text-sm leading-tight">Too black and white?</h3>
                    <button
                      onClick={() => setColourPopoverOpen(false)}
                      aria-label="Dismiss colour tip"
                      className="text-neutral-400 hover:text-white cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="font-display text-[11px] text-neutral-300 leading-relaxed mt-1.5 mb-3">
                    Every photo you take brings colour back. Or colour the whole world now.
                  </p>
                  <button
                    onClick={() => setColorMode('full')}
                    className="w-full py-2 bg-white text-black font-display font-bold text-xs flex items-center justify-center gap-2 hover:bg-neutral-200 transition-colors cursor-pointer"
                  >
                    <span className="w-4 h-4 rounded-full rainbow-ring border border-black/20" />
                    Turn on the colour
                  </button>
                </div>
              )}
            </div>

            {/* Simple UI — internal route preserving continuous background music across navigation */}
            <Link
              href="/simple"
              className="ml-1 px-3.5 py-2 bg-black/75 border border-white/85 text-white font-display text-[11px] font-semibold uppercase tracking-wider hover:bg-white hover:text-black transition-colors cursor-pointer whitespace-nowrap"
            >
              Simple UI →
            </Link>
          </div>

          {/* Bottom-left GTA Live Minimap */}
          <div className="fixed bottom-5 left-5 pointer-events-auto">
            <Minimap />
          </div>

          {/* Bottom-right Compact Controls Guide + Raise Camera Button */}
          <div className="fixed bottom-5 right-5 flex flex-col items-end gap-2.5 pointer-events-auto">
            {controlHintVisible && (
              <div className="bg-black/75 border border-white/35 px-3 py-1.5 font-display text-[10px] tracking-wider text-neutral-200">
                <b>W/S</b> walk · <b>A/D</b> turn · <b>SHIFT</b> run · <b>F</b> jump · <b>SPACE</b> camera · <b>E</b> interact
              </div>
            )}
            <button
              onClick={toggleCamera}
              title="Raise camera viewfinder (SPACE / C)"
              className="flex items-center gap-2 px-3.5 py-2 rounded-full bg-black/80 border border-white/85 text-white font-display text-xs uppercase tracking-wider hover:bg-white hover:text-black transition-colors cursor-pointer"
            >
              <Camera className="w-4 h-4" />
              Camera
            </button>
          </div>
        </>
      ) : (
        /* MOBILE HUD — mirrors steps/146/media_0.png without minimap overlap! */
        <>
          <div className="fixed top-3 left-3 right-3 flex flex-col gap-2 pointer-events-auto">
            <div className="flex items-center justify-between">
              <h1 className="world-title text-[22px]">Anish&apos;s Timeline</h1>
              <Link
                href="/simple"
                className="px-2.5 py-1.5 bg-black/80 border border-white/85 text-white font-display text-[10px] font-bold uppercase tracking-wider"
              >
                Simple UI →
              </Link>
            </div>
            <div className="bg-black/80 border border-white/55 px-3 py-1 flex items-center justify-between text-white font-display text-[11px]">
              <span className="flex items-center gap-1.5 truncate">
                <span className="w-2 h-2 rotate-45 bg-[#dc2626] shrink-0" />
                {allDone ? 'All chapters unlocked' : `Chapter ${activeCh.num} · ${activeCh.title}`}
              </span>
              {!allDone && <span className="font-bold ml-2">{activeDistance} m</span>}
            </div>
            {/* Compact top film-strip */}
            <div className="film-strip py-1 px-1.5 rounded-sm self-stretch">
              <div className="film-sprockets mb-1">
                {Array.from({ length: 14 }).map((_, i) => <span key={i} />)}
              </div>
              <div className="grid grid-cols-6 gap-1">
                {CHAPTERS.map((ch) => {
                  const done = unlockedChapters.includes(ch.id);
                  const active = ch.id === activeChapterId && !done;
                  return (
                    <button
                      key={ch.id}
                      onClick={() => {
                        audioEngine.playBookOpen();
                        openScrapbook(ch.spreadIndex);
                      }}
                      className={`h-7 font-display text-xs font-bold border ${
                        done
                          ? 'border-emerald-400 text-emerald-300 bg-emerald-950/60'
                          : active
                            ? 'border-[#dc2626] text-white bg-black'
                            : 'border-neutral-600 text-neutral-400 bg-black'
                      }`}
                    >
                      {ch.id}
                    </button>
                  );
                })}
              </div>
              <div className="film-sprockets mt-1">
                {Array.from({ length: 14 }).map((_, i) => <span key={i} />)}
              </div>
            </div>
            {/* Positioned cleanly BELOW film strip with generous margin */}
            <div className="self-end mt-1">
              <Minimap compact />
            </div>
          </div>

          {/* Mobile Bottom-left Thumbstick */}
          <div className="fixed bottom-6 left-5">
            <VirtualJoystick />
          </div>

          {/* Mobile Bottom-right Tool Stack + Shutter Button */}
          <div className="fixed bottom-6 right-4 flex flex-col items-center gap-2.5 pointer-events-auto">
            <button
              onClick={() => {
                audioEngine.playBookOpen();
                openScrapbook();
              }}
              aria-label="Open scrapbook"
              className="w-10 h-10 rounded-full bg-black/75 border border-white/80 text-white flex items-center justify-center"
            >
              <BookOpen className="w-4 h-4" />
            </button>
            <button
              onClick={() => {
                audioEngine.playWindGust();
                triggerWindGust();
              }}
              aria-label="Wind gust"
              className="w-10 h-10 rounded-full bg-black/75 border border-white/80 text-white flex items-center justify-center"
            >
              <Wind className="w-4 h-4" />
            </button>
            <button
              onClick={toggleMute}
              aria-label="Toggle sound"
              className="w-10 h-10 rounded-full bg-black/75 border border-white/80 text-white flex items-center justify-center"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              onClick={toggleColorMode}
              aria-label="Toggle colour"
              className="w-10 h-10 rounded-full bg-black/80 border-2 border-white flex items-center justify-center"
            >
              {colorMode === 'bw' ? (
                <span className="w-5 h-5 rounded-full rainbow-ring" />
              ) : (
                <span className="w-5 h-5 rounded-full border border-white overflow-hidden flex">
                  <span className="w-1/2 h-full bg-white" />
                  <span className="w-1/2 h-full bg-black" />
                </span>
              )}
            </button>
            <button
              onClick={toggleCamera}
              aria-label="Raise camera"
              className="w-16 h-16 rounded-full bg-black/85 border-2 border-white text-white flex items-center justify-center shadow-2xl mt-1"
            >
              <Camera className="w-6 h-6" />
            </button>
          </div>
        </>
      )}

      {/* Desktop Bottom-center 35mm Film Strip Chapter Bar */}
      {!isTouchDevice && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 pointer-events-auto">
          <div className="film-strip px-2 py-1.5 rounded-[2px]">
            <div className="film-sprockets mb-1">
              {Array.from({ length: 16 }).map((_, i) => <span key={i} />)}
            </div>
            <div className="flex items-center gap-1.5">
              {CHAPTERS.map((ch) => {
                const done = unlockedChapters.includes(ch.id);
                const active = ch.id === activeChapterId && !done;
                return (
                  <button
                    key={ch.id}
                    onClick={() => {
                      audioEngine.playBookOpen();
                      openScrapbook(ch.spreadIndex);
                    }}
                    title={`Chapter ${ch.num} · ${ch.title}`}
                    className={`w-9 h-8 font-display text-xs font-bold border transition-colors cursor-pointer ${
                      done
                        ? 'border-emerald-400 text-emerald-300 bg-emerald-950/60 hover:bg-emerald-900'
                        : active
                          ? 'border-2 border-[#dc2626] text-white bg-black'
                          : 'border-neutral-600 text-neutral-400 bg-black hover:border-white hover:text-white'
                    }`}
                  >
                    {ch.id}
                  </button>
                );
              })}
            </div>
            <div className="film-sprockets mt-1">
              {Array.from({ length: 16 }).map((_, i) => <span key={i} />)}
            </div>
          </div>
        </div>
      )}

      {/* Interactive Proximity Prompt Pill */}
      {nearbyInteract && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 pointer-events-auto">
          <button
            onClick={() => {
              if (nearbyInteract === 'selfie-booth') {
                setSelfieBoothOpen(true);
              } else {
                const ch = CHAPTERS.find((c) => c.id === nearbyInteract);
                if (ch) {
                  if (!unlockedChapters.includes(ch.id)) {
                    usePortfolioStore.getState().unlockChapter(ch.id);
                    audioEngine.playChapterUnlock();
                  }
                  audioEngine.playBookOpen();
                  openScrapbook(ch.spreadIndex);
                }
              }
            }}
            className="flex items-center gap-2 px-4 py-2 bg-black/88 border border-white text-white font-display text-xs tracking-wider uppercase shadow-2xl hover:bg-white hover:text-black transition-colors cursor-pointer"
          >
            <span className="px-1.5 py-0.5 bg-white text-black font-bold text-[10px]">E</span>
            {nearbyInteract === 'selfie-booth'
              ? 'Open Selfie Booth'
              : `Open Chapter 0${nearbyInteract} · ${CHAPTERS.find((c) => c.id === nearbyInteract)?.title}`}
          </button>
        </div>
      )}

      {/* Toast Notification Pill */}
      {toastMessage && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 bg-[#fafaf8] text-[#111] border-2 border-[#111] px-4 py-2 font-display text-xs font-semibold shadow-xl">
          {toastMessage}
        </div>
      )}
    </div>
  );
}
