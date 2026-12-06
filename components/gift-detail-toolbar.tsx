import Link from 'next/link';
import { Icon } from './icon';
import './gift-detail-toolbar.css';

export function GiftDetailToolbar({
  id,
  owner,
  preview,
}: {
  id: string;
  owner: boolean;
  preview?: boolean;
}) {
  return (
    <div className="detail-toolbar">
      <Link className="text-link back-link" href={preview ? '/preview' : '/discover'}>
        <Icon name="back" size={17} />
        Back to {preview ? 'preview' : 'discoveries'}
      </Link>
      {owner && (
        <Link
          className="btn secondary small detail-edit"
          href={'/gifts/' + id + '/edit'}
          aria-label="Edit this find"
        >
          <Icon name="pencil" size={17} />
          Edit
        </Link>
      )}
    </div>
  );
}
