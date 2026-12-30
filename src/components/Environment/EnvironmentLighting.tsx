'use client';

import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { CHAPTERS } from '@/data/portfolioData';
import { livePlayer, usePortfolioStore } from '@/store/usePortfolioStore';

// Polished stylized outdoor lighting scaled for the 440x440 expanded world:
// - Shadow frustum snaps to player's region (2m grid) so shadows stay razor-sharp 2048x2048 everywhere!
// - Extended horizon fog blends far mountain silhouettes cleanly without washing out nearby zones.

export function EnvironmentLighting({ isMobile }: { isMobile: boolean }) {
  const fogRef = useRef<THREE.Fog>(null);
  const keyLightRef = useRef<THREE.DirectionalLight>(null);
  const targetFogColorRef = useRef(new THREE.Color('#2e415e'));

  useFrame((state, rawDelta) => {
    const store = usePortfolioStore.getState();
    if (store.scrapbookOpen || store.selfieBoothOpen) return;
    const delta = Math.min(rawDelta, 0.05);

    // Keep directional shadow frustum centered near player so shadows stay crisp across all 8 areas!
    if (keyLightRef.current) {
      const snapX = Math.round(livePlayer.x / 2) * 2;
      const snapZ = Math.round(livePlayer.z / 2) * 2;
      keyLightRef.current.position.set(snapX + 52, 82, snapZ + 58);
      keyLightRef.current.target.position.set(snapX, 0, snapZ);
      keyLightRef.current.target.updateMatrixWorld();
    }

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
        minD < 56 && (nearest.id === 3 || nearest.id === 4)
          ? '#658da8'
          : minD < 56 && nearest.id === 2
            ? '#7c5d6b'
            : minD < 56 && nearest.id === 5
              ? '#7a524c'
              : minD < 56 && nearest.id === 6
                ? '#3b2452'
                : '#2e415e';

      targetFogColorRef.current.set(targetHex);
      fogRef.current.color.lerp(targetFogColorRef.current, 1 - Math.exp(-delta * 1.2));
    }
  });

  return (
    <>
      <color attach="background" args={['#0d182b']} />
      <fog ref={fogRef} attach="fog" args={['#2e415e', 110, 340]} />

      <ambientLight intensity={0.95} color="#f8fafc" />
      <hemisphereLight args={['#c8dff8', '#41652a', 0.95]} />

      <directionalLight
        ref={keyLightRef}
        position={[52, 82, 98]}
        intensity={1.75}
        color="#fff6e0"
        castShadow
        shadow-mapSize-width={isMobile ? 1024 : 2048}
        shadow-mapSize-height={isMobile ? 1024 : 2048}
        shadow-camera-left={-78}
        shadow-camera-right={78}
        shadow-camera-top={78}
        shadow-camera-bottom={-78}
        shadow-camera-near={10}
        shadow-camera-far={220}
        shadow-bias={-0.0006}
        shadow-normalBias={0.045}
      />

      <directionalLight position={[-65, 38, -72]} intensity={0.55} color="#93c5fd" />
    </>
  );
}
