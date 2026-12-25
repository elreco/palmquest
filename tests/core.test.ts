import { test, after, before } from "node:test";
import assert from "node:assert/strict";
import Stripe from "stripe";
import jpeg from "jpeg-js";
import { localStore } from "../server/local";
import { api } from "../server/http";
import { act, state, picture, digest, type Context } from "../server/service";
import {
  cleanPicture,
  cleanExpired,
  checkEndpoint,
  type Pictures,
} from "../server/media";
import { active, webhook } from "../server/billing";
import { insert, type DB } from "../server/store";
import { stats, transition, WEEK } from "../web/model";
import { catalogs, i18n, localize, template } from "../web/locale";
import { sample } from "../web/preview";

let store: Awaited<ReturnType<typeof localStore>>;
let db: DB;
before(async () => {
  store = await localStore();
  db = store.db;
});
after(async () => store.close());
const files = new Map<string, Uint8Array>();
const pics: Pictures = {
  async put(k, v) {
    files.set(k, v);
  },
  async get(k) {
    return files.get(k) ?? null;
  },
  async delete(k) {
    files.delete(k);
  },
};
const env = {
  APP_URL: "https://test.invalid",
  STRIPE_LINK: "https://pay.test.invalid/a",
  STRIPE_LINK_ID: "plink_example",
  STRIPE_PRICE: "price_example",
  STRIPE_PORTAL: "https://test.invalid/account",
  STRIPE_SECRET: "example-signing-secret",
};
const make = async (name: string, lang = "en") => {
  const ctx: Context = {
    uid: await digest(crypto.randomUUID()),
    env,
    db,
    pics,
    later: (p) => {
      void p;
    },
  };
  await act(ctx, { action: "register", name, lang, avatar: 1 });
  return ctx;
};
const duo = async () => {
  const a = await make("Ada"),
    b = await make("Bob", "fr");
  const { token } = await act(a, { action: "invite" });
  await act(b, { action: "join", token });
  return { a, b };
};
const quest = async (mode: string) => {
  const { a, b } = await duo();
  await act(a, {
    action: "create",
    quest: {
      ...template(1, "en"),
      mode,
      place: { lat: 48.82, lng: 2.34, label: "Paris" },
    },
  });
  const q = (await state(b))!.room!.quests[0];
  const send = (ctx: Context, action: string, extra = {}) =>
    act(ctx, { action, id: q.id, ...extra });
  await assert.rejects(send(a, "accept"), /stale/);
  await send(b, "accept");
  await assert.rejects(send(b, "finish"), /stale/);
  for (const index of [0, 1]) await send(b, "toggle", { index });
  return { a, b, q, send };
};
const photo =
  "data:image/jpeg;base64," +
  Buffer.from(
    jpeg.encode({ width: 1, height: 1, data: Buffer.from([16, 32, 64, 255]) })
      .data,
  ).toString("base64");
test("language catalogs match, including variables and the six mission templates", () => {
  assert.deepEqual(
    Object.keys(catalogs.en.labels).sort(),
    Object.keys(catalogs.fr.labels).sort(),
  );
  for (const [k, v] of Object.entries(catalogs.en.labels)) {
    const french = catalogs.fr.labels[k as keyof typeof catalogs.en.labels];
    assert.ok(french.trim());
    assert.deepEqual(
      (v.match(/\{\w+\}/g) ?? []).sort(),
      (french.match(/\{\w+\}/g) ?? []).sort(),
      k,
    );
  }
  for (let i = 0; i < 6; i++) assert.equal(template(i, "fr").goals.length, 2);
  assert.equal(i18n("en").count(2), "2 missions complete");
  assert.equal(
    localize(sample("en").room!.quests[0], "fr").title,
    template(0, "fr").title,
  );
});
test("conflicted writes roll back the entire PostgreSQL transaction", async () => {
  await db.commit(insert("z", { x: 1 }));
  await assert.rejects(db.commit(insert("a", {}), insert("z", {})), /stale/);
  assert.equal(await db.read("a"), undefined);
});
test("invites are revocable, expiring, single-use and race-safe", async () => {
  const a = await make("A"),
    b = await make("B"),
    c = await make("C");
  const one = await act(a, { action: "invite" });
  await act(a, { action: "revoke" });
  await assert.rejects(
    act(b, { action: "join", token: one.token }),
    /badInvite/,
  );
  const old = await act(a, { action: "invite" });
  const row = await db.read("invite:" + (await digest(old.token!)));
  await db.commit({ ...row!, expires: Date.now() - 1 });
  await assert.rejects(
    act(b, { action: "peek", token: old.token }),
    /badInvite/,
  );
  const { token } = await act(a, { action: "invite" });
  await assert.rejects(act(a, { action: "join", token }), /badInvite/);
  const outcomes = await Promise.allSettled(
    [b, c].map((x) => act(x, { action: "join", token })),
  );
  assert.equal(outcomes.filter((o) => o.status === "fulfilled").length, 1);
  assert.equal((await state(a))!.room!.members.length, 2);
  const other = outcomes[0].status === "rejected" ? b : c;
  assert.equal((await state(other))!.room, undefined);
  await assert.rejects(act(other, { action: "join", token }), /badInvite/);
});
test("automatic completion credits XP once and only its recipient can redeem", async () => {
  const { a, b, q, send } = await quest("auto");
  await send(b, "finish");
  await assert.rejects(send(b, "finish"), /stale/);
  await assert.rejects(send(a, "redeem"), /stale/);
  await send(b, "redeem");
  await assert.rejects(send(b, "redeem"), /stale/);
  const room = (await state(a))!.room!;
  assert.equal(stats(room.quests, b.uid).xp, q.xp);
  assert.equal(stats(room.quests, a.uid).xp, 0);
  await send(a, "archive");
  assert.equal((await state(b))!.room!.quests.length, 0);
});
test("partner review supports revision and withdrawal, prevents self approval", async () => {
  const { a, b, send } = await quest("confirm");
  await send(b, "finish");
  await assert.rejects(send(b, "approve"), /stale/);
  await send(b, "withdraw");
  await send(b, "finish");
  await send(a, "retry");
  await send(b, "finish");
  await send(a, "approve");
  assert.equal((await state(b))!.room!.quests[0].status, "done");
  await act(a, { action: "leave" });
  assert.equal((await state(b))!.other, undefined);
});
test("photo proof is private, requires JPEG pixels, expires and is erased on review", async () => {
  const { a, b, send } = await quest("photo");
  const strangers = await duo();
  await assert.rejects(send(b, "finish"), /photoRequired/);
  assert.throws(
    () => cleanPicture("data:image/jpeg;base64,AAAA"),
    /invalidPhoto/,
  );
  await send(b, "finish", { photo });
  const pending = (await state(a))!.room!.quests[0];
  const id = pending.proof!;
  assert.ok(await picture(a, id));
  await assert.rejects(picture(strangers.a, id), /missing/);
  assert.throws(
    () =>
      transition(
        pending,
        a.uid,
        "approve",
        undefined,
        undefined,
        Date.now() + WEEK + 1,
      ),
    /stale/,
  );
  await send(a, "retry");
  assert.equal(files.has(id), false);
  await send(b, "finish", { photo });
  await send(a, "approve");
  assert.equal(files.size, 0);
  const marker = await db.read("file:" + id);
  assert.equal(marker, undefined);
  await db.commit(insert("file:expired", {}, Date.now() - 1));
  files.set("expired", new Uint8Array([0]));
  await cleanExpired(db, pics);
  assert.equal(files.has("expired"), false);
});
test("album, themes and Plus templates are enforced server-side and leaving removes shared media", async () => {
  const { a, b } = await duo();
  await assert.rejects(
    act(a, { action: "memory", photo, caption: "" }),
    /premium/,
  );
  await assert.rejects(
    act(a, { action: "create", quest: template(5, "en") }),
    /premium/,
  );
  await assert.rejects(
    act(b, { action: "profile", name: "Bob", lang: "fr", avatar: 2, theme: 1 }),
    /premium/,
  );
  await act(
    { ...a, env: { ...env, FREE_PLUS: "1" } },
    { action: "memory", photo, caption: "Beach" },
  );
  const id = (await state(b))!.room!.memories[0].id;
  assert.ok(await picture(b, id));
  await act(a, { action: "delete" });
  assert.equal(files.has(id), false);
  assert.equal(await state(a), null);
  assert.equal((await state(b))!.room, undefined);
});
test("local session cookie, private headers, authentication and cross-origin checks", async () => {
  const r = { db, pics, env, later: () => {}, platform: false };
  const action = (a: object, cookie = "", origin = env.APP_URL) =>
    api(
      new Request(env.APP_URL + "/api/play", {
        method: "POST",
        headers: { origin, "Content-Type": "application/json", cookie },
        body: JSON.stringify(a),
      }),
      r,
    );
  assert.equal((await action({ action: "invite" })).status, 401);
  const reg = await action({
    action: "register",
    lang: "fr",
    name: "Lou",
    avatar: 0,
  });
  const cookie = reg.headers.get("set-cookie")!;
  assert.match(cookie, /HttpOnly.*SameSite=Lax.*Secure/);
  assert.equal(
    (await action({ action: "invite" }, cookie, "https://other.invalid"))
      .status,
    403,
  );
  assert.equal((await action({ action: "invite" }, cookie)).status, 200);
  const saved = await reg.json();
  assert.equal(
    (await action({ action: "login", secret: saved.secret })).status,
    200,
  );
  const current = await api(
    new Request(env.APP_URL + "/api/state", { headers: { cookie } }),
    r,
  );
  assert.match(current.headers.get("cache-control")!, /no-store/);
  assert.equal((await current.json()).snapshot.me.lang, "fr");
  assert.equal((await action({ action: "delete" }, cookie)).status, 200);
  assert.equal(
    (await action({ action: "login", secret: saved.secret })).status,
    401,
  );
});
test("push endpoints are restricted to browser push providers", () => {
  checkEndpoint("https://web.push.apple.com/Q");
  assert.throws(() => checkEndpoint("https://other.invalid/Q"));
});
test("signed Stripe events handle reversed order, duplicates, cancellation and entitlement sharing", async () => {
  const { a, b } = await duo();
  const { url } = await act(a, { action: "checkout" });
  const client_reference_id = new URL(url!).searchParams.get(
    "client_reference_id",
  );
  const stripe = new Stripe("unused");
  const emit = async (type: string, object: object) => {
    const payload = JSON.stringify({
      type,
      created: Math.floor(Date.now() / 1000),
      data: { object },
    });
    const sig = stripe.webhooks.generateTestHeaderString({
      payload,
      secret: env.STRIPE_SECRET,
    });
    await webhook(db, env, payload, sig);
  };
  await assert.rejects(webhook(db, env, "{}", "invalid"), /signature/);
  const price = { id: env.STRIPE_PRICE },
    subscription = "sub_test";
  const session = {
    payment_link: env.STRIPE_LINK_ID,
    subscription,
    mode: "subscription",
    payment_status: "paid",
    client_reference_id,
  };
  const invoice = {
    parent: { subscription_details: { subscription } },
    lines: {
      data: [
        {
          pricing: { price_details: { price: price.id } },
          period: { end: Math.floor(Date.now() / 1000) + 2678400 },
        },
      ],
    },
  };
  await emit("invoice.paid", invoice);
  await emit("checkout.session.completed", {
    ...session,
    payment_link: "other",
  });
  assert.equal(await active(db, a.uid), false);
  await emit("checkout.session.completed", session);
  await emit("checkout.session.completed", session);
  assert.equal((await state(a))!.owner, true);
  assert.equal((await state(b))!.plus, true);
  assert.equal((await state(b))!.portal, undefined);
  await assert.rejects(act(b, { action: "checkout" }), /paired/);
  await emit("customer.subscription.deleted", {
    id: subscription,
    status: "canceled",
    items: { data: [{ price }] },
  });
  await emit("invoice.paid", invoice);
  assert.equal((await state(a))!.plus, false);
});
