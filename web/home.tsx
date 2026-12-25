import { useState } from "react";
import {
  MapPin,
  Play,
  HeartHandshake,
  Gift,
  Plus,
  Users,
  Ticket,
  Check,
  Star,
  Code2,
} from "lucide-react";
import { Logo, Art, Install, Dialog, LanguageSelect, repo } from "./ui";
import { useLang, template } from "./locale";
import type { Locale } from "./model";
export default function Home({
  start,
  demo,
  lang,
  connected,
}: {
  start: () => void;
  demo: (i: number) => void;
  lang: (l: Locale) => void;
  connected: boolean;
}) {
  const { t, templates, l, price } = useLang(),
    [more, M] = useState<"privacy" | "terms" | "">("");
  return (
    <main className="home">
      <section className="hero">
        <div className="poster" />
        <nav className="top wrap">
          <Logo />
          <div className="row navlinks">
            <a href="#missions">{t("missions")}</a>
            <a href="#how">{t("how")}</a>
            <a href={repo} target="_blank" rel="noreferrer">
              GitHub
            </a>
          </div>
          <div className="row">
            <LanguageSelect onChange={lang} />
            <button className="glass" onClick={start}>
              {t(connected ? "open" : "signin")}
            </button>
          </div>
        </nav>
        <div className="pitch wrap">
          <div className="tagline">
            <span /> {t("introTag")}
          </div>
          <h1>
            {t("hero")}
            <em>{t("script")}</em>
          </h1>
          <p>{t("intro")}</p>
          <div className="row launch">
            <button className="cta" onClick={start}>
              <Users />
              {t(connected ? "open" : "start")}
            </button>
            <button className="ghost" onClick={() => demo(0)}>
              <i>
                <Play fill="currentColor" />
              </i>
              {t("play")}
            </button>
          </div>
        </div>
      </section>
      <section className="wrap samples" id="missions">
        <div className="row sectionline">
          <h2>{t("picks")}</h2>
          <div className="dash" />
          <span className="stars">
            <Star />
            <Star />
            <Star />
          </span>
        </div>
        <div className="examples">
          {templates.slice(0, 3).map((tpl, i) => (
            <button key={i} className="example" onClick={() => demo(i)}>
              <Art art={i} />
              <div>
                <span className="xp">+{template(i, l).xp} XP</span>
                <h3>{tpl[0]}</h3>
                <span className="gift">
                  <Gift />
                  {tpl[4]}
                </span>
              </div>
              <i className="peek">
                <Play />
              </i>
            </button>
          ))}
        </div>
      </section>
      <section id="how" className="wrap explain">
        <h2>{t("how")}</h2>
        <div className="steps">
          {[HeartHandshake, MapPin, Ticket].map((Icon, i) => (
            <div key={i}>
              <Icon />
              <h3>{t((["step1", "step2", "step3"] as const)[i])}</h3>
              <p>{t((["ex1", "ex2", "ex3"] as const)[i])}</p>
            </div>
          ))}
        </div>
      </section>
      <section className="wrap">
        <div className="pass">
          <div>
            <div className="tagline">
              <Star />
              {t("plus")}
            </div>
            <h2>{t("payTitle")}</h2>
            <p>{t("pro")}</p>
            <button className="sub" onClick={start}>
              <Check />
              {t("free")}
            </button>
          </div>
          <div className="stamp">
            <strong>{price}</strong>
            <span>{t("month")}</span>
          </div>
        </div>
      </section>
      <footer className="wrap row">
        <Logo />
        <Install />
        <a href={repo} className="ghost">
          <Code2 />
          {t("source")}
        </a>
        <button onClick={() => M("privacy")}>{t("privacy")}</button>
        <button onClick={() => M("terms")}>{t("terms")}</button>
      </footer>
      <p className="wrap credit">
        {t("inspiration")}{" "}
        <a
          href={
            "https://elreco.github.io/palmquest/" + (l === "fr" ? "fr/" : "")
          }
        >
          {t("guide")}
        </a>
      </p>
      {more && (
        <Dialog close={() => M("")} title={t(more)}>
          <p>{t(more === "terms" ? "termsBody" : "privacyBody")}</p>
          <a
            className="sub"
            href={
              repo +
              "/blob/main/" +
              (more === "privacy" ? "PRIVACY.md" : "TERMS.md")
            }
          >
            GitHub
          </a>
        </Dialog>
      )}
    </main>
  );
}
