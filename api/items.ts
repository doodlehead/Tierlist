import { createItemsHandler } from "../server/items.js";

// Leaves time for both providers, which get 20 seconds each. The project's
// default of 10 seconds would cut off long lists.
export const config = { maxDuration: 60 };

export default createItemsHandler(process.env);
