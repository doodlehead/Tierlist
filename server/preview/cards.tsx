import type { ReactNode } from "react";
import { ImageResponse } from "@vercel/og";
import sharp from "sharp";
import {
  defaultTierColor,
  defaultTiers,
  tierTextColor,
} from "../../src/components/Tierlist/constants";
import type { CharacterDragItem } from "../../src/utils/common";
import bodyFont from "./fonts/dmsans-500.ttf?inline";
import boldFont from "./fonts/dmsans-800.ttf?inline";
import titleFont from "./fonts/fraunces-700.ttf?inline";
import {
  cardHeight,
  cardWidth,
  fitTiers,
  labelWidth,
  rowGap,
  rowPadding,
  tileGap,
  type Tier,
} from "./layout";
import { loadPicture } from "./pictures";

// The light palette from src/theme.ts and src/App.css.
const colors = {
  page: "#f6f6ec",
  sheet: "#fffefa",
  ink: "#103d3c",
  hint: "#49645e",
  line: "#bfccc0",
  tray: "#e1ece2",
  mint: "#19dabb",
};
const margin = 44;
const innerWidth = cardWidth - 2 * margin;
const pictureTimeout = 4000;

const fontData = (url: string) => Buffer.from(url.split(",")[1], "base64");
const fonts = [
  { name: "DM Sans", weight: 500 as const, data: fontData(bodyFont) },
  { name: "DM Sans", weight: 800 as const, data: fontData(boldFont) },
  { name: "Fraunces", weight: 700 as const, data: fontData(titleFont) },
];

async function draw(card: ReactNode) {
  const image = new ImageResponse(
    <div
      style={{
        display: "flex",
        width: "100%",
        height: "100%",
        background: colors.page,
        color: colors.ink,
        fontFamily: "DM Sans",
        fontWeight: 500,
      }}
    >
      {card}
    </div>,
    { width: cardWidth, height: cardHeight, fonts },
  );
  // WhatsApp skips large images, and a PNG full of portraits is over 1 MB.
  return sharp(Buffer.from(await image.arrayBuffer()))
    .jpeg({ quality: 84, chromaSubsampling: "4:4:4" })
    .toBuffer();
}

// The largest text that fits, going by how wide its letters usually are.
function fitText(text: string, width: number, lines: number, largest: number) {
  const letters = [...text].reduce(
    (sum, letter) => sum + (letter > "\u2e80" ? 1 : 0.54),
    0,
  );
  // Words rarely fill every line.
  const usable = lines === 1 ? width : width * lines * 0.8;
  return Math.max(34, Math.min(largest, Math.floor(usable / letters)));
}

function Title({
  text,
  width,
  lines,
  largest,
}: {
  text: string;
  width: number;
  lines: number;
  largest: number;
}) {
  return (
    <div
      style={{
        display: "block",
        width,
        fontFamily: "Fraunces",
        fontWeight: 700,
        fontSize: fitText(text, width, lines, largest),
        lineHeight: 1.12,
        letterSpacing: "-0.03em",
        lineClamp: lines,
      }}
    >
      {text}
    </div>
  );
}

function Brand() {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          width: 50,
          height: 50,
          borderRadius: 12,
          background: colors.mint,
          transform: "rotate(-5deg)",
        }}
      >
        <svg width="34" height="34" viewBox="0 0 24 24">
          <path
            d="M4 5H20M4 12H15M4 19H9"
            stroke={colors.ink}
            strokeWidth="4"
            strokeLinecap="round"
          />
        </svg>
      </div>
      <div style={{ fontSize: 32, fontWeight: 800, letterSpacing: "-0.03em" }}>
        Tierlist Maker
      </div>
    </div>
  );
}

interface Pictured {
  name: string;
  picture?: string;
}

function Tile({
  item: { name, picture },
  width,
  height,
}: {
  item: Pictured;
  width: number;
  height: number;
}) {
  const longest = Math.max(...name.split(/[\s-]+/).map((word) => word.length));
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        width,
        height,
        borderRadius: 8,
        overflow: "hidden",
        background: colors.ink,
      }}
    >
      {picture ? (
        <img src={picture} width={width} height={height} alt="" />
      ) : (
        <div
          style={{
            display: "block",
            maxWidth: width - 8,
            color: "white",
            textAlign: "center",
            fontWeight: 800,
            fontSize: Math.max(
              10,
              Math.min(width * 0.17, (width - 8) / (longest * 0.6)),
            ),
            lineHeight: 1.15,
            lineClamp: 4,
          }}
        >
          {name}
        </div>
      )}
    </div>
  );
}

const loadAll = <Item extends CharacterDragItem>(
  items: Item[],
  width: number,
  height: number,
) => {
  const signal = AbortSignal.timeout(pictureTimeout);
  return Promise.all(
    items.map(async ({ name, imageUrl }): Promise<Pictured> => ({
      name,
      picture: await loadPicture(imageUrl, width, height, signal),
    })),
  );
};

export type CardTier = Tier<CharacterDragItem>;

async function Tiers({
  tiers,
  width,
  height,
  covers = false,
}: {
  tiers: CardTier[];
  width: number;
  height: number;
  // Anime covers are taller than portraits.
  covers?: boolean;
}) {
  const ratio = covers ? 1.4 : 1;
  const { tile, rows } = fitTiers(tiers, { width, height, ratio });
  const tileHeight = Math.round(tile * ratio);
  const pictured = await Promise.all(
    rows.map(({ items }) => loadAll(items, tile, tileHeight)),
  );
  const label = labelWidth(tile);
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        gap: rowGap,
        width,
        height,
      }}
    >
      {rows.map(({ name, color, hidden, height }, index) => (
        <div
          key={index}
          style={{
            display: "flex",
            height,
            flexShrink: 0,
            borderRadius: 12,
            border: `1px solid ${colors.line}`,
            background: colors.sheet,
            overflow: "hidden",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: label,
              flexShrink: 0,
              background: color,
              color: tierTextColor(color),
            }}
          >
            <div
              style={{
                display: "block",
                maxWidth: label - 10,
                textAlign: "center",
                fontWeight: 800,
                fontSize:
                  name.length <= 3
                    ? Math.min(40, tile * 0.66)
                    : name.length <= 8
                      ? 20
                      : 16,
                lineHeight: 1.1,
                lineClamp: 3,
                wordBreak: "break-word",
              }}
            >
              {name}
            </div>
          </div>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignContent: "center",
              gap: tileGap,
              padding: rowPadding - 1,
              width: width - label - 2,
            }}
          >
            {pictured[index].map((item, position) => (
              <Tile
                key={position}
                item={item}
                width={tile}
                height={tileHeight}
              />
            ))}
            {hidden > 0 && (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: tile,
                  height: tileHeight,
                  borderRadius: 8,
                  background: colors.tray,
                  fontWeight: 800,
                  fontSize: tile * 0.34,
                }}
              >
                {`+${hidden}`}
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

// A finished ranking, as the person who shared it left it.
export async function rankingCard(
  title: string,
  tiers: CardTier[],
  covers: boolean,
) {
  const heading = 70;
  const brandWidth = 300;
  return draw(
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 20,
        padding: `28px ${margin}px`,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          height: heading,
          width: innerWidth,
        }}
      >
        <Title
          text={title}
          width={innerWidth - brandWidth}
          lines={1}
          largest={60}
        />
        <Brand />
      </div>
      {await Tiers({
        tiers,
        covers,
        width: innerWidth,
        height: cardHeight - 2 * 28 - 20 - heading,
      })}
    </div>,
  );
}

const tierSample = defaultTiers.slice(0, 5);

// A title that nobody has ranked yet: its cover, and its cast ready to rank.
export async function titleCard(
  title: string,
  coverUrl: string | undefined,
  cast: CharacterDragItem[],
) {
  const cover = { width: 387, height: 542 };
  const gap = 40;
  const [art] = coverUrl
    ? await loadAll([{ id: 0, name: title, imageUrl: coverUrl }], 387, 542)
    : [];
  const picture = art?.picture;
  const width = picture ? innerWidth - cover.width - gap : innerWidth;
  const line = picture ? 7 : 11;
  const trayPadding = 12;
  const tile = Math.floor((width - 2 * trayPadding + tileGap) / line - tileGap);
  // Portraits that fail to load give their place to the next ones.
  const portraits = (await loadAll(cast.slice(0, line * 3), tile, tile))
    .filter((item) => item.picture)
    .slice(0, line * 2);
  const label = (width - 4 * rowGap) / tierSample.length;
  return draw(
    <div style={{ display: "flex", gap, padding: margin }}>
      {picture && (
        <img
          src={picture}
          width={cover.width}
          height={cover.height}
          alt=""
          style={{ borderRadius: 18, boxShadow: "0 10px 18px #12373240" }}
        />
      )}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          width,
          height: cover.height,
        }}
      >
        <Brand />
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <Title text={title} width={width} lines={2} largest={76} />
          <div style={{ fontSize: 31, color: colors.hint }}>
            {cast.length > 1
              ? `Rank all ${cast.length} characters`
              : "Rank the characters"}
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ display: "flex", gap: rowGap }}>
            {tierSample.map((name, index) => (
              <div
                key={name}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: label,
                  height: 62,
                  borderRadius: 12,
                  background: defaultTierColor(index),
                  color: tierTextColor(defaultTierColor(index)),
                  fontSize: 36,
                  fontWeight: 800,
                }}
              >
                {name}
              </div>
            ))}
          </div>
          {portraits.length > 0 && (
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                justifyContent: "center",
                gap: tileGap,
                padding: trayPadding,
                borderRadius: 15,
                background: colors.tray,
              }}
            >
              {portraits.map((item, index) => (
                <Tile key={index} item={item} width={tile} height={tile} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>,
  );
}

// The picture for every other page. `pnpm preview:image` saves it to public/.
export async function homeCard(tiers: CardTier[]) {
  const boardWidth = 600;
  const gap = 40;
  const width = innerWidth - boardWidth - gap;
  const height = cardHeight - 2 * margin;
  return draw(
    <div style={{ display: "flex", gap, padding: margin }}>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          width,
          height,
        }}
      >
        <Brand />
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div
            style={{
              display: "block",
              fontFamily: "Fraunces",
              fontWeight: 700,
              fontSize: 80,
              lineHeight: 1.04,
              letterSpacing: "-0.04em",
            }}
          >
            Rank any cast into tiers
          </div>
          <div style={{ fontSize: 31, lineHeight: 1.3, color: colors.hint }}>
            Pick a show, anime, manga or game. The characters are already there.
          </div>
        </div>
        <div style={{ fontSize: 26, fontWeight: 800 }}>
          Free, with no account
        </div>
      </div>
      {await Tiers({ tiers, width: boardWidth, height })}
    </div>,
  );
}
