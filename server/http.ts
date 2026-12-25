import { type Context, act, digest, picture, state } from "./service";
import { cleanExpired } from "./media";
import { webhook, ready } from "./billing";
import { Failure, ensure } from "./store";

export type Runtime = Omit<Context, "uid"> & { platform: boolean };
const response = (
  data: unknown,
  status = 200,
  extra: Record<string, string> = {},
) =>
  Response.json(data, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      ...extra,
    },
  });
export async function api(req: Request, r: Runtime) {
  const url = new URL(req.url),
    path = url.pathname;
  try {
    if (path === "/api/health" && req.method === "POST") {
      ensure(
        r.env.HEALTH_SECRET &&
          req.headers.get("authorization") === "Bearer " + r.env.HEALTH_SECRET,
        "denied",
        403,
      );
      const id = crypto.randomUUID();
      const sample = Uint8Array.of(7, 8, 9);
      try {
        await r.pics.put(id, sample);
        const result = await r.pics.get(id);
        ensure(
          result?.length === 3 && result.every((v, i) => v === sample[i]),
          "storage",
          503,
        );
        await r.db.read("probe:" + id);
      } finally {
        await r.pics.delete(id);
      }
      return response({
        ok: true,
        storage: true,
        billing: ready(r.env),
        push: !!(r.env.VAPID_PRIVATE && r.env.VAPID_PUBLIC),
      });
    }
    if (path === "/api/health" && req.method === "GET")
      return response({ ok: true });
    const origin = new URL(r.env.APP_URL).origin;
    if (req.method === "POST" && path === "/api/stripe") {
      try {
        await webhook(
          r.db,
          r.env,
          await req.text(),
          req.headers.get("stripe-signature") ?? "",
        );
      } catch (e) {
        if (e instanceof Error && e.message === "signature")
          return response({ error: "signature" }, 400);
        throw e;
      }
      return response({ ok: true });
    }
    if (path === "/api/cleanup" && req.method === "POST") {
      await cleanExpired(r.db, r.pics);
      return response({ ok: true });
    }
    if (req.method === "POST") {
      ensure(
        req.headers.get("origin") === origin &&
          req.headers.get("content-type")?.startsWith("application/json"),
        "denied",
        403,
      );
      ensure(
        Number(req.headers.get("content-length")) <= 750000,
        "invalidPhoto",
        413,
      );
    }
    const cookie = (code: string, maxAge = 15552000) => ({
      "Set-Cookie":
        "palm=" +
        code +
        "; HttpOnly; SameSite=Lax; Path=/; Max-Age=" +
        maxAge +
        (origin.startsWith("https:") ? "; Secure" : ""),
    });
    const raw = r.platform
      ? req.headers.get("oai-authenticated-user-id")
      : req.headers
          .get("cookie")
          ?.match(/(?:^|; *)palm=([a-f0-9]{64})(?:;|$)/)?.[1];
    const uid = raw
      ? await digest((r.platform ? "site:" : "local:") + raw)
      : "";
    const c = { ...r, uid };
    if (path === "/api/state" && req.method === "GET") {
      const snapshot = uid ? await state(c) : null;
      return response({ platform: r.platform, identified: !!uid, snapshot });
    }
    if (path.startsWith("/api/photos/") && req.method === "GET") {
      ensure(uid, "login", 401);
      const photo = await picture(c, path.slice(12));
      ensure(photo, "missing", 404);
      return new Response(new Uint8Array(photo), {
        headers: {
          "Content-Type": "image/jpeg",
          "Cache-Control": "private, no-store",
          "X-Content-Type-Options": "nosniff",
          "Cross-Origin-Resource-Policy": "same-origin",
        },
      });
    }
    ensure(req.method === "POST" && path === "/api/play", "missing", 404);
    const body = await req.text();
    ensure(body.length <= 740000, "invalidPhoto");
    const a = JSON.parse(body);
    ensure(a && typeof a === "object" && !Array.isArray(a), "invalid");
    if (!r.platform) {
      if (a.action === "signout") return response({}, 200, cookie("", 0));
      if (a.action === "login") {
        const secret = String(a.secret).trim();
        ensure(
          /^[a-f0-9]{64}$/.test(secret) &&
            (await r.db.read("user:" + (await digest("local:" + secret)))),
          "badLogin",
          401,
        );
        return response({}, 200, cookie(secret));
      }
      if (a.action === "register") {
        const secret =
          crypto.randomUUID().replaceAll("-", "") +
          crypto.randomUUID().replaceAll("-", "");
        await act({ ...c, uid: await digest("local:" + secret) }, a);
        return response({ secret }, 200, cookie(secret));
      }
    }
    ensure(uid, "login", 401);
    const result = await act(c, a);
    return response(
      result,
      200,
      a.action === "delete" && !r.platform ? cookie("", 0) : {},
    );
  } catch (e) {
    if (e instanceof Failure) return response({ error: e.message }, e.status);
    if (
      e instanceof Error &&
      ["stale", "invalidPhoto", "photoRequired"].includes(e.message)
    )
      return response({ error: e.message }, 409);
    if (e instanceof Error && ["SyntaxError", "ZodError"].includes(e.name))
      return response({ error: "invalid" }, 400);
    console.error(
      "PalmQuest request failed",
      e instanceof Error ? e.name : "unknown",
    );
    return response({ error: "unavailable" }, 503);
  }
}
