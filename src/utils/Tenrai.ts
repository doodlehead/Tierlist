import axios from "axios";
import { DragItem } from "./common";

/**
 * Helper methods that call Tenrai's REST API (https://api.tenrai.org/documentation).
 * Drop-in replacement for the deprecated Jikan v4 client (`src/utils/Jikan.ts`).
 */

export enum CharacterRole {
  Main = "Main",
  Supporting = "Supporting",
}

export const RATING_ORDER = {
  "G": 0,
  "PG": 1,
  "PG-13": 2,
  "R": 3,
  "R+": 4,
  "Rx": 5,
} as const;

export type Rating = keyof typeof RATING_ORDER;

// Anime and Manga search result shared values
export interface MALItem {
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

export interface MalSearchResult<T> {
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

export interface MALCharacterData {
  image_url: string;
  mal_id: number;
  name: string;
  role: CharacterRole;
}

export interface AnimeSearchItem extends MALItem {
  airing: boolean;
  episodes: number;
  type: string;
  rating: string;
}

export interface MangaSearchItem extends MALItem {
  chapters: number;
  publishing: boolean;
  type: string;
  volumes: number;
}

export interface AnimeCharacterData extends MALCharacterData {
  voice_actors: VoiceActorData[];
}

export interface MangaCharacterData extends MALCharacterData {
  url: string;
}

export interface VoiceActorData {
  image_url: string;
  language: string;
  mal_id: number;
  name: string;
  url: string;
}

// From fetching from /resource/id/characters
export interface MalCharacterResult {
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

export interface AnimeCharacterResult extends MalCharacterResult {
  voice_actors: unknown[];
}

export interface DragAnimeCharItem extends AnimeCharacterData, DragItem {}

const baseUrl = "https://api.tenrai.org/v1";

export const searchAnime = (searchQuery: string, limit?: number) => {
  return axios.get<MalSearchResult<AnimeSearchItem>>(`${baseUrl}/anime`, {
    params: {
      q: searchQuery,
      limit,
      sfw: true,
    },
  });
};

export const getAnimeCharacters = (malId: number) => {
  return axios.get<{ data: AnimeCharacterResult[] }>(
    `${baseUrl}/anime/${malId}/characters`
  );
};

export const searchManga = (searchQuery: string, limit?: number) => {
  return axios.get<MalSearchResult<MangaSearchItem>>(`${baseUrl}/manga`, {
    params: {
      q: searchQuery,
      limit,
      sfw: true,
    },
  });
};

export const getMangaCharacters = (malId: number) => {
  return axios.get<{ data: MalCharacterResult[] }>(
    `${baseUrl}/manga/${malId}/characters`
  );
};
