import type { Language } from '@/lib/domain';
import { giftReactions } from '@/lib/gift-feedback';
import './gift-feedback.css';
type Story = { title: string; description: string; reaction: string | null };
export function GiftStory({ original, language }: { original: Story; language: Language }) {
  const reaction = giftReactions.find(({ value }) => value === original.reaction);
  return (
    <>
      <div className="story-heading" lang={language}>
        <h1>{original.title}</h1>
      </div>
      {(original.description || original.reaction) && (
        <div className="gift-story" lang={language}>
          {original.description && (
            <>
              <h2>About this find</h2>
              <p className="story-description">{original.description}</p>
            </>
          )}
          {original.reaction && (
            <blockquote>
              {reaction ? (
                <p className="gift-reaction-summary" lang="en">
                  <span className="gift-reaction-emoji" aria-hidden="true">
                    {reaction.emoji}
                  </span>
                  {reaction.label}
                </p>
              ) : (
                <p>“{original.reaction}”</p>
              )}
              <footer lang="en">The recipient’s reaction, as shared by the contributor</footer>
            </blockquote>
          )}
        </div>
      )}
    </>
  );
}
