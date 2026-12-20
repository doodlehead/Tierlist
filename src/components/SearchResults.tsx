import Restaurant from "@mui/icons-material/Restaurant";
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
}

export default function SearchResults({ data, onSelect, illustrated }: Props) {
  return (
    <div className={styles.grid}>
      {data.map((item) => (
        <button
          key={item.id}
          onClick={(event) => onSelect(item, event.currentTarget)}
        >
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
          {item.label}
        </button>
      ))}
    </div>
  );
}
