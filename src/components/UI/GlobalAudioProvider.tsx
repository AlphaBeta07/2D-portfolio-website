'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { audioEngine } from '@/lib/audioEngine';
import { usePortfolioStore } from '@/store/usePortfolioStore';

const PREFS_KEY = 'anish_audio_prefs_v1';

/**
 * Root-level persistent audio manager mounted in app/layout.tsx.
 * Keeps the ambient soundtrack continuously alive across /, /world, /simple, and /portfolio/[slug]
 * without restarting, hydrates volume preferences from localStorage, fades valley wind out smoothly
 * on 2D pages, and unlocks gracefully on first permitted user interaction.
 */
export function GlobalAudioProvider() {
  const pathname = usePathname();
  const hydratedRef = useRef(false);
  const volume = usePortfolioStore((s) => s.volume);
  const musicVolume = usePortfolioStore((s) => s.musicVolume);
  const muted = usePortfolioStore((s) => s.muted);
  const setVolume = usePortfolioStore((s) => s.setVolume);
  const setMusicVolume = usePortfolioStore((s) => s.setMusicVolume);
  const setMuted = usePortfolioStore((s) => s.setMuted);
  const setAudioUnlocked = usePortfolioStore((s) => s.setAudioUnlocked);

  // Hydrate saved volume levels on mount while guaranteeing music starts UNMUTED & enabled by default
  useEffect(() => {
    let loaded = false;
    try {
      const raw = window.localStorage.getItem(PREFS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { volume?: number; musicVolume?: number };
        if (typeof parsed.volume === 'number' && parsed.volume > 0) {
          setVolume(parsed.volume);
          loaded = true;
        }
        if (typeof parsed.musicVolume === 'number' && parsed.musicVolume > 0) {
          setMusicVolume(parsed.musicVolume);
          loaded = true;
        }
      }
    } catch {
      // ignore storage errors
    }
    // Always initialize unmuted on startup (mute remains available as a manual accessibility option)
    setMuted(false);
    if (!loaded) {
      hydratedRef.current = true;
    } else {
      queueMicrotask(() => {
        hydratedRef.current = true;
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Persist user volume levels cleanly after hydration (never persists muted-on-load trap)
  useEffect(() => {
    audioEngine.setVolume(volume, muted);
    audioEngine.setMusicVolume(musicVolume);
    if (!hydratedRef.current) return;
    try {
      window.localStorage.setItem(PREFS_KEY, JSON.stringify({ volume, musicVolume }));
    } catch {
      // ignore storage errors
    }
  }, [volume, musicVolume, muted]);

  // Toggle valley wind softly on for 3D routes and off for 2D /simple routes while music keeps playing!
  useEffect(() => {
    const isWorldRoute = pathname === '/' || pathname === '/world';
    audioEngine.setWindActive(isWorldRoute);
    if (!isWorldRoute) {
      audioEngine.setMusicMood('world');
    }
  }, [pathname]);

  // Attempt immediate autoplay; if blocked, unlock automatically on the very first ordinary user gesture
  useEffect(() => {
    const unlockEvents: Array<keyof WindowEventMap> = [
      'pointerdown',
      'mousedown',
      'touchstart',
      'click',
      'keydown',
    ];

    const detachUnlock = () => {
      unlockEvents.forEach((evt) => window.removeEventListener(evt, unlock));
    };

    const unlock = () => {
      audioEngine.unlockAndStartAmbience();
    };

    const unsub = audioEngine.subscribeUnlocked((unlocked) => {
      setAudioUnlocked(unlocked);
      if (unlocked) detachUnlock();
    });

    // Immediately attempt autoplay on startup (starts during cinematic intro when permitted!)
    audioEngine.tryStartAmbience();

    unlockEvents.forEach((evt) => window.addEventListener(evt, unlock, { passive: true }));

    const onBeforeUnload = () => audioEngine.dispose();
    window.addEventListener('beforeunload', onBeforeUnload);

    return () => {
      unsub();
      detachUnlock();
      window.removeEventListener('beforeunload', onBeforeUnload);
    };
  }, [setAudioUnlocked]);

  // Show a minimal unobtrusive music button ONLY on 2D routes when autoplay is still waiting
  // (WorldHUD handles the 3D world's own sleek activation badge cleanly beside controls).
  return null;
}
