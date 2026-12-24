import Image from 'next/image';
import Link from 'next/link';
import type { GiftCardData } from '@/lib/database.types';
import { formatPrice, contributionLabels, label } from '@/lib/domain';
import { giftCategories } from '@/lib/gift-categories';
import { hasCommercialRelationship } from '@/lib/gift-feedback';
import { photoUrl } from '@/lib/photos';
import { SaveButton } from './gift-controls';
import { ShopMark } from './shop-mark';
import { Icon } from './icon';
export function GiftCard({
  gift,
  priority = false,
  relevance = false,
  appended = false,
  onSavedChange,
}: {
  gift: GiftCardData;
  priority?: boolean;
  relevance?: boolean;
  appended?: boolean;
  onSavedChange?: (id: string, saved: boolean) => void;
}) {
  const href = (gift.preview ? '/preview/' : '/gifts/') + gift.id;
  const photoCount = 1 + (gift.additional_photo_paths?.length || 0);
  return (
    <article className="gift-card" data-appended={appended || undefined}>
      <div className="gift-photo-wrap">
        <div className="gift-photo">
          <Image
            className={gift.photo_path === '/photos/cup.webp' ? 'photo-focal-cup' : undefined}
            src={photoUrl(gift.photo_path)}
            alt={gift.title}
            fill
            sizes="(max-width: 600px) 50vw, (max-width: 1000px) 33vw, 25vw"
            loading={priority ? 'eager' : 'lazy'}
          />
        </div>
        {(photoCount > 1 || gift.video_path) && (
          <span className="media-count">
            <Icon name="photos" size={15} />
            {photoCount}
            <span className="visually-hidden">{photoCount === 1 ? ' photo' : ' photos'}</span>
            {gift.video_path && (
              <>
                <Icon name="play" size={14} />
                <span className="visually-hidden"> and video</span>
              </>
            )}
          </span>
        )}
        <span className={'photo-tag ' + (gift.contribution_type === 'made' ? 'maker-tag' : '')}>
          {gift.preview
            ? 'Illustrative example'
            : gift.contribution_type === 'made'
              ? 'From the maker'
              : contributionLabels[gift.contribution_type]}
        </span>
        {!gift.preview && (
          <SaveButton
            giftId={gift.id}
            saved={gift.saved || false}
            compact
            onSavedChange={onSavedChange}
          />
        )}
      </div>
      <div className="gift-card-copy">
        <p className="source-line">
          <ShopMark url={gift.source_url} maker={gift.contribution_type === 'made'} />
          {gift.source_name}
          {hasCommercialRelationship(gift.commercial_disclosure) && (
            <span className="disclosure-label">Commercial relationship</span>
          )}
        </p>
        <h3>
          <Link href={href} prefetch={false}>
            {gift.title}
          </Link>
        </h3>
        <p className="gift-price">{formatPrice(gift)}</p>
        <p className="byline">
          {gift.contribution_type === 'made' ? 'Made by ' : 'Shared by '}
          {gift.profiles?.display_name || 'Gift explorer'}
        </p>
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
