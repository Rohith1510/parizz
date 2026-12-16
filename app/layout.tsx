import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Header, HeaderFallback, Footer } from '@/components/shell';
import './globals.css';
import './interactions.css';

export const metadata: Metadata = {
  icons: { icon: '/nav_logo.png', apple: '/Logo.png' },
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'),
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
      </body>
    </html>
  );
}
