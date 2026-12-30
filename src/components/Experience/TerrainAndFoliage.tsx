'use client';

import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  WORLD_CENTER_X,
  WORLD_CENTER_Z,
  WORLD_SIZE,
  getRoadMask,
  getTerrainHeight,
  seededRandom,
} from '@/lib/worldTerrain';
import { CHAPTERS } from '@/data/portfolioData';
import { getOutlineMaterial, makeGroundDetailTexture } from '@/lib/toonMaterials';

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

  // Smoothly blend sky atmosphere based on nearest chapter diorama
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
    const targetHorizon =
      minD < 38 && (nearest.id === 3 || nearest.id === 4)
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

  // Ring of layered stylized mountain silhouettes framing the expanded 440x440 valley horizon
  const peaks = useMemo(() => {
    const rand = seededRandom(42);
    const arr: { x: number; z: number; r: number; h: number; color: string; snow: boolean }[] = [];
    const total = 44;
    for (let i = 0; i < total; i++) {
      const angle = (i / total) * Math.PI * 2;
      const dist = 202 + rand() * 58;
      const h = 56 + rand() * 68;
      const r = 42 + rand() * 28;
      arr.push({
        x: WORLD_CENTER_X + Math.cos(angle) * dist,
        z: WORLD_CENTER_Z + Math.sin(angle) * dist,
        r,
        h,
        color: i % 2 === 0 ? '#273144' : '#354158',
        snow: h > 92,
      });
    }
    return arr;
  }, []);

  const outlineMat = useMemo(() => getOutlineMaterial(), []);

  return (
    <>
      <mesh name="sky-dome" scale={[-1, 1, 1]}>
        <sphereGeometry args={[480, 24, 16]} />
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

// Road-shoulder pebbles across expanded multi-road network
function RoadPebbles({ isMobile }: { isMobile: boolean }) {
  const pebblesRef = useRef<THREE.InstancedMesh>(null);
  const pebbleCount = isMobile ? 220 : 520;

  const pebbleData = useMemo(() => {
    const rand = seededRandom(999);
    const pd: { x: number; y: number; z: number; s: number }[] = [];
    let tries = 0;
    while (pd.length < pebbleCount && tries < pebbleCount * 10) {
      tries++;
      const x = (rand() - 0.5) * 300;
      const z = (rand() - 0.5) * 300 + WORLD_CENTER_Z;
      const rm = getRoadMask(x, z);
      if (rm < 0.08 || rm > 0.85) continue;
      pd.push({ x, y: getTerrainHeight(x, z) + 0.04, z, s: 0.14 + rand() * 0.22 });
    }
    return pd;
  }, [pebbleCount]);

  useEffect(() => {
    if (!pebblesRef.current) return;
    const dummy = new THREE.Object3D();
    pebbleData.forEach((p, i) => {
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(0, i * 0.8, 0);
      dummy.scale.set(p.s * 1.3, p.s * 0.65, p.s);
      dummy.updateMatrix();
      pebblesRef.current!.setMatrixAt(i, dummy.matrix);
    });
    pebblesRef.current.instanceMatrix.needsUpdate = true;
  }, [pebbleData]);

  return (
    <instancedMesh ref={pebblesRef} args={[undefined, undefined, pebbleData.length]} receiveShadow>
      <dodecahedronGeometry args={[1, 0]} />
      <meshLambertMaterial color="#7d7a72" />
    </instancedMesh>
  );
}

export function TerrainAndFoliage({ isMobile }: { isMobile: boolean }) {
  const groundTex = useMemo(() => makeGroundDetailTexture(), []);

  const terrainGeo = useMemo(() => {
    const segs = isMobile ? 96 : 168;
    const geo = new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE, segs, segs);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);

    // Richer multi-shade lush green meadow blending cleanly into ochre dirt path
    const grassDeep = new THREE.Color('#4a9526');
    const grassMid = new THREE.Color('#63b232');
    const grassSun = new THREE.Color('#80c840');
    const dirt = new THREE.Color('#c9a66b');
    const dirtEdge = new THREE.Color('#9f8754');
    const cliff = new THREE.Color('#344052');
    const tmp = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = getTerrainHeight(x, z);
      pos.setY(i, y);

      const rm = getRoadMask(x, z);
      const gWave = Math.sin(x * 0.12) * Math.cos(z * 0.11) * 0.5 + 0.5;
      const gDetail = Math.sin(x * 0.31 + z * 0.24) * 0.5 + 0.5;
      tmp.copy(grassDeep).lerp(grassMid, gWave).lerp(grassSun, gDetail * 0.42);

      if (rm > 0.02) {
        tmp.lerp(rm > 0.45 ? dirt : dirtEdge, rm);
      }

      if (y > 10.5) {
        tmp.lerp(cliff, Math.min(1, (y - 10.5) / 14.0) * 0.58);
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
      <RoadPebbles isMobile={isMobile} />
    </group>
  );
}
