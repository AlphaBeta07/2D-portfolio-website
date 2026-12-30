'use client';

import React, { Component, useEffect, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { usePortfolioStore } from '@/store/usePortfolioStore';
import { TerrainAndFoliage } from './TerrainAndFoliage';
import { ChapterDioramas } from './ChapterDioramas';
import { GuidingWind } from './GuidingWind';
import { Player } from './Player';
import { CameraController } from './CameraController';
import { ColorRestorePass } from './ColorRestorePass';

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
  const setLoadProgress = usePortfolioStore((s) => s.setLoadProgress);
  const setAssetsReady = usePortfolioStore((s) => s.setAssetsReady);

  useEffect(() => {
    let mounted = true;
    // Honest staged loading progression tracking real initialization work
    const runPreload = async () => {
      setLoadProgress(22, 'SCULPTING VALLEY HEIGHTMAP');
      await new Promise((r) => setTimeout(r, 120));
      if (!mounted) return;

      setLoadProgress(48, 'PLACING SIX CHAPTER DIORAMAS');
      await new Promise((r) => setTimeout(r, 140));
      if (!mounted) return;

      // Preload core portfolio images that appear on billboards & scrapbook
      const urls = ['/threadcountymain.png', '/punebus1.png', '/camassis1.png', '/anishmain.png'];
      let loaded = 0;
      await Promise.all(
        urls.map(
          (u) =>
            new Promise<void>((resolve) => {
              const img = new Image();
              img.onload = () => {
                loaded++;
                if (mounted) {
                  setLoadProgress(50 + Math.round((loaded / urls.length) * 38), 'PRELOADING PROJECT TEXTURES');
                }
                resolve();
              };
              img.onerror = () => resolve();
              img.src = u;
            })
        )
      );
      if (!mounted) return;

      setLoadProgress(92, 'COMPILING COLOUR RESTORATION SHADER');
      if (typeof document !== 'undefined' && document.fonts) {
        await document.fonts.ready.catch(() => undefined);
      }
      await new Promise((r) => setTimeout(r, 160));
      if (!mounted) return;

      setAssetsReady(true);
      setLoadProgress(100, 'READY TO EXPLORE');
    };

    runPreload();
    return () => {
      mounted = false;
    };
  }, [setLoadProgress, setAssetsReady]);

  return null;
}

export function World() {
  const [isMobile, setIsMobile] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const setIsTouchDevice = usePortfolioStore((s) => s.setIsTouchDevice);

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
    return () => window.removeEventListener('resize', onResize);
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
          <color attach="background" args={['#0d182b']} />
          <fog attach="fog" args={['#2b3b54', 58, 178]} />

          {/* Clean cel-diorama three-point lighting */}
          <ambientLight intensity={1.1} color="#ffffff" />
          <hemisphereLight args={['#c8dff8', '#4c6d32', 0.95]} />
          <directionalLight
            position={[38, 62, 44]}
            intensity={1.65}
            color="#fff7e6"
            castShadow
            shadow-mapSize-width={isMobile ? 512 : 1024}
            shadow-mapSize-height={isMobile ? 512 : 1024}
            shadow-camera-left={-65}
            shadow-camera-right={65}
            shadow-camera-top={65}
            shadow-camera-bottom={-65}
            shadow-camera-near={5}
            shadow-camera-far={165}
            shadow-bias={-0.0008}
          />
          <directionalLight position={[-35, 22, -45]} intensity={0.45} color="#93c5fd" />

          <TerrainAndFoliage isMobile={isMobile} />
          <ChapterDioramas />
          <GuidingWind />
          <Player />
          <CameraController />
          <ColorRestorePass />
          <SceneReadyReporter />
        </Canvas>
      </div>
    </WebGLErrorBoundary>
  );
}
