// React Query keys
export const streakKeys = {
  all: ["streak"] as const,
  entries: (userId: string) => ["streak", "entries", userId] as const,
  clock: ["streak", "clock"] as const,
};
