"use client";

import { useLayoutEffect, useRef, type RefObject } from "react";
import gsap from "gsap";
import Lenis from "lenis";

type ScrollSettings = { wheelMultiplier: number; lerp: number };

export function useSmoothScroll(settings: ScrollSettings, wrapper?: RefObject<HTMLElement | null>, enabled = true, wrapperQuery?: string) {
  const scroller = useRef<Lenis | null>(null);

  useLayoutEffect(() => {
    if (!enabled) return;
    const preferences = gsap.matchMedia();
    preferences.add({
      motion: "(prefers-reduced-motion: no-preference)",
      useWrapper: wrapperQuery ?? "all",
    }, context => {
      if (!context.conditions?.motion) return;
      const activeWrapper = context.conditions.useWrapper ? wrapper : undefined;
      const element = activeWrapper?.current;
      if (activeWrapper && !element) return;

      const lenis = new Lenis({ ...settings, wrapper: element ?? window });
      const tick = (time: number) => lenis.raf(time * 1000);
      scroller.current = lenis;
      gsap.ticker.add(tick);
      return () => {
        gsap.ticker.remove(tick);
        lenis.destroy();
        scroller.current = null;
      };
    });

    return () => preferences.revert();
  }, [enabled, settings, wrapper, wrapperQuery]);

  return scroller;
}
