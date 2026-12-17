import Image from 'next/image';
import Link from 'next/link';
import { Icon } from '@/components/icon';
import { ProfileForm } from '@/components/profile-form';
import { signOut } from '@/lib/auth-actions';
import type { Gift } from '@/lib/database.types';
import { dateLabel, filterUrl, formatPrice } from '@/lib/domain';
import { photoUrl } from '@/lib/photos';
import './account.css';

type Find = Pick<
  Gift,
  | 'id'
  | 'title'
  | 'photo_path'
  | 'price_paise'
  | 'price_context'
  | 'source_name'
  | 'moderation_status'
  | 'created_at'
>;

export function AccountView({
  name,
  posts,
  total,
  saved,
  admin,
  page,
  adminOnly,
}: {
  name: string | null;
  posts: Find[] | null;
  total: number | null;
  saved: number | null;
  admin: boolean;
  page: number;
  adminOnly: boolean;
}) {
  const pages = Math.ceil((total ?? 0) / 20);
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
          <ProfileForm name={name} />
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
          <ul className="account-finds">
            {posts.map((gift) => (
              <li key={gift.id}>
                <Link href={'/gifts/' + gift.id} className="account-find">
                  <Image src={photoUrl(gift.photo_path)} alt="" width={88} height={88} />
                  <div>
                    <h3>{gift.title}</h3>
                    <p>
                      {formatPrice(gift)} · {gift.source_name}
                    </p>
                    <div className="find-meta">
                      <span data-status={gift.moderation_status}>{gift.moderation_status}</span>
                      <time dateTime={gift.created_at}>{dateLabel(gift.created_at)}</time>
                    </div>
                  </div>
                </Link>
                <Link
                  href={'/gifts/' + gift.id + '/edit'}
                  className="btn small secondary account-edit"
                  aria-label={'Edit ' + gift.title}
                >
                  <Icon name="pencil" size={17} />
                  <span>Edit</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : page > 1 ? (
          <Link className="back-link" href="/account">
            <Icon name="back" size={17} />
            Back to your finds
          </Link>
        ) : (
          <div className="account-empty">
            <Icon name="gift" size={38} />
            <p>Found a gift worth passing along?</p>
            <Link href="/share" className="btn primary small">
              Share your first find
            </Link>
          </div>
        )}
        {pages > 1 && page <= pages && (
          <nav className="pagination" aria-label="Contribution pages">
            {page > 1 ? (
              <Link href={filterUrl({ page: page - 1 }, '/account')}>Previous</Link>
            ) : (
              <span />
            )}
            <span>
              Page {page} of {pages}
            </span>
            {page < pages ? (
              <Link href={filterUrl({ page: page + 1 }, '/account')}>Next page</Link>
            ) : (
              <span />
            )}
          </nav>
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
