'use client';

import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { CHAPTERS, SELFIE_BOOTH_POS } from '@/data/portfolioData';
import { getRoadMask, getTerrainHeight, seededRandom } from '@/lib/worldTerrain';
import { sharedWindUniforms } from './WindController';

// GPU-animated curved meadow grass field (1 single draw call!)
// - Multi-segment blades bend quadratically near the tips while roots stay firmly grounded.
// - Per-instance random phase, height, orientation, stiffness & 5-shade lush green variation.
// - Smooth traveling wind gusts synchronized with WindController.
// - Real-time player proximity parting & gentle rebound!

const GRASS_VERTEX = /* glsl */ `
  uniform float uTime;
  uniform vec2 uWindDir;
  uniform float uWindStrength;
  uniform float uGust;
  uniform vec3 uPlayerPos;

  attribute vec3 aOffset;
  attribute float aScale;
  attribute float aRotation;
  attribute float aPhase;
  attribute float aFlex;
  attribute vec3 aColor;

  varying float vHeight;
  varying vec3 vColor;
  varying float vGust;

  void main() {
    float h = clamp(position.y, 0.0, 1.0);
    vHeight = h;
    vColor = aColor;
    vGust = uGust;

    // Distance-based gentle shrink so far horizon blades stay soft across the expanded valley
    float camDist = length(aOffset - cameraPosition);
    float distFade = smoothstep(140.0, 82.0, camDist);

    // Rotate local blade cluster
    float c = cos(aRotation);
    float s = sin(aRotation);
    vec3 localPos = position * vec3(aScale * 0.96, aScale * 1.12 * distFade, aScale * 0.96);
    vec3 rotated = vec3(
      localPos.x * c - localPos.z * s,
      localPos.y,
      localPos.x * s + localPos.z * c
    );

    vec3 worldBase = aOffset;

    // Layered traveling wind waves matching global WindController direction
    float proj = dot(worldBase.xz, uWindDir);
    float waveA = sin(uTime * (1.85 + aFlex * 0.45) - proj * 0.14 + aPhase);
    float waveB = sin(uTime * 3.4 - proj * 0.27 + aPhase * 1.9 + worldBase.x * 0.18);
    float gustWave = (sin(uTime * 1.65 - proj * 0.085) * 0.5 + 0.5) * uGust;

    float swayAmt = (waveA * 0.22 + waveB * 0.08 + gustWave * 0.44 + uWindStrength * 0.24) * aFlex * distFade;
    float bend = h * h; // roots fixed, tips bend smoothly!

    vec2 disp = uWindDir * swayAmt * bend;
    vec2 perp = vec2(-uWindDir.y, uWindDir.x);
    disp += perp * sin(uTime * 2.7 + aPhase * 2.3) * (0.045 + uGust * 0.075) * bend * distFade;

    // Player-proximity parting! Grass smoothly bends away as character walks through
    vec2 toBlade = worldBase.xz - uPlayerPos.xz;
    float distToPlayer = length(toBlade);
    if (distToPlayer < 2.6) {
      float push = smoothstep(2.6, 0.35, distToPlayer);
      vec2 pushDir = distToPlayer > 0.01 ? toBlade / distToPlayer : vec2(1.0, 0.0);
      disp += pushDir * push * 0.72 * h;
      rotated.y *= (1.0 - push * 0.32 * h);
    }

    vec3 finalWorld = worldBase + rotated + vec3(disp.x, -length(disp) * 0.18 * bend, disp.y);
    gl_Position = projectionMatrix * viewMatrix * vec4(finalWorld, 1.0);
  }
`;

const GRASS_FRAGMENT = /* glsl */ `
  varying float vHeight;
  varying vec3 vColor;
  varying float vGust;

  void main() {
    // Grounded root ambient occlusion fading to sunlit fresh blade tip!
    vec3 rootCol = vColor * 0.48;
    vec3 tipCol = vColor * (1.18 + vGust * 0.12) + vec3(0.05, 0.08, 0.01) * vHeight;
    vec3 col = mix(rootCol, tipCol, smoothstep(0.0, 0.92, vHeight));
    gl_FragColor = vec4(col, 1.0);
  }
`;

// Build one curved 4-blade meadow tuft (3 vertical segments per blade for smooth quadratic bending!)
function buildGrassTuftGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  const blades = 4;
  const segments = 3;

  for (let b = 0; b < blades; b++) {
    const angle = (b / blades) * Math.PI * 2 + (b % 2) * 0.35;
    const rad = 0.09;
    const bx = Math.cos(angle) * rad;
    const bz = Math.sin(angle) * rad;
    const sideX = -Math.sin(angle);
    const sideZ = Math.cos(angle);
    const leanX = Math.cos(angle) * 0.18;
    const leanZ = Math.sin(angle) * 0.18;
    const baseW = 0.095;
    const bladeH = 0.78 + (b % 2) * 0.24;

    for (let s = 0; s < segments; s++) {
      const t0 = s / segments;
      const t1 = (s + 1) / segments;
      const w0 = baseW * (1 - t0 * 0.92);
      const w1 = baseW * (1 - t1 * 0.92);
      const x0 = bx + leanX * t0 * t0;
      const z0 = bz + leanZ * t0 * t0;
      const x1 = bx + leanX * t1 * t1;
      const z1 = bz + leanZ * t1 * t1;
      const y0 = t0 * bladeH;
      const y1 = t1 * bladeH;

      // Quad (or tapered tip triangle)
      positions.push(
        x0 - sideX * w0, y0, z0 - sideZ * w0,
        x0 + sideX * w0, y0, z0 + sideZ * w0,
        x1 - sideX * w1, y1, z1 - sideZ * w1,

        x0 + sideX * w0, y0, z0 + sideZ * w0,
        x1 + sideX * w1, y1, z1 + sideZ * w1,
        x1 - sideX * w1, y1, z1 - sideZ * w1
      );
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}

export function AnimatedGrass({ isMobile }: { isMobile: boolean }) {
  const count = isMobile ? 2800 : 8800;

  const { geometry, material } = useMemo(() => {
    const baseGeo = buildGrassTuftGeometry();
    const instGeo = new THREE.InstancedBufferGeometry();
    instGeo.index = baseGeo.index;
    instGeo.setAttribute('position', baseGeo.attributes.position);
    instGeo.instanceCount = count;

    const offsets = new Float32Array(count * 3);
    const scales = new Float32Array(count);
    const rotations = new Float32Array(count);
    const phases = new Float32Array(count);
    const flexes = new Float32Array(count);
    const colors = new Float32Array(count * 3);

    const rand = seededRandom(4050);
    const palette = [
      new THREE.Color('#3f8f24'),
      new THREE.Color('#53a72b'),
      new THREE.Color('#66ba33'),
      new THREE.Color('#78c63b'),
      new THREE.Color('#8ad145'),
    ];
    const tmpCol = new THREE.Color();

    let placed = 0;
    let tries = 0;
    while (placed < count && tries < count * 8) {
      tries++;
      // Denser near Spawn & central valley, extending cleanly across the 440x440 expanded world!
      const near = placed < count * 0.42;
      const spread = near ? 120 : 300;
      const x = (rand() - 0.5) * spread;
      const z = (rand() - 0.5) * spread + (near ? 8 : -28);

      // Keep dirt road & building footprints strictly clean, allow cozy shoulder tufts!
      const rm = getRoadMask(x, z);
      if (rm > 0.14) continue;
      if (Math.hypot(x - SELFIE_BOOTH_POS[0], z - SELFIE_BOOTH_POS[1]) < 4.2) continue;
      if (Math.hypot(x - -20, z - 22) < 6.8) continue;
      if (CHAPTERS.some((ch) => Math.hypot(x - ch.position[0], z - ch.position[1]) < 7.2)) continue;

      const y = getTerrainHeight(x, z);
      if (y > 11.5) continue;

      offsets[placed * 3] = x;
      offsets[placed * 3 + 1] = y - 0.03;
      offsets[placed * 3 + 2] = z;

      // Taller tufts along edges, varied heights across meadow
      const edgeBoost = rm > 0.05 && rm <= 0.24 ? 1.24 : 1.0;
      scales[placed] = (0.68 + rand() * 0.85) * edgeBoost;
      rotations[placed] = rand() * Math.PI * 2;
      phases[placed] = rand() * Math.PI * 2;
      flexes[placed] = 0.72 + rand() * 0.65;

      tmpCol.copy(palette[Math.floor(rand() * palette.length)]);
      // Subtle sun-warmed variation patches across valley
      const patch = Math.sin(x * 0.09) * Math.cos(z * 0.09) * 0.08;
      tmpCol.offsetHSL(patch * 0.15, 0, patch * 0.5);
      colors[placed * 3] = tmpCol.r;
      colors[placed * 3 + 1] = tmpCol.g;
      colors[placed * 3 + 2] = tmpCol.b;

      placed++;
    }

    instGeo.instanceCount = placed;
    instGeo.setAttribute('aOffset', new THREE.InstancedBufferAttribute(offsets, 3));
    instGeo.setAttribute('aScale', new THREE.InstancedBufferAttribute(scales, 1));
    instGeo.setAttribute('aRotation', new THREE.InstancedBufferAttribute(rotations, 1));
    instGeo.setAttribute('aPhase', new THREE.InstancedBufferAttribute(phases, 1));
    instGeo.setAttribute('aFlex', new THREE.InstancedBufferAttribute(flexes, 1));
    instGeo.setAttribute('aColor', new THREE.InstancedBufferAttribute(colors, 3));
    // Large bounding sphere so frustum culling never drops waving grass near edges
    instGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 4, -28), 220);

    const mat = new THREE.ShaderMaterial({
      uniforms: sharedWindUniforms,
      vertexShader: GRASS_VERTEX,
      fragmentShader: GRASS_FRAGMENT,
      side: THREE.DoubleSide,
    });

    baseGeo.dispose();
    return { geometry: instGeo, material: mat };
  }, [count]);

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  return <mesh geometry={geometry} material={material} frustumCulled={false} />;
}
