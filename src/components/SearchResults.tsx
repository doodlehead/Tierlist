import { LinearProgress } from "@mui/material";
import Restaurant from "@mui/icons-material/Restaurant";
import PickedTransition from "./PickedTransition";
import { type ResultItem } from "../utils/common";
import styles from "./SearchResults.module.css";

const artwork = new Map([
  [
    2993,
    <span className={styles.stranger}>
      <b>
        STRANGER
        <br />
        THINGS
      </b>
    </span>,
  ],
  [44933, <span className={styles.severance}>Severance</span>],
  [
    169,
    <span className={styles.breaking}>
      <b>Br</b>eaking
      <br />
      &emsp;<b>Ba</b>d
    </span>,
  ],
  [
    82,
    <span className={styles.thrones}>
      <svg viewBox="0 0 100 140" aria-hidden="true">
        <circle cx="50" cy="92" r="35" fill="#f6b84e" />
        {/* Blades fan out behind the throne's seat, arms and step. */}
        <path d="M47.5 118.8L25.9 99.4 21.8 90.6 31 93.8 52.5 113.2ZM46.8 118L27.2 86.6 25.6 77 33.6 82.6 53.2 114ZM46.4 117L35.1 77.6 36.2 67.9 42.3 75.6 53.6 115ZM46.2 116L46.2 70 50 61 53.8 70 53.8 116ZM46.4 115L57.7 75.6 63.8 67.9 64.9 77.6 53.6 117ZM46.8 114L66.4 82.6 74.4 77 72.8 86.6 53.2 118ZM47.5 113.2L69 93.8 78.2 90.6 74.1 99.4 52.5 118.8Z" />
        <path d="M34 98H66V116H73V106H82V132H92V140H8V132H18V106H27V116H34Z" />
      </svg>
      GAME OF
      <br />
      THRONES
    </span>,
  ],
  [
    54198,
    <span className={styles.bear}>
      THE BEAR
      <Restaurant />
    </span>,
  ],
  [
    51394,
    <span className={styles.lotus}>
      The
      <br />
      White
      <br />
      Lotus
    </span>,
  ],
]);

interface Props {
  data: ResultItem[];
  onSelect: (item: ResultItem, origin: HTMLButtonElement) => void;
  illustrated?: boolean;
  // The chosen title while its cast loads.
  openingId?: number;
}

export default function SearchResults({
  data,
  onSelect,
  illustrated,
  openingId,
}: Props) {
  return (
    <div className={styles.grid}>
      {data.map((item) => (
        <button
          key={item.id}
          aria-busy={item.id === openingId}
          aria-description={item.id === openingId ? "Loading" : undefined}
          onClick={(event) => onSelect(item, event.currentTarget)}
        >
          <PickedTransition name={String(item.id)}>
            <span className={styles.cover} aria-hidden="true">
              {(illustrated && artwork.get(item.id)) || (
                <img
                  key={item.imageUrl}
                  src={item.imageUrl}
                  alt=""
                  onError={(event) => {
                    event.currentTarget.hidden = true;
                  }}
                />
              )}
            </span>
          </PickedTransition>
          {item.id === openingId && (
            <LinearProgress className={styles.opening} aria-hidden="true" />
          )}
          {item.label}
          {item.detail && <small> {item.detail}</small>}
        </button>
      ))}
    </div>
  );
}
