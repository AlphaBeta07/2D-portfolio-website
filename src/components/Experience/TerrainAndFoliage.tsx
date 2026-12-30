'use client';

import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  WORLD_SIZE,
  getRoadMask,
  getTerrainHeight,
  seededRandom,
} from '@/lib/worldTerrain';
import { CHAPTERS, SELFIE_BOOTH_POS } from '@/data/portfolioData';
import { usePortfolioStore } from '@/store/usePortfolioStore';
import {
  getOutlineMaterial,
  getToonGradientMap,
  makeGroundDetailTexture,
} from '@/lib/toonMaterials';

function SkyAndMountains() {
  const skyMatRef = useRef<THREE.ShaderMaterial>(null);

  const skyShader = useMemo(
    () => ({
      uniforms: {
        uTopColor: { value: new THREE.Color('#071022') },
        uMidColor: { value: new THREE.Color('#192844') },
        uHorizonColor: { value: new THREE.Color('#4a5b75') },
      },
      vertexShader: /* glsl */ `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uTopColor;
        uniform vec3 uMidColor;
        uniform vec3 uHorizonColor;
        varying vec3 vWorldPos;
        void main() {
          float h = normalize(vWorldPos).y;
          vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.25, h));
          col = mix(col, uTopColor, smoothstep(0.18, 0.72, h));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    }),
    []
  );

  // Smoothly blend sky atmosphere based on nearest chapter diorama!
  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    if (!skyMatRef.current) return;
    const camX = state.camera.position.x;
    const camZ = state.camera.position.z;
    let nearest = CHAPTERS[0];
    let minD = Infinity;
    for (const ch of CHAPTERS) {
      const d = Math.hypot(camX - ch.position[0], camZ - ch.position[1]);
      if (d < minD) {
        minD = d;
        nearest = ch;
      }
    }
    const targetMid = new THREE.Color(minD < 38 ? nearest.skyTint : '#0c1730');
    const targetTop = targetMid.clone().multiplyScalar(0.32);
    const targetHorizon = minD < 38 && (nearest.id === 3 || nearest.id === 4)
      ? new THREE.Color('#6fa3c2')
      : minD < 38 && nearest.id === 2
        ? new THREE.Color('#b67878')
        : minD < 38 && nearest.id === 5
          ? new THREE.Color('#d27d4e')
          : minD < 38 && nearest.id === 6
            ? new THREE.Color('#5a2d70')
            : new THREE.Color('#273348');

    const k = 1 - Math.exp(-delta * 1.4);
    skyMatRef.current.uniforms.uTopColor.value.lerp(targetTop, k);
    skyMatRef.current.uniforms.uMidColor.value.lerp(targetMid, k);
    skyMatRef.current.uniforms.uHorizonColor.value.lerp(targetHorizon, k);
  });

  // Ring of layered stylized mountain silhouettes framing the horizon (exact echo of pranaybisht.com!)
    const peaks = useMemo(() => {
    const rand = seededRandom(42);
    const arr: { x: number; z: number; r: number; h: number; color: string; snow: boolean }[] = [];
    const total = 34;
    for (let i = 0; i < total; i++) {
      const angle = (i / total) * Math.PI * 2;
      const dist = 94 + rand() * 22;
      const h = 28 + rand() * 32;
      const r = 24 + rand() * 14;
      arr.push({
        x: Math.cos(angle) * dist,
        z: Math.sin(angle) * dist - 16,
        r,
        h,
        color: i % 2 === 0 ? '#273144' : '#354158',
        snow: h > 48,
      });
    }
    return arr;
  }, []);

  const outlineMat = useMemo(() => getOutlineMaterial(), []);

  return (
    <>
      <mesh name="sky-dome" scale={[-1, 1, 1]}>
        <sphereGeometry args={[210, 24, 16]} />
        <shaderMaterial ref={skyMatRef} args={[skyShader]} side={THREE.BackSide} depthWrite={false} />
      </mesh>
      {peaks.map((p, i) => (
        <group key={i} position={[p.x, p.h * 0.34 - 8, p.z]}>
          <mesh>
            <coneGeometry args={[p.r, p.h, 7]} />
            <meshBasicMaterial color={p.color} />
          </mesh>
          <mesh material={outlineMat}>
            <coneGeometry args={[p.r + 0.55, p.h + 0.75, 7]} />
          </mesh>
          {p.snow && (
            <mesh position={[0, p.h * 0.34, 0]}>
              <coneGeometry args={[p.r * 0.34, p.h * 0.32, 7]} />
              <meshBasicMaterial color="#dce6f2" />
            </mesh>
          )}
        </group>
      ))}
    </>
  );
}

// Handcrafted Christmas-decorated pine tree (echoes pranaybisht.com spawn-left iconic trees!)
function DecoratedPine({ position, scale = 1 }: { position: [number, number]; scale?: number }) {
  const grad = useMemo(() => getToonGradientMap(), []);
  const outlineMat = useMemo(() => getOutlineMaterial(), []);
  const y = getTerrainHeight(position[0], position[1]);
  const baubles = useMemo(
    () => [
      { pos: [1.0, 2.3, 0.7] as [number, number, number], c: '#ef4444' },
      { pos: [-0.9, 2.6, 0.8] as [number, number, number], c: '#3b82f6' },
      { pos: [0.3, 3.6, 0.9] as [number, number, number], c: '#facc15' },
      { pos: [-0.6, 4.1, -0.5] as [number, number, number], c: '#ef4444' },
      { pos: [0.7, 3.4, -0.8] as [number, number, number], c: '#22c55e' },
      { pos: [0.0, 5.1, 0.55] as [number, number, number], c: '#3b82f6' },
    ],
    []
  );

  return (
    <group position={[position[0], y, position[1]]} scale={scale}>
      <mesh position={[0, 0.8, 0]} castShadow>
        <cylinderGeometry args={[0.25, 0.36, 1.6, 7]} />
        <meshToonMaterial color="#4a2e1b" gradientMap={grad} />
      </mesh>
      {[
        { y: 2.3, r: 2.0, h: 2.2 },
        { y: 3.7, r: 1.55, h: 2.0 },
        { y: 4.9, r: 1.1, h: 1.8 },
      ].map((tier, idx) => (
        <group key={idx} position={[0, tier.y, 0]}>
          <mesh castShadow receiveShadow>
            <coneGeometry args={[tier.r, tier.h, 8]} />
            <meshToonMaterial color={idx % 2 === 0 ? '#1b5e36' : '#247542'} gradientMap={grad} />
          </mesh>
          <mesh material={outlineMat}>
            <coneGeometry args={[tier.r + 0.08, tier.h + 0.1, 8]} />
          </mesh>
          {/* Gold tinsel ring */}
          <mesh position={[0, -tier.h * 0.25, 0]} rotation={[Math.PI / 2, 0.14, 0]}>
            <torusGeometry args={[tier.r * 0.72, 0.045, 5, 16]} />
            <meshBasicMaterial color="#facc15" />
          </mesh>
        </group>
      ))}
      {baubles.map((b, i) => (
        <mesh key={i} position={b.pos}>
          <sphereGeometry args={[0.14, 8, 8]} />
          <meshBasicMaterial color={b.c} />
        </mesh>
      ))}
      {/* Glowing star topper */}
      <mesh position={[0, 6.05, 0]}>
        <octahedronGeometry args={[0.34, 0]} />
        <meshBasicMaterial color="#fde047" />
      </mesh>
    </group>
  );
}

// Twin crimson cherry-blossom trees arching gracefully over the opening road!
function CherryArch() {
  const grad = useMemo(() => getToonGradientMap(), []);
  const outlineMat = useMemo(() => getOutlineMaterial(), []);
  const yL = getTerrainHeight(-7.2, 7.5);
  const yR = getTerrainHeight(1.6, 8.2);

  const puffClustersLeft: [number, number, number, number][] = [
    [1.8, 5.2, 0.2, 1.55],
    [3.0, 5.9, -0.3, 1.35],
    [0.8, 4.9, -0.6, 1.25],
    [2.3, 4.5, 0.8, 1.1],
  ];
  const puffClustersRight: [number, number, number, number][] = [
    [-1.8, 5.1, -0.2, 1.55],
    [-2.9, 5.7, 0.3, 1.3],
    [-0.9, 4.8, 0.7, 1.2],
    [-2.2, 4.4, -0.8, 1.05],
  ];

  return (
    <group>
      {/* Left arching cherry tree */}
      <group position={[-7.2, yL, 7.5]}>
        <mesh position={[0.45, 2.5, 0]} rotation={[0, 0, -0.22]} castShadow>
          <cylinderGeometry args={[0.26, 0.44, 5.2, 7]} />
          <meshToonMaterial color="#2b1e19" gradientMap={grad} />
        </mesh>
        <mesh position={[1.9, 4.7, 0]} rotation={[0, 0, -0.68]} castShadow>
          <cylinderGeometry args={[0.16, 0.24, 3.0, 7]} />
          <meshToonMaterial color="#2b1e19" gradientMap={grad} />
        </mesh>
        {puffClustersLeft.map(([x, y, z, r], i) => (
          <group key={i} position={[x, y, z]}>
            <mesh castShadow>
              <icosahedronGeometry args={[r, 1]} />
              <meshToonMaterial color={i % 2 === 0 ? '#ef4444' : '#fb5c63'} gradientMap={grad} />
            </mesh>
            <mesh material={outlineMat}>
              <icosahedronGeometry args={[r + 0.06, 1]} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Right arching cherry tree */}
      <group position={[1.6, yR, 8.2]}>
        <mesh position={[-0.45, 2.4, 0]} rotation={[0, 0, 0.24]} castShadow>
          <cylinderGeometry args={[0.24, 0.42, 5.0, 7]} />
          <meshToonMaterial color="#2b1e19" gradientMap={grad} />
        </mesh>
        <mesh position={[-1.8, 4.6, 0]} rotation={[0, 0, 0.72]} castShadow>
          <cylinderGeometry args={[0.15, 0.23, 2.9, 7]} />
          <meshToonMaterial color="#2b1e19" gradientMap={grad} />
        </mesh>
        {puffClustersRight.map(([x, y, z, r], i) => (
          <group key={i} position={[x, y, z]}>
            <mesh castShadow>
              <icosahedronGeometry args={[r, 1]} />
              <meshToonMaterial color={i % 2 === 0 ? '#e83a3a' : '#ff6670'} gradientMap={grad} />
            </mesh>
            <mesh material={outlineMat}>
              <icosahedronGeometry args={[r + 0.06, 1]} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

// Golden birch & valley forest via InstancedMesh for silky 60fps performance
function ValleyTrees({ isMobile }: { isMobile: boolean }) {
  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const canopyRef = useRef<THREE.InstancedMesh>(null);
  const grad = useMemo(() => getToonGradientMap(), []);

  const trees = useMemo(() => {
    const rand = seededRandom(1337);
    const list: { x: number; y: number; z: number; s: number; color: string; trunkColor: string }[] = [];

    // Hero golden-yellow birch trees flanking the RIGHT side of spawn road (echoes reference steps/49/media_0.png!)
    const heroBirches: [number, number, number, string][] = [
      [8.5, 22, 1.15, '#e0d62a'],
      [12.5, 16, 1.32, '#d4cc26'],
      [10.2, 10, 1.05, '#e8e03c'],
      [15.8, 12, 1.25, '#c9c11c'],
      [7.8, 4, 0.98, '#ef4444'],
      [13.4, 2, 1.18, '#e3d930'],
      [19.2, 8, 1.15, '#3b9b3e'],
      [-23, 24, 1.1, '#d8cf28'],
      [-14, 26, 0.9, '#398e3d'],
    ];
    heroBirches.forEach(([x, z, s, c]) => {
      list.push({
        x,
        y: getTerrainHeight(x, z),
        z,
        s,
        color: c,
        trunkColor: c === '#ef4444' ? '#2c1e18' : '#3a342c',
      });
    });

    const palette = ['#d8d028', '#e6de38', '#449e39', '#e54646', '#2c7e3b', '#f59e0b'];
    const target = isMobile ? 55 : 95;
    let tries = 0;
    while (list.length < target && tries < 900) {
      tries++;
      const angle = rand() * Math.PI * 2;
      const dist = 16 + rand() * 68;
      const x = Math.cos(angle) * dist;
      const z = Math.sin(angle) * dist - 20;

      // Stay off road & clear of spawn sightline & diorama centers
      if (getRoadMask(x, z) > 0.08) continue;
      if (Math.hypot(x - 0, z - 34) < 11) continue;
      if (Math.hypot(x - SELFIE_BOOTH_POS[0], z - SELFIE_BOOTH_POS[1]) < 8.5) continue;
      if (Math.abs(x) < 11 && z > 6 && z < 38) continue;
      if (CHAPTERS.some((ch) => Math.hypot(x - ch.position[0], z - ch.position[1]) < 15.5)) continue;
      if (list.some((t) => Math.hypot(t.x - x, t.z - z) < 5.5)) continue;

      const c = palette[Math.floor(rand() * palette.length)];
      list.push({
        x,
        y: getTerrainHeight(x, z),
        z,
        s: 0.78 + rand() * 0.72,
        color: c,
        trunkColor: rand() > 0.4 ? '#2e241f' : '#d8d5ce',
      });
    }
    return list;
  }, [isMobile]);

  // Multi-cluster sculpted canopies (3 puffs per tree = lush organic foliage silhouette!)
  useEffect(() => {
    const tMesh = trunkRef.current;
    const cMesh = canopyRef.current;
    if (!tMesh || !cMesh) return;
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    const clusterOffsets: [number, number, number, number][] = [
      [0, 4.9, 0, 1.15],
      [0.95, 4.35, 0.55, 0.85],
      [-0.85, 4.5, -0.45, 0.9],
    ];

    trees.forEach((t, i) => {
      dummy.position.set(t.x, t.y + 2.2 * t.s, t.z);
      dummy.rotation.set(0, (i * 1.37) % Math.PI, 0);
      dummy.scale.set(t.s, t.s, t.s);
      dummy.updateMatrix();
      tMesh.setMatrixAt(i, dummy.matrix);
      tMesh.setColorAt(i, color.set(t.trunkColor));

      const baseCol = new THREE.Color(t.color);
      clusterOffsets.forEach(([ox, oy, oz, sc], j) => {
        dummy.position.set(t.x + ox * t.s, t.y + oy * t.s, t.z + oz * t.s);
        dummy.rotation.set(j * 0.4, (i * 1.37 + j * 1.1) % Math.PI, 0);
        dummy.scale.set(t.s * sc, t.s * sc * 0.82, t.s * sc);
        dummy.updateMatrix();
        const idx = i * 3 + j;
        cMesh.setMatrixAt(idx, dummy.matrix);
        const shade = j === 0 ? 1.0 : j === 1 ? 0.92 : 1.06;
        cMesh.setColorAt(idx, color.copy(baseCol).multiplyScalar(shade));
      });
    });

    tMesh.instanceMatrix.needsUpdate = true;
    if (tMesh.instanceColor) tMesh.instanceColor.needsUpdate = true;
    cMesh.instanceMatrix.needsUpdate = true;
    if (cMesh.instanceColor) cMesh.instanceColor.needsUpdate = true;
  }, [trees]);

  return (
    <group>
      <instancedMesh ref={trunkRef} args={[undefined, undefined, trees.length]} castShadow receiveShadow>
        <cylinderGeometry args={[0.2, 0.34, 4.6, 6]} />
        <meshToonMaterial gradientMap={grad} />
      </instancedMesh>
      <instancedMesh ref={canopyRef} args={[undefined, undefined, trees.length * 3]} castShadow receiveShadow>
        <dodecahedronGeometry args={[1.45, 0]} />
        <meshToonMaterial gradientMap={grad} />
      </instancedMesh>
    </group>
  );
}

// Instanced waving meadow grass tufts & pebbles
function GrassAndPebbles({ isMobile }: { isMobile: boolean }) {
  const grassRef = useRef<THREE.InstancedMesh>(null);
  const pebblesRef = useRef<THREE.InstancedMesh>(null);
  const flowerRef = useRef<THREE.InstancedMesh>(null);

  const grassCount = isMobile ? 750 : 1900;
  const pebbleCount = isMobile ? 120 : 280;
  const flowerCount = isMobile ? 140 : 320;

  const { grassData, pebbleData, flowerData } = useMemo(() => {
    const rand = seededRandom(999);
    const gd: { x: number; y: number; z: number; s: number; rot: number; color: string }[] = [];
    const pd: { x: number; y: number; z: number; s: number }[] = [];
    const fd: { x: number; y: number; z: number; s: number; color: string }[] = [];

    let tries = 0;
    while (gd.length < grassCount && tries < grassCount * 6) {
      tries++;
      const x = (rand() - 0.5) * 145;
      const z = (rand() - 0.5) * 145 - 18;
      if (getRoadMask(x, z) > 0.25) continue;
      if (CHAPTERS.some((ch) => Math.hypot(x - ch.position[0], z - ch.position[1]) < 9.5)) continue;
      gd.push({
        x,
        y: getTerrainHeight(x, z),
        z,
        s: 0.65 + rand() * 0.95,
        rot: rand() * Math.PI,
        color: rand() > 0.25 ? '#66b532' : '#7ec93f',
      });
    }

    tries = 0;
    while (pd.length < pebbleCount && tries < pebbleCount * 8) {
      tries++;
      const x = (rand() - 0.5) * 120;
      const z = (rand() - 0.5) * 120 - 16;
      const rm = getRoadMask(x, z);
      if (rm < 0.08 || rm > 0.85) continue;
      pd.push({ x, y: getTerrainHeight(x, z) + 0.04, z, s: 0.14 + rand() * 0.22 });
    }

    tries = 0;
    while (fd.length < flowerCount && tries < flowerCount * 7) {
      tries++;
      const x = (rand() - 0.5) * 130;
      const z = (rand() - 0.5) * 130 - 16;
      if (getRoadMask(x, z) > 0.2) continue;
      fd.push({
        x,
        y: getTerrainHeight(x, z) + 0.28,
        z,
        s: 0.12 + rand() * 0.09,
        color: rand() > 0.15 ? '#ffffff' : '#fef08a',
      });
    }

    return { grassData: gd, pebbleData: pd, flowerData: fd };
  }, [grassCount, pebbleCount, flowerCount]);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    if (grassRef.current) {
      grassData.forEach((g, i) => {
        dummy.position.set(g.x, g.y + g.s * 0.34, g.z);
        dummy.rotation.set(0, g.rot, 0);
        dummy.scale.set(g.s, g.s, g.s);
        dummy.updateMatrix();
        grassRef.current!.setMatrixAt(i, dummy.matrix);
        grassRef.current!.setColorAt(i, color.set(g.color));
      });
      grassRef.current.instanceMatrix.needsUpdate = true;
      if (grassRef.current.instanceColor) grassRef.current.instanceColor.needsUpdate = true;
    }

    if (pebblesRef.current) {
      pebbleData.forEach((p, i) => {
        dummy.position.set(p.x, p.y, p.z);
        dummy.rotation.set(0, i * 0.8, 0);
        dummy.scale.set(p.s * 1.3, p.s * 0.65, p.s);
        dummy.updateMatrix();
        pebblesRef.current!.setMatrixAt(i, dummy.matrix);
      });
      pebblesRef.current.instanceMatrix.needsUpdate = true;
    }

    if (flowerRef.current) {
      flowerData.forEach((f, i) => {
        dummy.position.set(f.x, f.y, f.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(f.s);
        dummy.updateMatrix();
        flowerRef.current!.setMatrixAt(i, dummy.matrix);
        flowerRef.current!.setColorAt(i, color.set(f.color));
      });
      flowerRef.current.instanceMatrix.needsUpdate = true;
      if (flowerRef.current.instanceColor) flowerRef.current.instanceColor.needsUpdate = true;
    }
  }, [grassData, pebbleData, flowerData]);

  // Subtle crossed 3-blade grass tuft geometry (looks soft & organic like meadow blades!)
  const tuftGeo = useMemo(() => {
    const verts: number[] = [];
    const angles = [0, 2.094, 4.188];
    angles.forEach((a) => {
      const dx = Math.cos(a) * 0.12;
      const dz = Math.sin(a) * 0.12;
      const tx = Math.cos(a + 0.5) * 0.08;
      const tz = Math.sin(a + 0.5) * 0.08;
      verts.push(-dx, 0, -dz, dx, 0, dz, tx, 0.65, tz);
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    g.computeVertexNormals();
    return g;
  }, []);

  useEffect(() => () => tuftGeo.dispose(), [tuftGeo]);

  // Subtle living meadow sway
  useFrame((state) => {
    if (!grassRef.current) return;
    const store = usePortfolioStore.getState();
    if (store.scrapbookOpen || store.selfieBoothOpen) return;
    grassRef.current.rotation.z = Math.sin(state.clock.elapsedTime * 1.35) * 0.006;
  });

  return (
    <group>
      <instancedMesh ref={grassRef} geometry={tuftGeo} args={[undefined, undefined, grassData.length]}>
        <meshBasicMaterial side={THREE.DoubleSide} />
      </instancedMesh>
      <instancedMesh ref={pebblesRef} args={[undefined, undefined, pebbleData.length]} receiveShadow>
        <dodecahedronGeometry args={[1, 0]} />
        <meshLambertMaterial color="#7d7a72" />
      </instancedMesh>
      <instancedMesh ref={flowerRef} args={[undefined, undefined, flowerData.length]}>
        <octahedronGeometry args={[1, 0]} />
        <meshBasicMaterial />
      </instancedMesh>
    </group>
  );
}

export function TerrainAndFoliage({ isMobile }: { isMobile: boolean }) {
  const groundTex = useMemo(() => makeGroundDetailTexture(), []);

  const terrainGeo = useMemo(() => {
    const segs = isMobile ? 76 : 112;
    const geo = new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE, segs, segs);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);

    const grassA = new THREE.Color('#5da92e');
    const grassB = new THREE.Color('#78c23b');
    const dirt = new THREE.Color('#c9a66b');
    const dirtEdge = new THREE.Color('#9f8754');
    const cliff = new THREE.Color('#2d3748');
    const tmp = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = getTerrainHeight(x, z);
      pos.setY(i, y);

      const rm = getRoadMask(x, z);
      const grassNoise = Math.sin(x * 0.14) * Math.cos(z * 0.12) * 0.5 + 0.5;
      tmp.copy(grassA).lerp(grassB, grassNoise);

      if (rm > 0.02) {
        tmp.lerp(rm > 0.45 ? dirt : dirtEdge, rm);
      }

      if (y > 6.5) {
        tmp.lerp(cliff, Math.min(1, (y - 6.5) / 8.5) * 0.55);
      }

      colors[i * 3] = tmp.r;
      colors[i * 3 + 1] = tmp.g;
      colors[i * 3 + 2] = tmp.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    return geo;
  }, [isMobile]);

  useEffect(() => {
    return () => {
      terrainGeo.dispose();
      groundTex.dispose();
    };
  }, [terrainGeo, groundTex]);

  return (
    <group>
      <SkyAndMountains />
      <mesh geometry={terrainGeo} receiveShadow>
        <meshLambertMaterial vertexColors map={groundTex} />
      </mesh>
      <CherryArch />
      {/* 3 iconic decorated evergreen pines beside the spawn-left cottage (echoes steps/49/media_0.png!) */}
      <DecoratedPine position={[-12.5, 19.5]} scale={0.96} />
      <DecoratedPine position={[-10.2, 13.5]} scale={1.08} />
      <DecoratedPine position={[-14.8, 12.2]} scale={0.86} />
      {/* Extra evergreen pines tucked across valley */}
      <DecoratedPine position={[22, 6]} scale={0.92} />
      <DecoratedPine position={[-32, -26]} scale={0.94} />
      <DecoratedPine position={[-25, -48]} scale={0.88} />
      <ValleyTrees isMobile={isMobile} />
      <GrassAndPebbles isMobile={isMobile} />
    </group>
  );
}
