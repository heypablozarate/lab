import type { LabExperimentContent, LabProject } from "@/lib/lab-content";

export const ramsCatalogProject = {
  slug: "rams",
  documentLanguage: "en",
  title: "RAMS",
  year: 2026,
  kind: "Design system",
  description: "An interactive catalog of RAMS components, foundations, and motion guidelines for React.",
  tags: ["RAMS", "React", "design system", "interface design"],
} satisfies LabProject;

export const ramsCatalogExperiment = {
  title: ramsCatalogProject.title,
  metadataTitle: "RAMS by PabloZarate™",
  description: ramsCatalogProject.description,
  serverContext: "Explore live component demos, read usage and source documentation, and install selected components from the public RAMS repository.",
  inLanguage: ramsCatalogProject.documentLanguage,
  isBasedOn: "https://github.com/heypablozarate/rams",
  keywords: ramsCatalogProject.tags,
} satisfies LabExperimentContent;
