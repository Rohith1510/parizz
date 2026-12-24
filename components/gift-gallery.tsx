'use client';
import { useLayoutEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { photoUrl, videoUrl } from '@/lib/photos';
import { Icon } from './icon';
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
  const [slide, setSlide] = useState({ index: 0, previous: -1, direction: 0 });
  const [expanded, setExpanded] = useState(false);
  const [error, setError] = useState(false);
  const lastPhoto = useRef(0);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const count = photos.length + (video ? 1 : 0);
  const current = Math.min(slide.index, count - 1);
  const playing = Boolean(video) && current === photos.length;
  const limit = expanded ? photos.length : count;
  const choose = (index: number) => {
    const next = (index + limit) % limit;
    if (next === current && !error) return;
    setError(false);
    setSlide({
      index: next,
      previous: playing || lastPhoto.current === next ? -1 : lastPhoto.current,
      direction: index > current ? 1 : -1,
    });
  };
  const swipe = {
    onTouchStart: (event: React.TouchEvent) => {
      const finger = event.touches[0];
      touch.current =
        event.touches.length === 1 && limit > 1 ? { x: finger.clientX, y: finger.clientY } : null;
    },
    onTouchCancel: () => {
      touch.current = null;
    },
    onTouchEnd: (event: React.TouchEvent) => {
      const start = touch.current;
      touch.current = null;
      if (!start) return;
      const end = event.changedTouches[0];
      const dx = end.clientX - start.x;
      if (Math.abs(dx) > Math.max(40, Math.abs(end.clientY - start.y) * 1.5))
        choose(current + (dx < 0 ? 1 : -1));
    },
  };
  // Keep the last decoded photo behind the incoming one while it loads.
  const frames =
    slide.previous !== current && photos[slide.previous] ? [slide.previous, current] : [current];
  return (
    <div
      className="gift-gallery"
      role="group"
      aria-label="Gift photos and video"
      onKeyDown={(event) => {
        if (
          limit < 2 ||
          event.target instanceof HTMLVideoElement ||
          event.altKey ||
          event.ctrlKey ||
          event.metaKey
        )
          return;
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
        event.preventDefault();
        choose(current + (event.key === 'ArrowRight' ? 1 : -1));
      }}
    >
      <div className="detail-photo">
        {error ? (
          <p role="alert" className="gallery-error">
            Couldn’t load this {playing ? 'video' : 'photo'}.
            <button type="button" className="text-button" onClick={() => setError(false)}>
              Try again
            </button>
          </p>
        ) : playing ? (
          <video
            key={video}
            src={videoUrl(video!)}
            poster={photoUrl(photos[0])}
            controls
            playsInline
            preload="metadata"
            aria-label={`${title} — contributor video`}
            onError={() => setError(true)}
          />
        ) : (
          <button
            type="button"
            className="gallery-frame"
            aria-haspopup="dialog"
            aria-label={`View photo ${current + 1} full screen`}
            onClick={() => setExpanded(true)}
            {...swipe}
          >
            {frames.map((index) => (
              <Image
                key={photos[index]}
                className={photos[index] === '/photos/cup.webp' ? 'photo-focal-cup' : undefined}
                src={photoUrl(photos[index])}
                alt={index !== current ? '' : current ? `${title} — photo ${current + 1}` : title}
                data-enter={index === current && slide.direction ? slide.direction : undefined}
                onLoad={(event) => {
                  event.currentTarget.dataset.ready = 'true';
                  if (index === current) lastPhoto.current = index;
                }}
                onError={() => {
                  if (index === current) setError(true);
                }}
                fill
                sizes="(max-width: 480px) calc(100vw - 40px), (max-width: 768px) 420px, (max-width: 1180px) 36vw, 420px"
                preload={current === 0 && index === 0}
                loading={current === 0 && index === 0 ? undefined : 'eager'}
              />
            ))}
          </button>
        )}
        {count > 1 && (
          <>
            <button
              type="button"
              className="gallery-arrow gallery-prev"
              aria-label="Previous media"
              onClick={() => choose(current - 1)}
            >
              <Icon name="back" size={21} />
            </button>
            <button
              type="button"
              className="gallery-arrow gallery-next"
              aria-label="Next media"
              onClick={() => choose(current + 1)}
            >
              <Icon name="forward" size={21} />
            </button>
          </>
        )}
      </div>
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
                onClick={() => choose(index)}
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
                onClick={() => choose(photos.length)}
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
      {expanded && (
        <PhotoViewer title={title} onClose={() => setExpanded(false)}>
          <div className="gift-lightbox-stage" {...swipe}>
            <FullPhoto
              key={photos[current]}
              path={photos[current]}
              alt={`${title} — photo ${current + 1}`}
            />
          </div>
          {photos.length > 1 && (
            <div className="gift-lightbox-controls">
              <button
                type="button"
                className="btn small secondary gift-arrow"
                aria-label="Previous photo"
                onClick={() => choose(current - 1)}
              >
                <Icon name="back" />
              </button>
              <span aria-live="polite">
                Photo {current + 1} of {photos.length}
              </span>
              <button
                type="button"
                className="btn small primary gift-arrow"
                aria-label="Next photo"
                onClick={() => choose(current + 1)}
              >
                <Icon name="forward" />
              </button>
            </div>
          )}
        </PhotoViewer>
      )}
    </div>
  );
}

function PhotoViewer({
  title,
  children,
  onClose,
}: {
  title: string;
  children: React.ReactNode;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => element.close();
  }, []);
  return (
    <dialog
      className="gift-lightbox"
      ref={dialog}
      aria-label={title}
      onClose={(event) => {
        if (!event.currentTarget.open) onClose();
      }}
    >
      <div className="gift-lightbox-heading">
        <strong>{title}</strong>
        <button
          type="button"
          className="btn small secondary gift-arrow"
          aria-label="Close photo"
          onClick={() => dialog.current?.close()}
        >
          <Icon name="close" size={22} />
        </button>
      </div>
      {children}
    </dialog>
  );
}

function FullPhoto({ path, alt }: { path: string; alt: string }) {
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  if (state === 'error')
    return (
      <p role="alert" className="gallery-error">
        Couldn’t load this photo.
        <button type="button" className="text-button" onClick={() => setState('loading')}>
          Try again
        </button>
      </p>
    );
  return (
    <>
      {state === 'loading' && (
        <span className="gift-page-spinner" role="status" aria-label="Loading photo" />
      )}
      <Image
        src={photoUrl(path)}
        alt={alt}
        fill
        unoptimized
        loading="eager"
        data-ready={state === 'ready'}
        onLoad={() => setState('ready')}
        onError={() => setState('error')}
      />
    </>
  );
}
