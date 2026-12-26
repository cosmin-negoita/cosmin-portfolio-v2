"use client";

import gsap from "gsap";
import { useLayoutEffect, useRef, useState } from "react";

const carveFrames = [
  "M128 18.29L128 18.29L128 109.71L128 109.71L128 109.71L128 109.71L128 109.71L128 109.71L128 128L36.57 128L36.57 128L18.29 128L0 128L0 0L18.29 0L36.57 0L36.57 0L128 0L128 18.29L128 18.29L128 18.29L128 18.29L128 18.29Z",
  "M128 18.29L128 18.29L128 109.71L128 109.71L128 109.71L128 109.71L128 109.71L128 109.71L128 128L36.57 128L36.57 128L18.29 128L0 128L0 0L18.29 0L36.57 0L36.57 0L128 0L128 18.29L128 18.29L128 18.29L128 18.29L128 18.29Z",
  "M109.71 18.29L109.71 18.29L109.71 109.71L109.71 109.71L109.71 109.71L109.71 109.71L109.71 109.71L128 109.71L128 128L36.57 128L36.57 128L18.29 128L0 128L0 0L18.29 0L36.57 0L36.57 0L128 0L128 18.29L109.71 18.29L109.71 18.29L109.71 18.29L109.71 18.29Z",
  "M109.71 36.57L109.71 36.57L109.71 91.43L109.71 91.43L109.71 91.43L109.71 91.43L109.71 91.43L128 109.71L128 128L36.57 128L36.57 109.71L18.29 128L0 128L0 0L18.29 0L36.57 18.29L36.57 0L128 0L128 18.29L109.71 36.57L109.71 36.57L109.71 36.57L109.71 36.57Z",
  "M64 36.57L64 36.57L64 91.43L64 91.43L64 91.43L82.29 91.43L109.71 91.43L128 109.71L128 128L36.57 128L36.57 109.71L18.29 128L0 128L0 0L18.29 0L36.57 18.29L36.57 0L128 0L128 18.29L109.71 36.57L82.29 36.57L82.29 36.57L64 36.57Z",
  "M64 36.57L64 36.57L64 91.43L64 91.43L64 73.14L82.29 91.43L109.71 91.43L128 109.71L128 128L36.57 128L36.57 109.71L18.29 128L0 128L0 0L18.29 0L36.57 18.29L36.57 0L128 0L128 18.29L109.71 36.57L82.29 36.57L82.29 54.86L64 36.57Z",
  "M64 36.57L36.57 36.57L36.57 91.43L64 91.43L64 73.14L82.29 91.43L109.71 91.43L128 109.71L128 128L36.57 128L36.57 109.71L18.29 128L0 128L0 0L18.29 0L36.57 18.29L36.57 0L128 0L128 18.29L109.71 36.57L82.29 36.57L82.29 54.86L64 36.57Z",
  "M64 36.57L36.57 36.57L36.57 91.43L64 91.43L64 73.14L82.29 91.43L109.71 91.43L128 109.71L128 128L36.57 128L36.57 109.71L18.29 128L0 128L0 0L18.29 0L36.57 18.29L36.57 0L128 0L128 18.29L109.71 36.57L82.29 36.57L82.29 54.86L64 36.57Z",
];

// The Figma outlines share the logo viewBox and a common vertex order.
const arrowPath = "M64 36.57L36.57 64L64 91.43L64 91.43L64 73.14L82.29 73.14L109.71 73.14L128 91.43L128 128L36.57 128L36.57 109.71L18.29 128L0 128L0 0L18.29 0L36.57 18.29L36.57 0L128 0L128 36.57L109.71 54.86L82.29 54.86L64 54.86L64 36.57Z";
const finalPath = carveFrames[carveFrames.length - 1];
const arrowFrames = [
  // 1. Flip the upper notch.
  finalPath.replace("L82.29 54.86", "L64 54.86"),
  // 2. Lift the lower edge of the shaft.
  "M64 36.57L36.57 36.57L36.57 91.43L64 91.43L64 73.14L82.29 73.14L109.71 73.14L128 91.43L128 128L36.57 128L36.57 109.71L18.29 128L0 128L0 0L18.29 0L36.57 18.29L36.57 0L128 0L128 18.29L109.71 36.57L82.29 36.57L64 54.86L64 36.57Z",
  // 3. Lower the upper edge. 4. Carve the lower half of the head.
  arrowPath.replace("L36.57 64L64 91.43", "L36.57 36.57L36.57 91.43"),
  arrowPath.replace("L36.57 64L64 91.43", "L36.57 36.57L36.57 64"),
  arrowPath,
];
const arrowHeadVertices = new Set([0, 1, 2, 3, 4, 21, 22]);
const arrowHoverDistance = 16 * 128 / 112;

export function LogoMark({ animated, arrow }: { animated: boolean; arrow: boolean }) {
  const mark = useRef<SVGPathElement>(null);
  const entrance = useRef<SVGAnimateTransformElement>(null);
  const morph = useRef<gsap.core.Timeline | null>(null);
  const shape = useRef({ d: finalPath, arrowShift: 0 });
  const [introComplete, setIntroComplete] = useState(false);
  const showIntro = animated && !arrow && !introComplete;

  useLayoutEffect(() => {
    const path = mark.current!;
    const svg = path.ownerSVGElement!;
    const current = shape.current;
    function draw() {
      const shift = current.arrowShift;
      let index = 0;
      const outline = shift ? current.d.replace(/([ML])([\d.]+)/g, (point, command, x) =>
        arrowHeadVertices.has(index++) ? `${command}${Number(x) - shift}` : point,
      ) : current.d;
      path.setAttribute("d", outline);
    }

    const timeline = gsap.timeline({ paused: true, defaults: { ease: "power2.inOut" }, onUpdate: draw });
    arrowFrames.forEach((d, index) => {
      timeline.to(current, { d, duration: .068 }, index * .078);
    });
    morph.current = timeline;

    const link = svg.parentElement!;
    function moveArrow(event: PointerEvent) {
      if (event.pointerType !== "mouse") return;
      const hoveringArrow = event.type === "pointerenter" && !timeline.reversed() && timeline.progress() > 0;
      gsap.to(current, {
        arrowShift: hoveringArrow ? arrowHoverDistance : 0,
        duration: matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : .18,
        ease: "power2.out",
        overwrite: "auto",
        onUpdate: draw,
      });
    }
    link.addEventListener("pointerenter", moveArrow);
    link.addEventListener("pointerleave", moveArrow);
    return () => {
      link.removeEventListener("pointerenter", moveArrow);
      link.removeEventListener("pointerleave", moveArrow);
      timeline.kill();
      gsap.killTweensOf(current);
      morph.current = null;
    };
  }, []);

  useLayoutEffect(() => {
    if (arrow) setIntroComplete(true);
    const timeline = morph.current!;
    if (!arrow) {
      gsap.killTweensOf(shape.current, "arrowShift");
      shape.current.arrowShift = 0;
    }
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      timeline.progress(arrow ? 1 : 0).pause().reversed(!arrow);
    } else if (arrow) timeline.play();
    else timeline.reverse();
  }, [arrow]);

  useLayoutEffect(() => {
    const element = entrance.current;
    if (!element) return;
    const complete = () => setIntroComplete(true);
    element.addEventListener("endEvent", complete);
    return () => element.removeEventListener("endEvent", complete);
  }, [showIntro]);

  return <svg className="logo-mark" width="128" height="128" viewBox="0 0 128 128" aria-hidden="true">
    <path ref={mark} className={showIntro ? "logo-mark-fallback" : undefined} d={finalPath} />
    {showIntro && <g className="logo-mark-animation" transform="translate(64 64)">
      <g transform="scale(0)">
        <animateTransform ref={entrance}
          attributeName="transform" type="scale" begin=".24s" dur="1.5s"
          fill="freeze" calcMode="spline" values="0;1.12;1;1"
          keyTimes="0;0.2;0.3;1" keySplines=".2 0 .2 1;.4 0 .2 1;0 0 1 1"
        />
        <path transform="translate(-64 -64)" d={carveFrames[0]}>
          <animate
            attributeName="d" begin=".24s" dur="1.5s" fill="freeze" calcMode="spline"
            values={carveFrames.join(";")} keyTimes="0.000;0.333;0.427;0.520;0.613;0.707;0.800;1.000"
            keySplines="0 0 1 1;.45 0 .25 1;.45 0 .25 1;.45 0 .25 1;.45 0 .25 1;.45 0 .25 1;0 0 1 1"
          />
        </path>
      </g>
    </g>}
  </svg>;
}
