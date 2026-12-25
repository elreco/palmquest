import { createRoot } from "react-dom/client";
import { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import {
  Link2,
  UserRoundPlus,
  Check,
  Users,
  Settings,
  LockKeyhole,
  X,
} from "lucide-react";
import "@fontsource-variable/dm-sans";
import "@fontsource/anton/latin.css";
import "@fontsource/yellowtail/latin.css";
import "./styles.css";
import { type Snapshot, type Locale } from "./model";
import { Language, i18n, type Key } from "./locale";
import { Board, Account, Premium } from "./board";
import Home from "./home";
import { pictures, sample, simulate } from "./preview";
import { Logo, CopyText, LanguageSelect, AvatarPick, Dialog } from "./ui";
import { type Run } from "./quests";

const invite = location.hash.match(/^#join=([a-f0-9]{32})$/)?.[1];
if (invite) {
  sessionStorage.setItem("invite", invite);
  history.replaceState(null, "", "/?play");
}
const query = new URLSearchParams(location.search);
const localLang = (): Locale =>
  query.get("lang") === "fr"
    ? "fr"
    : query.get("lang") === "en"
      ? "en"
      : localStorage.getItem("pq_lang") === "fr"
        ? "fr"
        : "en";
let entered =
  query.has("play") ||
  !!sessionStorage.getItem("invite") ||
  query.has("paid") ||
  matchMedia("(display-mode: standalone)").matches;
type Session = {
  snapshot: Snapshot | null;
  platform: boolean;
  identified: boolean;
};
async function request(payload?: Record<string, unknown>) {
  let res: Response;
  try {
    res = await fetch(payload ? "/api/play" : "/api/state", {
      cache: "no-store",
      ...(payload && {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }),
      signal: AbortSignal.timeout(22000),
    });
  } catch {
    throw Error("offline");
  }
  if (!res.headers.get("content-type")?.includes("application/json"))
    throw Error("authError");
  const data = await res.json();
  if (!res.ok) throw Error(data.error || "error");
  return data;
}
function App() {
  const [session, U] = useState<Session>(),
    [playing, Go] = useState(entered),
    [demo, H] = useState<Snapshot | null>(() =>
      query.has("demo")
        ? sample(
            localLang(),
            Math.min(
              5,
              Math.max(0, parseInt(query.get("demo") || "0", 10) || 0),
            ),
          )
        : null,
    );
  const [err, E] = useState<Key>(),
    [toast, Y] = useState<Key>(),
    [lang, L] = useState<Locale>(localLang),
    [busy, B] = useState(false),
    [name, N] = useState(""),
    [avatar, A] = useState(0),
    [login, J] = useState(false),
    [secret, K] = useState(""),
    [recovery, R] = useState(""),
    [token, V] = useState(sessionStorage.getItem("invite") || ""),
    [url, I] = useState(""),
    [settings, Z] = useState(false),
    [peer, P] = useState(""),
    [manual, M] = useState(false);
  const s = demo ?? session?.snapshot,
    l = s?.me.lang ?? lang,
    { t } = i18n(l),
    lock = useRef(false),
    seq = useRef(0);
  const [portal, port] = useState<Element>(document.body);
  const tokenOnly = token.split("#join=").at(-1)?.trim();
  function message(k: Key) {
    port(
      Array.from(document.querySelectorAll("dialog[open]"))
        .at(-1)
        ?.querySelector(".pane") ?? document.body,
    );
    Y(k);
  }
  async function sync() {
    const rev = ++seq.current;
    try {
      const data: Session = await request();
      if (seq.current !== rev) return;
      U(data);
      E(undefined);
      if (data.snapshot?.room) {
        sessionStorage.removeItem("invite");
        V("");
        P("");
        I("");
      }
    } catch (e) {
      if (seq.current === rev) E((e as Error).message as Key);
    }
  }
  useEffect(() => {
    if (demo) return;
    void sync();
    const refresh = () => {
      if (!document.hidden && !lock.current && playing) void sync();
    };
    const timer = setInterval(refresh, 12500);
    window.addEventListener("focus", refresh);
    window.addEventListener("online", refresh);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("online", refresh);
    };
  }, [!!demo, playing]);
  useEffect(() => {
    if (
      !demo &&
      session?.snapshot &&
      !session.snapshot.room &&
      tokenOnly?.length === 32
    ) {
      let abort = false;
      request({ action: "peek", token: tokenOnly })
        .then((x) => {
          if (!abort) P(x.name);
        })
        .catch(() => {
          if (!abort) {
            P("");
            M(true);
            message("badInvite");
          }
        });
      return () => {
        abort = true;
      };
    }
  }, [tokenOnly, !!session?.snapshot, !!session?.snapshot?.room, !!demo]);
  useEffect(() => {
    document.documentElement.lang = l;
    document.title = t("pageTitle");
    document.documentElement.dataset.theme = String(s?.plus ? s.me.theme : 0);
    if (!demo) {
      localStorage.setItem("pq_lang", l);
      if ("caches" in window)
        caches
          .open("pq-language")
          .then((c) =>
            c.put(
              "/pref",
              new Response(t("updateNotice"), { headers: { lang: l } }),
            ),
          )
          .catch(() => {});
    }
  }, [l, !!demo, s?.me.theme, s?.plus]);
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => Y(undefined), 4200);
    return () => clearTimeout(id);
  }, [toast]);
  useEffect(() => {
    if (query.has("paid")) {
      message("waitPay");
      history.replaceState(null, "", "/?play");
    }
  }, []);
  const run: Run = async (a, success) => {
    if (lock.current) return;
    lock.current = true;
    B(true);
    seq.current++;
    try {
      if (demo) {
        H(simulate(demo, a));
        success?.({});
      } else {
        const reply = await request(a);
        if (a.action === "register" && reply.secret) R(reply.secret);
        if (a.action === "delete" || a.action === "signout") {
          U(undefined);
          N("");
          K("");
          Z(false);
          Go(false);
          sessionStorage.removeItem("invite");
          V("");
          history.replaceState(null, "", "/");
        }
        await sync();
        success?.(reply);
      }
    } catch (e) {
      const code = (e as Error).message;
      message(code as Key);
      if (code === "stale") await sync();
    } finally {
      lock.current = false;
      B(false);
    }
  };
  function setLang(x: Locale) {
    if (!s) L(x);
    else run({ ...s.me, action: "profile", lang: x });
  }
  function home() {
    H(null);
    pictures.clear();
    Go(false);
    J(false);
    Z(false);
    history.replaceState(null, "", "/");
    window.scrollTo(0, 0);
  }
  function exit() {
    if (demo) home();
    else if (session?.platform) {
      sessionStorage.removeItem("invite");
      location.assign("/signout-with-chatgpt?return_to=/");
    } else void run({ action: "signout" });
  }
  const props = s
    ? { s, run, busy, lang: setLang, demo: !!demo, exit, toast: message }
    : null;
  const isPlay = playing || demo;
  function play() {
    Go(true);
    history.replaceState(null, "", "/?play");
    window.scrollTo(0, 0);
  }
  return (
    <Language.Provider value={l}>
      {!isPlay ? (
        <Home
          start={play}
          lang={setLang}
          connected={!!s}
          demo={(i) => {
            H(sample(l, i));
            window.scrollTo(0, 0);
          }}
        />
      ) : s?.room && props ? (
        <Board key={s.me.id} {...props} />
      ) : (
        <div className="entry">
          <div className="poster" />
          <nav className="top wrap">
            <Logo back={home} />
            <LanguageSelect onChange={setLang} />
          </nav>
          <div className="entryCard stack">
            {!session ? (
              <>
                <h2>{t(err || "loading")}</h2>
                {err && (
                  <button className="cta" onClick={sync}>
                    {t("retryNow")}
                  </button>
                )}
              </>
            ) : !s ? (
              session.platform && !session.identified ? (
                <>
                  <h2>{t(token ? "joinTitle" : "connect")}</h2>
                  <p>{t(token ? "joinText" : "signIntro")}</p>
                  <a
                    className="cta"
                    target="_top"
                    href="/signin-with-chatgpt?return_to=%2F%3Fplay"
                  >
                    {t("login")}
                  </a>
                  <button className="ghost" onClick={home}>
                    {t("back")}
                  </button>
                </>
              ) : login ? (
                <form
                  className="stack"
                  onSubmit={(e) => {
                    e.preventDefault();
                    run({ action: "login", secret }, () => {
                      K("");
                      J(false);
                    });
                  }}
                >
                  <h2>{t("signin")}</h2>
                  <label>
                    {t("code")}
                    <input
                      required
                      type="password"
                      autoComplete="current-password"
                      value={secret}
                      onChange={(e) => K(e.target.value)}
                    />
                  </label>
                  <button className="cta" disabled={busy}>
                    {t("signin")}
                  </button>
                  <button
                    type="button"
                    className="ghost"
                    onClick={() => J(false)}
                  >
                    {t("back")}
                  </button>
                </form>
              ) : (
                <form
                  className="stack"
                  onSubmit={(e) => {
                    e.preventDefault();
                    run({ action: "register", name, avatar, lang: l });
                  }}
                >
                  <h2>{t(token ? "joinTitle" : "connect")}</h2>
                  <p>{t("guestProfile")}</p>
                  <label>
                    {t("nickname")}
                    <input
                      placeholder="Sam"
                      maxLength={28}
                      autoComplete="nickname"
                      value={name}
                      onChange={(e) => N(e.target.value)}
                      required
                    />
                  </label>
                  <AvatarPick n={avatar} pick={A} />
                  <button className="cta" disabled={busy || !name.trim()}>
                    <Check />
                    {t("continue")}
                  </button>
                  {!session.platform && (
                    <button
                      type="button"
                      className="ghost"
                      onClick={() => J(true)}
                    >
                      <LockKeyhole />
                      {t("already")}
                    </button>
                  )}
                </form>
              )
            ) : recovery ? (
              <>
                <h2>{t("mykey")}</h2>
                <p>{t("keyDesc")}</p>
                <CopyText text={recovery} />
                <button className="cta" onClick={() => R("")}>
                  {t("saved")}
                </button>
              </>
            ) : (
              <>
                <div className="row spread">
                  <span className="tagline">
                    {t("welcome", { name: s.me.name })}
                  </span>
                  <button
                    aria-label={t("profileSettings")}
                    className="icon"
                    onClick={() => Z(true)}
                  >
                    <Settings />
                  </button>
                </div>
                {peer && token ? (
                  <>
                    <h2>{t("joinWith", { name: peer })}</h2>
                    <p>{t("sendConfirm", { name: peer })}</p>
                    <button
                      className="cta"
                      disabled={busy}
                      onClick={() => run({ action: "join", token: tokenOnly })}
                    >
                      <Users />
                      {t("join")}
                    </button>
                    <button
                      className="ghost"
                      onClick={() => {
                        P("");
                        V("");
                        sessionStorage.removeItem("invite");
                      }}
                    >
                      {t("decline")}
                    </button>
                  </>
                ) : (
                  <>
                    <h2>{t("started")}</h2>
                    <p>{t("inviteDesc")}</p>
                    {url && <CopyText text={url} share />}
                    <button
                      className="cta"
                      disabled={busy}
                      onClick={() =>
                        run({ action: "invite" }, (x) =>
                          I(location.origin + "/#join=" + x.token),
                        )
                      }
                    >
                      <UserRoundPlus />
                      {t(url ? "newLink" : "invite")}
                    </button>
                    {url && (
                      <button
                        className="ghost"
                        onClick={() => run({ action: "revoke" }, () => I(""))}
                      >
                        {t("revoke")}
                      </button>
                    )}
                    <button className="sub" onClick={() => M(!manual)}>
                      <Link2 />
                      {t("incoming")}
                    </button>
                    {manual && (
                      <input
                        aria-label={t("paste")}
                        placeholder={t("paste")}
                        value={token}
                        onChange={(e) => {
                          P("");
                          V(e.target.value);
                        }}
                      />
                    )}
                  </>
                )}
                {settings && props && (
                  <Dialog close={() => Z(false)} title={t("profile")}>
                    <Account {...props} />
                    {s.owner && <Premium {...props} />}
                  </Dialog>
                )}
              </>
            )}
          </div>
        </div>
      )}
      {err && session && !demo && (
        <button className="errorbar" onClick={sync}>
          {t(err)} · {t("retryNow")}
        </button>
      )}
      {toast &&
        createPortal(
          <div role="status" className="toast" onClick={() => Y(undefined)}>
            {t(toast)}
            <X />
          </div>,
          portal.isConnected ? portal : document.body,
        )}
    </Language.Provider>
  );
}
if ("serviceWorker" in navigator && import.meta.env.PROD)
  navigator.serviceWorker.register("/sw.js").catch(() => {});
createRoot(document.getElementById("root")!).render(<App />);
