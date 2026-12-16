import type { Metadata } from 'next';
import { PageBoundary } from '@/components/page-boundary';
import { requireUser } from '@/lib/auth';
import { GiftForm } from '@/components/gift-form';
export const metadata: Metadata = { title: 'Share a find', robots: { index: false } };
export default function Page() {
  return (
    <PageBoundary>
      <SharePage />
    </PageBoundary>
  );
}
async function SharePage() {
  await requireUser('/share');
  return (
    <div className="container page form-page">
      <div className="page-intro">
        <h1>
          Share a <span className="ink-stroke">find.</span>
        </h1>
        <p>Something worth passing on.</p>
      </div>
      <GiftForm />
    </div>
  );
}
