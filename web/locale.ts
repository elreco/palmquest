import { createContext, useContext } from "react";
import { en, templates } from "./en";
import { fr, templates as french } from "./fr";
import type { Locale, Quest } from "./model";
export const catalogs = {
  en: { labels: en, templates },
  fr: { labels: fr, templates: french },
};
export const Language = createContext<Locale>("en");
export type Key = keyof typeof en;
export const values = (l: Locale, n: number) => catalogs[l].templates[n];
export function i18n(l: Locale) {
  const locale = l === "fr" ? "fr-FR" : "en-GB";
  const t = (key: Key, vars: Record<string, string | number> = {}) =>
    (catalogs[l].labels[key] || en[key] || en.error).replace(
      /\{(\w+)\}/g,
      (_, name) => String(vars[name] ?? ""),
    );
  const count = (n: number) =>
    t(
      new Intl.PluralRules(locale).select(n) === "one"
        ? "completedOne"
        : "completedMany",
      { n },
    );
  const date = (n: number) =>
    new Intl.DateTimeFormat(locale, {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(n);
  const price = new Intl.NumberFormat(locale, {
    style: "currency",
    currency: "EUR",
  }).format(2.99);
  return { t, count, date, price, l, templates: catalogs[l].templates };
}
export const useLang = () => i18n(useContext(Language));
export function localize(q: Quest, l: Locale) {
  if (q.template === undefined) return q;
  const [title, notes, g1, g2, reward] = values(l, q.template);
  return { ...q, title, notes, goals: [g1, g2], reward };
}
export function template(n: number, l: Locale) {
  const [title, notes, a, b, reward] = values(l, n);
  return {
    template: n,
    title,
    notes,
    goals: [a, b],
    reward,
    art: n,
    xp: [150, 100, 200, 300, 150, 250][n],
    mode: (["photo", "auto", "confirm", "photo", "auto", "confirm"] as const)[
      n
    ],
  };
}
