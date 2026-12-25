import { useEffect, useRef, useState, type RefObject } from "react";
import { trackError } from "../../analytics/analytics";
import { encodeImage, renderBoard, type ExportSettings } from "./export";

interface Source {
  key: string;
  canvas: HTMLCanvasElement;
}

interface PreviewImage {
  url: string;
  blob: Blob;
  width: number;
  height: number;
  // Very long lists cannot be drawn at every size.
  maxWidth: number;
}

// Draws the board, then encodes it to match the settings. The last image stays
// available while the next one is prepared, so check `ready` before using it.
export function useExportPreview(
  boardRef: RefObject<HTMLDivElement | null>,
  { format, quality, width, unranked, filteredOut, emptyTiers }: ExportSettings,
) {
  const [source, setSource] = useState<Source | null>(null);
  // Every finished image, so that going back to a choice takes no time. The
  // board can't change while the dialog is open.
  const [images, setImages] = useState<Record<string, PreviewImage>>({});
  const [shownKey, setShownKey] = useState("");
  const [progress, setProgress] = useState<number>();
  const urls = useRef<string[]>([]);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const sourceKey = `${unranked} ${filteredOut} ${emptyTiers}`;
  const imageKey = `${sourceKey} ${format} ${quality} ${width}`;
  const ready = imageKey in images;
  if (ready && shownKey !== imageKey) setShownKey(imageKey);
  const needsSource = !ready && source?.key !== sourceKey;

  useEffect(() => {
    if (!boardRef.current || !needsSource) return;
    // Changing the settings again stops the drawing that nobody needs now.
    const controller = new AbortController();
    const { signal } = controller;
    // oxlint-disable-next-line react/set-state-in-effect
    setFailed(false);
    setProgress(0);
    renderBoard(
      boardRef.current,
      { unranked, filteredOut, emptyTiers },
      { signal, onProgress: setProgress },
    ).then(
      (canvas) => !signal.aborted && setSource({ key: sourceKey, canvas }),
      (error) => {
        if (signal.aborted) return;
        trackError(error, "download");
        setFailed(true);
      },
    );
    return () => controller.abort();
  }, [
    boardRef,
    needsSource,
    unranked,
    filteredOut,
    emptyTiers,
    sourceKey,
    attempt,
  ]);

  useEffect(() => {
    if (ready || source?.key !== sourceKey) return;
    let stale = false;
    // Clear an earlier failure before trying the new settings.
    // oxlint-disable-next-line react/set-state-in-effect
    setFailed(false);
    encodeImage(source.canvas, { format, quality, width }).then(
      (result) => {
        if (stale) return;
        const image = {
          ...result,
          url: URL.createObjectURL(result.blob),
          maxWidth: source.canvas.width,
        };
        urls.current.push(image.url);
        setImages((images) => ({ ...images, [imageKey]: image }));
        setProgress(undefined);
      },
      (error) => {
        if (stale) return;
        trackError(error, "download");
        setFailed(true);
      },
    );
    return () => {
      stale = true;
    };
  }, [ready, source, sourceKey, imageKey, format, quality, width, attempt]);

  useEffect(
    () => () =>
      urls.current.splice(0).forEach((url) => URL.revokeObjectURL(url)),
    [],
  );

  return {
    image: images[imageKey] ?? images[shownKey],
    ready,
    // Only drawing has steps to count. A new file type or size skips it.
    progress: needsSource || progress === 1 ? progress : undefined,
    failed: failed && !ready,
    retry: () => setAttempt((count) => count + 1),
  };
}
