// FR : ⚠️ AJOUT (06/12/2026, chantier draft-aide, SPEC-AIDE-2026-12-06) - contenu STATIQUE du menu « Aide » : une entrée par fonctionnalité de l'appli, dans l'ordre d'affichage du menu. Aucune donnée externe, aucun appel réseau : le menu doit rester embarqué (l'appli n'a aucun serveur à elle). / EN: static content of the "Help" menu: one entry per app feature, in menu order. No external data, no network call.

export interface EntreeAide {
  id: string;
  titre: string;
  texte: string;
}

export const ENTREES_AIDE: EntreeAide[] = [
  {
    id: "connexion",
    titre: "Connexion Bungie.net",
    texte:
      "Connectez-vous avec votre compte Bungie.net (OAuth) : la connexion se fait sur la page officielle de Bungie, Forge Armory ne voit jamais votre mot de passe. " +
      "L'appli lit alors votre inventaire (personnages et Coffre) et peut équiper vos builds en jeu. Vos jetons restent sur votre appareil, jamais envoyés ailleurs qu'à Bungie.",
  },
  {
    id: "analyseur",
    titre: "Build Analyzer — le score sur 5 piliers",
    texte:
      "Le score global (sur 100) évalue la cohérence théorique de votre build selon le système Armor 3.0, sur 5 piliers : classe et Doctrine, statistiques, mods d'armure et artefact, armes, et exigences particulières. " +
      "Chaque pilier est détaillé sous le score avec ce qui lui manque. Attention : ce score mesure une cohérence à partir des données du jeu, pas votre ressenti en partie — prenez-le comme un second regard, pas un verdict.",
  },
  {
    id: "contexte",
    titre: "Contexte du build — la pondération",
    texte:
      "Le même build n'a pas la même valeur selon l'activité : les 4 contextes (Neutre, PvE Roaming, PvE DPS, PvP) pondèrent différemment les 5 piliers. " +
      "Vous pouvez aussi définir votre propre pondération. Le contexte choisi s'applique à tout le score affiché.",
  },
  {
    id: "mon-build",
    titre: "Mon Build — équipement, stats et Doctrine",
    texte:
      "« Mon Build » regroupe votre équipement (3 armes, 5 armures), la Doctrine (sous-classe, super, aspects et fragments, avec la capacité en fragments réelle) et les statistiques. " +
      "Les boutons −/+ des barres de stats appliquent des ajustements manuels (hypothèse de mods ou de pièce maîtresse) : le score en tient compte et un badge « simulé » le signale, sans jamais toucher à votre équipement réel.",
  },
  {
    id: "recherche",
    titre: "Recherche dans le Manifest",
    texte:
      "La barre de recherche interroge le Manifest du jeu (données publiques de Bungie) : retrouve n'importe quel objet par son nom, en français ou en anglais. " +
      "Depuis une fiche, vous pouvez ajouter l'objet à « Mon Build », l'ouvrir dans l'inventaire ou lire son Lore.",
  },
  {
    id: "inventaire",
    titre: "Inventaire et Coffre",
    texte:
      "Vos armes et armures réelles, lues sur votre compte : celles de chaque personnage et celles du Coffre. " +
      "La fiche « Détails » d'une pièce montre ses perks, ses mods, son énergie et ses statistiques, et permet de l'ajouter au build, de l'envoyer à la Forge ou de lire son Lore.",
  },
  {
    id: "forge",
    titre: "Forge — simuler, puis équiper en jeu",
    texte:
      "La Forge contient la Collection (toutes les armes/armures du jeu) et votre Inventaire. Elle permet de SIMULER localement des perks d'arme et des mods d'armure : le score est recalculé en temps réel avec un badge « simulé », sans rien changer en jeu. " +
      "Le bouton « Appliquer en jeu » écrit réellement les choix sur votre compte Bungie, pièce par pièce, derrière un écran de confirmation.",
  },
  {
    id: "optimiseur",
    titre: "Optimiseur",
    texte:
      "L'optimiseur parcourt tout votre compte (Coffre + personnages) et propose les meilleurs ensembles d'armures par paliers de statistiques, " +
      "avec des minimums de stats réglables et le choix de l'exotique. Idéal pour savoir quelles armures garder ou chercher.",
  },
  {
    id: "loadouts",
    titre: "Load-outs — sauvegarder et équiper",
    texte:
      "Enregistrez vos builds complets (équipement + Doctrine) pour les retrouver plus tard, les renommer, les exporter en JSON (réimportable entre le site et l'appli installée) ou les équiper en jeu d'un coup. " +
      "En version web, un bandeau rappelle que ces sauvegardes vivent dans le cache de votre navigateur : pensez à exporter en JSON pour les conserver.",
  },
  {
    id: "partage",
    titre: "Partage et exports",
    texte:
      "Partagez le build en cours sans l'enregistrer : fiche en JSON, en texte, en image (JPEG/PNG) ou en PDF, dont l'infographie du build prête à être postée. " +
      "L'export DIM (béta) envoie aussi le build vers Destiny Item Manager.",
  },
  {
    id: "souhaits",
    titre: "Souhaits — la liste de vos armes recherchées",
    texte:
      "Notez les armes que vous cherchez, avec les perks visées et le type de pièce maîtresse. La liste indique pour chaque arme si vous la possédez déjà (sur quel personnage, ou dans le Coffre, ou jamais obtenue), " +
      "et signale quand un exemplaire possédé coche toutes les cases. Exportable en image ou en JSON.",
  },
  {
    id: "legendarium",
    titre: "Legendarium — la bibliothèque de Lore",
    texte:
      "Une lecture passive du Lore de Destiny : Grimoire de Destiny 1, Légendes de Destiny 2, et les histoires des armes, armures et cosmétiques. " +
      "Fonction secondaire de l'appli : aucune donnée de score n'y est lue. Chaque page de Lore est exportable en image PNG.",
  },
  {
    id: "compte",
    titre: "Carrière et Accomplissements",
    texte:
      "Deux pages sur votre compte Bungie : « Carrière » pour les statistiques globales (temps de jeu, activités, etc.) et « Accomplissements » pour vos Triomphes groupés par sceau, " +
      "avec la vitrine « Solo sans mourir » (donjons réussis en solo sans mourir).",
  },
];
