"use client";

import { useState } from "react";
import { Loader2, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { Tables } from "@/lib/database.types";
import {
  useDeleteEntry,
  useUpdateCaption,
} from "@/lib/streak/hooks/use-entry-actions";

type Entry = Tables<"streak_entries">;

const stopTouch = (event: React.TouchEvent) => event.stopPropagation();

export function EntryMenu({
  onEdit,
  onDelete,
}: {
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="icon-lg"
            aria-label="Photo options"
            onTouchStart={stopTouch}
            className="swiper-no-swiping -mr-2 rounded-full text-foreground hover:bg-black/5"
          />
        }
      >
        <MoreHorizontal />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-auto">
        <DropdownMenuItem onClick={onEdit}>
          <Pencil />
          Edit caption
        </DropdownMenuItem>
        <DropdownMenuItem variant="destructive" onClick={onDelete}>
          <Trash2 />
          Delete photo
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function EntryCaption({
  entry,
  userName,
  editing,
  onEdit,
  onDone,
}: {
  entry: Entry;
  userName?: string;
  editing: boolean;
  onEdit?: () => void;
  onDone: () => void;
}) {
  if (editing) return <CaptionEditor entry={entry} onDone={onDone} />;

  if (entry.caption) {
    return (
      <p className="text-sm leading-relaxed break-words whitespace-pre-line text-foreground">
        {userName ? (
          <span className="mr-1.5 font-semibold">{userName}</span>
        ) : null}
        {entry.caption}
      </p>
    );
  }

  return onEdit ? (
    <button
      type="button"
      onClick={onEdit}
      onTouchStart={stopTouch}
      className="swiper-no-swiping rounded-sm text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      Add a caption…
    </button>
  ) : null;
}

function CaptionEditor({
  entry,
  onDone,
}: {
  entry: Entry;
  onDone: () => void;
}) {
  const [draft, setDraft] = useState(entry.caption ?? "");
  const update = useUpdateCaption();

  return (
    <form
      onTouchStart={stopTouch}
      className="swiper-no-swiping flex flex-col gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        update.mutate(
          { entryId: entry.id, caption: draft },
          { onSuccess: onDone },
        );
      }}
    >
      <textarea
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        aria-label="Caption"
        placeholder="Add a caption"
        maxLength={500}
        autoFocus
        onFocus={(event) =>
          event.currentTarget.scrollIntoView({ block: "nearest" })
        }
        disabled={update.isPending}
        className="field-sizing-content max-h-40 min-h-20 w-full resize-none rounded-xl border border-border bg-transparent px-3 py-2 text-sm leading-relaxed outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-60"
      />
      {update.isError ? (
        <p role="alert" className="text-xs text-destructive">
          {update.error.message}
        </p>
      ) : null}
      <div className="flex justify-end gap-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onDone}
          disabled={update.isPending}
        >
          Cancel
        </Button>
        <Button type="submit" size="sm" disabled={update.isPending}>
          {update.isPending ? <Loader2 className="animate-spin" /> : null}
          Save
        </Button>
      </div>
    </form>
  );
}

export function DeleteEntryDialog({
  entry,
  onCancel,
  onDeleted,
}: {
  entry: Entry | null;
  onCancel: () => void;
  onDeleted: () => void;
}) {
  const remove = useDeleteEntry();

  return (
    <AlertDialog
      open={entry !== null}
      onOpenChange={(open) => {
        if (open || remove.isPending) return;
        remove.reset();
        onCancel();
      }}
    >
      <AlertDialogContent size="sm" onTouchStart={stopTouch}>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete this photo?</AlertDialogTitle>
          <AlertDialogDescription>
            <span className="block font-medium text-red-700">
              Deleting this photo will impact your streak.
            </span>
            This can&apos;t be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        {remove.isError ? (
          <p role="alert" className="text-center text-xs text-destructive">
            {remove.error.message}
          </p>
        ) : null}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={remove.isPending}>
            Cancel
          </AlertDialogCancel>
          <Button
            type="button"
            variant="destructive"
            disabled={remove.isPending}
            onClick={() => {
              if (entry) remove.mutate(entry.id, { onSuccess: onDeleted });
            }}
          >
            {remove.isPending ? <Loader2 className="animate-spin" /> : null}
            Delete
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
