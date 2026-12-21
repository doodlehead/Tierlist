import type { CSSProperties, Ref } from "react";
import ArrowForward from "@mui/icons-material/ArrowForward";
import CheckCircle from "@mui/icons-material/CheckCircle";
import { Skeleton } from "@mui/material";
import type { CharacterDragItem } from "../utils/common";

interface Props {
  label: string;
  covers?: CharacterDragItem[];
  total?: number;
  selected?: boolean;
  loading: boolean;
  error?: boolean;
  buttonRef?: Ref<HTMLButtonElement>;
  onSelect: () => void;
  onPreview?: () => void;
  previewLabel?: string;
}

export default function CollectionTile({
  label,
  covers = [],
  total,
  selected,
  loading,
  error,
  buttonRef,
  onSelect,
  onPreview,
  previewLabel,
}: Props) {
  const main = covers.slice(0, 3);
  const extras = covers.slice(3, 8);
  return (
    <div className="collectionTile">
      <div className="tileBody">
        <button
          className="chooseCollection"
          ref={buttonRef}
          aria-label={label}
          aria-pressed={selected}
          aria-busy={loading}
          aria-description={
            error
              ? "Unavailable. Retry"
              : covers.map((item) => item.name).join(", ")
          }
          onClick={onSelect}
        >
          <span className="covers" aria-hidden="true">
            {main.length ? (
              main.map((item) => (
                <img
                  key={item.id}
                  src={item.imageUrl}
                  alt=""
                  title={item.name}
                />
              ))
            ) : loading ? (
              <Skeleton variant="rounded" width="80%" height="90%" />
            ) : error ? (
              "Unavailable · Retry"
            ) : (
              "No titles available"
            )}
          </span>
        </button>
        <span className="collectionLabel">
          {selected && <CheckCircle fontSize="small" />}
          {label}
          {!onPreview && <ArrowForward fontSize="small" />}
        </span>
        {onPreview && total !== undefined && (
          <span className="titleCount">
            {total} {total === 1 ? "title" : "titles"}
          </span>
        )}
      </div>
      {onPreview && main.length > 0 && (
        <button
          className="previewFan"
          aria-label={`Show preview for ${previewLabel ?? label}`}
          aria-haspopup="dialog"
          onClick={onPreview}
        >
          {extras.map((item, index) => (
            <img
              key={item.id}
              src={item.imageUrl}
              alt=""
              style={
                {
                  // Center short lineups too. The preview card takes the last spot when open.
                  "--position": index - (extras.length - 1) / 2,
                } as CSSProperties
              }
            />
          ))}
          <span
            className="previewCard"
            style={{ "--position": extras.length / 2 } as CSSProperties}
          >
            <ArrowForward /> Show preview
          </span>
        </button>
      )}
    </div>
  );
}
