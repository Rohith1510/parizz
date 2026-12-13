import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  serverExternalPackages: ['@seankit/ffmpeg'],
  outputFileTracingIncludes: {
    '/api/videos': ['./node_modules/@seankit/ffmpeg*/**/*'],
  },
  images: {
    remotePatterns: process.env.NEXT_PUBLIC_SUPABASE_URL
      ? [new URL('/storage/v1/object/public/gift-photos/**', process.env.NEXT_PUBLIC_SUPABASE_URL)]
      : [],
  },
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
};

export default nextConfig;
