import type { Language } from '@/lib/domain';
type Story = { title: string; description: string; reaction: string | null };
export function GiftStory({ original, language }: { original: Story; language: Language }) {
  return (
    <>
      <div className="story-heading" lang={language}>
        <h1>{original.title}</h1>
      </div>
      <div className="gift-story" lang={language}>
        <h2>Why this one?</h2>
        <p className="story-description">{original.description}</p>
        {original.reaction && (
          <blockquote>
            <p>“{original.reaction}”</p>
            <footer>The recipient’s reaction, as shared by the contributor</footer>
          </blockquote>
        )}
      </div>
    </>
  );
}
