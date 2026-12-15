// FR : Tableau de bord principal. Contient : le score du build de demo, et
// un bloc "Tester la connexion" qui fait le VRAI aller-retour avec l'API
// Bungie (comptes lies, personnages, coffre) une fois l'OAuth passe - c'est
// la seule facon de confirmer visuellement que la connexion fonctionne.
// EN: Main dashboard. Contains: the demo build's score, and a "Test
// connection" block that does the REAL round-trip with the Bungie API
// (linked accounts, characters, vault) once OAuth is done - it's the only
// way to visually confirm the connection actually works.

import { useEffect, useMemo, useRef, useState } from "react";
import { useDialogueClavier } from "../lib/useDialogueClavier";   // ⚠️ AJOUT (12/12/2026, ergonomie lot A, A8) : fenêtres au clavier. / EN: keyboard dialogs.
import { Database } from "sql.js";
import { evaluerBuild } from "../lib/scoring/pillars";
// FR : ⚠️ AJOUT (14/10/2026, v0.4.9) - lien Forge → score : les simulations de la Forge (magasin partagé) sont appliquées au build pour le SCORE et l'affichage de Mon Build ; le build réel (enregistrement, partage, équipement en jeu) n'est jamais modifié. / EN: Forge → score link: simulations applied to the build for scoring and display only.
import { useSimulations, mettreAJourSimulations } from "../lib/forge/storeSimulations";
// FR : ⚠️ AJOUT (12/12/2026, ergonomie lot A, A6) - SIMULATIONS_VIDES / type Simulations pour « Revenir au réel ». / EN: for "back to real".
import { SIMULATIONS_VIDES, type Simulations } from "../lib/forge/simulation";
import { appliquerSimulations, pieceReelle, nbArmesSimulees, nbArmuresSimulees, nbArmuresRejetees } from "../lib/forge/appliquerSimulation";
import { comparerScores } from "../lib/forge/scoreSimule";   // ⚠️ AJOUT (27/10/2026)
import ComparaisonScore from "../components/ComparaisonScore";   // ⚠️ AJOUT (27/10/2026)
import type { CibleForge } from "../components/InventaireArmes";
// FR : ⚠️ RÉSOLU (24/10/2026, merge main dans draft-optimiseur) - on garde le fix
// S1 de main (`demoExigences` n'est plus passée à `evaluerBuild`) ET le chantier
// optimiseur (`StatKey` reste importé : `changerAjustementStat` l'utilise).
// EN: RESOLVED - keep main's S1 fix (`demoExigences` no longer passed) AND the
// optimizer work (`StatKey` stays imported: `changerAjustementStat` uses it).
import { demoBuild } from "../data/demoBuild";
import { BuildDraft, GearPiece, StatKey, SubclassConfig, poserPieceDansBuild } from "../types/build";
import PilierCarte from "../components/PilierCarte";
import BlocContexte from "../components/BlocContexte";
// FR : ⚠️ RETIRÉ (12/12/2026, ergonomie lot A, A9) - import `PanneauTriomphes` supprimé : le tiroir « Solo sans mourir » n'est plus affiché (décision du 11/12/2026). Le composant et ses fichiers restent (vitrine reprise par l'espace « Compte »). / EN: import removed: the "Solo Flawless" drawer is no longer displayed.
import VueCarriere from "../components/VueCarriere";   // ⚠️ CHANGÉ (22/10/2026, TODO §25) : page « Carrière » du compte (remplace l'ancienne modale du compte)
import VueAccomplissements from "../components/VueAccomplissements";   // ⚠️ AJOUT (22/10/2026, TODO §25) : page « Accomplissements » du compte
import { recupererProfilTriomphes } from "../lib/bungie/triomphes";
import { EVENEMENT_SESSION_EXPIREE, redirigerVersAutorisation, deconnecter, etatSession, SessionExpiree, expirerSessionPourTest, estBureau, connecterViaBureau } from "../lib/bungie/oauth";
import {
  recupererComptesBungie,
  recupererResumeEtPersonnages,
  DestinyMembership,
  ResumeProfil,
  Personnage,
} from "../lib/bungie/api";
import RechercheManifest from "../components/RechercheManifest";
import { creerGardeLancementAuto } from "../lib/manifest/download";   // ⚠️ AJOUT (15/12/2026, lot B, B2.1) : garde du lancement automatique du chargement des données du jeu. / EN: auto-launch guard for the game data load.
import { InventairePartageProvider, useInventairePartage } from "../lib/inventairePartage";   // ⚠️ AJOUT (15/12/2026, lot B, B3.2) : inventaire partagé (lu une fois, relu après chaque action en jeu). / EN: shared inventory (read once, re-read after each in-game action).

// FR : ⚠️ AJOUT (15/12/2026, lot B, B3.3) - relais interne au provider : alimente `setObjetsPossedes` depuis
// `partage.objets` (et non plus depuis la remontée de SelecteurInventaire). / EN: relay inside the provider:
// feeds `setObjetsPossedes` from `partage.objets` (no longer from SelecteurInventaire's callback).
function RelaisInventaire({ onObjets }: { onObjets: (o: GearPiece[] | null) => void }) {
  const partage = useInventairePartage();
  useEffect(() => { onObjets(partage?.objets ?? null); }, [partage?.objets, onObjets]);
  return null;
}
import SelecteurInventaire, { CibleInventaire } from "../components/SelecteurInventaire";
import ResumeBuild from "../components/ResumeBuild";
import { useConfirmation } from "../components/charte/Confirmation";   // ⚠️ AJOUT (15/12/2026, lot B, B1.1) : remplace window.confirm. / EN: replaces window.confirm.
import PageOptimiseur from "../components/PageOptimiseur";   // ⚠️ AJOUT (23/10/2026, branche draft-optimiseur) : page dédiée de l'optimiseur de build v2
import GrilleDoctrine from "../components/GrilleDoctrine";
// FR : ⚠️ AJOUT (31/08/2026) - diagnostic du Pilier 2 (voir verbes.ts).
// EN: ⚠️ ADDED - Pillar 2 diagnostic (see verbes.ts).
import { obtenirDiagnosticPilier2 } from "../lib/scoring/verbes";
import { DIAGNOSTICS_ACTIFS } from "../lib/diagnosticsArchives";
import PanneauLoadouts from "../components/PanneauLoadouts";
import SelecteurArtefact from "../components/SelecteurArtefact";
import BlocPartage from "../components/BlocPartage";
import EnTeteApp from "../components/EnTeteApp";
import BoutonAction from "../components/BoutonAction";   // ⚠️ AJOUT (pack v19) : bouton charte « Connexion Bungie.net » (`actions.connexion-bungie`)
import { PrerequisContext, ETAT_PREREQUIS_PAR_DEFAUT, type EtatManifest, type EtatPrerequis } from "../components/MessagePrerequis";   // ⚠️ AJOUT (12/12/2026, ergonomie lot A, A3) : contexte des prérequis (boutons d'action)
import PastilleConnexion from "../components/PastilleConnexion";   // ⚠️ AJOUT (01/12/2026, pack v21) : pastille d'état du bloc Connexion (non connecté / connecté / session expirée)
import BadgeVersionJeu from "../components/BadgeVersionJeu";
import FenetreChangelog from "../components/FenetreChangelog";   // FR : AJOUT (04/12/2026, TODO §33) - fenêtre Changelog (bouton en bas de page).
import ControleAntiChampionExotiques from "../components/ControleAntiChampionExotiques";
import ControleIconesPerksArtefact from "../components/ControleIconesPerksArtefact";
import { useModeDiagnostic } from "../lib/modeDiagnostic";
import SelecteurVues, { VueApp } from "../components/SelecteurVues";
import PageForge from "../components/PageForge";   // ⚠️ AJOUT (12/10/2026, v0.4.0) : onglet Forge
import { defilerVers } from "../lib/defilerVers";
import TitreCategorie from "../components/TitreCategorie";
import BoutonsVuesCompte from "../components/BoutonsVuesCompte";
import RappelAppliPC from "../components/RappelAppliPC";
import { BlocRepliable, useBlocRepliable } from "../components/BlocRepliable";   // FR : AJOUT (22/11/2026, TODO §30) - encarts à équerres du pack v14. ⚠️ CHANGÉ (correctif plantage) : le `BlocsRepliablesProvider` ne peut PAS être rendu ici — ce composant consomme lui-même `useBlocRepliable("connexion")` et un provider rendu PAR lui ne le couvre pas ; il est monté dans App.tsx, au-dessus de la route.   // FR : ⚠️f AJOUT (14/11/2026) - rappel « Télécharger l'application » en bas de la carte Connexion (site web seulement, conditions dans lib/rappelAppliPC.ts).   // ⚠️ CHANGÉ (21/10/2026) : les deux boutons du bloc Connexion (remplace l'import direct de la fonction des visuels)
import InterrupteurModeDiagnostic from "../components/InterrupteurModeDiagnostic";
import Bibliotheque from "../components/Bibliotheque";
import type { ProvenanceObjet } from "../lib/legendarium/types";   // ⚠️ AJOUT (21/10/2026, Legendarium étape 5) : provenance transitoire (fiche Détails → page de Lore)
import { EtatPonderations, lirePonderations, poidsActifsEnFractions } from "../lib/scoring/ponderations";
// FR : ⚠️ AJOUT (20/10/2026, branche draft-optimiseur) - ajustements manuels des stats (boutons −/+ des barres).
// EN: manual stat adjustments (the −/+ bar buttons).
import { PAS_AJUSTEMENT_STAT, aDesAjustementsStats } from "../lib/scoring/stats";

export default function DashboardPage() {
  // FR : le build n'est plus une constante figée - on garde une copie
  // modifiable en state, pour que le sélecteur de classe (pilier 1) ait un
  // effet réel sur le scoring affiché. C'est un premier pas ; la vraie
  // sélection d'objets depuis l'inventaire/la recherche reste à construire.
  // EN: the build is no longer a frozen constant - we keep an editable
  // copy in state, so the class selector (pillar 1) has a real effect on
  // the displayed score. This is a first step; real item selection from
  // inventory/search still needs to be built.
  const [monBuild, setMonBuild] = useState<BuildDraft>(demoBuild);
  // FR : ⚠️ AJOUT (19/10/2026, chantier « saisons et sources ») - ouverture du pop-up « Crédits » du pied de page. / EN: credits pop-up state.
  const [creditsOuverts, setCreditsOuverts] = useState(false);
  // FR : ⚠️ AJOUT (12/12/2026, ergonomie lot A, A8) - fenêtre Crédits au clavier (Échap ferme, boucle Tab, focus rendu) : hook appelé sans condition, piloté par `actif = creditsOuverts`. / EN: keyboard handling of the Credits window (hook unconditional, driven by `actif`).
  const refCredits = useRef<HTMLDivElement>(null);
  useDialogueClavier(refCredits, () => setCreditsOuverts(false), creditsOuverts);
  // FR : AJOUT (04/12/2026, TODO §33, SPEC-CHANGELOG-2026-12-04) - fenêtre « Changelog » (bouton en bas de page à côté de « Crédits » ; contenu = CHANGELOG.md embarqué au build ; même composant site ET logique). / EN: changelog pop-up state.
  const [changelogOuvert, setChangelogOuvert] = useState(false);
  // FR : ⚠️ AJOUT (24/08/2026) - profil des triomphes pour la vitrine « Solo
  // sans mourir ». Appel SÉPARÉ de l'inventaire (composant 900 seul) : ces
  // données ne changent qu'après avoir terminé un donjon, inutile de les
  // recharger à chaque changement d'équipement.
  const [profilTriomphes, setProfilTriomphes] = useState<unknown | null>(null);
  // FR : ⚠️ AJOUT (22/10/2026, retour utilisateur en test : « non disponible » pour le temps de jeu sur
  // la page Carrière) : le PROFIL COMPLET brut (composant 200 : `characters.data[*].minutesPlayedTotal`),
  // tel que retourné par `recupererResumeEtPersonnages` (MÊME appel réseau que le résumé : rien en plus).
  // C'est LUI qui alimente la page Carrière en temps de jeu ; le `profilTriomphes` (composant 900 seul)
  // ne contient pas le temps de jeu, d'où les « non disponible » constatés.
  // EN: ADDED - the raw full profile (component 200, per-character playtime), for the Career page.
  const [profilComplet, setProfilComplet] = useState<unknown | null>(null);
  const [db, setDb] = useState<Database | null>(null);
  // FR : ⚠️ AJOUT (06/10/2026) - mode diagnostic (réglable depuis le pied de page, actif aussi dans l'appli installée) : voir lib/modeDiagnostic.ts.
  const modeDiagnostic = useModeDiagnostic();
  const [diagPilier2, setDiagPilier2] = useState<string | null>(null);

  // FR : ⚠️ AJOUT (28/09/2026, v0.2.8) - pondération personnalisée active
  // (préférence globale, stockage local), transmise au calcul du score.
  // EN: ⚠️ ADDED - active custom weighting, passed to the score calculation.
  const [ponderations, setPonderations] = useState<EtatPonderations>(lirePonderations);

  // FR : ⚠️ CHANGÉ (14/10/2026, v0.4.9) - le score est calculé sur le build AVEC la simulation de la Forge (`buildEffectif`) : il se met à jour en temps réel à chaque changement de simulation (critère 7 de la spécification). Même objet que `monBuild` quand rien n'est simulé : aucun calcul de plus.
  // ⚠️ CHANGÉ (branche draft-mod-armures) : la simulation couvre désormais les ARMES **et** les ARMURES (mods) ; `db` est transmis pour le recalcul des statistiques des armures simulées (pilier stats_2_0).
  const simulations = useSimulations();
  const buildEffectif = useMemo(() => appliquerSimulations(monBuild, simulations, db), [monBuild, simulations, db]);
  const nbSimulees = nbArmesSimulees(buildEffectif);
  const nbArmuresSim = nbArmuresSimulees(buildEffectif);
  const idsDansBuild = useMemo(() => new Set(monBuild.armes.map((a) => a.itemInstanceId).filter((i): i is string => !!i)), [monBuild]);
  // FR : ⚠️ CORRIGÉ (23/10/2026, audit, bug S1) - aucune exigence d'exotique
  // n'est passée tant que les VRAIES exigences ne sont pas branchées (la
  // détection « Caresse du Ver → Grenade T10 » n'existe pas encore) : avant,
  // `demoExigences` (Mêlée T10, « Exotique de démonstration ») était passée
  // pour TOUS les builds, plafonnant le Pilier 5 à 60 dès que Mêlée < 91 et
  // affichant une ligne fictive. Passer `[]` = comportement par défaut du
  // moteur (aucune exigence, aucun plafonnement).
  // EN: ⚠️ FIXED (bug S1) - no exotic requirement is passed until the REAL
  // ones are wired in: `[]` = the engine's default (no requirement, no cap).
  const resultat = useMemo(
    () => evaluerBuild(buildEffectif, [], db ?? undefined, poidsActifsEnFractions(ponderations)),
    [buildEffectif, db, ponderations]
  );
  // FR : ⚠️ AJOUT (27/10/2026, « travaille sur le lien entre stats simulées et score ») - le score RÉEL du même build, calculé SEULEMENT quand une simulation est active (jamais de calcul en plus sinon), pour afficher « réel → simulé » ; les armures dont la simulation dépasse l'énergie sont comptées à part : le score les IGNORE. / EN: ⚠️ ADDED - the REAL score of the same build, computed only while a simulation is active, to show "real → simulated".
  const simulationActive = nbSimulees + nbArmuresSim > 0;
  const resultatReel = useMemo(
    () => (simulationActive ? evaluerBuild(monBuild, [], db ?? undefined, poidsActifsEnFractions(ponderations)) : null),
    [simulationActive, monBuild, db, ponderations]
  );
  const comparaisonScore = useMemo(() => (resultatReel ? comparerScores(resultatReel, resultat) : null), [resultatReel, resultat]);
  const nbArmuresRejetes = nbArmuresRejetees(buildEffectif);

  // FR : ⚠️ AJOUT (04/08/2026) - corrige un "saut" visuel signalé par
  // l'utilisateur : changer de classe réinitialise la grille Doctrine
  // (qui redemande "Charger mes sous-classes"), ce qui réduit fortement
  // la hauteur de la page. Le navigateur garde la même position de
  // défilement en pixels, donc le contenu du dessous (l'inventaire)
  // remonte visuellement, donnant l'impression d'un saut vers lui. On
  // capture la position AVANT le changement et on la restaure APRÈS que
  // le nouveau contenu soit rendu (requestAnimationFrame, une fois le
  // DOM à jour).
  // EN: ⚠️ ADDED (2026-08-04) - fixes a visual "jump" reported by the
  // user: changing class resets the Doctrine grid (which asks again to
  // "Load my subclasses"), significantly reducing page height. The
  // browser keeps the same scroll position in pixels, so the content
  // below (the inventory) visually moves up, giving the impression of a
  // jump toward it. We capture the position BEFORE the change and
  // restore it AFTER the new content has rendered (requestAnimationFrame,
  // once the DOM is up to date).
  function changerClasse(classe: SubclassConfig["classe"]) {
    const positionAvant = window.scrollY;
    setMonBuild((b) => ({ ...b, subclass: { ...b.subclass, classe } }));
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        window.scrollTo({ top: positionAvant });
      });
    });
  }

  function changerSubclass(maj: Partial<SubclassConfig>) {
    setMonBuild((b) => ({ ...b, subclass: { ...b.subclass, ...maj } }));
  }

  // FR : ⚠️ AJOUT (20/10/2026, branche draft-optimiseur) - ajuste les stats du build EN COURS
  // (boutons −/+ des barres de Mon Build). Le delta est un multiple de 5 ; le build réel (armure lue)
  // n'est PAS modifié : seul `ajustementsStats` évolue, et le score le reflète (badge « simulé »).
  // EN: adjusts the CURRENT build's stats (the −/+ bar buttons). Delta is a multiple of 5. The real build
  // (read armor) is NOT modified: only `ajustementsStats` changes, and the score reflects it.
  function changerAjustementStat(cle: StatKey, delta: number) {
    setMonBuild((b) => {
      const ajustements = { ...(b.ajustementsStats ?? {}) };
      const nouveau = Math.round(delta / PAS_AJUSTEMENT_STAT) * PAS_AJUSTEMENT_STAT;
      if (nouveau === 0) delete ajustements[cle];
      else ajustements[cle] = nouveau;
      return { ...b, ajustementsStats: Object.keys(ajustements).length === 0 ? undefined : ajustements };
    });
  }

  // FR : vrai si le build en cours porte au moins un ajustement manuel de stat (badge « simulé » sur le score global).
  const statsAjustees = aDesAjustementsStats(monBuild.ajustementsStats);

  // FR : ajoute un objet (issu de la recherche OU de l'inventaire réel) à
  // son emplacement dans le build - remplace ce qui s'y trouvait déjà.
  // EN: adds an item (from search OR real inventory) to its slot in the
  // build - replaces whatever was already there.
  function ajouterObjetAuBuild(piece: GearPiece) {
    setMonBuild((b) => poserPieceDansBuild(b, piece));
  }

  // FR : ⚠️ AJOUT (04/08/2026) - réinitialise "Mon Build" (équipements ET
  // doctrine choisis) à un état vide, demande explicite de l'utilisateur.
  // On repart d'une copie fraîche de `demoBuild` (mêmes objets
  // "placeholder" - itemHash: 0 - déjà utilisés partout ailleurs dans
  // l'appli pour représenter un emplacement vide) plutôt que de mettre
  // à jour les champs un par un : ça garantit qu'aucun champ n'est
  // oublié si la structure de BuildDraft évolue plus tard. La classe
  // repart à `null` (aucune sélection par défaut, comme au premier
  // chargement de l'appli), redemandant donc une classe avant de
  // pouvoir reconstruire un build. Une confirmation est demandée car
  // l'action n'est pas récupérable (pas d'historique "annuler").
  // EN: ⚠️ ADDED (2026-08-04) - resets "Mon Build" (both equipment AND
  // chosen doctrine) to an empty state, explicit user request. Starts
  // from a fresh copy of `demoBuild` (same "placeholder" items -
  // itemHash: 0 - already used everywhere else in the app to represent
  // an empty slot) rather than updating fields one by one: this
  // guarantees no field is forgotten if BuildDraft's shape changes later.
  // Class goes back to `null` (no default selection, same as on first
  // app load), so a class must be picked again before rebuilding.
  // Confirmation is required since the action isn't reversible (no
  // "undo" history).
  // FR : ⚠️ AJOUT (04/08/2026) - diagnostic de l'artefact saisonnier (dev).
  // FR : ⚠️ AJOUT (04/08/2026) - liste des objets possédés, remontée par
  // SelecteurInventaire, pour que le panneau Loadouts puisse signaler les
  // pièces démantelées depuis la sauvegarde.
  const confirmer = useConfirmation();   // ⚠️ AJOUT (15/12/2026, lot B, B1.1)
  const [objetsPossedes, setObjetsPossedes] = useState<GearPiece[] | null>(null);

  async function reinitialiserBuild() {   // ⚠️ CHANGÉ (15/12/2026, lot B, B1.1) : async (await confirmer)
    // ⚠️ CHANGÉ (15/12/2026, lot B, B1.1) : window.confirm → confirmation maison, texte d'origine mot pour mot. / EN: window.confirm → in-app confirmation, original text word for word.
    const confirme = await confirmer({
      titre: "Réinitialiser Mon Build",
      message: <p>Réinitialiser "Mon Build" ? Tous les équipements et la doctrine choisis seront effacés. Cette action ne touche pas votre personnage en jeu (seulement cette page).</p>,
      libelleConfirmer: "Réinitialiser",
    });
    if (!confirme) return;
    setMonBuild(structuredClone(demoBuild));
  }

  const [connecte, setConnecte] = useState(false);
  const [memberships, setMemberships] = useState<DestinyMembership[]>([]);
  const [personnages, setPersonnages] = useState<Personnage[]>([]);
  const [resume, setResume] = useState<ResumeProfil | null>(null);
  // FR : ⚠️ AJOUT (28/09/2026, v0.2.8) - nom Bungie (`pseudo#1234`) affiché
  // à gauche des boutons du bloc Connexion.
  // EN: ⚠️ ADDED - Bungie name shown left of the Connection block's buttons.
  const [nomBungie, setNomBungie] = useState<string | null>(null);
  // FR : ⚠️ AJOUT (28/09/2026, v0.2.8) - vue affichée sous le bloc
  // Connexion : Build Analyzer (par défaut, à chaque lancement - pas de
  // mémorisation, choix de l'utilisateur) ou Bibliothèque.
  // EN: ⚠️ ADDED - view shown under the Connection block; Build Analyzer by
  // default on every launch (not remembered, user's choice).
  // FR : ⚠️ CHANGÉ (06/10/2026, v0.3.5) - troisième vue « Load-outs » (entre Build Analyzer et Bibliothèque, demande du 05/10/2026). / EN: ⚠️ CHANGED - third view "Load-outs".
  const [vue, setVue] = useState<VueApp>("analyseur");
  // FR : ⚠️ AJOUT (12/10/2026, v0.4.0) - objet visé par « Aller à » (recherche dans le Manifest → Mon Inventaire). / EN: ⚠️ ADDED - target of the "Go to" button.
  const [cibleInventaire, setCibleInventaire] = useState<CibleInventaire | null>(null);
  // FR : ⚠️ AJOUT (14/10/2026, v0.4.9) - arme envoyée à la Forge par un bouton « Forge » des fenêtres Détails (Mon Inventaire, Coffre, Mon Build) ; la Forge part du roll RÉEL (`pieceReelle`), pas du roll simulé. Le Build Analyzer reste monté (caché) : le retour retrouve tout tel quel. / EN: a weapon sent to the Forge by a "Forge" button; the Forge starts from the REAL roll.
  const [cibleForge, setCibleForge] = useState<CibleForge | null>(null);
  // FR : ⚠️ AJOUT (29/10/2026, demande de l'utilisateur) - le bouton « Optimiseur » de Mon Build ouvre la Forge directement sur l'optimiseur ; la demande est remise à faux dès que la Forge l'a prise en compte (elle ne se rejoue pas à la prochaine visite). / EN: ⚠️ ADDED - My Build's "Optimizer" button opens the Forge on the optimizer.
  const [demandeOptimiseur, setDemandeOptimiseur] = useState(false);
  // FR : ⚠️ AJOUT (12/12/2026, ergonomie lot A, A6) - demande « Voir les simulations » envoyée à la Forge (bascule de vue + filtre « seulement simulées ») ; `demande` (nombre) sert de déclencheur. / EN: "see simulations" request sent to the Forge.
  const [demandeVoirSimulations, setDemandeVoirSimulations] = useState<{ objet: "armes" | "armures"; demande: number } | null>(null);
  // FR : ⚠️ AJOUT (12/12/2026, ergonomie lot A, A6) - « Revenir au réel » : mémorise les simulations d'avant effacement pour le bouton « Annuler » (10 s). / EN: remembers the pre-clear simulations for "Undo".
  const [retourReel, setRetourReel] = useState<{ avant: Simulations; vide: Simulations } | null>(null);
  function ouvrirOptimiseur() {
    setCibleForge(null);
    setDemandeOptimiseur(true);
    setVue("forge");
  }
  function ouvrirForge(piece: GearPiece) {
    setCibleForge({ piece: pieceReelle(piece), origine: "analyseur", demande: Date.now() });
    setVue("forge");
    window.scrollTo({ top: 0 });
  }
  function retourDepuisForge() {
    setVue(cibleForge?.origine ?? "analyseur");
    setCibleForge(null);
  }
  // FR : ⚠️ AJOUT (12/12/2026, ergonomie lot A, A6) - « Voir les simulations » : ouvre la Forge sur la partie qui contient des simulations (les armes d'abord). / EN: opens the Forge on the part that has simulations (weapons first).
  function voirSimulations() {
    setVue("forge");
    setDemandeVoirSimulations({ objet: nbSimulees > 0 ? "armes" : "armures", demande: Date.now() });
  }
  // FR : ⚠️ AJOUT (12/12/2026, ergonomie lot A, A6) - « Revenir au réel » : efface perks et mods simulés par le magasin existant (aucune nouvelle clé de stockage) ; « Annuler » les remet. / EN: clears simulated perks/mods via the existing store only; "Undo" restores them.
  function revenirAuReel() {
    const vide = SIMULATIONS_VIDES();
    const avant = simulations;
    mettreAJourSimulations(() => vide);
    setRetourReel({ avant, vide });
  }
  function annulerRetourReel() {
    if (retourReel) mettreAJourSimulations(() => retourReel.avant);
    setRetourReel(null);
  }
  // FR : ⚠️ AJOUT (12/12/2026, ergonomie lot A, A6) - le message « Simulations effacées. Annuler » disparaît après 10 s (nettoyé au démontage). / EN: the undo message disappears after 10 s.
  useEffect(() => {
    if (retourReel === null) return;
    const minuteur = setTimeout(() => setRetourReel(null), 10000);
    return () => clearTimeout(minuteur);
  }, [retourReel]);
  // FR : ⚠️ AJOUT (21/10/2026, Legendarium étape 5) - LIEN PROFOND fiche Détails → Legendarium (spécification §6, piste (a) retenue : bascule de vue interne avec état en mémoire, PAS de route React Router, aucune persistance). `cibleLegendarium` mémorise la page cible (forme `item:<hashObjet>`, résolue par `trouverPage` côté Bibliotheque) et la provenance (bouton de retour vers l'objet). Les vues d'origine restent MONTÉES (cachées) : le retour retrouve tout tel quel.
  const [cibleLegendarium, setCibleLegendarium] = useState<{ pageId: string; provenance: ProvenanceObjet } | null>(null);
  function ouvrirLoreDepuisObjet(itemHash: number, nomObjet: string) {
    setCibleLegendarium({ pageId: `item:${itemHash}`, provenance: { itemHash, nomObjet, origine: vue === "forge" ? "forge" : vue === "loadouts" ? "loadouts" : "analyseur" } });
    setVue("bibliotheque");
    window.scrollTo({ top: 0 });
  }
  function retourDepuisLegendarium() {
    setVue(cibleLegendarium?.provenance.origine ?? "analyseur");
    setCibleLegendarium(null);
  }
  // FR : ⚠️ AJOUT (07/10/2026, v0.3.7) - après « Charger » dans l'onglet « Load-outs », la page revient au Build Analyzer ET amène le bloc « Mon Build » à l'écran : sans cela, l'utilisateur se retrouvait en haut d'une longue
  // page, loin du build chargé, et croyait à un bug. Le compteur déclenche l'effet ci-dessous à chaque chargement (même si c'est le même build deux fois de suite).
  // EN: ⚠️ ADDED - after "Charger" in the Load-outs tab, the page returns to the Build Analyzer AND brings the "Mon Build" block into view.
  const refMonBuild = useRef<HTMLDivElement>(null);
  const [defilementMonBuild, setDefilementMonBuild] = useState(0);
  useEffect(() => {
    if (defilementMonBuild > 0 && vue === "analyseur") defilerVers(refMonBuild.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [defilementMonBuild]);
  const [erreurTest, setErreurTest] = useState<string | null>(null);
  const [enCours, setEnCours] = useState(false);
  // ⚠️ AJOUT (12/12/2026, ergonomie lot A, A3.3) : état du Manifest remonté par RechercheManifest + demande de chargement à distance (bouton « Charger les données du jeu »).
  const [etatManifest, setEtatManifest] = useState<EtatManifest>(ETAT_PREREQUIS_PAR_DEFAUT.manifest);
  const [demandeManifest, setDemandeManifest] = useState(0);
  const connexionAutoLancee = useRef(false);
  // FR : ⚠️ AJOUT (15/12/2026, ergonomie lot B, B2.1) - LANCEMENT AUTOMATIQUE des données du jeu :
  // une seule fois par session (garde useRef), dès que `connecte` est vrai ET etatManifest.etat === "absent".
  // Sans connexion : rien ne part. Après une annulation (B2.4, retour à « absent ») : pas de nouvel essai
  // automatique dans la session (la garde est déjà consommée). / EN: automatic game-data load: once per
  // session (ref guard), when connected AND manifest state "absent"; nothing without a connection, no retry after a cancel.
  const gardeLancementAutoManifest = useRef(creerGardeLancementAuto());
  useEffect(() => {
    if (gardeLancementAutoManifest.current(connecte, etatManifest.etat)) setDemandeManifest((n) => n + 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- déclenché par connecte / etatManifest.etat uniquement
  }, [connecte, etatManifest.etat]);
  // FR : ⚠️ AJOUT (24/09/2026) - session expirée (client public : pas de
  // rafraîchissement possible, la reconnexion est la seule issue).
  // EN: ⚠️ ADDED - expired session (public client: reconnecting is the
  // only way back).
  const [sessionExpiree, setSessionExpiree] = useState(false);

  useEffect(() => {
    // FR : ⚠️ CORRIGÉ (03/08/2026) - le bouton "Charger mon inventaire"
    // restait parfois caché car `memberships` ne se remplissait qu'après
    // un clic manuel sur "Tester la connexion", même quand on était déjà
    // connecté (tokens valides). On charge maintenant automatiquement au
    // démarrage si des tokens existent déjà, sans attendre ce clic.
    // EN: ⚠️ FIXED (2026-08-03) - the "Charger mon inventaire" button
    // sometimes stayed hidden because `memberships` only filled in after a
    // manual click on "Tester la connexion", even when already connected
    // (valid tokens). Now auto-loads on startup if tokens already exist,
    // without waiting for that click.
    // React.StrictMode monte/démonte/remonte les composants en développement.
    // Sans ce garde-fou, le test automatique partait deux fois en parallèle.
    // FR : ⚠️ CHANGÉ (24/09/2026) - on consulte l'ÉTAT de la session, plus
    // la seule présence de jetons : des jetons périmés affichaient
    // « ✅ connecté » puis faisaient échouer chaque action, sans proposer
    // de reconnexion. Une session expirée est effacée tout de suite, pour
    // que l'appli n'affiche jamais un état qu'elle ne peut pas honorer.
    // EN: ⚠️ CHANGED - check the session STATE, not just token presence:
    // expired tokens showed "connected" then failed on every action. An
    // expired session is cleared at once so the app never displays a state
    // it cannot honour.
    if (connexionAutoLancee.current) return;
    const etat = etatSession();
    if (etat === "expiree") {
      connexionAutoLancee.current = true;
      deconnecter();
      setConnecte(false);
      setSessionExpiree(true);
    } else if (etat === "valide") {
      connexionAutoLancee.current = true;
      setConnecte(true);
      testerConnexion();
    }
  }, []);

  /**
   * FR : ⚠️ AJOUT (30/09/2026, v0.3.0) - détection de l'expiration PENDANT
   * l'usage. Jusqu'ici, l'expiration n'était constatée qu'au démarrage et au
   * clic sur « Tester la connexion » : appli ouverte plus d'une heure, le bloc
   * de connexion restait sur « ✅ connecté » jusqu'à la première action en
   * échec (signalé par l'utilisateur : « le bloc de connexion n'affiche plus
   * l'expiration de la session »). Trois déclencheurs : une vérification toutes
   * les 15 s, le retour sur la fenêtre (après une pause, le minuteur du
   * navigateur peut avoir dormi), et le signal émis par toute action qui bute
   * sur l'expiration (équiper, etc.). Même bascule que le bouton de test.
   * EN: ⚠️ ADDED - detect expiry DURING use: 15 s check, window refocus, and
   * the signal emitted by any action that hits the expiry.
   */
  const basculerSessionExpiree = useRef<() => void>(() => {});
  basculerSessionExpiree.current = () => {
    deconnecter();
    setConnecte(false);
    setMemberships([]);
    setPersonnages([]);
    setResume(null);
    setNomBungie(null);
    setProfilTriomphes(null);
    setErreurTest(null);
    setSessionExpiree(true);
  };

  useEffect(() => {
    if (!connecte) return;
    const verifier = () => {
      if (etatSession() === "expiree") basculerSessionExpiree.current();
    };
    const surSignal = () => basculerSessionExpiree.current();
    const minuteur = window.setInterval(verifier, 15_000);
    window.addEventListener("focus", verifier);
    document.addEventListener("visibilitychange", verifier);
    window.addEventListener(EVENEMENT_SESSION_EXPIREE, surSignal);
    return () => {
      window.clearInterval(minuteur);
      window.removeEventListener("focus", verifier);
      document.removeEventListener("visibilitychange", verifier);
      window.removeEventListener(EVENEMENT_SESSION_EXPIREE, surSignal);
    };
  }, [connecte]);

  // FR : ⚠️ CHANGÉ (12/12/2026, A3.3) - le gestionnaire du clic du bouton « Connexion Bungie.net » est extrait SANS CHANGER son contenu dans `lancerConnexion`, réutilisé aussi comme `seConnecter` du contexte de prérequis.
  // FR : ⚠️ CHANGÉ (24/09/2026) - deux modes. Dans un
  // navigateur, la page est redirigée vers Bungie comme
  // avant. Dans le logiciel installé, la connexion se fait
  // dans une fenêtre dédiée et rend la main ici : il faut
  // donc enchaîner nous-mêmes sur le chargement du profil.
  // EN: ⚠️ CHANGED - two modes: browser redirect as before,
  // or dedicated window in the installed app, which returns
  // control here and needs the profile load chained on.
  async function lancerConnexion() {
    setErreurTest(null);
    setSessionExpiree(false);
    try {
      if (estBureau()) {
        await connecterViaBureau();
        setConnecte(true);
        await testerConnexion();
      } else {
        redirigerVersAutorisation();
      }
    } catch (e) {
      setErreurTest(`Impossible de lancer la connexion Bungie : ${(e as Error).message}`);
    }
  }

  async function testerConnexion() {
    setEnCours(true);
    setErreurTest(null);
    setResume(null);
    setProfilComplet(null);
    try {
      const { memberships: comptes, nomBungie: nom } = await recupererComptesBungie();
      setMemberships(comptes);
      setNomBungie(nom);
      if (comptes.length === 0) {
        setErreurTest("Connecté, mais aucun compte Destiny lié trouvé sur ce compte Bungie.net.");
        return;
      }
      // FR : on prend le premier compte lié par simplicité ; à affiner si
      // vous jouez sur plusieurs plateformes non reliées par Cross Save.
      // EN: we take the first linked account for simplicity; refine if you
      // play on several platforms not linked via Cross Save.
      const { resume: resumeProfil, personnages: listePersonnages, profil } = await recupererResumeEtPersonnages(comptes[0]);
      setResume(resumeProfil);
      setPersonnages(listePersonnages);
      setProfilComplet(profil);

      // FR : ⚠️ AJOUT (24/08/2026) - triomphes pour la vitrine « Solo sans
      // mourir ». Erreur volontairement ISOLÉE dans son propre try : c'est
      // une vitrine facultative, un échec ici ne doit pas empêcher le
      // chargement du profil et de l'inventaire, qui sont l'essentiel.
      // EN: ⚠️ ADDED - triumphs for the "Solo Flawless" showcase. Error
      // deliberately ISOLATED in its own try: this is an optional showcase,
      // a failure here must not block the profile/inventory loading.
      try {
        setProfilTriomphes(await recupererProfilTriomphes(comptes[0]));
      } catch {
        setProfilTriomphes(null);
      }
    } catch (e) {
      // FR : ⚠️ AJOUT (24/09/2026) - expiration survenue PENDANT l'usage :
      // on bascule l'appli en « non connecté » et on affiche la bannière,
      // au lieu de laisser un message d'erreur sous un en-tête « connecté ».
      // EN: ⚠️ ADDED - expiry DURING use: switch to "not connected" and
      // show the banner instead of an error under a "connected" header.
      if (e instanceof SessionExpiree) {
        deconnecter();
        setConnecte(false);
        setSessionExpiree(true);
      } else {
        setErreurTest((e as Error).message);
      }
    } finally {
      setEnCours(false);
    }
  }

  function gererDeconnexion() {
    deconnecter();
    setConnecte(false);
    setMemberships([]);
    setPersonnages([]);
    setResume(null);
    setNomBungie(null);
    setProfilTriomphes(null);
    setProfilComplet(null);
  }

  // FR : ⚠️ le `BlocsRepliablesProvider` est monté dans App.tsx (au-dessus de cette page) : appelé ici, `useBlocRepliable("connexion")` ci-dessous lirait le contexte AU-DESSUS de ce composant et planterait au rendu.
  // FR : ⚠️ AJOUT (12/12/2026, A3.3) - valeur du contexte des prérequis : compte (déconnecté / prêt / lecture / non lu), manifest remonté, et les TROIS actions-boutons.
  const etatPrerequis: EtatPrerequis = useMemo(() => ({
    compte: !connecte ? "deconnecte" : memberships.length > 0 ? "pret" : enCours ? "lecture" : "non-lu",
    manifest: etatManifest,
    seConnecter: lancerConnexion,
    lireCompte: testerConnexion,
    chargerManifest: () => setDemandeManifest((n) => n + 1),
  }), [connecte, memberships, enCours, etatManifest]);

  return (
    <PrerequisContext.Provider value={etatPrerequis}>
    {/* ⚠️ AJOUT (15/12/2026, lot B, B3.2) : fournisseur d'inventaire partagé, À L'INTÉRIEUR du PrerequisContext.Provider. / EN: shared inventory provider, INSIDE the PrerequisContext.Provider. */}
    <InventairePartageProvider membership={memberships[0] ?? null} db={db}>
    <div>
      {/* FR : ⚠️ CHANGÉ (01/10/2026, v0.3.0) - en-tête Forge Armory à l'essai
      (titre + sous-titre, logo aligné par mesure) : voir EnTeteApp.tsx. Ancien
      en-tête archivé dans ressources-installateur/forge-armory/archives-precedentes/ancien-logo/ancien-en-tete.txt.
      EN: ⚠️ CHANGED - Forge Armory trial header, see EnTeteApp.tsx. */}
      {/* FR : ⚠️ CHANGÉ (05/10/2026) - le titre et, tout à droite, la version de Destiny 2 prise en compte avec la date du
      patch (data/versionJeu.ts). Sur une fenêtre étroite, l'affichage passe sous le titre en restant calé à droite.
      EN: ⚠️ CHANGED - the title and, far right, the Destiny 2 version taken into account with the patch date. */}
      <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", columnGap: "1rem" }}>
        <EnTeteApp />
        <BadgeVersionJeu />
      </div>

      {/* FR : Bloc de connexion + test - c'est ici qu'on verifie que tout
          fonctionne apres avoir autorise l'appli sur Bungie.net.
          EN: Connection + test block - this is where you verify everything
          works after authorizing the app on Bungie.net. */}
      {/* FR : ⚠️ CHANGÉ (28/09/2026, v0.2.8) - bloc resserré, demande de
      l'utilisateur : « Compte : » passe à GAUCHE des boutons, sur la même
      ligne, suivi du nom Bungie (`pseudo#1234`) au lieu du nom de
      plateforme ; la ligne de résumé (personnages, niveaux de lumière,
      nombre d'objets du coffre) est supprimée. Les personnages restent
      CHARGÉS (Mon Build et les Loadouts s'en servent), ils ne sont
      simplement plus affichés ici. Le bouton de test perd sa mention
      « (profil + coffre) », qui décrivait le résumé disparu. La bannière
      d'expiration sort de la ligne des boutons (elle s'y glissait en
      flex au milieu des boutons).
      EN: ⚠️ CHANGED - tighter block: "Compte :" moves LEFT of the buttons on
      the same row, followed by the Bungie name; the summary line
      (characters, light levels, vault count) is removed. Characters are
      still LOADED (used by Mon Build and Loadouts), just not shown here. */}
      {/* FR : ⚠️ CHANGÉ (07/10/2026, v0.3.17) - le bloc « Connexion à Bungie » n'est PAS repliable (retour de l'utilisateur sur la 0.3.16) : retour à un bloc fixe (<div> + <h3>) avec la version SANS losange + / − du titre. L'essai de la 0.3.16 (bloc repliable) est abandonné. / EN: ⚠️ CHANGED - this block is NOT collapsible (user feedback): back to a fixed block with the no-diamond title. */}
      {/* FR : ⚠️ CHANGÉ (21/10/2026, demande de l'utilisateur, capture annotée) - une fois CONNECTÉ, la carte passe en grille (classe `pilier-carte--connexion`, voir index.css) pour que les boutons « Carrière » et « Accomplissements » se placent entre le titre et le statut ; hors connexion, mise en page inchangée. / EN: ⚠️ CHANGED - once connected the card becomes a grid so the two buttons sit between the title and the status. */}
      <BlocRepliable id="connexion" {...useBlocRepliable("connexion")}>
        {/* FR : CHANGÉ (22/11/2026, chantier draft-encarts-equerres, TODO §30) - la carte FIXE « Connexion à Bungie » devient un BlocRepliable du pack v14 (encart à équerres, 4 états, un seul bloc actif ; design : ENCARTS-BLOCS.md fait foi — les SVG repliables du bloc Connexion existent dans le pack, et l’historique « pas repliable » de la v0.3.17 est supersédé par la décision utilisateur du 22/11 : TOUS les blocs). Ouvert par défaut, comme avant. Le TITRE est rendu PAR le composant ; le STATUT de connexion passe DU titre au corps, EN PREMIÈRE LIGNE. La grille « pilier-carte--connexion » n’existe plus pour ce bloc : le contenu s’organise dans l’encart (les éléments « Carrière/Accomplissements » suivent, inchangés).
        EN: the fixed Connection card becomes a v14 pack BlocRepliable (open by default); the connection status moves to the top of the body. */}
        {/* FR : ⚠️f AJOUT (02/12/2026, retour d’aperçu de l’utilisateur, capture annotée) - RESTAURATION de la disposition DEUX COLONNES du 21/10 (« les boutons Carrière / Accomplissements ENTRE le titre et le statut », à CÔTÉ du statut et du compte) perdue au passage en encart (merge PR #53) : colonne gauche = statut + compte + boutons de connexion ; colonne droite = les boutons de vues du compte. / EN: restores the 21/10 two-column layout lost in the encart migration. */}
        <div data-connexion-deux-colonnes="" style={{ display: "flex", gap: "1rem", flexWrap: "wrap", alignItems: "flex-start" }}>
        <div style={{ flex: "1 1 240px", minWidth: 0 }}>
        <p data-statut-bloc="" style={{ margin: "0 0 0.6rem", fontSize: "0.8rem", color: "#b7b3a8", display: "flex", alignItems: "center", gap: "0.45rem" }}>
          {/* FR : ⚠️ FUSION main (pack v21) : la pastille d’état du bloc Connexion est reprise DANS le corps du BlocRepliable (première ligne), devant le texte. */}
          <PastilleConnexion etat={sessionExpiree ? "exp" : connecte ? "on" : "repos"} />
          {/* FR : ⚠️ CHANGÉ (02/12/2026, retour d'aperçu de l'utilisateur : « il y a doublon pour l'indicateur de connexion — enlève celui qui est en texte, garde celui qui est en image avec le cristal ») - le TEXTE disparaît de l'affichage (la pastille cristal suffit) mais reste pour les LECTEURS D'ÉCRAN (texte masqué visuellement, même technique que ColonnesPerks). / EN: the duplicate TEXT indicator is visually gone; kept for screen readers only. */}
          <span style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap" }}>{connecte ? "connecté" : "non connecté"}</span>
        </p>
        {!connecte && (
          <p style={{ margin: "0 0 0.5rem" }}>Cliquez pour vous connecter — vous serez redirigé vers bungie.net.</p>
        )}
        {sessionExpiree && (
          <p
            style={{
              background: "#2a2418",
              border: "1px solid #6b5a2a",
              borderRadius: 6,
              padding: "0.5rem 0.7rem",
              fontSize: "0.85rem",
              margin: "0 0 0.5rem",
            }}
          >
            ⏳ <strong>Votre session Bungie a expiré.</strong> C'est normal : elle dure environ une heure, et
            cette application ne peut pas la prolonger toute seule. Cliquez sur « Connexion Bungie.net » pour
            reprendre — vos builds enregistrés ne sont pas affectés.
          </p>
        )}
        <div className="connexion-compte" style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", alignItems: "center" }}>
          {/* FR : nom Bungie si Bungie l'a fourni, sinon nom de plateforme
          du premier compte Destiny (même valeur qu'avant ce changement).
          EN: Bungie name when provided, else the platform name (as before). */}
          {connecte && (nomBungie || resume) && (
            <span style={{ fontSize: "0.9rem", color: "#b7b3a8" }}>
              Compte : <strong style={{ color: "#e8e6df" }}>{nomBungie ?? resume?.compte}</strong>
            </span>
          )}
          {/* FR : ⚠️ CHANGÉ (06/09/2026) - le clic appelait directement la
          fonction : si elle levait une exception (cas de la régression
          d'audit du 06/09), le bouton ne faisait RIEN de visible, sans
          message ni redirection - impossible à diagnostiquer sans ouvrir la
          console. On affiche désormais l'erreur.
          EN: ⚠️ CHANGED - the click called the function directly: if it
          threw, the button did nothing visible, with no message - hence the
          errors surfaced now. */}
          {!connecte && (
            // FR : ⚠️ CHANGÉ (pack v19) - bouton charte « Connexion Bungie.net » (`actions.connexion-bungie`).
            // EN: charter "Connect to Bungie.net" button (v19 pack).
            <BoutonAction
              id="actions.connexion-bungie"
              libelle="Connexion Bungie.net"
              hauteur="2.5rem"
              onClick={lancerConnexion}   // ⚠️ CHANGÉ (12/12/2026, A3.3) : gestionnaire extrait, contenu inchangé
            />
          )}
          {connecte && (
            <>
              {/* ⚠️ CHANGÉ (01/12/2026, pack v21) : « Se déconnecter » en bouton charte `actions.deconnexion` (2.5rem comme les autres actions). */}
              <BoutonAction id="actions.deconnexion" libelle="Se déconnecter" hauteur="2.5rem" onClick={gererDeconnexion} donnees={{ "deconnexion": true }} />
              {/* FR : ⚠️ AJOUT (24/09/2026) - outil de test : vérifier la
              bannière d'expiration sans attendre ~1 h. Mode dev seulement.
              EN: ⚠️ ADDED - test tool: check the expiry banner without
              waiting ~1 h. Dev mode only. */}
              {import.meta.env.DEV && DIAGNOSTICS_ACTIFS.simulerExpirationSession && (
                <button
                  // FR : ⚠️ CHANGÉ (30/09/2026, v0.3.0) - le bouton ne fait plus
                  // basculer l'interface lui-même : il EXPIRE seulement le
                  // jeton, et la bannière doit apparaître TOUTE SEULE (sous 15 s
                  // au plus) par la détection en cours d'usage. Sinon il
                  // masquait justement l'absence de cette détection.
                  // EN: ⚠️ CHANGED - the button only EXPIRES the token; the
                  // banner must appear BY ITSELF via the in-use detection.
                  onClick={() => {
                    expirerSessionPourTest();
                  }}
                  title="Expire le jeton ; la bannière doit apparaître toute seule sous 15 secondes"
                  style={{ fontSize: "0.75rem" }}
                >
                  ⏳ Simuler l'expiration (dev)
                </button>
              )}
              <button onClick={testerConnexion} disabled={enCours} style={{ minHeight: "1.5rem" }}>  {/* ⚠️ CHANGÉ (12/12/2026, lot A, A11.3 revue) : cible 24 px. */}
                {enCours && <span className="indicateur-chargement" />}
                {enCours ? "Test en cours..." : "Tester la connexion"}
              </button>
            </>
          )}
        </div>

        {erreurTest && <p style={{ color: "#e08080", margin: "0.5rem 0 0" }}>⚠️ {erreurTest}</p>}
        {/* FR : ⚠️ CHANGÉ (22/10/2026, TODO §25) - « Carrière » (au-dessus) et « Accomplissements » ouvrent chacun une PAGE DÉDIÉE du compte (plus de pop-up ni de tiroir). Le bloc Connexion et le sélecteur de vues (4 onglets) restent affichés : le bug §25 (la pop-up ne s'ouvrait pas hors Build Analyzer) est résolu par construction. ⚠️ Les pages ne sont PAS des onglets du sélecteur (retour utilisateur : « les boutons apparaissent en double ») : elles n'y figurent pas, seul le bloc Connexion porte ces deux boutons. ⚠️ 21/10 (suite 8) : le déplacement hors du bloc Connexion (testé en suite 7) reste ANNULÉ — régression signalée par l'utilisateur. / EN: the two buttons now open dedicated pages; the Connection block and the selector stay visible; the pages are NOT selector tabs (no duplicates). */}
        </div>
        {connecte && <BoutonsVuesCompte onCarriere={() => setVue("carriere")} onAccomplissements={() => setVue("accomplissements")} />}
        </div>

        {memberships.length > 1 && (
          <p style={{ fontSize: "0.8rem", color: "#b7b3a8", margin: "0.5rem 0 0" }}>
            Note : {memberships.length} comptes Destiny liés détectés, l'appli utilise le premier (
            {memberships[0].displayName}).
          </p>
        )}

        {/* FR : ⚠️f AJOUT (14/11/2026) - rappel « Télécharger l'application » EN BAS de la carte Connexion, au même endroit connecté ou non (le composant décide seul de l'afficher : site web seulement, hors appli installée, hors petit écran, lien https réglé). / EN: "Download the app" reminder at the bottom of the connection card; the component decides visibility. */}
        <RappelAppliPC />
      </BlocRepliable>

      {/* FR : ⚠️ AJOUT (28/09/2026, v0.2.8) - sélecteur de vue, demande de
      l'utilisateur : bascule entre Build Analyzer (par défaut) et la
      Bibliothèque. Même style de pastilles que « Contexte du build ».
      EN: ⚠️ ADDED - view selector: Build Analyzer (default) or Library.
      Same pill style as "Contexte du build". */}
      {/* FR : ⚠️ CHANGÉ (06/10/2026, v0.3.5) - NOUVEAUX BOUTONS (fournis par l'utilisateur) et troisième vue « Load-outs » : voir components/SelecteurVues.tsx. / EN: ⚠️ CHANGED - NEW BUTTONS and a third view. */}
      <SelecteurVues vue={vue} onChanger={setVue} />

      {vue === "forge" && <PageForge db={db} membership={memberships[0] ?? null} cible={cibleForge} onRetour={retourDepuisForge} onAjouterAuBuild={ajouterObjetAuBuild} idsDansBuild={idsDansBuild} onLireLore={ouvrirLoreDepuisObjet} prismatiqueDuBuild={monBuild.subclass.element === "prismatique"} classeDuBuild={monBuild.subclass.classe} demandeOptimiseur={demandeOptimiseur} onDemandeOptimiseurTraitee={() => setDemandeOptimiseur(false)} demandeVoirSimulations={demandeVoirSimulations ?? undefined} />}   {/* ⚠️ v0.4.3 : la Collection lit les collections du compte */}
      {vue === "bibliotheque" && <Bibliotheque db={db} pageCible={cibleLegendarium?.pageId} provenance={cibleLegendarium?.provenance} onRetourObjet={cibleLegendarium ? retourDepuisLegendarium : undefined} />}   {/* ⚠️ AJOUT (21/10/2026, Legendarium étape 5) : lien profond fiche Détails → page de Lore + retour vers l'objet */}

      {/* FR : ⚠️ AJOUT (06/10/2026, v0.3.5) - vue « Load-outs » : le MÊME panneau que le tiroir, en pleine page (mode « page »). Le tiroir, lui, est masqué avec la vue Build Analyzer (qui reste montée) : les deux se tiennent
      à jour par l'événement du stockage. « Charger » ramène au Build Analyzer pour montrer le build chargé.
      EN: ⚠️ ADDED - "Load-outs" view: the SAME panel as the drawer, full page; "Charger" returns to the Build Analyzer. */}
      {vue === "loadouts" && (
        <PanneauLoadouts
          mode="page"
          objetsPossedes={objetsPossedes}
          onChargerLoadout={(build) => setMonBuild(build)}
          onApresCharger={() => {
            setVue("analyseur");
            setDefilementMonBuild((n) => n + 1);
          }}
          membership={memberships[0] ?? null}
          personnages={personnages}
          db={db}
        />
      )}

      {/* FR : ⚠️ AJOUT (22/10/2026, TODO §25) - vue « Carrière » : PAGE dédiée aux statistiques du compte (remplace la modale de la v0.4.14), ouverte par le bouton « Carrière » du bloc Connexion. Le bloc Connexion et le sélecteur de vues (4 onglets, sans ces pages) restent affichés : le bug §25 (pop-up qui ne s'ouvrait pas hors Build Analyzer) est résolu par construction. Lecture seule, chargée à l'ouverture de la page (aucun appel réseau au chargement de l'appli). / EN: the Career page. */}
      {/* FR : ⚠️ CHANGÉ (22/10/2026, retour utilisateur en test) : la page Carrière reçoit le PROFIL COMPLET
      (`profilComplet`, composant 200 → temps de jeu par classe) et NON plus `profilTriomphes` (composant 900
      seul : sans temps de jeu → « non disponible »). / EN: the Career page gets the full profile (playtime). */}
      {/* FR : ⚠️ CHANGÉ (22/10/2026, demande de l'utilisateur : « Enlève la partie affichant les niveaux de persos
      ainsi que les 10 dernières activités ») : la prop `personnages` est retirée (la section « Personnages » est
      supprimée avec la section « 10 dernières activités » — la page ne lit plus que le profil et les stats). */}
      {vue === "carriere" && <VueCarriere membership={memberships[0] ?? null} profil={profilComplet} />}

      {/* FR : ⚠️ AJOUT (22/10/2026, TODO §25) - vue « Accomplissements » : PAGE dédiée aux Triomphes du compte, ouverte par le bouton « Accomplissements » du bloc Connexion. ⚠️ CHANGÉ (22/10/2026, retour utilisateur) : la page n'affiche PAS la vitrine « Solo sans mourir » (elle reste dans le tiroir latéral du Build Analyzer). ⚠️ CHANGÉ (23/10/2026, TODO n°23) : la page reçoit le PROFIL DES TRIOMPHES (`profilTriomphes`, composant 900 → records du compte) et le MANIFEST (`db`) pour les noms/descriptions FR des triomphes et des sceaux. / EN: the Accomplishments page (no Solo Flawless showcase here). CHANGED - the page gets the TRIUMPHS PROFILE (`profilTriomphes`, component 900) and the Manifest (`db`) for the FR names/descriptions. */}
      {vue === "accomplissements" && <VueAccomplissements profil={profilTriomphes} db={db} />}

      {/* FR : ⚠️ AJOUT (23/10/2026, branche draft-optimiseur) - vue « optimiseur » : PAGE DÉDIÉE de
      l'optimiseur de build v2, ouverte par le bouton « ⚙️ Optimiser » de « Mon Build » (pas un onglet
      du sélecteur : pas de doublon). HORS SCORING : la page ne lit pas le score et ne modifie pas le
      build courant ; sa seule écriture est « Enregistrer comme build simulé » (flux Load-outs).
      EN: the "optimizer" view: DEDICATED page of the build optimizer v2, opened by "Mon Build"'s
      "⚙️ Optimize" button (not a selector tab: no duplicate). OUTSIDE scoring: the page neither
      reads the score nor modifies the current build; its only write is "Save as simulated build". */}
      {vue === "optimiseur" && (
        <PageOptimiseur
          build={monBuild}
          membership={memberships[0] ?? null}
          db={db}
          auteur={connecte ? (nomBungie ?? resume?.compte ?? null) : null}
          onRetour={() => setVue("analyseur")}
        />
      )}

      {/* FR : ⚠️ AJOUT (28/09/2026, v0.2.8) - la vue Build Analyzer est
      MASQUÉE (display: none) et non retirée quand la Bibliothèque est
      affichée. Sinon, chaque aller-retour effacerait l'inventaire chargé,
      la grille Doctrine, la recherche en cours... et le Manifest lui-même,
      chargé par le bloc de recherche ci-dessous, dont la Bibliothèque a
      besoin. Les deux panneaux latéraux (Solo sans mourir, Loadouts) sont
      masqués avec elle.
      EN: ⚠️ ADDED - the Build Analyzer view is HIDDEN, not unmounted, while
      the Library shows: otherwise every switch would wipe the loaded
      inventory, the Doctrine grid, the current search... and the Manifest,
      loaded by the search block below and needed by the Library. */}
      <div style={{ display: vue === "analyseur" ? "block" : "none" }}>
      <RechercheManifest onManifestCharge={setDb} onAjouterObjet={ajouterObjetAuBuild} onAllerA={(hash, nom) => setCibleInventaire({ hash, nom, demande: Date.now() })} onEtatChargement={setEtatManifest} demandeChargement={demandeManifest} />   {/* ⚠️ AJOUT (12/12/2026, A3.3) : état + demande de chargement du Manifest */}

      {/* ⚠️ CHANGÉ (15/12/2026, lot B, B3.3) : `onObjetsCharges` retiré — setObjetsPossedes est alimenté par partage.objets via RelaisInventaire. / EN: `onObjetsCharges` removed — setObjetsPossedes is fed from partage.objets via RelaisInventaire. */}
      <RelaisInventaire onObjets={setObjetsPossedes} />
      <SelecteurInventaire
        membership={memberships[0] ?? null}
        db={db}
        onAjouterObjet={ajouterObjetAuBuild}
        cible={cibleInventaire}
        onEffacerCible={() => setCibleInventaire(null)}
        onOuvrirForge={ouvrirForge}   // ⚠️ AJOUT (14/10/2026, v0.4.9) : bouton « Forge » de la fenêtre Détails (Mon Inventaire et Coffre)
        onLireLore={ouvrirLoreDepuisObjet}   // ⚠️ AJOUT (21/10/2026, Legendarium étape 5) : bouton « Lire le Lore » de la popup Détails du Build Analyzer
      />

      {/* FR : ⚠️ AJOUT (01/10/2026) - contrôle de l'anti-champion des armes exotiques (dev). / EN: exotic anti-champion check (dev). */}
      {modeDiagnostic && DIAGNOSTICS_ACTIFS.controleAntiChampionExotiques && db && <ControleAntiChampionExotiques db={db} />}
      {/* FR : ⚠️ AJOUT (05/10/2026) - contrôle des icônes des perks d'artefact (dev). / EN: artifact perk icons check (dev). */}
      {modeDiagnostic && DIAGNOSTICS_ACTIFS.controleIconesPerksArtefact && db && <ControleIconesPerksArtefact db={db} />}
      {import.meta.env.DEV && DIAGNOSTICS_ACTIFS.diagnosticPilier2 && db && (
        <div style={{ marginBottom: "0.75rem" }}>
          <button onClick={() => setDiagPilier2(obtenirDiagnosticPilier2(buildEffectif, db))} style={{ fontSize: "0.75rem" }}>
            🔍 Diagnostic Pilier 2 (ce que le score lit vraiment)
          </button>
        </div>
      )}

      {diagPilier2 && (
        <details open style={{ fontSize: "0.75rem", color: "#b7b3a8", marginBottom: "0.75rem" }}>
          <summary style={{ cursor: "pointer" , minHeight: "1.5rem", display: "flex", alignItems: "center"}}>
            <span>🔍 Diagnostic Pilier 2 (à copier à Claude)</span>
            <button onClick={() => setDiagPilier2(null)} style={{ marginLeft: "0.5rem", fontSize: "0.75rem" }}>
              fermer
            </button>
          </summary>
          <pre
            style={{
              whiteSpace: "pre-wrap",
              fontSize: "0.75rem",
              background: "#0d0f14",
              border: "1px solid #2a2e38",
              borderRadius: 6,
              padding: "0.5rem",
              maxHeight: "420px",
              overflowY: "auto",
            }}
          >
            {diagPilier2}
          </pre>
        </details>
      )}

      <GrilleDoctrine
        membership={memberships[0] ?? null}
        db={db}
        classeActuelle={monBuild.subclass.classe}
        subclass={monBuild.subclass}
        onChangerSubclass={changerSubclass}
        onChangerClasse={changerClasse}
      />

      {/* FR : ⚠️ RETIRÉ (07/10/2026, v0.3.17), demande de l'utilisateur : la ligne « Contexte du Build » (titre + quatre boutons) qui était ici, juste au-dessus de « Mon Build », n'existe plus : ses quatre boutons sont maintenant DANS « Mon Build », en partie haute,
      sous son titre (components/ResumeBuild.tsx, propriétés `contexte` et `onChangerContexte`). Le bloc « 0. Contexte du Build » plus bas est inchangé. / EN: ⚠️ REMOVED - the "Context" row above "Mon Build" is gone: its buttons now live inside "Mon Build", under its title. */}

      {/* FR : ⚠️ AJOUT (07/10/2026, v0.3.7) - ancre du défilement après « Charger » (enveloppe sans style : aucun changement d'affichage). / EN: ⚠️ ADDED - scroll anchor (unstyled wrapper). */}
      <div ref={refMonBuild} id="bloc-mon-build" style={{ scrollMarginTop: "0.5rem" }}>
        <ResumeBuild
          build={buildEffectif}
          onOuvrirForge={ouvrirForge}
          onOuvrirOptimiseur={ouvrirOptimiseur}   // ⚠️ bouton « Optimiseur » sous les stats (main) : ouvre la Forge sur l'optimiseur d'armures
          onOuvrirOptimiseurBuild={() => setVue("optimiseur")}   // ⚠️ 23/10/2026 (draft-optimiseur) : bouton « ⚙️ Optimiser le build » → page dédiée optimiseur de build v2 (vue « optimiseur »)
          onLireLore={ouvrirLoreDepuisObjet}   // ⚠️ AJOUT (30/10/2026) : « Lire le Lore » aussi dans la fenêtre Détails de Mon Build
          membership={memberships[0] ?? null}
          personnages={personnages}
          db={db}
          onReinitialiser={reinitialiserBuild}
          contexte={monBuild.contexte ?? "neutre"}
          onChangerContexte={(valeur) => setMonBuild((b) => ({ ...b, contexte: valeur }))}
          onChangerAjustement={changerAjustementStat}
        />
      </div>

      {/* FR : ⚠️ AJOUT (04/08/2026) - sélecteur d'artefact, placé SOUS
      "Mon Build" (demande de l'utilisateur). Sans lui, le Pilier 3 notait
      un tableau qui restait toujours vide. */}
      <SelecteurArtefact
        artifact={monBuild.artifact}
        elementBuild={monBuild.subclass.element}
        onChanger={(artifact) => setMonBuild((b) => ({ ...b, artifact }))}
        db={db}
      />
      {/* FR : ⚠️ AJOUT (28/09/2026, v0.2.8) - partage du build en cours sans
      l'enregistrer (JSON, texte, JPEG, PNG, PDF), demande de l'utilisateur.
      EN: ⚠️ ADDED - share the current build without saving it. */}
      {/* FR : ⚠️ CHANGÉ (06/10/2026, v0.3.3) - `auteur` : le pseudo affiché dans le bloc Connexion (même expression), seulement si l'on est connecté. / EN: ⚠️ CHANGED - `auteur`: the handle shown in the Connection block, only when connected. */}
      <BlocPartage
        build={monBuild}
        db={db}
        auteur={connecte ? (nomBungie ?? resume?.compte ?? null) : null}
        onVoirLoadouts={() => setVue("loadouts")}
        // FR : ⚠️ AJOUT (20/10/2026, branche draft-optimiseur) - le build reçu ici est le build RÉEL
        // (sans simulation appliquée) : on passe explicitement s'il porte des perks simulés, pour que
        // l'enregistrement depuis ce bloc soit marqué « simulation ». / EN: the build received here is
        // the REAL one: we pass explicitly whether it carries simulated perks, so saving from this block is marked.
        avecPerksSimules={buildEffectif.armes.some((a) => a.perksSimules === true)}
      />

      {/* FR : ⚠️ AJOUT (04/08/2026) - panneau latéral des loadouts. En
      position `fixed`, il suit le défilement de la page (demande de
      l'utilisateur) : son emplacement dans le JSX n'influe donc pas sur
      sa position à l'écran.
      EN: ⚠️ ADDED (2026-08-04) - loadouts side panel. Being `fixed`, it
      follows page scroll (user request): its position in the JSX has no
      bearing on where it appears. */}
      {/* FR : ⚠️ AJOUT (24/08/2026) - vitrine « Solo sans mourir », panneau
      glissant à GAUCHE, miroir des loadouts à droite. Comme eux, en
      position `fixed` : son emplacement dans le JSX n'influe pas sur sa
      position à l'écran.
      EN: ⚠️ ADDED - "Solo Flawless" showcase, LEFT sliding panel mirroring
      the loadouts on the right. Also `fixed`, so its JSX position doesn't
      affect where it appears. */}
      {/* FR : ⚠️ CHANGÉ (22/10/2026, TODO §25) - le tiroir « Solo sans mourir » RETROUVE son état interne (plus de navigation croisée Carrière ↔ Accomplissements : les deux vues du compte sont des ONGLETS). / EN: the drawer is self-contained again. */}
      {/* FR : ⚠️ RETIRÉ (12/12/2026, ergonomie lot A, A9) - le rendu du tiroir « Solo sans mourir » (PanneauTriomphes) est supprimé : il n'est plus affiché (décision du 11/12/2026). `profilTriomphes` reste utilisé par la page Accomplissements. / EN: the "Solo Flawless" drawer (PanneauTriomphes) is no longer rendered. */}

      <PanneauLoadouts
        objetsPossedes={objetsPossedes}
        onChargerLoadout={(build) => setMonBuild(build)}
        membership={memberships[0] ?? null}
        personnages={personnages}
        db={db}
        build={monBuild}
        // FR : ⚠️ AJOUT (20/10/2026, branche draft-optimiseur) - le build AVEC simulation appliquée,
        // pour que la zone d'enregistrement détecte les perks simulés et marque l'enregistrement.
        // EN: the build WITH the simulation applied, so the save zone detects simulated perks and marks the save.
        buildAvecSimulation={buildEffectif}
        auteur={connecte ? (nomBungie ?? resume?.compte ?? null) : null}
      />

      {/* FR : ⚠️ AJOUT (24/08/2026) - taux de complétion À CÔTÉ du score,
      pas fondu dedans (décision prise avec l'utilisateur). Sans lui, un
      score de 60 était ambigu : « build médiocre » ou « build à moitié
      rempli » ? Deux situations très différentes qui appellent des actions
      opposées. Le détail de ce qui manque est dans l'infobulle plutôt
      qu'affiché en entier : la liste peut faire 15 lignes sur un build
      vide, ce qui noierait le score qu'elle est censée nuancer.
      EN: ⚠️ ADDED - completion rate NEXT TO the score, not folded into it.
      Without it, a score of 60 was ambiguous: "mediocre build" or
      "half-filled build"? The list of missing slots goes in the tooltip
      rather than displayed in full: it can run to 15 lines on an empty
      build, drowning the very score it's meant to qualify. */}
      {/* FR : ⚠️ AJOUT (07/10/2026, v0.3.15) - titre illustré « Score global » au-dessus du score. / EN: ⚠️ ADDED - illustrated "Score global" title above the score. */}
      <div style={{ marginBottom: "0.4rem" }}>
        <TitreCategorie categorie="score-global" />
      </div>
      <div style={{ display: "flex", alignItems: "baseline", gap: "1rem", flexWrap: "wrap" }}>
        <div className="score-global">{resultat.scoreGlobal}/100</div>
        {/* FR : ⚠️ AJOUT (14/10/2026, v0.4.9) - dit clairement que le score tient compte de perks SIMULÉS dans la Forge, et que l'enregistrement et le partage restent sur les perks RÉELS. / EN: says that the score uses simulated perks. */}
        {nbSimulees > 0 && (
          <div data-score-simule="" title="Les perks choisis dans la Forge (vue Inventaire) remplacent ceux de vos armes pour le calcul du score. L'enregistrement, le partage et l'équipement en jeu gardent vos perks réels." style={{ fontSize: "0.85rem", color: "#e8c547", cursor: "help" }}>
            🔨 Score calculé avec des perks simulés ({nbSimulees} arme{nbSimulees > 1 ? "s" : ""})
          </div>
        )}
        {/* FR : ⚠️ AJOUT (20/10/2026, branche draft-optimiseur) - ajustements manuels de stats actifs :
        le score global reflète une hypothèse (mods/masterwork simulés), pas l'équipement réel. Même badge
        que les perks simulés. / EN: manual stat adjustments active: the global score reflects a
        hypothesis, not the real loadout. Same badge as simulated perks. */}
        {statsAjustees && (
          <div data-score-simule="" title="Les ajustements de stats (boutons −/+ des barres) sont pris en compte dans le score. L'enregistrement, le partage et l'équipement en jeu gardent vos stats réelles." style={{ fontSize: "0.85rem", color: "#e8c547", cursor: "help" }}>
            🔨 Score calculé avec des ajustements de stats simulés
          </div>
        )}

        {/* ⚠️ AJOUT (branche draft-mod-armures) - même bandeau quand des MODS d'armure sont simulés : le score (pilier stats + Pilier 2) en tient compte. */}
        {nbArmuresSim > 0 && (
          <div data-score-simule-armures="" title="Les mods choisis dans la Forge (ou la pop-up Détails) remplacent ceux de vos armures pour le calcul du score (statistiques recalculées + effets des mods). L'enregistrement, le partage et l'équipement en jeu gardent vos mods réels." style={{ fontSize: "0.85rem", color: "#e8c547", cursor: "help" }}>
            🔨 Score calculé avec des mods d'armure simulés ({nbArmuresSim} armure{nbArmuresSim > 1 ? "s" : ""})
          </div>
        )}
        {/* FR : ⚠️ AJOUT (27/10/2026) - « Score réel → simulé » + le détail (piliers, statistiques) : la simulation SE VOIT dans le score. / EN: ⚠️ ADDED - "real → simulated score" + detail. */}
        {comparaisonScore && <ComparaisonScore comparaison={comparaisonScore} />}
        {nbArmuresRejetes > 0 && (
          <div data-simulation-rejetee="" title="Le total des mods simulés dépasse l'énergie de la pièce : ce n'est pas réalisable en jeu, le score l'ignore. Retirez un mod dans la Forge ou la pop-up Détails." style={{ fontSize: "0.85rem", color: "#e0a080", cursor: "help" }}>
            ⚠️ {nbArmuresRejetes} armure{nbArmuresRejetes > 1 ? "s" : ""} : simulation ignorée par le score (dépasse l'énergie)
          </div>
        )}
        {/* FR : ⚠️ AJOUT (12/12/2026, ergonomie lot A, A6) - pastille « Voir les simulations » / « Revenir au réel » quand une simulation est active ; à sa place, le message « Annuler » tant que rien n'a été resimulé après « Revenir au réel ». / EN: simulation pill, replaced by the undo message after "back to real". */}
        {retourReel !== null && simulations === retourReel.vide ? (
          <div data-annuler-retour-reel="">
            Simulations effacées. <button type="button" onClick={annulerRetourReel}>Annuler</button>
          </div>
        ) : simulationActive ? (
          <div data-pastille-simulation="" style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", alignItems: "center" }}>
            <button type="button" data-voir-simulations="" onClick={voirSimulations}>Voir les simulations</button>
            <button type="button" data-revenir-au-reel="" title="Efface les perks et mods simulés dans la Forge. Les ajustements de stats (boutons −/+) ne sont pas touchés." onClick={revenirAuReel}>Revenir au réel</button>
          </div>
        ) : null}
        <div
          style={{
            fontSize: "0.85rem",
            color: resultat.completion.taux === 100 ? "#7fd88f" : "#e0c080",
            cursor: "help",
           minHeight: "1.5rem"}}
        >
          {resultat.completion.taux === 100
            ? "✅ Build complet"
            : `⚠️ Build rempli à ${resultat.completion.taux}% (${resultat.completion.remplis}/${resultat.completion.total} emplacements)`}
        </div>
      </div>
      {/* FR : ⚠️ CHANGÉ (12/12/2026, ergonomie lot A, A7) - les emplacements vides sont écrits en clair sous la ligne « Build rempli à … » (le title de la ligne est retiré). / EN: empty slots written out below the "Build filled at …" line (the line's title is removed). */}
      {resultat.completion.manquants.length > 0 && (
        <div data-emplacements-vides="" style={{ fontSize: "0.8rem", color: "#e0c080" }}>
          Emplacements vides : {resultat.completion.manquants.join(", ")}.
        </div>
      )}

      {/* FR : ⚠️ AJOUT (04/08/2026) - avertissement sur la PORTÉE du score,
      demande de l'utilisateur. Placé juste sous le chiffre plutôt que
      dans le seul README : c'est ici qu'on regarde le score, et un
      nombre sur 100 donne facilement une impression d'objectivité qu'il
      ne mérite pas. L'appli évalue une cohérence théorique à partir du
      Manifest, elle ne mesure ni le ressenti, ni le style de jeu, ni le
      contexte d'une activité.
      EN: ⚠️ ADDED (2026-08-04) - warning about the score's SCOPE, user
      request. Placed right under the number rather than in the README
      alone: this is where the score is read, and a number out of 100
      easily conveys an objectivity it doesn't deserve. */}
      <p style={{ fontSize: "0.75rem", color: "#9a968a", margin: "0.25rem 0 1rem", maxWidth: "60ch" }}>
        ℹ️ Ce score évalue la <strong>cohérence théorique</strong> du build d'après les données du
        Manifest. Il ne remplace pas l'expérimentation en jeu : un build noté 95 peut être
        désagréable à jouer, un build noté 60 peut être excellent entre vos mains. À prendre comme
        un second regard, pas comme un verdict.
      </p>

      {/* FR : ⚠️ AJOUT (24/08/2026) - bloc "0. Contexte du build", demande de
      l'utilisateur : la sélection était mêlée aux boutons juste au-dessus du
      score, sans expliquer la pondération qu'elle applique. Regroupée
      maintenant dans un bloc dédié, sur le même modèle que les piliers 1-5,
      AVANT eux puisque c'est le réglage qui les détermine tous.
      EN: ⚠️ ADDED - "0. Build context" block, user request: the selector was
      mixed in with the buttons above the score, without explaining the
      weighting it applies. Now grouped in a dedicated block, BEFORE the
      pillars since it's the setting that determines all of them. */}
      <BlocContexte
        contexte={monBuild.contexte ?? "neutre"}
        onChanger={(contexte) => setMonBuild((b) => ({ ...b, contexte }))}
        ponderations={ponderations}
        onPonderations={setPonderations}
      />

      {resultat.piliers.map((p) => (
        <PilierCarte
          key={p.pilier}
          pilier={p}
          stats={resultat.statsTotales}
          // FR : ⚠️ CHANGÉ (23/10/2026, branche draft-optimiseur) - le graphique du pilier 5 est en
          // LECTURE SEULE : les boutons −/+ d'ajustement ont été retirés (la simulation se fait dans
          // « Mon Build »). / EN: pillar 5's chart is READ-ONLY: the −/+ adjustment buttons were removed.
        />
      ))}

      </div>

      {/* FR : ⚠️ AJOUT (08/09/2026) - crédit d'auteur, demande explicite de
      l'utilisateur pour la première génération destinée à être partagée
      ("génération pour inviter"). Discret (petite taille, couleur atténuée),
      en bas de page — ne perturbe aucun des panneaux fonctionnels au-dessus.
      EN: ⚠️ ADDED - author credit, explicit request for the first
      shareable/invite build. Kept discreet, at the very bottom. */}
      <p style={{ marginTop: "3rem", fontSize: "0.75rem", color: "#9a968a", textAlign: "center" }}>
        Forge Armory v{__VERSION_APP__} — Destiny 2 Build Analyzer — créé par Orynick/Orygamer{" "}
        {/* FR : ⚠️ AJOUT (19/10/2026, chantier « saisons et sources ») - section CRÉDITS en pied de page, ouverte en pop-up : obligation de la licence MIT de d2-additional-info, dont les tables de saisons et de sources sont embarquées (data/seasons.json, data/source-filters.json). Décision de l'utilisateur : « pied de page avec ouverture de pop-up ». / EN: ⚠️ ADDED - footer "Crédits" link opening a pop-up (MIT obligation). */}
        <button type="button" data-ouvrir-credits="" onClick={() => setCreditsOuverts(true)} style={{ fontSize: "0.75rem", background: "none", border: "none", color: "#9a8f6a", cursor: "pointer", padding: 0, textDecoration: "underline", minHeight: "1.5rem" }}>Crédits</button>   {/* ⚠️ CHANGÉ (12/12/2026, lot A, A11.3) : cible 24 px. */}
        {" "}{/* FR : AJOUT (04/12/2026, TODO §33, décision du 02/12) - « Changelog » en bas de page, à côté de « Crédits » ; lisible depuis le site ET l'application. */}
        <button type="button" data-ouvrir-changelog="" onClick={() => setChangelogOuvert(true)} style={{ fontSize: "0.75rem", background: "none", border: "none", color: "#9a8f6a", cursor: "pointer", padding: 0, textDecoration: "underline", minHeight: "1.5rem" }}>Changelog</button>   {/* ⚠️ CHANGÉ (12/12/2026, lot A, A11.3) : cible 24 px (règles A11 appliquées au nouveau bouton). */}
      </p>
      {changelogOuvert && <FenetreChangelog onFermer={() => setChangelogOuvert(false)} />}
      {creditsOuverts && (
        <div onClick={() => setCreditsOuverts(false)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 60 }}>
          <div ref={refCredits} role="dialog" aria-modal="true" aria-label="Crédits" data-credits="" onClick={(e) => e.stopPropagation()} style={{ background: "#12151c", border: "1px solid #3a3f4b", borderRadius: 10, padding: "1rem 1.2rem", width: "min(34rem, 92vw)", maxHeight: "80vh", overflowY: "auto", color: "#e8e6df" }}>
            <h2 style={{ fontSize: "1rem", marginTop: 0 }}>Crédits</h2>
            <p style={{ fontSize: "0.8rem", color: "#b7b3a8" }}>
              Forge Armory est un projet de fan, non affilié à Bungie. Destiny 2 est une marque de Bungie, Inc. Les noms de saisons, descriptions de sources et autres données du jeu appartiennent à Bungie.
            </p>
            <p style={{ fontSize: "0.8rem", color: "#b7b3a8" }}>
              <strong>Données de saisons et de sources</strong> :{" "}
              <a href="https://github.com/DestinyItemManager/d2-additional-info" target="_blank" rel="noreferrer" style={{ color: "#7aa2f7" }}>d2-additional-info</a>{" "}
              — Destiny Item Manager, <a href="https://github.com/DestinyItemManager/d2-additional-info/blob/master/LICENSE" target="_blank" rel="noreferrer" style={{ color: "#7aa2f7" }}>licence MIT</a>.
              Les tables de correspondance (saisons, sources de loot) en sont dérivées et régénérées par <code>data/rebuild-source-filters.ts</code>.
            </p>
            <p style={{ textAlign: "right", margin: 0 }}>
              <button type="button" onClick={() => setCreditsOuverts(false)} style={{ fontSize: "0.8rem" }}>Fermer</button>
            </p>
          </div>
        </div>
      )}
      {/* FR : ⚠️ AJOUT (06/10/2026) - réglage du MODE DIAGNOSTIC (aussi dans l'appli installée), discret, en pied de page : voir components/InterrupteurModeDiagnostic.tsx. EN: ⚠️ ADDED - diagnostic mode switch. */}
      <InterrupteurModeDiagnostic />
    </div>
    </InventairePartageProvider>
    </PrerequisContext.Provider>
  );
}
