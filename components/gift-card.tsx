import Image from 'next/image';
import Link from 'next/link';
import type { GiftWithAuthor } from '@/lib/database.types';
import { formatPrice, contributionLabels, label } from '@/lib/domain';
import { giftCategories } from '@/lib/gift-categories';
import { hasCommercialRelationship } from '@/lib/gift-feedback';
import { photoUrl } from '@/lib/photos';
import { SaveButton } from './gift-controls';
export function GiftCard({
  gift,
  priority = false,
  relevance = false,
}: {
  gift: GiftWithAuthor;
  priority?: boolean;
  relevance?: boolean;
}) {
  const href = (gift.preview ? '/preview/' : '/gifts/') + gift.id;
  const photoCount = 1 + (gift.additional_photo_paths?.length || 0);
  return (
    <article className="gift-card">
      <div className="gift-photo-wrap">
        <Link href={href} className="gift-photo" aria-label={gift.title}>
          <Image
            className={gift.photo_path === '/photos/cup.webp' ? 'photo-focal-cup' : undefined}
            src={photoUrl(gift.photo_path)}
            alt={gift.title}
            fill
            sizes="(max-width: 600px) 50vw, (max-width: 1000px) 33vw, 25vw"
            loading={priority ? 'eager' : 'lazy'}
          />
        </Link>
        <span className={'photo-tag ' + (gift.contribution_type === 'made' ? 'maker-tag' : '')}>
          {gift.preview
            ? 'Illustrative example'
            : gift.contribution_type === 'made'
              ? 'From the maker'
              : contributionLabels[gift.contribution_type]}
        </span>
        {!gift.preview && <SaveButton giftId={gift.id} saved={gift.saved || false} compact />}
      </div>
      <div className="gift-card-copy">
        <p className="source-line">
          {gift.source_name}
          {hasCommercialRelationship(gift.commercial_disclosure) && (
            <span className="disclosure-label">Commercial relationship</span>
          )}
        </p>
        <h3>
          <Link href={href}>{gift.title}</Link>
        </h3>
        <p className="gift-price">{formatPrice(gift)}</p>
        <p className="byline">
          {gift.contribution_type === 'made' ? 'Made by ' : 'Shared by '}
          {gift.profiles?.display_name || 'Gift explorer'}
        </p>
        {(Boolean(gift.additional_photo_paths?.length) || gift.video_path) && (
          <p className="field-hint">
            {photoCount} {photoCount === 1 ? 'photo' : 'photos'}
            {gift.video_path ? ' · Video' : ''}
          </p>
        )}
        {relevance && (
          <p className="relevance">
            Tagged {giftCategories(gift.interests).slice(0, 2).map(label).join(', ')}
            {gift.recipient ? `; for a ${gift.recipient}` : ''}.
          </p>
        )}
      </div>
    </article>
  );
}
