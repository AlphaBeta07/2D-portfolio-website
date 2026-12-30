'use client';

import { useFrame } from '@react-three/fiber';
import { audioEngine } from '@/lib/audioEngine';
import { windController } from './WindController';

// Single R3F frame bridge updating the centralized WindController ONCE per frame
// and feeding synchronized breeze + soft foliage rustle levels into Web Audio!
export function WindAudio() {
  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    windController.update(delta);
    audioEngine.updateWindAmbience(windController.strength, windController.gust);
  });

  return null;
}
