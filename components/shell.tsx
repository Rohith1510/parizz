import Link from 'next/link';
import Image from 'next/image';
import { currentUser } from '@/lib/supabase/server';
import { Icon } from './icon';
import { HumScenery } from './hum-scenery';
export async function Header() {
  const user = await currentUser();
  return (
    <header className="site-header">
      <div className="container header-inner">
        <Link className="wordmark" href="/" aria-label="Parizz home">
          <Image
            className="brand-logo"
            src="/nav_logo.png"
            alt=""
            width={44}
            height={44}
            loading="eager"
          />
          parizz<span className="brand-period">.</span>
        </Link>
        <nav className="desktop-nav" aria-label="Main navigation">
          <Link href="/discover">Discover</Link>
          <Link href="/finder">Find my gift</Link>
          <Link href="/saved">
            <Icon name="heart" size={17} />
            Saved
          </Link>
        </nav>
        <div className="header-actions">
          <Link
            href={user ? '/account' : '/sign-in'}
            className="account-link"
            aria-label={user ? 'Your account' : 'Sign in'}
          >
            <Icon name="user" />
            <span>{user ? 'Your account' : 'Sign in'}</span>
          </Link>
          <Link className="btn primary small" href="/share">
            <Icon name="plus" size={18} />
            <span>Share a find</span>
          </Link>
        </div>
      </div>
    </header>
  );
}
export function HeaderFallback() {
  return (
    <header className="site-header">
      <div className="container header-inner">
        <Link href="/" className="wordmark" aria-label="Parizz home">
          <Image
            className="brand-logo"
            src="/nav_logo.png"
            alt=""
            width={44}
            height={44}
            loading="eager"
          />
          parizz.
        </Link>
        <Link className="btn primary small" href="/share">
          Share a find
        </Link>
      </div>
    </header>
  );
}
export function Footer() {
  return (
    <>
      <footer className="hum-mast">
        <div className="container hum-mast__information">
          <div className="hum-mast__row">
            <p className="hum-mast__line">Good finds deserve to be shared.</p>
            <nav className="hum-mast__links" aria-label="Footer">
              <Link href="/discover">Discover</Link>
              <Link href="/finder">Find my gift</Link>
              <Link href="/about">How Parizz works</Link>
              <Link href="/share">Share a find</Link>
            </nav>
            <p className="hum-mast__legal">© 2026 Parizz</p>
          </div>
          <div className="hum-mast__credits">
            <Link href="/credits">Photographs and materials</Link>
            <Link href="/guidelines">Community guidelines</Link>
            <Link href="/privacy">Privacy</Link>
          </div>
        </div>
        <div className="hum-mast__landscape">
          <div className="container hum-mast__cut">
            <Link href="/" className="hum-mast__word" aria-label="Parizz home">
              <span>P</span>
              <span>a</span>
              <span>r</span>
              <span>i</span>
              <span>z</span>
              <span>z</span>
            </Link>
          </div>
          <HumScenery footer />
        </div>
      </footer>
      <nav className="mobile-nav" aria-label="Mobile navigation">
        <Link href="/discover">
          <Icon name="search" />
          <span>Discover</span>
        </Link>
        <Link href="/finder">
          <Icon name="gift" />
          <span>Find my gift</span>
        </Link>
        <Link href="/saved">
          <Icon name="heart" />
          <span>Saved</span>
        </Link>
        <Link href="/account">
          <Icon name="user" />
          <span>You</span>
        </Link>
      </nav>
    </>
  );
}
