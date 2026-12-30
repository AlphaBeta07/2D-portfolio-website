import type { Metadata } from 'next';
import { BodyMode } from '@/components/UI/BodyMode';
import './world.css';

export const metadata: Metadata = {
  title: "Anish's Timeline — Interactive 3D Portfolio",
  description:
    'Explore Anish Landage’s interactive 3D world portfolio. Walk the valley, capture photographs to restore colour, unlock 6 chapters, browse the scrapbook, and snap a Polaroid selfie.',
};

export default function WorldLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="world-root">
      <BodyMode mode="world" />
      {children}
    </div>
  );
}
