<a href="https://palmquest.alexandrelecorre-pro.chatgpt.site/?demo"><img width="100%" alt="PalmQuest — Side quests for two" src="./docs/assets/banner.jpg"></a>
<p align="center">
  <a href="https://github.com/elreco/palmquest/actions/workflows/ci.yml"><img alt="Continuous integration" src="https://github.com/elreco/palmquest/actions/workflows/ci.yml/badge.svg"></a>
  <a href="./LICENSE"><img alt="AGPL v3" src="https://img.shields.io/badge/license-AGPL--3.0-ff91a9?style=flat-square"></a>
  <a href="https://elreco.github.io/palmquest/"><img alt="Installable PWA" src="https://img.shields.io/badge/PWA-installable-ffd58d?style=flat-square"></a>
  <a href="./docs/i18n.md"><img alt="English and French" src="https://img.shields.io/badge/i18n-EN%20%2B%20FR-8addce?style=flat-square"></a>
</p>

<p align="center"><b><a href="https://palmquest.alexandrelecorre-pro.chatgpt.site/?demo">Play the demo</a> &nbsp; · &nbsp; <a href="https://palmquest.alexandrelecorre-pro.chatgpt.site/?play">Start a duo</a> &nbsp; · &nbsp; <a href="https://elreco.github.io/palmquest/">Mission guide</a> &nbsp; · &nbsp; <a href="./README.fr.md">Français</a></b></p>

# PalmQuest · GTA 6-inspired side quests for couples

**What if picking up an iced coffee earned you the right to choose tonight’s movie?** PalmQuest is an open-source couples app that turns everyday favors into real-life missions. Give your partner a checklist, drop a destination on the map, and make a promise they can redeem.

The sunset palette and side quests take inspiration from **GTA 6 (GTA VI)**. PalmQuest is independent, with original artwork and no affiliation with Rockstar Games or Take-Two Interactive. You play in your neighborhood with your own partner.

## Pick a mission

<p align="center">
<a href="https://palmquest.alexandrelecorre-pro.chatgpt.site/?demo=0&amp;lang=en"><img width="31%" src="./docs/assets/coffee.webp" alt="Iced coffee run"></a>
<a href="https://palmquest.alexandrelecorre-pro.chatgpt.site/?demo=1&amp;lang=en"><img width="31%" src="./docs/assets/flowers.webp" alt="Flower power"></a>
<a href="https://palmquest.alexandrelecorre-pro.chatgpt.site/?demo=2&amp;lang=en"><img width="31%" src="./docs/assets/movie.webp" alt="Movie night"></a>
</p>

| Try a playable example | How it ends | What you earn |
| --- | --- | --- |
| [Iced coffee run](https://palmquest.alexandrelecorre-pro.chatgpt.site/?demo=0) | Share a photo and wait for approval | 150 XP and the movie pick |
| [Flower power](https://palmquest.alexandrelecorre-pro.chatgpt.site/?demo=1) | Check both objectives and finish | 100 XP and breakfast in bed |
| [Movie night](https://palmquest.alexandrelecorre-pro.chatgpt.site/?demo=2) | Ask your partner to confirm | 200 XP and a back massage |

Click a picture to try either side of a mission. Use **Play as Lou** to switch roles. The demo needs no account and disappears when you leave it.

## How to play on two phones

1. **Pair up.** [Open PalmQuest](https://palmquest.alexandrelecorre-pro.chatgpt.site/), sign in with ChatGPT on the hosted edition, pick a nickname and send a single-use link. Your partner has 24 hours to accept. You can revoke the link.
2. **Write a side quest.** Set up to eight objectives, a real-world reward and 10–500 XP. Add a destination or target date if useful. Pick automatic, partner or photo validation for this mission.
3. **Play at your pace.** Accept or decline, get directions, check off objectives, withdraw proof or request another try. Neither partner needs to share live location.
4. **Cash in the favor.** Earn XP together and redeem each reward once. The shared level rises every 500 XP.

**Install** from Safari’s Share menu on iPhone or the browser’s Install app menu on Android. English is the default even on French devices. Both players can independently choose French. Private sync needs a connection. Only public app assets are cached for offline use.

## Run it yourself

Use Node.js 24 and npm. The default setup needs no cloud account, API key or payment provider.

```sh
git clone https://github.com/elreco/palmquest.git
cd palmquest
npm ci
npm run dev
```

Open [localhost:4173](http://localhost:4173). For two players, use separate browser profiles. **Save each private sign-in key** before closing its setup screen. Send only the invite link to your partner. Data lives in `.data/` with embedded PostgreSQL and a private media directory.

| Command | Purpose |
| --- | --- |
| `npm test` | Run permissions, database concurrency, media, localization and signed billing tests |
| `npm run build` | Type-check and build the PWA and Worker |
| `npm start` | Serve the built app and API with Node |
| `npm run pages && npm run smoke` | Regenerate the bilingual guide and verify static assets after a build |
| `npm run art` | Regenerate icons, mission crops and social cards from the bundled artwork |

## Open source and hosting

The full app runs on your own server with **all features enabled by default**. Hosted missions, maps, all three validation modes, progress and rewards are free. **PalmQuest Plus** is an optional €2.99/month subscription for the duo using the hosted service. It adds two themes, three extra templates and a separate shared album. The subscriber manages it in Duo. Core missions remain available after Plus ends.

- **Client** · [React and TypeScript](web/), [mission transitions](web/model.ts), [Leaflet map](web/Map.tsx) and [installable app](public/manifest.webmanifest).
- **Server** · [API](server/http.ts), [duo permissions](server/service.ts), [PostgreSQL transactions](supabase/migrations/), [temporary photos](server/media.ts) and [Stripe events](server/billing.ts).
- **Privacy** · The app restricts shared records to the pair. Proof expires in seven days or is removed earlier after a decision, withdrawal or separation. There is no live tracking. See [data handling](PRIVACY.md) for providers and limits.

[Self-hosting](docs/hosting.md) · [Add a language](docs/i18n.md) · [Art kit](docs/artwork.md) · [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md) · [Service terms](TERMS.md)

Released under [AGPL-3.0-only](LICENSE). If you run a modified version for others, offer those users its corresponding source. Third-party licenses are listed in [notices](public/THIRD-PARTY-NOTICES.txt).
