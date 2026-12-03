import { notFound } from 'next/navigation';
import { PageBoundary } from '@/components/page-boundary';
import { z } from 'zod';
import { requireUser } from '@/lib/auth';
import { getGift } from '@/lib/gifts/queries';
import { GiftForm } from '@/components/gift-form';
import { DeleteButton } from '@/components/gift-controls';
export default function Page(props: Parameters<typeof EditPage>[0]) {
  return (
    <PageBoundary>
      <EditPage {...props} />
    </PageBoundary>
  );
}
async function EditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const user = await requireUser('/gifts/' + id + '/edit'),
    gift = await getGift(id);
  if (!gift || gift.author_id !== user.id) notFound();
  return (
    <div className="container page form-page">
      <div className="page-intro">
        <h1>Keep a good find up to date.</h1>
        <p>Update the story, photograph or price.</p>
        {gift.moderation_status !== 'published' && (
          <p className="form-notice">
            Your find is {gift.moderation_status}. Editing won’t change its visibility.
          </p>
        )}
      </div>
      <GiftForm gift={gift} />
      <div className="delete-section">
        <DeleteButton id={id} />
      </div>
    </div>
  );
}
