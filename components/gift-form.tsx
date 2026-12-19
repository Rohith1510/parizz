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
  giftInput,
  sellerUrl,
  todayInIndia,
} from '@/lib/domain';
import { categoryFor, giftCategories } from '@/lib/gift-categories';
import { disclosureOptions, giftReactions } from '@/lib/gift-feedback';
import { detectShopLink, isGoogleMapsLink } from '@/lib/shop-links';
import { publishGift } from '@/lib/gifts/actions';
import { GiftMediaEditor } from './gift-media-editor';
import { DeleteButton } from './gift-delete';
import { RequiredMark } from './required-mark';
import { GiftDatePicker, GiftSelect } from './gift-form-controls';
import { ShopMark } from './shop-mark';
import './shop-link.css';
import './gift-feedback.css';

const contributionCopy = {
  gifted: {
    title: 'What did you give?',
    source: 'Where you got it',
    link: 'Link to the gift or shop',
    price: 'What did you pay? (₹)',
    date: 'Paid on',
    note: 'Why did you choose it?',
    notePlaceholder: 'What made it a good gift for them?',
    recipient: 'Who did you give it to?',
    occasion: 'What was the occasion?',
    publish: 'Share this gift',
  },
  found: {
    title: 'What did you find?',
    source: 'Shop, maker or place name',
    link: 'Product, website or Maps link',
    price: 'Price in rupees',
    date: 'Price seen on',
    note: 'What caught your eye?',
    notePlaceholder: 'A detail someone would love to know',
    recipient: 'Who’s it for?',
    occasion: 'The occasion',
    publish: 'Share this find',
  },
  made: {
    title: 'What did you make?',
    source: 'Your maker or shop name',
    link: 'Where can shoppers find you?',
    price: 'Your selling price (₹)',
    date: 'Price updated on',
    note: 'What makes it special?',
    notePlaceholder: 'Materials, custom options or how it’s made',
    recipient: 'Who is it made for?',
    occasion: 'What occasion suits it?',
    publish: 'Share your creation',
  },
} satisfies Record<Gift['contribution_type'], Record<string, string>>;

type GiftFormProps = { gift?: Gift; preview?: boolean };

export function GiftForm(props: GiftFormProps) {
  // Next keeps /share mounted across navigations. Start a fresh draft, including
  // the media picker and submission key, only after the server confirms creation.
  const [lastPublishedId, setLastPublishedId] = useState('');
  return (
    <GiftDraft key={props.gift?.id ?? lastPublishedId} {...props} onCreated={setLastPublishedId} />
  );
}

function GiftDraft({
  gift,
  preview = false,
  onCreated,
}: GiftFormProps & { onCreated: (id: string) => void }) {
  const router = useRouter();
  const savedDisclosure = disclosureOptions.find(
    ({ text }) => text && text === gift?.commercial_disclosure,
  );
  const [values, setValues] = useState(() => ({
    submission_key: gift?.submission_key || '',
    contribution_type: gift?.contribution_type || 'found',
    title: gift?.title ?? null,
    description: gift?.description || '',
    original_language: gift?.original_language || 'en',
    price:
      gift?.price_paise === null || gift?.price_paise === undefined
        ? ''
        : String(gift.price_paise / 100),
    price_recorded_at: gift?.price_paise != null ? gift.price_recorded_at : '',
    source_name: gift?.source_name ?? null,
    source_url: gift?.source_url || '',
    photo_path: gift?.photo_path || '',
    additional_photo_paths: gift?.additional_photo_paths || [],
    video_path: gift?.video_path || '',
    recipient: gift?.recipient || '',
    occasion: gift?.occasion || '',
    interests: gift?.interests || ([] as string[]),
    reaction: gift?.reaction || '',
    commercial_disclosure: savedDisclosure ? '' : gift?.commercial_disclosure || '',
  }));
  const [disclosure, setDisclosure] = useState<string>(
      savedDisclosure?.value ?? (gift?.commercial_disclosure ? 'other' : ''),
    ),
    [error, setError] = useState(''),
    [uploading, setUploading] = useState(false),
    [deleting, setDeleting] = useState(false),
    [pending, start] = useTransition();
  const update = (field: string, value: string) => setValues((v) => ({ ...v, [field]: value }));
  const shop = detectShopLink(values.source_url);
  const maps = isGoogleMapsLink(values.source_url);
  const maker = values.contribution_type === 'made';
  const copy = contributionCopy[values.contribution_type];
  const sourceLabel =
    shop?.name ?? (maps ? 'Google Maps' : maker ? 'Independent maker' : 'Independent source');
  const showSourceBadge = shop || maps || sellerUrl.safeParse(values.source_url).success;
  const selectedCategories = giftCategories(values.interests);
  const title = values.title ?? shop?.title ?? '';
  const previousReaction =
    values.reaction && !giftReactions.some(({ value }) => value === values.reaction);
  const shopName = values.source_name ?? (shop?.profile || (maker ? '' : shop?.name) || '');
  return (
    <form
      className="gift-form"
      onInvalid={(event) => {
        if (
          event.target instanceof HTMLSelectElement &&
          event.target.name === 'sharing-disclosure'
        ) {
          event.preventDefault();
          setError('Choose a commercial disclosure before sharing.');
          document.getElementById('sharing-disclosure')?.focus();
        }
      }}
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
          title,
          source_name: shopName,
          price_recorded_at: values.price_recorded_at || todayInIndia(),
          submission_key: values.submission_key || crypto.randomUUID(),
          disclosure_choice: disclosure,
          commercial_disclosure: disclosure === 'other' ? values.commercial_disclosure : '',
        };
        setValues((v) => ({ ...v, submission_key: input.submission_key }));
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
              const id = result.id;
              start(() => {
                if (!gift) onCreated(id);
                router.push('/gifts/' + id);
                router.refresh();
              });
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
          What’s your connection to this gift? <RequiredMark />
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
        {maker && <p className="field-hint">Your post will clearly say you’re the maker.</p>}
      </fieldset>
      <div className="form-columns">
        <GiftMediaEditor
          photos={[values.photo_path, ...values.additional_photo_paths].filter(Boolean)}
          video={values.video_path}
          emptyPrompt={
            maker
              ? 'Show what you made.'
              : values.contribution_type === 'gifted'
                ? 'Show what you gave.'
                : 'Show us your find.'
          }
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
              {copy.title} <RequiredMark />
            </span>
            <input
              id="title"
              name="title"
              value={title}
              onChange={(e) => update('title', e.target.value)}
              placeholder="e.g. A handmade ceramic mug"
              minLength={3}
              maxLength={100}
              required
            />
          </label>
          <div className="shop-link-field">
            <div className="shop-link-label">
              <label htmlFor="source_url">{copy.link}</label>
              {showSourceBadge && (
                <span className="shop-link-badge" id="shop-link-brand" role="status">
                  <ShopMark url={values.source_url} maker={maker} size={18} />
                  {sourceLabel}
                </span>
              )}
            </div>
            <input
              type="url"
              id="source_url"
              name="source_url"
              value={values.source_url}
              onChange={(e) => update('source_url', e.target.value)}
              aria-describedby={
                [showSourceBadge && 'shop-link-brand', maker && 'maker-link-hint']
                  .filter(Boolean)
                  .join(' ') || undefined
              }
              placeholder="https://…"
              maxLength={2048}
            />
            {maker && (
              <p className="field-hint" id="maker-link-hint">
                Use a public shop, contact or Maps link. Leave it blank if you don’t have one.
              </p>
            )}
          </div>
          <label htmlFor="source_name">
            <span>
              {copy.source} <RequiredMark />
            </span>
            <input
              id="source_name"
              name="source_name"
              value={shopName}
              onChange={(e) => update('source_name', e.target.value)}
              placeholder="e.g. Little Clay Studio"
              minLength={2}
              maxLength={80}
              required
            />
          </label>
          <div className="form-row">
            <label htmlFor="price">
              {copy.price}
              <input
                type="text"
                inputMode="decimal"
                id="price"
                name="price"
                value={values.price}
                onChange={(e) => {
                  const price = e.target.value;
                  const priceDate = price ? todayInIndia() : '';
                  setValues((v) => ({
                    ...v,
                    price,
                    price_recorded_at: v.price_recorded_at || priceDate,
                  }));
                }}
                placeholder="e.g. 450"
                pattern="[0-9]+(\.[0-9]{1,2})?"
              />
            </label>
            {values.price !== '' && (
              <GiftDatePicker
                id="price_recorded_at"
                title={copy.date}
                value={values.price_recorded_at}
                onChange={(date) => update('price_recorded_at', date)}
                disabled={pending}
              />
            )}
          </div>
          <label htmlFor="description">
            {copy.note}
            <textarea
              id="description"
              name="description"
              rows={2}
              value={values.description}
              onChange={(e) => update('description', e.target.value)}
              placeholder={copy.notePlaceholder}
              maxLength={1500}
            />
          </label>
        </section>
      </div>
      <fieldset className="interests-field">
        <legend>
          What kind of gift is it? <RequiredMark />{' '}
          <span className="optional">Pick 1–5 categories</span>
        </legend>
        <div className="interest-choices">
          {interests.map((value) => (
            <label className="choice" key={value}>
              <input
                type="checkbox"
                name="interests"
                value={value}
                checked={selectedCategories.includes(value)}
                disabled={!selectedCategories.includes(value) && selectedCategories.length >= 5}
                onChange={(e) =>
                  setValues((v) => ({
                    ...v,
                    interests: e.target.checked
                      ? [...giftCategories(v.interests), value]
                      : v.interests.filter((i) => categoryFor(i) !== value),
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
          title={copy.recipient}
          value={values.recipient}
          placeholder="Anyone"
          options={recipients.map((value) => ({ value, label: label(value) }))}
          onChange={(value) => update('recipient', value)}
          disabled={pending}
        />
        <GiftSelect
          id="occasion"
          title={copy.occasion}
          value={values.occasion}
          placeholder="Any occasion"
          options={occasions.map((value) => ({ value, label: label(value) }))}
          onChange={(value) => update('occasion', value)}
          disabled={pending}
        />
      </div>
      {values.contribution_type === 'gifted' && (
        <fieldset className="gift-reaction-field" disabled={pending}>
          <legend>How did they react?</legend>
          <div className="gift-reaction-options">
            {giftReactions.map(({ value, emoji, label }) => (
              <button
                type="button"
                className="gift-reaction-option"
                key={value}
                aria-pressed={values.reaction === value}
                onClick={() => update('reaction', values.reaction === value ? '' : value)}
              >
                <span className="gift-reaction-emoji" aria-hidden="true">
                  {emoji}
                </span>
                <span>{label}</span>
              </button>
            ))}
          </div>
          {previousReaction && (
            <div className="gift-reaction-previous">
              <p className="field-hint">Previous reaction: {values.reaction}</p>
              <button type="button" className="text-button" onClick={() => update('reaction', '')}>
                Clear reaction
              </button>
            </div>
          )}
        </fieldset>
      )}
      <div className="disclosure-field">
        <GiftSelect
          id="sharing-disclosure"
          title="Commercial disclosure"
          value={disclosure}
          placeholder="Choose a disclosure"
          options={[...disclosureOptions]}
          onChange={(value) => {
            setDisclosure(value);
            setError('');
          }}
          disabled={pending}
          allowClear={false}
          required
        />
        {disclosure === 'other' && (
          <label htmlFor="commercial_disclosure">
            <span>
              What should shoppers know? <RequiredMark />
            </span>
            <input
              id="commercial_disclosure"
              name="commercial_disclosure"
              value={values.commercial_disclosure}
              onChange={(e) => update('commercial_disclosure', e.target.value)}
              minLength={3}
              maxLength={300}
              placeholder="e.g. Paid post with an affiliate link"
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
                : copy.publish}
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
