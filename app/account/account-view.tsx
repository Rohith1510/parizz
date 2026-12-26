import Link from 'next/link';
import { Icon } from '@/components/icon';
import { ProfileForm } from '@/components/profile-form';
import { signOut } from '@/lib/auth-actions';
import { AccountFinds, type Find } from './account-finds';
import './account.css';

export function AccountView({
  name,
  suggestion,
  posts,
  total,
  saved,
  admin,
  adminOnly,
}: {
  name: string | null;
  suggestion?: string;
  posts: Find[] | null;
  total: number | null;
  saved: number | null;
  admin: boolean;
  adminOnly: boolean;
}) {
  return (
    <div className="container page account-page">
      <h1>
        Your <span className="ink-stroke">profile.</span>
      </h1>
      {adminOnly && (
        <p className="form-notice">These tools are available to Parizz administrators only.</p>
      )}
      <div className="account-bar">
        {name ? (
          <ProfileForm
            key={suggestion === undefined ? 'profile' : 'setup'}
            name={name}
            suggestion={suggestion}
          />
        ) : (
          <p role="alert">Couldn’t load your name. Refresh to try again.</p>
        )}
        <Link href="/saved" className="account-saved">
          <Icon name="heart" size={19} />
          Saved gifts
          {saved !== null && <strong>{saved}</strong>}
          <Icon name="forward" size={17} />
        </Link>
      </div>
      <section aria-labelledby="your-finds">
        <div className="account-find-heading">
          <h2 id="your-finds">Your finds {total !== null && <span>{total}</span>}</h2>
          {Boolean(posts?.length) && (
            <Link href="/share" className="btn secondary small">
              <Icon name="plus" size={17} /> Share a find
            </Link>
          )}
        </div>
        {!posts ? (
          <p role="alert">We couldn’t load your finds. Please refresh.</p>
        ) : posts.length ? (
          <AccountFinds key={posts[0].id} initial={posts} total={total} />
        ) : (
          <div className="account-empty">
            <Icon name="gift" size={38} />
            <p>Found a gift worth passing along?</p>
            <Link href="/share" className="btn primary small">
              Share your first find
            </Link>
          </div>
        )}
      </section>
      <div className="account-actions">
        {admin && (
          <Link href="/admin" className="btn secondary small">
            Admin tools
          </Link>
        )}
        <form action={signOut}>
          <button type="submit" className="btn secondary small">
            <Icon name="sign-out" size={18} /> Sign out
          </button>
        </form>
      </div>
    </div>
  );
}
