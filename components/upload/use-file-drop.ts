import { useState } from "react";

export type FileDrop = ReturnType<typeof useFileDrop>;

export function useFileDrop(onFile: (file: File) => void) {
  const [isDragging, setIsDragging] = useState(false);

  return {
    isDragging,
    dropProps: {
      onDragOver(event: React.DragEvent) {
        event.preventDefault();
        setIsDragging(true);
      },
      onDragLeave(event: React.DragEvent) {
        if (!event.currentTarget.contains(event.relatedTarget as Node)) {
          setIsDragging(false);
        }
      },
      onDrop(event: React.DragEvent) {
        event.preventDefault();
        setIsDragging(false);
        const file = event.dataTransfer.files[0];
        if (file) onFile(file);
      },
    },
  };
}
