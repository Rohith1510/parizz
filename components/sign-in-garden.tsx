'use client';

import { useEffect, useRef } from 'react';
import { createScope, createTimeline, stagger } from 'animejs';
import './sign-in-garden.css';

export function SignInGarden() {
  const root = useRef<HTMLElement>(null);
  const replay = useRef(() => {});

  useEffect(() => {
    const scope = createScope({
      root,
      mediaQueries: {
        reduced: '(prefers-reduced-motion: reduce)',
        compact: '(max-width: 768px)',
      },
    }).add((self) => {
      replay.current = () => {};
      if (!self || self.matches.reduced || self.matches.compact) return;
      const timeline = createTimeline({
        autoplay: false,
        defaults: { ease: 'out(3)' },
        onBegin: () => {
          if (root.current) root.current.dataset.state = 'blooming';
        },
        onComplete: () => {
          if (root.current) root.current.dataset.state = 'bloomed';
        },
      })
        .add('.garden-box', { scale: [0.96, 1], duration: 650 }, 0)
        .add('.garden-lid', { x: [0, 65], y: [0, -157], rotate: [0, 16], duration: 1200 }, 150)
        .add(
          '.garden-stem',
          { scaleY: [0, 1], opacity: [0, 1], duration: 900, delay: stagger(140) },
          450,
        )
        .add(
          '.garden-flower',
          {
            scale: [0, 1],
            rotate: [-30, 0],
            opacity: [0, 1],
            duration: 850,
            delay: stagger(140),
            ease: 'outBack',
          },
          700,
        )
        .add(
          '.garden-spark',
          { scale: [0, 1], opacity: [0, 1], rotate: [-35, 0], duration: 650, delay: stagger(90) },
          1000,
        );
      replay.current = () => timeline.restart();
      timeline.play();
    });
    return () => {
      replay.current = () => {};
      scope.revert();
    };
  }, []);

  return (
    <figure className="sign-in-garden" ref={root} aria-label="A paper gift blooming with flowers">
      <svg className="garden-art" viewBox="0 0 480 400" aria-hidden="true" focusable="false">
        <path
          className="garden-halo"
          d="M69 229 58 198 65 157 85 129 110 103 151 89 181 74 228 80 264 74 301 92 335 101 358 133 378 162 382 201 372 237 352 269 314 292 280 312 232 309 194 318 152 301 114 288 85 260Z"
        />
        <path
          className="garden-orbit"
          d="M55 259C2 167 90 40 208 55M325 322c102-15 131-110 93-172"
        />
        <ellipse className="garden-shadow" cx="243" cy="364" rx="126" ry="12" />
        <g className="garden-stem">
          <path d="M229 282Q189 221 157 158" />
          <path
            className="garden-leaf"
            d="M195 225q-61-5-49-43 37 0 49 43Zm12 23q-7-52 30-55 12 31-30 55Z"
          />
        </g>
        <g className="garden-stem">
          <path d="M245 280q27-83 14-163" />
          <path
            className="garden-leaf"
            d="M259 217q-40-18-29-51 34 5 29 51Zm2-34q45-6 44-40-35-1-44 40Z"
          />
        </g>
        <g className="garden-stem">
          <path d="M264 280q30-38 64-89" />
          <path className="garden-leaf" d="M290 247q-5-47 28-46 10 29-28 46Z" />
        </g>
        <g className="garden-flower">
          <g transform="translate(154 147)">
            {[0, 60, 120, 180, 240, 300].map((angle) => (
              <ellipse
                className="garden-petal coral"
                key={angle}
                cx="0"
                cy="-23"
                rx="13"
                ry="25"
                transform={`rotate(${angle})`}
              />
            ))}
            <circle className="garden-center" r="13" />
          </g>
        </g>
        <g className="garden-flower">
          <g transform="translate(259 110)">
            {[0, 72, 144, 216, 288].map((angle) => (
              <ellipse
                className="garden-petal blue"
                key={angle}
                cx="0"
                cy="-21"
                rx="15"
                ry="24"
                transform={`rotate(${angle})`}
              />
            ))}
            <circle className="garden-center" r="14" />
          </g>
        </g>
        <g className="garden-flower">
          <g transform="translate(330 186)">
            {[0, 72, 144, 216, 288].map((angle) => (
              <ellipse
                className="garden-petal yellow"
                key={angle}
                cx="0"
                cy="-17"
                rx="11"
                ry="20"
                transform={`rotate(${angle})`}
              />
            ))}
            <circle className="garden-center blue" r="11" />
          </g>
        </g>
        <g className="garden-box">
          <path className="garden-box-side" d="m155 255 20 100 145-3 14-103Z" />
          <path className="garden-box-front" d="m154 253 167-2-3 99-158 5Z" />
          <path className="garden-ribbon" d="m219 253 28-1 2 101-30 1Z" />
          <path className="garden-fold" d="m166 340 41-1M265 266l41-1" />
          <path className="garden-tag" d="m267 290 33-7 8 27-34 8-9-13Z" />
          <path className="garden-heart" d="M283 295c-8-5-13 6 4 12 13-12 4-18-4-12Z" />
        </g>
        <g className="garden-lid">
          <path
            className="garden-bow"
            d="M234 233c-59-45-53-68-26-56 21 9 26 56 26 56Zm0 0c58-45 53-68 26-56-21 9-26 56-26 56Z"
          />
          <path className="garden-lid-paper" d="m145 232 184-3 5 29-192 5Z" />
          <path className="garden-ribbon" d="m218 231 29-1 1 31-29 1Z" />
        </g>
        <g className="garden-spark">
          <path className="garden-star" d="m77 117 6 16 17 6-17 6-6 17-6-17-17-6 17-6Z" />
        </g>
        <g className="garden-spark">
          <path className="garden-heart" d="M357 57c-14-12-30 6 5 27 24-31 1-39-5-27Z" />
        </g>
        <g className="garden-spark">
          <path className="garden-star" d="m399 243 5 12 13 5-13 5-5 13-5-13-13-5 13-5Z" />
        </g>
        <g className="garden-spark">
          <circle className="garden-dot" cx="95" cy="302" r="5" />
          <circle className="garden-dot" cx="383" cy="114" r="4" />
        </g>
      </svg>
      <figcaption>
        <p>A little thought. A lot of joy.</p>
        <button
          type="button"
          className="garden-replay text-button"
          onClick={() => replay.current()}
        >
          Make it bloom <span aria-hidden="true">↗</span>
        </button>
      </figcaption>
    </figure>
  );
}
