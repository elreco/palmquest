import { Suspense, useState, useEffect } from "react";
import {
  Plus,
  Gift,
  Map,
  MapPin,
  UserRound,
  Check,
  Crown,
  Camera,
  Star,
  Radio,
  LogOut,
  Compass,
  LockKeyhole,
  Bell,
  ChevronRight,
  Ticket,
  Trash2,
  SlidersHorizontal,
  Heart,
  Image,
  Repeat2,
} from "lucide-react";
import {
  Art,
  Face,
  AvatarPick,
  Dialog,
  Photo,
  Install,
  photoUrl,
  Logo,
  LanguageSelect,
  repo,
} from "./ui";
import { useLang, localize, type Key } from "./locale";
import {
  stats,
  type Snapshot,
  type Locale,
  type Profile,
  type Quest,
} from "./model";
import { Builder, Detail, type Run, QuestMap } from "./quests";
type Props = {
  s: Snapshot;
  demo: boolean;
  run: Run;
  busy: boolean;
  lang: (l: Locale) => void;
  exit: () => void;
  toast: (k: Key) => void;
};
type Tab = "missions" | "map" | "rewards" | "profile";
export function Account({ s, run, exit, demo, toast, busy }: Props) {
  const { t, l } = useLang(),
    [n, N] = useState(s.me.name),
    [av, A] = useState(s.me.avatar),
    [theme, T] = useState(s.plus ? s.me.theme : 0);
  const [confirm, C] = useState<"leave" | "erase">();
  const [notifying, B] = useState(false);
  const [enabled, E] = useState(false);
  useEffect(() => {
    if ("serviceWorker" in navigator && "PushManager" in window)
      navigator.serviceWorker
        .getRegistration()
        .then((a) => a?.pushManager.getSubscription())
        .then((sub) => E(!!sub && !!s.alerts))
        .catch(() => {});
  }, [s.alerts]);
  async function toggle() {
    if (!s.pushKey || demo) return toast("noPush");
    if (!(
      "serviceWorker" in navigator &&
      "Notification" in window &&
      "PushManager" in window
    ))
      return toast("pushError");
    B(true);
    try {
      if (!enabled && (await Notification.requestPermission()) !== "granted")
        throw Error();
      const reg = await navigator.serviceWorker.getRegistration();
      if (!reg) throw Error();
      let sub = await reg.pushManager.getSubscription();
      if (enabled) {
        await sub?.unsubscribe();
        sub = null;
      } else if (!sub)
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: s.pushKey,
        });
      await run({ action: "alerts", sub: sub?.toJSON() || null }, () =>
        E(!!sub),
      );
    } catch {
      toast("pushError");
    } finally {
      B(false);
    }
  }
  return (
    <div className="settings stack">
      <h3>{t("profileSettings")}</h3>
      <label>
        {t("profileName")}
        <input maxLength={28} value={n} onChange={(e) => N(e.target.value)} />
      </label>
      <AvatarPick n={av} pick={A} />
      {s.plus && (
        <>
          <h4>{t("theme")}</h4>
          <div className="choices">
            {(["sun", "ocean", "candy"] as const).map((themeName, i) => (
              <button key={i} aria-pressed={i === theme} onClick={() => T(i)}>
                {t(themeName)}
              </button>
            ))}
          </div>
        </>
      )}
      <button
        className="cta"
        disabled={busy || !n.trim()}
        onClick={() =>
          run({ action: "profile", name: n, avatar: av, lang: l, theme }, () =>
            toast("savedMessage"),
          )
        }
      >
        <Check />
        {t("save")}
      </button>
      {!demo && (
        <>
          <div className="row spread">
            <h4>
              <Bell />
              {t("alerts")}
            </h4>
            <button className="sub" disabled={notifying} onClick={toggle}>
              {t(enabled ? "disable" : "enable")}
            </button>
          </div>
          <small>{t("alertTip")}</small>
          <Install />
          <div className="row">
            <button onClick={exit} className="ghost">
              <LogOut />
              {t("logout")}
            </button>
            {s.room && (
              <button className="ghost" onClick={() => C("leave")}>
                {t("leave")}
              </button>
            )}
            <button className="danger" onClick={() => C("erase")}>
              {t("erase")}
            </button>
          </div>
        </>
      )}
      {confirm && (
        <Dialog title={t(confirm)} close={() => C(undefined)}>
          <p>{t(confirm === "leave" ? "leaveWarning" : "eraseWarning")}</p>
          <button
            disabled={busy}
            className="cta"
            onClick={() =>
              run({ action: confirm === "leave" ? "leave" : "delete" }, () =>
                C(undefined),
              )
            }
          >
            {t("sure")}
          </button>
        </Dialog>
      )}
      <a className="muted" href={repo}>
        {t("source")} · AGPL-3.0
      </a>
    </div>
  );
}
export function Premium({ s, run, busy }: Pick<Props, "s" | "run" | "busy">) {
  const { t, price } = useLang();
  return (
    <div className="stack premium">
      <h3>
        <Crown />
        {t("plus")}
      </h3>
      <div className="row covers">
        {[3, 4, 5].map((i) => (
          <Art key={i} art={i} />
        ))}
      </div>
      <div>
        {(["proThemes", "proMissions", "proGallery"] as const).map((v) => (
          <div key={v} className="meta">
            <Check />
            {t(v)}
          </div>
        ))}
      </div>
      {s.plus ? (
        <>
          <strong>{t("included")}</strong>
          {s.portal ? (
            <a href={s.portal} rel="noreferrer" className="sub">
              {t("manage")}
            </a>
          ) : (
            s.billing && <p>{t("partnerPaid")}</p>
          )}
        </>
      ) : (
        <>
          <h3>
            {price} <small>{t("month")}</small>
          </h3>
          <small>
            {t("billingNote")}{" "}
            <a
              href={repo + "/blob/main/TERMS.md"}
              target="_blank"
              rel="noreferrer"
            >
              {t("terms")} ↗
            </a>
          </small>
          {s.billing && s.room ? (
            <button
              disabled={busy}
              className="cta"
              onClick={() =>
                run({ action: "checkout" }, ({ url }) => location.assign(url))
              }
            >
              {t("upgrade")}
            </button>
          ) : (
            <p>{t(s.billing ? "pairFirst" : "unpriced")}</p>
          )}
        </>
      )}
    </div>
  );
}
function Album({ s, run, busy, demo }: Props) {
  const { t, date } = useLang(),
    [adding, A] = useState(false),
    [img, I] = useState(""),
    [caption, C] = useState("");
  const clear = () => {
    I("");
    C("");
    A(false);
  };
  return (
    <div className="stack">
      <div className="row spread">
        <h3>{t("album")}</h3>
        {s.plus && (
          <button className="sub" onClick={() => A(true)}>
            <Image />
            {t("addPhoto")}
          </button>
        )}
      </div>
      <small>{t("albumHelp")}</small>
      <div className="album">
        {s.room!.memories.map((m) => (
          <figure key={m.id}>
            <img
              className="photo"
              src={photoUrl(m.id)}
              loading="lazy"
              alt={m.caption || t("album")}
            />
            <figcaption>
              {m.caption}
              <div className="row spread">
                <small>{date(m.created)}</small>
                <button
                  aria-label={t("remove")}
                  className="icon"
                  onClick={() => {
                    if (window.confirm(t("confirmRemove")))
                      run({ action: "removeMemory", id: m.id });
                  }}
                >
                  <Trash2 />
                </button>
              </div>
            </figcaption>
          </figure>
        ))}
      </div>
      {adding && (
        <Dialog title={t("addPhoto")} close={clear}>
          <div className="stack">
            <Photo image={img} set={I} />
            <input
              aria-label={t("caption")}
              placeholder={t("caption")}
              value={caption}
              maxLength={90}
              onChange={(e) => C(e.target.value)}
            />
            <button
              className="cta"
              disabled={busy || !img}
              onClick={() =>
                run({ action: "memory", photo: img, caption }, clear)
              }
            >
              {t("save")}
            </button>
          </div>
        </Dialog>
      )}
    </div>
  );
}
function Progress({ s }: { s: Snapshot }) {
  const { t, count } = useLang(),
    all = stats(s.room!.quests);
  return (
    <aside className="crew stack">
      <div className="row spread">
        <h3>{t("both")}</h3>
        <Heart fill="currentColor" />
      </div>
      {[s.me, s.other!].map((m) => (
        <div className="row member" key={m.id}>
          <Face n={m.avatar} />
          <strong>{m.name}</strong>
          <b>{stats(s.room!.quests, m.id).xp} XP</b>
        </div>
      ))}
      <div>
        <div className="row spread">
          <strong>
            {t("rank")} {all.level}
          </strong>
          <small>{count(all.done)}</small>
        </div>
        <progress value={all.progress} max={500} />
        <small>
          {t("xpLeft", { xp: 500 - all.progress, level: all.level + 1 })}
        </small>
      </div>
      <h4>{t("star")}</h4>
      {(["rookie", "duoBadge", "master"] as const).map((k, i) => (
        <div
          key={k}
          className={"row badge " + (all.done >= [1, 5, 20][i] ? "earned" : "")}
        >
          {all.done >= [1, 5, 20][i] ? (
            <Star fill="currentColor" />
          ) : (
            <LockKeyhole />
          )}
          {t(k)}
          <small>{[1, 5, 20][i]}</small>
        </div>
      ))}
    </aside>
  );
}
function Card({ q, s, open }: { q: Quest; s: Snapshot; open: () => void }) {
  const { t, date } = useLang();
  return (
    <button className="cardQ" onClick={open}>
      <Art art={q.art} />
      <div className="cardText">
        <div className="row">
          <b className={"status " + q.status}>{t(q.status)}</b>
          <span className="xp">+{q.xp} XP</span>
        </div>
        <h3>{q.title}</h3>
        <div className="smallinfo">
          <span>
            {t(q.from === s.me.id ? "sent" : "from", { name: s.other!.name })}
          </span>
          {q.place && <MapPin />}
          {q.mode === "photo" && <Camera />}
          {q.mode === "confirm" && <Radio />}
          <span>
            {q.checks.filter(Boolean).length}/{q.goals.length}
          </span>
        </div>
        {q.due && <small>{date(q.due)}</small>}
      </div>
      <ChevronRight />
    </button>
  );
}
export function Board(props: Props) {
  const { run, exit, demo, busy, s, lang, toast } = props,
    { t, l, count } = useLang();
  const [tab, T] = useState<Tab>("missions"),
    [filter, F] = useState<"all" | "mine" | "out" | "history">("all"),
    [id, S] = useState(""),
    [create, C] = useState(false),
    [plus, P] = useState(false);
  const qs = s.room!.quests.map((q) => localize(q, l)),
    summary = stats(qs),
    q = qs.find((q) => q.id === id);
  const active = qs.filter((x) =>
    ["new", "active", "retry", "review"].includes(x.status),
  );
  const display =
    filter === "history"
      ? qs.filter((x) => !active.includes(x))
      : active.filter(
          (x) =>
            filter === "all" ||
            (filter === "mine" ? x.from !== s.me.id : x.from === s.me.id),
        );
  const prizes = qs
    .filter((x) => x.from !== s.me.id && x.status === "done")
    .sort((a, b) => Number(!!a.redeemed) - Number(!!b.redeemed));
  const select = (x: Quest) => S(x.id);
  function change(k: Tab) {
    T(k);
    window.scrollTo(0, 0);
  }
  const tabs = [
    ["missions", Compass],
    ["map", Map],
    ["rewards", Gift],
    ["profile", UserRound],
  ] as const;
  return (
    <div className="board">
      <header className="appbar">
        <div className="appWidth row spread">
          <Logo back={() => change("missions")} />
          <nav>
            {tabs.map(([k, Icon]) => (
              <button
                key={k}
                aria-current={tab === k ? "page" : undefined}
                onClick={() => change(k)}
              >
                <Icon />
                {t(k)}
              </button>
            ))}
          </nav>
          <div className="row">
            <LanguageSelect onChange={lang} />
            <button
              aria-label={t("profileSettings")}
              className="player"
              onClick={() => change("profile")}
            >
              <Face n={s.me.avatar} />
            </button>
          </div>
        </div>
      </header>
      <main className="appWidth stack">
        {demo && (
          <div className="demoBar">
            <b>
              {t("demo")} · {s.me.name}
            </b>
            <button
              onClick={() =>
                run({ action: "switch" }, () => {
                  T("missions");
                  F("all");
                })
              }
            >
              <Repeat2 />
              {t("switch", { name: s.other!.name })}
            </button>
            <button onClick={exit}>{t("exit")}</button>
          </div>
        )}
        {tab === "missions" && (
          <div className="banner">
            <span>
              {t("rank")} {summary.level}
              <span> · {summary.xp} XP</span>
            </span>
            <h2>
              {s.me.name} <i>&amp;</i> {s.other!.name}
            </h2>
            <progress max={500} value={summary.progress} />
            <small>{count(summary.done)}</small>
          </div>
        )}
        <div className="row spread mainTitle">
          <h2>
            {t(tab === "missions" ? "log" : tab === "rewards" ? "bag" : tab)}
          </h2>
          {tab !== "profile" && (
            <button className="cta" onClick={() => C(true)}>
              <Plus />
              {t("create")}
            </button>
          )}
        </div>
        {tab === "missions" && (
          <div className="columns">
            <div className="stack">
              <div className="filters">
                {(["all", "mine", "out", "history"] as const).map((k) => (
                  <button
                    key={k}
                    aria-pressed={filter === k}
                    onClick={() => F(k)}
                  >
                    {t(k)}
                  </button>
                ))}
              </div>
              {display.map((x) => (
                <Card s={s} key={x.id} q={x} open={() => select(x)} />
              ))}
              {!display.length && (
                <div className="empty">
                  <Compass />
                  <h3>{t("nothing")}</h3>
                  <p>{t("emptyHint", { name: s.other!.name })}</p>
                  <button className="sub" onClick={() => C(true)}>
                    <Plus />
                    {t("create")}
                  </button>
                </div>
              )}
            </div>
            <div className="stack sidebar">
              <Progress s={s} />
              <button className="sub" onClick={() => P(true)}>
                <Crown />
                {t("plus")}
              </button>
              {demo && <small>{t("demoDesc")}</small>}
            </div>
          </div>
        )}
        {tab === "map" && (
          <>
            <small>{t("noGeo")}</small>
            <Suspense fallback={<p>{t("loading")}</p>}>
              <QuestMap quests={active} select={select} />
            </Suspense>
          </>
        )}
        {tab === "rewards" && (
          <div className="columns">
            <div className="stack">
              {!prizes.length && (
                <div className="empty">
                  <Gift />
                  <h3>{t("noPrizes")}</h3>
                  <p>{t("noPrizesHint")}</p>
                </div>
              )}
              {prizes.map((x) => (
                <button
                  className={"voucher " + (x.redeemed ? "spent" : "")}
                  key={x.id}
                  onClick={() => S(x.id)}
                >
                  <Ticket />
                  <div>
                    <small>{t(x.redeemed ? "used" : "unlocked")}</small>
                    <h3>{x.reward}</h3>
                    <span>{x.title}</span>
                  </div>
                  <ChevronRight />
                </button>
              ))}
            </div>
            <Progress s={s} />
          </div>
        )}
        {tab === "profile" && (
          <div className="columns">
            <div className="stack">
              <Progress s={s} />
              <Account {...props} />
            </div>
            <div className="stack">
              <Premium s={s} run={run} busy={busy} />
              {(s.plus || s.room!.memories.length > 0) && (
                <div className="settings">
                  <Album {...props} />
                </div>
              )}
            </div>
          </div>
        )}
      </main>
      {q && <Detail q={q} s={s} busy={busy} run={run} close={() => S("")} />}
      {create && (
        <Builder
          s={s}
          run={async (a, cb) =>
            run(a, (v) => {
              cb?.(v);
              F("all");
              change("missions");
              toast("questSent");
            })
          }
          busy={busy}
          showPlus={() => P(true)}
          close={() => C(false)}
        />
      )}
      {plus && (
        <Dialog title={t("plus")} close={() => P(false)}>
          <Premium s={s} run={run} busy={busy} />
        </Dialog>
      )}
    </div>
  );
}
