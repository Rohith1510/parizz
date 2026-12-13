'use client';

import Image from 'next/image';
import { useEffect, useId, useRef, useState } from 'react';
import ClipLoader from 'react-spinners/ClipLoader';
import { photoUrl, videoUrl } from '@/lib/photos';
import { Icon } from './icon';
import './media-preview.css';

const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${Math.floor(seconds % 60)
    .toString()
    .padStart(2, '0')}`;

function PreviewVideo({ path }: { path: string }) {
  const player = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [duration, setDuration] = useState(0);
  const [time, setTime] = useState(0);
  const [waiting, setWaiting] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    const video = player.current;
    return () => video?.pause();
  }, []);

  async function toggle() {
    const video = player.current;
    if (!video) return;
    if (!video.paused) video.pause();
    else {
      try {
        await video.play();
      } catch {
        setError('This video cannot play here. Your attachment is still saved.');
      }
    }
  }

  return (
    <div className="media-preview-player">
      <div className="media-preview-video-stage">
        <video
          ref={player}
          src={videoUrl(path)}
          playsInline
          preload="metadata"
          aria-label="Your video preview"
          onLoadedMetadata={(event) => {
            const seconds = event.currentTarget.duration;
            setDuration(Number.isFinite(seconds) ? seconds : 0);
          }}
          onTimeUpdate={(event) => setTime(event.currentTarget.currentTime)}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onVolumeChange={(event) => setMuted(event.currentTarget.muted)}
          onWaiting={() => setWaiting(true)}
          onPlaying={() => setWaiting(false)}
          onCanPlay={() => setWaiting(false)}
          onError={() => {
            setWaiting(false);
            setError('This video cannot play here. Your attachment is still saved.');
          }}
        />
        {!error && (
          <button
            className="media-preview-video-toggle"
            type="button"
            aria-label={playing ? 'Pause video' : 'Play video'}
            onClick={() => void toggle()}
          >
            {!playing && (
              <span className="media-play-badge">
                <Icon name="play" size={24} />
              </span>
            )}
          </button>
        )}
        {waiting && !error && (
          <span className="media-preview-buffering" role="status" aria-label="Loading video">
            <ClipLoader size={32} color="var(--color-accent)" className="media-spinner" />
          </span>
        )}
        {error && (
          <p className="media-preview-playback-error" role="alert">
            {error}
          </p>
        )}
      </div>
      <div className="media-preview-video-controls" role="group" aria-label="Video playback">
        <button
          className="media-viewer-button"
          type="button"
          aria-label={playing ? 'Pause' : 'Play'}
          disabled={Boolean(error)}
          onClick={() => void toggle()}
        >
          <Icon name={playing ? 'pause' : 'play'} />
        </button>
        <input
          type="range"
          aria-label="Video position"
          aria-valuetext={`${clock(time)} of ${clock(duration)}`}
          min={0}
          max={duration || 1}
          step={0.1}
          value={Math.min(time, duration || 1)}
          disabled={!duration || Boolean(error)}
          onChange={(event) => {
            const seconds = Number(event.currentTarget.value);
            if (player.current) player.current.currentTime = seconds;
            setTime(seconds);
          }}
        />
        <span className="media-preview-time">
          {clock(time)} / {clock(duration)}
        </span>
        <button
          className="media-viewer-button"
          type="button"
          aria-label={muted ? 'Unmute video' : 'Mute video'}
          disabled={Boolean(error)}
          onClick={() => {
            if (player.current) player.current.muted = !player.current.muted;
          }}
        >
          <Icon name={muted ? 'volume-off' : 'volume'} />
        </button>
      </div>
    </div>
  );
}

export function MediaPreview({
  photos,
  video,
  initialIndex,
  onClose,
}: {
  photos: string[];
  video: string;
  initialIndex: number;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [selected, setSelected] = useState(initialIndex);
  const count = photos.length + (video ? 1 : 0);
  const isVideo = Boolean(video) && selected === photos.length;
  const position = isVideo ? 'Video' : `Photo ${selected + 1} of ${photos.length}`;
  const move = (direction: number) => setSelected((index) => (index + direction + count) % count);

  useEffect(() => {
    const element = dialog.current;
    const trigger = document.activeElement;
    const previousOverflow = document.documentElement.style.overflow;
    element?.showModal();
    document.documentElement.style.overflow = 'hidden';
    return () => {
      element?.close();
      document.documentElement.style.overflow = previousOverflow;
      if (trigger instanceof HTMLElement && trigger.isConnected)
        trigger.focus({ preventScroll: true });
    };
  }, []);

  return (
    <dialog
      ref={dialog}
      className="media-preview-dialog"
      aria-labelledby={titleId}
      onClose={() => {
        // Development remounts can deliver an earlier close event after reopening.
        if (!dialog.current?.open) onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      onKeyDown={(event) => {
        if (event.target instanceof HTMLInputElement || count < 2) return;
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
          event.preventDefault();
          move(event.key === 'ArrowLeft' ? -1 : 1);
        }
      }}
    >
      <div className="media-preview-sheet">
        <header className="media-preview-header">
          <h2 id={titleId}>Your media</h2>
          <button
            type="button"
            className="media-viewer-button"
            aria-label="Close media preview"
            onClick={onClose}
          >
            <Icon name="close" />
          </button>
        </header>
        <div className="media-preview-stage">
          {isVideo ? (
            <PreviewVideo key={video} path={video} />
          ) : (
            <Image
              key={photos[selected]}
              src={photoUrl(photos[selected])}
              alt={`Your photo ${selected + 1}`}
              fill
              sizes="(max-width: 800px) 92vw, 800px"
            />
          )}
        </div>
        <footer className="media-preview-footer">
          <p aria-live="polite">{position}</p>
          {count > 1 && (
            <div className="media-preview-navigation">
              <button
                type="button"
                className="media-viewer-button"
                aria-label="Previous attachment"
                onClick={() => move(-1)}
              >
                <Icon name="back" />
              </button>
              <span className="media-preview-counter">
                {selected + 1} / {count}
              </span>
              <button
                type="button"
                className="media-viewer-button media-preview-next"
                aria-label="Next attachment"
                onClick={() => move(1)}
              >
                <Icon name="back" />
              </button>
            </div>
          )}
        </footer>
      </div>
    </dialog>
  );
}
