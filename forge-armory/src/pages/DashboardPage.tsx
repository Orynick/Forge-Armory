// FR : Tableau de bord principal. Contient : le score du build de demo, et
// un bloc "Tester la connexion" qui fait le VRAI aller-retour avec l'API
// Bungie (comptes lies, personnages, coffre) une fois l'OAuth passe - c'est
// la seule facon de confirmer visuellement que la connexion fonctionne.
// EN: Main dashboard. Contains: the demo build's score, and a "Test
// connection" block that does the REAL round-trip with the Bungie API
// (linked accounts, characters, vault) once OAuth is done - it's the only
// way to visually confirm the connection actually works.

import { useEffect, useMemo, useRef, useState } from "react";
import BoutonEquerre from "../components/charte/BoutonEquerre";   // ⚠️ AJOUT (16/12/2026, lot B, B11-analyseur) : boutons texte de la vue Build Analyzer en BoutonEquerre. / EN: text buttons of the Build Analyzer view as BoutonEquerre.
import { useLocation, useNavigate } from "react-router-dom";   // ⚠️ AJOUT (15/12/2026, ergonomie lot B, B6.1) : la vue et la rubrique sont DÉRIVÉES du chemin (useLocation) ; tout changement de vue passe par useNavigate(). / EN: view and rubric are DERIVED from the path (useLocation); every view change goes through useNavigate().
import { cheminDeVue, estCheminConnu, memoriserCheminRetour, vueDeChemin } from "../lib/adresses";   // ⚠️ AJOUT (15/12/2026, lot B, B6.1/B6.3) : table vue ↔ chemin + retour après connexion. / EN: view ↔ path table + post-login return.
import { effacerBrouillonMonBuild, lireBrouillonMonBuild, programmerEcritureAntiRebond } from "../lib/brouillonMonBuild";   // ⚠️ AJOUT (15/12/2026, lot B, B6.2) : brouillon de « Mon Build » (anti-rebond 500 ms). / EN: "My Build" draft (500 ms debounce).
// FR : ⚠️ CHANGÉ (30/12/2026, ergonomie lot C3, C3-2) - Crédits passe par Modale et le contenu partagé ; le bouton Aide utilise le contexte. L'ancien hook clavier des Crédits est retiré.
// EN: CHANGED - Credits now uses Modale and shared content; the Help button uses the context. The old Credits keyboard hook is removed.
import Modale from "../components/Modale";
import ContenuCredits from "../components/ContenuCredits";
import { useAide } from "../components/AideContexte";
import { estDejaUtilisateur, lireEtatPresentation, quoiAfficher, versionCourte } from "../lib/presentation";
import { sectionChangelog } from "../lib/aide/nouveautes";
import contenuChangelogDefaut from "../../CHANGELOG.md?raw";
// FR : ⚠️ AJOUT (30/12/2026, ergonomie lot C3, C3-4) - décision de lancement unique, après le premier rendu et jamais pendant FA-CNX-01.
// EN: ADDED - one launch decision, after the first render and never while FA-CNX-01 is visible.
import { VueVisibleContext } from "../components/VueVisible";   // FR : ⚠️ CORRIGÉ (23/12/2026, BUG-FENETRE-VUE-CACHEE) - visibilité de la vue propriétaire des portails. / EN: owner-view visibility for portals.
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
import { BuildDraft, GearPiece, StatKey, SubclassConfig, poserPieceDansBuild, type PillarScore } from "../types/build";
import PilierCarte, { BLOC_PAR_PILIER } from "../components/PilierCarte";
// FR : ⚠️ AJOUT (28/12/2026, ergonomie lot C2, C2-13) - état des blocs repliables (bouton « Tout replier » + ouverture depuis le panneau Score). / EN: collapsible-block state ("Fold all" button + opening from the Score panel).
import { useEtatBlocsRepliables, type BlocId } from "../components/BlocRepliable";
import BlocContexte from "../components/BlocContexte";
// FR : ⚠️ RETIRÉ (12/12/2026, ergonomie lot A, A9) - import `PanneauTriomphes` supprimé : le tiroir « Solo sans mourir » n'est plus affiché (décision du 11/12/2026). Le composant et ses fichiers restent (vitrine reprise par l'espace « Compte »). / EN: import removed: the "Solo Flawless" drawer is no longer displayed.
// ⚠️ CHANGÉ (01/01/2027, nettoyage, N3) - composant supprimé (décision d'Ory du 01/01/2027) ; il reste dans l'historique Git.
// FR : ⚠️ CHANGÉ (15/12/2026, lot B, B5.2, revue #95) : VueCarriere/VueAccomplissements ne sont PLUS importés ici — ils sont rendus PAR PageCompte (espace « Compte »), inchangés. / EN: no longer imported here; rendered BY PageCompte, unchanged.
import { recupererProfilTriomphes } from "../lib/bungie/triomphes";
import { EVENEMENT_SESSION_EXPIREE, redirigerVersAutorisation, deconnecter, etatSession, SessionExpiree, expirerSessionPourTest, estBureau, connecterViaBureau } from "../lib/bungie/oauth";   // ⚠️ CHANGÉ (15/12/2026, lot B, B4.3, revue #94) : `expirerSessionPourTest` est RESTAURÉ dans l'import avec son bouton dev (revue #94 : la spec B4.3 ne le citait pas dans les retraits). / EN: dev-only expiry tool restored with its import (review #94).
import {
  recupererComptesBungie,
  recupererResumeEtPersonnages,
  DestinyMembership,
  ResumeProfil,
  Personnage,
} from "../lib/bungie/api";
import RechercheManifest from "../components/RechercheManifest";
import type { DemandeRechercheForge } from "../components/ExplorateurCompact";   // ⚠️ AJOUT (27/12/2026, C2-6c2). / EN: ⚠️ ADDED.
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
// FR : ⚠️ CHANGÉ (27/12/2026, ergonomie lot C2, C2-6c2) : `SelecteurInventaire` n'est PLUS monté par le Build Analyzer (remplacé par le bloc compact « Trouver un objet ») ; le FICHIER reste (`ResumeBuild` importe `contenuResumePiece` depuis ce fichier, et des pages d'essai l'utilisent) — voir TODO.md. / EN: ⚠️ CHANGED - no longer mounted here; the file stays.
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
import BarrePret from "../components/BarrePret";
import MessageDefaut from "../components/MessageDefaut";   // ⚠️ AJOUT (15/12/2026, lot B, B7.3) : bannière de session expirée en FA-CNX-01. / EN: expiry banner as FA-CNX-01.   // ⚠️ AJOUT (15/12/2026, lot B, B4.1) : barre « Prêt » (remplace le bloc Connexion, B4.3). / EN: "Ready" bar (replaces the Connection block).
import { PrerequisContext, ETAT_PREREQUIS_PAR_DEFAUT, type EtatManifest, type EtatPrerequis } from "../components/MessagePrerequis";   // ⚠️ AJOUT (12/12/2026, ergonomie lot A, A3) : contexte des prérequis (boutons d'action)
import BadgeVersionJeu from "../components/BadgeVersionJeu";
import FenetreChangelog from "../components/FenetreChangelog";   // FR : AJOUT (04/12/2026, TODO §33) - fenêtre Changelog (bouton en bas de page).
import ControleAntiChampionExotiques from "../components/ControleAntiChampionExotiques";
import ControleIconesPerksArtefact from "../components/ControleIconesPerksArtefact";
import { useModeDiagnostic } from "../lib/modeDiagnostic";
import SelecteurVues, { VueApp } from "../components/SelecteurVues";
import PageForge, { type MemoireForge } from "../components/PageForge";   // ⚠️ AJOUT (12/10/2026, v0.4.0) : onglet Forge
import { defilerVers } from "../lib/defilerVers";
import PanneauResultat, { useAuDessusDe, BoutonInfoScore, LARGEUR_PANNEAU } from "../components/PanneauResultat";   // ⚠️ AJOUT (16/12/2026, lot B, B8.1) : panneau Résultat (colonne droite ≥ LARGEUR_PANNEAU, barre en bas sinon ; ⚠️ CHANGÉ 18/12/2026, finitions : LARGEUR_PANNEAU = 1 000 au lieu de 1 100 écrit en dur) ; ⚠️ AJOUT (revue #98) : BoutonInfoScore = « ⓘ » à droite du score (pop-up « Ce que mesure ce score »). / EN: Result panel (right column ≥ LARGEUR_PANNEAU, bottom bar otherwise; CHANGED 18/12/2026: LARGEUR_PANNEAU = 1000 instead of hard-coded 1100); "ⓘ" button next to the score.
import { LIBELLES_CONTEXTE } from "../components/icones/BadgeContexte";   // ⚠️ AJOUT (16/12/2026, lot B, B8.1) : libellé du contexte pour la ligne « Contexte : … » du panneau. / EN: context label for the panel's "Context: …" line.
import TitreCategorie from "../components/TitreCategorie";
// FR : ⚠️ CHANGÉ (15/12/2026, lot B, B4.3) : `BoutonsVuesCompte` n'est PLUS importé ici (plus monté dans la page) — le FICHIER reste, réutilisé par l'espace Compte en B5. / EN: BoutonsViewsCompte no longer imported here; the file stays for B5.
// FR : ⚠️ CHANGÉ (15/12/2026, lot B, B5.2) : `InterrupteurModeDiagnostic` n'est PLUS importé ici — il quitte le pied de page et rejoint la rubrique Connexion de PageCompte (le composant garde sa propre condition). / EN: diagnostic switch moved to PageCompte's Connection rubric (footer no longer renders it).
import PageCompte from "../components/PageCompte";   // ⚠️ AJOUT (15/12/2026, lot B, B5.2) : espace « Compte » (5ᵉ onglet). ⚠️ CHANGÉ (15/12/2026, lot B, B6.1) : le type RubriqueCompte n'est plus importé ici (la rubrique est dérivée du chemin via vueDeChemin). / EN: Account space (5th tab); the RubriqueCompte type is no longer imported (rubric derived from the path).
import Bibliotheque from "../components/Bibliotheque";
import type { ProvenanceObjet } from "../lib/legendarium/types";   // ⚠️ AJOUT (21/10/2026, Legendarium étape 5) : provenance transitoire (fiche Détails → page de Lore)
import { EtatPonderations, lirePonderations, poidsActifsEnFractions } from "../lib/scoring/ponderations";
// FR : ⚠️ AJOUT (20/10/2026, branche draft-optimiseur) - ajustements manuels des stats (boutons −/+ des barres).
// EN: manual stat adjustments (the −/+ bar buttons).
import { PAS_AJUSTEMENT_STAT, aDesAjustementsStats } from "../lib/scoring/stats";

interface PropsDashboard {
  /** FR : ⚠️ AJOUT (30/12/2026, C3-4) - faux CHANGELOG injecté par le test de présentation ; défaut = fichier embarqué. / EN: fake CHANGELOG injected by the presentation test; default = bundled file. */
  contenuChangelog?: string;
}

export default function DashboardPage({ contenuChangelog = contenuChangelogDefaut }: PropsDashboard = {}) {
  // FR : le build n'est plus une constante figée - on garde une copie
  // modifiable en state, pour que le sélecteur de classe (pilier 1) ait un
  // effet réel sur le scoring affiché. C'est un premier pas ; la vraie
  // sélection d'objets depuis l'inventaire/la recherche reste à construire.
  // EN: the build is no longer a frozen constant - we keep an editable
  // copy in state, so the class selector (pillar 1) has a real effect on
  // the displayed score. This is a first step; real item selection from
  // inventory/search still needs to be built.
  // FR : ⚠️ CHANGÉ (15/12/2026, lot B, B6.2) : le build courant démarre du BROUILLON relu au démarrage (sinon `demoBuild`). / EN: the current build starts from the DRAFT read at startup (else `demoBuild`).
  const [monBuild, setMonBuild] = useState<BuildDraft>(() => lireBrouillonMonBuild());
  // FR : ⚠️ AJOUT (15/12/2026, lot B, B6.2) : le brouillon est écrit 500 ms après le DERNIER changement de `monBuild` (anti-rebond : le nettoyage de l'effet annule l'écriture précédente). Le ref `ignorerProchaineEcriture` sert à « Réinitialiser » : la clé est effacée et ne doit PAS être réécrite. / EN: the draft is written 500 ms after the LAST `monBuild` change (debounce: the effect cleanup cancels the previous write). The `ignorerProchaineEcriture` ref serves "Reset": the key is cleared and must NOT be rewritten.
  const ignorerProchaineEcritureBrouillon = useRef(false);
  useEffect(() => {
    if (ignorerProchaineEcritureBrouillon.current) {
      ignorerProchaineEcritureBrouillon.current = false;
      return;
    }
    return programmerEcritureAntiRebond(monBuild);
  }, [monBuild]);
  // FR : ⚠️ CHANGÉ (30/12/2026, ergonomie lot C3, C3-2) - Crédits utilise Modale : refCredits et son hook clavier sont supprimés ; useAide alimente le bouton d'en-tête.
  // EN: CHANGED - Credits uses Modale: refCredits and its keyboard hook are removed; useAide feeds the header button.
  const [creditsOuverts, setCreditsOuverts] = useState(false);
  const { ouvrir, ouvrirPresentation, ouvrirNouveautes } = useAide();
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
  // FR : ⚠️ AJOUT (25/12/2026, C2-4b, décision actée) - base anglaise du Manifest, gardée ici et transmise à la Forge (recherche en anglais). / EN: ⚠️ ADDED - EN Manifest base, kept here and passed to the Forge (English search). */
  const [dbEn, setDbEn] = useState<Database | null>(null);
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

  // FR : ⚠️ AJOUT (16/12/2026, lot B, B8.1) - panneau Résultat : nom du réglage de contexte
  // (réglage actif nommé, sinon libellé du contexte du build) pour la ligne « Contexte : … » ;
  // largeur ≥ LARGEUR_PANNEAU (1 000 px depuis le 18/12/2026, finitions) = panneau en colonne de
  // droite (grille), sinon barre en bas.
  // EN: ⚠️ ADDED - Result panel: context setting name (named active setting, else the build
  // context label) for the "Context: …" line; width ≥ LARGEUR_PANNEAU (1000px since 18/12/2026,
  // finitions) = panel in the right column (grid), otherwise bottom bar.
  const nomContextePanneau = useMemo(() => {
    const actif = ponderations.reglages.find((r) => r.id === ponderations.actif);
    return actif ? actif.nom : LIBELLES_CONTEXTE[monBuild.contexte ?? "neutre"];
  }, [ponderations, monBuild.contexte]);
  // ⚠️ CHANGÉ (18/12/2026, lot B, finitions, décision d'Ory) : la constante LARGEUR_PANNEAU du panneau (1 000) remplace le 1 100 écrit en dur ; renommé auDessusDuSeuil. / EN: CHANGED - the panel's LARGEUR_PANNEAU constant (1000) replaces the hard-coded 1100; renamed auDessusDuSeuil.
  const auDessusDuSeuil = useAuDessusDe(LARGEUR_PANNEAU);
  // FR : ⚠️ AJOUT (20/12/2026, lot C1, C1-4) - marge additionnelle mesurée pour que la poignée Load-outs ne recouvre pas le panneau Résultat, sans double dégagement. / EN: measured additional margin so the Load-outs handle does not cover the Result panel, without double spacing.
  const [margePoigneeLoadouts, setMargePoigneeLoadouts] = useState(0);

  // FR : ⚠️ CHANGÉ (28/12/2026, ergonomie lot C2, C2-13) - les blocs du score sont repliables : un clic
  // sur un pilier du panneau OUVRE d'abord son bloc (`ouvrir`), puis amène l'écran jusqu'à l'ancre
  // une fois le bloc rendu ouvert (double requestAnimationFrame, comme l'ancien « Aller à » de
  // SelecteurInventaire) ; si le bloc était déjà ouvert, on fait défiler seulement. Idem « Contexte ».
  // EN: ⚠️ CHANGED - score blocks are collapsible: a pillar click in the panel first OPENS its block,
  // then scrolls to the anchor once rendered (double rAF, like the old "Go to"); if already open,
  // scroll only.
  const etatBlocs = useEtatBlocsRepliables();
  // FR : ⚠️ AJOUT (28/12/2026, ergonomie lot C2, C2-13) - les ONZE blocs de la vue Build Analyzer sur lesquels agit « Tout replier » (les six du score + les cinq autres ; « connexion-compte » de la vue Compte n'est PAS touché). / EN: the ELEVEN blocks of the Build Analyzer view that "Fold all" acts on.
  const BLOCS_VUE_ANALYSEUR: readonly BlocId[] = ["trouver-objet", "doctrine", "mon-build", "artefact", "sauvegarde", "contexte", "pilier-1", "pilier-2", "pilier-3", "pilier-4", "pilier-5"];
  const auMoinsUnBlocOuvert = BLOCS_VUE_ANALYSEUR.some((id) => etatBlocs.ouverts.has(id));
  function ouvrirPuisDefiler(bloc: BlocId, selecteur: string) {
    const dejaOuvert = etatBlocs.ouverts.has(bloc);
    etatBlocs.ouvrir(bloc);
    // FR : ⚠️ CORRIGÉ (28/12/2026, relecture PR #166, C2-13) - on défile jusqu'à la SECTION du bloc (son titre en haut de fenêtre), pas jusqu'à l'ancre `data-pilier`/`data-bloc-contexte` qui est DANS le contenu : l'ancre plaçait le haut du contenu en haut de fenêtre et le titre restait hors écran. Repli : l'ancre si la section est introuvable. / EN: FIXED - scroll to the block's SECTION (its title at the top of the window), not to the anchor inside the content; fallback: the anchor.
    const aller = () => {
      const ancre = document.querySelector(selecteur) as HTMLElement | null;
      defilerVers((ancre?.closest('section[data-bloc-repliable]') as HTMLElement | null) ?? ancre);
    };
    if (dejaOuvert) aller();
    else requestAnimationFrame(() => requestAnimationFrame(aller));
  }
  function ouvrirPilierDepuisPanneau(pilier: PillarScore["pilier"]) {
    ouvrirPuisDefiler(BLOC_PAR_PILIER[pilier], `[data-pilier="${pilier}"]`);
  }
  function ouvrirContexteDepuisPanneau() {
    ouvrirPuisDefiler("contexte", "[data-bloc-contexte]");
  }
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
    // FR : ⚠️ AJOUT (15/12/2026, lot B, B6.2) : « Réinitialiser Mon Build » efface AUSSI la clé du brouillon (et l'écriture anti-rebond de ce changement est ignorée : la clé reste effacée). Annulé → la clé reste telle quelle. / EN: "Reset My Build" also clears the draft key (and the debounced write of this change is skipped: the key stays cleared). Cancelled → the key stays as is.
    ignorerProchaineEcritureBrouillon.current = true;
    effacerBrouillonMonBuild();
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
  // FR : ⚠️ CHANGÉ (15/12/2026, lot B, B6.1) : les états locaux `vue` et `rubriqueCompte` (B5) sont SUPPRIMÉS : la vue ET la rubrique de Compte sont DÉRIVÉES du chemin (useLocation) ; tout changement de vue passe par useNavigate() (changerVue ci-dessous). Chemin inconnu → « / » (vueDeChemin). « Précédent » du navigateur revient à la vue d'avant. / EN: the local `vue` and `rubriqueCompte` states (B5) are REMOVED: view AND Account rubric are DERIVED from the path (useLocation); every view change goes through useNavigate(). Unknown path → "/".
  const location = useLocation();
  const navigate = useNavigate();
  const { vue, rubrique: rubriqueCompte } = useMemo(() => vueDeChemin(location.pathname), [location.pathname]);
  // FR : ⚠️ AJOUT (15/12/2026, lot B, B6.1, revue #96) - chemin INCONNU → « / » DANS LA BARRE D'ADRESSE (la vue analyseur s'affichait déjà via vueDeChemin, mais l'adresse restait /truc) : navigate("/", { replace: true }) — replace pour ne pas laisser l'adresse inconnue dans l'historique (« Précédent » ne doit pas y revenir). « /compte/ » (barre finale) reste accepté (estCheminConnu tolère la barre finale). / EN: unknown path → "/" in the ADDRESS BAR (replace, so browser Back never returns to it); trailing slash still accepted.
  useEffect(() => {
    if (!estCheminConnu(location.pathname)) navigate("/", { replace: true });
  }, [location.pathname, navigate]);
  // FR : ⚠️ CHANGÉ (15/12/2026, lot B, B6.1) : changerVue NAVIGUE vers cheminDeVue(...) — les anciennes valeurs « carriere »/« accomplissements » mènent à /compte/carriere et /compte/accomplissements (aucun lien cassé). / EN: changerVue NAVIGATES to cheminDeVue(...) — legacy values route to /compte/carriere and /compte/accomplissements.
  function changerVue(v: VueApp) {
    navigate(cheminDeVue(v));
  }
  // FR : ⚠️ CHANGÉ (27/12/2026, C2-6c2) : `cibleInventaire` (« Aller à » de l'ancienne recherche du Manifest) est RETIRÉ avec la recherche. / EN: ⚠️ CHANGED - removed with the Manifest search.
  // FR : ⚠️ AJOUT (14/10/2026, v0.4.9) - arme envoyée à la Forge par un bouton « Forge » des fenêtres Détails (Mon Inventaire, Coffre, Mon Build) ; la Forge part du roll RÉEL (`pieceReelle`), pas du roll simulé. Le Build Analyzer reste monté (caché) : le retour retrouve tout tel quel. / EN: a weapon sent to the Forge by a "Forge" button; the Forge starts from the REAL roll.
  const [cibleForge, setCibleForge] = useState<CibleForge | null>(null);
  // FR : ⚠️ CHANGÉ (24/12/2026, ergonomie lot C2, C2-3) - la mémoire Où/Quoi survit au démontage de la Forge pendant la session, sans localStorage ni sessionStorage. / EN: ⚠️ CHANGED - Where/What memory survives the Forge unmount for the session, without localStorage or sessionStorage.
  const [memoireForge, setMemoireForge] = useState<MemoireForge | null>(null);
  // FR : ⚠️ RETIRÉ (28/12/2026, ergonomie lot C2, C2-9b1) - l'état `demandeOptimiseur` : le bouton « Optimiseur » de Mon Build ouvre directement la VUE `optimiseur` (comme « Optimiser le build »), la Forge n'a plus d'optimiseur. / EN: ⚠️ REMOVED - `demandeOptimiseur` state: the "Optimizer" button now opens the `optimiseur` view directly.
  // FR : ⚠️ AJOUT (12/12/2026, ergonomie lot A, A6) - demande « Voir les simulations » envoyée à la Forge (bascule de vue + filtre « seulement simulées ») ; `demande` (nombre) sert de déclencheur. / EN: "see simulations" request sent to the Forge.
  const [demandeVoirSimulations, setDemandeVoirSimulations] = useState<{ objet: "armes" | "armures"; demande: number } | null>(null);
  // FR : ⚠️ AJOUT (27/12/2026, ergonomie lot C2, C2-6c2) - demande « Voir les N résultats dans la Forge → » du bloc compact : { ou, quoi, texte, reglages, demande }. / EN: ⚠️ ADDED - "See N results in the Forge" request from the compact block.
  const [demandeRechercheForge, setDemandeRechercheForge] = useState<DemandeRechercheForge | null>(null);
  // FR : ⚠️ AJOUT (12/12/2026, ergonomie lot A, A6) - « Revenir au réel » : mémorise les simulations d'avant effacement pour le bouton « Annuler » (10 s). / EN: remembers the pre-clear simulations for "Undo".
  const [retourReel, setRetourReel] = useState<{ avant: Simulations; vide: Simulations } | null>(null);
  function ouvrirOptimiseur() {
    // FR : ⚠️ CHANGÉ (28/12/2026, ergonomie lot C2, C2-9b1, décision d'Ory du 24/12, Clarify Q5) - les DEUX boutons de Mon Build (« Optimiseur » et « Optimiser le build ») ouvrent la vue `optimiseur` : plus de demande transmise à la Forge. / EN: ⚠️ CHANGED - both My Build buttons open the `optimiseur` view.
    setCibleForge(null);
    navigate(cheminDeVue("optimiseur"));
  }
  function ouvrirForge(piece: GearPiece) {
    setCibleForge({ piece: pieceReelle(piece), origine: "analyseur", demande: Date.now() });
    navigate(cheminDeVue("forge"));   // ⚠️ CHANGÉ (15/12/2026, lot B, B6.1) : setVue("forge") → navigation. / EN: setVue → navigate.
    window.scrollTo({ top: 0 });
  }
  function retourDepuisForge() {
    navigate(cheminDeVue(cibleForge?.origine ?? "analyseur"));   // ⚠️ CHANGÉ (15/12/2026, lot B, B6.1) : setVue(...) → navigation. / EN: setVue → navigate.
    setCibleForge(null);
  }
  // FR : ⚠️ AJOUT (12/12/2026, ergonomie lot A, A6) - « Voir les simulations » : ouvre la Forge sur la partie qui contient des simulations (les armes d'abord). / EN: opens the Forge on the part that has simulations (weapons first).
  function voirSimulations() {
    navigate(cheminDeVue("forge"));   // ⚠️ CHANGÉ (15/12/2026, lot B, B6.1) : setVue("forge") → navigation. / EN: setVue → navigate.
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
    navigate(cheminDeVue("bibliotheque"));   // ⚠️ CHANGÉ (15/12/2026, lot B, B6.1) : setVue("bibliotheque") → navigation (/legendarium). / EN: setVue → navigate.
    window.scrollTo({ top: 0 });
  }
  function retourDepuisLegendarium() {
    navigate(cheminDeVue(cibleLegendarium?.provenance.origine ?? "analyseur"));   // ⚠️ CHANGÉ (15/12/2026, lot B, B6.1) : setVue(...) → navigation. / EN: setVue → navigate.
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
  // FR : ⚠️ AJOUT (15/12/2026, lot B, B4) : demande d'annulation transmise à RechercheManifest (bouton « Annuler le chargement » de la barre) + étapes déjà passées remontées pour le détail de la barre. / EN: cancel request forwarded to RechercheManifest (bar's cancel button) + past steps for the bar's details.
  const [demandeAnnulation, setDemandeAnnulation] = useState(0);
  const [etapesPassees, setEtapesPassees] = useState<string[]>([]);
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
  // FR : ⚠️ CHANGÉ (15/12/2026, lot B, B4.3, revue #94) : la bannière d'expiration et l'outil dev sont RESTAURÉS à l'identique (edec349) et rendus juste sous <BarrePret> ; le lecteur `sessionExpiree` est rétabli. B7 remplacera le tout par le message FA-CNX-01. / EN: the expiry banner and dev tool are RESTORED verbatim and rendered just below <BarrePret>; the `sessionExpiree` reader is back. B7 will replace them with the FA-CNX-01 message.
  // FR : ⚠️ CHANGÉ (30/12/2026, ergonomie lot C3, C3-4) - l'état initial lit déjà la session pour ne jamais ouvrir la présentation sous une session expirée dès le premier rendu.
  // EN: CHANGED - initial state already reads the session so the presentation never opens under an expired session on the first render.
  const [sessionExpiree, setSessionExpiree] = useState(() => etatSession() === "expiree");
  const decisionLancementPrise = useRef(false);
  useEffect(() => {
    if (sessionExpiree || decisionLancementPrise.current) return;
    decisionLancementPrise.current = true;
    const version = versionCourte(__VERSION_APP__);
    const affichage = quoiAfficher(
      lireEtatPresentation(),
      __VERSION_APP__,
      estDejaUtilisateur(),
      sectionChangelog(contenuChangelog, version) !== null,
    );
    if (affichage === "presentation") ouvrirPresentation();
    else if (affichage === "nouveautes") ouvrirNouveautes();
  }, [sessionExpiree, contenuChangelog, ouvrirPresentation, ouvrirNouveautes]);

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
        // FR : ⚠️ AJOUT (15/12/2026, lot B, B6.3) : branche WEB uniquement (pas connecterViaBureau du .exe) — juste avant de partir chez Bungie, le chemin courant est écrit dans sessionStorage (clé `forge-armory.retour-connexion.v1`) ; AuthCallbackPage y renvoie après connexion réussie. / EN: WEB branch only — just before leaving for Bungie, the current path is stored in sessionStorage; AuthCallbackPage returns there after a successful login.
        memoriserCheminRetour(location.pathname);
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
  // FR : ⚠️ CHANGÉ (15/12/2026, lot B, B5.2) : `gererDeconnexion` est branchée sur le bouton « Déconnexion » de la rubrique Connexion de l'espace Compte (PageCompte, prop onDeconnexion). / EN: wired to the "Déconnexion" button of the Account space's Connection rubric.

  // FR : ⚠️ le `BlocsRepliablesProvider` est monté dans App.tsx (au-dessus de cette page) : appelé ici, `useBlocRepliable("connexion")` ci-dessous lirait le contexte AU-DESSUS de ce composant et planterait au rendu.
  // FR : ⚠️ AJOUT (12/12/2026, A3.3) - valeur du contexte des prérequis : compte (déconnecté / prêt / lecture / non lu), manifest remonté, et les TROIS actions-boutons.
  const etatPrerequis: EtatPrerequis = useMemo(() => ({
    compte: !connecte ? "deconnecte" : memberships.length > 0 ? "pret" : enCours ? "lecture" : "non-lu",
    manifest: etatManifest,
    seConnecter: lancerConnexion,
    lireCompte: testerConnexion,
    chargerManifest: () => setDemandeManifest((n) => n + 1),
  }), [connecte, memberships, enCours, etatManifest]);

  // FR : ⚠️ CHANGÉ (16/12/2026, lot B, B8.3) - tout le bloc « Score global » DÉMÉNAGE en haut
  // du panneau Résultat (PanneauResultat, prop `haut`) : mêmes composants, mêmes textes,
  // mêmes attributs data-… ; il disparaît de son ancienne place, sans doublon.
  // EN: ⚠️ CHANGED - the whole "Global score" block MOVES to the top of the Result panel
  // (PanneauResultat, `haut` prop): same components, texts, data-… attrs; it leaves its old
  // place, no duplicate.
  // FR : ⚠️ CHANGÉ (16/12/2026, lot B, B8.3, revue #98, décision d'Ory du 16/12/2026) - le bloc
  // « Score global » déménagé dans le panneau est SPLITÉ : `blocScoreHaut` (titre dessiné + ligne du
  // grand score + écart simulé + ⓘ) rendu AVANT la bascule du panneau, `blocScoreSuite` (badges,
  // comparaison, pastille, « Build rempli », emplacements vides) APRÈS. La note « Ce score évalue… »
  // est RETIRÉE du panneau (pop-up « ⓘ », revue #98 point 4). Mêmes composants/textes/data-….
  // EN: ⚠️ CHANGED - the moved "Global score" block is SPLIT: `blocScoreHaut` before the panel's
  // switch, `blocScoreSuite` after. The "This score evaluates…" note is REMOVED from the panel
  // ("ⓘ" pop-up, review #98 item 4). Same components/texts/data-….
  const blocScoreHaut = (
    <>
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
        {/* FR : ⚠️ AJOUT (16/12/2026, lot B, B8.1, revue #98) - écart simulé « +{n} simulé » /
        « −{n} simulé » en #e8c547 à côté du score global (haut du panneau Résultat) ; n =
        comparaisonScore.delta, valeur DÉJÀ calculée par la page pour ComparaisonScore (aucun
        nouveau calcul de score, Article I) ; rien si n = 0 ou sans simulation.
        EN: ⚠️ ADDED - simulated delta "+{n} simulé" / "−{n} simulé" in #e8c547 next to the global
        score (top of the Result panel); n = comparaisonScore.delta, already computed by the page
        for ComparaisonScore (no new score computation, Article I); nothing if n = 0 or no
        simulation. */}
        {comparaisonScore && comparaisonScore.delta !== 0 && (
          <span data-ecart-simule="" style={{ color: "#e8c547", fontSize: "0.85rem" }}>
            {comparaisonScore.delta > 0 ? `+${comparaisonScore.delta} simulé` : `−${Math.abs(comparaisonScore.delta)} simulé`}
          </span>
        )}
        {/* FR : ⚠️ AJOUT (16/12/2026, lot B, B8.1, revue #98, décision d'Ory du 16/12/2026) - bouton
        « ⓘ » juste à droite du score : ouvre la pop-up « Ce que mesure ce score » (la note n'est plus
        affichée dans le panneau). / EN: ⚠️ ADDED - "ⓘ" button right next to the score: opens the
        "What this score measures" pop-up (the note is no longer shown in the panel). */}
        <BoutonInfoScore />
      </div>
    </>
  );

  // FR : ⚠️ AJOUT (16/12/2026, lot B, B8.3, revue #98) - le reste du bloc « Score global » (badges,
  // comparaison réel→simulé, pastille, « Build rempli », emplacements vides) : rendu APRÈS la
  // bascule du panneau. / EN: ⚠️ ADDED - the rest of the "Global score" block, rendered AFTER the
  // panel's switch.
  const blocScoreSuite = (
    <>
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
            Simulations effacées. <BoutonEquerre type="button" onClick={annulerRetourReel}>Annuler</BoutonEquerre>  {/* ⚠️ CHANGÉ (16/12/2026, lot B, B11-analyseur) - bouton texte → BoutonEquerre (règle 2). / EN: text button → BoutonEquerre (rule 2). */}
          </div>
        ) : simulationActive ? (
          <div data-pastille-simulation="" style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", alignItems: "center" }}>
            <BoutonEquerre type="button" data-voir-simulations="" onClick={voirSimulations}>Voir les simulations</BoutonEquerre>
            <BoutonEquerre type="button" data-revenir-au-reel="" title="Efface les perks et mods simulés dans la Forge. Les ajustements de stats (boutons −/+) ne sont pas touchés." onClick={revenirAuReel}>Revenir au réel</BoutonEquerre>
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
      {/* FR : ⚠️ CHANGÉ (12/12/2026, ergonomie lot A, A7) - les emplacements vides sont écrits en clair sous la ligne « Build rempli à … » (le title de la ligne est retiré). / EN: empty slots written out below the "Build filled at …" line (the line's title is removed). */}
      {resultat.completion.manquants.length > 0 && (
        <div data-emplacements-vides="" style={{ fontSize: "0.8rem", color: "#e0c080" }}>
          Emplacements vides : {resultat.completion.manquants.join(", ")}.
        </div>
      )}

      {/* FR : ⚠️ CHANGÉ (16/12/2026, lot B, B8.3, revue #98, décision d'Ory du 16/12/2026) - la note
      « ℹ️ Ce score évalue la cohérence théorique… » n'est PLUS affichée dans le panneau : elle vit
      dans la pop-up « ⓘ » (« Ce que mesure ce score », TEXTE_EXPLICATION_SCORE dans
      PanneauResultat.tsx, « données du jeu » au lieu de « données du Manifest »).
      EN: ⚠️ CHANGED - the "ℹ️ This score evaluates…" note is NO LONGER shown in the panel: it lives in
      the "ⓘ" pop-up ("What this score measures", TEXTE_EXPLICATION_SCORE in PanneauResultat.tsx,
      "game data" instead of "Manifest data"). */}
    </>
  );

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
        {/* FR : ⚠️ CHANGÉ (30/12/2026, ergonomie lot C3, C3-2) - le badge et le bouton « ? Aide » forment une colonne calée à droite, sur toutes les vues.
        EN: CHANGED - the badge and "? Help" button form a right-aligned column on every view. */}
        <div style={{ marginLeft: "auto", display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "0.375rem" }}>
          <BadgeVersionJeu />
          <BoutonEquerre type="button" aria-label="Aide" aria-haspopup="dialog" data-ouvrir-aide="" onClick={() => ouvrir()}>? Aide</BoutonEquerre>
        </div>
      </div>

      {/* FR : ⚠️ CHANGÉ (15/12/2026, lot B, B4.3) : le bloc Connexion ENTIER (BlocRepliable id="connexion" : pastille, compte, « Déconnexion », « Tester la connexion », BoutonsVuesCompte, RappelAppliPC) est RETIRÉ — remplacé par la barre « Prêt » juste au-dessus du sélecteur de vues. Revue #94 : la bannière de session expirée et l'outil dev « ⏳ Simuler l'expiration (dev) », retirés avec le bloc, sont RESTAURÉS à l'identique juste sous <BarrePret> (la spec B4.3 ne les citait pas dans les retraits ; B7 les remplacera par FA-CNX-01). Les fonctions lancerConnexion / testerConnexion / gererDeconnexion RESTENT (barre + espace Compte B5) ; `lireCompte` du PrerequisContext reste branché sur testerConnexion. BoutonsVuesCompte.tsx n'est plus monté ici (le fichier RESTE pour B5) ; les clés de stockage du bloc « connexion » ne sont pas touchées (Article X). / EN: the whole Connection block is REMOVED — replaced by the "Ready" bar. Review #94: the expiry banner and dev tool are RESTORED just below <BarrePret>. */}
      {/* FR : ⚠️ AJOUT (15/12/2026, lot B, B4.1) : barre « Prêt » sur toutes les vues, juste au-dessus de <SelecteurViews>, À L'INTÉRIEUR de <InventairePartageProvider>. / EN: "Ready" bar on every view, just above <SelecteurViews>, INSIDE <InventairePartageProvider>. */}
      <BarrePret
        connecte={connecte}
        nomBungie={nomBungie}
        enCours={enCours}
        erreurTest={erreurTest}
        etatManifest={etatManifest}
        etapesPassees={etapesPassees}
        onLancerConnexion={lancerConnexion}
        onDemanderChargement={() => setDemandeManifest((n) => n + 1)}
        onDemanderAnnulation={() => setDemandeAnnulation((n) => n + 1)}
        onActualiser={testerConnexion}
        simulationActive={simulationActive}
        nbSimulations={nbSimulees + nbArmuresSim}
        onVoirSimulations={voirSimulations}
      />
      {/* FR : ⚠️ CHANGÉ (15/12/2026, lot B, B4.3, revue #94) : la bannière de session expirée et l'outil dev « ⏳ Simuler l'expiration (dev) » sont RESTAURÉS à l'identique de draft-ergonomie (edec349, lignes copiées telles quelles), rendus JUSTE SOUS <BarrePret> — la spec B4.3 ne les citait PAS dans les retraits. B7 les remplacera par le message FA-CNX-01. / EN: the expiry banner and the dev tool are RESTORED verbatim from draft-ergonomie, rendered JUST BELOW <BarrePret> — spec B4.3 did not list them among the removals; B7 will replace them with the FA-CNX-01 message. */}

      {/* FR : ⚠️ CHANGÉ (15/12/2026, lot B, B7.3) : la bannière de session expirée (restaurée en revue #94) devient FA-CNX-01 (<MessageDefaut>, catalogue planche 10), action « Se reconnecter » → lancerConnexion. L'outil dev « ⏳ Simuler l'expiration (dev) » est GARDÉ tel quel. / EN: the expiry banner (restored in review #94) becomes FA-CNX-01 (<MessageDefaut>), action "Se reconnecter" → lancerConnexion. The dev tool is kept as is. */}
      {sessionExpiree && (
        // ⚠️ CHANGÉ (16/12/2026, lot B, B11-analyseur) - espacement sous la bannière FA-CNX-01 (collait au sélecteur). / EN: spacing below the FA-CNX-01 banner.
        <div style={{ margin: "0 0 0.75rem" }}>
          <MessageDefaut code="FA-CNX-01" detail="SessionExpiree (détection au démarrage ou en cours d'usage)" actions={{ "Se reconnecter": lancerConnexion }} />
        </div>
      )}

      {connecte && (
        <>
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
        </>
      )}

      {/* FR : ⚠️ AJOUT (28/09/2026, v0.2.8) - sélecteur de vue, demande de
      l'utilisateur : bascule entre Build Analyzer (par défaut) et la
      Bibliothèque. Même style de pastilles que « Contexte du build ».
      EN: ⚠️ ADDED - view selector: Build Analyzer (default) or Library.
      Same pill style as "Contexte du build". */}
      {/* FR : ⚠️ CHANGÉ (06/10/2026, v0.3.5) - NOUVEAUX BOUTONS (fournis par l'utilisateur) et troisième vue « Load-outs » : voir components/SelecteurVues.tsx. / EN: ⚠️ CHANGED - NEW BUTTONS and a third view. */}
      {/* FR : ⚠️ CHANGÉ (15/12/2026, lot B, B6.1) : `vue` est dérivée du chemin (plus d'état local) — plus besoin de normaliser les valeurs legacy ici (vueDeChemin ne renvoie jamais « carriere »/« accomplissements »). / EN: `vue` is derived from the path — no more legacy normalization needed here. */}
      <SelecteurVues vue={vue} onChanger={changerVue} />

      {vue === "forge" && <PageForge db={db} dbEn={dbEn} membership={memberships[0] ?? null} cible={cibleForge} onRetour={retourDepuisForge} onAjouterAuBuild={ajouterObjetAuBuild} idsDansBuild={idsDansBuild} onLireLore={ouvrirLoreDepuisObjet} memoire={memoireForge} onMemoire={setMemoireForge} demandeVoirSimulations={demandeVoirSimulations ?? undefined} demandeRecherche={demandeRechercheForge} onDemandeRechercheTraitee={() => setDemandeRechercheForge(null)} />}   {/* ⚠️ v0.4.3 : la Collection lit les collections du compte */}   {/* ⚠️ RETIRÉ (28/12/2026, C2-9b1) : `prismatiqueDuBuild`/`classeDuBuild` (servaient uniquement à l'optimiseur de la Forge) et `demandeOptimiseur`/`onDemandeOptimiseurTraitee`. / EN: removed. */}   {/* ⚠️ AJOUT (27/12/2026, C2-6c2) : lien du bloc compact. */}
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
            navigate(cheminDeVue("analyseur"));   // ⚠️ CHANGÉ (15/12/2026, lot B, B6.1) : setVue("analyseur") → navigation (/). / EN: setVue → navigate.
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
      {/* FR : ⚠️ CHANGÉ (15/12/2026, lot B, B6.1) : la rubrique vient du CHEMIN (rubrique={rubriqueCompte ?? "carriere"}) et onRubrique NAVIGUE vers /compte/<rubrique> — « Précédent » revient aussi d'une rubrique à l'autre. / EN: the rubric comes from the PATH and onRubrique NAVIGATES to /compte/<rubrique> — browser "Back" also works between rubrics. */}
      {vue === "compte" && (
        <PageCompte
          rubrique={rubriqueCompte ?? "carriere"}
          onRubrique={(r) => navigate(cheminDeVue("compte", r))}
          connecte={connecte}
          membership={memberships[0] ?? null}
          nomBungie={nomBungie}
          personnages={personnages}
          profilComplet={profilComplet}
          profilTriomphes={profilTriomphes}
          db={db}
          onDeconnexion={gererDeconnexion}
        />
      )}

      {/* FR : ⚠️ AJOUT (22/10/2026, TODO §25) - vue « Accomplissements » : PAGE dédiée aux Triomphes du compte, ouverte par le bouton « Accomplissements » du bloc Connexion. ⚠️ CHANGÉ (22/10/2026, retour utilisateur) : la page n'affiche PAS la vitrine « Solo sans mourir » (elle reste dans le tiroir latéral du Build Analyzer). ⚠️ CHANGÉ (23/10/2026, TODO n°23) : la page reçoit le PROFIL DES TRIOMPHES (`profilTriomphes`, composant 900 → records du compte) et le MANIFEST (`db`) pour les noms/descriptions FR des triomphes et des sceaux. / EN: the Accomplishments page (no Solo Flawless showcase here). CHANGED - the page gets the TRIUMPHS PROFILE (`profilTriomphes`, component 900) and the Manifest (`db`) for the FR names/descriptions. */}
      {/* FR : (la page Accomplissements est rendue par PageCompte ci-dessus, rubrique « accomplissements ».) */}

      {/* FR : ⚠️ CHANGÉ (28/12/2026, ergonomie lot C2, C2-9b1) - vue « optimiseur » : l'OPTIMISEUR FUSIONNÉ
      (page dédiée, deux modes), ouvert par les DEUX boutons de « Mon Build » (« Optimiseur » sous les stats
      et « ⚙️ Optimiser le build », pas un onglet du sélecteur : pas de doublon). HORS SCORING : la page ne lit
      pas le score ; « Ajouter ces pièces à Mon Build » modifie Mon Build, comme le faisait déjà l'optimiseur
      de la Forge ; la seule autre écriture est « Enregistrer comme build simulé » (flux Load-outs).
      EN: the MERGED optimizer view, opened by BOTH "My Build" buttons. OUTSIDE scoring; "Add these pieces to
      My Build" does modify My Build, as the Forge optimizer already did. */}
      {vue === "optimiseur" && (
        <PageOptimiseur
          build={monBuild}
          membership={memberships[0] ?? null}
          db={db}
          auteur={connecte ? (nomBungie ?? resume?.compte ?? null) : null}
          onRetour={() => navigate(cheminDeVue("analyseur"))}   // ⚠️ CHANGÉ (15/12/2026, lot B, B6.1) : setVue("analyseur") → navigation. / EN: setVue → navigate.
          // FR : ⚠️ AJOUT (28/12/2026, ergonomie lot C2, C2-9b1) - mêmes expressions que pour PageForge (qui ne les a plus). / EN: same expressions as PageForge used to get.
          prismatiqueDuBuild={monBuild.subclass.element === "prismatique"}
          onAjouterAuBuild={ajouterObjetAuBuild}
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
      {/* FR : ⚠️ CORRIGÉ (23/12/2026, BUG-FENETRE-VUE-CACHEE) - le provider couvre TOUT le contenu masqué : ses portails connaissent la visibilité de leur vue sans être démontés. / EN: the provider covers ALL the hidden content: its portals know their view's visibility without being unmounted. */}
      <VueVisibleContext.Provider value={vue === "analyseur"}>
      {/* FR : ⚠️ CHANGÉ (16/12/2026, lot B, B8.1 ; seuil 1 100 → 1 000 le 18/12/2026, finitions) - à partir de LARGEUR_PANNEAU la vue devient une
      grille : contenu à gauche, panneau Résultat dans la 2ᵉ colonne (20 rem). Plus étroit :
      pas de grille, le panneau rend sa barre fixée en bas de l'écran (B8.2).
      EN: ⚠️ CHANGED - from LARGEUR_PANNEAU the view becomes a grid: content left, Result panel in the
      2nd column (20rem). Narrower: no grid, the panel renders its bottom-fixed bar (B8.2). */}
      <div style={auDessusDuSeuil ? { display: "grid", gridTemplateColumns: "minmax(0, 1fr) 20rem", gap: "1.5rem", alignItems: "start", marginRight: margePoigneeLoadouts } : undefined}>
      <div>
      {/* FR : ⚠️ AJOUT (28/12/2026, ergonomie lot C2, C2-13) - « Tout replier » / « Tout déplier » : BoutonEquerre compact, aligné à droite, AU-DESSUS du premier bloc de la vue (« Trouver un objet »). Libellé « Tout replier » si AU MOINS UN des onze blocs de la vue est ouvert, sinon « Tout déplier » ; le clic agit sur ces onze ids SEULEMENT (les blocs des autres vues, ex. « connexion-compte », ne sont pas touchés). / EN: ⚠️ ADDED - "Fold all" / "Unfold all": compact BoutonEquerre, right-aligned, ABOVE the view's first block; acts on these eleven ids only. */}
      <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: "0.4rem" }}>
        <BoutonEquerre type="button" taille="compacte" data-tout-replier="" onClick={() => auMoinsUnBlocOuvert ? etatBlocs.replierTout(BLOCS_VUE_ANALYSEUR) : etatBlocs.deplierTout(BLOCS_VUE_ANALYSEUR)}>
          {auMoinsUnBlocOuvert ? "Tout replier" : "Tout déplier"}
        </BoutonEquerre>
      </div>
      {/* ⚠️ CHANGÉ (27/12/2026, ergonomie lot C2, C2-6c2) : le bloc « Recherche dans le Manifest » devient le bloc « Trouver un objet » (chargement inchangé + ExplorateurCompact) ; `onAllerA`/`cibleInventaire` retirés avec « Aller à » ; `membership`, `onOuvrirForge`, `onLireLore` et `onVoirDansForge` passent au bloc compact (fenêtre Détails, lien Forge). / EN: ⚠️ CHANGED - the block becomes "Trouver un objet"; new props forwarded. */}
      <RechercheManifest onManifestCharge={setDb} onBaseAnglaisChargee={setDbEn} onAjouterObjet={ajouterObjetAuBuild} onOuvrirForge={ouvrirForge} onLireLore={ouvrirLoreDepuisObjet} membership={memberships[0] ?? null} onVoirDansForge={(d) => { setDemandeRechercheForge(d); navigate(cheminDeVue("forge")); window.scrollTo({ top: 0 }); }} onEtatChargement={setEtatManifest} demandeChargement={demandeManifest} demandeAnnulation={demandeAnnulation} onEtapesPassees={setEtapesPassees} />   {/* ⚠️ CHANGÉ (15/12/2026, lot B, B4.2) : annulation + étapes passées pour la barre « Prêt ». / EN: cancel + past steps for the Ready bar. */}   {/* ⚠️ AJOUT (12/12/2026, A3.3) : état + demande de chargement du Manifest */}

      {/* ⚠️ CHANGÉ (15/12/2026, lot B, B3.3) : `onObjetsCharges` retiré — setObjetsPossedes est alimenté par partage.objets via RelaisInventaire. / EN: `onObjetsCharges` removed — setObjetsPossedes is fed from partage.objets via RelaisInventaire. */}
      <RelaisInventaire onObjets={setObjetsPossedes} />
      {/* ⚠️ RETIRÉ (27/12/2026, C2-6c2, spec §2.7) : le bloc « Mon Inventaire » (`SelecteurInventaire`) disparaît du Build Analyzer — remplacé par le bloc compact « Trouver un objet » (Où = Inventaire). Le FICHIER SelecteurInventaire.tsx reste (contenuResumePiece + pages d'essai). / EN: ⚠️ REMOVED - the "My Inventory" block is replaced by the compact block. */}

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
        <details open style={{ fontSize: "0.75rem", color: "var(--fa-texte-2)", marginBottom: "0.75rem" }}>  {/* ⚠️ CHANGÉ (16/12/2026, lot B, B11-analyseur) - gris → var(--fa-texte-2). / EN: grey → charter. */}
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
          onOuvrirOptimiseur={ouvrirOptimiseur}   // ⚠️ CHANGÉ (28/12/2026, ergonomie lot C2, C2-9b1, Clarify Q5) : bouton « Optimiseur » sous les stats → vue « optimiseur » (optimiseur fusionné), comme « Optimiser le build »
          onOuvrirOptimiseurBuild={() => navigate(cheminDeVue("optimiseur"))}   // ⚠️ 23/10/2026 (draft-optimiseur) : bouton « ⚙️ Optimiser le build » → vue « optimiseur » ; ⚠️ CHANGÉ (15/12/2026, lot B, B6.1) : setVue → navigation (/optimiseur).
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
        onVoirLoadouts={() => navigate(cheminDeVue("loadouts"))}   // ⚠️ CHANGÉ (15/12/2026, lot B, B6.1) : setVue("loadouts") → navigation (/load-outs). / EN: setVue → navigate.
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
      {/* ⚠️ CHANGÉ (01/01/2027, nettoyage, N3) - composant supprimé (décision d'Ory du 01/01/2027) ; il reste dans l'historique Git. */}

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
        onMargePoignee={setMargePoigneeLoadouts}
      />

      {/* FR : ⚠️ CHANGÉ (16/12/2026, lot B, B8.3) - le bloc « Score global » a déménagé en haut
      du panneau Résultat (consts `blocScoreHaut` + `blocScoreSuite`, passées aux props `hautScore` /
      `hautSuite` de <PanneauResultat>) : plus rien ici, pas de doublon.
      EN: ⚠️ CHANGED - the "Global score" block moved to the top of the Result panel
      (`blocScoreHaut` + `blocScoreSuite` consts, passed as the `hautScore` / `hautSuite` props of
      <PanneauResultat>): nothing here anymore, no duplicate. */}

      {/* FR : ⚠️ AJOUT (24/08/2026) - bloc "0. Contexte du build", demande de
      l'utilisateur : la sélection était mêlée aux boutons juste au-dessus du
      score, sans expliquer la pondération qu'elle applique. Regroupée
      maintenant dans un bloc dédié, sur le même modèle que les piliers 1-5,
      AVANT eux puisque c'est le réglage qui les détermine tous.
      EN: ⚠️ ADDED - "0. Build context" block, user request: the selector was
      mixed in with the buttons above the score, without explaining the
      weighting it applies. Now grouped in a dedicated block, BEFORE the
      pillars since it's the setting that determines all of them. */}
      {/* FR : ⚠️ CHANGÉ (28/12/2026, ergonomie lot C2, C2-13) - l'ancre `data-bloc-contexte` est maintenant DANS BlocContexte (le bloc est un BlocRepliable) ; le wrapper sans style disparaît ici. / EN: the `data-bloc-contexte` anchor is now INSIDE BlocContexte (the block is a BlocRepliable); the unstyled wrapper is gone. */}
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
      {/* FR : ⚠️ AJOUT (16/12/2026, lot B, B8.1 ; seuil 1 100 → 1 000 le 18/12/2026, finitions) - panneau Résultat, 2ᵉ colonne de la grille
      (≥ LARGEUR_PANNEAU) ; en dessous il se rend en barre fixée en bas (B8.2). Reçoit en `haut`
      le bloc « Score global » déménagé (B8.3). / EN: ⚠️ ADDED - Result panel, 2nd column of
      the grid (≥ LARGEUR_PANNEAU); below it renders as a bottom-fixed bar (B8.2). Receives the
      moved "Global score" block as `haut` (B8.3). */}
      <PanneauResultat
        resultat={resultat}
        hautScore={blocScoreHaut}
        hautSuite={blocScoreSuite}
        nomContexte={nomContextePanneau}
        // ⚠️ AJOUT (16/12/2026, lot B, B8.1, revue #98 ; seuil 1 100 → 1 000 le 18/12/2026) : écart simulé pour la barre du bas (< LARGEUR_PANNEAU), valeur déjà calculée (comparaisonScore.delta). / EN: simulated delta for the bottom bar (< LARGEUR_PANNEAU), already-computed value.
        ecartSimule={comparaisonScore ? comparaisonScore.delta : null}
        onOuvrirPilier={ouvrirPilierDepuisPanneau}
        onOuvrirContexte={ouvrirContexteDepuisPanneau}
      />
      </div>
      {/* FR : ⚠️ CORRIGÉ (23/12/2026, BUG-FENETRE-VUE-CACHEE) - fin du provider au terme exact du contenu masqué, avant la fermeture de son divisor. / EN: end of the provider at the exact end of the hidden content, before its wrapper closes. */}
      </VueVisibleContext.Provider>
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
      {/* FR : ⚠️ CHANGÉ (30/12/2026, ergonomie lot C3, C3-2) - la fenêtre Crédits du pied de page passe par Modale et réutilise ContenuCredits, sans changer son bouton d'ouverture.
      EN: CHANGED - the footer Credits window now uses Modale and shared ContenuCredits, without changing its opening button. */}
      {creditsOuverts && (
        <Modale titre="Crédits" largeur={480} onFermer={() => setCreditsOuverts(false)} fermerSurFond>
          <div data-credits=""><ContenuCredits /></div>
        </Modale>
      )}
      {/* FR : ⚠️ CHANGÉ (15/12/2026, lot B, B5.2) : l'interrupteur du MODE DIAGNOSTIC quitte le pied de page — il est rendu dans la rubrique Connexion de l'espace Compte (PageCompte), avec sa propre condition inchangée (propriétaire ou mode dev). / EN: the diagnostic switch leaves the footer — rendered in PageCompte's Connection rubric. */}
    </div>
    </InventairePartageProvider>
    </PrerequisContext.Provider>
  );
}
