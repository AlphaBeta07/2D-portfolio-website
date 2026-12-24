import { useEffect } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export const DESKTOP_STRIP_COUNT = 12;
export const MOBILE_STRIP_COUNT = 8;

interface UseExperienceAnimationParams {
  sectionRef: React.RefObject<HTMLDivElement | null>;
  titleRef: React.RefObject<HTMLHeadingElement | null>;
  sheetRefs: React.MutableRefObject<(HTMLDivElement | null)[]>;
  baseTargetRef: React.RefObject<HTMLDivElement | null>;
  flatWrapperRefs: React.MutableRefObject<(HTMLDivElement | null)[]>;
  meshWrapperRefs: React.MutableRefObject<(HTMLDivElement | null)[]>;
  stripNodeRefs: React.MutableRefObject<(HTMLDivElement | null)[][]>;
  stripFrontShadeRefs: React.MutableRefObject<(HTMLDivElement | null)[][]>;
  stripFrontHighlightRefs: React.MutableRefObject<(HTMLDivElement | null)[][]>;
  stripBackShadeRefs: React.MutableRefObject<(HTMLDivElement | null)[][]>;
  stripBackHighlightRefs: React.MutableRefObject<(HTMLDivElement | null)[][]>;
  underShadowRefs: React.MutableRefObject<(HTMLDivElement | null)[]>;
  scrollCueRef: React.RefObject<HTMLDivElement | null>;
  scrollToSpreadRef: React.MutableRefObject<((index: number) => void) | null>;
  pageCount: number;
  isDesktopSpread: boolean;
  prefersReducedMotion: boolean;
  onActivePageChange: (index: number) => void;
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

const lerp = (start: number, end: number, t: number) =>
  start + (end - start) * t;

const smoothstep = (t: number) => {
  const x = clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
};

export const useExperienceAnimation = ({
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
  pageCount,
  isDesktopSpread,
  prefersReducedMotion,
  onActivePageChange,
}: UseExperienceAnimationParams) => {
  useEffect(() => {
    const section = sectionRef.current;
    const title = titleRef.current;

    if (!section || !title || pageCount < 2) return;

    if (prefersReducedMotion) {
      const chars = title.querySelectorAll('.title-char');
      gsap.set(title, { visibility: 'visible', opacity: 1 });
      gsap.set(chars, { y: 0, opacity: 1, clearProps: 'transform' });
      scrollToSpreadRef.current = (index: number) => {
        onActivePageChange(clamp(index, 0, pageCount - 1));
      };
      return () => {
        scrollToSpreadRef.current = null;
      };
    }

    const turnCount = pageCount - 1;
    const stripCount = isDesktopSpread ? DESKTOP_STRIP_COUNT : MOBILE_STRIP_COUNT;
    const INITIAL_HOLD = 0.18;
    const TURN_DURATION = 1.0;
    const DWELL_DURATION = 0.22;
    const FINAL_HOLD = 0.35;

    const totalDuration =
      INITIAL_HOLD +
      turnCount * TURN_DURATION +
      Math.max(0, turnCount - 1) * DWELL_DURATION +
      FINAL_HOLD;

    // Precompute normalized scroll progress [0..1] where each spread rests cleanly
    const spreadProgressTargets: number[] = [0];
    for (let k = 0; k < turnCount; k++) {
      const turnEnd =
        INITIAL_HOLD + (k + 1) * TURN_DURATION + k * DWELL_DURATION;
      const centerOffset =
        k === turnCount - 1 ? FINAL_HOLD * 0.4 : DWELL_DURATION * 0.5;
      spreadProgressTargets.push(
        clamp((turnEnd + centerOffset) / totalDuration, 0, 1)
      );
    }

    let lastActiveIndex = -1;
    const turnEase = gsap.parseEase('power1.inOut');

    const ctx = gsap.context(() => {
      const chars = title.querySelectorAll('.title-char');
      gsap.set(title, { visibility: 'visible', opacity: 1 });
      gsap.set(chars, { y: -40, opacity: 0 });

      gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: 'top 75%',
          toggleActions: 'play none none reverse',
        },
      }).to(chars, {
        y: 0,
        opacity: 1,
        stagger: 0.04,
        duration: 0.55,
        ease: 'power2.out',
      });

      const setLayerVars = (
        el: HTMLElement | null | undefined,
        prefix: 'front' | 'back',
        headX: number,
        descX: number,
        metaX: number,
        decoX: number,
        contentOpacity?: number
      ) => {
        if (!el) return;
        el.style.setProperty(`--${prefix}-head-x`, `${headX.toFixed(2)}px`);
        el.style.setProperty(`--${prefix}-desc-x`, `${descX.toFixed(2)}px`);
        el.style.setProperty(`--${prefix}-meta-x`, `${metaX.toFixed(2)}px`);
        el.style.setProperty(`--${prefix}-deco-x`, `${decoX.toFixed(2)}px`);
        if (contentOpacity !== undefined) {
          el.style.setProperty(
            `--${prefix}-content-opacity`,
            contentOpacity.toFixed(3)
          );
        }
      };

      const applyBookState = (timelineTime: number) => {
        let turnedCount = 0;

        const maxHead = isDesktopSpread ? 16 : 12;
        const maxDesc = isDesktopSpread ? 10 : 8;
        const maxMeta = isDesktopSpread ? 6 : 4;
        const maxDeco = isDesktopSpread ? 12 : 9;

        const sheetRawList: number[] = [];
        const sheetEasedList: number[] = [];

        for (let k = 0; k < turnCount; k++) {
          const startTime =
            INITIAL_HOLD + k * (TURN_DURATION + DWELL_DURATION);
          const raw = clamp((timelineTime - startTime) / TURN_DURATION, 0, 1);
          sheetRawList[k] = raw;
          sheetEasedList[k] = turnEase(raw);
        }

        for (let k = 0; k < turnCount; k++) {
          const sheet = sheetRefs.current[k];
          if (!sheet) continue;

          const raw = sheetRawList[k];
          const eased = sheetEasedList[k];
          const isCurving = raw > 0.002 && raw < 0.998;

          const baseAngle = -180 * eased;
          const midArc = Math.sin(Math.PI * eased);
          // Progressive paper curl: outer free edge leads slightly on lift,
          // holds a natural gentle bow at mid-turn, and settles last on landing.
          const bendMagnitude =
            -15 * midArc - 21 * midArc * Math.cos(Math.PI * eased);
          const midWorldAngle = clamp(
            baseAngle + bendMagnitude * Math.pow(0.5, 1.35),
            -180,
            0
          );
          const isTurned = midWorldAngle <= -90;

          if (isTurned) {
            turnedCount++;
          }

          // Layered text parallax for sheet k's outgoing front face & incoming back face
          const frontLead = smoothstep(clamp(eased / 0.56, 0, 1));
          const frontMetaDelay = smoothstep(
            clamp((eased - 0.07) / 0.49, 0, 1)
          );

          // Underlying page k is also subtly revealed while sheet k-1 turns above it
          const prevEased = k > 0 ? sheetEasedList[k - 1] : 1;
          const revealRemaining =
            k > 0 && prevEased < 1
              ? 1 - smoothstep(clamp((prevEased - 0.14) / 0.86, 0, 1))
              : 0;
          const revealMetaDelay =
            k > 0 && prevEased < 1
              ? 1 - smoothstep(clamp((prevEased - 0.22) / 0.78, 0, 1))
              : 0;

          const frontHeadX =
            frontLead * maxHead + revealRemaining * (maxHead * 0.75);
          const frontDescX =
            frontLead * maxDesc + revealRemaining * (maxDesc * 0.75);
          const frontMetaX =
            frontMetaDelay * maxMeta + revealMetaDelay * (maxMeta * 0.8);
          const frontDecoX =
            -(frontLead * maxDeco) - revealRemaining * (maxDeco * 0.75);
          const frontContentOpacity =
            k > 0 && prevEased < 1
              ? 0.88 + 0.12 * (1 - revealRemaining)
              : 1;

          // Back face unfolds from -90deg -> -180deg and settles cleanly to 0px
          const backRemaining = 1 - smoothstep(clamp((eased - 0.45) / 0.55, 0, 1));
          const backMetaRemaining =
            1 - smoothstep(clamp((eased - 0.52) / 0.48, 0, 1));
          const backHeadX = backRemaining * maxHead;
          const backDescX = backRemaining * maxDesc;
          const backMetaX = backMetaRemaining * maxMeta;
          const backDecoX = -(backRemaining * maxDeco);
          const backContentOpacity = 0.88 + 0.12 * (1 - backRemaining);

          setLayerVars(
            sheet,
            'front',
            frontHeadX,
            frontDescX,
            frontMetaX,
            frontDecoX,
            frontContentOpacity
          );
          setLayerVars(
            sheet,
            'back',
            backHeadX,
            backDescX,
            backMetaX,
            backDecoX,
            backContentOpacity
          );

          if (isDesktopSpread) {
            const rightZ = (turnCount - k) * 1.2;
            const leftZ = (k + 1) * 1.2;
            const liftArc = midArc * 14;
            const z = lerp(rightZ, leftZ, eased) + liftArc;
            const zIndex = isTurned ? 20 + (k + 1) : 20 + (turnCount - k);

            sheet.style.zIndex = String(zIndex);
            sheet.style.opacity = '1';
            sheet.style.pointerEvents = isCurving ? 'none' : 'auto';
            sheet.style.transform = isCurving
              ? `translate3d(0, 0, ${z.toFixed(2)}px)`
              : `translate3d(0, 0, ${z.toFixed(2)}px) rotateY(${isTurned ? -180 : 0}deg)`;
          } else {
            const rightZ = (turnCount - k) * 1.2;
            const liftArc = midArc * 10;
            const z = isTurned ? -10 - k : rightZ + liftArc;
            const zIndex = isTurned ? 10 - k : 20 + (turnCount - k);
            const fadeOpacity =
              eased <= 0.62
                ? 1
                : clamp(1 - (eased - 0.62) / 0.3, 0, 1);

            sheet.style.zIndex = String(zIndex);
            sheet.style.opacity = fadeOpacity.toFixed(3);
            sheet.style.pointerEvents = isTurned ? 'none' : 'auto';
            sheet.style.transform = isCurving
              ? `translate3d(0, 0, ${z.toFixed(2)}px)`
              : `translate3d(0, 0, ${z.toFixed(2)}px) rotateY(${isTurned ? -180 : 0}deg)`;
          }

          const flatWrapper = flatWrapperRefs.current[k];
          const meshWrapper = meshWrapperRefs.current[k];

          if (flatWrapper && meshWrapper) {
            if (isCurving) {
              flatWrapper.style.visibility = 'hidden';
              meshWrapper.style.visibility = 'visible';

              // Subtle corner flexibility across the connected paper sheet
              const cornerTwist =
                (isDesktopSpread ? -1.5 : -1.1) * midArc;
              meshWrapper.style.transform = `rotateX(${cornerTwist.toFixed(3)}deg)`;

              const strips = stripNodeRefs.current[k];
              const frontShades = stripFrontShadeRefs.current[k];
              const frontHighlights = stripFrontHighlightRefs.current[k];
              const backShades = stripBackShadeRefs.current[k];
              const backHighlights = stripBackHighlightRefs.current[k];

              let prevWorldAngle = 0;
              for (let j = 0; j < stripCount; j++) {
                const u = stripCount > 1 ? j / (stripCount - 1) : 1;
                const worldAngle = clamp(
                  baseAngle + bendMagnitude * Math.pow(u, 1.35),
                  -180,
                  0
                );
                const deltaAngle =
                  j === 0 ? worldAngle : worldAngle - prevWorldAngle;
                prevWorldAngle = worldAngle;

                const stripEl = strips?.[j];
                if (stripEl) {
                  stripEl.style.transform = `rotateY(${deltaAngle.toFixed(3)}deg)`;
                }

                // Smooth per-strip surface shading & curved specular sheen
                const frontTilt = clamp(-worldAngle / 90, 0, 1);
                const frontShadeOpacity = Math.pow(frontTilt, 1.4) * 0.24;
                const frontHighlightOpacity =
                  Math.exp(-Math.pow((worldAngle + 34) / 22, 2)) *
                  0.12 *
                  midArc;

                const backTilt = clamp((180 + worldAngle) / 90, 0, 1);
                const backShadeOpacity = Math.pow(backTilt, 1.35) * 0.26;
                const backHighlightOpacity =
                  Math.exp(-Math.pow((worldAngle + 144) / 22, 2)) *
                  0.11 *
                  midArc;

                if (frontShades?.[j]) {
                  frontShades[j]!.style.opacity = frontShadeOpacity.toFixed(3);
                }
                if (frontHighlights?.[j]) {
                  frontHighlights[j]!.style.opacity =
                    frontHighlightOpacity.toFixed(3);
                }
                if (backShades?.[j]) {
                  backShades[j]!.style.opacity = backShadeOpacity.toFixed(3);
                }
                if (backHighlights?.[j]) {
                  backHighlights[j]!.style.opacity =
                    backHighlightOpacity.toFixed(3);
                }
              }
            } else {
              flatWrapper.style.visibility = 'visible';
              meshWrapper.style.visibility = 'hidden';
              meshWrapper.style.transform = 'rotateX(0deg)';
            }
          }

          // Dynamic cast shadow falling onto the newly exposed underlying page (k + 1)
          const underShadow = underShadowRefs.current[k];
          if (underShadow) {
            const shadowOpacity = midArc * 0.56;
            underShadow.style.opacity = shadowOpacity.toFixed(3);
          }
        }

        // Reveal parallax on final base page as the last turning sheet lifts
        if (baseTargetRef.current) {
          const lastEased = sheetEasedList[turnCount - 1] ?? 0;
          const finalRevealRemaining =
            lastEased < 1
              ? 1 - smoothstep(clamp((lastEased - 0.14) / 0.86, 0, 1))
              : 0;
          const finalMetaRemaining =
            lastEased < 1
              ? 1 - smoothstep(clamp((lastEased - 0.22) / 0.78, 0, 1))
              : 0;
          setLayerVars(
            baseTargetRef.current,
            'front',
            finalRevealRemaining * (maxHead * 0.75),
            finalRevealRemaining * (maxDesc * 0.75),
            finalMetaRemaining * (maxMeta * 0.8),
            -(finalRevealRemaining * (maxDeco * 0.75)),
            0.88 + 0.12 * (1 - finalRevealRemaining)
          );
        }

        if (scrollCueRef.current) {
          const cueOpacity = clamp(1 - timelineTime / INITIAL_HOLD, 0, 1);
          scrollCueRef.current.style.opacity = cueOpacity.toFixed(3);
          scrollCueRef.current.style.transform = `translate3d(0, ${((1 - cueOpacity) * 8).toFixed(2)}px, 0)`;
        }

        if (turnedCount !== lastActiveIndex) {
          lastActiveIndex = turnedCount;
          onActivePageChange(turnedCount);
        }
      };

      // Initialize exact starting pose before ScrollTrigger ticks
      applyBookState(0);

      const proxy = { time: 0 };
      const masterTl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: () =>
            `+=${Math.max(window.innerHeight * 0.72, 460) * turnCount}`,
          pin: true,
          scrub: 0.4,
          anticipatePin: 1,
          invalidateOnRefresh: true,
        },
      });

      masterTl.to(proxy, {
        time: totalDuration,
        duration: totalDuration,
        ease: 'none',
        onUpdate: () => applyBookState(proxy.time),
      });

      scrollToSpreadRef.current = (index: number) => {
        const st = masterTl.scrollTrigger;
        if (!st) return;
        const clampedIndex = clamp(index, 0, pageCount - 1);
        const progress = spreadProgressTargets[clampedIndex] ?? 0;
        const targetY = st.start + progress * (st.end - st.start);
        window.scrollTo({ top: targetY, behavior: 'smooth' });
      };

      ScrollTrigger.refresh();
    }, sectionRef);

    let fontsCancelled = false;
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!fontsCancelled) {
          ScrollTrigger.refresh();
        }
      });
    }

    return () => {
      fontsCancelled = true;
      scrollToSpreadRef.current = null;
      ctx.revert();
    };
  }, [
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
    pageCount,
    isDesktopSpread,
    prefersReducedMotion,
    onActivePageChange,
  ]);
};
