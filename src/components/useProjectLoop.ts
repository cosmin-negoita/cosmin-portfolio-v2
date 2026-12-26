"use client";

import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import Lenis from "lenis";
import { carouselItems } from "../data/portfolio";
import { initialProject, projectOffset } from "./Sections";

const SCROLL_LERP = .14;
const SECONDS_PER_PROJECT = 12;
const TOUCH_SCROLL_MULTIPLIER = 1.8;
const FLICK_SAMPLE_MS = 80;
const FLICK_PROJECTION_MS = 240;

export function useProjectLoop(enabled: boolean) {
  const root = useRef<HTMLElement>(null);
  const lenis = useRef<Lenis | null>(null);
  const centerCard = useRef<((index: number) => void) | null>(null);

  useLayoutEffect(() => {
    if (!enabled) return;
    const count = carouselItems.length;
    if (!count) return;
    const container = root.current!;
    const surface = container.querySelector<HTMLElement>(".projects")!;
    const cards = Array.from(container.querySelectorAll<HTMLElement>(".project-card"));
    const titles = Array.from(container.querySelectorAll<HTMLElement>("[data-title-slot]"))
      .map(element => ({ element, slot: Number(element.dataset.titleSlot) }));
    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
    let autoScrolling = false;
    let autoDirection = 1;
    let drag: {
      id: number;
      x: number;
      y: number;
      start: number;
      axis?: "x" | "y";
      samples: { delta: number; time: number }[];
    } | null = null;
    let suppressClick = false;

    const scroller = new Lenis({
      lerp: SCROLL_LERP,
      infinite: true,
      smoothWheel: true,
      gestureOrientation: "both",
      autoResize: false,
      virtualScroll: ({ event, deltaX, deltaY }) => {
        if (event.type.startsWith("touch")) return false;
        const delta = Math.abs(deltaX) > Math.abs(deltaY) ? deltaX : deltaY;
        if (!event.ctrlKey && delta && !scroller.isStopped) {
          autoDirection = Math.sign(delta);
          // Lenis will replace the autoplay tween with this gesture from its current position.
          autoScrolling = false;
        }
        return true;
      },
    });
    lenis.current = scroller;
    let position = initialProject;
    let cycleDistance = 0;

    function render() {
      if (!scroller.limit) return;
      const next = scroller.scroll * count / scroller.limit;
      if (position === next) return;
      position = next;

      cards.forEach((card, index) => {
        const offset = projectOffset(index, position);
        card.style.setProperty("--card-offset", String(offset));
        card.style.setProperty("--card-distance", String(Math.abs(offset)));
      });

      titles.forEach(({ element, slot }) => {
        const offset = slot - position;
        element.style.setProperty("--title-offset", String(offset));
        element.style.setProperty("--title-emphasis", String(Math.max(0, 1 - Math.abs(offset))));
      });
    }

    function resize() {
      pauseAutoScroll();
      const previousPosition = position;
      scroller.resize();
      if (scroller.limit === cycleDistance) return;
      cycleDistance = scroller.limit;
      scroller.scrollTo(previousPosition * cycleDistance / count, { immediate: true, force: true });
      render();
    }

    function moveTo(index: number, immediate: boolean) {
      pauseAutoScroll();
      scroller.scrollTo(index * scroller.limit / count, { immediate, programmatic: false });
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || scroller.isStopped) return;
      const forward = event.key === "ArrowRight" || event.key === "ArrowDown" || event.key === "PageDown";
      const backward = event.key === "ArrowLeft" || event.key === "ArrowUp" || event.key === "PageUp";
      if (!forward && !backward) return;
      event.preventDefault();
      autoDirection = forward ? 1 : -1;
      pauseAutoScroll();
      const target = Math.round(scroller.targetScroll * count / scroller.limit) + autoDirection;
      if (event.target instanceof HTMLElement && event.target.closest(".project-card")) {
        for (let step = 0; step < count; step++) {
          const index = target + step * autoDirection;
          const card = cards[(index % count + count) % count];
          if (!card.matches("a[href]")) continue;
          card.focus({ preventScroll: true });
          return;
        }
      }
      moveTo(target, false);
    }

    function pauseAutoScroll() {
      if (!autoScrolling) return;
      autoScrolling = false;
      if (!scroller.isStopped) {
        scroller.stop();
        scroller.start();
      }
    }

    function startDrag(event: PointerEvent) {
      if (event.pointerType !== "touch" || !event.isPrimary || scroller.isStopped) return;
      autoScrolling = false;
      if (scroller.isScrolling === "smooth") {
        scroller.stop();
        scroller.start();
      }
      suppressClick = false;
      drag = {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        start: scroller.scroll,
        samples: [{ delta: 0, time: event.timeStamp }],
      };
    }

    function moveDrag(event: PointerEvent) {
      if (!drag || drag.id !== event.pointerId || scroller.isStopped) return;
      const x = drag.x - event.clientX;
      const y = drag.y - event.clientY;

      if (!drag.axis) {
        if (Math.max(Math.abs(x), Math.abs(y)) < 7) return;
        drag.axis = Math.abs(x) >= Math.abs(y) ? "x" : "y";
        surface.setPointerCapture(event.pointerId);
        suppressClick = true;
      }

      const delta = (drag.axis === "x" ? x : y) * TOUCH_SCROLL_MULTIPLIER;
      const { samples } = drag;
      const previous = samples[samples.length - 1].delta;
      if (delta !== previous) autoDirection = Math.sign(delta - previous);
      samples.push({ delta, time: event.timeStamp });
      while (samples.length > 2 && samples[1].time <= event.timeStamp - FLICK_SAMPLE_MS) samples.shift();
      scroller.scrollTo(drag.start + delta, { immediate: true, programmatic: false });
    }

    function endDrag(event: PointerEvent) {
      if (event.type === "lostpointercapture" && event.target !== surface) return;
      if (drag?.id !== event.pointerId) return;
      const { axis, samples } = drag;
      drag = null;
      if (!axis || event.type !== "pointerup" || reducedMotion.matches || scroller.isStopped) return;

      const first = samples[0];
      const last = samples[samples.length - 1];
      const elapsed = event.timeStamp - first.time;
      if (elapsed <= 0 || event.timeStamp - last.time >= FLICK_SAMPLE_MS) return;
      const projected = (last.delta - first.delta) / elapsed * FLICK_PROJECTION_MS;
      const maxGlide = Math.min(2 * scroller.limit / count, scroller.limit / 3);
      const glide = Math.max(-maxGlide, Math.min(maxGlide, projected));
      if (Math.abs(glide) < 1) return;
      autoDirection = Math.sign(glide);
      scroller.scrollTo(scroller.scroll + glide, { lerp: .09, programmatic: false });
    }

    function preventDragClick(event: MouseEvent) {
      if (!suppressClick || event.detail === 0) return;
      suppressClick = false;
      event.preventDefault();
      event.stopPropagation();
    }

    function tick(time: number) {
      const paused = document.hidden || reducedMotion.matches || scroller.isStopped || drag !== null;
      if (paused) pauseAutoScroll();
      scroller.raf(time * 1000);
      if (paused || !scroller.limit || autoScrolling) return;

      const autoSpeed = scroller.limit / (count * SECONDS_PER_PROJECT);
      const remaining = Math.abs(scroller.targetScroll - scroller.animatedScroll);
      // Hand off when the slowing gesture reaches the speed of autoplay.
      if (scroller.isScrolling === "smooth" && remaining > autoSpeed / (60 * SCROLL_LERP)) return;

      // Stay within half a loop so Lenis takes the requested direction across the seam.
      autoScrolling = true;
      scroller.scrollTo(scroller.scroll + autoDirection * scroller.limit / 3, {
        duration: (count / 3) * SECONDS_PER_PROJECT,
        easing: progress => progress,
        onComplete: () => { autoScrolling = false; },
      });
    }
    centerCard.current = index => moveTo(index, true);
    scroller.on("scroll", render);
    gsap.ticker.add(tick);
    surface.addEventListener("pointerdown", startDrag);
    surface.addEventListener("pointermove", moveDrag);
    surface.addEventListener("pointerup", endDrag);
    surface.addEventListener("pointercancel", endDrag);
    surface.addEventListener("lostpointercapture", endDrag);
    surface.addEventListener("click", preventDragClick, true);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", pauseAutoScroll);
    resize();

    return () => {
      surface.removeEventListener("pointerdown", startDrag);
      surface.removeEventListener("pointermove", moveDrag);
      surface.removeEventListener("pointerup", endDrag);
      surface.removeEventListener("pointercancel", endDrag);
      surface.removeEventListener("lostpointercapture", endDrag);
      surface.removeEventListener("click", preventDragClick, true);
      window.removeEventListener("resize", resize);
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("visibilitychange", pauseAutoScroll);
      gsap.ticker.remove(tick);
      scroller.destroy();
      lenis.current = null;
      centerCard.current = null;
    };
  }, [enabled]);

  return { root, lenis, centerCard };
}
