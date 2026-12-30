import { NextConfig } from 'next';

const nextConfig: NextConfig = {
  devIndicators: false, // hides the Next.js "N" logo and all dev indicators
  images: {
    formats: ['image/avif', 'image/webp'],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920],
    imageSizes: [96, 128, 256, 384],
  },
};

export default nextConfig;
