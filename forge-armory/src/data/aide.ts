// FR : ⚠️ AJOUT (30/12/2026, ergonomie lot C3, C3-1) - contenu statique de l'aide : rubriques, lexique, fiches FA, synonymes et textes du score.
// EN: ADDED - static help content: sections, glossary, FA cards, synonyms and score texts.
import type { CodeDefaut } from "../lib/codesDefaut";
import type { LIBELLES_PILIER } from "./piliers";

export type IdRubrique = "presentation" | "score" | "lexique" | "que-faire-si" | "nouveautes" | "credits";

export interface Rubrique {
  id: IdRubrique;
  titre: string;
  resume: string;
}

export interface EntreeLexique {
  id: string;
  terme: string;
  definition: string;
  voirAussi?: string[];
}

export interface FicheFA {
  code: CodeDefaut;
  pourquoi: string;
  queFaire: string;
}

type ClePilier = keyof typeof LIBELLES_PILIER;

export const MESURES_PILIERS: Record<ClePilier, string> = {
  element_doctrine: "Validité et complétude de la doctrine (conformité, pas qualité)",
  loot_coherence: "Validité (un seul exotique d'arme et d'armure), bonus de set, couverture anti-champion, cohérence élémentaire",
  perks_artefact: "Remplissage, cohérence et synergie des perks d'artefact",
  verbes_element: "Verbes d'élément : sources et payoffs, chaînes, ressources, la vraie cohérence du build",
  stats_2_0: "Stats de l'armure, pièce maîtresse et fragments ; décisives en DPS et en PvP",
};

export const PHRASE_SCORE = "Chaque pilier est noté sur 100. Le score global est une moyenne pondérée des cinq piliers, selon le contexte choisi dans le bloc « 0. Contexte du build » (Neutre, PvE Roaming, PvE DPS, PvP) ou selon votre pondération personnalisée.";
export const PHRASE_PONDERATION = "Votre pondération personnalisée remplace ces poids dans le score global seulement : elle ne change aucun score de pilier.";

export const RUBRIQUES: Rubrique[] = [
  { id: "presentation", titre: "Revoir la présentation", resume: "Les six écrans du premier lancement" },
  { id: "score", titre: "Comprendre le score", resume: "Les 5 piliers et le contexte" },
  { id: "lexique", titre: "Lexique", resume: "Doctrine, façonnée, simulé…" },
  { id: "que-faire-si", titre: "Que faire si…", resume: "Les codes FA- et leur solution" },
  { id: "nouveautes", titre: "Nouveautés de la version", resume: "Ce qui a changé en {version}" },
  { id: "credits", titre: "Crédits et contact", resume: "Sources, signaler un problème" },
];

export const LEXIQUE: EntreeLexique[] = [
  {
    id: "archetype",
    terme: "Archétype (armure)",
    definition: "Famille d'une pièce d'armure qui fixe ses deux statistiques principales (par exemple Mitrailleur ou Parangon). L'optimiseur d'armures indique l'archétype à chercher quand il manque une pièce.",
    voirAussi: ["statistiques"],
  },
  {
    id: "artefact",
    terme: "Artefact",
    definition: "Objet de saison qui débloque des perks pour tous vos personnages. Le pilier « 3. Artefact » regarde si les perks choisis servent votre build.",
    voirAussi: ["doctrine"],
  },
  {
    id: "aspect",
    terme: "Aspect",
    definition: "Choix majeur d'une sous-classe : il change son fonctionnement et ouvre des emplacements de fragments.",
    voirAussi: ["doctrine", "fragment"],
  },
  {
    id: "contexte",
    terme: "Contexte du build",
    definition: "Neutre, PvE Roaming, PvE DPS ou PvP : il règle le poids de chaque pilier dans le score global, et celui de chaque statistique.",
    voirAussi: ["ponderation"],
  },
  {
    id: "doctrine",
    terme: "Doctrine",
    definition: "Dans Forge Armory, l'ensemble sous-classe, super, aspects et fragments. Elle se compose dans le bloc « Doctrine et Élément ».",
    voirAussi: ["aspect", "fragment"],
  },
  {
    id: "donnees-jeu",
    terme: "Données du jeu",
    definition: "Le fichier que Bungie publie avec tous les objets du jeu (le « Manifest »). L'appli le télécharge une fois, environ 200 Mo, et le met à jour quand Bungie en publie un nouveau.",
  },
  {
    id: "etiquettes-recherche",
    terme: "Étiquettes de recherche",
    definition: "Pour affiner « Trouver un objet » : perk: (une perk), élément: (un élément), source:, type:, + devant un mot obligatoire, - devant un mot exclu, et des guillemets pour une phrase exacte. Chaque critère devient une étiquette qu'on retire d'un clic.",
    voirAussi: ["faconnee"],
  },
  {
    id: "faconnee",
    terme: "Façonnée",
    definition: "Arme créée à partir d'un schéma : vous choisissez ses perks colonne par colonne à la table de façonnage, et elle progresse en niveau quand vous l'utilisez. L'appli la repère par l'icône du jeu.",
    voirAussi: ["perk-ameliore"],
  },
  {
    id: "fragment",
    terme: "Fragment",
    definition: "Petit bonus de sous-classe, placé dans les emplacements ouverts par les aspects.",
    voirAussi: ["aspect"],
  },
  {
    id: "load-out",
    terme: "Load-out",
    definition: "Un build enregistré dans l'appli : vous le retrouvez dans l'onglet Load-outs ou le tiroir à droite, le rechargez dans Mon Build, l'équipez en jeu ou l'exportez.",
  },
  {
    id: "orbe-puissance",
    terme: "Orbe de puissance",
    definition: "Orbe lâché par certains effets ; le ramasser recharge votre super. Ses autres effets dépendent des mods de vos armures.",
    voirAussi: ["surcharge-arme"],
  },
  {
    id: "statistiques",
    terme: "Statistiques d'armure",
    definition: "Chaque statistique d'armure va de 0 à 200. Au-delà de 100 points, elle apporte en plus un bonus. L'optimiseur cherche les pièces qui approchent les valeurs que vous visez.",
    voirAussi: ["archetype"],
  },
  {
    id: "perk-ameliore",
    terme: "Perk amélioré",
    definition: "Version renforcée d'une perk, sur les armes façonnées et sur les armes à palier (T1 à T5) : le nombre de perks améliorées dépend du palier de l'arme.",
    voirAussi: ["faconnee"],
  },
  {
    id: "piece-maitresse",
    terme: "Pièce maîtresse",
    definition: "Arme ou armure améliorée au maximum (« masterwork ») : elle gagne des statistiques. L'optimiseur peut supposer que toutes vos pièces le sont.",
    voirAussi: ["statistiques"],
  },
  {
    id: "ponderation",
    terme: "Pondération personnalisée",
    definition: "Vos propres poids pour les cinq piliers, total de 100 % : ils remplacent ceux du contexte dans le score global seulement.",
    voirAussi: ["contexte"],
  },
  {
    id: "simule",
    terme: "Simulé (en doré)",
    definition: "Ce que vous essayez dans l'appli sans le changer en jeu : perks, mods, ajustements. Tout ce qui est simulé est marqué en doré ; « Revenir au roll réel » annule. Rien n'est modifié dans le jeu tant que vous n'avez pas confirmé une action dans une fenêtre dorée.",
    voirAussi: ["load-out"],
  },
  {
    id: "surcharge-arme",
    terme: "Surcharge d'arme",
    definition: "Effet qui augmente les dégâts des armes d'un élément donné pendant un temps.",
    voirAussi: ["orbe-puissance"],
  },
  {
    id: "verbe",
    terme: "Verbe d'élément",
    definition: "Effet de sous-classe nommé par le jeu (Brûlure, Gel, Rebond…). Le pilier « 4. Effets du Build » regarde quels effets votre build déclenche et s'ils s'enchaînent.",
    voirAussi: ["doctrine"],
  },
];

export const FICHES_FA: FicheFA[] = [
  { code: "FA-CNX-01", pourquoi: "Bungie limite la durée d'une connexion ; passé ce délai, l'appli ne peut plus lire votre compte.", queFaire: "Cliquez sur « Se reconnecter ». Votre build en cours vous attend au retour." },
  { code: "FA-CNX-02", pourquoi: "La page de connexion de Bungie a été fermée ou n'a pas répondu.", queFaire: "Cliquez sur « Réessayer » et terminez la connexion sur bungie.net." },
  { code: "FA-CNX-03", pourquoi: "Le lien de retour de Bungie a déjà servi ou a expiré.", queFaire: "Relancez la connexion depuis l'appli, sans réutiliser une ancienne page." },
  { code: "FA-CNX-04", pourquoi: "Ce compte Bungie n'est relié à aucun compte Destiny 2.", queFaire: "Vérifiez sur bungie.net que vous êtes connecté avec le bon compte, ou reliez-y votre plateforme de jeu." },
  { code: "FA-CNX-05", pourquoi: "Votre compte Bungie est relié à plusieurs comptes Destiny ; l'appli en choisit un.", queFaire: "Rien à faire si c'est le bon. Sinon, vérifiez vos comptes reliés sur bungie.net." },
  { code: "FA-CNX-06", pourquoi: "Cette copie de l'appli a été fabriquée sans ses réglages Bungie.", queFaire: "Téléchargez la dernière version depuis la page des versions du projet." },
  { code: "FA-RES-01", pourquoi: "L'appli n'arrive pas à joindre les serveurs de Bungie.", queFaire: "Vérifiez votre connexion Internet, puis cliquez sur « Réessayer ». Si elle fonctionne, attendez un peu : les serveurs de Bungie ont peut-être un souci." },
  { code: "FA-RES-02", pourquoi: "Bungie a mis ses services en maintenance.", queFaire: "Réessayez plus tard ; le compte Bungie Help sur les réseaux annonce la fin des maintenances." },
  { code: "FA-RES-03", pourquoi: "L'appli a envoyé trop de demandes en peu de temps.", queFaire: "Attendez quelques secondes, puis cliquez sur « Réessayer »." },
  { code: "FA-RES-04", pourquoi: "Les serveurs du jeu ne répondent pas, souvent pendant une mise à jour de Destiny.", queFaire: "Réessayez dans quelques minutes." },
  { code: "FA-RES-05", pourquoi: "Bungie a renvoyé une réponse que l'appli ne sait pas lire.", queFaire: "Réessayez ; si le message revient, copiez le détail technique pour le signaler." },
  { code: "FA-MAN-01", pourquoi: "Sans les données du jeu, l'appli ne peut afficher ni nommer les objets.", queFaire: "Cliquez sur « Charger les données du jeu » ; le téléchargement ne se fait qu'une fois." },
  { code: "FA-MAN-02", pourquoi: "Le téléchargement des données du jeu a été coupé.", queFaire: "Cliquez sur « Relancer » ; il reprend depuis le début." },
  { code: "FA-MAN-03", pourquoi: "Le fichier reçu est incomplet ou abîmé.", queFaire: "Cliquez sur « Retélécharger »." },
  { code: "FA-MAN-04", pourquoi: "Le stockage de votre navigateur ou de votre disque est plein.", queFaire: "Libérez de la place (fichiers, cache du navigateur), puis rechargez l'appli." },
  { code: "FA-MAN-05", pourquoi: "Bungie a publié de nouvelles données du jeu.", queFaire: "Rien à faire : l'appli les télécharge toute seule." },
  { code: "FA-MAN-06", pourquoi: "Les données du jeu enregistrées sur cet appareil sont abîmées.", queFaire: "Rien à faire : l'appli les reconstruit toute seule." },
  { code: "FA-INV-01", pourquoi: "L'objet a été déplacé ou démantelé en jeu depuis le dernier chargement.", queFaire: "Cliquez sur « Actualiser l'inventaire », puis recommencez." },
  { code: "FA-INV-02", pourquoi: "L'emplacement de destination (personnage ou Coffre) est plein.", queFaire: "Faites de la place en jeu ou dans l'appli, puis cliquez sur « Réessayer »." },
  { code: "FA-INV-03", pourquoi: "Le jeu interdit de transférer un objet porté.", queFaire: "Équipez-en un autre sur ce personnage, puis transférez celui-ci." },
  { code: "FA-INV-04", pourquoi: "L'objet attend au Courrier, où l'appli ne peut pas le prendre.", queFaire: "Récupérez-le auprès du Courrier en jeu, puis rechargez l'inventaire." },
  { code: "FA-INV-05", pourquoi: "Le jeu n'autorise qu'une arme exotique et une armure exotique équipées à la fois.", queFaire: "Retirez l'autre exotique de la même catégorie, puis recommencez." },
  { code: "FA-INV-06", pourquoi: "Le build demande une classe que vous n'avez sur aucun personnage.", queFaire: "Choisissez un build de l'une de vos classes." },
  { code: "FA-INV-07", pourquoi: "Un transfert passe par le Coffre en deux étapes ; la seconde n'a pas abouti.", queFaire: "Cliquez sur « Finir le transfert » : l'objet est en sécurité dans le Coffre." },
  { code: "FA-INV-08", pourquoi: "Certains objets sont liés à un personnage.", queFaire: "Rien à faire : il ne peut être utilisé que par ce personnage." },
  { code: "FA-JEU-01", pourquoi: "Une partie des pièces n'a pas pu être équipée.", queFaire: "Cliquez sur « Voir le détail » pour savoir lesquelles et pourquoi." },
  { code: "FA-JEU-02", pourquoi: "Le jeu refuse les changements d'équipement en pleine activité.", queFaire: "Passez en orbite ou dans une zone sociale, puis recommencez." },
  { code: "FA-JEU-03", pourquoi: "Bungie a refusé ce changement et en donne la raison.", queFaire: "Lisez la raison indiquée ; rien d'autre n'a été modifié." },
  { code: "FA-JEU-04", pourquoi: "Les mods choisis coûtent plus d'énergie que la pièce n'en a.", queFaire: "Retirez un mod : le score ignore ceux qui dépassent." },
  { code: "FA-STO-01", pourquoi: "Le stockage de ce navigateur est plein.", queFaire: "Exportez vos builds pour les garder, puis supprimez ceux qui ne servent plus." },
  { code: "FA-STO-02", pourquoi: "Ce navigateur (souvent en navigation privée) refuse l'enregistrement local.", queFaire: "Ouvrez l'appli dans une fenêtre normale, ou exportez vos builds avant de fermer." },
  { code: "FA-STO-03", pourquoi: "Le fichier choisi n'a pas le format d'un build Forge Armory.", queFaire: "Choisissez un fichier exporté par Forge Armory (.json)." },
  { code: "FA-STO-04", pourquoi: "Sur le site, vos builds sont enregistrés dans ce navigateur seulement.", queFaire: "Exportez-les de temps en temps : vider le cache du navigateur les effacerait." },
  { code: "FA-APP-00", pourquoi: "L'appli a rencontré une erreur qu'elle ne sait pas nommer.", queFaire: "Rien n'a été modifié en jeu. Copiez le détail pour le signaler sur la page du projet." },
];

export const SYNONYMES: Record<string, string> = {
  surtension: "surcharge-arme",
  "orbe de pouvoir": "orbe-puissance",
  fabriquee: "faconnee",
  craft: "faconnee",
  forgee: "faconnee",
  masterwork: "piece-maitresse",
  palier: "statistiques",
  tier: "perk-ameliore",
  manifest: "donnees-jeu",
  loadout: "load-out",
  simule: "simule",
};
