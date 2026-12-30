// Central frame-rate-independent timeline controller for the pranaybisht.com-inspired intro sequence.
// Runs in mutable state updated from R3F useFrame to avoid triggering 60fps React rerenders.

export const INTRO_TIMING = {
  // Exact pacing matched against Screen_Recording_2026-12-31_012429.mp4 (~6.0-6.5s total)
  WAVE_RISE_SEC: 2.65,       // Phase 1: rising monochrome ASCII wave climbs 0% -> 100% over real 3D world
  HOLD_FULL_ASCII_SEC: 0.42, // Brief crisp 100% monochrome ASCII hold before colour spark
  BURST_SEC: 2.95,           // Phases 2-4: character spark -> coloured blocks -> dissolving speckles -> pure world
};

export interface IntroRuntimeState {
  loadWave: number;       // 0..1 vertical ASCII wave height
  displayPct: number;     // 0..100 bottom-left monospace progress readout synchronized with loadWave & real assets
  reveal: number;         // 0..1 radial burst progress around character
  introActive: boolean;   // true while ASCII/scanline/speckle shader is active
  elapsedBurst: number;   // seconds spent inside 'revealing'
  holdTimer: number;      // seconds spent holding at 100% before firing enterWorld()
  originX: number;        // projected samurai center UV x (0..1)
  originY: number;        // projected samurai center UV y (0..1)
  firstFrameAt: number;   // timestamp when first real 3D frame rendered
  hudOpacity: number;     // 0..1 smooth HUD fade-in once world reveal finishes
}

export const introState: IntroRuntimeState = {
  loadWave: 0.04,
  displayPct: 0,
  reveal: 0,
  introActive: true,
  elapsedBurst: 0,
  holdTimer: 0,
  originX: 0.5,
  originY: 0.38,
  firstFrameAt: 0,
  hudOpacity: 0,
};

export function resetIntroState() {
  introState.loadWave = 0.04;
  introState.displayPct = 0;
  introState.reveal = 0;
  introState.introActive = true;
  introState.elapsedBurst = 0;
  introState.holdTimer = 0;
  introState.originX = 0.5;
  introState.originY = 0.38;
  introState.firstFrameAt = 0;
  introState.hudOpacity = 0;
}

/**
 * Custom easing mirroring the exact visual cadence in Screen_Recording_2026-12-31_012429.mp4:
 * - Gentle initial acceleration as the samurai sparks to life (0.00 -> 0.14)
 * - Brisk majestic sweep across meadow, road, trees, and cottage (0.14 -> 0.72)
 * - Smooth lingering tail so final dark ASCII corner speckles dissipate naturally (0.72 -> 1.00)
 */
export function easeIntroBurst(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  if (x < 0.2) {
    // Soft ease-in during hero character colour spark
    const u = x / 0.2;
    return 0.12 * u * u;
  }
  const u = (x - 0.2) / 0.8;
  const eased = 1 - Math.pow(1 - u, 1.85);
  return 0.12 + 0.88 * eased;
}
