'use client';

import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { seededRandom } from '@/lib/worldTerrain';
import { livePlayer, usePortfolioStore } from '@/store/usePortfolioStore';
import { windController } from './WindController';

// Subtle sunlit dust motes & tiny drifting pollen specks!
// Renders in 1 GPU draw call with soft circular alpha falloff & gentle player-wake deflection.

const MOTE_VERTEX = /* glsl */ `
  attribute float aSize;
  varying float vAlpha;

  void main() {
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    float dist = -mvPos.z;
    gl_PointSize = clamp(aSize * (220.0 / max(dist, 1.0)), 1.5, 9.0);
    vAlpha = smoothstep(42.0, 12.0, dist) * 0.62;
    gl_Position = projectionMatrix * mvPos;
  }
`;

const MOTE_FRAGMENT = /* glsl */ `
  varying float vAlpha;

  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c) * 2.0;
    if (d > 1.0) discard;
    float glow = pow(1.0 - d, 1.8);
    gl_FragColor = vec4(1.0, 0.98, 0.88, glow * vAlpha);
  }
`;

export function EnvironmentalParticles({ isMobile }: { isMobile: boolean }) {
  const count = isMobile ? 75 : 155;
  const ptsRef = useRef<THREE.Points>(null);

  const { geometry, material, phases } = useMemo(() => {
    const rand = seededRandom(2027);
    const positions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const ph = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      positions[i * 3] = (rand() - 0.5) * 44;
      positions[i * 3 + 1] = 0.7 + rand() * 7.2;
      positions[i * 3 + 2] = (rand() - 0.5) * 44 + 26;
      sizes[i] = 0.55 + rand() * 1.1;
      ph[i] = rand() * Math.PI * 2;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

    const mat = new THREE.ShaderMaterial({
      vertexShader: MOTE_VERTEX,
      fragmentShader: MOTE_FRAGMENT,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    return { geometry: geo, material: mat, phases: ph };
  }, [count]);

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  useFrame((_, rawDelta) => {
    const store = usePortfolioStore.getState();
    if (store.scrapbookOpen || store.selfieBoothOpen) return;

    const delta = Math.min(rawDelta, 0.05);
    const pos = geometry.attributes.position as THREE.BufferAttribute;
    const t = windController.time;
    const wdx = windController.dirX;
    const wdz = windController.dirZ;
    const wStr = windController.strength;

    for (let i = 0; i < count; i++) {
      let x = pos.getX(i);
      let y = pos.getY(i);
      let z = pos.getZ(i);
      const p = phases[i];

      x += (wdx * wStr * 1.35 + Math.sin(t * 0.9 + p) * 0.25) * delta;
      z += (wdz * wStr * 1.35 + Math.cos(t * 0.8 + p) * 0.25) * delta;
      y += Math.sin(t * 1.1 + p * 1.7) * 0.22 * delta;

      // Subtle deflection when samurai walks right through pollen
      const dx = x - livePlayer.x;
      const dz = z - livePlayer.z;
      const d = Math.hypot(dx, dz);
      if (d < 2.2 && d > 0.01 && livePlayer.speed > 0.5) {
        const push = (2.2 - d) * 0.65 * delta;
        x += (dx / d) * push;
        z += (dz / d) * push;
      }

      // Wrap seamlessly inside moving bubble centered on player
      const relX = x - livePlayer.x;
      const relZ = z - livePlayer.z;
      if (relX > 22) x -= 44;
      else if (relX < -22) x += 44;
      if (relZ > 22) z -= 44;
      else if (relZ < -22) z += 44;
      if (y > livePlayer.y + 8.5) y = livePlayer.y + 0.8;
      if (y < livePlayer.y + 0.5) y = livePlayer.y + 7.2;

      pos.setXYZ(i, x, y, z);
    }

    pos.needsUpdate = true;
  });

  return <points ref={ptsRef} geometry={geometry} material={material} frustumCulled={false} />;
}
