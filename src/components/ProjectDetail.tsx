"use client";

import { ThemeIcon } from "./ThemeIcon";
import { useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { useRouter } from "next/navigation";
import { scrollSettings } from "../data/scroll-settings";
import { useSmoothScroll } from "./useSmoothScroll";
import type { Project } from "../data/projects";
import { Logo, ProjectArt } from "./Sections";
import { SiteNavigation } from "./SiteNavigation";
import { useSiteReady } from "./SiteShell";

type Props = { project: Project } & (
  | { source: HTMLAnchorElement; rect: DOMRect; onClose: (openAbout: boolean) => void }
  | { source?: undefined; rect?: undefined; onClose?: undefined }
);

export function ProjectDetail({ project, source, rect, onClose }: Props) {
  const router = useRouter();
  const siteReady = useSiteReady();
  const dialog = useRef<HTMLDialogElement>(null);
  const media = useRef<HTMLDivElement>(null);
  const shared = useRef<HTMLDivElement>(null);
  const returning = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const animation = useRef<gsap.core.Timeline | null>(null);
  const phase = useRef<"opening" | "ready" | "closing">(source ? "opening" : "ready");
  const activeIndex = useRef(0);
  const reduced = useRef(false);
  const [index, setIndex] = useState(0);
  const [ready, setReady] = useState(!source);
  const [arrow, setArrow] = useState(true);
  const sections = project.sections?.length ? project.sections : [{ title: "", content: "", thumbnail: project.thumbnail }];
  const firstSection = sections[0];
  const slide = sections[index];
  const differentCover = firstSection.thumbnail !== project.thumbnail;
  const scroller = useSmoothScroll(scrollSettings.project, dialog, ready && siteReady);

  useLayoutEffect(() => {
    if (!siteReady) return;
    const panel = dialog.current!;
    const artwork = shared.current!;
    const target = media.current!;
    const html = document.documentElement;
    const previousOverflow = html.style.overflow;
    reduced.current = matchMedia("(prefers-reduced-motion: reduce)").matches;
    html.style.overflow = "hidden";
    if (panel.open) panel.close();
    panel.showModal();
    title.current?.focus({ preventScroll: true });
    const firstFrame = target.querySelector<HTMLElement>(".detail-slide")!;
    if (!source || !rect) {
      return () => {
        panel.close();
        html.style.overflow = previousOverflow;
      };
    }
    const destination = firstFrame.getBoundingClientRect();
    const ctx = gsap.context(() => {
      const sourceYaw = getComputedStyle(source).getPropertyValue("--art-yaw");
      const shade = panel.querySelector(".detail-shade");
      const controls = panel.querySelectorAll("[data-detail-ui]");
      gsap.set(shade, { opacity: 0 });
      gsap.set(controls, { opacity: 0, y: reduced.current ? 0 : 12 });
      gsap.set(artwork, {
        left: destination.left, top: destination.top, width: destination.width,
        x: rect.left - destination.left, y: rect.top - destination.top, scale: rect.width / destination.width,
        transformOrigin: "top left", "--art-yaw": sourceYaw,
      });
      if (differentCover) gsap.set(returning.current, { visibility: "visible", opacity: 1 });
      source.dataset.expanded = "";
      animation.current = gsap.timeline({
        onComplete: () => {
          phase.current = "ready";
          setReady(true);
        },
        defaults: { duration: reduced.current ? 0 : .66, ease: "power2.inOut" },
      })
        .to(shade, { opacity: 1 }, 0)
        .to(artwork, { x: 0, y: 0, scale: 1, "--art-yaw": "0deg", ease: "back.inOut(1.25)" }, 0)
        .to(controls, { opacity: 1, y: 0, stagger: reduced.current ? 0 : .06, duration: reduced.current ? 0 : .34 }, reduced.current ? 0 : .32)
        .set(artwork, { visibility: "hidden" })
        .set(target, { visibility: "visible" });
      if (differentCover) {
        animation.current.to(returning.current, { opacity: 0, duration: reduced.current ? 0 : .25 }, reduced.current ? 0 : .4);
      }
    }, panel);

    return () => {
      animation.current?.kill();
      panel.close();
      ctx.revert();
      delete source.dataset.expanded;
      html.style.overflow = previousOverflow;
    };
  }, [differentCover, rect, siteReady, source]);

  function close(openAbout = false) {
    if (phase.current === "closing") return;
    if (!openAbout) setArrow(false);
    const panel = dialog.current!;
    if (!source || !onClose) {
      phase.current = "closing";
      router.push(openAbout ? "/about" : "/");
      return;
    }
    const origin = source;
    const complete = onClose;
    function finishClose() {
      // Replace the shared artwork before removing the dialog from the top layer.
      delete origin.dataset.expanded;
      panel.close();
      complete(openAbout);
    }

    if (reduced.current) {
      phase.current = "closing";
      finishClose();
      return;
    }
    const target = media.current!;
    const artwork = shared.current!;
    const destination = source.getBoundingClientRect();
    const sourceYaw = getComputedStyle(source).getPropertyValue("--art-yaw");

    if (phase.current === "opening") {
      phase.current = "closing";
      animation.current!.eventCallback("onReverseComplete", finishClose).reverse();
      return;
    }

    phase.current = "closing";
    setReady(false);
    animation.current?.kill();
    const viewport = panel.getBoundingClientRect();
    const frames = Array.from(target.querySelectorAll<HTMLElement>(".detail-slide"), element => ({
      element,
      bounds: element.getBoundingClientRect(),
    }));
    const [first, ...rest] = frames;
    const visible = ({ bounds }: typeof first) => bounds.bottom > viewport.top && bounds.top < viewport.bottom;
    const visibleFrames = rest.filter(visible);
    const { left, top, width, height } = first.bounds;
    const firstVisible = visible(first);
    const gather = visibleFrames.length > 0 || !firstVisible;
    const startTop = firstVisible ? top : Math.max(viewport.top - height, Math.min(top, viewport.bottom));
    const stackTop = gather ? viewport.top + (viewport.height - height) / 2 : startTop;
    const shrinkAt = gather ? .34 : 0;

    gsap.set(artwork, {
      visibility: "visible", left, top: startTop, width,
      x: 0, y: 0, scale: 1, transformOrigin: "top left",
      "--art-pitch": first.element.style.getPropertyValue("--art-pitch") || "0deg",
    });
    gsap.set(first.element, { visibility: "hidden" });
    const closing = gsap.timeline({
      defaults: { ease: "power2.inOut", duration: .62 },
      onComplete: finishClose,
    })
      .to(panel.querySelectorAll("[data-detail-ui], .detail-section-copy"), { opacity: 0, y: 10, duration: .22 }, 0);
    animation.current = closing;

    if (gather) {
      const gatherMotion = { "--art-pitch": "0deg", duration: shrinkAt, ease: "sine.inOut" };
      closing.to(artwork, { ...gatherMotion, y: stackTop - startTop }, 0);
      visibleFrames.forEach(({ element, bounds }) => {
        closing.to(element, { ...gatherMotion, y: stackTop - bounds.top }, 0);
      });
    }

    closing
      .set(target, { visibility: "hidden" }, shrinkAt)
      .to(artwork, {
        x: destination.left - left, y: destination.top - startTop,
        scale: destination.width / width, "--art-yaw": sourceYaw, "--art-pitch": "0deg",
      }, shrinkAt)
      .to(panel.querySelector(".detail-shade"), { opacity: 0 }, shrinkAt);

    if (differentCover) {
      closing.fromTo(returning.current, { visibility: "visible", opacity: 0 }, { opacity: 1, duration: .25 }, shrinkAt);
    }
  }

  function updateActiveSlide() {
    if (phase.current !== "ready") return;
    const panel = dialog.current!;
    const { top, bottom } = panel.getBoundingClientRect();
    const center = (top + bottom) / 2;
    let visibleIndex = activeIndex.current;
    let largestShare = 0;

    media.current!.querySelectorAll<HTMLElement>(".detail-slide").forEach((frame, item) => {
      const bounds = frame.getBoundingClientRect();
      const share = Math.max(0, Math.min(bottom, bounds.bottom) - Math.max(top, bounds.top)) / bounds.height;
      if (share > largestShare || (share === largestShare && item === activeIndex.current)) {
        visibleIndex = item;
        largestShare = share;
      }
      if (!reduced.current) {
        const offset = (bounds.top + bounds.height / 2 - center) / bounds.height;
        frame.style.setProperty("--art-pitch", `${gsap.utils.clamp(-7, 7, offset * 7)}deg`);
      }
    });

    if (visibleIndex !== activeIndex.current) {
      activeIndex.current = visibleIndex;
      setIndex(visibleIndex);
    }
  }

  function navigate(direction: number) {
    const frame = media.current?.querySelectorAll(".detail-slide")[index + direction];
    if (!frame || phase.current !== "ready") return;
    const panel = dialog.current!;
    const bounds = frame.getBoundingClientRect();
    const offset = bounds.top - panel.getBoundingClientRect().top + (bounds.height - panel.clientHeight) / 2;
    const destination = panel.scrollTop + offset;
    if (scroller.current) scroller.current.scrollTo(destination);
    else panel.scrollTo({ top: destination, behavior: "instant" });
  }

  return <dialog
    ref={dialog} className="detail" aria-labelledby="project-title" open={source ? undefined : true} data-lenis-prevent
    data-scroll-locked={!ready || undefined} onScroll={updateActiveSlide}
    onCancel={event => { event.preventDefault(); close(); }}
  >
    <div className="detail-shade" />
    <header className="detail-header">
      <Logo arrow={siteReady && arrow} onHome={() => close()} />
      <SiteNavigation page="work" onPageNavigate={() => close(true)} />
    </header>
    <div className="detail-panels">
      <div className="detail-left">
        <button className="detail-button" data-detail-ui type="button" aria-label="Back to projects" onClick={() => close()}><ThemeIcon name="arrow-left" width={24} height={24} /></button>
        <h2 ref={title} id="project-title" tabIndex={-1} data-detail-ui>{project.title}</h2>
        {project.description && <p data-detail-ui>{project.description}</p>}
      </div>
      <div className="detail-right">
        <div className="detail-info" data-detail-ui aria-live="polite" aria-atomic="true">
          {slide.title && <div className="detail-copy" key={index}>
            <h3>{slide.title}</h3>
            <ThemeIcon name="17f48" width={100} height={1} />
            <p>{slide.content}</p>
          </div>}
        </div>
        {sections.length > 1 && <div className="detail-nav" data-detail-ui aria-label={`Project slides, slide ${index + 1} of ${sections.length}`}>
          <button className="detail-button" type="button" disabled={!ready || index === sections.length - 1} aria-label="Next slide" onClick={() => navigate(1)}><ThemeIcon name="chevron-down" width={24} height={24} /></button>
          <button className="detail-button" type="button" disabled={!ready || index === 0} aria-label="Previous slide" onClick={() => navigate(-1)}><ThemeIcon name="chevron-up" width={24} height={24} /></button>
        </div>}
      </div>
    </div>
    <div ref={media} className="detail-media" style={source ? { visibility: "hidden" } : undefined}>
      {sections.map((item, itemIndex) => <section key={itemIndex} className="detail-section">
        <div className="detail-slide"><ProjectArt project={project} thumbnail={item.thumbnail} loading={itemIndex === 0 ? "eager" : "lazy"} /></div>
        {item.title && <div className="detail-copy detail-section-copy">
          <h3>{item.title}</h3>
          <ThemeIcon name="17f48" width={100} height={1} />
          <p>{item.content}</p>
        </div>}
      </section>)}
    </div>
    {source && <div className="shared-art" ref={shared} aria-hidden="true">
      <ProjectArt project={project} thumbnail={firstSection.thumbnail} />
      <div ref={returning} className="detail-slide" style={{ visibility: "hidden" }}><ProjectArt project={project} /></div>
    </div>}

  </dialog>;
}
