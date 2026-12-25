export type Locale = "en" | "fr";
export type Profile = {
  id: string;
  name: string;
  avatar: number;
  lang: Locale;
  theme: number;
};
export type Place = { lat: number; lng: number; label: string };
export type Quest = {
  id: string;
  from: string;
  title: string;
  notes: string;
  goals: string[];
  reward: string;
  xp: number;
  art: number;
  mode: "auto" | "confirm" | "photo";
  place?: Place;
  created: number;
  status:
    "new" | "active" | "review" | "retry" | "done" | "declined" | "cancelled";
  checks: boolean[];
  proof?: string;
  until?: number;
  done?: number;
  redeemed?: number;
  template?: number;
  due?: number;
};
export type Memory = {
  id: string;
  caption: string;
  by: string;
  created: number;
};
export type Room = {
  id: string;
  members: string[];
  quests: Quest[];
  memories: Memory[];
};
export type Snapshot = {
  me: Profile;
  other?: Profile;
  room?: Room;
  plus: boolean;
  billing: boolean;
  owner: boolean;
  portal?: string;
  pushKey?: string;
  alerts?: boolean;
};
export type Operation =
  | "accept"
  | "decline"
  | "cancel"
  | "toggle"
  | "finish"
  | "approve"
  | "retry"
  | "withdraw"
  | "redeem";
export const WEEK = 7 * 86400000;
export function transition(
  input: Quest,
  actor: string,
  op: Operation,
  index?: number,
  proof?: string,
  now = Date.now(),
): Quest {
  const q = structuredClone(input);
  const mine = q.from === actor;
  const running = q.status === "active" || q.status === "retry";
  if (q.status === "review" && q.until && q.until <= now) {
    q.status = "retry";
    delete q.proof;
    delete q.until;
  }
  if (
    mine &&
    op === "cancel" &&
    ["new", "active", "retry", "review"].includes(q.status)
  )
    q.status = "cancelled";
  else if (!mine && op === "accept" && q.status === "new") q.status = "active";
  else if (!mine && op === "decline" && (q.status === "new" || running))
    q.status = "declined";
  else if (
    !mine &&
    running &&
    op === "toggle" &&
    index !== undefined &&
    Number.isInteger(index) &&
    index >= 0 &&
    index < q.goals.length
  )
    q.checks[index] = !q.checks[index];
  else if (!mine && running && op === "finish" && q.checks.every(Boolean)) {
    if (q.mode === "photo") {
      if (!proof) throw Error("photoRequired");
      q.proof = proof;
      q.until = now + WEEK;
    }
    q.status = q.mode === "auto" ? "done" : "review";
  } else if (mine && op === "approve" && q.status === "review")
    q.status = "done";
  else if (mine && op === "retry" && q.status === "review") q.status = "retry";
  else if (!mine && op === "withdraw" && q.status === "review")
    q.status = "active";
  else if (!mine && op === "redeem" && q.status === "done" && !q.redeemed)
    q.redeemed = now;
  else throw Error("stale");
  if (q.status === "done" && !q.done) q.done = now;
  if (q.status !== "review") {
    delete q.proof;
    delete q.until;
  }
  return q;
}
export function expire(room: Room, now = Date.now()) {
  for (const q of room.quests)
    if (q.status === "review" && q.until && now >= q.until) {
      q.status = "retry";
      delete q.proof;
      delete q.until;
    }
  return room;
}
export function stats(qs: Quest[], id?: string) {
  const done = qs.filter((q) => q.status === "done" && q.from !== id);
  const xp = done.reduce((a, q) => a + q.xp, 0);
  return {
    done: done.length,
    xp,
    level: Math.floor(xp / 500) + 1,
    progress: xp % 500,
  };
}
