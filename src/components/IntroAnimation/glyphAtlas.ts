import * as THREE from 'three';

// Exact character ramps extracted from pranaybisht.com frame-by-frame recording:
// - Row 0: dense monochrome shading ramp (dark -> bright)
// - Row 1: sparse floating wave-front assembly glyphs
export const DENSE_RAMP = ' .,:;i1tfLCG0';
export const SCATTER_GLYPHS = '+%]/&<>#\\|={*01-';

export const ATLAS_COLS = 16;
export const ATLAS_ROWS = 2;
export const DENSE_COUNT = DENSE_RAMP.length; // 12
export const SCATTER_COUNT = SCATTER_GLYPHS.length; // 16

/**
 * Generates a crisp monospace ASCII glyph atlas texture (1024x128, 16x2 cells of 64x64px).
 * Pure white glyphs on pure black background for clean GLSL masking & luminance shading.
 */
export function createGlyphAtlas(): THREE.CanvasTexture {
  const cellW = 64;
  const cellH = 64;
  const canvas = document.createElement('canvas');
  canvas.width = ATLAS_COLS * cellW;
  canvas.height = ATLAS_ROWS * cellH;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 50px "JetBrains Mono", "Cascadia Mono", Consolas, Menlo, ui-monospace, monospace';

  // Row 0: luminance ramp (drawn from bottom? Remember flipY = true in WebGL -> canvas y=0 maps to UV v=1!)
  for (let i = 0; i < DENSE_RAMP.length; i++) {
    const ch = DENSE_RAMP[i];
    if (ch === ' ') continue;
    const cx = i * cellW + cellW * 0.5;
    const cy = cellH * 0.53;
    ctx.fillText(ch, cx, cy);
  }

  // Row 1: leading-edge scattered assembly glyphs
  for (let i = 0; i < SCATTER_GLYPHS.length; i++) {
    const ch = SCATTER_GLYPHS[i];
    const cx = i * cellW + cellW * 0.5;
    const cy = cellH + cellH * 0.53;
    ctx.fillText(ch, cx, cy);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}
