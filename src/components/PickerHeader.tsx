interface Props {
  animeMode: boolean;
  onChangeMode: (animeMode: boolean) => void;
  // Fires when someone looks likely to open the anime titles.
  onAnimeIntent: () => void;
}

export default function PickerHeader({
  animeMode,
  onChangeMode,
  onAnimeIntent,
}: Props) {
  return (
    <header className="pickerHeader">
      <h1>What are you ranking?</h1>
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
    </header>
  );
}
