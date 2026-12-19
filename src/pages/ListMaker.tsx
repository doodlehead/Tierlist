import { lazy, Suspense, useState, useContext, FC } from "react";
import SearchBar from "../components/SearchBar";
import SearchResults from "../components/SearchResults";
import {
  searchAnime,
  searchManga,
  getAnimeCharacters,
  getMangaCharacters,
} from "../utils/Tenrai";
import {
  searchShow,
  getShowCharacters,
  MISSING_IMAGE_PLACEHOLDER,
} from "../utils/tvMaze";
import { makeStyles, createStyles } from "@mui/styles";
import { CircularProgress } from "@mui/material";
import { CharacterDragItem, ResultItem, SearchType } from "../utils/common";
import AppContext from "../contexts/AppContext";
import mangaFilter from "../utils/mangaFilter";

const Tierlist = lazy(() => import("../components/Tierlist/Tierlist"));

const CHAR_PLACEHOLDER_IMG = "https://artworks.thetvdb.com/person/actor.jpg";

const useStyles = makeStyles(() =>
  createStyles({
    loadingCircle: {
      margin: "100px auto",
    },
  })
);

const mediaTypePrefix = {
  [SearchType.TVshow]: "tv-",
  [SearchType.Anime]: "anime-",
  [SearchType.Manga]: "manga",
};

const filterSet = new Set(mangaFilter);

const ListMaker: FC = () => {
  const [searchResult, setSearchResult] = useState<ResultItem[]>([]);
  const [isLoading, setLoading] = useState<boolean>(false);
  const [mediaId, setMediaId] = useState<number>();
  const [characterData, setCharacterData] = useState<CharacterDragItem[]>([]);
  const [searchType, setSearchType] = useState<SearchType>(SearchType.TVshow);
  const { setMessage } = useContext(AppContext);

  const classes = useStyles();

  const handleSearch = (searchValue: string): void => {
    setCharacterData([]);

    if (searchValue.length >= 3) {
      setLoading(true);

      if (searchType === SearchType.TVshow) {
        searchShow(searchValue).then((res) => {
          setSearchResult(
            res.data.map((elem) => ({
              id: elem.show.id,
              label: elem.show.name,
              imageUrl: elem.show.image?.medium || MISSING_IMAGE_PLACEHOLDER,
            }))
          );

          setLoading(false);
        });
      } else if (searchType === SearchType.Anime) {
        searchAnime(searchValue, 10).then(
          (res) => {
            setSearchResult(
              res.data.data.map((anime) => ({
                id: anime.mal_id,
                label: anime.title,
                imageUrl: anime.images.jpg.image_url,
              }))
            );
            setLoading(false);
          },
          (err) => {
            setMessage?.({
              text: `Could not search, either MAL or Tenrai's API is down: ${err}`,
              severity: "error",
            });
            console.error(err);
            setLoading(false);
          }
        );
      } else if (searchType === SearchType.Manga) {
        searchManga(searchValue, 10).then(
          (res) => {
            const filtered = res.data.data.filter(
              (manga) => !filterSet.has(manga.mal_id)
            );
            setSearchResult(
              filtered.map((elem) => ({
                id: elem.mal_id,
                label: elem.title,
                imageUrl: elem.images.jpg.image_url,
              }))
            );
            setLoading(false);
          },
          (err) => {
            setMessage?.({
              text: `Could not search, either MAL or Tenrai's API is down: ${err}`,
              severity: "error",
            });
            console.error(err);
            setLoading(false);
          }
        );
      }
    }
  };

  const handleOnSelect = (id: number): void => {
    setLoading(true);
    if (searchType === SearchType.TVshow) {
      getShowCharacters(id).then((res) => {
        const seenIds = new Set<number>();
        const filteredChars = res.data.filter((char) => {
          if (seenIds.has(char.character.id)) return false;
          seenIds.add(char.character.id);
          return true;
        });
        setMediaId(id);
        setCharacterData(
          filteredChars.map((elem) => ({
            id: elem.character.id,
            name: elem.character.name,
            actor: elem.person.name,
            imageUrl:
              elem.character.image?.medium ||
              elem.person.image?.medium ||
              CHAR_PLACEHOLDER_IMG,
          }))
        );
      });
      setLoading(false);
    } else if (searchType === SearchType.Anime) {
      getAnimeCharacters(id)
        .then((res) => {
          if (!res || res.data.data.length === 0) {
            setMessage?.({
              text: "Uh oh, looks like that Anime entry has no characters.",
              severity: "error",
            });
          } else {
            setMediaId(id);
            setCharacterData(
              res.data.data.map((elem) => ({
                id: elem.character.mal_id,
                imageUrl: elem.character.images.jpg.image_url,
                name: elem.character.name,
              }))
            );
          }
          setLoading(false);
        })
        .catch((err) => {
          setMessage?.(err.response.data.message);
          setLoading(false);
        });
    } else if (searchType === SearchType.Manga) {
      getMangaCharacters(id)
        .then((res) => {
          if (!res || res.data.data.length === 0) {
            setMessage?.({
              text: "Uh oh, looks like that Manga entry has no characters.",
              severity: "error",
            });
          } else {
            setMediaId(id);
            setCharacterData(
              res.data.data.map((elem) => ({
                id: elem.character.mal_id,
                imageUrl: elem.character.images.jpg.image_url,
                name: elem.character.name,
              }))
            );
          }
          setLoading(false);
        })
        .catch((err) => {
          setMessage?.({
            text: err.response.data.message,
            severity: "error",
          });
          console.error(err);
          setLoading(false);
        });
    }
  };

  const spinner = <CircularProgress size={150} className={classes.loadingCircle} />;

  return (
    <div className="pageRoot">
      <SearchBar
        onSearch={handleSearch}
        searchType={searchType}
        onChangeSearchType={setSearchType}
      />
      {characterData.length === 0 && (
        <SearchResults
          data={searchResult}
          loading={isLoading}
          onSelect={handleOnSelect}
        />
      )}
      {isLoading && spinner}
      {characterData.length > 0 && mediaId && (
        <Suspense fallback={spinner}>
          <Tierlist
            mediaId={`${mediaTypePrefix[searchType]}${mediaId}`}
            characterData={characterData}
          />
        </Suspense>
      )}
    </div>
  );
};

export default ListMaker;
