import { useState } from "react";
import { Button, MenuItem, Select } from "@mui/material";
import Search from "@mui/icons-material/Search";
import Tv from "@mui/icons-material/Tv";
import Play from "@mui/icons-material/PlayArrowOutlined";
import Gamepad from "@mui/icons-material/SportsEsportsOutlined";
import Book from "@mui/icons-material/MenuBookOutlined";
import { SearchType } from "../utils/common";

const media = {
  [SearchType.TVshow]: { label: "TV show", icon: <Tv /> },
  [SearchType.Anime]: { label: "Anime", icon: <Play /> },
  [SearchType.Game]: { label: "Games", icon: <Gamepad /> },
  [SearchType.Manga]: { label: "Manga", icon: <Book /> },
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
  const placeholder =
    searchType === SearchType.TVshow
      ? "a TV show"
      : media[searchType].label.toLowerCase();
  return (
    <div className="lookup">
      <div className="formats">
        {types.map((type) => {
          const content = (
            <>
              {media[type].icon}
              {media[type].label}
            </>
          );
          return searchType === type ? (
            <Select
              key={type}
              variant="standard"
              disableUnderline
              value={type}
              inputProps={{ "aria-label": "Media type" }}
              renderValue={() => content}
              onChange={(event) =>
                onChangeSearchType(event.target.value as SearchType)
              }
            >
              {types.map((option) => (
                <MenuItem key={option} value={option}>
                  {media[option].label}
                </MenuItem>
              ))}
            </Select>
          ) : (
            <button
              key={type}
              type="button"
              onClick={() => onChangeSearchType(type)}
            >
              {content}
            </button>
          );
        })}
      </div>
      <form
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          if (value.trim().length < 3)
            return setInvalid("Enter at least three characters to search.");
          if (searchType === SearchType.Game && /["\\\p{Cc}]/u.test(value)) {
            return setInvalid(
              "Remove double quotes, backslashes or control characters to search games.",
            );
          }
          onSearch(value.trim());
        }}
      >
        <Search />
        <input
          aria-label="Search titles"
          placeholder={`Search for ${placeholder}`}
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
      {invalid && (
        <p id="search-error" role="alert">
          {invalid}
        </p>
      )}
    </div>
  );
}
