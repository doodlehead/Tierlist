const photo = (path: string) => {
  const file = path.slice(path.lastIndexOf("/") + 1);
  return `https://thumb.wikimedia.org/wikipedia/commons/thumb/${path}/250px-${file}`;
};

interface Idea {
  category: string;
  // Three covers. Categories without pictures show some of their items instead.
  covers: { name: string; imageUrl?: string }[];
}

export const ideas: Idea[] = [
  {
    category: "Breakfast foods",
    covers: [
      { name: "Waffle", imageUrl: photo("5/5b/Waffles_with_Strawberries.jpg") },
      {
        name: "Pancakes",
        imageUrl: photo(
          "4/40/Foodiesfeed.com_pouring-honey-on-pancakes-with-walnuts.jpg",
        ),
      },
      {
        name: "Croissant",
        imageUrl: photo("2/2a/Croissant-Petr_Kratochvil.jpg"),
      },
    ],
  },
  {
    category: "Dog breeds",
    covers: [
      { name: "Shiba Inu", imageUrl: photo("6/6b/Taka_Shiba.jpg") },
      {
        name: "Golden Retriever",
        imageUrl: photo("b/bd/Golden_Retriever_Dukedestiny01_drvd.jpg"),
      },
      {
        name: "French Bulldog",
        imageUrl: photo("1/18/2008-07-28_Dog_at_Frolick_Field.jpg"),
      },
    ],
  },
  {
    category: "Excuses for being late",
    covers: [
      { name: "Flat tire" },
      { name: "Slept in" },
      { name: "Lost keys" },
    ],
  },
  {
    category: "Planets",
    covers: [
      {
        name: "Mars",
        imageUrl: photo(
          "0/0c/Mars_-_August_30_2021_-_Flickr_-_Kevin_M._Gill.png",
        ),
      },
      { name: "Jupiter", imageUrl: photo("e/e2/Jupiter_OPAL_2024.png") },
      {
        name: "Neptune",
        imageUrl: photo("b/b9/Neptune_Voyager2_color_calibrated.png"),
      },
    ],
  },
  {
    category: "Board games",
    covers: [
      {
        name: "Scrabble",
        imageUrl: photo("5/5d/Scrabble_game_in_progress.jpg"),
      },
      { name: "Chess", imageUrl: photo("6/6f/ChessSet.jpg") },
      {
        name: "Monopoly",
        imageUrl: photo("7/78/Monopoly_board_on_white_bg.jpg"),
      },
    ],
  },
  {
    category: "Pizza toppings",
    covers: [
      {
        name: "Mushrooms",
        imageUrl: photo(
          "6/65/Sparrige_Sch%C3%BCppling_%28Pholiota_squarrosa%29.jpg",
        ),
      },
      {
        name: "Pepperoni",
        imageUrl: photo("0/0c/Pepperoni_Pizza_%2829204589095%29.jpg"),
      },
      { name: "Bacon", imageUrl: photo("3/31/Made20bacon.png") },
    ],
  },
];
