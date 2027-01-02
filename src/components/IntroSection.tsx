import Link from "next/link";
import { EDUCATION_INFO, PERSONAL_INFO, type ProjectItem } from "@/data/portfolioData";

/**
 * About me, in plain text (cream, normal flow, opaque): the read between the
 * hero and the 3D story. Facts come from portfolioData; the colour layer
 * behind mirrors this block's height (ColourWorlds, data-mirror).
 */
export function IntroSection({ projects }: { projects: ProjectItem[] }) {
  const domains = [...new Set(projects.map((p) => p.category))].map(
    (d) => `${d} (${projects.filter((p) => p.category === d).length})`,
  );
  const facts: [string, string][] = [
    ["Studying", `${EDUCATION_INFO.degree}, ${EDUCATION_INFO.institution}`],
    ["When", EDUCATION_INFO.period.replace(" - ", " to ")],
    ["GPA", EDUCATION_INFO.gpa],
    ["Based in", PERSONAL_INFO.location],
    ["Languages", "Bahasa Indonesia (native), English (professional)"],
    ["Projects", domains.join(", ")],
  ];

  return (
    <section
      id="intro"
      data-world="cream"
      aria-labelledby="intro-title"
      className="relative bg-bg px-[max(4vw,18px)] pb-[14vh] pt-[18vh] text-fg"
    >
      <div className="mx-auto grid max-w-[1400px] gap-10 lg:grid-cols-[1fr_1.15fr] lg:gap-20">
        <h2 id="intro-title" className="type-ride text-[clamp(44px,6.4vw,104px)] leading-[0.9]">
          Hi, I&apos;m Syafik. I build the whole path.
        </h2>

        <div className="grid content-start gap-6 text-[17px] leading-relaxed sm:text-[19px]">
          <p>
            I study Computer Engineering at Diponegoro University in Semarang, graduating in 2027. I build web
            platforms, backend services and IoT systems, and I like owning the whole path: the firmware on the device,
            the API it reports to, and the dashboard people actually read.
          </p>
          <p>
            In 2025 I interned as a web developer at PT WHS Maritime Investments, where I rebuilt the company site and
            the CMS its communications team publishes with. Before university I kept a factory network running as IT
            support at PT SidoAgung Farm. On campus I led the Organizational Management &amp; Development Unit at
            HIMASKOM, and I am now in the software division of the Computer Engineering Research Club.
          </p>
          <p className="font-bold">Right now I am looking for an internship or a full-stack role, remote or on site.</p>

          <dl className="mt-2 grid gap-x-10 gap-y-5 border-t border-current/20 pt-8 text-[15px] sm:grid-cols-2">
            {facts.map(([k, v]) => (
              <div key={k}>
                <dt className="font-bold text-fg-2">{k}</dt>
                <dd className="mt-0.5">{v}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-2 flex flex-wrap gap-3">
            <a
              href="/Syafik_Barda_CV.pdf"
              download
              className="pill inline-flex min-h-[52px] items-center bg-fg px-7 text-[15px] font-bold text-bg transition-transform duration-300 hover:-rotate-2"
            >
              Download CV (PDF)
            </a>
            <Link
              href="#index"
              className="pill inline-flex min-h-[52px] items-center border-2 border-current px-7 text-[15px] font-bold transition-transform duration-300 hover:-rotate-2"
            >
              All projects in one list
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
