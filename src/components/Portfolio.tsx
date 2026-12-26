"use client";

import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import gsap from "gsap";
import { usePathname, useRouter } from "next/navigation";
import { carouselItems } from "../data/portfolio";
import type { Project } from "../data/projects";
import { Projects } from "./Sections";
import { usePageExit, useSiteReady } from "./SiteShell";
import { ProjectDetail } from "./ProjectDetail";
import { useProjectLoop } from "./useProjectLoop";

export function Portfolio() {
  const siteReady = useSiteReady();
  const { root, lenis, centerCard } = useProjectLoop(siteReady);
  const [selection, setSelection] = useState<{ project: Project; source: HTMLAnchorElement; rect: DOMRect; scroll: number }>();
  const restoring = useRef(false);
  const intro = useRef<gsap.core.Timeline | null>(null);
  const exit = useRef<gsap.core.Timeline | null>(null);
  const router = useRouter();
  const pathname = usePathname();

  useLayoutEffect(() => {
    if (!siteReady) return;
    const portfolio = root.current!.parentElement!;
    const media = gsap.matchMedia(portfolio);
    media.add("(prefers-reduced-motion: no-preference)", () => {
      const viewportWidth = document.documentElement.clientWidth;
      const viewportHeight = document.documentElement.clientHeight;
      const visibleCards = Array.from(portfolio.querySelectorAll<HTMLElement>(".project-card"))
        .map(element => ({ element, bounds: element.getBoundingClientRect() }))
        .filter(({ bounds }) => bounds.right > 0 && bounds.left < viewportWidth)
        .sort((a, b) => a.bounds.left - b.bounds.left);
      const visibleTitles = Array.from(portfolio.querySelectorAll<HTMLElement>("[data-title-slot]"))
        .map(element => ({ element, bounds: element.getBoundingClientRect() }))
        .filter(({ bounds }) => bounds.bottom > 0 && bounds.top < viewportHeight)
        .sort((a, b) => a.bounds.top - b.bounds.top);

      const timeline = gsap.timeline({ defaults: { ease: "power3.out" } })
        .from(".project-copy", { opacity: 0, y: 9, duration: .55 }, .66);
      const titleStagger = Math.min(.1, .45 / Math.max(1, visibleTitles.length - 1));
      visibleTitles.forEach(({ element, bounds }, index) => {
        gsap.set(element, { "--intro-y": `${viewportHeight - bounds.top + 32}px` });
        timeline.to(element, { "--intro-y": "0px", duration: .82, ease: "power3.inOut" }, .1 + index * titleStagger);
      });
      const firstCard = visibleCards[0];
      if (firstCard) {
        const cards = visibleCards.map(({ element }) => element);
        // Move the row together so the cards retain their spacing offscreen and on entry.
        gsap.set(cards, { "--intro-x": `${viewportWidth - firstCard.bounds.left + 32}px` });
        timeline.to(cards, { "--intro-x": "0px", duration: 1.05, ease: "power3.out" }, .08);
      }
      intro.current = timeline;
      return () => { intro.current = null; };
    });
    portfolio.dataset.ready = "";
    return () => {
      exit.current?.kill();
      exit.current = null;
      media.revert();
      delete portfolio.dataset.ready;
    };
  }, [root, siteReady]);

  function goToAbout() {
    if (exit.current) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      router.push("/about");
      return;
    }

    intro.current?.pause();
    lenis.current?.stop();
    const portfolio = root.current!.parentElement!;
    const { clientWidth: width, clientHeight: height } = document.documentElement;
    const timeline = gsap.timeline({ defaults: { ease: "power3.in" }, onComplete: () => router.push("/about") });
    exit.current = timeline;

    timeline.to(portfolio.querySelector(".project-copy"), {
      opacity: 0, y: 9, duration: .22,
    }, 0);

    const cards = Array.from(portfolio.querySelectorAll<HTMLElement>(".project-card"))
      .map(element => ({ element, bounds: element.getBoundingClientRect() }))
      .filter(({ bounds }) => bounds.right > 0 && bounds.left < width);
    if (cards.length) {
      const distance = width - Math.min(...cards.map(({ bounds }) => bounds.left)) + 32;
      cards.forEach(({ element }) => {
        const currentOffset = parseFloat(element.style.getPropertyValue("--intro-x")) || 0;
        timeline.to(element, { "--intro-x": `${currentOffset + distance}px`, duration: .58 }, .08);
      });
    }

    const titles = Array.from(portfolio.querySelectorAll<HTMLElement>("[data-title-slot]"))
      .map(element => ({ element, bounds: element.getBoundingClientRect() }))
      .filter(({ bounds }) => bounds.bottom > 0 && bounds.top < height)
      .sort((a, b) => b.bounds.top - a.bounds.top);
    const titleStagger = Math.min(.045, .18 / Math.max(1, titles.length - 1));
    titles.forEach(({ element, bounds }, index) => {
      const currentOffset = parseFloat(element.style.getPropertyValue("--intro-y")) || 0;
      timeline.to(element, {
        "--intro-y": `${currentOffset + height - bounds.top + 32}px`, duration: .46,
      }, .08 + index * titleStagger);
    });

  }

  function showProject(project: Project, source: HTMLAnchorElement) {
    if (exit.current) return;
    intro.current?.progress(1);
    const scroll = window.scrollY;
    lenis.current?.stop();
    setSelection({ project, source, rect: source.getBoundingClientRect(), scroll });
  }

  function open(project: Project, source: HTMLAnchorElement) {
    if (exit.current || selection) return;
    window.history.pushState(null, "", source.href);
    showProject(project, source);
  }

  function restoreCarousel() {
    if (!selection) return;
    lenis.current?.start();
    if (lenis.current) lenis.current.scrollTo(selection.scroll, { immediate: true });
    else window.scrollTo(0, selection.scroll);
    restoring.current = true;
    selection.source.focus({ preventScroll: true });
    restoring.current = false;
    setSelection(undefined);
  }

  useLayoutEffect(() => {
    if (!siteReady || exit.current) return;
    const currentPath = window.location.pathname;
    if (!currentPath.startsWith("/projects/")) {
      if (selection) restoreCarousel();
      return;
    }
    if (selection?.source.pathname === currentPath) return;

    const source = Array.from(root.current!.querySelectorAll<HTMLAnchorElement>("a.project-card"))
      .find(card => card.pathname === currentPath);
    if (!source) return;
    const index = Number(source.dataset.projectIndex);
    const project = carouselItems[index];
    if (!project || !("sections" in project)) return;
    centerCard.current?.(index);
    showProject(project, source);
  }, [pathname, selection, siteReady, root, centerCard]);

  function close(openAbout: boolean) {
    if (openAbout) goToAbout();
    else window.history.back();
  }

  usePageExit(goToAbout);

  return <div data-portfolio>
    <main ref={root} className="project-loop" style={{ "--project-count": carouselItems.length } as CSSProperties} onFocus={event => {
      const card = event.target.closest(".project-card");
      if (card && card.matches(":focus-visible") && !selection && !restoring.current) {
        const index = Number((card as HTMLElement).dataset.projectIndex);
        centerCard.current?.(index);
      }
    }}>
      <Projects open={open} openAbout={goToAbout} />
    </main>
    {selection && <ProjectDetail {...selection} onClose={close} />}
  </div>;
}
