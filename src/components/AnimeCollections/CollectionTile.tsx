import { useEffect, useState, type CSSProperties, type Ref } from "react";
import ArrowForward from "@mui/icons-material/ArrowForward";
import CheckCircle from "@mui/icons-material/CheckCircle";
import type { CharacterDragItem } from "../../utils/common";
import PickedTransition from "../PickedTransition";
import { FRONT_COVERS, loadFrontCovers } from "../../utils/animeQueries";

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
  covers: latest,
  total,
  selected,
  loading,
  error,
  buttonRef,
  onSelect,
  onPreview,
  previewLabel,
}: Props) {
  // Swap covers in as a set once they can paint. Until then the previous set
  // stays in place, dimmed.
  const [shown, setShown] = useState<CharacterDragItem[]>();
  useEffect(() => {
    if (!latest) return;
    let current = true;
    void loadFrontCovers(latest).then(() => {
      if (current) setShown(latest);
    });
    return () => {
      current = false;
    };
  }, [latest]);
  const pending = loading || (!!latest && latest !== shown);
  const covers = (pending ? shown : latest) ?? [];
  const main = covers.slice(0, FRONT_COVERS);
  const extras = covers.slice(FRONT_COVERS, 8);
  return (
    <PickedTransition name={label}>
      <div className="collectionTile" data-pending={pending}>
        <div className="tileBody">
          <button
            className="chooseCollection"
            ref={buttonRef}
            aria-label={label}
            aria-pressed={selected}
            aria-busy={pending}
            aria-description={
              error
                ? "Unavailable. Retry"
                : loading
                  ? "Loading"
                  : latest?.map((item) => item.name).join(", ")
            }
            onClick={onSelect}
          >
            <span className="covers" aria-hidden="true">
              {main.length
                ? main.map((item) => (
                    <img
                      key={item.id}
                      src={item.imageUrl}
                      alt=""
                      title={item.name}
                    />
                  ))
                : pending
                  ? Array.from({ length: FRONT_COVERS }, (_, index) => (
                      <span key={index} className="coverPlaceholder" />
                    ))
                  : error
                    ? "Unavailable · Retry"
                    : "No titles available"}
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
    </PickedTransition>
  );
}
