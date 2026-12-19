import { FC, useState, useEffect, FormEvent } from "react";
import {
  IconButton,
  InputBase,
  Divider,
  Select,
  MenuItem,
  Typography,
  SelectChangeEvent,
  Box,
} from "@mui/material";
import Search from "@mui/icons-material/Search";
import { SearchType } from "../utils/common";
import { getRandomSearches } from "../utils/SuggestedSearches";

const searchSurface = {
  bgcolor: "var(--secondary-blue)",
  border: "2px solid var(--border-blue)",
  borderRadius: 1,
};

interface Props {
  onSearch: (search: string) => void;
  onChangeSearchType: (searchType: SearchType) => void;
  searchType: SearchType;
}

const SearchBar: FC<Props> = ({ onSearch, onChangeSearchType, searchType }) => {
  const [searchValue, setSearchValue] = useState("");
  const [suggestions, setSuggestions] = useState<string[]>([]);

  useEffect(() => {
    setSuggestions(getRandomSearches(searchType, 3));
  }, [searchType]);

  const handleChangeSearchType = (
    event: SelectChangeEvent<SearchType>
  ): void => {
    onChangeSearchType(event.target.value as SearchType);
  };

  const handleSubmit = (event: FormEvent): void => {
    onSearch(searchValue);
    event.preventDefault();
  };

  const renderSuggestions = () => (
    <Box
      sx={{
        display: "flex",
        py: 1.5,
        alignItems: "center",
        justifyContent: "center",
        flexWrap: "wrap",
        gap: 1,
        color: "var(--hint)",
      }}
    >
      <Typography sx={{ flexBasis: { xs: "100%", sm: "auto" } }}>
        Suggested searches:
      </Typography>
      {suggestions.map((item) => (
        <Box
          key={item}
          sx={{
            ...searchSurface,
            maxWidth: "100%",
            px: 1.5,
            py: 0.5,
            cursor: "pointer",
            overflowWrap: "anywhere",
            "&:hover": { opacity: 0.6 },
          }}
          onClick={() => {
            onSearch(item);
            setSearchValue(item);
          }}
        >
          <Typography sx={{ fontSize: 14 }}>{item}</Typography>
        </Box>
      ))}
    </Box>
  );

  return (
    <Box sx={{ width: "100%", maxWidth: "600px", mx: "auto" }}>
      <Box sx={{ ...searchSurface, display: "flex" }}>
        <Select value={searchType} onChange={handleChangeSearchType}>
          <MenuItem value={SearchType.TVshow}>TV show</MenuItem>
          <MenuItem value={SearchType.Anime}>Anime</MenuItem>
          <MenuItem value={SearchType.Manga}>Manga</MenuItem>
        </Select>
        <Divider sx={{ height: 28, m: 0.5 }} orientation="vertical" />
        <Box
          component="form"
          onSubmit={handleSubmit}
          sx={{ display: "contents" }}
        >
          <InputBase
            sx={{ flex: 1, minWidth: 0, px: 1.5 }}
            placeholder="Search"
            name="search"
            autoComplete="off"
            value={searchValue}
            onChange={(event) => setSearchValue(event.target.value)}
          />
          <IconButton
            type="submit"
            sx={{ flex: "0 0 56px" }}
            aria-label="search"
          >
            <Search />
          </IconButton>
        </Box>
      </Box>
      {renderSuggestions()}
    </Box>
  );
};

export default SearchBar;
