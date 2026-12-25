import { z } from "zod";
import {
  type DB,
  ensure,
  Failure,
  insert,
  remove,
  type Row,
  type Write,
} from "./store";
import {
  expire,
  transition,
  type Quest,
  type Room,
  type Profile,
  type Snapshot,
  type Operation,
} from "../web/model";
import { ready, active, checkout, type BillingEnv } from "./billing";
import {
  type PushEnv,
  type Pictures,
  type Subscription,
  notify,
  checkEndpoint,
  upload,
  forget,
} from "./media";

export type Env = BillingEnv &
  PushEnv & { FREE_PLUS?: string; HEALTH_SECRET?: string };
export type Player = Profile & {
  room?: string;
  invitation?: string;
  push?: Subscription;
};
type Invitation = { createdBy: string };
export type Context = {
  db: DB;
  pics: Pictures;
  env: Env;
  uid: string;
  later: (promise: Promise<unknown>) => void;
};
const name = z.string().trim().min(1).max(28);
const lang = z.enum(["en", "fr"]);
const avatar = z.number().int().min(0).max(7);
const text = (n: number) => z.string().trim().min(1).max(n);
const mission = z.object({
  title: text(72),
  notes: z.string().trim().max(400),
  goals: z.array(text(110)).min(1).max(8),
  reward: text(110),
  xp: z.number().int().min(10).max(500),
  art: z.number().int().min(0).max(5),
  mode: z.enum(["auto", "confirm", "photo"]),
  place: z
    .object({
      lat: z.number().min(-90).max(90),
      lng: z.number().min(-180).max(180),
      label: z.string().trim().max(90),
    })
    .optional(),
  due: z.number().int().min(1).max(8640000000000000).optional(),
  template: z.number().int().min(0).max(5).optional(),
});
export async function digest(text: string) {
  const bytes = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(text),
  );
  return Array.from(new Uint8Array(bytes), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}
export function publicPlayer({
  id,
  name,
  avatar,
  lang,
  theme,
}: Player): Profile {
  return { id, name, avatar, lang, theme };
}
async function group(c: Context, me: Player) {
  const row = me.room ? await c.db.read<Room>("room:" + me.room) : undefined;
  ensure(row && row.data.members.includes(me.id), "noDuo", 403);
  const other = await c.db.read<Player>(
    "user:" + row.data.members.find((i) => i !== me.id),
  );
  ensure(other && other.data.room === me.room, "noDuo", 403);
  expire(row.data);
  return { row, other };
}
async function rights(c: Context, mine: string, peer?: string) {
  const [owner, shared] = await Promise.all([
    active(c.db, mine),
    peer ? active(c.db, peer) : false,
  ]);
  return { plus: owner || shared || c.env.FREE_PLUS === "1", owner };
}
export async function state(c: Context): Promise<Snapshot | null> {
  const row = await c.db.read<Player>("user:" + c.uid);
  if (!row) return null;
  const user = row.data;
  const info = user.room ? await group(c, user) : null;
  const access = await rights(c, user.id, info?.other.data.id);
  return {
    me: publicPlayer(user),
    other: (info && publicPlayer(info.other.data)) || undefined,
    room: info?.row.data,
    ...access,
    billing: ready(c.env),
    portal: access.owner ? c.env.STRIPE_PORTAL : undefined,
    pushKey: c.env.VAPID_PUBLIC,
    alerts: !!user.push,
  };
}
export async function picture(c: Context, id: string) {
  const user = await c.db.read<Player>("user:" + c.uid);
  ensure(user, "login", 401);
  const { row } = await group(c, user.data);
  ensure(
    row.data.quests.some((q) => q.proof === id) ||
      row.data.memories.some((p) => p.id === id),
    "missing",
    404,
  );
  const file = await c.db.read("file:" + id);
  ensure(file && (!file.expires || +file.expires > Date.now()), "missing", 404);
  return c.pics.get(id);
}
export async function act(c: Context, input: unknown) {
  const { uid, db, env, pics } = c;
  const a = z.record(z.string(), z.unknown()).parse(input);
  const key = "user:" + uid;
  if (a.action === "register") {
    const profile = {
      id: uid,
      ...z.object({ name, avatar, lang }).parse(a),
      theme: 0,
    };
    await db.commit(insert<Player>(key, profile));
    return {};
  }
  const user = await db.read<Player>(key);
  ensure(user, "login", 401);
  const me = user.data;
  if (a.action === "profile") {
    const change = z
      .object({ name, avatar, lang, theme: z.number().int().min(0).max(2) })
      .parse(a);
    if (change.theme && change.theme !== me.theme)
      ensure((await state(c))?.plus, "premium", 403);
    Object.assign(me, change);
    await db.commit(user);
    return {};
  }
  if (a.action === "alerts") {
    if (a.sub) {
      const push = z
        .object({
          endpoint: z.string().url().max(1024),
          keys: z.object({ auth: text(64), p256dh: text(180) }),
          expirationTime: z.number().nullable().optional(),
        })
        .parse(a.sub);
      checkEndpoint(push.endpoint);
      me.push = push as Subscription;
    } else delete me.push;
    await db.commit(user);
    return {};
  }
  if (a.action === "invite") {
    ensure(!me.room, "paired");
    const token = crypto.randomUUID().replaceAll("-", ""),
      hash = await digest(token);
    me.invitation = hash;
    await db.commit(
      user,
      insert<Invitation>(
        "invite:" + hash,
        { createdBy: uid },
        Date.now() + 86400000,
      ),
    );
    return { token };
  }
  if (a.action === "revoke") {
    delete me.invitation;
    await db.commit(user);
    return {};
  }
  if (a.action === "join" || a.action === "peek") {
    ensure(!me.room, "paired");
    const hash = await digest(z.string().trim().max(100).parse(a.token));
    const invite = await db.read<Invitation>("invite:" + hash);
    ensure(
      invite &&
        Number(invite.expires) > Date.now() &&
        invite.data.createdBy !== uid,
      "badInvite",
    );
    const host = await db.read<Player>("user:" + invite.data.createdBy);
    ensure(
      host && !host.data.room && host.data.invitation === hash,
      "badInvite",
    );
    if (a.action === "peek") return { name: host.data.name };
    const id = crypto.randomUUID();
    const room = insert<Room>("room:" + id, {
      id,
      members: [host.data.id, uid],
      quests: [],
      memories: [],
    });
    host.data.room = id;
    me.room = id;
    delete me.invitation;
    delete host.data.invitation;
    await db.commit(remove(invite), host, user, room);
    c.later(notify(env, host.data.push));
    return {};
  }
  if (a.action === "leave" || a.action === "delete") {
    if (a.action === "delete")
      ensure(!(await active(db, uid)), "cancelBilling");
    const writes: Write[] = [],
      files: string[] = [];
    if (me.room) {
      const { row, other } = await group(c, me);
      for (const q of row.data.quests) if (q.proof) files.push(q.proof);
      files.push(...row.data.memories.map((m) => m.id));
      delete other.data.room;
      delete me.room;
      writes.push(other, remove(row));
    }
    delete me.invitation;
    writes.push(a.action === "leave" ? user : remove(user));
    await db.commit(...writes);
    for (let i = 0; i < files.length; i += 6)
      await Promise.all(
        files.slice(i, i + 6).map((id) => forget(db, pics, id)),
      );
    return {};
  }
  const { row, other } = await group(c, me);
  const room = row.data;
  const plus = async () => (await rights(c, uid, other.data.id)).plus;
  if (a.action === "checkout") {
    ensure(!(await plus()), "paired");
    return { url: await checkout(db, env, uid, me.lang) };
  }
  let erase: string | undefined;
  const writes: Write[] = [row];
  if (a.action === "create") {
    const fields = mission.parse(a.quest);
    if (fields.template !== undefined)
      ensure(fields.goals.length === 2, "invalid");
    ensure(
      room.quests.length < 1000 &&
        room.quests.filter((q) =>
          ["active", "new", "review", "retry"].includes(q.status),
        ).length < 60,
      "full",
    );
    if ((fields.template ?? 0) > 2) ensure(await plus(), "premium", 403);
    const quest: Quest = {
      ...fields,
      id: crypto.randomUUID(),
      from: uid,
      created: Date.now(),
      status: "new",
      checks: fields.goals.map(() => false),
    };
    room.quests.unshift(quest);
  } else if (a.action === "memory") {
    ensure(room.memories.length < 60, "full");
    ensure(await plus(), "premium", 403);
    const caption = z.string().trim().max(90).parse(a.caption);
    const { id, marker } = await upload(
      db,
      pics,
      text(650000).parse(a.photo),
      true,
    );
    room.memories.unshift({ id, caption, by: uid, created: Date.now() });
    writes.push(marker);
  } else if (a.action === "removeMemory") {
    const idx = room.memories.findIndex((m) => m.id === a.id);
    ensure(idx >= 0, "missing", 404);
    erase = room.memories.splice(idx, 1)[0].id;
  } else {
    const idx = room.quests.findIndex((q) => q.id === a.id);
    ensure(idx >= 0, "missing", 404);
    const old = room.quests[idx];
    if (a.action === "archive") {
      ensure(
        ["done", "declined", "cancelled"].includes(old.status) &&
          (!old.reward || old.status !== "done" || old.redeemed),
        "stale",
      );
      room.quests.splice(idx, 1);
    } else {
      const proof = !!a.photo && a.action === "finish" && old.mode === "photo";
      const updated = transition(
        old,
        uid,
        a.action as Operation,
        a.index as number,
        proof ? "pending" : undefined,
      );
      if (proof) {
        const file = await upload(db, pics, text(650000).parse(a.photo));
        updated.proof = file.id;
        updated.until = file.marker.expires!;
        writes.push(file.marker);
      }
      if (old.proof && !updated.proof) erase = old.proof;
      room.quests[idx] = updated;
    }
  }
  await db.commit(...writes);
  if (erase) await forget(db, pics, erase);
  if (!["toggle", "archive", "removeMemory"].includes(String(a.action)))
    c.later(notify(env, other.data.push));
  return {};
}
