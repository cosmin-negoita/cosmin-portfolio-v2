"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ThemeIcon } from "./ThemeIcon";

const email = "hello@cosmin.design";

export function CopyEmail({ placement = "below" }: { placement?: "above" | "below" }) {
  const above = placement === "above";
  const tooltipId = useId();
  const timer = useRef<number | undefined>(undefined);
  const [feedback, setFeedback] = useState("");
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  function revealEmail() {
    if (!dismissed) return;
    setFeedback("");
    setDismissed(false);
  }

  async function copyEmail() {
    window.clearTimeout(timer.current);
    revealEmail();
    try {
      await navigator.clipboard.writeText(email);
      setFeedback("Copied to clipboard");
    } catch {
      setFeedback("Could not copy");
    }
    timer.current = window.setTimeout(() => setDismissed(true), 2400);
  }

  return <div className="site-email" data-placement={placement} data-feedback={feedback ? "" : undefined} data-dismissed={dismissed ? "" : undefined}>
    <button
      className={above ? "about-lead about-contact-email" : "site-nav-icon"}
      type="button"
      aria-label="Copy email address"
      aria-describedby={tooltipId}
      onPointerEnter={revealEmail}
      onFocus={revealEmail}
      onClick={copyEmail}
    >
      {above ? email : <ThemeIcon name="email" width={16} height={16} />}
    </button>
    <div className="site-tooltip" role="tooltip" id={tooltipId}>
      <ThemeIcon name="tip" width={20} height={10} />
      {feedback || email}
    </div>
    <span className="sr-only" role="status">{dismissed ? "" : feedback}</span>
  </div>;
}
