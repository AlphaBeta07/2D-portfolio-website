// Spatially-controlled radial ASCII -> coloured pixel-blocks -> full-colour + dissolving speckles GLSL module.
// Reproduces pranaybisht.com's exact 4-stage reveal captured in crop_f_39.png and crop_f_45.png:
//   Zone 0 (outside front):  live monochrome ASCII glyph on #000000
//   Zone 1 (leading front):  vivid scene-sampled coloured square blocks + ASCII contrast
//   Zone 2 (trailing zone):  full crisp 3D scene peppered with shrinking/dissolving black ASCII cells
//   Zone 3 (cleared center): 100% pure vibrant 3D scene

export const COLOUR_RESTORATION_GLSL = /* glsl */ `
  vec3 evalIntroComposite(
    sampler2D atlas,
    vec3 sceneColorRGB,
    vec3 cellColorRGB,
    float cellAsciiLum,
    vec2 cellId,
    vec2 cellUv,
    vec2 cellCenter,
    vec2 origin,
    float aspect,
    float loadWave,
    float reveal,
    float time
  ) {
    vec3 result = sceneColorRGB;

    // Stage 1: pure live monochrome ASCII while loading wave climbs bottom -> top
    if (reveal <= 0.0005) {
      result = evalMonochromeAscii(atlas, cellId, cellUv, cellCenter, cellAsciiLum, loadWave, time);
    } else {
      // Aspect-corrected circular radial wave centered on the player's actual projected screen torso
      float dist = length((cellCenter - origin) * vec2(aspect, 1.0));

      // Max distance to farthest viewport corner so reveal = 1.0 guarantees 100% cleared corners
      float maxDx = max(origin.x, 1.0 - origin.x) * aspect;
      float maxDy = max(origin.y, 1.0 - origin.y);
      float maxCornerDist = length(vec2(maxDx, maxDy));

      // Deterministic per-cell organic scatter + gentle low-frequency clumping
      float cellRand = hash21(cellId);
      float speckleRand = hash21(cellId + vec2(37.17, 91.53));
      float clump = (noise(cellId * 0.16) - 0.5) * 0.11;
      float dCell = dist + (cellRand - 0.5) * 0.23 + clump;

      // Smooth front radius sweeping from 0 right on the character past every corner + speckle tail
      float front = reveal * (maxCornerDist + 1.08);
      float blockBand = 0.21;
      float speckleBand = 0.88;

      // Character-first spark: awaken Anish's samurai colors gently during first ~14%
      float heroSpark = 0.0;
      if (reveal < 0.22 && dist < 0.16) {
        float sparkBias = smoothstep(0.16, 0.02, dist);
        heroSpark = sparkBias * smoothstep(0.0, 0.14, reveal);
      }

      if (dCell > front) {
        // Zone 0: unreached — pure monochrome ASCII (plus early hero spark on samurai center)
        vec3 mono = evalMonochromeAscii(atlas, cellId, cellUv, cellCenter, cellAsciiLum, 1.0, time);
        if (heroSpark > 0.05 && cellRand < heroSpark * 0.65) {
          float cLuma = dot(cellColorRGB, vec3(0.299, 0.587, 0.114));
          vec3 vivid = clamp(mix(vec3(cLuma), cellColorRGB, 1.32) * 1.15, 0.0, 1.0);
          result = mix(mono, vivid, smoothstep(0.05, 0.5, heroSpark));
        } else {
          result = mono;
        }
      } else if (dCell > front - blockBand) {
        // Zone 1: leading coloured square-block burst ring (matches crop_f_39.png!)
        float ringT = clamp((front - dCell) / blockBand, 0.0, 1.0);
        if (speckleRand < mix(0.55, 0.86, ringT)) {
          float cLuma = dot(cellColorRGB, vec3(0.299, 0.587, 0.114));
          vec3 vivid = clamp(mix(vec3(cLuma), cellColorRGB, 1.28) * 1.08, 0.0, 1.0);
          vec2 edge = abs(cellUv - 0.5);
          float tileMask = 1.0 - smoothstep(0.45, 0.50, max(edge.x, edge.y)) * 0.18;
          result = vivid * tileMask;
        } else {
          result = evalMonochromeAscii(atlas, cellId, cellUv, cellCenter, cellAsciiLum, 1.0, time);
        }
      } else if (dCell > front - blockBand - speckleBand) {
        // Zone 2: crisp full-colour real 3D world peppered with dissolving black ASCII cells (crop_f_45.png!)
        float clearT = clamp((front - blockBand - dCell) / speckleBand, 0.0, 1.0);
        float keepProb = pow(1.0 - clearT, 1.65) * 0.78;
        if (speckleRand < keepProb) {
          result = evalMonochromeAscii(atlas, cellId, cellUv, cellCenter, cellAsciiLum, 1.0, time);
        }
      }
    }

    return result;
  }
`;
