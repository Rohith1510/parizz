import Link from 'next/link';
import type { GiftWithAuthor } from '@/lib/database.types';
import { GiftGallery } from './gift-gallery';
import { formatPrice, dateLabel } from '@/lib/domain';
import { hasCommercialRelationship } from '@/lib/gift-feedback';
import { isGoogleMapsLink } from '@/lib/shop-links';
import { ShopMark } from './shop-mark';
import { GiftStory } from './gift-story';
import { SaveButton, ShareButton, ReportForm } from './gift-controls';
import { Icon } from './icon';
import { GiftDetailToolbar } from './gift-detail-toolbar';
import './gift-detail.css';
export function GiftDetail({
  gift,
  owner = false,
}: {
  gift: Omit<GiftWithAuthor, 'submission_key' | 'content_version'>;
  owner?: boolean;
}) {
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
        <div className="detail-summary">
          {gift.moderation_status !== 'published' && (
            <p className="form-notice">
              This find is {gift.moderation_status}. Only you and administrators can see it.
            </p>
          )}
          <h1 lang={gift.original_language}>{gift.title}</h1>
          <dl className="gift-offer">
            <div>
              <dt className="visually-hidden">Price</dt>
              <dd>
                <strong>{formatPrice(gift)}</strong>
                {gift.price_paise !== null && (
                  <small>
                    {gift.price_context === 'maker' ? 'Updated' : 'Recorded'}{' '}
                    <time dateTime={gift.price_recorded_at}>
                      {dateLabel(gift.price_recorded_at)}
                    </time>
                  </small>
                )}
              </dd>
            </div>
            <div>
              <dt>{gift.contribution_type === 'made' ? 'Maker' : 'Found at'}</dt>
              <dd className="gift-source">
                <ShopMark
                  url={gift.source_url}
                  maker={gift.contribution_type === 'made'}
                  size={20}
                />
                {gift.source_name}
              </dd>
            </div>
          </dl>
        </div>
        <div className="detail-visual">
          <GiftGallery
            title={gift.title}
            photos={[gift.photo_path, ...(gift.additional_photo_paths || [])]}
            video={gift.video_path}
          />
        </div>
        <div className="detail-content">
          {!gift.preview && commercial && (
            <p className="commercial-note">
              <strong>Contributor disclosure</strong> “{gift.commercial_disclosure}”
            </p>
          )}
          <div className="detail-actions">
            {gift.preview ? (
              <Link href="/discover" className="btn primary">
                Browse all gifts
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
          {!gift.preview && !gift.source_url && (
            <p className="seller-note">No shop or contact link was shared for this gift.</p>
          )}
          <GiftStory gift={gift} />
          {!gift.preview && !commercial && (
            <p className="seller-note">
              {gift.commercial_disclosure
                ? 'The contributor declared no commercial relationship.'
                : 'The contributor hasn’t provided a disclosure.'}
            </p>
          )}
          {!gift.preview && (
            <ReportForm giftId={gift.id} hasSourceLink={Boolean(gift.source_url)} />
          )}
        </div>
      </div>
    </div>
  );
}
