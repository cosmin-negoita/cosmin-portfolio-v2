import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProjectDetail } from "../../../components/ProjectDetail";
import { projects, projectSlug } from "../../../data/projects";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return projects.flatMap(project => {
    const slug = projectSlug(project);
    return slug ? [{ slug }] : [];
  });
}

async function getProject(params: Props["params"]) {
  const { slug } = await params;
  const project = projects.find(item => projectSlug(item) === slug);
  if (!project) notFound();
  return project;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const project = await getProject(params);
  return { title: `${project.title} — Cosmin Negoita`, description: project.description };
}

export default async function ProjectPage({ params }: Props) {
  const project = await getProject(params);
  return <ProjectDetail project={project} />;
}
