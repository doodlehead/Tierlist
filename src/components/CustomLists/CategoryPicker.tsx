import { useEffect, useRef, useState } from "react";
import { isAxiosError } from "axios";
import { useQueryClient } from "@tanstack/react-query";
import { Alert, Button, LinearProgress } from "@mui/material";
import EditNote from "@mui/icons-material/EditNote";
import type { Ranking } from "../../saves/storage";
import {
  categoryProblem,
  customBoard,
  customListQuery,
  maxCategoryLength,
} from "../../utils/customLists";
import PickedTransition from "../PickedTransition";
import { ideas } from "./ideas";
import styles from "./CategoryPicker.module.css";

interface Props {
  // Also names the idea that was chosen.
  onStart: (
    ranking: Ranking,
    button: HTMLButtonElement | null,
    idea?: string,
  ) => void;
  // Someone is about to open a board.
  onIntent: () => void;
}

interface Failure {
  category: string;
  message: string;
  // Asking for the same thing again could work.
  retry: boolean;
}

function explain(error: unknown): Omit<Failure, "category"> {
  if (isAxiosError(error) && error.response?.status === 429)
    return {
      message: "Too many lists at once. Try again in a few minutes.",
      retry: true,
    };
  return { message: "Could not make a list. Please try again.", retry: true };
}

export default function CategoryPicker({ onStart, onIntent }: Props) {
  const queryClient = useQueryClient();
  const [value, setValue] = useState("");
  const [invalid, setInvalid] = useState("");
  const [failure, setFailure] = useState<Failure>();
  // The category being made into a list.
  const [making, setMaking] = useState<{ category: string; idea?: string }>();
  const submit = useRef<HTMLButtonElement>(null);
  // Each press gets its own, so an old answer can’t be mistaken for a new one.
  const latest = useRef<{ category: string }>(undefined);

  const cancel = () => {
    if (!latest.current) return;
    const { queryKey } = customListQuery(latest.current.category);
    latest.current = undefined;
    setMaking(undefined);
    void queryClient.cancelQueries({ queryKey });
  };
  // Also runs when a saved list opens over this page, so a late list can't
  // replace it.
  const cancelLatest = useRef(cancel);
  useEffect(() => {
    const { current } = cancelLatest;
    return () => current();
  }, []);

  const make = async (
    category: string,
    button: HTMLButtonElement | null,
    idea?: string,
  ) => {
    if (making?.category === category) return;
    cancel();
    setInvalid("");
    setFailure(undefined);
    const request = { category };
    latest.current = request;
    setMaking({ category, idea });
    onIntent();
    let result: Failure | undefined;
    try {
      const { items } = await queryClient.fetchQuery(customListQuery(category));
      if (latest.current !== request) return;
      if (items.length) onStart(customBoard(category, items), button, idea);
      else
        result = {
          category,
          message: `Couldn’t make a list from “${category}”. Try something more specific.`,
          retry: false,
        };
    } catch (error) {
      if (latest.current !== request) return;
      result = { category, ...explain(error) };
    }
    latest.current = undefined;
    setMaking(undefined);
    setFailure(result);
  };

  return (
    <div>
      <p className="intro">
        Type any category to get a list, then drag your favorites into tiers.
      </p>
      <div className="lookup">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            const problem = categoryProblem(value);
            if (problem) return setInvalid(problem);
            void make(value.trim(), submit.current);
          }}
        >
          <EditNote />
          <input
            aria-label="Category to rank"
            placeholder="Try pizza toppings"
            autoComplete="off"
            enterKeyHint="go"
            maxLength={maxCategoryLength}
            value={value}
            aria-invalid={!!invalid}
            aria-describedby={invalid ? "category-error" : "category-note"}
            onChange={(event) => {
              setValue(event.target.value);
              setInvalid("");
              setFailure(undefined);
              // Changing your mind stops the list being made.
              cancel();
            }}
          />
          <Button type="submit" variant="contained" ref={submit}>
            Make list
          </Button>
        </form>
        {invalid && (
          <p id="category-error" role="alert">
            {invalid}
          </p>
        )}
        <p id="category-note" className={styles.note}>
          Lists are made by AI, so they can miss things. You can edit
          everything.
        </p>
        {making && (
          <div className={styles.making} role="status">
            <LinearProgress aria-hidden="true" />
            Making your list of {making.category.toLowerCase()}…
          </div>
        )}
        {failure && (
          <Alert
            severity={failure.retry ? "error" : "info"}
            className={styles.failure}
          >
            {failure.message}
            <div>
              {failure.retry && (
                <Button
                  onClick={() => void make(failure.category, submit.current)}
                >
                  Retry
                </Button>
              )}
              <Button
                onClick={() =>
                  onStart(customBoard(failure.category, []), submit.current)
                }
              >
                Start with an empty list
              </Button>
            </div>
          </Alert>
        )}
      </div>
      <div className="galleryTitle">
        <h2>Ideas to rank</h2>
      </div>
      <div className={styles.ideas}>
        {ideas.map(({ category, covers }) => (
          <PickedTransition key={category} name={category}>
            <button
              aria-busy={making?.idea === category}
              onClick={(event) =>
                void make(category, event.currentTarget, category)
              }
            >
              <span className={styles.fan} aria-hidden="true">
                {covers.map(({ name, imageUrl }) =>
                  imageUrl ? (
                    <img
                      key={name}
                      src={imageUrl}
                      alt=""
                      onError={(event) => (event.currentTarget.hidden = true)}
                    />
                  ) : (
                    <span key={name}>{name}</span>
                  ),
                )}
              </span>
              {category}
            </button>
          </PickedTransition>
        ))}
      </div>
    </div>
  );
}
