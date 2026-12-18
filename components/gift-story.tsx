import Link from 'next/link';
import type { GiftWithAuthor } from '@/lib/database.types';
import { contributionLabels, filterUrl, label } from '@/lib/domain';
import { collections } from '@/lib/gifts/collections';
import { giftCategories } from '@/lib/gift-categories';
import { giftReactions } from '@/lib/gift-feedback';
import './gift-feedback.css';

export function GiftStory({
  gift,
}: {
  gift: Omit<GiftWithAuthor, 'submission_key' | 'content_version'>;
}) {
  const occasionGuide = collections.find(
    (guide) =>
      'occasion' in guide.filters &&
      guide.filters.occasion === gift.occasion &&
      !('budget' in guide.filters),
  );
  const reaction = giftReactions.find(({ value }) => value === gift.reaction);
  const maker = gift.contribution_type === 'made';
  const name = gift.profiles?.display_name || 'Gift explorer';
  return (
    <div className="gift-story">
      {gift.description && (
        <>
          <h2>About this find</h2>
          <p className="story-description" lang={gift.original_language}>
            {gift.description}
          </p>
        </>
      )}
      <div className="interest-tags">
        {giftCategories(gift.interests).map((interest) => (
          <Link href={filterUrl({ interest })} className="tag" key={interest}>
            {label(interest)}
          </Link>
        ))}
      </div>
      <div className="detail-byline">
        <span className={'contribution-label' + (maker ? ' made' : '')}>
          {contributionLabels[gift.contribution_type]}
        </span>
        <span>
          {maker ? 'Shared by the maker, ' : 'Shared by '}
          {name}
        </span>
      </div>
      {(gift.recipient || gift.occasion || gift.reaction) && (
        <dl className="gift-context">
          {gift.recipient && (
            <div>
              <dt>{gift.contribution_type === 'gifted' ? 'Gifted to' : 'For'}</dt>
              <dd>{label(gift.recipient)}</dd>
            </div>
          )}
          {gift.occasion && (
            <div>
              <dt>Occasion</dt>
              <dd>
                {occasionGuide ? (
                  <Link prefetch={false} href={'/collections/' + occasionGuide.slug}>
                    {gift.occasion === 'secret-santa' ? 'Secret Santa' : label(gift.occasion)}
                  </Link>
                ) : (
                  label(gift.occasion)
                )}
              </dd>
            </div>
          )}
          {gift.reaction && (
            <div>
              <dt>Recipient’s reaction</dt>
              {reaction ? (
                <dd className="gift-reaction-summary">
                  <span className="gift-reaction-emoji" aria-hidden="true">
                    {reaction.emoji}
                  </span>
                  {reaction.label}
                </dd>
              ) : (
                <dd lang={gift.original_language}>“{gift.reaction}”</dd>
              )}
            </div>
          )}
        </dl>
      )}
    </div>
  );
}
