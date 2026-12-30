'use client';

import dynamic from 'next/dynamic';
import { LoadingScreen } from '@/components/UI/LoadingScreen';
import { WorldHUD } from '@/components/UI/WorldHUD';
import { CameraViewfinder } from '@/components/Camera/CameraViewfinder';
import { Scrapbook } from '@/components/Scrapbook/Scrapbook';
import { SelfieBooth } from '@/components/Camera/SelfieBooth';

// Load Three.js/R3F World exclusively client-side to prevent SSR WebGL errors
const World = dynamic(
  () => import('@/components/Experience/World').then((mod) => ({ default: mod.World })),
  { ssr: false }
);

export function WorldExperience() {
  return (
    <main className="relative w-screen h-screen overflow-hidden bg-black">
      <World />
      <WorldHUD />
      <CameraViewfinder />
      <Scrapbook />
      <SelfieBooth />
      <LoadingScreen />
    </main>
  );
}
