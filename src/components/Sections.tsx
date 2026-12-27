import { LogoMark } from "./LogoMark";
import Link from "next/link";
import type { CSSProperties } from "react";
import { carouselItems } from "../data/portfolio";
import { projectSlug, type Project } from "../data/projects";

export const initialProject = Math.max(0, carouselItems.findIndex(item => !("sections" in item)));
const titleCycles = [-2, -1, 0, 1, 2];

export function projectOffset(index: number, position: number) {
  const count = carouselItems.length;
  const distance = index - position + count / 2;
  return ((distance % count + count) % count) - count / 2;
}

export function Logo({ animated = false, arrow = false, onHome }: {
  animated?: boolean;
  arrow?: boolean;
  onHome?: () => void;
}) {
  return <div className="logo" aria-label="Cosmin Negoita">
    <LogoMark animated={animated} arrow={arrow} />
    <span>Cosmin<br />Negoita</span>
    {onHome && <Link className="logo-home" href="/" aria-label="Back to Work" onNavigate={event => {
      event.preventDefault();
      onHome();
    }} />}
  </div>;
}

export function ProjectArt({ project, thumbnail = project.thumbnail, loading }: { project: Project; thumbnail?: string | null; loading?: "eager" | "lazy" }) {
  return <div className="project-art" style={thumbnail ? undefined : { backgroundColor: project.color }}>
    {thumbnail
      ? <img className="project-thumbnail" src={thumbnail} alt={project.title + " website design"} loading={loading} draggable={false} />
      : <div className="art-placeholder" aria-hidden="true"><span>{project.title}</span></div>}
  </div>;
}

export function Projects({ open, openAbout }: {
  open: (project: Project, link: HTMLAnchorElement) => void;
  openAbout: () => void;
}) {
  return <section className="projects" aria-label="Selected projects">
    <div className="project-titles" aria-hidden="true">
      {titleCycles.flatMap(cycle => carouselItems.map((project, index) => {
        const slot = index + cycle * carouselItems.length;
        return <p key={slot} data-title-slot={slot} style={{
          "--title-offset": slot - initialProject,
          "--title-emphasis": slot === initialProject ? 1 : 0,
        } as CSSProperties}>{project.title}</p>;
      }))}
    </div>
    <div className="project-track">
      {carouselItems.map((project, index) => {
        const offset = projectOffset(index, initialProject);
        const card = {
          className: "project-card",
          "data-project-index": index,
          style: { "--card-offset": offset, "--card-distance": Math.abs(offset) } as CSSProperties,
        };
        if (!("sections" in project)) {
          return <Link key={index} {...card} href="/about" aria-label="Open About" onNavigate={event => {
            event.preventDefault();
            openAbout();
          }}>
            <div className="project-art about-card-art">
              <img className="project-thumbnail" src={project.thumbnail} alt="" width="768" height="1024" draggable={false} />
            </div>
          </Link>;
        }

        const slug = projectSlug(project);
        const artwork = <ProjectArt project={project} loading={Math.abs(offset) > 1 ? "lazy" : "eager"} />;

        if (project.externalLink?.trim()) {
          return <a
            key={index}
            {...card}
            href={project.externalLink.trim()}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Open ${project.title} in a new tab`}
          >
            {artwork}
          </a>;
        }

        if (!slug) return <div key={index} {...card}>{artwork}</div>;

        return <Link
          key={index}
          {...card}
          href={`/projects/${encodeURIComponent(slug)}`}
          aria-label={`Open ${project.title}`}
          aria-haspopup="dialog"
          onClick={event => {
            if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            open(project, event.currentTarget);
          }}
        >
          {artwork}
        </Link>;
      })}
    </div>
    <div className="project-copy">
      <p className="project-tagline">Bridging the practical<br />and the beautiful</p>
      <p className="project-intro">I design websites, digital products, and brands. I also bring ideas to life through code, taking things from the first sketch to the final build.</p>
    </div>
  </section>;
}
