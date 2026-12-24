import {
  useState,
  type CSSProperties,
  type ReactNode,
  type RefObject,
} from "react";
import {
  Alert,
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  LinearProgress,
  useMediaQuery,
} from "@mui/material";
import SaveAlt from "@mui/icons-material/SaveAlt";
import type { Board } from "./boardReducer";
import { defaultExport, saveImage, type ExportSettings } from "./export";
import { useExportPreview } from "./useExportPreview";
import styles from "./ExportDialog.module.css";

interface Props {
  title: string;
  mediaId: string;
  board: Board;
  boardRef: RefObject<HTMLDivElement | null>;
  // How many unranked characters the filters hide.
  filteredOut: number;
  onClose: () => void;
}

interface Option<T> {
  value: T;
  label: string;
  detail?: string;
}

const formats: (Option<ExportSettings["format"]> & { hint: string })[] = [
  {
    value: "jpeg",
    label: "JPEG",
    hint: "Small file that opens anywhere. Best for sharing.",
  },
  {
    value: "png",
    label: "PNG",
    hint: "Exact picture with no quality loss. Files can be very large.",
  },
  {
    value: "webp",
    label: "WebP",
    hint: "Smallest file. Some apps can’t open it.",
  },
];
const qualities: Option<number>[] = [
  { value: 0.7, label: "Smaller file" },
  { value: defaultExport.quality, label: "Balanced" },
  { value: 0.95, label: "Best" },
];
const sizes: Option<number>[] = [
  { value: 1100, label: "Small", detail: "1100 px" },
  { value: defaultExport.width, label: "Medium", detail: "1650 px" },
  { value: 2200, label: "Large", detail: "2200 px" },
];

// Safari can show WebP but cannot create it.
const canWriteWebp = () =>
  document
    .createElement("canvas")
    .toDataURL("image/webp")
    .startsWith("data:image/webp");

const fileSize = (bytes: number) =>
  bytes < 1_000_000
    ? `${Math.max(1, Math.round(bytes / 1000))} KB`
    : `${(bytes / 1_000_000).toFixed(1)} MB`;

// Choices carry over between openings and titles until the page reloads.
let lastSettings = defaultExport;

function Choice<T extends string | number>({
  legend,
  options,
  value,
  onChange,
  children,
}: {
  legend: string;
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
  children?: ReactNode;
}) {
  return (
    <fieldset className={styles.choice}>
      <legend>{legend}</legend>
      <div className={styles.segments}>
        {options.map((option) => (
          <label key={option.value}>
            <input
              type="radio"
              name={legend}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
            />
            <span>{option.label}</span>
            {option.detail && <small>{option.detail}</small>}
          </label>
        ))}
      </div>
      {children}
    </fieldset>
  );
}

const ExportDialog = ({
  title,
  mediaId,
  board,
  boardRef,
  filteredOut,
  onClose,
}: Props) => {
  const fullScreen = useMediaQuery("(max-width: 650px), (max-height: 500px)");
  const [settings, setSettings] = useState(lastSettings);
  const [webp] = useState(canWriteWebp);

  const { format, quality, width, unranked } = settings;
  const total = board.unranked.length;
  const emptyCount = board.tiers.filter((tier) => !tier.items.length).length;
  const canHideTiers = emptyCount > 0 && emptyCount < board.tiers.length;
  const emptyTiers = settings.emptyTiers || !canHideTiers;
  const { image, ready, progress, failed, retry } = useExportPreview(boardRef, {
    ...settings,
    emptyTiers,
  });
  const maxWidth = image?.maxWidth;

  const update = (change: Partial<ExportSettings>) => {
    lastSettings = { ...settings, ...change };
    setSettings(lastSettings);
  };

  const download = () => {
    if (!image || !ready) return;
    saveImage(image.blob, title, mediaId, format);
    onClose();
  };

  const changed = (Object.keys(defaultExport) as (keyof ExportSettings)[]).some(
    (key) => settings[key] !== defaultExport[key],
  );

  return (
    <Dialog
      open
      onClose={onClose}
      fullScreen={fullScreen}
      fullWidth
      maxWidth="md"
      aria-labelledby="export-title"
      slotProps={{ paper: { className: styles.paper } }}
    >
      <DialogTitle id="export-title" className={styles.title}>
        Download options
        {changed && (
          <Button onClick={() => update(defaultExport)}>Reset</Button>
        )}
      </DialogTitle>
      <DialogContent className={styles.content}>
        <div
          className={styles.preview}
          role="region"
          aria-label="Image preview"
          aria-busy={!ready && !failed}
          tabIndex={0}
        >
          {!ready && !failed && (
            <div className={styles.drawing}>
              <p>
                {image ? "Updating preview" : "Preparing preview"}
                {progress !== undefined && (
                  <span>{Math.round(progress * 100)}%</span>
                )}
              </p>
              {progress !== undefined && (
                <LinearProgress
                  variant="determinate"
                  value={progress * 100}
                  aria-label="Preview progress"
                />
              )}
            </div>
          )}
          {image && (
            <img
              src={image.url}
              alt={`Preview of the ${title} tier list`}
              data-stale={!ready}
              style={{ "--ratio": image.width / image.height } as CSSProperties}
            />
          )}
        </div>
        <div className={styles.settings}>
          <Choice
            legend="File type"
            options={
              webp ? formats : formats.filter(({ value }) => value !== "webp")
            }
            value={format}
            onChange={(format) => update({ format })}
          >
            <p>{formats.find(({ value }) => value === format)?.hint}</p>
          </Choice>
          {format === "png" ? (
            <div className={styles.choice}>
              <strong>Quality</strong>
              <p className={styles.fixedQuality}>
                PNG always keeps full quality.
              </p>
            </div>
          ) : (
            <Choice
              legend="Quality"
              options={qualities}
              value={quality}
              onChange={(quality) => update({ quality })}
            />
          )}
          <Choice
            legend="Image size"
            options={sizes}
            value={width}
            onChange={(width) => update({ width })}
          >
            {maxWidth !== undefined && maxWidth < width && (
              <p>
                This list is very long, so the image will be {maxWidth} px wide.
              </p>
            )}
          </Choice>
          {(total > 0 || canHideTiers) && (
            <fieldset className={`${styles.choice} ${styles.include}`}>
              <legend>Include</legend>
              {total > 0 && (
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={unranked}
                      onChange={(event) =>
                        update({ unranked: event.target.checked })
                      }
                    />
                  }
                  label={`Unranked (${total - filteredOut})`}
                />
              )}
              {filteredOut > 0 && (
                <FormControlLabel
                  className={styles.within}
                  // Hidden characters are part of the unranked ones.
                  disabled={!unranked}
                  control={
                    <Checkbox
                      checked={unranked && settings.filteredOut}
                      onChange={(event) =>
                        update({ filteredOut: event.target.checked })
                      }
                    />
                  }
                  label={`Filtered out (${filteredOut})`}
                />
              )}
              {canHideTiers && (
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={emptyTiers}
                      onChange={(event) =>
                        update({ emptyTiers: event.target.checked })
                      }
                    />
                  }
                  label={`Empty tiers (${emptyCount})`}
                />
              )}
            </fieldset>
          )}
        </div>
      </DialogContent>
      {failed && (
        <Alert
          severity="error"
          className={styles.error}
          action={
            <Button color="inherit" onClick={retry}>
              Try again
            </Button>
          }
        >
          Could not create the image. Try again or choose another file type.
        </Alert>
      )}
      <DialogActions className={styles.actions}>
        <p aria-live="polite">
          {image && ready ? (
            <>
              <strong>{fileSize(image.blob.size)}</strong> {image.width} ×{" "}
              {image.height} px
            </>
          ) : (
            !failed && "Calculating size…"
          )}
        </p>
        <Button onClick={onClose}>Cancel</Button>
        <Button
          variant="contained"
          startIcon={<SaveAlt />}
          disabled={!ready}
          onClick={download}
        >
          Download
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default ExportDialog;
