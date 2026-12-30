'use client';

import React, { Component, useEffect, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { livePlayer, usePortfolioStore } from '@/store/usePortfolioStore';
import { audioEngine } from '@/lib/audioEngine';
import { TerrainAndFoliage } from './TerrainAndFoliage';
import { ChapterDioramas } from './ChapterDioramas';
import { GuidingWind } from './GuidingWind';
import { Player } from './Player';
import { CameraController } from './CameraController';
import { ColorRestorePass } from './ColorRestorePass';
import { WindAudio } from '@/components/Environment/WindAudio';
import { EnvironmentLighting } from '@/components/Environment/EnvironmentLighting';
import { AnimatedGrass } from '@/components/Environment/AnimatedGrass';
import { AnimatedTrees } from '@/components/Environment/AnimatedTrees';
import { AnimatedBushes } from '@/components/Environment/AnimatedBushes';
import { FallingLeaves } from '@/components/Environment/FallingLeaves';
import { EnvironmentalParticles } from '@/components/Environment/EnvironmentalParticles';

interface ErrorState {
  hasError: boolean;
}

class WebGLErrorBoundary extends Component<{ children: React.ReactNode }, ErrorState> {
  state: ErrorState = { hasError: false };
  static getDerivedStateFromError(): ErrorState {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="fixed inset-0 flex flex-col items-center justify-center bg-[#0a0a0c] text-white p-6 text-center z-0">
          <h2 className="font-display text-2xl font-bold mb-2">WebGL Rendering Unavailable</h2>
          <p className="font-note text-neutral-300 max-w-md mb-6">
            Your browser or device could not initialize the 3D scene. Visit the original Simple UI portfolio instead.
          </p>
          <a
            href="/simple"
            className="font-display uppercase tracking-wider text-sm px-5 py-2.5 bg-white text-black font-bold border border-white cursor-pointer"
          >
            Open Simple UI →
          </a>
        </div>
      );
    }
    return this.props.children;
  }
}

function SceneReadyReporter() {
  const setLoadingStage = usePortfolioStore((s) => s.setLoadingStage);
  const setLoadProgress = usePortfolioStore((s) => s.setLoadProgress);
  const setAssetsReady = usePortfolioStore((s) => s.setAssetsReady);
  const setLoadError = usePortfolioStore((s) => s.setLoadError);
  const enterWorld = usePortfolioStore((s) => s.enterWorld);

  useEffect(() => {
    let mounted = true;
    let readyTimer: ReturnType<typeof setTimeout> | null = null;

    const runInit = async () => {
      try {
        // Stage 1: INITIALIZING (verify store, WebGL & terrain/collider modules)
        setLoadingStage('INITIALIZING', 'INITIALIZING', 8);
        await new Promise((r) => requestAnimationFrame(() => r(undefined)));
        if (!mounted) return;
        livePlayer.sceneReadyFlags.terrainReady = true;
        livePlayer.sceneReadyFlags.playerReady = true;
        livePlayer.sceneReadyFlags.cameraReady = true;

        // Stage 2: LOADING_ASSETS (real image texture preloading)
        setLoadingStage('LOADING_ASSETS', 'LOADING ASSETS', 16);
        const essentialUrls = ['/threadcountymain.png', '/punebus1.png', '/camassis1.png', '/notespathvmain.png', '/profile.jpg'];
        let loaded = 0;
        let failedCount = 0;
        await Promise.all(
          essentialUrls.map(
            (u) =>
              new Promise<void>((resolve) => {
                const img = new Image();
                img.onload = () => {
                  loaded++;
                  if (mounted) {
                    setLoadProgress(16 + Math.round((loaded / essentialUrls.length) * 52), 'LOADING ASSETS');
                  }
                  resolve();
                };
                img.onerror = () => {
                  loaded++;
                  failedCount++;
                  if (mounted) {
                    setLoadProgress(16 + Math.round((loaded / essentialUrls.length) * 52), 'LOADING ASSETS');
                  }
                  resolve();
                };
                img.src = u;
              })
          )
        );
        if (!mounted) return;
        if (failedCount === essentialUrls.length) {
          setLoadError('Essential visual assets failed to load. Please check your connection and retry.');
          return;
        }

        // Stage 3: PREPARING_SCENE (fonts + shader compilation + wait for FIRST valid WebGL world frame!)
        setLoadingStage('PREPARING_SCENE', 'PREPARING SCENE', 76);
        if (typeof document !== 'undefined' && document.fonts) {
          await document.fonts.ready.catch(() => undefined);
        }
        if (!mounted) return;
        setLoadProgress(88, 'PREPARING SCENE');

        // Wait until ColorRestorePass confirms shader compiled AND at least 1 real world frame rendered
        const waitStart = performance.now();
        while (mounted && !livePlayer.sceneReadyFlags.firstFrameRendered) {
          if (performance.now() - waitStart > 12000) {
            setLoadError('3D scene initialization timed out. Retry to reinitialize WebGL.');
            return;
          }
          await new Promise((r) => setTimeout(r, 40));
        }
        if (!mounted) return;

        // Guarantee one additional compositor paint frame behind the overlay before revealing
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(undefined))));
        if (!mounted) return;

        // Stage 4: READY — progress hits 100%, briefly show READY TO EXPLORE (~650ms), then AUTO-ENTER!
        setAssetsReady(true);
        setLoadingStage('READY', 'READY TO EXPLORE', 100);

        readyTimer = setTimeout(() => {
          if (!mounted) return;
          // Stage 5: ENTERING_WORLD -> triggers smooth mosaic dissolve radiating from samurai!
          enterWorld();
        }, 650);
      } catch {
        if (mounted) {
          setLoadError('Failed to initialize the 3D scene. Please retry.');
        }
      }
    };

    runInit();
    return () => {
      mounted = false;
      if (readyTimer) clearTimeout(readyTimer);
    };
    // Run exactly once per loadAttempt (keyed on parent) so stage updates never cancel this effect!
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return null;
}

export function World() {
  const [isMobile, setIsMobile] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const setIsTouchDevice = usePortfolioStore((s) => s.setIsTouchDevice);
  const loadAttempt = usePortfolioStore((s) => s.loadAttempt);

  useEffect(() => {
    const mobile = window.innerWidth < 768 || 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    setIsMobile(mobile);
    setIsTouchDevice(mobile);
    const onResize = () => {
      const m = window.innerWidth < 768 || navigator.maxTouchPoints > 0;
      setIsMobile(m);
      setIsTouchDevice(m);
    };
    window.addEventListener('resize', onResize);
    // Since there is no Enter World button, unlock ambient audio cleanly on first real pointer gesture
    const onFirstPointer = () => {
      audioEngine.unlockAndStartAmbience();
    };
    window.addEventListener('pointerdown', onFirstPointer, { once: true, passive: true });
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointerdown', onFirstPointer);
    };
  }, [setIsTouchDevice]);

  if (contextLost) {
    return (
      <div className="fixed inset-0 flex flex-col items-center justify-center bg-black text-white p-6 text-center">
        <p className="font-display text-lg mb-4">3D context was interrupted.</p>
        <button
          onClick={() => window.location.reload()}
          className="font-display uppercase px-4 py-2 border border-white text-sm cursor-pointer"
        >
          Reload World
        </button>
      </div>
    );
  }

  return (
    <WebGLErrorBoundary>
      <div className="fixed inset-0 z-0 bg-black">
        <Canvas
          shadows={isMobile ? 'basic' : 'percentage'}
          dpr={isMobile ? [1, 1.4] : [1, 2]}
          camera={{ position: [0, 4.54, 42.7], fov: 50, near: 0.25, far: 360 }}
          gl={{
            antialias: !isMobile,
            powerPreference: 'high-performance',
            preserveDrawingBuffer: true,
          }}
          onCreated={({ gl }) => {
            gl.domElement.addEventListener('webglcontextlost', (e) => {
              e.preventDefault();
              setContextLost(true);
            });
          }}
        >
          <EnvironmentLighting isMobile={isMobile} />
          <WindAudio />

          <TerrainAndFoliage isMobile={isMobile} />
          <AnimatedGrass isMobile={isMobile} />
          <AnimatedBushes isMobile={isMobile} />
          <AnimatedTrees isMobile={isMobile} />
          <FallingLeaves isMobile={isMobile} />
          <EnvironmentalParticles isMobile={isMobile} />
          <ChapterDioramas />
          <GuidingWind />
          <Player />
          <CameraController />
          <ColorRestorePass />
          <SceneReadyReporter key={loadAttempt} />
        </Canvas>
      </div>
    </WebGLErrorBoundary>
  );
}
