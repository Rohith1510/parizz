'use client';
import { useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { authenticate, authenticateWithProvider } from '@/lib/auth-actions';
import { authProviders, providerNames, type AuthProvider } from '@/lib/auth-providers';
import { ProviderIcon } from './provider-icon';
import { Icon } from './icon';
type Mode = 'login' | 'signup' | 'forgot' | 'reset';
export function SignInForm({
  next,
  configured,
  initialMode = 'login',
  initialError = '',
}: {
  next: string;
  configured: boolean;
  initialMode?: Mode;
  initialError?: string;
}) {
  const [mode, setMode] = useState<Mode>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState(initialError);
  const [message, setMessage] = useState('');
  const [pending, start] = useTransition();
  const [socialProvider, setSocialProvider] = useState<AuthProvider | null>(null);
  const router = useRouter();
  const heading = useRef<HTMLHeadingElement>(null);
  const changeMode = (value: Mode) => {
    setMode(value);
    setError('');
    setMessage('');
    setPassword('');
    setVisible(false);
    requestAnimationFrame(() => heading.current?.focus());
  };
  return (
    <form
      className="auth-form"
      onSubmit={(event) => {
        event.preventDefault();
        setError('');
        setMessage('');
        start(async () => {
          try {
            const result = await authenticate({
              mode,
              name: mode === 'signup' ? name : undefined,
              email,
              password,
              next,
            });
            if (result.error) setError(result.error);
            else if (result.message) setMessage(result.message);
            else if (result.destination) {
              router.push(result.destination);
              router.refresh();
            }
          } catch {
            setError('Connection interrupted. Your email is still here. Please try again.');
          }
        });
      }}
    >
      {!configured && (
        <p className="form-notice">Sign-in is unavailable. You can still browse gifts.</p>
      )}
      <h1 key={mode} ref={heading} tabIndex={-1}>
        <span className="ink-stroke">
          {mode === 'signup'
            ? 'Create your account'
            : mode === 'forgot'
              ? 'Reset your password'
              : mode === 'reset'
                ? 'Choose a new password'
                : 'Sign in'}
        </span>
      </h1>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      {(mode === 'login' || mode === 'signup') && (
        <>
          <div className="social-sign-in" role="group" aria-label="Sign in with a social account">
            {authProviders.map((provider) => (
              <button
                key={provider}
                type="button"
                className="btn secondary provider-button"
                aria-busy={pending && socialProvider === provider}
                disabled={pending || !configured}
                onClick={() => {
                  setError('');
                  setMessage('');
                  setSocialProvider(provider);
                  start(async () => {
                    try {
                      const result = await authenticateWithProvider({ provider, next });
                      if ('url' in result) window.location.assign(result.url);
                      else setError(result.error);
                    } catch {
                      setError('Connection interrupted. Please try signing in again.');
                    } finally {
                      setSocialProvider(null);
                    }
                  });
                }}
              >
                <ProviderIcon />
                Continue with {providerNames[provider]}
              </button>
            ))}
          </div>
          <div className="auth-divider">
            <span>or use email</span>
          </div>
        </>
      )}
      {mode === 'signup' && (
        <>
          <label htmlFor="signup-name">
            Your name
            <input
              id="signup-name"
              name="name"
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              minLength={2}
              maxLength={60}
              placeholder="Name or nickname"
              required
              disabled={pending}
              aria-describedby="signup-name-hint"
            />
          </label>
          <p className="field-hint" id="signup-name-hint">
            This name will appear on your public finds.
          </p>
        </>
      )}
      <label htmlFor="email">
        Your email
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          maxLength={254}
          placeholder="you@example.com"
          required
          disabled={pending}
        />
      </label>
      {mode !== 'forgot' && (
        <>
          <div className="password-field">
            <div className="password-heading">
              <label htmlFor="password">{mode === 'reset' ? 'New password' : 'Password'}</label>
              {mode === 'login' && (
                <button
                  className="text-button"
                  type="button"
                  disabled={pending}
                  onClick={() => changeMode('forgot')}
                >
                  Forgot password?
                </button>
              )}
            </div>
            <div className="password-input">
              <input
                id="password"
                name="password"
                type={visible ? 'text' : 'password'}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                minLength={mode === 'login' ? 1 : 8}
                maxLength={128}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                disabled={pending}
                aria-describedby={mode !== 'login' ? 'password-hint' : undefined}
              />
              <button
                type="button"
                className="password-visibility"
                aria-label={visible ? 'Hide password' : 'Show password'}
                title={visible ? 'Hide password' : 'Show password'}
                aria-controls="password"
                aria-pressed={visible}
                disabled={pending}
                onClick={() => setVisible(!visible)}
              >
                <Icon name={visible ? 'eye-off' : 'eye'} />
              </button>
            </div>
          </div>
          {mode !== 'login' && (
            <p className="field-hint" id="password-hint">
              Use at least 8 characters.
            </p>
          )}
        </>
      )}
      {message && (
        <p className="form-notice" role="status">
          {message}
        </p>
      )}
      <button className="btn primary" disabled={pending || !configured}>
        {pending
          ? 'One moment…'
          : mode === 'signup'
            ? 'Create account'
            : mode === 'forgot'
              ? 'Send reset link'
              : mode === 'reset'
                ? 'Save password'
                : 'Sign in'}
      </button>
      {mode === 'login' ? (
        <p className="auth-note">
          New to Parizz?{' '}
          <button
            className="text-button"
            type="button"
            disabled={pending}
            onClick={() => changeMode('signup')}
          >
            Create an account
          </button>
        </p>
      ) : (
        <button
          className="back-link"
          type="button"
          disabled={pending}
          onClick={() => changeMode('login')}
        >
          <Icon name="back" size={17} />
          Back to sign in
        </button>
      )}
      {(mode === 'login' || mode === 'signup') && (
        <p className="auth-note">
          <Link href="/privacy" className="text-link">
            Privacy Policy
          </Link>
        </p>
      )}
    </form>
  );
}
