import { useState } from "react";
import type { CharacterDragItem } from "../../utils/common";
import styles from "./Tierlist.module.css";

interface Props {
  item: CharacterDragItem;
  // Decorative where the name is read out on its own.
  alt?: string;
}

// Wikipedia keeps logos as vector drawings. Cropping one can cut off its name.
const isLogo = (url: string) => /wikimedia\.org\/.+\.svg\//i.test(url);

// Which text size lets a name fit a tile without a picture.
function nameLength(name: string) {
  const longest = Math.max(...name.split(/[\s-]+/).map((word) => word.length));
  if (longest <= 7 && name.length <= 18) return "short";
  return longest <= 9 && name.length <= 36 ? "medium" : "long";
}

const vowel = "[aeiouyà-æè-öø-ý]";
const consonant = "(?:[cgpstw]h|[b-df-hj-np-tv-xzçñ])";
const syllableEnd = new RegExp(
  `(?<=..${vowel})(?=${consonant}${vowel}.)|(?<=.${vowel}${consonant})(?=${consonant}+${vowel}.)`,
  "gi",
);

// A capital inside a word, as in SpongeBob, is a better place to break it.
const innerCapital = /(?<=\p{Ll}{2})(?=\p{Lu}\p{Ll})/gu;

// Marks where a word too long for one line can break. Browsers can hyphenate
// words themselves, but skip those that start with a capital letter.
const breakLongWords = (name: string) =>
  name.split(/(\s+)/).map((word, index) =>
    word.length > 8 ? (
      <span key={index} className={styles.longWord}>
        {word.search(innerCapital) > 0
          ? word.replace(innerCapital, "\u200B")
          : word.replace(syllableEnd, "\u00AD")}
      </span>
    ) : (
      word
    ),
  );

// A tile's name and picture. The stylesheet turns a tile without a picture into
// a card that shows the name.
export default function TileFace({ item, alt = item.name }: Props) {
  const { name, imageUrl, article } = item;
  const [broken, setBroken] = useState<string>();
  const pictured = !!imageUrl && imageUrl !== broken;
  return (
    <>
      <span className={styles.name} data-length={nameLength(name)}>
        {pictured ? name : breakLongWords(name)}
      </span>
      {pictured && (
        <img
          alt={alt}
          src={imageUrl}
          className={styles.image}
          data-logo={isLogo(imageUrl) || undefined}
          onError={() => {
            // Portraits keep their place, but a custom item reads better as a card.
            if (article) setBroken(imageUrl);
          }}
        />
      )}
    </>
  );
}
