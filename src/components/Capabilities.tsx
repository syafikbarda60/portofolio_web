import { SKILL_CATEGORIES } from "@/data/portfolioData";

/**
 * The five steps of the trip, in the order of route-scene.js. The old Skills
 * section lives here: every skill sits in the step it belongs to, by name
 * from SKILL_CATEGORIES, so levels stay in one place.
 */
const STEPS: { title: string; body: string; skills: string[] }[] = [
  {
    title: "The part people touch",
    body: "React and Next.js with server components, light and dark theming, and motion, on any screen size.",
    skills: ["React & Next.js", "TypeScript & JavaScript", "Tailwind CSS", "Motion & UI Physics"],
  },
  {
    title: "Clear contracts",
    body: "REST endpoints in Express and Laravel, with auth at the door, so other people can build on them.",
    skills: ["Node.js & Express", "PHP & Laravel", "REST APIs & WebSockets"],
  },
  {
    title: "Live, not refreshed",
    body: "When a student leaves the exam tab, the proctor sees it at once. And when something slows down, I find out where.",
    skills: ["System Diagnostics & IT", "Git & Version Control"],
  },
  {
    title: "Readable after handover",
    body: "Relational schemas in MySQL and PostgreSQL that the next developer can still follow.",
    skills: ["MySQL & PostgreSQL"],
  },
  {
    title: "One API for all of them",
    body: "A browser, a phone app, an ESP32 in a rice field, a model reading thermal images. They all speak to the same backend.",
    skills: ["React Native", "Microcontrollers & C++", "IoT Telemetry Architectures", "Python & Machine Learning"],
  },
];

const LEVEL = new Map(SKILL_CATEGORIES.flatMap((c) => c.items.map((i) => [i.name, i.level] as const)));

/**
 * Capabilities (720vh, pulled up 100vh): one sticky screen, the 3D trip
 * through the system (route-scene.js) plays a step per fifth of the scroll.
 * The colour worlds behind only show without WebGL. Captions fade in
 * ColourWorlds' paint().
 */
export function Capabilities() {
  return (
    <section id="focus" aria-label="Capabilities" className="relative -mt-[100vh] h-[720vh]">
      <h2 className="sr-only">So I build the whole path.</h2>
      <div data-route className="sticky top-0 h-svh overflow-clip">
        {STEPS.map((step) => (
          <article key={step.title} data-cap data-tone="cream" className="cap">
            <h3 className="type-ride">{step.title}</h3>
            <p>{step.body}</p>
            <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[15px] font-bold">
              {step.skills.map((name) => (
                <li key={name}>
                  {name}
                  {LEVEL.get(name) && <span className="ml-1.5 font-normal text-fg-2">{LEVEL.get(name)}</span>}
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </section>
  );
}
