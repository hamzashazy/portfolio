/** Joins class names. It does not resolve conflicting Tailwind classes, so callers must not pass any. */
export const cn = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(" ");
