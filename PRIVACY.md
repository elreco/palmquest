# Privacy in PalmQuest

This note describes the [hosted application](https://palmquest.alexandrelecorre-pro.chatgpt.site/). Operators of independent instances control their own deployments. **The service is designed for two consenting partners.** Demo progress stays in memory. Loading maps, searching or opening directions still contacts map services in demo mode.

| What | Purpose and handling |
| --- | --- |
| Identity | Sites handles sign-in with ChatGPT. The app derives a pseudonymous player identifier from the site-specific user ID and stores the nickname, avatar, language and theme. It does not need your email or chat history. Self-hosted Node instances use a private sign-in key and an HTTP-only cookie. |
| Duo | Two profiles can share one room. Invitations use single-use links, revocable and valid for 24 hours. Anyone with an unused link can accept it after signing in. Send it privately. |
| Missions | The server stores objectives, notes, optional pins, rewards, XP, target dates, progress and review decisions in PostgreSQL on Supabase in Paris. The app restricts access to the two members. Server operators and infrastructure providers can process stored data. This is not end-to-end encryption. |
| Map | A destination appears only when added to a mission. Device location is optional, requested on demand to position a pin. No continuous location feed exists. OpenStreetMap receives tile requests and Photon receives searches that you submit. Google Maps receives a destination if you open directions. |
| Photos | The browser resizes images. The server decodes and re-encodes JPEG pixels to discard metadata. Access to proof ends on review, withdrawal, cancellation, separation or at seven days. Files are stored separately in a private Sites bucket. Expired and orphaned files are cleaned by a scheduled job. Physical deletion may lag expiry. |
| Shared album | Explicitly added memories are separate from proofs. They remain until removed or the duo ends. Existing pictures stay accessible after Plus ends. |
| Device | The app saves language preferences and caches public resources. Pending invites stay in tab storage while you sign in. The service worker skips private API responses. Optional browser push uses a subscription endpoint and keys. Only a generic update appears on the lock screen. |
| Billing | Stripe processes payments for Gamekin. PalmQuest stores random checkout references, subscription IDs and access dates. It never requests your card number. Billing records and provider logs may persist independently of an app profile. |

Leave the duo from **Duo → Leave duo** to erase the shared room, history, rewards and photos for both players. **Delete account** also removes your player profile. If you hold an active subscription, cancel through Manage subscription and wait for its paid period to end first. A partner can always leave. Do not rely on the album as a backup. A partner may have saved a copy before removal.

Use [private reporting](SECURITY.md) for a privacy incident. Keep personal details out of GitHub issues. Contact the merchant through your Stripe receipt for payment support.

## En français

L’appli hébergée utilise la connexion ChatGPT de Sites. Elle conserve un identifiant pseudonyme, ton profil et les missions du duo dans une base Supabase à Paris. Les photos sont stockées séparément dans un espace privé Sites. L’accès dans l’application est limité au duo. Les données ne sont pas chiffrées de bout en bout.

La carte ne suit pas tes déplacements. OpenStreetMap reçoit les demandes de carte, Photon les recherches d’adresses et Google Maps la destination si tu ouvres un itinéraire. Le serveur retire les métadonnées des photos. Les preuves sont retirées dès la décision, le retrait, l’annulation ou la séparation. Elles expirent au plus tard au bout de sept jours. Le nettoyage physique des fichiers expirés est périodique. L’album est distinct et reste disponible après la fin de Plus.

Les notifications sont facultatives et génériques. Stripe traite les paiements pour Gamekin. Quitter le duo efface les données partagées des deux partenaires. Tu peux aussi supprimer ton profil depuis Duo. Si tu es titulaire de Plus, résilie d’abord l’abonnement et attends la fin de la période payée. Pour un incident, utilise le [canal privé](SECURITY.md).
