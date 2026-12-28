import type { Metadata } from "next";
import AboutScroll from "@/components/about/AboutScroll";
import ContactForm from "@/components/about/ContactForm";
import Keycap from "@/components/ui/Keycap";
import { capabilities } from "@/content/capabilities";
import { contact } from "@/content/contact";
import { journey } from "@/content/journey";

export const metadata: Metadata = {
  title: "About | Devasish Mishra (TechGen_DM)",
  description: "How Devasish Mishra went from first web projects to AI products and distributed systems, and how to get in touch.",
};

export default function AboutPage() {
  return (
    <AboutScroll
      opening={
        <section className="act act-open about-open">
          <p className="open-to">Available for projects</p>
          <h1>Devasish Mishra</h1>
          <p className="who">
            Full-stack engineer and AI product builder. I craft intelligent solutions with code, and this is the road
            that got me here.
          </p>
        </section>
      }
      journey={journey.map((stop) => (
        <article key={stop.year} className="act stop">
          <div>
            <p className="scene-word">{stop.year}</p>
            <h2>{stop.title}</h2>
            <p>{stop.desc}</p>
          </div>
        </article>
      ))}
      capabilities={capabilities.map((c) => (
        <article key={c.title} className="act stop layer">
          <div>
            <h2>{c.title}</h2>
            <p>{c.desc}</p>
          </div>
        </article>
      ))}
      contact={
        <section id="contact" className="act contact">
          <div>
            <h2>Get in touch</h2>
            <p className="act-line">Have a project, a role or a half-formed idea? Send it over.</p>
            <div className="act-actions">
              <Keycap href={contact.linkedin} tone="ember">Message me on LinkedIn</Keycap>
              <Keycap href={contact.x}>Find me on X</Keycap>
              <Keycap href={contact.github}>See my GitHub</Keycap>
            </div>
            {contact.showForm && <ContactForm />}
          </div>
          <footer>Designed and built by TechGen_DM, {new Date().getFullYear()}</footer>
        </section>
      }
    />
  );
}
