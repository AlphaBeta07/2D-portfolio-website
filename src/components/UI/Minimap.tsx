'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { CHAPTERS, SELFIE_BOOTH_POS } from '@/data/portfolioData';
import {
  ALL_ROAD_PATHS,
  WORLD_AREAS,
  WORLD_CENTER_X,
  WORLD_CENTER_Z,
  WORLD_PLAY_RADIUS,
} from '@/lib/worldTerrain';
import { livePlayer, usePortfolioStore } from '@/store/usePortfolioStore';

// Persistent explored-area grid (fog of war softens unexplored regions until you visit!)
const exploredCells = new Set<string>();
const CELL_SIZE = 18;

// Expanded heading-up GTA radar displaying ALL 3 connected roads (main circuit, village branch, forest trail),
// landmark pins (S Booth, V Village, C DKTE), explored terrain, outer cliff ring, and interactive zoom!
export function Minimap({ compact = false }: { compact?: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [zoomIdx, setZoomIdx] = useState(compact ? 1 : 1);
  const zooms = compact ? [0.42, 0.62, 0.9] : [0.58, 0.88, 1.32];
  const scale = zooms[zoomIdx];
  const w = compact ? 120 : 236;
  const h = compact ? 90 : 172;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    const originX = w * 0.5;
    const originY = h * 0.62;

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

      // Record explored cell around player continuously
      const gx = Math.round(livePlayer.x / CELL_SIZE);
      const gz = Math.round(livePlayer.z / CELL_SIZE);
      for (let ox = -1; ox <= 1; ox++) {
        for (let oz = -1; oz <= 1; oz++) {
          exploredCells.add(`${gx + ox},${gz + oz}`);
        }
      }

      // Base unexplored valley tint (subtle fog of war)
      ctx.fillStyle = isFull ? '#2e5d1f' : '#353538';
      ctx.fillRect(0, 0, w, h);

      // Brighten explored regions permanently
      ctx.save();
      ctx.fillStyle = isFull ? '#4c8e2b' : '#525252';
      exploredCells.forEach((key) => {
        const [sx, sz] = key.split(',').map(Number);
        const [cx, cy] = toMap(sx * CELL_SIZE, sz * CELL_SIZE);
        const r = CELL_SIZE * 0.85 * scale;
        if (cx < -r || cx > w + r || cy < -r || cy > h + r) return;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();

      // Localized photo colour splashes on minimap
      if (!isFull && store.reveals.length > 0) {
        ctx.save();
        ctx.beginPath();
        store.reveals.forEach((rv) => {
          const [rx, ry] = toMap(rv.x, rv.z);
          ctx.moveTo(rx + rv.radius * scale, ry);
          ctx.arc(rx, ry, rv.radius * scale, 0, Math.PI * 2);
        });
        ctx.clip();
        ctx.fillStyle = '#58a62f';
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      }

      // Outer valley cliff boundary matching WORLD_PLAY_RADIUS = 162
      ctx.save();
      ctx.strokeStyle = '#0f1014';
      ctx.lineWidth = compact ? 18 : 28;
      const [vcx, vcy] = toMap(WORLD_CENTER_X, WORLD_CENTER_Z);
      ctx.beginPath();
      ctx.arc(vcx, vcy, (WORLD_PLAY_RADIUS + 14) * scale, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Draw ALL 3 interconnected roads (main circuit, village branch, forest ridge path)
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ALL_ROAD_PATHS.forEach((path, pIdx) => {
        ctx.strokeStyle = isFull ? '#c9a66b' : '#969696';
        ctx.lineWidth = Math.max(3, (pIdx === 0 ? 10 : 7) * (scale / 0.9));
        ctx.beginPath();
        path.forEach((pt, idx) => {
          const [mx, my] = toMap(pt.x, pt.z);
          if (idx === 0) ctx.moveTo(mx, my);
          else ctx.lineTo(mx, my);
        });
        ctx.stroke();

        ctx.strokeStyle = isFull ? '#e2c58f' : '#b8b8b8';
        ctx.lineWidth = Math.max(1.2, (pIdx === 0 ? 3.5 : 2.2) * (scale / 0.9));
        ctx.stroke();
      });

      // Faint landmark area labels on desktop zoomed view
      if (!compact) {
        ctx.font = '600 8px "Chakra Petch", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        WORLD_AREAS.forEach((a) => {
          const [ax, ay] = toMap(a.x, a.z);
          if (ax < 18 || ax > w - 18 || ay < 12 || ay > h - 12) return;
          if (a.name === 'village') {
            ctx.fillStyle = '#fde68a';
            ctx.strokeStyle = '#111111';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.arc(ax, ay, 6.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#111111';
            ctx.font = '700 8px "Chakra Petch", sans-serif';
            ctx.fillText('V', ax, ay + 0.5);
          }
        });
      }

      // Dashed white objective line to active chapter
      const activeCh = CHAPTERS.find((c) => c.id === store.activeChapterId) ?? CHAPTERS[0];
      const [tx, ty] = toMap(activeCh.position[0], activeCh.position[1]);
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(originX, originY);
      ctx.lineTo(tx, ty);
      ctx.stroke();
      ctx.restore();

      // Selfie Booth badge "S"
      const [bx, by] = toMap(SELFIE_BOOTH_POS[0], SELFIE_BOOTH_POS[1]);
      if (bx > 4 && bx < w - 4 && by > 4 && by < h - 4) {
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#111111';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(bx, by, compact ? 5 : 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#111111';
        ctx.font = `700 ${compact ? 6.5 : 8}px "Chakra Petch", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('S', bx, by + 0.5);
      }

      // Chapter badges 1..6 (active pin clamps smoothly to radar rim!)
      CHAPTERS.forEach((ch) => {
        const [cx, cy] = toMap(ch.position[0], ch.position[1]);
        const done = store.unlockedChapters.includes(ch.id);
        const isActive = ch.id === store.activeChapterId && !done;
        let px = cx;
        let py = cy;
        if (isActive && (px < 12 || px > w - 12 || py < 12 || py > h - 12)) {
          px = Math.max(12, Math.min(w - 12, px));
          py = Math.max(12, Math.min(h - 12, py));
        }
        if (px < -10 || px > w + 10 || py < -10 || py > h + 10) return;

        ctx.fillStyle = done ? '#22c55e' : isActive ? '#dc2626' : '#18181b';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(px, py, compact ? 6 : 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.font = `700 ${compact ? 7 : 9.5}px "Chakra Petch", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(ch.id), px, py + 0.5);
      });

      // Fixed UP-pointing player chevron
      ctx.save();
      ctx.translate(originX, originY);
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#111111';
      ctx.lineWidth = 1.6;
      const sz = compact ? 6 : 8.5;
      ctx.beginPath();
      ctx.moveTo(0, -sz);
      ctx.lineTo(sz * 0.72, sz * 0.78);
      ctx.lineTo(0, sz * 0.36);
      ctx.lineTo(-sz * 0.72, sz * 0.78);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Orbiting North "N" compass indicator
      const northAngle = -Math.PI / 2 + livePlayer.camYaw;
      const nx = Math.max(10, Math.min(w - 10, w * 0.5 + Math.cos(northAngle) * (w * 0.44)));
      const ny = Math.max(11, Math.min(h - 9, h * 0.5 + Math.sin(northAngle) * (h * 0.43)));
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 2.6;
      ctx.font = `700 ${compact ? 8.5 : 10.5}px "Chakra Petch", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.strokeText('N', nx, ny);
      ctx.fillText('N', nx, ny);

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [w, h, compact, scale]);

  return (
    <div
      className="relative overflow-hidden rounded-lg border-2 border-white/80 bg-black/90 shadow-[0_6px_24px_rgba(0,0,0,0.65)]"
      style={{ width: w, height: h }}
      aria-label="World minimap"
    >
      <canvas ref={canvasRef} width={w} height={h} className="block w-full h-full" />

      {/* Subtle zoom controls */}
      {!compact && (
        <div className="absolute bottom-1.5 right-1.5 flex flex-row gap-1">
          <button
            onClick={() => setZoomIdx((z) => Math.min(zooms.length - 1, z + 1))}
            aria-label="Zoom in map"
            className="w-5 h-5 rounded bg-black/75 border border-white/40 text-white flex items-center justify-center hover:bg-white hover:text-black transition-colors cursor-pointer"
          >
            <Plus className="w-3 h-3" />
          </button>
          <button
            onClick={() => setZoomIdx((z) => Math.max(0, z - 1))}
            aria-label="Zoom out map"
            className="w-5 h-5 rounded bg-black/75 border border-white/40 text-white flex items-center justify-center hover:bg-white hover:text-black transition-colors cursor-pointer"
          >
            <Minus className="w-3 h-3" />
          </button>
        </div>
      )}
    </div>
  );
}
