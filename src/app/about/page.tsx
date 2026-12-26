import { ThemeIcon } from "../../components/ThemeIcon";
import { CopyEmail } from "../../components/CopyEmail";
import type { Metadata } from "next";
import { aboutPortrait } from "../../data/portfolio";
import { AboutView } from "../../components/AboutView";

export const metadata: Metadata = {
  title: "About — Cosmin Negoita",
  description: "Cosmin Negoita is a designer based in Craiova, Romania, working across websites, digital products, and brand identities.",
};

const principles = [
  { title: "Expertise", text: "From brand identities and digital products to websites built with Framer, Webflow, and Next.js." },
  { title: "Intent", text: "I can execute quickly, but I'd rather spend time understanding the problem than rush toward a solution." },
  { title: "Curiosity", text: "Sometimes about the smallest details. Understanding how a business works helps me make better design decisions." },
  { title: "Balance", text: "Functionality and aesthetics deserve equal attention. Neither should come at the expense of the other." },
];

const skills = ["Websites", "Products", "Branding", "Framer", "Webflow", "NextJS"];

export default function AboutPage() {
  return <AboutView>
    <section className="about-section" aria-labelledby="about-title">
      <div className="about-portrait">
        <img src={aboutPortrait} alt="Portrait of Cosmin Negoita" width="768" height="1024" fetchPriority="high" />
      </div>
      <div className="about-content">
        <div className="about-intro">
          <h1 id="about-title">Versatile digital designer</h1>
          <p className="about-lead text-[var(--accent)]">I'm a designer based in Craiova, Romania. I started designing for the web at 13 and have since expanded my work across websites, digital products, and brand identities.</p>
        </div>
        <dl className="about-principles">
          {principles.map(({ title, text }) => <div key={title} className="about-row">
            <dt>
              <ThemeIcon name="about-bullet" width={12} height={18} />
              {title}
            </dt>
            <dd>{text}</dd>
          </div>)}
        </dl>
      </div>
    </section>
    <section className="about-section about-story" aria-labelledby="about-work">
      <h2 className="about-label" id="about-work">My work</h2>
      <div className="about-story-copy">
        <p className="about-lead">I've never felt the need to specialize in just one area of design. Some projects start with a brand, others with a website or a product. I enjoy being able to contribute wherever I'm needed.</p>
        <p>I particularly enjoy projects where I can be involved from the early conversations all the way through to the finished product.</p>
      </div>
    </section>
    <section className="about-section about-story" aria-labelledby="about-skills">
      <h2 className="about-label" id="about-skills">What I do</h2>
      <ul className="about-skills">
        {skills.map(skill => <li key={skill}>{skill}</li>)}
      </ul>
    </section>
    <section className="about-section about-story about-process" aria-labelledby="about-process">
      <h2 className="about-label" id="about-process">Process</h2>
      <div className="about-story-copy">
        <p className="about-lead">I'm fast at execution, but I rarely rush into it. Much of my work happens before I start designing.</p>
        <p>I ask a lot of questions, sometimes about things that might seem insignificant. I like to understand how a business works, why certain decisions were made, and what we're actually trying to achieve.</p>
        <p>The more I understand, the more deliberate I can be about what I design. I don't want to make something look better without understanding what would make it work better.</p>
      </div>
    </section>
    <section className="about-photo-grid about-story" aria-label="Personal photos">
      <img className="about-photo-gym" src="/design/about-photos/gym.png" alt="Cosmin taking a mirror photo at the gym" width="768" height="1024" loading="lazy" />
      <img className="about-photo-outdoors" src="/design/about-photos/outdoors.png" alt="Cosmin in a red jacket with a companion outdoors" width="577" height="1024" loading="lazy" />
      <img className="about-photo-table" src="/design/about-photos/table.png" alt="Cosmin seated at a table in a plaid shirt" width="768" height="1024" loading="lazy" />
      <img className="about-photo-tree" src="/design/about-photos/tree.png" alt="Cosmin sitting at the base of a large tree" width="768" height="1024" loading="lazy" />
    </section>
    <section className="about-section about-story about-contact" aria-labelledby="about-contact">
      <h2 className="about-label" id="about-contact">Work with me</h2>
      <div className="about-story-copy">
        <p className="about-lead">I'm always interested in working with ambitious people who care about what they create.</p>
        <CopyEmail placement="above" />
      </div>
    </section>
  </AboutView>;
}
