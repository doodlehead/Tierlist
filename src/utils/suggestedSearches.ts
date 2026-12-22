import { igdbImage } from "./igdb";
import { SearchType, type ResultItem } from "./common";

// Provider IDs let a cover open the cast directly without a search per suggestion.
// The first six TV titles use the illustrated covers in SearchResults.
export const suggestions: Record<SearchType, ResultItem[]> = {
  [SearchType.Game]: [
    { id: 19560, label: "God of War", imageUrl: igdbImage("cobkt6") },
    {
      id: 1942,
      label: "The Witcher 3: Wild Hunt",
      imageUrl: igdbImage("coaarl"),
    },
    { id: 1009, label: "The Last of Us", imageUrl: igdbImage("co1r7f") },
    { id: 74, label: "Mass Effect 2", imageUrl: igdbImage("co20ac") },
    { id: 1871, label: "The Walking Dead", imageUrl: igdbImage("co2j1g") },
    { id: 2993, label: "The Wolf Among Us", imageUrl: igdbImage("co1rcy") },
    { id: 538, label: "BioShock Infinite", imageUrl: igdbImage("co2n12") },
    {
      id: 25076,
      label: "Red Dead Redemption 2",
      imageUrl: igdbImage("co1q1f"),
    },
    {
      id: 14362,
      label: "Detroit: Become Human",
      imageUrl: igdbImage("cocot9"),
    },
    { id: 9630, label: "Fallout 4", imageUrl: igdbImage("co1yc6") },
  ],
  [SearchType.TVshow]: [
    {
      id: 2993,
      label: "Stranger Things",
      imageUrl:
        "https://static.tvmaze.com/uploads/images/medium_portrait/595/1489169.jpg",
    },
    {
      id: 44933,
      label: "Severance",
      imageUrl:
        "https://static.tvmaze.com/uploads/images/medium_portrait/548/1371406.jpg",
    },
    {
      id: 169,
      label: "Breaking Bad",
      imageUrl:
        "https://static.tvmaze.com/uploads/images/medium_portrait/501/1253519.jpg",
    },
    {
      id: 305,
      label: "Black Mirror",
      imageUrl:
        "https://static.tvmaze.com/uploads/images/medium_portrait/564/1411764.jpg",
    },
    {
      id: 54198,
      label: "The Bear",
      imageUrl:
        "https://static.tvmaze.com/uploads/images/medium_portrait/629/1574642.jpg",
    },
    {
      id: 51394,
      label: "The White Lotus",
      imageUrl:
        "https://static.tvmaze.com/uploads/images/medium_portrait/557/1393876.jpg",
    },
    {
      id: 82,
      label: "Game of Thrones",
      imageUrl:
        "https://static.tvmaze.com/uploads/images/medium_portrait/498/1245274.jpg",
    },
    {
      id: 216,
      label: "Rick and Morty",
      imageUrl:
        "https://static.tvmaze.com/uploads/images/medium_portrait/626/1566363.jpg",
    },
    {
      id: 290,
      label: "Adventure Time",
      imageUrl:
        "https://static.tvmaze.com/uploads/images/medium_portrait/1/4898.jpg",
    },
    {
      id: 38753,
      label: "Avatar: The Last Airbender",
      imageUrl:
        "https://static.tvmaze.com/uploads/images/medium_portrait/633/1582667.jpg",
    },
    {
      id: 318,
      label: "Community",
      imageUrl:
        "https://static.tvmaze.com/uploads/images/medium_portrait/2/5134.jpg",
    },
    {
      id: 526,
      label: "The Office",
      imageUrl:
        "https://static.tvmaze.com/uploads/images/medium_portrait/481/1204342.jpg",
    },
    {
      id: 73,
      label: "The Walking Dead",
      imageUrl:
        "https://static.tvmaze.com/uploads/images/medium_portrait/424/1061900.jpg",
    },
    {
      id: 32,
      label: "Fargo",
      imageUrl:
        "https://static.tvmaze.com/uploads/images/medium_portrait/487/1219631.jpg",
    },
  ],
  [SearchType.Anime]: [
    {
      id: 16498,
      label: "Attack on Titan",
      imageUrl: "https://cdn.myanimelist.net/images/anime/10/47347.jpg",
    },
    {
      id: 11061,
      label: "Hunter x Hunter",
      imageUrl: "https://cdn.myanimelist.net/images/anime/1337/99013.jpg",
    },
    {
      id: 32182,
      label: "Mob Psycho 100",
      imageUrl: "https://cdn.myanimelist.net/images/anime/8/80356.jpg",
    },
    {
      id: 30,
      label: "Neon Genesis Evangelion",
      imageUrl: "https://cdn.myanimelist.net/images/anime/1314/108941.jpg",
    },
    {
      id: 10087,
      label: "Fate/Zero",
      imageUrl: "https://cdn.myanimelist.net/images/anime/1887/117644.jpg",
    },
    {
      id: 28223,
      label: "Death Parade",
      imageUrl: "https://cdn.myanimelist.net/images/anime/5/71553.jpg",
    },
    {
      id: 2251,
      label: "Baccano",
      imageUrl: "https://cdn.myanimelist.net/images/anime/3/14547.jpg",
    },
    {
      id: 22135,
      label: "Ping Pong the Animation",
      imageUrl: "https://cdn.myanimelist.net/images/anime/1586/146565.jpg",
    },
    {
      id: 239,
      label: "Gankutsuou",
      imageUrl: "https://cdn.myanimelist.net/images/anime/1910/138560.jpg",
    },
    {
      id: 28851,
      label: "Koe no Katachi",
      imageUrl: "https://cdn.myanimelist.net/images/anime/1122/96435.jpg",
    },
  ],
  [SearchType.Manga]: [
    {
      id: 11,
      label: "Naruto",
      imageUrl: "https://cdn.myanimelist.net/images/manga/3/249658.jpg",
    },
    {
      id: 44347,
      label: "One Punch Man",
      imageUrl: "https://cdn.myanimelist.net/images/manga/3/80661.jpg",
    },
    {
      id: 25,
      label: "Fullmetal Alchemist",
      imageUrl: "https://cdn.myanimelist.net/images/manga/3/243675.jpg",
    },
    {
      id: 33327,
      label: "Tokyo Ghoul",
      imageUrl: "https://cdn.myanimelist.net/images/manga/3/114037.jpg",
    },
    {
      id: 642,
      label: "Vinland Saga",
      imageUrl: "https://cdn.myanimelist.net/images/manga/2/188925.jpg",
    },
    {
      id: 21,
      label: "Death Note",
      imageUrl: "https://cdn.myanimelist.net/images/manga/1/258245.jpg",
    },
    {
      id: 122663,
      label: "Tower of God",
      imageUrl: "https://cdn.myanimelist.net/images/manga/2/223694.jpg",
    },
    {
      id: 44489,
      label: "Houseki no Kuni",
      imageUrl: "https://cdn.myanimelist.net/images/manga/1/115443.jpg",
    },
    {
      id: 12,
      label: "Bleach",
      imageUrl: "https://cdn.myanimelist.net/images/manga/3/180031.jpg",
    },
    {
      id: 3008,
      label: "JoJo's Bizarre Adventure Part 5: Golden Wind",
      imageUrl: "https://cdn.myanimelist.net/images/manga/1/269912.jpg",
    },
  ],
};
