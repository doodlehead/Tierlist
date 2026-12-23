import { useState } from "react";
import { Button } from "@mui/material";
import Search from "@mui/icons-material/Search";
import Tv from "@mui/icons-material/Tv";
import Play from "@mui/icons-material/PlayArrowOutlined";
import Gamepad from "@mui/icons-material/SportsEsportsOutlined";
import Gacha from "@mui/icons-material/AutoAwesomeOutlined";
import Book from "@mui/icons-material/MenuBookOutlined";
import { categories, SearchType } from "../utils/common";
import { searchProblem } from "../utils/searchTerm";

const media = {
  [SearchType.TVshow]: { label: "TV shows", icon: <Tv /> },
  [SearchType.Anime]: { label: "Anime", icon: <Play /> },
  [SearchType.Game]: { label: "Games", icon: <Gamepad /> },
  [SearchType.Manga]: { label: "Manga", icon: <Book /> },
  [SearchType.Gacha]: {
    // Phones only have room for the first word.
    label: (
      <span>
        Gacha<span className="wideOnly"> games</span>
      </span>
    ),
    icon: <Gacha />,
  },
};

interface Props {
  onSearch: (value: string) => void;
  onChangeSearchType: (type: SearchType) => void;
  searchType: SearchType;
}

export default function SearchBar({
  onSearch,
  onChangeSearchType,
  searchType,
}: Props) {
  const [value, setValue] = useState("");
  const [invalid, setInvalid] = useState("");
  const types = Object.values(SearchType);
  return (
    <div className="lookup">
      <div className="formats" role="group" aria-label="Media type">
        {types.map((type) => (
          <button
            key={type}
            type="button"
            aria-pressed={type === searchType}
            aria-label={type === SearchType.Gacha ? "Gacha games" : undefined}
            onClick={() => {
              setInvalid("");
              onChangeSearchType(type);
            }}
          >
            {media[type].icon}
            {media[type].label}
          </button>
        ))}
      </div>
      {/* Every gacha game is already on show below. */}
      {searchType !== SearchType.Gacha && (
        <form
          role="search"
          onSubmit={(event) => {
            event.preventDefault();
            const problem = searchProblem(searchType, value);
            if (problem) return setInvalid(problem);
            onSearch(value.trim());
          }}
        >
          <Search />
          <input
            aria-label="Search titles"
            placeholder={`Search for ${categories[searchType]}`}
            value={value}
            maxLength={searchType === SearchType.Game ? 120 : undefined}
            aria-invalid={!!invalid}
            aria-describedby={invalid ? "search-error" : undefined}
            onChange={(event) => {
              setValue(event.target.value);
              setInvalid("");
            }}
          />
          <Button type="submit" variant="contained">
            Search
          </Button>
        </form>
      )}
      {invalid && (
        <p id="search-error" role="alert">
          {invalid}
        </p>
      )}
    </div>
  );
}
