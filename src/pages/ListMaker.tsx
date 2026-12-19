import { lazy, Suspense, useState } from "react";
import { core } from "zod/mini";
import { skipToken, useQuery } from "@tanstack/react-query";
import { Alert, CircularProgress } from "@mui/material";
import SearchBar from "../components/SearchBar";
import SearchResults from "../components/SearchResults";
import { SearchType } from "../utils/common";
import { getCharacters, searchMedia } from "../utils/media";

const Tierlist = lazy(() => import("../components/Tierlist/Tierlist"));

const mediaTypePrefix = {
  [SearchType.TVshow]: "tv-",
  [SearchType.Anime]: "anime-",
  [SearchType.Manga]: "manga",
};

function providerError(error: unknown, fallback: string) {
  return error instanceof core.$ZodError
    ? "The provider returned unexpected data. Please try again later."
    : fallback;
}

const ListMaker = () => {
  const [searchType, setSearchType] = useState(SearchType.TVshow);
  const [submitted, setSubmitted] = useState({ type: searchType, term: "" });
  const [mediaId, setMediaId] = useState<number>();
  const { type, term } = submitted;

  const search = useQuery({
    queryKey: ["search", type, term],
    queryFn: ({ signal }) => searchMedia(type, term, signal),
    enabled: term.length >= 3 && mediaId === undefined,
  });

  const cast = useQuery({
    queryKey: ["characters", type, mediaId],
    queryFn:
      mediaId === undefined
        ? skipToken
        : ({ signal }) => getCharacters(type, mediaId, signal),
  });

  const handleSearch = (value: string) => {
    const nextTerm = value.trim();
    if (nextTerm.length < 3) return;
    if (mediaId === undefined && type === searchType && term === nextTerm) {
      if (search.isStale && !search.isFetching) void search.refetch();
      return;
    }
    setMediaId(undefined);
    setSubmitted({ type: searchType, term: nextTerm });
  };

  const handleSelect = (id: number) => {
    if (id === mediaId) {
      void cast.refetch();
    } else {
      setMediaId(id);
    }
  };

  const spinner = <CircularProgress size={150} sx={{ margin: "100px auto" }} />;
  const boardId =
    mediaId === undefined ? undefined : `${mediaTypePrefix[type]}${mediaId}`;

  return (
    <div className="pageRoot">
      <SearchBar
        onSearch={handleSearch}
        searchType={searchType}
        onChangeSearchType={setSearchType}
      />
      {search.isError && !search.data && (
        <Alert severity="error">
          {providerError(search.error, "Search failed. Please try again.")}
        </Alert>
      )}
      {cast.isError && !cast.data && (
        <Alert severity="error">
          {providerError(
            cast.error,
            "Could not load characters. Select a title to try again."
          )}
        </Alert>
      )}
      {cast.data?.length === 0 && (
        <Alert severity="info">This title has no characters available.</Alert>
      )}
      {boardId && cast.data?.length ? (
        <Suspense fallback={spinner}>
          <Tierlist key={boardId} mediaId={boardId} characterData={cast.data} />
        </Suspense>
      ) : search.isLoading || cast.isLoading ? (
        spinner
      ) : (
        <SearchResults data={search.data ?? []} onSelect={handleSelect} />
      )}
    </div>
  );
};

export default ListMaker;
