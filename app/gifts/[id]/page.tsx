import type { Metadata } from 'next';
import { PageBoundary } from '@/components/page-boundary';
import { notFound } from 'next/navigation';
import { z } from 'zod';
import { detailForViewer } from '@/lib/gifts/queries';
import { currentUser } from '@/lib/supabase/server';
import { photoUrl } from '@/lib/photos';
import { GiftDetail } from '@/components/gift-detail';
import { StructuredData } from '@/components/structured-data';
import { appUrl } from '@/lib/env';
export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) return { title: 'Gift not found', robots: { index: false } };
  const gift = await detailForViewer(id);
  if (!gift || gift.moderation_status !== 'published')
    return { title: 'Gift not found', robots: { index: false, follow: false } };
  return {
    title: gift.title,
    description: gift.description.slice(0, 160),
    alternates: { canonical: '/gifts/' + gift.id },
    openGraph: {
      title: gift.title,
      description: gift.description.slice(0, 160),
      images: [photoUrl(gift.photo_path)],
      type: 'article',
    },
  };
}
export default function Page(props: Parameters<typeof DetailPage>[0]) {
  return (
    <PageBoundary>
      <DetailPage {...props} />
    </PageBoundary>
  );
}
async function DetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const gift = await detailForViewer(id);
  if (!gift) notFound();
  const user = await currentUser();
  return (
    <>
      {gift.moderation_status === 'published' && (
        <StructuredData
          value={{
            '@context': 'https://schema.org',
            '@graph': [
              {
                '@type': 'Product',
                name: gift.title,
                description: gift.description,
                image: photoUrl(gift.photo_path),
                url: appUrl() + '/gifts/' + gift.id,
              },
              {
                '@type': 'BreadcrumbList',
                itemListElement: [
                  {
                    '@type': 'ListItem',
                    position: 1,
                    name: 'Discover',
                    item: appUrl() + '/discover',
                  },
                  {
                    '@type': 'ListItem',
                    position: 2,
                    name: gift.title,
                    item: appUrl() + '/gifts/' + gift.id,
                  },
                ],
              },
            ],
          }}
        />
      )}
      <GiftDetail gift={gift} owner={gift.author_id === user?.id} />
    </>
  );
}
