import projectContent from "./projects.json";

export type ProjectSection = {
  title: string;
  content: string;
  thumbnail: string | null;
};

export type Project = {
  title: string;
  slug?: string | null;
  externalLink?: string | null;
  thumbnail: string | null;
  sections: ProjectSection[] | null;
  color?: string;
  description?: string;
};

export const projects: Project[] = projectContent;

export function projectSlug(project: Project) {
  return project.slug?.trim() || "";
}
