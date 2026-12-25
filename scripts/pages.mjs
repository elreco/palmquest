import { writeFile, mkdir, copyFile } from "node:fs/promises";
import { catalogs, template } from "../web/locale.ts";
const base = "https://elreco.github.io/palmquest/";
const live = "https://palmquest.alexandrelecorre-pro.chatgpt.site/";
const repo = "https://github.com/elreco/palmquest";
const data = {
  en: {
    title: "PalmQuest · GTA 6-inspired side quests for couples",
    desc: "How to turn everyday favors into real-life side quests for two. Six mission ideas, a private map, photo approval and real rewards in an open-source couples app.",
    guide: "Field guide",
    other: "Français",
    tag: "GTA 6-inspired • Open source",
    h1: "Real-life side quests for couples",
    intro:
      "PalmQuest is a web app for two people who want to turn small favors into a game. Send your partner a mission, mark a place and choose a reward you can give them in real life.",
    try: "Play the demo",
    create: "Open app",
    ideas: "Six missions to try together",
    see: "Try this mission",
    win: "Reward",
    how: "How to send a mission",
    source: "Self-hosting",
    qa: "Questions couples ask",
    privacy: "Privacy",
    art: "A couple by the water at sunset",
    steps: [
      "Start a duo and send a private invite link. It works once and expires in 24 hours. Your partner can review it before accepting.",
      "Choose New mission and describe the surprise. Add up to eight objectives, a reward, and optionally a destination or target date.",
      "Choose automatic completion, partner approval or photo proof. Your partner can accept or decline. Each finished mission adds XP and unlocks a reward they can redeem once.",
    ],
    faq: [
      [
        "Is PalmQuest a GTA 6 app?",
        "PalmQuest is an independent open-source project. The tropical palette and idea of side quests are inspired by GTA 6 (GTA VI). All missions happen in real life. No game, console or Rockstar account is needed.",
      ],
      [
        "Can I try it by myself?",
        "Yes. Play the demo in your browser and switch between Sam and Lou to try both roles. Demo data stays in memory. Start a duo to save missions across phones.",
      ],
      [
        "Does my partner see my location?",
        "Your partner sees the pin you choose to share. PalmQuest does not stream your location. Directions open in Google Maps. Address searches go to Photon and map tiles come from OpenStreetMap.",
      ],
      [
        "Who can see proof photos?",
        "Only the two profiles in a duo can open a proof photo in the app. A decision, withdrawal or separation removes it. Unreviewed proof expires after seven days. The album is separate.",
      ],
      [
        "How do I install it?",
        "On iPhone, open PalmQuest in Safari and use Share then Add to Home Screen. On Android, choose Install app or Add to Home screen from the browser menu. Live missions need a connection.",
      ],
      [
        "Is PalmQuest free and open source?",
        "Yes. Missions, maps, proof and rewards are free. The hosted app offers extra templates, themes and a shared album through optional Plus at €2.99 per month per duo. Self-hosting includes the full feature set.",
      ],
      [
        "Can we use different languages?",
        "Yes. English is the default. Each partner can select French independently. Built-in templates change language with the reader. Custom messages stay as written.",
      ],
    ],
  },
  fr: {
    title: "PalmQuest · Missions en couple inspirées de GTA 6",
    desc: "Six idées de missions secondaires à vivre en couple. Créez des défis avec objectifs, repères sur la carte, preuve photo et récompenses dans cette appli open source.",
    guide: "Guide de jeu",
    other: "English",
    tag: "Inspiration GTA 6 • Open source",
    h1: "Des missions en couple dans la vraie vie",
    intro:
      "PalmQuest est une appli web pour transformer les petites attentions en jeu à deux. Envoyez une mission à votre partenaire, indiquez un lieu et offrez une récompense qui lui fera plaisir.",
    try: "Essayer la démo",
    create: "Ouvrir l’appli",
    ideas: "Six missions à essayer à deux",
    see: "Essayer cette mission",
    win: "Récompense",
    how: "Comment envoyer une mission",
    source: "Auto-hébergement",
    qa: "Questions fréquentes",
    privacy: "Confidentialité",
    art: "Un couple au bord de l’eau au coucher du soleil",
    steps: [
      "Formez un duo avec un lien privé. Il expire au bout de 24 heures et ne sert qu’une fois. Votre partenaire peut le consulter avant de rejoindre le duo.",
      "Ouvrez Nouvelle mission et décrivez votre idée. Ajoutez jusqu’à huit objectifs, une récompense et, si vous le souhaitez, une destination ou une date cible.",
      "Choisissez la validation automatique, la confirmation par le partenaire ou la preuve photo. Chaque mission peut être acceptée ou refusée. Une mission réussie rapporte des XP et une récompense à utiliser une fois.",
    ],
    faq: [
      [
        "PalmQuest est-elle une application GTA 6 ?",
        "PalmQuest est un projet open source indépendant. Sa palette tropicale et ses missions secondaires s’inspirent de GTA 6 (GTA VI). Tout se joue dans la vraie vie, sans console, jeu ni compte Rockstar.",
      ],
      [
        "Puis-je essayer sans partenaire ?",
        "Oui. Lancez la démo et passez de Sam à Lou pour tester les deux rôles. La démo reste en mémoire. Formez un duo pour enregistrer vos missions entre deux téléphones.",
      ],
      [
        "Mon partenaire voit-il où je suis ?",
        "Vous partagez uniquement le repère choisi. PalmQuest ne diffuse pas votre position en direct. Les itinéraires ouvrent Google Maps. Les recherches d’adresses passent par Photon et le fond de carte vient d’OpenStreetMap.",
      ],
      [
        "Qui peut voir la preuve photo ?",
        "Dans l’appli, seuls les deux profils du duo peuvent la consulter. Elle disparaît après décision, retrait ou séparation et expire au bout de sept jours sans réponse. L’album reste séparé.",
      ],
      [
        "Comment installer l’application ?",
        "Sur iPhone, ouvrez PalmQuest dans Safari puis choisissez Partager et Sur l’écran d’accueil. Sur Android, ouvrez le menu du navigateur et choisissez Installer l’application ou Ajouter à l’écran d’accueil. Les missions à deux demandent une connexion.",
      ],
      [
        "PalmQuest est-elle gratuite et open source ?",
        "Oui. Les missions, la carte, les preuves et les récompenses sont gratuites. Sur le service hébergé, Plus ajoute des modèles, des thèmes et un album à 2,99 € par mois pour le duo. L’auto-hébergement inclut toutes les fonctions.",
      ],
      [
        "Peut-on jouer dans deux langues différentes ?",
        "Oui. L’anglais est la langue initiale. Chaque partenaire peut choisir le français. Les modèles intégrés suivent la langue de la personne qui les lit. Vos messages restent tels que vous les avez écrits.",
      ],
    ],
  },
};
const images = ["coffee", "flowers", "movie", "sunset", "music", "pizza"];
const escape = (s) =>
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");
await mkdir("docs/fr", { recursive: true });
for (const [lang, p] of Object.entries(data)) {
  const fr = lang === "fr",
    url = base + (fr ? "fr/" : ""),
    dir = fr ? "docs/fr/" : "docs/",
    prefix = fr ? "../" : "./";
  const { labels: t, templates } = catalogs[lang];
  const ld = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebApplication",
        "@id": live + "#app",
        name: "PalmQuest",
        url: live,
        image: base + "assets/share.jpg",
        operatingSystem: "Web, iOS, Android",
        applicationCategory: "LifestyleApplication",
        description: p.intro,
        inLanguage: ["en", "fr"],
        offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" },
        license: repo + "/blob/main/LICENSE",
        sameAs: [repo],
      },
      {
        "@type": "SoftwareSourceCode",
        name: "PalmQuest",
        codeRepository: repo,
        programmingLanguage: "TypeScript",
        license: repo + "/blob/main/LICENSE",
        runtimePlatform: "Node.js",
        targetProduct: { "@id": live + "#app" },
      },
      {
        "@type": "FAQPage",
        url: url,
        inLanguage: lang,
        name: p.title,
        mainEntity: p.faq.map(([name, text]) => ({
          "@type": "Question",
          name,
          acceptedAnswer: { "@type": "Answer", text },
        })),
      },
    ],
  };
  const html = `<!doctype html>
<html lang="${lang}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${p.title}</title><meta name="description" content="${p.desc}">
<meta name="theme-color" content="#151122"><meta name="robots" content="index,follow,max-image-preview:large">
<link rel="canonical" href="${url}">
<link rel="alternate" hreflang="en" href="${base}"><link rel="alternate" hreflang="fr" href="${base}fr/"><link rel="alternate" hreflang="x-default" href="${base}">
<link rel="icon" href="${prefix}assets/mark.svg"><link rel="stylesheet" href="${prefix}guide.css">
<meta property="og:type" content="website"><meta property="og:site_name" content="PalmQuest">
<meta property="og:locale" content="${fr ? "fr_FR" : "en_GB"}"><meta property="og:url" content="${url}"><meta property="og:title" content="${p.title}">
<meta property="og:description" content="${p.desc}"><meta property="og:image" content="${base}assets/share.jpg">
<meta property="og:image:alt" content="PalmQuest · ${p.art}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${JSON.stringify(ld)}</script></head>
<body><header><a class="brand" href="${url}"><img width="35" height="35" src="${prefix}assets/mark.svg" alt="">PalmQuest</a>
<nav><a hreflang="${fr ? "en" : "fr"}" href="${fr ? "../" : "./fr/"}">${p.other}</a><a href="${repo}">GitHub ↗</a></nav></header>
<main><img class="banner" width="1200" height="510" src="${prefix}assets/banner.jpg" fetchpriority="high" alt="PalmQuest · ${p.art}">
<div class="intro"><div><small>${p.guide} &nbsp; / &nbsp; ${p.tag}</small><h1>${p.h1}</h1>
<p>${p.intro}</p></div><div class="launch"><a class="cta" href="${live}?demo&amp;lang=${lang}">▶ &nbsp; ${p.try}</a><a href="${live}?play&amp;lang=${lang}">${p.create} ↗</a></div></div>
<section><h2>${p.how}</h2><ol>${p.steps.map((s) => `<li>${s}</li>`).join("")}</ol></section>
<section><h2>${p.ideas}</h2><div class="grid">
${templates
  .map(
    (
      [name, notes, g1, g2, reward],
      i,
    ) => `<article id="${images[i]}"><a href="${live}?demo=${i}&amp;lang=${lang}"><img width="392" height="392" loading="lazy" src="${prefix}assets/${images[i]}.webp" alt="${escape(name)}">
<div><small>+${template(i, lang).xp} XP · ${t[template(i, lang).mode]}</small>
<h3>${escape(name)}</h3><p>${escape(g1)} · ${escape(g2)}</p>
<p><strong>${p.win}</strong><br>${escape(reward)}</p><span>${p.see} ↗</span></div></a></article>`,
  )
  .join("\n")}</div></section>
<section><h2>${p.qa}</h2>${p.faq.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join("\n")}</section></main>
<footer><nav><a href="${repo}/blob/main/docs/hosting.md">${p.source}</a><a href="${repo}/blob/main/PRIVACY.md">${p.privacy}</a><a href="${repo}/blob/main/LICENSE">AGPL-3.0</a></nav><p>${t.inspiration}</p></footer></body></html>`;
  await writeFile(dir + "index.html", html);
}
await writeFile(
  "docs/sitemap.xml",
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
<url><loc>${base}</loc></url>
<url><loc>${base}fr/</loc></url>
</urlset>`,
);
await writeFile("docs/.nojekyll", "");
await copyFile("public/llms.txt", "docs/llms.txt");
