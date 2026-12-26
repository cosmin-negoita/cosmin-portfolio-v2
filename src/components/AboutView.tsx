"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import gsap from "gsap";
import { scrollSettings } from "../data/scroll-settings";
import { useSmoothScroll } from "./useSmoothScroll";
import { usePageExit, useSiteReady } from "./SiteShell";

export function AboutView({ children }: { children: ReactNode }) {
  const page = useRef<HTMLElement>(null);
  const progress = useRef<HTMLDivElement>(null);
  const animation = useRef<gsap.core.Timeline | null>(null);
  const leaving = useRef(false);
  const router = useRouter();
  const siteReady = useSiteReady();
  useSmoothScroll(scrollSettings.about, page, siteReady, "(max-width: 720px)");

  useLayoutEffect(() => {
    const bar = progress.current;
    if (!bar) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      bar.style.transform = `scaleX(${ratio})`;
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    update();
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  useLayoutEffect(() => {
    if (!siteReady) return;
    const element = page.current!;
    const media = gsap.matchMedia(element);
    media.add("(width > 720px)", () => {
      const label = element.querySelector<HTMLElement>("#about-skills")!;
      const skills = Array.from(element.querySelectorAll(".about-skills > li"));
      let active: Element | undefined;

      function updateHighlight() {
        const bounds = label.getBoundingClientRect();
        const line = bounds.top + bounds.height / 2;
        const next = skills.find(skill => {
          const row = skill.getBoundingClientRect();
          return row.top <= line && line < row.bottom;
        });
        if (next === active) return;
        active?.removeAttribute("data-highlighted");
        next?.setAttribute("data-highlighted", "");
        active = next;
      }

      const resize = new ResizeObserver(updateHighlight);
      resize.observe(element);
      window.addEventListener("scroll", updateHighlight, { passive: true });
      window.addEventListener("resize", updateHighlight);
      updateHighlight();

      return () => {
        resize.disconnect();
        window.removeEventListener("scroll", updateHighlight);
        window.removeEventListener("resize", updateHighlight);
        active?.removeAttribute("data-highlighted");
      };
    });
    media.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.set(".about-portrait", { clipPath: "inset(100% 0 0 0)" });
      gsap.set(".about-portrait img", { scale: 1.06 });
      gsap.set(".about-intro > *, .about-row, .about-story", { opacity: 0, y: 16 });

      animation.current = gsap.timeline({ defaults: { ease: "power3.out" } })
        .to(".about-portrait", { clipPath: "inset(0% 0 0 0)", duration: .68 }, 0)
        .to(".about-portrait img", { scale: 1, duration: .8 }, 0)
        .to(".about-intro > *", { opacity: 1, y: 0, duration: .5, stagger: .08 }, .12)
        .to(".about-story", { opacity: 1, y: 0, duration: .42 }, .23)
        .to(".about-row", { opacity: 1, y: 0, duration: .42, stagger: .065 }, .23);

      return () => {
        animation.current = null;
        if (leaving.current) router.push("/");
      };
    });

    element.dataset.ready = "";
    return () => {
      leaving.current = false;
      media.revert();
      delete element.dataset.ready;
    };
  }, [router, siteReady]);

  function leave() {
    if (leaving.current) return;
    const timeline = animation.current;
    if (!timeline?.time()) {
      router.push("/");
      return;
    }

    leaving.current = true;
    timeline.eventCallback("onReverseComplete", () => {
      leaving.current = false;
      router.push("/");
    }).timeScale(1.45).reverse();
  }

  usePageExit(leave);

  return <main ref={page} className="about-page" data-about-page><div ref={progress} className="about-progress" aria-hidden="true" />{children}</main>;
}
