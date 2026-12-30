'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { CHAPTERS, ORBITING_SKILL_TOTEMS, SELFIE_BOOTH_POS } from '@/data/portfolioData';
import { getTerrainHeight } from '@/lib/worldTerrain';
import {
  makeBlueprintProjectTexture,
  makeBrickTexture,
  makeKioskCardTexture,
  makeMarqueeTexture,
  makeMilestoneTexture,
  makePhoneScreenTexture,
  makeSignTexture,
  makeSkillCubeTexture,
} from '@/lib/toonMaterials';
import { usePortfolioStore } from '@/store/usePortfolioStore';
import { InkBox, InkCone, InkCylinder, InkSphere } from './InkMesh';

// Safely loads public screenshots for 3D expo billboards without crashing if slow
function useSafeTexture(url: string, fallback: THREE.CanvasTexture) {
  const [tex, setTex] = useState<THREE.Texture>(fallback);
  useEffect(() => {
    let active = true;
    const loader = new THREE.TextureLoader();
    loader.load(
      url,
      (loaded) => {
        if (!active) {
          loaded.dispose();
          return;
        }
        loaded.colorSpace = THREE.SRGBColorSpace;
        setTex(loaded);
      },
      undefined,
      () => {
        // stay on crisp procedural fallback texture
      }
    );
    return () => {
      active = false;
    };
  }, [url, fallback]);
  return tex;
}

// Traditional Himalayan/Sahyadri slate-roof cottage with glowing amber windows!
function Cottage({
  position,
  rotation = 0,
  scale = 1,
  useLocalGround = false,
}: {
  position: [number, number];
  rotation?: number;
  scale?: number;
  useLocalGround?: boolean;
}) {
  const y = useLocalGround ? 0 : getTerrainHeight(position[0], position[1]);
  return (
    <group position={[position[0], y, position[1]]} rotation={[0, rotation, 0]} scale={scale}>
      {/* Stone foundation */}
      <InkBox size={[7.6, 0.7, 5.4]} position={[0, 0.35, 0]} color="#4b5563" outline={0.05} />
      {/* Cream plaster upper walls */}
      <InkBox size={[7.2, 3.8, 5.0]} position={[0, 2.55, 0]} color="#ebe7dc" outline={0.06} />
      {/* Dark wooden roof */}
      <group position={[0, 5.15, 0]}>
        <InkBox size={[8.6, 0.36, 3.6]} position={[0, 0.48, 1.32]} rotation={[0.52, 0, 0]} color="#3a4c63" outline={0.06} />
        <InkBox size={[8.6, 0.36, 3.6]} position={[0, 0.48, -1.32]} rotation={[-0.52, 0, 0]} color="#314156" outline={0.06} />
        <InkBox size={[8.7, 0.28, 0.45]} position={[0, 1.28, 0]} color="#222e3d" outline={0.04} />
      </group>
      {/* Front Door */}
      <InkBox size={[1.15, 2.0, 0.16]} position={[0, 1.65, 2.52]} color="#201815" outline={0.03} />
      {/* Glowing Amber Windows (exact echo of pranaybisht.com cottage!) */}
      {[-2.2, 2.2].map((wx, i) => (
        <group key={i} position={[wx, 2.9, 2.53]}>
          <InkBox size={[1.05, 1.05, 0.14]} color="#171717" outline={0.025} />
          <mesh position={[0, 0, 0.08]}>
            <planeGeometry args={[0.76, 0.76]} />
            <meshBasicMaterial color="#fde068" />
          </mesh>
        </group>
      ))}
      {[-1.5, 1.5].map((wx, i) => (
        <group key={i} position={[wx, 2.9, -2.53]} rotation={[0, Math.PI, 0]}>
          <InkBox size={[0.98, 0.98, 0.14]} color="#171717" outline={0.025} />
          <mesh position={[0, 0, 0.08]}>
            <planeGeometry args={[0.72, 0.72]} />
            <meshBasicMaterial color="#fde068" />
          </mesh>
        </group>
      ))}
      {/* Potted marigolds */}
      {[-1.5, 1.5].map((px, i) => (
        <group key={i} position={[px, 0.4, 3.05]}>
          <InkCylinder args={[0.32, 0.24, 0.6, 7]} color="#b45309" outline={0.03} />
          <InkSphere radius={0.34} position={[0, 0.46, 0]} color="#f97316" outline={0.03} />
        </group>
      ))}
    </group>
  );
}

// Retro glowing Selfie Booth Kiosk + "TAKE A COOL SELFIE" signboard!
function SelfieBoothProp() {
  const openBooth = usePortfolioStore((s) => s.setSelfieBoothOpen);
  const y = getTerrainHeight(SELFIE_BOOTH_POS[0], SELFIE_BOOTH_POS[1]);
  const marqueeTex = useMemo(() => makeMarqueeTexture('SELFIE BOOTH', '#b91c1c', '#ffffff'), []);
  const signTex = useMemo(
    () =>
      makeSignTexture(['TAKE A', 'COOL SELFIE', '[ E / CLICK ]'], {
        bg: '#0c0c0d',
        fg: '#ffffff',
        subColor: '#facc15',
        border: '#f5f5f5',
        fontSize: 54,
        subFontSize: 40,
      }),
    []
  );

  useEffect(() => () => {
    marqueeTex.dispose();
    signTex.dispose();
  }, [marqueeTex, signTex]);

  return (
    <group
      position={[SELFIE_BOOTH_POS[0], y, SELFIE_BOOTH_POS[1]]}
      rotation={[0, 0.46, 0]}
      onClick={(e) => {
        e.stopPropagation();
        openBooth(true);
      }}
    >
      {/* Booth base */}
      <InkBox size={[3.1, 0.35, 2.5]} position={[0, 0.18, 0]} color="#d4d4d8" outline={0.04} />
      {/* Booth walls */}
      <InkBox size={[2.9, 3.8, 2.2]} position={[0, 2.2, 0]} color="#f5f5f4" outline={0.055} />
      {/* Red striped top awning */}
      <InkBox size={[3.35, 0.55, 2.65]} position={[0, 4.35, 0.12]} color="#dc2626" outline={0.05} />
      {/* Glowing marquee header */}
      <mesh position={[0, 4.92, 1.15]}>
        <planeGeometry args={[2.9, 0.72]} />
        <meshBasicMaterial map={marqueeTex} />
      </mesh>
      <InkBox size={[3.05, 0.85, 0.24]} position={[0, 4.92, 1.0]} color="#18181b" outline={0.04} />
      {/* Top camera emblem */}
      <InkBox size={[1.1, 0.72, 0.52]} position={[0, 5.65, 0.2]} color="#1f2937" outline={0.04} />
      <InkCylinder args={[0.26, 0.26, 0.22, 12]} position={[0, 5.65, 0.5]} rotation={[Math.PI / 2, 0, 0]} color="#38bdf8" outline={0.03} />
      {/* Curtain doorway */}
      <InkBox size={[1.45, 2.75, 0.14]} position={[0, 1.7, 1.12]} color="#1f2937" outline={0.03} />
      <mesh position={[0, 1.7, 1.21]}>
        <planeGeometry args={[1.18, 2.48]} />
        <meshBasicMaterial color="#b91c1c" />
      </mesh>
      {/* Side Signboard: TAKE A COOL SELFIE */}
      <group position={[3.2, 0, 1.1]} rotation={[0, 0.22, 0]}>
        <InkCylinder args={[0.1, 0.1, 3.0, 6]} position={[-1.0, 1.5, 0]} color="#1a1a1a" outline={0.02} />
        <InkCylinder args={[0.1, 0.1, 3.0, 6]} position={[1.0, 1.5, 0]} color="#1a1a1a" outline={0.02} />
        <InkBox size={[2.75, 1.75, 0.22]} position={[0, 2.2, 0]} color="#111111" outline={0.04} />
        <mesh position={[0, 2.2, 0.12]}>
          <planeGeometry args={[2.55, 1.55]} />
          <meshBasicMaterial map={signTex} />
        </mesh>
      </group>
    </group>
  );
}

// Chapter 01 — Introduction (Ichalkaranji / Sahyadri peak + Indian milestone + prayer flags + cow + welcome board)
function Chapter01Diorama() {
  const ch = CHAPTERS[0];
  const y = getTerrainHeight(ch.position[0], ch.position[1]);
  const milestoneTex = useMemo(() => makeMilestoneTexture(), []);
  const welcomeTex = useMemo(
    () =>
      makeSignTexture(['ANISH LANDAGE', 'AI/ML ENGINEER', 'ICHALKARANJI, IN'], {
        bg: '#10141c',
        fg: '#ffffff',
        subColor: '#facc15',
        border: '#dc2626',
        fontSize: 48,
        subFontSize: 32,
      }),
    []
  );

  useEffect(() => () => {
    milestoneTex.dispose();
    welcomeTex.dispose();
  }, [milestoneTex, welcomeTex]);

  return (
    <group position={[ch.position[0], y, ch.position[1]]}>
      <Cottage position={[-8, -3]} rotation={0.52} scale={1.0} useLocalGround />
      {/* Indian Yellow/White Milestone: 0 km ICHALKARANJI */}
      <group position={[3.2, 0, -1.6]} rotation={[0, 0.35, 0]}>
        <InkBox size={[1.6, 2.0, 0.55]} position={[0, 1.0, 0]} color="#f8f8f5" outline={0.045} />
        <mesh position={[0, 1.0, 0.29]}>
          <planeGeometry args={[1.42, 1.82]} />
          <meshBasicMaterial map={milestoneTex} />
        </mesh>
      </group>
      {/* Welcome Sign */}
      <group position={[0.4, 0, -5.2]} rotation={[0, 0.15, 0]}>
        <InkCylinder args={[0.12, 0.12, 4.2, 6]} position={[-2.1, 2.1, 0]} color="#1f2937" outline={0.03} />
        <InkCylinder args={[0.12, 0.12, 4.2, 6]} position={[2.1, 2.1, 0]} color="#1f2937" outline={0.03} />
        <InkBox size={[5.2, 2.4, 0.28]} position={[0, 3.2, 0]} color="#111111" outline={0.05} />
        <mesh position={[0, 3.2, 0.16]}>
          <planeGeometry args={[4.9, 2.15]} />
          <meshBasicMaterial map={welcomeTex} />
        </mesh>
      </group>
      {/* Snow-capped mini mountain peak with grounded rocky skirt + red climber flag */}
      <group position={[9.5, -1.2, -13]}>
        <InkCone args={[11.2, 5.2, 7]} position={[0, 2.2, 0]} color="#4a5d3b" outline={0.07} />
        <InkCone args={[8.0, 14.5, 6]} position={[0, 7.2, 0]} color="#3a332d" outline={0.09} />
        <InkCone args={[3.5, 5.6, 6]} position={[0, 11.4, 0]} color="#f1f5f9" outline={0.06} />
        <InkCylinder args={[0.08, 0.08, 2.2, 6]} position={[0, 14.8, 0]} color="#111111" outline={0.02} />
        <InkBox size={[1.1, 0.65, 0.08]} position={[0.55, 15.5, 0]} color="#dc2626" outline={0.02} />
      </group>
      {/* Prayer flags strung cleanly high between cottage & mountain (clear of welcome sign!) */}
      {[-3.2, -2.1, -1.0, 0.1, 1.2, 2.3].map((px, i) => {
        const flagCols = ['#ef4444', '#facc15', '#22c55e', '#3b82f6', '#ffffff', '#f97316'];
        return (
          <InkBox key={i} size={[0.55, 0.48, 0.05]} position={[px + 5.8, 6.2 - Math.abs(i - 2.5) * 0.12, -9.2]} color={flagCols[i]} outline={0.02} />
        );
      })}
      {/* Friendly spotted low-poly cow */}
      <group position={[-2.2, 0, 2.4]} rotation={[0, -0.75, 0]}>
        <InkBox size={[1.8, 1.05, 0.95]} position={[0, 1.15, 0]} color="#fafaf9" outline={0.04} />
        <InkBox size={[0.65, 0.52, 0.98]} position={[0.15, 1.25, 0]} color="#854d0e" outline={0} />
        <InkBox size={[0.62, 0.58, 0.62]} position={[1.05, 1.48, 0]} color="#fafaf9" outline={0.035} />
        {[[-0.6, -0.32], [-0.6, 0.32], [0.6, -0.32], [0.6, 0.32]].map(([lx, lz], i) => (
          <InkBox key={i} size={[0.2, 0.72, 0.2]} position={[lx, 0.36, lz]} color="#e7e5e4" outline={0.025} />
        ))}
      </group>
    </group>
  );
}

// Chapter 02 — About Me & Education (DKTE Brick Clock-Tower + Basketball Court + Arch + Auto-Rickshaw)
function Chapter02Diorama() {
  const ch = CHAPTERS[1];
  const y = getTerrainHeight(ch.position[0], ch.position[1]);
  const brickTex = useMemo(() => makeBrickTexture('#a5332b'), []);
  const archTex = useMemo(
    () =>
      makeSignTexture(["DKTE SOCIETY'S", 'B.TECH AI & ML', 'CGPA 7.3 / 10'], {
        bg: '#b91c1c',
        fg: '#fef3c7',
        subColor: '#ffffff',
        border: '#facc15',
        fontSize: 42,
        subFontSize: 34,
      }),
    []
  );
  const signTex = useMemo(
    () =>
      makeSignTexture(['ICHALKARANJI ←', 'B.TECH AIML →'], {
        bg: '#1c1917',
        fg: '#facc15',
        subColor: '#ffffff',
        border: '#facc15',
        fontSize: 42,
        subFontSize: 38,
      }),
    []
  );

  useEffect(() => () => {
    brickTex.dispose();
    archTex.dispose();
    signTex.dispose();
  }, [brickTex, archTex, signTex]);

  return (
    <group position={[ch.position[0], y, ch.position[1]]}>
      {/* Main DKTE Brick Academic Building */}
      <group position={[-8, 0, -6]} rotation={[0, 0.48, 0]}>
        <InkBox size={[11, 5.2, 5.5]} position={[0, 2.6, 0]} color="#c94b42" map={brickTex} outline={0.07} />
        <InkBox size={[11.6, 0.7, 6.1]} position={[0, 5.5, 0]} color="#1f2937" outline={0.055} />
        {/* Clock tower */}
        <InkBox size={[2.8, 3.6, 2.8]} position={[0, 7.2, 0]} color="#f5f5dc" outline={0.06} />
        <InkCone args={[2.3, 2.6, 4]} position={[0, 10.3, 0]} rotation={[0, Math.PI / 4, 0]} color="#1e3a8a" outline={0.06} />
        <mesh position={[0, 7.3, 1.44]}>
          <circleGeometry args={[0.85, 16]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
        {/* Glowing classroom windows */}
        {[-3.6, -1.8, 1.8, 3.6].map((wx, i) => (
          <mesh key={i} position={[wx, 3.1, 2.79]}>
            <planeGeometry args={[0.95, 1.3]} />
            <meshBasicMaterial color="#fde068" />
          </mesh>
        ))}
        {/* Door portico */}
        <InkBox size={[2.4, 2.6, 0.5]} position={[0, 1.3, 2.75]} color="#1e293b" outline={0.04} />
      </group>

      {/* Orange Basketball Half-Court */}
      <group position={[2.2, 0.06, -4]} rotation={[0, 0.42, 0]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[7.4, 5.2]} />
          <meshLambertMaterial color="#ea580c" />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
          <ringGeometry args={[1.05, 1.2, 24]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
        <InkCylinder args={[0.1, 0.1, 3.4, 6]} position={[3.6, 1.7, 0]} color="#334155" outline={0.025} />
        <InkBox size={[0.14, 1.2, 1.8]} position={[3.4, 3.1, 0]} color="#ffffff" outline={0.025} />
      </group>

      {/* Iconic Red Archway: DKTE AI & ML */}
      <group position={[5.2, 0, 2.5]} rotation={[0, 0.72, 0]}>
        <InkBox size={[1.1, 5.2, 1.1]} position={[-3.2, 2.6, 0]} color="#b91c1c" outline={0.05} />
        <InkBox size={[1.1, 5.2, 1.1]} position={[3.2, 2.6, 0]} color="#b91c1c" outline={0.05} />
        <InkBox size={[7.8, 1.85, 1.35]} position={[0, 5.2, 0]} color="#b91c1c" outline={0.055} />
        <mesh position={[0, 5.2, 0.7]}>
          <planeGeometry args={[6.9, 1.5]} />
          <meshBasicMaterial map={archTex} />
        </mesh>
      </group>

      {/* Classic Indian Yellow-Green Auto-Rickshaw */}
      <group position={[6.0, 0, 6.2]} rotation={[0, -0.5, 0]}>
        <InkBox size={[1.6, 1.1, 2.7]} position={[0, 0.85, 0]} color="#16a34a" outline={0.04} />
        <InkBox size={[1.55, 1.05, 2.3]} position={[0, 1.75, 0.1]} color="#facc15" outline={0.04} />
        <InkCylinder args={[0.35, 0.35, 0.22, 10]} position={[0, 0.35, -1.1]} rotation={[0, 0, Math.PI / 2]} color="#111111" outline={0.02} />
        <InkCylinder args={[0.35, 0.35, 0.22, 10]} position={[-0.78, 0.35, 0.9]} rotation={[0, 0, Math.PI / 2]} color="#111111" outline={0.02} />
        <InkCylinder args={[0.35, 0.35, 0.22, 10]} position={[0.78, 0.35, 0.9]} rotation={[0, 0, Math.PI / 2]} color="#111111" outline={0.02} />
      </group>

      {/* Directional Signpost */}
      <group position={[9.5, 0, 0.8]} rotation={[0, 0.3, 0]}>
        <InkCylinder args={[0.12, 0.14, 3.6, 6]} position={[0, 1.8, 0]} color="#3e2723" outline={0.03} />
        <InkBox size={[3.8, 1.35, 0.18]} position={[0, 2.8, 0]} color="#111111" outline={0.04} />
        <mesh position={[0, 2.8, 0.11]}>
          <planeGeometry args={[3.55, 1.15]} />
          <meshBasicMaterial map={signTex} />
        </mesh>
      </group>
    </group>
  );
}

// Chapter 03 — Projects Expo (Real Screenshot Billboards + Mini PuneBus + Quaddle Robot Dog + Giant Camera!)
function Chapter03Diorama() {
  const ch = CHAPTERS[2];
  const y = getTerrainHeight(ch.position[0], ch.position[1]);

  const fbThread = useMemo(() => makeBlueprintProjectTexture('THREADCOUNTY', 'OpenCV · FFT · Flask', '#22c55e'), []);
  const fbPune = useMemo(() => makeBlueprintProjectTexture('PUNEBUS', 'GTFS · Gemini AI · Maps', '#f59e0b'), []);
  const fbCam = useMemo(() => makeBlueprintProjectTexture('CAMASSIS', 'MediaPipe · Expo · AI', '#ec4899'), []);
  const fbNotes = useMemo(() => makeBlueprintProjectTexture('NOTESPATHV', 'Next.js · TS · Notes', '#38bdf8'), []);
  const headerTex = useMemo(
    () =>
      makeSignTexture(['PROJECTS EXPO', 'AI · VISION · WEB · ROBOTICS'], {
        bg: '#09111f',
        fg: '#ffffff',
        subColor: '#38bdf8',
        border: '#22c55e',
        fontSize: 52,
        subFontSize: 28,
      }),
    []
  );

  const threadTex = useSafeTexture('/threadcountymain.png', fbThread);
  const puneTex = useSafeTexture('/punebus1.png', fbPune);
  const camTex = useSafeTexture('/camassis1.png', fbCam);
  const notesTex = useSafeTexture('/notespathvmain.png', fbNotes);

  useEffect(() => () => {
    fbThread.dispose();
    fbPune.dispose();
    fbCam.dispose();
    fbNotes.dispose();
    headerTex.dispose();
  }, [fbThread, fbPune, fbCam, fbNotes, headerTex]);

  return (
    <group position={[ch.position[0], y, ch.position[1]]}>
      {/* Central Expo Header Arch */}
      <group position={[0, 0, -9]}>
        <InkBox size={[10.5, 2.2, 0.7]} position={[0, 7.6, 0]} color="#0f172a" outline={0.06} />
        <mesh position={[0, 7.6, 0.38]}>
          <planeGeometry args={[9.8, 1.8]} />
          <meshBasicMaterial map={headerTex} />
        </mesh>
        <InkCylinder args={[0.25, 0.3, 8.2, 8]} position={[-4.6, 4.1, 0]} color="#1e293b" outline={0.04} />
        <InkCylinder args={[0.25, 0.3, 8.2, 8]} position={[4.6, 4.1, 0]} color="#1e293b" outline={0.04} />

        {/* Real Screenshot Billboards */}
        {[
          { x: -6.2, z: 2.2, rot: 0.25, tex: threadTex, border: '#22c55e' },
          { x: 0, z: 0.5, rot: 0, tex: puneTex, border: '#f59e0b' },
          { x: 6.2, z: 2.2, rot: -0.25, tex: camTex, border: '#ec4899' },
        ].map((b, i) => (
          <group key={i} position={[b.x, 3.6, b.z]} rotation={[0, b.rot, 0]}>
            <InkBox size={[5.2, 3.4, 0.32]} color={b.border} outline={0.055} />
            <mesh position={[0, 0, 0.18]}>
              <planeGeometry args={[4.75, 2.95]} />
              <meshBasicMaterial map={b.tex} />
            </mesh>
            <InkCylinder args={[0.14, 0.16, 2.2, 6]} position={[-1.6, -2.5, 0]} color="#111111" outline={0.03} />
            <InkCylinder args={[0.14, 0.16, 2.2, 6]} position={[1.6, -2.5, 0]} color="#111111" outline={0.03} />
          </group>
        ))}
      </group>

      {/* Secondary NotesPathv Billboard */}
      <group position={[11, 2.9, -1]} rotation={[0, -0.75, 0]}>
        <InkBox size={[4.2, 2.8, 0.28]} color="#38bdf8" outline={0.05} />
        <mesh position={[0, 0, 0.16]}>
          <planeGeometry args={[3.8, 2.4]} />
          <meshBasicMaterial map={notesTex} />
        </mesh>
      </group>

      {/* Mini 3D PMPML PuneBus Vehicle Prop! */}
      <group position={[-8, 0, 2]} rotation={[0, 0.45, 0]}>
        <InkBox size={[2.2, 2.0, 5.4]} position={[0, 1.45, 0]} color="#f59e0b" outline={0.05} />
        <InkBox size={[2.22, 0.6, 5.42]} position={[0, 1.0, 0]} color="#16a34a" outline={0} />
        <InkBox size={[2.0, 0.72, 0.15]} position={[0, 1.88, 2.7]} color="#bae6fd" outline={0.02} />
        {[[-1.12, -1.5], [1.12, -1.5], [-1.12, 1.5], [1.12, 1.5]].map(([wx, wz], i) => (
          <InkCylinder key={i} args={[0.42, 0.42, 0.26, 10]} position={[wx, 0.42, wz]} rotation={[0, 0, Math.PI / 2]} color="#111111" outline={0.025} />
        ))}
      </group>

      {/* Mini 3D Quaddle Quadruped Robot Dog Prop! */}
      <group position={[-2.2, 0, 4.2]} rotation={[0, 0.35, 0]}>
        <InkBox size={[1.1, 0.55, 1.65]} position={[0, 0.85, 0]} color="#e2e8f0" outline={0.035} />
        <InkBox size={[0.72, 0.48, 0.55]} position={[0, 1.25, 0.8]} color="#1e293b" outline={0.03} />
        {/* Dual LED Eyes */}
        <mesh position={[-0.18, 1.28, 1.09]}>
          <sphereGeometry args={[0.08, 8, 8]} />
          <meshBasicMaterial color="#38bdf8" />
        </mesh>
        <mesh position={[0.18, 1.28, 1.09]}>
          <sphereGeometry args={[0.08, 8, 8]} />
          <meshBasicMaterial color="#38bdf8" />
        </mesh>
        {[[-0.48, -0.58], [0.48, -0.58], [-0.48, 0.58], [0.48, 0.58]].map(([lx, lz], i) => (
          <InkBox key={i} size={[0.18, 0.72, 0.18]} position={[lx, 0.36, lz]} color="#3b82f6" outline={0.025} />
        ))}
      </group>

      {/* Giant Stylized Retro Camera (celebrating CamAssis & EVF Photography!) */}
      <group position={[8, 0, 3]} rotation={[0, -0.55, 0]}>
        <InkBox size={[3.6, 2.3, 1.55]} position={[0, 1.35, 0]} color="#1f2937" outline={0.06} />
        <InkBox size={[1.2, 0.55, 0.85]} position={[0, 2.65, 0]} color="#374151" outline={0.04} />
        <InkCylinder args={[0.88, 0.96, 0.95, 16]} position={[0, 1.35, 1.05]} rotation={[Math.PI / 2, 0, 0]} color="#111827" outline={0.05} />
        <InkCylinder args={[0.62, 0.62, 0.12, 16]} position={[0, 1.35, 1.56]} rotation={[Math.PI / 2, 0, 0]} color="#38bdf8" outline={0.02} />
      </group>
    </group>
  );
}

// Chapter 04 — Experience & Leadership (Yellow Tower Crane + Glowing Career Kiosks + Trophy Podium!)
function Chapter04Diorama() {
  const ch = CHAPTERS[3];
  const y = getTerrainHeight(ch.position[0], ch.position[1]);
  const craneArmRef = useRef<THREE.Group>(null);

  const kiosk1 = useMemo(() => makeKioskCardTexture('INTERNSHIP', 'SUNBEAM AI', '#22c55e', [60, 120, 165, 140, 195]), []);
  const kiosk2 = useMemo(() => makeKioskCardTexture('FREELANCE', 'TEXTILEGURU', '#f59e0b', [80, 130, 100, 175, 155]), []);
  const kiosk3 = useMemo(() => makeKioskCardTexture('CAMPUS LEAD', 'GOOGLE · GFG', '#3b82f6', [110, 150, 190, 170, 210]), []);
  const wipTex = useMemo(
    () =>
      makeSignTexture(['WORK IN', 'PROGRESS'], {
        bg: '#f59e0b',
        fg: '#111111',
        border: '#111111',
        fontSize: 58,
      }),
    []
  );
  const awardTex = useMemo(
    () =>
      makeSignTexture(['SHARK TANK WINNER', 'MANEDGE 2026', 'TEXQUEST · VASTRA'], {
        bg: '#0f172a',
        fg: '#facc15',
        subColor: '#ffffff',
        border: '#facc15',
        fontSize: 40,
        subFontSize: 28,
      }),
    []
  );

  useEffect(() => () => {
    kiosk1.dispose();
    kiosk2.dispose();
    kiosk3.dispose();
    wipTex.dispose();
    awardTex.dispose();
  }, [kiosk1, kiosk2, kiosk3, wipTex, awardTex]);

  useFrame((state) => {
    if (craneArmRef.current) {
      craneArmRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.25) * 0.28 - 0.5;
    }
  });

  return (
    <group position={[ch.position[0], y, ch.position[1]]}>
      {/* Iconic Yellow Tower Crane (echoes pranaybisht.com Ch 05!) */}
      <group position={[6, 0, -7]}>
        <InkBox size={[1.1, 13.5, 1.1]} position={[0, 6.75, 0]} color="#eab308" outline={0.055} />
        <group ref={craneArmRef} position={[0, 13.2, 0]}>
          <InkBox size={[14.5, 0.9, 1.0]} position={[-3.5, 0, 0]} color="#facc15" outline={0.055} />
          <InkBox size={[2.2, 1.4, 1.6]} position={[3.2, -0.3, 0]} color="#1f2937" outline={0.05} />
          {/* Hanging hook cable */}
          <InkCylinder args={[0.05, 0.05, 5.2, 5]} position={[-8.8, -2.9, 0]} color="#111111" outline={0} />
          <InkBox size={[0.7, 0.4, 0.7]} position={[-8.8, -5.6, 0]} color="#dc2626" outline={0.03} />
        </group>
      </group>

      {/* Three Glowing Phone-Style Career Kiosks */}
      {[
        { x: -6, z: -1, rot: 0.28, tex: kiosk1 },
        { x: 0, z: -3, rot: 0.0, tex: kiosk2 },
        { x: 6, z: 1, rot: -0.32, tex: kiosk3 },
      ].map((k, i) => (
        <group key={i} position={[k.x, 0, k.z]} rotation={[0, k.rot, 0]}>
          <InkCylinder args={[1.5, 1.7, 0.4, 12]} position={[0, 0.2, 0]} color="#334155" outline={0.04} />
          <InkBox size={[2.6, 4.4, 0.42]} position={[0, 2.55, 0]} color="#111827" outline={0.055} />
          <mesh position={[0, 2.55, 0.23]}>
            <planeGeometry args={[2.28, 3.92]} />
            <meshBasicMaterial map={k.tex} />
          </mesh>
        </group>
      ))}

      {/* Golden Trophy Podium */}
      <group position={[-1, 0, 3.4]}>
        <InkBox size={[4.2, 0.8, 2.2]} position={[0, 0.4, 0]} color="#1e293b" outline={0.045} />
        <InkCylinder args={[0.7, 0.42, 0.9, 10]} position={[0, 1.4, 0]} color="#facc15" outline={0.04} />
        <InkCylinder args={[0.25, 0.48, 0.42, 8]} position={[0, 0.95, 0]} color="#ca8a04" outline={0.03} />
        <InkBox size={[3.8, 1.6, 0.22]} position={[0, 2.95, -0.9]} color="#0f172a" outline={0.04} />
        <mesh position={[0, 2.95, -0.77]}>
          <planeGeometry args={[3.5, 1.38]} />
          <meshBasicMaterial map={awardTex} />
        </mesh>
      </group>

      {/* Construction Sign */}
      <group position={[10, 0, -2]} rotation={[0, -0.6, 0]}>
        <InkBox size={[3.2, 1.6, 0.2]} position={[0, 2.1, 0]} color="#111111" outline={0.04} />
        <mesh position={[0, 2.1, 0.12]}>
          <planeGeometry args={[2.95, 1.35]} />
          <meshBasicMaterial map={wipTex} />
        </mesh>
        <InkCylinder args={[0.1, 0.1, 2.0, 6]} position={[0, 1.0, 0]} color="#1f2937" outline={0.02} />
      </group>
    </group>
  );
}

// Chapter 05 — Skills Lab (Neon AI City + Giant Controller + Orbiting Skill Totems!)
function Chapter05Diorama() {
  const ch = CHAPTERS[4];
  const y = getTerrainHeight(ch.position[0], ch.position[1]);
  const orbitRef = useRef<THREE.Group>(null);
  const aiTex = useMemo(
    () =>
      makeSignTexture(['AI · ML · RAG', 'AGENTIC TECH'], {
        bg: '#2e1065',
        fg: '#f0abfc',
        subColor: '#67e8f9',
        border: '#e879f9',
        fontSize: 54,
        subFontSize: 32,
      }),
    []
  );
  const skillTextures = useMemo(
    () => ORBITING_SKILL_TOTEMS.map((s) => makeSkillCubeTexture(s.name, s.color)),
    []
  );

  useEffect(() => () => {
    aiTex.dispose();
    skillTextures.forEach((t) => t.dispose());
  }, [aiTex, skillTextures]);

  useFrame((state) => {
    if (orbitRef.current) {
      orbitRef.current.rotation.y = state.clock.elapsedTime * 0.32;
    }
  });

  return (
    <group position={[ch.position[0], y, ch.position[1]]}>
      {/* Giant Stylized Game Controller Monolith (echoes pranaybisht.com Ch 04!) */}
      <group position={[2, 2.1, 0]} rotation={[0, -0.95, 0]}>
        <InkBox size={[4.6, 2.2, 1.1]} color="#e2e8f0" outline={0.06} />
        <InkCylinder args={[0.95, 0.95, 1.1, 14]} position={[-2.2, -0.7, 0]} rotation={[Math.PI / 2, 0, 0]} color="#cbd5e1" outline={0.05} />
        <InkCylinder args={[0.95, 0.95, 1.1, 14]} position={[2.2, -0.7, 0]} rotation={[Math.PI / 2, 0, 0]} color="#cbd5e1" outline={0.05} />
        {/* D-Pad */}
        <InkBox size={[0.85, 0.25, 0.24]} position={[-1.3, 0.1, 0.62]} color="#111111" outline={0.02} />
        <InkBox size={[0.25, 0.85, 0.24]} position={[-1.3, 0.1, 0.62]} color="#111111" outline={0.02} />
        {/* Action buttons */}
        {[
          { p: [1.3, 0.42, 0.62] as [number, number, number], c: '#facc15' },
          { p: [1.3, -0.22, 0.62] as [number, number, number], c: '#22c55e' },
          { p: [0.96, 0.1, 0.62] as [number, number, number], c: '#3b82f6' },
          { p: [1.64, 0.1, 0.62] as [number, number, number], c: '#ef4444' },
        ].map((btn, i) => (
          <mesh key={i} position={btn.p} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.19, 0.19, 0.22, 10]} />
            <meshBasicMaterial color={btn.c} />
          </mesh>
        ))}
      </group>

      {/* Dark Neon Skyscrapers + Glowing AI Sign */}
      <group position={[9, 0, -5]} rotation={[0, -1.1, 0]}>
        <InkBox size={[4.2, 11.2, 3.8]} position={[-2.5, 5.6, 0]} color="#111827" outline={0.06} />
        <InkBox size={[3.8, 8.6, 3.4]} position={[2.8, 4.3, 0.8]} color="#1e1b4b" outline={0.06} />
        <mesh position={[-2.5, 6.2, 1.98]}>
          <planeGeometry args={[3.6, 2.2]} />
          <meshBasicMaterial map={aiTex} />
        </mesh>
        {/* Glowing neon window strips */}
        {[2.4, 4.0, 7.6, 9.2].map((wy, i) => (
          <mesh key={i} position={[-2.5, wy, 1.94]}>
            <planeGeometry args={[2.8, 0.25]} />
            <meshBasicMaterial color={i % 2 === 0 ? '#22d3ee' : '#e879f9'} />
          </mesh>
        ))}
      </group>

      {/* Orbiting Interactive Skill Totem Cubes! */}
      <group ref={orbitRef} position={[2, 4.8, 0]}>
        {ORBITING_SKILL_TOTEMS.map((s, i) => {
          const angle = (i / ORBITING_SKILL_TOTEMS.length) * Math.PI * 2;
          const r = 6.2;
          return (
            <group
              key={s.name}
              position={[Math.cos(angle) * r, Math.sin(i * 1.4) * 1.1, Math.sin(angle) * r]}
              rotation={[0, -angle, 0]}
            >
              <mesh castShadow>
                <boxGeometry args={[1.38, 1.38, 1.38]} />
                <meshBasicMaterial map={skillTextures[i]} />
              </mesh>
            </group>
          );
        })}
      </group>
    </group>
  );
}

// Chapter 06 — Contact Shrine (Giant Cyan Flip-Phone Monolith + Torii Gate + Gazebo + Koi Pond!)
function Chapter06Diorama() {
  const ch = CHAPTERS[5];
  const y = getTerrainHeight(ch.position[0], ch.position[1]);
  const beaconRef = useRef<THREE.Mesh>(null);
  const phoneTex = useMemo(() => makePhoneScreenTexture(), []);
  useEffect(() => () => phoneTex.dispose(), [phoneTex]);

  useFrame((state) => {
    if (beaconRef.current) {
      const pulse = 0.6 + 0.4 * Math.sin(state.clock.elapsedTime * 5.2);
      beaconRef.current.scale.setScalar(0.9 + pulse * 0.28);
    }
  });

  return (
    <group position={[ch.position[0], y, ch.position[1]]}>
      {/* Glowing circular dais */}
      <InkCylinder args={[4.2, 4.5, 0.36, 20]} position={[0, 0.18, 0]} color="#4c1d95" outline={0.05} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.38, 0]}>
        <ringGeometry args={[3.7, 4.15, 28]} />
        <meshBasicMaterial color="#67e8f9" />
      </mesh>

      {/* Giant Glowing Retro Flip-Phone Monolith (exact echo of pranaybisht.com Ch 06!) */}
      <group position={[0, 0.36, 0]} rotation={[0, -0.52, 0]}>
        <InkBox size={[4.2, 8.6, 1.35]} position={[0, 4.3, 0]} color="#1e293b" outline={0.065} emissive="#0891b2" emissiveIntensity={0.35} />
        {/* Cyan neon rim frame */}
        <mesh position={[0, 6.2, 0.72]}>
          <planeGeometry args={[3.55, 3.55]} />
          <meshBasicMaterial map={phoneTex} />
        </mesh>
        {/* Center call dial + green/red buttons */}
        <mesh position={[0, 3.85, 0.72]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.56, 0.56, 0.14, 16]} />
          <meshBasicMaterial color="#e0f2fe" />
        </mesh>
        <mesh position={[-1.25, 3.85, 0.72]}>
          <boxGeometry args={[0.82, 0.32, 0.12]} />
          <meshBasicMaterial color="#22c55e" />
        </mesh>
        <mesh position={[1.25, 3.85, 0.72]}>
          <boxGeometry args={[0.82, 0.32, 0.12]} />
          <meshBasicMaterial color="#ef4444" />
        </mesh>
        {/* Glowing keypad grid */}
        {[0, 1, 2, 3].map((row) =>
          [0, 1, 2].map((col) => (
            <mesh key={`${row}-${col}`} position={[(col - 1) * 1.1, 2.85 - row * 0.65, 0.72]}>
              <boxGeometry args={[0.78, 0.42, 0.1]} />
              <meshBasicMaterial color="#e0f2fe" />
            </mesh>
          ))
        )}
        {/* Antenna + blinking red beacon */}
        <InkCylinder args={[0.14, 0.18, 1.8, 8]} position={[1.45, 9.4, 0]} color="#94a3b8" outline={0.03} />
        <mesh ref={beaconRef} position={[1.45, 10.45, 0]}>
          <sphereGeometry args={[0.32, 12, 12]} />
          <meshBasicMaterial color="#ef4444" />
        </mesh>
      </group>

      {/* Crimson Torii Gate */}
      <group position={[6.5, 0, -2.5]} rotation={[0, -0.82, 0]}>
        <InkCylinder args={[0.32, 0.38, 6.2, 8]} position={[-2.2, 3.1, 0]} color="#b91c1c" outline={0.045} />
        <InkCylinder args={[0.32, 0.38, 6.2, 8]} position={[2.2, 3.1, 0]} color="#b91c1c" outline={0.045} />
        <InkBox size={[6.6, 0.52, 0.7]} position={[0, 6.2, 0]} color="#dc2626" outline={0.05} />
        <InkBox size={[7.2, 0.28, 0.9]} position={[0, 6.56, 0]} color="#111111" outline={0.03} />
        <InkBox size={[5.4, 0.42, 0.46]} position={[0, 4.9, 0]} color="#b91c1c" outline={0.04} />
      </group>

      {/* Reflective Koi Pond Strip */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[6.5, 0.06, 2.5]}>
        <circleGeometry args={[3.4, 24]} />
        <meshBasicMaterial color="#0284c7" />
      </mesh>

      {/* Wooden Japanese Gazebo */}
      <group position={[-7, 0, 5]}>
        <InkCylinder args={[2.8, 3.1, 0.4, 8]} position={[0, 0.2, 0]} color="#57534e" outline={0.04} />
        {[[-1.8, -1.8], [1.8, -1.8], [-1.8, 1.8], [1.8, 1.8]].map(([px, pz], i) => (
          <InkCylinder key={i} args={[0.16, 0.18, 3.2, 6]} position={[px, 1.8, pz]} color="#451a03" outline={0.025} />
        ))}
        <InkCone args={[3.7, 2.2, 6]} position={[0, 4.3, 0]} color="#292524" outline={0.05} />
      </group>
    </group>
  );
}

// Floating glowing marker rings on the ground around every chapter for subtle guidance
function ChapterBeaconRings() {
  const unlocked = usePortfolioStore((s) => s.unlockedChapters);
  const refs = useRef<(THREE.Mesh | null)[]>([]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    refs.current.forEach((m, i) => {
      if (!m) return;
      const s = 1 + Math.sin(t * 2.2 + i) * 0.08;
      m.scale.set(s, s, 1);
    });
  });

  return (
    <>
      {CHAPTERS.map((ch, idx) => {
        const y = getTerrainHeight(ch.position[0], ch.position[1]) + 0.12;
        const done = unlocked.includes(ch.id);
        return (
          <mesh
            key={ch.id}
            ref={(el) => {
              refs.current[idx] = el;
            }}
            rotation={[-Math.PI / 2, 0, 0]}
            position={[ch.position[0], y, ch.position[1]]}
          >
            <ringGeometry args={[5.8, 6.25, 32]} />
            <meshBasicMaterial
              color={done ? '#4ade80' : ch.accentColor}
              transparent
              opacity={done ? 0.5 : 0.72}
              depthWrite={false}
            />
          </mesh>
        );
      })}
    </>
  );
}

export function ChapterDioramas() {
  return (
    <group>
      {/* Opening-scene cottage on the left (exact framing echo of pranaybisht.com!) */}
      <Cottage position={[-18, 16]} rotation={1.18} scale={1.12} />
      <SelfieBoothProp />
      <Chapter01Diorama />
      <Chapter02Diorama />
      <Chapter03Diorama />
      <Chapter04Diorama />
      <Chapter05Diorama />
      <Chapter06Diorama />
      <ChapterBeaconRings />
    </group>
  );
}
