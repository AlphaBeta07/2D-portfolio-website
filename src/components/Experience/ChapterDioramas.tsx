'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { CHAPTERS, ORBITING_SKILL_TOTEMS } from '@/data/portfolioData';
import { LANDMARK_LAYOUT, getTerrainHeight } from '@/lib/worldTerrain';
import { getCachedTexture, loadCachedTexture } from '@/lib/textureCache';
import {
  makeBlueprintProjectTexture,
  makeKioskCardTexture,
  makeMilestoneTexture,
  makePhoneScreenTexture,
  makeSignTexture,
  makeSkillCubeTexture,
} from '@/lib/toonMaterials';
import { livePlayer, usePortfolioStore } from '@/store/usePortfolioStore';
import { InkBox, InkCone, InkCylinder } from './InkMesh';
import {
  DKTECollegeComplex,
  ExpoPavilion,
  GardenLantern,
  KoiGardenFeature,
  SelfieBoothArchitecture,
  StackedCottage,
  SteppedEarthTerrace,
  VillageWell,
} from '@/components/Architecture/Buildings';

// Demand-based, cached 3D billboard texture loader (zero startup MBs, zero pop-in!)
function useProximityTexture(
  url: string,
  fallback: THREE.CanvasTexture,
  anchor: [number, number],
  loadRadius = 68
) {
  const [tex, setTex] = useState<THREE.Texture>(() => getCachedTexture(url) ?? fallback);
  const startedRef = useRef<boolean>(Boolean(getCachedTexture(url)));
  const checkAccumRef = useRef(0);

  useFrame((_, rawDelta) => {
    if (startedRef.current) return;
    checkAccumRef.current += rawDelta;
    if (checkAccumRef.current < 0.25) return;
    checkAccumRef.current = 0;

    if (Math.hypot(livePlayer.x - anchor[0], livePlayer.z - anchor[1]) <= loadRadius) {
      startedRef.current = true;
      void loadCachedTexture(url)
        .then((loaded) => setTex(loaded))
        .catch(() => {
          // stay on procedural blueprint fallback without failing
        });
    }
  });

  useEffect(() => {
    const cached = getCachedTexture(url);
    if (cached) {
      startedRef.current = true;
      setTex(cached);
    } else {
      setTex(fallback);
    }
  }, [url, fallback]);

  return tex;
}

// Lightweight distance-based visibility culling for far-flung chapter districts (RTX 4050 friendly!)
function DioramaZone({
  anchor,
  maxDist = 235,
  children,
}: {
  anchor: [number, number];
  maxDist?: number;
  children: React.ReactNode;
}) {
  const grpRef = useRef<THREE.Group>(null);
  const accumRef = useRef(0);

  useFrame((_, rawDelta) => {
    accumRef.current += rawDelta;
    if (accumRef.current < 0.3) return;
    accumRef.current = 0;
    if (!grpRef.current) return;
    const d = Math.hypot(livePlayer.x - anchor[0], livePlayer.z - anchor[1]);
    grpRef.current.visible = d <= maxDist;
  });

  return <group ref={grpRef}>{children}</group>;
}

// Chapter 01 — Introduction (3-tier stepped earth terrace + hill shrine + stacked cottage + cow + signs)
function Chapter01Diorama() {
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

  useEffect(() => {
    return () => {
      milestoneTex.dispose();
      welcomeTex.dispose();
    };
  }, [milestoneTex, welcomeTex]);

  const ter = LANDMARK_LAYOUT.ch1Terrace;
  const cot = LANDMARK_LAYOUT.ch1CottageMain;
  const mil = LANDMARK_LAYOUT.ch1Milestone;
  const wel = LANDMARK_LAYOUT.ch1Welcome;
  const pk = LANDMARK_LAYOUT.ch1Peak;
  const cow = LANDMARK_LAYOUT.ch1Cow;

  return (
    <group>
      <SteppedEarthTerrace position={ter} />
      <StackedCottage
        position={cot}
        rotation={0.72}
        scale={0.96}
        roofColor="#34475e"
        annexSide="left"
        width={6.4}
        depth={4.8}
      />

      {/* Indian Yellow/White Milestone: 0 km ICHALKARANJI */}
      <group position={[mil[0], getTerrainHeight(mil[0], mil[1]), mil[1]]} rotation={[0, -0.35, 0]}>
        <InkBox size={[1.6, 2.0, 0.55]} position={[0, 1.0, 0]} color="#f8f8f5" outline={0.045} />
        <mesh position={[0, 1.0, 0.29]}>
          <planeGeometry args={[1.42, 1.82]} />
          <meshBasicMaterial map={milestoneTex} />
        </mesh>
      </group>

      {/* Welcome Sign */}
      <group position={[wel[0], getTerrainHeight(wel[0], wel[1]), wel[1]]} rotation={[0, -0.25, 0]}>
        <InkCylinder args={[0.12, 0.12, 4.2, 6]} position={[-2.1, 2.1, 0]} color="#1f2937" outline={0.03} />
        <InkCylinder args={[0.12, 0.12, 4.2, 6]} position={[2.1, 2.1, 0]} color="#1f2937" outline={0.03} />
        <InkBox size={[5.2, 2.4, 0.28]} position={[0, 3.2, 0]} color="#111111" outline={0.05} />
        <mesh position={[0, 3.2, 0.16]}>
          <planeGeometry args={[4.9, 2.15]} />
          <meshBasicMaterial map={welcomeTex} />
        </mesh>
      </group>

      {/* Sahyadri snow-capped peak behind stepped terrace + prayer flags */}
      <group position={[pk[0], getTerrainHeight(pk[0], pk[1]) - 1.4, pk[1]]}>
        <InkCone args={[13.2, 6.2, 7]} position={[0, 2.6, 0]} color="#4a5d3b" outline={0.07} />
        <InkCone args={[9.4, 17.5, 6]} position={[0, 8.6, 0]} color="#3a332d" outline={0.09} />
        <InkCone args={[4.0, 6.8, 6]} position={[0, 13.8, 0]} color="#f1f5f9" outline={0.06} />
        <InkCylinder args={[0.08, 0.08, 2.4, 6]} position={[0, 17.8, 0]} color="#111111" outline={0.02} />
        <InkBox size={[1.25, 0.72, 0.08]} position={[0.62, 18.6, 0]} color="#dc2626" outline={0.02} />
      </group>

      {/* Prayer flags strung high near peak */}
      {[-3.2, -2.1, -1.0, 0.1, 1.2, 2.3].map((px, i) => {
        const flagCols = ['#ef4444', '#facc15', '#22c55e', '#3b82f6', '#ffffff', '#f97316'];
        return (
          <InkBox
            key={i}
            size={[0.55, 0.48, 0.05]}
            position={[pk[0] + px - 1.2, getTerrainHeight(pk[0], pk[1]) + 7.2 - Math.abs(i - 2.5) * 0.14, pk[1] + 7.0]}
            color={flagCols[i]}
            outline={0.02}
          />
        );
      })}

      {/* Friendly spotted low-poly cow */}
      <group position={[cow[0], getTerrainHeight(cow[0], cow[1]), cow[1]]} rotation={[0, 0.65, 0]}>
        <InkBox size={[1.8, 1.05, 0.95]} position={[0, 1.15, 0]} color="#fafaf9" outline={0.04} />
        <InkBox size={[0.65, 0.52, 0.98]} position={[0.15, 1.25, 0]} color="#854d0e" outline={0} />
        <InkBox size={[0.62, 0.58, 0.62]} position={[1.05, 1.48, 0]} color="#fafaf9" outline={0.035} />
        {[[-0.6, -0.32], [-0.6, 0.32], [0.6, -0.32], [0.6, 0.32]].map(([lx, lz], i) => (
          <InkBox key={i} size={[0.2, 0.72, 0.2]} position={[lx, 0.36, lz]} color="#e7e5e4" outline={0.025} />
        ))}
      </group>
      <GardenLantern position={[mil[0] + 2.8, mil[1] + 2.4]} />
    </group>
  );
}

// AREA 03 — Sahyadri Residential Village (5 distinct non-repetitive stylized houses + well + lanterns!)
function ResidentialVillage() {
  return (
    <DioramaZone anchor={[-70, 22]} maxDist={235}>
      <StackedCottage
        position={LANDMARK_LAYOUT.villageHouse1}
        rotation={0.32}
        scale={0.94}
        upperColor="#c9c3b6"
        lowerColor="#64584c"
        roofColor="#7c3424"
        roofUnderside="#421a11"
        annexSide="right"
        width={6.4}
        depth={4.8}
      />
      <StackedCottage
        position={LANDMARK_LAYOUT.villageHouse2}
        rotation={-0.48}
        scale={1.06}
        upperColor="#d2ccbf"
        lowerColor="#575148"
        roofColor="#34475e"
        roofUnderside="#1b2636"
        annexSide="left"
        width={7.2}
        depth={5.2}
      />
      <StackedCottage
        position={LANDMARK_LAYOUT.villageHouse3}
        rotation={1.1}
        scale={0.98}
        upperColor="#dfd7c3"
        lowerColor="#6b5646"
        roofColor="#2d573d"
        roofUnderside="#162e1f"
        annexSide="none"
        width={6.0}
        depth={5.2}
      />
      <StackedCottage
        position={LANDMARK_LAYOUT.villageHouse4}
        rotation={2.65}
        scale={1.02}
        upperColor="#c4beb2"
        lowerColor="#554d44"
        roofColor="#394c68"
        roofUnderside="#1a2434"
        annexSide="right"
        width={6.8}
        depth={4.6}
      />
      <StackedCottage
        position={LANDMARK_LAYOUT.villageHouse5}
        rotation={-1.15}
        scale={0.88}
        upperColor="#dbd3c2"
        lowerColor="#615246"
        roofColor="#854229"
        roofUnderside="#452113"
        annexSide="left"
        width={5.8}
        depth={4.4}
      />
      <VillageWell position={LANDMARK_LAYOUT.villageWell} />
      <GardenLantern position={[-62, 26]} />
      <GardenLantern position={[-76, 20]} />
      <GardenLantern position={[-66, 33]} />
    </DioramaZone>
  );
}

// Chapter 03 — Projects Expo (Cream Domed Pavilion + real screenshot billboards + PuneBus + Quaddle + Giant Camera!)
function Chapter03Diorama() {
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

  const ch3Anchor = LANDMARK_LAYOUT.ch3Arch;
  const threadTex = useProximityTexture('/threadcountymain.png', fbThread, ch3Anchor, 72);
  const puneTex = useProximityTexture('/punebus1.png', fbPune, ch3Anchor, 72);
  const camTex = useProximityTexture('/camassis1.png', fbCam, ch3Anchor, 72);
  const notesTex = useProximityTexture('/notespathvmain.png', fbNotes, LANDMARK_LAYOUT.ch3Notes, 72);

  useEffect(() => {
    return () => {
      fbThread.dispose();
      fbPune.dispose();
      fbCam.dispose();
      fbNotes.dispose();
      headerTex.dispose();
    };
  }, [fbThread, fbPune, fbCam, fbNotes, headerTex]);

  const pav = LANDMARK_LAYOUT.ch3Pavilion;
  const arch = LANDMARK_LAYOUT.ch3Arch;
  const notes = LANDMARK_LAYOUT.ch3Notes;
  const bus = LANDMARK_LAYOUT.ch3Bus;
  const quad = LANDMARK_LAYOUT.ch3Quaddle;
  const cam = LANDMARK_LAYOUT.ch3Camera;

  return (
    <DioramaZone anchor={ch3Anchor} maxDist={255}>
      <ExpoPavilion position={pav} />

      {/* Central Expo Header Arch + Real Screenshot Billboards */}
      <group position={[arch[0], getTerrainHeight(arch[0], arch[1]), arch[1]]}>
        <InkBox size={[11.2, 2.2, 0.7]} position={[0, 7.6, 0]} color="#0f172a" outline={0.06} />
        <mesh position={[0, 7.6, 0.38]}>
          <planeGeometry args={[10.4, 1.8]} />
          <meshBasicMaterial map={headerTex} />
        </mesh>
        <InkCylinder args={[0.25, 0.3, 8.2, 8]} position={[-4.9, 4.1, 0]} color="#1e293b" outline={0.04} />
        <InkCylinder args={[0.25, 0.3, 8.2, 8]} position={[4.9, 4.1, 0]} color="#1e293b" outline={0.04} />

        {[
          { x: -6.4, z: 2.4, rot: 0.25, tex: threadTex, border: '#22c55e' },
          { x: 0, z: 0.8, rot: 0, tex: puneTex, border: '#f59e0b' },
          { x: 6.4, z: 2.4, rot: -0.25, tex: camTex, border: '#ec4899' },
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
      <group position={[notes[0], getTerrainHeight(notes[0], notes[1]) + 2.9, notes[1]]} rotation={[0, -0.75, 0]}>
        <InkBox size={[4.2, 2.8, 0.28]} color="#38bdf8" outline={0.05} />
        <mesh position={[0, 0, 0.16]}>
          <planeGeometry args={[3.8, 2.4]} />
          <meshBasicMaterial map={notesTex} />
        </mesh>
      </group>

      {/* Mini 3D PMPML PuneBus Vehicle */}
      <group position={[bus[0], getTerrainHeight(bus[0], bus[1]), bus[1]]} rotation={[0, 0.45, 0]}>
        <InkBox size={[2.2, 2.0, 5.4]} position={[0, 1.45, 0]} color="#f59e0b" outline={0.05} />
        <InkBox size={[2.22, 0.6, 5.42]} position={[0, 1.0, 0]} color="#16a34a" outline={0} />
        <InkBox size={[2.0, 0.72, 0.15]} position={[0, 1.88, 2.7]} color="#bae6fd" outline={0.02} />
        {[[-1.12, -1.5], [1.12, -1.5], [-1.12, 1.5], [1.12, 1.5]].map(([wx, wz], i) => (
          <InkCylinder key={i} args={[0.42, 0.42, 0.26, 10]} position={[wx, 0.42, wz]} rotation={[0, 0, Math.PI / 2]} color="#111111" outline={0.025} />
        ))}
      </group>

      {/* Mini 3D Quaddle Quadruped Robot Dog */}
      <group position={[quad[0], getTerrainHeight(quad[0], quad[1]), quad[1]]} rotation={[0, 0.35, 0]}>
        <InkBox size={[1.1, 0.55, 1.65]} position={[0, 0.85, 0]} color="#e2e8f0" outline={0.035} />
        <InkBox size={[0.72, 0.48, 0.55]} position={[0, 1.25, 0.8]} color="#1e293b" outline={0.03} />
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

      {/* Giant Stylized Retro Camera */}
      <group position={[cam[0], getTerrainHeight(cam[0], cam[1]), cam[1]]} rotation={[0, -0.55, 0]}>
        <InkBox size={[3.6, 2.3, 1.55]} position={[0, 1.35, 0]} color="#1f2937" outline={0.06} />
        <InkBox size={[1.2, 0.55, 0.85]} position={[0, 2.65, 0]} color="#374151" outline={0.04} />
        <InkCylinder args={[0.88, 0.96, 0.95, 16]} position={[0, 1.35, 1.05]} rotation={[Math.PI / 2, 0, 0]} color="#111827" outline={0.05} />
        <InkCylinder args={[0.62, 0.62, 0.12, 16]} position={[0, 1.35, 1.56]} rotation={[Math.PI / 2, 0, 0]} color="#38bdf8" outline={0.02} />
      </group>
    </DioramaZone>
  );
}

// Chapter 04 — Career District & Experience Site (Tower Crane + Site Office + Kiosks + Trophy Podium!)
function Chapter04Diorama() {
  const craneArmRef = useRef<THREE.Group>(null);
  const kiosk1 = useMemo(() => makeKioskCardTexture('INTERNSHIP', 'SUNBEAM AI', '#22c55e', [60, 120, 165, 140, 195]), []);
  const kiosk2 = useMemo(() => makeKioskCardTexture('FREELANCE', 'TEXTILEGURU', '#f59e0b', [80, 130, 100, 175, 155]), []);
  const kiosk3 = useMemo(() => makeKioskCardTexture('CAMPUS LEAD', 'GOOGLE · GFG', '#3b82f6', [110, 150, 190, 170, 210]), []);
  const wipTex = useMemo(() => makeSignTexture(['WORK IN', 'PROGRESS'], { bg: '#f59e0b', fg: '#111111', border: '#111111', fontSize: 58 }), []);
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

  useEffect(() => {
    return () => {
      kiosk1.dispose();
      kiosk2.dispose();
      kiosk3.dispose();
      wipTex.dispose();
      awardTex.dispose();
    };
  }, [kiosk1, kiosk2, kiosk3, wipTex, awardTex]);

  useFrame((state) => {
    if (craneArmRef.current) {
      craneArmRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.25) * 0.28 - 0.5;
    }
  });

  const crn = LANDMARK_LAYOUT.ch4Crane;
  const off = LANDMARK_LAYOUT.ch4Office;
  const k1 = LANDMARK_LAYOUT.ch4Kiosk1;
  const k2 = LANDMARK_LAYOUT.ch4Kiosk2;
  const k3 = LANDMARK_LAYOUT.ch4Kiosk3;
  const pod = LANDMARK_LAYOUT.ch4Podium;
  const wip = LANDMARK_LAYOUT.ch4Wip;

  return (
    <DioramaZone anchor={crn} maxDist={255}>
      <StackedCottage
        position={off}
        rotation={-0.62}
        scale={0.96}
        upperColor="#d9d4c9"
        lowerColor="#4e525c"
        roofColor="#b45309"
        roofUnderside="#5c2804"
        annexSide="none"
        width={6.8}
        depth={4.8}
      />

      <group position={[crn[0], getTerrainHeight(crn[0], crn[1]), crn[1]]}>
        <InkBox size={[1.15, 16.5, 1.15]} position={[0, 8.25, 0]} color="#eab308" outline={0.055} />
        <group ref={craneArmRef} position={[0, 16.0, 0]}>
          <InkBox size={[17.5, 0.95, 1.05]} position={[-4.2, 0, 0]} color="#facc15" outline={0.055} />
          <InkBox size={[2.4, 1.5, 1.7]} position={[3.8, -0.3, 0]} color="#1f2937" outline={0.05} />
          <InkCylinder args={[0.05, 0.05, 6.2, 5]} position={[-10.2, -3.4, 0]} color="#111111" outline={0} />
          <InkBox size={[0.8, 0.45, 0.8]} position={[-10.2, -6.6, 0]} color="#dc2626" outline={0.03} />
        </group>
      </group>

      {[
        { pos: k1, rot: 0.28, tex: kiosk1, awning: '#16a34a' },
        { pos: k2, rot: -0.05, tex: kiosk2, awning: '#d97706' },
        { pos: k3, rot: -0.38, tex: kiosk3, awning: '#2563eb' },
      ].map((k, i) => (
        <group key={i} position={[k.pos[0], getTerrainHeight(k.pos[0], k.pos[1]), k.pos[1]]} rotation={[0, k.rot, 0]}>
          <InkCylinder args={[1.6, 1.85, 0.42, 12]} position={[0, 0.21, 0]} color="#334155" outline={0.04} />
          <InkBox size={[2.75, 4.5, 0.5]} position={[0, 2.6, 0]} color="#111827" outline={0.055} />
          <InkBox size={[3.15, 0.34, 1.45]} position={[0, 4.98, 0.22]} color={k.awning} outline={0.04} />
          <mesh position={[0, 2.6, 0.27]}>
            <planeGeometry args={[2.35, 3.98]} />
            <meshBasicMaterial map={k.tex} />
          </mesh>
        </group>
      ))}

      <group position={[pod[0], getTerrainHeight(pod[0], pod[1]), pod[1]]} rotation={[0, -0.45, 0]}>
        <InkBox size={[4.2, 0.8, 2.2]} position={[0, 0.4, 0]} color="#1e293b" outline={0.045} />
        <InkCylinder args={[0.7, 0.42, 0.9, 10]} position={[0, 1.4, 0]} color="#facc15" outline={0.04} />
        <InkCylinder args={[0.25, 0.48, 0.42, 8]} position={[0, 0.95, 0]} color="#ca8a04" outline={0.03} />
        <InkBox size={[3.8, 1.6, 0.22]} position={[0, 2.95, -0.9]} color="#0f172a" outline={0.04} />
        <mesh position={[0, 2.95, -0.77]}>
          <planeGeometry args={[3.5, 1.38]} />
          <meshBasicMaterial map={awardTex} />
        </mesh>
      </group>

      <group position={[wip[0], getTerrainHeight(wip[0], wip[1]), wip[1]]} rotation={[0, -0.6, 0]}>
        <InkBox size={[3.2, 1.6, 0.2]} position={[0, 2.1, 0]} color="#111111" outline={0.04} />
        <mesh position={[0, 2.1, 0.12]}>
          <planeGeometry args={[2.95, 1.35]} />
          <meshBasicMaterial map={wipTex} />
        </mesh>
        <InkCylinder args={[0.1, 0.1, 2.0, 6]} position={[0, 1.0, 0]} color="#1f2937" outline={0.02} />
      </group>
    </DioramaZone>
  );
}

// Chapter 05 — Neon AI Metropolis & Skills Lab (4 stepped skyline towers + giant controller + orbiting totems!)
function Chapter05Diorama() {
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

  useEffect(() => {
    return () => {
      aiTex.dispose();
      skillTextures.forEach((t) => t.dispose());
    };
  }, [aiTex, skillTextures]);

  useFrame((state) => {
    if (orbitRef.current) orbitRef.current.rotation.y = state.clock.elapsedTime * 0.32;
  });

  const ctl = LANDMARK_LAYOUT.ch5Controller;
  const sky = LANDMARK_LAYOUT.ch5Skyscrapers;

  return (
    <DioramaZone anchor={ctl} maxDist={260}>
      {/* Raised octagonal dais + Giant Controller Monolith */}
      <group position={[ctl[0], getTerrainHeight(ctl[0], ctl[1]), ctl[1]]}>
        <InkCylinder args={[3.4, 3.8, 0.5, 8]} position={[0, 0.25, 0]} color="#1e1b4b" outline={0.045} />
        <group position={[0, 2.45, 0]} rotation={[0, -0.95, 0]}>
          <InkBox size={[4.6, 2.2, 1.1]} color="#e2e8f0" outline={0.06} />
          <InkCylinder args={[0.95, 0.95, 1.1, 14]} position={[-2.2, -0.7, 0]} rotation={[Math.PI / 2, 0, 0]} color="#cbd5e1" outline={0.05} />
          <InkCylinder args={[0.95, 0.95, 1.1, 14]} position={[2.2, -0.7, 0]} rotation={[Math.PI / 2, 0, 0]} color="#cbd5e1" outline={0.05} />
          <InkBox size={[0.85, 0.25, 0.24]} position={[-1.3, 0.1, 0.62]} color="#111111" outline={0.02} />
          <InkBox size={[0.25, 0.85, 0.24]} position={[-1.3, 0.1, 0.62]} color="#111111" outline={0.02} />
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
      </group>

      {/* Stepped Multi-Tower Neon AI Skyline */}
      <group position={[sky[0], getTerrainHeight(sky[0], sky[1]), sky[1]]} rotation={[0, -1.1, 0]}>
        <InkBox size={[4.6, 12.6, 4.0]} position={[-3.2, 6.3, 0]} color="#111827" outline={0.06} />
        <InkBox size={[3.2, 2.8, 2.8]} position={[-3.2, 13.8, 0]} color="#1e293b" outline={0.045} />
        <InkCylinder args={[0.08, 0.12, 3.2, 6]} position={[-3.2, 16.6, 0]} color="#e879f9" outline={0.02} />

        <InkBox size={[4.2, 9.8, 3.8]} position={[2.8, 4.9, 1.0]} color="#1e1b4b" outline={0.06} />
        <InkBox size={[3.0, 2.2, 2.8]} position={[2.8, 10.8, 1.0]} color="#312e81" outline={0.04} />

        <InkBox size={[3.6, 7.6, 3.2]} position={[7.4, 3.8, -1.4]} color="#0f172a" outline={0.055} />
        <InkBox size={[3.4, 6.8, 3.0]} position={[-7.8, 3.4, -1.8]} color="#172554" outline={0.055} />

        <mesh position={[-3.2, 7.4, 2.04]}>
          <planeGeometry args={[3.9, 2.3]} />
          <meshBasicMaterial map={aiTex} />
        </mesh>
        {[2.4, 4.0, 9.6, 11.4].map((wy, i) => (
          <mesh key={i} position={[-3.2, wy, 2.03]}>
            <planeGeometry args={[3.1, 0.25]} />
            <meshBasicMaterial color={i % 2 === 0 ? '#22d3ee' : '#e879f9'} />
          </mesh>
        ))}
        {[2.6, 4.4, 6.2, 8.0].map((wy, i) => (
          <mesh key={`b-${i}`} position={[2.8, wy, 2.93]}>
            <planeGeometry args={[2.8, 0.22]} />
            <meshBasicMaterial color={i % 2 === 0 ? '#38bdf8' : '#a855f7'} />
          </mesh>
        ))}
      </group>

      {/* Orbiting Interactive Skill Totem Cubes */}
      <group ref={orbitRef} position={[ctl[0], getTerrainHeight(ctl[0], ctl[1]) + 5.2, ctl[1]]}>
        {ORBITING_SKILL_TOTEMS.map((s, i) => {
          const angle = (i / ORBITING_SKILL_TOTEMS.length) * Math.PI * 2;
          const r = 6.6;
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
    </DioramaZone>
  );
}

// Chapter 06 — Contact Shrine & Koi Garden (Flip-Phone Monolith + Torii Gate + Boulder Pond + Red Bridge + Gazebo!)
function Chapter06Diorama() {
  const beaconRef = useRef<THREE.Mesh>(null);
  const phoneTex = useMemo(() => makePhoneScreenTexture(), []);
  useEffect(() => () => phoneTex.dispose(), [phoneTex]);

  useFrame((state) => {
    if (beaconRef.current) {
      const pulse = 0.6 + 0.4 * Math.sin(state.clock.elapsedTime * 5.2);
      beaconRef.current.scale.setScalar(0.9 + pulse * 0.28);
    }
  });

  const ph = LANDMARK_LAYOUT.ch6Phone;
  const tor = LANDMARK_LAYOUT.ch6Torii;
  const pnd = LANDMARK_LAYOUT.ch6Pond;
  const gaz = LANDMARK_LAYOUT.ch6Gazebo;

  return (
    <DioramaZone anchor={ph} maxDist={260}>
      <group position={[ph[0], getTerrainHeight(ph[0], ph[1]), ph[1]]}>
        <InkCylinder args={[4.2, 4.5, 0.36, 20]} position={[0, 0.18, 0]} color="#4c1d95" outline={0.05} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.38, 0]}>
          <ringGeometry args={[3.7, 4.15, 28]} />
          <meshBasicMaterial color="#67e8f9" />
        </mesh>

        {/* Face NW (-3pi/4) straight toward the main road bend & forest path junction */}
        <group position={[0, 0.36, 0]} rotation={[0, (-3 * Math.PI) / 4, 0]}>
          <InkBox size={[4.2, 8.6, 1.35]} position={[0, 4.3, 0]} color="#1e293b" outline={0.065} emissive="#0891b2" emissiveIntensity={0.35} />
          <mesh position={[0, 6.2, 0.72]}>
            <planeGeometry args={[3.55, 3.55]} />
            <meshBasicMaterial map={phoneTex} />
          </mesh>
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
          {[0, 1, 2, 3].map((row) =>
            [0, 1, 2].map((col) => (
              <mesh key={`${row}-${col}`} position={[(col - 1) * 1.1, 2.85 - row * 0.65, 0.72]}>
                <boxGeometry args={[0.78, 0.42, 0.1]} />
                <meshBasicMaterial color="#e0f2fe" />
              </mesh>
            ))
          )}
          <InkCylinder args={[0.14, 0.18, 1.8, 8]} position={[1.45, 9.4, 0]} color="#94a3b8" outline={0.03} />
          <mesh ref={beaconRef} position={[1.45, 10.45, 0]}>
            <sphereGeometry args={[0.32, 12, 12]} />
            <meshBasicMaterial color="#ef4444" />
          </mesh>
        </group>
      </group>

      {/* Crimson Torii Gate */}
      <group position={[tor[0], getTerrainHeight(tor[0], tor[1]), tor[1]]} rotation={[0, -0.82, 0]}>
        <InkCylinder args={[0.32, 0.38, 6.2, 8]} position={[-2.2, 3.1, 0]} color="#b91c1c" outline={0.045} />
        <InkCylinder args={[0.32, 0.38, 6.2, 8]} position={[2.2, 3.1, 0]} color="#b91c1c" outline={0.045} />
        <InkBox size={[6.6, 0.52, 0.7]} position={[0, 6.2, 0]} color="#dc2626" outline={0.05} />
        <InkBox size={[7.2, 0.28, 0.9]} position={[0, 6.56, 0]} color="#111111" outline={0.03} />
        <InkBox size={[5.4, 0.42, 0.46]} position={[0, 4.9, 0]} color="#b91c1c" outline={0.04} />
      </group>

      {/* Boulder-Rimmed Turquoise Koi Pond + Red Arched Footbridge + Bamboo */}
      <KoiGardenFeature position={pnd} />
      <GardenLantern position={[pnd[0] - 6.6, pnd[1] - 3.6]} />
      <GardenLantern position={[pnd[0] - 6.2, pnd[1] + 4.4]} />

      {/* Hexagonal Wooden Japanese Gazebo */}
      <group position={[gaz[0], getTerrainHeight(gaz[0], gaz[1]), gaz[1]]}>
        <InkCylinder args={[2.8, 3.1, 0.4, 8]} position={[0, 0.2, 0]} color="#57534e" outline={0.04} />
        {[[-1.8, -1.8], [1.8, -1.8], [-1.8, 1.8], [1.8, 1.8]].map(([px, pz], i) => (
          <InkCylinder key={i} args={[0.16, 0.18, 3.2, 6]} position={[px, 1.8, pz]} color="#451a03" outline={0.025} />
        ))}
        <InkCone args={[3.7, 2.2, 6]} position={[0, 4.3, 0]} color="#292524" outline={0.05} />
      </group>
    </DioramaZone>
  );
}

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
            <ringGeometry args={[6.2, 6.7, 32]} />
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
  const openBooth = usePortfolioStore((s) => s.setSelfieBoothOpen);
  return (
    <group>
      {/* AREA 01 — Spawn cottage cluster (two-tone stacked architecture matching pranaybisht.com!) */}
      <StackedCottage
        position={LANDMARK_LAYOUT.spawnCottage}
        rotation={1.15}
        scale={1.06}
        roofColor="#34475e"
        annexSide="right"
        width={6.8}
        depth={5.0}
      />
      <StackedCottage
        position={LANDMARK_LAYOUT.spawnAnnex}
        rotation={0.55}
        scale={0.78}
        upperColor="#cbc5b9"
        lowerColor="#574f45"
        roofColor="#2b425c"
        annexSide="none"
        width={5.6}
        depth={4.4}
      />
      <SelfieBoothArchitecture
        boothPos={LANDMARK_LAYOUT.selfieBooth}
        signPos={LANDMARK_LAYOUT.selfieSign}
        onOpen={() => openBooth(true)}
      />

      <Chapter01Diorama />
      <DioramaZone anchor={LANDMARK_LAYOUT.ch2Building} maxDist={260}>
        <DKTECollegeComplex
          buildingPos={LANDMARK_LAYOUT.ch2Building}
          courtPos={LANDMARK_LAYOUT.ch2Court}
          gatePos={LANDMARK_LAYOUT.ch2Arch}
          gateRot={LANDMARK_LAYOUT.ch2ArchRot}
          rickshawPos={LANDMARK_LAYOUT.ch2Rickshaw}
          signPos={LANDMARK_LAYOUT.ch2Signpost}
        />
      </DioramaZone>
      <ResidentialVillage />
      <Chapter03Diorama />
      <Chapter04Diorama />
      <Chapter05Diorama />
      <Chapter06Diorama />
      <ChapterBeaconRings />
    </group>
  );
}
