"use client";

import { createContext, useContext, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { usePathname, useRouter } from "next/navigation";
import gsap from "gsap";
import { Logo } from "./Sections";
import { SiteNavigation } from "./SiteNavigation";
import { carouselItems } from "../data/portfolio";

const PageExit = createContext<RefObject<(() => void) | null> | null>(null);
const SiteReady = createContext(true);

export function useSiteReady() {
  return useContext(SiteReady);
}

export function usePageExit(leave: () => void) {
  const registration = useContext(PageExit);
  useLayoutEffect(() => {
    if (!registration) return;
    registration.current = leave;
    return () => {
      if (registration.current === leave) registration.current = null;
    };
  }, [registration, leave]);
}

export function SiteShell({ children }: { children: ReactNode }) {
  const exit = useRef<(() => void) | null>(null);
  const header = useRef<HTMLElement>(null);
  const router = useRouter();
  const pathname = usePathname();
  const page = pathname === "/about" ? "about" : "work";
  const [ready, setReady] = useState(false);
  const [loadingProgress, setLoadingProgress] = useState(0);

  useLayoutEffect(() => {
    let active = true;
    // Keep the first view covered until the carousel artwork has actually been
    // fetched and decoded, rather than revealing cards that are still loading.
    const timer = window.setTimeout(finish, 12000);

    function finish() {
      if (!active) return;
      window.clearTimeout(timer);
      setReady(true);
    }

    const images = Array.from(document.querySelectorAll<HTMLImageElement>("main img, .detail-media img"));
    const visibleImages = images.filter(image => {
      const frame = image.closest(".project-card, .detail-slide, .about-portrait") ?? image;
      const bounds = frame.getBoundingClientRect();
      return bounds.bottom > 0 && bounds.right > 0 &&
        bounds.top < window.innerHeight && bounds.left < window.innerWidth;
    });
    const urls = new Set<string>();
    carouselItems.forEach(item => {
      if (item.thumbnail) urls.add(item.thumbnail);
      if ("sections" in item && item.sections) {
        item.sections.forEach(section => {
          if (section.thumbnail) urls.add(section.thumbnail);
        });
      }
    });
    let loaded = 0;
    const total = urls.size;
    const markLoaded = () => {
      loaded += 1;
      setLoadingProgress(Math.round((loaded / Math.max(total, 1)) * 100));
    };
    const preload = [...urls].map(src => new Promise<void>(resolve => {
      const image = new Image();
      image.onload = () => { markLoaded(); resolve(); };
      image.onerror = () => { markLoaded(); resolve(); };
      image.src = src;
    }));
    if (!total) setLoadingProgress(100);

    void Promise.allSettled([
      document.fonts.ready,
      ...visibleImages.map(image => image.decode().catch(() => undefined)),
      ...preload,
    ]).then(finish);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, []);

  useLayoutEffect(() => {
    if (!ready) return;
    const element = header.current!;
    const media = gsap.matchMedia(element);
    let played = false;

    media.add("(prefers-reduced-motion: no-preference)", () => {
      if (played) return;
      element.querySelector<SVGSVGElement>(".logo-mark")?.setCurrentTime(0);
      const items = element.querySelectorAll(".logo, .site-nav");
      gsap.set(items, { opacity: 0, y: 8 });
      gsap.to(items, { opacity: 1, y: 0, duration: .5, stagger: .1, delay: .22, ease: "power3.out" });
    });

    played = true;
    element.dataset.ready = "";
    return () => {
      media.revert();
      delete element.dataset.ready;
    };
  }, [ready]);

  function navigate() {
    if (exit.current) exit.current();
    else router.push(page === "work" ? "/about" : "/");
  }

  return <SiteReady.Provider value={ready}><PageExit.Provider value={exit}>
    <div className="site-background" aria-hidden="true" />
    <header ref={header} data-site-header>
      <Logo animated arrow={ready && page === "about"} onHome={page === "about" ? navigate : undefined} />
      <SiteNavigation page={page} onPageNavigate={navigate} />
    </header>
    {children}
    {!ready && <div className="site-loader" role="status" aria-live="polite">
      <span className="site-loader-counter">{String(loadingProgress).padStart(2, "0")}%</span>
      <span className="sr-only">Loading portfolio, {loadingProgress}%</span>
    </div>}
  </PageExit.Provider></SiteReady.Provider>;
}
