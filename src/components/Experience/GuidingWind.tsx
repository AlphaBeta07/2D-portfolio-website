'use client';

import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { livePlayer, usePortfolioStore } from '@/store/usePortfolioStore';
import { seededRandom } from '@/lib/worldTerrain';
import { windController } from '@/components/Environment/WindController';

// Tapered Ghost-of-Tsushima guiding wind ribbons synchronized directly to the global WindController!
// (Falling leaves & pollen motes now live in Environment/FallingLeaves & EnvironmentalParticles.)

const STREAK_COUNT = 12;

function makeTaperedStreakTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 16;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 256, 0);
  grad.addColorStop(0, 'rgba(255,255,255,0)');
  grad.addColorStop(0.28, 'rgba(255,255,255,0.65)');
  grad.addColorStop(0.5, 'rgba(255,255,255,0.95)');
  grad.addColorStop(0.76, 'rgba(255,255,255,0.35)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, 8);
  ctx.quadraticCurveTo(128, 1, 256, 8);
  ctx.quadraticCurveTo(128, 15, 0, 8);
  ctx.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

export function GuidingWind() {
  const streakGroup = useRef<THREE.Group>(null);
  const streakTex = useMemo(() => makeTaperedStreakTexture(), []);
  useEffect(() => () => streakTex.dispose(), [streakTex]);

  const streaks = useMemo(() => {
    const rand = seededRandom(2026);
    return Array.from({ length: STREAK_COUNT }, () => ({
      offsetSide: (rand() - 0.5) * 30,
      height: 1.6 + rand() * 4.8,
      phase: rand() * 36,
      speed: 7 + rand() * 5.5,
      length: 3.6 + rand() * 4.4,
    }));
  }, []);

  useFrame(() => {
    const store = usePortfolioStore.getState();
    if (store.scrapbookOpen || store.selfieBoothOpen) return;

    const t = windController.time;
    const dx = windController.dirX;
    const dz = windController.dirZ;
    const windAngle = Math.atan2(dx, dz);
    const perpX = -dz;
    const perpZ = dx;
    const speedMul = 0.78 + windController.strength * 0.95;

    if (streakGroup.current) {
      streakGroup.current.children.forEach((child, i) => {
        const s = streaks[i];
        const progress = ((t * s.speed * speedMul + s.phase) % 40) - 18;
        const px = livePlayer.x + dx * progress + perpX * s.offsetSide;
        const pz = livePlayer.z + dz * progress + perpZ * s.offsetSide;
        const py = livePlayer.y + s.height + Math.sin(t * 2 + s.phase) * 0.32;
        child.position.set(px, py, pz);
        child.rotation.set(0, windAngle + Math.PI / 2, 0);
        const fade = Math.sin(Math.max(0, Math.min(1, (progress + 18) / 40)) * Math.PI);
        child.scale.set(
          s.length * (0.65 + fade * 0.55) * (0.9 + windController.gust * 0.6),
          0.12 + windController.gust * 0.05,
          1
        );
      });
    }
  });

  return (
    <group ref={streakGroup}>
      {streaks.map((_, i) => (
        <mesh key={i}>
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial
            map={streakTex}
            transparent
            opacity={0.34}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      ))}
    </group>
  );
}
