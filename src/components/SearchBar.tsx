import { FC, useState, useEffect, FormEvent } from "react";
import { makeStyles, createStyles } from "@mui/styles";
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
import { Search } from "@mui/icons-material";
import { SearchType } from "../utils/common";
import { getRandomSearches } from "../utils/SuggestedSearches";

const useStyles = makeStyles(() =>
  createStyles({
    divider: {
      height: 28,
      margin: 4,
    },
    suggestionItem: {
      maxWidth: "100%",
      backgroundColor: "var(--secondary-blue)",
      border: "2px solid var(--border-blue)",
      fontSize: "14px",
      padding: "4px 12px",
      borderRadius: "8px",
      cursor: "pointer",
      overflowWrap: "anywhere",
      "&:hover": {
        opacity: "0.6",
      },
    },
  }),
);

interface Props {
  onSearch: (search: string) => void;
  onChangeSearchType: (searchType: SearchType) => void;
  searchType: SearchType;
}

const SearchBar: FC<Props> = ({
  onSearch,
  onChangeSearchType,
  searchType,
}) => {
  const classes = useStyles();
  const [searchValue, setSearchValue] = useState("");
  const [suggestions, setSuggestions] = useState<string[]>([]);

  useEffect(() => {
    setSuggestions(getRandomSearches(searchType, 3));
  }, [searchType]);

  const handleChangeSearchType = (
    event: SelectChangeEvent<SearchType>,
  ): void => {
    onChangeSearchType(event.target.value as SearchType);
  };

  const handleSubmit = (event: FormEvent): void => {
    onSearch(searchValue);
    event.preventDefault();
  };

  const renderSuggestions = (): JSX.Element => (
    <Box
      display="flex"
      paddingY="12px"
      sx={{
        alignItems: "center",
        justifyContent: "center",
        flexWrap: "wrap",
        gap: "8px",
        color: "var(--hint)",
      }}
    >
      <Typography sx={{ flexBasis: { xs: "100%", sm: "auto" } }}>
        Suggested searches:
      </Typography>
      {suggestions.map((item) => (
        <div
          key={item}
          className={classes.suggestionItem}
          onClick={() => {
            onSearch(item);
            setSearchValue(item);
          }}
        >
          <Typography fontSize="14px">{item}</Typography>
        </div>
      ))}
    </Box>
  );

  return (
    <Box sx={{ width: "100%", maxWidth: "600px", mx: "auto" }}>
      <Box
        display="flex"
        sx={{
          backgroundColor: "var(--secondary-blue)",
          borderRadius: "8px",
          border: "2px solid var(--border-blue)",
        }}
      >
        <Select value={searchType} onChange={handleChangeSearchType}>
          <MenuItem value={SearchType.TVshow}>TV show</MenuItem>
          <MenuItem value={SearchType.Anime}>Anime</MenuItem>
          <MenuItem value={SearchType.Manga}>Manga</MenuItem>
        </Select>
        <Divider className={classes.divider} orientation="vertical" />
        <Box component="form" onSubmit={handleSubmit} display="contents">
          <InputBase
            sx={{ flex: 1, minWidth: 0, padding: "0 12px" }}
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
