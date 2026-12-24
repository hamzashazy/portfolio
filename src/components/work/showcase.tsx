"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { getProject } from "@/data/projects";
import type { Project } from "@/data/types";
import { DeviceFrame } from "@/components/work/device-frame";
import { StatusPill } from "@/components/work/status-pill";
import { cn } from "@/lib/utils";

// Hand-picked order for the intro showcase.
const featured = ["oleic", "sababa", "sun-drop", "musafir"]
  .map(getProject)
  .filter((p): p is Project => !!p?.cover);

export function Showcase() {
  const [i, setI] = useState(0);
  /** Slides opened so far. The others are not rendered, so their images are never downloaded. */
  const [seen, setSeen] = useState([0]);
  const current = featured[i];

  return (
    <div>
      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-border">
        {featured.map((p, idx) =>
          seen.includes(idx) ? (
            <div key={p.slug} className={cn("absolute inset-0 transition-opacity duration-300", idx !== i && "opacity-0")} aria-hidden={idx !== i}>
              <DeviceFrame shot={p.cover} shots={p.screenshots} icon={p.icon} title={p.title} category={p.category} sizes="(min-width: 1280px) 760px, 90vw" />
            </div>
          ) : null,
        )}
      </div>

      <div role="group" aria-label="Featured projects" className="scrollbar-none mt-4 flex gap-6 overflow-x-auto border-b border-border">
        {featured.map((p, idx) => (
          <button
            key={p.slug}
            type="button"
            onClick={() => {
              setI(idx);
              setSeen((s) => (s.includes(idx) ? s : [...s, idx]));
            }}
            aria-pressed={idx === i}
            className={cn(
              "-mb-px min-h-11 shrink-0 cursor-pointer border-b-2 font-medium whitespace-nowrap transition-colors duration-200 focus-visible:bg-accent focus-visible:outline-none",
              idx === i ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {p.title}
          </button>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-x-8 gap-y-3">
        <p className="max-w-xl flex-1 basis-64 text-lg text-muted-foreground">{current.tagline}</p>
        <div className="flex items-center gap-4">
          <StatusPill status={current.status} note={current.statusNote} />
          <Link
            href={`/work/${current.slug}`}
            aria-label={`View ${current.title}`}
            className="group inline-flex items-center gap-1.5 rounded font-medium text-primary underline-offset-4 hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none pointer-coarse:min-h-11"
          >
            View project
            <ArrowRight className="size-4 transition-transform duration-200 ease-out group-hover:translate-x-0.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}
