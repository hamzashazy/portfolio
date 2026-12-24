import { countByStatus, projects } from "@/data/projects";
import { profile } from "@/data/profile";
import { ProjectGlobe } from "@/components/work/project-globe";

const stats = [
  { value: countByStatus("live"), label: "live" },
  { value: countByStatus("testing"), label: "in testing" },
  { value: countByStatus("shipped"), label: "shipped" },
  { value: projects.length, label: "products in total" },
];

export function Hero() {
  return (
    <section id="top" className="shell grid items-center gap-x-12 gap-y-10 pt-10 pb-14 lg:min-h-[calc(100svh-72px)] lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:py-10">
      <div>
        <p className="text-base text-muted-foreground sm:text-lg">
          <span className="font-medium text-foreground">{profile.name}</span>, {profile.role} in Islamabad
        </p>
        <h1 className="mt-4 font-display text-[clamp(3.1rem,8vw,6.5rem)] leading-[0.93] font-extrabold tracking-[-0.045em]">
          AI products, <span className="block text-primary">made real.</span>
        </h1>
        <p className="mt-6 max-w-[34rem] text-lg leading-relaxed text-muted-foreground">{profile.intro}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <a href="#contact" className="btn-solid">Start a project</a>
          <a href="#work" className="btn-outline">See the work</a>
        </div>
        <dl className="mt-10 flex flex-wrap gap-x-8 gap-y-4 border-t border-border pt-6">
          {stats.map((s) => (
            <div key={s.label} className="flex flex-col-reverse">
              <dt className="text-sm text-muted-foreground">{s.label}</dt>
              <dd className="font-display text-3xl font-bold tabular-nums">{s.value}</dd>
            </div>
          ))}
        </dl>
      </div>
      <ProjectGlobe />
    </section>
  );
}
