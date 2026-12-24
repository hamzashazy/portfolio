import { skills } from "@/data/skills";
import { Reveal, SectionHeading } from "@/components/reveal";

export function Skills() {
  return (
    <section id="skills" className="scroll-mt-16">
      <div className="shell py-12 sm:py-16 lg:py-24">
        <SectionHeading title="Skills and tools" description="Grouped by where it shows up in the work above." />
        <dl className="divide-y divide-border border-y border-border">
          {skills.map((group) => (
            <Reveal key={group.group} className="grid gap-x-8 gap-y-1.5 py-5 sm:grid-cols-[14rem_minmax(0,1fr)] lg:grid-cols-[20rem_minmax(0,1fr)]">
              <dt className="font-display text-lg font-bold">{group.group}</dt>
              <dd className="text-lg text-muted-foreground">{group.items.join(", ")}</dd>
            </Reveal>
          ))}
        </dl>
      </div>
    </section>
  );
}
