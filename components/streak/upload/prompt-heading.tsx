import type { Tables } from "@/lib/database.types";

export function PromptHeading({
  isLoading,
  isError,
  prompt,
}: {
  isLoading: boolean;
  isError: boolean;
  prompt: Tables<"prompts"> | null | undefined;
}) {
  if (isLoading) {
    return (
      <div aria-hidden className="flex flex-col gap-2">
        <div className="h-4 w-24 animate-pulse rounded bg-muted" />
        <div className="h-7 w-2/3 animate-pulse rounded bg-muted" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1.5">
      <p className="text-[0.6875rem] leading-4 font-medium tracking-widest text-muted-foreground uppercase">
        Today&apos;s prompt
      </p>
      {prompt ? (
        <>
          <h2 className="text-2xl font-bold tracking-tight">
            {prompt.prompt_text}
          </h2>
          {prompt.prompt_description ? (
            <p className="text-sm text-muted-foreground">
              {prompt.prompt_description}
            </p>
          ) : null}
        </>
      ) : isError ? (
        <h2 className="text-lg font-semibold">
          Couldn&apos;t load today&apos;s prompt. You can still post.
        </h2>
      ) : (
        <h2 className="text-lg font-semibold">
          No prompt today. Post anything you like.
        </h2>
      )}
    </div>
  );
}
