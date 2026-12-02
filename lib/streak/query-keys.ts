// React Query keys
export const streakKeys = {
  all: ["streak"] as const,
  entries: (userId: string) => ["streak", "entries", userId] as const,
  clock: ["streak", "clock"] as const,
  prompts: ["prompts"] as const,
  promptFor: (day: string | null) => ["prompts", "for", day] as const,
};
