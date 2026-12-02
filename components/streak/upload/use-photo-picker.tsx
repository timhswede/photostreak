import { useRef, useState } from "react";

export type PickedPhoto = { file: File; previewUrl: string };

function isDecodableImage(url: string) {
  return new Promise<boolean>((resolve) => {
    const image = new Image();
    image.onload = () => resolve(true);
    image.onerror = () => resolve(false);
    image.src = url;
  });
}

export function usePhotoPicker({ onPick }: { onPick: () => void }) {
  const [photo, setPhoto] = useState<PickedPhoto | null>(null);
  const [rejectedName, setRejectedName] = useState<string | null>(null);
  const latestPick = useRef(0);
  const libraryInput = useRef<HTMLInputElement>(null);
  const cameraInput = useRef<HTMLInputElement>(null);

  function replacePhoto(next: PickedPhoto | null) {
    if (photo) URL.revokeObjectURL(photo.previewUrl);
    setPhoto(next);
  }

  async function pick(file: File) {
    const pickId = ++latestPick.current;
    const previewUrl = URL.createObjectURL(file);
    const decodable = await isDecodableImage(previewUrl);
    const isLatestPick = pickId === latestPick.current;

    if (!isLatestPick || !decodable) URL.revokeObjectURL(previewUrl);
    if (!isLatestPick) return;

    if (!decodable) {
      replacePhoto(null);
      setRejectedName(file.name);
      return;
    }

    setRejectedName(null);
    replacePhoto({ file, previewUrl });
    onPick();
  }

  function handleInputChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) pick(file);
  }

  const inputs = (
    <>
      <input
        ref={libraryInput}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleInputChange}
      />
      <input
        ref={cameraInput}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={handleInputChange}
      />
    </>
  );

  return {
    photo,
    rejectedName,
    inputs,
    pick,
    clear: () => replacePhoto(null),
    openLibrary: () => libraryInput.current?.click(),
    openCamera: () => cameraInput.current?.click(),
  };
}
