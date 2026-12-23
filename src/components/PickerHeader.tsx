export type PickerMode = "characters" | "anime" | "anything";

interface Props {
  mode: PickerMode;
  onChangeMode: (mode: PickerMode) => void;
  // Fires when someone looks likely to open the anime titles.
  onAnimeIntent: () => void;
}

export default function PickerHeader({
  mode,
  onChangeMode,
  onAnimeIntent,
}: Props) {
  return (
    <header className="pickerHeader">
      <h1>What are you ranking?</h1>
      <div className="switcher" role="group" aria-label="Ranking mode">
        <button
          aria-pressed={mode === "characters"}
          onClick={() => onChangeMode("characters")}
        >
          Characters
        </button>
        <button
          aria-pressed={mode === "anime"}
          onPointerEnter={onAnimeIntent}
          onFocus={onAnimeIntent}
          onClick={() => onChangeMode("anime")}
        >
          Anime titles
        </button>
        <button
          aria-pressed={mode === "anything"}
          onClick={() => onChangeMode("anything")}
        >
          Anything
        </button>
      </div>
    </header>
  );
}
