import {
  transition,
  type Operation,
  type Quest,
  type Locale,
  type Profile,
  type Snapshot,
} from "./model";
import { template } from "./locale";
export const pictures = new Map<string, string>();
export function sample(lang: Locale, start = 0): Snapshot {
  pictures.clear();
  const me = { id: "a", name: "Sam", avatar: 0, lang, theme: 0 },
    other = { id: "b", name: "Lou", avatar: 1, lang, theme: 0 };
  const places = [
    ["Ocean Drive", 25.777, -80.131],
    ["Lummus Park", 25.7781, -80.1305],
    ["Miami Beach", 25.781, -80.134],
    ["South Pointe", 25.765, -80.135],
    ["Collins Ave", 25.787, -80.13],
    ["Marina", 25.771, -80.14],
  ];
  const ids = [...new Set([start, 1, 2, 3, 4, 0, 5])].slice(0, 5);
  const quests: Quest[] = ids.map((n, i) => ({
    ...template(n, lang),
    id: "quest-" + n,
    from: i === 2 ? "a" : "b",
    checks: i === 4 ? [true, true] : i === 1 ? [true, false] : [false, false],
    status: i === 4 ? "done" : i === 1 ? "active" : "new",
    created: Date.now() - i * 86400000,
    ...(i === 4 ? { done: Date.now() - 1000000 } : {}),
    place: {
      label: String(places[n][0]),
      lat: +places[n][1],
      lng: +places[n][2],
    },
  }));
  return {
    me,
    other,
    plus: true,
    owner: false,
    billing: false,
    room: { id: "demo", members: ["a", "b"], quests, memories: [] },
  };
}
export function simulate(s: Snapshot, a: any) {
  const v = structuredClone(s),
    room = v.room!,
    id = crypto.randomUUID();
  if (a.action === "switch") {
    [v.me, v.other] = [v.other!, v.me];
  } else if (a.action === "profile") {
    const { name, avatar, lang, theme } = a;
    v.me = { ...v.me, name, avatar, lang, theme };
  } else if (a.action === "create")
    room.quests.unshift({
      ...a.quest,
      created: Date.now(),
      id,
      from: s.me.id,
      status: "new",
      checks: a.quest.goals.map(() => false),
    });
  else if (a.action === "memory") {
    pictures.set(id, a.photo);
    room.memories.unshift({
      id,
      caption: a.caption,
      by: v.me.id,
      created: Date.now(),
    });
  } else if (a.action === "removeMemory") {
    pictures.delete(a.id);
    room.memories = room.memories.filter((p) => p.id !== a.id);
  } else if (a.action === "archive")
    room.quests = room.quests.filter((q) => q.id !== a.id);
  else {
    const i = room.quests.findIndex((q) => q.id === a.id),
      q = room.quests[i];
    const next = transition(
      q,
      v.me.id,
      a.action as Operation,
      a.index,
      a.photo ? id : undefined,
    );
    if (q.proof && !next.proof) pictures.delete(q.proof);
    if (a.photo) pictures.set(id, a.photo);
    room.quests[i] = next;
  }
  return v;
}
