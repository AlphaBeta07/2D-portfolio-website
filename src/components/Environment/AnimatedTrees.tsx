'use client';

import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  CircleCollider,
  WORLD_CENTER_X,
  WORLD_CENTER_Z,
  getTerrainHeight,
  isValidPlacement,
  seededRandom,
  setDynamicTreeColliders,
} from '@/lib/worldTerrain';
import { getToonGradientMap } from '@/lib/toonMaterials';
import { getBlossomLeafTexture, getDeciduousLeafTexture } from '@/lib/foliageTextures';
import { sharedWindUniforms, windController } from './WindController';

// Custom stylized low-poly trees faithfully recreating pranaybisht.com's exact anatomy:
// - Dark reddish-mahogany crooked trunks & asymmetric angular V-forked branches with crisp black ink outlines.
// - Layered overlapping crossed/cupped alpha-cutout botanical leaf-sprig cards (NO spheres, NO blobs, NO outlines on foliage!).
// - Type A: Yellow-green deciduous (olive shadow -> chartreuse mid -> bright sunlit yellow-green tips)
// - Type B: Bright green deciduous (deep forest shadow -> lush emerald mid -> sunlit lime tips)
// - Type C: Red/coral & occasional orange autumn deciduous
// - Type D: Dark green scalloped drooping-skirt conifers (6 hero decorated + hill groves undecorated)
// - Twin crimson/coral Cherry Arch built with angular mahogany branches & blossom sprig cards!

// ---- Shared GLSL wind helper (subtle rigid-rooted trunk sway so outlines & leaves stay 100% locked!) ----
const TREE_WIND_GLSL = /* glsl */ `
  vec2 calcTreeWindXZ(vec2 originXZ, float normH, float phase) {
    float proj = dot(originXZ, uWindDir);
    float bend = normH * normH;
    float wave = sin(uTime * 1.45 - proj * 0.08 + phase) * 0.065;
    float gustWave = (sin(uTime * 1.75 - proj * 0.085) * 0.5 + 0.5) * uGust * 0.14;
    float steady = uWindStrength * 0.045;
    return uWindDir * (wave + gustWave + steady) * bend;
  }
`;

const BARK_VERTEX = /* glsl */ `
  uniform float uTime;
  uniform vec2 uWindDir;
  uniform float uWindStrength;
  uniform float uGust;

  attribute float aNormH;
  attribute float aTreePhase;

  varying vec3 vNormalView;
  varying float vFogDepth;

  ${TREE_WIND_GLSL}

  void main() {
    vec4 origin = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    vec4 worldPos = modelMatrix * instanceMatrix * vec4(position, 1.0);
    worldPos.xz += calcTreeWindXZ(origin.xz, aNormH, aTreePhase);

    vec4 mvPos = viewMatrix * worldPos;
    vFogDepth = -mvPos.z;
    vNormalView = normalize(normalMatrix * mat3(instanceMatrix) * normal);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const BARK_FRAGMENT = /* glsl */ `
  varying vec3 vNormalView;
  varying float vFogDepth;

  void main() {
    vec3 lightDir = normalize(vec3(0.45, 0.82, 0.35));
    float ndl = dot(normalize(vNormalView), lightDir) * 0.5 + 0.5;
    // Rich dark reddish-mahogany bark matching pranaybisht.com (#6d1a0d lit -> #2d0905 shadow)
    vec3 shadowBark = vec3(0.042, 0.005, 0.003);
    vec3 midBark = vec3(0.115, 0.015, 0.007);
    vec3 litBark = vec3(0.185, 0.028, 0.011);
    vec3 col = ndl > 0.62 ? litBark : ndl > 0.34 ? midBark : shadowBark;

    float fogAmt = smoothstep(135.0, 325.0, vFogDepth) * 0.55;
    col = mix(col, vec3(0.032, 0.052, 0.11), fogAmt);
    gl_FragColor = vec4(col, 1.0);
  }
`;

const BARK_OUTLINE_VERTEX = /* glsl */ `
  uniform float uTime;
  uniform vec2 uWindDir;
  uniform float uWindStrength;
  uniform float uGust;

  attribute float aNormH;
  attribute float aTreePhase;

  ${TREE_WIND_GLSL}

  void main() {
    vec4 origin = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    // Thin crisp black ink line around woody trunk & angular branches
    float thick = mix(0.042, 0.022, aNormH);
    vec3 extruded = position + normalize(normal) * thick;
    vec4 worldPos = modelMatrix * instanceMatrix * vec4(extruded, 1.0);
    worldPos.xz += calcTreeWindXZ(origin.xz, aNormH, aTreePhase);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const BARK_OUTLINE_FRAGMENT = /* glsl */ `
  void main() {
    gl_FragColor = vec4(0.008, 0.004, 0.004, 1.0);
  }
`;

const LEAF_VERTEX = /* glsl */ `
  uniform float uTime;
  uniform vec2 uWindDir;
  uniform float uWindStrength;
  uniform float uGust;

  attribute vec3 aAnchor;
  attribute float aAnchorNormH;
  attribute float aTierT;
  attribute float aCardPhase;
  attribute float aTreePhase;
  attribute vec3 aInnerCol;
  attribute vec3 aMidCol;
  attribute vec3 aOuterCol;

  varying vec2 vUv;
  varying float vTierT;
  varying vec3 vInnerCol;
  varying vec3 vMidCol;
  varying vec3 vOuterCol;
  varying float vCardShade;
  varying float vFogDepth;

  ${TREE_WIND_GLSL}

  void main() {
    vUv = uv;
    vTierT = aTierT;
    vInnerCol = aInnerCol;
    vMidCol = aMidCol;
    vOuterCol = aOuterCol;

    vec4 origin = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    vec4 worldPos = modelMatrix * instanceMatrix * vec4(position, 1.0);

    // 1. Exact same subtle anchor wind offset as the bark branch tip (zero detached leaves!)
    vec2 baseWind = calcTreeWindXZ(origin.xz, aAnchorNormH, aTreePhase);
    worldPos.xz += baseWind;

    // 2. Independent airy flutter & shimmer of each individual sprig card (pinned near stem base!)
    float tipWeight = smoothstep(0.04, 0.96, uv.y) * smoothstep(0.0, 0.5, abs(uv.x - 0.5) + uv.y);
    float proj = dot(origin.xz, uWindDir);
    float fPhase = uTime * 3.1 + aCardPhase * 2.1 + aTreePhase - proj * 0.1;
    float flutter = sin(fPhase) * (0.045 + uGust * 0.085);
    float flutterCross = cos(uTime * 2.4 + aCardPhase * 1.7) * (0.028 + uGust * 0.055);
    vec2 perp = vec2(-uWindDir.y, uWindDir.x);

    worldPos.xz += (uWindDir * flutter + perp * flutterCross) * tipWeight;
    worldPos.y += sin(uTime * 2.7 + aCardPhase * 2.5) * (0.022 + uGust * 0.045) * tipWeight;

    // Subtle sunlit directional lift per card
    vec3 wNorm = normalize(mat3(instanceMatrix) * normal);
    vec3 lightDir = normalize(vec3(0.45, 0.85, 0.35));
    vCardShade = 0.88 + max(0.0, abs(dot(wNorm, lightDir))) * 0.16;

    vec4 mvPos = viewMatrix * worldPos;
    vFogDepth = -mvPos.z;
    gl_Position = projectionMatrix * mvPos;
  }
`;

const LEAF_FRAGMENT = /* glsl */ `
  uniform sampler2D uLeafMap;

  varying vec2 vUv;
  varying float vTierT;
  varying vec3 vInnerCol;
  varying vec3 vMidCol;
  varying vec3 vOuterCol;
  varying float vCardShade;
  varying float vFogDepth;

  void main() {
    vec4 tex = texture2D(uLeafMap, vUv);
    if (tex.a < 0.44) discard;

    // Crisp 3-tier anime crown gradient: shaded inner/lower -> saturated mid -> bright sunlit outer tips!
    vec3 baseCol = vTierT < 0.48
      ? mix(vInnerCol, vMidCol, vTierT / 0.48)
      : mix(vMidCol, vOuterCol, (vTierT - 0.48) / 0.52);

    // Multiply by crisp internal leaf-to-leaf contrast painted in the botanical sprig texture
    float leafDetail = mix(0.68, 1.14, clamp((tex.r - 0.55) / 0.45, 0.0, 1.0));
    vec3 col = baseCol * leafDetail * vCardShade;

    // Subtle atmospheric depth fade into valley horizon
    float fogAmt = smoothstep(135.0, 325.0, vFogDepth) * 0.52;
    col = mix(col, vec3(0.032, 0.052, 0.11), fogAmt);

    gl_FragColor = vec4(col, 1.0);
  }
`;

// ---- Procedural Geometry Builders ----

interface BarkBuf {
  pos: number[];
  norm: number[];
  normH: number[];
  idx: number[];
}

interface LeafBuf {
  pos: number[];
  norm: number[];
  uv: number[];
  anchor: number[];
  anchorNormH: number[];
  tierT: number[];
  cardPhase: number[];
  idx: number[];
}

interface BranchTip {
  pos: THREE.Vector3;
  dir: THREE.Vector3;
  scale: number;
  tierT: number;
}

const _up = new THREE.Vector3(0, 1, 0);
const _tmpDir = new THREE.Vector3();
const _tmpRight = new THREE.Vector3();
const _tmpFwd = new THREE.Vector3();
const _tmpMat = new THREE.Matrix4();
const _tmpQuat = new THREE.Quaternion();
const _tmpEul = new THREE.Euler();

// Outward CCW tapered limb segment with slight overlap socket at p0 so V-forks show zero seam cracks.
function addTaperedLimb(
  buf: BarkBuf,
  p0: THREE.Vector3,
  p1: THREE.Vector3,
  r0: number,
  r1: number,
  sides: number,
  totalH: number,
  extendBase = 0.0
) {
  _tmpDir.subVectors(p1, p0);
  const len = _tmpDir.length();
  if (len < 0.01) return;
  _tmpDir.divideScalar(len);

  // Build stable orthonormal frame (right × dir = fwd)
  const ref = Math.abs(_tmpDir.y) > 0.92 ? new THREE.Vector3(0, 0, 1) : _up;
  _tmpRight.crossVectors(ref, _tmpDir).normalize();
  _tmpFwd.crossVectors(_tmpRight, _tmpDir).normalize();

  const start = p0.clone().addScaledVector(_tmpDir, -extendBase);
  const baseIdx = buf.pos.length / 3;

  for (let i = 0; i <= sides; i++) {
    const a = (i / sides) * Math.PI * 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const nx = _tmpRight.x * ca + _tmpFwd.x * sa;
    const ny = _tmpRight.y * ca + _tmpFwd.y * sa;
    const nz = _tmpRight.z * ca + _tmpFwd.z * sa;

    // Bottom ring
    const bx = start.x + nx * r0;
    const by = start.y + ny * r0;
    const bz = start.z + nz * r0;
    buf.pos.push(bx, by, bz);
    buf.norm.push(nx, ny, nz);
    buf.normH.push(THREE.MathUtils.clamp(by / totalH, 0, 1));

    // Top ring
    const tx = p1.x + nx * r1;
    const ty = p1.y + ny * r1;
    const tz = p1.z + nz * r1;
    buf.pos.push(tx, ty, tz);
    buf.norm.push(nx, ny, nz);
    buf.normH.push(THREE.MathUtils.clamp(ty / totalH, 0, 1));
  }

  // Verified outward winding: (b0, t0, b1) and (b1, t0, t1)
  for (let i = 0; i < sides; i++) {
    const b0 = baseIdx + i * 2;
    const t0 = b0 + 1;
    const b1 = baseIdx + (i + 1) * 2;
    const t1 = b1 + 1;
    buf.idx.push(b0, t0, b1, b1, t0, t1);
  }
}

// Add a gently cupped 2x2 botanical sprig card centered near branch tip anchor.
function addCuppedLeafCard(
  buf: LeafBuf,
  anchor: THREE.Vector3,
  offset: THREE.Vector3,
  euler: THREE.Euler,
  width: number,
  height: number,
  cup: number,
  anchorNormH: number,
  tierT: number,
  cardPhase: number
) {
  const baseIdx = buf.pos.length / 3;
  _tmpQuat.setFromEuler(euler);
  _tmpMat.compose(new THREE.Vector3(anchor.x + offset.x, anchor.y + offset.y, anchor.z + offset.z), _tmpQuat, new THREE.Vector3(1, 1, 1));

  // 3x3 curved grid gives genuine 3D leaf-cluster volume from low AND high angles!
  const vPos = new THREE.Vector3();
  const cNorm = new THREE.Vector3(0, 0, 1).applyQuaternion(_tmpQuat).normalize();
  for (let iy = 0; iy < 3; iy++) {
    const v = iy / 2;
    for (let ix = 0; ix < 3; ix++) {
      const u = ix / 2;
      const lx = (u - 0.5) * width;
      const ly = (v - 0.35) * height; // stem base sits low so card hugs branch tip!
      const dx = (u - 0.5) * 2;
      const dy = (v - 0.5) * 2;
      const lz = -(dx * dx + dy * dy) * cup;

      vPos.set(lx, ly, lz).applyMatrix4(_tmpMat);
      buf.pos.push(vPos.x, vPos.y, vPos.z);
      buf.norm.push(cNorm.x, cNorm.y, cNorm.z);
      buf.uv.push(u, v);
      buf.anchor.push(anchor.x, anchor.y, anchor.z);
      buf.anchorNormH.push(anchorNormH);
      buf.tierT.push(tierT);
      buf.cardPhase.push(cardPhase);
    }
  }

  for (let iy = 0; iy < 2; iy++) {
    for (let ix = 0; ix < 2; ix++) {
      const a = baseIdx + iy * 3 + ix;
      const b = a + 1;
      const c = a + 3;
      const d = c + 1;
      buf.idx.push(a, b, c, b, d, c);
    }
  }
}

interface DeciduousArchetype {
  barkGeo: THREE.BufferGeometry;
  leafGeo: THREE.BufferGeometry;
}

function buildDeciduousArchetype(seed: number, style: 'heroFork' | 'vTwin' | 'tallSlender' | 'wideCrown'): DeciduousArchetype {
  const rand = seededRandom(seed);
  const bark: BarkBuf = { pos: [], norm: [], normH: [], idx: [] };
  const leaves: LeafBuf = { pos: [], norm: [], uv: [], anchor: [], anchorNormH: [], tierT: [], cardPhase: [], idx: [] };
  const tips: BranchTip[] = [];

  const totalH = style === 'heroFork' ? 6.6 : style === 'tallSlender' ? 6.2 : style === 'vTwin' ? 5.6 : 5.1;
  const trunkTopFrac = style === 'tallSlender' ? 0.44 : style === 'heroFork' ? 0.37 : style === 'vTwin' ? 0.34 : 0.3;
  const baseR = style === 'heroFork' ? 0.25 : style === 'wideCrown' ? 0.26 : 0.21;

  // 1. Subtle root flare sinking smoothly into grass + 2-segment crooked lower trunk
  const rootBase = new THREE.Vector3(0, -0.22, 0);
  const flareEnd = new THREE.Vector3((rand() - 0.5) * 0.08, 0.55, (rand() - 0.5) * 0.08);
  const midTrunk = new THREE.Vector3(flareEnd.x + (rand() - 0.5) * 0.34, totalH * trunkTopFrac * 0.55, flareEnd.z + (rand() - 0.5) * 0.34);
  const forkHub = new THREE.Vector3(midTrunk.x + (rand() - 0.5) * 0.42, totalH * trunkTopFrac, midTrunk.z + (rand() - 0.5) * 0.42);

  addTaperedLimb(bark, rootBase, flareEnd, baseR * 1.48, baseR * 1.02, 7, totalH, 0.12);
  addTaperedLimb(bark, flareEnd, midTrunk, baseR * 1.02, baseR * 0.86, 7, totalH, 0.12);
  addTaperedLimb(bark, midTrunk, forkHub, baseR * 0.86, baseR * 0.72, 6, totalH, 0.1);

  // Optional asymmetric low side limb on tallSlender / heroFork for organic anime silhouette
  if (style === 'tallSlender' || style === 'heroFork') {
    const lowAng = rand() * Math.PI * 2;
    const lp1 = midTrunk.clone().add(new THREE.Vector3(Math.cos(lowAng) * 1.25, 0.92, Math.sin(lowAng) * 1.25));
    const lp2 = lp1.clone().add(new THREE.Vector3(Math.cos(lowAng + 0.3) * 0.75, 0.85, Math.sin(lowAng + 0.3) * 0.75));
    addTaperedLimb(bark, midTrunk, lp1, baseR * 0.48, baseR * 0.3, 5, totalH, 0.08);
    addTaperedLimb(bark, lp1, lp2, baseR * 0.3, baseR * 0.14, 5, totalH, 0.06);
    tips.push({ pos: lp2, dir: lp2.clone().sub(lp1).normalize(), scale: 0.9, tierT: 0.28 });
  }

  // 2. Asymmetric primary crooked limbs fanning outward at angular V-angles (~26°-56°)
  const primaryCount = style === 'vTwin' ? 2 : style === 'wideCrown' ? 4 : 3;
  const yawStart = rand() * Math.PI * 2;

  for (let p = 0; p < primaryCount; p++) {
    const az = yawStart + (p / primaryCount) * Math.PI * 2 + (rand() - 0.5) * 0.65;
    const spread = style === 'vTwin' ? 0.58 + rand() * 0.24 : style === 'wideCrown' ? 0.68 + rand() * 0.24 : 0.42 + rand() * 0.32;
    const seg1Len = (1.15 + rand() * 0.55) * (totalH / 5.8);
    const p1 = forkHub.clone().add(new THREE.Vector3(Math.cos(az) * Math.sin(spread) * seg1Len, Math.cos(spread) * seg1Len + 0.35, Math.sin(az) * Math.sin(spread) * seg1Len));
    const pr0 = baseR * (0.58 + rand() * 0.1);
    const pr1 = pr0 * 0.68;
    addTaperedLimb(bark, forkHub, p1, pr0, pr1, 6, totalH, 0.14);

    // Subtle elbow bend before secondary split
    const az2 = az + (rand() - 0.5) * 0.55;
    const spread2 = spread * (0.68 + rand() * 0.32);
    const seg2Len = (0.85 + rand() * 0.45) * (totalH / 6.0);
    const p2 = p1.clone().add(new THREE.Vector3(Math.cos(az2) * Math.sin(spread2) * seg2Len, Math.cos(spread2) * seg2Len + 0.25, Math.sin(az2) * Math.sin(spread2) * seg2Len));
    const pr2 = pr1 * 0.68;
    addTaperedLimb(bark, p1, p2, pr1, pr2, 5, totalH, 0.1);

    // Inner tucked foliage cluster along primary elbow so crown has layered depth around visible dark branches
    if (p % 2 === 0 || primaryCount <= 2) {
      tips.push({ pos: p2.clone().add(new THREE.Vector3(0, 0.15, 0)), dir: new THREE.Vector3(0, 1, 0), scale: 0.85, tierT: 0.35 });
    }

    // 3. Secondary angular twigs fanning upward and outward with visible sky gaps between clusters!
    const twigCount = style === 'vTwin' ? 3 : 2 + (rand() > 0.45 ? 1 : 0);
    for (let t = 0; t < twigCount; t++) {
      const tAz = az2 + (t - (twigCount - 1) * 0.5) * (0.95 + rand() * 0.35) + (rand() - 0.5) * 0.3;
      const tSpread = 0.35 + rand() * 0.55;
      const tLen = 0.78 + rand() * 0.65;
      const tipPos = p2.clone().add(new THREE.Vector3(Math.cos(tAz) * Math.sin(tSpread) * tLen, Math.cos(tSpread) * tLen + 0.22, Math.sin(tAz) * Math.sin(tSpread) * tLen));
      addTaperedLimb(bark, p2, tipPos, pr2 * 0.88, 0.042, 4, totalH, 0.08);

      const hNorm = THREE.MathUtils.clamp((tipPos.y - totalH * 0.32) / (totalH * 0.68), 0, 1);
      const tierT = THREE.MathUtils.clamp(hNorm * 0.78 + rand() * 0.28, 0.08, 1.0);
      tips.push({
        pos: tipPos,
        dir: tipPos.clone().sub(p2).normalize(),
        scale: 0.96 + rand() * 0.34,
        tierT,
      });
    }
  }

  // 4. Dress every branch tip with a chunky layered rosette of 4 intersecting cupped alpha-cutout sprig cards!
  tips.forEach((tip, ti) => {
    const anchorNormH = THREE.MathUtils.clamp(tip.pos.y / totalH, 0, 1);
    const cardsAtTip = tip.tierT > 0.7 ? 4 : 3;
    const baseSize = (1.65 + (ti % 3) * 0.26) * tip.scale;

    for (let c = 0; c < cardsAtTip; c++) {
      const yaw = (c / cardsAtTip) * Math.PI * 2 + rand() * 0.65;
      const pitch = c === 0 ? -0.35 + (rand() - 0.5) * 0.25 : 0.18 + (rand() - 0.5) * 0.38;
      const roll = (rand() - 0.5) * 0.5;
      _tmpEul.set(pitch, yaw, roll);

      const off = new THREE.Vector3(
        Math.cos(yaw) * 0.24 * tip.scale,
        (c === 0 ? 0.28 : (rand() - 0.35) * 0.32) * tip.scale,
        Math.sin(yaw) * 0.24 * tip.scale
      );
      // Higher / outer cards get brighter sunlit crown tier values; lower / inner cards stay olive/crimson shaded!
      const localTier = THREE.MathUtils.clamp(tip.tierT + (c === 0 ? 0.16 : -0.1 + rand() * 0.18), 0, 1);
      addCuppedLeafCard(
        leaves,
        tip.pos,
        off,
        _tmpEul,
        baseSize * (0.9 + rand() * 0.28),
        baseSize * (0.86 + rand() * 0.25),
        0.24 + rand() * 0.12,
        anchorNormH,
        localTier,
        rand() * Math.PI * 2
      );
    }
  });

  const barkGeo = new THREE.BufferGeometry();
  barkGeo.setAttribute('position', new THREE.Float32BufferAttribute(bark.pos, 3));
  barkGeo.setAttribute('normal', new THREE.Float32BufferAttribute(bark.norm, 3));
  barkGeo.setAttribute('aNormH', new THREE.Float32BufferAttribute(bark.normH, 1));
  barkGeo.setIndex(bark.idx);

  const leafGeo = new THREE.BufferGeometry();
  leafGeo.setAttribute('position', new THREE.Float32BufferAttribute(leaves.pos, 3));
  leafGeo.setAttribute('normal', new THREE.Float32BufferAttribute(leaves.norm, 3));
  leafGeo.setAttribute('uv', new THREE.Float32BufferAttribute(leaves.uv, 2));
  leafGeo.setAttribute('aAnchor', new THREE.Float32BufferAttribute(leaves.anchor, 3));
  leafGeo.setAttribute('aAnchorNormH', new THREE.Float32BufferAttribute(leaves.anchorNormH, 1));
  leafGeo.setAttribute('aTierT', new THREE.Float32BufferAttribute(leaves.tierT, 1));
  leafGeo.setAttribute('aCardPhase', new THREE.Float32BufferAttribute(leaves.cardPhase, 1));
  leafGeo.setIndex(leaves.idx);

  return { barkGeo, leafGeo };
}

// Scalloped drooping flared conifer tier geometry (matches left decorated pines + hill pines on pranaybisht.com!)
function buildScallopedConiferTier(topR: number, botR: number, height: number, lobes: number, droop: number, scallop: number): THREE.BufferGeometry {
  const segs = lobes * 3;
  const rings = 3;
  const positions: number[] = [];
  const indices: number[] = [];

  for (let r = 0; r <= rings; r++) {
    const t = r / rings;
    // Slight concave flare outward toward drooping skirt tips
    const baseR = THREE.MathUtils.lerp(topR, botR, Math.pow(t, 0.8));
    for (let i = 0; i <= segs; i++) {
      const ang = (i / segs) * Math.PI * 2;
      const wave = Math.sin(ang * lobes) * 0.5 + 0.5;
      const rad = baseR * (1 + (wave - 0.35) * scallop * t);
      const y = (1 - t) * height * 0.5 - t * height * 0.5 - wave * droop * t * t;
      positions.push(Math.cos(ang) * rad, y, Math.sin(ang) * rad);
    }
  }

  const stride = segs + 1;
  for (let r = 0; r < rings; r++) {
    for (let i = 0; i < segs; i++) {
      const a = r * stride + i;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      indices.push(a, b, c, b, d, c);
    }
  }

  // Close underside gently so looking up shows solid evergreen skirt
  const centerIdx = positions.length / 3;
  positions.push(0, -height * 0.38, 0);
  const botStart = rings * stride;
  for (let i = 0; i < segs; i++) {
    indices.push(botStart + i + 1, botStart + i, centerIdx);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// Crisp extruded 5-point yellow star for decorated roadside pines
function buildFivePointStarGeo(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  const outer = 0.36;
  const inner = 0.16;
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (i / 10) * Math.PI * 2 + Math.PI * 0.5;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.09, bevelEnabled: false });
  geo.center();
  return geo;
}

// Looping golden draped garland tube riding cleanly OUTSIDE the scalloped pine tiers
function buildGarlandCurveGeo(): THREE.BufferGeometry {
  const pts: THREE.Vector3[] = [];
  const turns = 3.2;
  const steps = 96;
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const baseY = THREE.MathUtils.lerp(1.48, 5.18, u);
    const swag = Math.abs(Math.sin(u * Math.PI * 10)) * 0.14;
    const y = baseY - swag;
    const r = THREE.MathUtils.lerp(2.28, 0.76, u) + (1 - u * 0.45) * 0.14;
    const ang = u * Math.PI * 2 * turns;
    pts.push(new THREE.Vector3(Math.cos(ang) * r, y, Math.sin(ang) * r));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  return new THREE.TubeGeometry(curve, 96, 0.048, 5, false);
}

// ---- Tree Species Palettes matching pranaybisht.com + user request ----
type TreeSpecies = 'yellowGreen' | 'brightGreen' | 'redAutumn' | 'orangeAutumn';

const SPECIES_PALETTES: Record<TreeSpecies, [string, string, string]> = {
  // TYPE A: Deep warm olive-moss shadow -> rich golden chartreuse -> bright sunlit yellow-green tips
  yellowGreen: ['#3a3e08', '#7c8011', '#ddd620'],
  // TYPE B: Deep forest shadow -> lush emerald -> vibrant lime tips
  brightGreen: ['#0e380e', '#29791d', '#62be2e'],
  // TYPE C1: Deep crimson-rose -> vermilion -> bright coral-salmon
  redAutumn: ['#6d0f1d', '#c92535', '#ff5e68'],
  // TYPE C2: Deep burnt-rust -> rich tangerine -> sunlit amber-orange
  orangeAutumn: ['#6b1f05', '#cf5612', '#ffa028'],
};

// Normal-extruded crisp ink outline material (unlike plain BackSide MeshBasicMaterial, stays evenly thick around curves & tiers!)
const STATIC_OUTLINE_VERTEX = /* glsl */ `
  uniform float uThickness;
  void main() {
    vec3 extruded = position + normalize(normal) * uThickness;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(extruded, 1.0);
  }
`;

const INSTANCED_OUTLINE_VERTEX = /* glsl */ `
  uniform float uThickness;
  void main() {
    vec3 extruded = position + normalize(normal) * uThickness;
    gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(extruded, 1.0);
  }
`;

// ---- TYPE D: Hero Decorated Roadside Pine ----
function AnimatedDecoratedPine({
  position,
  scale = 1,
  phase = 0,
  decorated = true,
  pineOutlineMat,
}: {
  position: [number, number];
  scale?: number;
  phase?: number;
  decorated?: boolean;
  pineOutlineMat: THREE.ShaderMaterial;
}) {
  const grad = useMemo(() => getToonGradientMap(), []);
  const starGeo = useMemo(() => buildFivePointStarGeo(), []);
  const garlandGeo = useMemo(() => buildGarlandCurveGeo(), []);
  const tierRefs = useRef<(THREE.Group | null)[]>([]);
  const y = getTerrainHeight(position[0], position[1]);

  const tiers = useMemo(
    () => [
      { y: 1.85, rotY: 0.0, col: '#0b350f', geo: buildScallopedConiferTier(0.85, 2.28, 1.6, 8, 0.42, 0.34) },
      { y: 2.86, rotY: 0.42, col: '#0f4214', geo: buildScallopedConiferTier(0.65, 1.88, 1.52, 8, 0.36, 0.32) },
      { y: 3.8, rotY: 0.84, col: '#145018', geo: buildScallopedConiferTier(0.45, 1.48, 1.4, 7, 0.3, 0.3) },
      { y: 4.65, rotY: 1.26, col: '#185e1f', geo: buildScallopedConiferTier(0.25, 1.06, 1.26, 7, 0.24, 0.26) },
      { y: 5.4, rotY: 1.68, col: '#1e6c26', geo: buildScallopedConiferTier(0.06, 0.68, 1.15, 6, 0.16, 0.22) },
    ],
    []
  );

  useEffect(() => {
    return () => {
      tiers.forEach((t) => t.geo.dispose());
      starGeo.dispose();
      garlandGeo.dispose();
    };
  }, [tiers, starGeo, garlandGeo]);

  const baubles = useMemo(
    () => [
      { p: [1.38, 1.85, 0.72] as [number, number, number], c: '#ef4444' },
      { p: [-1.18, 2.15, 1.02] as [number, number, number], c: '#3b82f6' },
      { p: [0.32, 2.02, 1.62] as [number, number, number], c: '#fde047' },
      { p: [0.92, 3.05, 0.85] as [number, number, number], c: '#f8fafc' },
      { p: [-0.85, 3.12, 0.78] as [number, number, number], c: '#ef4444' },
      { p: [0.15, 4.02, 0.92] as [number, number, number], c: '#38bdf8' },
      { p: [-0.52, 4.18, 0.56] as [number, number, number], c: '#facc15' },
    ],
    []
  );

  useFrame(() => {
    const t = windController.time;
    const s = windController.sampleLocalStrength(position[0], position[1]);
    tierRefs.current.forEach((grp, idx) => {
      if (!grp) return;
      // Subtle whip near upper tip while lower pine stays firmly rooted!
      const mult = 0.008 + idx * 0.009;
      const sway = (Math.sin(t * 1.45 + phase + idx * 0.45) * 0.65 + s * 0.35) * mult;
      grp.rotation.z = -windController.dirX * sway;
      grp.rotation.x = windController.dirZ * sway;
    });
  });

  return (
    <group position={[position[0], y, position[1]]} scale={scale}>
      {/* Short dark mahogany-espresso trunk + crisp outline */}
      <mesh position={[0, 0.72, 0]} castShadow>
        <cylinderGeometry args={[0.24, 0.34, 1.7, 7]} />
        <meshToonMaterial color="#3c130a" gradientMap={grad} />
      </mesh>
      <mesh position={[0, 0.72, 0]} material={pineOutlineMat}>
        <cylinderGeometry args={[0.24, 0.34, 1.7, 7]} />
      </mesh>

      {tiers.map((tier, idx) => (
        <group
          key={idx}
          ref={(el) => {
            tierRefs.current[idx] = el;
          }}
          position={[0, tier.y, 0]}
          rotation={[0, tier.rotY, 0]}
        >
          <mesh geometry={tier.geo} castShadow receiveShadow>
            <meshToonMaterial color={tier.col} gradientMap={grad} />
          </mesh>
          <mesh geometry={tier.geo} material={pineOutlineMat} />
          {decorated && idx === tiers.length - 1 && (
            <mesh geometry={starGeo} position={[0, 0.72, 0]}>
              <meshBasicMaterial color="#ffe035" />
            </mesh>
          )}
        </group>
      ))}

      {decorated && (
        <>
          <mesh geometry={garlandGeo}>
            <meshBasicMaterial color="#eab308" />
          </mesh>
          {baubles.map((b, i) => (
            <mesh key={i} position={b.p}>
              <sphereGeometry args={[0.115, 8, 8]} />
              <meshBasicMaterial color={b.c} />
            </mesh>
          ))}
        </>
      )}
    </group>
  );
}

// ---- Twin Coral-Red Blossom Cherry Arch (angular mahogany branches + blossom sprig cards!) ----
function AnimatedCherryArch({ branchOutlineMat }: { branchOutlineMat: THREE.ShaderMaterial }) {
  const blossomTex = useMemo(() => getBlossomLeafTexture(), []);
  const grad = useMemo(() => getToonGradientMap(), []);

  const { barkGeo, leafGeo } = useMemo(() => {
    const rand = seededRandom(4242);
    const bark: BarkBuf = { pos: [], norm: [], normH: [], idx: [] };
    const leaves: LeafBuf = { pos: [], norm: [], uv: [], anchor: [], anchorNormH: [], tierT: [], cardPhase: [], idx: [] };
    const tips: BranchTip[] = [];
    const totalH = 6.2;

    // Trunks placed strictly outside the walkable dirt corridor (±4.9m / ±5.5m from road center)!
    // Overhead curved boughs still arch gracefully together framing the mountain peak.
    const buildHalf = (baseX: number, baseZ: number, dirSign: number) => {
      const yBase = getTerrainHeight(baseX, baseZ) - 0.18;
      const p0 = new THREE.Vector3(baseX, yBase, baseZ);
      const p1 = new THREE.Vector3(baseX + dirSign * 0.65, yBase + 1.95, baseZ + (rand() - 0.5) * 0.25);
      const p2 = new THREE.Vector3(baseX + dirSign * 1.55, yBase + 3.65, baseZ + (rand() - 0.5) * 0.25);
      const p3 = new THREE.Vector3(baseX + dirSign * 3.1, yBase + 4.95, baseZ + (rand() - 0.5) * 0.2);
      const p4 = new THREE.Vector3(baseX + dirSign * 4.55, yBase + 5.38, baseZ + (rand() - 0.5) * 0.2);

      addTaperedLimb(bark, p0, p1, 0.34, 0.24, 7, totalH, 0.12);
      addTaperedLimb(bark, p1, p2, 0.24, 0.19, 6, totalH, 0.1);
      addTaperedLimb(bark, p2, p3, 0.19, 0.13, 6, totalH, 0.1);
      addTaperedLimb(bark, p3, p4, 0.13, 0.06, 5, totalH, 0.08);

      // Side overhanging twigs for airy arch volume
      const sideA = p2.clone().add(new THREE.Vector3(dirSign * -0.45, 0.95, 0.65));
      const sideB = p2.clone().add(new THREE.Vector3(dirSign * 0.65, 1.35, -0.58));
      const sideC = p3.clone().add(new THREE.Vector3(dirSign * 0.55, 0.85, 0.62));
      const sideD = p3.clone().add(new THREE.Vector3(dirSign * 0.8, 0.45, -0.52));
      addTaperedLimb(bark, p2, sideA, 0.12, 0.05, 5, totalH, 0.06);
      addTaperedLimb(bark, p2, sideB, 0.12, 0.05, 5, totalH, 0.06);
      addTaperedLimb(bark, p3, sideC, 0.09, 0.04, 4, totalH, 0.05);
      addTaperedLimb(bark, p3, sideD, 0.09, 0.04, 4, totalH, 0.05);

      tips.push(
        { pos: p2.clone().add(new THREE.Vector3(dirSign * 0.2, 0.35, 0)), dir: _up, scale: 0.9, tierT: 0.3 },
        { pos: p3, dir: _up, scale: 1.05, tierT: 0.6 },
        { pos: p4, dir: _up, scale: 0.95, tierT: 0.85 },
        { pos: sideA, dir: _up, scale: 0.95, tierT: 0.5 },
        { pos: sideB, dir: _up, scale: 0.98, tierT: 0.7 },
        { pos: sideC, dir: _up, scale: 0.92, tierT: 0.82 },
        { pos: sideD, dir: _up, scale: 0.88, tierT: 0.65 }
      );
    };

    buildHalf(-9.4, 1.8, 1);
    buildHalf(1.6, 2.4, -1);

    tips.forEach((tip, ti) => {
      const nCards = 4;
      const size = 1.62 + (ti % 3) * 0.22;
      for (let c = 0; c < nCards; c++) {
        const yaw = (c / nCards) * Math.PI * 2 + rand() * 0.5;
        const pitch = c === 0 ? -0.25 : 0.2 + (rand() - 0.5) * 0.45;
        _tmpEul.set(pitch, yaw, (rand() - 0.5) * 0.45);
        addCuppedLeafCard(
          leaves,
          tip.pos,
          new THREE.Vector3(Math.cos(yaw) * 0.22, (c === 0 ? 0.24 : (rand() - 0.4) * 0.28), Math.sin(yaw) * 0.22),
          _tmpEul,
          size * tip.scale,
          size * tip.scale * 0.92,
          0.24,
          0.78,
          THREE.MathUtils.clamp(tip.tierT + (c === 0 ? 0.14 : -0.1 + rand() * 0.18), 0, 1),
          rand() * Math.PI * 2
        );
      }
    });

    const bGeo = new THREE.BufferGeometry();
    bGeo.setAttribute('position', new THREE.Float32BufferAttribute(bark.pos, 3));
    bGeo.setAttribute('normal', new THREE.Float32BufferAttribute(bark.norm, 3));
    bGeo.setAttribute('aNormH', new THREE.Float32BufferAttribute(bark.normH, 1));
    bGeo.setIndex(bark.idx);

    const lGeo = new THREE.BufferGeometry();
    lGeo.setAttribute('position', new THREE.Float32BufferAttribute(leaves.pos, 3));
    lGeo.setAttribute('normal', new THREE.Float32BufferAttribute(leaves.norm, 3));
    lGeo.setAttribute('uv', new THREE.Float32BufferAttribute(leaves.uv, 2));
    lGeo.setAttribute('aAnchor', new THREE.Float32BufferAttribute(leaves.anchor, 3));
    lGeo.setAttribute('aAnchorNormH', new THREE.Float32BufferAttribute(leaves.anchorNormH, 1));
    lGeo.setAttribute('aTierT', new THREE.Float32BufferAttribute(leaves.tierT, 1));
    lGeo.setAttribute('aCardPhase', new THREE.Float32BufferAttribute(leaves.cardPhase, 1));
    lGeo.setIndex(leaves.idx);
    return { barkGeo: bGeo, leafGeo: lGeo };
  }, []);

  const blossomMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          ...sharedWindUniforms,
          uLeafMap: { value: blossomTex },
        },
        vertexShader: /* glsl */ `
          uniform float uTime;
          uniform vec2 uWindDir;
          uniform float uWindStrength;
          uniform float uGust;
          attribute float aTierT;
          attribute float aCardPhase;
          varying vec2 vUv;
          varying float vTierT;
          void main() {
            vUv = uv;
            vTierT = aTierT;
            vec3 pos = position;
            float tipW = smoothstep(0.05, 0.95, uv.y);
            float flutter = sin(uTime * 3.0 + aCardPhase * 2.1) * (0.045 + uGust * 0.09);
            pos.xz += uWindDir * flutter * tipW;
            pos.y += cos(uTime * 2.5 + aCardPhase) * (0.025 + uGust * 0.05) * tipW;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          uniform sampler2D uLeafMap;
          varying vec2 vUv;
          varying float vTierT;
          void main() {
            vec4 tex = texture2D(uLeafMap, vUv);
            if (tex.a < 0.44) discard;
            vec3 cIn = vec3(0.56, 0.025, 0.055);
            vec3 cMid = vec3(0.86, 0.07, 0.095);
            vec3 cOut = vec3(1.0, 0.22, 0.26);
            vec3 col = vTierT < 0.5 ? mix(cIn, cMid, vTierT * 2.0) : mix(cMid, cOut, (vTierT - 0.5) * 2.0);
            float detail = mix(0.72, 1.12, clamp((tex.r - 0.55) / 0.45, 0.0, 1.0));
            gl_FragColor = vec4(col * detail, 1.0);
          }
        `,
        side: THREE.DoubleSide,
      }),
    [blossomTex]
  );

  useEffect(() => {
    return () => {
      barkGeo.dispose();
      leafGeo.dispose();
      blossomMat.dispose();
    };
  }, [barkGeo, leafGeo, blossomMat]);

  return (
    <group>
      <mesh geometry={barkGeo} castShadow receiveShadow>
        <meshToonMaterial color="#4e1309" gradientMap={grad} />
      </mesh>
      <mesh geometry={barkGeo} material={branchOutlineMat} />
      <mesh geometry={leafGeo} material={blossomMat} />
    </group>
  );
}

// ---- Main Forest Component (4 Asymmetric Instanced Archetypes + Scalloped Conifer Groves!) ----
interface TreePlacement {
  x: number;
  y: number;
  z: number;
  s: number;
  yaw: number;
  species: TreeSpecies;
  archetype: number;
  phase: number;
}

export function AnimatedTrees({ isMobile }: { isMobile: boolean }) {
  const leafTex = useMemo(() => getDeciduousLeafTexture(), []);
  const blossomTex = useMemo(() => getBlossomLeafTexture(), []);

  // Build 4 completely distinct asymmetric woody + foliage-card archetypes
  const archetypes = useMemo(
    () => [
      buildDeciduousArchetype(101, 'heroFork'),
      buildDeciduousArchetype(202, 'vTwin'),
      buildDeciduousArchetype(303, 'tallSlender'),
      buildDeciduousArchetype(404, 'wideCrown'),
    ],
    []
  );

  // Scalloped hill-conifer shared geometries (instanced across undecorated pine groves!)
  const coniferGeo = useMemo(() => {
    const mergedTiers = [
      buildScallopedConiferTier(0.82, 2.24, 1.56, 8, 0.4, 0.34).translate(0, 1.8, 0),
      buildScallopedConiferTier(0.62, 1.84, 1.46, 8, 0.34, 0.32).translate(0, 2.75, 0),
      buildScallopedConiferTier(0.42, 1.42, 1.34, 7, 0.28, 0.3).translate(0, 3.65, 0),
      buildScallopedConiferTier(0.22, 1.0, 1.2, 7, 0.22, 0.26).translate(0, 4.46, 0),
      buildScallopedConiferTier(0.05, 0.64, 1.1, 6, 0.14, 0.22).translate(0, 5.18, 0),
    ];
    // Merge into single BufferGeometry for 1 instanced draw call!
    const pos: number[] = [];
    const norm: number[] = [];
    const idx: number[] = [];
    let offset = 0;
    mergedTiers.forEach((g) => {
      pos.push(...Array.from((g.attributes.position as THREE.BufferAttribute).array));
      norm.push(...Array.from((g.attributes.normal as THREE.BufferAttribute).array));
      const gIdx = g.index!;
      for (let i = 0; i < gIdx.count; i++) idx.push(gIdx.getX(i) + offset);
      offset += g.attributes.position.count;
      g.dispose();
    });
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
    out.setIndex(idx);
    return out;
  }, []);

  const grad = useMemo(() => getToonGradientMap(), []);
  const staticOutlineMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { uThickness: { value: 0.072 } },
        vertexShader: STATIC_OUTLINE_VERTEX,
        fragmentShader: BARK_OUTLINE_FRAGMENT,
        side: THREE.BackSide,
      }),
    []
  );
  const coniferOutlineMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { uThickness: { value: 0.082 } },
        vertexShader: INSTANCED_OUTLINE_VERTEX,
        fragmentShader: BARK_OUTLINE_FRAGMENT,
        side: THREE.BackSide,
      }),
    []
  );

  // Place mixed yellow-green (Type A), bright green (Type B), red/orange autumn (Type C), & hill conifers (Type D)
  // EVERY single hardcoded AND procedural tree passes isValidPlacement() so ZERO trunks block any road or chapter!
  const { buckets, hillConifers, decoratedPines, trunkColliders } = useMemo(() => {
    const rand = seededRandom(1337);
    const list: TreePlacement[] = [];
    const pines: { x: number; y: number; z: number; s: number; yaw: number }[] = [];
    const placedBounds: { x: number; z: number; r: number }[] = [];

    // 6 Hero roadside decorated conifers framing Spawn & key crossroads (validated clear of ALL 3 roads!)
    const rawDecorated: { x: number; z: number; s: number; phase: number }[] = [
      { x: -12.6, z: 29.8, s: 0.96, phase: 0.2 },
      { x: -10.8, z: 24.4, s: 1.04, phase: 1.4 },
      { x: -18.5, z: 31.2, s: 0.88, phase: 2.7 },
      { x: 22.0, z: 4.0, s: 0.94, phase: 0.8 },
      { x: -58.0, z: -20.0, s: 0.96, phase: 1.9 },
      { x: -46.0, z: -98.0, s: 0.92, phase: 3.3 },
    ];
    const validDecorated = rawDecorated.filter((p) => {
      const trunkR = 0.72 * p.s;
      const ok = isValidPlacement(p.x, p.z, trunkR, {
        minRoadClearance: 7.2,
        minChapterClearance: 10.5,
        allowSpawnSightline: true,
        existing: placedBounds,
        minSpacing: 2.0,
      });
      if (ok) placedBounds.push({ x: p.x, z: p.z, r: trunkR });
      return ok;
    });

    // Hero foreground right yellow-green grove matching pranaybisht.com framing!
    const heroTrees: [number, number, number, TreeSpecies, number][] = [
      [9.4, 27.5, 1.08, 'yellowGreen', 0],
      [13.2, 22.5, 1.24, 'yellowGreen', 2],
      [10.8, 16.2, 0.98, 'yellowGreen', 1],
      [16.2, 18.5, 1.18, 'yellowGreen', 0],
      [19.6, 26.0, 1.1, 'yellowGreen', 3],
      [8.6, 8.8, 0.92, 'redAutumn', 1],
      [14.0, 7.2, 1.08, 'orangeAutumn', 0],
      [21.4, 13.5, 1.06, 'brightGreen', 3],
      [15.8, -1.5, 1.02, 'yellowGreen', 2],
      [-26.5, 24.5, 1.05, 'yellowGreen', 0],
      [-15.5, 29.5, 0.94, 'brightGreen', 3],
    ];
    heroTrees.forEach(([x, z, s, species, archetype]) => {
      const trunkR = 0.55 * s;
      if (
        !isValidPlacement(x, z, trunkR, {
          minRoadClearance: 6.0,
          minChapterClearance: 10.5,
          allowSpawnSightline: true,
          existing: placedBounds,
          minSpacing: 2.6,
        })
      ) {
        return;
      }
      placedBounds.push({ x, z, r: trunkR });
      list.push({ x, y: getTerrainHeight(x, z), z, s, yaw: rand() * Math.PI * 2, species, archetype, phase: rand() * Math.PI * 2 });
    });

    // Undecorated background hill conifers tucked behind the yellow right grove & hillsides
    const heroHillPines: [number, number, number][] = [
      [15.6, 12.2, 0.84],
      [23.2, 18.8, 0.98],
      [27.8, 22.8, 1.08],
      [-28.5, 11.2, 0.96],
      [-32.0, 15.8, 1.04],
    ];
    heroHillPines.forEach(([x, z, s]) => {
      const trunkR = 0.65 * s;
      if (
        !isValidPlacement(x, z, trunkR, {
          minRoadClearance: 7.0,
          minChapterClearance: 12.0,
          allowSpawnSightline: true,
          existing: placedBounds,
          minSpacing: 2.8,
        })
      ) {
        return;
      }
      placedBounds.push({ x, z, r: trunkR });
      pines.push({ x, y: getTerrainHeight(x, z), z, s, yaw: rand() * Math.PI * 2 });
    });

    // Populate Golden Autumn Forest & expansive 440x440 rolling valley (still just 4 instanced archetype buckets!)
    const targetDecid = isMobile ? 96 : 210;
    let tries = 0;
    while (list.length < targetDecid && tries < 3600) {
      tries++;
      const angle = rand() * Math.PI * 2;
      const dist = 20 + Math.sqrt(rand()) * 136;
      const x = WORLD_CENTER_X + Math.cos(angle) * dist;
      const z = WORLD_CENTER_Z + Math.sin(angle) * dist;
      const s = 0.72 + rand() * 0.68;
      const trunkR = 0.55 * s;

      if (
        !isValidPlacement(x, z, trunkR, {
          minRoadClearance: 6.4,
          minSpawnClearance: 12.0,
          minBoothClearance: 9.0,
          minChapterClearance: 16.5,
          staticMargin: 2.0,
          existing: placedBounds,
          minSpacing: 5.2,
        })
      ) {
        continue;
      }

      // Slightly warmer autumn concentration inside southern Autumn Woods!
      const inAutumnWoods = x > 0 && x < 75 && z > 42 && z < 110;
      const roll = rand();
      const species: TreeSpecies = inAutumnWoods
        ? roll < 0.55
          ? 'yellowGreen'
          : roll < 0.78
            ? 'orangeAutumn'
            : 'redAutumn'
        : roll < 0.44
          ? 'yellowGreen'
          : roll < 0.68
            ? 'brightGreen'
            : roll < 0.86
              ? 'redAutumn'
              : 'orangeAutumn';

      placedBounds.push({ x, z, r: trunkR });
      list.push({
        x,
        y: getTerrainHeight(x, z),
        z,
        s,
        yaw: rand() * Math.PI * 2,
        species,
        archetype: Math.floor(rand() * 4),
        phase: rand() * Math.PI * 2,
      });
    }

    // Scatter undecorated dark green hill conifers across outer hills & ridges
    const targetPines = isMobile ? 22 : 48;
    tries = 0;
    while (pines.length < targetPines && tries < 1500) {
      tries++;
      const angle = rand() * Math.PI * 2;
      const dist = 34 + Math.sqrt(rand()) * 124;
      const x = WORLD_CENTER_X + Math.cos(angle) * dist;
      const z = WORLD_CENTER_Z + Math.sin(angle) * dist;
      const s = 0.74 + rand() * 0.6;
      const trunkR = 0.65 * s;

      if (
        !isValidPlacement(x, z, trunkR, {
          minRoadClearance: 7.4,
          minSpawnClearance: 14.0,
          minBoothClearance: 10.5,
          minChapterClearance: 17.0,
          staticMargin: 2.2,
          existing: placedBounds,
          minSpacing: 5.8,
        })
      ) {
        continue;
      }
      placedBounds.push({ x, z, r: trunkR });
      pines.push({ x, y: getTerrainHeight(x, z), z, s, yaw: rand() * Math.PI * 2 });
    }

    // Register exact validated trunk collision circles (including both Cherry Arch trunks outside road edges!)
    const cols: CircleCollider[] = [
      { id: 'cherry-arch-l', x: -9.4, z: 1.8, radius: 0.48 },
      { id: 'cherry-arch-r', x: 1.6, z: 2.4, radius: 0.48 },
      ...validDecorated.map((p, i) => ({ id: `dec-pine-${i}`, x: p.x, z: p.z, radius: 0.58 * p.s })),
      ...pines.map((p, i) => ({ id: `hill-pine-${i}`, x: p.x, z: p.z, radius: 0.56 * p.s })),
      ...list.map((t, i) => ({ id: `tree-${i}`, x: t.x, z: t.z, radius: 0.44 * t.s })),
    ];

    const b: TreePlacement[][] = [[], [], [], []];
    list.forEach((t) => b[t.archetype].push(t));
    return { buckets: b, hillConifers: pines, decoratedPines: validDecorated, trunkColliders: cols };
  }, [isMobile]);

  // Keep dynamic trunk collision registry in sync with exact rendered trees
  useEffect(() => {
    setDynamicTreeColliders(trunkColliders);
    return () => setDynamicTreeColliders([]);
  }, [trunkColliders]);

  const barkMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: sharedWindUniforms,
        vertexShader: BARK_VERTEX,
        fragmentShader: BARK_FRAGMENT,
      }),
    []
  );

  const barkOutlineMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: sharedWindUniforms,
        vertexShader: BARK_OUTLINE_VERTEX,
        fragmentShader: BARK_OUTLINE_FRAGMENT,
        side: THREE.BackSide,
      }),
    []
  );

  const leafMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          ...sharedWindUniforms,
          uLeafMap: { value: leafTex },
        },
        vertexShader: LEAF_VERTEX,
        fragmentShader: LEAF_FRAGMENT,
        side: THREE.DoubleSide,
      }),
    [leafTex]
  );

  const leafDepthMat = useMemo(
    () =>
      new THREE.MeshDepthMaterial({
        depthPacking: THREE.RGBADepthPacking,
        map: leafTex,
        alphaTest: 0.44,
      }),
    [leafTex]
  );

  // Per-archetype GPU InstancedMesh refs
  const barkRefs = useRef<(THREE.InstancedMesh | null)[]>([]);
  const outlineRefs = useRef<(THREE.InstancedMesh | null)[]>([]);
  const leafRefs = useRef<(THREE.InstancedMesh | null)[]>([]);
  const coniferRef = useRef<THREE.InstancedMesh>(null);
  const coniferOutRef = useRef<THREE.InstancedMesh>(null);
  const coniferTrunkRef = useRef<THREE.InstancedMesh>(null);

  // Clone archetype geometries once per bucket so instanced attributes never collide
  const archetypeInstances = useMemo(() => {
    return buckets.map((trees, ai) => {
      const arch = archetypes[ai];
      const bGeo = arch.barkGeo.clone();
      const lGeo = arch.leafGeo.clone();

      const phases = new Float32Array(trees.length);
      const innerCols = new Float32Array(trees.length * 3);
      const midCols = new Float32Array(trees.length * 3);
      const outerCols = new Float32Array(trees.length * 3);
      const cTmp = new THREE.Color();

      trees.forEach((t, i) => {
        phases[i] = t.phase;
        const [ci, cm, co] = SPECIES_PALETTES[t.species];
        cTmp.set(ci);
        innerCols[i * 3] = cTmp.r;
        innerCols[i * 3 + 1] = cTmp.g;
        innerCols[i * 3 + 2] = cTmp.b;
        cTmp.set(cm);
        midCols[i * 3] = cTmp.r;
        midCols[i * 3 + 1] = cTmp.g;
        midCols[i * 3 + 2] = cTmp.b;
        cTmp.set(co);
        outerCols[i * 3] = cTmp.r;
        outerCols[i * 3 + 1] = cTmp.g;
        outerCols[i * 3 + 2] = cTmp.b;
      });

      bGeo.setAttribute('aTreePhase', new THREE.InstancedBufferAttribute(phases, 1));
      lGeo.setAttribute('aTreePhase', new THREE.InstancedBufferAttribute(phases, 1));
      lGeo.setAttribute('aInnerCol', new THREE.InstancedBufferAttribute(innerCols, 3));
      lGeo.setAttribute('aMidCol', new THREE.InstancedBufferAttribute(midCols, 3));
      lGeo.setAttribute('aOuterCol', new THREE.InstancedBufferAttribute(outerCols, 3));

      return { bGeo, lGeo, trees };
    });
  }, [buckets, archetypes]);

  useEffect(() => {
    const dummy = new THREE.Object3D();

    archetypeInstances.forEach(({ trees }, ai) => {
      const bMesh = barkRefs.current[ai];
      const oMesh = outlineRefs.current[ai];
      const lMesh = leafRefs.current[ai];
      if (!bMesh || !oMesh || !lMesh) return;

      trees.forEach((t, i) => {
        dummy.position.set(t.x, t.y, t.z);
        dummy.rotation.set(0, t.yaw, 0);
        dummy.scale.setScalar(t.s);
        dummy.updateMatrix();
        bMesh.setMatrixAt(i, dummy.matrix);
        oMesh.setMatrixAt(i, dummy.matrix);
        lMesh.setMatrixAt(i, dummy.matrix);
      });
      bMesh.instanceMatrix.needsUpdate = true;
      oMesh.instanceMatrix.needsUpdate = true;
      lMesh.instanceMatrix.needsUpdate = true;
    });

    if (coniferRef.current && coniferOutRef.current && coniferTrunkRef.current) {
      hillConifers.forEach((p, i) => {
        dummy.position.set(p.x, p.y, p.z);
        dummy.rotation.set(0, p.yaw, 0);
        dummy.scale.setScalar(p.s);
        dummy.updateMatrix();
        coniferRef.current!.setMatrixAt(i, dummy.matrix);
        coniferOutRef.current!.setMatrixAt(i, dummy.matrix);

        dummy.position.set(p.x, p.y + 0.72 * p.s, p.z);
        dummy.scale.setScalar(p.s);
        dummy.updateMatrix();
        coniferTrunkRef.current!.setMatrixAt(i, dummy.matrix);
      });
      coniferRef.current.instanceMatrix.needsUpdate = true;
      coniferOutRef.current.instanceMatrix.needsUpdate = true;
      coniferTrunkRef.current.instanceMatrix.needsUpdate = true;
    }

    return () => {
      archetypeInstances.forEach(({ bGeo, lGeo }) => {
        bGeo.dispose();
        lGeo.dispose();
      });
    };
  }, [archetypeInstances, hillConifers]);

  useEffect(() => {
    return () => {
      archetypes.forEach((a) => {
        a.barkGeo.dispose();
        a.leafGeo.dispose();
      });
      coniferGeo.dispose();
      barkMat.dispose();
      barkOutlineMat.dispose();
      staticOutlineMat.dispose();
      coniferOutlineMat.dispose();
      leafMat.dispose();
      leafDepthMat.dispose();
      void blossomTex;
    };
  }, [archetypes, coniferGeo, barkMat, barkOutlineMat, staticOutlineMat, coniferOutlineMat, leafMat, leafDepthMat, blossomTex]);

  return (
    <group>
      {/* Twin crimson/coral Cherry Arch built from angular mahogany branches & blossom sprig cards */}
      <AnimatedCherryArch branchOutlineMat={staticOutlineMat} />

      {/* Validated hero roadside decorated conifers (scalloped tiers + gold garland + ornaments + 5-pt star) */}
      {decoratedPines.map((p, i) => (
        <AnimatedDecoratedPine
          key={i}
          position={[p.x, p.z]}
          scale={p.s}
          phase={p.phase}
          decorated
          pineOutlineMat={staticOutlineMat}
        />
      ))}

      {/* Undecorated dark green scalloped conifers across hills & behind hero deciduous trees */}
      {hillConifers.length > 0 && (
        <>
          <instancedMesh
            ref={coniferRef}
            geometry={coniferGeo}
            args={[undefined, undefined, hillConifers.length]}
            castShadow
            receiveShadow
          >
            <meshToonMaterial color="#124a18" gradientMap={grad} />
          </instancedMesh>
          <instancedMesh
            ref={coniferOutRef}
            geometry={coniferGeo}
            material={coniferOutlineMat}
            args={[undefined, undefined, hillConifers.length]}
          />
          <instancedMesh
            ref={coniferTrunkRef}
            args={[undefined, undefined, hillConifers.length]}
            castShadow
          >
            <cylinderGeometry args={[0.24, 0.34, 1.7, 6]} />
            <meshToonMaterial color="#3c130a" gradientMap={grad} />
          </instancedMesh>
        </>
      )}

      {/* 4 Distinct Asymmetric Deciduous Tree Archetypes (bark + ink outline + alpha-cutout leaf-sprig cards) */}
      {archetypeInstances.map(({ bGeo, lGeo, trees }, ai) => {
        if (trees.length === 0) return null;
        return (
          <React.Fragment key={ai}>
            <instancedMesh
              ref={(el) => {
                barkRefs.current[ai] = el;
              }}
              geometry={bGeo}
              material={barkMat}
              args={[undefined, undefined, trees.length]}
              castShadow
              receiveShadow
            />
            <instancedMesh
              ref={(el) => {
                outlineRefs.current[ai] = el;
              }}
              geometry={bGeo}
              material={barkOutlineMat}
              args={[undefined, undefined, trees.length]}
            />
            <instancedMesh
              ref={(el) => {
                leafRefs.current[ai] = el;
              }}
              geometry={lGeo}
              material={leafMat}
              customDepthMaterial={leafDepthMat}
              args={[undefined, undefined, trees.length]}
              castShadow
              receiveShadow
            />
          </React.Fragment>
        );
      })}
    </group>
  );
}
