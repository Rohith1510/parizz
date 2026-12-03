import { notFound } from 'next/navigation';
import { PageBoundary } from '@/components/page-boundary';
import type { Metadata } from 'next';
import { previewGifts } from '@/lib/gifts/preview';
import { GiftDetail } from '@/components/gift-detail';
export const metadata: Metadata = {
  title: 'Illustrative gift story',
  robots: { index: false, follow: false },
};
export default function Page(props: Parameters<typeof PreviewDetail>[0]) {
  return (
    <PageBoundary>
      <PreviewDetail {...props} />
    </PageBoundary>
  );
}
async function PreviewDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const gift = previewGifts.find((g) => g.id === id);
  if (!gift) notFound();
  return <GiftDetail gift={gift} />;
}
