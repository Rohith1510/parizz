import Link from 'next/link';
import { currentUser } from '@/lib/supabase/server';
import { NavLink } from './nav-link';
import { Icon } from './icon';
import { HumScenery } from './hum-scenery';
export async function Header() {
  const user = await currentUser();
  return (
    <header className="site-header">
      <div className="container header-inner">
        <Link className="wordmark" href="/" aria-label="Parizz home">
          <span className="brand-logo" aria-hidden="true" />
          parizz<span className="brand-period">.</span>
        </Link>
        <nav className="desktop-nav" aria-label="Main navigation">
          <NavLink href="/discover">Discover</NavLink>
          <NavLink href="/saved">
            <Icon name="heart" size={17} />
            Saved
          </NavLink>
        </nav>
        <div className="header-actions">
          <NavLink href={user ? '/account' : '/sign-in'} className="account-link">
            <Icon name="user" />
            <span>{user ? 'Your account' : 'Sign in'}</span>
          </NavLink>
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
          <span className="brand-logo" aria-hidden="true" />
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
              <Link href="/#how-it-works">How Parizz works</Link>
              <Link href="/share">Share a find</Link>
            </nav>
            <p className="hum-mast__legal">© 2026 Parizz</p>
          </div>
          <div className="hum-mast__policies">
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
        <NavLink href="/">
          <Icon name="home" />
          <span>Home</span>
        </NavLink>
        <NavLink href="/discover">
          <Icon name="search" />
          <span>Discover</span>
        </NavLink>
        <NavLink href="/saved">
          <Icon name="heart" />
          <span>Saved</span>
        </NavLink>
        <NavLink href="/account">
          <Icon name="user" />
          <span>You</span>
        </NavLink>
      </nav>
    </>
  );
}
