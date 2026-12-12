import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

// Joins and dedupes Tailwind class names; later classes win conflicts.
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
