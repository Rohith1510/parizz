'use client';

import { useEffect, useRef } from 'react';
import { createScope, createTimeline, stagger } from 'animejs';
import './hero-surprise-art.css';

export function HeroSurpriseArt({ active }: { active: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!active) {
      root.current?.removeAttribute('data-state');
      return;
    }
    const scope = createScope({
      root,
      mediaQueries: { reduced: '(prefers-reduced-motion: reduce)' },
    }).add((self) => {
      if (!self || self.matches.reduced) {
        if (root.current) root.current.dataset.state = 'settled';
        return;
      }
      createTimeline({
        defaults: { ease: 'out(3)' },
        onBegin: () => {
          if (root.current) root.current.dataset.state = 'bursting';
        },
        onComplete: () => {
          if (root.current) root.current.dataset.state = 'settled';
        },
      })
        .add(
          '.surprise-orbit',
          { scale: [0.4, 1], opacity: [0, 1], rotate: [-30, 0], duration: 1000 },
          800,
        )
        .add(
          '.surprise-love',
          { scale: [0, 1], rotate: [-15, 0], duration: 1000, ease: 'outBack' },
          950,
        )
        .add(
          '.surprise-treasure',
          {
            scale: [0, 1],
            x: { from: (_: unknown, i = 0) => [120, -105, -110, 85][i], to: 0 },
            y: { from: (_: unknown, i = 0) => [100, 140, -15, -40][i], to: 0 },
            rotate: [-25, 0],
            opacity: [0, 1],
            delay: stagger(80),
            duration: 900,
            ease: 'outBack',
          },
          1100,
        )
        .add(
          '.surprise-twinkle',
          { scale: [0, 1], rotate: [-90, 0], opacity: [0, 1], delay: stagger(70), duration: 650 },
          1450,
        );
    });
    return () => scope.revert();
  }, [active]);

  return (
    <div className="surprise-artwork" ref={root}>
      <svg
        viewBox="0 0 400 300"
        role="img"
        aria-label="A joyful paper-cut collection of a book, coffee cup, headphones and stars surrounding a heart"
      >
        <g className="surprise-orbit">
          <path
            className="cutout-halo"
            d="m74 145 4-37 23-32 37-21 40-8 45 5 37 20 29 29 15 42-6 39-21 35-39 19-43 9-44-13-39-23-23-32Z"
          />
          <ellipse
            className="cutout-orbit"
            cx="200"
            cy="150"
            rx="166"
            ry="95"
            transform="rotate(-25 200 150)"
          />
          <path className="cutout-dash" d="M109 258q92 47 195-27M73 66q61-41 114-33" />
        </g>
        <g className="surprise-love">
          <path
            className="cutout-heart-shadow"
            d="M203 115c-56-48-110 28 0 99 110-71 56-147 0-99Z"
          />
          <path className="cutout-heart" d="M197 107c-56-48-110 28 0 99 110-71 56-147 0-99Z" />
          <path className="cutout-shine" d="M158 113q-13 0-13 15" />
        </g>
        <g className="surprise-treasure">
          <g transform="translate(48 65) rotate(-14 28 37)">
            <path className="cutout-book-edge" d="M0 7 54 3v70L0 80Z" />
            <path className="cutout-paper" d="m5 12 45-4v59L5 73Z" />
            <path className="cutout-blue" d="m0 0 48-4v70L0 74Z" />
            <path className="cutout-book-spine" d="M7 0v71" />
            <path className="cutout-yellow" d="m28 15 4 9 10 1-8 7 2 10-9-5-9 5 2-10-7-7 10-1Z" />
            <path className="cutout-book-title" d="m19 51 17-1" />
          </g>
        </g>
        <g className="surprise-treasure">
          <g transform="translate(265 37) rotate(13 35 30)">
            <path className="cutout-cup-handle" d="M59 12c40-12 38 39-4 31" />
            <path className="cutout-yellow" d="m0 10 62-2-5 49q-26 13-49 0Z" />
            <ellipse className="cutout-paper" cx="31" cy="10" rx="31" ry="9" />
            <ellipse className="cutout-coffee" cx="31" cy="11" rx="24" ry="5" />
            <path className="cutout-cup-heart" d="M30 32c-12-10-23 5 0 20 23-15 12-30 0-20Z" />
          </g>
        </g>
        <g className="surprise-treasure">
          <g transform="translate(280 184) rotate(16 32 35)">
            <path className="cutout-headband" d="M4 40V29a28 28 0 0 1 56 0v11" />
            <path className="cutout-headband-inner" d="M12 35v-6a20 20 0 0 1 40 0v6" />
            <rect className="cutout-blue" x="0" y="29" width="17" height="38" rx="8" />
            <rect className="cutout-blue" x="47" y="29" width="17" height="38" rx="8" />
            <path
              className="cutout-music"
              d="M29 67V48l12-3v17m-12 0c-12-4-14 9-4 8 4 0 4-4 4-8m12-6c-12-4-14 9-4 8 4 0 4-4 4-8"
            />
          </g>
        </g>
        <g className="surprise-treasure">
          <path
            className="cutout-yellow cutout-big-star"
            d="m117 199 13 24 27 3-20 20 3 29-24-14-25 12 6-28-19-21 28-1Z"
          />
          <path
            className="cutout-star-fold"
            d="m117 199-1 39 24 37-24-14-25 12 25-35-38-14 28-1Z"
          />
        </g>
        <g className="surprise-twinkle">
          <path className="cutout-green" d="m213 19 5 12 13 5-13 5-5 13-5-13-13-5 13-5Z" />
        </g>
        <g className="surprise-twinkle">
          <path className="cutout-coral" d="m355 128 4 11 12 4-12 4-4 12-4-12-12-4 12-4Z" />
        </g>
        <g className="surprise-twinkle">
          <circle className="cutout-blue" cx="50" cy="213" r="6" />
        </g>
        <g className="surprise-twinkle">
          <circle className="cutout-coral" cx="256" cy="271" r="5" />
        </g>
        <g className="surprise-twinkle">
          <path
            className="cutout-leaf"
            d="M194 260q-22-31-38-17 8 24 38 17Zm0 0q-9-36 14-37 12 21-14 37Z"
          />
        </g>
      </svg>
    </div>
  );
}
