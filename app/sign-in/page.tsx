import type { Metadata } from 'next';
import { PageBoundary } from '@/components/page-boundary';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { currentUser } from '@/lib/supabase/server';
import { databaseConfigured, privilegedConfigured } from '@/lib/env';
import { safeNext } from '@/lib/domain';
import { SignInForm } from '@/components/sign-in-form';
import { SignInGarden } from '@/components/sign-in-garden';
export const metadata: Metadata = { title: 'Come on in', robots: { index: false } };
export default function Page(props: Parameters<typeof SignIn>[0]) {
  return (
    <PageBoundary>
      <SignIn {...props} />
    </PageBoundary>
  );
}
async function SignIn({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const params = await searchParams;
  const next = safeNext(params.next);
  const user = await currentUser();
  const resetting = params.mode === 'reset' && Boolean(user);
  if (user && !resetting) redirect(next);
  return (
    <div className="container page auth-page">
      <div className="auth-welcome">
        <div className="auth-intro">
          <h1>Come on in.</h1>
          <p>
            Save the things they’d love.
            <br />
            Share the things you’ve found.
          </p>
        </div>
        <SignInGarden />
      </div>
      <div className="auth-content">
        <SignInForm
          next={next}
          initialMode={resetting ? 'reset' : 'login'}
          initialError={
            params.error === 'expired'
              ? 'That link expired. Request a new password reset link.'
              : params.error === 'oauth_cancelled'
                ? 'Sign-in was cancelled. Choose an option to try again.'
                : params.error === 'oauth'
                  ? 'Could not complete sign-in. Please try again or use another option.'
                  : ''
          }
          configured={
            databaseConfigured() &&
            privilegedConfigured() &&
            Boolean(process.env.PARIZZ_COOKIE_SECRET || process.env.PARIS_COOKIE_SECRET)
          }
        />
        <Link href="/discover" className="text-link">
          Keep exploring
        </Link>
      </div>
    </div>
  );
}
