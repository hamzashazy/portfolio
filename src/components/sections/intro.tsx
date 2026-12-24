import { GreetingCard } from "@/components/sections/greeting-card";
import { Showcase } from "@/components/work/showcase";

export function Intro() {
  return (
    <section aria-label="Featured projects" className="shell pb-16 lg:pb-24">
      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-10">
        <Showcase />
        <GreetingCard />
      </div>
    </section>
  );
}
