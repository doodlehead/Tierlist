// The project's history, oldest first. build.ts turns it into index.html and
// takes every date from Git, so this file only names commits.

export interface Shot {
  // A file in shots/, without .webp.
  file: string;
  alt: string;
}

export interface Milestone {
  id: string;
  title: string;
  text: string;
  commits: string[];
  prs?: number[];
  // Shown small beside the text. Leave it out when the picture adds nothing.
  shot?: Shot;
}

export interface Chapter {
  id: string;
  // A few words for the column headings. The year comes from Git.
  label: string;
  title: string;
  text: string;
  // One large picture that sums up the chapter.
  lead: Shot & { caption: string };
  milestones: Milestone[];
  // Smaller changes, listed only among the chapter's commits.
  also?: string[];
}

export const chapters: Chapter[] = [
  {
    id: "first-version",
    label: "May–Jun",
    title: "The first version",
    text: "Five weeks took the app from an empty template to a live site for anime, manga and TV.",
    lead: {
      file: "tv-2020-06",
      alt: "A finished Game of Thrones ranking in the June 2020 app.",
      caption: "A finished ranking in June 2020, from the original README",
    },
    milestones: [
      {
        id: "drag-and-drop",
        title: "Characters become tiles you can drag",
        text: "Three days after the repo was created, a MyAnimeList search could load a cast as portraits to drag into seven fixed tiers. That is still the core of the app.",
        commits: ["0aec5ef", "cbee0e3", "d2605e2", "bbf9c74"],
      },
      {
        id: "save-and-share",
        title: "Download, save, and go live",
        text: "Within four days the board could be downloaded as an image and saved in the browser. It also gained manga, a phone layout, and a public home on GitHub Pages.",
        commits: ["101e420", "38e75a8", "ae44d9c", "917a84b", "270c24f"],
      },
      {
        id: "tv-shows",
        title: "TV shows join, through a small backend",
        text: "TheTVDB needs a login token, so a Firebase function made the requests. Saves also gained a prefix for each type, such as “tv-”, and those storage keys are still in use.",
        commits: ["b3d013c", "78f3922", "137e2cd", "66882b8", "b603670"],
      },
    ],
    also: ["1569f35"],
  },
  {
    id: "revival",
    label: "Mar",
    title: "Back to life",
    text: "The first job was to make a five-year-old project build again. The second was to need no backend.",
    lead: {
      file: "tv-2025",
      alt: "Search results for Stranger Things as a grid of posters on a dark navy page.",
      caption: "TVmaze results in the navy RankMaster design",
    },
    milestones: [
      {
        id: "modern-tooling",
        title: "Five years of upgrades in one day",
        text: "Vite replaced Create React App, pnpm replaced npm, and React went from 16 to 19. The board looked almost the same afterwards, which was the point.",
        commits: [
          "d38ac38",
          "666e8a9",
          "d66e6a4",
          "4ee381f",
          "ea6e177",
          "6b47a08",
        ],
      },
      {
        id: "tvmaze",
        title: "TV without a backend",
        text: "TVmaze needs no key, so the browser can ask it directly. TV search worked again with nothing extra to host.",
        commits: ["e838604"],
      },
      {
        id: "rankmaster",
        title: "RankMaster, and a search box that stopped working",
        text: "A navy restyle renamed the header to RankMaster. It also disabled the search form, so typed searches did nothing and only the suggestions worked. The fix came in February 2026, the only commit between April 2025 and that December.",
        commits: ["050647c", "195a2a9", "7292df0"],
      },
    ],
  },
  {
    id: "rebuild",
    label: "18–19 Dec",
    title: "Rebuilt in two days",
    text: "The first commit in ten months replaced a data source. By the next evening the app had editable tiers, tests, a new core and a new look.",
    lead: {
      file: "home-light",
      alt: "The redesigned first screen: Pick a cast to rank, with illustrated covers for suggested shows.",
      caption: "The first screen after the redesign",
    },
    milestones: [
      {
        id: "tenrai",
        title: "A new source for anime and manga",
        text: "Casts for anime and manga had come from the Jikan API since the first week. They now come from Tenrai, which uses the same MyAnimeList IDs, so existing saves still match.",
        commits: ["ec35df4"],
      },
      {
        id: "editable-tiers",
        title: "Tiers you can edit, and the first tests",
        text: "Tiers can be added, renamed, reordered, removed and recolored. The same commit brought the first browser tests and ran them on every push.",
        commits: ["2b66a3b", "9766c83", "ac47025"],
      },
      {
        id: "quick-assign",
        title: "Quick assign",
        text: "Pick a tier from a menu instead of dragging. It opens with a right-click, a tap or the keyboard, which makes long casts and phones far easier.",
        commits: ["0fc2e4b"],
        shot: {
          file: "quick-assign",
          alt: "A menu over the board listing tiers S to F and Unranked for Alphonse Elric.",
        },
      },
      {
        id: "foundations",
        title: "A new core under the board",
        text: "About 900 lines of unused code went first. Then one reducer took over every board change, saves gained a version number and checks, and TanStack Query took over requests. Every older save format can still be opened.",
        commits: ["928ddee", "80fba09", "b8ddd1a", "0f3c511"],
      },
      {
        id: "collector-album",
        title: "The collector album redesign",
        text: "Cream paper, teal ink and mint tabs replaced the navy. The unranked cast moved beside the tiers, so both stay in view. The name went back to Tierlist Maker, and dark mode followed that evening.",
        commits: ["8219b3d", "1cf3260"],
      },
    ],
  },
  {
    id: "beyond-casts",
    label: "20–21 Dec",
    title: "More than casts",
    text: "The board stopped being only for TV, anime and manga characters.",
    lead: {
      file: "seasons",
      alt: "Pick a season: four tiles for winter, spring, summer and fall 2026, each with a fan of covers.",
      caption: "Picking an anime season to rank",
    },
    milestones: [
      {
        id: "games",
        title: "Game characters",
        text: "IGDB supplies games and their casts. Its key has to stay secret, so this added the app’s first server route.",
        commits: ["e598803"],
        shot: {
          file: "games",
          alt: "The Games tab with covers for suggested games, including The Witcher 3 and The Last of Us.",
        },
      },
      {
        id: "anime-titles",
        title: "Rank the shows themselves",
        text: "Anime titles became something to rank: the highest rated, the most popular, or any season back to 1917. The season picker was rebuilt within the day, around fans of covers.",
        commits: ["92662c7", "5b122f0", "35b108f", "6c301b2"],
      },
      {
        id: "lists-and-downloads",
        title: "Saved lists and download options",
        text: "Saves used to be invisible until you searched for the same title again. A panel now lists them all. Downloads gained a live preview with a choice of file type, quality and size.",
        commits: ["4574e19", "65ffa32"],
        shot: {
          file: "export",
          alt: "Download options: a preview of the image beside settings for type, quality and size.",
        },
      },
    ],
    also: ["2da8d09", "b651cee"],
  },
  {
    id: "dependable",
    label: "21–22 Dec",
    title: "Made dependable",
    text: "With the features in place, the work turned to not losing anything: not behavior in a refactor, and not anyone’s ranking.",
    lead: {
      file: "shared",
      alt: "A shared ranking, read-only at full width, with a Make your own button.",
      caption: "What a friend sees when they open a shared link",
    },
    milestones: [
      {
        id: "safety-net",
        title: "Tests first, then the big refactor",
        text: "The suite went from 12 tests to 43 before any code moved. Then came a readability pass, new folders, Vite 8, TypeScript 7 and Oxlint. Code checks dropped from about 4.5 seconds to 1.5.",
        commits: ["f3a2157", "fc9b208", "d8369ad", "f3be763", "994c623"],
        prs: [14, 15, 16],
      },
      {
        id: "unsaved-work",
        title: "Unsaved work survives",
        text: "Pressing Back or reloading used to lose a ranking. Unsaved work is now kept for each title, a status line says whether the board is saved, and a banner offers to resume an earlier save.",
        commits: ["0a1f05d", "2b3e7fa", "3b3ddaa"],
        prs: [18, 21],
        shot: {
          file: "save-banner",
          alt: "An empty board with a banner: You have a saved ranking, 14 of 27 ranked, with Resume and Start fresh.",
        },
      },
      {
        id: "share-links",
        title: "A whole ranking in a link",
        text: "Share puts the ranking itself in the address, so nothing is stored on a server. The one pictured above takes about 130 characters. Titles also got addresses of their own, so a reload returns to the board.",
        commits: ["78b6e3e"],
        prs: [20],
      },
    ],
    also: ["8f6521d", "c36497d"],
  },
  {
    id: "rank-anything",
    label: "22–23 Dec",
    title: "Rank anything",
    text: "The app no longer needs a database of titles to start from. Any category will do.",
    lead: {
      file: "anything",
      alt: "A pizza toppings board with pepperoni and mozzarella in S tier and pineapple in C.",
      caption: "A list made from the words “pizza toppings”",
    },
    milestones: [
      {
        id: "any-category",
        title: "A list for any category",
        text: "Type “pizza toppings” and an AI model, Gemma 4, writes the list while Wikipedia supplies the pictures. Items can be added, renamed or removed, and the board saves and shares like any other.",
        commits: ["335b5dd", "721f30c", "9a83062"],
        prs: [22, 23],
      },
      {
        id: "live-lists",
        title: "Watch the list being written",
        text: "Making a list could mean over 20 seconds of progress bar. Names now appear as the model writes them, and pictures fill in behind.",
        commits: ["fefacfb", "9d0a6e7"],
        prs: [24, 25],
        shot: {
          file: "streaming",
          alt: "Pizza toppings arriving one by one: eight with pictures, eight still showing a first letter.",
        },
      },
      {
        id: "collection-preview",
        title: "A closer look at each anime",
        text: "The collection preview was a plain grid that hid scores behind a second view. Each title now shows large beside the grid with its rank, details and score, on a panel colored from its artwork.",
        commits: ["bd10967", "c4f221f", "94f15dd"],
        prs: [27],
        shot: {
          file: "preview",
          alt: "Highest rated anime: a large cover of Frieren with rank 1 and score 9.24 beside a grid of 25 covers.",
        },
      },
    ],
    also: ["ddba8c8", "c4689ea", "6f0fa60"],
  },
];

// The same ranking opened in each version.
export const versions: {
  file: string;
  commit: string;
  name: string;
  text: string;
}[] = [
  {
    file: "board-2020-05",
    commit: "917a84b",
    name: "First release",
    text: "Seven fixed tiers under the search bar. The unranked cast is far below, out of sight.",
  },
  {
    file: "board-2025-03-02",
    commit: "db626df",
    name: "New tooling",
    text: "Everything underneath was replaced. The board hardly moved.",
  },
  {
    file: "board-2026-02",
    commit: "7292df0",
    name: "RankMaster",
    text: "Navy, with an outline around each tier. Still seven fixed tiers, and still two buttons.",
  },
  {
    file: "board-2026-12-19a",
    commit: "0fc2e4b",
    name: "Editable tiers",
    text: "Rows can be renamed, moved, added and removed.",
  },
  {
    file: "board-2026-12-19b",
    commit: "1cf3260",
    name: "Redesign",
    text: "The title gets a heading, and the unranked cast moves beside the tiers.",
  },
  {
    file: "board-2026-12-23",
    commit: "94f15dd",
    name: "Latest",
    text: "Sharing, a save status, download options, and a filter for big casts.",
  },
];

// What each part of the app ran on as each chapter ended. The numbers are the
// first and last chapter, counting from 0. Leave out the last while it is in use.
export const lanes: {
  name: string;
  spans: [name: string, from: number, to?: number][];
}[] = [
  {
    name: "TV casts",
    spans: [
      ["TheTVDB + Firebase", 0, 0],
      ["TVmaze", 1],
    ],
  },
  {
    name: "Anime and manga",
    spans: [
      ["Jikan", 0, 1],
      ["Tenrai", 2],
    ],
  },
  { name: "Games", spans: [["IGDB", 3]] },
  { name: "Any category", spans: [["Gemma 4 + Wikipedia", 5]] },
  {
    name: "Build",
    spans: [
      ["Create React App", 0, 0],
      ["Vite 6", 1, 3],
      ["Vite 8", 4],
    ],
  },
  {
    name: "Material UI",
    spans: [
      ["4", 0, 0],
      ["6", 1, 1],
      ["9", 2],
    ],
  },
  { name: "Browser tests", spans: [["Playwright", 2]] },
  {
    name: "Hosting",
    spans: [
      ["GitHub Pages", 0, 0],
      ["Vercel", 1],
    ],
  },
];

// From the README of 17 June 2020. The commit is the one that delivered it.
export const wishes: { text: string; commit?: string; how?: string }[] = [
  {
    text: "Customizable tiers, add/remove and rename",
    commit: "2b66a3b",
    how: "Editable tiers",
  },
  {
    text: "Customizable appearance of the list",
    commit: "ac47025",
    how: "Tier colors",
  },
  {
    text: "Fast tier assignment using right-click",
    commit: "0fc2e4b",
    how: "Quick assign",
  },
  { text: "Automated testing?", commit: "2b66a3b", how: "Playwright" },
  { text: "Use CI + CD?", commit: "2b66a3b", how: "GitHub Actions" },
  {
    text: "Manage/delete old localStorage data?",
    commit: "4574e19",
    how: "Saved lists",
  },
  {
    text: "How to handle the refresh use-case?",
    commit: "78b6e3e",
    how: "Title addresses",
  },
  { text: "“Fork” a tierlist", commit: "78b6e3e", how: "Make your own" },
  { text: "Custom images upload" },
  { text: "“Show more” for search results" },
  { text: "Progressive Web App?" },
];
