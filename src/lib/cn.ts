/**
 * Lightweight className utility for composing conditional Tailwind classes
 * without adding extra dependencies.
 */
export function cn(...inputs: Array<string | false | null | undefined>): string {
  return inputs.filter(Boolean).join(' ');
}
