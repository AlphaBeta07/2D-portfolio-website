'use client';

import * as THREE from 'three';

let cachedGradientMap: THREE.DataTexture | null = null;
let cachedOutlineMat: THREE.MeshBasicMaterial | null = null;

export function getToonGradientMap(): THREE.DataTexture {
  if (cachedGradientMap) return cachedGradientMap;
  const data = new Uint8Array([
    90, 90, 90, 255,
    158, 158, 158, 255,
    218, 218, 218, 255,
    255, 255, 255, 255,
  ]);
  const tex = new THREE.DataTexture(data, 4, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  cachedGradientMap = tex;
  return tex;
}

export function getOutlineMaterial(): THREE.MeshBasicMaterial {
  if (cachedOutlineMat) return cachedOutlineMat;
  cachedOutlineMat = new THREE.MeshBasicMaterial({
    color: '#111111',
    side: THREE.BackSide,
  });
  return cachedOutlineMat;
}

export function makeSignTexture(
  lines: string[],
  opts: {
    bg?: string;
    fg?: string;
    border?: string;
    subColor?: string;
    width?: number;
    height?: number;
    fontSize?: number;
    subFontSize?: number;
    accentTop?: string;
  } = {}
): THREE.CanvasTexture {
  const w = opts.width ?? 512;
  const h = opts.height ?? 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = opts.bg ?? '#111111';
  ctx.fillRect(0, 0, w, h);

  if (opts.accentTop) {
    ctx.fillStyle = opts.accentTop;
    ctx.fillRect(0, 0, w, h * 0.16);
  }

  ctx.strokeStyle = opts.border ?? '#ffffff';
  ctx.lineWidth = Math.max(6, w * 0.018);
  ctx.strokeRect(10, 10, w - 20, h - 20);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const count = lines.length;
  lines.forEach((line, idx) => {
    const isFirst = idx === 0;
    const size = isFirst ? (opts.fontSize ?? Math.round(h * 0.25)) : (opts.subFontSize ?? Math.round(h * 0.14));
    ctx.font = `700 ${size}px "Chakra Petch", sans-serif`;
    ctx.fillStyle = isFirst ? (opts.fg ?? '#ffffff') : (opts.subColor ?? opts.fg ?? '#e5e5e5');
    const y = count === 1 ? h / 2 : h * ((idx + 0.85) / (count + 0.7));
    ctx.fillText(line, w / 2, y);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function makeMarqueeTexture(text: string, bg = '#c81e1e', fg = '#ffffff'): THREE.CanvasTexture {
  const w = 512;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Bulb dots border
  for (let x = 16; x < w; x += 28) {
    ctx.fillStyle = '#fff6b0';
    ctx.beginPath();
    ctx.arc(x, 12, 5, 0, Math.PI * 2);
    ctx.arc(x, h - 12, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let y = 32; y < h - 20; y += 28) {
    ctx.fillStyle = '#fff6b0';
    ctx.beginPath();
    ctx.arc(14, y, 5, 0, Math.PI * 2);
    ctx.arc(w - 14, y, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 46px "Chakra Petch", sans-serif';
  ctx.fillText(text, w / 2, h / 2 + 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function makeMilestoneTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 320;
  const ctx = canvas.getContext('2d')!;

  // Classic Indian highway milestone (yellow top, white body)
  ctx.fillStyle = '#f8f8f5';
  ctx.fillRect(0, 0, 256, 320);

  ctx.fillStyle = '#f5b800';
  ctx.fillRect(0, 0, 256, 128);

  ctx.strokeStyle = '#111111';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 246, 310);

  ctx.fillStyle = '#111111';
  ctx.textAlign = 'center';
  ctx.font = '700 54px "Chakra Petch", sans-serif';
  ctx.fillText('0 km', 128, 82);

  ctx.font = '700 28px "Chakra Petch", sans-serif';
  ctx.fillText('ICHALKARANJI', 128, 198);
  ctx.font = '600 21px "Chakra Petch", sans-serif';
  ctx.fillStyle = '#333333';
  ctx.fillText('MAHARASHTRA', 128, 240);
  ctx.fillText('INDIA', 128, 272);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function makePhoneScreenTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#09344f');
  grad.addColorStop(1, '#041b2c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle scanlines
  ctx.fillStyle = 'rgba(0,255,255,0.06)';
  for (let y = 0; y < 512; y += 8) {
    ctx.fillRect(0, y, 512, 2);
  }

  ctx.strokeStyle = '#67e8f9';
  ctx.lineWidth = 10;
  ctx.strokeRect(18, 18, 476, 476);

  ctx.fillStyle = '#e0f2fe';
  ctx.shadowColor = '#22d3ee';
  ctx.shadowBlur = 18;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 72px "Chakra Petch", sans-serif';
  ctx.fillText('CONNECT', 256, 175);
  ctx.fillText('ME NOW!', 256, 285);
  ctx.shadowBlur = 0;
  ctx.font = '500 26px "Chakra Petch", sans-serif';
  ctx.fillStyle = '#7dd3fc';
  ctx.fillText('anishlandage007@gmail.com', 256, 395);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function makeBrickTexture(base = '#9e332c'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = 'rgba(0,0,0,0.22)';
  ctx.lineWidth = 3;
  for (let row = 0; row < 12; row++) {
    const y = row * 22;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
    const off = (row % 2) * 24;
    for (let x = off; x < 256; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + 22);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

export function makeSkillCubeTexture(label: string, color: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = '#111111';
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, 242, 242);

  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 4;
  ctx.strokeRect(22, 22, 212, 212);

  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 ${label.length > 6 ? 40 : 50}px "Chakra Petch", sans-serif`;
  ctx.fillText(label, 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function makeBlueprintProjectTexture(title: string, subtitle: string, accent = '#22d3ee'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#0c192c';
  ctx.fillRect(0, 0, 512, 320);

  // Subtle blueprint grid
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 1;
  for (let x = 0; x < 512; x += 28) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 320);
    ctx.stroke();
  }
  for (let y = 0; y < 320; y += 28) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  ctx.strokeStyle = accent;
  ctx.lineWidth = 8;
  ctx.strokeRect(14, 14, 484, 292);

  ctx.fillStyle = accent;
  ctx.font = '600 18px "Chakra Petch", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('LIVE ARCHITECTURE BLUEPRINT', 256, 86);

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 48px "Chakra Petch", sans-serif';
  ctx.fillText(title, 256, 165);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '500 22px "Chakra Petch", sans-serif';
  ctx.fillText(subtitle, 256, 224);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function makeKioskCardTexture(tag: string, title: string, accent: string, bars: number[]): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 420;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#0d1016';
  ctx.fillRect(0, 0, 256, 420);

  ctx.strokeStyle = accent;
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 240, 404);

  ctx.fillStyle = accent;
  ctx.fillRect(22, 24, 212, 42);
  ctx.fillStyle = '#0d1016';
  ctx.font = '700 20px "Chakra Petch", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(tag, 128, 52);

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 26px "Chakra Petch", sans-serif';
  ctx.fillText(title, 128, 120);

  // Stylized chart bars echoing pranaybisht.com Ch 05 phone kiosks
  bars.forEach((h, i) => {
    ctx.fillStyle = i % 2 === 0 ? accent : '#e2e8f0';
    ctx.fillRect(36 + i * 38, 340 - h, 26, h);
  });

  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.fillRect(36, 355, 184, 8);
  ctx.fillRect(36, 375, 130, 8);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Create grass + dirt path procedural vertex color & micro-grain albedo texture
export function makeGroundDetailTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#ececec';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle painted organic speckles (multiplied over vertex colors for rich painterly feel!)
  for (let i = 0; i < 4200; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 1 + Math.random() * 3.2;
    const shade = Math.random() > 0.5 ? 255 : 210;
    ctx.fillStyle = `rgba(${shade},${shade},${shade},0.16)`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(22, 22);
  return tex;
}
