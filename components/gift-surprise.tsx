'use client';

import { useCallback, useEffect, useId, useRef, useState, type PointerEvent } from 'react';
import { createScope, createTimeline } from 'animejs';
import { HeroSurpriseArt } from './hero-surprise-art';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { observeScrollActivity } from '@/lib/scroll-activity';

gsap.registerPlugin(useGSAP);
export function GiftSurprise() {
  const scope = useRef<HTMLDivElement>(null),
    trigger = useRef<HTMLButtonElement>(null),
    resetButton = useRef<HTMLButtonElement>(null),
    animation = useRef<gsap.core.Timeline | null>(null),
    ribbon = useRef<ReturnType<typeof createTimeline> | null>(null),
    paperMotion = useRef<ReturnType<typeof createScope> | null>(null),
    tilt = useRef<{ x: gsap.QuickToFunc; y: gsap.QuickToFunc; z: gsap.QuickToFunc } | null>(null),
    scrolling = useRef(false),
    transitioning = useRef(false);
  const [opened, setOpened] = useState(false),
    [busy, setBusy] = useState(false),
    [closing, setClosing] = useState(false);
  useEffect(() => () => paperMotion.current?.revert(), []);
  const id = useId();
  const { contextSafe } = useGSAP({ scope });
  const stopTilt = useCallback(() => {
    if (tilt.current) {
      tilt.current.x.tween.kill();
      tilt.current.y.tween.kill();
      tilt.current.z.tween.kill();
      tilt.current = null;
    }
    gsap.killTweensOf('.parcel-object, .parcel-bow, .parcel-shadow');
  }, []);
  useEffect(
    () =>
      observeScrollActivity(
        contextSafe((active: boolean) => {
          scrolling.current = active;
          if (!active || busy || opened || transitioning.current) return;
          if (!tilt.current && !gsap.isTweening('.parcel-object, .parcel-bow, .parcel-shadow'))
            return;
          stopTilt();
          gsap.set('.parcel-object', { rotationX: 0, rotationY: 0, rotation: -4, y: 0 });
          gsap.set('.parcel-shadow', { scaleX: 1, opacity: 1 });
          gsap.set('.parcel-bow', { rotation: 0 });
        }),
      ),
    [busy, opened, contextSafe, stopTilt],
  );
  const canTilt = (event: PointerEvent<HTMLButtonElement>) =>
    event.pointerType === 'mouse' &&
    !busy &&
    !opened &&
    !scrolling.current &&
    !transitioning.current &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const enter = (event: PointerEvent<HTMLButtonElement>) => {
    if (!canTilt(event)) return;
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
  };
  const move = (event: PointerEvent<HTMLButtonElement>) => {
    if (!canTilt(event)) return;
    if (!tilt.current) enter(event);
    if (!tilt.current) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = Math.max(-1, Math.min(1, ((event.clientX - bounds.left) / bounds.width) * 2 - 1));
    const y = Math.max(-1, Math.min(1, ((event.clientY - bounds.top) / bounds.height) * 2 - 1));
    tilt.current.x(-y * 10);
    tilt.current.y(x * 14);
    tilt.current.z(-4 + x * 3);
  };
  const leave = () => {
    if (busy || opened || transitioning.current) return;
    stopTilt();
    const duration =
      scrolling.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 0.5;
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
    setBusy(true);
    const finish = () => {
      transitioning.current = false;
      setOpened(true);
      setBusy(false);
      requestAnimationFrame(() => resetButton.current?.focus({ preventScroll: true }));
    };
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      gsap.set('.parcel-lid', { opacity: 0 });
      gsap.set('.parcel-body', { opacity: 0 });
      gsap.set('.parcel-shadow', { opacity: 0 });
      gsap.set('.gift-surprise__reveal', { opacity: 1, xPercent: -50, y: 0, rotation: 0 });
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
        { y: -185, x: 48, rotation: -19, opacity: 0, duration: 0.7, ease: 'power3.inOut' },
        0.7,
      )
      .to(
        '.parcel-body',
        { y: 105, rotation: 5, opacity: 0, duration: 0.58, ease: 'power2.in' },
        0.95,
      )
      .to('.parcel-shadow', { opacity: 0, duration: 0.45 }, 0.95)
      .fromTo(
        '.gift-surprise__reveal',
        { xPercent: -50, y: 55, rotation: 0, opacity: 0 },
        { xPercent: -50, y: 0, rotation: 0, opacity: 1, duration: 0.8, ease: 'power3.out' },
        0.95,
      )
      .to({}, { duration: 0.1 }, 2.35);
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
          '.parcel-bow',
          '.parcel-shadow',
          '.present-prompt',
        ],
        { clearProps: 'transform,opacity' },
      );
      setOpened(false);
      setBusy(false);
      setClosing(false);
      requestAnimationFrame(() => trigger.current?.focus({ preventScroll: true }));
    };
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      finish();
      return;
    }
    setBusy(true);
    setClosing(true);
    paperMotion.current?.add(() => {
      createTimeline({ defaults: { duration: 420, ease: 'in(3)' } }).add(
        '.surprise-still-life',
        { y: 55, scale: 0.9, opacity: 0 },
        0,
      );
    });
    ribbon.current?.reverse();
    animation.current = gsap
      .timeline({ onComplete: finish })
      .to('.gift-surprise__reveal', { opacity: 0, y: 85, duration: 0.4, ease: 'power2.in' }, 0.16)
      .to(
        '.parcel-body',
        { y: 0, rotation: 0, opacity: 1, duration: 0.45, ease: 'power3.out' },
        0.4,
      )
      .to(
        '.parcel-lid',
        { x: 0, y: 0, rotation: 0, opacity: 1, duration: 0.55, ease: 'back.out(1.2)' },
        0.5,
      )
      .to('.parcel-object', { rotation: -4, scale: 1, duration: 0.4 }, 0.5)
      .to('.parcel-shadow', { opacity: 1, duration: 0.4 }, 0.55);
  };
  return (
    <div
      ref={scope}
      className={'gift-surprise ' + (opened ? 'is-open' : '')}
      data-testid="gift-surprise"
      aria-busy={busy}
    >
      <div className="parcel-shadow" aria-hidden="true" />
      <button
        ref={trigger}
        className="present-trigger"
        type="button"
        onClick={() => contextSafe(open)()}
        onPointerEnter={(event) => contextSafe(enter)(event)}
        onPointerMove={(event) => contextSafe(move)(event)}
        onPointerLeave={() => contextSafe(leave)()}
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
        <HeroSurpriseArt active={opened || busy} />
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
          <HeroSurpriseArt active={false} />
          <p>A find worth giving.</p>
        </div>
      </noscript>
    </div>
  );
}
