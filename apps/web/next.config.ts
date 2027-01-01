import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  output: 'export',
  trailingSlash: true,
  images: {
    unoptimized: true,
  },
  transpilePackages: ['@desi-brain/game-engine', '@desi-brain/race-engine'],
};

export default nextConfig;
