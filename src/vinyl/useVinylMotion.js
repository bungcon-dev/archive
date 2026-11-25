import { useCallback, useEffect, useRef, useState } from 'react';
import { createVinylMotionController, listenToMediaQuery, REDUCED_MOTION_QUERY } from './interaction.js';

export function useVinylMotion() {
  const controllerRef = useRef(null);
  const [state, setState] = useState(() => ({
    phase: 'closed', expanded: false,
    reducedMotion: typeof window !== 'undefined' && Boolean(window.matchMedia?.(REDUCED_MOTION_QUERY).matches),
  }));
  useEffect(() => {
    const media = window.matchMedia?.(REDUCED_MOTION_QUERY);
    const controller = createVinylMotionController({ reducedMotion: media?.matches, onChange: setState });
    controllerRef.current = controller;
    setState(controller.getSnapshot());
    const unlisten = listenToMediaQuery(media, () => controller.setReducedMotion(media.matches));
    return () => {
      unlisten();
      controller.dispose();
      if (controllerRef.current === controller) controllerRef.current = null;
    };
  }, []);
  const toggle = useCallback(() => controllerRef.current?.toggle(), []);
  const close = useCallback(() => controllerRef.current?.close(), []);
  const settle = useCallback(() => controllerRef.current?.settle(), []);
  return { ...state, toggle, close, settle };
}

export default useVinylMotion;
