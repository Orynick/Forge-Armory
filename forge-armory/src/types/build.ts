import { DefinitionHash } from "./manifest";

/** Les 6 stats d'armure (Armor 3.0) */
export type StatKey =
  | "sante" // Health
  | "melee"
  | "grenade"
  | "super"
  | "classe" // Class ability
  | "arme"; // Weapons

export type StatBlock = Record<StatKey, number>;

export type DamageElement =
  | "solaire"
  | "arc"
  | "abyssal" // Vide
  | "stase"
  | "filobscur" // Strand
  | "prismatique";

export interface SubclassConfig {
  /** FR : null tant que l'utilisateur n'a pas choisi de classe - aucune classe n'est sélectionnée par défaut, demande explicite de l'utilisateur. / EN: null until the user picks a class - no class is selected by default, explicit user request. */
  classe: "titan" | "chasseur" | "arcaniste" | null;
  /** FR : null tant qu'aucune sous-classe n'est choisie. Avant, "abyssal" était codé en dur au démarrage : la Doctrine s'affichait donc pré-sélectionnée sur Abyssal alors que RIEN n'avait été chargé, d'où des aspects non sélectionnables tant qu'on n'avait pas changé de classe puis fait retour (ce qui déclenchait enfin un vrai chargement). / EN: null until a subclass is chosen. Previously "abyssal" was hardcoded at startup: Doctrine showed up pre-selected on Void while NOTHING had been loaded, hence aspects being unselectable until switching class and back (which finally triggered a real load). */
  element: DamageElement | null;
  /** FR : hash de l'objet sous-classe choisi (Manifest) - permet de relire ses options ailleurs (ex: "Mon build") sans re-télécharger la liste des sous-classes possédées. / EN: hash of the chosen subclass item (Manifest) - lets other places (e.g. "Mon build") re-read its options without re-fetching the owned subclasses list. */
  subclassItemHash?: DefinitionHash;
  superHash: DefinitionHash;
  /** FR : TOUJOURS 2 aspects, Prismatique comprise. Le code supposait 3 en Prismatique jusqu'au 04/08/2026 - c'était faux. / EN: ALWAYS 2 aspects, Prismatic included. */
  aspectHashes: DefinitionHash[];
  fragmentHashes: DefinitionHash[]; // 4 à 6 selon les slots débloqués
  /** FR : hash de la capacité de Mêlée choisie - 0 si non sélectionnée (pas encore de sélecteur dans l'UI). / EN: hash of the chosen Melee ability - 0 if not selected (no picker in the UI yet). */
  meleeHash: DefinitionHash;
  /** FR : hash de la Grenade choisie - 0 si non sélectionnée (pas encore de sélecteur dans l'UI). / EN: hash of the chosen Grenade - 0 if not selected (no picker in the UI yet). */
  grenadeHash: DefinitionHash;
  /** FR : hash de la Compétence de classe choisie - 0 si non sélectionnée. / EN: hash of the chosen Class Ability - 0 if not selected. */
  classeHash: DefinitionHash;
  /** FR : hash du type de Saut choisi - 0 si non sélectionné. / EN: hash of the chosen Jump type - 0 if not selected. */
  sautHash: DefinitionHash;
}

export interface ArtifactSelection {
  /**
   * FR : ⚠️ CHANGÉ (04/08/2026) - on identifie l'artefact par un id lisible
   * (ex: "tablet-of-ruin") plutôt que par un hash Manifest. Raison : notre
   * source pour les artefacts est la base de connaissance (Markdown), qui ne
   * fournit pas de hash. Un id dérivé du nom est stable et lisible dans un
   * loadout sauvegardé. À revoir si on branche un jour l'artefact sur le
   * Manifest.
   * EN: ⚠️ CHANGED (2026-08-04) - the artifact is identified by a readable id
   * rather than a Manifest hash, because our source (the Markdown knowledge
   * base) provides no hash. Revisit if artifacts are ever read from the
   * Manifest.
   */
  artifactId?: string;
  /** FR : clés des perks choisis, au format "idArtefact:tier:nomPerk" (voir clePerk dans SelecteurArtefact ; commentaire corrigé le 27/09/2026, il indiquait un format périmé). / EN: chosen perk keys, formatted "artifactId:tier:perkName" (see clePerk). */
  perkCles?: string[];
  /** FR : conservés pour compatibilité avec les loadouts enregistrés avant ce changement - non utilisés par le sélecteur actuel. / EN: kept for compatibility with loadouts saved before this change. */
  artifactHash?: DefinitionHash;
  perkHashes?: DefinitionHash[];
}

export type SlotArme = "cinetique" | "energie" | "lourde";
export type SlotArmure = "casque" | "gants" | "torse" | "jambes" | "marque";

export interface GearPiece {
  itemInstanceId?: string; // présent si l'objet vient de l'inventaire réel
  itemHash: DefinitionHash;
  nom?: string; // nom lisible (Manifest), pour l'affichage dans l'éditeur de build
  icone?: string; // URL complète de la miniature (Manifest), pour l'affichage
  /**
   * FR : Emplacement explicite de la pièce, plutôt que de déduire sa place
   * de sa position dans le tableau `armes`/`armure` - plus fiable et plus
   * clair quand on ajoute une pièce depuis la recherche ou l'inventaire.
   * EN: Explicit slot for the piece, rather than inferring its place from
   * its position in the `armes`/`armure` array - more reliable and clearer
   * when adding a piece from search or inventory.
   */
  slot: SlotArme | SlotArmure;
  stats: Partial<StatBlock>;
  perkHashes: DefinitionHash[]; // rolls d'armes / mods d'armure équipés
  isExotic: boolean;
  /**
   * FR : Classe requise pour porter cette pièce (armure uniquement -
   * absent/undefined pour une arme ou une pièce universelle). Utilisé pour
   * filtrer l'inventaire affiché selon la classe sélectionnée.
   * EN: Class required to wear this piece (armor only - absent/undefined
   * for a weapon or a universal piece). Used to filter the displayed
   * inventory by the selected class.
   */
  classeRequise?: "titan" | "chasseur" | "arcaniste";
  /**
   * FR : d'où vient l'objet - un personnage, le coffre ou le courrier (récupération). Absent pour les objets ajoutés depuis la recherche (non possédés). Un objet au courrier ne peut ni être équipé ni transféré : il faut d'abord le récupérer en jeu.
   * EN: where the item comes from - a character, the vault or the postmaster. Absent for search-added items (not owned). A postmaster item can neither be equipped nor transferred: it must first be picked up in game.
   */
  origine?: "coffre" | "titan" | "chasseur" | "arcaniste" | "courrier";
  /** FR : actuellement équipé sur son personnage d'origine (vs simplement dans l'inventaire). / EN: currently equipped on its origin character (vs just in inventory). */
  equipe?: boolean;
  /** FR : mêmes perks que perkHashes, mais groupés par colonne de socket (index) pour un affichage façon jeu dans "Mon build". / EN: same perks as perkHashes, but grouped by socket column (index) for an in-game-style display in "Mon build". */
  perksParColonne?: Array<{ socketIndex: number; hash: DefinitionHash }>;
  /**
   * FR : ⚠️ AJOUT (13/10/2026, v0.4.7) - perks DISPONIBLES sur CET exemplaire, par index de prise (composant 310 de Bungie : ce que l'exemplaire peut porter dans chaque prise, par exemple les canons ou chargeurs entre lesquels on bascule en jeu). Armes possédées seulement. `undefined` = donnée non lue (on ne sait pas), `{}` = aucune alternative. Sert à la vue Inventaire de la Forge (quatre niveaux de perks).
   * EN: ⚠️ ADDED - perks available on THIS instance per socket index (weapons AND, since v0.4.12, armor); undefined = not read.
   */
  plugsDisponiblesParColonne?: Record<number, DefinitionHash[]>;
  /** FR : ⚠️ AJOUT (26/10/2026) - parmi les plugs disponibles, ceux que l'API dit RÉELLEMENT insérables (`canInsert`) ; absent quand l'API ne donne pas l'indicateur. Sert à retrouver le « + » d'une armure dont l'ajustement équipé n'est pas directionnel. / EN: the plugs the API says are insertable; absent when unknown. */
  plugsInsertablesParColonne?: Record<number, DefinitionHash[]>;
  /**
   * FR : ⚠️ AJOUT (14/10/2026, v0.4.9) - posés UNIQUEMENT par `lib/forge/appliquerSimulation.ts` sur une COPIE de la pièce (jamais sur le build enregistré) : `perksSimules` = au moins une colonne de cette arme est remplacée par un perk simulé dans la Forge ; `perkHashesReels` = les perks RÉELS de l'exemplaire avant remplacement (pour que les fenêtres « Détails » marquent le vrai roll) ; `nbColonnesSimulees` = combien de colonnes.
   * Dans la copie, `perkHashes` et `perksParColonne` contiennent les perks SIMULÉS : c'est ce que lit le score. EN: ⚠️ ADDED - set only on a COPY by the simulation overlay: flags, the real perks, and the number of simulated columns.
   */
  perksSimules?: boolean;
  perkHashesReels?: DefinitionHash[];
  perksParColonneReels?: Array<{ socketIndex: number; hash: DefinitionHash }>;
  nbColonnesSimulees?: number;
  /**
   * FR : ⚠️ AJOUT (20/10/2026, branche draft-optimiseur) - l'exemplaire est RÉELLEMENT masterwork (un plug de la catégorie `armor.masterworks` est actif sur la pièce). Lu à la lecture de l'inventaire, en même temps que les stats. Sert à l'optimiseur : l'option « supposer masterwork » n'applique son bonus HYPOTHÉTIQUE qu'aux pièces qui ne le sont PAS (évite le double comptage, les stats lues incluent déjà le bonus réel). `undefined` = donnée non lue (pièce ajoutée depuis la recherche, non possédée).
   * EN: the instance is REALLY masterworked (an `armor.masterworks` plug is active on the piece). Read with the stats at inventory time. Used by the optimizer: the "assume masterwork" option only applies its HYPOTHETICAL bonus to pieces that are NOT (avoids double counting; read stats already include the real bonus). undefined = not read (search-added, not owned).
   */
  estMasterwork?: boolean;
  /**
   * FR : ⚠️ AJOUT (20/10/2026, branche draft-optimiseur) - stats INTRINSÈQUES de l'exemplaire (plugs `armor_stats` du Manifest, SANS mods ni masterwork). La règle du masterwork (+5) classe les « trois plus basses » sur CES stats, pas sur le total (comportement observé en jeu, voir lib/bungie/inventaire.ts). Sert à l'optimiseur (option « supposer masterwork »). `undefined` = non lu. Armure possédée uniquement.
   * EN: the instance's INTRINSIC stats (`armor_stats` plugs, WITHOUT mods or masterwork). The masterwork rule (+5) ranks the "three lowest" on THESE stats, not on the total (in-game behaviour, see lib/bungie/inventaire.ts). Used by the optimizer ("assume masterwork" option). undefined = not read. Owned armor only.
   */
  statsIntrinseques?: Partial<StatBlock>;
  /**
   * FR : ⚠️ AJOUT (branche draft-mod-armures, fusion 28/10/2026) - posés UNIQUEMENT par `lib/forge/appliquerSimulation.ts` sur une COPIE d'une ARMURE (jamais sur le build enregistré) quand au moins un de ses MODS est simulé : `modsSimules` = la simulation existe ; `statsReelles` = les six statistiques RÉELLES de l'exemplaire avant simulation (pour que les fenêtres « Détails » et Mon Build affichent le vrai total) ; `nbModsSimules` = combien d'emplacements de mods simulés. Dans la copie, `perkHashes` / `perksParColonne` contiennent les MODS SIMULÉS et `stats` les statistiques recalculées : c'est ce que lit le score (pilier stats_2_0 via `sommerStatsArmure`, et Pilier 2 via `extraireTextesEffetsBuild`).
   * EN: ⚠️ ADDED (draft-mod-armures, merge 28/10/2026) - set only on a COPY of an ARMOR by the simulation overlay: the flags, the REAL stats before simulation, and the number of simulated mods. In the copy, `perkHashes`/`perksParColonne` hold the SIMULATED mods and `stats` the recomputed stats: this is what the score reads.
   */
  modsSimules?: boolean;
  /** FR : ⚠️ AJOUT (27/10/2026, « travaille sur le lien entre stats simulées et score ») - la simulation de mods de cette armure DÉPASSE l'énergie de la pièce : elle est IGNORÉE par le score (une configuration irréalisable en jeu ne doit pas le faire monter) ; `energieDepassee` = l'excédent. / EN: ⚠️ ADDED - this armor's mod simulation exceeds its energy: ignored by the score. */
  simulationRejetee?: boolean;
  energieDepassee?: number;
  statsReelles?: Partial<StatBlock>;
  nbModsSimules?: number;
  /**
   * FR : ⚠️ AJOUT (28/10/2026, branche draft-mod-armures) - les six statistiques RÉELLES du jeu pour une ARMURE, lues dans le composant 304 (`ItemStats`) de l'API Bungie par `lib/bungie/inventaire.ts`, la valeur 0 comprise. Posé quand le composant est présent (aucune clé si absent) ; jamais sur une arme. Quand les SIX sont là, elles deviennent les `stats` de la pièce (elles font foi) et la reconstruction d'après le Manifest est gardée dans `statsReconstruites` ; sinon `stats` reste la reconstruction et `statsJeu` garde quand même ce que le jeu a donné (pour le diagnostic).
   * EN: ⚠️ ADDED - the REAL in-game stats of an ARMOR piece, read from Bungie's component 304 (ItemStats) by the inventory loader; zero included. Set when the component is present (no key when absent); never on weapons. When all SIX are present they become the piece's `stats` and the Manifest reconstruction is kept in `statsReconstruites`; otherwise `stats` stays the reconstruction and `statsJeu` still holds what the game gave (for diagnostics).
   */
  statsJeu?: Partial<StatBlock>;
  /**
   * FR : ⚠️ AJOUT (30/11/2026, branche draft-stats-arme, lot 1) - les VRAIES statistiques du jeu pour une ARME, lues dans le composant 304 (`ItemStats`) de l'API Bungie par `lib/bungie/inventaire.ts` : clé = `statHash` du Manifest, valeur telle que le jeu la donne (0 compris ; tout ce qui est équipé sur l'exemplaire est inclus : canon, chargeur, perks à bonus permanent, pièce maîtresse, mod). TOUTES les stats de l'exemplaire sont gardées, y compris les cachées (Aide à la visée, Zoom, Efficacité en l'air, Direction du recul) ; les noms (français) sont résolus à l'affichage via le Manifest. Posé quand le composant est présent (aucune clé si absent) ; JAMAIS sur une armure (`statsJeu` garde les six). Comme `statsJeu`, ce champ est RETIRÉ des exports et des builds enregistrés (Article X, `pieceExportable`) et n'a AUCUN effet sur le score.
   * EN: ADDED - the REAL in-game stats of a WEAPON, from Bungie's component 304, keyed by statHash; stripped from exports/saved builds like `statsJeu` (Article X); never on armor; no effect on the score.
   */
  statsJeuArme?: Record<number, number>;
  /**
   * FR : ⚠️ AJOUT (28/10/2026) - la reconstruction des statistiques d'après les plugs du Manifest, gardée à part quand les `stats` viennent du jeu (`statsJeu` complet) : c'est le côté « appli » de la comparaison du diagnostic des statistiques de base. Absente quand le jeu n'a pas remplacé `stats`.
   * EN: ⚠️ ADDED - the Manifest-plug reconstruction of the stats, kept aside when `stats` comes from the game (complete `statsJeu`): the "app" side of the base-stats diagnostic comparison. Absent when the game did not replace `stats`.
   */
  statsReconstruites?: Partial<StatBlock>;
  /** FR : nom officiel de l'élément de l'arme (Cinétique/Solaire/Arc/Abyssal/Stase/Filobscur), résolu via le Manifest - absent pour l'armure. / EN: weapon's official element name (Kinetic/Solar/Arc/Void/Stasis/Strand), resolved via the Manifest - absent for armor. */
  elementArme?: string;
  /** FR : URL de l'icône officielle de l'élément (résolue via le Manifest), pour affichage visuel au lieu du texte. / EN: URL of the element's official icon (resolved via the Manifest), for visual display instead of text. */
  elementArmeIcone?: string;
  /** FR : nom de rareté résolu via le Manifest (Commun/Rare/Légendaire/Exotique...), pour le futur filtre du Coffre. / EN: rarity name resolved via the Manifest (Common/Rare/Legendary/Exotic...), for the future Vault filter. */
  rarete?: string;
  /** FR : type d'arme lisible (Fusil à pompe, Lance-roquettes...), pour le futur filtre du Coffre - absent pour l'armure. / EN: readable weapon type (Shotgun, Rocket Launcher...), for the future Vault filter - absent for armor. */
  typeArme?: string;
  /** FR : type d'armure lisible (Casque, Gants...), pour le filtre du Coffre - absent pour les armes. / EN: readable armor type (Helmet, Gauntlets...), for the Vault filter - absent for weapons. */
  typeArmure?: string;
  /**
   * FR : Hash du set d'armure auquel appartient cette pièce (Armor 3.0,
   * depuis Edge of Fate/Monument of Triumph). Absent pour les armes et pour
   * les pièces qui n'appartiennent à aucun set nommé. En jeu, une pièce
   * exotique n'appartient jamais à un set légendaire.
   * EN: Hash of the armor set this piece belongs to (Armor 3.0, since Edge
   * of Fate/Monument of Triumph). Absent for weapons and for pieces that
   * belong to no named set. In-game, an exotic piece never belongs to a
   * legendary set.
   */
  setHash?: DefinitionHash;
  /**
   * FR : ⚠️ AJOUT (19/10/2026, branche test, analyse de la spec Bungie v2.21.9) - PALIER ("gear tier") de l'exemplaire, lu dans le composant 300 (instances) du profil (spec : « Gear Tier, if applicable, fished up from the unlock value items.gear_tier »). C'est ce palier qui décide quelle VERSION d'un perk amélioré s'applique à un exemplaire possédé (TODO Forge, point ouvert n°2). `undefined` = palier absent de la réponse ou donnée non lue (on n'affirme rien). Sens exact des valeurs à contrôler avec le diagnostic sur des exemplaires réels.
   * EN: gear tier of this owned instance, from profile component 300; decides which enhanced-perk version applies to it (Forge TODO open point #2). undefined = absent/not read. Value meaning to be confirmed on real instances.
   */
  gearTier?: number;
  /**
   * FR : ⚠️ AJOUT (24/10/2026), demande de l'utilisateur (diagnostic des coûts d'énergie des mods) - énergie de l'EXEMPLAIRE d'une armure, lue dans ses données d'instance Bungie : `capacite` = budget d'énergie pour équiper des mods (10 pour une pièce masterworked, 11 avec Artifice, d'après la documentation du projet) ; `utilisee` = énergie déjà consommée par ses mods. Absent si l'instance n'en porte pas (arme, ancien inventaire à recharger). Ne sert pour l'instant qu'au diagnostic `lib/forge/diagnosticEnergie.ts`.
   * EN: ⚠️ ADDED - energy of the armor INSTANCE as read from Bungie instance data: `capacite` = mod energy budget, `utilisee` = energy already spent by its mods. Absent when the instance has none. Only used by the energy-cost diagnostic for now.
   */
  energie?: { capacite: number; utilisee: number };
}

export interface BuildDraft {
  id: string;
  nom: string;
  /** FR : contexte d'usage, qui pondère les piliers ET les statistiques (voir lib/scoring/stats.ts et lib/scoring/pillars.ts). Optionnel : "neutre" par défaut, et les loadouts enregistrés avant ce champ restent valides. / EN: usage context, weighting both pillars AND stats. Optional, defaults to "neutre". */
  contexte?: "neutre" | "roaming" | "dps" | "pvp";
  subclass: SubclassConfig;
  artifact: ArtifactSelection;
  armes: GearPiece[]; // Cinétique / Énergie / Lourde
  // 5 pièces : Casque / Gants / Torse / Jambes / Marque de classe.
  // L'exotique (si équipée) est l'une de ces 5 pièces (isExotic: true),
  // pas une pièce en plus — sinon ses stats sont exclues du calcul du
  // pilier 5 (bug détecté par les tests du 01/08/2026, corrigé ici).
  armure: GearPiece[];
  /**
   * FR : ⚠️ AJOUT (20/10/2026, branche draft-optimiseur, fusion 28/10/2026) - AJUSTEMENTS MANUELS des stats du build
   * (boutons −/+ à côté de chaque barre, granularité 5 points) : c'est un DELTA appliqué aux stats
   * réelles du build (armure + bonus de fragments), simulant par exemple des mods non équipés ou un
   * masterwork hypothétique. Borné : le TOTAL ajusté est clampé à [0, 200] (STAT_MAX) par stat - les
   * surcharges liées aux charges d'armure (Fonts) ne sont PAS comptées ici, elles restent dans le pilier
   * « Effets du Build ». Quand au moins un ajustement est non nul, le score lié est marqué du badge
   * « simulé ». `undefined` ou vide = aucun ajustement (comportement historique, score inchangé).
   * EN: MANUAL stat adjustments (the −/+ buttons next to each bar, 5-point granularity): a DELTA applied to
   * the build's real stats (armor + fragment bonuses), simulating e.g. unequipped mods or a hypothetical
   * masterwork. Clamped: the ADJUSTED total is clamped to [0, 200] (STAT_MAX) per stat - Armor Charge
   * overcharges (Fonts) are NOT counted here, they stay in the "Effects of the Build" pillar. When at
   * least one adjustment is non-zero, the related score carries the "simulated" badge.
   */
  ajustementsStats?: Partial<Record<StatKey, number>>;
}


const SLOTS_ARME: SlotArme[] = ["cinetique", "energie", "lourde"];

/**
 * FR : Place une pièce (arme ou armure) dans le build, à son emplacement
 * (`piece.slot`) - remplace la pièce déjà présente à cet emplacement s'il y
 * en avait une. Utilisé par les boutons "+ Ajouter au build" de la
 * recherche et de l'inventaire.
 * EN: Places a piece (weapon or armor) in the build, at its slot
 * (`piece.slot`) - replaces the piece already there, if any. Used by the
 * "+ Add to build" buttons in search and inventory.
 */
export function poserPieceDansBuild(build: BuildDraft, piece: GearPiece): BuildDraft {
  if (SLOTS_ARME.includes(piece.slot as SlotArme)) {
    const armes = build.armes.filter((a) => a.slot !== piece.slot);
    armes.push(piece);
    return { ...build, armes };
  }
  const armure = build.armure.filter((a) => a.slot !== piece.slot);
  armure.push(piece);
  return { ...build, armure };
}

/** Résultat du scoring, un score par pilier (0-100) + score global pondéré */
export interface PillarScore {
  pilier:
    | "element_doctrine"
    | "verbes_element"
    | "perks_artefact"
    | "loot_coherence"
    | "stats_2_0";
  score: number; // 0-100
  /** FR : ⚠️ CHANGÉ (04/08/2026) - le poids n'est plus fixe à 0.20 : il dépend du CONTEXTE du build (voir lib/scoring/stats.ts et lib/scoring/pillars.ts). / EN: no longer a flat 0.20 - depends on the build CONTEXT. */
  poids: number;
  details: string[]; // justification lisible (ex: "Grenade au palier T10 requis par Caresse du Ver : OK")
  /**
   * FR : ⚠️ AJOUT (20/10/2026, branche draft-optimiseur, fusion 28/10/2026) - version ANNOTÉE des lignes de
   * `details` : chaque ligne porte un drapeau `simule` (un effet provenant d'un perk choisi
   * dans la Forge). Présent UNIQUEMENT quand au moins un effet est simulé ; sinon
   * l'affichage retombe sur `details` (texte seul). Sert au badge « simulé » dans
   * PilierCarte (même badge que dans Mon Build). Le texte porte AUSSI le suffixe
   * « 🔨 simulé » dans `details`, pour la fiche/export texte.
   * EN: ⚠️ ADDED (draft-optimiseur, merge 28/10/2026) - annotated version of `details` lines:
   * each line carries a `simule` flag (an effect coming from a perk chosen in the Forge).
   * Present ONLY when at least one effect is simulated; otherwise the display falls back
   * to `details`. Used for the "simulated" badge in PilierCarte (same badge as in Mon Build).
   */
  detailsMarques?: DetailLigne[];
}

/** FR : une ligne de détail d'un pilier, avec son drapeau « simulé ». / EN: a pillar detail line, with its "simulated" flag. */
export interface DetailLigne {
  texte: string;
  simule: boolean;
}

export interface BuildScoreResult {
  buildId: string;
  scoreGlobal: number; // somme(score * poids), sur 100
  piliers: PillarScore[];
  /** FR : Stats déjà sommées, réutilisables par l'UI (évite un second calcul). / EN: Already-summed stats, reusable by the UI (avoids a second computation). */
  statsTotales: StatBlock;
  /**
   * FR : ⚠️ AJOUT (24/08/2026) - taux de complétion du build, affiché À CÔTÉ
   * du score plutôt que fondu dedans. Décision prise avec l'utilisateur : un
   * build incomplet ne doit pas être pénalisé SILENCIEUSEMENT, on note ce
   * qui est équipé et on indique séparément ce qui manque. Sans ça, un score
   * de 60 pouvait vouloir dire « build médiocre » ou « build à moitié
   * rempli » - deux situations très différentes, impossibles à distinguer.
   * EN: ⚠️ ADDED - build completion rate, shown NEXT TO the score rather
   * than folded into it. An incomplete build shouldn't be penalised
   * SILENTLY: we score what's equipped and separately state what's missing.
   * Otherwise a score of 60 could mean "mediocre build" or "half-filled
   * build" - two very different situations.
   */
  completion: {
    /** FR : pourcentage d'emplacements remplis (0-100). / EN: percentage of filled slots. */
    taux: number;
    remplis: number;
    total: number;
    /** FR : libellés de ce qui manque, pour l'afficher tel quel. / EN: labels of what's missing. */
    manquants: string[];
  };
}
