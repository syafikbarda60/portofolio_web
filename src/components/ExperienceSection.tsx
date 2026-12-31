import { Figure } from "@/components/ui/Figure";
import { EXPERIENCES, type ProjectItem } from "@/data/portfolioData";

const DOMAIN = { "Full-Stack Web": "web", "IoT & Hardware": "iot", "Mobile & AI": "app" } as const;
const KEY = { web: "var(--green)", iot: "var(--gold)", app: "var(--red)" }; // the pools' colours in field-flight.js
const WORK = EXPERIENCES.filter((e) => e.type === "Work Experience");
const LEAD = EXPERIENCES.filter((e) => e.type === "Organizational Leadership");

/**
 * What the 3D scene needs for the flight and the two jobs, counted from the
 * data so the numbers stay true as projects are added (page.tsx passes it on
 * to StackCanvas). tools: every language, framework and tool across the
 * projects, one tile each on the wall.
 */
export function experienceFacts(projects: ProjectItem[]) {
  const tools = [...new Set(projects.flatMap((p) => p.techStack))];
  const domains = [...new Set(projects.map((p) => p.category))];
  return {
    tools,
    domains,
    stats: [projects.length, tools.length, domains.length, WORK.length].map(String) as [string, string, string, string],
    jobTitles: [WORK[0].role, WORK[1].role] as [string, string],
    // The three large years of the walk, one per club.
    crewYears: LEAD.slice(0, 3).map((e) => e.period.slice(4, 8)) as [string, string, string],
    domainOf: (p: ProjectItem) => DOMAIN[p.category],
  };
}

/* What each job's scene shows (jobs-scene.js), in its order; wording kept to the CV lines. */
const JOB_SHOTS = [
  [0, "Rebuilt the corporate site: worked out the structure with the executives, then put every page in its place."],
  [0, "Engineered the CMS its communications team uses to publish news, portfolio updates and reports."],
  [1, "Helped roll out new network nodes and IT equipment while the factory expanded."],
  [1, "Watched traffic and latency, tracked down the bottlenecks and got the data moving again."],
] as const;

/*
 * What the walk shows (crew-scene.js), in its order: [club, caption]. The
 * kit's brief shortened them from the achievements in portfolioData; nothing
 * was added.
 */
const CREW_SHOTS = [
  [0, "Founded the Monitoring and Upgrading Division, so member performance is evaluated and raised systematically."],
  [0, "Led Evaluation and Achievement, and set up KPI assessments across all units in HIMASKOM 24."],
  [0, "Mentored division heads, supervised milestones and kept the units working together."],
  [1, "Investigates emerging software architectures, web protocols and modern frameworks."],
  [1, "Contributes to the department's open-source work and knowledge-sharing workshops."],
  [2, "Trained on search and rescue robot architectures and autonomous sensor integration for national SAR competitions."],
  [2, "Helped test hardware-software control loops and sensor telemetry."],
] as const;

const shot = "absolute bottom-[8vh] left-[max(4vw,18px)] m-0 max-w-[15em] rounded-[14px] bg-[var(--cream)] px-[18px] py-[14px] text-[clamp(20px,2vw,30px)] font-bold leading-[1.2] tracking-[-0.02em] text-[var(--ink)]";

/**
 * Experience, as the 3D kit's briefs (FIELD-FLIGHT.md, EXPERIENCE.md):
 * - #experience (cream, 620vh): the camera flies past the four numbers in the
 *   field and into the container on the ship. Only captions here.
 * - #roles (720vh, pulled up 100vh): the two jobs inside the container.
 * - #leadership (700vh, pulled up 100vh): out of the gold lamp, the rescue
 *   robot carries the parcel past the three clubs to the red door, which is
 *   the way into Contact.
 * The colours behind are fixed blocks in ColourWorlds. Captions fade by
 * section progress in its paint().
 */
export function ExperienceSection({ projects }: { projects: ProjectItem[] }) {
  const f = experienceFacts(projects);
  const n = f.stats.map(Number);

  return (
    <>
      <section id="experience" data-world="cream" aria-label="In numbers" className="relative h-[620vh] text-fg">
        <div data-flight className="sticky top-0 h-svh overflow-clip">
          <h2 data-cap className="type-ride absolute left-[max(4vw,18px)] top-[13vh] max-w-[10em] text-[clamp(40px,6vw,96px)] leading-[0.92]">
            Most of it leaves the laptop.
          </h2>
          <p data-cap className={shot}>
            <Figure to={n[0]} className="inline" /> projects built across web, IoT and ML
          </p>
          <p data-cap className={shot}>
            <Figure to={n[1]} className="inline" /> languages, frameworks and tools behind them
          </p>
          <p data-cap className={shot}>
            <Figure to={n[2]} className="inline" /> domains
            {f.domains.map((d) => (
              <span key={d} className="mt-1.5 flex items-center gap-2 text-[0.7em]">
                <b aria-hidden className="size-[0.9em] rounded-full" style={{ background: KEY[DOMAIN[d]] }} />
                {d}
              </span>
            ))}
          </p>
          <p data-cap className={shot}>
            <Figure to={n[3]} className="inline" /> industry roles. Step inside.
          </p>
        </div>
      </section>

      <section id="roles" aria-label="Industry roles" className="relative -mt-[100vh] h-[720vh]">
        <div data-jobs className="sticky top-0 h-svh overflow-clip">
          {JOB_SHOTS.map(([j, text]) => {
            const e = WORK[j];
            return (
              <article key={text} data-cap data-tone="cream" className="cap">
                <small>
                  {e.company}, {e.location.split(",")[0]}. {e.period}
                </small>
                <h3 className="type-ride">{e.role}</h3>
                <p>{text}</p>
              </article>
            );
          })}
        </div>
      </section>

      <section id="leadership" aria-label="Outside the job" className="relative -mt-[100vh] h-[700vh]">
        <div data-crew className="sticky top-0 h-svh overflow-clip">
          <h2 data-cap className="type-ride absolute left-[max(4vw,18px)] top-[15vh] text-[clamp(44px,7.4vw,124px)] leading-[0.88] text-[var(--ink)]">
            Outside
            <br />
            the job
          </h2>
          {CREW_SHOTS.map(([c, text]) => {
            const e = LEAD[c];
            return (
              <article key={text} data-cap data-tone="cream" className="cap">
                <small>
                  {e.company}. {e.period.replace(" - ", " to ").replace("Present", "now")}
                </small>
                <h3 className="type-ride">{e.role.replace(" - ", ", ")}</h3>
                <p>{text}</p>
              </article>
            );
          })}
        </div>
      </section>
    </>
  );
}
