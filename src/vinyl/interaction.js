/** Shared, DOM-free interaction logic. Time is in milliseconds. */
export const TRANSITION_MS = 1050;
export const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';
export const FINE_POINTER_QUERY = '(hover: hover) and (pointer: fine)';

export function createVinylMotionController({
  reducedMotion = false,
  setTimer = (callback, delay) => setTimeout(callback, delay),
  clearTimer = (id) => clearTimeout(id),
  onChange = () => {},
} = {}) {
  let state = Object.freeze({ phase: 'closed', expanded: false, reducedMotion: Boolean(reducedMotion) });
  let timer = null;
  let version = 0;
  let disposed = false;
  const cancel = () => {
    version += 1;
    if (timer !== null) clearTimer(timer);
    timer = null;
  };
  const publish = (next) => {
    if (disposed || Object.keys(next).every((key) => next[key] === state[key])) return;
    state = Object.freeze(next);
    onChange(state);
  };
  const settle = () => {
    if (disposed) return;
    cancel();
    publish({ ...state, phase: state.expanded ? 'open' : 'closed' });
  };
  const setExpanded = (expanded) => {
    if (disposed || expanded === state.expanded) return;
    cancel();
    const token = version;
    const next = { ...state, expanded, phase: state.reducedMotion ? (expanded ? 'open' : 'closed') : (expanded ? 'opening' : 'closing') };
    // Schedule before notifying so a reentrant subscriber can safely reverse.
    if (!next.reducedMotion) {
      timer = setTimer(() => {
        if (disposed || token !== version) return;
        timer = null;
        settle();
      }, TRANSITION_MS);
    }
    publish(next);
  };
  return {
    getSnapshot: () => state,
    toggle: () => setExpanded(!state.expanded),
    close: () => setExpanded(false),
    settle,
    setReducedMotion(value) {
      if (disposed || Boolean(value) === state.reducedMotion) return;
      cancel();
      publish({ ...state, reducedMotion: Boolean(value), phase: state.expanded ? 'open' : 'closed' });
    },
    dispose() { disposed = true; cancel(); },
  };
}

const finite = (value, fallback = 0) => Number.isFinite(value) ? value : fallback;
export const clamp = (value, min, max) => Math.min(max, Math.max(min, finite(value, min)));

/** Rect must come from the stable, untransformed hit area; remeasure per event. */
export function normalizePointer(clientX, clientY, rect) {
  if (!rect || ![clientX, clientY, rect.left, rect.top, rect.width, rect.height].every(Number.isFinite)
    || rect.width <= 0 || rect.height <= 0) return { x: 0, y: 0 };
  return {
    x: clamp(((clientX - rect.left) / rect.width) * 2 - 1, -1, 1),
    y: clamp(((clientY - rect.top) / rect.height) * 2 - 1, -1, 1),
  };
}

/** Exponential damping: splitting elapsed time into frames produces the same result. */
export function damp(current, target, deltaMs, rate = 12) {
  const start = finite(current);
  const end = finite(target, start);
  const elapsed = Math.max(0, finite(deltaMs));
  const speed = Math.max(0, finite(rate, 12));
  return start + (end - start) * -Math.expm1(-speed * elapsed / 1000);
}

export const NEUTRAL_TILT = Object.freeze({ tiltX: 0, tiltY: 0, lightX: 50, lightY: 50, glare: 0, shadowX: 0, shadowY: 0 });
export function pointerTilt({ x, y }) {
  x = clamp(finite(x), -1, 1);
  y = clamp(finite(y), -1, 1);
  return { tiltX: -y * 10, tiltY: x * 10, lightX: (x + 1) * 50, lightY: (y + 1) * 50, glare: 0.42, shadowX: -x * 14, shadowY: -y * 14 };
}

/** Injectable animation driver; one RAF at most, no React work on movement. */
export function createTiltController({ requestFrame, cancelFrame, now, write }) {
  let current = { ...NEUTRAL_TILT };
  let target = { ...current };
  let frame = null;
  let generation = 0;
  let previous = 0;
  let enabled = true;
  let reducedMotion = false;
  let focused = false;
  let disposed = false;
  const cancel = () => {
    generation += 1;
    if (frame !== null) cancelFrame(frame);
    frame = null;
  };
  const animate = (timestamp, token) => {
    if (disposed || token !== generation) return;
    frame = null;
    const time = finite(timestamp, previous);
    const delta = Math.max(0, time - previous);
    previous = Math.max(previous, time);
    let settled = true;
    for (const key of Object.keys(target)) {
      current[key] = damp(current[key], target[key], delta);
      if (Math.abs(current[key] - target[key]) <= 0.001) current[key] = target[key];
      else settled = false;
    }
    write({ ...current });
    if (!settled && !disposed && token === generation) frame = requestFrame((time) => animate(time, token));
  };
  const moveTo = (next, immediate = false) => {
    if (disposed) return;
    target = { ...next };
    if (immediate || reducedMotion || !enabled) {
      cancel();
      current = { ...target };
      write({ ...current });
    } else if (frame === null && Object.keys(target).some((key) => current[key] !== target[key])) {
      previous = finite(now());
      const token = generation;
      frame = requestFrame((time) => animate(time, token));
    }
  };
  const rest = () => ({ ...NEUTRAL_TILT, glare: focused && enabled ? 0.12 : 0 });
  write({ ...current });
  return {
    pointer(point) { if (enabled && !reducedMotion) moveTo(pointerTilt(point)); },
    leave() { moveTo(rest()); },
    focus() { if (!enabled) return; focused = true; moveTo(rest()); },
    blur() { focused = false; moveTo(NEUTRAL_TILT); },
    configure(options) {
      const nextEnabled = options.enabled ?? enabled;
      const nextReduced = options.reducedMotion ?? reducedMotion;
      if (nextEnabled === enabled && nextReduced === reducedMotion) return;
      enabled = nextEnabled;
      reducedMotion = nextReduced;
      if (!enabled) focused = false;
      // Cancel pending work on disable / OS preference changes, including stale RAFs.
      moveTo(rest(), true);
    },
    getSnapshot: () => ({ ...current }),
    dispose() {
      if (disposed) return;
      cancel();
      current = { ...NEUTRAL_TILT };
      write({ ...current });
      disposed = true;
    },
  };
}

/** Modern MediaQueryList plus Safari's legacy listener API. */
export function listenToMediaQuery(media, listener) {
  if (media?.addEventListener) {
    media.addEventListener('change', listener);
    return () => media.removeEventListener('change', listener);
  }
  if (media?.addListener) {
    media.addListener(listener);
    return () => media.removeListener(listener);
  }
  return () => {};
}
