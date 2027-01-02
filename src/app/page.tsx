import { Ambient } from "@/components/ui/Ambient";
import { Sparks } from "@/components/ui/Sparks";
import { Navbar } from "@/components/Navbar";
import { ColourWorlds } from "@/components/ColourWorlds";
import { HeroSection } from "@/components/HeroSection";
import { IntroSection } from "@/components/IntroSection";
import { AboutSection } from "@/components/AboutSection";
import { Capabilities } from "@/components/Capabilities";
import { ProjectsSection } from "@/components/ProjectsSection";
import { ProjectIndex } from "@/components/ProjectIndex";
import { ExperienceSection, experienceFacts } from "@/components/ExperienceSection";
import { ContactSection } from "@/components/ContactSection";
import { Footer } from "@/components/Footer";
import { Splash } from "@/components/Splash";
import { StackCanvas } from "@/components/stack/StackCanvas";
import { ride } from "@/components/stack/ride";
import { getProjects } from "@/lib/projectStore";

export default async function Home() {
  const projects = await getProjects();
  const shown = projects.slice(0, 11);
  const facts = experienceFacts(projects);

  return (
    <Sparks>
      <Splash />
      {/* Ride the request: colour worlds and giant words (z 0), one 3D scene
          (z 1), then everything people read (z 2). See components/stack. */}
      <div className="relative">
        <ColourWorlds projects={shown.map(({ id, title }) => ({ id, title }))} />
        <Ambient flat />
        <StackCanvas
          sections={["hero", "about", "focus", "projects", "experience", "contact"]}
          projects={shown.map((p, i) => {
            const [title, tone] = ride(p.id, p.title, i);
            return { slug: p.id, domain: facts.domainOf(p), title, dark: tone === "gold" || tone === "cream" };
          })}
          stats={facts.stats}
          tools={facts.tools}
          jobsSection="roles"
          jobTitles={facts.jobTitles}
          crewSection="leadership"
          crewOptions={{ years: facts.crewYears }}
          name="Syafik Barda"
          inset={72}
        />
        <Navbar />

        <main id="main" className="relative z-[2]">
          <HeroSection />
          <IntroSection projects={projects} />
          <AboutSection />
          <Capabilities />
          <ProjectsSection projects={projects} />
          <ProjectIndex projects={projects} />
          <ExperienceSection projects={projects} />
          <ContactSection />
        </main>

        <div data-tone="red" className="relative z-[2] bg-bg text-fg">
          <Footer />
        </div>
      </div>
    </Sparks>
  );
}
