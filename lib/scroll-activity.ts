'use client';

// One passive listener shared by the hero and footer; no React renders per scroll event.
const listeners = new Set<(active: boolean) => void>();
let active = false;
let idleTimer: number | undefined;
let lastScrollAt = 0;
const quietInterval = 180;

function notify(next: boolean) {
  if (active === next) return;
  active = next;
  listeners.forEach((listener) => listener(active));
}

function checkIdle() {
  const remaining = quietInterval - (performance.now() - lastScrollAt);
  if (remaining > 0) {
    idleTimer = window.setTimeout(checkIdle, remaining);
    return;
  }
  idleTimer = undefined;
  notify(false);
}

function onScroll() {
  lastScrollAt = performance.now();
  notify(true);
  // Trackpads emit many tiny scroll/scrollend pairs. Wait for actual quiet;
  // a single shared timer avoids restarting animations or timers for every delta.
  if (idleTimer === undefined) idleTimer = window.setTimeout(checkIdle, quietInterval);
}

export function observeScrollActivity(listener: (active: boolean) => void) {
  if (!listeners.size) {
    window.addEventListener('scroll', onScroll, { passive: true });
  }
  listeners.add(listener);
  listener(active);
  return () => {
    listeners.delete(listener);
    if (!listeners.size) {
      window.removeEventListener('scroll', onScroll);
      window.clearTimeout(idleTimer);
      idleTimer = undefined;
      active = false;
    }
  };
}
