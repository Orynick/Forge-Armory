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

import { BlocRepliable, useBlocRepliable } from "./BlocRepliable";   // FR : AJOUT (22/11/2026, TODO §30) - encart à équerres du pack v14 (TitreCategorie n’est plus utilisé PAR CE BLOC).
import { useEffect, useMemo, useRef, useState } from "react";
import { obtenirElementFiltre, ELEMENTS_FILTRE, ElementFiltre } from "../lib/manifest/doctrine";   // ⚠️ AJOUT (12/10/2026, v0.4.0) : filtre d'élément
import { LIBELLES_ELEMENT_FR } from "../data/libellesElements";
import { Database } from "sql.js";
import { assurerManifestAJour, etatCachesManifests, simulerManifestPerime, telechargerManifestsEnFichiers, DUREES_DERNIER_CHARGEMENT, enregistrerDureeEtape, maintenantMs, estAnnulation, type EtatCacheManifest } from "../lib/manifest/download";   // ⚠️ AJOUT (15/12/2026, lot B, B2.4) : estAnnulation pour distinguer une annulation d'une vraie erreur. / EN: abort detection.
// FR : ⚠️ AJOUT (05/11/2026, spec mobile-phase-0 §2.4) - sur un TÉLÉPHONE, le Manifest est chargé en FRANÇAIS SEUL (l'anglais n'y est jamais téléchargé ni proposé) ; la détection vit dans lib/appareil.ts (testable seule). / EN: on a phone the Manifest loads in French only.
import { estTelephone, largeurEcran } from "../lib/appareil";
import type { EtatManifest } from "./MessagePrerequis";   // ⚠️ AJOUT (12/12/2026, ergonomie lot A, A3) : état du Manifest remonté vers la page
import { demarrerManifests, LangueManifest } from "../lib/manifest/demarrage";   // ⚠️ AJOUT (13/10/2026, v0.4.3) : mise à jour automatique d'un Manifest PÉRIMÉ
import { creerPreparationAnglaisALaDemande, type OptionsPreparationAnglais, type PreparationAnglaisALaDemande } from "../lib/manifest/anglaisALaDemande";   // FR : ⚠️ CHANGÉ (21/12/2026, lot C1, C1-7) - fabrique conservée pour le bouton manuel et la reprise après échec, pas pour le chemin normal de démarrage. / EN: ⚠️ CHANGED - factory kept for the manual button and retry after failure, not for the normal startup path.
import { rechercherBilingue, indexerManifest, ModeRecherche, ResultatRechercheBilingue, CategorieResultat, diagnostiquerCorrespondances, DiagnosticCorrespondance, TABLES_RECHERCHE_PAR_DEFAUT } from "../lib/manifest/search";
// FR : ⚠️ AJOUT (19/10/2026, chantier « saisons et sources ») - la catégorie de SOURCE d'un objet (d2-additional-info, MIT) affichée à côté de la chaîne brute, et le filtre `source:`.
import { sourceObjetParHash, jointureSource } from "../data/sourceObjet";
import { saisonParNumero, saisonDeLObjet } from "../data/saisons";   // ⚠️ AJOUT (19/10/2026) : saison de sortie en clair (secours du nom + dates)
import { obtenirSaisonObjet } from "../lib/manifest/saison";   // ⚠️ AJOUT (19/10/2026) : seasonHash/filigrane → numéro
import { SOURCE_FILTER_SUGGESTIONS, matchesSourceFilter } from "../data/sourceFilter";
import { construireIndexInversePerks, obtenirIndexInversePerksEnCache, ObjetParent } from "../lib/manifest/perkSource";
import { obtenirSource, obtenirAntiChampion, obtenirTypeMunition, obtenirCategoriesObjet, raccourcirNom } from "../lib/manifest/doctrine";
import IconeAntiChampion, { TypeChampion } from "./icones/IconeAntiChampion";
import IconeClasse from "./icones/IconeClasse";
import IconeSlotArmure from "./icones/IconeSlotArmure";
import IconeTypeArme from "./icones/IconeTypeArme";
import { obtenirSecoursTypeArme } from "../lib/manifest/typeArmeSecours";
import ListeResultatsMasques from "./ListeResultatsMasques";
import { useModeDiagnostic } from "../lib/modeDiagnostic";
import { GearPiece, SlotArmure } from "../types/build";

const LIBELLES_CATEGORIE: Record<CategorieResultat | "toutes", string> = {
  toutes: "Toutes catégories (hors quêtes/ornements/packs/harmonisation/triomphes/objets factices)",
  arme: "Armes uniquement",
  armure: "Armure uniquement",
  aspect: "Aspects uniquement",
  fragment: "Fragments uniquement",
  quete: "Quêtes/missions (masqué par défaut)",
  ornement: "Ornements (masqué par défaut)",
  pack: "Packs commerciaux (masqué par défaut)",
  harmonisation: "Harmonisation (masqué par défaut)",
  // FR : ⚠️ AJOUT (24/08/2026) - triomphes, recherche bilingue FR/EN.
  triomphe: "Triomphes (masqué par défaut)",
  // FR : ⚠️ AJOUT (06/10/2026) - objets factices (type « Dummy » : colis, copies d'armes, anciennes versions) ; voir `devinerCategorie` dans search.ts.
  factice: "Objets factices : colis, copies d'armes (masqué par défaut)",
  autre: "Autre (perks, mods...)",
};

// FR : ⚠️ RETIRÉ (04/08/2026) - remplacé par les vraies icônes SVG de
// classe (IconeClasse), le Manifest ne fournissant aucune icône pour les
// classes (confirmé par diagnostic).

const DELAI_DEBOUNCE_MS = 350;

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
  onAjouterObjet?: (piece: GearPiece) => void;
  /** FR : ⚠️ AJOUT (12/10/2026, v0.4.0) - bouton « Aller à » : fait glisser la page sur « Mon Inventaire » et le filtre sur cet objet (demande de l'utilisateur). Facultatif : sans lui, le bouton n'est pas affiché. / EN: ⚠️ ADDED - "Go to" button. */
  onAllerA?: (hash: number, nom: string) => void;
}

export default function RechercheManifest({ onManifestCharge, onBaseAnglaisChargee, onAjouterObjet, onAllerA, onEtatChargement, demandeChargement, demandeAnnulation, onEtapesPassees }: Props) {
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

  const [motCle, setMotCle] = useState("");
  const [mode, setMode] = useState<ModeRecherche>("plein_texte");
  const [categorie, setCategorie] = useState<CategorieResultat | "toutes">("toutes");
  const [resultats, setResultats] = useState<ResultatRechercheBilingue[]>([]);
  // FR : ⚠️ AJOUT (06/10/2026) - résultats MASQUÉS par défaut, listés à part (voir ListeResultatsMasques). / EN: ⚠️ ADDED - results hidden by default, listed separately.
  const [resultatsMasques, setResultatsMasques] = useState<ResultatRechercheBilingue[]>([]);
  const modeDiagnostic = useModeDiagnostic();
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
  const [filtreChampion, setFiltreChampion] = useState<"tous" | TypeChampion>("tous");
  // FR : ⚠️ AJOUT (12/10/2026, v0.4.0) - filtre sur l'ÉLÉMENT DE DÉGÂTS (Cinétique, Solaire, Cryo-électrique, Abyssal, Stase, Filobscur), demande de l'utilisateur. Comme l'anti-champion : côté client, après la recherche. Il porte sur les armes (et les sous-classes) : un objet sans élément n'apparaît sous aucun élément. / EN: ⚠️ ADDED - damage element filter, client-side like the champion filter.
  const [filtreElement, setFiltreElement] = useState<"tous" | ElementFiltre>("tous");

  // FR : ⚠️ AJOUT (04/08/2026) - filtrage côté client par anti-champion,
  // recalculé seulement quand les résultats ou le filtre changent (pas à
  // chaque rendu), le type de champion n'étant pas indexé.
  // FR : ⚠️ AJOUT (19/10/2026, chantier « saisons et sources ») - filtre de SOURCE par syntaxe dans le champ de recherche : « source:raid », « source:last-wish »… (13 catégories + activités, d2-additional-info, MIT). Le filtre est EXTRAIT du texte avant la recherche (les autres mots cherchent normalement), puis appliqué côté client sur les itemSourceHashes de chaque objet : un objet sans hash de source est simplement exclu, sans erreur. Combinable avec l'anti-champion et l'élément par ET logique. La négation (-source:raid) est exclue de la v1 pour rester simple. / EN: ⚠️ ADDED - `source:` search filter, combined with the existing filters by logical AND.
  const [filtreSource, setFiltreSource] = useState<string | null>(null);
  const resultatsAffiches = useMemo(() => {
    if (!dbFr || (filtreChampion === "tous" && filtreElement === "tous" && !filtreSource)) return resultats;
    return resultats.filter((r) => {
      if (filtreChampion !== "tous") {
        if (!r.slot || !["cinetique", "energie", "lourde"].includes(r.slot)) return false;
        if (obtenirAntiChampion(dbFr, r.hash) !== filtreChampion) return false;
      }
      if (filtreElement !== "tous" && obtenirElementFiltre(dbFr, r.hash) !== filtreElement) return false;
      // FR : ⚠️ (19/10/2026) - le filtre source: porte sur N'IMPORTE QUEL objet du Manifest (les perks et fragments ont aussi des sources).
      if (filtreSource) {
        // FR : ⚠️ CHANGÉ (19/10/2026, 3e retour de test) - jointure DIM : le sourceHash du COLLECTIBLE + le hash de l'objet, plus les itemSourceHashes du Manifest (que Bungie ne peuple pratiquement jamais). / EN: DIM's join: collectible sourceHash + item hash.
        if (!matchesSourceFilter(jointureSource(dbFr, r.hash), filtreSource)) return false;
      }
      return true;
    });
  }, [resultats, filtreChampion, filtreElement, filtreSource, dbFr]);
  const [rechercheEnCours, setRechercheEnCours] = useState(false);
  const [erreurRecherche, setErreurRecherche] = useState<string | null>(null);
  // FR : ⚠️ AJOUT (24/08/2026) - diagnostic (mode dev) pour localiser
  // PRÉCISÉMENT où un mot-clé matche dans le JSON, avant d'écrire un filtre
  // anti-dialogue. Signalé par l'utilisateur : chercher "one-two" remonte
  // "vise le sac, petit", une réplique de PNJ.
  const [diagnosticRecherche, setDiagnosticRecherche] = useState<DiagnosticCorrespondance[] | null>(null);
  // FR : ⚠️ AJOUT (24/08/2026) - diagnostic ponctuel pour la future vitrine
  // Solo Flawless (PAS intégrée à l'appli, juste une aide au recensement).

  const minuteurDebounce = useRef<ReturnType<typeof setTimeout> | null>(null);

  // FR : ⚠️ CORRIGÉ (21/12/2026, BUG-blocage-chargement) - une seule fabrique EN par session ; les refs conservent le DERNIER critère pour la relance et évitent les doubles appels pendant la préparation. / EN: ⚠️ FIXED - one EN factory per session; refs keep the LATEST search criteria for the rerun and prevent duplicate calls during preparation.
  const [anglaisEnPreparation, setAnglaisEnPreparation] = useState(false);
  // FR : ⚠️ CORRIGÉ (21/12/2026, revue PR #127, BUG-blocage-chargement) - l'état du cache EN pilote le bouton manuel indépendamment de dbEn ; « inconnu » couvre null/undefined et null signifie que la lecture n'a pas encore eu lieu. / EN: ⚠️ FIXED - EN cache state drives the manual button independently of dbEn; "inconnu" covers null/undefined and null means the read has not happened yet.
  const [etatCacheAnglais, setEtatCacheAnglais] = useState<EtatCacheManifest | "inconnu" | null>(null);
  const [echecPreparationAnglais, setEchecPreparationAnglais] = useState(false);
  const anglaisPretRef = useRef(false);
  const demandeAnglaisRef = useRef(false);
  // FR : ⚠️ AJOUT (21/12/2026, lot C1, C1-7) - pendant le chargement direct au démarrage, la première frappe ne doit pas créer une seconde préparation EN. / EN: ⚠️ ADDED - during direct startup loading, the first keystroke must not create a second EN preparation.
  const chargementLanguesRef = useRef(false);
  const motCleRef = useRef(motCle);
  const modeRef = useRef(mode);
  const categorieRef = useRef(categorie);
  motCleRef.current = motCle;
  modeRef.current = mode;
  categorieRef.current = categorie;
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
    relancerRechercheAvecAnglais(baseEn);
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

  function executerRecherche(valeur: string, modeActuel: ModeRecherche, categorieActuelle: CategorieResultat | "toutes", baseAnglaise: Database | null = dbEn) {
    // FR : ⚠️ AJOUT (19/10/2026, chantier « saisons et sources ») - le filtre source: est EXTRAIT du texte : les autres mots cherchent normalement, le filtre s'applique ensuite côté client (voir resultatsAffiches). « source: » seul ne compte pas dans les 2 caractères minimum. / EN: the source: filter is extracted from the text; the remaining words search normally.
    // FR : ⚠️ CHANGÉ (19/10/2026, second retour de test, demande de l'utilisateur) - le filtre de source vit maintenant dans un MENU DÉROULANT (comme la catégorie, les champions, les éléments) ; la syntaxe « source: » dans le champ de texte est RETIRÉE : plus d'extraction, plus d'alias, plus d'autocomplétion. Le menu filtre les RÉSULTATS de la recherche ; pour lister une source sans mot-clé, le menu suffit (la recherche garde son seuil de 2 caractères : taper un mot OU choisir une source d'abord puis effacer le mot — le filtre reste actif sur les résultats déjà trouvés). / EN: the source filter is now a dropdown menu; the source: text syntax is removed.
    const baseFr = dbFrRef.current;
    if (!baseFr || valeur.trim().length < 2) {
      setResultats([]);
      setResultatsMasques([]);
      setRechercheEnCours(false);
      return;
    }
    setErreurRecherche(null);
    setRechercheEnCours(true);
    // FR : setTimeout(0) laisse React afficher "recherche en cours..." AVANT
    // de lancer le scan (bloquant, JS étant mono-thread).
    // EN: setTimeout(0) lets React paint "searching..." BEFORE the
    // (blocking) scan starts.
    setTimeout(() => {
      try {
        // FR : ⚠️ CHANGÉ (06/10/2026) - `true` : les résultats des catégories masquées par défaut sont renvoyés AUSSI (marqués `masque`) pour être listés à part au lieu de disparaître en silence.
        const tousResultats = rechercherBilingue(baseFr, baseAnglaise, valeur, modeActuel, undefined, categorieActuelle, true);
        const brut = tousResultats.filter((r) => !r.masque);
        const masques = tousResultats.filter((r) => r.masque);
        // FR : ⚠️ AJOUT (03/08/2026) - dédoublonnage supplémentaire : le
        // Manifest a parfois DEUX hash pour un même perk avec un texte
        // légèrement différent (ex: "Luciole", "Boucherie" trouvés en
        // double) - l'un est le vrai plug socketable (trouvé dans l'index
        // inversé), l'autre une variante d'inspection/collection qui ne
        // l'est pas. On garde celui qui a une correspondance dans l'index
        // inversé plutôt que le premier rencontré.
        // EN: ⚠️ ADDED (2026-08-03) - extra deduping: the Manifest
        // sometimes has TWO hashes for the same perk with slightly
        // different text (e.g. "Firefly", "Rampage" found duplicated) -
        // one is the real socketable plug (found in the reverse index),
        // the other an inspect/collections-only variant that isn't. We
        // keep whichever has a reverse-index match rather than the first
        // one encountered.
        const indexInverse = obtenirIndexInversePerksEnCache(baseFr);
        // FR : détermine quels hash exclure (doublons sans slot, moins bons
        // que leur équivalent avec correspondance dans l'index inversé),
        // puis filtre le tableau ORIGINAL pour garder l'ordre de pertinence.
        // EN: determines which hashes to exclude (slot-less duplicates,
        // worse than their reverse-index-matching equivalent), then
        // filters the ORIGINAL array to preserve relevance order.
        const meilleurParNom = new Map<string, (typeof brut)[number]>();
        for (const r of brut) {
          if (r.slot) continue; // jamais dédoublonné par nom
          const cle = r.nom.trim().toLowerCase();
          const existant = meilleurParNom.get(cle);
          if (!existant || (!indexInverse.has(existant.hash) && indexInverse.has(r.hash))) {
            meilleurParNom.set(cle, r);
          }
        }
        const resultatsFinaux = brut.filter((r) => {
          if (r.slot) return true;
          const cle = r.nom.trim().toLowerCase();
          return meilleurParNom.get(cle)?.hash === r.hash;
        });
        setResultats(resultatsFinaux);
        setResultatsMasques(masques);
      } catch (e) {
        setErreurRecherche((e as Error).message);
        setResultats([]);
        setResultatsMasques([]);
      } finally {
        setRechercheEnCours(false);
      }
    }, 0);
  }

  // FR : ⚠️ AJOUT (21/12/2026, lot C1, C1-7) - une seule relance pour le démarrage direct, le filet et le bouton manuel, avec les derniers critères et sans recherche sous deux caractères. / EN: ⚠️ ADDED - one rerun helper for direct startup, fallback and manual button, using the latest criteria and no search below two characters.
  function relancerRechercheAvecAnglais(baseEn: Database) {
    if (motCleRef.current.trim().length < 2) return;
    if (minuteurDebounce.current) clearTimeout(minuteurDebounce.current);
    executerRecherche(motCleRef.current, modeRef.current, categorieRef.current, baseEn);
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
      onBaseAnglaisChargee?.(baseEn);   // ⚠️ AJOUT (25/12/2026, C2-4b) : la base EN remonte à la Forge
      relancerRechercheAvecAnglais(baseEn);
    } catch (e) {
      if (!estAnnulation(controleur.signal, e)) setEchecPreparationAnglais(true);
      // FR : ⚠️ CORRIGÉ (21/12/2026, revue PR #127, BUG-blocage-chargement) - échec ou annulation silencieux : la recherche FR et la ligne « anglais non chargées » restent, aucun code FA-, le bouton est visible après un échec et la fabrique permettra un nouvel essai. / EN: ⚠️ FIXED - silent failure or cancellation: FR search and the "English not loaded" line remain, no FA code, the button is shown after failure and the factory allows a retry.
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
      onBaseAnglaisChargee?.(baseEn);   // ⚠️ AJOUT (25/12/2026, C2-4b) : la base EN remonte à la Forge
      relancerRechercheAvecAnglais(baseEn);
    } catch (e) {
      if (!estAnnulation(controleur.signal, e)) setEchecPreparationAnglais(true);
    } finally {
      setEtapeChargement(null);
      setAnglaisEnPreparation(false);
      demandeAnglaisRef.current = false;
      if (controleurAnnulation.current === controleur) controleurAnnulation.current = null;
    }
  }

  function surChangementTexte(valeur: string) {
    setMotCle(valeur);
    if (minuteurDebounce.current) clearTimeout(minuteurDebounce.current);

    // FR : ⚠️ CORRIGÉ (02/08/2026) : en dessous de 2 caractères (ex: en
    // train d'effacer le champ), on vide immédiatement sans attendre le
    // délai ni lancer de scan - avant ce correctif, chaque pause pendant
    // l'effacement (>350ms) relançait quand même un scan complet coûteux,
    // ce qui donnait une impression de lag.
    // EN: ⚠️ FIXED (2026-08-02): under 2 characters (e.g. while clearing
    // the field), clear immediately without waiting for the delay or
    // running a scan - before this fix, every pause while erasing
    // (>350ms) still re-triggered a costly full scan, which felt laggy.
    if (valeur.trim().length < 2) {
      setResultats([]);
      setRechercheEnCours(false);
      return;
    }

    void preparerAnglaisPourRecherche();
    minuteurDebounce.current = setTimeout(() => executerRecherche(valeur, mode, categorie), DELAI_DEBOUNCE_MS);
  }

  // FR : ⚠️ CORRIGÉ (23/10/2026, audit) - un changement de mode ou de
  // catégorie annulait JAMAIS le debounce en attente : un debounce lancé par
  // la frappe (qui capture l'ANCIEN mode/la catégorie) pouvait s'exécuter
  // APRÈS la recherche immédiate, écrasant ses résultats par une recherche
  // sur les anciens critères. Le minuteur est annulé avant chaque recherche
  // immédiate.
  // EN: ⚠️ FIXED - changing mode or category never cancelled the pending
  // debounce: a debounce started by typing (which captures the OLD mode and
  // category) could fire AFTER the immediate search, overwriting its results
  // with a search on the old criteria. The timer is cleared before each
  // immediate search.
  function surChangementMode(nouveauMode: ModeRecherche) {
    if (minuteurDebounce.current) clearTimeout(minuteurDebounce.current);
    setMode(nouveauMode);
    executerRecherche(motCle, nouveauMode, categorie); // changement immédiat, pas de debounce
  }

  function surChangementCategorie(nouvelleCategorie: CategorieResultat | "toutes") {
    if (minuteurDebounce.current) clearTimeout(minuteurDebounce.current);
    setCategorie(nouvelleCategorie);
    executerRecherche(motCle, mode, nouvelleCategorie);
  }

  useEffect(() => {
    return () => {
      if (minuteurDebounce.current) clearTimeout(minuteurDebounce.current);
    };
  }, []);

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
    <BlocRepliable id="manifest" {...useBlocRepliable("manifest")}>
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
        {dbFr ? (dbEn ? "✅ FR + EN chargés" : "✅ FR chargé") : "◯ non chargé"}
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
            {telephone ? (
              <>
                Charge la base d'objets Bungie en français (armes, armures, aspects,
                fragments, perks d'artefact...) — environ 100 Mo la première fois. Ensuite, il est
                rechargé automatiquement depuis le cache à chaque démarrage ; si Bungie publie une nouvelle
                version, elle est téléchargée automatiquement. Sur téléphone, seule la recherche en
                français est disponible (l'anglais n'y est pas chargé).
              </>
            ) : (
              <>
                Charge la base d'objets Bungie en français ET en anglais (armes, armures, aspects,
                fragments, perks d'artefact...) — environ 200 Mo au total la première fois. Ensuite, il est
                rechargé automatiquement depuis le cache à chaque démarrage ; si Bungie publie une nouvelle
                version, elle est téléchargée automatiquement (environ 100 Mo par langue). Permet de rechercher
                dans les deux langues ; l'appli reste toujours affichée en français.
              </>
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
          <p style={{ fontSize: "0.75rem", color: "#9a968a", margin: "0 0 0.5rem" }}>
            {dbEn
              ? "Recherche bilingue active — tapez en français ou en anglais, l'affichage reste en français."
              : anglaisEnPreparation
                ? "Préparation de l'anglais… la recherche en anglais s'ajoutera dans quelques secondes."
                : "Données du jeu en anglais non chargées — recherche en français uniquement pour l'instant."}
          </p>
          {!telephone && !dbEn && (etatCacheAnglais === "absent" || etatCacheAnglais === "inconnu" || echecPreparationAnglais) && (
            // FR : ⚠️ CORRIGÉ (21/12/2026, revue PR #127, BUG-blocage-chargement, décision Ory) - bouton EN seul visible seulement si EN absent/inconnu ou après échec ; masqué si EN est en cache, car la première recherche le prépare. / EN: ⚠️ FIXED (Ory decision) - EN-only button shown only when EN is absent/unknown or after failure; hidden when EN is cached because the first search prepares it.
            <BoutonEquerre onClick={ajouterAnglais} disabled={!!etapeChargement || anglaisEnPreparation} style={{ margin: "0 0 0.5rem" }}>
              {etapeChargement && <span className="indicateur-chargement" />}
              {etapeChargement ?? "Ajouter l'anglais à la recherche (environ 100 Mo)"}
            </BoutonEquerre>
          )}
          <div style={{ display: "flex", gap: "0.75rem", margin: "0.5rem 0", flexWrap: "wrap" }}>
            <input
              type="text"
              placeholder="En français OU en anglais : dévoration / devour… ou source:raid, source:last-wish…"
              value={motCle}
              onChange={(e) => surChangementTexte(e.target.value)}
              style={{ flex: 1, minWidth: "220px", padding: "0.4rem 0.6rem" }}
            />
            {/* FR : ⚠️ AJOUT (19/10/2026, chantier « saisons et sources ») - AUTOCOMPLÉTION de « source: » : quand le dernier mot tapé commence le préfixe, les 13 catégories puis les activités (libellées en français) sont proposées ; un clic complète le filtre dans le champ. Aucun menu permanent : la liste disparaît dès que le préfixe n'est plus en frappe. / EN: autocompletion for "source:". */}
            {(/\bsource:([a-z0-9-]*)$/i.test(motCle.split(/\s+/).pop() ?? "")) && (() => {
              const saisi = (motCle.split(/\s+/).pop() ?? "").replace(/^source:/i, "");
              const propositions = SOURCE_FILTER_SUGGESTIONS.filter((p) => p.valeur.startsWith(saisi.toLowerCase())).slice(0, 18);
              return propositions.length > 0 ? (
                <div data-autocompletion-source="" style={{ position: "absolute", zIndex: 30, background: "#12151c", border: "1px solid #3a3f4b", borderRadius: 8, padding: "0.3rem", maxHeight: "240px", overflowY: "auto", minWidth: "220px" }}>
                  {propositions.map((p) => (
                    <BoutonEquerre key={p.valeur} type="button" onClick={() => surChangementTexte(motCle.replace(/\bsource:[a-z0-9-]*$/i, "source:" + p.valeur) + " ")} data-suggestion-source={p.valeur} style={{ display: "block", width: "100%", textAlign: "left" }}>
                      <span style={{ color: p.genre === "categorie" ? "#9a8f6a" : "#7aa2f7" }}>{p.genre === "categorie" ? "catégorie" : "activité"}</span> · {p.libelle} <span style={{ color: "#9a968a" }}>source:{p.valeur}</span>
                    </BoutonEquerre>
                  ))}
                </div>
              ) : null;
            })()}
            {/* FR : ⚠️ AJOUT (24/08/2026) - bouton de diagnostic (mode dev),
            pour localiser précisément où un mot-clé matche dans le JSON
            avant d'écrire un filtre anti-dialogue à l'aveugle. */}
            {import.meta.env.DEV && DIAGNOSTICS_ACTIFS.diagnosticCheminsJson && dbFr && (
              <button
                onClick={() => {
                  if (!motCle.trim()) return;
                  setDiagnosticRecherche(diagnostiquerCorrespondances(dbFr, motCle, dbEn));
                }}
                style={{ fontSize: "0.75rem" }}
              >
                🔍 Diagnostic (dev)
              </button>
            )}
                        {/* FR : ⚠️ RETIRÉ (23/10/2026, audit) - diagnostic « Triomphes Flawless » archivé supprimé (les 11 hashes sont codés en dur dans `triomphesSoloFlawless.ts`). / EN: ⚠️ REMOVED - archived Flawless-triumphs diagnostic deleted (hashes hardcoded). */}
            <label style={{ fontSize: "0.85rem" }}>
              <input type="radio" checked={mode === "nom"} onChange={() => surChangementMode("nom")} />{" "}
              Nom uniquement
            </label>
            <label style={{ fontSize: "0.85rem" }}>
              <input
                type="radio"
                checked={mode === "plein_texte"}
                onChange={() => surChangementMode("plein_texte")}
              />{" "}
              Partout (nom, description, perks...)
            </label>
            <select
              value={categorie}
              onChange={(e) => surChangementCategorie(e.target.value as CategorieResultat | "toutes")}
              style={{ minHeight: "1.5rem",   fontSize: "0.85rem", background: "#0d0f14", color: "var(--fa-texte)", border: "1px solid #3a3f4b", borderRadius: 6, padding: "0.3rem 0.4rem" }}
            >
              {(Object.keys(LIBELLES_CATEGORIE) as (CategorieResultat | "toutes")[]).map((c) => (
                <option key={c} value={c}>{LIBELLES_CATEGORIE[c]}</option>
              ))}
            </select>
            {/* FR : ⚠️ AJOUT (04/08/2026) - filtre anti-champion, demande
            explicite de l'utilisateur. Filtrage côté client après
            recherche (le type de champion n'est pas indexé). */}
            <select
              value={filtreChampion}
              onChange={(e) => setFiltreChampion(e.target.value as "tous" | TypeChampion)}
              style={{ minHeight: "1.5rem",   fontSize: "0.85rem", background: "#0d0f14", color: "var(--fa-texte)", border: "1px solid #3a3f4b", borderRadius: 6, padding: "0.3rem 0.4rem" }}
            >
              <option value="tous">Tous anti-champions</option>
              <option value="implacable">Anti-Implacable</option>
              <option value="surcharge">Anti-Surchargé</option>
              <option value="bloqueur">Anti-Bloqueur</option>
            </select>
            {/* FR : ⚠️ AJOUT (12/10/2026, v0.4.0) - filtre sur l'élément de dégâts, demande de l'utilisateur. / EN: damage element filter. */}
            <select
              value={filtreElement}
              onChange={(e) => setFiltreElement(e.target.value as "tous" | ElementFiltre)}
              aria-label="Élément de dégâts"
              style={{ minHeight: "1.5rem",   fontSize: "0.85rem", background: "#0d0f14", color: "var(--fa-texte)", border: "1px solid #3a3f4b", borderRadius: 6, padding: "0.3rem 0.4rem" }}
            >
              <option value="tous">Tous les éléments</option>
              {ELEMENTS_FILTRE.map((el) => (
                <option key={el} value={el}>{el === "cinetique" ? "Cinétique" : LIBELLES_ELEMENT_FR[el]}</option>
              ))}
            </select>
            {/* FR : ⚠️ AJOUT (19/10/2026, DEMANDE EXPLICITE de l'utilisateur : « il faut rajouter un menu déroulant permettant de filtrer la source : prends exemple sur le filtre de catégorie, celui sur les champions, celui sur les éléments ») - le filtre de SOURCE devient un MENU DÉROULANT, même style que les trois autres. La syntaxe source: dans le champ de texte est RETIRÉE (elle prêtait à confusion : « source:raid seul : presque 13k résultats. En ajoutant le filtre Armes, plus aucun ») ; l'autocomplétion et l'alias de saisie libre sont retirés avec elle. Les catégories (13) puis les activités (raids et donjons), libellées en français. / EN: ⚠️ ADDED - a Source dropdown menu, same style as the other filters; the source: text syntax and its autocompletion are REMOVED. */}
            <select
              value={filtreSource ?? "toutes"}
              onChange={(e) => setFiltreSource(e.target.value === "toutes" ? null : e.target.value)}
              aria-label="Source de l'objet"
              data-filtre-source=""
              style={{ minHeight: "1.5rem",   fontSize: "0.85rem", background: "#0d0f14", color: "var(--fa-texte)", border: "1px solid #3a3f4b", borderRadius: 6, padding: "0.3rem 0.4rem" }}
            >
              <option value="toutes">Toutes les sources</option>
              {SOURCE_FILTER_SUGGESTIONS.map((p) => (
                <option key={p.valeur} value={p.valeur}>{p.prefixe}{p.libelle}</option>
              ))}
            </select>
          </div>

          {motCle.length > 0 && motCle.trim().length < 2 && (
            <p style={{ fontSize: "0.8rem", color: "#9a968a" }}>Au moins 2 caractères pour lancer la recherche.</p>
          )}

          {rechercheEnCours && <p style={{ fontSize: "0.85rem" }}>🔎 Recherche en cours...</p>}
          {erreurRecherche && <p style={{ color: "#e08080" }}>⚠️ Erreur de recherche : {erreurRecherche}</p>}

                    {/* FR : ⚠️ RETIRÉ (23/10/2026, audit) - diagnostic « Triomphes Flawless » archivé supprimé (bouton + affichage + state). / EN: ⚠️ REMOVED - archived Flawless-triumphs diagnostic deleted (button + display + state). */}

          {diagnosticRecherche && (
            <div style={{ margin: "0.5rem 0", border: "1px solid #2a2e38", borderRadius: 6, padding: "0.5rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.4rem" }}>
                <strong style={{ fontSize: "0.8rem" }}>
                  🔍 {diagnosticRecherche.length} correspondance(s) — chemin JSON exact
                  {/* FR : ⚠️ AJOUT (21/09/2026) - résumé : combien d'objets
                  distincts la recherche normale affiche réellement.
                  EN: ⚠️ ADDED - summary: how many distinct items the normal
                  search actually shows. */}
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

          {!rechercheEnCours && !erreurRecherche && (
            <ul>
              {resultatsAffiches.slice(0, 50).map((r) => (
                <li key={`${r.table}-${r.hash}`} style={{ display: "flex", alignItems: "flex-start", gap: "0.5rem", marginBottom: "0.35rem" }}>
                  {/* FR : ⚠️ CHANGÉ (04/08/2026) - la Recherche garde
                  l'icône de catégorie à DROITE DU NOM (et non sous la
                  miniature comme dans l'Inventaire/Coffre) : demande
                  explicite de l'utilisateur, la liste de résultats étant
                  plus dense et sans perks en dessous. */}
                  {r.icone && (
                    <img src={r.icone} alt="" width={32} height={32} style={{ borderRadius: 4, flexShrink: 0 }} />
                  )}
                  <div>
                    <strong style={{ display: "inline-flex", alignItems: "center", gap: "4px", flexWrap: "wrap" }}>
                      <span>{raccourcirNom(r.nom)}</span>
                      {r.slot && ["casque", "gants", "torse", "jambes", "marque"].includes(r.slot) && (
                        <IconeSlotArmure slot={r.slot as SlotArmure} taille={20} />
                      )}
                      {r.slot && ["cinetique", "energie", "lourde"].includes(r.slot) && (
                        <IconeTypeArme typeArme={r.typeArme} slot={r.slot} munition={dbFr ? obtenirTypeMunition(dbFr, r.hash) : undefined} categories={dbFr ? obtenirCategoriesObjet(dbFr, r.hash) : undefined} {...(dbFr ? obtenirSecoursTypeArme(dbFr, r.hash) : {})} taille={35} />
                      )}
                      {r.slot && ["cinetique", "energie", "lourde"].includes(r.slot) && dbFr && (() => {
                        const champion = obtenirAntiChampion(dbFr, r.hash);
                        return champion ? <IconeAntiChampion type={champion} taille={16} /> : null;
                      })()}
                      {r.classe && <IconeClasse classe={r.classe} taille={16} />}
                    </strong>{" "}
                    {r.slot && dbFr && (() => {
                      const source = obtenirSource(dbFr, r.hash);
                      // FR : ⚠️ AJOUT (19/10/2026, chantier « saisons et sources ») - la catégorie de source (Raid, Donjon, activité précise) rejoint la chaîne brute : « — Raid — Source: "Last Wish" Raid ». Elle vient de d2-additional-info (MIT) ; absente si l'objet n'y figure pas (jamais estimée). / EN: the d2-additional-info source category joins the raw string; never estimated.
                      const categorieSource = (() => { try { return sourceObjetParHash(dbFr, r.hash); } catch { return undefined; } })();
                      return (
                        <span style={{ fontSize: "0.8rem", color: "#9a968a" }}>
                          {categorieSource && <>— <span data-source-categorie={categorieSource.cle} style={{ color: "#9a8f6a" }}>{categorieSource.libelle}</span>{" "}</>}
                          {source ? <>— {source}</> : <>— Source inconnue</>}
                        </span>
                      );
                    })()}{" "}
                    <span style={{ fontSize: "0.75rem", color: "#9a968a" }}>
                      (correspondance : {r.champCorrespondant}
                      {r.trouveViaAnglais && " — trouvé via l'anglais"})
                    </span>
                    {/* FR : ⚠️ AJOUT (19/10/2026, chantier « saisons et sources ») - SAISON DE SORTIE de l'objet, en clair : le numéro vient du seasonHash/filigrane (mécanisme existant de lib/manifest/saison.ts), le NOM de la table data/seasons.json (d2-additional-info, MIT) qui sert aussi de SECOURS quand la table des saisons du Manifest est absente. Absente si l'objet n'a ni seasonHash ni filigrane connu — jamais estimée. / EN: release season in clear text; never estimated. */}
                    {dbFr && (() => {
                      const info = obtenirSaisonObjet(dbFr, r.hash);
                      // FR : ⚠️ CORRIGÉ (19/10/2026, RETOUR DE TEST n°1 : « pas d'indication sur la saison » sur la Mesure corrective) - SECOURS PAR LA TABLE FILIGRANE : quand l'objet n'a ni seasonHash ni saison déduite par le balayage interne (le cas du Manifest de l'utilisateur : « 0 filigrane relié »), le numéro vient de la table filigrane→numéro de d2-additional-info, lu sur le CHEMIN de l'icône du filigrane de l'objet. Jamais estimé : pas de filigrane connu → pas de ligne. / EN: fallback to the d2-additional-info watermark table when the internal deduction finds nothing.
                      let numero = info?.numero;
                      let nom = info?.nom;
                      // FR : ⚠️ CORRIGÉ (19/10/2026, second retour de test) - la jointure par le CHEMIN du filigrane ne matched jamais le Manifest de l'utilisateur (chemins hexa) ; la table OBJET→numéro de d2-additional-info (57 439 entrées) résout directement par le hash. / EN: the item-hash table resolves directly; the watermark-path join never matched (hex paths).
                      if (numero == null) {
                        const n = saisonDeLObjet(r.hash);
                        if (n != null) { numero = n; nom = nom ?? saisonParNumero(n)?.nom; }
                      }
                      if (numero == null && !nom) return null;
                      const table = numero != null ? saisonParNumero(numero) : undefined;
                      nom = nom ?? table?.nom;
                      if (!nom && numero == null) return null;
                      return <span data-saison-sortie={numero ?? ""} style={{ fontSize: "0.75rem", color: "#9a968a" }}> · Saison de sortie : {nom ?? "?"}{numero != null ? ` (saison ${numero})` : ""}{table?.debut ? ` — ${table.debut}${table.fin ? ` → ${table.fin}` : " → en cours"}` : ""}</span>;
                    })()}
                    {r.nomEn && r.nomEn !== r.nom && (
                      <span style={{ fontSize: "0.75rem", color: "#9a968a" }}> · EN: {r.nomEn}</span>
                    )}
                    {r.slot && onAjouterObjet && (
                      <BoutonEquerre
                        taille="compacte"   /* ⚠️ AJOUT (16/12/2026, lot B, B11-analyseur, revue #101 2ᵉ vague) - ligne de résultat dense. / EN: dense search-result row. */
                        style={{ marginLeft: "0.5rem" }}
                        onClick={() =>
                          onAjouterObjet({
                            itemHash: r.hash,
                            nom: r.nom,
                            icone: r.icone,
                            slot: r.slot!,
                            stats: {}, // FR : objet non possédé -> pas de stats d'instance réelles, à 0 par défaut. / EN: not owned -> no real instance stats, defaults to 0.
                            perkHashes: [],
                            isExotic: !!r.isExotic,
                          })
                        }
                      >
                        + Ajouter au build
                      </BoutonEquerre>
                    )}
                    {/* FR : ⚠️ AJOUT (12/10/2026, v0.4.0) - « Aller à » : sur les armes et armures (celles qui ont aussi « + Ajouter au build »). / EN: ⚠️ ADDED - "Go to", on weapons and armor. */}
                    {r.slot && onAllerA && (
                      <BoutonEquerre
                        taille="compacte"   /* ⚠️ AJOUT (16/12/2026, lot B, B11-analyseur, revue #101 2ᵉ vague) - ligne de résultat dense. / EN: dense search-result row. */
                        style={{ marginLeft: "0.4rem" }}
                        title="Afficher cet objet dans Mon Inventaire (vos exemplaires)"
                        onClick={() => onAllerA(r.hash, r.nom)}
                      >
                        Aller à
                      </BoutonEquerre>
                    )}
                    {r.description && (
                      <div style={{ fontSize: "0.8rem", color: "var(--fa-texte-2)" }}>{r.description}</div>
                    )}
                    {/* FR : ⚠️ AJOUT (05/10/2026, mode développement seulement) - ce que l'appli VOIT pour cet objet : hash, type, sous-type, seau, rareté,
                    catégories. Sert à comprendre pourquoi un résultat n'affiche pas l'icône attendue (voir « prioriteDoublon » dans search.ts) : copier cette
                    ligne dans le chat. / EN: ⚠️ ADDED (dev mode only) - what the app SEES for this item. */}
                    {modeDiagnostic && dbFr && r.table === "DestinyInventoryItemDefinition" && (
                      <div style={{ fontSize: "0.75rem", color: "#9a968a", fontFamily: "monospace", wordBreak: "break-word" }}>
                        [dev] {obtenirSecoursTypeArme(dbFr, r.hash).infoObjet}
                        {r.factice ? " ; catégorie 3109687656" : ""} ; emplacement {r.slot ?? "—"}
                      </div>
                    )}
                    {/* FR : pour un résultat qui n'est PAS lui-même une arme/armure (perk, aspect, fragment...),
                        affiche où le trouver via l'index inversé. */}
                    {!r.slot && dbFr && (() => {
                      const parents: ObjetParent[] = obtenirIndexInversePerksEnCache(dbFr).get(r.hash) ?? [];
                      if (parents.length === 0) return null;
                      return (
                        <div style={{ fontSize: "0.75rem", color: "#7aa2f7", marginTop: "0.15rem" }}>
                          Trouvé sur : {parents.slice(0, 5).map((p) => p.nom).join(", ")}
                          {parents.length > 5 && ` (+${parents.length - 5} autre(s))`}
                        </div>
                      );
                    })()}
                  </div>
                </li>
              ))}
            </ul>
          )}
          {!rechercheEnCours && resultatsAffiches.length > 50 && (
            <p style={{ fontSize: "0.8rem", color: "#9a968a" }}>
              {resultatsAffiches.length} résultats — seuls les 50 premiers sont affichés, affinez votre recherche.
            </p>
          )}
          {!rechercheEnCours && !erreurRecherche && motCle.trim().length >= 2 && resultatsAffiches.length === 0 && (
            <p>
              Aucun résultat pour « {motCle} »{resultatsMasques.length > 0 ? " parmi les objets affichés par défaut (voir ci-dessous les résultats masqués)" : ""}.
            </p>
          )}
          {/* FR : ⚠️ AJOUT (06/10/2026) - ce que la recherche a MASQUÉ, avec la catégorie : rien ne disparaît en silence. En mode diagnostic, le numéro (hash) de chaque objet s'affiche aussi. */}
          {!rechercheEnCours && !erreurRecherche && (
            <ListeResultatsMasques
              resultats={resultatsMasques}
              libelleCategorie={(c) => (LIBELLES_CATEGORIE[c] ?? c).replace(/\s*\(masqué par défaut\)/, "")}
              afficherHash={modeDiagnostic}
            />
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
