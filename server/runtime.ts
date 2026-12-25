import { localPictures, localStore } from "./local";
import { restStore } from "./store";
import { cleanExpired } from "./media";
import type { Runtime } from "./http";
import { mkdir } from "node:fs/promises";
export async function runtime() {
  const root = process.env.DATA_DIR || ".data";
  await mkdir(root, { recursive: true });
  const {
    SUPABASE_URL: url,
    SUPABASE_PUBLISHABLE_KEY: pub,
    PALM_SERVER_KEY: key,
  } = process.env;
  const db =
    url && pub && key
      ? restStore(url, pub, key)
      : (await localStore(root + "/pg", process.env.DATABASE_URL)).db;
  const pics = await localPictures(root + "/private");
  const clean = () =>
    cleanExpired(db, pics).catch(() =>
      console.warn("Photo cleanup will retry"),
    );
  setInterval(clean, 60000).unref();
  void clean();
  const env = {
    FREE_PLUS: "1",
    ...process.env,
    APP_URL:
      process.env.APP_URL || "http://localhost:" + (process.env.PORT || "4173"),
  };
  return {
    db,
    pics,
    platform: false,
    env,
    later: (p) => {
      void p.catch(() => {});
    },
  } satisfies Runtime;
}
