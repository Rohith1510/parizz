'use client';
import { GiftSelect } from './gift-select';
import { useEffect, useState, useTransition } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { toggleSave, reportGift } from '@/lib/gifts/actions';
import { Icon } from './icon';
export function SaveButton({
  giftId,
  saved,
  compact = false,
}: {
  giftId: string;
  saved: boolean;
  compact?: boolean;
}) {
  const [confirmed, setConfirmed] = useState(false),
    [error, setError] = useState('');
  const [pending, start] = useTransition();
  const router = useRouter(),
    pathname = usePathname(),
    params = useSearchParams();
  return (
    <div className={compact ? 'save-wrap' : 'save-control'}>
      <button
        type="button"
        className={[
          compact ? 'save-icon' : 'btn secondary',
          saved && 'is-saved',
          confirmed && saved && 'save-confirmed',
        ]
          .filter(Boolean)
          .join(' ')}
        aria-label={saved ? 'Unsave gift' : 'Save gift'}
        aria-pressed={saved}
        aria-busy={pending}
        disabled={pending}
        onClick={() =>
          start(async () => {
            setError('');
            try {
              const result = await toggleSave(
                giftId,
                !saved,
                pathname + (params.size ? '?' + params : ''),
              );
              if (result.signIn) {
                router.push(result.signIn);
                return;
              }
              if (result.error) setError(result.error);
              else {
                setConfirmed(Boolean(result.saved));
                router.refresh();
              }
            } catch {
              setError('Couldn’t save. Please retry.');
            }
          })
        }
      >
        <Icon name="heart" size={compact ? 20 : 18} />
        {!compact && (pending ? (saved ? 'Removing…' : 'Saving…') : saved ? 'Saved' : 'Save gift')}
      </button>
      {error && (
        <p className="control-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
export function ShareButton() {
  const [message, setMessage] = useState('');
  const copied = message === 'Link copied';
  useEffect(() => {
    if (!copied) return;
    const timeout = window.setTimeout(() => setMessage(''), 2500);
    return () => window.clearTimeout(timeout);
  }, [copied]);
  return (
    <div className="share-control">
      <button
        className={copied ? 'btn secondary copied' : 'btn secondary'}
        type="button"
        onClick={async () => {
          try {
            if (navigator.share)
              await navigator.share({ title: document.title, url: window.location.href });
            else {
              await navigator.clipboard.writeText(window.location.href);
              setMessage('Link copied');
            }
          } catch (error) {
            if (error instanceof Error && error.name !== 'AbortError')
              setMessage('Copy the page address from your browser.');
          }
        }}
      >
        <Icon name={copied ? 'check' : 'link'} size={18} />
        {copied ? 'Copied' : 'Share'}
      </button>
      <span className={copied ? 'visually-hidden' : 'status-text'} role="status">
        {message}
      </span>
    </div>
  );
}
export function ReportForm({ giftId, hasSourceLink }: { giftId: string; hasSourceLink: boolean }) {
  const [reason, setReason] = useState(hasSourceLink ? 'unavailable' : 'inappropriate'),
    [message, setMessage] = useState(''),
    [pending, start] = useTransition();
  const router = useRouter();
  return (
    <details className="report" id="report">
      <summary>Report a problem with this find</summary>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          start(async () => {
            const result = await reportGift(giftId, reason);
            if (result.signIn) router.push(result.signIn);
            else
              setMessage(
                result.error || 'Report received. Thank you for helping keep Parizz useful.',
              );
          });
        }}
      >
        <GiftSelect
          id="report-reason"
          title="What needs a look?"
          placeholder="Choose a reason"
          value={reason}
          onChange={setReason}
          disabled={pending}
          allowClear={false}
          options={[
            ...(hasSourceLink ? [{ value: 'unavailable', label: 'Source link unavailable' }] : []),
            { value: 'inappropriate', label: 'Inappropriate content' },
            { value: 'undisclosed-promotion', label: 'Undisclosed promotion' },
            { value: 'other', label: 'Something else' },
          ]}
        />
        <button className="btn secondary small" disabled={pending}>
          Send report
        </button>
        <p role="status">{message}</p>
      </form>
    </details>
  );
}
