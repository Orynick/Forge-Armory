// FR : Recapitulatif visuel du build en cours - armes (ordonnees Cinetique/
// Energie/Lourde) a gauche, armure a droite (perks groupes par colonne de
// socket, comme en jeu), section Doctrine detaillee (tout ce qui est
// selectionnable + ce qui est selectionne + les effets) en dessous, et
// point d'entree du seul bouton qui touche VRAIMENT votre compte :
// "Equiper".
//
// EN: Visual recap of the current build - weapons (ordered Kinetic/
// Energy/Power) on the left, armor on the right (perks grouped by socket
// column, like in-game), a detailed Doctrine section (everything
// selectable + what's selected + the effects) below, and the entry point
// of the ONLY button that REALLY touches your account: "Equip".

import VignetteArme from "./VignetteArme";   // ⚠️ AJOUT (14/10/2026, v0.4.10)
// ⚠️ CHANGÉ (16/12/2026, lot B, B11-analyseur, revue #101) - sur les BoutonEquerre de ce fichier, les réglages de taille inline (padding, minHeight, height, fontSize, border, borderRadius, background) sont retirés : la charte .fa-eq fixe la taille ; seuls les propriétés de placement (margin*, flex*, width, display, gap…) sont gardées. / EN: on this file's BoutonEquerre buttons, inline sizing (padding, minHeight, height, fontSize, border, borderRadius, background) is removed: charter .fa-eq owns the size; only layout properties are kept.
import { estFaconnee } from "../lib/forge/faconnee";
import MessagePrerequis from "./MessagePrerequis";   // ⚠️ AJOUT (12/12/2026, ergonomie lot A, A3.4)
import { BlocRepliable, useBlocRepliable } from "./BlocRepliable";   // FR : AJOUT (22/11/2026, TODO §30) - encart à équerres du pack v14.
import PastilleContexte, { ECHELLE_CONTEXTE_RANGEE } from "./PastilleContexte";
import BoutonAction from "./BoutonAction";   // ⚠️ AJOUT : « Équiper le build en jeu » en bouton charte (réutilise `actions.appliquer-en-jeu`, comme la fenêtre Détails)
import BoutonEquerre from "./charte/BoutonEquerre";   // ⚠️ AJOUT (15/12/2026, lot B, B1.2) : « Équiper » doré à équerres. / EN: gold corner button.
// FR : ⚠️ CHANGÉ (24/12/2026, ergonomie lot C2, C2-2) - le choix du personnage natif devient un MenuChoix, sans changer la cible d'équipement. / EN: ⚠️ CHANGED - the native character choice becomes a MenuChoix, without changing the equip target.
import MenuChoix from "./charte/MenuChoix";
// ⚠️ CHANGÉ (15/12/2026, lot B, B1.1, revue #91) : commentaire « Équiper le build en jeu » remis sur l'import BoutonAction (sa ligne d'origine). / EN: comment restored to its original line.
import { useConfirmation } from "./charte/Confirmation";   // ⚠️ AJOUT (15/12/2026, lot B, B1.1) : remplace window.confirm.
import { useInventairePartage } from "../lib/inventairePartage";   // ⚠️ AJOUT (15/12/2026, lot B, B3.4) : relecture partagée après un équipement réussi. / EN: shared re-read after a successful equip.
import MessageDefaut from "./MessageDefaut";   // ⚠️ AJOUT (15/12/2026, lot B, B7.3) : erreur d'équipement en code FA-. / EN: equip error as FA- code.
import { interpreterErreur, type ErreurInterpretee } from "../lib/codesDefaut";   // ⚠️ AJOUT (15/12/2026, lot B, B7.3) : catalogue FA-. / EN: FA- catalogue.
import { LIBELLES_CONTEXTE, ORDRE_CONTEXTES } from "./icones/BadgeContexte";
import type { ContexteBuild } from "../lib/scoring/stats";
import { useEffect, useMemo, useRef, useState } from "react";
import { Database } from "sql.js";
import { BuildDraft, GearPiece, SlotArme, SlotArmure, StatKey } from "../types/build";
import { LIBELLES_ELEMENT_FR as LIBELLES_ELEMENT } from "../data/libellesElements";
import { LIBELLES_SLOT, LIBELLES_CATEGORIE } from "../data/libellesUI";
import { STAT_MAX, sommerStatsArmure, PAS_AJUSTEMENT_STAT, appliquerAjustementsStats, aDesAjustementsStats, bornesAjustementStat } from "../lib/scoring/stats";
import { obtenirChampionsCouverts } from "../lib/scoring/verbes";
import { obtenirBonusSetsActifs } from "../lib/scoring/armorSets";
import RappelDoctrine from "./RappelDoctrine";
import BadgeSimule from "./BadgeSimule";   // ⚠️ AJOUT (20/10/2026, branche draft-optimiseur) : badge extrait pour réutilisation dans PilierCarte
import { recommanderArchetype } from "../data/recommandationArchetype";   // ⚠️ AJOUT (23/10/2026, branche draft-optimiseur) : bouton « Recommandation » sous les stats (simulation active)
import { surlignerVerbesConnus, IconeMunitionArme } from "./RenduTextePerk";   // ⚠️ 01/11/2026 : IconeElementArme retiré de l'import (inutilisé ici après union merge — le rendu élémentaire restait dans SelecteurInventaire, supprimé en N4c le 02/01/2027)

// FR : ⚠️ AJOUT (24/08/2026) - isole les mentions d'impact sur les stats
// (ex: "Grenade +10", "Santé -10 ▼") sur leur PROPRE LIGNE dans la
// description d'un fragment, demande de l'utilisateur. Ces notations
// arrivent aujourd'hui collées à la phrase principale ("...qui s'appliquent
// à vous. Santé -10 ▼"), ce qui les rend difficiles à repérer d'un coup
// d'œil.
// ⚠️ Motif VOLONTAIREMENT TOLÉRANT : détecte un nom de stat suivi d'un signe
// et d'un nombre (avec flèche optionnelle avant/après), sans dépendre d'un
// format exact - je n'ai pas pu vérifier le texte brut exact sur un
// exemple réel avant d'écrire ceci. À corriger si un cas concret ne se
// scinde pas correctement.
// EN: ⚠️ ADDED - isolates stat-impact mentions on their OWN LINE within a
// fragment's description. Deliberately TOLERANT pattern: matches a stat
// name followed by a sign and a number, without depending on an exact
// format I couldn't verify against a real example beforehand.
const MOTIF_IMPACT_STAT = /(?=\s(?:▲|▼)?\s*(?:Santé|Mêlée|Grenade|Super|Classe|Arme)\s*[+-]\s*\d+)/g;

function formaterDescriptionAvecRetours(texte: string): string {
  return texte.replace(MOTIF_IMPACT_STAT, "\n").trim();
}
import IconeSlotArmure from "./icones/IconeSlotArmure";
import IconeTypeArme from "./icones/IconeTypeArme";
import { obtenirSecoursTypeArme } from "../lib/manifest/typeArmeSecours";
import IconeAntiChampion, { TypeChampion, LIBELLES_CHAMPION } from "./icones/IconeAntiChampion";
import { DestinyMembership, Personnage } from "../lib/bungie/api";
import { equiperObjet, equiperPlusieursObjets, diagnostiquerExistenceObjet } from "../lib/bungie/equiper";
import { obtenirOptionsSousClasse, CategorieSocket, GroupeSocket, obtenirAntiChampion, obtenirAntiChampionArmure, obtenirIconesPerksArme, raccourcirNom, obtenirBonusSet, obtenirBonusStatsDoctrine, obtenirTypeMunition, obtenirCategoriesObjet } from "../lib/manifest/doctrine";
import { contenuResumePiece } from "./resumePiece";   // FR : ⚠️ CHANGÉ (19/12/2026, lot C1, C1-2) - `texteSurvol` retiré de l'import (son seul usage était le `title` de ligne, supprimé), `contenuResumePiece` ajouté : contenu texte de la bulle « résumé de pièce » sur la vignette (endroit 6, option B décidée par Ory). ⚠️ CHANGÉ (01/01/2027, nettoyage, N4a) : importé depuis `./resumePiece` (déplacé à l'identique hors de SelecteurInventaire). / EN: `texteSurvol` removed from the import (its only use was the row `title`, deleted), `contenuResumePiece` added: text content of the "piece summary" tooltip on the thumbnail (place 6, option B decided by Ory). CHANGED (cleanup N4a): imported from `./resumePiece`.
import InfobullePerk from "./InfobullePerk";   // FR : ⚠️ AJOUT (19/12/2026, lot C1, C1-2) - l'infobulle de perk remplace les `title` de Mon Build (spec §2.2 endroits 4, 5, 6). / EN: the perk tooltip replaces Mon Build's `title`s (spec §2.2 places 4, 5, 6).
import { urlVisuel } from "../lib/visuelsForge";   // ⚠️ AJOUT (29/10/2026) : icône du bouton « Optimiseur »
// ⚠️ AJOUT (branche draft-mod-armures) : édition des MODS d'armure dans la pop-up Détails de Mon Build (même magasin partagé que la Forge).
import { deltaStatsArmure, pieceReelle } from "../lib/forge/appliquerSimulation";   // ⚠️ AJOUT (27/10/2026) ; ⚠️ AJOUT (30/10/2026) : `pieceReelle` (la fenêtre UNIQUE reçoit la pièce réelle)
import FenetreDetailsPiece from "./FenetreDetailsPiece";   // ⚠️ AJOUT (30/10/2026) : la fenêtre de détails UNIQUE (Build Analyzer et Forge)
import StatsArmure from "./StatsArmure";   // ⚠️ AJOUT (27/10/2026)


const ORDRE_ARMES: SlotArme[] = ["cinetique", "energie", "lourde"];
const ORDRE_ARMURE: SlotArmure[] = ["casque", "gants", "torse", "jambes", "marque"];

// FR : ⚠️ RETIRÉ (24/08/2026) - dictionnaire local supprimé, dupliqué dans 3
// fichiers, remplacé par l'import centralisé (corrige "Arc" ->
// "Cryo-électrique"). Les suffixes "(Vide)"/"(Strand)" de ce dictionnaire-ci
// étaient absents des deux autres versions - autre preuve que la
// duplication avait déjà divergé.


interface Props {
  build: BuildDraft;
  membership: DestinyMembership | null;
  personnages: Personnage[];
  db?: Database | null;
  /** FR : callback de réinitialisation du build (bouton affiché à côté d'"Équiper") - optionnel, le bouton n'apparaît pas si absent. / EN: build reset callback (button shown next to "Equip") - optional, the button doesn't appear if absent. */
  onReinitialiser?: () => void;
  /**
   * FR : ⚠️ AJOUT (07/10/2026, v0.3.17), demande de l'utilisateur - le CONTEXTE du build et son changement : les quatre boutons de contexte sont affichés EN HAUT de ce bloc, sous le titre (ils étaient dans une ligne « Contexte du Build » au-dessus
   * du bloc, supprimée). Facultatifs : sans eux, la rangée n'est pas affichée. / EN: ⚠️ ADDED - the build context and its setter: the four context buttons are shown at the top of this block, under its title.
   */
  contexte?: ContexteBuild;
  onChangerContexte?: (valeur: ContexteBuild) => void;
  /**
   * FR : ⚠️ AJOUT (14/10/2026, v0.4.9) - bouton « Forge » de la fenêtre Détails d'une ARME possédée (spécification du 12/10/2026, §1) : envoie l'arme à la vue Inventaire de la Forge (absent : pas de bouton). `build` est ici le build AVEC la simulation appliquée (armes marquées `perksSimules`) : le badge « simulé » et l'avertissement à l'équipement en dépendent. / EN: ⚠️ ADDED - Forge button of a weapon's Details window; `build` here has the simulation applied.
   */
  onOuvrirForge?: (piece: GearPiece) => void;
  /**
   * FR : ⚠️ AJOUT (20/10/2026, branche draft-optimiseur) - bouton −/+ à droite de chaque barre de
   * stat (ajustements manuels, granularité 5). Facultatif : sans lui, les barres restent en lecture seule.
   * Reçoit la stat et le NOUVEAU delta (multiple de 5, le total ajusté étant clampé à [0, 200]).
   * EN: the −/+ button right of each stat bar (manual adjustments, 5-point granularity). Optional.
   */
  onChangerAjustement?: (cle: StatKey, delta: number) => void;
  /**
   * FR : ⚠️ AJOUT (29/10/2026, main v0.5.7) - bouton « Optimiseur » sous le cadre « Statistiques du build » :
   * ouvre la FORGE directement sur l'optimiseur d'ARMURES (mods/pièces). / EN: "Optimizer" button under the
   * stats frame: opens the FORGE on the armor optimizer.
   */
  onOuvrirOptimiseur?: () => void;
  /**
   * FR : ⚠️ AJOUT (23/10/2026, branche draft-optimiseur, merge v0.6.0) - bouton « ⚙️ Optimiser le build »
   * (sous le titre de « Mon Build », à côté de « ✕ Réinitialiser ») : ouvre la PAGE DÉDIÉE de l'optimiseur de build v2
   * (vue « optimiseur »). DISTINCT de `onOuvrirOptimiseur` (bouton Forge) pour que les deux boutons coexistent.
   * L'optimiseur de build ne modifie JAMAIS le build courant : sa seule écriture est son propre bouton
   * « Enregistrer comme build simulé ». / EN: the "Optimize build" button: opens the dedicated build
   * optimizer v2 page. The optimizer NEVER modifies the current build.
   */
  onOuvrirOptimiseurBuild?: () => void;
  /**
   * FR : ⚠️ AJOUT (30/10/2026) - clic du bouton « Lire le Lore » de la fenêtre Détails de Mon Build (fenêtre UNIQUE) : aiguille vers le Legendarium. / EN: ⚠️ ADDED - "Read the Lore" click from My Build's details window.
   */
  onLireLore?: (itemHash: number, nomObjet: string) => void;
}

// FR : ⚠️ AJOUT (24/08/2026) - détermine si un objet est déjà sur le
// personnage ciblé, en comparant `piece.origine` (déjà connu : "coffre",
// "titan", "chasseur", "arcaniste") à la CLASSE du personnage visé.
// Nécessaire pour savoir si le transfert doit être sauté avant l'équipement
// (confirmé par le test réel de l'utilisateur : le tenter alors que l'objet
// est déjà là échoue avec la même erreur que ne pas le tenter quand il faut).
// EN: ⚠️ ADDED - determines if an item is already on the target character,
// comparing `piece.origine` to the target character's CLASS. Needed to know
// whether the transfer should be skipped before equipping.
function calculerSetsActifsResume(build: BuildDraft, db: Database) {
  const parSet = new Map<string, { nom: string; count: number; actifs: { requiredSetCount: number; nom: string; description: string }[] }>();
  for (const bonus of obtenirBonusSetsActifs(build.armure, db)) {
    const entree = parSet.get(bonus.nomSet) ?? { nom: bonus.nomSet, count: bonus.nbPieces, actifs: [] };
    entree.actifs.push({ requiredSetCount: bonus.requiredSetCount, nom: bonus.nom, description: bonus.description });
    parSet.set(bonus.nomSet, entree);
  }
  return [...parSet.values()];
}

export default function ResumeBuild({ build, membership, personnages, db = null, onReinitialiser, contexte, onChangerContexte, onOuvrirForge, onChangerAjustement, onOuvrirOptimiseur, onOuvrirOptimiseurBuild, onLireLore }: Props) {   // ⚠️ union merge draft-optimiseur + test
  const setsAvecBonusActif = useMemo(() => db ? calculerSetsActifsResume(build, db) : [], [build, db]);
  const [personnageCible, setPersonnageCible] = useState<string>(personnages[0]?.characterId ?? "");
  const [enCours, setEnCours] = useState<string | null>(null);
  const confirmer = useConfirmation();   // ⚠️ AJOUT (15/12/2026, lot B, B1.1)
  const partage = useInventairePartage();   // ⚠️ AJOUT (15/12/2026, lot B, B3.3/B3.4) : inventaire partagé. / EN: shared inventory.
  const [diagnosticObjet, setDiagnosticObjet] = useState<string | null>(null);   // ⚠️ AJOUT (15/12/2026, lot B, B1.1) : remplace les window.alert du bouton de diagnostic (dev) par un <pre> sous le bouton.
  const VISUEL_EQUIPER = "actions.equiper-en-jeu" as const;   // ⚠️ AJOUT (15/12/2026, lot B, B1.1) : visuel livré (archive v26).
  // FR : ⚠️ AJOUT (26/08/2026) - contrôle l'affichage de la pop-up
  // partagée RappelDoctrine, ouverte après un équipement global (demande
  // de cohérence avec PanneauLoadouts).
  const [rappelDoctrineOuvert, setRappelDoctrineOuvert] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  // FR : ⚠️ AJOUT (15/12/2026, lot B, B7.3) : code FA- de l'erreur d'équipement (rendu par <MessageDefaut>). / EN: FA- code of the equip error (rendered by <MessageDefaut>).
  const [defautErreur, setDefautErreur] = useState<ErreurInterpretee | null>(null);
  const [succes, setSucces] = useState<string | null>(null);
  // FR : ⚠️ AJOUT (23/10/2026, branche draft-optimiseur) - état ouvert/fermé du panneau
  // « Recommandation » d'archétype (affiché sous les stats, uniquement si simulation).
  // EN: open/closed state of the archetype "Recommendation" panel (under the stats, simulation only).
  const [recoOuverte, setRecoOuverte] = useState(false);

  useEffect(() => {
    if (personnages.length > 0 && !personnages.some((p) => p.characterId === personnageCible)) {
      setPersonnageCible(personnages[0].characterId);
    }
  }, [personnages, personnageCible]);

  // FR : ⚠️ AJOUT (26/08/2026) - sélectionne automatiquement le personnage
  // correspondant à la classe du build, demande de l'utilisateur : charger
  // un loadout remplaçait bien tout l'équipement, mais laissait le champ
  // "Équiper sur :" sur l'ancien personnage, obligeant à le changer à la
  // main à chaque fois. Se déclenche dès que `build.subclass.classe`
  // change - au chargement d'un loadout (qui remplace tout le build,
  // classe comprise) comme lors d'un changement manuel de classe dans le
  // bloc Personnage & Doctrine.
  // ⚠️ Comparaison insensible à la casse : `Personnage.classe` vient de
  // l'API Bungie en MAJUSCULE ("Titan"), alors que `subclass.classe` est
  // en minuscule ("titan") - même désaccord de casse que le bug
  // `estDejaSurPersonnage` trouvé plus tôt cette session, évité ici
  // directement plutôt que de le redécouvrir une seconde fois.
  // EN: ⚠️ ADDED - auto-selects the character matching the build's class:
  // loading a loadout replaced all equipment, but left "Équiper sur :" on
  // the previous character. Case-insensitive comparison: `Personnage.classe`
  // comes from the Bungie API in UPPERCASE, `subclass.classe` is lowercase.
  useEffect(() => {
    if (!build.subclass.classe) return;
    const correspondant = personnages.find(
      (p) => p.classe.toLowerCase() === build.subclass.classe
    );
    if (correspondant && correspondant.characterId !== personnageCible) {
      setPersonnageCible(correspondant.characterId);
    }
    // FR : ⚠️ volontairement PAS `personnageCible` dans les dépendances -
    // sinon cet effet se redéclencherait après son propre changement,
    // sans jamais boucler ici (la condition characterId !== le protège de
    // toute façon), mais par principe : ne réagir qu'à un changement de
    // CLASSE, pas à un changement du personnage cible lui-même.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [build.subclass.classe, personnages]);

  const armesTriees = [...build.armes].sort(
    (a, b) => ORDRE_ARMES.indexOf(a.slot as SlotArme) - ORDRE_ARMES.indexOf(b.slot as SlotArme)
  );
  const armureTriee = [...build.armure].sort(
    (a, b) => ORDRE_ARMURE.indexOf(a.slot as SlotArmure) - ORDRE_ARMURE.indexOf(b.slot as SlotArmure)
  );
  const toutesLesPieces = [...armesTriees, ...armureTriee];

  async function gererEquiper(piece: GearPiece) {
    if (!membership || !personnageCible || !piece.itemInstanceId) return;
    const estExotique = piece.isExotic
      ? "\n\n⚠️ Rappel : équiper cet exotique remplacera automatiquement tout autre exotique du même type (arme ou armure) déjà équipé."
      : "";
    // FR : ⚠️ AJOUT (14/10/2026, v0.4.9) - AVERTISSEMENT (spécification du 12/10/2026, §8 : les perks simulés ne sont pas appliqués en jeu) : l'arme possédée est équipée avec ses perks RÉELS. / EN: ⚠️ ADDED - warning: simulated perks are not applied in the game.
    const noteSimulation = piece.perksSimules
      ? `\n\n🔨 Cette arme a ${piece.nbColonnesSimulees} colonne(s) de perks SIMULÉS dans la Forge : ils ne sont PAS appliqués en jeu. L'arme sera équipée telle qu'elle est réellement (avec ses perks réels).`
      : "";
    // ⚠️ AJOUT (branche draft-mod-armures) : même avertissement pour une ARMURE dont des mods sont simulés.
    const noteSimulationArmure = piece.modsSimules
      ? `\n\n🔨 Cette armure a ${piece.nbModsSimules} mod(s) SIMULÉ(s) dans la Forge : ils ne sont PAS appliqués en jeu. L'armure sera équipée telle qu'elle est réellement (avec ses mods réels).`
      : "";
    // ⚠️ CHANGÉ (15/12/2026, lot B, B1.1) : window.confirm → confirmation maison (variante « enjeu »). Le texte d'origine est repris MOT POUR MOT, découpé en <p> (les \n\n deviennent des paragraphes) ; dernière ligne ajoutée pour les variantes enjeu. / EN: window.confirm → in-app confirmation (enjeu variant); original text kept word for word as paragraphs.
    const confirme = await confirmer({
      titre: `Équiper « ${piece.nom} »`,
      message: (
        <>
          <p>Équiper "{piece.nom}" sur votre personnage en jeu maintenant ? Cette action est réelle et immédiate.</p>
          {estExotique !== "" && <p>{estExotique.replace(/^\n+/, "")}</p>}
          {noteSimulation !== "" && <p>{noteSimulation.replace(/^\n+/, "")}</p>}
          {noteSimulationArmure !== "" && <p>{noteSimulationArmure.replace(/^\n+/, "")}</p>}
          <p style={{ color: "#fff3c4" }}>Ceci modifie votre personnage dans Destiny 2.</p>
        </>
      ),
      libelleConfirmer: "Équiper en jeu",
      variante: "enjeu",
      visuelConfirmer: VISUEL_EQUIPER,
    });
    if (!confirme) return;

    setEnCours(piece.itemInstanceId);
    setErreur(null);
    setDefautErreur(null);   // ⚠️ AJOUT (15/12/2026, lot B, B7.3) : reset du code FA- avec le message. / EN: reset the FA- code with the message.
    setSucces(null);
    try {
      // FR : ⚠️ CHANGÉ (01/10/2026) - Manifest transmis (remplacement
      // automatique d'une arme équipée sur un autre personnage) et note affichée.
      // EN: ⚠️ CHANGED - Manifest passed (automatic replacement), note shown.
      const note = await equiperObjet(membership, personnageCible, piece.itemInstanceId, piece.itemHash, db);
      setSucces(`"${piece.nom}" équipé avec succès.${note ? ` ${note}.` : ""}`);
      partage?.marquerPerime();   // ⚠️ CHANGÉ (15/12/2026, lot B, B3.4, revue #93) : équipement réussi → UNE relecture de l'inventaire partagé (l'appel était pris DANS le gabarit de setSucces ; ligne dédiée). / EN: successful equip → ONE re-read of the shared inventory (the call was inside the setSucces template literal; dedicated line).
    } catch (e) {
      // FR : ⚠️ CHANGÉ (15/12/2026, lot B, B7.3) : refus Bungie → FA-JEU-03 (raison = Message de Bungie) via le catalogue. / EN: Bungie refusal → FA-JEU-03 via the catalogue.
      const d = interpreterErreur(e, "equiper");
      setErreur((e as Error).message);
      setDefautErreur(d);
    } finally {
      setEnCours(null);
    }
  }

  const piecesEquipables = toutesLesPieces.filter((p) => p.itemInstanceId);

  // FR : ⚠️ AJOUT (03/08/2026) - avertissement anticipé : en jeu, on ne
  // peut équiper qu'UNE SEULE arme exotique et UNE SEULE armure exotique
  // à la fois. Ce n'était vérifié nulle part avant pour les armes.
  // EN: ⚠️ ADDED (2026-08-03) - anticipated warning: in-game, you can only
  // equip ONE exotic weapon and ONE exotic armor piece at a time. This was
  // never checked for weapons before.
  const nbArmesExotiques = build.armes.filter((p) => p.isExotic).length;
  const nbArmureExotiques = build.armure.filter((p) => p.isExotic).length;
  const avertissementExotiques =
    nbArmesExotiques > 1 || nbArmureExotiques > 1
      ? [
          nbArmesExotiques > 1 ? `${nbArmesExotiques} armes exotiques` : null,
          nbArmureExotiques > 1 ? `${nbArmureExotiques} pièces d'armure exotiques` : null,
        ]
          .filter(Boolean)
          .join(" et ")
      : null;

  /**
   * FR : ⚠️ CHANGÉ (26/08/2026) - mention "bêta" retirée (demande de
   * l'utilisateur, fonctionnalité déjà testée et confirmée fonctionnelle
   * à plusieurs reprises) ; déclenche désormais la pop-up de rappel de
   * doctrine (RappelDoctrine, partagée avec PanneauLoadouts) au lieu
   * d'une note textuelle inline en fin de message - cohérence entre les
   * deux boutons d'équipement de l'appli, demande explicite de
   * l'utilisateur.
   * EN: ⚠️ CHANGED - "beta" wording removed (already tested and confirmed
   * working repeatedly); now triggers the shared doctrine reminder popup
   * instead of an inline text note, for consistency between both equip
   * buttons.
   */
  async function gererEquiperTout() {
    if (!membership || !personnageCible || piecesEquipables.length === 0) return;
    const messageAvertissement = avertissementExotiques
      ? `\n\n⚠️ Attention : ce build contient ${avertissementExotiques} — en jeu, une seule arme exotique et une seule armure exotique peuvent être équipées à la fois. Les dernières équipées remplaceront les précédentes.`
      : "";
    // FR : ⚠️ AJOUT (14/10/2026, v0.4.9) - avertissement : des perks SIMULÉS ne sont pas appliqués en jeu. / EN: ⚠️ ADDED - simulated perks are not applied in the game.
    const nbArmesSim = piecesEquipables.filter((p) => p.perksSimules).length;
    const nbArmuresSim = piecesEquipables.filter((p) => p.modsSimules).length;
    const parties: string[] = [];
    if (nbArmesSim > 0) parties.push(`${nbArmesSim} arme${nbArmesSim > 1 ? "s" : ""} avec des perks SIMULÉS`);
    if (nbArmuresSim > 0) parties.push(`${nbArmuresSim} armure${nbArmuresSim > 1 ? "s" : ""} avec des mods SIMULÉS`);
    const noteSimulation = parties.length > 0
      ? `\n\n🔨 Ce build contient ${parties.join(" et ")} dans la Forge : ils ne sont PAS appliqués en jeu. Ces pièces seront équipées telles qu'elles sont réellement.`
      : "";
    // ⚠️ CHANGÉ (15/12/2026, lot B, B1.1) : idem, variante « enjeu ». / EN: same, enjeu variant.
    const confirme = await confirmer({
      titre: "Équiper le build",
      message: (
        <>
          <p>Équiper les {piecesEquipables.length} pièces possédées de ce build sur votre personnage en jeu maintenant ? Cette action est réelle et immédiate.</p>
          {messageAvertissement !== "" && <p>{messageAvertissement.replace(/^\n+/, "")}</p>}
          {noteSimulation !== "" && <p>{noteSimulation.replace(/^\n+/, "")}</p>}
          <p style={{ color: "#fff3c4" }}>Ceci modifie votre personnage dans Destiny 2.</p>
        </>
      ),
      libelleConfirmer: "Équiper en jeu",
      variante: "enjeu",
      visuelConfirmer: VISUEL_EQUIPER,
    });
    if (!confirme) return;

    setEnCours("__tout__");
    setErreur(null);
    setDefautErreur(null);   // ⚠️ AJOUT (15/12/2026, lot B, B7.3) : reset du code FA- avec le message. / EN: reset the FA- code with the message.
    setSucces(null);
    try {
      const resultat = await equiperPlusieursObjets(
        membership,
        personnageCible,
        piecesEquipables.map((p) => ({ nom: p.nom ?? "(sans nom)", itemInstanceId: p.itemInstanceId!, itemHash: p.itemHash })),
        db
      );
      // FR : ⚠️ AJOUT (01/10/2026) - remplaçants équipés sur d'autres personnages.
      const noteRemplacements = resultat.notes.length > 0 ? ` À noter : ${resultat.notes.join(" ; ")}.` : "";

      const noteSecondePasse = resultat.reussiesEnSecondePasse.length > 0
        ? ` (${resultat.reussiesEnSecondePasse.join(", ")} : équipée(s) au 2e essai, conflit d'exotique résolu)`
        : "";

      if (resultat.echecs.length === 0) {
        setSucces(`${resultat.reussies} pièce(s) d'équipement équipée(s)${noteSecondePasse}.${noteRemplacements}`);
      } else {
        setSucces(resultat.reussies > 0 ? `${resultat.reussies} pièce(s) équipée(s)${noteSecondePasse}.${noteRemplacements}` : null);
        // FR : ⚠️ CHANGÉ (15/12/2026, lot B, B7.3) : succès PARTIEL → FA-JEU-01 ({N} équipées sur {M}) avec action « Voir le détail » ; échec total → FA-JEU-03 (raison = 1er message de refus Bungie). / EN: PARTIAL success → FA-JEU-01 ({N} equipped out of {M}) with action "Voir le détail"; total failure → FA-JEU-03.
        if (resultat.reussies > 0) {
          const total = resultat.reussies + resultat.echecs.length;
          setDefautErreur({ code: "FA-JEU-01", detail: resultat.echecs.map((e) => `${e.nom} — ${e.message}`).join(" ; "), valeurs: { N: String(resultat.reussies), M: String(total) } });
        } else {
          const d = interpreterErreur(new Error(resultat.echecs[0]?.message ?? "échec"), "equiper");
          setDefautErreur(d);
        }
        setErreur(
          `Échec sur ${resultat.echecs.length} pièce(s) : ` +
            resultat.echecs.map((e) => `${e.nom} — ${e.message}`).join(" ; ")
        );
      }
      // ⚠️ CHANGÉ (15/12/2026, lot B, B3.4, revue #93) : dès qu’au moins UNE pièce a été équipée (succès partiel compris), l’inventaire a changé en jeu → UNE relecture ; rien si aucune pièce équipée, ni après annulation. / EN: as soon as at least ONE piece was equipped (partial success included), the in-game inventory changed → ONE re-read; nothing if none equipped, nor after a cancel.
      if (resultat.reussies > 0) partage?.marquerPerime();
      // FR : le rappel s'ouvre même en cas d'échec partiel : la doctrine
      // reste à configurer dans tous les cas.
      setRappelDoctrineOuvert(true);
    } catch (e) {
      const d = interpreterErreur(e, "equiper");
      setErreur(`Équipement impossible : ${(e as Error).message}`);
      setDefautErreur(d);
    } finally {
      setEnCours(null);
    }
  }

  function LignePiece({ piece }: { piece: GearPiece }) {
    const estArme = (["cinetique", "energie", "lourde"] as (SlotArme | SlotArmure)[]).includes(piece.slot);
    // FR : ⚠️ AJOUT (14/10/2026, v0.4.10) - ARME FAÇONNÉE : l'icône du jeu en bas à gauche de la vignette. Lue sur les perks RÉELS (`perkHashesReels`) : une arme façonnée dont des perks sont simulés reste marquée. / EN: crafted weapon icon, read on the REAL perks.
    const faconnee = useMemo(() => estArme && estFaconnee(db, piece.perkHashesReels ?? piece.perkHashes), [estArme, db, piece.perkHashesReels, piece.perkHashes]);
    // FR : ⚠️ AJOUT (04/08/2026) - popup "Détails" + infobulle, demande de
    // l'utilisateur : même fonctionnement que dans l'Inventaire/Coffre,
    // via les mêmes fonctions centrales (obtenirOptionsToutesColonnes,
    // texteSurvol) pour garantir un résultat identique. Limité aux armes
    // possédées (itemInstanceId défini), comme dans l'Inventaire.
    const [detailsOuverts, setDetailsOuverts] = useState(false);
    // FR : ⚠️ CHANGÉ (30/10/2026) - la fenêtre de détails de Mon Build est la fenêtre UNIQUE : elle lit le magasin partagé des simulations elle-même ; Mon Build lui passe la pièce RÉELLE (`pieceReelle(piece)`), donc plus besoin de `colonnesDetails`/`colonnesMods`/`statsMods` ici.
    return (
      <li style={{ marginBottom: "0.3rem" }}>
        {/* FR : ⚠️ CORRIGÉ (04/08/2026) - le libellé d'emplacement était
        empilé DANS la colonne de droite, au-dessus du nom - la colonne de
        gauche (miniature) n'ayant rien d'équivalent, ça décalait
        mécaniquement l'icône de catégorie et le nom (signalé par
        l'utilisateur via capture d'écran). Il passe maintenant sur sa
        propre ligne, au-dessus de tout le bloc icône+nom, pour que les
        deux colonnes démarrent exactement à la même hauteur.
        EN: ⚠️ FIXED (2026-08-04) - the slot label was stacked INSIDE the
        right column, above the name - the left column (thumbnail) having
        nothing equivalent, which mechanically offset the category icon
        and the name (reported by the user via screenshot). It now sits on
        its own line, above the whole icon+name block, so both columns
        start at exactly the same height. */}
        <span style={{ fontSize: "0.75rem", color: "#9a968a" }}>{LIBELLES_SLOT[piece.slot]}</span>
        {/* FR : ⚠️ CHANGÉ (19/12/2026, lot C1, C1-2) - le `title` de la ligne (texteSurvol) est RETIRÉ (critère 6) : le résumé de pièce s'ouvre sur la VIGNETTE via l'infobulle (spec §2.2 endroit 6), contenu texte option B (`contenuResumePiece`). Sans `db`, rien ne change (pas de bulle). / EN: ⚠️ CHANGED - the row's `title` is REMOVED: the piece summary opens on the THUMBNAIL via the tooltip. Without `db`, nothing changes (no bubble). */}
        <div style={{ display: "flex", alignItems: "flex-start", gap: "0.5rem" }}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "3px", width: 35, flexShrink: 0 }}>
            {db ? (
              // FR : `VignetteArme` ne transmet pas les props (Analyze C1-2 constat 4) : une <span> déclencheur l'enveloppe (tabIndex/aria-describedby posés par InfobullePerk, aria-label = nom de la pièce). / EN: `VignetteArme` doesn't forward props: a wrapper <span> is the trigger.
              <InfobullePerk texte={contenuResumePiece(piece, db)}>
                {/* FR : ⚠️ CHANGÉ (19/12/2026, lot C1, C1-2b, Converge tour n° 1) - role="img" ajouté : en ARIA 1.2 un aria-label sur un élément générique (span sans rôle) est interdit et ignoré par beaucoup de lecteurs d'écran ; avec role="img", le nom de la pièce est valide sur ce déclencheur focusable (l'image décorative à l'intérieur, alt="", reste ignorée). / EN: ⚠️ CHANGED - role="img" added: ARIA 1.2 forbids aria-label on a generic element; with role="img" the piece name is valid on this focusable trigger. */}
                <span role="img" aria-label={piece.nom ?? "Pièce"} style={{ display: "block", lineHeight: 0 }}>
                  <VignetteArme icone={piece.icone} taille={31} faconnee={faconnee} db={db} itemHash={piece.itemHash} />
                </span>
              </InfobullePerk>
            ) : (
              <VignetteArme icone={piece.icone} taille={31} faconnee={faconnee} db={db} itemHash={piece.itemHash} />
            )}
            {!estArme && <IconeSlotArmure slot={piece.slot as SlotArmure} taille={20} />}
            {estArme && <IconeTypeArme typeArme={piece.typeArme} slot={piece.slot} munition={db ? obtenirTypeMunition(db, piece.itemHash) : undefined} categories={db ? obtenirCategoriesObjet(db, piece.itemHash) : undefined} {...(db ? obtenirSecoursTypeArme(db, piece.itemHash) : {})} taille={35} />}
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "3px", flex: 1, minWidth: 0 }}>
            <span style={{ fontSize: "0.85rem", display: "inline-flex", alignItems: "center", gap: "4px", flexWrap: "wrap" }}>
              {piece.elementArmeIcone && (
                <img src={piece.elementArmeIcone} alt="" title={piece.elementArme} width={16} height={16} style={{ borderRadius: 3 }} />
              )}
              {/* FR : ⚠️ AJOUT (30/09/2026, v0.2.9) - type de munitions, à droite de l'élément. / EN: ammo type, right of the element. */}
              {estArme && <IconeMunitionArme db={db} itemHash={piece.itemHash} taille={16} />}
              <span>
                {/* ⚠️ CHANGÉ (12/12/2026, ergonomie lot A, A2) : « (objet placeholder) » → « (objet sans nom) » — plus de mot de développeur. */}
                {piece.nom ? raccourcirNom(piece.nom) : "(objet sans nom)"} {piece.isExotic && <span style={{ color: "#d4af37" }}>★</span>}
              </span>
              {/* FR : ⚠️ AJOUT (14/10/2026, v0.4.9) - BADGE « simulé » : cette arme porte des perks choisis dans la Forge (ils comptent dans le score, pas en jeu). / EN: ⚠️ ADDED - "simulated" badge. */}
              {piece.perksSimules && (
                <BadgeSimule title={`${piece.nbColonnesSimulees} colonne(s) de perks simulées dans la Forge : prises en compte dans le score, pas appliquées en jeu.`} />
              )}
              {/* ⚠️ AJOUT (branche draft-mod-armures) - badge « simulé » sur une ARMURE dont des mods sont simulés (même repère que les armes). */}
              {/* FR : ⚠️ AJOUT (27/10/2026) - la simulation de cette armure DÉPASSE son énergie : le score l'ignore (garde-fou de `appliquerSimulationArmure`). / EN: ⚠️ ADDED - this armor's simulation exceeds its energy: ignored by the score. */}
              {piece.simulationRejetee && (
                // FR : ⚠️ CHANGÉ (20/12/2026, lot C1, C1-4) - l'avertissement d'énergie dépassée est entièrement visible et son title est retiré. / EN: the exceeded-energy warning is fully visible and its title is removed.
                <span data-badge-simulation-rejetee="" style={{ fontSize: "0.75rem", color: "#e0a080" }}>
                  ⚠️ simulation ignorée : elle dépasse l'énergie de la pièce de {piece.energieDepassee ?? 0} (irréalisable en jeu, le score l'ignore)
                </span>
              )}
              {piece.modsSimules && (
                <span data-badge-simule-armure="" title={`${piece.nbModsSimules ?? 0} mod(s) simulé(s) dans la Forge : pris en compte dans le score et Mon Build, pas appliqués en jeu.`} style={{ fontSize: "0.75rem", color: "#e8c547", border: "1px solid #e8c547", borderRadius: 999, padding: "0 0.4rem", cursor: "help" }}>
                  🔨 {piece.nbModsSimules ?? 0} mod{(piece.nbModsSimules ?? 0) > 1 ? "s" : ""} simulé{(piece.nbModsSimules ?? 0) > 1 ? "s" : ""}
                </span>
              )}
              {/* FR : ⚠️ AJOUT (04/08/2026) - repère 🛡️ aussi dans "Mon
              Build" (il n'existait que dans l'Inventaire/Coffre), demande
              de l'utilisateur. Même infobulle détaillée. */}
              {!estArme && db && (() => {
                const set = obtenirBonusSet(db, piece.itemHash);
                if (!set) return null;
                const detail = set.perks
                  .map((p) => `${p.requiredSetCount} pièces — ${p.nom}${p.description ? `\n   ${p.description}` : ""}`)
                  .join("\n\n");
                return (
                  <span title={`Set "${set.nomSet}"\n\n${detail}`} style={{ fontSize: "0.75rem", cursor: "help" }}>
                    🛡️
                  </span>
                );
              })()}
              {/* FR : ⚠️ RETIRÉ (04/08/2026) - les icônes anti-champion
              étaient ici, sur la ligne du NOM. Elles sont désormais affichées
              avec les perks, séparées par un tiret quadratin, exactement
              comme dans l'Inventaire et le Coffre (demande de l'utilisateur).
              Les garder aux deux endroits aurait produit un doublon. */}
            </span>
            {/* FR : ⚠️ CHANGÉ (27/10/2026 ; 19/12/2026, lot B, finitions b4, décision d'Ory « Option A ») - les deux lignes de stats de l'ARMURE quittent le bloc central de la ligne (trop étroit à côté de la colonne des boutons : chaque ligne se coupait en deux) et passent SOUS la ligne de la pièce, voir juste après la </div> de la ligne. Le ⇅ vert et les data-… sont inchangés. / EN: CHANGED - the armor's two stat lines move BELOW the piece row (see right after the row's </div>); the green ⇅ and data-… attrs are unchanged. */}
            {db && (() => {
              // FR : ⚠️ ALIGNÉ SUR L'INVENTAIRE (04/08/2026) - même présentation
              // exacte : 5 colonnes de perks, puis la particularité d'origine,
              // puis l'anti-champion séparé par un tiret quadratin. L'utilisateur
              // a signalé que "Mon Build" divergeait de l'Inventaire sur ce point.
              // EN: ⚠️ ALIGNED WITH INVENTORY - same exact layout: 5 perk columns,
              // then the origin trait, then the anti-champion icon separated by an
              // em dash.
              const perksArme = obtenirIconesPerksArme(db, piece.perkHashes, 5);
              const champion = estArme ? obtenirAntiChampion(db, piece.itemHash) : undefined;
              const championArmure = !estArme && piece.isExotic ? obtenirAntiChampionArmure(db, piece.itemHash) : undefined;
              if (perksArme.colonnes.length === 0 && !perksArme.origine && !champion && !championArmure) return null;
              return (
                // ⚠️ CHANGÉ (18/12/2026, lot B, finitions b3, recette) : flexWrap "wrap" + rowGap "2px" — filet de sécurité si une arme a plus d'icônes (avant : la rangée débordait sous la colonne des boutons à 1 387 px). / EN: CHANGED - wrap + row gap as a safety net (the row used to overflow under the buttons column).
                <span style={{ display: "flex", flexWrap: "wrap", gap: "2px", rowGap: "2px", alignItems: "center" }}>
                  {/* FR : ⚠️ CHANGÉ (19/12/2026, lot C1, C1-2) - chaque icône de perk/mod ouvre l'infobulle de perk (endroit 4) : perk réel TEL QUEL (hash, nom, description ; pas de rubrique « Version améliorée », pas d'appariement ici). `alt` = nom du perk (nom lisible par les lecteurs d'écran). / EN: ⚠️ CHANGED - each perk/mod icon opens the perk tooltip (place 4): real perk AS-IS; `alt` = perk name. */}
                  {perksArme.perks.map((p, i) => (
                    <InfobullePerk key={i} perk={{ hash: p.hash, nom: p.nom, description: p.description }}>
                      <img src={p.icone} alt={p.nom} width={16} height={16} style={{ borderRadius: 3 }} />
                    </InfobullePerk>
                  ))}
                  {perksArme.origine && (
                    // FR : ⚠️ CHANGÉ (19/12/2026, lot C1, C1-2) - la particularité d'origine ouvre l'infobulle de perk avec la mention « particularité d'origine » (endroit 5) ; plus de `title`. / EN: ⚠️ CHANGED - the origin trait opens the perk tooltip with the "particularité d'origine" mention (place 5); no more `title`.
                    <InfobullePerk perk={{ hash: perksArme.origine.hash, nom: perksArme.origine.nom, description: perksArme.origine.description, mention: "particularité d'origine" }}>
                      <img
                        src={perksArme.origine.icone}
                        alt={perksArme.origine.nom}
                        width={16}
                        height={16}
                        style={{ borderRadius: 3, marginLeft: "3px" }}
                      />
                    </InfobullePerk>
                  )}
                  {(champion || championArmure) && (perksArme.colonnes.length > 0 || perksArme.origine) && (
                    <span style={{ color: "#3a3f4b", margin: "0 2px", fontSize: "0.8rem" }}>—</span>
                  )}
                  {champion && <IconeAntiChampion type={champion} taille={16} />}
                  {championArmure && (
                    <span title={`Anti-${championArmure.type} — via le perk exotique « ${championArmure.source} »`}>
                      <IconeAntiChampion type={championArmure.type} taille={16} />
                    </span>
                  )}
                </span>
              );
            })()}
          </div>

          {/* FR : ⚠️ CHANGÉ (04/08/2026) - "Détails" passe SOUS "Équiper"
          (demande explicite), colonne dédiée à droite pour un alignement
          propre entre les deux boutons (même largeur minimale). */}
          {/* ⚠️ CHANGÉ (15/12/2026, lot B, B1.2) : ordre « Détails », séparateur, puis « Équiper » en bouton doré à équerres (action en jeu, à part). / EN: order Details, separator, then gold corner "Equip". */}
          {/* ⚠️ CHANGÉ (18/12/2026, lot B, finitions b3, recette) : minWidth "140px" → "112px" — les .fa-eq sont compacts depuis #113 (« ◆ Équipement... » mesuré à 108 px) ; l'ancienne valeur faisait déborder la rangée d'icônes de perks sous cette colonne (constat à 1 387 px : 119 px restants pour ~140 px d'icônes). Vaut pour armes ET armures (même composant). / EN: CHANGED - minWidth 140px → 112px (compact .fa-eq since #113); the old value let the perk-icon row overflow under this column. Applies to weapons AND armor (same component). */}
          <div style={{ display: "flex", flexDirection: "column", gap: "3px", alignItems: "stretch", flexShrink: 0, minWidth: "112px" }}>
            {piece.itemInstanceId && (
              <BoutonEquerre onClick={() => setDetailsOuverts((v) => !v)}>
                Détails
              </BoutonEquerre>
            )}
            {piece.itemInstanceId ? (
              <>
                <span className="fa-separateur" aria-hidden="true" />
                {/* ⚠️ CHANGÉ (15/12/2026, lot B, B1.2, revue #91) : style inline retiré — la spec demande <BoutonEquerre variante="enjeu"> sans surcharge (le style écrasait la taille de la charte et collait les équerres). / EN: inline style removed — spec wants the bare charter button. */}
                <BoutonEquerre
                  variante="enjeu"
                  disabled={!membership || !personnageCible || !!enCours}
                  onClick={() => gererEquiper(piece)}
                >
                  {enCours === piece.itemInstanceId ? "Équipement..." : "Équiper"}
                </BoutonEquerre>
              </>
            ) : (
              <span style={{ fontSize: "0.75rem", color: "#9a968a" }}>(non possédé)</span>
            )}
          </div>
        </div>

        {/* FR : ⚠️ CHANGÉ (19/12/2026, lot B, finitions b4, décision d'Ory « Option A », aperçu validé en direct) - les deux lignes de stats de l'ARMURE passent SOUS la ligne de la pièce, sur toute la largeur de la colonne, alignées sur le NOM (décalées de la colonne d'icône 35px + l'écart 0.5rem) ; whiteSpace nowrap : chaque ligne de 3 stats reste sur UNE ligne. StatsArmure.tsx inchangé (Inventaire/Forge gardent leur affichage). / EN: CHANGED - the armor's two stat lines move BELOW the piece row, full column width, aligned on the name (35px icon column + 0.5rem gap); nowrap keeps each 3-stat line on ONE line. StatsArmure.tsx unchanged. */}
        {!estArme && (
          <div data-stats-armure-mon-build="" style={{ paddingLeft: "calc(35px + 0.5rem)", marginTop: "2px", whiteSpace: "nowrap" }}>
            <StatsArmure db={db} piece={piece} />
          </div>
        )}

        {/* FR : ⚠️ AJOUT (04/08/2026) - popup "Détails", même structure
        que dans l'Inventaire/Coffre (fond assombri, centrée, fermeture
        par ✕ ou clic en dehors), pour un comportement identique. */}
        {/* FR : ⚠️ CHANGÉ (30/10/2026) - la fenêtre de Mon Build est LA FENÊTRE UNIQUE `FenetreDetailsPiece` : Mon Build lui passe la pièce RÉELLE (`pieceReelle(piece)` : perks, mods et statistiques réels), pour que le ✓ « équipé en jeu » marque le roll réel et jamais un perk simulé. / EN: Mon Build now uses the shared details window, given the REAL piece. */}
        {detailsOuverts && (
          <FenetreDetailsPiece db={db} piece={pieceReelle(piece)} membership={membership} onFermer={() => setDetailsOuverts(false)} onLireLore={onLireLore} onOuvrirForge={onOuvrirForge} dejaDansBuild />
        )}
      </li>
    );
  }

  // FR : ⚠️ CORRIGÉ (27/10/2026, révélé par le test de bout en bout du lien simulation → score) - `LignePiece` est définie DANS `ResumeBuild` : sa fonction était donc RECRÉÉE à chaque rendu, et React la considérait comme un NOUVEAU composant : toute la ligne était détruite puis reconstruite, avec son état. Or la page principale recalcule le build « effectif » à CHAQUE changement de simulation : la fenêtre Détails d'une armure de Mon Build (et son panneau « Modifier ») SE REFERMAIT à chaque clic de simulation. Le composant `LignePieceStable` a une identité FIXE (créé une seule fois) et exécute la DERNIÈRE version de `LignePiece` (ses hooks lui appartiennent) : l'état de la ligne survit aux rendus. / EN: ⚠️ FIXED - `LignePiece` was defined inside `ResumeBuild`, so it was a NEW component type on every render: the Details pop-up closed at each simulation click. A stable wrapper keeps the row's state.
  const refLignePiece = useRef(LignePiece);
  refLignePiece.current = LignePiece;
  const LignePieceStable = useMemo(() => function LignePieceStable(props: { piece: GearPiece }) { return refLignePiece.current(props); }, []);

  // FR : section Doctrine détaillée - toutes les options par catégorie,
  // avec la sélection actuelle mise en évidence et les effets (description)
  // des options sélectionnées affichés en clair.
  const groupesDoctrine =
    db && build.subclass.subclassItemHash ? obtenirOptionsSousClasse(db, build.subclass.subclassItemHash) : [];

  function estSelectionne(categorie: CategorieSocket, hash: number): boolean {
    if (categorie === "super") return build.subclass.superHash === hash;
    if (categorie === "melee") return build.subclass.meleeHash === hash;
    if (categorie === "grenade") return build.subclass.grenadeHash === hash;
    if (categorie === "classe") return build.subclass.classeHash === hash;
    if (categorie === "saut") return build.subclass.sautHash === hash;
    if (categorie === "aspect") return build.subclass.aspectHashes.includes(hash);
    if (categorie === "fragment") return build.subclass.fragmentHashes.includes(hash);
    return false;
  }

  return (
    // FR : ⚠️ CHANGÉ (30/12/2026, ergonomie lot C3, C3-3) - le « ? » du bloc ouvre le lexique « Simulé ».
    // EN: the block's "?" opens the "Simule" glossary entry, with no other block change.
    <BlocRepliable id="mon-build" {...useBlocRepliable("mon-build")} aide={{ lexique: "simule" }}>
      {/* FR : CHANGÉ (22/11/2026, chantier draft-encarts-equerres, TODO §30) - le <details>/cadre pilier-carte est remplacé par le composant BlocRepliable du pack v14 (encart à équerres, 4 états, un seul bloc actif ; design : ENCARTS-BLOCS.md fait foi) ; ouvert par défaut comme avant ; le contenu est inchangé, le titre est rendu PAR le composant.
      EN: old <details> card replaced by the v14 pack BlocRepliable; open by default as before; content unchanged. */}
      {/* FR : ⚠️ AJOUT (07/10/2026, v0.3.17) - les quatre boutons de CONTEXTE, en partie haute du bloc, sous le titre (demande de l'utilisateur) ; même composant et même échelle que dans l'ancienne ligne. Repliés avec le bloc. / EN: ⚠️ ADDED - the four context buttons, at the top of the block. */}
      {contexte !== undefined && onChangerContexte && (
        <div data-contexte-dans-build="" style={{ display: "flex", gap: "0.4rem", alignItems: "center", marginBottom: "0.75rem", flexWrap: "wrap" }}>
          {ORDRE_CONTEXTES.map((valeur) => (
            <PastilleContexte key={valeur} valeur={valeur} libelle={LIBELLES_CONTEXTE[valeur]} actif={contexte === valeur} onChoisir={() => onChangerContexte(valeur)} echelle={ECHELLE_CONTEXTE_RANGEE} />
          ))}
        </div>
      )}
      {/* FR : ⚠️ DÉPLACÉ (26/08/2026) - venait de DashboardPage.tsx, juste
      au-dessus de ce bloc ; demande de l'utilisateur de le rapprocher du
      titre auquel elle se rapporte. Le nom du build ("Build : X") qui
      précédait cette phrase était devenu obsolète et a été supprimé, pas
      déplacé.
      EN: ⚠️ MOVED - was in DashboardPage.tsx, just above this block. The
      build name text that preceded this sentence had gone stale and was
      removed, not moved. */}
      <p style={{ fontSize: "0.8rem", color: "var(--fa-texte-2)", marginTop: "-0.25rem" }}>
        Utilisez la recherche ou votre inventaire ci-dessus pour ajouter vos propres
        armes/armures ; la sélection de classe a un vrai effet sur le score.
      </p>
      {/* FR : ⚠️ CHANGÉ (26/08/2026) - mention "bêta" retirée (demande de
      l'utilisateur), le message de vérification est conservé tel quel.
      Nouvelle mise en garde ajoutée : le transfert d'objets ne fonctionne
      QUE hors mission (orbite ou hors-ligne) - une contrainte du jeu lui-
      même (Bungie bloque les transferts pendant une activité en cours),
      pas une limite de l'appli, mais jamais mentionnée jusqu'ici.
      EN: ⚠️ CHANGED - "beta" wording removed. New warning added: item
      transfer only works outside an activity (orbit or offline) - a game
      constraint, not an app limitation, but never mentioned until now. */}
      <p style={{ fontSize: "0.75rem", color: "#9a968a", marginTop: "-0.25rem" }}>
        Le bouton "Équiper" ci-dessous agit réellement sur votre compte — vérifiez le résultat
        en jeu après usage. Le transfert d'objets ne peut se faire qu'en orbite ou hors-ligne,
        jamais en pleine mission, assaut, raid, donjon ou match d'Épreuves.
      </p>

      {personnages.length > 0 && (
        <div style={{ fontSize: "0.85rem", marginBottom: "0.5rem" }}>
          <MenuChoix
            id="equiper-sur"
            libelle="Équiper sur"
            options={personnages.map((p) => ({ valeur: p.characterId, libelle: `${p.classe} (lumière ${p.lumiere})` }))}
            valeurs={[personnageCible]}
            onChanger={(valeurs) => setPersonnageCible(valeurs[0] ?? "")}
          />
        </div>
      )}

      {avertissementExotiques && (
        <p style={{ fontSize: "0.8rem", color: "#e0c080", border: "1px solid #4a3a1a", borderRadius: 6, padding: "0.5rem 0.75rem", marginBottom: "0.5rem" }}>
          ⚠️ Ce build contient <strong>{avertissementExotiques}</strong> — en jeu, une seule arme
          exotique et une seule armure exotique peuvent être équipées à la fois. Équiper ce build
          remplacera automatiquement les exotiques précédemment équipés par les derniers de la liste.
        </p>
      )}

      {/* FR : ⚠️ DÉPLACÉ (04/08/2026) - le bouton "Réinitialiser" était
      plus haut dans la page (près du nom du build), il est maintenant
      juste à droite du bouton "Équiper", demande de l'utilisateur. Les
      deux sont sur la même ligne ; "Réinitialiser" reste visible même
      quand "Équiper" ne l'est pas (aucune pièce équipable). */}
      <div style={{ display: "flex", gap: "0.5rem", alignItems: "center", flexWrap: "wrap", marginBottom: "0.75rem" }}>
        {piecesEquipables.length > 0 && (
          // FR : ⚠️ CHANGÉ - le bouton texte devient le bouton charte « Appliquer en jeu »
          // (`actions.appliquer-en-jeu`, même visuel que la fenêtre Détails) ; le libellé
          // accessible garde le texte complet pour les lecteurs d'écran et les tests.
          // EN: text button becomes the charter "Apply in game" button; the accessible label is kept.
          <BoutonAction
            id="actions.equiper-en-jeu"   // ⚠️ CHANGÉ (15/12/2026, lot B, B1.2) : visuel doré livré (archive v26)
            libelle={enCours === "__tout__" ? "Équipement en cours..." : `Équiper le build en jeu — ${piecesEquipables.length} pièce(s)`}
            onClick={gererEquiperTout}
            disabled={!membership || !personnageCible || !!enCours}
            hauteur="2.5rem"
            donnees={{ "equiper-build": true }}
          />
        )}
        {/* FR : ⚠️ AJOUT (24/08/2026) - diagnostic ponctuel pour "Signal
        perdu" : interroge Bungie DIRECTEMENT sur un itemInstanceId précis
        (Destiny2.GetItem), sans transfert ni équipement. Deux hypothèses
        déjà écartées avec certitude par des tests réels (donnée périmée,
        corruption de précision) - celle-ci vérifie si Bungie reconnaît
        encore l'objet, indépendamment de mes propres requêtes. */}
        {import.meta.env.DEV && membership && (<>
          <button
            onClick={async () => {
              const id = window.prompt("itemInstanceId à vérifier :", "6917530198022312588");
              if (!id) return;
              try {
                const resultat = await diagnostiquerExistenceObjet(membership, id);
                setDiagnosticObjet(resultat);
              } catch (e) {
                setDiagnosticObjet(`Diagnostic échoué : ${(e as Error).message}`);
              }
            }}
            style={{ fontSize: "0.7rem" }}
          >
            🔍 Vérifier un objet chez Bungie (dev)
          </button>
          {/* ⚠️ CHANGÉ (15/12/2026, lot B, B1.1) : plus de window.alert — le résultat du diagnostic s'affiche dans un <pre> sous le bouton (mode diagnostic seulement). / EN: no more window.alert — result shown in a <pre> below the button. */}
          {diagnosticObjet && <pre data-diagnostic-objet="" style={{ fontSize: "0.7rem", color: "#9a968a", whiteSpace: "pre-wrap", margin: "0.3rem 0 0" }}>{diagnosticObjet}</pre>}
        </>)}
        {onReinitialiser && (
          // ⚠️ CHANGÉ (18/12/2026, lot B, finitions, décision d'Ory) : « ✕ » retiré du texte affiché (« ✕ Réinitialiser Mon Build » → « Réinitialiser Mon Build »). / EN: "✕" removed from the label.
          <BoutonEquerre onClick={onReinitialiser}>
            Réinitialiser Mon Build
          </BoutonEquerre>
        )}
        {/* FR : ⚠️ AJOUT (23/10/2026, branche draft-optimiseur) - bouton « Optimiser » : ouvre la
        PAGE DÉDIÉE de l'optimiseur de build v2 (ensembles d'armures par paliers, hors scoring).
        L'optimiseur ne touche pas au build courant : sa seule écriture passe par son propre
        bouton « Enregistrer comme build simulé » (flux de sauvegarde des Load-outs).
        EN: the "Optimize" button: opens the DEDICATED build optimizer v2 page (tier-based armor
        sets, outside scoring). The optimizer does NOT touch the current build. */}
        {onOuvrirOptimiseurBuild && (
          <BoutonEquerre
            type="button"
            data-bouton-optimiseur-build=""
            onClick={onOuvrirOptimiseurBuild}
            title="Proposer les meilleurs ensembles d'armures (coffre + personnages) pour des minimums de stats — page dédiée hors scoring, le build courant n'est pas modifié"
          >
            {/* ⚠️ CHANGÉ (18/12/2026, lot B, finitions, décision d'Ory) : « ⚙️ » retiré du texte affiché. / EN: "⚙️" removed from the label. */}
            Optimiser le build
          </BoutonEquerre>
        )}
      </div>

      {/* FR : ⚠️ CHANGÉ (15/12/2026, lot B, B7.3) : l'erreur d'équipement est un <MessageDefaut> (code FA- du catalogue) ; « Voir le détail » ouvre le rappel de doctrine (ouvert de toute façon en cas de succès partiel). / EN: the equip error is a <MessageDefaut> (FA- code); "Voir le détail" opens the doctrine reminder. */}
      {erreur && defautErreur && (
        <MessageDefaut code={defautErreur.code} detail={defautErreur.detail} valeurs={defautErreur.valeurs} actions={defautErreur.code === "FA-JEU-01" ? { "Voir le détail": () => setRappelDoctrineOuvert(true) } : undefined} />
      )}
      {erreur && !defautErreur && <p style={{ color: "#e08080" }}>⚠️ {erreur}</p>}
      {succes && <p style={{ color: "#7fd88f" }}>✅ {succes}</p>}

      <div style={{ display: "flex", gap: "2rem", flexWrap: "wrap" }}>
        <div style={{ flex: 1, minWidth: "260px" }}>
          <strong style={{ fontSize: "0.85rem" }}>Armes</strong>
          <ul style={{ listStyle: "none", padding: 0, margin: "0.5rem 0 0" }}>
            {armesTriees.map((piece) => (
              <LignePieceStable key={piece.itemInstanceId ?? `${piece.itemHash}-${piece.slot}`} piece={piece} />
            ))}
          </ul>
          {/* FR : ⚠️ CHANGÉ (04/08/2026) - encart anti-champions RÉDUIT
          (compact) et accompagné, à sa droite, du total des statistiques
          du build. Les deux blocs sont côte à côte avec `alignItems:
          stretch` pour occuper exactement la même hauteur, quelle que
          soit celle du contenu. Ordre des stats identique à celui du
          scoring (voir lib/scoring/stats.ts) pour éviter toute
          divergence entre affichage et calcul.
          EN: ⚠️ CHANGED (2026-08-04) - anti-champion box made COMPACT and
          paired, on its right, with the build's total statistics. Both
          boxes sit side by side with `alignItems: stretch` so they take
          exactly the same height. Stats order matches the scoring's
          (see lib/scoring/stats.ts) to avoid any divergence between
          display and computation. */}
          {db && (
            <div style={{ marginTop: "0.6rem", display: "flex", gap: "0.5rem", alignItems: "stretch", flexWrap: "wrap" }}>
              <div style={{ border: "1px solid #2a2e38", borderRadius: 6, padding: "0.4rem 0.6rem", flexShrink: 0 }}>
                <div style={{ fontSize: "0.75rem", color: "#9a968a", marginBottom: "0.25rem" }}>Anti-champions</div>
                {/* FR : ⚠️ CORRIGÉ (24/08/2026) - BUG trouvé par
                l'utilisateur : ce résumé avait sa PROPRE logique, jamais
                synchronisée avec le calcul du Pilier 4, et ne vérifiait
                MÊME QUE LES ARMES (jamais les armures exotiques, jamais la
                doctrine). Un build sous Radiance seule (couverture Bloqueur
                via doctrine) montrait le Pilier 4 correct mais la case
                Bloqueur restait décochée ici. Utilise désormais
                `obtenirChampionsCouverts`, fonction PARTAGÉE avec
                `pillars.ts` - les deux ne peuvent plus diverger.
                EN: ⚠️ FIXED - this summary had its OWN logic, never synced
                with Pillar 4, and only ever checked WEAPONS. Now uses the
                SHARED `obtenirChampionsCouverts` function. */}
                {(() => {
                  const championsDetectes = obtenirChampionsCouverts(build, db);
                  return (["bloqueur", "implacable", "surcharge"] as TypeChampion[]).map((type) => (
                    <div key={type} style={{ display: "flex", alignItems: "center", gap: "0.3rem", fontSize: "0.75rem", marginBottom: "1px" }}>
                      <span>{championsDetectes.has(type) ? "☑" : "☐"}</span>
                      <IconeAntiChampion type={type} taille={16} />
                      <span>{LIBELLES_CHAMPION[type]}</span>
                    </div>
                  ));
                })()}
              </div>

              <div data-colonne-stats-build="" style={{ display: "flex", flexDirection: "column", gap: "0.35rem", flex: 1, minWidth: "150px" }}>
              <div data-bloc-stats-build="" style={{ border: "1px solid #2a2e38", borderRadius: 6, padding: "0.4rem 0.6rem" }}>
                <div style={{ fontSize: "0.75rem", color: "#9a968a", marginBottom: "0.25rem" }}>Statistiques du build</div>
                {(() => {
                  const ORDRE: StatKey[] = ["sante", "melee", "grenade", "super", "classe", "arme"];
                  const LIBELLES: Record<StatKey, string> = {
                    sante: "Santé",
                    melee: "Mêlée",
                    grenade: "Grenade",
                    super: "Super",
                    classe: "Classe",
                    arme: "Arme",
                  };
                  // FR : ⚠️ CORRIGÉ (24/08/2026) - « Mon Build » n'additionnait
                  // QUE les stats d'armure, en ignorant les bonus de stats des
                  // FRAGMENTS. Le Pilier 5, lui, les comptait déjà — d'où
                  // l'incohérence signalée par l'utilisateur, qui l'a
                  // diagnostiquée lui-même : « Tison de charbon » (+10 Grenade)
                  // et « Tison empyréen » (−10 Santé) expliquaient exactement
                  // les deux écarts constatés.
                  //
                  // On réutilise désormais les MÊMES fonctions que le Pilier 5
                  // (`sommerStatsArmure` + `obtenirBonusStatsDoctrine`) au lieu
                  // d'un calcul local. Deux calculs indépendants finissent
                  // toujours par diverger : c'est arrivé deux fois sur ce même
                  // affichage.
                  //
                  // EN: ⚠️ FIXED - "Mon Build" only summed ARMOR stats, ignoring
                  // FRAGMENT stat bonuses, which Pillar 5 already counted. The
                  // user diagnosed it himself. We now reuse the SAME functions
                  // as Pillar 5 rather than a local computation: two
                  // independent calculations always end up diverging.
                  const totaux = sommerStatsArmure(build.armure) as Record<StatKey, number>;
                  if (db) {
                    const bonusDoctrine = obtenirBonusStatsDoctrine(db, build.subclass);
                    for (const [cle, valeur] of Object.entries(bonusDoctrine) as [StatKey, number][]) {
                      totaux[cle] = (totaux[cle] ?? 0) + valeur;
                    }
                  }
                  // FR : ⚠️ AJOUT (20/10/2026, branche draft-optimiseur) - ajustements manuels : le
                  // delta saisi par l'utilisateur (multiple de 5) est affiché à côté de la valeur réelle
                  // ("150 (+15)"), et deux petits boutons −/+ sont alignés AVEC la barre (même ligne que
                  // le libellé/valeur), pas à sa droite visuelle : ils encadrent la barre. Le clamp [0, 200]
                  // est appliqué sur le TOTAL ajusté (voir appliquerAjustementsStats).
                  // EN: manual adjustments: the entered delta (multiple of 5) shows next to the real value
                  // ("150 (+15)"), and two small −/+ buttons sit ON the bar's row (same line as the
                  // label/value), framing the bar.
                  const ajustements = build.ajustementsStats ?? {};
                  // ⚠️ AJOUT (27/10/2026, « lien entre stats simulées et score ») - le DELTA dû à la simulation des mods d'armure, affiché à côté de chaque total (« 70 (+10) »). / EN: ⚠️ ADDED - the delta caused by the armor-mod simulation, next to each total.
                  const deltaSimulation = deltaStatsArmure(build.armure);
                  return ORDRE.map((cle) => {
                    const delta = Math.round((ajustements[cle] ?? 0) / PAS_AJUSTEMENT_STAT) * PAS_AJUSTEMENT_STAT;
                    const ajuste = delta !== 0;
                    const bornes = bornesAjustementStat(totaux[cle] ?? 0, delta);
                    const totalAjuste = bornes.totalAjuste;
                    const peutMonter = onChangerAjustement ? bornes.peutMonter : false;
                    const peutDescendre = onChangerAjustement ? bornes.peutDescendre : false;
                    // FR : ⚠️ AJOUT (04/08/2026) - barres de progression,
                    // demande de l'utilisateur. On réutilise STAT_MAX du
                    // module de scoring plutôt qu'un 200 codé en dur ici :
                    // si le plafond change (Bungie l'a déjà fait), les
                    // barres et le score resteront d'accord entre eux.
                    // EN: ⚠️ ADDED (2026-08-04) - progress bars, user
                    // request. We reuse the scoring module's STAT_MAX
                    // rather than hardcoding 200 here: if the cap changes
                    // (Bungie has done it before), bars and score stay in
                    // agreement.
                    const valeur = ajuste ? totalAjuste : totaux[cle];
                    // FR : ⚠️ CORRIGÉ (24/08/2026) - signalé par l'utilisateur :
                    // une stat négative affichait une barre bien visible au
                    // lieu d'une barre vide. Cause : `Math.min(100, ...)`
                    // bornait le haut mais pas le bas, produisant un
                    // `width: -5%` - une valeur CSS INVALIDE. Le navigateur ne
                    // la ramène pas silencieusement à 0 : il rejette toute la
                    // déclaration, et la barre retombe sur un comportement par
                    // défaut qui peut occuper une largeur arbitraire selon le
                    // contexte. D'où la barre visible pour une valeur négative.
                    // Borné à 0 des deux côtés désormais, et teinte rouge
                    // discrète pour distinguer visuellement un vrai négatif
                    // d'un zéro normal.
                    // EN: ⚠️ FIXED - a negative stat showed a clearly visible
                    // bar instead of an empty one. Cause: only the upper
                    // bound was clamped, producing an INVALID CSS
                    // `width: -5%`. Browsers don't silently clamp this to 0:
                    // they reject the whole declaration, falling back to a
                    // default that can occupy an arbitrary width. Now clamped
                    // on both sides, with a subtle red tint for negatives.
                    const pourcent = Math.max(0, Math.min(100, Math.round((valeur / STAT_MAX) * 100)));
                    const estNegatif = valeur < 0;
                    return (
                      <div key={cle} style={{ marginBottom: "3px" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.4rem", fontSize: "0.75rem" }}>
                          <span style={{ color: "var(--fa-texte-2)" }}>{LIBELLES[cle]}</span>
                          {/* ⚠️ FUSION (28/10/2026, propagation v0.5.6) : les DEUX deltas coexistent —
                              ajustements manuels (boutons −/+, branche draft-optimiseur) ET delta dû
                              à la simulation des mods d'armure (main v0.5.6). */}
                          <span style={{ display: "inline-flex", alignItems: "center", gap: "0.25rem" }}>
                            {/* ⚠️ CHANGÉ (14/12/2026, lot A, A13.6) : badge « simulé » placé AVANT le bouton − (la ligne est calée à droite ; son apparition ne doit plus faire glisser −/+ sous la souris). Ligne déplacée sans modification. / EN: badge moved before the − button, line unchanged. */}
                            {ajuste && <BadgeSimule title={`Ajustement simulé (${delta > 0 ? "+" : ""}${delta}) : pris en compte dans le score, pas appliqué en jeu. Total réel : ${totaux[cle]}.`} />}
                            {onChangerAjustement && (
                              <button
                                type="button"
                                data-ajustement-moins={cle}
                                aria-label={`Diminuer ${LIBELLES[cle]} de ${PAS_AJUSTEMENT_STAT} (simulation)`}
                                title={`−${PAS_AJUSTEMENT_STAT} ${LIBELLES[cle]} (ajustement simulé : le total réel reste ${totaux[cle]})`}
                                disabled={!peutDescendre}
                                onClick={() => onChangerAjustement(cle, delta - PAS_AJUSTEMENT_STAT)}
                                style={{ fontSize: "0.75rem", lineHeight: 1, padding: "0 0.3rem", minWidth: "1.5rem", minHeight: "1.5rem", cursor: peutDescendre ? "pointer" : "default", opacity: peutDescendre ? 1 : 0.4 , display: "inline-flex", alignItems: "center", justifyContent: "center"}}   /* ⚠️ CHANGÉ (12/12/2026, ergonomie lot A, A11.3) : cible 24 px. */
                              >
                                −
                              </button>
                            )}
                            <span style={{ color: estNegatif ? "#e08080" : undefined }} data-valeur-stat={cle}>
                              {valeur}
                              {ajuste && (
                                <span style={{ color: "#e8c547" }} data-delta-stat={cle}>
                                  {` (${delta > 0 ? "+" : ""}${delta})`}
                                </span>
                              )}
                              {ajuste && (
                                // FR : ⚠️ AJOUT (20/12/2026, lot C1, C1-4) - après la valeur et son delta manuel, afficher le total réel en petit texte secondaire ; uniquement quand la stat est ajustée. / EN: after the value and manual delta, show the real total in small secondary text; only when the stat is adjusted.
                                <span data-stat-reel={cle} style={{ color: "var(--fa-texte-2)", fontSize: "0.75rem" }}>
                                  {` · réel ${totaux[cle]}`}
                                </span>
                              )}
                              {(deltaSimulation[cle] ?? 0) !== 0 && (
                                <span data-stat-delta-simulation={cle} title="Écart dû aux mods simulés par rapport à vos armures réelles" style={{ marginLeft: 4, color: (deltaSimulation[cle] as number) > 0 ? "#7fd88f" : "#e0a080" }}>
                                  {(deltaSimulation[cle] as number) > 0 ? "+" : "−"}{Math.abs(deltaSimulation[cle] as number)}
                                </span>
                              )}
                            </span>
                            {onChangerAjustement && (
                              <button
                                type="button"
                                data-ajustement-plus={cle}
                                aria-label={`Augmenter ${LIBELLES[cle]} de ${PAS_AJUSTEMENT_STAT} (simulation)`}
                                title={`+${PAS_AJUSTEMENT_STAT} ${LIBELLES[cle]} (ajustement simulé : le total réel reste ${totaux[cle]})`}
                                disabled={!peutMonter}
                                onClick={() => onChangerAjustement(cle, delta + PAS_AJUSTEMENT_STAT)}
                                style={{ fontSize: "0.75rem", lineHeight: 1, padding: "0 0.3rem", minWidth: "1.5rem", minHeight: "1.5rem", cursor: peutMonter ? "pointer" : "default", opacity: peutMonter ? 1 : 0.4 }}   /* ⚠️ CHANGÉ (12/12/2026, ergonomie lot A, A11.3) : cible 24 px. */
                              >
                                +
                              </button>
                            )}
                          </span>
                        </div>
                        <div
                          style={{ height: 4, background: "#2a2e38", borderRadius: 2, overflow: "hidden" }}
                          title={`${valeur} / ${STAT_MAX}${ajuste ? ` (réel : ${totaux[cle]}, ajustement ${delta > 0 ? "+" : ""}${delta})` : ""}`}
                        >
                          <div style={{ width: `${pourcent}%`, height: "100%", background: estNegatif ? "#8b4a4a" : ajuste ? "#e8c547" : "#7aa2f7" }} />
                        </div>
                      </div>
                    );
                  });
                })()}
                {/* FR : ⚠️ AJOUT (20/10/2026, branche draft-optimiseur) - note sur les PLAFONDS et les
                surcharges : 175 max sans mods (archétype+masterwork+tuning), 200 avec mods (5× Majeur +10) ;
                les surcharges de charges d'armure (Fonts) ne sont PAS dans ces barres, elles vivent dans le
                pilier « Effets du Build ». Aide à visualiser l'impact des surcharges.
                EN: note on CAPS and overcharges. */}
                <div style={{ fontSize: "0.75rem", color: "#9a968a", marginTop: "0.3rem" }} title="Plafond Armor 3.0 : 175 sans mods (archétype + masterwork + tuning), 200 avec mods (5× Majeur +10). Les surcharges liées aux charges d'armure (Fonts) ne sont PAS comptabilisées ici : elles apparaissent dans le pilier « Effets du Build ».">
                  Plafond 200 (avec mods) · les surcharges de charges d'armure ne sont pas comptées ici (voir Effets du Build)
                </div>
                {/* FR : ⚠️ AJOUT (23/10/2026, branche draft-optimiseur) - bouton « Recommandation » :
                affiché UNIQUEMENT quand une simulation de stats est active (ajustementsStats non nul,
                décision utilisateur : les stats se simulent dans « Mon Build »). Au clic, affiche
                l'archétype d'armure à rechercher pour approcher les stats souhaitées. Calcul par le
                module pur data/recommandationArchetype.ts (table Armor 3.0 de la knowledge-base) :
                les stats RÉELLES (armure + bonus doctrine, comme les barres) sont comparées aux
                CIBLES (totaux ajustés affichés ci-dessus).
                EN: "Recommendation" button: shown ONLY when a stat simulation is active. On click,
                shows the armor archetype to look for to reach the desired stats. Computed by the
                pure module (Armor 3.0 archetype table from the knowledge base): REAL stats (armor +
                doctrine bonus, same as the bars) compared to TARGETS (the adjusted totals above). */}
                {aDesAjustementsStats(build.ajustementsStats) && (
                  <div style={{ marginTop: "0.4rem" , minHeight: "1.5rem"}} data-bloc-recommandation="">
                    <BoutonEquerre
                      type="button"
                      data-bouton-recommandation=""
                      aria-expanded={recoOuverte}
                      onClick={() => setRecoOuverte((v) => !v)}
                    >
                      Recommandation
                    </BoutonEquerre>
                    {recoOuverte && (() => {
                      // FR : mêmes totaux RÉELS que les barres (armure + bonus doctrine), puis
                      // CIBLES = totaux ajustés affichés (même clamp [0, 200] que les barres).
                      // EN: same REAL totals as the bars (armor + doctrine bonus), then TARGETS =
                      // the adjusted totals shown above (same [0, 200] clamp as the bars).
                      const totauxReels = sommerStatsArmure(build.armure);
                      if (db) {
                        const bonusDoctrine = obtenirBonusStatsDoctrine(db, build.subclass);
                        for (const [cle, valeur] of Object.entries(bonusDoctrine) as [StatKey, number][]) {
                          totauxReels[cle] = (totauxReels[cle] ?? 0) + valeur;
                        }
                      }
                      const cibles = appliquerAjustementsStats(totauxReels, build.ajustementsStats);
                      const reco = recommanderArchetype(totauxReels, cibles);
                      return (
                        <div
                          data-recommandation-archetype={reco.archetype.id}
                          style={{ marginTop: "0.35rem", fontSize: "0.75rem", color: "#e8c547" }}
                        >
                          <strong>« {reco.archetype.nomFr} »</strong> ({reco.archetype.nomEn}) — {reco.explication}
                        </div>
                      );
                    })()}
                  </div>
                )}
              </div>
              {/* FR : ⚠️ AJOUT (29/10/2026) - bouton « Optimiseur » JUSTE SOUS le cadre des statistiques, même colonne (même largeur) : ouvre la Forge sur l'optimiseur. Affiché seulement si la page principale fournit la fonction. / EN: ⚠️ ADDED - "Optimizer" button right under the stats frame, same column. */}
              {onOuvrirOptimiseur && (
                <BoutonEquerre type="button" data-ouvrir-optimiseur="" onClick={onOuvrirOptimiseur} style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem", alignSelf: "stretch", justifyContent: "center" }}>  {/* ⚠️ CHANGÉ (16/12/2026, lot B, B11-analyseur) - habillage retiré (BoutonEquerre), gris retiré. / EN: styling removed (BoutonEquerre), grey removed. */}
                  <img src={urlVisuel("icones.optimisation")} alt="" width={18} height={18} style={{ display: "block" }} draggable={false} />
                  Optimiseur
                </BoutonEquerre>
              )}
            </div>
            </div>
          )}
        </div>
        <div style={{ flex: 1, minWidth: "260px" }}>
          <strong style={{ fontSize: "0.85rem" }}>Armure</strong>
          <ul style={{ listStyle: "none", padding: 0, margin: "0.5rem 0 0" }}>
            {armureTriee.map((piece) => (
              <LignePieceStable key={piece.itemInstanceId ?? `${piece.itemHash}-${piece.slot}`} piece={piece} />
            ))}
          </ul>
          {/* FR : ⚠️ AJOUT (04/08/2026) - bonus de Set ACTIFS parmi
          l'armure équipée (contrairement à l'infobulle d'une pièce
          isolée, qui liste tous les paliers possibles sans savoir
          combien de pièces du même set sont équipées ailleurs). On
          compte les pièces PAR SET, puis on ne garde que les paliers dont
          le seuil est atteint. Structure confirmée par diagnostic réel
          (obtenirBonusSet).
          EN: ⚠️ ADDED (2026-08-04) - ACTIVE Set bonuses among equipped
          armor (unlike a single piece's tooltip, which lists every
          possible tier without knowing how many pieces of the same set
          are equipped elsewhere). Pieces are counted PER SET, then only
          tiers whose threshold is met are kept. */}
          {setsAvecBonusActif.length > 0 && (
            <div style={{ marginTop: "0.6rem", border: "1px solid #2a2e38", borderRadius: 6, padding: "0.4rem 0.6rem" }}>
              <div style={{ fontSize: "0.75rem", color: "#9a968a", marginBottom: "0.25rem" }}>Bonus de Set actifs</div>
              {setsAvecBonusActif.map((s) => (
                <div key={s.nom} style={{ marginBottom: "0.3rem" }}>
                  <div style={{ fontSize: "0.75rem" }}>
                    🛡️ {s.nom} ({s.count} pièce{s.count > 1 ? "s" : ""})
                  </div>
                  {s.actifs.map((p) => (
                    <div key={p.requiredSetCount} style={{ marginLeft: "1.1rem", marginBottom: "0.2rem" }}>
                      <div style={{ fontSize: "0.75rem", color: "#7fd88f" }}>
                        ✓ {p.requiredSetCount}p — {p.nom}
                      </div>
                      <div style={{ fontSize: "0.75rem", color: "var(--fa-texte-2)", marginLeft: "0.3rem" }}>
                        {surlignerVerbesConnus(p.description)}
                      </div>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* FR : ⚠️ CHANGÉ (27/09/2026, v0.2.3) - section Doctrine repliable,
      RÉDUITE par défaut (demande de l'utilisateur : « pareil que le
      Coffre »). Même présentation que le Coffre : cadre, titre en gras,
      triangle ▶/▼. Le nom de la sous-classe reste visible dans le titre
      même replié.
      EN: ⚠️ CHANGED - collapsible Doctrine section, COLLAPSED by default,
      styled like the Vault. The subclass name stays visible when folded. */}
      <details style={{ marginTop: "1rem", border: "1px solid #2a2e38", borderRadius: 6, padding: "0.5rem" , minHeight: "1.5rem", display: "flex", alignItems: "center"}}>
        <summary style={{ cursor: "pointer", fontWeight: 600, fontSize: "0.85rem", minHeight: "1.5rem", display: "flex", alignItems: "center" }}>   {/* ⚠️ CHANGÉ (12/12/2026, lot A, A11.3 revue) : cible 24 px. */}
          <span>Doctrine — {build.subclass.element ? LIBELLES_ELEMENT[build.subclass.element] : "aucune sous-classe choisie"}</span>
        </summary>

        {!db && <MessagePrerequis manifestManquant quoi="voir le détail" />}   {/* ⚠️ CHANGÉ (12/12/2026, A3.4) */}
        {db && !build.subclass.subclassItemHash && (
          <p style={{ fontSize: "0.75rem", color: "#9a968a" }}>
            Choisissez une sous-classe dans le bloc "Doctrine (Pilier 1)" ci-dessus.
          </p>
        )}

        {(() => {
          function BlocGroupe({ groupe }: { groupe: GroupeSocket }) {
            // FR : ⚠️ CORRIGÉ (03/08/2026) - léger décalage signalé : la
            // grille des Fragments avait son propre retrait/espacement,
            // différents des blocs voisins (qui sont des cellules de
            // grille séparées, chacune avec son propre retrait). On garde
            // maintenant le MÊME paddingLeft (1.1rem) pour un alignement
            // cohérent du début du texte.
            // EN: ⚠️ FIXED (2026-08-03) - slight misalignment reported: the
            // Fragments grid had its own indent/spacing, different from
            // neighboring blocks (which are separate grid cells, each with
            // their own indent). Now keeps the SAME paddingLeft (1.1rem)
            // for a consistent text-start alignment.
            const styleListe =
              groupe.categorie === "fragment"
                ? { margin: "0.25rem 0 0", paddingLeft: 0, fontSize: "0.8rem", display: "grid", gridTemplateColumns: "repeat(3, 1fr)", columnGap: "1.5rem" }
                : { margin: "0.25rem 0 0", paddingLeft: 0, fontSize: "0.8rem" };
            return (
              <div style={{ flex: 1, minWidth: "160px" }}>
                <span style={{ fontSize: "0.8rem", color: "var(--fa-texte-2)" }}>
                  {groupe.categorie === "autre" ? groupe.nomReel : LIBELLES_CATEGORIE[groupe.categorie]} :
                </span>
                <ul style={styleListe}>
                  {groupe.options.map((opt) => {
                    const selectionne = estSelectionne(groupe.categorie, opt.hash);
                    return (
                      <li key={opt.hash} style={{ color: selectionne ? "var(--fa-texte)" : "#9a968a" }}>
                        {selectionne ? "✅ " : "◯ "}
                        <strong>{opt.nom}</strong>
                        {selectionne && opt.description && (
                          <div style={{ fontSize: "0.75rem", color: "var(--fa-texte-2)", marginLeft: "1.2rem", whiteSpace: "pre-wrap" }}>
                            {surlignerVerbesConnus(formaterDescriptionAvecRetours(opt.description))}
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          }

          // FR : ⚠️ CHANGÉ (03/08/2026) - "Mon Build" utilise maintenant un
          // ordre spécifique (3 par ligne), différent de celui du bloc
          // "Doctrine (Pilier 1)" (2 par ligne) - demande explicite de
          // l'utilisateur pour cette section précise.
          // EN: ⚠️ CHANGED (2026-08-03) - "Mon Build" now uses a specific
          // order (3 per row), different from the "Doctrine (Pillar 1)"
          // block (2 per row) - explicit user request for this specific
          // section.
          const ORDRE_MON_BUILD: CategorieSocket[][] = [
            ["super", "aspect", "saut"],
            ["classe", "melee", "grenade"],
            ["fragment"],
          ];
          const categoriesPlacees = new Set(ORDRE_MON_BUILD.flat());
          const groupesRestants = groupesDoctrine.filter((g) => !categoriesPlacees.has(g.categorie));

          return (
            <>
              {ORDRE_MON_BUILD.map((ligne, i) => {
                const groupesLigne = ligne.map((cat) => groupesDoctrine.find((g) => g.categorie === cat)).filter(Boolean) as GroupeSocket[];
                if (groupesLigne.length === 0) return null;
                return (
                  <div
                    key={i}
                    style={{
                      display: "grid",
                      gridTemplateColumns: `repeat(${groupesLigne.length}, 1fr)`,
                      gap: "1.5rem",
                      marginTop: "0.5rem",
                    }}
                  >
                    {groupesLigne.map((groupe) => (
                      <BlocGroupe key={groupe.categorie} groupe={groupe} />
                    ))}
                  </div>
                );
              })}
              {groupesRestants.map((groupe) => (
                <div key={groupe.categorie} style={{ marginTop: "0.5rem" }}>
                  <BlocGroupe groupe={groupe} />
                </div>
              ))}
            </>
          );
        })()}
      </details>
      {/* FR : ⚠️ AJOUT (26/08/2026) - pop-up de rappel de doctrine, partagée
      avec PanneauLoadouts (RappelDoctrine.tsx). Demande de cohérence de
      l'utilisateur : le bouton "Équiper le build en jeu" doit se comporter
      comme celui des Loadouts après un équipement.
      EN: ⚠️ ADDED - doctrine reminder popup, shared with PanneauLoadouts. */}
      {rappelDoctrineOuvert && (
        <RappelDoctrine
          nomContexte={build.nom}
          subclass={build.subclass}
          db={db}
          onFermer={() => setRappelDoctrineOuvert(false)}
        />
      )}
    </BlocRepliable>
  );
}
