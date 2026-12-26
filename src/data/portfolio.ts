import { projects } from "./projects";

export const aboutPortrait = "/design/about-portrait.png";

export const carouselItems = [
  ...projects.slice(0, 1),
  { title: "About", thumbnail: aboutPortrait },
  ...projects.slice(1),
];
