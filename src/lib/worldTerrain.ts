import { CHAPTERS, SELFIE_BOOTH_POS } from '@/data/portfolioData';

export const WORLD_SIZE = 192;
export const WORLD_HALF = WORLD_SIZE / 2;
export const ROAD_WIDTH = 7.4;

export const SPAWN_POS: [number, number] = [0, 34];
export const SPAWN_YAW = 0; // facing -Z (north toward cherry arch & Ch 01)

// Main looping circuit road points [x, z] connecting spawn -> Selfie Booth -> Ch 1 -> Ch 2 -> Ch 3 -> Ch 4 -> Ch 5 -> Ch 6 -> spawn
const ROAD_CONTROL_POINTS: [number, number][] = [
  [0, 52],
  [0, 34],
  [-1.5, 18],
  [-3.8, 4],
  [-9, -6],
  [-22, -20],
  [-36, -34],
  [-38, -50],
  [-20, -68],
  [4, -68],
  [22, -56],
  [36, -38],
  [38, -18],
  [30, 4],
  [18, 22],
  [6, 30],
  [0, 34],
];

// Precompute dense polyline segments for ultra-fast terrain & minimap queries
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

export const ROAD_SAMPLES: Vec2[] = (() => {
  const pts: Vec2[] = [];
  const src = ROAD_CONTROL_POINTS;
  const subs = 10;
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
})();

export function getNearestRoadPoint(x: number, z: number): { x: number; z: number; distance: number } {
  let minSq = Infinity;
  let bestX = ROAD_SAMPLES[0].x;
  let bestZ = ROAD_SAMPLES[0].z;
  for (let i = 0; i < ROAD_SAMPLES.length - 1; i++) {
    const a = ROAD_SAMPLES[i];
    const b = ROAD_SAMPLES[i + 1];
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
  return { x: bestX, z: bestZ, distance: Math.sqrt(minSq) };
}

export function getDistanceToRoad(x: number, z: number): number {
  return getNearestRoadPoint(x, z).distance;
}

// Automatically pushes any environmental object radially outside the protected walking corridor
// using the actual road spline geometry so nothing can ever block player movement or camera sightlines.
export function ensureOutsideCorridor(
  x: number,
  z: number,
  radius: number,
  corridorHalf = 4.2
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
  // 1 on road center, smooth falloff to 0 at edge
  const halfW = ROAD_WIDTH * 0.5;
  if (d <= halfW * 0.65) return 1;
  if (d >= halfW * 1.45) return 0;
  const t = (d - halfW * 0.65) / (halfW * 0.8);
  return 1 - t * t * (3 - 2 * t);
}

// Flatten zones so buildings/dioramas sit perfectly level on the terrain
const FLAT_ZONES: { x: number; z: number; rInner: number; rOuter: number }[] = [
  { x: SPAWN_POS[0], z: SPAWN_POS[1], rInner: 12, rOuter: 20 },
  { x: SELFIE_BOOTH_POS[0], z: SELFIE_BOOTH_POS[1], rInner: 8, rOuter: 15 },
  ...CHAPTERS.map((ch) => ({
    x: ch.position[0],
    z: ch.position[1],
    rInner: 15,
    rOuter: 26,
  })),
  // Spawn left cottage yard & relocated DKTE campus courtyard
  { x: -18, z: 16, rInner: 9, rOuter: 16 },
  { x: -51, z: -38, rInner: 14, rOuter: 24 },
  { x: -23.5, z: -8.5, rInner: 8, rOuter: 14 },
  { x: -18, z: -80, rInner: 16, rOuter: 24 },
  { x: 26, z: -65, rInner: 14, rOuter: 22 },
  { x: 48, z: -21, rInner: 12, rOuter: 20 },
];

export function getTerrainHeight(x: number, z: number): number {
  // Subtle undulating meadow valley
  let h =
    Math.sin(x * 0.045) * Math.cos(z * 0.042) * 1.65 +
    (smoothNoise(x * 0.04 + 10, z * 0.04 - 5) - 0.5) * 2.2 +
    (smoothNoise(x * 0.11, z * 0.11) - 0.5) * 0.55;

  // Gentle bowl rise around the outer valley rim (creates dramatic horizon enclosure like reference!)
  const distFromCenter = Math.hypot(x, z + 20);
  if (distFromCenter > 56) {
    const rim = Math.min(1, (distFromCenter - 56) / 38);
    h += rim * rim * 14.5;
  }

  // Dramatic ridge wall behind cherry arch looking north from spawn (just like reference steps/49/media_0.png)
  if (z < -82) {
    const ridgeT = Math.min(1, (-82 - z) / 22);
    h += ridgeT * 9;
  }

  // Flatten near road
  const roadDist = getDistanceToRoad(x, z);
  const roadFlatten =
    roadDist < ROAD_WIDTH * 0.7 ? 1 : roadDist < ROAD_WIDTH * 2.0 ? 1 - (roadDist - ROAD_WIDTH * 0.7) / (ROAD_WIDTH * 1.3) : 0;

  // Flatten near chapter plazas & cottage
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

// Analytical obstacle collision registry so player never walks through walls/buildings/trunks
export interface CircleCollider {
  id: string;
  x: number;
  z: number;
  radius: number;
}

// Single source of truth for EVERY landmark, building, signboard, vehicle & prop position!
// Every entry is validated via ensureOutsideCorridor() against the real road spline, so rendered
// meshes and physics colliders NEVER drift apart and NEVER block the walking corridor.
function placeProp(x: number, z: number, radius: number, corridorHalf = 4.2): [number, number] {
  return ensureOutsideCorridor(x, z, radius, corridorHalf);
}

const ARCH_POS = placeProp(-46.8, -32.8, 3.2, 4.4);
const ARCH_ROT = 1.05;
const ARCH_HALF = 3.2;

export const LANDMARK_LAYOUT = {
  spawnCottage: placeProp(-18.0, 16.0, 4.8),
  selfieBooth: placeProp(SELFIE_BOOTH_POS[0], SELFIE_BOOTH_POS[1], 2.0),
  selfieSign: placeProp(-10.8, 7.6, 1.4),

  ch1Cottage: placeProp(-23.5, -8.5, 4.4, 4.4),
  ch1Cow: placeProp(-19.2, -4.0, 1.2, 4.4),
  ch1Milestone: placeProp(-3.6, -11.6, 1.0, 4.4),
  ch1Welcome: placeProp(-3.8, -14.2, 2.4, 4.4),
  ch1Peak: placeProp(-2.5, -23.0, 8.2, 4.2),

  ch2Building: placeProp(-55.0, -44.0, 6.2, 4.8),
  ch2Court: placeProp(-48.2, -37.2, 3.8, 4.6),
  ch2Arch: ARCH_POS,
  ch2ArchRot: ARCH_ROT,
  ch2ArchPillarL: [
    ARCH_POS[0] - ARCH_HALF * Math.cos(ARCH_ROT),
    ARCH_POS[1] + ARCH_HALF * Math.sin(ARCH_ROT),
  ] as [number, number],
  ch2ArchPillarR: [
    ARCH_POS[0] + ARCH_HALF * Math.cos(ARCH_ROT),
    ARCH_POS[1] - ARCH_HALF * Math.sin(ARCH_ROT),
  ] as [number, number],
  ch2Rickshaw: placeProp(-44.2, -26.5, 1.8, 4.6), // designated parking bay beside DKTE entrance!
  ch2Signpost: placeProp(-28.8, -38.5, 1.8, 4.4),

  ch3Arch: placeProp(-18.0, -83.0, 4.8, 4.8),
  ch3Notes: placeProp(-4.8, -79.2, 2.2, 4.4),
  ch3Bus: placeProp(-28.2, -76.5, 2.8, 4.4),
  ch3Quaddle: placeProp(-20.2, -75.8, 1.1, 4.4),
  ch3Camera: placeProp(-9.2, -76.2, 2.0, 4.2),

  ch4Crane: placeProp(30.0, -69.0, 1.6, 4.4),
  ch4Kiosk1: placeProp(21.0, -67.5, 1.6, 4.4),
  ch4Kiosk2: placeProp(26.2, -66.0, 1.6, 4.4),
  ch4Kiosk3: placeProp(31.4, -62.4, 1.6, 4.4),
  ch4Podium: placeProp(27.6, -61.8, 2.2, 4.4),
  ch4Wip: placeProp(34.8, -64.5, 1.6, 4.4),

  ch5Controller: placeProp(46.8, -20.0, 2.8, 4.6),
  ch5Skyscrapers: placeProp(53.2, -25.0, 4.8, 4.8),

  ch6Phone: placeProp(44.0, 14.0, 3.0, 4.6),
  ch6Gazebo: placeProp(37.0, 19.0, 3.0, 4.4),
  ch6Torii: placeProp(50.5, 11.5, 2.8, 4.4),
  ch6Pond: placeProp(50.5, 16.5, 3.4, 4.4),
};

const STATIC_COLLIDERS: CircleCollider[] = [
  // Spawn-left cottage + booth + signboard
  { id: 'spawn-cottage', x: LANDMARK_LAYOUT.spawnCottage[0], z: LANDMARK_LAYOUT.spawnCottage[1], radius: 4.8 },
  { id: 'selfie-booth', x: LANDMARK_LAYOUT.selfieBooth[0], z: LANDMARK_LAYOUT.selfieBooth[1], radius: 2.0 },
  { id: 'selfie-sign', x: LANDMARK_LAYOUT.selfieSign[0], z: LANDMARK_LAYOUT.selfieSign[1], radius: 1.2 },
  // Ch 01 cottages & props (all outside road corridor!)
  { id: 'ch1-cottage-a', x: LANDMARK_LAYOUT.ch1Cottage[0], z: LANDMARK_LAYOUT.ch1Cottage[1], radius: 4.4 },
  { id: 'ch1-milestone', x: LANDMARK_LAYOUT.ch1Milestone[0], z: LANDMARK_LAYOUT.ch1Milestone[1], radius: 0.9 },
  { id: 'ch1-welcome', x: LANDMARK_LAYOUT.ch1Welcome[0], z: LANDMARK_LAYOUT.ch1Welcome[1], radius: 1.2 },
  // Ch 02 DKTE campus (beside road — walk through arch freely!)
  { id: 'ch2-building', x: LANDMARK_LAYOUT.ch2Building[0], z: LANDMARK_LAYOUT.ch2Building[1], radius: 6.2 },
  { id: 'ch2-arch-l', x: LANDMARK_LAYOUT.ch2ArchPillarL[0], z: LANDMARK_LAYOUT.ch2ArchPillarL[1], radius: 0.72 },
  { id: 'ch2-arch-r', x: LANDMARK_LAYOUT.ch2ArchPillarR[0], z: LANDMARK_LAYOUT.ch2ArchPillarR[1], radius: 0.72 },
  { id: 'ch2-rickshaw', x: LANDMARK_LAYOUT.ch2Rickshaw[0], z: LANDMARK_LAYOUT.ch2Rickshaw[1], radius: 1.6 },
  { id: 'ch2-signpost', x: LANDMARK_LAYOUT.ch2Signpost[0], z: LANDMARK_LAYOUT.ch2Signpost[1], radius: 0.9 },
  // Ch 03 Projects expo billboards & props
  { id: 'ch3-board-center', x: LANDMARK_LAYOUT.ch3Arch[0], z: LANDMARK_LAYOUT.ch3Arch[1], radius: 3.8 },
  { id: 'ch3-notes', x: LANDMARK_LAYOUT.ch3Notes[0], z: LANDMARK_LAYOUT.ch3Notes[1], radius: 1.6 },
  { id: 'ch3-bus', x: LANDMARK_LAYOUT.ch3Bus[0], z: LANDMARK_LAYOUT.ch3Bus[1], radius: 2.4 },
  { id: 'ch3-quaddle', x: LANDMARK_LAYOUT.ch3Quaddle[0], z: LANDMARK_LAYOUT.ch3Quaddle[1], radius: 1.0 },
  { id: 'ch3-camera', x: LANDMARK_LAYOUT.ch3Camera[0], z: LANDMARK_LAYOUT.ch3Camera[1], radius: 1.9 },
  // Ch 04 Experience kiosks, podium & crane
  { id: 'ch4-crane', x: LANDMARK_LAYOUT.ch4Crane[0], z: LANDMARK_LAYOUT.ch4Crane[1], radius: 1.6 },
  { id: 'ch4-kiosk-1', x: LANDMARK_LAYOUT.ch4Kiosk1[0], z: LANDMARK_LAYOUT.ch4Kiosk1[1], radius: 1.5 },
  { id: 'ch4-kiosk-2', x: LANDMARK_LAYOUT.ch4Kiosk2[0], z: LANDMARK_LAYOUT.ch4Kiosk2[1], radius: 1.5 },
  { id: 'ch4-kiosk-3', x: LANDMARK_LAYOUT.ch4Kiosk3[0], z: LANDMARK_LAYOUT.ch4Kiosk3[1], radius: 1.5 },
  { id: 'ch4-podium', x: LANDMARK_LAYOUT.ch4Podium[0], z: LANDMARK_LAYOUT.ch4Podium[1], radius: 1.8 },
  { id: 'ch4-wip', x: LANDMARK_LAYOUT.ch4Wip[0], z: LANDMARK_LAYOUT.ch4Wip[1], radius: 1.0 },
  // Ch 05 Skills monoliths
  { id: 'ch5-controller', x: LANDMARK_LAYOUT.ch5Controller[0], z: LANDMARK_LAYOUT.ch5Controller[1], radius: 2.5 },
  { id: 'ch5-tower-a', x: LANDMARK_LAYOUT.ch5Skyscrapers[0], z: LANDMARK_LAYOUT.ch5Skyscrapers[1], radius: 3.8 },
  // Ch 06 Contact shrine & phone monolith
  { id: 'ch6-phone', x: LANDMARK_LAYOUT.ch6Phone[0], z: LANDMARK_LAYOUT.ch6Phone[1], radius: 2.8 },
  { id: 'ch6-gazebo', x: LANDMARK_LAYOUT.ch6Gazebo[0], z: LANDMARK_LAYOUT.ch6Gazebo[1], radius: 2.9 },
  { id: 'ch6-torii-l', x: LANDMARK_LAYOUT.ch6Torii[0] - 1.5, z: LANDMARK_LAYOUT.ch6Torii[1] - 1.6, radius: 0.7 },
  { id: 'ch6-torii-r', x: LANDMARK_LAYOUT.ch6Torii[0] + 1.5, z: LANDMARK_LAYOUT.ch6Torii[1] + 1.6, radius: 0.7 },
];

export const WORLD_PLAY_RADIUS = 80;
export const PATH_CLEAR_HALF = 6.2; // keeps central dirt road (±3.7m) & sandy shoulders (±5.36m) + trailing camera completely unobstructed!

// Dynamic tree/pine/arch trunk colliders registered at runtime after placement validation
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

// Single authoritative placement validator shared by trees, conifers, bushes, and large props.
// Guarantees zero trunks/props ever overlap the walking corridor, spawn view, buildings, or chapter destinations.
export function isValidPlacement(x: number, z: number, radius: number, opts: PlacementOptions = {}): boolean {
  const minRoad = opts.minRoadClearance ?? PATH_CLEAR_HALF;
  if (getDistanceToRoad(x, z) < minRoad + radius) return false;

  const minSpawn = opts.minSpawnClearance ?? 10.5;
  if (Math.hypot(x - SPAWN_POS[0], z - SPAWN_POS[1]) < minSpawn + radius) return false;

  const minBooth = opts.minBoothClearance ?? 5.6;
  if (Math.hypot(x - SELFIE_BOOTH_POS[0], z - SELFIE_BOOTH_POS[1]) < minBooth + radius) return false;

  if (!opts.allowSpawnSightline && Math.abs(x) < 9.5 && z > 6 && z < 38) return false;

  const minChapter = opts.minChapterClearance ?? 14.5;
  if (CHAPTERS.some((ch) => Math.hypot(x - ch.position[0], z - ch.position[1]) < minChapter + radius)) {
    return false;
  }

  const staticMargin = opts.staticMargin ?? 1.2;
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

  // Keep inside scenic valley boundary (with smooth circular pushback)
  const cx = 0;
  const cz = -20;
  const dxC = nx - cx;
  const dzC = nz - cz;
  const distC = Math.hypot(dxC, dzC);
  if (distC > WORLD_PLAY_RADIUS) {
    nx = cx + (dxC / distC) * WORLD_PLAY_RADIUS;
    nz = cz + (dzC / distC) * WORLD_PLAY_RADIUS;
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

// Material-based surface detection matched precisely to rendered 3D world geometry!
export function getSurfaceAt(x: number, z: number): SurfaceType {
  // 1. Wood: Ch 06 Japanese gazebo deck & cottage / Selfie Booth wooden porches
  if (Math.hypot(x - 37, z - 19) < 3.6) return 'wood';
  if (Math.hypot(x - SELFIE_BOOTH_POS[0], z - (SELFIE_BOOTH_POS[1] + 2.4)) < 2.2) return 'wood';
  if (Math.hypot(x - -18, z - 19.6) < 2.8) return 'wood';
  if (Math.hypot(x - -20, z - -10) < 2.6) return 'wood';

  // 2. Stone: Ch 06 glowing dais ring, Ch 01 milestone pad, and elevated rocky ridge rim
  if (Math.hypot(x - 44, z - 14) < 4.9) return 'stone';
  if (Math.hypot(x - -8.8, z - -11.6) < 2.8) return 'stone';
  if (getTerrainHeight(x, z) > 4.6) return 'stone';

  // 3. Concrete: Ch 02 DKTE basketball court & parking bay, Ch 03 Projects Expo slab, Ch 04 Experience kiosks
  if (Math.hypot(x - LANDMARK_LAYOUT.ch2Court[0], z - LANDMARK_LAYOUT.ch2Court[1]) < 5.6) return 'concrete';
  if (Math.hypot(x - LANDMARK_LAYOUT.ch2Rickshaw[0], z - LANDMARK_LAYOUT.ch2Rickshaw[1]) < 3.6) return 'concrete';
  if (Math.hypot(x - LANDMARK_LAYOUT.ch3Arch[0], z - (LANDMARK_LAYOUT.ch3Arch[1] + 5)) < 11.5) return 'concrete';
  if (Math.hypot(x - LANDMARK_LAYOUT.ch4Kiosk2[0], z - LANDMARK_LAYOUT.ch4Kiosk2[1]) < 9.0) return 'concrete';

  // 4. Dirt: Winding sandy valley road
  if (getRoadMask(x, z) > 0.32) return 'dirt';

  // 5. Grass: Valley meadow (default earthy turf!)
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
