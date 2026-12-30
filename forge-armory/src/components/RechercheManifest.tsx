import { DIAGNOSTICS_ACTIFS } from "../lib/diagnosticsArchives";
// ⚠️ CHANGÉ (16/12/2026, lot B, B11-analyseur, revue #101) - sur les BoutonEquerre de ce fichier, les réglages de taille inline (padding, minHeight, height, fontSize, border, borderRadius, background) sont retirés : la charte .fa-eq fixe la taille ; seuls les propriétés de placement (margin*, flex*, width, display, gap…) sont gardées. / EN: on this file's BoutonEquerre buttons, inline sizing (padding, minHeight, height, fontSize, border, borderRadius, background) is removed: charter .fa-eq owns the size; only layout properties are kept.
import BoutonEquerre from "./charte/BoutonEquerre";   // ⚠️ AJOUT (16/12/2026, lot B, B11-analyseur) : boutons texte de la recherche en BoutonEquerre. / EN: search text buttons as BoutonEquerre.
import MessageDefaut from "./MessageDefaut";   // ⚠️ AJOUT (16/12/2026, lot B, B7, revue #97) : bandeau FA-MAN-05 en <MessageDefaut>. / EN: FA-MAN-05 banner as <MessageDefaut>.
import { messageDeCode } from "../lib/codesDefaut";   // ⚠️ AJOUT (16/12/2026, lot B, B7, revue #97). / EN: added.
// FR : Champ de recherche dans le Manifest - trouve un objet precis par nom,
// ou tout ce qui contient un mot (nom, description, perks, aspects,
// fragments, perks d'artefact...). Charge les Manifests au démarrage selon
// l'état des caches, ou à la demande par les boutons de secours.
//
// ⚠️ AJOUT (02/08/2026) : recherche BILINGUE (français + anglais) - permet
// de croiser une source externe en anglais (ex: knowledge-base/) avec le
// Manifest. Le français reste TOUJOURS la langue d'affichage de l'appli ;
// l'anglais n'élargit que ce qu'on peut taper dans le champ de recherche.
// Charger les deux Manifests ~double le volume téléchargé la première fois
// (~200 Mo au lieu de ~100), mais chacun est mis en cache séparément.
//
// EN: Manifest search field - finds a specific item by name, or anything
// containing a word (name, description, perks, aspects, fragments,
// artifact perks...). Loads the Manifests at startup according to cache
// state, or on demand through the fallback buttons.
//
// ⚠️ ADDED (2026-08-02): BILINGUAL search (French + English) - lets you
// cross-reference an external English source (e.g. knowledge-base/) with
// the Manifest. French always REMAINS the app's display language; English
// only widens what can be typed in the search box. Loading both Manifests
// roughly doubles the first download (~200MB instead of ~100), but each is
// cached separately.

import { BlocRepliable, useBlocRepliable } from "./BlocRepliable";   // FR : AJOUT (22/11/2026, TODO §30) - encart à équerres du pack v14 (TitreCategorie n’est plus utilisé PAR CE BLOC). ⚠️ CHANGÉ (27/12/2026, C2-6c2) : le bloc porte désormais l'id « trouver-objet ». / EN: the block now uses id "trouver-objet".
import { useEffect, useRef, useState } from "react";
// FR : ⚠️ CHANGÉ (27/12/2026, ergonomie lot C2, C2-6c2, spec §2.7) : TOUTE LA RECHERCHE part dans `ExplorateurCompact.tsx` — ce fichier garde SEULEMENT le chargement des données du jeu (étapes, barre « Prêt », mise à jour auto, anglais à la demande, téléchargement, DiagnosticMobile, FA-MAN-05) et rend le bloc compact quand les données sont prêtes. / EN: ⚠️ CHANGED - the WHOLE search moved to ExplorateurCompact; this file keeps ONLY the game-data loading.
import { Database } from "sql.js";
import { assurerManifestAJour, etatCachesManifests, simulerManifestPerime, telechargerManifestsEnFichiers, DUREES_DERNIER_CHARGEMENT, enregistrerDureeEtape, maintenantMs, estAnnulation, type EtatCacheManifest } from "../lib/manifest/download";   // ⚠️ AJOUT (15/12/2026, lot B, B2.4) : estAnnulation pour distinguer une annulation d'une vraie erreur. / EN: abort detection.
// FR : ⚠️ AJOUT (05/11/2026, spec mobile-phase-0 §2.4) - sur un TÉLÉPHONE, le Manifest est chargé en FRANÇAIS SEUL (l'anglais n'y est jamais téléchargé ni proposé) ; la détection vit dans lib/appareil.ts (testable seule). / EN: on a phone the Manifest loads in French only.
import { estTelephone, largeurEcran } from "../lib/appareil";
import type { EtatManifest } from "./MessagePrerequis";   // ⚠️ AJOUT (12/12/2026, ergonomie lot A, A3) : état du Manifest remonté vers la page
import { demarrerManifests, LangueManifest } from "../lib/manifest/demarrage";   // ⚠️ AJOUT (13/10/2026, v0.4.3) : mise à jour automatique d'un Manifest PÉRIMÉ
import { creerPreparationAnglaisALaDemande, type OptionsPreparationAnglais, type PreparationAnglaisALaDemande } from "../lib/manifest/anglaisALaDemande";   // FR : ⚠️ CHANGÉ (21/12/2026, lot C1, C1-7) - fabrique conservée pour le bouton manuel et la reprise après échec, pas pour le chemin normal de démarrage. / EN: ⚠️ CHANGED - factory kept for the manual button and retry after failure, not for the normal startup path.
import { indexerManifest, diagnostiquerCorrespondances, DiagnosticCorrespondance, TABLES_RECHERCHE_PAR_DEFAUT } from "../lib/manifest/search";   // ⚠️ CHANGÉ (27/12/2026, C2-6c2) : seule la recherche restante est le DIAGNOSTIC (mode diagnostic). / EN: only the diagnostic search remains.
import { construireIndexInversePerks } from "../lib/manifest/perkSource";
import { useModeDiagnostic } from "../lib/modeDiagnostic";
import type { DestinyMembership } from "../lib/bungie/api";   // ⚠️ AJOUT (27/12/2026, C2-6c2) : transmis au bloc compact (fenêtre Détails). / EN: forwarded to the compact block.
import type { GearPiece } from "../types/build";
import ExplorateurCompact, { type DemandeRechercheForge } from "./ExplorateurCompact";   // ⚠️ AJOUT (27/12/2026, C2-6c2) : le bloc compact « Trouver un objet ». / EN: the compact block.


interface Props {
  onManifestCharge?: (dbFr: Database) => void;
  /** FR : ⚠️ AJOUT (25/12/2026, C2-4b, décision actée) - base ANGLAISE remontée à côté de `onManifestCharge`, pour la recherche en anglais de la Forge. / EN: ⚠️ ADDED - ENGLISH base reported alongside `onManifestCharge`, for the Forge's English search. */
  onBaseAnglaisChargee?: (dbEn: Database | null) => void;
  /** FR : ⚠️ AJOUT (12/12/2026, A3) - état du chargement remonté à chaque changement (prérequis des vues). / EN: loading state reported upward. */
  onEtatChargement?: (e: EtatManifest) => void;
  /** FR : ⚠️ AJOUT (12/12/2026, A3) - demande de chargement à distance : > 0 déclenche chargerManifests() si rien n'est en cours ni chargé. / EN: remote load request. */
  demandeChargement?: number;
  /** FR : ⚠️ AJOUT (15/12/2026, lot B, B2.4) - demande d'ANNULATION à distance : > 0 appelle annulerChargement() (même principe que demandeChargement). Le bouton visible arrive avec la barre « Prêt » en B4. / EN: remote cancel request (same principle as demandeChargement). */
  demandeAnnulation?: number;
  /** FR : ⚠️ AJOUT (15/12/2026, lot B, B4.2) - étapes de chargement DÉJÀ PASSÉES (libellé normalisé, sans la progression), remontées pour le détail de la barre « Prêt » (suivies de « ✓ »). / EN: steps ALREADY DONE (normalized label, no progress), reported for the "Ready" bar's details (shown with "✓"). */
  onEtapesPassees?: (etapes: string[]) => void;
  /** FR : ⚠️ CHANGÉ (27/12/2026, C2-6c2) - transmis au bloc compact « Trouver un objet » (« + Mon Build » des lignes). / EN: forwarded to the compact block. */
  onAjouterObjet?: (piece: GearPiece) => void;
  /** FR : ⚠️ AJOUT (27/12/2026, C2-6c2) - transmis au bloc compact (bouton « Forge » de la fenêtre Détails). / EN: forwarded to the compact block. */
  onOuvrirForge?: (piece: GearPiece) => void;
  /** FR : ⚠️ AJOUT (27/12/2026, C2-6c2) - transmis au bloc compact (« Lire le Lore » de la fenêtre Détails). / EN: forwarded. */
  onLireLore?: (itemHash: number, nomObjet: string) => void;
  /** FR : ⚠️ AJOUT (27/12/2026, C2-6c2) - compte connecté, transmis au bloc compact (fenêtre Détails : « Transférer vers »). / EN: signed-in account, forwarded. */
  membership?: DestinyMembership | null;
  /** FR : ⚠️ AJOUT (27/12/2026, C2-6c2) - « Voir les N résultats dans la Forge → » du bloc compact. / EN: the compact block's "See N results in the Forge" link. */
  onVoirDansForge?: (d: DemandeRechercheForge) => void;
}

export default function RechercheManifest({ onManifestCharge, onBaseAnglaisChargee, onAjouterObjet, onOuvrirForge, onLireLore, membership, onVoirDansForge, onEtatChargement, demandeChargement, demandeAnnulation, onEtapesPassees }: Props) {
  const [dbFr, setDbFr] = useState<Database | null>(null);
  const [dbEn, setDbEn] = useState<Database | null>(null);
  // FR : ⚠️ AJOUT (21/12/2026, lot C1, C1-7) - la ref permet à une recherche relancée pendant le chargement initial d'utiliser le FR qui vient d'être posé, sans attendre un nouveau rendu. / EN: ⚠️ ADDED - the ref lets a search rerun during initial loading use the just-set FR DB before the next render.
  const dbFrRef = useRef<Database | null>(null);
  dbFrRef.current = dbFr;
  const [etapeChargement, setEtapeChargement] = useState<string | null>(null);

  // FR : ⚠️ AJOUT (15/12/2026, lot B, B4.2) - étapes déjà passées : quand l'étape change, la précédente (libellé sans la progression « : x / y » / « · x / y Mo ») est archivée ; remise à zéro à chaque nouvelle demande de chargement. / EN: past steps: when the step changes, the previous one (label without progress) is archived; reset on each new load request.
  const [etapesPassees, setEtapesPassees] = useState<string[]>([]);
  const refEtapePrecedente = useRef<string | null>(null);
  useEffect(() => {
    const precedente = refEtapePrecedente.current;
    refEtapePrecedente.current = etapeChargement;
    if (precedente && precedente !== etapeChargement) {
      const base = precedente.replace(/ [:·].*$/, "").replace(/[^.…]$/, "$&…");
      setEtapesPassees((p) => (p.includes(base) ? p : [...p, base]));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [etapeChargement]);
  useEffect(() => { onEtapesPassees?.(etapesPassees); }, [etapesPassees, onEtapesPassees]);
  useEffect(() => { setEtapesPassees([]); refEtapePrecedente.current = null; }, [demandeChargement]);
  const [erreurChargement, setErreurChargement] = useState<string | null>(null);
  // FR : ⚠️ AJOUT (12/12/2026, ergonomie lot A, A3.2) - état du Manifest dérivé des états internes (primitive, pour les effets) : « pret » si chargé, sinon « en-cours », sinon « erreur », sinon « absent ».
  const etatManifest: EtatManifest["etat"] = dbFr !== null ? "pret" : etapeChargement !== null ? "en-cours" : erreurChargement !== null ? "erreur" : "absent";
  // ⚠️ AJOUT (12/12/2026, A3.2) : émission vers le parent à chaque changement (valeurs primitives, pas d'objet recréé).
  useEffect(() => {
    onEtatChargement?.({ etat: etatManifest, etape: etapeChargement, erreur: erreurChargement });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- onEtatChargement est un setter stable (setEtatManifest de la page)
  }, [etatManifest, etapeChargement, erreurChargement]);
  // ⚠️ AJOUT (12/12/2026, A3.2) : déclenchement à distance (bouton « Charger les données du jeu » d'un message de prérequis) — seulement si rien n'est en cours ni chargé, jamais au premier rendu (0/undefined).
  useEffect(() => {
    if (typeof demandeChargement === "number" && demandeChargement > 0 && etapeChargement === null && dbFr === null) {
      void chargerManifests();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- déclenché seulement par demandeChargement
  }, [demandeChargement]);
  // FR : ⚠️ AJOUT (15/12/2026, lot B, B2.4) - annulation du chargement en cours : aborte le fetch (aucune donnée partielle en cache, l'annulation arrive avant db.put) et retour à l'état « absent » SANS erreur affichée. / EN: cancel the ongoing load: aborts the fetch (nothing partial cached) and returns to "absent" with NO error shown.
  const controleurAnnulation = useRef<AbortController | null>(null);
  function annulerChargement() {
    controleurAnnulation.current?.abort();
    controleurAnnulation.current = null;
    setErreurChargement(null);
    setEtapeChargement(null);
  }
  useEffect(() => {
    if (typeof demandeAnnulation === "number" && demandeAnnulation > 0) annulerChargement();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- déclenché seulement par demandeAnnulation
  }, [demandeAnnulation]);
  // FR : ⚠️ AJOUT (13/10/2026, v0.4.3) - message de la mise à jour AUTOMATIQUE d'un Manifest périmé (annonce, réussite ou échec). / EN: ⚠️ ADDED - message of the automatic refresh of an outdated Manifest.
  const [messageMiseAJourAuto, setMessageMiseAJourAuto] = useState<string | null>(null);

  // FR : ⚠️ CHANGÉ (27/12/2026, C2-6c2) : la recherche (motCle, mode, catégorie, résultats, filtres) a été RETIRÉE — elle vit dans `ExplorateurCompact`. / EN: search removed, lives in ExplorateurCompact.
  const [texteCompact, setTexteCompact] = useState("");   // ⚠️ C2-6c2 : texte courant du bloc compact, pour le diagnostic de recherche (mode diagnostic) et la préparation EN à la première recherche.
  const modeDiagnostic = useModeDiagnostic();
  // FR : ⚠️ CHANGÉ (27/12/2026, C2-6c2) - la préparation EN « à la première recherche » suit désormais le texte du bloc compact (2 caractères minimum, comme avant). / EN: ⚠️ CHANGED - EN preparation "on first search" now follows the compact block's text. */
  const texteCompactVu = useRef("");
  texteCompactVu.current = texteCompact;
  useEffect(() => {
    if (texteCompact.trim().length >= 2) void preparerAnglaisPourRecherche();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [texteCompact]);
  // FR : ⚠️ AJOUT (05/11/2026, spec mobile-phase-0 §2.4) - détection « téléphone » : lue UNE fois au montage (elle ne change pas pendant une visite). / EN: phone detection, read once.
  const [telephone] = useState(() => estTelephone());
  const [telechargementEnCours, setTelechargementEnCours] = useState(false);
  const [messageTelechargement, setMessageTelechargement] = useState<string | null>(null);

  async function gererTelechargementManifests() {
    setTelechargementEnCours(true);
    setMessageTelechargement("Préparation...");
    try {
      const { version, fichiers } = await telechargerManifestsEnFichiers((m) => setMessageTelechargement(m));
      setMessageTelechargement(
        `✅ ${fichiers.join(" et ")} téléchargé(s) — version ${version}. ` +
          `📁 Emplacement : le dossier de téléchargements de votre navigateur ` +
          `(sous Windows, en général C:\\Users\\<votre nom>\\Downloads). ` +
          `Une page web n'a pas le droit de choisir le dossier de destination, ` +
          `c'est pour ça qu'ils ne sont pas dans les dossiers du jeu ni du projet. ` +
          `Pour les déposer directement dans le projet (dossier "manifest-local"), ` +
          `utilisez plutôt : node scripts/telecharger-manifest.mjs`
      );
    } catch (e) {
      setMessageTelechargement(`⚠️ ${(e as Error).message}`);
    } finally {
      setTelechargementEnCours(false);
    }
  }
  const [diagnosticRecherche, setDiagnosticRecherche] = useState<DiagnosticCorrespondance[] | null>(null);
  // FR : ⚠️ AJOUT (24/08/2026) - diagnostic ponctuel pour la future vitrine
  // Solo Flawless (PAS intégrée à l'appli, juste une aide au recensement).

  // FR : ⚠️ CHANGÉ (27/12/2026, C2-6c2) - le debounce et les refs de critère de la recherche sont retirés avec elle. / EN: removed with the search.
  const [anglaisEnPreparation, setAnglaisEnPreparation] = useState(false);
  // FR : ⚠️ CORRIGÉ (21/12/2026, revue PR #127, BUG-blocage-chargement) - l'état du cache EN pilote le bouton manuel indépendamment de dbEn ; « inconnu » couvre null/undefined et null signifie que la lecture n'a pas encore eu lieu. / EN: ⚠️ FIXED - EN cache state drives the manual button independently of dbEn; "inconnu" covers null/undefined and null means the read has not happened yet.
  const [etatCacheAnglais, setEtatCacheAnglais] = useState<EtatCacheManifest | "inconnu" | null>(null);
  const [echecPreparationAnglais, setEchecPreparationAnglais] = useState(false);
  const anglaisPretRef = useRef(false);
  const demandeAnglaisRef = useRef(false);
  // FR : ⚠️ AJOUT (21/12/2026, lot C1, C1-7) - pendant le chargement direct au démarrage, la première frappe ne doit pas créer une seconde préparation EN. / EN: ⚠️ ADDED - during direct startup loading, the first keystroke must not create a second EN preparation.
  const chargementLanguesRef = useRef(false);
  const preparationAnglaisRef = useRef<PreparationAnglaisALaDemande | null>(null);
  if (!preparationAnglaisRef.current) {
    preparationAnglaisRef.current = creerPreparationAnglaisALaDemande({
      telephone,
      lireEtat: async () => (await etatCachesManifests(["en"]))?.en,
      assurerAJour: async ({ signal, onProgress }) => {
        setAnglaisEnPreparation(true);
        try {
          return await assurerManifestAJour(onProgress, "en", signal);
        } catch (e) {
          setAnglaisEnPreparation(false);
          throw e;
        }
      },
      indexer: async (resultat, { signal, onProgress }) => {
        try {
          onProgress?.("Préparation de la recherche (anglais)…");
          await new Promise((r) => setTimeout(r, 0));
          const debutIndexationEn = maintenantMs();
          await indexerManifest(resultat.db, "en", resultat.version, undefined, undefined, signal);
          signal?.throwIfAborted();
          enregistrerDureeEtape("indexation (EN)", debutIndexationEn);
        } finally {
          setAnglaisEnPreparation(false);
        }
      },
    });
  }

  // FR : ⚠️ CORRIGÉ (21/12/2026, revue PR #127, BUG-blocage-chargement) - relire EN après FR chargé et après chaque tentative ; le bouton reste masqué pendant la première lecture et quand EN est en cache sans échec. / EN: ⚠️ FIXED - reread EN after FR loads and after every attempt; the button stays hidden during the first read and when EN is cached without failure.
  async function relireEtatCacheAnglais() {
    const etats = await etatCachesManifests(["en"]);
    setEtatCacheAnglais(etats?.en ?? "inconnu");
  }

  async function appelerPreparationAnglais(options: OptionsPreparationAnglais = {}) {
    try {
      return await preparationAnglaisRef.current!(options);
    } finally {
      await relireEtatCacheAnglais();
    }
  }

  useEffect(() => {
    if (!dbFr || telephone) {
      setEtatCacheAnglais(null);
      return;
    }
    void relireEtatCacheAnglais();
  }, [dbFr, telephone]);

  // FR : ⚠️ CHANGÉ (22/12/2026, lot C1, C1-7, clarification Ory) - le chargement exécute les langues demandées : FR seul ou FR+EN ; toute décision sans FR est refusée défensivement. `chargerManifests` conserve le premier chargement manuel FR+EN sur PC. / EN: ⚠️ CHANGED - loading executes requested languages: FR only or FR+EN; any decision without FR is defensively rejected. `chargerManifests` keeps the manual PC first load FR+EN.
  // FR : ⚠️ AJOUT (21/12/2026, lot C1, C1-7) - ouverture/indexation EN directe pour le démarrage et le premier chargement ; la fabrique à la demande reste réservée aux filets manuels. / EN: ⚠️ ADDED - direct EN open/indexing for startup and first load; the on-demand factory remains reserved for manual fallbacks.
  async function ouvrirEtIndexerAnglais(controleur: AbortController): Promise<Database> {
    const resultatEn = await assurerManifestAJour((etape) => setEtapeChargement(etape), "en", controleur.signal);
    controleur.signal.throwIfAborted();
    setEtapeChargement("Préparation de la recherche (anglais)…");
    await new Promise((r) => setTimeout(r, 0));
    const debutIndexationEn = maintenantMs();
    await indexerManifest(resultatEn.db, "en", resultatEn.version, undefined, undefined, controleur.signal);
    controleur.signal.throwIfAborted();
    enregistrerDureeEtape("indexation (EN)", debutIndexationEn);
    return resultatEn.db;
  }

  async function finaliserAnglaisDirect(controleur: AbortController): Promise<void> {
    const baseEn = await ouvrirEtIndexerAnglais(controleur);
    controleur.signal.throwIfAborted();
    anglaisPretRef.current = true;
    setEchecPreparationAnglais(false);
    setDbEn(baseEn);
    onBaseAnglaisChargee?.(baseEn);   // ⚠️ AJOUT (25/12/2026, C2-4b) : la base EN remonte à la Forge
    await relireEtatCacheAnglais().catch(() => {});
  }

  async function chargerLangues(langues: LangueManifest[]): Promise<boolean> {
    setErreurChargement(null);
    // ⚠️ AJOUT (15/12/2026, lot B, B2.4) : contrôleur d'annulation, transmis à assurerManifestAJour (fetch). / EN: abort controller, forwarded to assurerManifestAJour (fetch).
    const controleur = new AbortController();
    controleurAnnulation.current = controleur;
    chargementLanguesRef.current = true;
    let frCharge = false;
    let anglaisTente = false;
    try {
      // FR : ⚠️ CHANGÉ (22/12/2026, lot C1, C1-7, clarification Ory) - `decider` ne produit plus de décision sans FR ; cette garde défensive ne charge rien et renvoie false si un appelant anormal en fournit une. / EN: ⚠️ CHANGED - `decider` no longer produces a decision without FR; this defensive guard loads nothing and returns false if an abnormal caller supplies one.
      if (!langues.includes("fr")) {
        setEtapeChargement(null);
        return false;
      }
      const resultatFr = await assurerManifestAJour((etape) => setEtapeChargement(etape), "fr", controleur.signal);
      controleur.signal.throwIfAborted();   // ⚠️ AJOUT (15/12/2026, lot B, B2.4, revue #92) : après chaque chargement. / EN: after each load.
      const baseFr = resultatFr.db;
      // ⚠️ CHANGÉ (15/12/2026, lot B, B2.2) : étapes en français simple. / EN: plain French steps.
      setEtapeChargement("Préparation de la recherche (français)…");
      await new Promise((r) => setTimeout(r, 0)); // laisse React afficher le message avant le travail bloquant
      // FR : ⚠️ durée d'indexation (spec mobile-phase-0 §2.5), relevée avec les autres étapes (lib/manifest/download.ts). / EN: indexing duration.
      const debutIndexationFr = maintenantMs();
      // FR : ⚠️ (14/11/2026, retour de test mobile) - progression PAR TABLE : sur téléphone, l'indexation prend des minutes ; le message doit AVANCER (« 12/25 ») au lieu de figer l'onglet. / EN: per-table progress.
      // ⚠️ CHANGÉ (15/12/2026, lot B, B2.2) : plus de nom de table Bungie à l'écran. / EN: no Bungie table name on screen anymore.
      // ⚠️ CHANGÉ (15/12/2026, lot B, B2.4, revue #92) : le signal est passé à indexerManifest, testé entre deux tables. / EN: signal passed to indexerManifest, checked between tables.
      await indexerManifest(baseFr, "fr", resultatFr.version, TABLES_RECHERCHE_PAR_DEFAUT, (p) =>
        setEtapeChargement(`Préparation de la recherche (français) : ${p.fait} / ${p.total}`), controleur.signal
      );
      controleur.signal.throwIfAborted();   // ⚠️ AJOUT (15/12/2026, lot B, B2.4, revue #92) : après l'indexation. / EN: after indexing.
      enregistrerDureeEtape("indexation (FR)", debutIndexationFr);
      // FR : ⚠️ AJOUT (03/08/2026) - construit l'index inversé perk ->
      // équipements ici, une seule fois, pour savoir sur quel objet se
      // trouve une perk trouvée en recherche (demande utilisateur :
      // "je trouve Visage redouté mais pas de lien vers l'objet").
      // EN: ⚠️ ADDED (2026-08-03) - builds the perk -> gear reverse index
      // here, once, to know which item a perk found in search belongs to
      // (user request: "I find Visage of Dread but no link to the item").
      controleur.signal.throwIfAborted();   // ⚠️ AJOUT (15/12/2026, lot B, B2.4, revue #92) : avant l'étape des perks. / EN: before the perks step.
      // ⚠️ CHANGÉ (15/12/2026, lot B, B2.2) : « Préparation des perks ». / EN: plain French step.
      setEtapeChargement("Préparation des perks…");
      await new Promise((r) => setTimeout(r, 0));
      const debutIndexationPerks = maintenantMs();
      // FR : ⚠️ (14/11/2026) - progression de l'étape la PLUS LOURDE (parcours de ~100 000 objets) : pourcentage affiché, onglet gardé réactif par tranches. / EN: percentage progress for the heaviest step.
      await construireIndexInversePerks(baseFr, "fr", resultatFr.version, (p) =>
        setEtapeChargement(
          p.total > 0
            ? `Préparation des perks : ${Math.floor((p.fait / p.total) * 100)} %`
            : `Préparation des perks… ${p.fait} objets`
        )
      );
      enregistrerDureeEtape("indexation des perks (FR)", debutIndexationPerks);
      controleur.signal.throwIfAborted();   // ⚠️ AJOUT (15/12/2026, lot B, B2.4, revue #92) : SURTOUT avant de poser dbFr / onManifestCharge — une annulation à ce moment finit en « absent », l'étape ne réapparaît pas. / EN: especially before setDbFr / onManifestCharge — a cancel here ends in "absent", the step does not reappear.
      setDbFr(baseFr);
      dbFrRef.current = baseFr;
      onManifestCharge?.(baseFr);
      frCharge = true;

      if (langues.includes("en") && !telephone && !anglaisPretRef.current) {
        controleur.signal.throwIfAborted();   // ⚠️ AJOUT (15/12/2026, lot B, B2.4, revue #92) : avant l'anglais. / EN: before English.
        anglaisTente = true;
        // FR : ⚠️ CHANGÉ (21/12/2026, lot C1, C1-7) - après le bloc FR, le chemin FR+EN ouvre directement EN ; la fabrique à la demande n'est pas consommée. / EN: ⚠️ CHANGED - after the FR block, the FR+EN path opens EN directly and does not consume the on-demand factory.
        await finaliserAnglaisDirect(controleur);
      }

      setEtapeChargement(null);
      return true;
    } catch (e) {
      // ⚠️ CHANGÉ (15/12/2026, lot B, B2.4) : une ANNULATION n'est pas une erreur — retour à « absent », erreurChargement = null. / EN: a cancel is not an error — back to "absent", erreurChargement = null.
      const annulation = estAnnulation(controleur.signal, e);
      if (anglaisTente && !annulation) setEchecPreparationAnglais(true);
      if (annulation) setErreurChargement(null);
      // FR : ⚠️ CHANGÉ (21/12/2026, lot C1, C1-7) - si FR est déjà posé, une panne EN reste silencieuse : ligne FR seule, bouton de reprise, aucun code FA-. / EN: ⚠️ CHANGED - if FR is already set, an EN failure stays silent: French-only line, retry button, no FA code.
      else if (!frCharge) setErreurChargement((e as Error).message);
      setEtapeChargement(null);
      if (anglaisTente) await relireEtatCacheAnglais().catch(() => {});
      return false;
    } finally {
      chargementLanguesRef.current = false;
      setAnglaisEnPreparation(false);
      if (controleurAnnulation.current === controleur) controleurAnnulation.current = null;
    }
  }

  async function chargerManifests() {
    // FR : ⚠️ CHANGÉ (05/11/2026, spec mobile-phase-0 §2.4) - sur TÉLÉPHONE, le bouton « Charger le Manifest » télécharge le FRANÇAIS SEUL (~100 Mo) ; l'anglais n'y est jamais proposé. Sur PC : FR + EN seulement quand rien n'est encore chargé. / EN: on a phone the button loads French only; on PC, FR+EN only when nothing is loaded yet.
    await chargerLangues(telephone ? ["fr"] : ["fr", "en"]);
    // FR : ⚠️ AJOUT (19/10/2026, chantier « saisons et sources ») - la passe de vérification de péremption couvre AUSSI les tables de sources : `node data/rebuild-source-filters.ts --check` compare le source-filters.json EMBARQUÉ à l'état actuel de d2-additional-info ; s'il est périmé, un AVERTISSEMENT s'affiche (comme l'alerte de péremption du Manifest), jamais un blocage — la régénération se fait côté développement. / EN: the staleness pass also checks the shipped source tables; a warning, never a blocker.
    try {
      const r = await fetch("https://api.github.com/repos/DestinyItemManager/d2-additional-info/commits?per_page=1").then((re) => re.ok ? re.json() : null);
      if (Array.isArray(r) && r[0]?.sha) {
        const dernierShaConnu = localStorage.getItem("d2ba.d2ai.dernierSha");
        if (dernierShaConnu && dernierShaConnu !== r[0].sha) setMessageMiseAJourAuto((m) => `${m ? m + " " : ""}⚠️ Les données de SAISONS et SOURCES (d2-additional-info) ont peut-être changé en amont : relancez \`node data/rebuild-source-filters.ts\` côté développement pour mettre à jour \`source-filters.json\`.`);
        localStorage.setItem("d2ba.d2ai.dernierSha", r[0].sha);
      }
    } catch { /* hors ligne : aucune vérification, aucune erreur */ }
  }

  // FR : ⚠️ CORRIGÉ (21/12/2026, BUG-blocage-chargement) - à la première recherche, préparer EN sans bloquer les résultats FR ; au succès, relancer avec le DERNIER texte/mode/catégorie et la base nouvellement prête. / EN: ⚠️ FIXED - on first search, prepare EN without blocking FR results; on success, rerun with the LATEST text/mode/category and the newly ready DB.
  async function preparerAnglaisPourRecherche() {
    if (telephone || anglaisPretRef.current || demandeAnglaisRef.current || chargementLanguesRef.current) return;
    demandeAnglaisRef.current = true;
    const controleur = new AbortController();
    if (!controleurAnnulation.current) controleurAnnulation.current = controleur;
    try {
      const baseEn = await appelerPreparationAnglais({ signal: controleur.signal });
      controleur.signal.throwIfAborted();
      if (!baseEn) return;
      anglaisPretRef.current = true;
      setEchecPreparationAnglais(false);
      setDbEn(baseEn);
      onBaseAnglaisChargee?.(baseEn);   // ⚠️ AJOUT (25/12/2026, C2-4b) : la base EN remonte à la Forge (et au bloc compact)
      // ⚠️ CHANGÉ (27/12/2026, C2-6c2) : plus de relance de recherche ici — le bloc compact relit dbEn à son prochain rendu.
    } catch (e) {
      if (!estAnnulation(controleur.signal, e)) setEchecPreparationAnglais(true);
    } finally {
      setAnglaisEnPreparation(false);
      demandeAnglaisRef.current = false;
      if (controleurAnnulation.current === controleur) controleurAnnulation.current = null;
    }
  }

  // FR : ⚠️ CORRIGÉ (21/12/2026, revue PR #127, BUG-blocage-chargement) - quand FR est déjà chargé, le bouton manuel force UNIQUEMENT la préparation EN, puis relance le critère courant ; jamais chargerLangues ni une réouverture FR. / EN: ⚠️ FIXED - when FR is already loaded, the manual button forces ONLY EN preparation, then reruns the current criterion; never chargerLangues or an FR reopening.
  async function ajouterAnglais() {
    if (telephone || anglaisPretRef.current || demandeAnglaisRef.current || chargementLanguesRef.current) return;
    demandeAnglaisRef.current = true;
    const controleur = new AbortController();
    controleurAnnulation.current = controleur;
    setAnglaisEnPreparation(true);
    setEtapeChargement("Préparation de l'anglais…");
    try {
      const baseEn = await appelerPreparationAnglais({
        forcer: true,
        signal: controleur.signal,
        onProgress: (etape) => setEtapeChargement(etape),
      });
      controleur.signal.throwIfAborted();
      if (!baseEn) return;
      anglaisPretRef.current = true;
      setEchecPreparationAnglais(false);
      setDbEn(baseEn);
      onBaseAnglaisChargee?.(baseEn);   // ⚠️ AJOUT (25/12/2026, C2-4b) : la base EN remonte à la Forge (et au bloc compact)
    } catch (e) {
      if (!estAnnulation(controleur.signal, e)) setEchecPreparationAnglais(true);
    } finally {
      setEtapeChargement(null);
      setAnglaisEnPreparation(false);
      demandeAnglaisRef.current = false;
      if (controleurAnnulation.current === controleur) controleurAnnulation.current = null;
    }
  }

  // FR : ⚠️ CHANGÉ (22/12/2026, lot C1, C1-7, clarification Ory) - `demarrerManifests` suit la décision FR/EN de `decider` : FR+EN en cache sur PC, FR depuis le cache puis EN si FR est à jour et EN absent, FR seul sur téléphone ; le verrou conserve la protection contre le double lancement en mode strict React. / EN: ⚠️ CHANGED - `demarrerManifests` follows `decider`: cached FR+EN on PC, cached FR then EN when FR is current and EN absent, FR only on phones; the ref still prevents double startup in React strict mode.
  const verificationDemarrageFaite = useRef(false);
  useEffect(() => {
    if (verificationDemarrageFaite.current) return;
    verificationDemarrageFaite.current = true;
    (async () => {
      // ⚠️ CHANGÉ (15/12/2026, lot B, B2.2) : « Vérification des données du jeu… ». / EN: plain French step.
      setEtapeChargement("Vérification des données du jeu…");
      const decision = await demarrerManifests({
        lireEtat: () => etatCachesManifests(["fr", "en"]),
        charger: (langues) => chargerLangues(langues),
        annoncer: setMessageMiseAJourAuto,
      }, telephone);   // FR : ⚠️ spec mobile-phase-0 §2.4 : sur téléphone, le chargement automatique n'exige que le FRANÇAIS à jour. / EN: on a phone only French needs to be current.
      if (decision.action === "rien") setEtapeChargement(null);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    // FR : ⚠️ CHANGÉ (07/10/2026, v0.3.17) - le bloc « Recherche dans le Manifest » n'est PAS repliable (retour de l'utilisateur sur la 0.3.16) : retour à un bloc fixe (<div> + <h3>) avec la version SANS losange + / − du titre. L'essai de la 0.3.16 (bloc repliable) est abandonné.
    // EN: ⚠️ CHANGED - this block is NOT collapsible (user feedback): back to a fixed block with the no-diamond title.
    // FR : ⚠️ CHANGÉ (30/12/2026, ergonomie lot C3, C3-3) - le « ? » du bloc ouvre le lexique « Étiquettes de recherche ».
    // EN: the block's "?" opens the "Étiquettes de recherche" glossary entry, with no other block change.
    <BlocRepliable id="trouver-objet" {...useBlocRepliable("trouver-objet")} aide={{ lexique: "etiquettes-recherche" }}>   {/* ⚠️ CHANGÉ (27/12/2026, C2-6c2) : le bloc « Recherche dans le Manifest » devient « Trouver un objet » (id "trouver-objet" ; l'id "manifest" reste dans BLOCS_REPLIABLES, Article X). */}
      {/* FR : CHANGÉ (22/11/2026, chantier draft-encarts-equerres, TODO §30) - le bloc FIXE pilier-carte devient un BlocRepliable du pack v14 (encart à équerres, titre rendu PAR le composant — les SVG repliables du Manifest existent dans le pack ; l’historique « non repliable » de la v0.3.17 est supersédé par la décision utilisateur du 22/11 : TOUS les blocs). Ouvert par défaut, comme avant. Les boutons de diagnostic DEV et le statut de chargement passent DU titre au corps, EN PREMIÈRE LIGNE.
      EN: the fixed card becomes a v14 pack BlocRepliable (open by default as before); dev buttons and loading status move to the top of the body. */}
      <div data-actions-bloc="" style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap", margin: "0 0 0.6rem" }}>
        <span style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem" }}>
        {/* FR : ⚠️ AJOUT (04/08/2026) - bouton de débogage réservé au
        mode DÉVELOPPEMENT : import.meta.env.DEV vaut true avec
        `npm run dev` et false dans un build de production, donc les
        invités ne le verront jamais. Demande explicite de
        l'utilisateur. */}
        {import.meta.env.DEV && (
          <button
            onClick={gererTelechargementManifests}
            disabled={telechargementEnCours}
            title="Télécharge les Manifests FR et EN comme fichiers .sqlite (mode développement uniquement)"
            style={{ fontSize: "0.7rem", fontWeight: 400 }}
          >
            {telechargementEnCours && <span className="indicateur-chargement" />}
            {telechargementEnCours ? "Téléchargement..." : "⬇ Manifests FR+EN (dev)"}
          </button>
        )}
        {/* FR : ⚠️ AJOUT (13/10/2026, v0.4.3) - OUTIL DE TEST, mode DÉVELOPPEMENT seulement (jamais dans le logiciel installé) : marque le cache comme périmé ; au prochain démarrage (Ctrl+F5) la mise à jour automatique se déclenche pour de bon, sans attendre une vraie nouvelle version de Bungie. / EN: ⚠️ ADDED - dev-only test tool. */}
        {import.meta.env.DEV && (
          <button
            onClick={async () => {
              const marquees = await simulerManifestPerime(["fr", "en"]);
              setMessageMiseAJourAuto(
                marquees.length > 0
                  ? `🧪 Cache marqué périmé (${marquees.map((l) => l.toUpperCase()).join(" et ")}) : recharge la page (Ctrl+F5) pour voir la mise à jour automatique.`
                  : "🧪 Aucun Manifest en cache à marquer : charge d'abord le Manifest."
              );
            }}
            title="Mode développement : fait croire à l'appli que son Manifest est périmé, pour essayer la mise à jour automatique au prochain démarrage"
            style={{ fontSize: "0.7rem", fontWeight: 400 }}
          >
            🧪 Manifest périmé (test)
          </button>
        )}
        {/* FR : ⚠️ CHANGÉ (29/12/2026, ergonomie lot C2, C2-14) - quand les DEUX langues sont prêtes, plus de « ✅ FR + EN chargés » : rien n'est rendu (pas de ligne vide). Les autres cas sont identiques (« ✅ FR chargé », « ◯ non chargé »). / EN: ⚠️ CHANGED - when BOTH languages are ready, no more "✅ FR + EN loaded": nothing rendered (no empty line). Other cases identical. */}
        {dbFr ? (dbEn ? null : "✅ FR chargé") : "◯ non chargé"}
        </span>
      </div>

      {/* FR : message de suivi du téléchargement, avec l'emplacement réel
      des fichiers - le navigateur n'a pas le droit de choisir le dossier,
      d'où la précision (l'utilisateur les cherchait dans les dossiers du
      jeu). */}
      {messageTelechargement && (
        <p style={{ fontSize: "0.8rem", color: "var(--fa-texte-2)", background: "#1c2029", border: "1px solid #2a2e38", borderRadius: 6, padding: "0.5rem 0.75rem" }}>
          {messageTelechargement}
        </p>
      )}

      {/* FR : ⚠️ AJOUT (13/10/2026, v0.4.3) - annonce, réussite ou échec de la mise à jour AUTOMATIQUE d'un Manifest périmé. / EN: ⚠️ ADDED */}
      {messageMiseAJourAuto && (
        messageMiseAJourAuto.startsWith(messageDeCode("FA-MAN-05")) ? (
          // FR : ⚠️ CHANGÉ (16/12/2026, lot B, B7, revue #97, demande d'Ory) : le bandeau « en cours » est un <MessageDefaut code="FA-MAN-05"> (role="status") ; la précision de langue/taille va dans `detail`, pas dans le message. / EN: the in-progress banner is a FA-MAN-05 <MessageDefaut>; language/size go into `detail`.
          <div data-maj-auto-manifest="">
            <MessageDefaut code="FA-MAN-05" detail={messageMiseAJourAuto} />
          </div>
        ) : (
        <p role="status" data-maj-auto-manifest="" style={{ fontSize: "0.8rem", color: "var(--fa-texte-2)", background: "#1c2029", border: "1px solid #2a2e38", borderRadius: 6, padding: "0.5rem 0.75rem" }}>
          {messageMiseAJourAuto}
        </p>
        )
      )}

      {!dbFr && (
        <>
          <p>
            {/* FR : ⚠️ CHANGÉ (27/12/2026, C2-6c2, spec §2.7) - texte d'explication remplacé, au caractère près (vouvoiement du 11/12). / EN: ⚠️ CHANGED - new explanation text, verbatim. */}
            {telephone ? (
              <>Chargez les données du jeu de Bungie en français (armes, armures, perks…) : environ 100 Mo la première fois. Elles sont ensuite relues depuis le cache à chaque démarrage, et mises à jour automatiquement quand Bungie publie une nouvelle version. Sur téléphone, seule la recherche en français est disponible.</>
            ) : (
              <>Chargez les données du jeu de Bungie en français et en anglais (armes, armures, perks…) : environ 200 Mo la première fois. Elles sont ensuite relues depuis le cache à chaque démarrage, et mises à jour automatiquement quand Bungie publie une nouvelle version (environ 100 Mo par langue). Vous pourrez chercher dans les deux langues ; l'appli reste affichée en français.</>
            )}
          </p>
          <BoutonEquerre onClick={chargerManifests} disabled={!!etapeChargement}>   {/* ⚠️ CHANGÉ (16/12/2026, lot B, B11-analyseur) - bouton texte → BoutonEquerre (règle 2). */}
            {etapeChargement && <span className="indicateur-chargement" />}
            {etapeChargement ?? (telephone ? "Charger les données du jeu (français, environ 100 Mo)" : "Charger les données du jeu (FR + EN)")}   {/* ⚠️ CHANGÉ (16/12/2026, lot B, B11-reste, décision d'Ory du 16/12) : « Charger le Manifest » → « Charger les données du jeu » (même vocabulaire que B2). Rien d'autre changé dans ce fichier. */}
          </BoutonEquerre>
          {erreurChargement && <p style={{ color: "#e08080" }}>⚠️ {erreurChargement}</p>}
        </>
      )}

      {/* FR : ⚠️ AJOUT (05/11/2026, spec mobile-phase-0 §2.5) - DIAGNOSTIC MOBILE,
          visible uniquement en MODE DIAGNOSTIC (réservé au propriétaire, voir
          lib/proprietaire.ts) : mémoire, stockage, largeur d'écran et durées de
          chaque étape du dernier chargement du Manifest, avec un bouton
          « Copier » pour coller le relevé dans la conversation. / EN: mobile
          diagnostic, diagnostic mode only. */}
      {modeDiagnostic && DIAGNOSTICS_ACTIFS.diagnosticMobile && <DiagnosticMobile telephone={telephone} />}

      {dbFr && (
        <>
          {/* FR : ⚠️ CORRIGÉ (21/12/2026, BUG-blocage-chargement) - texte de préparation pendant l'ouverture/indexation EN, puis ligne bilingue ; absent, inconnu ou échec → ligne FR seule. / EN: ⚠️ FIXED - preparation text during EN open/indexing, then bilingual line; absent, unknown or failure → French-only line. */}
          {/* FR : ⚠️ CHANGÉ (29/12/2026, ergonomie lot C2, C2-14) - « Recherche bilingue active… » n'est plus affiché quand EN est prêt : le paragraphe entier n'est pas rendu (pas de ligne vide). FR seul : « Préparation de l'anglais… » / « Données du jeu en anglais non chargées… » inchangés. / EN: ⚠️ CHANGED - the "bilingual search active…" line is no longer shown when EN is ready: the whole paragraph is not rendered. French-only cases unchanged. */}
          {!dbEn && (
          <p style={{ fontSize: "0.75rem", color: "#9a968a", margin: "0 0 0.5rem" }}>
            {anglaisEnPreparation
              ? "Préparation de l'anglais… la recherche en anglais s'ajoutera dans quelques secondes."
              : "Données du jeu en anglais non chargées — recherche en français uniquement pour l'instant."}
          </p>
          )}
          {!telephone && !dbEn && (etatCacheAnglais === "absent" || etatCacheAnglais === "inconnu" || echecPreparationAnglais) && (
            // FR : ⚠️ CORRIGÉ (21/12/2026, revue PR #127, BUG-blocage-chargement, décision Ory) - bouton EN seul visible seulement si EN absent/inconnu ou après échec ; masqué si EN est en cache, car la première recherche le prépare. / EN: ⚠️ FIXED (Ory decision) - EN-only button shown only when EN is absent/unknown or after failure; hidden when EN is cached because the first search prepares it.
            <BoutonEquerre onClick={ajouterAnglais} disabled={!!etapeChargement || anglaisEnPreparation} style={{ margin: "0 0 0.5rem" }}>
              {etapeChargement && <span className="indicateur-chargement" />}
              {etapeChargement ?? "Ajouter l'anglais à la recherche (environ 100 Mo)"}
            </BoutonEquerre>
          )}
          {/* FR : ⚠️ CHANGÉ (27/12/2026, ergonomie lot C2, C2-6c2, spec §2.7) - données prêtes : le bloc compact « Trouver un objet » (mêmes hooks que la Forge, C2-6c1). La recherche du Manifest (champ, catégories, filtres, liste, « + Ajouter », « Aller à ») est RETIRÉE. / EN: ⚠️ CHANGED - data ready: the compact block. The Manifest search is REMOVED. */}
          <ExplorateurCompact db={dbFr} dbEn={dbEn} membership={membership} onAjouterObjet={onAjouterObjet} onOuvrirForge={onOuvrirForge} onLireLore={onLireLore} onVoirDansForge={onVoirDansForge} onTexteVu={setTexteCompact} />
          {/* FR : ⚠️ CHANGÉ (27/12/2026, C2-6c2) - le diagnostic de recherche (`DiagnosticCorrespondance`) RESTE dans le bloc, visible seulement en MODE DIAGNOSTIC (spec §2.7) ; il diagnostique le texte courant du bloc compact. / EN: ⚠️ CHANGED - the search diagnostic stays in the block, diagnostic mode only; it diagnoses the compact block's current text. */}
          {modeDiagnostic && DIAGNOSTICS_ACTIFS.diagnosticCheminsJson && (
            <button
              onClick={() => {
                if (!texteCompact.trim()) return;
                setDiagnosticRecherche(diagnostiquerCorrespondances(dbFr, texteCompact, dbEn));
              }}
              style={{ fontSize: "0.75rem", marginTop: "0.5rem" }}
            >
              🔍 Diagnostic (dev)
            </button>
          )}
          {modeDiagnostic && diagnosticRecherche && (
            <div style={{ margin: "0.5rem 0", border: "1px solid #2a2e38", borderRadius: 6, padding: "0.5rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.4rem" }}>
                <strong style={{ fontSize: "0.8rem" }}>
                  🔍 {diagnosticRecherche.length} correspondance(s) — chemin JSON exact
                  {(() => {
                    const objets = new Map<string, boolean>();
                    for (const d of diagnosticRecherche) objets.set(`${d.langue}-${d.table}-${d.hash}`, d.affiche);
                    const affiches = [...objets.values()].filter(Boolean).length;
                    return ` · ${affiches} objet(s) affiché(s) dans la recherche sur ${objets.size} trouvé(s)`;
                  })()}
                </strong>
                <button onClick={() => setDiagnosticRecherche(null)} style={{ fontSize: "0.75rem" , minHeight: "1.5rem"}}>
                  fermer
                </button>
              </div>
              <pre style={{ whiteSpace: "pre-wrap", fontSize: "0.75rem", background: "#0d0f14", border: "1px solid #2a2e38", borderRadius: 6, padding: "0.5rem", maxHeight: "400px", overflow: "auto" }}>
                {diagnosticRecherche.length === 0
                  ? "Aucune correspondance."
                  : diagnosticRecherche
                      .map(
                        (d) =>
                          `[${d.langue}] ${d.table} | hash ${d.hash} | "${d.nomAffiche}"\n  ${d.verdict}\n  chemin : ${d.cheminJson}\n  extrait : ${d.extrait}\n`
                      )
                      .join("\n")}
              </pre>
            </div>
          )}
        </>
      )}
    </BlocRepliable>
  );
}

// FR : ⚠️ AJOUT (05/11/2026, spec mobile-phase-0 §2.5) - DIAGNOSTIC MOBILE
// (provisoire, chantier de mise en ligne) : mesure si le téléphone tient la
// charge du Manifest. Affiché uniquement en MODE DIAGNOSTIC (lui-même
// réservé au compte du propriétaire, lib/proprietaire.ts) dans le bloc
// Manifest. Relevé : détection téléphone + largeur d'écran, mémoire annoncée
// par le navigateur (deviceMemory, Chrome ; « inconnue » sous Firefox qui ne
// la fournit pas), stockage utilisé/disponible et persistance, durées de
// chaque étape du dernier chargement (lib/manifest/download.ts), et un
// bouton « Copier » qui met tout en texte pour le coller dans la conversation.
// EN: ⚠️ ADDED - mobile diagnostic (diagnostic mode only): memory, storage,
// screen width and per-step load durations, with a Copy button.
function DiagnosticMobile({ telephone }: { telephone: boolean }) {
  const [stockage, setStockage] = useState<{ usageMo: number | null; quotaMo: number | null; persistant: boolean | null } | null>(null);
  const [copie, setCopie] = useState<string | null>(null);

  useEffect(() => {
    let annule = false;
    (async () => {
      try {
        const nav = navigator as Navigator & { storage?: { estimate: () => Promise<{ usage?: number; quota?: number }>; persisted: () => Promise<boolean> } };
        const estimation = await nav.storage?.estimate?.();
        const persistant = await nav.storage?.persisted?.().catch(() => null);
        if (!annule) {
          setStockage({
            usageMo: typeof estimation?.usage === "number" ? Math.round(estimation.usage / 1048576) : null,
            quotaMo: typeof estimation?.quota === "number" ? Math.round(estimation.quota / 1048576) : null,
            persistant: persistant ?? null,
          });
        }
      } catch {
        if (!annule) setStockage({ usageMo: null, quotaMo: null, persistant: null });
      }
    })();
    return () => { annule = true; };
  }, []);

  const memoireGo = typeof navigator !== "undefined" ? (navigator as Navigator & { deviceMemory?: number }).deviceMemory : undefined;
  const durees = Object.entries(DUREES_DERNIER_CHARGEMENT);
  const lignes: string[] = [
    `téléphone détecté : ${telephone ? "oui" : "non"} (largeur d'écran : ${largeurEcran()} px)`,
    `mémoire annoncée : ${typeof memoireGo === "number" ? `${memoireGo} Go` : "inconnue (non fournie par ce navigateur)"}`,
    stockage
      ? `stockage du site : ${stockage.usageMo !== null ? `${stockage.usageMo} Mo utilisés` : "usage inconnu"} / ${stockage.quotaMo !== null ? `${stockage.quotaMo} Mo disponibles` : "quota inconnu"} — persistant : ${stockage.persistant === null ? "inconnu" : stockage.persistant ? "oui" : "non"}`
      : "stockage du site : indisponible",
    ...durees.map(([etape, ms]) => `durée « ${etape} » : ${(ms / 1000).toFixed(1)} s`),
  ];
  const texte = `Diagnostic mobile Forge Armory — ${new Date().toISOString()}\n${lignes.join("\n")}`;

  return (
    <div data-diagnostic-mobile="" style={{ fontSize: "0.75rem", color: "var(--fa-texte-2)", background: "#1c2029", border: "1px solid #2a2e38", borderRadius: 6, padding: "0.5rem 0.75rem", margin: "0.5rem 0" }}>
      <strong>Diagnostic mobile (relevé de mesure, phase 0)</strong>
      <ul style={{ margin: "0.25rem 0", paddingLeft: "1.1rem" }}>
        {lignes.map((l) => (<li key={l}>{l}</li>))}
      </ul>
      <button
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(texte);
            setCopie("✅ Relevé copié — collez-le dans la conversation.");
          } catch {
            setCopie("⚠️ Copie impossible : sélectionnez le texte ci-dessus manuellement.");
          }
        }}
        style={{ fontSize: "0.75rem" }}
      >
        Copier le relevé
      </button>
      {copie && <span style={{ marginLeft: "0.5rem" }}>{copie}</span>}
    </div>
  );
}
