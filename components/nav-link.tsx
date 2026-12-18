'use client';

import Link from 'next/link';
import { useSelectedLayoutSegment } from 'next/navigation';
import { Suspense, type ReactNode } from 'react';

type NavLinkProps = {
  href: string;
  children: ReactNode;
  className?: string;
};

export function NavLink(props: NavLinkProps) {
  return (
    <Suspense fallback={<Link prefetch={false} {...props} />}>
      <CurrentLink {...props} />
    </Suspense>
  );
}

function CurrentLink({ href, children, className }: NavLinkProps) {
  const segment = useSelectedLayoutSegment();
  const current = href === '/' + (segment ?? '');
  const parent =
    (href === '/discover' && segment === 'gifts') || (href === '/account' && segment === 'sign-in');
  return (
    <Link
      prefetch={false}
      href={href}
      className={className}
      aria-current={current ? 'page' : parent ? 'location' : undefined}
    >
      {children}
    </Link>
  );
}
