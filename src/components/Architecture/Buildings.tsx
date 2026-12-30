'use client';

import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { getTerrainHeight } from '@/lib/worldTerrain';
import { makeBrickTexture, makeSignTexture } from '@/lib/toonMaterials';
import { InkBox, InkCone, InkCylinder, InkSphere } from '@/components/Experience/InkMesh';

// Procedural decal texture for Selfie Booth front (2x2 sample Polaroids + flash + lens + retro stripes!)
function makeSelfieBoothFrontTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 640;
  const ctx = c.getContext('2d')!;

  // Cream body
  ctx.fillStyle = '#efeae0';
  ctx.fillRect(0, 0, 512, 640);

  // Retro bottom horizontal kickplate stripes (exact echo of pranaybisht.com steps/285!)
  const stripes = [
    { y: 500, h: 24, col: '#0f766e' }, // teal
    { y: 530, h: 24, col: '#ea580c' }, // orange
    { y: 560, h: 24, col: '#b91c1c' }, // crimson
    { y: 590, h: 28, col: '#1e3a8a' }, // deep blue
  ];
  stripes.forEach((s) => {
    ctx.fillStyle = s.col;
    ctx.fillRect(0, s.y, 512, s.h);
  });

  // White flash panel (top left) & round camera lens (top right)
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#1f2937';
  ctx.lineWidth = 8;
  ctx.fillRect(58, 48, 126, 118);
  ctx.strokeRect(58, 48, 126, 118);
  ctx.fillStyle = '#fef9c3';
  ctx.fillRect(72, 62, 98, 90);

  ctx.beginPath();
  ctx.arc(365, 108, 62, 0, Math.PI * 2);
  ctx.fillStyle = '#111827';
  ctx.fill();
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 8;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(348, 90, 20, 0, Math.PI * 2);
  ctx.fillStyle = '#7dd3fc';
  ctx.fill();

  // 2x2 grid of colorful sample Polaroid portraits
  const frames = [
    { x: 64, y: 210, bg: '#fca5a5', hair: '#1e293b', shirt: '#dc2626', rot: -0.04 },
    { x: 274, y: 204, bg: '#93c5fd', hair: '#451a03', shirt: '#2563eb', rot: 0.05 },
    { x: 68, y: 356, bg: '#fde047', hair: '#18181b', shirt: '#16a34a', rot: 0.03 },
    { x: 278, y: 352, bg: '#d8b4fe', hair: '#3b0764', shirt: '#9333ea', rot: -0.05 },
  ];
  frames.forEach((f) => {
    ctx.save();
    ctx.translate(f.x + 82, f.y + 66);
    ctx.rotate(f.rot);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#27272a';
    ctx.lineWidth = 4;
    ctx.fillRect(-72, -58, 144, 126);
    ctx.strokeRect(-72, -58, 144, 126);
    ctx.fillStyle = f.bg;
    ctx.fillRect(-58, -46, 116, 82);
    // Stylized silhouette portrait
    ctx.fillStyle = f.shirt;
    ctx.beginPath();
    ctx.arc(0, 44, 34, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#e7c19e';
    ctx.beginPath();
    ctx.arc(0, -4, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = f.hair;
    ctx.beginPath();
    ctx.arc(0, -11, 21, Math.PI, 0);
    ctx.fill();
    ctx.restore();
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

// 1. Stacked Two-Tone Hillside Cottage (faithful match to pranaybisht.com steps/50 & 116!)
export function StackedCottage({
  position,
  rotation = 0,
  scale = 1,
  upperColor = '#bdb8ad',
  lowerColor = '#5e574c',
  roofColor = '#34475e',
  roofUnderside = '#1b2636',
  annexSide = 'right',
  width = 6.8,
  depth = 5.0,
}: {
  position: [number, number];
  rotation?: number;
  scale?: number;
  upperColor?: string;
  lowerColor?: string;
  roofColor?: string;
  roofUnderside?: string;
  annexSide?: 'left' | 'right' | 'none';
  width?: number;
  depth?: number;
}) {
  const y = getTerrainHeight(position[0], position[1]);
  const lowerH = 2.05;
  const upperH = 2.35;
  const roofY = lowerH + upperH;
  const slopeW = width + 1.5;
  const slopeD = depth * 0.68;

  return (
    <group position={[position[0], y, position[1]]} rotation={[0, rotation, 0]} scale={scale}>
      {/* Ground floor muted taupe-umber plaster */}
      <InkBox size={[width, lowerH, depth]} position={[0, lowerH * 0.5, 0]} color={lowerColor} outline={0.055} />
      {/* Thick protruding dark-espresso horizontal belt course */}
      <InkBox size={[width + 0.34, 0.28, depth + 0.34]} position={[0, lowerH, 0]} color="#1e130e" outline={0.04} />
      {/* Upper cream-grey plaster story */}
      <InkBox size={[width - 0.08, upperH, depth - 0.08]} position={[0, lowerH + upperH * 0.5, 0]} color={upperColor} outline={0.055} />

      {/* Overhanging pitched gable roof with thick fascia bargeboards & raised ridge beam */}
      <group position={[0, roofY + 0.16, 0]}>
        <InkBox size={[slopeW, 0.32, slopeD]} position={[0, 0.72, depth * 0.29]} rotation={[0.48, 0, 0]} color={roofColor} outline={0.055} />
        <InkBox size={[slopeW, 0.14, slopeD - 0.12]} position={[0, 0.54, depth * 0.29]} rotation={[0.48, 0, 0]} color={roofUnderside} outline={0} />
        <InkBox size={[slopeW, 0.32, slopeD]} position={[0, 0.72, -depth * 0.29]} rotation={[-0.48, 0, 0]} color={roofColor} outline={0.055} />
        <InkBox size={[slopeW, 0.14, slopeD - 0.12]} position={[0, 0.54, -depth * 0.29]} rotation={[-0.48, 0, 0]} color={roofUnderside} outline={0} />
        {/* Raised ridge cap */}
        <InkBox size={[slopeW + 0.18, 0.34, 0.44]} position={[0, 1.54, 0]} color={roofUnderside} outline={0.04} />
        {/* Subtle gable end walls tucked cleanly beneath sloping roof planes */}
        {[-1, 1].map((s) => (
          <InkBox key={s} size={[0.18, 0.92, depth * 0.5]} position={[s * (width * 0.48 - 0.1), 0.36, 0]} color={upperColor} outline={0} />
        ))}
      </group>

      {/* Recessed flush near-black doorway */}
      <InkBox size={[1.1, 1.75, 0.12]} position={[0, 0.88, depth * 0.5 + 0.02]} color="#100d0c" outline={0.025} />

      {/* Tall vertical framed glowing amber windows (front & rear!) */}
      {[-width * 0.28, width * 0.28].map((wx, i) => (
        <React.Fragment key={i}>
          <group position={[wx, lowerH + upperH * 0.52, depth * 0.5]}>
            <InkBox size={[1.0, 1.38, 0.14]} color="#1c120d" outline={0.025} />
            <mesh position={[0, 0, 0.08]}>
              <planeGeometry args={[0.68, 1.04]} />
              <meshBasicMaterial color="#e8ae41" />
            </mesh>
            <mesh position={[0, 0, 0.085]}>
              <planeGeometry args={[0.46, 0.78]} />
              <meshBasicMaterial color="#fff1a3" />
            </mesh>
          </group>
          <group position={[wx, lowerH + upperH * 0.52, -depth * 0.5]} rotation={[0, Math.PI, 0]}>
            <InkBox size={[0.96, 1.32, 0.14]} color="#1c120d" outline={0.025} />
            <mesh position={[0, 0, 0.08]}>
              <planeGeometry args={[0.64, 0.98]} />
              <meshBasicMaterial color="#e8ae41" />
            </mesh>
            <mesh position={[0, 0, 0.085]}>
              <planeGeometry args={[0.42, 0.74]} />
              <meshBasicMaterial color="#fff1a3" />
            </mesh>
          </group>
        </React.Fragment>
      ))}

      {/* Optional lower stacked annex wing for varied organic village silhouettes */}
      {annexSide !== 'none' && (
        <group position={[(annexSide === 'right' ? 1 : -1) * (width * 0.5 + 1.55), 0, -0.35]}>
          <InkBox size={[3.2, 2.05, 3.6]} position={[0, 1.02, 0]} color={lowerColor} outline={0.048} />
          <InkBox size={[3.45, 0.22, 3.85]} position={[0, 2.08, 0]} color="#1e130e" outline={0.03} />
          <InkBox size={[3.9, 0.28, 2.55]} position={[0, 2.65, 0.98]} rotation={[0.46, 0, 0]} color={roofColor} outline={0.045} />
          <InkBox size={[3.9, 0.28, 2.55]} position={[0, 2.65, -0.98]} rotation={[-0.46, 0, 0]} color={roofColor} outline={0.045} />
          <InkBox size={[4.0, 0.24, 0.34]} position={[0, 3.24, 0]} color={roofUnderside} outline={0.03} />
          <group position={[0, 1.15, 1.82]}>
            <InkBox size={[0.82, 0.95, 0.12]} color="#1c120d" outline={0.02} />
            <mesh position={[0, 0, 0.07]}>
              <planeGeometry args={[0.56, 0.68]} />
              <meshBasicMaterial color="#fde068" />
            </mesh>
          </group>
        </group>
      )}
    </group>
  );
}

// 2. Stepped 3-Tier Circular Earth-and-Grass Terrace + Cream/Red Hill Temple (exact match to steps/116!)
export function SteppedEarthTerrace({ position }: { position: [number, number] }) {
  const y = getTerrainHeight(position[0], position[1]);
  const tiers = [
    { r: 7.4, h: 1.85, y: 0.92 },
    { r: 5.5, h: 1.75, y: 2.7 },
    { r: 3.7, h: 1.65, y: 4.35 },
  ];
  return (
    <group position={[position[0], y, position[1]]}>
      {tiers.map((t, i) => (
        <group key={i} position={[0, t.y, 0]}>
          {/* Deep earth-brown vertical riser */}
          <InkCylinder args={[t.r, t.r + 0.18, t.h, 18]} color="#47280b" outline={0.055} />
          {/* Lush crisp green grass rim cap */}
          <InkCylinder args={[t.r + 0.1, t.r + 0.1, 0.16, 18]} position={[0, t.h * 0.5 + 0.06, 0]} color="#4f9f22" outline={0.035} />
        </group>
      ))}
      {/* Stylized Cream & Red Mountain Shrine Stupa atop the terrace */}
      <group position={[0, 5.25, 0]}>
        <InkBox size={[3.4, 0.5, 3.4]} position={[0, 0.25, 0]} color="#c9c3b8" outline={0.045} />
        <InkBox size={[2.5, 2.2, 2.5]} position={[0, 1.55, 0]} color="#ece7dc" outline={0.05} />
        <InkBox size={[2.8, 0.26, 2.8]} position={[0, 2.72, 0]} color="#991b1b" outline={0.035} />
        <InkCone args={[2.15, 2.1, 4]} position={[0, 3.9, 0]} rotation={[0, Math.PI / 4, 0]} color="#b91c1c" outline={0.05} />
        <InkCylinder args={[0.12, 0.24, 1.15, 8]} position={[0, 5.4, 0]} color="#facc15" outline={0.025} />
        <InkBox size={[0.85, 1.3, 0.14]} position={[0, 1.18, 1.28]} color="#1c120d" outline={0.02} />
      </group>
    </group>
  );
}

// 3. Polaroid-Topped Selfie Booth Kiosk on Planked Timber Deck (exact match to pranaybisht.com steps/285!)
export function SelfieBoothArchitecture({
  boothPos,
  signPos,
  onOpen,
}: {
  boothPos: [number, number];
  signPos: [number, number];
  onOpen: () => void;
}) {
  const by = getTerrainHeight(boothPos[0], boothPos[1]);
  const sy = getTerrainHeight(signPos[0], signPos[1]);
  const frontTex = useMemo(() => makeSelfieBoothFrontTexture(), []);
  const marqueeTex = useMemo(
    () =>
      makeSignTexture(['SELFIE BOOTH'], {
        bg: '#18181b',
        fg: '#ffd447',
        border: '#ffd447',
        width: 512,
        height: 112,
        fontSize: 56,
      }),
    []
  );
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

  useEffect(() => {
    return () => {
      frontTex.dispose();
      marqueeTex.dispose();
      signTex.dispose();
    };
  }, [frontTex, marqueeTex, signTex]);

  return (
    <group
      onClick={(e) => {
        e.stopPropagation();
        onOpen();
      }}
    >
      <group position={[boothPos[0], by, boothPos[1]]} rotation={[0, 0.56, 0]}>
        {/* Overhanging walnut-brown planked timber deck */}
        <InkBox size={[4.2, 0.28, 3.6]} position={[0, 0.14, 0.25]} color="#512f14" outline={0.04} />
        {[-1.3, -0.65, 0, 0.65, 1.3].map((pz, i) => (
          <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.295, 0.25 + pz]}>
            <planeGeometry args={[4.02, 0.04]} />
            <meshBasicMaterial color="#2b1708" />
          </mesh>
        ))}

        {/* Main tall cream front / vermilion red side cabinet */}
        <InkBox size={[3.1, 4.15, 2.5]} position={[0, 2.35, 0]} color="#c62519" outline={0.055} />
        <mesh position={[0, 2.35, 1.27]}>
          <planeGeometry args={[2.95, 4.0]} />
          <meshBasicMaterial map={frontTex} />
        </mesh>

        {/* Vermilion recessed pleated curtain doorway on right side wall */}
        <group position={[1.57, 1.9, 0]} rotation={[0, Math.PI / 2, 0]}>
          <InkBox size={[1.45, 2.95, 0.12]} color="#201512" outline={0.025} />
          {[-0.45, -0.15, 0.15, 0.45].map((px, i) => (
            <InkBox key={i} size={[0.26, 2.68, 0.16]} position={[px, -0.02, 0.04]} color={i % 2 === 0 ? '#dc2626' : '#991b1b'} outline={0} />
          ))}
        </group>

        {/* Black-framed SELFIE BOOTH marquee with glowing yellow chase bulbs! */}
        <group position={[0, 4.82, 0.1]}>
          <InkBox size={[3.4, 0.86, 2.75]} color="#141418" outline={0.048} />
          <mesh position={[0, 0, 1.4]}>
            <planeGeometry args={[3.1, 0.68]} />
            <meshBasicMaterial map={marqueeTex} />
          </mesh>
          {[-1.3, -0.86, -0.43, 0, 0.43, 0.86, 1.3].map((bx, i) => (
            <React.Fragment key={i}>
              <mesh position={[bx, 0.36, 1.42]}>
                <sphereGeometry args={[0.068, 8, 8]} />
                <meshBasicMaterial color="#ffe066" />
              </mesh>
              <mesh position={[bx, -0.36, 1.42]}>
                <sphereGeometry args={[0.068, 8, 8]} />
                <meshBasicMaterial color="#ffe066" />
              </mesh>
            </React.Fragment>
          ))}
        </group>

        {/* Oversized Polaroid Camera Topper with Crisp Visible Rainbow Stripe! */}
        <group position={[0, 5.75, 0.15]}>
          <InkBox size={[1.86, 1.04, 1.15]} color="#f5f5f4" outline={0.045} />
          {/* Iconic vertical rainbow stripe centered cleanly below the lens */}
          {['#06b6d4', '#22c55e', '#facc15', '#f97316', '#ef4444'].map((rc, i) => (
            <mesh key={i} position={[-0.14 + i * 0.07, -0.34, 0.59]}>
              <planeGeometry args={[0.072, 0.36]} />
              <meshBasicMaterial color={rc} />
            </mesh>
          ))}
          <InkCylinder args={[0.32, 0.35, 0.34, 14]} position={[0, 0.14, 0.65]} rotation={[Math.PI / 2, 0, 0]} color="#111827" outline={0.03} />
          <mesh position={[-0.08, 0.22, 0.83]}>
            <circleGeometry args={[0.09, 10]} />
            <meshBasicMaterial color="#7dd3fc" />
          </mesh>
          <InkCylinder args={[0.14, 0.14, 0.16, 10]} position={[0.64, 0.54, 0.1]} color="#ef4444" outline={0.02} />
        </group>
      </group>

      {/* Signboard placed cleanly BESIDE the road */}
      <group position={[signPos[0], sy, signPos[1]]} rotation={[0, 0.52, 0]}>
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

// 4. Multi-Wing DKTE Society's Textile & Engineering Institute + Monumental Entrance Gate!
export function DKTECollegeComplex({
  buildingPos,
  courtPos,
  gatePos,
  gateRot,
  rickshawPos,
  signPos,
}: {
  buildingPos: [number, number];
  courtPos: [number, number];
  gatePos: [number, number];
  gateRot: number;
  rickshawPos: [number, number];
  signPos: [number, number];
}) {
  const brickTex = useMemo(() => makeBrickTexture('#a5332b'), []);
  const archTex = useMemo(
    () =>
      makeSignTexture(["DKTE SOCIETY'S", 'B.TECH AI & ML'], {
        bg: '#991b1b',
        fg: '#fef3c7',
        subColor: '#ffffff',
        border: '#facc15',
        fontSize: 42,
        subFontSize: 34,
      }),
    []
  );
  const porticoTex = useMemo(
    () =>
      makeSignTexture(['TEXTILE & ENGINEERING INST.'], {
        bg: '#f5f0e1',
        fg: '#7f1d1d',
        border: '#b45309',
        width: 768,
        height: 96,
        fontSize: 38,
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

  useEffect(() => {
    return () => {
      brickTex.dispose();
      archTex.dispose();
      porticoTex.dispose();
      signTex.dispose();
    };
  }, [brickTex, archTex, porticoTex, signTex]);

  return (
    <group>
      {/* MAIN MULTI-WING DKTE ACADEMIC HALL */}
      <group position={[buildingPos[0], getTerrainHeight(buildingPos[0], buildingPos[1]), buildingPos[1]]} rotation={[0, 0.85, 0]}>
        {/* Stepped stone plinth foundation */}
        <InkBox size={[18.8, 0.85, 8.2]} position={[0, 0.42, 0]} color="#64748b" outline={0.055} />
        <InkBox size={[18.0, 0.4, 7.6]} position={[0, 1.0, 0]} color="#94a3b8" outline={0.035} />

        {/* Central two-story brick block + cream belt course + parapet cornice */}
        <InkBox size={[10.4, 6.4, 6.6]} position={[0, 4.4, 0]} color="#c4473e" map={brickTex} outline={0.07} />
        <InkBox size={[10.9, 0.34, 7.1]} position={[0, 4.35, 0]} color="#f5f0e1" outline={0.035} />
        <InkBox size={[11.2, 0.52, 7.3]} position={[0, 7.75, 0]} color="#f5f0e1" outline={0.045} />

        {/* Main overhanging slate pitched roof + ridge beam */}
        <InkBox size={[11.8, 0.34, 4.6]} position={[0, 8.72, 1.85]} rotation={[0.45, 0, 0]} color="#31445c" outline={0.055} />
        <InkBox size={[11.8, 0.34, 4.6]} position={[0, 8.72, -1.85]} rotation={[-0.45, 0, 0]} color="#31445c" outline={0.055} />
        <InkBox size={[12.0, 0.34, 0.46]} position={[0, 9.65, 0]} color="#1d2838" outline={0.04} />

        {/* Left & Right Symmetrical Brick Wings with Cornices & Hip/Gable Roofs */}
        {[-1, 1].map((side) => (
          <group key={side} position={[side * 7.2, 0, 0.3]}>
            <InkBox size={[4.6, 5.2, 5.8]} position={[0, 3.8, 0]} color="#b84239" map={brickTex} outline={0.06} />
            <InkBox size={[4.95, 0.28, 6.15]} position={[0, 3.9, 0]} color="#f5f0e1" outline={0.03} />
            <InkBox size={[5.1, 0.44, 6.3]} position={[0, 6.55, 0]} color="#f5f0e1" outline={0.04} />
            <InkBox size={[5.5, 0.3, 4.0]} position={[0, 7.45, 1.5]} rotation={[0.45, 0, 0]} color="#334863" outline={0.05} />
            <InkBox size={[5.5, 0.3, 4.0]} position={[0, 7.45, -1.5]} rotation={[-0.45, 0, 0]} color="#334863" outline={0.05} />
            <InkBox size={[5.6, 0.28, 0.38]} position={[0, 8.22, 0]} color="#1e293b" outline={0.03} />
            {/* Recessed framed warm-amber glowing windows (ground + upper) */}
            {[-1.15, 1.15].map((wx, wi) =>
              [2.6, 5.15].map((wy, hi) => (
                <group key={`${wi}-${hi}`} position={[wx, wy, 2.92]}>
                  <InkBox size={[1.05, 1.38, 0.16]} color="#1e130e" outline={0.025} />
                  <mesh position={[0, 0, 0.09]}>
                    <planeGeometry args={[0.76, 1.08]} />
                    <meshBasicMaterial color="#e8ae41" />
                  </mesh>
                  <mesh position={[0, 0, 0.095]}>
                    <planeGeometry args={[0.52, 0.84]} />
                    <meshBasicMaterial color="#fff1a3" />
                  </mesh>
                  {/* Cream sill */}
                  <InkBox size={[1.22, 0.12, 0.24]} position={[0, -0.74, 0.05]} color="#f5f0e1" outline={0.015} />
                </group>
              ))
            )}
          </group>
        ))}

        {/* Central Hall Windows */}
        {[-3.4, -1.9, 1.9, 3.4].map((wx, wi) => (
          <group key={wi} position={[wx, 5.7, 3.32]}>
            <InkBox size={[0.98, 1.5, 0.16]} color="#1e130e" outline={0.025} />
            <mesh position={[0, 0, 0.09]}>
              <planeGeometry args={[0.72, 1.18]} />
              <meshBasicMaterial color="#e8ae41" />
            </mesh>
            <mesh position={[0, 0, 0.095]}>
              <planeGeometry args={[0.48, 0.92]} />
              <meshBasicMaterial color="#fff1a3" />
            </mesh>
            <InkBox size={[1.14, 0.12, 0.24]} position={[0, -0.78, 0.05]} color="#f5f0e1" outline={0.015} />
          </group>
        ))}

        {/* Grand Columned Entrance Portico with Steps & Triangular Pediment */}
        <group position={[0, 1.2, 4.4]}>
          <InkBox size={[5.8, 0.36, 2.4]} position={[0, 0.18, 0.2]} color="#94a3b8" outline={0.035} />
          <InkBox size={[5.2, 0.28, 1.9]} position={[0, 0.48, 0.05]} color="#cbd5e1" outline={0.03} />
          {[-2.1, -0.85, 0.85, 2.1].map((cx, i) => (
            <InkCylinder key={i} args={[0.2, 0.24, 3.8, 10]} position={[cx, 2.45, 0.55]} color="#f5f0e1" outline={0.032} />
          ))}
          <InkBox size={[5.6, 0.72, 2.1]} position={[0, 4.55, 0]} color="#f5f0e1" outline={0.045} />
          <mesh position={[0, 4.55, 1.07]}>
            <planeGeometry args={[5.1, 0.62]} />
            <meshBasicMaterial map={porticoTex} />
          </mesh>
          <InkCone args={[3.45, 1.4, 4]} position={[0, 5.55, 0]} rotation={[0, Math.PI / 4, 0]} color="#31445c" outline={0.05} />
          {/* Grand double doorway behind columns */}
          <InkBox size={[2.2, 2.8, 0.18]} position={[0, 1.85, -1.05]} color="#1c120d" outline={0.03} />
        </group>

        {/* Tall Iconic Belfry Clock Tower with Dual-Sided Clock Hands & Spire */}
        <group position={[0, 9.6, 0]}>
          <InkBox size={[3.6, 2.2, 3.6]} position={[0, 0.9, 0]} color="#c4473e" map={brickTex} outline={0.06} />
          <InkBox size={[3.85, 0.34, 3.85]} position={[0, 2.15, 0]} color="#f5f0e1" outline={0.04} />
          {/* Cream belfry clock chamber */}
          <InkBox size={[3.1, 3.1, 3.1]} position={[0, 3.85, 0]} color="#f5f0e1" outline={0.06} />
          {[0, Math.PI].map((rot, idx) => (
            <group key={idx} position={[0, 3.9, idx === 0 ? 1.58 : -1.58]} rotation={[0, rot, 0]}>
              <mesh>
                <circleGeometry args={[1.0, 18]} />
                <meshBasicMaterial color="#fefce8" />
              </mesh>
              <mesh position={[0, 0, -0.01]}>
                <ringGeometry args={[0.94, 1.12, 18]} />
                <meshBasicMaterial color="#1e130e" />
              </mesh>
              {/* Crisp clock hands (10:10) */}
              <mesh position={[-0.22, 0.18, 0.02]} rotation={[0, 0, 0.85]}>
                <planeGeometry args={[0.09, 0.56]} />
                <meshBasicMaterial color="#111111" />
              </mesh>
              <mesh position={[0.26, 0.24, 0.02]} rotation={[0, 0, -0.82]}>
                <planeGeometry args={[0.07, 0.72]} />
                <meshBasicMaterial color="#111111" />
              </mesh>
            </group>
          ))}
          <InkBox size={[3.55, 0.35, 3.55]} position={[0, 5.5, 0]} color="#cbd5e1" outline={0.04} />
          <InkCone args={[2.55, 3.2, 4]} position={[0, 7.25, 0]} rotation={[0, Math.PI / 4, 0]} color="#1e3a8a" outline={0.06} />
          <InkCylinder args={[0.08, 0.12, 1.4, 8]} position={[0, 9.4, 0]} color="#facc15" outline={0.02} />
        </group>
      </group>

      {/* Orange Basketball Half-Court with Hoop */}
      <group position={[courtPos[0], getTerrainHeight(courtPos[0], courtPos[1]) + 0.06, courtPos[1]]} rotation={[0, 0.85, 0]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[8.2, 5.6]} />
          <meshLambertMaterial color="#ea580c" />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
          <ringGeometry args={[1.08, 1.25, 24]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
        <InkCylinder args={[0.1, 0.1, 3.6, 6]} position={[3.9, 1.8, 0]} color="#334155" outline={0.025} />
        <InkBox size={[0.14, 1.25, 1.9]} position={[3.7, 3.25, 0]} color="#ffffff" outline={0.025} />
        <InkBox size={[0.45, 0.08, 0.45]} position={[3.42, 2.95, 0]} color="#dc2626" outline={0.02} />
      </group>

      {/* Monumental Stepped-Pier DKTE Entrance Gate (stands cleanly BESIDE road framing campus!) */}
      <group position={[gatePos[0], getTerrainHeight(gatePos[0], gatePos[1]), gatePos[1]]} rotation={[0, gateRot, 0]}>
        {[-3.8, 3.8].map((px, i) => (
          <group key={i} position={[px, 0, 0]}>
            <InkBox size={[1.75, 0.65, 1.75]} position={[0, 0.32, 0]} color="#64748b" outline={0.045} />
            <InkBox size={[1.38, 4.9, 1.38]} position={[0, 3.0, 0]} color="#b91c1c" map={brickTex} outline={0.055} />
            <InkBox size={[1.65, 0.36, 1.65]} position={[0, 5.55, 0]} color="#f5f0e1" outline={0.04} />
            <InkSphere radius={0.32} position={[0, 6.02, 0]} color="#facc15" outline={0.03} />
          </group>
        ))}
        {/* Molded Entablature Fascia & Double-Sided Signage */}
        <InkBox size={[9.6, 2.05, 1.55]} position={[0, 5.75, 0]} color="#991b1b" outline={0.058} />
        <InkBox size={[10.1, 0.32, 1.85]} position={[0, 6.88, 0]} color="#f5f0e1" outline={0.04} />
        <mesh position={[0, 5.75, 0.8]}>
          <planeGeometry args={[8.4, 1.68]} />
          <meshBasicMaterial map={archTex} />
        </mesh>
        <mesh position={[0, 5.75, -0.8]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[8.4, 1.68]} />
          <meshBasicMaterial map={archTex} />
        </mesh>
      </group>

      {/* Designated Concrete Parking Bay + Parked Indian Auto-Rickshaw */}
      <group position={[rickshawPos[0], getTerrainHeight(rickshawPos[0], rickshawPos[1]), rickshawPos[1]]} rotation={[0, 0.85, 0]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]} receiveShadow>
          <planeGeometry args={[3.6, 4.8]} />
          <meshLambertMaterial color="#52525b" />
        </mesh>
        {[-1.62, 1.62].map((lx, i) => (
          <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[lx, 0.07, 0]}>
            <planeGeometry args={[0.14, 4.4]} />
            <meshBasicMaterial color="#f4f4f5" />
          </mesh>
        ))}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.07, -2.18]}>
          <planeGeometry args={[3.38, 0.14]} />
          <meshBasicMaterial color="#f4f4f5" />
        </mesh>
        <InkBox size={[1.6, 1.1, 2.7]} position={[0, 0.85, 0]} color="#16a34a" outline={0.04} />
        <InkBox size={[1.55, 1.05, 2.3]} position={[0, 1.75, 0.1]} color="#facc15" outline={0.04} />
        <InkCylinder args={[0.35, 0.35, 0.22, 10]} position={[0, 0.35, -1.1]} rotation={[0, 0, Math.PI / 2]} color="#111111" outline={0.02} />
        <InkCylinder args={[0.35, 0.35, 0.22, 10]} position={[-0.78, 0.35, 0.9]} rotation={[0, 0, Math.PI / 2]} color="#111111" outline={0.02} />
        <InkCylinder args={[0.35, 0.35, 0.22, 10]} position={[0.78, 0.35, 0.9]} rotation={[0, 0, Math.PI / 2]} color="#111111" outline={0.02} />
      </group>

      {/* Directional Campus Signpost */}
      <group position={[signPos[0], getTerrainHeight(signPos[0], signPos[1]), signPos[1]]} rotation={[0, -0.55, 0]}>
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

// 5. Cream Domed Expo Pavilion with Green-Capped Corner Turrets (inspired by pranaybisht.com Ch03 steps/19!)
export function ExpoPavilion({ position }: { position: [number, number] }) {
  const y = getTerrainHeight(position[0], position[1]);
  return (
    <group position={[position[0], y, position[1]]}>
      <InkBox size={[13.6, 0.9, 10.6]} position={[0, 0.45, 0]} color="#64748b" outline={0.055} />
      <InkBox size={[12.4, 5.4, 9.4]} position={[0, 3.6, 0]} color="#ede7d9" outline={0.065} />
      <InkBox size={[12.9, 0.42, 9.9]} position={[0, 6.42, 0]} color="#334155" outline={0.045} />
      {/* Central Dome + Gold Finial */}
      <InkCylinder args={[3.6, 3.8, 1.2, 16]} position={[0, 7.1, 0]} color="#e5dcc8" outline={0.045} />
      <InkSphere radius={3.55} position={[0, 7.6, 0]} color="#f5f0e1" outline={0.055} />
      <InkCylinder args={[0.1, 0.22, 1.8, 8]} position={[0, 11.7, 0]} color="#eab308" outline={0.025} />
      {/* Four Corner Turrets with Emerald Conical Caps */}
      {[
        [-5.8, -4.2],
        [5.8, -4.2],
        [-5.8, 4.2],
        [5.8, 4.2],
      ].map(([tx, tz], i) => (
        <group key={i} position={[tx, 0, tz]}>
          <InkCylinder args={[0.92, 1.05, 7.6, 10]} position={[0, 4.2, 0]} color="#e7dfd0" outline={0.045} />
          <InkCone args={[1.38, 2.8, 10]} position={[0, 9.3, 0]} color="#166534" outline={0.05} />
          <InkSphere radius={0.22} position={[0, 10.8, 0]} color="#facc15" outline={0.02} />
        </group>
      ))}
      {/* Grand Arched Entry & Tall Warm Windows */}
      <InkBox size={[3.2, 3.6, 0.36]} position={[0, 2.7, 4.76]} color="#1e130e" outline={0.035} />
      <mesh position={[0, 2.7, 4.96]}>
        <planeGeometry args={[2.5, 3.05]} />
        <meshBasicMaterial color="#fde068" />
      </mesh>
      {[-3.8, 3.8].map((wx, i) => (
        <group key={i} position={[wx, 3.9, 4.72]}>
          <InkBox size={[1.45, 2.1, 0.18]} color="#1e130e" outline={0.025} />
          <mesh position={[0, 0, 0.1]}>
            <planeGeometry args={[1.05, 1.65]} />
            <meshBasicMaterial color="#e8ae41" />
          </mesh>
        </group>
      ))}
    </group>
  );
}

// 6. Japanese Square Wooden Lantern (exact match to pranaybisht.com steps/159 & 168!)
export function GardenLantern({ position }: { position: [number, number] }) {
  const y = getTerrainHeight(position[0], position[1]);
  return (
    <group position={[position[0], y, position[1]]}>
      <InkCylinder args={[0.14, 0.18, 2.1, 6]} position={[0, 1.05, 0]} color="#4a2c18" outline={0.025} />
      <InkBox size={[0.68, 0.72, 0.68]} position={[0, 2.35, 0]} color="#2b1b12" outline={0.025} />
      <mesh position={[0, 2.35, 0.35]}>
        <planeGeometry args={[0.48, 0.52]} />
        <meshBasicMaterial color="#ffe484" />
      </mesh>
      <mesh position={[0, 2.35, -0.35]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[0.48, 0.52]} />
        <meshBasicMaterial color="#ffe484" />
      </mesh>
      <mesh position={[0.35, 2.35, 0]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[0.48, 0.52]} />
        <meshBasicMaterial color="#ffe484" />
      </mesh>
      <mesh position={[-0.35, 2.35, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[0.48, 0.52]} />
        <meshBasicMaterial color="#ffe484" />
      </mesh>
      <InkCone args={[0.78, 0.55, 4]} position={[0, 2.95, 0]} rotation={[0, Math.PI / 4, 0]} color="#292524" outline={0.03} />
    </group>
  );
}

// 7. Koi Pond with Angular Boulder Rim + Red Arched Footbridge + Bamboo Clumps (steps/159 & 168!)
export function KoiGardenFeature({ position }: { position: [number, number] }) {
  const y = getTerrainHeight(position[0], position[1]);
  const boulders = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => {
        const a = (i / 14) * Math.PI * 2;
        const rx = 5.4 + (i % 3) * 0.45;
        const rz = 4.6 + ((i + 1) % 2) * 0.5;
        return { x: Math.cos(a) * rx, z: Math.sin(a) * rz, s: 0.65 + (i % 3) * 0.25 };
      }),
    []
  );
  return (
    <group position={[position[0], y, position[1]]}>
      {/* Turquoise koi pond water */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.08, 0]}>
        <circleGeometry args={[5.4, 24]} />
        <meshBasicMaterial color="#0284c7" />
      </mesh>
      {/* Floating lily pads */}
      {[
        [-2.2, 1.4],
        [2.6, -1.8],
        [1.5, 2.4],
        [-3.0, -1.6],
      ].map(([lx, lz], i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, i]} position={[lx, 0.11, lz]}>
          <circleGeometry args={[0.48, 10]} />
          <meshBasicMaterial color="#16a34a" />
        </mesh>
      ))}
      {/* Angular grey boulders ringing the pond */}
      {boulders.map((b, i) => (
        <InkSphere key={i} radius={b.s} position={[b.x, b.s * 0.42, b.z]} color={i % 2 === 0 ? '#64748b' : '#475569'} outline={0.04} />
      ))}
      {/* Red arched footbridge with vertical balusters */}
      <group rotation={[0, 0.35, 0]}>
        {[-3.2, -2.1, -1.0, 0, 1.0, 2.1, 3.2].map((bx, i) => {
          const archY = 0.5 + Math.cos((bx / 3.8) * Math.PI * 0.5) * 1.1;
          return (
            <React.Fragment key={i}>
              <InkBox size={[1.18, 0.22, 2.6]} position={[bx, archY, 0]} color="#78350f" outline={0.03} />
              <InkCylinder args={[0.07, 0.07, 1.1, 6]} position={[bx, archY + 0.6, 1.22]} color="#dc2626" outline={0.015} />
              <InkCylinder args={[0.07, 0.07, 1.1, 6]} position={[bx, archY + 0.6, -1.22]} color="#dc2626" outline={0.015} />
            </React.Fragment>
          );
        })}
        <InkBox size={[7.4, 0.16, 0.16]} position={[0, 2.18, 1.22]} color="#b91c1c" outline={0.02} />
        <InkBox size={[7.4, 0.16, 0.16]} position={[0, 2.18, -1.22]} color="#b91c1c" outline={0.02} />
      </group>
      {/* Small bamboo grove behind pond */}
      {[
        [4.8, -3.5],
        [5.4, -2.9],
        [4.2, -4.1],
        [-4.8, -3.8],
        [-5.3, -3.1],
      ].map(([bx, bz], i) => (
        <InkCylinder key={i} args={[0.1, 0.12, 5.2 + (i % 2) * 1.4, 6]} position={[bx, 2.6, bz]} color="#4d7c0f" outline={0.02} />
      ))}
    </group>
  );
}

// 8. Cozy Stone Village Well (focal point of Sahyadri Residential Village plaza!)
export function VillageWell({ position }: { position: [number, number] }) {
  const y = getTerrainHeight(position[0], position[1]);
  return (
    <group position={[position[0], y, position[1]]}>
      <InkCylinder args={[1.35, 1.45, 1.0, 10]} position={[0, 0.5, 0]} color="#64748b" outline={0.04} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.92, 0]}>
        <circleGeometry args={[1.05, 12]} />
        <meshBasicMaterial color="#0369a1" />
      </mesh>
      <InkCylinder args={[0.12, 0.12, 2.4, 6]} position={[-1.15, 2.0, 0]} color="#5c3317" outline={0.025} />
      <InkCylinder args={[0.12, 0.12, 2.4, 6]} position={[1.15, 2.0, 0]} color="#5c3317" outline={0.025} />
      <InkCone args={[1.95, 1.25, 4]} position={[0, 3.65, 0]} rotation={[0, Math.PI / 4, 0]} color="#7c2d12" outline={0.045} />
    </group>
  );
}
