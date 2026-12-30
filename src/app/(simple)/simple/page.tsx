'use client';

import { useRef } from 'react';
import Link from 'next/link';
import LenisWrapper from '@/components/LenisWrapper';
import AboutSection from '@/components/sections/AboutSection';
import ContactsSection from '@/components/sections/ContactsSection';
import HeroSection from '@/components/sections/HeroSection';
import PortfolioSection from '@/components/sections/PortfolioSection';
import ExperienceSection from '@/components/sections/ExperienceSection';
import PageWithLoader from '@/components/PageWithLoader';

export default function SimplePortfolioPage() {
  const portfolioSectionRef = useRef<HTMLDivElement | null>(null);
  const contactsSectionRef = useRef<HTMLDivElement | null>(null);

  return (
    <LenisWrapper>
      <main className='min-h-dvh overflow-hidden w-screen relative bg-neutral-900'>
        {/* Subtle switcher back to the interactive 3D World experience (keeps ambient music playing!) */}
        <Link
          href='/world'
          className='fixed top-4 right-4 z-[900] px-3.5 py-2 bg-neutral-950/85 border border-white/80 text-white text-[11px] font-bold uppercase tracking-wider hover:bg-[#ffe066] hover:text-black hover:border-black transition-colors backdrop-blur-sm shadow-lg'
          style={{ fontFamily: 'var(--font-chakra), sans-serif' }}
        >
          3D World →
        </Link>

        <PageWithLoader>
          <HeroSection />
          <AboutSection />
          <ExperienceSection />
          <PortfolioSection portfolioSectionRef={portfolioSectionRef} />
          <ContactsSection contactsSectionRef={contactsSectionRef} />
        </PageWithLoader>
      </main>
    </LenisWrapper>
  );
}
