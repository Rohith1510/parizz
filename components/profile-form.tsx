'use client';
import { useState, useTransition } from 'react';
import { updateProfile } from '@/lib/auth-actions';
export function ProfileForm({ name }: { name: string }) {
  const [value, setValue] = useState(name),
    [message, setMessage] = useState(''),
    [pending, start] = useTransition();
  return (
    <form
      className="profile-form"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const result = await updateProfile(value);
          setMessage(result.error || 'Your name is updated.');
        });
      }}
    >
      <label htmlFor="display-name">
        Your public name
        <input
          id="display-name"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          minLength={2}
          maxLength={60}
          required
        />
      </label>
      <button className="btn secondary small" disabled={pending}>
        {pending ? 'Updating…' : 'Update name'}
      </button>
      <span role="status">{message}</span>
    </form>
  );
}
