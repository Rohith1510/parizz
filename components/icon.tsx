import type { CSSProperties } from 'react';
type Name =
  | 'home'
  | 'menu'
  | 'sign-out'
  | 'maker'
  | 'shop'
  | 'search'
  | 'heart'
  | 'plus'
  | 'gift'
  | 'user'
  | 'close'
  | 'pencil'
  | 'trash'
  | 'link'
  | 'external'
  | 'mic'
  | 'check'
  | 'sliders'
  | 'chevron'
  | 'back'
  | 'forward'
  | 'eye'
  | 'eye-off'
  | 'play'
  | 'photos'
  | 'pause'
  | 'volume'
  | 'volume-off';
export function Icon({
  name,
  size = 20,
  style,
}: {
  name: Name;
  size?: number;
  style?: CSSProperties;
}) {
  const paths: Record<Name, React.ReactNode> = {
    home: <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z" />,
    menu: <path d="M4 6h16M4 12h16M4 18h16" />,
    'sign-out': <path d="M10 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h5m-1-8h12m-5-5 5 5-5 5" />,
    maker: <path d="M7 11 4 14v6h6l8-8-6-6-3 3m1 11-6-6m14-11v4m-2-2h4m0 12v4m-2-2h4" />,
    shop: (
      <path d="M4 10v10h16V10M3 10l2-5h14l2 5m-18 0q2 4 4.5 0 2 4 4.5 0 2 4 4.5 0 2.5 4 4.5 0M9 20v-5h6v5" />
    ),
    search: (
      <>
        <circle cx="10.5" cy="10.5" r="6.5" />
        <path d="m16 16 5 5" />
      </>
    ),
    heart: (
      <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z" />
    ),
    plus: <path d="M12 5v14M5 12h14" />,
    gift: (
      <>
        <rect x="3" y="8" width="18" height="5" rx="1" />
        <path d="M5 13v8h14v-8M12 8v13M12 8S4 8 6 4s6 4 6 4Zm0 0s8 0 6-4-6 4-6 4Z" />
      </>
    ),
    user: (
      <>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21v-2a8 8 0 0 1 16 0v2" />
      </>
    ),
    close: <path d="m6 6 12 12M6 18 18 6" />,
    pencil: <path d="m16 4 4 4M4 16 16 4a2.8 2.8 0 0 1 4 4L8 20l-5 1 1-5Z" />,
    trash: <path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7" />,
    link: (
      <>
        <path
          d="m10 13 4-4M8 16l-2 2a4 4 0 0 1-6-6l5-5a4 4 0 0 1 6 0M16 8l2-2a4 4 0 0 1 6 6l-5 5a4 4 0 0 1-6 0"
          transform="translate(1 0) scale(.9)"
        />
      </>
    ),
    external: (
      <>
        <path d="M14 3h7v7M10 14 21 3M10 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-5" />
      </>
    ),
    mic: (
      <>
        <rect x="9" y="2" width="6" height="12" rx="3" />
        <path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3M8 22h8" />
      </>
    ),
    check: <path d="m5 12 4 4L19 6" />,
    play: <path d="m8 5 11 7-11 7Z" fill="currentColor" />,
    photos: (
      <>
        <rect x="7" y="3" width="14" height="14" rx="3" />
        <path d="M3 7v11a3 3 0 0 0 3 3h11M7 13l4-4 4 4 2-2 4 4" />
      </>
    ),
    pause: (
      <>
        <path d="M8 5v14M16 5v14" strokeWidth="4" />
      </>
    ),
    volume: (
      <>
        <path d="m11 5-6 4H2v6h3l6 4ZM15 8a6 6 0 0 1 0 8M18 5a10 10 0 0 1 0 14" />
      </>
    ),
    'volume-off': (
      <>
        <path d="m11 5-6 4H2v6h3l6 4ZM16 9l6 6M22 9l-6 6" />
      </>
    ),
    sliders: (
      <>
        <path d="M4 7h16M4 17h16" />
        <circle cx="9" cy="7" r="2" />
        <circle cx="15" cy="17" r="2" />
      </>
    ),
    chevron: <path d="m8 10 4 4 4-4" />,
    back: <path d="m14 5-7 7 7 7M7 12h14" />,
    forward: <path d="m10 5 7 7-7 7M17 12H3" />,
    eye: (
      <>
        <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
        <circle cx="12" cy="12" r="3" />
      </>
    ),
    'eye-off': (
      <>
        <path d="m3 3 18 18M9.5 5.3A12 12 0 0 1 12 5c6.5 0 10 7 10 7a20 20 0 0 1-3.3 4.3M6.2 6.2A21 21 0 0 0 2 12s3.5 7 10 7a12 12 0 0 0 5-1.1M10 10a3 3 0 0 0 4 4" />
      </>
    ),
  };
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={style}
    >
      {paths[name]}
    </svg>
  );
}
