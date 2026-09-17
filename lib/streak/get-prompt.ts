import type { Database } from "@/lib/database.types";

type Prompts = Database["public"]["Tables"]["prompts"]["Row"];

function hashString(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return hash >>> 0;
}

function mulberry32(seed: number) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Grab the prompt for the day.
export function getPrompt(
  localDate: string,
  prompts: Prompts[],
): Prompts | null {
  if (prompts.length === 0) return null;

  const seed = hashString(localDate);
  const rand = mulberry32(seed)();
  const index = Math.floor(rand * prompts.length);
  return prompts[index];
}
