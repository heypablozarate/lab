import type { LabExperimentContent, LabProject } from "@/lib/lab-content";

export const ramsCatalogProject = {
  slug: "rams",
  documentLanguage: "en",
  title: "RAMS",
  year: 2026,
  kind: "Design system",
  description: "PabloZarate™’s React design system, presented through interactive demos, typography, and a print exhibit.",
  tags: ["RAMS", "React", "design system", "interface design"],
} satisfies LabProject;

export const ramsCatalogExperiment = {
  title: ramsCatalogProject.title,
  metadataTitle: "RAMS by PabloZarate™",
  description: ramsCatalogProject.description,
  serverContext: "The introduction leads to the RAMS component catalog, where you can explore the foundations and motion guidelines, read documentation, and install components.",
  inLanguage: ramsCatalogProject.documentLanguage,
  isBasedOn: "https://github.com/heypablozarate/rams",
  keywords: ramsCatalogProject.tags,
} satisfies LabExperimentContent;
