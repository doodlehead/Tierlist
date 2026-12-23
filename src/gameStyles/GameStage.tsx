import {
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { FormControlLabel, Switch } from "@mui/material";
import MessageContext from "../contexts/MessageContext";
import {
  customStyleEnabled,
  hasGameStyle,
  loadGameStyle,
  setCustomStyle,
  type GameStyle,
} from "./gameStyle";
import { gachaGameId, useGameStyle } from "./useGameStyle";
import "./stage.css";
import "./base.css";

const prefersStillness = () =>
  matchMedia("(prefers-reduced-motion: reduce)").matches;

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
  const [cover, setCover] = useState<{ style: GameStyle; open: boolean }>();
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
      next = await loadGameStyle(gameId);
    } catch {
      if (!current()) return;
      setPressed(!on);
      showMessage({
        text: "Could not load the custom style. Try again.",
        severity: "error",
      });
      return;
    }
    if (!current()) return;
    if (prefersStillness()) return setCustomStyle(on);
    setCover({ style: next, open: false });
    await wait(next.coverTimes[0]);
    if (!current()) return;
    setCustomStyle(on);
    setCover({ style: next, open: true });
    await wait(next.coverTimes[1]);
    if (current()) setCover(undefined);
  };

  const Backdrop = style?.Backdrop;
  const Cover = cover?.style.Cover;
  return (
    <>
      <FormControlLabel
        className="styleSwitch"
        label="Custom style"
        labelPlacement="start"
        control={
          <Switch
            checked={pressed}
            slotProps={{ input: { role: "switch" } }}
            onChange={(event) => void change(event.target.checked)}
          />
        }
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
          >
            <Cover />
          </div>,
          document.body,
        )}
    </>
  );
}
