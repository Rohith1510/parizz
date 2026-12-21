import Link from 'next/link';
import { HowParizzWorks } from '@/components/how-parizz-works';
import { Icon } from '@/components/icon';
import { PageBoundary } from '@/components/page-boundary';
import { PrivacyPolicy } from './privacy-policy';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
const titles: Record<string, string> = {
  about: 'How Parizz works',
  guidelines: 'A thoughtful community',
  privacy: 'Privacy Policy',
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
  return {
    title: titles[info] || 'Page not found',
    alternates: { canonical: '/' + info },
    ...(info === 'privacy' && {
      description:
        'How Parizz handles Google sign-in, saved gifts and public posts, and how to request a copy or deletion of your data.',
    }),
  };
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
  if (!Object.hasOwn(titles, info)) notFound();
  if (info === 'about') return <HowParizzWorks />;
  return (
    <article className="container page prose-page">
      <Link href="/" className="back-link">
        <Icon name="back" size={17} />
        Back to Parizz
      </Link>
      <h1>{titles[info]}</h1>
      {info === 'guidelines' ? (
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
          <p>
            Intimate images or videos shared without consent are prohibited, including
            AI-generated or altered content. Report such posts using the report link on the find.
          </p>
          <h2>Help keep the shelf useful.</h2>
          <p>
            No prohibited goods, harmful content, spam or misleading claims. Use the report link if
            something is inappropriate or unavailable. Administrators may hide contributions.
            Contributors can still access and edit their hidden posts.
          </p>
        </>
      ) : (
        <PrivacyPolicy />
      )}
    </article>
  );
}
