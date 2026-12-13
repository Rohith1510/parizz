import Link from 'next/link';
import type { GiftWithAuthor } from '@/lib/database.types';
import { GiftGallery } from './gift-gallery';
import { formatPrice, dateLabel, label, contributionLabels, filterUrl } from '@/lib/domain';
import { giftCategories } from '@/lib/gift-categories';
import { hasCommercialRelationship, noCommercialRelationship } from '@/lib/gift-feedback';
import { isGoogleMapsLink } from '@/lib/shop-links';
import { GiftStory } from './gift-story';
import { SaveButton, ShareButton, ReportForm } from './gift-controls';
import { Icon } from './icon';
import { GiftDetailToolbar } from './gift-detail-toolbar';
export function GiftDetail({ gift, owner = false }: { gift: GiftWithAuthor; owner?: boolean }) {
  const maps = isGoogleMapsLink(gift.source_url);
  const commercial = hasCommercialRelationship(gift.commercial_disclosure);
  return (
    <div className="container page detail-page">
      <GiftDetailToolbar id={gift.id} owner={owner} preview={gift.preview} />
      {gift.preview && (
        <p className="preview-notice">
          Illustrative example. The story, contributor and price demonstrate the interface. This is
          not a published gift or seller listing.
        </p>
      )}
      <div className="detail-grid">
        <div className="detail-visual">
          <GiftGallery
            title={gift.title}
            photos={[gift.photo_path, ...(gift.additional_photo_paths || [])]}
            video={gift.video_path}
          />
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
                {gift.price_paise !== null && (
                  <small>
                    {gift.price_context === 'maker' ? 'Updated' : 'Recorded'}{' '}
                    {dateLabel(gift.price_recorded_at)}
                  </small>
                )}
              </dd>
            </div>
            <div>
              <dt>{gift.contribution_type === 'made' ? 'Maker' : 'Found at'}</dt>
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
            {giftCategories(gift.interests).map((interest) => (
              <Link href={filterUrl({ interest })} className="tag" key={interest}>
                {label(interest)}
              </Link>
            ))}
          </div>
          {!gift.preview && (
            <div className="commercial-note">
              <strong>Commercial disclosure</strong>
              <p>
                {gift.commercial_disclosure === noCommercialRelationship
                  ? 'The contributor declared no commercial relationship.'
                  : gift.commercial_disclosure || 'The contributor hasn’t provided a disclosure.'}
              </p>
            </div>
          )}
          <div className="detail-actions">
            {gift.preview ? (
              <Link href="/discover" className="btn primary">
                Explore real discoveries
              </Link>
            ) : (
              gift.source_url && (
                <a
                  href={'/go/' + gift.id}
                  target="_blank"
                  rel={'noopener noreferrer' + (commercial ? ' sponsored' : '')}
                  className="btn primary"
                >
                  {maps
                    ? 'Open in Google Maps'
                    : gift.contribution_type === 'made'
                      ? 'Visit the maker'
                      : 'Visit ' + gift.source_name}
                  <Icon name="external" size={17} />
                </a>
              )
            )}
            {!gift.preview && <SaveButton giftId={gift.id} saved={gift.saved || false} />}
            <ShareButton />
          </div>
          {!gift.preview && gift.source_url && !maps && (
            <p className="seller-note">Check availability and current prices with the seller.</p>
          )}
          {!gift.preview && (
            <ReportForm giftId={gift.id} hasSourceLink={Boolean(gift.source_url)} />
          )}
        </div>
      </div>
    </div>
  );
}
