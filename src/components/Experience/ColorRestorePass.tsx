'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { livePlayer, usePortfolioStore } from '@/store/usePortfolioStore';
import { createGlyphAtlas } from '@/components/IntroAnimation/glyphAtlas';
import { SCANLINE_GLSL } from '@/components/IntroAnimation/ScanlineEffect';
import { MONOCHROME_ASCII_GLSL } from '@/components/IntroAnimation/MonochromeEffect';
import { COLOUR_RESTORATION_GLSL } from '@/components/IntroAnimation/ColourRestoration';
import { introState } from '@/components/IntroAnimation/TransitionManager';

const MAX_REVEALS = 32;

const VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  uniform sampler2D tDiffuse;
  uniform sampler2D tDepth;
  uniform sampler2D tGlyphAtlas;
  uniform mat4 uInvProjection;
  uniform mat4 uInvView;
  uniform vec2 uResolution;
  uniform float uGlobalColor;
  uniform float uIntroActive;
  uniform float uLoadWave;
  uniform float uReveal;
  uniform vec2 uOrigin;
  uniform float uTime;
  uniform int uRevealCount;
  uniform vec4 uReveals[${MAX_REVEALS}];

  varying vec2 vUv;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  vec3 getWorldPos(vec2 uv, float depth) {
    vec4 ndc = vec4(uv * 2.0 - 1.0, depth * 2.0 - 1.0, 1.0);
    vec4 viewPos = uInvProjection * ndc;
    viewPos /= max(viewPos.w, 0.0001);
    vec4 worldPos = uInvView * viewPos;
    return worldPos.xyz;
  }

  // Exact linear -> sRGB transfer curve so WebGLRenderTarget matches direct sunlit Canvas output
  vec3 linearToSRGB(vec3 c) {
    c = max(c, vec3(0.0));
    vec3 lo = c * 12.92;
    vec3 hi = 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055;
    return mix(lo, hi, step(vec3(0.0031308), c));
  }

  vec3 toVibrantSRGB(vec3 linearRgb) {
    vec3 srgb = linearToSRGB(linearRgb * 1.12);
    float luma = dot(srgb, vec3(0.299, 0.587, 0.114));
    return clamp(mix(vec3(luma), srgb, 1.14), 0.0, 1.0);
  }

  ${SCANLINE_GLSL}
  ${MONOCHROME_ASCII_GLSL}
  ${COLOUR_RESTORATION_GLSL}

  void main() {
    float aspect = uResolution.x / max(uResolution.y, 1.0);

    // 1. Cinematic Intro Mode — Live GPU Monochrome ASCII -> Coloured Pixel Blocks -> Dissolving Speckles
    if (uIntroActive > 0.5) {
      vec3 sceneCol = texture2D(tDiffuse, vUv).rgb;
      vec3 sceneSRGB = toVibrantSRGB(sceneCol);

      // Lock ~64 rows on desktop/mobile so glyph density matches pranaybisht.com (~215x64 on 1914x874)
      float cellH = max(12.0, uResolution.y / 64.0);
      float cellW = cellH * 0.65;
      vec2 grid = uResolution / vec2(cellW, cellH);
      vec2 cellId = floor(vUv * grid);
      vec2 cellUv = fract(vUv * grid);
      vec2 cellCenter = (cellId + 0.5) / grid;

      vec3 cellLin = texture2D(tDiffuse, cellCenter).rgb;
      float cellDepth = texture2D(tDepth, cellCenter).r;
      vec3 cellColorSRGB = toVibrantSRGB(cellLin);
      float cellAsciiLum = sceneAsciiLuma(linearToSRGB(cellLin * 1.12), cellDepth);

      vec3 introRGB = evalIntroComposite(
        tGlyphAtlas,
        sceneSRGB,
        cellColorSRGB,
        cellAsciiLum,
        cellId,
        cellUv,
        cellCenter,
        uOrigin,
        aspect,
        uLoadWave,
        uReveal,
        uTime
      );

      // Subtle CRT horizontal scanline & micro-noise cadence fading smoothly to 0 as reveal finishes
      float fxStrength = 1.0 - smoothstep(0.58, 0.98, uReveal);
      introRGB *= computeScanline(vUv, uResolution, fxStrength);
      introRGB += computeDigitalNoise(vUv, uResolution, uTime, fxStrength);

      gl_FragColor = vec4(clamp(introRGB, 0.0, 1.0), 1.0);
      return;
    }

    // 2. Normal Gameplay Mode — Full Vibrant Colour OR Kurosawa B&W + Photo Radial Colour Reveals
    vec4 col = texture2D(tDiffuse, vUv);
    float depth = texture2D(tDepth, vUv).r;
    vec3 srgb = linearToSRGB(col.rgb * 1.12);
    float colorLuma = dot(srgb, vec3(0.299, 0.587, 0.114));
    vec3 colorRGB = mix(vec3(colorLuma), srgb, 1.14);

    float bw = dot(srgb, vec3(0.299, 0.587, 0.114));
    bw = pow(clamp(bw, 0.0, 1.0), 0.92);
    bw = smoothstep(0.02, 0.98, bw);
    if (depth > 0.9993) {
      bw *= 0.28;
    }
    vec3 bwRGB = vec3(bw * 0.98, bw * 0.985, bw);

    float mask = uGlobalColor;
    if (mask < 0.999 && depth < 0.9995) {
      vec3 wp = getWorldPos(vUv, depth);
      float n = noise(wp.xz * 0.26) * 4.2 + noise(wp.xz * 0.7) * 1.6 - 2.9;
      for (int i = 0; i < ${MAX_REVEALS}; i++) {
        if (i >= uRevealCount) break;
        vec4 rv = uReveals[i];
        float d = length(wp.xz - rv.xz) + n;
        float rMask = smoothstep(rv.w * 1.08, rv.w * 0.62, d);
        mask = max(mask, rMask);
      }
    }

    vec3 finalRGB = mix(bwRGB, colorRGB, clamp(mask, 0.0, 1.0));

    // Light subtle film vignette
    vec2 vigUv = vUv - 0.5;
    float vig = 1.0 - dot(vigUv, vigUv) * 0.22;
    finalRGB *= clamp(vig, 0.84, 1.0);

    // Delicate analog film grain
    float grain = (hash21(vUv * uResolution + fract(uTime * 13.7)) - 0.5) * 0.014;
    finalRGB += grain;

    gl_FragColor = vec4(clamp(finalRGB, 0.0, 1.0), 1.0);
  }
`;

export function ColorRestorePass() {
  const { gl, scene, camera, size } = useThree();
  const globalColorRef = useRef(1);
  const invProjRef = useRef(new THREE.Matrix4());
  const invViewRef = useRef(new THREE.Matrix4());

  const glyphAtlas = useMemo(() => createGlyphAtlas(), []);

  const renderTarget = useMemo(() => {
    const rt = new THREE.WebGLRenderTarget(1024, 576, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      type: THREE.UnsignedByteType,
    });
    const depthTex = new THREE.DepthTexture(1024, 576);
    depthTex.type = THREE.UnsignedIntType;
    depthTex.format = THREE.DepthFormat;
    rt.depthTexture = depthTex;
    return rt;
  }, []);

  const postScene = useMemo(() => new THREE.Scene(), []);
  const postCamera = useMemo(() => new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), []);

  const revealArray = useMemo(
    () => Array.from({ length: MAX_REVEALS }, () => new THREE.Vector4(0, 0, 0, 0)),
    []
  );

  const postMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          tDiffuse: { value: renderTarget.texture },
          tDepth: { value: renderTarget.depthTexture },
          tGlyphAtlas: { value: glyphAtlas },
          uInvProjection: { value: new THREE.Matrix4() },
          uInvView: { value: new THREE.Matrix4() },
          uResolution: { value: new THREE.Vector2(1024, 576) },
          uGlobalColor: { value: 1 },
          uIntroActive: { value: 1 },
          uLoadWave: { value: 0.04 },
          uReveal: { value: 0 },
          uOrigin: { value: new THREE.Vector2(0.5, 0.38) },
          uTime: { value: 0 },
          uRevealCount: { value: 0 },
          uReveals: { value: revealArray },
        },
        vertexShader: VERTEX_SHADER,
        fragmentShader: FRAGMENT_SHADER,
        depthTest: false,
        depthWrite: false,
      }),
    [renderTarget, glyphAtlas, revealArray]
  );

  useEffect(() => {
    const quadGeo = new THREE.PlaneGeometry(2, 2);
    const quad = new THREE.Mesh(quadGeo, postMaterial);
    quad.frustumCulled = false;
    postScene.add(quad);
    return () => {
      postScene.remove(quad);
      quadGeo.dispose();
      postMaterial.dispose();
      glyphAtlas.dispose();
      renderTarget.depthTexture?.dispose();
      renderTarget.dispose();
    };
  }, [postScene, postMaterial, glyphAtlas, renderTarget]);

  useEffect(() => {
    const dpr = Math.min(gl.getPixelRatio(), 1.75);
    const w = Math.max(1, Math.floor(size.width * dpr));
    const h = Math.max(1, Math.floor(size.height * dpr));
    renderTarget.setSize(w, h);
    postMaterial.uniforms.uResolution.value.set(w, h);
  }, [gl, size.width, size.height, renderTarget, postMaterial]);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const store = usePortfolioStore.getState();

    // Freeze GPU rendering behind full-screen modals so UI stays ultra-responsive
    if (!livePlayer.captureRequest && (store.scrapbookOpen || store.selfieBoothOpen)) {
      return;
    }

    const targetGlobal = store.colorMode === 'full' ? 1.0 : 0.0;
    globalColorRef.current = THREE.MathUtils.lerp(globalColorRef.current, targetGlobal, 1 - Math.exp(-delta * 4.5));

    const count = Math.min(MAX_REVEALS, store.reveals.length);
    for (let i = 0; i < count; i++) {
      const r = store.reveals[i];
      revealArray[i].set(r.x, r.y, r.z, r.radius);
    }

    camera.updateMatrixWorld();
    invProjRef.current.copy(camera.projectionMatrixInverse);
    invViewRef.current.copy(camera.matrixWorld);

    postMaterial.uniforms.uInvProjection.value.copy(invProjRef.current);
    postMaterial.uniforms.uInvView.value.copy(invViewRef.current);
    postMaterial.uniforms.uGlobalColor.value = globalColorRef.current;
    postMaterial.uniforms.uIntroActive.value = introState.introActive ? 1.0 : 0.0;
    postMaterial.uniforms.uLoadWave.value = introState.loadWave;
    postMaterial.uniforms.uReveal.value = introState.reveal;
    postMaterial.uniforms.uOrigin.value.set(introState.originX, introState.originY);
    postMaterial.uniforms.uTime.value = (performance.now() * 0.001) % 3600;
    postMaterial.uniforms.uRevealCount.value = count;
    livePlayer.sceneReadyFlags.shaderCompiled = true;

    if (livePlayer.captureRequest) {
      const cb = livePlayer.captureRequest;
      livePlayer.captureRequest = null;

      gl.setRenderTarget(null);
      gl.render(scene, camera);

      const srcCanvas = gl.domElement;
      const out = document.createElement('canvas');
      out.width = 720;
      out.height = 480;
      const ctx = out.getContext('2d')!;
      const srcAspect = srcCanvas.width / Math.max(1, srcCanvas.height);
      const targetAspect = 1.5;
      let sx = 0, sy = 0, sw = srcCanvas.width, sh = srcCanvas.height;
      if (srcAspect > targetAspect) {
        sw = srcCanvas.height * targetAspect;
        sx = (srcCanvas.width - sw) * 0.5;
      } else {
        sh = srcCanvas.width / targetAspect;
        sy = (srcCanvas.height - sh) * 0.5;
      }
      ctx.drawImage(srcCanvas, sx, sy, sw, sh, 0, 0, out.width, out.height);
      cb(out.toDataURL('image/jpeg', 0.88));
    }

    gl.setRenderTarget(renderTarget);
    gl.clear();
    gl.render(scene, camera);

    gl.setRenderTarget(null);
    gl.render(postScene, postCamera);

    if (!livePlayer.sceneReadyFlags.firstFrameRendered) {
      livePlayer.sceneReadyFlags.firstFrameRendered = true;
    }
  }, 1);

  return null;
}
