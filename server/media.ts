import jpeg from "jpeg-js";
import {
  buildPushPayload,
  type PushSubscription,
} from "@block65/webcrypto-web-push";
import { type DB, ensure, insert, remove, type Row } from "./store";
import { WEEK } from "../web/model";

export type PushEnv = {
  VAPID_PRIVATE?: string;
  VAPID_PUBLIC?: string;
  APP_URL: string;
};
export type Pictures = {
  put: (id: string, data: Uint8Array) => Promise<void>;
  get: (id: string) => Promise<Uint8Array | null>;
  delete: (id: string) => Promise<void>;
};
export type Subscription = PushSubscription;
export function checkEndpoint(raw: string) {
  const url = new URL(raw);
  ensure(
    url.protocol === "https:" &&
      !url.port &&
      !url.username &&
      !url.password &&
      /^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9.-]+\.notify\.windows\.com)$/.test(
        url.hostname,
      ),
    "alerts",
  );
}
export async function notify(env: PushEnv, sub: Subscription | undefined) {
  if (!sub || !env.VAPID_PRIVATE || !env.VAPID_PUBLIC) return;
  checkEndpoint(sub.endpoint);
  const init = await buildPushPayload(
    { data: "update", options: { ttl: 3600 } },
    sub,
    {
      subject: env.APP_URL,
      privateKey: env.VAPID_PRIVATE,
      publicKey: env.VAPID_PUBLIC,
    },
  );
  await fetch(sub.endpoint, {
    ...init,
    redirect: "error",
    signal: AbortSignal.timeout(6000),
  });
}
export function cleanPicture(data: string) {
  ensure(
    /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(data) &&
      data.length <= 650000,
    "invalidPhoto",
  );
  const bytes = Uint8Array.from(atob(data.slice(23)), (v) => v.charCodeAt(0));
  // Re-encode pixels only. Never persist embedded thumbnails, EXIF or GPS headers.
  try {
    const pixels = jpeg.decode(bytes, {
      useTArray: true,
      maxResolutionInMP: 1.1,
      maxMemoryUsageInMB: 38,
      formatAsRGBA: true,
    });
    ensure(pixels.width <= 1200 && pixels.height <= 1200, "invalidPhoto");
    return new Uint8Array(
      jpeg.encode(
        { width: pixels.width, height: pixels.height, data: pixels.data },
        83,
      ).data,
    );
  } catch {
    throw Error("invalidPhoto");
  }
}
export async function upload(
  db: DB,
  pics: Pictures,
  encoded: string,
  album = false,
) {
  const bytes = cleanPicture(encoded),
    id = crypto.randomUUID();
  const marker = insert("file:" + id, {}, Date.now() + 600000);
  await db.commit(marker);
  await pics.put(id, bytes);
  return {
    id,
    marker: { ...marker, rev: 1, expires: album ? null : Date.now() + WEEK },
  };
}
export async function forget(db: DB, pics: Pictures, id: string) {
  const row = await db.read("file:" + id);
  if (!row) return;
  await db.commit({ ...row, expires: Date.now() - 1 });
  await pics.delete(id);
  await db.commit(remove({ ...row, rev: row.rev + 1 }));
}
export async function cleanExpired(db: DB, pics: Pictures) {
  const entries = await db.expired();
  for (const row of entries) {
    if (row.id.startsWith("file:")) await pics.delete(row.id.slice(5));
    try {
      await db.commit(remove(row));
    } catch {
      /* concurrently removed or extended */
    }
  }
  return entries.length;
}
