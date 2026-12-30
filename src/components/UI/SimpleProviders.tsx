'use client';

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Draggable } from 'gsap/Draggable';
import { SplitText } from 'gsap/SplitText';
import InertiaPlugin from 'gsap/InertiaPlugin';
import DrawSVGPlugin from 'gsap/DrawSVGPlugin';
import PageTransition from '@/components/PageTransition';
import CustomCursor from '@/components/CustomCursor';

// Register original 2D portfolio GSAP plugins exclusively for /simple & /portfolio/[slug]
gsap.registerPlugin(
  ScrollTrigger,
  Draggable,
  SplitText,
  InertiaPlugin,
  DrawSVGPlugin
);

export function SimpleProviders({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <PageTransition />
      <CustomCursor />
    </>
  );
}
