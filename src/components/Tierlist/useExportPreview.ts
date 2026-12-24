import { useEffect, useState, type RefObject } from "react";
import { encodeImage, renderBoard, type ExportSettings } from "./export";

interface Source {
  key: string;
  canvas: HTMLCanvasElement;
}

interface PreviewImage {
  key: string;
  url: string;
  blob: Blob;
  width: number;
  height: number;
}

// Draws the board, then encodes it to match the settings. The last image stays
// available while the next one is prepared, so check `ready` before using it.
export function useExportPreview(
  boardRef: RefObject<HTMLDivElement | null>,
  { format, quality, width, unranked, filteredOut, emptyTiers }: ExportSettings,
) {
  const [source, setSource] = useState<Source | null>(null);
  const [image, setImage] = useState<PreviewImage | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const sourceKey = `${unranked} ${filteredOut} ${emptyTiers}`;
  const imageKey = `${sourceKey} ${format} ${quality} ${width}`;

  useEffect(() => {
    if (!boardRef.current) return;
    let stale = false;
    setFailed(false);
    renderBoard(boardRef.current, { unranked, filteredOut, emptyTiers }).then(
      (canvas) => !stale && setSource({ key: sourceKey, canvas }),
      () => !stale && setFailed(true),
    );
    return () => {
      stale = true;
    };
  }, [boardRef, unranked, filteredOut, emptyTiers, sourceKey, attempt]);

  useEffect(() => {
    if (source?.key !== sourceKey) return;
    let stale = false;
    // Clear an earlier failure before trying the new settings.
    // oxlint-disable-next-line react/set-state-in-effect
    setFailed(false);
    encodeImage(source.canvas, { format, quality, width }).then(
      (result) =>
        !stale &&
        setImage({
          ...result,
          key: imageKey,
          url: URL.createObjectURL(result.blob),
        }),
      () => !stale && setFailed(true),
    );
    return () => {
      stale = true;
    };
  }, [source, sourceKey, imageKey, format, quality, width]);

  useEffect(
    () => () => {
      if (image) URL.revokeObjectURL(image.url);
    },
    [image],
  );

  return {
    image,
    ready: image?.key === imageKey,
    failed,
    // Very long lists cannot be drawn at every size.
    maxWidth: source?.canvas.width,
    retry: () => setAttempt((count) => count + 1),
  };
}
