import { useMemo } from 'react';
import { DateTime } from 'luxon';
import { usePrompts } from '@/lib/hooks/use-prompts';
import { getPrompt } from '@/lib/prompt';

export function useTodaysPrompt(timezone: string) {
  const { data: prompts, isLoading, error } = usePrompts();

  const localDate = DateTime.now().setZone(timezone).toISODate()!;

  const todaysPrompt = useMemo(() => {
    if (!prompts || prompts.length === 0) return null;
    return getPrompt(localDate, prompts);
  }, [prompts, localDate]);

  return { prompt: todaysPrompt, isLoading, error };
}