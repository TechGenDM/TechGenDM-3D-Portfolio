import type { Metadata } from "next";
import Keycap from "@/components/ui/Keycap";
import WorkScroll from "@/components/work/WorkScroll";
import { getProjects, type Project } from "@/lib/github";
import { shareColors } from "@/lib/world/palette";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Work | Devasish Mishra (TechGen_DM)",
  description: "Every public project by Devasish Mishra, from local AI tools and RAG pipelines to full-stack web apps.",
};

const month = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });

const percent = (share: number) => (share < 0.01 ? "under 1%" : `${Math.round(share * 100)}%`);

function ProjectArticle({ project }: { project: Project }) {
  return (
    <article id={project.slug} className="act project">
      <div>
        <h2 data-long={project.title.length > 22 || undefined}>{project.title}</h2>
        <p className="project-when">
          {month(project.created)}
          {project.stars > 0 && `, ${project.stars} ${project.stars === 1 ? "star" : "stars"}`}
        </p>
        {project.summary && <p className="project-summary">{project.summary}</p>}
        {project.languages.length > 0 && (
          <ul className="shares" aria-label="Languages">
            {project.languages.map((l, i) => (
              <li key={l.name}>
                <span style={{ background: shareColors[i] }} aria-hidden="true" />
                {l.name}
                {project.languages.length > 1 && <b>{percent(l.share)}</b>}
              </li>
            ))}
          </ul>
        )}
        <div className="act-actions">
          {project.live && <Keycap href={project.live} tone="ember">Open live site</Keycap>}
          <Keycap href={project.code}>View code</Keycap>
        </div>
      </div>
    </article>
  );
}

export default async function WorkPage() {
  const projects = await getProjects();
  const online = projects.filter((p) => p.live).length;

  return (
    <>
      <section id="all-projects" className="act work-open">
        <div>
          <h1>Work</h1>
          <p className="act-line">
            {projects.length} projects, one block each. {online > 0 && `${online} of them are live to try.`}
          </p>
          <p className="act-note">Scroll to open them one at a time. My favourites come first, then the newest.</p>
          <details className="index">
            <summary className="keycap">Jump to a project</summary>
            <ol>
              {projects.map((p) => (
                <li key={p.slug}><a href={`#${p.slug}`}>{p.title}</a></li>
              ))}
            </ol>
          </details>
        </div>
      </section>

      <WorkScroll projects={projects.map(({ slug, title, languages }) => ({ slug, title, languages }))}>
        {projects.map((p) => <ProjectArticle key={p.slug} project={p} />)}
      </WorkScroll>

      <section className="act work-close">
        <div>
          <p className="act-line">That is all of them, down to the first one.</p>
          <div className="act-actions">
            <Keycap href="/about" tone="ember">How I got here</Keycap>
            <Keycap href="/about#contact">Get in touch</Keycap>
          </div>
        </div>
      </section>
    </>
  );
}
