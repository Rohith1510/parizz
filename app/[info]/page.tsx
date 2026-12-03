import Link from 'next/link';
import { PageBoundary } from '@/components/page-boundary';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
const titles: Record<string, string> = {
  about: 'Gifts worth finding',
  guidelines: 'A thoughtful community',
  privacy: 'Your little bit of privacy',
  credits: 'Made with good materials',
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
      <Link href="/" className="text-link">
        Back to Parizz
      </Link>
      <h1>{titles[info]}</h1>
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
          <Link className="btn primary" href="/finder">
            Find their gift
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
      ) : (
        <>
          <p>
            Parizz uses{' '}
            <a href="https://www.usehallmark.com/themes/hum/" target="_blank" rel="noreferrer">
              Hallmark’s Hum
            </a>{' '}
            visual theme as its reference: rounded Chillax typography, warm paper, green garden
            scenery, pear card-stock actions and torn edges.
          </p>
          <h2>Typography.</h2>
          <p>
            Chillax by the Indian Type Foundry, distributed through{' '}
            <a href="https://www.fontshare.com/fonts/chillax" target="_blank" rel="noreferrer">
              Fontshare
            </a>
            . Two locally served weights avoid third-party font requests.
          </p>
          <h2>The illustrated surprise.</h2>
          <p>
            The hero’s paper-cut gifts and the sign-in gift garden are original SVG illustrations
            animated with Anime.js. They do not represent products for sale. The navbar uses the
            supplied Parizz logo.
          </p>
          <h2>Editorial photography.</h2>
          <p>
            Preview and inspiration photographs come from{' '}
            <a href="https://unsplash.com/license" target="_blank" rel="noreferrer">
              Unsplash under its free image license
            </a>
            . They illustrate possible gift interests. They do not represent a live product listing
            or a community contributor.
          </p>
          <ul>
            <li>
              <a href="https://images.unsplash.com/photo-1514228742587-6b1558fcca3d">Ceramic cup</a>
            </li>
            <li>
              <a href="https://images.unsplash.com/photo-1455390582262-044cdead277a">
                Notebook and writing
              </a>
            </li>
            <li>
              <a href="https://images.unsplash.com/photo-1416879595882-3373a0480b5b">
                Plants and gardening
              </a>
            </li>
            <li>
              <a href="https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f">Music</a>
            </li>
          </ul>
          <p>
            Community photos are supplied by contributors who confirm their right to share them.
          </p>
        </>
      )}
    </article>
  );
}
