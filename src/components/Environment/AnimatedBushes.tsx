'use client';

import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { getRoadMask, getTerrainHeight, isValidPlacement, seededRandom } from '@/lib/worldTerrain';
import { getBushSprigTexture } from '@/lib/foliageTextures';
import { sharedWindUniforms } from './WindController';

// Airy radiating alpha-cutout botanical sprig bushes & swaying wildflowers!
// Replaces rock-like dodecahedron blobs with layered yellow-green & emerald leafy fans matching pranaybisht.com.

const BUSH_SPRIG_VERTEX = /* glsl */ `
  uniform float uTime;
  uniform vec2 uWindDir;
  uniform float uWindStrength;
  uniform float uGust;
  uniform vec3 uPlayerPos;

  attribute float aPhase;
  attribute vec3 aColor;
  varying vec2 vUv;
  varying vec3 vColor;

  void main() {
    vUv = uv;
    vColor = aColor;

    vec4 origin = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    float topMask = smoothstep(0.06, 0.95, uv.y);
    float proj = dot(origin.xz, uWindDir);

    float sway = (sin(uTime * 2.1 - proj * 0.14 + aPhase) * 0.14 + uWindStrength * 0.12 + uGust * 0.24) * topMask;
    float rustle = sin(uTime * 4.4 + position.x * 2.4 + aPhase) * (0.03 + uGust * 0.055) * topMask;

    vec3 disp = vec3(
      uWindDir.x * sway + rustle,
      sin(uTime * 3.0 + aPhase) * 0.025 * topMask,
      uWindDir.y * sway + rustle * 0.65
    );

    // Subtle bush parting/rustle when character brushes right past it!
    vec2 toBush = origin.xz - uPlayerPos.xz;
    float d = length(toBush);
    if (d < 2.6) {
      float push = smoothstep(2.6, 0.5, d);
      vec2 pd = d > 0.01 ? toBush / d : vec2(1.0, 0.0);
      disp.x += pd.x * push * 0.45 * topMask + sin(uTime * 10.5 + aPhase) * push * 0.07 * topMask;
      disp.z += pd.y * push * 0.45 * topMask;
    }

    vec4 worldPos = modelMatrix * instanceMatrix * vec4(position, 1.0);
    worldPos.xyz += disp;
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const BUSH_SPRIG_FRAGMENT = /* glsl */ `
  uniform sampler2D uBushMap;
  varying vec2 vUv;
  varying vec3 vColor;

  void main() {
    vec4 tex = texture2D(uBushMap, vUv);
    if (tex.a < 0.42) discard;

    // Grounded olive-shaded base grading upward into bright sunlit yellow-green/emerald tips!
    float heightShade = mix(0.46, 1.08, smoothstep(0.05, 0.92, vUv.y));
    float leafDetail = mix(0.72, 1.1, clamp((tex.r - 0.55) / 0.45, 0.0, 1.0));
    gl_FragColor = vec4(vColor * heightShade * leafDetail, 1.0);
  }
`;

const FLOWER_VERTEX = /* glsl */ `
  uniform float uTime;
  uniform vec2 uWindDir;
  uniform float uWindStrength;
  uniform float uGust;
  uniform vec3 uPlayerPos;

  attribute float aPhase;
  attribute vec3 aColor;
  varying vec3 vColor;

  void main() {
    vColor = aColor;

    vec4 origin = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    float proj = dot(origin.xz, uWindDir);
    float sway = sin(uTime * 2.4 - proj * 0.14 + aPhase) * (0.14 + uGust * 0.18) + uWindStrength * 0.15;

    vec3 disp = vec3(uWindDir.x * sway, sin(uTime * 3.2 + aPhase) * 0.04, uWindDir.y * sway);
    vec2 toFlw = origin.xz - uPlayerPos.xz;
    float d = length(toFlw);
    if (d < 2.2) {
      float p = smoothstep(2.2, 0.4, d);
      disp.xz += (d > 0.01 ? toFlw / d : vec2(1.0, 0.0)) * p * 0.35;
      disp.y -= p * 0.12;
    }

    vec4 worldPos = modelMatrix * instanceMatrix * vec4(position, 1.0);
    worldPos.xyz += disp;
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const FLOWER_FRAGMENT = /* glsl */ `
  varying vec3 vColor;
  void main() {
    gl_FragColor = vec4(vColor, 1.0);
  }
`;

// Build one radiating 3-card bush rosette (3 intersecting tilted upward sprig cards anchored at y=0)
function buildBushRosetteGeometry(): THREE.BufferGeometry {
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const cards = 3;
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const v = new THREE.Vector3();

  for (let c = 0; c < cards; c++) {
    const yaw = (c / cards) * Math.PI + (c === 1 ? 0.14 : -0.1);
    const tilt = (c - 1) * 0.16;
    e.set(tilt, yaw, 0);
    q.setFromEuler(e);
    const base = pos.length / 3;
    const w = 1.95;
    const h = 1.55;

    // 4-corner card seated cleanly into the grass (bottom at y = -0.06)
    const corners: [number, number, number, number][] = [
      [-w * 0.5, -0.06, 0, 0],
      [w * 0.5, -0.06, 1, 0],
      [-w * 0.5, h, 0, 1],
      [w * 0.5, h, 1, 1],
    ];
    corners.forEach(([lx, ly, u, vv]) => {
      v.set(lx, ly, 0).applyQuaternion(q);
      pos.push(v.x, v.y, v.z);
      uv.push(u, vv);
    });
    idx.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  return geo;
}

export function AnimatedBushes({ isMobile }: { isMobile: boolean }) {
  const bushRef = useRef<THREE.InstancedMesh>(null);
  const flowerRef = useRef<THREE.InstancedMesh>(null);
  const bushTex = useMemo(() => getBushSprigTexture(), []);
  const bushCount = isMobile ? 110 : 250;
  const flowerCount = isMobile ? 320 : 860;

  const { bushData, flowerData } = useMemo(() => {
    const rand = seededRandom(8080);
    const bd: { x: number; y: number; z: number; s: number; c: string; yaw: number }[] = [];
    const fd: { x: number; y: number; z: number; s: number; c: string }[] = [];

    // Hero foreground feathery yellow-green sprig bushes framing the spawn road (every position validated!)
    const heroBushes: [number, number, number, string][] = [
      [-9.6, 27.5, 1.18, '#dcd21e'],
      [-8.4, 22.8, 1.02, '#d5cb1a'],
      [-11.8, 22.6, 0.96, '#e2d824'],
      [7.2, 28.4, 1.12, '#e0d622'],
      [9.4, 23.2, 1.25, '#d5cb1a'],
      [7.4, 16.2, 0.98, '#dad020'],
      [-8.8, 15.2, 0.92, '#4ba032'],
      [11.2, 25.4, 0.88, '#c9c21a'],
    ];
    heroBushes.forEach(([x, z, s, c]) => {
      if (
        !isValidPlacement(x, z, 0.65 * s, {
          minRoadClearance: 5.3,
          minSpawnClearance: 7.5,
          minBoothClearance: 4.5,
          minChapterClearance: 10.0,
          staticMargin: 1.0,
          allowSpawnSightline: true,
        })
      ) {
        return;
      }
      bd.push({ x, y: getTerrainHeight(x, z), z, s, c, yaw: rand() * Math.PI * 2 });
    });

    const bushPalette = ['#dad01f', '#e2d824', '#c5bc1b', '#41962b', '#52ad36'];
    let tries = 0;
    while (bd.length < bushCount && tries < bushCount * 14) {
      tries++;
      const x = (rand() - 0.5) * 300;
      const z = (rand() - 0.5) * 300 - 28;
      const s = 0.68 + rand() * 0.62;
      if (
        !isValidPlacement(x, z, 0.65 * s, {
          minRoadClearance: 5.5,
          minSpawnClearance: 8.5,
          minBoothClearance: 4.8,
          minChapterClearance: 11.0,
          staticMargin: 1.2,
        })
      ) {
        continue;
      }
      bd.push({
        x,
        y: getTerrainHeight(x, z),
        z,
        s,
        c: bushPalette[Math.floor(rand() * bushPalette.length)],
        yaw: rand() * Math.PI * 2,
      });
    }

    const flowerPalette = ['#ffffff', '#ffffff', '#fef08a', '#bae6fd', '#fbcfe8'];
    tries = 0;
    while (fd.length < flowerCount && tries < flowerCount * 8) {
      tries++;
      const x = (rand() - 0.5) * 290;
      const z = (rand() - 0.5) * 290 - 28;
      if (getRoadMask(x, z) > 0.12) continue;
      fd.push({
        x,
        y: getTerrainHeight(x, z) + 0.34,
        z,
        s: 0.1 + rand() * 0.1,
        c: flowerPalette[Math.floor(rand() * flowerPalette.length)],
      });
    }

    return { bushData: bd, flowerData: fd };
  }, [bushCount, flowerCount]);

  const { bushGeo, bushMat, flowerGeo, flowerMat } = useMemo(() => {
    const bGeo = buildBushRosetteGeometry();
    const bPhases = new Float32Array(bushData.length);
    const bColors = new Float32Array(bushData.length * 3);
    const rand = seededRandom(321);
    const tmpCol = new THREE.Color();
    bushData.forEach((b, i) => {
      bPhases[i] = rand() * Math.PI * 2;
      tmpCol.set(b.c);
      bColors[i * 3] = tmpCol.r;
      bColors[i * 3 + 1] = tmpCol.g;
      bColors[i * 3 + 2] = tmpCol.b;
    });
    bGeo.setAttribute('aPhase', new THREE.InstancedBufferAttribute(bPhases, 1));
    bGeo.setAttribute('aColor', new THREE.InstancedBufferAttribute(bColors, 3));
    const bMat = new THREE.ShaderMaterial({
      uniforms: {
        ...sharedWindUniforms,
        uBushMap: { value: bushTex },
      },
      vertexShader: BUSH_SPRIG_VERTEX,
      fragmentShader: BUSH_SPRIG_FRAGMENT,
      side: THREE.DoubleSide,
    });

    const fGeo = new THREE.OctahedronGeometry(1, 0);
    const fPhases = new Float32Array(flowerData.length);
    const fColors = new Float32Array(flowerData.length * 3);
    flowerData.forEach((f, i) => {
      fPhases[i] = rand() * Math.PI * 2;
      tmpCol.set(f.c);
      fColors[i * 3] = tmpCol.r;
      fColors[i * 3 + 1] = tmpCol.g;
      fColors[i * 3 + 2] = tmpCol.b;
    });
    fGeo.setAttribute('aPhase', new THREE.InstancedBufferAttribute(fPhases, 1));
    fGeo.setAttribute('aColor', new THREE.InstancedBufferAttribute(fColors, 3));
    const fMat = new THREE.ShaderMaterial({
      uniforms: sharedWindUniforms,
      vertexShader: FLOWER_VERTEX,
      fragmentShader: FLOWER_FRAGMENT,
    });

    return { bushGeo: bGeo, bushMat: bMat, flowerGeo: fGeo, flowerMat: fMat };
  }, [bushData, flowerData, bushTex]);

  useEffect(() => {
    const dummy = new THREE.Object3D();

    if (bushRef.current) {
      bushData.forEach((b, i) => {
        dummy.position.set(b.x, b.y, b.z);
        dummy.rotation.set(0, b.yaw, 0);
        dummy.scale.set(b.s, b.s * (0.9 + (i % 3) * 0.12), b.s);
        dummy.updateMatrix();
        bushRef.current!.setMatrixAt(i, dummy.matrix);
      });
      bushRef.current.instanceMatrix.needsUpdate = true;
    }

    if (flowerRef.current) {
      flowerData.forEach((f, i) => {
        dummy.position.set(f.x, f.y, f.z);
        dummy.rotation.set(0, i * 0.9, 0);
        dummy.scale.setScalar(f.s);
        dummy.updateMatrix();
        flowerRef.current!.setMatrixAt(i, dummy.matrix);
      });
      flowerRef.current.instanceMatrix.needsUpdate = true;
    }

    return () => {
      bushGeo.dispose();
      bushMat.dispose();
      flowerGeo.dispose();
      flowerMat.dispose();
    };
  }, [bushData, flowerData, bushGeo, bushMat, flowerGeo, flowerMat]);

  return (
    <group>
      <instancedMesh
        ref={bushRef}
        geometry={bushGeo}
        material={bushMat}
        args={[undefined, undefined, bushData.length]}
        receiveShadow
      />
      <instancedMesh
        ref={flowerRef}
        geometry={flowerGeo}
        material={flowerMat}
        args={[undefined, undefined, flowerData.length]}
      />
    </group>
  );
}
