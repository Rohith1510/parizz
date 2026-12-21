import { useLayoutEffect, useRef } from 'react';
import './hero-surprise-art.css';

const keys = ['green', 'yellow', 'pink', 'blue'] as const;
type KeyColour = (typeof keys)[number];

const reactions = {
  green: {
    description: 'Make the flowers bloom',
    fill: 'var(--color-key-green)',
    path: 'M-13 12Q-18-12 14-15Q16 15-13 12ZM-13 12 5-6',
    positions: [
      [35, 71, -20],
      [96, 23, 36],
      [32, 133, -75],
    ],
  },
  yellow: {
    description: 'Make the stars sparkle',
    fill: 'var(--color-accent)',
    path: 'M0-20 6-7 21-5 10 5 13 20 0 13-14 20-11 5-21-5-6-7Z',
    positions: [
      [37, 68, -16],
      [364, 162, 15],
      [237, 26, 8],
    ],
  },
  pink: {
    description: 'Send up hearts',
    fill: 'var(--color-key-pink)',
    path: 'M0 17C-36-6-13-25 0-11 14-26 35-5 0 17Z',
    positions: [
      [324, 114, 16],
      [163, 105, -18],
      [238, 35, 9],
    ],
  },
  blue: {
    description: 'Make the teddy dance',
    fill: 'var(--color-key-blue)',
    path: 'M-6 4V-18Q11-16 12-4L2-7V9C2 22-20 22-18 11Q-17 4-6 4Z',
    positions: [
      [360, 98, 15],
      [41, 76, -17],
      [245, 26, 12],
    ],
  },
} as const;

function playReaction(art: HTMLDivElement, colour: KeyColour) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const animations: Animation[] = [];
  const symbols = art.querySelectorAll(`[data-reaction="${colour}"] path`);
  symbols.forEach((symbol, index) => {
    const frames: Keyframe[] = reduced
      ? [{ opacity: 1 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }]
      : [
          { opacity: 0, transform: 'translateY(25px) scale(.2)' },
          { opacity: 1, transform: 'scale(1.12)', offset: 0.28 },
          { opacity: 1, transform: 'scale(1) translateY(-5px)', offset: 0.6 },
          { opacity: 0, transform: 'translateY(-22px) scale(.65)' },
        ];
    if (!reduced && colour === 'yellow') {
      frames.forEach((frame, i) => {
        frame.rotate = `${i * 48}deg`;
      });
    }
    animations.push(
      symbol.animate(frames, {
        duration: 880,
        delay: reduced ? 0 : index * 95,
        easing: 'ease-out',
      }),
    );
  });
  if (!reduced && colour === 'green') {
    art.querySelectorAll('.key-flower').forEach((flower, index) => {
      animations.push(
        flower.animate(
          {
            scale: ['1', '0.84', '1.32', '0.96', '1'],
            rotate: ['0deg', '-15deg', '26deg', '-4deg', '0deg'],
          },
          { duration: 700, delay: index * 105, easing: 'ease-in-out' },
        ),
      );
    });
  }
  if (!reduced && colour === 'blue') {
    const teddy = art.querySelector('.surprise-layer--teddy')!;
    animations.push(
      teddy.animate(
        { rotate: ['0deg', '-10deg', '6deg', '-7deg', '3deg', '0deg'] },
        { duration: 960, easing: 'ease-in-out' },
      ),
    );
  }
  return animations;
}

function Flower({ x, y, color }: { x: number; y: number; color: string }) {
  return (
    <g transform={`translate(${x} ${y})`} strokeWidth="3.4">
      <g className="key-flower">
        <path
          fill={color}
          d="M-8-12c-2-19 22-17 18 1 14-13 27 9 9 14 19 7 3 25-9 14 2 18-23 17-20-1-15 11-26-10-9-15-16-8-2-26 11-13Z"
        />
        <circle cy="2" r="8.5" fill="var(--color-accent)" />
        <path d="M-4 0q1-3 4-3" stroke="white" strokeWidth="2.5" />
      </g>
    </g>
  );
}

function GiftDrawing() {
  return (
    <svg
      viewBox="0 0 400 320"
      role="img"
      aria-label="A teddy bear and flowers tucked into a yellow gift box with a colourful keyboard keychain."
      fill="none"
      stroke="currentColor"
      strokeWidth="4"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <g className="surprise-layer surprise-layer--bouquet">
        <path
          fill="var(--color-leaf)"
          d="M126 149Q73 152 59 106q49 0 67 43ZM114 88q-46-16-34-53 33 9 34 53Z"
        />
        <path
          fill="var(--color-mint)"
          d="M124 100q-8-41 32-53 1 39-32 53ZM299 143q6-48 53-45-8 39-53 45Z"
        />
        <path
          d="M155 195Q116 157 86 87m59 87q-20-35-14-70m-17 31L81 119m77 52q-8-76-29-127m169 99 34-29"
          strokeWidth="3"
        />
        <Flower x={80} y={80} color="var(--color-accent-3)" />
        <Flower x={133} y={51} color="var(--color-card)" />
        <Flower x={127} y={107} color="#ff98bd" />
        <path fill="#ffbbcf" d="M64 141q16-4 33-19l26 22 35-31 29 70-86 16Z" />
        <path d="m99 143 25 41m15-34 2 23" strokeWidth="2.7" />
      </g>
      <g className="surprise-layer surprise-layer--teddy" fill="#f2b577">
        <g transform="rotate(9 232 97)">
          <circle cx="178" cy="51" r="29" />
          <circle cx="178" cy="51" r="15" fill="#e68d66" strokeWidth="3" />
          <circle cx="290" cy="50" r="30" />
          <circle cx="289" cy="51" r="16" fill="#e68d66" strokeWidth="3" />
          <path d="M165 190q-13-61 33-75l70-1q51 14 41 86Z" />
          <path d="M165 81c5-38 31-53 64-53 43-2 73 18 76 57 5 42-28 58-73 57-46 1-74-20-67-61Z" />
          <path d="M185 62q6-12 21-16m9-4 5-1" stroke="#ffdcaa" strokeWidth="6" />
          <path
            fill="#ffe2b5"
            strokeWidth="3"
            d="M202 107q0-22 31-23c34-1 43 41 1 44-19 1-32-6-32-21Z"
          />
          <g fill="currentColor" stroke="none">
            <ellipse cx="199" cy="85" rx="5.3" ry="7" />
            <ellipse cx="264" cy="84" rx="5.3" ry="7" />
            <path d="M222 96c0-8 20-8 20 0q-10 16-20 0Z" />
            <path d="M185 100h9m74-1h9" stroke="#ed886e" strokeWidth="8" />
          </g>
          <path d="M232 101v7m-11 1q5 7 11-1 6 7 12-1" strokeWidth="3" />
          <path fill="var(--color-accent-3)" d="M230 145q-39-26-32 6t33 6q37 24 32-8t-33-4Z" />
          <circle cx="231" cy="151" r="10" fill="var(--color-accent-3)" strokeWidth="3" />
        </g>
      </g>
      <g className="surprise-layer surprise-layer--box">
        <path
          fill="var(--color-card)"
          strokeWidth="3.2"
          d="m92 183-28-31 34 6 11-18 28 29 31-13 21 26 101-2 12-26 18 6 25-19-15 55Z"
        />
        <path
          fill="var(--color-accent)"
          d="M83 166q122 13 249-1l-7 93q-2 14-20 15l-197 7q-16-1-17-16Z"
        />
        <path fill="var(--color-accent-deep)" d="m295 169 37-4-7 94q-2 14-20 14l-13 1Z" />
        <path fill="var(--color-accent-2)" d="m168 172 46 1 3 102-43 2Z" />
        <path d="m100 181 3 25m0 7 1 4m75-31 1 15" stroke="white" />
        <g fill="#f2b577">
          <path d="M155 177c-7-40 45-39 44-4 0 29-40 34-44 4Z" />
          <path d="M262 175c-5-33 43-44 45-8 2 33-41 36-45 8Z" />
          <path d="m166 184 2 6m7-8 2 9m96-10 2 7m8-9 2 8" strokeWidth="2.7" />
        </g>
        <g strokeWidth="3">
          <path
            fill="var(--color-accent)"
            d="M49 147q1 16 14 20-14 2-15 20-3-17-15-21 13-3 16-19ZM345 30q1 19 16 22-16 3-18 22-3-17-16-22 14-3 18-22Zm15 166q1 15 13 18-12 3-13 18-2-15-13-18 11-3 13-18Z"
          />
          <path fill="var(--color-accent-3)" d="m46 99 7 9-7 10-7-10Zm315 21 6 8-6 10-7-9Z" />
          <path d="m63 204-15-2m19-7-14-7M62 48 49 35m27 5-5-16m247 57 14-6m-9 18 17-3" />
        </g>
      </g>
      <g strokeWidth="3.4" aria-hidden="true">
        {keys.map((colour) => (
          <g key={colour} data-reaction={colour} fill={reactions[colour].fill}>
            {reactions[colour].positions.map(([x, y, angle]) => (
              <g key={x} transform={`translate(${x} ${y}) rotate(${angle})`}>
                <path d={reactions[colour].path} opacity="0" />
              </g>
            ))}
          </g>
        ))}
      </g>
    </svg>
  );
}

function KeyboardKeychain({ onPress }: { onPress: (colour: KeyColour) => void }) {
  return (
    <div
      className="keychain surprise-layer surprise-layer--keys"
      role="group"
      aria-label="Light-up keyboard keychain"
    >
      <svg
        className="key-ring"
        viewBox="0 0 100 90"
        aria-hidden="true"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
      >
        {[11, 5].map((weight) => (
          <g
            key={weight}
            strokeWidth={weight}
            stroke={weight === 5 ? 'var(--color-sugar)' : undefined}
          >
            <circle cx="33" cy="55" r="26" />
            <path d="M48 43c-9-9 15-26 20-16s-12 20-14 17M62 30c-4-8 15-23 21-13s-9 16-12 15M79 20l14-7" />
          </g>
        ))}
        <path d="M13 53q2-12 13-16" stroke="white" strokeWidth="3" />
      </svg>
      {keys.map((colour) => (
        <button
          key={colour}
          type="button"
          className={`switch-key switch-key--${colour}`}
          aria-label={`Press ${colour} key. ${reactions[colour].description}.`}
          onClick={(event) => {
            onPress(colour);
            const light = event.currentTarget.querySelector('.key-light')!;
            light.getAnimations().forEach((animation) => animation.cancel());
            light.animate([{ opacity: 1 }, { opacity: 1, offset: 0.35 }, { opacity: 0 }], {
              duration: 550,
            });
          }}
        >
          <svg
            viewBox="0 0 60 78"
            aria-hidden="true"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinejoin="round"
            strokeLinecap="round"
          >
            <path fill="#b7c4dc" d="M3 45h54v22q0 6-6 6H9q-6 0-6-6Z" />
            <path d="M13 53v13m34-13v13m-23-9h12m-12 5h12" strokeWidth="2.5" />
            <g className="key-cap">
              <path fill="var(--cap)" d="M8 13q2-8 8-8h30q6 0 7 9l5 34q1 8-6 8H9q-8 0-7-8Z" />
              <path
                fill="white"
                fillOpacity=".35"
                d="M8 14q0-9 8-9h29q8 0 8 9v17q0 7-9 7H16q-10 0-9-8Z"
              />
              <path d="m8 35-5 14m49-14 5 15" strokeWidth="2" />
              <path d="M14 20q0-8 6-8h8M12 46h6" fill="none" stroke="white" strokeWidth="3.5" />
              <path d="M30 16v13m-7-6h14" strokeWidth="4" opacity=".7" />
              <g className="key-light" opacity="0" stroke="white">
                <rect
                  x="9"
                  y="7"
                  width="42"
                  height="29"
                  rx="8"
                  fill="white"
                  fillOpacity=".5"
                  strokeWidth="2"
                />
                <path d="M30 16v13m-7-6h14" strokeWidth="5" />
              </g>
            </g>
          </svg>
        </button>
      ))}
    </div>
  );
}

export function HeroSurpriseArt({ state }: { state?: 'revealing' | 'settled' }) {
  const art = useRef<HTMLDivElement>(null);
  const playing = useRef<Animation[]>([]);
  useLayoutEffect(
    () => () => {
      playing.current.forEach((animation) => animation.cancel());
      playing.current = [];
    },
    [state],
  );

  function reactToKey(colour: KeyColour) {
    if (!art.current || state !== 'settled') return;
    playing.current.forEach((animation) => animation.cancel());
    playing.current = playReaction(art.current, colour);
  }

  return (
    <div ref={art} className="surprise-artwork" data-state={state}>
      <GiftDrawing />
      <KeyboardKeychain onPress={reactToKey} />
    </div>
  );
}
