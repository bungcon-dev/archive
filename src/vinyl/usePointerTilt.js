import { useCallback, useEffect, useRef } from 'react';
import { createTiltController, FINE_POINTER_QUERY, listenToMediaQuery, normalizePointer } from './interaction.js';

const cssProperties = {
  tiltX: ['--tilt-x', 'deg'], tiltY: ['--tilt-y', 'deg'],
  lightX: ['--light-x', '%'], lightY: ['--light-y', '%'],
  glare: ['--glare', ''], shadowX: ['--shadow-x', 'px'], shadowY: ['--shadow-y', 'px'],
};

export function usePointerTilt({ targetRef, boundsRef, enabled = true, reducedMotion = false }) {
  const driver = useRef(null);
  const finePointer = useRef(false);
  useEffect(() => {
    const element = targetRef.current;
    if (!element) return undefined;
    const media = window.matchMedia?.(FINE_POINTER_QUERY);
    finePointer.current = Boolean(media?.matches);
    const controller = createTiltController({
      requestFrame: (callback) => window.requestAnimationFrame(callback),
      cancelFrame: (id) => window.cancelAnimationFrame(id),
      now: () => window.performance.now(),
      write: (values) => {
        for (const [key, [property, unit]] of Object.entries(cssProperties)) {
          element.style.setProperty(property, `${values[key].toFixed(4)}${unit}`);
        }
      },
    });
    driver.current = controller;
    const unlisten = listenToMediaQuery(media, () => {
      finePointer.current = Boolean(media.matches);
      if (!finePointer.current) controller.leave();
    });
    return () => {
      unlisten();
      controller.dispose();
      if (driver.current === controller) driver.current = null;
      finePointer.current = false;
    };
  }, [targetRef]);

  useEffect(() => {
    driver.current?.configure({ enabled, reducedMotion });
  }, [enabled, reducedMotion, targetRef]);

  const onPointerMove = useCallback((event) => {
    if (!enabled || reducedMotion || !finePointer.current) return;
    if (event.pointerType === 'touch' || event.buttons > 0) {
      driver.current?.leave();
      return;
    }
    const bounds = boundsRef.current;
    if (!bounds) { driver.current?.leave(); return; }
    // Read on every event: scrolling, resizing and layout shifts cannot stale this rect.
    const rect = bounds.getBoundingClientRect();
    if (!(rect.width > 0 && rect.height > 0) || ![rect.left, rect.top, rect.width, rect.height, event.clientX, event.clientY].every(Number.isFinite)) {
      driver.current?.leave();
      return;
    }
    driver.current?.pointer(normalizePointer(event.clientX, event.clientY, rect));
  }, [boundsRef, enabled, reducedMotion]);
  const onPointerLeave = useCallback(() => driver.current?.leave(), []);
  const onPointerCancel = useCallback(() => driver.current?.leave(), []);
  const onFocus = useCallback(() => { if (enabled) driver.current?.focus(); }, [enabled]);
  const onBlur = useCallback((event) => {
    // Moving focus between descendants should not cancel the container's focus light.
    if (event?.relatedTarget && event.currentTarget?.contains(event.relatedTarget)) return;
    driver.current?.blur();
  }, []);
  return { onPointerMove, onPointerEnter: onPointerMove, onPointerLeave, onPointerCancel, onFocus, onBlur };
}

export default usePointerTilt;
