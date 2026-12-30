'use client';

import React, { useMemo } from 'react';
import * as THREE from 'three';
import { getOutlineMaterial, getToonGradientMap } from '@/lib/toonMaterials';

interface InkBoxProps {
  size: [number, number, number];
  position?: [number, number, number];
  rotation?: [number, number, number];
  color: string;
  outline?: number;
  castShadow?: boolean;
  receiveShadow?: boolean;
  emissive?: string;
  emissiveIntensity?: number;
  map?: THREE.Texture | null;
}

export function InkBox({
  size,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  color,
  outline = 0.055,
  castShadow = true,
  receiveShadow = true,
  emissive,
  emissiveIntensity = 0,
  map,
}: InkBoxProps) {
  const gradientMap = useMemo(() => getToonGradientMap(), []);
  const outlineMat = useMemo(() => getOutlineMaterial(), []);

  return (
    <group position={position} rotation={rotation}>
      <mesh castShadow={castShadow} receiveShadow={receiveShadow}>
        <boxGeometry args={size} />
        <meshToonMaterial
          color={color}
          gradientMap={gradientMap}
          emissive={emissive ?? '#000000'}
          emissiveIntensity={emissiveIntensity}
          map={map ?? null}
        />
      </mesh>
      {outline > 0 && (
        <mesh material={outlineMat}>
          <boxGeometry args={[size[0] + outline * 2, size[1] + outline * 2, size[2] + outline * 2]} />
        </mesh>
      )}
    </group>
  );
}

interface InkCylinderProps {
  args: [number, number, number, number?];
  position?: [number, number, number];
  rotation?: [number, number, number];
  color: string;
  outline?: number;
  castShadow?: boolean;
  receiveShadow?: boolean;
  emissive?: string;
  emissiveIntensity?: number;
}

export function InkCylinder({
  args,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  color,
  outline = 0.05,
  castShadow = true,
  receiveShadow = true,
  emissive,
  emissiveIntensity = 0,
}: InkCylinderProps) {
  const gradientMap = useMemo(() => getToonGradientMap(), []);
  const outlineMat = useMemo(() => getOutlineMaterial(), []);
  const [rt, rb, h, seg = 10] = args;

  return (
    <group position={position} rotation={rotation}>
      <mesh castShadow={castShadow} receiveShadow={receiveShadow}>
        <cylinderGeometry args={[rt, rb, h, seg]} />
        <meshToonMaterial
          color={color}
          gradientMap={gradientMap}
          emissive={emissive ?? '#000000'}
          emissiveIntensity={emissiveIntensity}
        />
      </mesh>
      {outline > 0 && (
        <mesh material={outlineMat}>
          <cylinderGeometry args={[rt + outline, rb + outline, h + outline * 1.4, seg]} />
        </mesh>
      )}
    </group>
  );
}

interface InkConeProps {
  args: [number, number, number?];
  position?: [number, number, number];
  rotation?: [number, number, number];
  color: string;
  outline?: number;
  castShadow?: boolean;
  receiveShadow?: boolean;
}

export function InkCone({
  args,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  color,
  outline = 0.06,
  castShadow = true,
  receiveShadow = true,
}: InkConeProps) {
  const gradientMap = useMemo(() => getToonGradientMap(), []);
  const outlineMat = useMemo(() => getOutlineMaterial(), []);
  const [r, h, seg = 8] = args;

  return (
    <group position={position} rotation={rotation}>
      <mesh castShadow={castShadow} receiveShadow={receiveShadow}>
        <coneGeometry args={[r, h, seg]} />
        <meshToonMaterial color={color} gradientMap={gradientMap} />
      </mesh>
      {outline > 0 && (
        <mesh material={outlineMat}>
          <coneGeometry args={[r + outline, h + outline * 1.5, seg]} />
        </mesh>
      )}
    </group>
  );
}

interface InkSphereProps {
  radius: number;
  position?: [number, number, number];
  color: string;
  outline?: number;
  segments?: number;
  castShadow?: boolean;
  emissive?: string;
  emissiveIntensity?: number;
}

export function InkSphere({
  radius,
  position = [0, 0, 0],
  color,
  outline = 0.045,
  segments = 10,
  castShadow = true,
  emissive,
  emissiveIntensity = 0,
}: InkSphereProps) {
  const gradientMap = useMemo(() => getToonGradientMap(), []);
  const outlineMat = useMemo(() => getOutlineMaterial(), []);

  return (
    <group position={position}>
      <mesh castShadow={castShadow}>
        <icosahedronGeometry args={[radius, segments > 12 ? 2 : 1]} />
        <meshToonMaterial
          color={color}
          gradientMap={gradientMap}
          emissive={emissive ?? '#000000'}
          emissiveIntensity={emissiveIntensity}
        />
      </mesh>
      {outline > 0 && (
        <mesh material={outlineMat}>
          <icosahedronGeometry args={[radius + outline, segments > 12 ? 2 : 1]} />
        </mesh>
      )}
    </group>
  );
}
