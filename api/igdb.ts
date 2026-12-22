import { createIgdbHandler } from "../server/igdb.js";

export default createIgdbHandler(
  process.env.IGDB_CLIENT_ID,
  process.env.IGDB_CLIENT_SECRET,
);
