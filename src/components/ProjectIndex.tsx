import Link from "next/link";
import { ArrowUpRight } from "@phosphor-icons/react/dist/ssr";
import type { ProjectItem } from "@/data/portfolioData";

/**
 * Every project in one readable list (ink, normal flow, opaque), right after
 * the 3D trip through the work. Also the keyboard index of the work section.
 * The colour layer behind mirrors this block's height (ColourWorlds).
 */
export function ProjectIndex({ projects }: { projects: ProjectItem[] }) {
  return (
    <section
      id="index"
      data-world="ink"
      aria-labelledby="index-title"
      className="relative bg-bg px-[max(4vw,18px)] py-[14vh] text-fg"
    >
      <div className="mx-auto max-w-[1400px]">
        <h2 id="index-title" className="type-ride text-[clamp(40px,5.6vw,92px)] leading-[0.9]">
          Every project, in one list.
        </h2>
        <p className="mt-4 max-w-[36em] text-[17px] leading-relaxed text-fg-2">
          What each one is, what it is built with, and where to read more.
        </p>

        <ol className="mt-12 border-t border-current/20">
          {projects.map((p) => (
            <li
              key={p.id}
              className="grid gap-x-10 gap-y-3 border-b border-current/20 py-8 md:grid-cols-[6rem_minmax(0,1fr)_18rem]"
            >
              <p className="text-[14px] font-bold text-fg-2">
                {p.year}
                <span className="block font-normal">{p.status}</span>
              </p>

              <div className="grid content-start gap-2">
                <h3 className="type-ride text-[clamp(26px,2.4vw,36px)] leading-none">
                  <Link href={`/work/${p.id}`} className="hover:underline hover:underline-offset-4">
                    {p.title}
                  </Link>
                </h3>
                <p className="text-[15px] font-bold">
                  {p.subtitle}. <span className="font-normal text-fg-2">{p.category}</span>
                </p>
                <p className="max-w-[62ch] text-[16px] leading-relaxed text-fg-2">{p.description}</p>
              </div>

              <div className="grid content-start gap-4">
                <ul aria-label="Built with" className="flex flex-wrap gap-1.5 text-[13px] font-bold">
                  {p.techStack.map((t) => (
                    <li key={t} className="pill border border-current/25 px-2.5 py-1">
                      {t}
                    </li>
                  ))}
                </ul>
                <p className="flex flex-wrap gap-x-5 text-[15px] font-bold">
                  <Link
                    href={`/work/${p.id}`}
                    aria-label={`${p.title} case study`}
                    className="inline-flex min-h-11 items-center gap-1.5 underline underline-offset-4"
                  >
                    Case study <ArrowUpRight size={14} weight="bold" />
                  </Link>
                  {p.githubUrl && (
                    <a
                      href={p.githubUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${p.title} code on GitHub`}
                      className="inline-flex min-h-11 items-center gap-1.5 underline underline-offset-4"
                    >
                      Code <ArrowUpRight size={14} weight="bold" />
                    </a>
                  )}
                  {p.liveUrl && (
                    <a
                      href={p.liveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${p.title} live site`}
                      className="inline-flex min-h-11 items-center gap-1.5 underline underline-offset-4"
                    >
                      Live site <ArrowUpRight size={14} weight="bold" />
                    </a>
                  )}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
