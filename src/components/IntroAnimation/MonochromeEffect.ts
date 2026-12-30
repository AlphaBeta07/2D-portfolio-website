// Monochrome ASCII renderer GLSL module matching pranaybisht.com frame-by-frame capture.
// Uses a 16x2 glyph atlas (Row 0: ' .,:;i1tfLCG0', Row 1: '+%]/&<>#\\|={*01-').

export const MONOCHROME_ASCII_GLSL = /* glsl */ `
  // Samples a single crisp glyph cell from our 16x2 atlas.
  // Because WebGL flipY=true, canvas Row 0 is UV v in [0.5, 1.0] and Row 1 is UV v in [0.0, 0.5].
  float sampleGlyph(sampler2D atlas, int col, int row, vec2 cellUv) {
    // Inset slightly inside each 64x64 cell to avoid bleed from neighboring glyphs
    vec2 localUv = clamp(cellUv, 0.04, 0.96);
    float u = (float(col) + localUv.x) / 16.0;
    float v = (row == 0)
      ? 0.5 + localUv.y * 0.5
      : localUv.y * 0.5;
    return texture2D(atlas, vec2(u, v)).r;
  }

  // Converts linear-ish RT color to crisp sunlit ASCII monochrome shading + sky dimming.
  float sceneAsciiLuma(vec3 srgb, float depth) {
    float bw = dot(srgb, vec3(0.299, 0.587, 0.114));
    // Push sunlit meadow/dirt bright so G/C/L glyphs pop cleanly while dark samurai silhouette stays crisp
    bw = pow(clamp(bw * 1.08, 0.0, 1.0), 0.88);
    bw = smoothstep(0.03, 0.92, bw);
    // Keep upper sky pure noir #000000 with faint mountain silhouette ridges
    if (depth > 0.9993) {
      bw *= 0.06;
    } else if (depth > 0.9965) {
      bw *= 0.42;
    }
    return bw;
  }

  // Renders either:
  // - Pure #000000 sky above the rising load wave
  // - Sparse flickering white scatter glyphs in the leading wave edge
  // - Live monochrome ASCII rendering of the real 3D world below the wave
  vec3 evalMonochromeAscii(
    sampler2D atlas,
    vec2 cellId,
    vec2 cellUv,
    vec2 cellCenter,
    float asciiLum,
    float loadWave,
    float time
  ) {
    float fromBottom = cellCenter.y;
    float waveBand = 0.21;

    // Sky above the active rising wave stays pure black
    if (loadWave < 0.999 && fromBottom > loadWave + waveBand) {
      return vec3(0.0);
    }

    // Sparse leading-edge matrix/code symbols assembling upward
    if (loadWave < 0.999 && fromBottom > loadWave) {
      float distAbove = clamp((fromBottom - loadWave) / waveBand, 0.0, 1.0);
      float tick = floor(time * 11.0);
      float spark = hash21(cellId + vec2(tick * 1.37, -tick * 0.73));
      float density = mix(0.22, 0.015, distAbove * distAbove);
      if (spark > density) {
        return vec3(0.0);
      }
      int sCol = int(clamp(floor(hash21(cellId * 1.13 + tick * 0.51) * 16.0), 0.0, 15.0));
      float glyph = sampleGlyph(atlas, sCol, 1, cellUv);
      float bright = mix(0.95, 0.52, distAbove);
      return vec3(glyph * bright);
    }

    // Dense live monochrome ASCII render of the 3D world
    float microShimmer = (hash21(cellId + floor(time * 7.0) * 0.13) - 0.5) * 0.025;
    float lum = clamp(asciiLum + microShimmer, 0.0, 1.0);

    // Subtle dark-silhouette rim hint on black hair/armor edges while keeping interior deep noir
    int gCol = int(clamp(floor(lum * 11.99), 0.0, 11.0));
    float glyph = sampleGlyph(atlas, gCol, 0, cellUv);

    // Brighten high-density glyphs slightly for unmistakable crispness on pure #000000
    float intensity = mix(0.36, 0.96, pow(lum, 0.65));
    return vec3(glyph * intensity);
  }
`;
