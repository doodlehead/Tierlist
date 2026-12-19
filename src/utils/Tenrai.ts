import axios from "axios";

interface MALItem {
  end_date: string | null;
  images: {
    jpg: {
      image_url: string;
      small_image_url: string;
      large_image_url: string;
    };
  };
  mal_id: number;
  members: number;
  title: string;
  url: string;
  score: number;
  start_date: string;
  synopsis: string;
}

interface MalSearchResult<T> {
  data: T[];
  pagination: {
    last_visible_page: number;
    has_next_page: boolean;
    items: {
      count: number;
      total: number;
      per_page: number;
    };
  };
}

interface AnimeSearchItem extends MALItem {
  airing: boolean;
  episodes: number;
  type: string;
  rating: string;
}

interface MangaSearchItem extends MALItem {
  chapters: number;
  publishing: boolean;
  type: string;
  volumes: number;
}

interface MalCharacterResult {
  character: {
    mal_id: number;
    url: string;
    images: {
      jpg: {
        image_url: string;
        small_image_url?: string;
      };
    };
    name: string;
  };
  role: string;
}

interface AnimeCharacterResult extends MalCharacterResult {
  voice_actors: unknown[];
}

const baseUrl = "https://api.tenrai.org/v1";

export const searchAnime = (
  searchQuery: string,
  limit: number,
  signal: AbortSignal
) => {
  return axios.get<MalSearchResult<AnimeSearchItem>>(`${baseUrl}/anime`, {
    signal,
    params: {
      q: searchQuery,
      limit,
      sfw: true,
    },
  });
};

export const getAnimeCharacters = (malId: number, signal: AbortSignal) => {
  return axios.get<{ data: AnimeCharacterResult[] }>(
    `${baseUrl}/anime/${malId}/characters`,
    { signal }
  );
};

export const searchManga = (
  searchQuery: string,
  limit: number,
  signal: AbortSignal
) => {
  return axios.get<MalSearchResult<MangaSearchItem>>(`${baseUrl}/manga`, {
    signal,
    params: {
      q: searchQuery,
      limit,
      sfw: true,
    },
  });
};

export const getMangaCharacters = (malId: number, signal: AbortSignal) => {
  return axios.get<{ data: MalCharacterResult[] }>(
    `${baseUrl}/manga/${malId}/characters`,
    { signal }
  );
};
