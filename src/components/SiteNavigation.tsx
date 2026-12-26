"use client";

import { ThemeIcon } from "./ThemeIcon";
import Link from "next/link";
import { CopyEmail } from "./CopyEmail";

type Props = { page: "work" | "about"; onPageNavigate: () => void };

export function SiteNavigation(props: Props) {
  const { page } = props;
  return <nav className="site-nav" aria-label="Site navigation">
    <Link
      className="site-nav-link"
      href={page === "work" ? "/about" : "/"}
      onNavigate={event => {
        event.preventDefault();
        props.onPageNavigate();
      }}
    >
      {page === "work" ? "About" : "Work"}
    </Link>
    <a className="site-nav-icon" href="https://x.com/cosmindesign" aria-label="Cosmin Negoita on X">
      <ThemeIcon name="x" width={16} height={16} />
    </a>
    <CopyEmail />
  </nav>;
}
