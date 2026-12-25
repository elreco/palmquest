import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Check,
  X,
  Camera,
  Images,
  Copy,
  Share2,
  Globe2,
  Download,
} from "lucide-react";
import { useLang, type Key } from "./locale";
import { pictures } from "./preview";
import type { Locale } from "./model";
export const repo = "https://github.com/elreco/palmquest";
export const photoUrl = (id: string) => pictures.get(id) || "/api/photos/" + id;
export const avatars = ["🌅", "🌴", "🌺", "🐯", "🌊", "🦩", "⚡", "🛼"];
let installEvent: any;
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  installEvent = e;
});
export function Install() {
  const { t } = useLang();
  const [help, set] = useState(false);
  return (
    <>
      <button
        className="ghost"
        onClick={async () => {
          if (installEvent) {
            await installEvent.prompt();
            installEvent = null;
          } else set(true);
        }}
      >
        <Download />
        {t("install")}
      </button>
      {help && (
        <Dialog close={() => set(false)} title={t("install")}>
          <p>{t("ios")}</p>
        </Dialog>
      )}
    </>
  );
}
export function Logo({ back }: { back?: () => void }) {
  return (
    <button
      className="brand"
      aria-label="PalmQuest"
      onClick={back || (() => location.assign("/"))}
    >
      <img alt="" src="/mark.svg" />
      Palm<span>Quest</span>
    </button>
  );
}
export function LanguageSelect({
  onChange,
}: {
  onChange: (l: Locale) => void;
}) {
  const { t, l } = useLang();
  return (
    <label className="lang">
      <Globe2 />
      {l.toUpperCase()}
      <select
        aria-label={t("language")}
        value={l}
        onChange={(e) => onChange(e.target.value as Locale)}
      >
        <option value="en">English</option>
        <option value="fr">Français</option>
      </select>
    </label>
  );
}
export function Art({ art, cls = "" }: { art: number; cls?: string }) {
  return (
    <div
      aria-hidden
      className={"art " + cls}
      style={{
        backgroundPosition: (art % 3) * 50 + "% " + (art < 3 ? 0 : 100) + "%",
      }}
    />
  );
}
export function Face({ n }: { n: number }) {
  return <span className={"face tone" + (n % 4)}>{avatars[n]}</span>;
}
export function AvatarPick({
  n,
  pick,
}: {
  n: number;
  pick: (x: number) => void;
}) {
  const { t } = useLang();
  return (
    <div role="group" aria-label={t("avatar")} className="avatars">
      {avatars.map((emoji, i) => (
        <button
          type="button"
          className={n === i ? "sel" : ""}
          aria-label={emoji}
          aria-pressed={i === n}
          onClick={() => pick(i)}
          key={i}
        >
          <Face n={i} />
        </button>
      ))}
    </div>
  );
}
export function Dialog({
  title,
  children,
  close,
  wide = false,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const { t } = useLang();
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      className={wide ? "wide" : ""}
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="pane">
        <header>
          <h2>{title}</h2>
          <button className="icon" onClick={close} aria-label={t("close")}>
            <X />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
export function CopyText({
  text,
  share = false,
}: {
  text: string;
  share?: boolean;
}) {
  const { t } = useLang();
  const [label, set] = useState<Key>("copy");
  return (
    <div className="stack">
      <input
        value={text}
        readOnly
        aria-label={t(share ? "copyInvite" : "mykey")}
        onFocus={(e) => e.target.select()}
      />
      <div className="row">
        <button
          className="sub"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(text);
              set("copied");
            } catch {
              set("copyFallback");
            }
          }}
        >
          {label === "copied" ? <Check /> : <Copy />}
          {t(label)}
        </button>
        {share && typeof navigator.share === "function" && (
          <button
            className="cta"
            onClick={() =>
              navigator.share({ url: text, title: "PalmQuest" }).catch(() => {})
            }
          >
            <Share2 />
            {t("share")}
          </button>
        )}
      </div>
    </div>
  );
}
async function resize(file: File) {
  if (file.size > 15e6 || !file.type.startsWith("image/")) throw Error();
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const size = Math.min(
        1,
        960 / Math.max(img.naturalHeight, img.naturalWidth),
      ),
      canvas = document.createElement("canvas");
    canvas.width = Math.round(img.naturalWidth * size);
    canvas.height = Math.round(img.naturalHeight * size);
    canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
    const result = canvas.toDataURL("image/jpeg", 0.77);
    return result.length > 640000
      ? canvas.toDataURL("image/jpeg", 0.55)
      : result;
  } finally {
    URL.revokeObjectURL(url);
  }
}
export function Photo({
  image,
  set,
}: {
  image: string;
  set: (s: string) => void;
}) {
  const { t } = useLang(),
    [err, E] = useState(false),
    [busy, B] = useState(false);
  const file = useRef<HTMLInputElement>(null),
    camera = useRef<HTMLInputElement>(null);
  async function choose(el: HTMLInputElement) {
    const f = el.files?.[0];
    if (!f) return;
    el.value = "";
    B(true);
    E(false);
    try {
      const data = await resize(f);
      if (data.length > 650000) throw Error();
      set(data);
    } catch {
      E(true);
    } finally {
      B(false);
    }
  }
  return (
    <div className="stack">
      {image ? (
        <>
          <img className="photo" src={image} alt={t("photoAlt")} />
          <button type="button" className="ghost" onClick={() => set("")}>
            {t("remove")}
          </button>
        </>
      ) : (
        <div className="row">
          <button
            type="button"
            className="sub"
            disabled={busy}
            onClick={() => camera.current?.click()}
          >
            <Camera />
            {t("take")}
          </button>
          <button
            type="button"
            className="sub"
            disabled={busy}
            onClick={() => file.current?.click()}
          >
            <Images />
            {t("attach")}
          </button>
        </div>
      )}
      {err && <p role="alert">{t("invalidPhoto")}</p>}
      <input
        ref={file}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => choose(e.target)}
      />
      <input
        ref={camera}
        type="file"
        accept="image/*"
        capture="environment"
        hidden
        onChange={(e) => choose(e.target)}
      />
    </div>
  );
}
