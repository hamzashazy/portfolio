"use client";

import { useTheme } from "next-themes";
import { Moon, Sun } from "lucide-react";

/** Only used on the emerald top bar. CSS picks the icon, so nothing waits for hydration. */
export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  return (
    <button
      type="button"
      aria-label="Switch between light and dark mode"
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
      className="inline-flex size-9 cursor-pointer items-center justify-center rounded-full border border-bar-foreground/40 transition-colors hover:bg-bar-foreground/10 focus-visible:ring-2 focus-visible:ring-gold focus-visible:outline-none pointer-coarse:size-11"
    >
      <Moon className="hidden size-4 dark:block" aria-hidden="true" />
      <Sun className="size-4 dark:hidden" aria-hidden="true" />
    </button>
  );
}
