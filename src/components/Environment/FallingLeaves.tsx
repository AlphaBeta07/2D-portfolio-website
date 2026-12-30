'use client';

import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getTerrainHeight, seededRandom } from '@/lib/worldTerrain';
import { livePlayer, usePortfolioStore } from '@/store/usePortfolioStore';
import { windController } from './WindController';

// Atmospheric falling & fluttering leaves system!
// Multi-shape/color leaves (cherry petals, golden birch leaves, lush oak leaves) detach, tumble on 3 axes,
// ride gusts horizontally across the road, settle gently, and recycle cleanly around the player.

interface LeafState {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  rz: number;
  spinX: number;
  spinY: number;
  spinZ: number;
  scaleX: number;
  scaleY: number;
  phase: number;
  settleTimer: number;
}

function buildLeafGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.5);
  shape.quadraticCurveTo(0.42, -0.1, 0, 0.5);
  shape.quadraticCurveTo(-0.42, -0.1, 0, -0.5);
  return new THREE.ShapeGeometry(shape, 4);
}

export function FallingLeaves({ isMobile }: { isMobile: boolean }) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const count = isMobile ? 42 : 96;
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const leafGeo = useMemo(() => buildLeafGeometry(), []);

  const { leaves, colors } = useMemo(() => {
    const rand = seededRandom(9001);
    const palette = ['#ef4444', '#fb7185', '#e5da2e', '#facc15', '#5eb835', '#f97316'];
    const arr: LeafState[] = [];
    const cols: THREE.Color[] = [];

    for (let i = 0; i < count; i++) {
      const px = (rand() - 0.5) * 44;
      const pz = (rand() - 0.5) * 44 + 24;
      arr.push({
        x: px,
        y: 2.0 + rand() * 8.5,
        z: pz,
        vx: 0,
        vy: -(0.55 + rand() * 0.65),
        vz: 0,
        rx: rand() * Math.PI,
        ry: rand() * Math.PI,
        rz: rand() * Math.PI,
        spinX: (rand() - 0.5) * 3.2,
        spinY: (rand() - 0.5) * 2.8,
        spinZ: (rand() - 0.5) * 3.5,
        scaleX: (0.12 + rand() * 0.14) * (i % 3 === 0 ? 1.35 : i % 3 === 1 ? 0.72 : 1.0),
        scaleY: (0.12 + rand() * 0.14) * (i % 3 === 1 ? 1.3 : 1.0),
        phase: rand() * Math.PI * 2,
        settleTimer: 0,
      });
      cols.push(new THREE.Color(palette[Math.floor(rand() * palette.length)]));
    }
    return { leaves: arr, colors: cols };
  }, [count]);

  useEffect(() => {
    const mesh = meshRef.current;
    if (mesh) {
      colors.forEach((c, i) => mesh.setColorAt(i, c));
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
    return () => leafGeo.dispose();
  }, [colors, leafGeo]);

  useFrame((_, rawDelta) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const store = usePortfolioStore.getState();
    if (store.scrapbookOpen || store.selfieBoothOpen) return;

    const delta = Math.min(rawDelta, 0.05);
    const t = windController.time;
    const wdx = windController.dirX;
    const wdz = windController.dirZ;

    for (let i = 0; i < count; i++) {
      const lf = leaves[i];
      const groundY = getTerrainHeight(lf.x, lf.z) + 0.06;

      if (lf.y <= groundY) {
        lf.settleTimer += delta;
        // Occasional strong gust lifts settled leaves briefly back up!
        if (windController.gust > 0.55 && (i % 3 === 0)) {
          lf.y = groundY + 0.3;
          lf.settleTimer = 0;
        }
        if (lf.settleTimer > 2.2) {
          // Respawn overhead inside local forest canopy around player
          lf.x = livePlayer.x + (Math.random() - 0.5) * 42 - wdx * 8;
          lf.z = livePlayer.z + (Math.random() - 0.5) * 42 - wdz * 8;
          lf.y = getTerrainHeight(lf.x, lf.z) + 5.8 + Math.random() * 5.2;
          lf.settleTimer = 0;
        }
      } else {
        const localWind = windController.sampleLocalStrength(lf.x, lf.z);
        // Fluttering horizontal & vertical irregular motion
        const flutterSide = Math.sin(t * 2.4 + lf.phase) * 0.85;
        const targetVx = wdx * localWind * 4.2 + -wdz * flutterSide;
        const targetVz = wdz * localWind * 4.2 + wdx * flutterSide;
        lf.vx += (targetVx - lf.vx) * (1 - Math.exp(-delta * 2.6));
        lf.vz += (targetVz - lf.vz) * (1 - Math.exp(-delta * 2.6));

        const lift = Math.max(-0.25, Math.sin(t * 3.1 + lf.phase * 1.7) * 0.28 + windController.gust * 0.22);
        lf.x += lf.vx * delta;
        lf.z += lf.vz * delta;
        lf.y += (lf.vy + lift) * delta;

        lf.rx += lf.spinX * delta * (0.8 + localWind * 0.9);
        lf.ry += lf.spinY * delta * (0.8 + localWind * 0.7);
        lf.rz += lf.spinZ * delta * (0.8 + localWind * 0.8);

        // Keep leaves gathered smoothly around player as they explore the 192m valley
        if (Math.hypot(lf.x - livePlayer.x, lf.z - livePlayer.z) > 28) {
          lf.x = livePlayer.x + (Math.random() - 0.5) * 34 - wdx * 10;
          lf.z = livePlayer.z + (Math.random() - 0.5) * 34 - wdz * 10;
          lf.y = getTerrainHeight(lf.x, lf.z) + 4.5 + Math.random() * 5.5;
        }
      }

      dummy.position.set(lf.x, Math.max(groundY, lf.y), lf.z);
      dummy.rotation.set(lf.rx, lf.ry, lf.rz);
      dummy.scale.set(lf.scaleX, lf.scaleY, lf.scaleX);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }

    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} geometry={leafGeo} args={[undefined, undefined, count]} frustumCulled={false}>
      <meshBasicMaterial side={THREE.DoubleSide} transparent opacity={0.9} />
    </instancedMesh>
  );
}
