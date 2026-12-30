'use client';

import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { CHAPTERS } from '@/data/portfolioData';
import { livePlayer, usePortfolioStore } from '@/store/usePortfolioStore';
import { seededRandom } from '@/lib/worldTerrain';

const STREAK_COUNT = 12;
const PETAL_COUNT = 26;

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
  const petalsRef = useRef<THREE.InstancedMesh>(null);
  const boostRef = useRef(0);
  const lastGustRef = useRef(0);

  const streakTex = useMemo(() => makeTaperedStreakTexture(), []);
  useEffect(() => () => streakTex.dispose(), [streakTex]);

  const streaks = useMemo(() => {
    const rand = seededRandom(2026);
    return Array.from({ length: STREAK_COUNT }, () => ({
      offsetSide: (rand() - 0.5) * 28,
      height: 1.5 + rand() * 5.0,
      phase: rand() * 34,
      speed: 8 + rand() * 6,
      length: 3.8 + rand() * 4.2,
    }));
  }, []);

  const petals = useMemo(() => {
    const rand = seededRandom(707);
    return Array.from({ length: PETAL_COUNT }, () => ({
      ox: (rand() - 0.5) * 38,
      oy: 1.1 + rand() * 6.0,
      oz: (rand() - 0.5) * 38,
      phase: rand() * Math.PI * 2,
      speed: 2.0 + rand() * 2.2,
      scale: 0.06 + rand() * 0.08,
    }));
  }, []);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const tmpDir = useMemo(() => new THREE.Vector3(), []);

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    const store = usePortfolioStore.getState();
    if (store.scrapbookOpen || store.selfieBoothOpen) return;

    if (store.windGustCounter !== lastGustRef.current) {
      lastGustRef.current = store.windGustCounter;
      boostRef.current = 1.6;
    }
    boostRef.current = Math.max(0, boostRef.current - delta * 0.85);
    const speedMul = 1 + boostRef.current;

    const targetCh = CHAPTERS.find((c) => c.id === store.activeChapterId) ?? CHAPTERS[0];
    tmpDir.set(targetCh.position[0] - livePlayer.x, 0, targetCh.position[1] - livePlayer.z);
    if (tmpDir.lengthSq() < 0.01) tmpDir.set(0, 0, -1);
    tmpDir.normalize();

    const windAngle = Math.atan2(tmpDir.x, tmpDir.z);
    const perpX = -tmpDir.z;
    const perpZ = tmpDir.x;

    if (streakGroup.current) {
      streakGroup.current.children.forEach((child, i) => {
        const s = streaks[i];
        const progress = ((t * s.speed * speedMul + s.phase) % 38) - 16;
        const px = livePlayer.x + tmpDir.x * progress + perpX * s.offsetSide;
        const pz = livePlayer.z + tmpDir.z * progress + perpZ * s.offsetSide;
        const py = livePlayer.y + s.height + Math.sin(t * 2 + s.phase) * 0.3;
        child.position.set(px, py, pz);
        child.rotation.set(0, windAngle + Math.PI / 2, 0);
        const fade = Math.sin(Math.max(0, Math.min(1, (progress + 16) / 38)) * Math.PI);
        child.scale.set(s.length * (0.7 + fade * 0.55) * (1 + boostRef.current * 0.35), 0.14, 1);
      });
    }

    if (petalsRef.current) {
      for (let i = 0; i < PETAL_COUNT; i++) {
        const p = petals[i];
        const drift = ((t * p.speed * speedMul + p.phase * 4) % 34) - 17;
        const x = livePlayer.x + p.ox + tmpDir.x * drift;
        const z = livePlayer.z + p.oz + tmpDir.z * drift;
        const y = livePlayer.y + 0.9 + ((p.oy + Math.sin(t * 1.6 + p.phase) * 0.8 + 7) % 6.2);
        dummy.position.set(x, y, z);
        dummy.rotation.set(t * 1.5 + p.phase, t * 1.9 + p.phase, t * 0.8);
        dummy.scale.set(p.scale * 1.4, p.scale * 0.75, 0.02);
        dummy.updateMatrix();
        petalsRef.current.setMatrixAt(i, dummy.matrix);
      }
      petalsRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group>
      <group ref={streakGroup}>
        {streaks.map((_, i) => (
          <mesh key={i}>
            <planeGeometry args={[1, 1]} />
            <meshBasicMaterial map={streakTex} transparent opacity={0.34} side={THREE.DoubleSide} depthWrite={false} />
          </mesh>
        ))}
      </group>
      <instancedMesh ref={petalsRef} args={[undefined, undefined, PETAL_COUNT]}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial color="#fff8f8" side={THREE.DoubleSide} transparent opacity={0.62} />
      </instancedMesh>
    </group>
  );
}
