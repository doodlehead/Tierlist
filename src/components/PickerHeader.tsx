import type { Ref } from "react";
import BookmarkBorder from "@mui/icons-material/BookmarkBorder";

interface Props {
  animeMode: boolean;
  savedCount: number;
  savedButtonRef: Ref<HTMLButtonElement>;
  onChangeMode: (animeMode: boolean) => void;
  // Fires when someone looks likely to open the anime titles.
  onAnimeIntent: () => void;
  onOpenSaved: () => void;
}

export default function PickerHeader({
  animeMode,
  savedCount,
  savedButtonRef,
  onChangeMode,
  onAnimeIntent,
  onOpenSaved,
}: Props) {
  return (
    <header className="pickerHeader">
      <h1>What are you ranking?</h1>
      <div className="pickerModes">
        <div className="switcher" role="group" aria-label="Ranking mode">
          <button aria-pressed={!animeMode} onClick={() => onChangeMode(false)}>
            Characters
          </button>
          <button
            aria-pressed={animeMode}
            onPointerEnter={onAnimeIntent}
            onFocus={onAnimeIntent}
            onClick={() => onChangeMode(true)}
          >
            Anime titles
          </button>
        </div>
        <button
          ref={savedButtonRef}
          className="savedButton"
          aria-label={`Saved lists (${savedCount})`}
          aria-haspopup="dialog"
          onClick={onOpenSaved}
        >
          <BookmarkBorder />
          Saved
          {savedCount > 0 && <span>{savedCount}</span>}
        </button>
      </div>
    </header>
  );
}
