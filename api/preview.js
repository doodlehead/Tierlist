// `pnpm build` bundles this from server/preview/handler.ts. The bundle lets it
// share the app's own code, which Vercel can't load from src/ directly.
export { default } from "../dist-server/handler.js";

// Pictures come from many places, and the default of 10 seconds can cut off a
// large ranking.
export const config = { maxDuration: 20 };
