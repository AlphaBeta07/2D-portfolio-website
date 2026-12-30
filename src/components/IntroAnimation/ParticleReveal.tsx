'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { livePlayer, usePortfolioStore } from '@/store/usePortfolioStore';
import { introState } from './TransitionManager';

// Environmental square pixel embers that rise gently around the samurai during the radial burst
// and drift softly into the valley before dissipating — complementing the GLSL ASCII-block wave
// without resembling fireworks.
const PALETTE = [
  '#6dd439', // meadow green
  '#a5e03f', // sunlit yellow-green
  '#f4cc42', // golden blossom/grass
  '#e3b469', // warm dirt road tan
  '#f06875', // cherry coral / armor red
  '#fff5d6', // warm sunlight speck
];

const PARTICLE_VERT = /* glsl */ `
  attribute float aSeed;
  attribute float aSize;
  attribute vec3 aColor;
  uniform float uReveal;
  uniform float uPixelRatio;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vColor = aColor;
    // Particles awaken around the character early (0.02), sweep outward radially, drift up & dissolve by 0.92
    float startT = aSeed * 0.18;
    float localT = clamp((uReveal - startT) / 0.72, 0.0, 1.0);

    float angle = aSeed * 6.2831853 * 3.0;
    float elev = (fract(aSeed * 13.71) - 0.25) * 1.15;
    float maxR = 2.6 + fract(aSeed * 7.33) * 11.5;
    float spread = pow(localT, 0.72) * maxR;

    vec3 displaced = position;
    displaced.x += cos(angle + localT * 0.8) * spread;
    displaced.z += sin(angle + localT * 0.8) * spread;
    displaced.y += elev * (0.4 + localT * 2.2) + sin(localT * 6.28 + aSeed * 19.0) * 0.28 + localT * 1.8;

    vec4 mvPos = modelViewMatrix * vec4(displaced, 1.0);
    gl_Position = projectionMatrix * mvPos;

    float fadeIn = smoothstep(0.0, 0.14, localT);
    float fadeOut = 1.0 - smoothstep(0.55, 1.0, localT);
    vAlpha = fadeIn * fadeOut * 0.88;

    gl_PointSize = clamp(aSize * uPixelRatio * (18.0 / max(-mvPos.z, 1.0)), 1.5, 14.0);
  }
`;

const PARTICLE_FRAG = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    if (vAlpha <= 0.01) discard;
    // Crisp square pixel tile aesthetic matching the ASCII-mosaic reveal blocks
    vec2 q = abs(gl_PointCoord - 0.5);
    if (max(q.x, q.y) > 0.46) discard;
    float rim = 1.0 - smoothstep(0.32, 0.46, max(q.x, q.y)) * 0.16;
    gl_FragColor = vec4(vColor * rim, vAlpha);
  }
`;

export function ParticleReveal({ isMobile }: { isMobile: boolean }) {
  const phase = usePortfolioStore((s) => s.phase);
  const pointsRef = useRef<THREE.Points>(null);

  const count = isMobile ? 96 : 220;

  const { geometry, material } = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const seeds = new Float32Array(count);
    const sizes = new Float32Array(count);
    const colors = new Float32Array(count * 3);
    const col = new THREE.Color();

    for (let i = 0; i < count; i++) {
      const s = (i + 0.5) / count;
      const randA = Math.sin(i * 127.1) * 43758.5453;
      const r1 = randA - Math.floor(randA);
      const randB = Math.sin(i * 311.7) * 43758.5453;
      const r2 = randB - Math.floor(randB);

      // Tight initial ring nestled around the samurai torso
      const theta = r1 * Math.PI * 2;
      const rad = 0.25 + r2 * 0.95;
      positions[i * 3] = Math.cos(theta) * rad;
      positions[i * 3 + 1] = 0.5 + ((i * 7) % 23) / 11;
      positions[i * 3 + 2] = Math.sin(theta) * rad;

      seeds[i] = s;
      sizes[i] = 2.6 + r2 * 3.8;
      col.set(PALETTE[i % PALETTE.length]);
      colors[i * 3] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;
    }

    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uReveal: { value: 0 },
        uPixelRatio: { value: Math.min(typeof window !== 'undefined' ? window.devicePixelRatio : 1, 2) },
      },
      vertexShader: PARTICLE_VERT,
      fragmentShader: PARTICLE_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
    });

    return { geometry: geo, material: mat };
  }, [count]);

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  useFrame(() => {
    const pts = pointsRef.current;
    if (!pts) return;
    if (phase !== 'revealing') {
      pts.visible = false;
      return;
    }
    pts.visible = introState.reveal > 0.01 && introState.reveal < 0.98;
    pts.position.set(livePlayer.x, livePlayer.y, livePlayer.z);
    material.uniforms.uReveal.value = introState.reveal;
  });

  if (phase === 'world') return null;

  return <points ref={pointsRef} geometry={geometry} material={material} frustumCulled={false} renderOrder={40} />;
}
