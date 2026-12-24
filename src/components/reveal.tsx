import { cn } from "@/lib/utils";

/** Fades content in on scroll with a CSS view timeline (see `reveal` in globals.css). */
export function Reveal({ children, className, as: Comp = "div" }: { children: React.ReactNode; className?: string; as?: "div" | "li" }) {
  return <Comp className={cn("reveal", className)}>{children}</Comp>;
}

export function SectionHeading({ title, description }: { title: string; description?: string }) {
  return (
    <Reveal className="mb-8 sm:mb-12">
      <h2 className="font-display text-[clamp(2rem,4.6vw,3.6rem)] leading-[1.05] font-bold tracking-[-0.025em]">{title}</h2>
      {description ? <p className="mt-3 max-w-2xl text-lg text-pretty text-muted-foreground">{description}</p> : null}
    </Reveal>
  );
}
