'use client';
import { useState } from 'react';
import Image from 'next/image';
import { photoUrl, videoUrl } from '@/lib/photos';
import './gift-media.css';

export function GiftGallery({
  photos,
  video,
  title,
}: {
  photos: string[];
  video?: string | null;
  title: string;
}) {
  const [selected, setSelected] = useState(0);
  const [videoError, setVideoError] = useState(false);
  const count = photos.length + (video ? 1 : 0);
  const current = Math.min(selected, Math.max(0, count - 1));
  const playing = Boolean(video) && current === photos.length;
  return (
    <div className="gift-gallery" aria-label="Gift photos and video">
      <div className="detail-photo">
        {playing ? (
          <video
            key={video}
            src={videoUrl(video!)}
            poster={photoUrl(photos[0])}
            controls
            playsInline
            preload="metadata"
            aria-label={`${title} — contributor video`}
            onError={() => setVideoError(true)}
          />
        ) : (
          <Image
            key={photos[current]}
            className={photos[current] === '/photos/cup.webp' ? 'photo-focal-cup' : undefined}
            src={photoUrl(photos[current])}
            alt={current ? `${title} — photo ${current + 1}` : title}
            fill
            sizes="(max-width: 480px) calc(100vw - 40px), (max-width: 768px) 420px, (max-width: 1180px) 36vw, 420px"
            loading={current === 0 ? 'eager' : undefined}
            fetchPriority={current === 0 ? 'high' : undefined}
          />
        )}
      </div>
      {playing && videoError && (
        <p role="alert" className="field-error">
          This video could not load. Try another photo or retry later.
        </p>
      )}
      {count > 1 && (
        <>
          <p className="field-hint gallery-position" aria-live="polite">
            {playing ? 'Video' : `Photo ${current + 1} of ${photos.length}`}
          </p>
          <div className="gallery-thumbnails" role="group" aria-label="Choose a photo or video">
            {photos.map((path, index) => (
              <button
                key={path}
                type="button"
                aria-label={`View photo ${index + 1} of ${photos.length}`}
                aria-pressed={current === index}
                onClick={() => setSelected(index)}
              >
                <Image src={photoUrl(path)} alt="" fill sizes="72px" />
              </button>
            ))}
            {video && (
              <button
                type="button"
                className="gallery-video-thumb"
                aria-label="Watch the short video"
                aria-pressed={playing}
                onClick={() => {
                  setVideoError(false);
                  setSelected(photos.length);
                }}
              >
                <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
                  <path d="m6 3 11 7-11 7Z" fill="currentColor" />
                </svg>
                <span>Video</span>
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
