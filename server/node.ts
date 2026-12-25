import { serve } from "@hono/node-server";
import { Hono } from "hono";
import { serveStatic } from "@hono/node-server/serve-static";
import { api } from "./http";
import { runtime } from "./runtime";
const rt = await runtime();
const app = new Hono();
app.all("/api/*", (c) => api(c.req.raw, rt));
app.use("*", serveStatic({ root: "./dist/client" }));
serve(
  {
    fetch: app.fetch,
    port: Number(process.env.PORT || 4173),
    hostname: process.env.HOST || "127.0.0.1",
  },
  () => console.log("PalmQuest " + rt.env.APP_URL),
);
