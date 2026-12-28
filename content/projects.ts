import type { Project } from "../lib/github.ts";

export const githubUser = "TechGenDM";

/** Repo names to show first, in this order. Everything else follows, newest first. */
export const featured: string[] = [
  "LeakLens",
  "Lumina",
  "Anvil-Conflict-Free-Collaborative-OLTP",
  "DEAD-AIR",
  "GPMS",
];

/** Repos that are not projects. The profile README is one. */
export const hidden: string[] = ["TechGenDM"];

/** Better wording for a repo than GitHub has. Every field is optional. */
export const overrides: Record<string, { title?: string; summary?: string; live?: string }> = {
  "Competitor-Ad-Spy-UGC-Script-Cloner-n8n-Apify-Gemini-Video-Analysis": { title: "Competitor Ad Spy" },
  "Anvil-Conflict-Free-Collaborative-OLTP": { title: "Anvil" },
  "AI-Automation-And-Agentic-AI-With-n8n": { title: "Agentic AI With n8n" },
};

/** Shown only when GitHub cannot be reached while the site is being built. */
export const fallback: Project[] = [
  {
    repo: "student-ml-api", slug: "student-ml-api", title: "student ml api",
    summary: "A production-grade ML API built with Flask and scikit-learn, delivering real-time student performance predictions.",
    code: "https://github.com/TechGenDM/student-ml-api", live: null, created: "2025-12-29T08:33:46Z",
    stars: 0, topics: [], languages: [{ name: "Python", share: 1 }],
  },
  {
    repo: "NotiWave", slug: "notiwave", title: "NotiWave",
    summary: "A modern notification UI system showcasing interactive alerts and smooth user experience.",
    code: "https://github.com/TechGenDM/NotiWave", live: null, created: "2025-12-05T15:35:59Z",
    stars: 0, topics: [], languages: [{ name: "CSS", share: 1 }],
  },
];
