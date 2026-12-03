import Image from 'next/image';
import Link from 'next/link';
import type { GiftWithAuthor } from '@/lib/database.types';
import { photoUrl } from '@/lib/photos';
import { formatPrice, dateLabel, label, contributionLabels, filterUrl } from '@/lib/domain';
import { GiftStory } from './gift-story';
import { SaveButton, ShareButton, ReportForm } from './gift-controls';
import { Icon } from './icon';
export function GiftDetail({ gift, owner = false }: { gift: GiftWithAuthor; owner?: boolean }) {
  return (
    <div className="container page detail-page">
      <Link className="text-link back-link" href={gift.preview ? '/preview' : '/discover'}>
        <Icon name="back" size={17} />
        Back to {gift.preview ? 'preview' : 'discoveries'}
      </Link>
      {gift.preview && (
        <p className="preview-notice">
          Illustrative example. The story, contributor and price demonstrate the interface. This is
          not a published gift or seller listing.
        </p>
      )}
      <div className="detail-grid">
        <div className="detail-visual">
          <div className="detail-photo">
            <Image
              className={gift.photo_path === '/photos/cup.webp' ? 'photo-focal-cup' : undefined}
              src={photoUrl(gift.photo_path)}
              alt={gift.title}
              fill
              sizes="(max-width: 768px) 100vw, 50vw"
              loading="eager"
              fetchPriority="high"
            />
          </div>
          <p className="photo-caption">
            {gift.preview
              ? 'Editorial photograph; not a product listing.'
              : gift.contribution_type === 'made'
                ? 'A photograph shared by the maker.'
                : 'A photograph shared by the contributor.'}
          </p>
        </div>
        <div className="detail-content">
          <div className="detail-byline">
            <span
              className={'contribution-label ' + (gift.contribution_type === 'made' ? 'made' : '')}
            >
              {contributionLabels[gift.contribution_type]}
              {gift.contribution_type === 'made' ? ' (maker post)' : ''}
            </span>
            <span>{gift.profiles?.display_name || 'Gift explorer'}</span>
          </div>
          {gift.moderation_status !== 'published' && (
            <p className="form-notice">
              This find is {gift.moderation_status}. Only you and administrators can see it.
            </p>
          )}
          <GiftStory
            original={{ title: gift.title, description: gift.description, reaction: gift.reaction }}
            language={gift.original_language}
          />
          <dl className="gift-facts">
            <div>
              <dt>Price</dt>
              <dd>
                {formatPrice(gift)}
                <small>
                  {gift.price_context === 'maker' ? 'Updated' : 'Recorded'}{' '}
                  {dateLabel(gift.price_recorded_at)}
                  {gift.price_paise !== null
                    ? ' — check delivery and today’s price with the seller.'
                    : ''}
                </small>
              </dd>
            </div>
            <div>
              <dt>{gift.contribution_type === 'made' ? 'Maker’s shop' : 'Found at'}</dt>
              <dd>{gift.source_name}</dd>
            </div>
            {gift.recipient && (
              <div>
                <dt>{gift.contribution_type === 'gifted' ? 'Gifted to' : 'For'}</dt>
                <dd>{label(gift.recipient)}</dd>
              </div>
            )}
            {gift.occasion && (
              <div>
                <dt>Occasion</dt>
                <dd>{label(gift.occasion)}</dd>
              </div>
            )}
          </dl>
          <div className="interest-tags">
            {gift.interests.map((interest) => (
              <Link
                href={filterUrl({ interest: interest as 'art' })}
                className="tag"
                key={interest}
              >
                {label(interest)}
              </Link>
            ))}
          </div>
          {gift.commercial_disclosure && (
            <div className="commercial-note">
              <strong>Commercial relationship disclosed</strong>
              <p>{gift.commercial_disclosure}</p>
            </div>
          )}
          <div className="detail-actions">
            {gift.preview ? (
              <Link href="/discover" className="btn primary">
                Explore real discoveries
              </Link>
            ) : (
              <a
                href={'/go/' + gift.id}
                target="_blank"
                rel={'noopener noreferrer' + (gift.commercial_disclosure ? ' sponsored' : '')}
                className="btn primary"
              >
                {gift.contribution_type === 'made'
                  ? 'Visit the maker'
                  : 'Visit ' + gift.source_name}
                <Icon name="external" size={17} />
              </a>
            )}
            {!gift.preview && <SaveButton giftId={gift.id} saved={gift.saved || false} />}
            <ShareButton />
          </div>
          {!gift.preview && (
            <p className="seller-note">
              You’ll buy directly from the seller. Parizz doesn’t take payments.
            </p>
          )}
          {owner && (
            <Link className="text-link" href={'/gifts/' + gift.id + '/edit'}>
              Edit your find
            </Link>
          )}
          {!gift.preview && <ReportForm giftId={gift.id} />}
        </div>
      </div>
    </div>
  );
}
