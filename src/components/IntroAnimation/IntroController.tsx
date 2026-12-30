'use client';

import { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { livePlayer, usePortfolioStore } from '@/store/usePortfolioStore';
import { audioEngine } from '@/lib/audioEngine';
import { INTRO_TIMING, easeIntroBurst, introState } from './TransitionManager';

/**
 * Updates introState each frame with zero React rerenders:
 * - Tracks the real projected screen UV of Anish's samurai torso (uOrigin)
 * - Drives the rising monochrome ASCII wave during loading (never outruns real asset readiness!)
 * - Holds briefly at 100% live ASCII, then triggers enterWorld() automatically
 * - Drives the 4-stage radial colour burst & dissolving ASCII speckles during revealing
 * - Transitions cleanly into 'world' once every pixel across every viewport corner is pure 3D colour
 */
export function IntroController() {
  const { camera } = useThree();
  const projVecRef = useRef(new THREE.Vector3());

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const store = usePortfolioStore.getState();

    // Smoothly bloom ambient soundtrack warmth across loading -> revealing -> world (never restarts!)
    audioEngine.setMusicMood(store.phase);

    // Always project actual samurai center while intro is active (matches desktop, ultrawide & mobile!)
    if (store.phase === 'loading' || store.phase === 'revealing') {
      camera.updateMatrixWorld();
      projVecRef.current.set(livePlayer.x, livePlayer.y + 1.48, livePlayer.z).project(camera);
      introState.originX = THREE.MathUtils.clamp(projVecRef.current.x * 0.5 + 0.5, 0.15, 0.85);
      introState.originY = THREE.MathUtils.clamp(projVecRef.current.y * 0.5 + 0.5, 0.15, 0.85);
    }

    if (store.phase === 'loading') {
      introState.introActive = true;
      introState.reveal = 0;
      introState.hudOpacity = 0;

      // Wait until the first real WebGL scene frame has rendered before climbing the ASCII wave
      if (!livePlayer.sceneReadyFlags.firstFrameRendered) {
        introState.displayPct = Math.min(store.loadProgress, 20);
        return;
      }

      if (introState.firstFrameAt === 0) {
        introState.firstFrameAt = performance.now();
      }

      // Advance the rising wave gracefully (~2.65s full climb), never surpassing real readiness!
      const maxAllowed = store.assetsReady ? 1.0 : Math.max(0.08, store.loadProgress / 100);
      if (introState.loadWave < maxAllowed) {
        const riseRate = 1.0 / INTRO_TIMING.WAVE_RISE_SEC;
        introState.loadWave = Math.min(maxAllowed, introState.loadWave + riseRate * delta);
      }

      introState.displayPct = Math.round(introState.loadWave * 100);

      // Once wave reaches 100% AND real assets are verified ready, hold briefly then auto-enter!
      if (store.assetsReady && introState.loadWave >= 0.999) {
        introState.loadWave = 1.0;
        introState.displayPct = 100;
        introState.holdTimer += delta;
        if (introState.holdTimer >= INTRO_TIMING.HOLD_FULL_ASCII_SEC) {
          introState.elapsedBurst = 0;
          store.enterWorld();
        }
      }
      return;
    }

    if (store.phase === 'revealing') {
      introState.introActive = true;
      introState.loadWave = 1.0;
      introState.displayPct = 100;
      introState.elapsedBurst += delta;

      const linearT = Math.min(1, introState.elapsedBurst / INTRO_TIMING.BURST_SEC);
      introState.reveal = easeIntroBurst(linearT);

      if (linearT >= 1) {
        introState.reveal = 1;
        introState.introActive = false;
        store.setPhase('world');
      }
      return;
    }

    // Gameplay phase — pure 3D world with smooth HUD fade-in
    introState.introActive = false;
    introState.reveal = 1;
    introState.loadWave = 1;
    introState.hudOpacity = Math.min(1, introState.hudOpacity + delta * 2.4);
  });

  return null;
}
