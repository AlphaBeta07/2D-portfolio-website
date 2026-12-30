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

export function getDistanceToRoad(x: number, z: number): number {
  let minSq = Infinity;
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
    if (dSq < minSq) minSq = dSq;
  }
  return Math.sqrt(minSq);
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
  // Spawn left cottage yard
  { x: -18, z: 16, rInner: 9, rOuter: 16 },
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

const STATIC_COLLIDERS: CircleCollider[] = [
  // Spawn-left cottage + booth
  { id: 'spawn-cottage', x: -18, z: 16, radius: 4.8 },
  { id: 'selfie-booth', x: SELFIE_BOOTH_POS[0], z: SELFIE_BOOTH_POS[1], radius: 2.1 },
  // Ch 01 cottages
  { id: 'ch1-cottage-a', x: -20, z: -13, radius: 4.4 },
  { id: 'ch1-milestone', x: -8.5, z: -11.5, radius: 1.0 },
  // Ch 02 DKTE school & archway pillars
  { id: 'ch2-building', x: -50, z: -44, radius: 6.2 },
  { id: 'ch2-arch-l', x: -37.5, z: -36.5, radius: 0.9 },
  { id: 'ch2-arch-r', x: -32.5, z: -41.5, radius: 0.9 },
  { id: 'ch2-rickshaw', x: -36, z: -32, radius: 1.6 },
  // Ch 03 Projects expo billboards
  { id: 'ch3-board-center', x: -18, z: -83, radius: 3.8 },
  { id: 'ch3-bus', x: -26, z: -72, radius: 2.3 },
  { id: 'ch3-camera', x: -10, z: -71, radius: 2.0 },
  // Ch 04 Experience kiosks & crane
  { id: 'ch4-crane', x: 30, z: -69, radius: 1.6 },
  { id: 'ch4-kiosk-1', x: 18, z: -63, radius: 1.6 },
  { id: 'ch4-kiosk-2', x: 24, z: -65, radius: 1.6 },
  { id: 'ch4-kiosk-3', x: 30, z: -61, radius: 1.6 },
  // Ch 05 Skills monoliths
  { id: 'ch5-controller', x: 42, z: -20, radius: 2.6 },
  { id: 'ch5-tower-a', x: 49, z: -25, radius: 3.4 },
  { id: 'ch5-tower-b', x: 48, z: -14, radius: 3.0 },
  // Ch 06 Contact shrine & phone monolith (shifted east clear of spawn FOV!)
  { id: 'ch6-phone', x: 44, z: 14, radius: 2.8 },
  { id: 'ch6-gazebo', x: 37, z: 19, radius: 2.9 },
  { id: 'ch6-torii-l', x: 48.8, z: 10.2, radius: 0.7 },
  { id: 'ch6-torii-r', x: 51.8, z: 13.8, radius: 0.7 },
];

export const WORLD_PLAY_RADIUS = 80;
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

  // 3. Concrete: Ch 02 DKTE basketball court & plaza, Ch 03 Projects Expo slab, Ch 04 Experience kiosks
  if (Math.hypot(x - -39.8, z - -42.0) < 5.6) return 'concrete';
  if (Math.hypot(x - -18, z - -74) < 10.5) return 'concrete';
  if (Math.hypot(x - 24, z - -62) < 9.0) return 'concrete';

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
