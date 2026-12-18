import type { Metadata } from 'next';
import Link from 'next/link';
import { cache } from 'react';
import { notFound } from 'next/navigation';
import { collections } from '@/lib/gifts/collections';
import { parseFilters, filterUrl } from '@/lib/domain';
import { discover, readPublicGifts } from '@/lib/gifts/queries';
import { appUrl } from '@/lib/env';
import { GiftCard } from '@/components/gift-card';
import { ShareButton } from '@/components/gift-controls';
import { PageBoundary } from '@/components/page-boundary';
import { StructuredData } from '@/components/structured-data';

const loadGuide = cache((slug: string) => {
  const guide = collections.find((item) => item.slug === slug);
  if (!guide) notFound();
  return guide;
});
type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const guide = loadGuide((await params).slug);
  const result = await readPublicGifts(parseFilters(guide.filters));
  return {
    title: guide.title,
    description: guide.answer,
    alternates: { canonical: '/collections/' + guide.slug },
    robots: { index: result.gifts.length > 0 },
    openGraph: { title: guide.title, description: guide.answer },
  };
}
export default function Page(props: Props) {
  return (
    <PageBoundary>
      <Collection {...props} />
    </PageBoundary>
  );
}
async function Collection({ params }: Props) {
  const guide = loadGuide((await params).slug);
  const result = await discover(parseFilters(guide.filters));
  return (
    <section className="container page">
      <Link href="/discover" className="back-link">
        Back to discovery
      </Link>
      <div className="page-intro">
        <h1>{guide.title}</h1>
        <h2>{guide.question}</h2>
        <p>{guide.answer}</p>
        <ShareButton />
      </div>
      {result.gifts.length ? (
        <>
          <StructuredData
            value={{
              '@context': 'https://schema.org',
              '@type': 'ItemList',
              name: guide.title,
              itemListElement: result.gifts.map((g, i) => ({
                '@type': 'ListItem',
                position: i + 1,
                name: g.title,
                url: appUrl() + '/gifts/' + g.id,
              })),
            }}
          />
          <div className="gift-grid">
            {result.gifts.map((gift, i) => (
              <GiftCard key={gift.id} gift={gift} priority={i < 2} />
            ))}
          </div>
        </>
      ) : (
        <p>
          {result.error
            ? 'The gift shelf could not load. Try again shortly.'
            : 'No published finds match this collection yet.'}
        </p>
      )}
      <Link className="btn secondary small" href={filterUrl(guide.filters)}>
        Browse and adjust filters
      </Link>
    </section>
  );
}
