import test from "node:test";
import assert from "node:assert/strict";
import { fallback } from "../content/projects.ts";
import { getProjects, toProjects, toShares, type RawRepo } from "./github.ts";

const repo = (over: Partial<RawRepo>): RawRepo => ({
  name: "Some-Repo", fork: false, description: null, html_url: "https://github.com/x/Some-Repo", homepage: null,
  created_at: "2025-01-01T00:00:00Z", language: null, languages_url: "", topics: [], stargazers_count: 0, ...over,
});

test("forks and hidden repos are left out, newest comes first", () => {
  const list = toProjects(
    [repo({ name: "old", created_at: "2024-01-01T00:00:00Z" }), repo({ name: "new", created_at: "2026-01-01T00:00:00Z" }),
      repo({ name: "forked", fork: true }), repo({ name: "Readme" })],
    { featured: [], hidden: ["Readme"], overrides: {} },
  );
  assert.deepEqual(list.map((p) => p.repo), ["new", "old"]);
});

test("featured repos lead in the order given, unknown names are ignored", () => {
  const list = toProjects(
    [repo({ name: "a", created_at: "2026-03-01T00:00:00Z" }), repo({ name: "b" }), repo({ name: "c" })],
    { featured: ["c", "nope", "b"], hidden: [], overrides: {} },
  );
  assert.deepEqual(list.map((p) => p.repo), ["c", "b", "a"]);
});

test("a missing description stays missing", () => {
  assert.equal(toProjects([repo({})], { featured: [], hidden: [], overrides: {} })[0].summary, null);
});

test("titles, slugs and descriptions are tidied, overrides win", () => {
  const opts = { featured: [], hidden: [], overrides: { "My_Repo-2": { title: "Better" } } };
  const [p] = toProjects([repo({ name: "My_Repo-2", description: "⚡ Fast  tool ✨" })], opts);
  assert.equal(p.title, "Better");
  assert.equal(p.slug, "my-repo-2");
  assert.equal(p.summary, "Fast tool");
  assert.equal(toProjects([repo({ name: "A-b_c" })], { ...opts, overrides: {} })[0].title, "A b c");
});

test("only real web addresses become live links", () => {
  const live = (homepage: string | null) => toProjects([repo({ homepage })], { featured: [], hidden: [], overrides: {} })[0].live;
  assert.equal(live("https://x.dev"), "https://x.dev/");
  assert.equal(live("x.dev"), "https://x.dev/");
  assert.equal(live("javascript:alert(1)"), null);
  assert.equal(live(""), null);
  assert.equal(live(null), null);
});

test("shares add up to one, keep the largest first and fold the tail", () => {
  const s = toShares({ A: 50, B: 30, C: 10, D: 5, E: 3, F: 2 });
  assert.deepEqual(s.map((x) => x.name), ["A", "B", "C", "D", "Other"]);
  assert.ok(Math.abs(s.reduce((t, x) => t + x.share, 0) - 1) < 1e-9);
  assert.deepEqual(toShares({}), []);
  assert.deepEqual(toShares({ A: 5, B: 1, C: 1, D: 1, E: 1 }).map((x) => x.name), ["A", "B", "C", "D", "E"]);
});

const withFetch = async (reply: () => Promise<Response>, env: Record<string, string | undefined>, run: () => Promise<void>) => {
  const before = { fetch: globalThis.fetch, env: { ...process.env } };
  globalThis.fetch = reply as typeof fetch;
  Object.assign(process.env, env);
  for (const [k, v] of Object.entries(env)) if (v === undefined) delete process.env[k];
  try { await run(); } finally { globalThis.fetch = before.fetch; process.env = before.env as NodeJS.ProcessEnv; }
};
const limited = async () => new Response("rate limited", { status: 403 });

test("a build without GitHub uses the saved projects", () =>
  withFetch(limited, { NODE_ENV: "production", NEXT_PHASE: "phase-production-build" }, async () => {
    assert.deepEqual((await getProjects()).map((p) => p.repo), fallback.map((p) => p.repo));
  }));

test("a live site throws instead, so the last good page stays up", () =>
  withFetch(limited, { NODE_ENV: "production", NEXT_PHASE: undefined }, async () => {
    await assert.rejects(getProjects(), /403/);
  }));

test("a repo whose languages cannot be fetched keeps its main language", () => {
  const list = [repo({ name: "one", language: "Rust", languages_url: "https://api.github.com/langs" })];
  return withFetch(
    (async (url: string) => (String(url).includes("langs") ? limited() : Response.json(list))) as never,
    { NODE_ENV: "production", NEXT_PHASE: undefined },
    async () => assert.deepEqual((await getProjects())[0].languages, [{ name: "Rust", share: 1 }]),
  );
});
