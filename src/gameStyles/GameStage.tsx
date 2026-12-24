import {
  type CSSProperties,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { track } from "../analytics/analytics";
import MessageContext from "../contexts/MessageContext";
import { gachaGames } from "../utils/gacha";
import {
  customStyleEnabled,
  hasGameStyle,
  loadGameStyle,
  setCustomStyle,
  type GameStyle,
} from "./gameStyle";
import { gachaGameId, useGameStyle } from "./useGameStyle";
import ThemeSwitch from "./themeSwitch/ThemeSwitch";
import "./stage.css";

const prefersStillness = () =>
  matchMedia("(prefers-reduced-motion: reduce)").matches;

// How long the switch's object moves before the page starts to change.
const operateTime = 300;

// The page's change grows out of the part of the switch that someone worked.
function sparkPosition(button: HTMLElement | null) {
  const spark = button?.querySelector("[data-spark]");
  const { x, y, width, height } =
    spark?.getBoundingClientRect() ?? new DOMRect(innerWidth / 2);
  return {
    "--x": `${x + width / 2}px`,
    "--y": `${y + height / 2}px`,
  } as CSSProperties;
}

const wait = (time: number) =>
  new Promise((resolve) => setTimeout(resolve, time));

// The switch for a gacha game's own look, and everything that look adds around
// the board.
export default function GameStage({ mediaId }: { mediaId: string }) {
  const gameId = gachaGameId(mediaId);
  const style = useGameStyle(mediaId);
  const showMessage = useContext(MessageContext);
  // Moves as soon as it is pressed, while the look is still on its way.
  const [pressed, setPressed] = useState(customStyleEnabled);
  const [cover, setCover] = useState<{
    style: GameStyle;
    open: boolean;
    from: CSSProperties;
  }>();
  const button = useRef<HTMLButtonElement>(null);
  const latest = useRef(0);

  // Dialogs and menus sit outside the board, so the whole page takes the look.
  const key = style?.key;
  useLayoutEffect(() => {
    if (!key) return;
    const root = document.documentElement;
    root.dataset.game = key;
    return () => {
      delete root.dataset.game;
    };
  }, [key]);

  // Leaving mid-change must not bring the cover back.
  useEffect(
    () => () => {
      latest.current = -1;
    },
    [],
  );

  if (gameId === undefined || !hasGameStyle(gameId)) return null;

  const change = async (on: boolean) => {
    const turn = ++latest.current;
    const current = () => latest.current === turn;
    setPressed(on);
    let next: GameStyle;
    try {
      // The object gets a moment of its own before the page follows it.
      [next] = await Promise.all([
        loadGameStyle(gameId),
        prefersStillness() ? undefined : wait(operateTime),
      ]);
    } catch {
      if (!current()) return;
      setPressed(!on);
      showMessage({
        text: "Could not load the theme. Try again.",
        severity: "error",
      });
      return;
    }
    if (!current()) return;
    track("game_theme_switched", {
      game: gachaGames.find(({ id }) => id === gameId)?.label,
      on,
    });
    if (prefersStillness()) return setCustomStyle(on);
    const from = sparkPosition(button.current);
    setCover({ style: next, open: false, from });
    await wait(next.coverTimes[0]);
    if (!current()) return;
    setCustomStyle(on);
    setCover({ style: next, open: true, from });
    await wait(next.coverTimes[1]);
    if (current()) setCover(undefined);
  };

  const Backdrop = style?.Backdrop;
  const Cover = cover?.style.Cover;
  return (
    <>
      <ThemeSwitch
        ref={button}
        gameId={gameId}
        on={pressed}
        onChange={(on) => void change(on)}
      />
      {Backdrop &&
        createPortal(
          <div className="gameBackdrop" aria-hidden="true">
            <Backdrop />
          </div>,
          document.body,
        )}
      {Cover &&
        createPortal(
          <div
            className="gameCover"
            aria-hidden="true"
            data-cover={cover.style.key}
            data-open={cover.open}
            style={cover.from}
          >
            <Cover />
          </div>,
          document.body,
        )}
    </>
  );
}
