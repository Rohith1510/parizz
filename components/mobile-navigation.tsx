'use client';

import Link from 'next/link';
import { useSelectedLayoutSegments } from 'next/navigation';
import { Icon } from './icon';
import { NavLink } from './nav-link';

const destinations = [
  { href: '/discover', icon: 'search', label: 'Discover' },
  { href: '/saved', icon: 'heart', label: 'Saved' },
  { href: '/account', icon: 'user', label: 'Account' },
] as const;

export function HomeMenu() {
  const segments = useSelectedLayoutSegments();
  if (segments.length) return null;

  return (
    <div className="home-menu">
      <button type="button" aria-label="Menu" popoverTarget="home-links">
        <Icon name="menu" size={24} />
      </button>
      <nav id="home-links" popover="auto" aria-label="Home navigation">
        {destinations.map(({ href, icon, label }) => (
          <Link key={href} href={href} prefetch={false}>
            <Icon name={icon} />
            {label}
          </Link>
        ))}
      </nav>
    </div>
  );
}

export function MobileBar() {
  const [section, item, action] = useSelectedLayoutSegments();
  if (
    !section ||
    section === 'sign-in' ||
    section === 'share' ||
    (section === 'preview' && item === 'share') ||
    (section === 'gifts' && action === 'edit')
  )
    return null;

  return (
    <nav className="mobile-nav" aria-label="Mobile navigation">
      <NavLink href="/">
        <Icon name="home" />
        <span>Home</span>
      </NavLink>
      {destinations.map(({ href, icon, label }) => (
        <NavLink key={href} href={href}>
          <Icon name={icon} />
          <span>{href === '/account' ? 'You' : label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
