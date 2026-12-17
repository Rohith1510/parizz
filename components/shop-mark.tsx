import Image from 'next/image';
import { shopIconFor } from '@/lib/shop-links';
import { Icon } from './icon';
import './shop-link.css';

export function ShopMark({
  url,
  maker,
  size = 16,
}: {
  url: string | null;
  maker: boolean;
  size?: number;
}) {
  const icon = shopIconFor(url);
  if (icon) return <Image src={icon} alt="" width={size} height={size} unoptimized />;
  return (
    <span className={maker ? 'shop-mark shop-mark--maker' : 'shop-mark'} aria-hidden="true">
      <Icon name={maker ? 'maker' : 'shop'} size={size} />
    </span>
  );
}
