'use client';

import * as THREE from 'three';

// Crisp procedural alpha-cutout botanical leaf-sprig textures matching pranaybisht.com!
// Drawn in neutral high-contrast grayscale so per-leaf vertex/instance colors tint cleanly into
// yellow-green chartreuse, olive, bright meadow green, coral-red, warm orange, or bush gold —
// with zero black ink outlines on foliage and RGB bleed into transparent pixels to stop dark mipmap halos.

function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// Fill zero-alpha pixels with nearby opaque grayscale RGB so linear mipmapping never produces dark fringes.
function bleedTransparentRGB(ctx: CanvasRenderingContext2D, size: number) {
  const img = ctx.getImageData(0, 0, size, size);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 24) {
      d[i] = 220;
      d[i + 1] = 220;
      d[i + 2] = 220;
    }
  }
  ctx.putImageData(img, 0, 0);
}

// Draw a crisp stylized pointed oval leaf at (x, y) oriented along angle.
function drawLeaf(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  len: number,
  wid: number,
  angle: number,
  shade: number,
  roundness = 0.45
) {
  const v = Math.round(Math.max(150, Math.min(255, shade * 255)));
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = `rgb(${v},${v},${v})`;
  ctx.beginPath();
  ctx.moveTo(0, -len * 0.5);
  ctx.bezierCurveTo(wid * (0.65 + roundness * 0.45), -len * 0.18, wid * (0.58 + roundness * 0.35), len * 0.28, 0, len * 0.5);
  ctx.bezierCurveTo(-wid * (0.58 + roundness * 0.35), len * 0.28, -wid * (0.65 + roundness * 0.45), -len * 0.18, 0, -len * 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// Deciduous airy spreading fan spray (for Type A yellow-green & Type B bright green crowns)
function buildDeciduousSprigCanvas(seed: number, roundness: number): HTMLCanvasElement {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);
  const rand = seeded(seed);

  // Subtle branching twig sub-hubs leaving organic hollow sky gaps inside the silhouette!
  const hubs = [
    { x: 256, y: 248, r: 96, n: 10 },
    { x: 162, y: 215, r: 78, n: 8 },
    { x: 352, y: 222, r: 78, n: 8 },
    { x: 215, y: 138, r: 72, n: 7 },
    { x: 308, y: 145, r: 68, n: 7 },
    { x: 256, y: 340, r: 70, n: 6 },
  ];

  // Subtle connecting stems inside spray
  ctx.strokeStyle = 'rgb(165,165,165)';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  hubs.forEach((h) => {
    ctx.beginPath();
    ctx.moveTo(256, 445);
    ctx.quadraticCurveTo(256 + (h.x - 256) * 0.45, 340, h.x, h.y);
    ctx.stroke();
  });

  // Back shaded leaves first, brighter outer tips on top for crunchy layered volume
  for (let pass = 0; pass < 2; pass++) {
    hubs.forEach((h) => {
      const count = pass === 0 ? Math.ceil(h.n * 0.55) : Math.floor(h.n * 0.65);
      for (let i = 0; i < count; i++) {
        const ang = rand() * Math.PI * 2;
        const dist = (0.18 + Math.pow(rand(), 0.72) * 0.85) * h.r;
        const lx = Math.max(46, Math.min(size - 46, h.x + Math.cos(ang) * dist));
        const ly = Math.max(46, Math.min(size - 46, h.y + Math.sin(ang) * dist));
        const outAngle = Math.atan2(ly - 300, lx - 256) + (rand() - 0.5) * 0.95 + Math.PI * 0.5;
        const len = 46 + rand() * 34;
        const wid = len * (0.48 + rand() * 0.22);
        // Inner/lower leaves darker, upper/outer tips crisp bright white!
        const heightBoost = Math.max(0, (380 - ly) / 340);
        const shade = pass === 0 ? 0.64 + heightBoost * 0.16 + rand() * 0.08 : 0.82 + heightBoost * 0.14 + rand() * 0.06;
        drawLeaf(ctx, lx, ly, len, wid, outAngle, shade, roundness);
      }
    });
  }

  // Distinct projecting outer edge leaf tufts for jagged botanical silhouette
  for (let i = 0; i < 14; i++) {
    const t = (i / 14) * Math.PI * 2;
    const rad = 148 + rand() * 44;
    const lx = Math.max(44, Math.min(size - 44, 256 + Math.cos(t) * rad));
    const ly = Math.max(44, Math.min(size - 44, 240 + Math.sin(t) * rad * 0.92));
    drawLeaf(ctx, lx, ly, 44 + rand() * 24, 22 + rand() * 14, t + Math.PI * 0.5 + (rand() - 0.5) * 0.6, 0.88 + rand() * 0.12, roundness);
  }

  bleedTransparentRGB(ctx, size);
  return c;
}

// Radiating upright woody bush spray (elongated pointed sprigs fanning outward from ground base)
function buildBushSprigCanvas(seed: number): HTMLCanvasElement {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);
  const rand = seeded(seed);

  const stems = 11;
  for (let s = 0; s < stems; s++) {
    const frac = s / (stems - 1) - 0.5; // -0.5..0.5
    const baseAngle = -Math.PI * 0.5 + frac * 1.48 + (rand() - 0.5) * 0.12;
    const reach = 275 + (1 - Math.abs(frac) * 0.8) * 115 + (rand() - 0.5) * 40;
    const bx = 256 + frac * 62;
    const by = 468;
    const tx = Math.max(44, Math.min(size - 44, bx + Math.cos(baseAngle) * reach));
    const ty = Math.max(42, Math.min(size - 42, by + Math.sin(baseAngle) * reach));
    const cx = (bx + tx) * 0.5 + frac * 42;
    const cy = (by + ty) * 0.5 - 24;

    ctx.strokeStyle = 'rgb(158,158,158)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.quadraticCurveTo(cx, cy, tx, ty);
    ctx.stroke();

    const leavesOnStem = 7 + Math.floor(rand() * 4);
    for (let k = 1; k <= leavesOnStem; k++) {
      const u = k / leavesOnStem;
      const omt = 1 - u;
      const px = omt * omt * bx + 2 * omt * u * cx + u * u * tx;
      const py = omt * omt * by + 2 * omt * u * cy + u * u * ty;
      const side = k % 2 === 0 ? 1 : -1;
      const ang = baseAngle + Math.PI * 0.5 + side * (0.58 + rand() * 0.35);
      const len = (38 + rand() * 26) * (0.72 + (1 - u * 0.35) * 0.42);
      const wid = len * (0.42 + rand() * 0.18);
      const shade = 0.66 + u * 0.28 + rand() * 0.08;
      drawLeaf(ctx, px + side * 12, py, len, wid, ang, shade, 0.25);
    }
    // Tip leaf
    drawLeaf(ctx, tx, ty, 36 + rand() * 14, 18, baseAngle + Math.PI * 0.5, 0.96, 0.2);
  }

  bleedTransparentRGB(ctx, size);
  return c;
}

let cachedDeciduousTex: THREE.CanvasTexture | null = null;
let cachedBlossomTex: THREE.CanvasTexture | null = null;
let cachedBushTex: THREE.CanvasTexture | null = null;

export function getDeciduousLeafTexture(): THREE.CanvasTexture {
  if (!cachedDeciduousTex) {
    cachedDeciduousTex = new THREE.CanvasTexture(buildDeciduousSprigCanvas(7701, 0.38));
    cachedDeciduousTex.colorSpace = THREE.NoColorSpace;
    cachedDeciduousTex.wrapS = THREE.ClampToEdgeWrapping;
    cachedDeciduousTex.wrapT = THREE.ClampToEdgeWrapping;
    cachedDeciduousTex.anisotropy = 4;
    cachedDeciduousTex.needsUpdate = true;
  }
  return cachedDeciduousTex;
}

export function getBlossomLeafTexture(): THREE.CanvasTexture {
  if (!cachedBlossomTex) {
    cachedBlossomTex = new THREE.CanvasTexture(buildDeciduousSprigCanvas(8802, 0.72));
    cachedBlossomTex.colorSpace = THREE.NoColorSpace;
    cachedBlossomTex.wrapS = THREE.ClampToEdgeWrapping;
    cachedBlossomTex.wrapT = THREE.ClampToEdgeWrapping;
    cachedBlossomTex.anisotropy = 4;
    cachedBlossomTex.needsUpdate = true;
  }
  return cachedBlossomTex;
}

export function getBushSprigTexture(): THREE.CanvasTexture {
  if (!cachedBushTex) {
    cachedBushTex = new THREE.CanvasTexture(buildBushSprigCanvas(9903));
    cachedBushTex.colorSpace = THREE.NoColorSpace;
    cachedBushTex.wrapS = THREE.ClampToEdgeWrapping;
    cachedBushTex.wrapT = THREE.ClampToEdgeWrapping;
    cachedBushTex.anisotropy = 4;
    cachedBushTex.needsUpdate = true;
  }
  return cachedBushTex;
}
