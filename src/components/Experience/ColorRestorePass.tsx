'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { livePlayer, usePortfolioStore } from '@/store/usePortfolioStore';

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
  uniform mat4 uInvProjection;
  uniform mat4 uInvView;
  uniform vec2 uResolution;
  uniform float uGlobalColor;
  uniform float uMosaic;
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

  // Exact linear -> sRGB transfer curve so WebGLRenderTarget matches direct sunlit Canvas output!
  vec3 linearToSRGB(vec3 c) {
    c = max(c, vec3(0.0));
    vec3 lo = c * 12.92;
    vec3 hi = 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055;
    return mix(lo, hi, step(vec3(0.0031308), c));
  }

  void main() {
    vec2 sampleUv = vUv;

    // Square pixel/mosaic dissolve transition radiating from player screen center
    float revealEdge = 1.0;
    if (uMosaic < 0.999) {
      float aspect = uResolution.x / max(uResolution.y, 1.0);
      vec2 grid = vec2(52.0 * aspect, 52.0);
      vec2 cell = floor(vUv * grid) / grid;
      vec2 centered = (cell - vec2(0.5, 0.44)) * vec2(aspect, 1.0);
      float dist = length(centered);
      float jitter = hash21(floor(vUv * grid)) * 0.22;
      float threshold = uMosaic * 1.48;
      if (dist + jitter > threshold) {
        float blockFade = smoothstep(threshold + 0.34, threshold, dist + jitter);
        sampleUv = cell + 0.5 / grid;
        revealEdge = blockFade * 0.9;
      }
    }

    vec4 col = texture2D(tDiffuse, sampleUv);
    float depth = texture2D(tDepth, sampleUv).r;

    // Convert linear RT scene color into crisp sRGB with slight sunlit exposure lift
    vec3 srgb = linearToSRGB(col.rgb * 1.12);

    // Subtle saturation boost for vibrant low-poly diorama color mode
    float colorLuma = dot(srgb, vec3(0.299, 0.587, 0.114));
    vec3 colorRGB = mix(vec3(colorLuma), srgb, 1.14);

    // Bright sunlit Kurosawa monochrome look (silver-grey meadow, luminous dirt path, crisp dark ink outlines!)
    float bw = dot(srgb, vec3(0.299, 0.587, 0.114));
    bw = pow(clamp(bw, 0.0, 1.0), 0.92);
    bw = smoothstep(0.02, 0.98, bw);
    // Keep sky deep indigo-noir while keeping mountain ridges bright & legible
    if (depth > 0.9993) {
      bw *= 0.28;
    }
    vec3 bwRGB = vec3(bw * 0.98, bw * 0.985, bw);

    // Localized world-space radial color restoration
    float mask = uGlobalColor;
    if (mask < 0.999 && depth < 0.9995) {
      vec3 wp = getWorldPos(sampleUv, depth);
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

    // When mosaic reveal is still active, show grayscale pixel blocks emerging from pure black
    if (uMosaic < 0.999 && revealEdge < 0.999) {
      finalRGB = mix(vec3(0.0), bwRGB, revealEdge);
    }

    // Subtle film vignette (kept very light so corners remain bright & readable!)
    vec2 vigUv = vUv - 0.5;
    float vig = 1.0 - dot(vigUv, vigUv) * 0.26;
    finalRGB *= clamp(vig, 0.80, 1.0);

    // Delicate analog film grain
    float grain = (hash21(vUv * uResolution + fract(uTime * 13.7)) - 0.5) * 0.018;
    finalRGB += grain;

    gl_FragColor = vec4(clamp(finalRGB, 0.0, 1.0), 1.0);
  }
`;

export function ColorRestorePass() {
  const { gl, scene, camera, size } = useThree();
  const globalColorRef = useRef(0);
  const mosaicRef = useRef(0);
  const invProjRef = useRef(new THREE.Matrix4());
  const invViewRef = useRef(new THREE.Matrix4());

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
          uInvProjection: { value: new THREE.Matrix4() },
          uInvView: { value: new THREE.Matrix4() },
          uResolution: { value: new THREE.Vector2(1024, 576) },
          uGlobalColor: { value: 0 },
          uMosaic: { value: 0 },
          uTime: { value: 0 },
          uRevealCount: { value: 0 },
          uReveals: { value: revealArray },
        },
        vertexShader: VERTEX_SHADER,
        fragmentShader: FRAGMENT_SHADER,
        depthTest: false,
        depthWrite: false,
      }),
    [renderTarget, revealArray]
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
      renderTarget.depthTexture?.dispose();
      renderTarget.dispose();
    };
  }, [postScene, postMaterial, renderTarget]);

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

    // Freeze GPU rendering behind full-screen modals so UI stays ultra-responsive (0% GPU stall!)
    if (!livePlayer.captureRequest && (store.scrapbookOpen || store.selfieBoothOpen)) {
      return;
    }

    const targetGlobal = store.colorMode === 'full' ? 1.0 : 0.0;
    globalColorRef.current = THREE.MathUtils.lerp(globalColorRef.current, targetGlobal, 1 - Math.exp(-delta * 4.5));

    if (store.phase === 'loading') {
      mosaicRef.current = 0;
    } else if (store.phase === 'revealing') {
      mosaicRef.current = Math.min(1, mosaicRef.current + delta * 0.85);
      if (mosaicRef.current >= 1) {
        store.setPhase('world');
      }
    } else {
      mosaicRef.current = 1;
    }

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
    postMaterial.uniforms.uMosaic.value = mosaicRef.current;
    postMaterial.uniforms.uTime.value = performance.now() * 0.001;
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
