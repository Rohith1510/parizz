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
        Form preview. Sign in to publish. <Link href="/share">Share a real find</Link>
      </p>
      <div className="page-intro">
        <h1>
          Share a <span className="ink-stroke">find.</span>
        </h1>
        <p>Something worth passing on.</p>
      </div>
      <GiftForm preview />
    </div>
  );
}
