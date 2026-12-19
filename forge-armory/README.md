# Forge Armory

[![Netlify Status](https://api.netlify.com/api/v1/badges/5ecc7eb8-1913-42c5-8a65-91dd0bd8472b/deploy-status)](https://app.netlify.com/projects/forge-armory/deploys)

**Destiny 2 Build Analyzer** — par Orynick/Orygamer

Version en ligne : [`https://forge-armory.orynick.fr`](https://forge-armory.orynick.fr)

Application pour étudier et scorer des builds Destiny 2 selon 5 piliers pondérés (les poids varient selon le contexte : Neutre, PvE Roaming, PvE DPS, PvP), alignée sur le système Armor 3.0. Elle se connecte à votre compte Bungie.net pour lire votre inventaire et équiper vos builds en jeu. Elle fonctionne dans le navigateur ou comme logiciel Windows installable.

> Projet de fan, non affilié à Bungie. Destiny 2 est une marque de Bungie, Inc.

## Fonctionnalités

- **Doctrine** : sous-classe, super, aspects et fragments, avec la capacité réelle en fragments.
- **Mon Inventaire et Coffre** : filtres (rareté, type, élément, doublons, **ensemble d'armure**), recherche, détails.
- **Manifest bilingue (FR/EN)** : recherche dans toutes les données du jeu.
- **Score en 5 piliers**, pondération par contexte ou personnalisée.
- **Loadouts** : sauvegarde, export/import (JSON réimportable entre le site et l'application installée), équipement en jeu — en ligne, un bandeau rappelle que les sauvegardes vivent dans le cache du navigateur.
- **Souhaits** : la liste de vos armes recherchées dans la Forge — perks visées par roll (PvP et PvE d'une même arme), pièce maîtresse, rapprochement avec l'inventaire (✔ par perk obtenue, ★ sur l'exemplaire qui coche tout), filtre « Souhaits » dans l'Inventaire et le Coffre, export infographique (JPEG/PNG/PDF) et JSON. Les sauvegardes (builds ET souhaits) vivent dans le cache du navigateur en ligne — exportez-les.
- **Fiche du build et partage** : fichier JSON, texte, image (JPEG/PNG) et PDF.
- **Artefact** : sélecteur des perks avec leurs contraintes de tiers.
- **Legendarium** : bibliothèque de Lore en lecture passive (Grimoire D1, Légendes D2, armes, armures, cosmétiques), avec export infographique PNG.
- **Forge** : collection et inventaire des armes et armures (encarts repliables de la charte graphique), simulation locale des perks et mods (le score en tient compte) — et **« Appliquer en jeu »** : écriture réelle des mods d'armure et perks d'armes sur votre compte Bungie, prise par prise, derrière un écran de confirmation (v0.6.0).
- **Mon Build** : simulation des statistiques (−/+), recommandation d'archétype et optimiseur de build (page « ⚙️ Optimiser le build »), sauvegardes marquées « 🔨 simulé » (badge aussi dans l'infographie exportée).
- **Carrière** : page dédiée aux statistiques du compte (temps de jeu, 74+ stats traduites en français).
- **Accomplissements** : page dédiée aux Triomphes du compte, groupés par sceau (obtenus et à obtenir), avec recherche avancée.

## Démarrage rapide

1. `npm install`
2. Créez le fichier `.env.local` avec vos clés Bungie (pas à pas dans la [notice](NOTICE.md), étapes A à E).
3. `npm run dev`, puis ouvrez **https://127.0.0.1:5173**.

Logiciel Windows installable : `npm run electron:build` (détails dans la [notice](NOTICE.md)).

## Documentation

- [`NOTICE.md`](NOTICE.md) — mode d'emploi : installation, application Bungie, fonctionnalités, comprendre le score.
- [`CHANGELOG.md`](CHANGELOG.md) — changements visibles par version (pour les utilisateurs).
- [`DEVLOG.md`](DEVLOG.md) — historique complet du développement (décisions, détails techniques).
- [`TODO.md`](TODO.md) — ce qui reste à faire.
- [`documentation/methode/`](documentation/methode/) — méthode de travail (constitution, workflow inspiré de spec-kit : idée, spec, clarifications, tâches, analyse de cohérence, convergence, bugs ; modèles et checklists).

## Licence

Voir le fichier `LICENSE` du dépôt.
