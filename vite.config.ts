import { defineConfig } from "vite";
import { getRequestListener } from "@hono/node-server";
import { api } from "./server/http";
import { runtime } from "./server/runtime";
export default defineConfig({
  build: { outDir: "dist/client", sourcemap: false },
  plugins: [
    {
      name: "palmquest-local-api",
      async configureServer(server) {
        const rt = await runtime();
        server.middlewares.use((req, res, next) => {
          if (req.url?.startsWith("/api/"))
            return getRequestListener((r) => api(r, rt))(req, res);
          next();
        });
      },
    },
  ],
});
