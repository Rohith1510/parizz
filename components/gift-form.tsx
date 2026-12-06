'use client';
import Link from 'next/link';
import { useState, useTransition } from 'react';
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
import { GiftMediaEditor } from './gift-media-editor';
import { DeleteButton } from './gift-delete';
import { RequiredMark } from './required-mark';
import { GiftDatePicker, GiftSelect } from './gift-form-controls';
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
    additional_photo_paths: gift?.additional_photo_paths || [],
    video_path: gift?.video_path || '',
    recipient: gift?.recipient || '',
    occasion: gift?.occasion || '',
    interests: gift?.interests || ([] as string[]),
    reaction: gift?.reaction || '',
    commercial_disclosure: gift?.commercial_disclosure || '',
  }));
  const [disclosed, setDisclosed] = useState(Boolean(gift?.commercial_disclosure)),
    [error, setError] = useState(''),
    [uploading, setUploading] = useState(false),
    [deleting, setDeleting] = useState(false),
    [pending, start] = useTransition();
  const update = (field: string, value: string) => setValues((v) => ({ ...v, [field]: value }));
  return (
    <form
      className="gift-form"
      onSubmit={(event) => {
        event.preventDefault();
        if (uploading || pending || deleting) return;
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
      <p className="field-hint form-required-note">* Required</p>
      <fieldset className="contribution-choice">
        <legend>
          What’s the story? <RequiredMark />
        </legend>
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
        {values.contribution_type === 'made' && (
          <p className="field-hint">Your post will clearly say you’re the maker.</p>
        )}
      </fieldset>
      <div className="form-columns">
        <GiftMediaEditor
          photos={[values.photo_path, ...values.additional_photo_paths].filter(Boolean)}
          video={values.video_path}
          preview={preview}
          disabled={pending || deleting}
          onPhotos={(photos) =>
            setValues((v) => ({
              ...v,
              photo_path: photos[0] || '',
              additional_photo_paths: photos.slice(1),
            }))
          }
          onVideo={(path) => update('video_path', path)}
          onUploading={setUploading}
        />
        <section className="form-fields">
          <label htmlFor="title">
            <span>
              What did you find? <RequiredMark />
            </span>
            <input
              id="title"
              name="title"
              value={values.title}
              onChange={(e) => update('title', e.target.value)}
              placeholder="e.g. A handmade ceramic mug"
              minLength={3}
              maxLength={100}
              required
            />
          </label>
          <label htmlFor="source_url">
            <span>
              Product or shop link <RequiredMark />
            </span>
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
          </label>
          <label htmlFor="source_name">
            <span>
              {values.contribution_type === 'made'
                ? 'Your maker or shop name'
                : 'Shop or source name'}{' '}
              <RequiredMark />
            </span>
            <input
              id="source_name"
              name="source_name"
              value={values.source_name}
              onChange={(e) => update('source_name', e.target.value)}
              placeholder="e.g. Little Clay Studio"
              minLength={2}
              maxLength={80}
              required
            />
          </label>
          <div className="form-row">
            <label htmlFor="price">
              Price in rupees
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
            <GiftDatePicker
              id="price_recorded_at"
              title={
                values.contribution_type === 'made'
                  ? 'Price updated on'
                  : values.contribution_type === 'gifted'
                    ? 'Paid on'
                    : 'Price seen on'
              }
              value={values.price_recorded_at}
              onChange={(date) => update('price_recorded_at', date)}
              disabled={pending}
            />
          </div>
          <label htmlFor="description">
            <span>
              Why is it a lovely find? <RequiredMark />
            </span>
            <textarea
              id="description"
              name="description"
              rows={4}
              value={values.description}
              onChange={(e) => update('description', e.target.value)}
              placeholder="What makes it special?"
              minLength={20}
              maxLength={1500}
              required
            />
          </label>
        </section>
      </div>
      <fieldset className="interests-field">
        <legend>
          What are they into? <RequiredMark /> <span className="optional">Pick 1–5</span>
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
        <GiftSelect
          id="recipient"
          title="Who’s it for?"
          value={values.recipient}
          placeholder="Anyone"
          options={recipients.map((value) => ({ value, label: label(value) }))}
          onChange={(value) => update('recipient', value)}
          disabled={pending}
        />
        <GiftSelect
          id="occasion"
          title="The occasion"
          value={values.occasion}
          placeholder="Any occasion"
          options={occasions.map((value) => ({ value, label: label(value) }))}
          onChange={(value) => update('occasion', value)}
          disabled={pending}
        />
      </div>
      {values.contribution_type === 'gifted' && (
        <label htmlFor="reaction">
          How did they react?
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
            <span>
              Tell shoppers about the relationship <RequiredMark />
            </span>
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
      <div className={'publish-row' + (gift ? ' edit-actions' : '')}>
        <button type="submit" className="btn primary" disabled={pending || uploading || deleting}>
          {pending
            ? 'Putting it on the shelf…'
            : gift
              ? 'Save changes'
              : preview
                ? 'Preview publishing'
                : 'Share this find'}
        </button>
        {gift ? (
          <DeleteButton
            id={gift.id}
            disabled={pending || uploading}
            onDeletingChange={setDeleting}
          />
        ) : (
          <p>
            By sharing, you agree to our <Link href="/guidelines">community guidelines</Link>.
          </p>
        )}
      </div>
    </form>
  );
}
