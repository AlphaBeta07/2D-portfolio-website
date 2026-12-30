'use client';

import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { CHAPTERS } from '@/data/portfolioData';
import { usePortfolioStore } from '@/store/usePortfolioStore';

// Polished stylized outdoor lighting matching pranaybisht.com!
// - Warm natural sunlight key with sharp 2048x2048 shadows on RTX 4050 (1024 on mobile)
// - Cool sky / lush mossy earth hemisphere fill
// - Soft rim backlight separating bold ink outlines & foliage depth
// - Dynamic atmospheric fog gently blending horizon ridges across chapter biomes

export function EnvironmentLighting({ isMobile }: { isMobile: boolean }) {
  const fogRef = useRef<THREE.Fog>(null);
  const keyLightRef = useRef<THREE.DirectionalLight>(null);
  const targetFogColorRef = useRef(new THREE.Color('#2e415e'));

  useFrame((state, rawDelta) => {
    const store = usePortfolioStore.getState();
    if (store.scrapbookOpen || store.selfieBoothOpen) return;
    const delta = Math.min(rawDelta, 0.05);

    if (fogRef.current) {
      const cx = state.camera.position.x;
      const cz = state.camera.position.z;
      let nearest = CHAPTERS[0];
      let minD = Infinity;
      for (const ch of CHAPTERS) {
        const d = Math.hypot(cx - ch.position[0], cz - ch.position[1]);
        if (d < minD) {
          minD = d;
          nearest = ch;
        }
      }
      const targetHex =
        minD < 38 && (nearest.id === 3 || nearest.id === 4)
          ? '#658da8'
          : minD < 38 && nearest.id === 2
            ? '#7c5d6b'
            : minD < 38 && nearest.id === 5
              ? '#7a524c'
              : minD < 38 && nearest.id === 6
                ? '#3b2452'
                : '#2e415e';

      targetFogColorRef.current.set(targetHex);
      fogRef.current.color.lerp(targetFogColorRef.current, 1 - Math.exp(-delta * 1.2));
    }
  });

  return (
    <>
      <color attach="background" args={['#0d182b']} />
      <fog ref={fogRef} attach="fog" args={['#2e415e', 60, 185]} />

      <ambientLight intensity={0.95} color="#f8fafc" />
      <hemisphereLight args={['#c8dff8', '#41652a', 0.95]} />

      {/* Warm outdoor sunlight key with crisp RTX-4050-ready shadows */}
      <directionalLight
        ref={keyLightRef}
        position={[42, 66, 48]}
        intensity={1.75}
        color="#fff6e0"
        castShadow
        shadow-mapSize-width={isMobile ? 1024 : 2048}
        shadow-mapSize-height={isMobile ? 1024 : 2048}
        shadow-camera-left={-72}
        shadow-camera-right={72}
        shadow-camera-top={72}
        shadow-camera-bottom={-72}
        shadow-camera-near={8}
        shadow-camera-far={175}
        shadow-bias={-0.0006}
        shadow-normalBias={0.04}
      />

      {/* Cool rim backlight sculpting tree canopies & character silhouette */}
      <directionalLight position={[-38, 26, -46]} intensity={0.55} color="#93c5fd" />
    </>
  );
}
