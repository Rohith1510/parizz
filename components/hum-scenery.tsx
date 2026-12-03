'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { waapi, createScope, stagger } from 'animejs';

type Flower = {
  x: number;
  size: number;
  lean: number;
  head: string;
  tone: string;
  stems: number;
  leaf?: 'left' | 'right' | 'both';
};
const distant: Flower[] = [
  { x: 3, size: 0.45, lean: 4, head: 'o', tone: 'coral', stems: 2, leaf: 'right' },
  { x: 8, size: 0.55, lean: -2, head: '*', tone: 'pear', stems: 2, leaf: 'right' },
  { x: 14, size: 0.5, lean: -4, head: 'o', tone: 'blue', stems: 1 },
  { x: 21, size: 0.65, lean: 2, head: 'u', tone: 'coral', stems: 2, leaf: 'left' },
  { x: 26, size: 0.55, lean: 1, head: 'o', tone: 'pear', stems: 1 },
  { x: 38, size: 0.55, lean: -2, head: '*', tone: 'coral', stems: 2 },
  { x: 44, size: 0.5, lean: 4, head: 'x', tone: 'coral', stems: 1 },
  { x: 57, size: 0.55, lean: -2, head: 'o', tone: 'blue', stems: 2 },
  { x: 63, size: 0.48, lean: 3, head: '*', tone: 'pear', stems: 1 },
  { x: 72, size: 0.62, lean: -2, head: 'u', tone: 'coral', stems: 2 },
  { x: 80, size: 0.5, lean: 3, head: 'o', tone: 'pear', stems: 1 },
  { x: 88, size: 0.58, lean: -3, head: '*', tone: 'coral', stems: 2 },
  { x: 95, size: 0.48, lean: -3, head: 'o', tone: 'coral', stems: 1 },
];
const middle: Flower[] = [
  { x: 19, size: 0.95, lean: -5, head: 'u', tone: 'coral', stems: 3, leaf: 'both' },
  { x: 23, size: 0.8, lean: 3, head: 'o', tone: 'pear', stems: 2, leaf: 'left' },
  { x: 26, size: 1.08, lean: -1, head: '*', tone: 'coral', stems: 4, leaf: 'both' },
  { x: 32, size: 0.86, lean: 3, head: 'o', tone: 'mint', stems: 2, leaf: 'left' },
  { x: 36, size: 1, lean: 3, head: 'x', tone: 'blue', stems: 3, leaf: 'right' },
  { x: 38, size: 0.7, lean: -2, head: 'o', tone: 'coral', stems: 1 },
];
const foreground: Flower[] = [
  { x: 3, size: 1.25, lean: 4, head: '*', tone: 'pear', stems: 3, leaf: 'both' },
  { x: 45.5, size: 1.3, lean: -3, head: 'u', tone: 'coral', stems: 2, leaf: 'right' },
  { x: 96.8, size: 1.1, lean: -5, head: 'o', tone: 'blue', stems: 1, leaf: 'left' },
];

function Paper({ kind }: { kind: string }) {
  return (
    <span className={'hum-paper ' + kind}>
      <i />
      <i />
    </span>
  );
}
function Plant({ flower }: { flower: Flower }) {
  return (
    <span
      className="hum-plant"
      style={
        {
          '--plant-x': flower.x + '%',
          '--plant-size-factor': flower.size,
          '--plant-lean': flower.lean + 'deg',
        } as CSSProperties
      }
    >
      <i className={'hum-plant__head hum-plant__head--' + flower.tone}>{flower.head}</i>
      <span className="hum-plant__stem">
        {Array.from({ length: flower.stems }, (_, i) => (
          <i key={i}>l</i>
        ))}
      </span>
      {(flower.leaf === 'left' || flower.leaf === 'both') && (
        <i className="hum-leaf hum-leaf--left">(</i>
      )}
      {(flower.leaf === 'right' || flower.leaf === 'both') && (
        <i className="hum-leaf hum-leaf--right">)</i>
      )}
    </span>
  );
}

export function HumScenery({ footer = false }: { footer?: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);
  const pausePreference = useRef(false);
  const syncMotion = useRef(() => {});
  useEffect(() => {
    pausePreference.current = paused;
    syncMotion.current();
  }, [paused]);
  useEffect(() => {
    const element = root.current;
    if (!element) return;
    let visible = false;
    const scope = createScope({
      root,
      mediaQueries: { reduced: '(prefers-reduced-motion: reduce)' },
    }).add((self) => {
      const reduced = !self || self.matches.reduced;
      const motions: ReturnType<typeof waapi.animate>[] = [];
      if (!reduced) {
        const breeze = { alternate: true, loop: true, ease: 'inOutSine', autoplay: false };
        // Whole transform strings use native compositor animation, with no per-frame JS writes.
        if (!footer)
          motions.push(
            waapi.animate('.hum-plant', {
              ...breeze,
              transform: ['rotate(-6deg)', 'rotate(6deg)'],
              duration: (_: unknown, i = 0) => 2800 + (i % 4) * 220,
              delay: stagger(75),
            }),
          );
        motions.push(
          waapi.animate('.hum-soil--mint', {
            ...breeze,
            transform: ['translate3d(-24px, -4px, 0)', 'translate3d(24px, 4px, 0)'],
            duration: 3800,
          }),
          waapi.animate('.hum-soil--green', {
            ...breeze,
            transform: ['translate3d(18px, 3px, 0)', 'translate3d(-18px, -3px, 0)'],
            duration: 3100,
          }),
        );
      }
      syncMotion.current = () => {
        const running = !reduced && visible && !document.hidden && !pausePreference.current;
        motions.forEach((motion) => (running ? motion.resume() : motion.pause()));
        element.dataset.motion = reduced
          ? 'reduced'
          : pausePreference.current
            ? 'paused'
            : running
              ? 'running'
              : 'offscreen';
      };
      syncMotion.current();
    });
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      syncMotion.current();
    });
    observer.observe(element);
    const onVisibility = () => syncMotion.current();
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      syncMotion.current = () => {};
      scope.revert();
    };
  }, [footer]);
  return (
    <>
      <div
        ref={root}
        className={'hum-scenery ' + (footer ? 'hum-scenery--footer' : 'hum-scenery--hero')}
        aria-hidden="true"
      >
        {!footer && (
          <>
            <Paper kind="hum-hill hum-hill--far" />
            <Paper kind="hum-hill hum-hill--near" />
          </>
        )}
        <div className="hum-ground">
          <Paper kind="hum-soil hum-soil--mint" />
          {!footer && (
            <>
              <div className="hum-plot hum-plot--distant">
                {distant.map((flower, i) => (
                  <Plant key={i} flower={flower} />
                ))}
              </div>
              <div className="hum-plot hum-plot--middle">
                {middle.map((flower, i) => (
                  <Plant key={i} flower={flower} />
                ))}
              </div>
            </>
          )}
          <Paper kind="hum-soil hum-soil--green" />
          {!footer && (
            <>
              <div className="hum-seedlings">
                {[52, 57, 63, 68, 74, 79].map((x) => (
                  <span key={x} style={{ left: x + '%' }}>
                    v
                  </span>
                ))}
              </div>
              <div className="hum-plot hum-plot--front">
                {foreground.map((flower, i) => (
                  <Plant key={i} flower={flower} />
                ))}
              </div>
            </>
          )}
          <Paper kind="hum-soil hum-soil--kraft" />
        </div>
      </div>
      <button
        className={'scenery-toggle ' + (footer ? 'scenery-toggle--footer' : '')}
        type="button"
        aria-label={(paused ? 'Play ' : 'Pause ') + (footer ? 'footer' : 'hero') + ' scenery'}
        title={paused ? 'Play scenery' : 'Pause scenery'}
        onClick={() => setPaused((value) => !value)}
      >
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
          {paused ? (
            <path d="m5 3 8 5-8 5Z" fill="currentColor" />
          ) : (
            <path
              d="M5 3v10M11 3v10"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          )}
        </svg>
      </button>
    </>
  );
}
