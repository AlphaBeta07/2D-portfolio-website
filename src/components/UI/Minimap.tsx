'use client';

import React, { useEffect, useRef } from 'react';
import { CHAPTERS, SELFIE_BOOTH_POS } from '@/data/portfolioData';
import { ROAD_SAMPLES } from '@/lib/worldTerrain';
import { livePlayer, usePortfolioStore } from '@/store/usePortfolioStore';

// GTA-style HEADING-UP minimap matching pranaybisht.com steps/640/media_0.png:
// - Player sits centered-low, arrow ALWAYS points straight UP
// - Entire world, road, pins, and N compass marker rotate smoothly with camYaw!
export function Minimap({ compact = false }: { compact?: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const w = compact ? 116 : 228;
  const h = compact ? 86 : 166;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    const scale = compact ? 1.15 : 1.85;
    const originX = w * 0.5;
    const originY = h * 0.62;

    // World point -> rotated heading-up radar pixel coordinates
    const toMap = (wx: number, wz: number): [number, number] => {
      const dx = wx - livePlayer.x;
      const dz = wz - livePlayer.z;
      const cos = Math.cos(livePlayer.camYaw);
      const sin = Math.sin(livePlayer.camYaw);
      const rx = dx * cos - dz * sin;
      const rz = dx * sin + dz * cos;
      return [originX + rx * scale, originY + rz * scale];
    };

    const draw = () => {
      const store = usePortfolioStore.getState();
      const isFull = store.colorMode === 'full';

      // Base valley surface
      ctx.fillStyle = isFull ? '#4c8e2b' : '#4d4d4d';
      ctx.fillRect(0, 0, w, h);

      // Clip localized colour splashes onto live minimap
      if (!isFull && store.reveals.length > 0) {
        ctx.save();
        ctx.beginPath();
        store.reveals.forEach((rv) => {
          const [rx, ry] = toMap(rv.x, rv.z);
          ctx.moveTo(rx + rv.radius * scale, ry);
          ctx.arc(rx, ry, rv.radius * scale, 0, Math.PI * 2);
        });
        ctx.clip();
        ctx.fillStyle = '#56a32e';
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      }

      // Outer cliff void edge
      ctx.save();
      ctx.strokeStyle = '#111216';
      ctx.lineWidth = compact ? 22 : 34;
      const [vcx, vcy] = toMap(0, -20);
      ctx.beginPath();
      ctx.arc(vcx, vcy, 92 * scale, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Winding dirt road
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = isFull ? '#c9a66b' : '#969696';
      ctx.lineWidth = compact ? 6 : 11;
      ctx.beginPath();
      ROAD_SAMPLES.forEach((pt, idx) => {
        const [mx, my] = toMap(pt.x, pt.z);
        if (idx === 0) ctx.moveTo(mx, my);
        else ctx.lineTo(mx, my);
      });
      ctx.stroke();

      ctx.strokeStyle = isFull ? '#e2c58f' : '#b4b4b4';
      ctx.lineWidth = compact ? 2.5 : 4;
      ctx.stroke();

      // Dashed white objective line from player to active chapter
      const activeCh = CHAPTERS.find((c) => c.id === store.activeChapterId) ?? CHAPTERS[0];
      const [tx, ty] = toMap(activeCh.position[0], activeCh.position[1]);
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(originX, originY);
      ctx.lineTo(tx, ty);
      ctx.stroke();
      ctx.restore();

      // Selfie Booth badge "S"
      const [bx, by] = toMap(SELFIE_BOOTH_POS[0], SELFIE_BOOTH_POS[1]);
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#111111';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(bx, by, compact ? 5.5 : 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#111111';
      ctx.font = `700 ${compact ? 7 : 9}px "Chakra Petch", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('S', bx, by + 0.5);

      // Chapter badges 1..6
      CHAPTERS.forEach((ch) => {
        const [cx, cy] = toMap(ch.position[0], ch.position[1]);
        const done = store.unlockedChapters.includes(ch.id);
        const isActive = ch.id === store.activeChapterId && !done;
        // Clamp active pin to edge if far off radar so player always sees direction!
        let px = cx;
        let py = cy;
        if (isActive && (px < 12 || px > w - 12 || py < 12 || py > h - 12)) {
          px = Math.max(12, Math.min(w - 12, px));
          py = Math.max(12, Math.min(h - 12, py));
        }
        ctx.fillStyle = done ? '#22c55e' : isActive ? '#dc2626' : '#18181b';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(px, py, compact ? 6.5 : 8.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.font = `700 ${compact ? 7.5 : 10}px "Chakra Petch", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(ch.id), px, py + 0.5);
      });

      // Fixed UP-pointing white player chevron (GTA heading-up standard!)
      ctx.save();
      ctx.translate(originX, originY);
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#111111';
      ctx.lineWidth = 1.6;
      const sz = compact ? 6.5 : 9;
      ctx.beginPath();
      ctx.moveTo(0, -sz);
      ctx.lineTo(sz * 0.72, sz * 0.78);
      ctx.lineTo(0, sz * 0.36);
      ctx.lineTo(-sz * 0.72, sz * 0.78);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Orbiting North "N" compass indicator along perimeter
      const northAngle = -Math.PI / 2 + livePlayer.camYaw;
      const nx = Math.max(10, Math.min(w - 10, w * 0.5 + Math.cos(northAngle) * (w * 0.44)));
      const ny = Math.max(11, Math.min(h - 9, h * 0.5 + Math.sin(northAngle) * (h * 0.43)));
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 2.8;
      ctx.font = `700 ${compact ? 9 : 11}px "Chakra Petch", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.strokeText('N', nx, ny);
      ctx.fillText('N', nx, ny);

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [w, h, compact]);

  return (
    <div
      className="relative overflow-hidden rounded-lg border-2 border-white/80 bg-black/90 shadow-[0_6px_24px_rgba(0,0,0,0.65)]"
      style={{ width: w, height: h }}
      aria-label="World minimap"
    >
      <canvas ref={canvasRef} width={w} height={h} className="block w-full h-full" />
    </div>
  );
}
