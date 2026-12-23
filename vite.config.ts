import { createIgdbHandler } from "./server/igdb.ts";
import { createItemsHandler } from "./server/items.ts";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [
    react(),
    {
      name: "local-igdb",
      configureServer(server) {
        const env = loadEnv(server.config.mode, server.config.envDir, "IGDB_");
        const handler = createIgdbHandler(
          env.IGDB_CLIENT_ID,
          env.IGDB_CLIENT_SECRET,
        );
        server.middlewares.use("/api/igdb", (req, res) => {
          void handler(req, res);
        });
      },
    },
    {
      name: "local-items",
      configureServer(server) {
        const env = loadEnv(server.config.mode, server.config.envDir, [
          "CLOUDFLARE_",
          "AI_GATEWAY_",
        ]);
        const handler = createItemsHandler(env);
        server.middlewares.use("/api/items", (req, res) => {
          void handler(req, res);
        });
      },
    },
  ],
  build: {
    rolldownOptions: {
      output: {
        manualChunks(id) {
          if (/\/node_modules\/(react|react-dom|scheduler)\//.test(id)) {
            return "react";
          }
        },
      },
    },
  },
});
