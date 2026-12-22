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
    305,
    <span className={styles.mirror}>
      BLACK<strong>MIRROR</strong>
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
