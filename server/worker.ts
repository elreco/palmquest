import type { R2Bucket, ExecutionContext } from "@cloudflare/workers-types";
import { api } from "./http";
import type { Env } from "./service";
import { restStore } from "./store";
type Bindings = Env & {
  BUCKET: R2Bucket;
  SUPABASE_URL: string;
  SUPABASE_PUBLISHABLE_KEY: string;
  PALM_SERVER_KEY: string;
};
// Built from the same immutable output as the Node server.
declare const CLIENT: Record<string, [string, string]>;
function staticAsset(path: string) {
  const key = path === "/" ? "/index.html" : path;
  if (!Object.hasOwn(CLIENT, key))
    return new Response("Not found", { status: 404 });
  const [mime, bytes] = CLIENT[key];
  return new Response(
    Uint8Array.from(atob(bytes), (c) => c.charCodeAt(0)),
    {
      headers: {
        "Content-Type": mime,
        "Cache-Control": key.startsWith("/assets/")
          ? "public,max-age=31536000,immutable"
          : "no-cache",
        "X-Content-Type-Options": "nosniff",
        "Referrer-Policy": "strict-origin-when-cross-origin",
      },
    },
  );
}
export default {
  async fetch(req: Request, env: Bindings, ctx: ExecutionContext) {
    const path = new URL(req.url).pathname;
    if (!path.startsWith("/api/")) {
      return staticAsset(path);
    }
    const db = restStore(
      env.SUPABASE_URL,
      env.SUPABASE_PUBLISHABLE_KEY,
      env.PALM_SERVER_KEY,
    );
    const pics = {
      async get(id: string) {
        const o = await env.BUCKET.get(id);
        return o ? new Uint8Array(await o.arrayBuffer()) : null;
      },
      async put(id: string, bytes: Uint8Array) {
        await env.BUCKET.put(id, bytes);
      },
      async delete(id: string) {
        await env.BUCKET.delete(id);
      },
    };
    return api(req, {
      env,
      db,
      pics,
      platform: true,
      later: (p) => ctx.waitUntil(p.catch(() => {})),
    });
  },
};
