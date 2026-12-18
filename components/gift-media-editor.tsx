'use client';

import Image from 'next/image';
import { useEffect, useId, useRef, useState } from 'react';
import { photoUrl, videoUrl } from '@/lib/photos';
import { MAX_PHOTOS, MAX_VIDEO_BYTES, MEDIA_ACCEPT, isVideoFile } from '@/lib/media';
import { Icon } from './icon';
import ClipLoader from 'react-spinners/ClipLoader';
import { RequiredMark } from './required-mark';
import { MediaPreview } from './media-preview';
import './gift-media.css';

// Leave headroom for multipart headers within the hosting function's ingress limit.
async function uploadablePhoto(file: File): Promise<Blob> {
  if (file.size <= 4_000_000) return file;
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Choose a smaller photo and try again.');
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(
        (blob) =>
          blob && blob.size <= 4_000_000
            ? resolve(blob)
            : reject(new Error('Choose a smaller photo and try again.')),
        'image/webp',
        0.88,
      ),
    );
  } finally {
    bitmap.close();
  }
}

export function GiftMediaEditor({
  photos,
  video,
  emptyPrompt,
  preview,
  disabled,
  onPhotos,
  onVideo,
  onUploading,
}: {
  photos: string[];
  video: string;
  emptyPrompt: string;
  preview: boolean;
  disabled: boolean;
  onPhotos: (paths: string[]) => void;
  onVideo: (path: string) => void;
  onUploading: (busy: boolean) => void;
}) {
  const mediaInput = useRef<HTMLInputElement>(null);
  const locked = useRef(false);
  const objectUrls = useRef(new Set<string>());
  useEffect(() => {
    const urls = objectUrls.current;
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);
  const localUrl = (file: File) => {
    const url = URL.createObjectURL(file);
    objectUrls.current.add(url);
    return url;
  };
  const [previewNotice, setPreviewNotice] = useState('');
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [expanded, setExpanded] = useState(false);
  const [videoPreviewError, setVideoPreviewError] = useState(false);
  const [previewIndex, setPreviewIndex] = useState<number | null>(null);
  const attachmentListId = useId();
  const attachmentCount = photos.length + (video ? 1 : 0);
  const busy = disabled || Boolean(status);
  const full = photos.length >= MAX_PHOTOS && Boolean(video);

  async function uploadMedia(files: File[]) {
    if (!files.length || locked.current || disabled) return;
    setError('');
    const images = files.filter((file) =>
      ['image/jpeg', 'image/png', 'image/webp'].includes(file.type),
    );
    const clips = files.filter((file) => !images.includes(file) && isVideoFile(file));
    if (images.length + clips.length !== files.length) {
      setError('Choose JPEG, PNG or WebP photos, or a video.');
      return;
    }
    if (images.length + photos.length > MAX_PHOTOS) {
      setError('Choose up to 5 photos in total.');
      return;
    }
    if (clips.length + (video ? 1 : 0) > 1) {
      setError(
        video ? 'Remove your current video before adding another.' : 'Choose just one video.',
      );
      return;
    }
    if (images.some((file) => !file.size || file.size > 8 * 1024 * 1024)) {
      setError('Choose a JPEG, PNG or WebP under 8 MB.');
      return;
    }
    if (clips.some((file) => !file.size || file.size > MAX_VIDEO_BYTES)) {
      setError('Choose a video under 20 MB, up to 30 seconds.');
      return;
    }
    if (preview) {
      if (images.length) onPhotos([...photos, ...images.map(localUrl)]);
      if (clips.length) {
        setVideoPreviewError(false);
        onVideo(localUrl(clips[0]));
      }
      setPreviewNotice('Preview only: files stay in your browser.');
      return;
    }
    locked.current = true;
    onUploading(true);
    setStatus('Preparing your media…');
    const next = [...photos];
    try {
      for (const [index, file] of images.entries()) {
        setStatus(`Uploading photo ${index + 1} of ${images.length}…`);
        const body = new FormData();
        body.append('photo', await uploadablePhoto(file), file.name);
        const response = await fetch('/api/photos', {
          method: 'POST',
          body,
          signal: AbortSignal.timeout(60000),
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'Photo upload failed.');
        next.push(result.path);
        onPhotos([...next]);
      }
      if (clips.length) await uploadVideo(clips[0]);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : 'Upload failed. Your completed uploads and story are still here. Choose the remaining files to retry.',
      );
    } finally {
      locked.current = false;
      setStatus('');
      onUploading(false);
    }
  }

  async function uploadVideo(file: File) {
    setStatus('Preparing video…');
    const prepare = await fetch('/api/videos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'prepare',
        bytes: file.size,
        type: file.type.toLowerCase().startsWith('video/') ? file.type : 'application/octet-stream',
      }),
      signal: AbortSignal.timeout(60000),
    });
    const upload = await prepare.json();
    if (!prepare.ok) throw new Error(upload.error || 'Could not prepare the video.');
    setStatus('Uploading video…');
    const response = await fetch(upload.signedUrl, {
      method: 'PUT',
      headers: {
        'Content-Type': upload.contentType,
        'x-upsert': 'false',
        'cache-control': 'max-age=31536000',
      },
      body: file,
      signal: AbortSignal.timeout(120000),
    });
    if (!response.ok) throw new Error('Video upload interrupted. Choose it again to retry.');
    setStatus('Checking and preparing video…');
    const checked = await fetch('/api/videos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'complete', path: upload.path }),
      signal: AbortSignal.timeout(180000),
    });
    const result = await checked.json();
    if (!checked.ok) throw new Error(result.error || 'The video could not be checked.');
    setVideoPreviewError(false);
    onVideo(result.path);
  }

  return (
    <section className="photo-field" aria-label="Find attachments" aria-busy={Boolean(status)}>
      <label htmlFor="media">
        <span>
          Photos and video <RequiredMark />
        </span>
      </label>
      <p className="field-hint">The first photo is your cover.</p>
      <div className={'upload-area ' + (photos.length ? 'has-photo' : '')}>
        {photos.length ? (
          <button
            type="button"
            className="media-preview-trigger media-cover-preview"
            aria-label="Preview cover photo"
            disabled={busy}
            onClick={() => setPreviewIndex(0)}
          >
            <Image
              src={photoUrl(photos[0])}
              alt="Your cover photograph"
              fill
              sizes="(max-width: 768px) 100vw, 35vw"
            />
          </button>
        ) : (
          <>
            <Icon name="plus" size={30} />
            <p>{emptyPrompt}</p>
          </>
        )}
        <input
          ref={mediaInput}
          id="media"
          name="media"
          type="file"
          aria-label="Photos and video"
          aria-required="true"
          multiple
          className={photos.length ? 'media-file-input-hidden' : undefined}
          tabIndex={photos.length ? -1 : undefined}
          accept={MEDIA_ACCEPT}
          disabled={busy || full}
          aria-describedby="media-limits media-help media-error"
          onChange={(event) => {
            const files = Array.from(event.currentTarget.files || []);
            event.currentTarget.value = '';
            void uploadMedia(files);
          }}
        />
        {status && (
          <div className="media-upload-overlay" aria-hidden="true">
            <span className="media-spinner-badge">
              <ClipLoader size={30} color="var(--color-ink)" className="media-spinner" />
            </span>
            <span>Adding your find…</span>
          </div>
        )}
      </div>
      {(photos.length > 0 || video) && (
        <ol id={attachmentListId} className="media-editor-photos" aria-label="Your attachments">
          {(expanded ? photos : photos.slice(0, 3)).map((path, index) => (
            <li key={path}>
              <div className="media-thumb">
                <button
                  type="button"
                  className="media-preview-trigger"
                  aria-label={`Preview photo ${index + 1}`}
                  disabled={busy}
                  onClick={() => setPreviewIndex(index)}
                >
                  <Image src={photoUrl(path)} alt={`Photo ${index + 1}`} fill sizes="120px" />
                </button>
                <button
                  type="button"
                  className="media-remove"
                  disabled={busy}
                  aria-label={`Remove photo ${index + 1}`}
                  title={`Remove photo ${index + 1}`}
                  onClick={() => onPhotos(photos.filter((p) => p !== path))}
                >
                  <Icon name="close" size={16} />
                </button>
              </div>
              <button
                type="button"
                className={'media-cover-chip' + (index === 0 ? ' is-cover' : '')}
                disabled={busy}
                aria-pressed={index === 0}
                onClick={() => {
                  if (index !== 0) onPhotos([path, ...photos.filter((p) => p !== path)]);
                }}
              >
                <span className="media-cover-content">
                  {index === 0 && <Icon name="check" size={14} />}
                  {index === 0 ? 'Cover' : 'Make cover'}
                </span>
              </button>
            </li>
          ))}
          {video && (expanded || photos.length < 3) && (
            <li>
              <div className="media-thumb">
                <button
                  type="button"
                  className="media-preview-trigger media-video-preview"
                  aria-label="Preview your video"
                  disabled={busy}
                  onClick={() => setPreviewIndex(photos.length)}
                >
                  <video
                    src={videoUrl(video)}
                    muted
                    playsInline
                    preload="metadata"
                    aria-label="Your uploaded video"
                    onError={() => setVideoPreviewError(true)}
                  />
                  <span className="media-play-badge">
                    <Icon name="play" size={22} />
                  </span>
                </button>
                <button
                  type="button"
                  className="media-remove"
                  disabled={busy}
                  aria-label="Remove video"
                  title="Remove video"
                  onClick={() => onVideo('')}
                >
                  <Icon name="close" size={16} />
                </button>
              </div>
              <span className="media-type-label">Video</span>
              {videoPreviewError && (
                <p className="field-hint">
                  Preview isn’t available in this browser. Your video is still attached.
                </p>
              )}
            </li>
          )}
        </ol>
      )}
      {attachmentCount > 3 && (
        <button
          type="button"
          className="media-expand"
          aria-expanded={expanded}
          aria-controls={attachmentListId}
          onClick={() => setExpanded((shown) => !shown)}
        >
          {expanded ? 'Show fewer' : `Show all ${attachmentCount}`}
          <Icon name="chevron" size={18} />
        </button>
      )}
      <div className="photo-action">
        <button
          type="button"
          className="btn secondary small"
          disabled={busy || full}
          onClick={() => mediaInput.current?.click()}
        >
          Add photos or video
        </button>
        <span className="field-hint" aria-live="polite">
          {photos.length} of 5 photos · {video ? 1 : 0} of 1 video
        </span>
      </div>
      <details className="media-guidelines">
        <summary>File guidelines</summary>
        <p id="media-limits" className="field-hint">
          JPEG, PNG or WebP up to 8 MB. Video up to 30 seconds / 20 MB. We handle the format.
        </p>
        <p id="media-help" className="field-hint">
          Include one photo. Only share media you can publish publicly. We resize photos for you.
        </p>
      </details>
      <div role="status" aria-live="polite" aria-atomic="true" className="media-upload-status">
        {status && (
          <>
            <ClipLoader
              size={18}
              color="var(--color-ink)"
              className="media-spinner"
              aria-hidden="true"
            />
            <span>{status}</span>
          </>
        )}
      </div>
      {previewNotice && <p className="form-notice">{previewNotice}</p>}
      <p id="media-error" role="alert" className="field-error">
        {error}
      </p>
      {previewIndex !== null && (
        <MediaPreview
          photos={photos}
          video={video}
          initialIndex={previewIndex}
          onClose={() => setPreviewIndex(null)}
        />
      )}
    </section>
  );
}
