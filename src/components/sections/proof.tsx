import Link from "next/link";
import { Download } from "lucide-react";
import { Reveal, SectionHeading } from "@/components/reveal";
import { StatusPill } from "@/components/work/status-pill";
import { countByStatus, projects, sortedProjects } from "@/data/projects";
import { profile } from "@/data/profile";
import type { Platform } from "@/data/types";

const platformLabel: Record<Platform, string> = { web: "Web", android: "Android", ios: "iOS", desktop: "Desktop", discord: "Discord" };

const stats = [
  { value: countByStatus("live"), label: "Live in market" },
  { value: countByStatus(["testing", "coming-soon"]), label: "In testing or review" },
  { value: countByStatus("shipped"), label: "Shipped" },
  { value: projects.length, label: "Products total" },
];

const active = sortedProjects.filter((p) => ["testing", "coming-soon", "in-development"].includes(p.status)).slice(0, 6);
const platforms = [...new Set(projects.flatMap((p) => p.platforms))].map((p) => platformLabel[p]);

export function Proof() {
  return (
    <section id="proof" className="band scroll-mt-16">
      <div className="shell py-12 sm:py-16 lg:py-24">
        <SectionHeading title="Built, shipped, in market" description="Every project carries its real status, from prototype to live." />
        <ul className="grid grid-cols-2 gap-x-6 gap-y-8 lg:grid-cols-4">
          {stats.map((s) => (
            <Reveal as="li" key={s.label} className="border-t border-border pt-5">
              <p className="font-display text-6xl leading-none font-bold text-gold tabular-nums sm:text-7xl">{s.value}</p>
              <p className="mt-3 text-muted-foreground">{s.label}</p>
            </Reveal>
          ))}
        </ul>

        <div className="mt-14 grid grid-cols-[minmax(0,1fr)] gap-12 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:gap-16">
          <Reveal>
            <h3 className="label-sm">In progress now</h3>
            <ul className="mt-4 divide-y divide-border border-y border-border">
              {active.map((p) => (
                <li key={p.slug} className="relative flex items-center gap-4 py-3.5">
                  <div className="min-w-0 flex-1">
                    <Link href={`/work/${p.slug}`} className="font-medium underline-offset-4 after:absolute after:inset-0 hover:underline focus-visible:underline focus-visible:outline-none">
                      {p.title}
                    </Link>
                    <p className="truncate text-sm text-muted-foreground">{p.tagline}</p>
                  </div>
                  <StatusPill status={p.status} />
                </li>
              ))}
            </ul>
          </Reveal>
          <Reveal>
            <h3 className="label-sm">Where I work</h3>
            <ul className="mt-4 flex flex-wrap gap-2">
              {platforms.map((p) => (
                <li key={p} className="chip">{p}</li>
              ))}
            </ul>
            <a href={profile.resume} download="Hamza-Shahzad-Resume.pdf" className="btn-solid mt-8">
              <Download className="size-4" /> Download resume
            </a>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
