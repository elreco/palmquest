import { useState, lazy, Suspense } from "react";
import {
  Camera,
  Plus,
  X,
  MapPin,
  Send,
  Navigation,
  Check,
  Gift,
  Timer,
  Image as ImageIcon,
  LockKeyhole,
  Star,
  Clock3,
} from "lucide-react";
import { Art, Dialog, Photo, photoUrl } from "./ui";
import { localize, template, useLang, type Key } from "./locale";
import type { Quest, Place, Snapshot } from "./model";
export const QuestMap = lazy(() => import("./Map"));
export type Run = (
  a: Record<string, unknown>,
  success?: (result: any) => void,
) => Promise<void>;
type Details = { s: Snapshot; close: () => void; run: Run; busy: boolean };
export function Builder({
  s,
  close,
  run,
  busy,
  showPlus,
}: Details & { showPlus: () => void }) {
  const { t, l, templates } = useLang();
  const [selected, S] = useState<number | undefined>(),
    [art, A] = useState(0),
    [title, T] = useState(""),
    [notes, N] = useState(""),
    [goals, G] = useState([""]),
    [xp, P] = useState(150),
    [reward, R] = useState(""),
    [mode, M] = useState<Quest["mode"]>("auto"),
    [due, D] = useState(""),
    [place, L] = useState<Place>(),
    [map, F] = useState(false);
  function preset(i: number) {
    if (i >= 3 && !s.plus) {
      showPlus();
      return;
    }
    if (selected === i) {
      S(undefined);
      T("");
      N("");
      G([""]);
      R("");
      return;
    }
    const a = template(i, l);
    S(i);
    A(i);
    T(a.title);
    N(a.notes);
    G(a.goals);
    R(a.reward);
    P(a.xp);
    M(a.mode);
  }
  const edit = () => S(undefined);
  return (
    <Dialog wide close={close} title={t("create")}>
      <form
        className="stack editor"
        onSubmit={(e) => {
          e.preventDefault();
          const quest = {
            title,
            notes,
            goals: goals.map((v) => v.trim()).filter(Boolean),
            reward,
            art,
            mode,
            xp,
            place,
            template: selected,
            due: due ? new Date(due).valueOf() : undefined,
          };
          run({ action: "create", quest }, close);
        }}
      >
        <div>
          <h4>{t("idea")}</h4>
          <div className="presets">
            {templates.map((v, i) => (
              <button
                key={i}
                type="button"
                aria-label={v[0]}
                title={v[0]}
                className={selected === i ? "sel" : ""}
                onClick={() => preset(i)}
              >
                <Art art={i} />
                {i >= 3 && !s.plus && <LockKeyhole />}
              </button>
            ))}
          </div>
        </div>
        <label>
          {t("title")}
          <input
            autoComplete="off"
            maxLength={72}
            required
            value={title}
            onChange={(e) => {
              edit();
              T(e.target.value);
            }}
            placeholder={templates[0][0]}
          />
        </label>
        <label>
          {t("description")} <small>{t("optional")}</small>
          <textarea
            maxLength={400}
            rows={2}
            value={notes}
            onChange={(e) => {
              edit();
              N(e.target.value);
            }}
          />
        </label>
        <div className="stack tight">
          <h4>{t("objectives")}</h4>
          {goals.map((goal, i) => (
            <div className="row item" key={i}>
              <span>{i + 1}</span>
              <input
                aria-label={t("goal") + " " + (i + 1)}
                value={goal}
                required
                maxLength={110}
                onChange={(e) => {
                  edit();
                  G(goals.map((v, j) => (i === j ? e.target.value : v)));
                }}
              />
              {goals.length > 1 && (
                <button
                  type="button"
                  className="icon"
                  aria-label={t("remove")}
                  onClick={() => {
                    edit();
                    G(goals.filter((_, j) => j !== i));
                  }}
                >
                  <X />
                </button>
              )}
            </div>
          ))}
          {goals.length < 8 && (
            <button
              type="button"
              className="link"
              onClick={() => {
                edit();
                G([...goals, ""]);
              }}
            >
              <Plus />
              {t("addGoal")}
            </button>
          )}
        </div>
        <div className="row item">
          <label>
            {t("reward")}
            <input
              required
              maxLength={110}
              value={reward}
              onChange={(e) => {
                edit();
                R(e.target.value);
              }}
              placeholder={templates[0][4]}
            />
          </label>
          <label className="xpPick">
            XP
            <input
              type="number"
              min={10}
              max={500}
              required
              value={xp || ""}
              onChange={(e) => P(+e.target.value)}
            />
          </label>
        </div>
        <div>
          <h4>{t("verification")}</h4>
          <div className="choices">
            {(["auto", "confirm", "photo"] as const).map((m) => (
              <button
                type="button"
                aria-pressed={mode === m}
                key={m}
                onClick={() => M(m)}
              >
                {t(m)}
              </button>
            ))}
          </div>
          <small>
            {t(
              mode === "auto"
                ? "pAuto"
                : mode === "confirm"
                  ? "pConfirm"
                  : "pPhoto",
            )}
          </small>
        </div>
        <label>
          {t("deadline")} <small>{t("optional")}</small>
          <input
            type="datetime-local"
            value={due}
            onChange={(e) => D(e.target.value)}
          />
        </label>
        <div className="row">
          <button className="sub" type="button" onClick={() => F(true)}>
            <MapPin />
            {place ? place.label || t("target") : t("addPin")}
          </button>
          {place && (
            <button
              type="button"
              className="icon"
              aria-label={t("clearPin")}
              onClick={() => L(undefined)}
            >
              <X />
            </button>
          )}
        </div>
        <div>
          <h4>{t("cover")}</h4>
          <div className="covers">
            {templates.map((v, i) => (
              <button
                key={i}
                type="button"
                aria-label={t("cover") + " " + (i + 1)}
                className={art === i ? "sel" : ""}
                onClick={() => A(i)}
              >
                <Art art={i} />
              </button>
            ))}
          </div>
        </div>
        <button
          className="cta"
          type="submit"
          disabled={
            busy ||
            !title.trim() ||
            !reward.trim() ||
            goals.some((v) => !v.trim())
          }
        >
          <Send />
          {t("sendTo", { name: s.other!.name })}
        </button>
      </form>
      {map && (
        <Suspense fallback={<p>{t("loading")}</p>}>
          <QuestMap
            place={place}
            save={(p) => {
              L(p);
              F(false);
            }}
            close={() => F(false)}
          />
        </Suspense>
      )}
    </Dialog>
  );
}
export function Detail({ s, close, run, busy, q }: Details & { q: Quest }) {
  const { t, date } = useLang(),
    [photo, I] = useState(""),
    [warn, W] = useState<Key>();
  const mine = q.from === s.me.id,
    active = ["active", "retry"].includes(q.status),
    final = ["cancelled", "done", "declined"].includes(q.status),
    ready = q.checks.every(Boolean);
  const execute = (action: string, index?: number) =>
    run(
      {
        action,
        id: q.id,
        index,
        photo: action === "finish" ? photo : undefined,
      },
      () => {
        I("");
        W(undefined);
        if (["decline", "redeem", "cancel", "archive"].includes(action))
          close();
      },
    );
  const btn = (key: Key, op: string, style = "cta", disabled = false) => (
    <button
      disabled={busy || disabled}
      className={style}
      onClick={() => execute(op)}
    >
      {t(key)}
    </button>
  );
  return (
    <Dialog title={t("view")} close={close}>
      <div className="stack">
        <div className="brief">
          <Art art={q.art} />
          <div>
            <span className="xp">+{q.xp} XP</span>
            <h2>{q.title}</h2>
            <small>{t(mine ? "sent" : "from", { name: s.other!.name })}</small>
          </div>
        </div>
        <div className="row">
          <b className={"status " + q.status}>{t(q.status)}</b>
          <small>
            {t("verification")} · {t(q.mode)}
          </small>
        </div>
        {q.notes && <p className="notes">{q.notes}</p>}
        {q.due && (
          <div className="meta">
            <Clock3 />
            {t("due", { date: date(q.due) })}
          </div>
        )}
        {q.place && (
          <a
            className="pinrow"
            href={
              "https://www.google.com/maps/dir/?api=1&destination=" +
              q.place.lat +
              "," +
              q.place.lng
            }
            target="_blank"
            rel="noreferrer"
          >
            <MapPin />
            <span>{q.place.label || t("target")}</span>
            <Navigation />
            {t("route")}
          </a>
        )}
        <div className="stack tight">
          <h4>{t("objectives")}</h4>
          {q.goals.map((g, i) => (
            <button
              className={"task " + (q.checks[i] ? "checked" : "")}
              type="button"
              key={i}
              role="checkbox"
              aria-checked={q.checks[i]}
              disabled={busy || mine || !active}
              onClick={() => execute("toggle", i)}
            >
              <span>{q.checks[i] && <Check />}</span>
              {g}
            </button>
          ))}
        </div>
        <div className="prize">
          <Gift />
          <div>
            <small>{t("reward")}</small>
            <strong>{q.reward}</strong>
          </div>
        </div>
        {q.status === "done" && (
          <div className="win">
            <Star fill="currentColor" />
            <h2>{t("complete")}</h2>
            {!mine && t("completeText", { xp: q.xp })}
          </div>
        )}
        {q.proof && (
          <>
            <img className="photo" src={photoUrl(q.proof)} alt={t("proof")} />
            <small>{t("photoNote")}</small>
          </>
        )}
        {!mine && q.status === "new" && (
          <div className="row fill">
            {btn("decline", "decline", "sub")}
            {btn("accept", "accept")}
          </div>
        )}
        {!mine && active && (
          <>
            {!ready && <small>{t("completeChecks")}</small>}
            {ready && q.mode === "photo" && (
              <>
                <small>{t("photoNote")}</small>
                <Photo image={photo} set={I} />
              </>
            )}
            {btn(
              q.mode === "auto" ? "finish" : "submit",
              "finish",
              "cta",
              !ready || (q.mode === "photo" && !photo),
            )}
            {btn("decline", "decline", "ghost")}
          </>
        )}
        {q.status === "review" &&
          (mine ? (
            <div className="row fill">
              {btn("again", "retry", "sub")}
              {btn("approve", "approve")}
            </div>
          ) : (
            <>{btn("withdraw", "withdraw", "sub")}</>
          ))}
        {!final &&
          ((mine && q.status !== "review") ||
            (!mine && q.status === "review")) && (
            <p className="meta">
              <Timer />
              {t("waiting", { name: s.other!.name })}
            </p>
          )}
        {mine && !final && (
          <button className="ghost" onClick={() => W("cancelQuest")}>
            {t("cancelQuest")}
          </button>
        )}
        {q.redeemed && (
          <b className="meta">
            <Check />
            {t("used")}
          </b>
        )}
        {!mine && q.status === "done" && !q.redeemed && (
          <button className="cta" onClick={() => W("redeemConfirm")}>
            {t("claim")}
          </button>
        )}
        {final && (q.status !== "done" || q.redeemed) && (
          <button className="ghost" onClick={() => W("deleteWarning")}>
            {t("deleteHistory")}
          </button>
        )}
        {warn && (
          <Dialog title={t("sure")} close={() => W(undefined)}>
            <p>{t(warn)}</p>
            {btn(
              "sure",
              warn === "cancelQuest"
                ? "cancel"
                : warn === "deleteWarning"
                  ? "archive"
                  : "redeem",
            )}
          </Dialog>
        )}
      </div>
    </Dialog>
  );
}
