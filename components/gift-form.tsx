'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import type { Gift } from '@/lib/database.types';
import {
  contributionLabels,
  interests,
  recipients,
  occasions,
  label,
  sourceFor,
  giftInput,
} from '@/lib/domain';
import { publishGift } from '@/lib/gifts/actions';
import { photoUrl } from '@/lib/photos';
import { Icon } from './icon';
export function GiftForm({ gift, preview = false }: { gift?: Gift; preview?: boolean }) {
  const router = useRouter();
  const [values, setValues] = useState(() => ({
    submission_key: gift?.submission_key || '',
    contribution_type: gift?.contribution_type || 'found',
    title: gift?.title || '',
    description: gift?.description || '',
    original_language: gift?.original_language || 'en',
    price:
      gift?.price_paise === null || gift?.price_paise === undefined
        ? ''
        : String(gift.price_paise / 100),
    price_recorded_at:
      gift?.price_recorded_at ||
      new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Kolkata',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).format(new Date()),
    source_name: gift?.source_name || '',
    source_url: gift?.source_url || '',
    photo_path: gift?.photo_path || '',
    recipient: gift?.recipient || '',
    occasion: gift?.occasion || '',
    interests: gift?.interests || ([] as string[]),
    reaction: gift?.reaction || '',
    commercial_disclosure: gift?.commercial_disclosure || '',
  }));
  const [disclosed, setDisclosed] = useState(Boolean(gift?.commercial_disclosure)),
    [error, setError] = useState(''),
    [uploadError, setUploadError] = useState(''),
    [uploading, setUploading] = useState(false),
    [pending, start] = useTransition();
  const fileInput = useRef<HTMLInputElement>(null);
  const update = (field: string, value: string) => setValues((v) => ({ ...v, [field]: value }));
  async function upload(file: File | undefined) {
    if (!file) return;
    setUploadError('');
    if (
      file.size > 8 * 1024 * 1024 ||
      !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)
    ) {
      setUploadError('Choose a JPEG, PNG or WebP under 8 MB.');
      return;
    }
    if (preview) {
      setUploadError('This preview cannot upload photos. Sign in to share a real find.');
      return;
    }
    setUploading(true);
    try {
      const body = new FormData();
      body.append('photo', file);
      const response = await fetch('/api/photos', { method: 'POST', body });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      update('photo_path', data.path);
    } catch (error) {
      setUploadError(
        error instanceof Error ? error.message : 'Upload failed. Choose your photo again to retry.',
      );
    } finally {
      setUploading(false);
    }
  }
  return (
    <form
      className="gift-form"
      onSubmit={(event) => {
        event.preventDefault();
        setError('');
        if (preview) {
          setError('This is a form preview. Sign in to publish a real find.');
          return;
        }
        const input = {
          ...values,
          submission_key: values.submission_key || crypto.randomUUID(),
          commercial_disclosure: disclosed ? values.commercial_disclosure : '',
        };
        setValues(input);
        const parsed = giftInput.safeParse(input);
        if (!parsed.success) {
          setError(
            parsed.error.issues
              .map((i) => `${i.path.join(' ')}: ${i.message}`)
              .slice(0, 3)
              .join(' '),
          );
          return;
        }
        start(async () => {
          try {
            const result = await publishGift(input, gift?.id);
            if (result.error) setError(result.error);
            else if (result.id) {
              router.push('/gifts/' + result.id);
              router.refresh();
            }
          } catch {
            setError('Connection interrupted. Your input is still here. Please retry.');
          }
        });
      }}
    >
      <fieldset className="contribution-choice">
        <legend>What’s the story?</legend>
        <div className="contribution-options">
          {Object.entries(contributionLabels).map(([value, text]) => (
            <label className="choice" key={value}>
              <input
                type="radio"
                name="contribution_type"
                checked={values.contribution_type === value}
                onChange={() => update('contribution_type', value)}
                value={value}
              />
              <span>{text}</span>
            </label>
          ))}
        </div>
        <p className="field-hint">
          {values.contribution_type === 'made'
            ? 'Lovely. Your post will clearly say you’re the maker.'
            : values.contribution_type === 'gifted'
              ? 'A real gift, with a story to pass along.'
              : 'An interesting find. No first-hand gifting experience needed.'}
        </p>
      </fieldset>
      <div className="form-columns">
        <section className="photo-field">
          <label htmlFor="photo">A photo of the find</label>
          <div className={'upload-area ' + (values.photo_path ? 'has-photo' : '')}>
            {values.photo_path ? (
              <Image
                src={photoUrl(values.photo_path)}
                alt="Your gift photograph"
                fill
                sizes="(max-width: 768px) 100vw, 35vw"
              />
            ) : (
              <>
                <Icon name="plus" size={30} />
                <p>A good photo tells half the story.</p>
                <span>JPEG, PNG or WebP, up to 8 MB</span>
              </>
            )}
            <input
              ref={fileInput}
              id="photo"
              name="photo"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              disabled={uploading || pending}
              aria-describedby="photo-help photo-error"
              onChange={(e) => {
                const file = e.currentTarget.files?.[0];
                e.currentTarget.value = '';
                void upload(file);
              }}
            />
          </div>
          <div className="photo-action">
            <button
              className="btn secondary small"
              type="button"
              disabled={uploading || pending}
              onClick={() => fileInput.current?.click()}
            >
              {uploading
                ? 'Preparing photo…'
                : values.photo_path
                  ? 'Change photo'
                  : 'Choose a photo'}
            </button>
            {values.photo_path && (
              <span className="upload-ready">
                <Icon name="check" size={15} />
                Photo ready
              </span>
            )}
          </div>
          <p id="photo-help" className="field-hint">
            Use your own photo, or one you have permission to share. We resize it for you.
          </p>
          <p id="photo-error" role="alert" className="field-error">
            {uploadError}
          </p>
        </section>
        <section className="form-fields">
          <label htmlFor="title">
            What did you find?
            <input
              id="title"
              name="title"
              value={values.title}
              onChange={(e) => update('title', e.target.value)}
              placeholder="A tiny ceramic home for their morning coffee"
              minLength={3}
              maxLength={100}
              required
            />
          </label>
          <label htmlFor="source_url">
            Product or public shop link
            <input
              type="url"
              id="source_url"
              name="source_url"
              value={values.source_url}
              onChange={(e) => {
                const url = e.target.value;
                update('source_url', url);
                try {
                  const derived = sourceFor(url, values.source_name);
                  if (['Amazon', 'Flipkart', 'Meesho'].includes(derived))
                    update('source_name', derived);
                } catch {}
              }}
              placeholder="https://…"
              maxLength={2048}
              required
            />
            <span className="field-hint">
              Short shopping links and public Instagram shop links work too.
            </span>
          </label>
          <label htmlFor="source_name">
            {values.contribution_type === 'made'
              ? 'Your maker or shop name'
              : 'Shop or source name'}
            <input
              id="source_name"
              name="source_name"
              value={values.source_name}
              onChange={(e) => update('source_name', e.target.value)}
              placeholder="The little shop you found it in"
              minLength={2}
              maxLength={80}
              required
            />
          </label>
          <div className="form-row">
            <label htmlFor="price">
              Price in rupees <span className="optional">Optional</span>
              <input
                type="text"
                inputMode="decimal"
                id="price"
                name="price"
                value={values.price}
                onChange={(e) => update('price', e.target.value)}
                placeholder="e.g. 450"
                pattern="[0-9]+(\.[0-9]{1,2})?"
              />
            </label>
            <label htmlFor="price_recorded_at">
              {values.contribution_type === 'made'
                ? 'Price updated on'
                : values.contribution_type === 'gifted'
                  ? 'Paid on'
                  : 'Price seen on'}
              <input
                type="date"
                id="price_recorded_at"
                name="price_recorded_at"
                value={values.price_recorded_at}
                onChange={(e) => update('price_recorded_at', e.target.value)}
                required
              />
            </label>
          </div>
          <label htmlFor="description">
            Why is it a lovely find?
            <textarea
              id="description"
              name="description"
              rows={4}
              value={values.description}
              onChange={(e) => update('description', e.target.value)}
              placeholder="What makes it different? Who might love it? Tell us the little details."
              minLength={20}
              maxLength={1500}
              required
            />
          </label>
        </section>
      </div>
      <fieldset className="interests-field">
        <legend>
          What are they into? <span className="optional">Choose 1 to 5 interests</span>
        </legend>
        <div className="interest-choices">
          {interests.map((value) => (
            <label className="choice" key={value}>
              <input
                type="checkbox"
                name="interests"
                value={value}
                checked={values.interests.includes(value)}
                disabled={!values.interests.includes(value) && values.interests.length >= 5}
                onChange={(e) =>
                  setValues((v) => ({
                    ...v,
                    interests: e.target.checked
                      ? [...v.interests, value]
                      : v.interests.filter((i) => i !== value),
                  }))
                }
              />
              <span>{label(value)}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="form-row">
        <label htmlFor="recipient">
          Who’s it for? <span className="optional">Optional</span>
          <select
            id="recipient"
            name="recipient"
            value={values.recipient}
            onChange={(e) => update('recipient', e.target.value)}
          >
            <option value="">Anyone who’d love it</option>
            {recipients.map((v) => (
              <option value={v} key={v}>
                {label(v)}
              </option>
            ))}
          </select>
        </label>
        <label htmlFor="occasion">
          The occasion <span className="optional">Optional</span>
          <select
            id="occasion"
            name="occasion"
            value={values.occasion}
            onChange={(e) => update('occasion', e.target.value)}
          >
            <option value="">Any occasion</option>
            {occasions.map((v) => (
              <option value={v} key={v}>
                {label(v)}
              </option>
            ))}
          </select>
        </label>
      </div>
      {values.contribution_type === 'gifted' && (
        <label htmlFor="reaction">
          How did they react? <span className="optional">Optional</span>
          <textarea
            id="reaction"
            name="reaction"
            rows={3}
            value={values.reaction}
            onChange={(e) => update('reaction', e.target.value)}
            placeholder="The moment that made it worth giving."
            maxLength={500}
          />
        </label>
      )}
      <div className="disclosure-field">
        <label className="checkbox-label">
          <input
            type="checkbox"
            checked={disclosed}
            onChange={(e) => setDisclosed(e.target.checked)}
          />
          I have an affiliate, sponsored or other commercial relationship.
        </label>
        {disclosed && (
          <label htmlFor="commercial_disclosure">
            Tell shoppers about the relationship
            <textarea
              id="commercial_disclosure"
              name="commercial_disclosure"
              value={values.commercial_disclosure}
              onChange={(e) => update('commercial_disclosure', e.target.value)}
              minLength={3}
              maxLength={300}
              rows={2}
              placeholder="e.g. I earn a commission if you buy through this link."
              required
            />
          </label>
        )}
      </div>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <div className="publish-row">
        <button type="submit" className="btn primary" disabled={pending || uploading}>
          {pending
            ? 'Putting it on the shelf…'
            : gift
              ? 'Save changes'
              : preview
                ? 'Preview publishing'
                : 'Share this find'}
        </button>
        <p>
          By sharing, you agree to our <Link href="/guidelines">community guidelines</Link>.
        </p>
      </div>
    </form>
  );
}
