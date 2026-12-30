import type { Metadata } from 'next';
import {
  Chakra_Petch,
  Caveat,
  Patrick_Hand,
  Holtwood_One_SC,
  Roboto,
  VT323,
} from 'next/font/google';
import { Analytics } from '@vercel/analytics/next';
import { GlobalAudioProvider } from '@/components/UI/GlobalAudioProvider';
import './globals.css';

// 3D World fonts
const chakraPetch = Chakra_Petch({
  variable: '--font-chakra',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
});
const caveat = Caveat({
  variable: '--font-caveat',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
});
const patrickHand = Patrick_Hand({
  variable: '--font-patrick',
  subsets: ['latin'],
  weight: ['400'],
});

// Original 2D Portfolio fonts (exact match to AlphaBeta07/2D-portfolio-website)
const holtwood = Holtwood_One_SC({
  variable: '--font-holtwood',
  subsets: ['latin'],
  weight: ['400'],
});
const roboto = Roboto({
  variable: '--font-roboto',
  subsets: ['latin'],
  weight: ['400'],
});
const vt323 = VT323({
  variable: '--font-vt323',
  subsets: ['latin'],
  weight: ['400'],
});

export const metadata: Metadata = {
  title: 'Anish Landage — 3D World & Portfolio',
  description:
    'Interactive 3D storytelling portfolio and original 2D portfolio of Anish Landage — AI/ML Engineer, Software Developer & Creative Technologist.',
  metadataBase: new URL('https://anishlandage.fun'),
  openGraph: {
    title: 'Anish Landage — 3D World & Portfolio',
    description:
      'Explore the interactive 3D world (/world) or browse the original 2D portfolio (/simple).',
    url: 'https://anishlandage.fun/',
    siteName: 'Anish Portfolio',
    images: [{ url: '/preview.png', width: 1200, height: 630 }],
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Anish Landage — 3D World & Portfolio',
    description: 'Interactive 3D world and original 2D portfolio by Anish Landage.',
    images: ['/preview.png'],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover"
        />
      </head>
      <body
        className={`${chakraPetch.variable} ${caveat.variable} ${patrickHand.variable} ${roboto.variable} ${holtwood.variable} ${vt323.variable} antialiased`}
      >
        <GlobalAudioProvider />
        {children}
        {process.env.VERCEL === '1' && <Analytics />}
      </body>
    </html>
  );
}
