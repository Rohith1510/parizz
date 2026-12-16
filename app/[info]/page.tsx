import Link from 'next/link';
import { Icon } from '@/components/icon';
import { PageBoundary } from '@/components/page-boundary';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
const titles: Record<string, string> = {
  about: 'Gifts worth finding',
  guidelines: 'A thoughtful community',
  privacy: 'Your little bit of privacy',
};
export function generateStaticParams() {
  return Object.keys(titles).map((info) => ({ info }));
}
export async function generateMetadata({
  params,
}: {
  params: Promise<{ info: string }>;
}): Promise<Metadata> {
  const { info } = await params;
  return { title: titles[info] || 'Page not found' };
}
export default function Page(props: Parameters<typeof InfoPage>[0]) {
  return (
    <PageBoundary>
      <InfoPage {...props} />
    </PageBoundary>
  );
}
async function InfoPage({ params }: { params: Promise<{ info: string }> }) {
  const { info } = await params;
  if (!titles[info]) notFound();
  return (
    <article className="container page prose-page">
      <Link href="/" className="back-link">
        <Icon name="back" size={17} />
        Back to Parizz
      </Link>
      <h1>
        {info === 'about' ? (
          <>
            Gifts worth <span className="ink-stroke">finding</span>
          </>
        ) : (
          titles[info]
        )}
      </h1>
      {info === 'about' ? (
        <>
          <p>
            Parizz helps people in India find gifts they wouldn’t spot in their usual shops.
            Thoughtful things from familiar marketplaces, independent shops and people making
            something of their own.
          </p>
          <h2>Three honest kinds of stories.</h2>
          <p>
            “I gifted this” is a first-hand gifting story. “I found this” is a discovery, without a
            claim to have gifted it. “I made this” comes from the maker, clearly labeled.
          </p>
          <h2>Find it here. Buy it there.</h2>
          <p>
            Browse by budget, person, interest and occasion. Save the ones you love. When you’re
            ready, visit the original seller. Prices are what contributors paid, saw, or stated on
            the date shown. Confirm availability, delivery and current prices with the seller.
          </p>
          <Link className="btn primary" href="/discover">
            Browse gifts
          </Link>
        </>
      ) : info === 'guidelines' ? (
        <>
          <p>
            Share something unusual, useful or lovely. Tell us what makes it worth giving, in your
            own words.
          </p>
          <h2>Keep the story honest.</h2>
          <p>
            Choose the right contribution type. Only share a recipient’s reaction if you actually
            gifted it. Makers must identify themselves. Disclose affiliate commissions, paid
            partnerships, free products and other commercial relationships.
          </p>
          <h2>Respect people and their work.</h2>
          <p>
            Use photos you own or have permission to share. Link to a public product, shop or
            business contact page. Leave out private phone numbers, email addresses, home addresses
            and personal recipient details.
          </p>
          <h2>Help keep the shelf useful.</h2>
          <p>
            No prohibited goods, harmful content, spam or misleading claims. Use the report link if
            something is inappropriate or unavailable. Administrators may hide contributions.
            Contributors can still access and edit their hidden posts.
          </p>
        </>
      ) : info === 'privacy' ? (
        <>
          <p>
            Browsing is open. An account is needed to share finds, save gifts or report a problem.
          </p>
          <h2>Your account and contributions.</h2>
          <p>
            Supabase handles email sign-in. Your public name appears on your posts; your email does
            not. Saved gifts belong to your account. You can edit and delete your own posts from
            your account page.
          </p>
          <h2>Cookies.</h2>
          <p>
            Sign-in cookies keep you signed in. A short-lived security cookie helps limit repeated
            login attempts; it is not used to track gift browsing.
          </p>
          <p>Seller websites have their own privacy practices.</p>
        </>
      ) : null}
    </article>
  );
}
