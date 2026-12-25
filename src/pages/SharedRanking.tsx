import { useEffect } from "react";
import { Alert, Button, LinearProgress } from "@mui/material";
import { describeBoard, track } from "../analytics/analytics";
import QueryError from "../components/QueryError";
import { tierTextColor } from "../components/Tierlist/constants";
import board from "../components/Tierlist/Tierlist.module.css";
import TileFace from "../components/Tierlist/TileFace";
import type { Ranking } from "../saves/storage";
import type { ShareLink } from "../share/shareLink";
import { useSharedRanking } from "../share/useSharedRanking";
import styles from "./SharedRanking.module.css";

interface Props {
  link: ShareLink;
  onStart: (ranking: Ranking) => void;
}

// Someone else's ranking. This never touches the viewer's own save or draft, so
// it doesn't use the board, which always keeps one.
export default function SharedRanking({ link, onStart }: Props) {
  const { ranking, tiers, unranked, missing, failed } = useSharedRanking(link);
  const title = ranking?.title;
  const mediaId = ranking?.mediaId;

  useEffect(() => {
    if (mediaId && title)
      track("shared_ranking_viewed", describeBoard(mediaId, title));
  }, [mediaId, title]);

  useEffect(() => {
    document.title = [title && `${title} ranking`, "Tierlist Maker"]
      .filter(Boolean)
      .join(" · ");
  }, [title]);

  const home = (
    <Button href="/" variant="outlined">
      {link.custom ? "Rank something else" : "Choose another title"}
    </Button>
  );

  if (!ranking)
    return (
      <main className={`pageRoot ${styles.page}`}>
        {!link.shared && !link.custom ? (
          <Alert severity="error">
            This link is incomplete or damaged. Ask for it to be sent again.
          </Alert>
        ) : failed ? (
          <QueryError
            query={failed}
            message="Could not load this ranking. Please try again."
          />
        ) : (
          <LinearProgress aria-label="Loading ranking" />
        )}
        {((!link.shared && !link.custom) || failed) && <p>{home}</p>}
      </main>
    );

  const noun = link.custom ? "items" : ranking.anime ? "titles" : "characters";
  const notes = [
    unranked && `${unranked} not ranked`,
    missing && `${missing} no longer available`,
  ].filter(Boolean);

  return (
    <main className={`pageRoot ${styles.page}`}>
      <div
        className={board.board}
        data-anime={ranking.anime}
        data-custom={!!link.custom}
      >
        <div className={styles.heading}>
          <div>
            <h1>{title}</h1>
            <p className={styles.note}>
              {["A shared ranking", ...notes].join(" · ")}
            </p>
          </div>
          <div className={styles.actions}>
            <Button variant="contained" onClick={() => onStart(ranking)}>
              Make your own
            </Button>
            {home}
          </div>
        </div>
        <div className={board.rows}>
          {tiers.map(({ name, color, items }, index) => (
            <section
              key={index}
              className={styles.tier}
              aria-label={`Tier ${name}`}
            >
              <h2
                data-short={name.length <= 3}
                style={{ background: color, color: tierTextColor(color) }}
              >
                {name}
              </h2>
              {items.length > 0 && (
                <ul className={board.list} aria-label={`${noun} in ${name}`}>
                  {items.map((item) => (
                    <li key={item.id} className={board.tile} title={item.name}>
                      <TileFace item={item} alt="" />
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>
      </div>
    </main>
  );
}
