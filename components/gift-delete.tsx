'use client';

import { useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { deleteGift } from '@/lib/gifts/actions';
import { Icon } from './icon';
import './gift-delete.css';

export function DeleteButton({
  id,
  disabled = false,
  onDeletingChange,
}: {
  id: string;
  disabled?: boolean;
  onDeletingChange?: (deleting: boolean) => void;
}) {
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState('');
  const [pending, start] = useTransition();
  const deleting = useRef(false);
  const router = useRouter();
  const blocked = disabled || pending;
  function remove() {
    if (blocked || deleting.current) return;
    deleting.current = true;
    setError('');
    onDeletingChange?.(true);
    start(async () => {
      try {
        const result = await deleteGift(id);
        if (result.error) setError(result.error);
        else {
          router.push('/account');
          router.refresh();
        }
      } catch {
        setError('Couldn’t delete this find. Please retry.');
      } finally {
        deleting.current = false;
        onDeletingChange?.(false);
      }
    });
  }
  return (
    <div className="gift-delete-control">
      {confirm ? (
        <div
          className="gift-delete-confirmation"
          role="group"
          aria-label="Delete find confirmation"
          aria-busy={pending}
        >
          <p className="gift-delete-title">Delete this find?</p>
          <p className="gift-delete-description">This removes the post and all its media.</p>
          <div className="gift-delete-actions">
            <button
              type="button"
              className="btn secondary small"
              disabled={blocked}
              onClick={() => {
                setConfirm(false);
                setError('');
              }}
            >
              Keep find
            </button>
            <button type="button" className="btn danger small" disabled={blocked} onClick={remove}>
              <Icon name="trash" size={17} />
              {pending ? 'Deleting…' : 'Delete find'}
            </button>
          </div>
          {error && (
            <p className="gift-delete-error" role="alert">
              {error}
            </p>
          )}
        </div>
      ) : (
        <button
          type="button"
          className="btn secondary gift-delete-trigger"
          disabled={blocked}
          onClick={() => {
            setError('');
            setConfirm(true);
          }}
        >
          <Icon name="trash" size={17} /> Delete find
        </button>
      )}
    </div>
  );
}
