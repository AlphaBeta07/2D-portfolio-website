// Horizontal CRT scanline cadence & subtle digital micro-noise GLSL module.
// Fades cleanly to 0 once the intro reveal completes so the final 3D world is razor-sharp.

export const SCANLINE_GLSL = /* glsl */ `
  float computeScanline(vec2 uv, vec2 resolution, float strength) {
    if (strength <= 0.001) return 1.0;
    float line = 0.5 + 0.5 * sin(uv.y * resolution.y * 1.35);
    return 1.0 - strength * (0.14 * line);
  }

  float computeDigitalNoise(vec2 uv, vec2 resolution, float time, float strength) {
    if (strength <= 0.001) return 0.0;
    float stepT = floor(time * 22.0);
    float n = hash21(floor(uv * resolution * 0.5) + stepT * vec2(17.13, 31.47));
    return (n - 0.5) * strength * 0.065;
  }
`;
