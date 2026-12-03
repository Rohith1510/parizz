'use client';
import { useState, useTransition } from 'react';
import { moderateGift, resolveReport } from '@/lib/admin-actions';
export function AdminControl({
  type,
  id,
  hidden = false,
}: {
  type: 'moderate' | 'report';
  id: string;
  hidden?: boolean;
}) {
  const [message, setMessage] = useState('');
  const [pending, start] = useTransition();
  return (
    <div className="admin-control">
      <button
        className="btn small secondary"
        disabled={pending}
        onClick={() =>
          start(async () => {
            try {
              const result =
                type === 'report'
                  ? await resolveReport(id)
                  : await moderateGift(id, hidden ? 'published' : 'hidden');
              setMessage(
                result.error ||
                  (type === 'report' ? 'Resolved.' : hidden ? 'Restored.' : 'Hidden.'),
              );
            } catch {
              setMessage('Couldn’t complete this action. Try again.');
            }
          })
        }
      >
        {pending
          ? 'Working…'
          : type === 'report'
            ? 'Resolve report'
            : hidden
              ? 'Restore gift'
              : 'Hide gift'}
      </button>
      {message && (
        <p className="status-text" role="status">
          {message}
        </p>
      )}
    </div>
  );
}
