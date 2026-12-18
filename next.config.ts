import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  serverExternalPackages: ['@seankit/ffmpeg'],
  outputFileTracingIncludes: {
    '/api/videos': ['./node_modules/@seankit/ffmpeg*/**/*'],
  },
  images: {
    // Gift media uses new UUID paths on replacement.
    minimumCacheTTL: 86400,
    remotePatterns: process.env.NEXT_PUBLIC_SUPABASE_URL
      ? [new URL('/storage/v1/object/public/gift-photos/**', process.env.NEXT_PUBLIC_SUPABASE_URL)]
      : [],
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          {
            key: 'Content-Security-Policy',
            value: "frame-ancestors 'none'; object-src 'none'; base-uri 'self'",
          },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        ],
      },
    ];
  },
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
