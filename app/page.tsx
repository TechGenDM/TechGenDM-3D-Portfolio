import HomeScroll from "@/components/HomeScroll";
import Keycap from "@/components/ui/Keycap";
import SocialLinks from "@/components/ui/SocialLinks";
import { skills } from "@/content/skills";

export default function Home() {
  return (
    <HomeScroll>
      <section className="act act-open">
        <p className="open-to">Open to opportunities</p>
        <h1>TechGen_DM</h1>
        <p className="who">
          I&apos;m Devasish Mishra, a full-stack and AI engineer crafting products that solve real-world problems at
          scale.
        </p>
        <div className="act-actions">
          <Keycap href="/work" tone="ember">See my work</Keycap>
          <Keycap href="/about">About me</Keycap>
        </div>
      </section>

      <section className="act act-imagine">
        <div>
          <h2 className="scene-word">Imagine</h2>
          <p className="act-line" data-pass>It starts loose: a sketch, a question, a problem someone keeps running into.</p>
        </div>
      </section>

      <section className="act act-engineer">
        <div data-leave>
          <h2 className="scene-word">Engineer</h2>
          <p className="act-line">{skills.length} blocks, one for every tool I build with.</p>
          <p className="act-note only-fine">Point at a block to read it.</p>
        </div>
      </section>

      <section className="act act-impact">
        <div data-enter>
          <h2 className="scene-word">Impact</h2>
          <p className="act-line">The pieces lock, and it becomes something people use.</p>
          <dl className="facts">
            <div><dt>projects shipped</dt><dd>36+</dd></div>
            <div><dt>tools in the cube</dt><dd>{skills.length}</dd></div>
            <div><dt>building since</dt><dd>2022</dd></div>
          </dl>
          <div className="act-actions">
            <Keycap href="/work" tone="ember">See my work</Keycap>
            <Keycap href="/about#contact">Get in touch</Keycap>
          </div>
          <SocialLinks />
        </div>
      </section>
    </HomeScroll>
  );
}
