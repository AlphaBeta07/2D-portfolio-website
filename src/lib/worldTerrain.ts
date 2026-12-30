import { CHAPTERS, SELFIE_BOOTH_POS } from '@/data/portfolioData';

// Expanded interconnected valley world (~4.25x larger playable area than original 80m radius!)
export const WORLD_SIZE = 440;
export const WORLD_HALF = WORLD_SIZE / 2;
export const WORLD_CENTER_X = 0;
export const WORLD_CENTER_Z = -28;
export const WORLD_PLAY_RADIUS = 162;
export const ROAD_WIDTH = 7.8;

export const SPAWN_POS: [number, number] = [0, 40];
export const SPAWN_YAW = 0; // facing -Z (north toward cherry arch, Selfie Booth & Ch 01!)

// 1. Main grand looping circuit connecting Spawn -> Selfie Booth -> Ch 1 -> Ch 2 -> Ch 3 -> Ch 4 -> Ch 5 -> Ch 6 -> Spawn
const MAIN_CIRCUIT_CTRL: [number, number][] = [
  [0, 68],
  [0, 40],
  [-1.8, 20],
  [-4.2, 2],
  [-12, -16],
  [-36, -34],
  [-68, -52],
  [-86, -74],
  [-66, -110],
  [-24, -126],
  [24, -122],
  [68, -98],
  [94, -64],
  [98, -24],
  [84, 18],
  [64, 48],
  [28, 52],
  [0, 40],
];

// 2. Scenic western village branch road connecting Spawn area -> Residential Village -> Ch 02 DKTE Campus
const VILLAGE_BRANCH_CTRL: [number, number][] = [
  [-2, 26],
  [-28, 34],
  [-58, 38],
  [-84, 24],
  [-92, -6],
  [-84, -36],
  [-72, -54],
];

// 3. Scenic southern forest ridge path linking Residential Village -> Golden Forest -> Ch 06 Sanctuary
const FOREST_PATH_CTRL: [number, number][] = [
  [-28, 34],
  [-14, 62],
  [18, 76],
  [54, 66],
  [76, 42],
];

interface Vec2 {
  x: number;
  z: number;
}

function catmullRom(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    0.5 *
    (2 * p1 +
      (-p0 + p2) * t +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
  );
}

function sampleSpline(src: [number, number][], subs = 10): Vec2[] {
  const pts: Vec2[] = [];
  for (let i = 0; i < src.length - 1; i++) {
    const p0 = src[Math.max(0, i - 1)];
    const p1 = src[i];
    const p2 = src[Math.min(src.length - 1, i + 1)];
    const p3 = src[Math.min(src.length - 1, i + 2)];
    for (let s = 0; s < subs; s++) {
      const t = s / subs;
      pts.push({
        x: catmullRom(p0[0], p1[0], p2[0], p3[0], t),
        z: catmullRom(p0[1], p1[1], p2[1], p3[1], t),
      });
    }
  }
  const last = src[src.length - 1];
  pts.push({ x: last[0], z: last[1] });
  return pts;
}

export const ROAD_SAMPLES: Vec2[] = sampleSpline(MAIN_CIRCUIT_CTRL, 10);
export const VILLAGE_ROAD_SAMPLES: Vec2[] = sampleSpline(VILLAGE_BRANCH_CTRL, 8);
export const FOREST_ROAD_SAMPLES: Vec2[] = sampleSpline(FOREST_PATH_CTRL, 8);
export const ALL_ROAD_PATHS: Vec2[][] = [ROAD_SAMPLES, VILLAGE_ROAD_SAMPLES, FOREST_ROAD_SAMPLES];

// Precompute fast spatial lookup across ALL connected roads (main circuit + village + forest trail!)
export function getNearestRoadPoint(x: number, z: number): { x: number; z: number; distance: number } {
  let minSq = Infinity;
  let bestX = ROAD_SAMPLES[0].x;
  let bestZ = ROAD_SAMPLES[0].z;
  for (const path of ALL_ROAD_PATHS) {
    for (let i = 0; i < path.length - 1; i++) {
      const a = path[i];
      const b = path[i + 1];
      const abx = b.x - a.x;
      const abz = b.z - a.z;
      const apx = x - a.x;
      const apz = z - a.z;
      const lenSq = abx * abx + abz * abz || 1;
      const t = Math.max(0, Math.min(1, (apx * abx + apz * abz) / lenSq));
      const cx = a.x + abx * t;
      const cz = a.z + abz * t;
      const dx = x - cx;
      const dz = z - cz;
      const dSq = dx * dx + dz * dz;
      if (dSq < minSq) {
        minSq = dSq;
        bestX = cx;
        bestZ = cz;
      }
    }
  }
  return { x: bestX, z: bestZ, distance: Math.sqrt(minSq) };
}

export function getDistanceToRoad(x: number, z: number): number {
  return getNearestRoadPoint(x, z).distance;
}

// Automatically pushes any environmental object radially outside the protected walking corridor
// using the actual multi-road spline geometry so nothing can ever block player movement or camera sightlines.
export function ensureOutsideCorridor(
  x: number,
  z: number,
  radius: number,
  corridorHalf = 4.6
): [number, number] {
  const nearest = getNearestRoadPoint(x, z);
  const minRequired = corridorHalf + radius;
  if (nearest.distance >= minRequired) return [x, z];
  const dx = x - nearest.x;
  const dz = z - nearest.z;
  const len = Math.hypot(dx, dz) || 1;
  return [nearest.x + (dx / len) * minRequired, nearest.z + (dz / len) * minRequired];
}

function hash2(x: number, z: number): number {
  const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453;
  return s - Math.floor(s);
}

function smoothNoise(x: number, z: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz);
  const b = hash2(ix + 1, iz);
  const c = hash2(ix, iz + 1);
  const d = hash2(ix + 1, iz + 1);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

export function getRoadMask(x: number, z: number): number {
  const d = getDistanceToRoad(x, z);
  const halfW = ROAD_WIDTH * 0.5;
  if (d <= halfW * 0.65) return 1;
  if (d >= halfW * 1.45) return 0;
  const t = (d - halfW * 0.65) / (halfW * 0.8);
  return 1 - t * t * (3 - 2 * t);
}

// Named geographical zones for minimap labels & environmental composition
export const WORLD_AREAS: { name: string; label: string; x: number; z: number }[] = [
  { name: 'spawn', label: 'Valley Gate', x: 0, z: 36 },
  { name: 'village', label: 'Sahyadri Village', x: -72, z: 22 },
  { name: 'dkte', label: 'DKTE Campus', x: -98, z: -66 },
  { name: 'forest', label: 'Autumn Woods', x: 26, z: 68 },
  { name: 'expo', label: 'Projects Expo', x: -18, z: -138 },
  { name: 'career', label: 'Career District', x: 82, z: -112 },
  { name: 'skills', label: 'AI Metropolis', x: 118, z: -32 },
  { name: 'shrine', label: 'Koi Sanctuary', x: 90, z: 44 },
];

// Flatten zones so buildings, terraces & chapter plazas sit perfectly level on rolling hills
const FLAT_ZONES: { x: number; z: number; rInner: number; rOuter: number }[] = [
  { x: SPAWN_POS[0], z: SPAWN_POS[1], rInner: 14, rOuter: 24 },
  { x: SELFIE_BOOTH_POS[0], z: SELFIE_BOOTH_POS[1], rInner: 9, rOuter: 17 },
  { x: -20, z: 22, rInner: 11, rOuter: 19 }, // spawn cottage yard
  { x: -72, z: 20, rInner: 26, rOuter: 42 }, // Residential Village flat valley
  ...CHAPTERS.map((ch) => ({
    x: ch.position[0],
    z: ch.position[1],
    rInner: 22,
    rOuter: 36,
  })),
  { x: -102, z: -66, rInner: 22, rOuter: 36 }, // DKTE campus courtyard
  { x: -18, z: -144, rInner: 24, rOuter: 38 }, // Projects Expo plaza
  { x: 84, z: -112, rInner: 20, rOuter: 34 }, // Experience site
  { x: 118, z: -34, rInner: 20, rOuter: 34 }, // Skills skyline
  { x: 92, z: 46, rInner: 22, rOuter: 34 }, // Koi sanctuary
];

export function getTerrainHeight(x: number, z: number): number {
  // Richer rolling hills across the expansive 440x440 valley!
  let h =
    Math.sin(x * 0.028) * Math.cos(z * 0.026) * 3.1 +
    (smoothNoise(x * 0.022 + 10, z * 0.022 - 5) - 0.5) * 4.6 +
    (smoothNoise(x * 0.065, z * 0.065) - 0.5) * 1.15;

  // Sweeping scenic green hill bowl rising naturally around outer playable valley edge (matches steps/198!)
  const distFromCenter = Math.hypot(x - WORLD_CENTER_X, z - WORLD_CENTER_Z);
  if (distFromCenter > 118) {
    const rim = Math.min(1, (distFromCenter - 118) / 72);
    h += rim * rim * 26.0;
  }

  // Dramatic ridge behind northern Expo horizon
  if (z < -165) {
    const ridgeT = Math.min(1, (-165 - z) / 38);
    h += ridgeT * 14;
  }

  const roadDist = getDistanceToRoad(x, z);
  const roadFlatten =
    roadDist < ROAD_WIDTH * 0.72
      ? 1
      : roadDist < ROAD_WIDTH * 2.2
        ? 1 - (roadDist - ROAD_WIDTH * 0.72) / (ROAD_WIDTH * 1.48)
        : 0;

  let zoneFlatten = roadFlatten;
  for (const zf of FLAT_ZONES) {
    const d = Math.hypot(x - zf.x, z - zf.z);
    if (d < zf.rOuter) {
      const f = d <= zf.rInner ? 1 : 1 - (d - zf.rInner) / (zf.rOuter - zf.rInner);
      zoneFlatten = Math.max(zoneFlatten, f * f * (3 - 2 * f));
    }
  }

  return h * (1 - zoneFlatten * 0.94);
}

// Single source of truth for EVERY building, entrance gate, cottage, kiosk, vehicle & prop!
// Every coordinate passes through ensureOutsideCorridor() against ALL 3 connected roads.
export interface CircleCollider {
  id: string;
  x: number;
  z: number;
  radius: number;
}

function placeProp(x: number, z: number, radius: number, corridorHalf = 4.6): [number, number] {
  return ensureOutsideCorridor(x, z, radius, corridorHalf);
}

const DKTE_GATE_POS = placeProp(-98, -56, 3.6, 5.2);
const DKTE_GATE_ROT = 0.85;
const DKTE_GATE_HALF = 3.8;

export const LANDMARK_LAYOUT = {
  // AREA 01 — Starting Valley & Selfie Booth
  spawnCottage: placeProp(-20.0, 22.0, 5.2, 5.2),
  spawnAnnex: placeProp(-26.5, 16.5, 3.4, 5.0),
  selfieBooth: placeProp(SELFIE_BOOTH_POS[0], SELFIE_BOOTH_POS[1], 2.2, 5.0),
  selfieSign: placeProp(-8.6, 8.8, 1.4, 4.4),

  // Chapter 01 — Stepped terrace & hillside village cluster
  ch1Terrace: placeProp(-26, -31, 9.2, 5.0),
  ch1CottageMain: placeProp(-34.5, -24.5, 4.4, 5.0),
  ch1Milestone: placeProp(-4.5, -18.5, 1.0, 4.8),
  ch1Welcome: placeProp(-2.5, -26.5, 2.4, 4.8),
  ch1Peak: placeProp(-22, -45, 8.8, 5.0),
  ch1Cow: placeProp(-24, -14.5, 1.2, 4.6),

  // AREA 02 — DKTE Campus & Engineering Quarter (west courtyard beside main road)
  ch2Building: placeProp(-108, -76, 8.4, 5.4),
  ch2Court: placeProp(-98, -69, 4.2, 5.0),
  ch2Arch: DKTE_GATE_POS,
  ch2ArchRot: DKTE_GATE_ROT,
  ch2ArchPillarL: [
    DKTE_GATE_POS[0] - DKTE_GATE_HALF * Math.cos(DKTE_GATE_ROT),
    DKTE_GATE_POS[1] + DKTE_GATE_HALF * Math.sin(DKTE_GATE_ROT),
  ] as [number, number],
  ch2ArchPillarR: [
    DKTE_GATE_POS[0] + DKTE_GATE_HALF * Math.cos(DKTE_GATE_ROT),
    DKTE_GATE_POS[1] - DKTE_GATE_HALF * Math.sin(DKTE_GATE_ROT),
  ] as [number, number],
  ch2Rickshaw: placeProp(-88, -46, 2.0, 5.2), // designated concrete parking bay!
  ch2Signpost: placeProp(-62, -62, 1.8, 4.8),

  // AREA 03 — Sahyadri Residential Village (5 varied stylized houses + plaza well!)
  villageHouse1: placeProp(-56, 22, 4.4, 5.0),
  villageHouse2: placeProp(-72, 12, 4.8, 5.0),
  villageHouse3: placeProp(-96, 18, 4.4, 5.0),
  villageHouse4: placeProp(-70, 38, 4.6, 5.0),
  villageHouse5: placeProp(-46, 48, 4.2, 5.0),
  villageWell: placeProp(-68, 25, 1.8, 4.8),

  // AREA 05 — Projects Expo & Domed Pavilion (north hilltop plaza)
  ch3Pavilion: placeProp(-18, -152, 8.2, 5.6),
  ch3Arch: placeProp(-18, -141, 4.8, 5.2),
  ch3Notes: placeProp(2, -138, 2.4, 5.0),
  ch3Bus: placeProp(-34, -136, 2.9, 5.0),
  ch3Quaddle: placeProp(-22, -133, 1.2, 4.8),
  ch3Camera: placeProp(-6, -133, 2.2, 4.8),

  // AREA 06 — Career District & Experience Site (northeast plateau)
  ch4Crane: placeProp(84, -118, 1.8, 5.0),
  ch4Office: placeProp(92, -108, 4.8, 5.2),
  ch4Kiosk1: placeProp(68, -116, 1.8, 5.0),
  ch4Kiosk2: placeProp(76, -114, 1.8, 5.0),
  ch4Kiosk3: placeProp(82, -104, 1.8, 5.0),
  ch4Podium: placeProp(72, -108, 2.2, 4.8),
  ch4Wip: placeProp(90, -100, 1.6, 4.8),

  // AREA 07 — Neon AI Metropolis & Skills Lab (east district)
  ch5Controller: placeProp(112, -32, 3.0, 5.2),
  ch5Skyscrapers: placeProp(124, -36, 6.2, 5.6),

  // AREA 08 — Contact Shrine & Koi Garden (southeast sanctuary)
  ch6Phone: placeProp(86, 42, 3.2, 5.2),
  ch6Gazebo: placeProp(74, 54, 3.2, 5.0),
  ch6Torii: placeProp(98, 34, 3.0, 5.0),
  ch6Pond: placeProp(98, 44, 5.6, 5.0),
  ch6Bridge: placeProp(98, 44, 1.0, 5.0), // decorative walkable bridge over pond!
};

const STATIC_COLLIDERS: CircleCollider[] = [
  { id: 'spawn-cottage', x: LANDMARK_LAYOUT.spawnCottage[0], z: LANDMARK_LAYOUT.spawnCottage[1], radius: 5.0 },
  { id: 'spawn-annex', x: LANDMARK_LAYOUT.spawnAnnex[0], z: LANDMARK_LAYOUT.spawnAnnex[1], radius: 3.0 },
  { id: 'selfie-booth', x: LANDMARK_LAYOUT.selfieBooth[0], z: LANDMARK_LAYOUT.selfieBooth[1], radius: 2.1 },
  { id: 'selfie-sign', x: LANDMARK_LAYOUT.selfieSign[0], z: LANDMARK_LAYOUT.selfieSign[1], radius: 1.2 },

  { id: 'ch1-terrace', x: LANDMARK_LAYOUT.ch1Terrace[0], z: LANDMARK_LAYOUT.ch1Terrace[1], radius: 7.4 },
  { id: 'ch1-cottage-a', x: LANDMARK_LAYOUT.ch1CottageMain[0], z: LANDMARK_LAYOUT.ch1CottageMain[1], radius: 4.2 },
  { id: 'ch1-milestone', x: LANDMARK_LAYOUT.ch1Milestone[0], z: LANDMARK_LAYOUT.ch1Milestone[1], radius: 0.9 },
  { id: 'ch1-welcome', x: LANDMARK_LAYOUT.ch1Welcome[0], z: LANDMARK_LAYOUT.ch1Welcome[1], radius: 1.4 },

  { id: 'ch2-building', x: LANDMARK_LAYOUT.ch2Building[0], z: LANDMARK_LAYOUT.ch2Building[1], radius: 7.8 },
  { id: 'ch2-arch-l', x: LANDMARK_LAYOUT.ch2ArchPillarL[0], z: LANDMARK_LAYOUT.ch2ArchPillarL[1], radius: 0.78 },
  { id: 'ch2-arch-r', x: LANDMARK_LAYOUT.ch2ArchPillarR[0], z: LANDMARK_LAYOUT.ch2ArchPillarR[1], radius: 0.78 },
  { id: 'ch2-rickshaw', x: LANDMARK_LAYOUT.ch2Rickshaw[0], z: LANDMARK_LAYOUT.ch2Rickshaw[1], radius: 1.7 },
  { id: 'ch2-signpost', x: LANDMARK_LAYOUT.ch2Signpost[0], z: LANDMARK_LAYOUT.ch2Signpost[1], radius: 0.9 },

  { id: 'village-1', x: LANDMARK_LAYOUT.villageHouse1[0], z: LANDMARK_LAYOUT.villageHouse1[1], radius: 4.2 },
  { id: 'village-2', x: LANDMARK_LAYOUT.villageHouse2[0], z: LANDMARK_LAYOUT.villageHouse2[1], radius: 4.6 },
  { id: 'village-3', x: LANDMARK_LAYOUT.villageHouse3[0], z: LANDMARK_LAYOUT.villageHouse3[1], radius: 4.2 },
  { id: 'village-4', x: LANDMARK_LAYOUT.villageHouse4[0], z: LANDMARK_LAYOUT.villageHouse4[1], radius: 4.4 },
  { id: 'village-5', x: LANDMARK_LAYOUT.villageHouse5[0], z: LANDMARK_LAYOUT.villageHouse5[1], radius: 4.0 },
  { id: 'village-well', x: LANDMARK_LAYOUT.villageWell[0], z: LANDMARK_LAYOUT.villageWell[1], radius: 1.3 },

  { id: 'ch3-pavilion', x: LANDMARK_LAYOUT.ch3Pavilion[0], z: LANDMARK_LAYOUT.ch3Pavilion[1], radius: 7.0 },
  { id: 'ch3-board-center', x: LANDMARK_LAYOUT.ch3Arch[0], z: LANDMARK_LAYOUT.ch3Arch[1], radius: 3.8 },
  { id: 'ch3-notes', x: LANDMARK_LAYOUT.ch3Notes[0], z: LANDMARK_LAYOUT.ch3Notes[1], radius: 1.6 },
  { id: 'ch3-bus', x: LANDMARK_LAYOUT.ch3Bus[0], z: LANDMARK_LAYOUT.ch3Bus[1], radius: 2.5 },
  { id: 'ch3-quaddle', x: LANDMARK_LAYOUT.ch3Quaddle[0], z: LANDMARK_LAYOUT.ch3Quaddle[1], radius: 1.0 },
  { id: 'ch3-camera', x: LANDMARK_LAYOUT.ch3Camera[0], z: LANDMARK_LAYOUT.ch3Camera[1], radius: 1.9 },

  { id: 'ch4-crane', x: LANDMARK_LAYOUT.ch4Crane[0], z: LANDMARK_LAYOUT.ch4Crane[1], radius: 1.6 },
  { id: 'ch4-office', x: LANDMARK_LAYOUT.ch4Office[0], z: LANDMARK_LAYOUT.ch4Office[1], radius: 4.0 },
  { id: 'ch4-kiosk-1', x: LANDMARK_LAYOUT.ch4Kiosk1[0], z: LANDMARK_LAYOUT.ch4Kiosk1[1], radius: 1.5 },
  { id: 'ch4-kiosk-2', x: LANDMARK_LAYOUT.ch4Kiosk2[0], z: LANDMARK_LAYOUT.ch4Kiosk2[1], radius: 1.5 },
  { id: 'ch4-kiosk-3', x: LANDMARK_LAYOUT.ch4Kiosk3[0], z: LANDMARK_LAYOUT.ch4Kiosk3[1], radius: 1.5 },
  { id: 'ch4-podium', x: LANDMARK_LAYOUT.ch4Podium[0], z: LANDMARK_LAYOUT.ch4Podium[1], radius: 1.9 },
  { id: 'ch4-wip', x: LANDMARK_LAYOUT.ch4Wip[0], z: LANDMARK_LAYOUT.ch4Wip[1], radius: 1.0 },

  { id: 'ch5-controller', x: LANDMARK_LAYOUT.ch5Controller[0], z: LANDMARK_LAYOUT.ch5Controller[1], radius: 2.6 },
  { id: 'ch5-tower-a', x: LANDMARK_LAYOUT.ch5Skyscrapers[0], z: LANDMARK_LAYOUT.ch5Skyscrapers[1], radius: 5.0 },

  { id: 'ch6-phone', x: LANDMARK_LAYOUT.ch6Phone[0], z: LANDMARK_LAYOUT.ch6Phone[1], radius: 2.9 },
  { id: 'ch6-gazebo', x: LANDMARK_LAYOUT.ch6Gazebo[0], z: LANDMARK_LAYOUT.ch6Gazebo[1], radius: 2.9 },
  { id: 'ch6-torii-l', x: LANDMARK_LAYOUT.ch6Torii[0] - 1.6, z: LANDMARK_LAYOUT.ch6Torii[1] - 1.6, radius: 0.7 },
  { id: 'ch6-torii-r', x: LANDMARK_LAYOUT.ch6Torii[0] + 1.6, z: LANDMARK_LAYOUT.ch6Torii[1] + 1.6, radius: 0.7 },
];

export const PATH_CLEAR_HALF = 6.4;

let dynamicTreeColliders: CircleCollider[] = [];
export function setDynamicTreeColliders(cols: CircleCollider[]) {
  dynamicTreeColliders = cols;
}

export interface PlacementOptions {
  minRoadClearance?: number;
  minSpawnClearance?: number;
  minBoothClearance?: number;
  minChapterClearance?: number;
  staticMargin?: number;
  allowSpawnSightline?: boolean;
  existing?: { x: number; z: number; r: number }[];
  minSpacing?: number;
}

// Single authoritative placement validator shared by ALL trees, conifers, bushes & large props
export function isValidPlacement(x: number, z: number, radius: number, opts: PlacementOptions = {}): boolean {
  const minRoad = opts.minRoadClearance ?? PATH_CLEAR_HALF;
  if (getDistanceToRoad(x, z) < minRoad + radius) return false;

  const minSpawn = opts.minSpawnClearance ?? 11.0;
  if (Math.hypot(x - SPAWN_POS[0], z - SPAWN_POS[1]) < minSpawn + radius) return false;

  const minBooth = opts.minBoothClearance ?? 6.2;
  if (Math.hypot(x - SELFIE_BOOTH_POS[0], z - SELFIE_BOOTH_POS[1]) < minBooth + radius) return false;

  if (!opts.allowSpawnSightline && Math.abs(x) < 10.5 && z > 2 && z < 44) return false;

  const minChapter = opts.minChapterClearance ?? 16.0;
  if (CHAPTERS.some((ch) => Math.hypot(x - ch.position[0], z - ch.position[1]) < minChapter + radius)) {
    return false;
  }

  const staticMargin = opts.staticMargin ?? 1.8;
  for (const col of STATIC_COLLIDERS) {
    if (Math.hypot(x - col.x, z - col.z) < col.radius + radius + staticMargin) return false;
  }

  if (opts.existing) {
    const gap = opts.minSpacing ?? 0;
    for (const e of opts.existing) {
      if (Math.hypot(x - e.x, z - e.z) < e.r + radius + gap) return false;
    }
  }

  return true;
}

export const WORLD_COLLIDERS: CircleCollider[] = STATIC_COLLIDERS;

export function resolveWorldCollisions(x: number, z: number, playerRadius = 0.75): { x: number; z: number } {
  let nx = x;
  let nz = z;

  const dxC = nx - WORLD_CENTER_X;
  const dzC = nz - WORLD_CENTER_Z;
  const distC = Math.hypot(dxC, dzC);
  if (distC > WORLD_PLAY_RADIUS) {
    nx = WORLD_CENTER_X + (dxC / distC) * WORLD_PLAY_RADIUS;
    nz = WORLD_CENTER_Z + (dzC / distC) * WORLD_PLAY_RADIUS;
  }

  for (const col of STATIC_COLLIDERS) {
    const dx = nx - col.x;
    const dz = nz - col.z;
    const minDist = col.radius + playerRadius;
    const dSq = dx * dx + dz * dz;
    if (dSq < minDist * minDist) {
      const d = Math.sqrt(dSq) || 0.0001;
      nx = col.x + (dx / d) * minDist;
      nz = col.z + (dz / d) * minDist;
    }
  }

  for (const col of dynamicTreeColliders) {
    const dx = nx - col.x;
    const dz = nz - col.z;
    const minDist = col.radius + playerRadius;
    const dSq = dx * dx + dz * dz;
    if (dSq < minDist * minDist) {
      const d = Math.sqrt(dSq) || 0.0001;
      nx = col.x + (dx / d) * minDist;
      nz = col.z + (dz / d) * minDist;
    }
  }

  return { x: nx, z: nz };
}

export type SurfaceType = 'grass' | 'dirt' | 'concrete' | 'wood' | 'stone';

export function getSurfaceAt(x: number, z: number): SurfaceType {
  // 1. Wood: Ch 06 gazebo deck, arched footbridge, Selfie Booth timber deck & cottage porches
  if (Math.hypot(x - LANDMARK_LAYOUT.ch6Gazebo[0], z - LANDMARK_LAYOUT.ch6Gazebo[1]) < 3.6) return 'wood';
  if (Math.hypot(x - LANDMARK_LAYOUT.ch6Bridge[0], z - LANDMARK_LAYOUT.ch6Bridge[1]) < 4.5) return 'wood';
  if (Math.hypot(x - LANDMARK_LAYOUT.selfieBooth[0], z - LANDMARK_LAYOUT.selfieBooth[1]) < 3.2) return 'wood';

  // 2. Stone: Ch 06 dais & pond boulders, Ch 01 milestone & terrace, village well, rocky hill rims
  if (Math.hypot(x - LANDMARK_LAYOUT.ch6Phone[0], z - LANDMARK_LAYOUT.ch6Phone[1]) < 5.2) return 'stone';
  if (Math.hypot(x - LANDMARK_LAYOUT.ch1Milestone[0], z - LANDMARK_LAYOUT.ch1Milestone[1]) < 2.8) return 'stone';
  if (Math.hypot(x - LANDMARK_LAYOUT.villageWell[0], z - LANDMARK_LAYOUT.villageWell[1]) < 3.2) return 'stone';
  if (getTerrainHeight(x, z) > 8.5) return 'stone';

  // 3. Concrete: DKTE basketball court & parking bay, Projects Expo plaza, Experience site
  if (Math.hypot(x - LANDMARK_LAYOUT.ch2Court[0], z - LANDMARK_LAYOUT.ch2Court[1]) < 5.8) return 'concrete';
  if (Math.hypot(x - LANDMARK_LAYOUT.ch2Rickshaw[0], z - LANDMARK_LAYOUT.ch2Rickshaw[1]) < 3.8) return 'concrete';
  if (Math.hypot(x - LANDMARK_LAYOUT.ch3Arch[0], z - (LANDMARK_LAYOUT.ch3Arch[1] - 4)) < 14.0) return 'concrete';
  if (Math.hypot(x - LANDMARK_LAYOUT.ch4Kiosk2[0], z - LANDMARK_LAYOUT.ch4Kiosk2[1]) < 12.0) return 'concrete';

  // 4. Dirt: Main circuit + Residential Village branch + Autumn Forest path
  if (getRoadMask(x, z) > 0.32) return 'dirt';

  // 5. Grass: Rolling meadow valley
  return 'grass';
}

export function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}
