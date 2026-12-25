<a href="https://palmquest.alexandrelecorre-pro.chatgpt.site/?demo&amp;lang=fr"><img width="100%" alt="PalmQuest — Side quests for two" src="./docs/assets/banner.jpg"></a>
<p align="center">
  <a href="https://github.com/elreco/palmquest/actions/workflows/ci.yml"><img alt="Continuous integration" src="https://github.com/elreco/palmquest/actions/workflows/ci.yml/badge.svg"></a>
  <a href="./LICENSE"><img alt="AGPL v3" src="https://img.shields.io/badge/license-AGPL--3.0-ff91a9?style=flat-square"></a>
  <a href="https://elreco.github.io/palmquest/"><img alt="Installable PWA" src="https://img.shields.io/badge/PWA-installable-ffd58d?style=flat-square"></a>
  <a href="./docs/i18n.md"><img alt="English and French" src="https://img.shields.io/badge/i18n-EN%20%2B%20FR-8addce?style=flat-square"></a>
</p>
<p align="center"><b><a href="https://palmquest.alexandrelecorre-pro.chatgpt.site/?demo&amp;lang=fr">Essayer la démo</a> &nbsp; · &nbsp; <a href="https://palmquest.alexandrelecorre-pro.chatgpt.site/?play&amp;lang=fr">Former un duo</a> &nbsp; · &nbsp; <a href="https://elreco.github.io/palmquest/fr/">Guide des missions</a> &nbsp; · &nbsp; <a href="./README.md">English</a></b></p>

# PalmQuest · Des missions en couple inspirées de GTA 6

**Et si rapporter un café glacé te donnait le droit de choisir le film du soir ?** PalmQuest transforme les petites attentions en missions secondaires à vivre en couple. Choisis des objectifs, pose un repère sur la carte et promets une récompense à ton partenaire.

La palette tropicale et les missions secondaires s’inspirent de **GTA 6 (GTA VI)**. PalmQuest est un projet open source indépendant, avec des illustrations originales, sans affiliation avec Rockstar Games ni Take-Two Interactive.

## Choisis une mission

<p align="center">
<a href="https://palmquest.alexandrelecorre-pro.chatgpt.site/?demo=0&amp;lang=fr"><img width="31%" src="./docs/assets/coffee.webp" alt="Opération café glacé"></a>
<a href="https://palmquest.alexandrelecorre-pro.chatgpt.site/?demo=1&amp;lang=fr"><img width="31%" src="./docs/assets/flowers.webp" alt="Pouvoir des fleurs"></a>
<a href="https://palmquest.alexandrelecorre-pro.chatgpt.site/?demo=2&amp;lang=fr"><img width="31%" src="./docs/assets/movie.webp" alt="Soirée ciné"></a>
</p>

| Mission jouable | Validation | Récompense |
| --- | --- | --- |
| [Opération café glacé](https://palmquest.alexandrelecorre-pro.chatgpt.site/?demo=0&lang=fr) | Envoie une photo à ton partenaire | 150 XP et le choix du film |
| [Pouvoir des fleurs](https://palmquest.alexandrelecorre-pro.chatgpt.site/?demo=1&lang=fr) | Coche les objectifs et termine | 100 XP et le petit déjeuner au lit |
| [Soirée ciné](https://palmquest.alexandrelecorre-pro.chatgpt.site/?demo=2&lang=fr) | Demande la confirmation de ton partenaire | 200 XP et un massage du dos |

Clique sur une image pour jouer avec Sam et Lou, sans compte. Change de profil pour voir la mission depuis l’autre téléphone. La démo s’efface quand tu la quittes.

## Jouer à deux

1. **Formez votre duo.** [Ouvre PalmQuest](https://palmquest.alexandrelecorre-pro.chatgpt.site/?lang=fr), connecte-toi avec ChatGPT sur la version hébergée et choisis ton pseudo. Le lien d’invitation est révocable, à usage unique et valable 24 heures.
2. **Lance une mission.** Choisis jusqu’à huit objectifs, de 10 à 500 XP et une récompense. Ajoute un lieu et une date si besoin. Chaque mission peut être validée automatiquement, sur confirmation ou sur preuve photo.
3. **Jouez à votre rythme.** Chaque partenaire peut accepter, décliner, retirer sa preuve ou demander un nouvel essai. La carte ne suit aucun déplacement en direct.
4. **Profitez de vos récompenses.** Chaque bon sert une fois. Le duo passe un niveau tous les 500 XP.

Sur iPhone, ouvre l’appli dans Safari puis utilise **Partager → Sur l’écran d’accueil**. Sur Android, choisis **Installer l’application** dans le menu du navigateur. L’anglais est la langue initiale. Chaque profil peut choisir le français. La synchronisation nécessite une connexion.

## Lancer ta propre instance

Avec Node.js 24 et npm, aucune clé de service externe n’est nécessaire.

```sh
git clone https://github.com/elreco/palmquest.git
cd palmquest
npm ci
npm run dev
```

Ouvre [localhost:4173](http://localhost:4173) dans deux profils de navigateur différents. **Conserve chaque clé de connexion dans un gestionnaire de mots de passe.** Seul le lien d’invitation se partage. PostgreSQL embarqué et les photos se trouvent dans `.data/`. Exécute `npm test`, puis `npm run build` et `npm start` pour servir la version compilée.

## Libre et financé par le service hébergé

Toutes les fonctionnalités sont incluses par défaut en auto-hébergement. Sur l’application hébergée, les missions, la carte, les trois modes de validation et les récompenses restent gratuits. **PalmQuest Plus** propose deux thèmes, trois modèles supplémentaires et un album séparé pour **2,99 € par mois pour le duo**. Le titulaire gère son abonnement depuis Duo.

Les preuves photo disparaissent après décision, retrait ou séparation et expirent au bout de sept jours. [Confidentialité](PRIVACY.md) · [Conditions](TERMS.md)

[Auto-hébergement](docs/hosting.md) · [Traductions](docs/i18n.md) · [Illustrations](docs/artwork.md) · [Contribuer](CONTRIBUTING.md) · [Sécurité](SECURITY.md) · [Licence AGPL-3.0](LICENSE)
