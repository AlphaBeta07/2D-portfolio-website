'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, ChevronLeft, ChevronRight, Download, ExternalLink, Github, Mail, Phone, X } from 'lucide-react';
import {
  ACHIEVEMENTS,
  CHAPTERS,
  EXPERIENCE,
  PROFILE,
  PROJECTS,
  SKILL_GROUPS,
  type ProjectEntry,
} from '@/data/portfolioData';
import { usePortfolioStore } from '@/store/usePortfolioStore';
import { audioEngine } from '@/lib/audioEngine';
import { preloadImages } from '@/lib/textureCache';
import { SmartImage } from '@/components/UI/SmartImage';

const TOTAL_SPREADS = 9; // 18 pages total (all 8 projects on pp. 7–8, all 5 skill groups on pp. 13–14)

function getSpreadImageUrls(spread: number): string[] {
  if (spread === 1) return [PROFILE.portrait];
  if (spread === 3) return PROJECTS.filter((p) => !p.isBlueprint).map((p) => p.image);
  return [];
}

// Small handcrafted SVG die-cut stickers for Cover & spreads
function KoiSticker() {
  return (
    <svg viewBox="0 0 80 80" className="w-16 h-16 sm:w-20 sm:h-20 die-cut-sticker -rotate-6">
      <rect x="6" y="6" width="68" height="68" rx="14" fill="#ffffff" />
      <line x1="20" y1="16" x2="20" y2="66" stroke="#854d0e" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M22 24 C40 18, 56 26, 62 24 C56 30, 56 34, 62 38 C48 40, 34 38, 22 36 Z" fill="#ef4444" stroke="#111" strokeWidth="2" />
      <circle cx="29" cy="30" r="2.2" fill="#fff" />
      <path d="M22 44 C38 38, 54 46, 60 44 C54 50, 54 54, 60 58 C46 60, 34 58, 22 56 Z" fill="#38bdf8" stroke="#111" strokeWidth="2" />
      <circle cx="29" cy="50" r="2.2" fill="#fff" />
      <path d="M22 14 Q38 10 52 17" fill="none" stroke="#22c55e" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

function SunSticker() {
  return (
    <svg viewBox="0 0 80 80" className="w-14 h-14 sm:w-16 sm:h-16 die-cut-sticker rotate-6">
      <path
        d="M40 6 L47 20 L62 15 L58 31 L73 36 L60 46 L68 61 L52 58 L46 73 L36 60 L21 67 L24 51 L8 46 L21 36 L14 21 L30 24 Z"
        fill="#facc15"
        stroke="#ffffff"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <path
        d="M29 36 Q33 32 37 36 M43 36 Q47 32 51 36 M31 46 Q40 54 49 46"
        fill="none"
        stroke="#111"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

function TapeXSticker() {
  return (
    <svg viewBox="0 0 80 80" className="w-14 h-14 sm:w-16 sm:h-16 die-cut-sticker">
      <rect x="10" y="31" width="60" height="18" rx="2" fill="#d6bc9c" stroke="#fff" strokeWidth="4" transform="rotate(-38 40 40)" />
      <rect x="10" y="31" width="60" height="18" rx="2" fill="#c7ab89" stroke="#fff" strokeWidth="4" transform="rotate(38 40 40)" />
      <rect x="12" y="33" width="56" height="14" rx="1" fill="#d8bf9f" opacity="0.9" transform="rotate(-38 40 40)" />
    </svg>
  );
}

function LockedSpread({ chId }: { chId: number }) {
  const ch = CHAPTERS.find((c) => c.id === chId) ?? CHAPTERS[0];
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 w-full h-full">
      {/* Left locked polaroid page */}
      <div className="relative p-6 sm:p-10 flex flex-col items-center justify-center border-b md:border-b-0 md:border-r border-neutral-300/80">
        <div className="border border-neutral-300 px-3 py-0.5 text-[11px] font-display tracking-widest text-neutral-400 uppercase -rotate-2 mb-5">
          {ch.stampLabel}
        </div>
        <div className="w-56 sm:w-64 aspect-square border-2 border-dashed border-[#9eb3c7] bg-[#f8f6ef] -rotate-2 flex flex-col items-center justify-center p-6 text-center">
          <Camera className="w-7 h-7 text-[#6b7d93] mb-3" strokeWidth={1.5} />
          <p className="font-hand text-xl text-[#4c6178] leading-snug">
            Take a photo of this place to unlock it
          </p>
        </div>
        <div className="font-hand text-2xl text-neutral-400 mt-5">{ch.title}</div>
      </div>

      {/* Right skeleton text page */}
      <div className="relative p-6 sm:p-10 flex flex-col justify-center">
        <h3 className="font-hand text-4xl font-bold text-neutral-400 mb-5">
          <span className="sky-underline">{ch.title}</span>
        </h3>
        <div className="space-y-3 mb-8">
          {[95, 88, 76, 92, 68, 84, 90, 72].map((w, i) => (
            <div key={i} className="h-2.5 rounded-full bg-neutral-300/75" style={{ width: `${w}%` }} />
          ))}
        </div>
        <p className="font-note text-center text-sm text-neutral-500 max-w-xs mx-auto">
          Find this chapter in the world. The wind blows towards the next one.
        </p>
      </div>
    </div>
  );
}

function ProjectMiniCard({ p }: { p: ProjectEntry }) {
  return (
    <div className="bg-white p-2 border border-neutral-300 shadow-xs hover:shadow-md transition-shadow">
      <div className="flex gap-2.5 items-start">
        <div className="w-[84px] sm:w-[92px] aspect-[3/2] shrink-0 overflow-hidden bg-neutral-900 border border-neutral-200">
          {p.isBlueprint ? (
            <div className="w-full h-full flex flex-col items-center justify-center bg-[#0c192c] text-cyan-300 p-1 text-center">
              <span className="font-display text-[8px] font-bold tracking-wider leading-tight">{p.title}</span>
              <span className="text-[7px] text-neutral-300 mt-0.5 truncate max-w-full">{p.tech.slice(0, 2).join(' · ')}</span>
            </div>
          ) : (
            <SmartImage
              src={p.image}
              alt={p.title}
              className="w-full h-full object-cover"
              containerClassName="relative w-full h-full"
              fallbackLabel={p.title}
            />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-1.5">
            <h4 className="font-hand text-[19px] font-bold text-[#111] leading-none truncate">{p.title}</h4>
            <div className="flex items-center gap-1 shrink-0 pt-0.5">
              {p.liveUrl && (
                <a
                  href={p.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-neutral-700 hover:text-[#dc2626]"
                  title="Live website"
                >
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
              {p.githubUrl && (
                <a
                  href={p.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-neutral-700 hover:text-[#111]"
                  title="GitHub repository"
                >
                  <Github className="w-3 h-3" />
                </a>
              )}
            </div>
          </div>
          <p className="font-note text-[11px] text-neutral-600 leading-snug mt-0.5 line-clamp-1">{p.tagline}</p>
          <div className="flex flex-wrap gap-1 mt-1">
            {p.tech.slice(0, 4).map((t) => (
              <span key={t} className="px-1.5 py-[1px] bg-[#f1efe6] border border-neutral-300 font-display text-[8px] leading-tight text-[#111]">
                {t}
              </span>
            ))}
          </div>
        </div>
      </div>
      <p className="font-note text-[10px] text-neutral-600 leading-[1.3] mt-1 line-clamp-2">{p.description}</p>
    </div>
  );
}

function SkillGroupCard({ grp }: { grp: (typeof SKILL_GROUPS)[number] }) {
  return (
    <div className="bg-white border border-neutral-300 p-3 shadow-xs">
      <div className="font-display text-[10px] font-bold uppercase tracking-wider mb-2" style={{ color: grp.color }}>
        {grp.group}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {grp.items.map((item) => (
          <span
            key={item.name}
            className="inline-flex items-center gap-1 px-2 py-0.5 sm:px-2.5 sm:py-1 border border-neutral-800 bg-[#fafaf8] font-display text-[10.5px] font-semibold hover:-translate-y-0.5 hover:shadow-md transition-all"
          >
            {item.name}
            <span className="text-[8px] px-1 py-0.5 text-white rounded-xs leading-none" style={{ backgroundColor: grp.color }}>
              {item.tag}
            </span>
          </span>
        ))}
      </div>
    </div>
  );
}

function getChapterForSpread(spread: number): number | null {
  if (spread === 0 || spread === 8) return null;
  if (spread === 1) return 1;
  if (spread === 2) return 2;
  if (spread === 3) return 3;
  if (spread === 4 || spread === 5) return 4;
  if (spread === 6) return 5;
  return 6;
}

export function Scrapbook() {
  const scrapbookOpen = usePortfolioStore((s) => s.scrapbookOpen);
  const closeScrapbook = usePortfolioStore((s) => s.closeScrapbook);
  const spread = usePortfolioStore((s) => s.scrapbookSpread);
  const setSpread = usePortfolioStore((s) => s.setScrapbookSpread);
  const unlocked = usePortfolioStore((s) => s.unlockedChapters);
  const unlockAll = usePortfolioStore((s) => s.unlockAllChapters);
  const capturedPhotos = usePortfolioStore((s) => s.capturedPhotos);
  const guestSelfie = usePortfolioStore((s) => s.guestSelfie);
  const setSelfieBoothOpen = usePortfolioStore((s) => s.setSelfieBoothOpen);

  const [holdPct, setHoldPct] = useState(0);
  const [selectedSkillGroup, setSelectedSkillGroup] = useState<string>('ALL');
  const holdRef = useRef<number | null>(null);
  const touchStartX = useRef<number | null>(null);
  const allUnlocked = unlocked.length === 6;

  const goSpread = useCallback(
    (next: number) => {
      const clamped = Math.max(0, Math.min(TOTAL_SPREADS - 1, next));
      if (clamped !== spread) {
        audioEngine.playPageTurn();
        setSpread(clamped);
      }
    },
    [spread, setSpread]
  );

  // Hold-to-unlock logic (works for both Enter key AND pressing/holding the pill!)
  const startHold = useCallback(() => {
    if (allUnlocked || holdRef.current !== null) return;
    const t0 = performance.now();
    const tick = (now: number) => {
      const pct = Math.min(100, ((now - t0) / 1600) * 100);
      setHoldPct(pct);
      if (pct >= 100) {
        holdRef.current = null;
        setHoldPct(0);
        audioEngine.playChapterUnlock();
        unlockAll();
      } else {
        holdRef.current = requestAnimationFrame(tick);
      }
    };
    holdRef.current = requestAnimationFrame(tick);
  }, [allUnlocked, unlockAll]);

  const stopHold = useCallback(() => {
    if (holdRef.current !== null) {
      cancelAnimationFrame(holdRef.current);
      holdRef.current = null;
    }
    setHoldPct(0);
  }, []);

  useEffect(() => {
    if (!scrapbookOpen) {
      stopHold();
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'ArrowRight') goSpread(spread + 1);
      else if (e.code === 'ArrowLeft') goSpread(spread - 1);
      else if (e.code === 'Enter' && !e.repeat && !allUnlocked) startHold();
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Enter') stopHold();
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      stopHold();
    };
  }, [scrapbookOpen, spread, allUnlocked, goSpread, startHold, stopHold]);

  // Progressive spread preloading: load images only for the visible spread & its immediate unlocked neighbors!
  useEffect(() => {
    if (!scrapbookOpen) return;
    const candidates = [spread, spread + 1, spread - 1];
    const urls: string[] = [];
    for (const s of candidates) {
      if (s < 0 || s >= TOTAL_SPREADS) continue;
      const cid = getChapterForSpread(s);
      if (cid !== null && !unlocked.includes(cid)) continue;
      urls.push(...getSpreadImageUrls(s));
    }
    if (urls.length > 0) preloadImages(urls, 'low');
  }, [scrapbookOpen, spread, unlocked]);

  if (!scrapbookOpen) return null;

  const chId = getChapterForSpread(spread);
  const isLocked = chId !== null && !unlocked.includes(chId);
  const leftPageNum = spread * 2 + 1;
  const rightPageNum = spread * 2 + 2;
  const ringRadius = 19;
  const ringCirc = 2 * Math.PI * ringRadius;
  const ringOffset = ringCirc * (1 - holdPct / 100);

  return (
    <div
      className="fixed inset-0 z-[80] bg-black/65 backdrop-blur-md flex flex-col items-center justify-center p-3 sm:p-6"
      onTouchStart={(e) => {
        touchStartX.current = e.touches[0].clientX;
      }}
      onTouchEnd={(e) => {
        if (touchStartX.current === null) return;
        const dx = e.changedTouches[0].clientX - touchStartX.current;
        if (dx < -55) goSpread(spread + 1);
        else if (dx > 55) goSpread(spread - 1);
        touchStartX.current = null;
      }}
    >
      {/* Hardcover Dot-Grid Scrapbook */}
      <div className="relative w-full max-w-5xl max-h-[80vh] sm:h-[600px] bg-[#141414] p-1.5 border border-white/80 shadow-[0_24px_80px_rgba(0,0,0,0.85)] rounded-sm flex">
        {/* Square X Close Button overlapping top-right corner */}
        <button
          onClick={closeScrapbook}
          aria-label="Close scrapbook"
          className="absolute -top-3.5 -right-3.5 z-20 w-8 h-8 bg-[#111] border border-white text-white flex items-center justify-center hover:bg-[#dc2626] transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Open Spread Interior */}
        <div
          key={spread}
          className="animate-page-flip relative w-full h-full dot-grid-paper text-[#1a1a1a] overflow-hidden rounded-[2px] flex"
          style={{
            boxShadow: 'inset 0 0 0 1px rgba(0,0,0,0.12)',
          }}
        >
          {/* Central Book Gutter Crease Shadow */}
          <div
            className="hidden md:block pointer-events-none absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-10 z-10"
            style={{
              background:
                'linear-gradient(90deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0.12) 48%, rgba(0,0,0,0.18) 50%, rgba(0,0,0,0.1) 52%, rgba(0,0,0,0) 100%)',
            }}
          />

          <div className="w-full h-full paper-scroll">
            {/* SPREAD 0: COVER & CONTENTS (Pages 1–2) */}
            {spread === 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 w-full h-full min-h-[460px]">
                {/* Left Cover Page */}
                <div className="relative p-7 sm:p-10 flex flex-col items-center justify-center text-center border-b md:border-b-0 md:border-r border-neutral-300/70">
                  <div className="absolute top-5 left-6">
                    <KoiSticker />
                  </div>
                  <div className="absolute top-5 right-6">
                    <SunSticker />
                  </div>
                  <div className="absolute bottom-8 left-7 hidden sm:block">
                    <TapeXSticker />
                  </div>

                  <div className="border-2 border-[#c83c3c] text-[#c83c3c] font-display text-[11px] font-bold tracking-[0.22em] px-3 py-1 -rotate-2 mb-4 uppercase">
                    My Scrapbook
                  </div>
                  <h2 className="font-hand text-5xl sm:text-6xl font-bold text-[#1a2230] leading-none">
                    <span className="sky-underline">Anish&apos;s Timeline</span>
                  </h2>
                  <p className="font-hand text-2xl text-[#1e293b] mt-4">
                    {unlocked.length} of 6 chapters unlocked
                  </p>
                  <p className="font-note text-sm text-neutral-600 max-w-xs mt-4 leading-relaxed">
                    Every photo you take of a chapter unlocks its pages here and brings its place back to colour.
                  </p>
                </div>

                {/* Right Contents Page */}
                <div className="p-7 sm:p-12 flex flex-col justify-center">
                  <h3 className="font-hand text-4xl font-bold text-[#1d3b66] text-center mb-6">
                    Contents
                  </h3>
                  <div className="divide-y divide-neutral-300/80">
                    {CHAPTERS.map((ch) => {
                      const done = unlocked.includes(ch.id);
                      return (
                        <button
                          key={ch.id}
                          onClick={() => goSpread(ch.spreadIndex)}
                          onMouseEnter={() => {
                            if (done) preloadImages(getSpreadImageUrls(ch.spreadIndex), 'low');
                          }}
                          className="w-full py-3 flex items-center justify-between text-left group hover:bg-black/[0.03] px-2 transition-colors cursor-pointer"
                        >
                          <span className="flex items-center gap-3">
                            <span className="font-hand text-xl font-bold italic text-[#c83c3c]">
                              {ch.num}
                            </span>
                            <span className={`font-note text-base ${done ? 'text-[#111] font-semibold' : 'text-neutral-500'}`}>
                              {ch.title}
                            </span>
                          </span>
                          <span
                            className={`font-note text-xs ${
                              done ? 'text-emerald-700 font-semibold' : 'text-neutral-400'
                            }`}
                          >
                            {done ? 'unlocked' : 'locked'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* LOCKED SPREAD STATE */}
            {isLocked && chId !== null && <LockedSpread chId={chId} />}

            {/* SPREAD 1: CH 01 INTRODUCTION (Pages 3–4) */}
            {spread === 1 && !isLocked && (
              <div className="grid grid-cols-1 md:grid-cols-2 w-full h-full min-h-[460px]">
                <div className="p-6 sm:p-10 flex flex-col items-center justify-center border-b md:border-b-0 md:border-r border-neutral-300/70">
                  <div className="border border-[#dc2626] text-[#dc2626] font-display text-[10px] tracking-[0.2em] px-2.5 py-0.5 -rotate-2 mb-4">
                    CHAPTER 01 · INTRODUCTION
                  </div>
                  <div className="bg-white p-3 pb-5 shadow-md border border-neutral-300 -rotate-2 w-56 sm:w-64">
                    <SmartImage
                      src={PROFILE.portrait}
                      alt={PROFILE.name}
                      containerClassName="relative w-full aspect-square border border-neutral-200 overflow-hidden"
                      className="w-full h-full object-cover"
                      fallbackLabel={PROFILE.name}
                    />
                    <div className="font-hand text-2xl text-center text-[#111] mt-2 leading-none">
                      {PROFILE.name}
                    </div>
                    <div className="font-note text-[11px] text-center text-neutral-500 mt-1">
                      {PROFILE.location}
                    </div>
                  </div>
                </div>
                <div className="p-6 sm:p-10 flex flex-col justify-center">
                  <h3 className="font-hand text-4xl font-bold text-[#1a2230] mb-3">
                    <span className="sky-underline">Hello, I&apos;m Anish!</span>
                  </h3>
                  <p className="font-display text-xs uppercase tracking-wider text-[#dc2626] font-bold mb-4">
                    {PROFILE.role}
                  </p>
                  <p className="font-note text-[15px] leading-relaxed text-neutral-800 mb-4">
                    {PROFILE.summary}
                  </p>
                  <div className="bg-white/80 border border-neutral-300 p-3.5 space-y-1.5 text-sm font-note">
                    <div><b className="font-display text-[10px] uppercase tracking-wider text-neutral-500 mr-2">Base:</b> {PROFILE.location}</div>
                    <div><b className="font-display text-[10px] uppercase tracking-wider text-neutral-500 mr-2">Focus:</b> Computer Vision, GenAI, Full-Stack &amp; 3D Web</div>
                    <div><b className="font-display text-[10px] uppercase tracking-wider text-neutral-500 mr-2">Site:</b> anishlandage.fun</div>
                  </div>
                </div>
              </div>
            )}

            {/* SPREAD 2: CH 02 ABOUT ME & EDUCATION (Pages 5–6) */}
            {spread === 2 && !isLocked && (
              <div className="grid grid-cols-1 md:grid-cols-2 w-full h-full min-h-[460px]">
                <div className="p-6 sm:p-10 flex flex-col justify-center border-b md:border-b-0 md:border-r border-neutral-300/70">
                  <div className="border border-[#2563eb] text-[#2563eb] font-display text-[10px] tracking-[0.2em] px-2.5 py-0.5 rotate-1 w-fit mb-3">
                    CHAPTER 02 · EDUCATION
                  </div>
                  <h3 className="font-hand text-4xl font-bold text-[#1a2230] mb-3">
                    <span className="sky-underline">About &amp; Academics</span>
                  </h3>
                  <div className="bg-white border-2 border-[#1a2230] p-4 shadow-sm mb-4">
                    <div className="font-display text-[10px] uppercase tracking-widest text-[#2563eb] font-bold">
                      {PROFILE.eduPeriod}
                    </div>
                    <h4 className="font-hand text-2xl font-bold text-[#111] mt-1 leading-tight">
                      {PROFILE.college}
                    </h4>
                    <p className="font-note text-sm text-neutral-700 mt-1">{PROFILE.degree}</p>
                    
                  </div>
                  <p className="font-note text-sm text-neutral-700 leading-relaxed">
                    <b>Goal:</b> {PROFILE.goals}
                  </p>
                </div>
                <div className="p-6 sm:p-10 flex flex-col justify-center">
                  <h4 className="font-hand text-3xl font-bold text-[#1d3b66] mb-3">Technical Interests</h4>
                  <ul className="space-y-2.5 mb-6">
                    {PROFILE.interests.map((item) => (
                      <li key={item} className="flex items-start gap-2.5 font-note text-[15px] text-neutral-800">
                        <span className="w-2 h-2 rounded-full bg-[#2563eb] mt-2 shrink-0" />
                        {item}
                      </li>
                    ))}
                  </ul>
                  <h4 className="font-hand text-2xl font-bold text-[#1d3b66] mb-2">Outside Code</h4>
                  <div className="flex flex-wrap gap-2">
                    {PROFILE.hobbies.map((h) => (
                      <span key={h} className="px-3 py-1 bg-white border border-neutral-300 font-note text-sm -rotate-1 shadow-xs">
                        {h}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* SPREAD 3: CH 03 ALL PROJECTS (Pages 7–8 ONLY) */}
            {spread === 3 && !isLocked && (
              <div className="grid grid-cols-1 md:grid-cols-2 w-full h-full min-h-[460px]">
                <div className="px-5 sm:px-7 pt-4 pb-6 md:pb-8 flex flex-col justify-center gap-2 border-b md:border-b-0 md:border-r border-neutral-300/70">
                  <div className="min-h-[46px] flex flex-col justify-end mb-0.5">
                    <div className="font-display text-[9.5px] tracking-[0.2em] text-emerald-700 font-bold uppercase leading-tight">
                      Chapter 03 · All Projects (1–4 of {PROJECTS.length})
                    </div>
                    <h3 className="font-hand text-[28px] font-bold text-[#1a2230] leading-none mt-0.5">
                      <span className="sky-underline">AI, Vision &amp; Apps</span>
                    </h3>
                  </div>
                  {PROJECTS.slice(0, 4).map((p) => (
                    <ProjectMiniCard key={p.slug} p={p} />
                  ))}
                </div>
                <div className="px-5 sm:px-7 pt-4 pb-6 md:pb-8 flex flex-col justify-center gap-2">
                  <div className="min-h-[46px] flex flex-col justify-end mb-0.5">
                    <div className="font-display text-[9.5px] tracking-[0.2em] text-emerald-700 font-bold uppercase leading-tight">
                      Chapter 03 · All Projects (5–{PROJECTS.length} of {PROJECTS.length})
                    </div>
                    <h3 className="font-hand text-[28px] font-bold text-[#1a2230] leading-none mt-0.5">
                      <span className="sky-underline">Robotics &amp; Web</span>
                    </h3>
                  </div>
                  {PROJECTS.slice(4).map((p) => (
                    <ProjectMiniCard key={p.slug} p={p} />
                  ))}
                </div>
              </div>
            )}

            {/* SPREAD 4: CH 04 EXPERIENCE (Pages 9–10) */}
            {spread === 4 && !isLocked && (
              <div className="grid grid-cols-1 md:grid-cols-2 w-full h-full min-h-[460px]">
                <div className="p-6 sm:p-8 flex flex-col justify-center gap-3 border-b md:border-b-0 md:border-r border-neutral-300/70">
                  <div className="font-display text-[10px] tracking-[0.2em] text-amber-700 font-bold uppercase">
                    Chapter 04 · Internships &amp; Work
                  </div>
                  <h3 className="font-hand text-4xl font-bold text-[#1a2230]">
                    <span className="sky-underline">Experience Log</span>
                  </h3>
                  {EXPERIENCE.filter((e) => e.type !== 'leadership').slice(0, 2).map((exp) => (
                    <div key={exp.role} className="bg-white border border-neutral-300 p-3 shadow-xs">
                      <div className="flex justify-between items-baseline gap-2">
                        <h4 className="font-hand text-xl font-bold text-[#111]">{exp.role}</h4>
                        <span className="font-display text-[9px] text-amber-700 font-bold shrink-0">{exp.period}</span>
                      </div>
                      <div className="font-display text-[10px] text-neutral-500 uppercase mb-1">{exp.company}</div>
                      <p className="font-note text-xs text-neutral-700">{exp.points[0]}</p>
                    </div>
                  ))}
                </div>
                <div className="p-6 sm:p-8 flex flex-col justify-center gap-3">
                  {EXPERIENCE.filter((e) => e.type !== 'leadership').slice(2).map((exp) => (
                    <div key={exp.role} className="bg-white border border-neutral-300 p-3 shadow-xs">
                      <div className="flex justify-between items-baseline gap-2">
                        <h4 className="font-hand text-xl font-bold text-[#111]">{exp.role}</h4>
                        <span className="font-display text-[9px] text-amber-700 font-bold shrink-0">{exp.period}</span>
                      </div>
                      <div className="font-display text-[10px] text-neutral-500 uppercase mb-1">{exp.company}</div>
                      <ul className="space-y-1 font-note text-xs text-neutral-700 list-disc list-inside">
                        {exp.points.map((pt) => (
                          <li key={pt}>{pt}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* SPREAD 5: CH 04 LEADERSHIP & HONORS (Pages 11–12) */}
            {spread === 5 && !isLocked && (
              <div className="grid grid-cols-1 md:grid-cols-2 w-full h-full min-h-[460px]">
                <div className="p-6 sm:p-8 flex flex-col justify-center gap-3 border-b md:border-b-0 md:border-r border-neutral-300/70">
                  <h3 className="font-hand text-3xl font-bold text-[#1a2230]">
                    <span className="sky-underline">Campus Leadership</span>
                  </h3>
                  {EXPERIENCE.filter((e) => e.type === 'leadership').map((exp) => (
                    <div key={exp.role} className="bg-white border-l-4 border-[#dc2626] border-y border-r border-neutral-300 p-3">
                      <div className="flex justify-between gap-2">
                        <h4 className="font-hand text-xl font-bold leading-none">{exp.role}</h4>
                        <span className="font-display text-[9px] text-neutral-500 shrink-0">{exp.period}</span>
                      </div>
                      <p className="font-note text-xs text-neutral-700 mt-1">{exp.points[0]}</p>
                    </div>
                  ))}
                </div>
                <div className="p-6 sm:p-8 flex flex-col justify-center gap-2.5">
                  <h3 className="font-hand text-3xl font-bold text-[#1d3b66] mb-1">Honors &amp; Events</h3>
                  {ACHIEVEMENTS.map((a) => (
                    <div key={a.title} className="flex items-center gap-3 bg-white border border-neutral-300 p-2.5">
                      <span className="w-10 h-10 shrink-0 rounded-full bg-[#fef08a] border-2 border-[#111] font-display text-[10px] font-bold flex items-center justify-center">
                        {a.badge}
                      </span>
                      <div>
                        <div className="font-hand text-lg font-bold leading-none">{a.title}</div>
                        <div className="font-note text-[11px] text-neutral-600">{a.event}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* SPREAD 6: CH 05 INTERACTIVE SKILLS STAMP BOARD (Pages 13–14 ONLY) */}
            {spread === 6 && !isLocked && (
              <div className="grid grid-cols-1 md:grid-cols-2 w-full h-full min-h-[460px]">
                <div className="px-5 sm:px-7 pt-5 pb-6 md:pb-8 flex flex-col justify-center gap-3 border-b md:border-b-0 md:border-r border-neutral-300/70">
                  <div>
                    <div className="font-display text-[10px] tracking-[0.2em] text-violet-700 font-bold uppercase mb-1">
                      Chapter 05 · Interactive Stack
                    </div>
                    <h3 className="font-hand text-3xl sm:text-4xl font-bold text-[#1a2230] leading-none mb-3">
                      <span className="sky-underline">Tools I Build With</span>
                    </h3>
                    <div className="flex flex-wrap gap-1.5 mb-2.5">
                      <button
                        onClick={() => setSelectedSkillGroup('ALL')}
                        className={`px-2 py-1 font-display text-[9.5px] uppercase border cursor-pointer ${
                          selectedSkillGroup === 'ALL' ? 'bg-[#111] text-white border-[#111]' : 'bg-white text-[#111] border-neutral-400 hover:border-[#111]'
                        }`}
                      >
                        All
                      </button>
                      {SKILL_GROUPS.map((g) => (
                        <button
                          key={g.group}
                          onClick={() => setSelectedSkillGroup(g.group)}
                          className={`px-2 py-1 font-display text-[9.5px] uppercase border cursor-pointer ${
                            selectedSkillGroup === g.group ? 'bg-[#111] text-white border-[#111]' : 'bg-white text-[#111] border-neutral-400 hover:border-[#111]'
                          }`}
                        >
                          {g.group.split(' ')[0]}
                        </button>
                      ))}
                    </div>
                    <p className="font-note text-xs text-neutral-600 leading-snug">
                      {selectedSkillGroup === 'ALL'
                        ? 'All 5 categories (30 tools) powering my AI pipelines, full-stack systems, and WebGL experiments.'
                        : `Filtering ${selectedSkillGroup}. Click "All" to view all 5 categories together.`}
                    </p>
                  </div>
                  {selectedSkillGroup === 'ALL' && (
                    <div className="flex flex-col gap-3">
                      {SKILL_GROUPS.slice(0, 2).map((grp) => (
                        <SkillGroupCard key={grp.group} grp={grp} />
                      ))}
                    </div>
                  )}
                </div>
                <div className="px-5 sm:px-7 pt-5 pb-6 md:pb-8 flex flex-col justify-center gap-3">
                  {(selectedSkillGroup === 'ALL'
                    ? SKILL_GROUPS.slice(2)
                    : SKILL_GROUPS.filter((g) => g.group === selectedSkillGroup)
                  ).map((grp) => (
                    <SkillGroupCard key={grp.group} grp={grp} />
                  ))}
                </div>
              </div>
            )}

            {/* SPREAD 7: CH 06 CONTACT & RESUME (Pages 15–16) */}
            {spread === 7 && !isLocked && (
              <div className="grid grid-cols-1 md:grid-cols-2 w-full h-full min-h-[460px]">
                <div className="p-6 sm:p-10 flex flex-col justify-center border-b md:border-b-0 md:border-r border-neutral-300/70">
                  <div className="border border-cyan-700 text-cyan-800 font-display text-[10px] tracking-[0.2em] px-2.5 py-0.5 w-fit -rotate-1 mb-3">
                    CHAPTER 06 · CONTACT
                  </div>
                  <h3 className="font-hand text-5xl font-bold text-[#1a2230] mb-3">
                    <span className="sky-underline">Let&apos;s Connect!</span>
                  </h3>
                  <p className="font-note text-[15px] text-neutral-700 leading-relaxed mb-5">
                    Open to AI/ML engineering roles, software development internships, creative tech collaborations, and interesting side projects.
                  </p>
                  <button
                    onClick={() => setSelfieBoothOpen(true)}
                    className="w-fit flex items-center gap-2 px-4 py-2 bg-[#111] text-white font-display text-xs uppercase tracking-wider hover:bg-[#dc2626] transition-colors cursor-pointer"
                  >
                    <Camera className="w-4 h-4" />
                    Take a Selfie at the Booth
                  </button>
                </div>
                <div className="p-6 sm:p-10 flex flex-col justify-center gap-3 font-display text-xs">
                  <a href={`mailto:${PROFILE.email}`} className="flex items-center gap-3 bg-white border border-neutral-300 p-3 hover:border-[#111] transition-colors">
                    <Mail className="w-4 h-4 text-[#dc2626]" />
                    <span className="truncate font-semibold">{PROFILE.email}</span>
                  </a>
                  <a href={PROFILE.phoneHref} className="flex items-center gap-3 bg-white border border-neutral-300 p-3 hover:border-[#111] transition-colors">
                    <Phone className="w-4 h-4 text-emerald-700" />
                    <span className="font-semibold">{PROFILE.phone}</span>
                  </a>
                  <a href={PROFILE.linkedin} target="_blank" rel="noopener noreferrer" className="flex items-center justify-between bg-white border border-neutral-300 p-3 hover:border-[#111] transition-colors">
                    <span className="font-semibold">LinkedIn · Anish Landage</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                  <a href={PROFILE.github} target="_blank" rel="noopener noreferrer" className="flex items-center justify-between bg-white border border-neutral-300 p-3 hover:border-[#111] transition-colors">
                    <span className="font-semibold">GitHub · @AlphaBeta07</span>
                    <Github className="w-3.5 h-3.5" />
                  </a>
                  <a
                    href={PROFILE.resumePath}
                    download
                    className="flex items-center justify-center gap-2 bg-[#dc2626] text-white font-bold uppercase tracking-wider p-3 border-2 border-[#111] hover:bg-[#b91c1c] transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    Download Resume (PDF)
                  </a>
                </div>
              </div>
            )}

            {/* SPREAD 8: CAMERA ROLL & GUEST SELFIE (Pages 17–18) */}
            {spread === 8 && (
              <div className="grid grid-cols-1 md:grid-cols-2 w-full h-full min-h-[460px]">
                {/* Page 17 (Left): Guest Selfie Booth Slot */}
                <div className="p-6 sm:p-10 flex flex-col justify-between border-b md:border-b-0 md:border-r border-neutral-300/70">
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <h3 className="font-hand text-3xl sm:text-4xl font-bold text-[#1a2230]">
                      <span className="sky-underline">Your Selfie</span>
                    </h3>
                    <button
                      onClick={() => setSelfieBoothOpen(true)}
                      className="font-display text-[11px] uppercase px-3 py-1.5 border border-[#111] bg-white hover:bg-[#111] hover:text-white transition-colors cursor-pointer"
                    >
                      Open Booth
                    </button>
                  </div>
                  <div className="flex-1 flex items-center justify-center">
                    {guestSelfie ? (
                      <div className="bg-white p-3 pb-5 border border-neutral-300 shadow-md -rotate-2 w-56 sm:w-64">
                        <SmartImage
                          src={guestSelfie.dataUrl}
                          alt="Guest Polaroid Selfie"
                          containerClassName="relative w-full aspect-square overflow-hidden"
                          className="w-full h-full object-cover"
                          priority
                        />
                        <div className="font-hand text-xl text-center mt-2 leading-none">{guestSelfie.caption}</div>
                        <div className="font-display text-[9px] text-center text-neutral-500 mt-1">{guestSelfie.date}</div>
                      </div>
                    ) : (
                      <button
                        onClick={() => setSelfieBoothOpen(true)}
                        className="bg-[#faf8f0] p-6 border-2 border-dashed border-[#9eb3c7] -rotate-2 flex flex-col items-center justify-center text-center w-56 sm:w-64 aspect-square hover:border-[#dc2626] transition-colors cursor-pointer"
                      >
                        <Camera className="w-8 h-8 text-[#6b7d93] mb-3" strokeWidth={1.5} />
                        <span className="font-hand text-2xl text-[#4c6178] leading-snug">
                          Pin a Selfie Booth Polaroid here
                        </span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Page 18 (Right): In-World Camera Roll */}
                <div className="p-6 sm:p-10 flex flex-col">
                  <h3 className="font-hand text-3xl sm:text-4xl font-bold text-[#1d3b66] mb-4">
                    Camera Roll
                  </h3>
                  {capturedPhotos.length === 0 ? (
                    <div className="flex-1 flex items-center justify-center text-center font-hand text-2xl text-neutral-500 px-4">
                      Press SPACE in the world to capture your first Polaroid!
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-3.5 items-start">
                      {capturedPhotos.map((ph, idx) => (
                        <div key={ph.id} className={`bg-white p-2 pb-3 border border-neutral-300 shadow-md ${idx % 2 === 0 ? 'rotate-1' : '-rotate-1'}`}>
                          <SmartImage
                            src={ph.dataUrl}
                            alt={ph.caption}
                            containerClassName="relative w-full aspect-[3/2] overflow-hidden"
                            className="w-full h-full object-cover"
                            priority
                          />
                          <div className="font-hand text-sm text-center mt-1 leading-none truncate">{ph.caption}</div>
                          <div className="font-display text-[8px] text-center text-neutral-500 mt-0.5">{ph.date}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Page Numbers */}
          <div className="pointer-events-none hidden md:block absolute bottom-3 left-5 font-hand italic text-sm text-neutral-500">
            {leftPageNum}
          </div>
          <div className="pointer-events-none hidden md:block absolute bottom-3 right-5 font-hand italic text-sm text-neutral-500">
            {rightPageNum}
          </div>
        </div>
      </div>

      {/* Bottom Scrapbook Controls Bar */}
      <div className="mt-4 w-full max-w-5xl flex items-center justify-between gap-3">
        {/* Hold-to-unlock-all pill matching pranaybisht.com! */}
        <button
          onPointerDown={startHold}
          onPointerUp={stopHold}
          onPointerLeave={stopHold}
          onPointerCancel={stopHold}
          disabled={allUnlocked}
          className={`flex items-center gap-3 px-3.5 py-2 rounded-full bg-black/85 border border-white/45 text-white select-none ${
            allUnlocked ? 'opacity-50 cursor-default' : 'cursor-pointer hover:border-white'
          }`}
        >
          <span className="relative w-10 h-10 flex items-center justify-center shrink-0">
            <svg className="absolute inset-0 w-10 h-10 -rotate-90" viewBox="0 0 44 44">
              <circle cx="22" cy="22" r={ringRadius} fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="2.5" />
              <circle
                cx="22"
                cy="22"
                r={ringRadius}
                fill="none"
                stroke="#ffffff"
                strokeWidth="2.5"
                strokeDasharray={ringCirc}
                strokeDashoffset={ringOffset}
              />
            </svg>
            <span className="font-display text-[10px] font-bold">Enter</span>
          </span>
          <span className="text-left hidden sm:block leading-tight">
            <span className="block font-display text-xs font-bold">
              {allUnlocked ? 'All chapters unlocked' : 'Hold to unlock all pages'}
            </span>
            <span className="block font-display text-[10px] text-neutral-300">
              {allUnlocked ? 'Complete scrapbook ready' : 'Short on time? Skip the photos'}
            </span>
          </span>
        </button>

        {/* Center Spread Pagination */}
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => goSpread(spread - 1)}
            disabled={spread === 0}
            aria-label="Previous spread"
            className="w-8 h-8 border border-white/60 bg-black/80 text-white flex items-center justify-center disabled:opacity-35 hover:bg-white hover:text-black cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="font-display text-xs text-white tracking-wider whitespace-nowrap">
            {chId ? `Chapter 0${chId} · ` : ''}
            {leftPageNum}–{rightPageNum} / {TOTAL_SPREADS * 2}
          </span>
          <button
            onClick={() => goSpread(spread + 1)}
            disabled={spread === TOTAL_SPREADS - 1}
            aria-label="Next spread"
            className="w-8 h-8 border border-white/60 bg-black/80 text-white flex items-center justify-center disabled:opacity-35 hover:bg-white hover:text-black cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <button
            onClick={closeScrapbook}
            className="ml-1 px-3.5 py-1.5 border border-white/85 bg-black/80 text-white font-display text-[11px] uppercase tracking-wider hover:bg-white hover:text-black cursor-pointer hidden sm:inline-block"
          >
            Keep Walking →
          </button>
        </div>
      </div>
    </div>
  );
}
