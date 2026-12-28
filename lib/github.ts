import { fallback, featured, githubUser, hidden, overrides } from "../content/projects.ts";

export type RawRepo = {
  name: string; fork: boolean; description: string | null; html_url: string; homepage: string | null;
  created_at: string; language: string | null; languages_url: string; topics?: string[]; stargazers_count: number;
};

export type LanguageShare = { name: string; share: number };

export type Project = {
  repo: string;
  /** Used in links: /work#slug */
  slug: string;
  title: string;
  summary: string | null;
  code: string;
  live: string | null;
  created: string;
  stars: number;
  topics: string[];
  /** Largest first, adding up to 1. Empty when the repo has no code GitHub recognises. */
  languages: LanguageShare[];
};

type Options = {
  featured: string[];
  hidden: string[];
  overrides: Record<string, { title?: string; summary?: string; live?: string }>;
};

const tidy = (text: string | null) =>
  text?.replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, "").replace(/\s+/g, " ").trim() || null;

function webAddress(text: string | null | undefined) {
  if (!text?.trim()) return null;
  try {
    const url = new URL(/^[a-z][a-z\d+.-]*:/i.test(text) ? text : `https://${text}`);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
  } catch {
    return null;
  }
}

export function toProjects(repos: RawRepo[], { featured, hidden, overrides }: Options): Project[] {
  const rank = (name: string) => (featured.includes(name) ? featured.indexOf(name) : Infinity);
  return repos
    .filter((r) => !r.fork && !hidden.includes(r.name))
    .sort((a, b) => {
      const [x, y] = [rank(a.name), rank(b.name)];
      return x === y ? b.created_at.localeCompare(a.created_at) : x - y;
    })
    .map((r) => ({
      repo: r.name,
      slug: r.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
      title: overrides[r.name]?.title ?? r.name.replace(/[-_]+/g, " "),
      summary: overrides[r.name]?.summary ?? tidy(r.description),
      code: r.html_url,
      live: webAddress(overrides[r.name]?.live ?? r.homepage),
      created: r.created_at,
      stars: r.stargazers_count,
      topics: r.topics ?? [],
      languages: r.language ? [{ name: r.language, share: 1 }] : [],
    }));
}

/** Bytes per language, as GitHub reports them, to at most five shares. */
export function toShares(bytes: Record<string, number>): LanguageShare[] {
  const all = Object.entries(bytes).sort((a, b) => b[1] - a[1]);
  const total = all.reduce((sum, [, n]) => sum + n, 0);
  if (!total) return [];
  const kept = all.length > 5 ? all.slice(0, 4) : all;
  const rest = all.slice(kept.length).reduce((sum, [, n]) => sum + n, 0);
  return [...kept, ...(rest ? [["Other", rest] as [string, number]] : [])].map(([name, n]) => ({ name, share: n / total }));
}

const HOUR = 3600;

/** GITHUB_TOKEN is optional. It only raises GitHub's limit of 60 requests an hour. */
async function ask<T>(url: string, revalidate: number): Promise<T> {
  const token = process.env.GITHUB_TOKEN;
  const res = await fetch(url, {
    headers: { Accept: "application/vnd.github+json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    next: { revalidate },
  });
  if (!res.ok) throw new Error(`GitHub answered ${res.status} for ${url}`);
  return res.json();
}

export async function getProjects(): Promise<Project[]> {
  let repos: RawRepo[];
  try {
    repos = await ask(`https://api.github.com/users/${githubUser}/repos?sort=created&direction=desc&per_page=100`, HOUR);
  } catch (error) {
    // On a live site, failing here makes Next.js keep serving the last good page.
    if (process.env.NODE_ENV === "production" && process.env.NEXT_PHASE !== "phase-production-build") throw error;
    console.warn("GitHub is unreachable, building the Work page from the saved projects.", error);
    return fallback;
  }
  const byName = new Map(repos.map((r) => [r.name, r]));
  return Promise.all(
    toProjects(repos, { featured, hidden, overrides }).map(async (project) => {
      if (!project.languages.length) return project;
      try {
        return { ...project, languages: toShares(await ask(byName.get(project.repo)!.languages_url, 24 * HOUR)) };
      } catch {
        return project; // Keeps the main language, which came with the repo itself.
      }
    }),
  );
}
