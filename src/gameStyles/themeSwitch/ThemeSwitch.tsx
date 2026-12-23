import { useEffect, useState, type ComponentType, type Ref } from "react";
import * as drawings from "./drawings";
import "./themeSwitch.css";

interface SwitchObject {
  key: string;
  name: string;
  // What to do with it, and what has happened once it is on.
  off: string;
  on: string;
  Drawing: ComponentType;
}

// By the IDs in utils/gacha.ts.
const switchObjects: Partial<Record<number, SwitchObject>> = {
  1: {
    key: "genshin",
    name: "Genshin",
    off: "Make a wish",
    on: "Wish granted",
    Drawing: drawings.Wish,
  },
  2: {
    key: "starrail",
    name: "Star Rail",
    off: "Punch your ticket",
    on: "All aboard",
    Drawing: drawings.Ticket,
  },
  3: {
    key: "zzz",
    name: "ZZZ",
    off: "Turn on the TV",
    on: "On air",
    Drawing: drawings.Television,
  },
  4: {
    key: "wuwa",
    name: "WuWa",
    off: "Play a note",
    on: "Resonating",
    Drawing: drawings.Note,
  },
  5: {
    key: "fgo",
    name: "FGO",
    off: "Begin the summon",
    on: "Summoned",
    Drawing: drawings.Summon,
  },
  6: {
    key: "arknights",
    name: "Arknights",
    off: "Unzip the bag",
    on: "Bag open",
    Drawing: drawings.Bag,
  },
  7: {
    key: "bluearchive",
    name: "Blue Archive",
    off: "Light the halo",
    on: "Halo lit",
    Drawing: drawings.Halo,
  },
  8: {
    key: "nikke",
    name: "Nikke",
    off: "Unlock the gate",
    on: "Gate open",
    Drawing: drawings.Gate,
  },
};

interface Props {
  gameId: number;
  on: boolean;
  onChange: (on: boolean) => void;
  ref: Ref<HTMLButtonElement>;
}

// Turns a game's look on. Each game has its own object to operate.
export default function ThemeSwitch({ gameId, on, onChange, ref }: Props) {
  // Shortly after a board opens, the object stirs once to show it can be used.
  const [stirring, setStirring] = useState(false);
  useEffect(() => {
    const start = setTimeout(() => setStirring(true), 1100);
    const stop = setTimeout(() => setStirring(false), 1900);
    return () => {
      clearTimeout(start);
      clearTimeout(stop);
    };
  }, []);

  const object = switchObjects[gameId];
  if (!object) return null;
  const { key, name, Drawing } = object;
  return (
    <button
      type="button"
      role="switch"
      className="themeSwitch"
      aria-checked={on}
      aria-label={`${name} theme`}
      data-switch={key}
      data-stir={stirring}
      ref={ref}
      onClick={() => onChange(!on)}
    >
      <svg viewBox="0 0 224 58" aria-hidden="true">
        <Drawing />
      </svg>
      <span className="themeWords" aria-hidden="true">
        <b>{name} theme</b>
        <span>{on ? object.on : object.off}</span>
      </span>
    </button>
  );
}
