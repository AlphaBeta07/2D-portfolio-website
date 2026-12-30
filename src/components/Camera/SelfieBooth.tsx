'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Camera, Download, RotateCcw, Sparkles, Upload, User, X } from 'lucide-react';
import { usePortfolioStore } from '@/store/usePortfolioStore';
import { audioEngine } from '@/lib/audioEngine';

const FRAMES = [
  { id: 'white', label: 'Classic', bg: '#ffffff', text: '#111111' },
  { id: 'cream', label: 'Vintage', bg: '#f5efe0', text: '#2b241c' },
  { id: 'midnight', label: 'Midnight', bg: '#16161d', text: '#f4f4f5' },
  { id: 'sunset', label: 'Sunset', bg: '#fde2cf', text: '#4a1d1f' },
];

const STICKERS = ['★', '📷', '⚡', 'AI', '♥'];

export function SelfieBooth() {
  const open = usePortfolioStore((s) => s.selfieBoothOpen);
  const setOpen = usePortfolioStore((s) => s.setSelfieBoothOpen);
  const saveGuestSelfie = usePortfolioStore((s) => s.saveGuestSelfie);

  const videoRef = useRef<HTMLVideoElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [camActive, setCamActive] = useState(false);
  const [camError, setCamError] = useState<string | null>(null);
  const [photoSrc, setPhotoSrc] = useState<string | null>(null);
  const [frame, setFrame] = useState(FRAMES[0]);
  const [caption, setCaption] = useState('Visited Anish’s 3D World!');
  const [activeSticker, setActiveSticker] = useState<string | null>('★');
  const [flash, setFlash] = useState(false);

  const today = new Date().toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCamActive(false);
  };

  useEffect(() => {
    if (!open) stopCamera();
    return () => stopCamera();
  }, [open]);

  if (!open) return null;

  const startCamera = async () => {
    setCamError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCamError('Camera API unavailable in this browser. Choose a photo or generate a world postcard instead.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 640 } },
        audio: false,
      });
      streamRef.current = stream;
      setCamActive(true);
      setPhotoSrc(null);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => undefined);
        }
      });
    } catch {
      setCamError('Camera permission denied or no webcam detected. Use "Choose a photo" or "Snap Postcard".');
    }
  };

  const captureFromVideo = () => {
    const v = videoRef.current;
    if (!v) return;
    audioEngine.playShutter();
    setFlash(true);
    setTimeout(() => setFlash(false), 420);

    const c = document.createElement('canvas');
    c.width = 640;
    c.height = 640;
    const ctx = c.getContext('2d')!;
    const size = Math.min(v.videoWidth || 640, v.videoHeight || 640);
    const sx = ((v.videoWidth || 640) - size) / 2;
    const sy = ((v.videoHeight || 640) - size) / 2;
    // Mirror front camera nicely
    ctx.translate(640, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(v, sx, sy, size, size, 0, 0, 640, 640);
    setPhotoSrc(c.toDataURL('image/jpeg', 0.9));
    stopCamera();
  };

  const generatePostcard = () => {
    audioEngine.playShutter();
    setFlash(true);
    setTimeout(() => setFlash(false), 420);
    // Fallback fun Polaroid using live WebGL canvas or portrait illustration!
    const glCanvas = document.querySelector('canvas');
    const c = document.createElement('canvas');
    c.width = 640;
    c.height = 640;
    const ctx = c.getContext('2d')!;
    if (glCanvas && glCanvas.width > 100) {
      const s = Math.min(glCanvas.width, glCanvas.height);
      ctx.drawImage(glCanvas, (glCanvas.width - s) / 2, (glCanvas.height - s) / 2, s, s, 0, 0, 640, 640);
    } else {
      ctx.fillStyle = '#211e2b';
      ctx.fillRect(0, 0, 640, 640);
    }
    setPhotoSrc(c.toDataURL('image/jpeg', 0.9));
    stopCamera();
  };

  const onFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoSrc(reader.result);
        stopCamera();
      }
    };
    reader.readAsDataURL(file);
  };

  const renderFinalPolaroidCanvas = async (): Promise<string | null> => {
    if (!photoSrc) return null;
    const img = new Image();
    img.src = photoSrc;
    await new Promise<void>((res, rej) => {
      img.onload = () => res();
      img.onerror = () => rej();
    });

    const out = document.createElement('canvas');
    out.width = 720;
    out.height = 880;
    const ctx = out.getContext('2d')!;

    ctx.fillStyle = frame.bg;
    ctx.fillRect(0, 0, 720, 880);
    ctx.strokeStyle = 'rgba(0,0,0,0.12)';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, 716, 876);

    // Square crop photo
    const s = Math.min(img.width, img.height);
    ctx.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 44, 44, 632, 632);

    if (activeSticker) {
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(640, 76, 40, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.fillStyle = '#111111';
      ctx.font = 'bold 34px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(activeSticker, 640, 78);
    }

    ctx.fillStyle = frame.text;
    ctx.textAlign = 'center';
    ctx.font = '700 44px "Caveat", cursive';
    ctx.fillText(caption || "Anish's Timeline", 360, 756);
    ctx.font = '600 18px "Chakra Petch", sans-serif';
    ctx.globalAlpha = 0.65;
    ctx.fillText(`${today} · anishlandage.fun`, 360, 816);

    return out.toDataURL('image/png');
  };

  const handleSaveDownload = async () => {
    const url = await renderFinalPolaroidCanvas();
    if (!url) return;
    const a = document.createElement('a');
    a.href = url;
    a.download = `anish-timeline-polaroid-${Date.now()}.png`;
    a.click();
    audioEngine.playPolaroidPrint();
  };

  const handlePinToScrapbook = async () => {
    if (!photoSrc) return;
    audioEngine.playPolaroidPrint();
    saveGuestSelfie(photoSrc, caption || "Visited Anish's World!", today);
    setOpen(false);
  };

  return (
    <div className="fixed inset-0 z-[85] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      {flash && <div className="fixed inset-0 z-[90] bg-white animate-shutter-flash pointer-events-none" />}

      <div className="relative w-full max-w-4xl bg-[#111111] p-1.5 border border-white/80 shadow-2xl">
        <div className="relative dot-grid-paper p-6 sm:p-10 text-[#1a1a1a] grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
          {/* Close X */}
          <button
            onClick={() => {
              stopCamera();
              setOpen(false);
            }}
            aria-label="Close selfie booth"
            className="absolute top-3.5 right-3.5 w-8 h-8 bg-[#1f1e1e] text-white flex items-center justify-center hover:bg-[#dc2626] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          {/* Left Tilted Polaroid Preview */}
          <div className="flex justify-center">
            <div
              className="relative p-4 pb-6 shadow-xl border border-neutral-300 w-72 sm:w-80 -rotate-2 transition-colors"
              style={{ backgroundColor: frame.bg, color: frame.text }}
            >
              <div className="relative w-full aspect-square bg-[#211e2b] overflow-hidden flex items-center justify-center">
                {camActive ? (
                  <video ref={videoRef} playsInline muted className="w-full h-full object-cover -scale-x-100" />
                ) : photoSrc ? (
                  <img src={photoSrc} alt="Polaroid capture" decoding="async" className="w-full h-full object-cover" />
                ) : (
                  <User className="w-24 h-24 text-[#7c7492]" strokeWidth={1.3} />
                )}

                {activeSticker && (
                  <span className="absolute top-2.5 right-2.5 w-10 h-10 rounded-full bg-[#facc15] border-2 border-white text-[#111] font-display font-bold text-sm flex items-center justify-center shadow-md">
                    {activeSticker}
                  </span>
                )}
              </div>

              <div className="mt-4 text-center">
                <div className="font-hand text-2xl font-bold leading-none truncate">
                  {caption || "Anish's Timeline"}
                </div>
                <div className="font-display text-[10px] tracking-widest opacity-60 mt-1 uppercase">
                  {today}
                </div>
              </div>
            </div>
          </div>

          {/* Right Controls Column */}
          <div className="space-y-4">
            <h2 className="font-hand text-4xl sm:text-[42px] font-bold leading-[1.02] text-[#1c1a1a]">
              Take a cool selfie with Anish&apos;s world!
            </h2>
            <p className="font-note text-sm sm:text-[15px] text-neutral-700 leading-relaxed">
              Smile, pick a frame, add a sticker. Camera permissions are only requested after you press the button — nothing leaves your device.
            </p>

            {camError && (
              <div className="p-2.5 bg-amber-50 border border-amber-400 font-note text-xs text-amber-900">
                {camError}
              </div>
            )}

            {/* Primary Trigger Buttons */}
            <div className="flex flex-wrap gap-2.5">
              {!camActive ? (
                <button
                  onClick={startCamera}
                  className="px-4 py-2.5 bg-[#242020] text-white font-display text-xs font-semibold flex items-center gap-2 hover:bg-black cursor-pointer"
                >
                  <Camera className="w-4 h-4" />
                  Turn on the camera
                </button>
              ) : (
                <button
                  onClick={captureFromVideo}
                  className="px-5 py-2.5 bg-[#dc2626] text-white font-display text-xs font-bold flex items-center gap-2 hover:bg-[#b91c1c] cursor-pointer"
                >
                  <Camera className="w-4 h-4" />
                  Capture Photo
                </button>
              )}

              <button
                onClick={() => fileRef.current?.click()}
                className="px-4 py-2.5 bg-transparent text-[#111] border border-[#111] font-display text-xs font-semibold flex items-center gap-2 hover:bg-[#111] hover:text-white transition-colors cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                Choose a photo
              </button>
              <input ref={fileRef} type="file" accept="image/*" onChange={onFileUpload} className="hidden" />

              <button
                onClick={generatePostcard}
                className="px-3.5 py-2.5 bg-[#fef08a] text-[#111] border border-[#111] font-display text-xs font-semibold flex items-center gap-1.5 hover:bg-[#fde047] cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                World Postcard
              </button>
            </div>

            {/* Frame & Sticker Customization */}
            <div className="pt-2 space-y-3 border-t border-neutral-300">
              <div>
                <label className="block font-display text-[10px] uppercase tracking-wider text-neutral-500 mb-1">
                  Handwritten Caption
                </label>
                <input
                  type="text"
                  maxLength={36}
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  className="w-full px-3 py-1.5 bg-white border border-neutral-400 font-hand text-xl text-[#111] focus:outline-none focus:border-[#111]"
                />
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <div>
                  <span className="block font-display text-[10px] uppercase tracking-wider text-neutral-500 mb-1">
                    Frame
                  </span>
                  <div className="flex gap-1.5">
                    {FRAMES.map((f) => (
                      <button
                        key={f.id}
                        onClick={() => setFrame(f)}
                        title={f.label}
                        className={`w-6 h-6 rounded-full border-2 cursor-pointer ${
                          frame.id === f.id ? 'border-[#dc2626] scale-110' : 'border-neutral-400'
                        }`}
                        style={{ backgroundColor: f.bg }}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <span className="block font-display text-[10px] uppercase tracking-wider text-neutral-500 mb-1">
                    Sticker
                  </span>
                  <div className="flex gap-1.5">
                    {STICKERS.map((s) => (
                      <button
                        key={s}
                        onClick={() => setActiveSticker(activeSticker === s ? null : s)}
                        className={`w-7 h-7 border text-xs font-bold cursor-pointer ${
                          activeSticker === s ? 'bg-[#facc15] border-[#111]' : 'bg-white border-neutral-400'
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Post-capture Actions */}
            {photoSrc && (
              <div className="flex flex-wrap gap-2.5 pt-2">
                <button
                  onClick={handleSaveDownload}
                  className="px-4 py-2 bg-[#111] text-white font-display text-xs uppercase font-bold flex items-center gap-1.5 hover:bg-neutral-800 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Save PNG
                </button>
                <button
                  onClick={handlePinToScrapbook}
                  className="px-4 py-2 bg-emerald-700 text-white font-display text-xs uppercase font-bold hover:bg-emerald-800 cursor-pointer"
                >
                  Pin to Scrapbook
                </button>
                <button
                  onClick={() => {
                    setPhotoSrc(null);
                    startCamera();
                  }}
                  className="px-3 py-2 border border-[#111] text-[#111] font-display text-xs uppercase flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Retake
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
