'use client';

import React, { memo, useCallback, useEffect, useRef, useState } from 'react';
import { experienceInfo } from '@/lib/experienceInfo';
import {
  DESKTOP_STRIP_COUNT,
  MOBILE_STRIP_COUNT,
  useExperienceAnimation,
} from '@/hooks/useExperienceAnimation';

export interface ExperienceEntry {
  role: string;
  company: string;
  period: string;
  points: string[];
  skills?: string;
}

interface SpreadTheme {
  category: string;
  heroWord: string;
  bgColor: string;
  inkColor: string;
  mutedInkColor: string;
  badgeBg: string;
  badgeText: string;
  rightAccent: string;
  motif: 'orbit' | 'brackets' | 'layers' | 'grid' | 'spark' | 'weave';
}

const SPREAD_THEMES: SpreadTheme[] = [
  {
    category: 'Campus Leadership',
    heroWord: 'CAMPUS',
    bgColor: '#1A4BFF',
    inkColor: '#FFFFFF',
    mutedInkColor: 'rgba(255,255,255,0.78)',
    badgeBg: 'rgba(255,255,255,0.16)',
    badgeText: '#FFFFFF',
    rightAccent: '#1A4BFF',
    motif: 'orbit',
  },
  {
    category: 'Community & Coding',
    heroWord: 'MANTRI',
    bgColor: '#059669',
    inkColor: '#FFFFFF',
    mutedInkColor: 'rgba(255,255,255,0.8)',
    badgeBg: 'rgba(255,255,255,0.16)',
    badgeText: '#FFFFFF',
    rightAccent: '#059669',
    motif: 'brackets',
  },
  {
    category: 'Full Stack Engineering',
    heroWord: 'STACK',
    bgColor: '#DC2626',
    inkColor: '#FFFFFF',
    mutedInkColor: 'rgba(255,255,255,0.8)',
    badgeBg: 'rgba(255,255,255,0.18)',
    badgeText: '#FFFFFF',
    rightAccent: '#DC2626',
    motif: 'layers',
  },
  {
    category: 'Frontend Engineering',
    heroWord: 'CRAFT',
    bgColor: '#FACC15',
    inkColor: '#111111',
    mutedInkColor: 'rgba(17,17,17,0.76)',
    badgeBg: 'rgba(17,17,17,0.1)',
    badgeText: '#111111',
    rightAccent: '#B45309',
    motif: 'grid',
  },
  {
    category: 'Generative AI',
    heroWord: 'GEN AI',
    bgColor: '#F97316',
    inkColor: '#FFFFFF',
    mutedInkColor: 'rgba(255,255,255,0.82)',
    badgeBg: 'rgba(255,255,255,0.18)',
    badgeText: '#FFFFFF',
    rightAccent: '#EA580C',
    motif: 'spark',
  },
  {
    category: 'Freelance Product',
    heroWord: 'BUILD',
    bgColor: '#4338CA',
    inkColor: '#FFFFFF',
    mutedInkColor: 'rgba(255,255,255,0.8)',
    badgeBg: 'rgba(255,255,255,0.16)',
    badgeText: '#FFFFFF',
    rightAccent: '#4338CA',
    motif: 'weave',
  },
];

const formatPageNumber = (n: number) => String(n).padStart(2, '0');

const EditorialMotif = ({
  motif,
  color,
}: {
  motif: SpreadTheme['motif'];
  color: string;
}) => {
  switch (motif) {
    case 'orbit':
      return (
        <svg
          aria-hidden='true'
          viewBox='0 0 220 220'
          className='w-44 h-44 md:w-56 md:h-56 opacity-20 pointer-events-none select-none'
          fill='none'
        >
          <circle cx='110' cy='110' r='92' stroke={color} strokeWidth='1.5' strokeDasharray='6 6' />
          <circle cx='110' cy='110' r='58' stroke={color} strokeWidth='1.5' />
          <path d='M110 8V212M8 110H212' stroke={color} strokeWidth='1.2' />
          <circle cx='168' cy='110' r='6' fill={color} />
        </svg>
      );
    case 'brackets':
      return (
        <svg
          aria-hidden='true'
          viewBox='0 0 220 220'
          className='w-44 h-44 md:w-56 md:h-56 opacity-20 pointer-events-none select-none'
          fill='none'
        >
          <path d='M78 44L34 110L78 176' stroke={color} strokeWidth='3' strokeLinecap='square' />
          <path d='M142 44L186 110L142 176' stroke={color} strokeWidth='3' strokeLinecap='square' />
          <path d='M122 36L98 184' stroke={color} strokeWidth='2.5' />
        </svg>
      );
    case 'layers':
      return (
        <svg
          aria-hidden='true'
          viewBox='0 0 220 220'
          className='w-44 h-44 md:w-56 md:h-56 opacity-20 pointer-events-none select-none'
          fill='none'
        >
          <path d='M110 30L192 74L110 118L28 74L110 30Z' stroke={color} strokeWidth='2' />
          <path d='M28 112L110 156L192 112' stroke={color} strokeWidth='2' />
          <path d='M28 150L110 194L192 150' stroke={color} strokeWidth='2' />
        </svg>
      );
    case 'grid':
      return (
        <svg
          aria-hidden='true'
          viewBox='0 0 220 220'
          className='w-44 h-44 md:w-56 md:h-56 opacity-20 pointer-events-none select-none'
          fill='none'
        >
          <rect x='26' y='26' width='168' height='168' stroke={color} strokeWidth='2' />
          <path d='M26 74H194M84 74V194M140 26V194' stroke={color} strokeWidth='1.5' />
          <circle cx='50' cy='50' r='5' fill={color} />
        </svg>
      );
    case 'spark':
      return (
        <svg
          aria-hidden='true'
          viewBox='0 0 220 220'
          className='w-44 h-44 md:w-56 md:h-56 opacity-20 pointer-events-none select-none'
          fill='none'
        >
          <path
            d='M110 20C114 78 142 106 200 110C142 114 114 142 110 200C106 142 78 114 20 110C78 106 106 78 110 20Z'
            stroke={color}
            strokeWidth='2'
          />
          <circle cx='110' cy='110' r='10' fill={color} />
        </svg>
      );
    case 'weave':
      return (
        <svg
          aria-hidden='true'
          viewBox='0 0 220 220'
          className='w-44 h-44 md:w-56 md:h-56 opacity-20 pointer-events-none select-none'
          fill='none'
        >
          <path d='M30 55H190M30 110H190M30 165H190' stroke={color} strokeWidth='1.8' />
          <path d='M55 30V190M110 30V190M165 30V190' stroke={color} strokeWidth='1.8' />
          <rect x='55' y='55' width='55' height='55' fill={color} fillOpacity='0.25' />
          <rect x='110' y='110' width='55' height='55' fill={color} fillOpacity='0.25' />
        </svg>
      );
  }
};

/** Left half of an open two-page editorial spread */
const LeftSpreadFace = ({
  exp,
  index,
  total,
}: {
  exp: ExperienceEntry;
  index: number;
  total: number;
}) => {
  const theme = SPREAD_THEMES[index % SPREAD_THEMES.length];
  const dividerColor =
    theme.inkColor === '#111111'
      ? 'rgba(17,17,17,0.22)'
      : 'rgba(255,255,255,0.22)';

  return (
    <div
      className='relative h-full w-full overflow-hidden rounded-l-2xl md:rounded-l-[20px] rounded-r-none p-6 lg:p-9 flex flex-col justify-between select-none'
      style={{
        backgroundColor: theme.bgColor,
        color: theme.inkColor,
      }}
    >
      {/* Decorative oversized typographic silhouette */}
      <div
        aria-hidden='true'
        className={`pointer-events-none absolute -right-4 top-1/2 -translate-y-1/2 font-sans font-black uppercase tracking-tighter leading-[0.82] text-[6.2rem] lg:text-[8.5rem] whitespace-nowrap ${
          theme.inkColor === '#111111' ? 'opacity-[0.09]' : 'opacity-[0.14]'
        }`}
        style={{
          color: theme.inkColor,
          transform: 'translate3d(var(--back-deco-x, 0px), 0, 0)',
        }}
      >
        {theme.heroWord}
      </div>

      {/* Decorative vector motif */}
      <div
        className='pointer-events-none absolute right-5 bottom-12'
        style={{
          transform: 'translate3d(calc(var(--back-deco-x, 0px) * 0.8), 0, 0)',
        }}
      >
        <EditorialMotif motif={theme.motif} color={theme.inkColor} />
      </div>

      {/* Top metadata */}
      <div
        className='relative z-10 flex items-center justify-between border-b pb-3'
        style={{
          borderColor: dividerColor,
          transform: 'translate3d(var(--back-meta-x, 0px), 0, 0)',
          opacity: 'var(--back-content-opacity, 1)',
        }}
      >
        <div className='flex items-center gap-2.5'>
          <span
            className='font-mono text-[11px] font-bold tracking-[0.22em] uppercase px-2 py-0.5'
            style={{
              backgroundColor: theme.badgeBg,
              color: theme.badgeText,
            }}
          >
            {formatPageNumber(index + 1)}
          </span>
          <span
            className='font-mono text-[11px] tracking-[0.2em] uppercase font-medium'
            style={{ color: theme.mutedInkColor }}
          >
            {theme.category}
          </span>
        </div>
        <span
          className='font-mono text-[11px] tracking-[0.18em] uppercase'
          style={{ color: theme.mutedInkColor }}
        >
          VOL. {formatPageNumber(index + 1)}/{formatPageNumber(total)}
        </span>
      </div>

      {/* Center hero role & company lockup */}
      <div
        className='relative z-10 my-auto py-4 pr-2'
        style={{ opacity: 'var(--back-content-opacity, 1)' }}
      >
        <p
          className='font-mono text-xs uppercase tracking-[0.22em] mb-3 font-semibold'
          style={{
            color: theme.mutedInkColor,
            transform: 'translate3d(var(--back-desc-x, 0px), 0, 0)',
          }}
        >
          {exp.company}
        </p>
        <h2
          className='font-sans font-black uppercase tracking-tight leading-[0.96] text-3xl lg:text-[2.65rem] max-w-[15ch]'
          style={{ transform: 'translate3d(var(--back-head-x, 0px), 0, 0)' }}
        >
          {exp.role}
        </h2>
      </div>

      {/* Bottom timeline stamp */}
      <div
        className='relative z-10 flex items-center justify-between pt-3 border-t'
        style={{
          borderColor: dividerColor,
          transform: 'translate3d(var(--back-meta-x, 0px), 0, 0)',
          opacity: 'var(--back-content-opacity, 1)',
        }}
      >
        <div>
          <span
            className='block font-mono text-[10px] tracking-[0.22em] uppercase mb-0.5'
            style={{ color: theme.mutedInkColor }}
          >
            Tenure
          </span>
          <span className='font-mono text-xs lg:text-sm font-bold tracking-wider uppercase'>
            {exp.period}
          </span>
        </div>
        <div
          className='font-mono text-[11px] tracking-[0.2em] uppercase px-2.5 py-1 border'
          style={{
            borderColor:
              theme.inkColor === '#111111'
                ? 'rgba(17,17,17,0.3)'
                : 'rgba(255,255,255,0.35)',
          }}
        >
          Edition {formatPageNumber(index + 1)}
        </div>
      </div>

      {/* Inner spine crease shadow (right edge of left page) */}
      <div
        aria-hidden='true'
        className='pointer-events-none absolute inset-y-0 right-0 w-10'
        style={{
          background:
            'linear-gradient(to left, rgba(0,0,0,0.34) 0%, rgba(0,0,0,0.12) 38%, transparent 100%)',
        }}
      />
      {/* Crisp outer paper highlight rim */}
      <div
        aria-hidden='true'
        className='pointer-events-none absolute inset-y-0 left-0 w-[2px] bg-white/25'
      />
    </div>
  );
};

/** Right half of an open two-page editorial spread */
const RightSpreadFace = ({
  exp,
  index,
  total,
}: {
  exp: ExperienceEntry;
  index: number;
  total: number;
}) => {
  const theme = SPREAD_THEMES[index % SPREAD_THEMES.length];

  return (
    <div className='relative h-full w-full overflow-hidden rounded-r-2xl md:rounded-r-[20px] rounded-l-none bg-[#F7F5EE] text-[#121212] p-6 lg:p-9 flex flex-col justify-between'>
      {/* Subtle oversized watermark folio */}
      <div
        aria-hidden='true'
        className='pointer-events-none absolute right-5 bottom-12 font-sans font-black leading-none text-[7rem] lg:text-[9rem] opacity-[0.06] select-none'
        style={{
          color: theme.rightAccent,
          transform: 'translate3d(var(--front-deco-x, 0px), 0, 0)',
        }}
      >
        {formatPageNumber(index + 1)}
      </div>

      {/* Top header */}
      <div
        className='relative z-10'
        style={{ opacity: 'var(--front-content-opacity, 1)' }}
      >
        <div
          className='flex items-center justify-between gap-2 pb-3 border-b border-black/15'
          style={{ transform: 'translate3d(var(--front-meta-x, 0px), 0, 0)' }}
        >
          <div className='flex items-center gap-2 whitespace-nowrap'>
            <span
              className='inline-block w-2.5 h-2.5 shrink-0'
              style={{ backgroundColor: theme.rightAccent }}
            />
            <span className='font-mono text-[10px] lg:text-[11px] uppercase tracking-[0.2em] font-semibold text-neutral-600'>
              Experience Brief
            </span>
          </div>
          <span className='font-mono text-[10px] lg:text-[11px] uppercase tracking-[0.16em] text-neutral-500 whitespace-nowrap'>
            {exp.period}
          </span>
        </div>

        <div className='mt-4'>
          <h3
            className='font-sans font-extrabold text-lg lg:text-2xl tracking-tight text-neutral-950 leading-snug'
            style={{ transform: 'translate3d(var(--front-head-x, 0px), 0, 0)' }}
          >
            {exp.role}
          </h3>
          <p
            className='font-mono text-xs uppercase tracking-[0.16em] mt-1 font-semibold'
            style={{
              color: theme.rightAccent,
              transform: 'translate3d(var(--front-meta-x, 0px), 0, 0)',
            }}
          >
            {exp.company}
          </p>
        </div>
      </div>

      {/* Center contributions */}
      <div
        className='relative z-10 my-auto py-3 min-h-0 overflow-y-auto overflow-x-hidden'
        style={{
          transform: 'translate3d(var(--front-desc-x, 0px), 0, 0)',
          opacity: 'var(--front-content-opacity, 1)',
        }}
      >
        <p className='font-mono text-[10px] uppercase tracking-[0.24em] text-neutral-500 mb-3'>
          Key Contributions
        </p>
        <ul className='space-y-3 lg:space-y-4'>
          {exp.points.map((point, pointIdx) => (
            <li key={pointIdx} className='flex items-start gap-3'>
              <span
                className='font-mono text-[11px] font-bold mt-1 shrink-0 tabular-nums'
                style={{ color: theme.rightAccent }}
              >
                {formatPageNumber(pointIdx + 1)}
              </span>
              <p className='font-sans text-[13px] lg:text-[15px] leading-relaxed text-neutral-800'>
                {point}
              </p>
            </li>
          ))}
        </ul>

        {exp.skills && (
          <div className='mt-4 pt-3 border-t border-black/10'>
            <span className='font-mono text-[10px] uppercase tracking-[0.22em] text-neutral-500 block mb-1'>
              Skills
            </span>
            <p className='font-sans text-xs lg:text-sm text-neutral-800 font-medium leading-relaxed'>
              {exp.skills}
            </p>
          </div>
        )}
      </div>

      {/* Bottom folio & micro progress bar */}
      <div
        className='relative z-10 pt-3 border-t border-black/15 flex items-center justify-between gap-4'
        style={{
          transform: 'translate3d(var(--front-meta-x, 0px), 0, 0)',
          opacity: 'var(--front-content-opacity, 1)',
        }}
      >
        <div className='flex items-center gap-2.5 flex-1'>
          <span className='font-mono text-[10px] uppercase tracking-[0.22em] text-neutral-500 shrink-0'>
            Index
          </span>
          <div className='h-[2px] flex-1 max-w-[140px] bg-black/10 overflow-hidden'>
            <div
              className='h-full transition-all'
              style={{
                width: `${((index + 1) / total) * 100}%`,
                backgroundColor: theme.rightAccent,
              }}
            />
          </div>
        </div>
        <span className='font-mono text-xs font-bold tracking-[0.2em] text-neutral-900 tabular-nums'>
          {formatPageNumber(index + 1)} / {formatPageNumber(total)}
        </span>
      </div>

      {/* Inner spine crease shadow (left edge of right page) */}
      <div
        aria-hidden='true'
        className='pointer-events-none absolute inset-y-0 left-0 w-9'
        style={{
          background:
            'linear-gradient(to right, rgba(0,0,0,0.24) 0%, rgba(0,0,0,0.08) 40%, transparent 100%)',
        }}
      />
      {/* Subtle outer paper rim */}
      <div
        aria-hidden='true'
        className='pointer-events-none absolute inset-y-0 right-0 w-[2px] bg-black/10'
      />
    </div>
  );
};

/** Combined editorial sheet for mobile single-page flip */
const MobilePageFace = ({
  exp,
  index,
  total,
}: {
  exp: ExperienceEntry;
  index: number;
  total: number;
}) => {
  const theme = SPREAD_THEMES[index % SPREAD_THEMES.length];

  return (
    <div className='relative h-full w-full overflow-hidden rounded-r-2xl rounded-l-none bg-[#F7F5EE] text-[#121212] flex flex-col justify-between'>
      {/* Top vivid editorial header band */}
      <div
        className='relative px-5 pt-4 pb-4 overflow-hidden shrink-0'
        style={{
          backgroundColor: theme.bgColor,
          color: theme.inkColor,
        }}
      >
        <div
          aria-hidden='true'
          className='pointer-events-none absolute -right-2 -bottom-2 font-sans font-black uppercase tracking-tighter leading-none text-6xl opacity-15 select-none'
          style={{ transform: 'translate3d(var(--front-deco-x, 0px), 0, 0)' }}
        >
          {theme.heroWord}
        </div>
        <div
          className='relative z-10 flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.2em] mb-2'
          style={{
            transform: 'translate3d(var(--front-meta-x, 0px), 0, 0)',
            opacity: 'var(--front-content-opacity, 1)',
          }}
        >
          <span style={{ color: theme.mutedInkColor }}>{theme.category}</span>
          <span
            className='px-1.5 py-0.5 font-bold tabular-nums'
            style={{
              backgroundColor: theme.badgeBg,
              color: theme.badgeText,
            }}
          >
            {formatPageNumber(index + 1)} / {formatPageNumber(total)}
          </span>
        </div>
        <h2
          className='relative z-10 font-sans font-black uppercase tracking-tight text-xl leading-[1.06]'
          style={{
            transform: 'translate3d(var(--front-head-x, 0px), 0, 0)',
            opacity: 'var(--front-content-opacity, 1)',
          }}
        >
          {exp.role}
        </h2>
        <p
          className='relative z-10 font-mono text-[11px] uppercase tracking-[0.14em] mt-1 font-semibold'
          style={{
            color: theme.mutedInkColor,
            transform: 'translate3d(var(--front-meta-x, 0px), 0, 0)',
            opacity: 'var(--front-content-opacity, 1)',
          }}
        >
          {exp.company}
        </p>
      </div>

      {/* Off-white editorial body */}
      <div className='relative flex-1 px-5 py-3.5 flex flex-col justify-between min-h-0'>
        <div
          className='space-y-2.5 my-auto min-h-0 overflow-y-auto overflow-x-hidden pr-1'
          style={{
            transform: 'translate3d(var(--front-desc-x, 0px), 0, 0)',
            opacity: 'var(--front-content-opacity, 1)',
          }}
        >
          <p className='font-mono text-[10px] uppercase tracking-[0.2em] text-neutral-500'>
            Key Contributions
          </p>
          <ul className='space-y-2'>
            {exp.points.map((point, pointIdx) => (
              <li key={pointIdx} className='flex items-start gap-2.5'>
                <span
                  className='font-mono text-[10px] font-bold mt-1 shrink-0 tabular-nums'
                  style={{ color: theme.rightAccent }}
                >
                  {formatPageNumber(pointIdx + 1)}
                </span>
                <p className='font-sans text-[12px] sm:text-[13px] leading-snug text-neutral-800'>
                  {point}
                </p>
              </li>
            ))}
          </ul>

          {exp.skills && (
            <div className='pt-2 border-t border-black/10'>
              <span className='font-mono text-[9px] uppercase tracking-[0.2em] text-neutral-500 block'>
                Skills
              </span>
              <p className='font-sans text-[11px] text-neutral-800 font-medium leading-snug'>
                {exp.skills}
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div
          className='pt-2.5 border-t border-black/15 flex items-center justify-between'
          style={{
            transform: 'translate3d(var(--front-meta-x, 0px), 0, 0)',
            opacity: 'var(--front-content-opacity, 1)',
          }}
        >
          <span className='font-mono text-[10px] uppercase tracking-[0.16em] font-semibold text-neutral-700'>
            {exp.period}
          </span>
          <span
            className='font-mono text-[10px] font-bold tracking-[0.18em] uppercase tabular-nums'
            style={{ color: theme.rightAccent }}
          >
            Page {formatPageNumber(index + 1)}
          </span>
        </div>
      </div>

      {/* Left spine crease shadow */}
      <div
        aria-hidden='true'
        className='pointer-events-none absolute inset-y-0 left-0 w-5'
        style={{
          background:
            'linear-gradient(to right, rgba(0,0,0,0.22) 0%, rgba(0,0,0,0.06) 45%, transparent 100%)',
        }}
      />
    </div>
  );
};

/** Reverse paper face shown on mobile as a sheet flips past -90deg */
const MobilePageVerso = ({ index }: { index: number }) => {
  const theme = SPREAD_THEMES[index % SPREAD_THEMES.length];
  return (
    <div
      aria-hidden='true'
      className='relative h-full w-full overflow-hidden rounded-l-2xl rounded-r-none bg-[#ECE8DD] text-neutral-800 p-6 flex flex-col justify-between select-none'
    >
      <div className='flex items-center justify-between font-mono text-[10px] tracking-[0.22em] uppercase text-neutral-500 border-b border-black/10 pb-2'>
        <span>Archive Verso</span>
        <span>{formatPageNumber(index + 1)}</span>
      </div>
      <div className='my-auto text-center'>
        <span
          className='font-holtwood text-4xl uppercase opacity-20 tracking-widest'
          style={{ color: theme.rightAccent }}
        >
          {formatPageNumber(index + 1)}
        </span>
      </div>
      <div className='border-t border-black/10 pt-2 font-mono text-[10px] tracking-[0.2em] uppercase text-neutral-500 text-right'>
        Anish Landage
      </div>
      <div
        className='pointer-events-none absolute inset-y-0 right-0 w-7'
        style={{
          background:
            'linear-gradient(to left, rgba(0,0,0,0.24) 0%, rgba(0,0,0,0.07) 45%, transparent 100%)',
        }}
      />
    </div>
  );
};

/** Recursive chained strip tree for watertight 3D curved paper bending */
const CurvedStripChain = ({
  sheetIndex,
  stripIndex,
  stripCount,
  isDesktop,
  frontContent,
  backContent,
  setStripNodeRef,
  setFrontShadeRef,
  setFrontHighlightRef,
  setBackShadeRef,
  setBackHighlightRef,
}: {
  sheetIndex: number;
  stripIndex: number;
  stripCount: number;
  isDesktop: boolean;
  frontContent: React.ReactNode;
  backContent: React.ReactNode;
  setStripNodeRef: (k: number, j: number, el: HTMLDivElement | null) => void;
  setFrontShadeRef: (k: number, j: number, el: HTMLDivElement | null) => void;
  setFrontHighlightRef: (k: number, j: number, el: HTMLDivElement | null) => void;
  setBackShadeRef: (k: number, j: number, el: HTMLDivElement | null) => void;
  setBackHighlightRef: (k: number, j: number, el: HTMLDivElement | null) => void;
}) => {
  const isRoot = stripIndex === 0;
  const isOuterEdge = stripIndex === stripCount - 1;
  const backSliceIndex = stripCount - 1 - stripIndex;
  const bleedLeft = isRoot ? 0 : 1;
  const bleedRight = isOuterEdge ? 0 : 1;

  const frontOuterRadius = isOuterEdge
    ? isDesktop
      ? 'rounded-r-2xl md:rounded-r-[20px]'
      : 'rounded-r-2xl'
    : '';
  const backOuterRadius = isOuterEdge
    ? isDesktop
      ? 'rounded-l-2xl md:rounded-l-[20px]'
      : 'rounded-l-2xl'
    : '';

  return (
    <div
      ref={(el) => setStripNodeRef(sheetIndex, stripIndex, el)}
      className='absolute top-0 h-full will-change-transform'
      style={{
        left: isRoot ? '0%' : '100%',
        width: isRoot ? `${100 / stripCount}%` : '100%',
        transformStyle: 'preserve-3d',
        transformOrigin: 'left center',
      }}
    >
      {/* Front Strip Face (1px interior bleed eliminates anti-aliased seams) */}
      <div
        className='absolute inset-0'
        style={{
          backfaceVisibility: 'hidden',
          WebkitBackfaceVisibility: 'hidden',
          transform: 'rotateY(0deg)',
          transformStyle: 'preserve-3d',
        }}
      >
        <div
          className={`absolute top-0 bottom-0 overflow-hidden ${frontOuterRadius}`}
          style={{
            left: `-${bleedLeft}px`,
            right: `-${bleedRight}px`,
          }}
        >
          <div
            className='absolute top-0 bottom-0'
            style={{
              left: `${bleedLeft}px`,
              width: `calc(100% - ${bleedLeft + bleedRight}px)`,
            }}
          >
            <div
              className='absolute top-0 bottom-0'
              style={{
                width: `${stripCount * 100}%`,
                left: `${-stripIndex * 100}%`,
              }}
            >
              {frontContent}
            </div>
          </div>
          {isOuterEdge && (
            <div
              aria-hidden='true'
              className={`pointer-events-none absolute inset-y-0 right-0 w-[1.5px] bg-white/55 ${frontOuterRadius}`}
            />
          )}
          <div
            ref={(el) => setFrontShadeRef(sheetIndex, stripIndex, el)}
            aria-hidden='true'
            className='pointer-events-none absolute inset-0 bg-black opacity-0'
          />
          <div
            ref={(el) => setFrontHighlightRef(sheetIndex, stripIndex, el)}
            aria-hidden='true'
            className='pointer-events-none absolute inset-0 bg-white opacity-0'
          />
        </div>
      </div>

      {/* Back Strip Face (mirrored slice order across spine + 1px interior bleed) */}
      <div
        className='absolute inset-0'
        style={{
          backfaceVisibility: 'hidden',
          WebkitBackfaceVisibility: 'hidden',
          transform: 'rotateY(180deg)',
          transformStyle: 'preserve-3d',
        }}
      >
        <div
          className={`absolute top-0 bottom-0 overflow-hidden ${backOuterRadius}`}
          style={{
            left: `-${bleedRight}px`,
            right: `-${bleedLeft}px`,
          }}
        >
          <div
            className='absolute top-0 bottom-0'
            style={{
              left: `${bleedRight}px`,
              width: `calc(100% - ${bleedLeft + bleedRight}px)`,
            }}
          >
            <div
              className='absolute top-0 bottom-0'
              style={{
                width: `${stripCount * 100}%`,
                left: `${-backSliceIndex * 100}%`,
              }}
            >
              {backContent}
            </div>
          </div>
          {isOuterEdge && (
            <div
              aria-hidden='true'
              className={`pointer-events-none absolute inset-y-0 left-0 w-[1.5px] bg-white/45 ${backOuterRadius}`}
            />
          )}
          <div
            ref={(el) => setBackShadeRef(sheetIndex, stripIndex, el)}
            aria-hidden='true'
            className='pointer-events-none absolute inset-0 bg-black opacity-0'
          />
          <div
            ref={(el) => setBackHighlightRef(sheetIndex, stripIndex, el)}
            aria-hidden='true'
            className='pointer-events-none absolute inset-0 bg-white opacity-0'
          />
        </div>
      </div>

      {/* Next child strip in chain */}
      {stripIndex + 1 < stripCount && (
        <CurvedStripChain
          sheetIndex={sheetIndex}
          stripIndex={stripIndex + 1}
          stripCount={stripCount}
          isDesktop={isDesktop}
          frontContent={frontContent}
          backContent={backContent}
          setStripNodeRef={setStripNodeRef}
          setFrontShadeRef={setFrontShadeRef}
          setFrontHighlightRef={setFrontHighlightRef}
          setBackShadeRef={setBackShadeRef}
          setBackHighlightRef={setBackHighlightRef}
        />
      )}
    </div>
  );
};

interface BookTurningSheetProps {
  sheetIndex: number;
  totalPages: number;
  stripCount: number;
  isDesktop: boolean;
  frontExp: ExperienceEntry;
  backExp: ExperienceEntry;
  setSheetRef: (k: number, el: HTMLDivElement | null) => void;
  setFlatWrapperRef: (k: number, el: HTMLDivElement | null) => void;
  setMeshWrapperRef: (k: number, el: HTMLDivElement | null) => void;
  setUnderShadowRef: (k: number, el: HTMLDivElement | null) => void;
  setStripNodeRef: (k: number, j: number, el: HTMLDivElement | null) => void;
  setFrontShadeRef: (k: number, j: number, el: HTMLDivElement | null) => void;
  setFrontHighlightRef: (k: number, j: number, el: HTMLDivElement | null) => void;
  setBackShadeRef: (k: number, j: number, el: HTMLDivElement | null) => void;
  setBackHighlightRef: (k: number, j: number, el: HTMLDivElement | null) => void;
}

const BookTurningSheet = memo(function BookTurningSheet({
  sheetIndex,
  totalPages,
  stripCount,
  isDesktop,
  frontExp,
  backExp,
  setSheetRef,
  setFlatWrapperRef,
  setMeshWrapperRef,
  setUnderShadowRef,
  setStripNodeRef,
  setFrontShadeRef,
  setFrontHighlightRef,
  setBackShadeRef,
  setBackHighlightRef,
}: BookTurningSheetProps) {
  const frontContent = isDesktop ? (
    <RightSpreadFace exp={frontExp} index={sheetIndex} total={totalPages} />
  ) : (
    <MobilePageFace exp={frontExp} index={sheetIndex} total={totalPages} />
  );

  const backContent = isDesktop ? (
    <LeftSpreadFace exp={backExp} index={sheetIndex + 1} total={totalPages} />
  ) : (
    <MobilePageVerso index={sheetIndex} />
  );

  const outerShadowRadius = isDesktop
    ? 'rounded-r-2xl md:rounded-r-[20px]'
    : 'rounded-r-2xl';

  return (
    <div
      ref={(el) => setSheetRef(sheetIndex, el)}
      className={
        isDesktop
          ? 'absolute top-0 left-1/2 w-1/2 h-full will-change-transform'
          : 'absolute inset-0 will-change-transform'
      }
      style={{
        transformStyle: 'preserve-3d',
        transformOrigin: 'left center',
      }}
    >
      {/* Crisp un-sliced sheet displayed when resting flat */}
      <div
        ref={(el) => setFlatWrapperRef(sheetIndex, el)}
        className='absolute inset-0'
        style={{ transformStyle: 'preserve-3d' }}
      >
        <div
          className='absolute inset-0'
          style={{
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
            transform: 'rotateY(0deg) translateZ(0.6px)',
          }}
        >
          {frontContent}
          {sheetIndex > 0 && (
            <div
              ref={(el) => setUnderShadowRef(sheetIndex - 1, el)}
              aria-hidden='true'
              className={`pointer-events-none absolute inset-0 ${outerShadowRadius} opacity-0`}
              style={{
                background:
                  'linear-gradient(to right, rgba(0,0,0,0.68) 0%, rgba(0,0,0,0.22) 38%, transparent 82%)',
              }}
            />
          )}
        </div>

        <div
          className='absolute inset-0'
          style={{
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
            transform: 'rotateY(180deg) translateZ(0.6px)',
          }}
        >
          {backContent}
        </div>
      </div>

      {/* Watertight chained strip mesh active during curved 3D turn */}
      <div
        ref={(el) => setMeshWrapperRef(sheetIndex, el)}
        aria-hidden='true'
        className='absolute inset-0'
        style={{
          transformStyle: 'preserve-3d',
          transformOrigin: 'left center',
          visibility: 'hidden',
        }}
      >
        <CurvedStripChain
          sheetIndex={sheetIndex}
          stripIndex={0}
          stripCount={stripCount}
          isDesktop={isDesktop}
          frontContent={frontContent}
          backContent={backContent}
          setStripNodeRef={setStripNodeRef}
          setFrontShadeRef={setFrontShadeRef}
          setFrontHighlightRef={setFrontHighlightRef}
          setBackShadeRef={setBackShadeRef}
          setBackHighlightRef={setBackHighlightRef}
        />
      </div>
    </div>
  );
});

export default function ExperienceSection() {
  const sectionRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const scrollCueRef = useRef<HTMLDivElement>(null);

  const sheetRefs = useRef<(HTMLDivElement | null)[]>([]);
  const baseTargetRef = useRef<HTMLDivElement | null>(null);
  const flatWrapperRefs = useRef<(HTMLDivElement | null)[]>([]);
  const meshWrapperRefs = useRef<(HTMLDivElement | null)[]>([]);
  const stripNodeRefs = useRef<(HTMLDivElement | null)[][]>([]);
  const stripFrontShadeRefs = useRef<(HTMLDivElement | null)[][]>([]);
  const stripFrontHighlightRefs = useRef<(HTMLDivElement | null)[][]>([]);
  const stripBackShadeRefs = useRef<(HTMLDivElement | null)[][]>([]);
  const stripBackHighlightRefs = useRef<(HTMLDivElement | null)[][]>([]);
  const underShadowRefs = useRef<(HTMLDivElement | null)[]>([]);
  const scrollToSpreadRef = useRef<((index: number) => void) | null>(null);

  const [activePage, setActivePage] = useState(0);
  const [isDesktopSpread, setIsDesktopSpread] = useState(true);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  const totalPages = experienceInfo.length;
  const turnCount = totalPages - 1;
  const stripCount = isDesktopSpread ? DESKTOP_STRIP_COUNT : MOBILE_STRIP_COUNT;

  const setSheetRef = useCallback((k: number, el: HTMLDivElement | null) => {
    sheetRefs.current[k] = el;
  }, []);
  const setFlatWrapperRef = useCallback(
    (k: number, el: HTMLDivElement | null) => {
      flatWrapperRefs.current[k] = el;
    },
    []
  );
  const setMeshWrapperRef = useCallback(
    (k: number, el: HTMLDivElement | null) => {
      meshWrapperRefs.current[k] = el;
    },
    []
  );
  const setUnderShadowRef = useCallback(
    (k: number, el: HTMLDivElement | null) => {
      underShadowRefs.current[k] = el;
    },
    []
  );
  const setStripNodeRef = useCallback(
    (k: number, j: number, el: HTMLDivElement | null) => {
      if (!stripNodeRefs.current[k]) stripNodeRefs.current[k] = [];
      stripNodeRefs.current[k][j] = el;
    },
    []
  );
  const setFrontShadeRef = useCallback(
    (k: number, j: number, el: HTMLDivElement | null) => {
      if (!stripFrontShadeRefs.current[k]) stripFrontShadeRefs.current[k] = [];
      stripFrontShadeRefs.current[k][j] = el;
    },
    []
  );
  const setFrontHighlightRef = useCallback(
    (k: number, j: number, el: HTMLDivElement | null) => {
      if (!stripFrontHighlightRefs.current[k]) {
        stripFrontHighlightRefs.current[k] = [];
      }
      stripFrontHighlightRefs.current[k][j] = el;
    },
    []
  );
  const setBackShadeRef = useCallback(
    (k: number, j: number, el: HTMLDivElement | null) => {
      if (!stripBackShadeRefs.current[k]) stripBackShadeRefs.current[k] = [];
      stripBackShadeRefs.current[k][j] = el;
    },
    []
  );
  const setBackHighlightRef = useCallback(
    (k: number, j: number, el: HTMLDivElement | null) => {
      if (!stripBackHighlightRefs.current[k]) {
        stripBackHighlightRefs.current[k] = [];
      }
      stripBackHighlightRefs.current[k][j] = el;
    },
    []
  );

  useEffect(() => {
    const spreadMq = window.matchMedia('(min-width: 768px)');
    const motionMq = window.matchMedia('(prefers-reduced-motion: reduce)');

    const syncMedia = () => {
      setIsDesktopSpread(spreadMq.matches);
      setPrefersReducedMotion(motionMq.matches);
    };

    syncMedia();
    spreadMq.addEventListener('change', syncMedia);
    motionMq.addEventListener('change', syncMedia);

    return () => {
      spreadMq.removeEventListener('change', syncMedia);
      motionMq.removeEventListener('change', syncMedia);
    };
  }, []);

  const handleActivePageChange = useCallback((index: number) => {
    setActivePage(index);
  }, []);

  useExperienceAnimation({
    sectionRef,
    titleRef,
    sheetRefs,
    baseTargetRef,
    flatWrapperRefs,
    meshWrapperRefs,
    stripNodeRefs,
    stripFrontShadeRefs,
    stripFrontHighlightRefs,
    stripBackShadeRefs,
    stripBackHighlightRefs,
    underShadowRefs,
    scrollCueRef,
    scrollToSpreadRef,
    pageCount: totalPages,
    isDesktopSpread,
    prefersReducedMotion,
    onActivePageChange: handleActivePageChange,
  });

  const activeTheme = SPREAD_THEMES[activePage % SPREAD_THEMES.length];

  const handleDotClick = (index: number) => {
    if (prefersReducedMotion) {
      setActivePage(index);
    } else {
      scrollToSpreadRef.current?.(index);
    }
  };

  return (
    <section
      ref={sectionRef}
      aria-label='Experience'
      className='relative h-dvh w-full overflow-hidden bg-[#08080a] text-white flex flex-col justify-between py-5 md:py-7 px-4 sm:px-8'
    >
      {/* Subtle studio vignette */}
      <div
        aria-hidden='true'
        className='pointer-events-none absolute inset-0'
        style={{
          background:
            'radial-gradient(ellipse 75% 60% at 50% 52%, rgba(255,255,255,0.05) 0%, rgba(8,8,10,0.4) 55%, #060608 100%)',
        }}
      />

      {/* Top Editorial Header */}
      <header className='relative z-30 w-full max-w-[1120px] mx-auto flex items-center justify-between gap-4'>
        <div className='hidden sm:flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.25em] text-neutral-400'>
          <span
            className='inline-block w-2 h-2 rounded-full transition-colors duration-300'
            style={{ backgroundColor: activeTheme.bgColor }}
          />
          <span>Career Chronicle</span>
        </div>

        <h1
          ref={titleRef}
          className='opacity-0 mx-auto sm:mx-0 font-holtwood tracking-wide text-2xl sm:text-4xl md:text-5xl text-center flex justify-center'
        >
          {'experience'.split('').map((char, index) => (
            <span key={index} className='title-char inline-block'>
              {char}
            </span>
          ))}
        </h1>

        <div className='hidden sm:flex items-center gap-3 font-mono text-xs md:text-sm tracking-[0.22em] text-neutral-300 tabular-nums'>
          <span className='text-neutral-500 text-[10px] uppercase'>Spread</span>
          <span className='font-bold text-white'>
            {formatPageNumber(activePage + 1)} / {formatPageNumber(totalPages)}
          </span>
        </div>
      </header>

      {/* Center 3D Book Stage */}
      <div className='relative z-20 flex-1 min-h-0 flex items-center justify-center py-2'>
        {prefersReducedMotion ? (
          /* Reduced-Motion Accessible Editorial Spread */
          <div className='w-full max-w-[1060px] flex flex-col items-center gap-4'>
            {isDesktopSpread ? (
              <div className='relative w-full h-[min(62dvh,550px)] min-h-[420px] rounded-[22px] bg-[#141418] p-1.5 shadow-[0_28px_70px_rgba(0,0,0,0.85)] border border-white/10 grid grid-cols-2'>
                <LeftSpreadFace
                  exp={experienceInfo[activePage]}
                  index={activePage}
                  total={totalPages}
                />
                <RightSpreadFace
                  exp={experienceInfo[activePage]}
                  index={activePage}
                  total={totalPages}
                />
              </div>
            ) : (
              <div className='relative w-[90vw] max-w-[430px] h-[min(62dvh,510px)] min-h-[390px] rounded-r-2xl bg-[#141418] p-1 shadow-[0_24px_60px_rgba(0,0,0,0.85)] border border-white/10'>
                <MobilePageFace
                  exp={experienceInfo[activePage]}
                  index={activePage}
                  total={totalPages}
                />
              </div>
            )}

            <div className='flex items-center gap-4 font-mono text-xs uppercase tracking-[0.2em]'>
              <button
                type='button'
                onClick={() => setActivePage((prev) => Math.max(0, prev - 1))}
                disabled={activePage === 0}
                className='px-4 py-1.5 border border-white/25 text-white disabled:opacity-35 hover:border-white transition-colors cursor-pointer disabled:cursor-default'
              >
                ← Prev
              </button>
              <span className='text-neutral-300 tabular-nums'>
                {formatPageNumber(activePage + 1)} / {formatPageNumber(totalPages)}
              </span>
              <button
                type='button'
                onClick={() =>
                  setActivePage((prev) => Math.min(totalPages - 1, prev + 1))
                }
                disabled={activePage === totalPages - 1}
                className='px-4 py-1.5 border border-white/25 text-white disabled:opacity-35 hover:border-white transition-colors cursor-pointer disabled:cursor-default'
              >
                Next →
              </button>
            </div>
          </div>
        ) : isDesktopSpread ? (
          /* Desktop / Tablet Two-Page 3D Physical Open Book */
          <div
            className='relative w-full max-w-[1060px] h-[min(64dvh,560px)] min-h-[420px]'
            style={{
              perspective: '2400px',
              perspectiveOrigin: '50% 50%',
            }}
          >
            {/* Hardcover Book Binding & Paper Stack Edge Depth */}
            <div
              aria-hidden='true'
              className='pointer-events-none absolute -inset-2 rounded-[24px] bg-[#141418] border border-white/12 shadow-[0_34px_90px_rgba(0,0,0,0.92)]'
            />
            <div
              aria-hidden='true'
              className='pointer-events-none absolute inset-y-[3px] -left-[5px] right-[50%] rounded-l-[20px] bg-[#d8d4c9] opacity-40'
            />
            <div
              aria-hidden='true'
              className='pointer-events-none absolute inset-y-[3px] left-[50%] -right-[5px] rounded-r-[20px] bg-[#e6e2d7] opacity-60'
            />

            {/* 3D Book Stage */}
            <div
              className='relative w-full h-full'
              style={{ transformStyle: 'preserve-3d' }}
            >
              {/* Static Base Left Page (Experience 01 Left) */}
              <div
                aria-hidden={activePage !== 0}
                className='absolute top-0 left-0 w-1/2 h-full'
                style={{
                  zIndex: 1,
                  transform: 'translate3d(0, 0, -4px)',
                }}
              >
                <LeftSpreadFace
                  exp={experienceInfo[0]}
                  index={0}
                  total={totalPages}
                />
              </div>

              {/* Static Base Right Page (Final Experience Right) */}
              <div
                ref={baseTargetRef}
                aria-hidden={activePage !== totalPages - 1}
                className='absolute top-0 left-1/2 w-1/2 h-full'
                style={{
                  zIndex: 1,
                  transform: 'translate3d(0, 0, -4px)',
                }}
              >
                <RightSpreadFace
                  exp={experienceInfo[totalPages - 1]}
                  index={totalPages - 1}
                  total={totalPages}
                />
                {/* Cast shadow falling from the last turning sheet onto Base Right */}
                <div
                  ref={(el) => setUnderShadowRef(turnCount - 1, el)}
                  aria-hidden='true'
                  className='pointer-events-none absolute inset-0 rounded-r-2xl md:rounded-r-[20px] opacity-0'
                  style={{
                    background:
                      'linear-gradient(to right, rgba(0,0,0,0.68) 0%, rgba(0,0,0,0.22) 38%, transparent 82%)',
                  }}
                />
              </div>

              {/* Turning Physical Sheets S_0 .. S_(N-2) */}
              {Array.from({ length: turnCount }).map((_, k) => (
                <BookTurningSheet
                  key={`desktop-${k}`}
                  sheetIndex={k}
                  totalPages={totalPages}
                  stripCount={stripCount}
                  isDesktop={true}
                  frontExp={experienceInfo[k]}
                  backExp={experienceInfo[k + 1]}
                  setSheetRef={setSheetRef}
                  setFlatWrapperRef={setFlatWrapperRef}
                  setMeshWrapperRef={setMeshWrapperRef}
                  setUnderShadowRef={setUnderShadowRef}
                  setStripNodeRef={setStripNodeRef}
                  setFrontShadeRef={setFrontShadeRef}
                  setFrontHighlightRef={setFrontHighlightRef}
                  setBackShadeRef={setBackShadeRef}
                  setBackHighlightRef={setBackHighlightRef}
                />
              ))}

              {/* Center Physical Spine Seam */}
              <div
                aria-hidden='true'
                className='pointer-events-none absolute inset-y-0 left-1/2 w-[3px] z-30'
                style={{
                  background:
                    'linear-gradient(to right, rgba(0,0,0,0.45), rgba(255,255,255,0.22), rgba(0,0,0,0.45))',
                  transform: 'translate3d(-50%, 0, 6.5px)',
                }}
              />
            </div>
          </div>
        ) : (
          /* Mobile Single-Page Left-Hinged 3D Curved Page-Flip Book */
          <div
            className='relative w-[90vw] max-w-[430px] h-[min(64dvh,515px)] min-h-[395px]'
            style={{
              perspective: '1600px',
              perspectiveOrigin: '30% 50%',
            }}
          >
            {/* Book cover rim */}
            <div
              aria-hidden='true'
              className='pointer-events-none absolute -inset-1.5 rounded-r-[18px] rounded-l-sm bg-[#16161b] border border-white/12 shadow-[0_24px_70px_rgba(0,0,0,0.9)]'
            />
            <div
              aria-hidden='true'
              className='pointer-events-none absolute inset-y-1 -right-1 left-2 rounded-r-2xl bg-[#dedad0] opacity-50'
            />

            <div
              className='relative w-full h-full'
              style={{ transformStyle: 'preserve-3d' }}
            >
              {/* Static Base Page (Final Experience) */}
              <div
                ref={baseTargetRef}
                aria-hidden={activePage !== totalPages - 1}
                className='absolute inset-0'
                style={{
                  zIndex: 5,
                  transform: 'translate3d(0, 0, -2px)',
                }}
              >
                <MobilePageFace
                  exp={experienceInfo[totalPages - 1]}
                  index={totalPages - 1}
                  total={totalPages}
                />
                <div
                  ref={(el) => setUnderShadowRef(turnCount - 1, el)}
                  aria-hidden='true'
                  className='pointer-events-none absolute inset-0 rounded-r-2xl opacity-0'
                  style={{
                    background:
                      'linear-gradient(to right, rgba(0,0,0,0.6) 0%, rgba(0,0,0,0.18) 45%, transparent 85%)',
                  }}
                />
              </div>

              {/* Turning Mobile Sheets 0 .. N-2 */}
              {Array.from({ length: turnCount }).map((_, k) => (
                <BookTurningSheet
                  key={`mobile-${k}`}
                  sheetIndex={k}
                  totalPages={totalPages}
                  stripCount={stripCount}
                  isDesktop={false}
                  frontExp={experienceInfo[k]}
                  backExp={experienceInfo[k + 1]}
                  setSheetRef={setSheetRef}
                  setFlatWrapperRef={setFlatWrapperRef}
                  setMeshWrapperRef={setMeshWrapperRef}
                  setUnderShadowRef={setUnderShadowRef}
                  setStripNodeRef={setStripNodeRef}
                  setFrontShadeRef={setFrontShadeRef}
                  setFrontHighlightRef={setFrontHighlightRef}
                  setBackShadeRef={setBackShadeRef}
                  setBackHighlightRef={setBackHighlightRef}
                />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Bottom Pagination & Scroll Cue */}
      <footer className='relative z-30 w-full max-w-[1120px] mx-auto flex flex-col items-center gap-2.5'>
        {/* Interactive Dot Pagination */}
        <nav
          aria-label='Experience pages'
          className='flex items-center gap-2 sm:gap-2.5'
        >
          {experienceInfo.map((exp, idx) => {
            const isActive = idx === activePage;
            const dotTheme = SPREAD_THEMES[idx % SPREAD_THEMES.length];

            return (
              <button
                key={idx}
                type='button'
                onClick={() => handleDotClick(idx)}
                aria-label={`Go to experience ${idx + 1} of ${totalPages}: ${exp.role} at ${exp.company}`}
                aria-current={isActive ? 'step' : undefined}
                className='group py-1.5 px-0.5 cursor-pointer focus:outline-none'
              >
                <span
                  className='block h-1.5 rounded-full transition-all duration-300'
                  style={{
                    width: isActive ? '28px' : '8px',
                    backgroundColor: isActive
                      ? dotTheme.bgColor
                      : 'rgba(255,255,255,0.28)',
                  }}
                />
              </button>
            );
          })}
        </nav>

        {/* Subtle Mobile Counter + Scroll Cue */}
        <div className='flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-4 min-h-[20px]'>
          <span className='sm:hidden font-mono text-[11px] tracking-[0.2em] text-neutral-300 tabular-nums'>
            {formatPageNumber(activePage + 1)} / {formatPageNumber(totalPages)}
          </span>
          {!prefersReducedMotion && (
            <div
              ref={scrollCueRef}
              className='font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.26em] text-neutral-400 select-none text-center'
            >
              Scroll to turn the page ↓
            </div>
          )}
        </div>
      </footer>
    </section>
  );
}
