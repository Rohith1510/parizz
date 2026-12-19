import type { Metadata } from 'next';
import { PageBoundary } from '@/components/page-boundary';
import Link from 'next/link';
import { previewGifts } from '@/lib/gifts/preview';
import { parseFilters } from '@/lib/domain';
import { giftCategories } from '@/lib/gift-categories';
import { DiscoveryHero, SearchForm } from '@/components/discovery';
import { FilterBar } from '@/components/filters';
import { GiftCard } from '@/components/gift-card';
export const metadata: Metadata = {
  title: 'Illustrative collection preview',
  robots: { index: false, follow: false },
};
export default function Page(props: Parameters<typeof PreviewPage>[0]) {
  return (
    <PageBoundary>
      <PreviewPage {...props} />
    </PageBoundary>
  );
}
async function PreviewPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const filters = parseFilters(await searchParams);
  const filtered = Boolean(
    filters.q ||
    filters.minPrice ||
    filters.budget ||
    filters.interest ||
    filters.recipient ||
    filters.occasion,
  );
  const FeedHeading = filtered ? 'h1' : 'h2';
  const gifts = previewGifts.filter(
    (g) =>
      (!filters.minPrice ||
        (g.price_paise !== null && g.price_paise >= Number(filters.minPrice) * 100)) &&
      (!filters.budget ||
        (g.price_paise !== null && g.price_paise <= Number(filters.budget) * 100)) &&
      (!filters.interest || giftCategories(g.interests).includes(filters.interest)) &&
      (!filters.recipient || g.recipient === filters.recipient) &&
      (!filters.occasion || g.occasion === filters.occasion) &&
      (!filters.q ||
        `${g.title} ${g.description} ${g.source_name}`
          .toLowerCase()
          .includes(filters.q.toLowerCase())),
  );
  return (
    <div className="page discovery-page hum-discovery-page">
      <div className="container">
        <p className="preview-notice">
          Illustrative preview. Example stories and prices, editorial photos. These are not real
          community posts. <Link href="/">Browse real discoveries</Link>
        </p>
      </div>
      {!filtered && <DiscoveryHero />}
      <div className="container discovery-content" id="gift-discovery">
        <SearchForm filters={filters} base="/preview" />
        <FilterBar filters={filters} base="/preview" />
        <section className="feed-section">
          <div className="section-heading">
            <div>
              <FeedHeading className={filtered ? 'results-title' : undefined}>
                A few thoughtful possibilities.
              </FeedHeading>
              <p>See how a good find could look on Parizz.</p>
            </div>
            <Link href="/preview/share" className="text-link">
              Preview the contribution form
            </Link>
          </div>
          {gifts.length ? (
            <div className="gift-grid">
              {gifts.map((g, i) => (
                <GiftCard key={g.id} gift={g} priority={i < 2} />
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <h2>No examples with this combination.</h2>
              <Link href="/preview" className="btn secondary">
                Clear preview filters
              </Link>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
