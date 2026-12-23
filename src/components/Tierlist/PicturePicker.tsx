import {
  useId,
  useLayoutEffect,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Button,
  Drawer,
  IconButton,
  Popover,
  useMediaQuery,
} from "@mui/material";
import Close from "@mui/icons-material/Close";
import CloudOff from "@mui/icons-material/CloudOffOutlined";
import ImageSearch from "@mui/icons-material/ImageSearchOutlined";
import Search from "@mui/icons-material/Search";
import type { CharacterDragItem } from "../../utils/common";
import {
  isLogo,
  searchPictures,
  type PictureChoice,
} from "../../utils/wikipedia";
import styles from "./PicturePicker.module.css";

interface Props {
  // As it was when the picker opened.
  item: CharacterDragItem;
  tile: HTMLElement;
  // The picture picked so far. The board shows it already.
  choice?: PictureChoice;
  listTitle: string;
  onChoose: (choice: PictureChoice) => void;
  onClose: () => void;
}

// The middle of the space above the sheet, as a share of the window's height.
const aboveSheet = 0.21;

// Marks the tile, and on phones scrolls it above the sheet that would cover it.
function useTileInView(tile: HTMLElement, sheet: boolean) {
  useLayoutEffect(() => {
    tile.setAttribute("data-picturing", "");
    return () => tile.removeAttribute("data-picturing");
  }, [tile]);

  useLayoutEffect(() => {
    if (!sheet) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const behavior = still ? "auto" : "smooth";
    const start = scrollY;
    // Room to lift tiles at the foot of the page.
    document.body.style.paddingBottom = "60dvh";
    const { top, height } = tile.getBoundingClientRect();
    scrollTo({
      top: start + top + height / 2 - innerHeight * aboveSheet,
      behavior,
    });
    return () => {
      document.body.style.paddingBottom = "";
      scrollTo({ top: start, behavior });
    };
  }, [tile, sheet]);
}

function moveFocus(event: KeyboardEvent<HTMLElement>) {
  const buttons = [...event.currentTarget.querySelectorAll("button")];
  const index = buttons.findIndex((button) => button === event.target);
  if (index < 0) return;
  const { offsetTop } = buttons[0];
  const columns = buttons.filter(
    (button) => button.offsetTop === offsetTop,
  ).length;
  const next = {
    ArrowRight: index + 1,
    ArrowLeft: index - 1,
    ArrowDown: index + columns,
    ArrowUp: index - columns,
    Home: 0,
    End: buttons.length - 1,
  }[event.key];
  if (next === undefined) return;
  event.preventDefault();
  buttons[next]?.focus();
}

// Beside the tile where there is room, so the board stays in view. Phones use a
// sheet below it, or the far side of the screen when held sideways.
function Surface({
  tile,
  labelledBy,
  onClose,
  children,
}: {
  tile: HTMLElement;
  labelledBy: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const short = useMediaQuery("(max-height: 500px)");
  const narrow = useMediaQuery("(max-width: 980px)");
  useTileInView(tile, narrow && !short);
  const { left, right } = tile.getBoundingClientRect();
  const before = left > innerWidth - right;
  const paper = {
    role: "dialog",
    "aria-modal": true,
    "aria-labelledby": labelledBy,
  };
  if (short || narrow)
    return (
      <Drawer
        open
        anchor={!short ? "bottom" : before ? "left" : "right"}
        className={`${styles.picker} ${short ? styles.side : styles.sheet}`}
        slotProps={{ paper }}
        onClose={onClose}
      >
        {children}
      </Drawer>
    );
  return (
    <Popover
      open
      className={`${styles.picker} ${styles.beside}`}
      anchorEl={tile}
      anchorOrigin={{
        vertical: "center",
        horizontal: before ? -14 : right - left + 14,
      }}
      transformOrigin={{
        vertical: "center",
        horizontal: before ? "right" : "left",
      }}
      slotProps={{ paper }}
      onClose={onClose}
    >
      {children}
    </Popover>
  );
}

// Lets someone try pictures from Wikipedia on an item. Each choice changes the
// board straight away.
export default function PicturePicker({
  item,
  tile,
  choice,
  listTitle,
  onChoose,
  onClose,
}: Props) {
  const titleId = useId();
  const [text, setText] = useState(item.name);
  const [asked, setAsked] = useState(item.name);
  // Someone's own words say what they mean without help from the list.
  const context = asked === item.name ? listTitle : undefined;
  const search = useQuery({
    queryKey: ["picture-search", asked, context],
    queryFn: ({ signal }) => searchPictures(asked, context, signal),
    // Asking again straight away would only annoy a busy Wikipedia.
    retry: false,
  });
  const loading = search.isFetching && !search.data;
  const found = search.data ?? [];

  const original: PictureChoice | undefined = item.imageUrl
    ? {
        about: "",
        article: item.article ?? item.name,
        imageUrl: item.imageUrl,
        ...found.find(({ imageUrl }) => imageUrl === item.imageUrl),
      }
    : undefined;
  const current = choice ?? original;
  // The picture in use is always there to go back to.
  const choices =
    current && !found.some(({ imageUrl }) => imageUrl === current.imageUrl)
      ? [...found, current]
      : found;

  const failed = search.isError && !loading;
  const empty = !loading && !failed && !found.length;
  const status = loading
    ? "Finding pictures"
    : failed || empty
      ? ""
      : `${choices.length} pictures`;

  return (
    <Surface tile={tile} labelledBy={titleId} onClose={onClose}>
      <header className={styles.header}>
        <h2 id={titleId}>
          <span className="srOnly">Picture for </span>
          {item.name}
        </h2>
        <IconButton aria-label="Close" title="Close" onClick={onClose}>
          <Close />
        </IconButton>
      </header>
      <form
        role="search"
        className={styles.find}
        onSubmit={(event) => {
          event.preventDefault();
          const words = text.trim();
          if (!words) return;
          if (words === asked && search.isError) void search.refetch();
          setAsked(words);
          // Puts a phone's keyboard away, so it doesn't cover the pictures.
          if (matchMedia("(pointer: coarse)").matches)
            event.currentTarget.querySelector("input")?.blur();
        }}
      >
        <Search />
        <input
          type="search"
          aria-label="Search Wikipedia"
          placeholder="Search Wikipedia"
          autoComplete="off"
          enterKeyHint="search"
          maxLength={120}
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
        <Button type="submit" variant="contained">
          Search
        </Button>
      </form>
      <p role="status" className="srOnly">
        {status}
      </p>
      {failed ? (
        <div role="alert" className={styles.message}>
          <CloudOff />
          <h3>Wikipedia isn’t answering</h3>
          <p>
            This can happen after a few quick searches. Wait a moment, then try
            again.
          </p>
          <Button variant="outlined" onClick={() => void search.refetch()}>
            Retry
          </Button>
        </div>
      ) : empty ? (
        <div role="alert" className={styles.message}>
          <ImageSearch />
          <h3>No pictures for “{asked}”</h3>
          <p>Try fewer words, or the full name of what it comes from.</p>
        </div>
      ) : (
        <div
          key={asked}
          role="group"
          aria-label="Pictures"
          aria-busy={loading}
          className={styles.choices}
          onKeyDown={moveFocus}
        >
          {loading
            ? Array.from({ length: 12 }, (_, index) => (
                <div key={index} aria-hidden="true" className={styles.waiting}>
                  <div className={styles.picture} />
                  <div className={styles.line} />
                </div>
              ))
            : choices.map((option) => {
                const { article, about, imageUrl } = option;
                return (
                  <button
                    key={imageUrl}
                    type="button"
                    title={about || undefined}
                    aria-pressed={imageUrl === current?.imageUrl}
                    onClick={() => onChoose(option)}
                  >
                    <span className={styles.picture}>
                      <img
                        alt=""
                        src={imageUrl}
                        data-logo={isLogo(imageUrl) || undefined}
                      />
                    </span>
                    <span className={styles.article}>{article}</span>
                  </button>
                );
              })}
        </div>
      )}
      <footer className={styles.footer}>
        <p aria-live="polite">
          <strong>{current?.article ?? "No picture yet"}</strong>
          <span>
            {current
              ? current.about || "In use now"
              : "Pick one to try it on the board."}
          </span>
        </p>
        <Button variant="contained" onClick={onClose}>
          Done
        </Button>
      </footer>
    </Surface>
  );
}
