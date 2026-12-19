'use client';

import { useState, useTransition } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Icon } from '@/components/icon';
import type { Gift } from '@/lib/database.types';
import { dateLabel, formatPrice } from '@/lib/domain';
import { photoUrl } from '@/lib/photos';
import { accountFinds } from './finds';

export type Find = Pick<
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

export function AccountFinds({ initial, total }: { initial: Find[]; total: number | null }) {
  const [extra, setExtra] = useState<Find[]>([]);
  const [pending, start] = useTransition();
  const [failed, setFailed] = useState(false);
  const [atEnd, setAtEnd] = useState(false);
  const posts = [...initial, ...extra];
  const more = !atEnd && posts.length < (total ?? 0);
  function loadMore() {
    const last = posts[posts.length - 1];
    setFailed(false);
    start(async () => {
      try {
        const { data } = await accountFinds({ id: last.id, created_at: last.created_at });
        if (!data) return setFailed(true);
        setExtra([...extra, ...data]);
        setAtEnd(data.length < initial.length);
      } catch {
        setFailed(true);
      }
    });
  }

  return (
    <>
      <ul className="account-finds">
        {posts.map((gift) => (
          <li key={gift.id}>
            <Link prefetch={false} href={'/gifts/' + gift.id} className="account-find">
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
              prefetch={false}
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
      {total !== null && total > initial.length && (
        <div className="account-more">
          <span role="status">
            {posts.length} of {total} finds
          </span>
          {more && (
            <button
              type="button"
              disabled={pending}
              className="btn secondary small"
              onClick={loadMore}
            >
              {pending ? 'Loading…' : 'Show more'} <Icon name="chevron" size={17} />
            </button>
          )}
          {extra.length > 0 && !pending && (
            <a
              href="#your-finds"
              onClick={() => {
                setExtra([]);
                setAtEnd(false);
                setFailed(false);
              }}
            >
              Show fewer
            </a>
          )}
          {failed && <p role="alert">Couldn’t load more finds. Please try again.</p>}
        </div>
      )}
    </>
  );
}
