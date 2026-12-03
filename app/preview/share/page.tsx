import type { Metadata } from 'next';
import Link from 'next/link';
import { GiftForm } from '@/components/gift-form';
export const metadata: Metadata = {
  title: 'Contribution form preview',
  robots: { index: false, follow: false },
};
export default function PreviewForm() {
  return (
    <div className="container page form-page">
      <p className="preview-notice">
        Form preview. Uploads and publication require an account.{' '}
        <Link href="/share">Share a real find</Link>
      </p>
      <div className="page-intro">
        <h1>A good find deserves company.</h1>
        <p>
          Pass along something interesting. Someone’s perfect gift might be your everyday discovery.
        </p>
      </div>
      <GiftForm preview />
    </div>
  );
}
