import { Rise } from "@/components/ui/Rise";
import { SKILL_CATEGORIES } from "@/data/portfolioData";
import type { Tone } from "@/components/stack/StackCanvas";

/**
 * Capabilities: the dive through the tower, one colour world per layer (the
 * giant word is behind, in ColourWorlds). The old Skills section lives here:
 * every skill sits in the step it belongs to, by name from SKILL_CATEGORIES,
 * so levels stay in one place.
 */
const STEPS: { tone: Tone; title: string; body: string; skills: string[] }[] = [
  {
    tone: "gold",
    title: "The part people touch",
    body: "React and Next.js with server components, light and dark theming, and motion, on any screen size.",
    skills: ["React & Next.js", "TypeScript & JavaScript", "Tailwind CSS", "Motion & UI Physics"],
  },
  {
    tone: "green",
    title: "Clear contracts",
    body: "REST endpoints in Express and Laravel, with auth at the door, so other people can build on them.",
    skills: ["Node.js & Express", "PHP & Laravel", "REST APIs & WebSockets"],
  },
  {
    tone: "red",
    title: "Live, not refreshed",
    body: "When a student leaves the exam tab, the proctor sees it at once. And when something slows down, I find out where.",
    skills: ["System Diagnostics & IT", "Git & Version Control"],
  },
  {
    tone: "cream",
    title: "Readable after handover",
    body: "Relational schemas in MySQL and PostgreSQL that the next developer can still follow.",
    skills: ["MySQL & PostgreSQL"],
  },
  {
    tone: "ink",
    title: "One API for all of them",
    body: "A browser, a phone app, an ESP32 in a rice field, a model reading thermal images. They all speak to the same backend.",
    skills: ["React Native", "Microcontrollers & C++", "IoT Telemetry Architectures", "Python & Machine Learning"],
  },
];

const LEVEL = new Map(SKILL_CATEGORIES.flatMap((c) => c.items.map((i) => [i.name, i.level] as const)));

export function Capabilities() {
  return (
    <section id="focus" aria-label="Capabilities" className="relative">
      <h2 className="sr-only">So I build the whole path.</h2>
      {STEPS.map((step) => (
        <div key={step.title} data-world={step.tone} className="ride">
          <Rise className="grid max-w-[26em] gap-3" start="top 95%">
            <div data-phone-fade className="grid gap-3">
              <h3 data-rise className="type-ride text-[clamp(28px,3vw,42px)] leading-none text-fg">
                {step.title}
              </h3>
              <p data-rise className="max-w-[23em] text-[17px] leading-relaxed text-fg">
                {step.body}
              </p>
              <ul data-rise className="flex flex-wrap gap-x-4 gap-y-1 text-[15px] font-bold text-fg">
                {step.skills.map((name) => (
                  <li key={name}>
                    {name}
                    {LEVEL.get(name) && <span className="ml-1.5 font-normal text-fg-2">{LEVEL.get(name)}</span>}
                  </li>
                ))}
              </ul>
            </div>
          </Rise>
        </div>
      ))}
    </section>
  );
}
