'use client';

import { useId, useLayoutEffect, useRef, useState, type PointerEvent } from 'react';
import { createScope, createTimeline } from 'animejs';
import { HeroSurpriseArt } from './hero-surprise-art';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(useGSAP);
export function GiftSurprise() {
  const scope = useRef<HTMLDivElement>(null),
    trigger = useRef<HTMLButtonElement>(null),
    resetButton = useRef<HTMLButtonElement>(null),
    animation = useRef<gsap.core.Timeline | null>(null),
    ribbon = useRef<ReturnType<typeof createTimeline> | null>(null),
    paperMotion = useRef<ReturnType<typeof createScope> | null>(null),
    tilt = useRef<{ x: gsap.QuickToFunc; y: gsap.QuickToFunc; z: gsap.QuickToFunc } | null>(null),
    pointer = useRef<{ x: number; y: number } | null>(null),
    transitioning = useRef(false);
  const [phase, setPhase] = useState<'closed' | 'opening' | 'open' | 'closing'>('closed');
  const closing = phase === 'closing';
  const opened = phase === 'open' || closing;
  const busy = phase === 'opening' || closing;
  // Next preserves this page on Back, but animation contexts revert while hidden.
  // Complete the user's last intent and let CSS render that resting state.
  useLayoutEffect(
    () => () => {
      animation.current?.kill();
      paperMotion.current?.revert();
      animation.current = null;
      paperMotion.current = null;
      ribbon.current = null;
      tilt.current = null;
      pointer.current = null;
      transitioning.current = false;
      setPhase((previous) => (previous === 'opening' || previous === 'open' ? 'open' : 'closed'));
    },
    [],
  );
  const id = useId();
  const { contextSafe } = useGSAP({ scope });
  const stopTilt = () => {
    if (tilt.current) {
      tilt.current.x.tween.kill();
      tilt.current.y.tween.kill();
      tilt.current.z.tween.kill();
      tilt.current = null;
    }
    gsap.killTweensOf('.parcel-object, .parcel-bow, .parcel-shadow');
  };
  const startTilt = () => {
    stopTilt();
    const settings = { duration: 0.35, ease: 'power2.out' };
    tilt.current = {
      x: gsap.quickTo('.parcel-object', 'rotationX', settings),
      y: gsap.quickTo('.parcel-object', 'rotationY', settings),
      z: gsap.quickTo('.parcel-object', 'rotation', settings),
    };
    gsap.to('.parcel-object', { y: -16, duration: 0.35, ease: 'power2.out' });
    gsap.to('.parcel-shadow', { scaleX: 0.85, opacity: 0.6, duration: 0.35 });
    gsap.to('.parcel-bow', {
      keyframes: [
        { rotation: -7, duration: 0.12 },
        { rotation: 6, duration: 0.18 },
        { rotation: 0, duration: 0.2 },
      ],
      ease: 'power2.inOut',
    });
    return tilt.current;
  };
  const move = (event: PointerEvent<HTMLButtonElement>) => {
    if (event.pointerType !== 'mouse' || busy || opened || transitioning.current) return;
    // Scrolling can move the parcel under a stationary pointer.
    if (pointer.current?.x === event.clientX && pointer.current.y === event.clientY) return;
    pointer.current = { x: event.clientX, y: event.clientY };
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const motion = tilt.current ?? contextSafe(startTilt)();
    const x = Math.max(-1, Math.min(1, ((event.clientX - bounds.left) / bounds.width) * 2 - 1));
    const y = Math.max(-1, Math.min(1, ((event.clientY - bounds.top) / bounds.height) * 2 - 1));
    motion.x(-y * 10);
    motion.y(x * 14);
    motion.z(-4 + x * 3);
  };
  const leave = (event: PointerEvent<HTMLButtonElement>) => {
    if (event.pointerType === 'mouse') pointer.current = { x: event.clientX, y: event.clientY };
    if (!tilt.current || busy || opened || transitioning.current) return;
    stopTilt();
    const duration = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 0.5;
    gsap.to('.parcel-object', {
      rotationX: 0,
      rotationY: 0,
      rotation: -4,
      y: 0,
      duration,
      ease: 'power3.out',
    });
    gsap.to('.parcel-shadow', { scaleX: 1, opacity: 1, duration });
    gsap.to('.parcel-bow', { rotation: 0, duration, ease: 'power3.out' });
  };
  const open = () => {
    if (busy || opened || transitioning.current) return;
    transitioning.current = true;
    stopTilt();
    gsap.set('.parcel-bow', { rotation: 0 });
    setPhase('opening');
    const finish = () => {
      transitioning.current = false;
      setPhase('open');
      requestAnimationFrame(() => {
        if (document.activeElement === document.body || document.activeElement === trigger.current)
          resetButton.current?.focus({ preventScroll: true });
      });
    };
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      finish();
      return;
    }
    animation.current = gsap
      .timeline({ onComplete: finish })
      .to('.present-prompt', { opacity: 0, duration: 0.16 }, 0)
      .to(
        '.parcel-object',
        {
          rotation: -4,
          rotationX: 0,
          rotationY: 0,
          scaleX: 1.025,
          scaleY: 0.98,
          y: 0,
          duration: 0.18,
          ease: 'power2.in',
        },
        0,
      )
      .to('.parcel-object', { scaleX: 1, scaleY: 1, duration: 0.48, ease: 'power3.out' }, 0.18)
      .to(
        '.parcel-lid',
        { y: -185, x: 48, rotation: -19, opacity: 0, duration: 0.56, ease: 'power3.inOut' },
        0.48,
      )
      .to(
        '.parcel-body',
        { y: 105, rotation: 5, opacity: 0, duration: 0.45, ease: 'power2.in' },
        0.61,
      )
      .to('.parcel-shadow', { opacity: 0, duration: 0.36 }, 0.61)
      .fromTo(
        '.gift-surprise__reveal',
        { xPercent: -50, y: 36, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.52, ease: 'power3.out' },
        0.75,
      )
      // Keep the last layer and the reset control on the same clock.
      .from(
        '.surprise-layer--hamper',
        {
          opacity: 0,
          x: 32,
          y: 46,
          scale: 0.88,
          rotationY: -8,
          duration: 0.64,
          ease: 'power3.out',
        },
        0.75,
      )
      .from(
        '.surprise-layer--bouquet',
        {
          opacity: 0,
          x: -26,
          y: 26,
          scale: 0.9,
          rotation: -7,
          duration: 0.62,
          ease: 'power3.out',
        },
        0.86,
      )
      .from(
        '.surprise-layer--teddy',
        {
          opacity: 0,
          y: 36,
          scale: 0.85,
          rotation: 5,
          duration: 0.6,
          ease: 'back.out(1.35)',
        },
        0.99,
      )
      .from(
        '.gift-surprise__reveal h2',
        { opacity: 0, y: 8, duration: 0.32, ease: 'power2.out' },
        1.2,
      );
    paperMotion.current?.revert();
    paperMotion.current = createScope({ root: scope }).add(() => {
      ribbon.current = createTimeline({ defaults: { ease: 'inOut(3)' } })
        .add(
          '.parcel-bow__left',
          { x: -55, rotate: -40, scaleX: 0.15, opacity: 0, duration: 450 },
          200,
        )
        .add(
          '.parcel-bow__right',
          { x: 55, rotate: 40, scaleX: 0.15, opacity: 0, duration: 450 },
          200,
        )
        .add('.parcel-bow__knot', { scale: 0.3, opacity: 0, duration: 280 }, 280)
        .add('.parcel-body__ribbon', { scaleY: 0, duration: 450 }, 250)
        .add('.parcel-lid__ribbon', { scaleX: 0, duration: 350 }, 300);
    });
  };
  const reset = () => {
    if (busy || transitioning.current) return;
    transitioning.current = true;
    animation.current?.kill();
    const finish = () => {
      transitioning.current = false;
      paperMotion.current?.revert();
      paperMotion.current = null;
      ribbon.current = null;
      gsap.set(
        [
          '.parcel-object',
          '.parcel-lid',
          '.parcel-body',
          '.gift-surprise__reveal',
          '.gift-surprise__reveal h2',
          '.surprise-layer',
          '.parcel-bow',
          '.parcel-shadow',
          '.present-prompt',
        ],
        { clearProps: 'transform,opacity' },
      );
      setPhase('closed');
      requestAnimationFrame(() => {
        if (document.activeElement === document.body)
          trigger.current?.focus({ preventScroll: true });
      });
    };
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      finish();
      return;
    }
    setPhase('closing');
    // Back can restore the open artwork without any prior inline transforms.
    gsap.set('.parcel-body', { y: 105, rotation: 5, opacity: 0 });
    gsap.set('.parcel-lid', { y: -185, x: 48, rotation: -19, opacity: 0 });
    gsap.set('.parcel-shadow', { opacity: 0 });
    ribbon.current?.reverse();
    animation.current = gsap
      .timeline({ onComplete: finish })
      .to(
        '.gift-surprise__reveal',
        { opacity: 0, y: 62, scale: 0.92, duration: 0.29, ease: 'power2.in' },
        0,
      )
      .to(
        '.parcel-body',
        { y: 0, rotation: 0, opacity: 1, duration: 0.45, ease: 'power3.out' },
        0.18,
      )
      .to(
        '.parcel-lid',
        { x: 0, y: 0, rotation: 0, opacity: 1, duration: 0.48, ease: 'back.out(1.2)' },
        0.23,
      )
      .to(
        '.parcel-object',
        { rotation: -4, scale: 1, y: 0, rotationX: 0, rotationY: 0, duration: 0.32 },
        0.23,
      )
      .to('.parcel-shadow', { opacity: 1, scaleX: 1, duration: 0.35 }, 0.25);
  };
  return (
    <div
      ref={scope}
      className={'gift-surprise ' + (opened ? 'is-open' : '')}
      data-phase={phase}
      data-testid="gift-surprise"
      aria-busy={busy}
    >
      <div className="parcel-shadow" aria-hidden="true" />
      <button
        ref={trigger}
        className="present-trigger"
        type="button"
        onClick={() => contextSafe(open)()}
        onPointerMove={move}
        onPointerLeave={(event) => contextSafe(leave)(event)}
        disabled={busy}
        aria-expanded={opened}
        aria-controls={id}
        aria-label="Open your surprise gift"
        aria-hidden={opened}
        tabIndex={opened ? -1 : 0}
      >
        <span className="parcel-object" aria-hidden="true">
          <span className="parcel-body">
            <i className="parcel-body__side" />
            <i className="parcel-body__ribbon" />
            <i className="parcel-tag">for you</i>
          </span>
          <span className="parcel-lid">
            <i className="parcel-lid__top" />
            <i className="parcel-lid__ribbon" />
            <span className="parcel-bow">
              <i className="parcel-bow__left" />
              <i className="parcel-bow__right" />
              <i className="parcel-bow__knot" />
            </span>
          </span>
        </span>
        <span className="present-prompt">
          <svg width="42" height="36" viewBox="0 0 42 36" fill="none" aria-hidden="true">
            <path
              d="M39 30C19 34 7 25 12 5M5 12l7-7 5 9"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          Go on, unwrap it
        </span>
      </button>
      <div
        id={id}
        className="gift-surprise__reveal"
        hidden={!opened && !busy}
        aria-hidden={!opened || closing}
        inert={!opened || closing}
      >
        <HeroSurpriseArt state={opened ? 'settled' : busy ? 'revealing' : undefined} />
        <h2>A find worth giving.</h2>
        {opened && (
          <button
            ref={resetButton}
            type="button"
            className="text-button gift-surprise__reset"
            disabled={busy}
            onClick={() => contextSafe(reset)()}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M3 10a9 9 0 1 1 2.8 8.4M3 4v6h6"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            {closing ? 'Wrapping…' : 'Wrap it again'}
          </button>
        )}
      </div>
      <p className="visually-hidden" role="status">
        {opened
          ? 'Your surprise is open: a bouquet, curated hamper and teddy bear. Wrap it again whenever you like.'
          : ''}
      </p>
      <noscript>
        <style>{'.present-trigger{display:none!important}'}</style>
        <div className="gift-surprise__no-script">
          <HeroSurpriseArt />
          <p>A find worth giving.</p>
        </div>
      </noscript>
    </div>
  );
}
