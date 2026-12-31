import { Rise } from "@/components/ui/Rise";
import { Track } from "@/components/ui/Track";
import { Figure } from "@/components/ui/Figure";
import { EXPERIENCES, SKILL_CATEGORIES, type ExperienceItem, type ProjectItem } from "@/data/portfolioData";
import type { Tone } from "@/components/stack/StackCanvas";

const Chips = ({ items }: { items: string[] }) => (
  <ul className="mt-1 flex flex-wrap gap-2">
    {items.map((x) => (
      <li key={x} className="pill bg-fg/10 px-3 py-1 text-[13px] font-medium">
        {x}
      </li>
    ))}
  </ul>
);

/** "Mar 2025 - Jun 2026" -> ["2025", "2026"]; "Dec 2025 - Present" -> ["2025", "now"]; one year -> [y]. */
const years = (period: string) => {
  const [a, b] = [period.slice(4, 8), period.slice(-4)];
  return a === b ? [a] : [a, /\d{4}/.test(b) ? b : "now"];
};

/** Months in "Jan 2022 - Jun 2022" (both ends counted): 6. Null while it runs ("- Present"). */
const months = (period: string) => {
  const [a, b] = period.split(" - ");
  const m = (s: string) => +s.slice(-4) * 12 + "JanFebMarAprMayJunJulAugSepOctNovDec".indexOf(s.slice(0, 3)) / 3;
  return /\d{4}$/.test(b ?? "") ? m(b) - m(a) + 1 : null;
};

/** A round sticker: the kind of role spinning round the edge, how long it ran in the middle. */
function Sticker({ id, label, period }: { id: string; label: string; period: string }) {
  const n = months(period);
  return (
    <div aria-hidden className="relative grid size-24 shrink-0 place-items-center rounded-full bg-accent text-accent-ink [scale:calc(1-var(--a,0)*0.5)] sm:size-28">
      <svg viewBox="0 0 100 100" className="absolute inset-0 size-full animate-[spin_18s_linear_infinite] motion-reduce:animate-none">
        <path id={id} fill="none" d="M50,50 m-39,0 a39,39 0 1,1 78,0 a39,39 0 1,1 -78,0" />
        <text className="fill-current text-[9px] font-bold uppercase">
          <textPath href={`#${id}`} textLength="242" lengthAdjust="spacing">{`${label} • ${label} • `}</textPath>
        </text>
      </svg>
      <span className="relative text-center leading-none">
        <b className={`type-ride block ${n ? "text-[26px] sm:text-[30px]" : "text-[19px] sm:text-[22px]"}`}>{n ?? "now"}</b>
        <span className="text-[9px] font-bold uppercase tracking-wider">{n ? (n === 1 ? "month" : "months") : "ongoing"}</span>
      </span>
    </div>
  );
}

/**
 * One role as a ticket on the track: a stub with the start year standing
 * huge and upright, a perforated tear line with two notches (.ticket), and the
 * work on the right, its wins numbered in columns and the skills on the
 * bottom edge. --d / --a (set by Track: distance from the middle) drive a
 * glint across the ticket, the year's drift and the sticker's pop. The 3D
 * field passes behind the card, never through it.
 */
function Role({ e, tone, n }: { e: ExperienceItem; tone: Tone; n: number }) {
  const [from, to] = years(e.period);
  const kind = e.type === "Work Experience" ? "On the job" : "Outside the job";
  return (
    <article
      data-tone={tone}
      className="ticket relative grid overflow-hidden rounded-[32px] bg-bg text-fg lg:w-[min(76vw,66rem)] lg:shrink-0 lg:grid-cols-[30%_minmax(0,1fr)]"
    >
      <span aria-hidden className="glint" />
      <div className="flex flex-col gap-4 border-b-2 border-dashed border-line-strong p-7 sm:p-9 lg:flex-row lg:gap-5 lg:border-b-0 lg:border-r-2">
        <p aria-hidden className="type-ride text-[clamp(3.6rem,9vw,9.5rem)] leading-[0.78] text-accent-text [translate:0_calc(var(--d,0)*-80px)] lg:rotate-180 lg:[writing-mode:vertical-rl]">
          {from}
        </p>
        <div className="flex flex-col justify-between gap-4">
          <p aria-hidden className="type-ride text-[3.4rem] leading-none text-transparent [-webkit-text-stroke:1.5px_var(--fg)] max-lg:hidden">
            {String(n + 1).padStart(2, "0")}
          </p>
          <div className="grid gap-1.5 text-[13px] font-medium">
            {to && <p className="type-ride mb-1 text-[26px] leading-none">to {to}</p>}
            <p>{e.period}</p>
            <p>{e.location}</p>
          </div>
        </div>
      </div>
      <div className="flex flex-col gap-5 p-7 sm:p-9">
        <div className="flex items-start justify-between gap-5">
          <div className="grid gap-3">
            <p className="text-[12px] font-bold uppercase tracking-[0.16em]">{kind}</p>
            <h4 className="type-ride text-[clamp(26px,2.8vw,42px)] leading-[0.98]">{e.role}</h4>
            <p>
              <span className="pill inline-block bg-accent px-3 py-1 text-[14px] font-bold text-accent-ink">{e.company}</span>
            </p>
          </div>
          <Sticker id={`sticker-${n}`} label={kind} period={e.period} />
        </div>
        <p className="max-w-[60ch] text-base leading-relaxed">{e.summary}</p>
        <ol className="grid gap-x-6 gap-y-4 sm:grid-cols-[repeat(auto-fit,minmax(12rem,1fr))]">
          {e.achievements.map((a, i) => (
            <li key={a} className="border-t-2 border-current pt-3 text-[14px] leading-snug">
              <span className="type-ride mb-1.5 block text-lg leading-none">/{String(i + 1).padStart(2, "0")}</span>
              {a}
            </li>
          ))}
        </ol>
        <div className="mt-auto">
          <Chips items={e.skills} />
        </div>
      </div>
    </article>
  );
}

const DOMAIN = { "Full-Stack Web": "web", "IoT & Hardware": "iot", "Mobile & AI": "app" } as const;
const KEY = { web: "var(--green)", iot: "var(--gold)", app: "var(--red)" }; // the pools' colours in field-flight.js
const WORK = EXPERIENCES.filter((e) => e.type === "Work Experience");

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

const shot = "absolute bottom-[8vh] left-[max(4vw,18px)] m-0 max-w-[15em] rounded-[14px] bg-[var(--cream)] px-[18px] py-[14px] text-[clamp(20px,2vw,30px)] font-bold leading-[1.2] tracking-[-0.02em] text-[var(--ink)]";

/**
 * Experience, as the 3D kit's two briefs (FIELD-FLIGHT.md, EXPERIENCE.md):
 * - #experience (cream, 760vh): the camera flies past the four numbers in the
 *   field and into the container on the ship. Only captions here.
 * - #roles (800vh, pulled up 100vh so it starts where the flight ends): the
 *   two jobs played out inside the container. Its colour blocks (ink 600vh,
 *   gold 100vh) are the two empty data-world divs.
 * - #leadership (gold, where the last dive lands): the other roles on the
 *   ticket track.
 * Captions fade by section progress in ColourWorlds' paint().
 */
export function ExperienceSection({ projects }: { projects: ProjectItem[] }) {
  const lead = EXPERIENCES.filter((e) => e.type === "Organizational Leadership");
  const soft = SKILL_CATEGORIES.flatMap((c) => c.items).filter((i) =>
    ["Organizational Leadership", "Bilingual Communication"].includes(i.name)
  );
  const f = experienceFacts(projects);
  const n = f.stats.map(Number);

  return (
    <>
      <section id="experience" data-world="cream" aria-label="In numbers" className="relative h-[760vh] text-fg">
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

      <section id="roles" aria-label="Industry roles" className="relative -mt-[100vh] h-[800vh]">
        <div aria-hidden data-world="ink" className="absolute inset-x-0 top-[100vh] h-[600vh]" />
        <div aria-hidden data-world="gold" className="absolute inset-x-0 top-[700vh] h-[100vh]" />
        <div data-jobs className="sticky top-0 h-svh overflow-clip">
          {JOB_SHOTS.map(([j, text]) => {
            const e = WORK[j];
            return (
              <article
                key={text}
                data-cap
                className="absolute bottom-[4vh] right-[max(4vw,18px)] grid w-[min(27em,calc(100vw-36px))] gap-1.5 rounded-2xl bg-[var(--cream)] px-4 py-3.5 text-[var(--ink)] sm:bottom-[7vh] sm:gap-2 sm:px-5 sm:py-[18px]"
              >
                <small className="text-[15px] font-bold text-[#a82508]">
                  {e.company}, {e.location.split(",")[0]}. {e.period}
                </small>
                <h3 className="type-ride text-[21px] leading-none sm:text-[25px]">{e.role}</h3>
                <p className="text-base leading-snug sm:text-[17px]">{text}</p>
              </article>
            );
          })}
        </div>
      </section>

      <section id="leadership" data-world="gold" aria-label="Outside the job" className="relative text-fg">
        <Track title={<h2 className="type-ride text-[clamp(40px,5.5vw,96px)] leading-[0.9] lg:whitespace-nowrap">Outside the job</h2>}>
          {lead.map((e, i) => (
            <Role key={e.company + e.role} e={e} tone={(["ink", "red", "green"] as const)[i % 3]} n={i} />
          ))}
        </Track>
        <div className="px-[max(4vw,18px)] pb-[18vh] pt-[8vh]">
          <Rise className="max-w-[70rem]">
            <dl data-rise data-tone="green" className="grid gap-5 rounded-[28px] bg-bg p-7 text-fg sm:grid-cols-2 sm:p-8">
              {soft.map((s) => (
                <div key={s.name}>
                  <dt className="type-ride text-xl">{s.name}</dt>
                  <dd className="mt-1 text-[15px] leading-relaxed">{s.description}</dd>
                </div>
              ))}
            </dl>
          </Rise>
        </div>
      </section>
    </>
  );
}
