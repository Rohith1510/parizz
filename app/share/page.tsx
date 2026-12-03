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
        <h1>A good find deserves company.</h1>
        <p>
          Pass along something interesting. Someone’s perfect gift might be your everyday discovery.
        </p>
      </div>
      <GiftForm />
    </div>
  );
}
