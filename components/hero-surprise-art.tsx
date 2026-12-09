'use client';

import Image from 'next/image';
import { useEffect, useRef } from 'react';
import { createScope, createTimeline } from 'animejs';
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
        defaults: { ease: 'out(4)' },
        onBegin: () => {
          if (root.current) root.current.dataset.state = 'revealing';
        },
        onComplete: () => {
          if (root.current) root.current.dataset.state = 'settled';
        },
      })
        .add(
          '.surprise-layer--hamper',
          {
            opacity: [0, 1],
            x: [35, 0],
            y: [50, 0],
            scale: [0.88, 1],
            rotateY: [-8, 0],
            duration: 1050,
          },
          850,
        )
        .add(
          '.surprise-layer--bouquet',
          {
            opacity: [0, 1],
            x: [-30, 0],
            y: [30, 0],
            scale: [0.9, 1],
            rotate: [-7, 0],
            duration: 1000,
          },
          1020,
        )
        .add(
          '.surprise-layer--teddy',
          {
            opacity: [0, 1],
            y: [40, 0],
            scale: [0.85, 1],
            rotate: [5, 0],
            duration: 900,
          },
          1200,
        );
    });
    return () => scope.revert();
  }, [active]);

  return (
    <div
      className="surprise-artwork"
      ref={root}
      role="img"
      aria-label="Gift inspiration: a bouquet, curated hamper and teddy bear."
    >
      <div className="surprise-still-life">
        <div className="surprise-layer surprise-layer--bouquet">
          <Image
            src="/illustrations/gift-bouquet-v3.png"
            alt=""
            width={1086}
            height={1448}
            sizes="(max-width: 600px) 55vw, 260px"
            loading="eager"
          />
        </div>
        <div className="surprise-layer surprise-layer--hamper">
          <Image
            src="/illustrations/gift-hamper-v3.png"
            alt=""
            width={1448}
            height={1086}
            sizes="(max-width: 600px) 70vw, 340px"
            loading="eager"
          />
        </div>
        <div className="surprise-layer surprise-layer--teddy">
          <Image
            src="/illustrations/gift-teddy-v3.png"
            alt=""
            width={1086}
            height={1448}
            sizes="(max-width: 600px) 36vw, 170px"
            loading="eager"
          />
        </div>
      </div>
    </div>
  );
}
