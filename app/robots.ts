import type { MetadataRoute } from 'next';
import { appUrl } from '@/lib/env';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [
          '/api/',
          '/auth/',
          '/go/',
          '/admin',
          '/account',
          '/saved',
          '/share',
          '/sign-in',
          '/preview',
          '/gifts/*/edit',
        ],
      },
      { userAgent: 'GPTBot', disallow: '/' },
    ],
    sitemap: appUrl() + '/sitemap.xml',
  };
}
