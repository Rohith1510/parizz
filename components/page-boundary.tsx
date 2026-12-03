import { Suspense } from 'react';
import Loading from '@/app/loading';

// With Next 16.4 Partial Prefetching, URL reads belong inside each page's boundary.
export function PageBoundary({ children }: { children: React.ReactNode }) {
  return <Suspense fallback={<Loading />}>{children}</Suspense>;
}
