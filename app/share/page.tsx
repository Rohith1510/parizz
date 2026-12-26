import type { Metadata } from 'next';
import { PageBoundary } from '@/components/page-boundary';
import { requireUser } from '@/lib/auth';
import { GiftForm } from '@/components/gift-form';
import { ProfileForm } from '@/components/profile-form';
import { ownProfile } from '@/lib/supabase/server';
export const metadata: Metadata = { title: 'Share a find', robots: { index: false } };
export default function Page() {
  return (
    <PageBoundary>
      <SharePage />
    </PageBoundary>
  );
}
async function SharePage() {
  await requireUser('/share');
  const profile = await ownProfile();
  return (
    <div className="container page form-page">
      <div className="page-intro">
        <h1>
          Share a <span className="ink-stroke">find.</span>
        </h1>
        <p>Something worth passing on.</p>
      </div>
      {profile?.suggestion !== undefined ? (
        <ProfileForm name={profile.name} suggestion={profile.suggestion} sharing />
      ) : (
        <GiftForm />
      )}
    </div>
  );
}
