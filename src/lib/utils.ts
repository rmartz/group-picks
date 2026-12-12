import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

// Merges Tailwind class names, letting later classes win conflicts.
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
