import { Reveal, SectionHeading } from "@/components/reveal";

const steps = [
  { n: "1", title: "Brief", text: "The problem, the users, and what done looks like." },
  { n: "2", title: "Build", text: "Working software early, on a preview link you can open." },
  { n: "3", title: "Ship", text: "Deployed with auth, payments and admin wired in." },
  { n: "4", title: "Support", text: "Fixes, releases and the next feature after launch." },
];

export function Process() {
  return (
    <section id="process" className="scroll-mt-16">
      <div className="shell py-12 sm:py-16 lg:py-24">
        <SectionHeading title="From idea to shipped product" description="Each stage ends with something you can try before the next one starts." />
        <ol className="grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-4">
          {steps.map((s) => (
            <Reveal as="li" key={s.n} className="step-card">
              <span className="font-display text-4xl font-bold text-gold">{s.n}</span>
              <h3 className="mt-3 text-xl font-bold">{s.title}</h3>
              <p className="mt-1.5 text-muted-foreground">{s.text}</p>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}
