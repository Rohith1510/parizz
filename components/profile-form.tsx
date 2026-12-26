'use client';
import { useRef, useState, useTransition } from 'react';
import { updateProfile } from '@/lib/auth-actions';
import { Icon } from './icon';
export function ProfileForm({
  name,
  suggestion,
  sharing = false,
}: {
  name: string;
  suggestion?: string;
  sharing?: boolean;
}) {
  const setup = suggestion !== undefined;
  const [editing, setEditing] = useState(false);
  const editButton = useRef<HTMLButtonElement>(null);
  const [value, setValue] = useState(suggestion ?? name),
    [message, setMessage] = useState(''),
    [pending, start] = useTransition();
  const close = () => {
    setEditing(false);
    requestAnimationFrame(() => editButton.current?.focus({ preventScroll: true }));
  };
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => Array.from(word)[0])
    .join('')
    .toUpperCase();
  if (!editing && !setup)
    return (
      <div className="profile-identity">
        <span className="profile-initials" aria-hidden="true">
          {initials}
        </span>
        <div>
          <strong>{name}</strong>
          <button
            type="button"
            className="text-button"
            ref={editButton}
            onClick={() => {
              setMessage('');
              setValue(name);
              setEditing(true);
            }}
          >
            <Icon name="pencil" size={15} />
            Edit name
          </button>
          {message && <p role="status">{message}</p>}
        </div>
      </div>
    );
  return (
    <form
      className={sharing ? 'profile-form share-name' : 'profile-form'}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && !pending && !setup) {
          setMessage('');
          close();
        }
      }}
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          try {
            const result = await updateProfile(value, setup);
            if (result.error) return setMessage(result.error);
            setMessage('Name updated.');
            close();
          } catch {
            setMessage('Couldn’t save your name. Please try again.');
          }
        });
      }}
    >
      <label htmlFor="display-name">
        Your public name
        <input
          id="display-name"
          autoFocus={!setup}
          autoComplete="nickname"
          placeholder="Name or nickname"
          aria-describedby={setup ? 'name-hint' : undefined}
          disabled={pending}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          minLength={2}
          maxLength={60}
          required
        />
      </label>
      {setup && (
        <p id="name-hint" className="field-hint">
          This name will appear on your public finds. A nickname is fine.
        </p>
      )}
      <button className="btn primary small" disabled={pending || (!setup && value.trim() === name)}>
        {pending ? 'Saving…' : sharing ? 'Save and continue' : 'Save name'}
      </button>
      {!setup && (
        <button
          type="button"
          className="text-button"
          disabled={pending}
          onClick={() => {
            setMessage('');
            close();
          }}
        >
          Cancel
        </button>
      )}
      {message && (
        <span role="alert" className="field-error">
          {message}
        </span>
      )}
    </form>
  );
}
