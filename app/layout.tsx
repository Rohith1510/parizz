import type { Metadata } from 'next';
import { Analytics } from '@vercel/analytics/next';
import { Suspense } from 'react';
import { Header, HeaderFallback, Footer } from '@/components/shell';
import { appUrl } from '@/lib/env';
import './globals.css';
import './interactions.css';

export const metadata: Metadata = {
  icons: { icon: '/nav_logo.png', apple: '/Logo.png' },
  metadataBase: new URL(appUrl()),
  openGraph: {
    siteName: 'Parizz',
    type: 'website',
    locale: 'en_IN',
    title: 'Parizz ? thoughtful gift ideas',
    description: 'Find something unexpected from people and small makers across India.',
  },
  verification: {
    google: process.env.GOOGLE_SITE_VERIFICATION,
    other: process.env.BING_SITE_VERIFICATION
      ? { 'msvalidate.01': process.env.BING_SITE_VERIFICATION }
      : undefined,
  },
  title: { default: 'Parizz', template: '%s | Parizz' },
  description:
    'Find gifts you wouldn’t spot in your usual shops. Thoughtful discoveries from people and small makers across India.',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en">
      <body>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <Suspense fallback={<HeaderFallback />}>
          <Header />
        </Suspense>
        <main id="main">
          <Suspense
            fallback={
              <div className="container page loading-state" role="status">
                Finding the good things…
              </div>
            }
          >
            {children}
          </Suspense>
        </main>
        <Footer />
        <Analytics />
      </body>
    </html>
  );
}
