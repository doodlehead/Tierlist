import { createIgdbHandler } from "./server/igdb.ts";
import { createItemsHandler } from "./server/items.ts";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ command, isSsrBuild }) => ({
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
    {
      name: "local-preview",
      configureServer(server) {
        server.middlewares.use("/api/preview", (req, res, next) => {
          server
            .ssrLoadModule("/server/preview/handler.ts")
            .then(({ default: handler }) =>
              (handler as typeof import("./server/preview/handler.ts").default)(
                req,
                res,
              ),
            )
            .catch(next);
        });
      },
    },
  ],
  // The link preview function ships as one file. These packages load files of
  // their own, so they stay separate.
  ssr:
    command === "build"
      ? { noExternal: true, external: ["@vercel/og", "sharp", "react"] }
      : undefined,
  build: {
    copyPublicDir: !isSsrBuild,
    // Lets PostHog show errors in the original code, which is public anyway.
    sourcemap: !isSsrBuild,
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
}));
