// FR : ⚠️ AJOUT (13/10/2026, v0.4.6) - vue « INVENTAIRE » de la Forge (spécification du 12/10/2026, §4) : tes ARMES POSSÉDÉES (personnages et Coffre, lues par la même fonction que « Mon Inventaire »), avec pour chacune son ROLL RÉEL (marqué ✓) et la possibilité de SIMULER un autre roll : une perk par colonne et un mod, parmi les options possibles de CETTE colonne (jamais deux perks dans une colonne).
// PHASE 1 de la spécification : AUCUNE écriture vers Bungie, jamais. La simulation est enregistrée localement (`lib/forge/simulation.ts`, par exemplaire et par index de prise) et rechargée au démarrage ; elle n'est pas encore branchée au scoring (étape suivante). Le chargement de l'inventaire est déclenché par un bouton, comme dans « Mon Inventaire » (il interroge Bungie).
// Les colonnes sont celles de la popup « Détails » (même fonction, même ordre, mod en bas), dessinées par le composant partagé `ColonnesPerks`. Version d'un perk simulé : sa version AMÉLIORÉE si l'arme en a déjà une dans son roll réel (voir `armeEstAmelioree`). EN: ⚠️ ADDED - Forge "Inventory" view: owned weapons with their real roll and a local what-if simulation; nothing is ever written to Bungie.
// FR : ⚠️ CHANGÉ (24/12/2026, ergonomie lot C2, C2-4a) - les deux champs, cinq menus et cases sont remplacés par l'explorateur commun `ExplorateurForge`, adossé au module pur `explorateurArmes.ts` ; l'état devient `texte` + `reglages`. / EN: ⚠️ CHANGED (2026-12-24, ergonomics lot C2, C2-4a) - the two fields, five selects and checkboxes are replaced by the shared `ExplorateurForge` explorer, backed by the pure `explorateurArmes.ts` module; state becomes `texte` + `reglages`.
import VignetteArme from "./VignetteArme";   // ⚠️ AJOUT (14/10/2026, v0.4.10)
import { useEffect, useMemo, useRef, useState } from "react";
import BoutonEquerre from "./charte/BoutonEquerre";   // ⚠️ AJOUT (16/12/2026, lot B, B11-forge) : boutons texte en BoutonEquerre (règle 2). / EN: text buttons as BoutonEquerre (rule 2).
import MessagePrerequis from "./MessagePrerequis";   // ⚠️ AJOUT (12/12/2026, ergonomie lot A, A3.4)
import type { Database } from "sql.js";
import type { DestinyMembership } from "../lib/bungie/api";
import type { GearPiece } from "../types/build";
import { listerObjetsPossedes } from "../lib/bungie/inventaire";
import { SessionExpiree } from "../lib/bungie/oauth";
import { useInventairePartage } from "../lib/inventairePartage";   // ⚠️ AJOUT (15/12/2026, lot B, B3.3) : inventaire partagé si fournisseur présent. / EN: shared inventory when a provider is present.
import { obtenirElementFiltre, obtenirAntiChampion, obtenirArmatureArme } from "../lib/manifest/doctrine";
import { normaliser } from "../lib/manifest/search";
import { obtenirDefinition } from "../lib/manifest/download";
import type { DestinyItemDefinition } from "../types/manifest";
import { construireIndexPerksArmes, suggestionsPerks, correspondPerks, hashesVersClesPerks, effetsArme, fusionnerIndexBilingue } from "../lib/manifest/indexPerksArmes";   // ⚠️ AJOUT (30/11/2026, draft-stats-arme, lot 3) : recherche par perks dans l'Inventaire   // ⚠️ AJOUT (25/12/2026, C2-4b) : effetsArme   // ⚠️ AJOUT (26/12/2026, C2-6b) : fusionnerIndexBilingue
import type { IndexPerksArmes } from "../lib/manifest/indexPerksArmes";
import { nbColonnesSimulees, armesSimulees, SIMULATIONS_VIDES, Simulations } from "../lib/forge/simulation";
import { useSimulations, mettreAJourSimulations } from "../lib/forge/storeSimulations";   // ⚠️ v0.4.9 : magasin PARTAGÉ avec la page principale (le score réagit)
import { estFaconnee } from "../lib/forge/faconnee";   // ⚠️ AJOUT (14/10/2026, v0.4.10) : armes façonnées (« forgées »)
import IconesArme from "./IconesArme";
import BoutonAction from "./BoutonAction";   // ⚠️ AJOUT (30/10/2026) : boutons d'action visuels de la charte
import FenetreDetailsPiece from "./FenetreDetailsPiece";
import AppliquerEnJeu from "./AppliquerEnJeu";   // ⚠️ AJOUT (04/11/2026, mods-phase-2 variante B + visuels fournis) : icône « Appliquer en jeu » dans la carte d’arme   // ⚠️ AJOUT (30/10/2026) : la fenêtre de détails UNIQUE (Build Analyzer et Forge)
import ExplorateurForge, { LIBELLES_SLOT } from "./ExplorateurForge";   // ⚠️ AJOUT (24/12/2026, C2-4a) : explorateur commun (recherche, filtres, barre de résultat)
import { CLES_ARMES, filtrerArmesExplorateur, REGLAGES_ARMES_PAR_DEFAUT, type ArmeExplorable, type ContexteArmes, type ReglagesArmes } from "../lib/forge/explorateurArmes";
import { analyserRequete } from "../lib/recherche/requete";
import { useIndexPerksAnglais } from "../lib/useIndexPerksAnglais";   // ⚠️ AJOUT (26/12/2026, C2-6b, relecture PR #154) : index anglais, même quand dbEn arrive en retard. / EN: EN index, even when dbEn arrives late.
import type { LigneFiltre } from "./charte/PlusDeFiltres";
import { jointureSource } from "../data/sourceObjet";
import { matchesSourceFilter } from "../data/sourceFilter";
// FR : ⚠️ AJOUT (23/10/2026, audit) - styles partagés des fenêtres liste (dedup). / EN: ⚠️ ADDED - shared list-window styles (dedup).
import { couleurRarete } from "../lib/forge/stylesListes";

const TAILLE_PAGE = 60;
const SLOTS_ARME = ["cinetique", "energie", "lourde"];
// FR : ⚠️ AJOUT (24/10/2026, tests post-audit, point 5.8) - « Courrier » dans
// les libellés de lieu : un objet en attente au postmaster est listé (origine
// « courrier »), même s'il ne peut pas être simulé ici.
// EN: ADDED - "Courrier" in the location labels: a postmaster item is listed
// (origin "courrier"), even though it cannot be simulated here.
const LIEUX: Record<string, string> = { titan: "Titan", chasseur: "Chasseur", arcaniste: "Arcaniste", coffre: "Coffre", courrier: "Courrier" };

const estArme = (p: GearPiece) => SLOTS_ARME.includes(p.slot as string);


/** FR : ⚠️ AJOUT (14/10/2026, v0.4.9) - une arme à ouvrir DIRECTEMENT (bouton « Forge » des fenêtres Détails) ; `demande` change à chaque envoi, même pour la même arme. / EN: a weapon to open directly (the "Forge" button of the Details windows). */
export interface CibleForge { piece: GearPiece; origine: "analyseur" | "loadouts" | "forge" | "bibliotheque"; demande: number }

interface Props {
  db: Database | null;
  /** FR : ⚠️ AJOUT (25/12/2026, C2-4b) - base anglaise du Manifest (noms anglais des armes, différence (c)). / EN: ⚠️ ADDED - EN Manifest base (English weapon names, difference (c)). */
  dbEn?: Database | null;
  membership: DestinyMembership | null;
  cible?: CibleForge | null;
  /** FR : ⚠️ AJOUT (v0.4.9) - pose l'arme dans Mon Build (même fonction que « + Ajouter » de Mon Inventaire). / EN: puts the weapon in Mon Build. */
  onAjouterAuBuild?: (piece: GearPiece) => void;
  /** FR : identifiants d'exemplaire déjà dans Mon Build. / EN: instance ids already in Mon Build. */
  idsDansBuild?: ReadonlySet<string>;
  /** FR : ⚠️ AJOUT (14/10/2026, v0.4.10) - retour à la vue d'origine, proposé DANS la fenêtre de l'arme (le bandeau de la page est masqué par le fond sombre de la fenêtre, qui s'ouvre seule à l'arrivée). `libelleRetour` : le nom de cette vue. / EN: back to the originating view, offered INSIDE the weapon window. */
  onRetour?: () => void;
  libelleRetour?: string;
  /** FR : ⚠️ AJOUT (21/10/2026, Legendarium étape 5) - clic du bouton « Lire le Lore » (fiche Détails → Legendarium). / EN: ⚠️ ADDED - "Read the Lore" click (Details sheet → Legendarium). */
  onLireLore?: (itemHash: number, nomObjet: string) => void;
  /** FR : ⚠️ AJOUT (12/12/2026, A6) - demande « Voir les simulations » : à chaque nouvelle valeur > 0, le filtre « Seulement les … simulées » s'active. / EN: filter request. */
  filtreSimuleesDemande?: number;
  /** FR : ⚠️ AJOUT (12/12/2026, A4) - vrai quand cette partie est la vue active de la Forge : l'inventaire se charge tout seul (une fois). / EN: active part → auto-load. */
  actif?: boolean;
}

export default function InventaireArmes({ db, dbEn = null, membership, cible = null, onAjouterAuBuild, idsDansBuild, onRetour, libelleRetour = "la vue d'origine", onLireLore, filtreSimuleesDemande, actif = false }: Props) {
  const partage = useInventairePartage();   // ⚠️ AJOUT (15/12/2026, lot B, B3.3) : si non null, liste/état/erreur viennent du partage. / EN: when not null, list/state/error come from the share.
  const [piecesLocales, setPieces] = useState<GearPiece[] | null>(null);
  const [enCoursLocal, setEnCours] = useState(false);
  const [erreurLocal, setErreur] = useState<string | null>(null);
  const pieces = partage ? (partage.objets ? partage.objets.filter(estArme) : null) : piecesLocales;
  const enCours = partage ? partage.etat === "en-cours" || partage.etat === "perime" : enCoursLocal;
  const erreur = partage ? (partage.erreur ? (partage.erreur instanceof SessionExpiree ? "Votre session Bungie a expiré : reconnectez-vous, puis réessayez." : String((partage.erreur as Error).message ?? partage.erreur)) : null) : erreurLocal;
  // FR : ⚠️ CHANGÉ (24/12/2026, C2-4a) - l'état de la recherche devient `texte` + `reglages` (lus par le module pur `explorateurArmes.ts`). / EN: ⚠️ CHANGED (2026-12-24, C2-4a) - the search state becomes `texte` + `reglages` (read by the pure `explorateurArmes.ts` module).
  const [texte, setTexte] = useState("");
  const [reglages, setReglages] = useState<ReglagesArmes>(REGLAGES_ARMES_PAR_DEFAUT);
  // ⚠️ AJOUT (12/12/2026, A6) : demande « Voir les simulations » → filtre « seulement simulées » activé (une fois par demande).
  // FR : ⚠️ CHANGÉ (24/12/2026, C2-4a) : le filtre passe par `reglages.simulation`. / EN: ⚠️ CHANGED - the filter goes through `reglages.simulation`.
  useEffect(() => {
    if (typeof filtreSimuleesDemande === "number" && filtreSimuleesDemande > 0) setReglages((r) => ({ ...r, simulation: "simulees" }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtreSimuleesDemande]);
  const [indexPerks, setIndexPerks] = useState<IndexPerksArmes | null>(null);
  const [indexEnCours, setIndexEnCours] = useState(false);
  const [indexLues, setIndexLues] = useState(0);
  const hashesPieces = useMemo(() => (pieces ? [...new Set(pieces.map((p) => p.itemHash))] : null), [pieces]);
  // FR : ⚠️ CHANGÉ (26/12/2026, C2-6b, correction de relecture PR #154) - index ANGLAIS des perks construit par le hook partagé (mêmes hashs), y compris quand `dbEn` arrive EN RETARD, après l'index français. / EN: ⚠️ CHANGED - ENGLISH perk index built by the shared hook (same hashes), including when `dbEn` arrives LATE.
  const { indexPerksEn, indexEnCoursEn, indexLuesEn } = useIndexPerksAnglais(dbEn, indexPerks, hashesPieces);
  const [affichees, setAffichees] = useState(TAILLE_PAGE);
  const [ouverte, setOuverte] = useState<GearPiece | null>(null);
  // FR : les simulations viennent du MAGASIN PARTAGÉ (`storeSimulations.ts`) : la page principale les applique au score.
  const simulations = useSimulations();
  const appliquer = (transformation: (s: Simulations) => Simulations) => mettreAJourSimulations(transformation);
  const [, setMessageBuild] = useState<string | null>(null);
  // FR : ⚠️ AJOUT (v0.4.9) - une arme envoyée par un bouton « Forge » s'ouvre directement (même si l'inventaire de la Forge n'est pas chargé). / EN: an arriving target opens directly.
  useEffect(() => { if (cible) { setOuverte(cible.piece); setMessageBuild(null); } }, [cible?.demande]);   // eslint-disable-line react-hooks/exhaustive-deps


  // FR : ⚠️ AJOUT (12/12/2026, ergonomie lot A, A4) - chargement AUTOMATIQUE de l'inventaire quand la partie est active (une seule tentative par montage ; en cas d'échec, le message d'erreur existant s'affiche et le bouton « Charger mon inventaire » reste pour réessayer). Lecture seule du profil (même appel listerObjetsPossedes). / EN: auto-load when the part is active, one attempt per mount.
  const tentativeAuto = useRef(false);
  useEffect(() => { tentativeAuto.current = false; }, [membership]);   // reconnexion : on retente une fois
  useEffect(() => {
    if (partage) return;   // ⚠️ AJOUT (15/12/2026, lot B, B3.3) : avec fournisseur, le chargement auto est géré par le provider (une seule lecture). / EN: with a provider, auto-load is handled by the provider (one read).
    if (actif && membership && db && pieces === null && !enCours && !tentativeAuto.current) {
      tentativeAuto.current = true;
      void charger();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- charger est stable (fonction du composant)
  }, [actif, membership, db, pieces, enCours]);
  async function charger() {
    // ⚠️ CHANGÉ (15/12/2026, lot B, B3.3) : avec fournisseur, le chargement passe par le partage. / EN: with a provider, loading goes through the share.
    if (partage) { await partage.charger(); return; }
    if (!membership || !db) return;
    setEnCours(true); setErreur(null);
    try {
      const r = await listerObjetsPossedes(membership, db);
      setPieces(r.pieces.filter(estArme)); setAffichees(TAILLE_PAGE);
    } catch (e) {
      setErreur(e instanceof SessionExpiree ? "Votre session Bungie a expiré : reconnectez-vous, puis réessayez." : (e as Error).message);
    } finally {
      setEnCours(false);
    }
  }

  // ⚠️ AJOUT (15/12/2026, lot B, B3.4) : après une écriture RÉUSSIE en jeu (« Appliquer en jeu ») : relecture via le partage (marquerPerime), sinon rechargement local. / EN: after a SUCCESSFUL in-game write: re-read via the share (marquerPerime), else local reload.
  const apresEcritureReussie = () => { if (partage) partage.marquerPerime(); else void charger(); };
  const nbSim = (p: GearPiece) => (p.itemInstanceId ? nbColonnesSimulees(simulations, p.itemInstanceId) : 0);
  // FR : ⚠️ AJOUT (14/10/2026, v0.4.10) - les armes FAÇONNÉES (« forgées ») : calculées une fois par chargement de l'inventaire (le repli par le nom interroge le Manifest), pas à chaque affichage. / EN: crafted weapons, computed once per inventory load.
  const faconnees = useMemo(() => new Set((pieces ?? []).filter((p) => p.itemInstanceId && estFaconnee(db, p.perkHashes)).map((p) => p.itemInstanceId as string)), [pieces, db]);
  // FR : ⚠️ CHANGÉ (26/12/2026, C2-6b) - clés (noms normalisés) des perks RÉELLEMENT tirées sur chaque exemplaire : FR ∪ EN (base anglaise) quand `dbEn` est chargée. / EN: ⚠️ CHANGED - rolled perk keys per instance: FR ∪ EN when `dbEn` is loaded.
  const clesParPiece = useMemo(() => new Map((pieces ?? []).map((p) => {
    const fr = db ? hashesVersClesPerks(db, p.perkHashes) : new Set<string>();
    if (!dbEn) return [p.itemInstanceId ?? "", fr] as const;
    for (const c of hashesVersClesPerks(dbEn, p.perkHashes)) fr.add(c);
    return [p.itemInstanceId ?? "", fr] as const;
  })), [pieces, db, dbEn]);
  // FR : lot 3, point 5 : l'index des perks possibles (mode « possibles », et « tirées » pour les armes façonnées) est construit au premier usage, par morceaux, avec progression. ⚠️ CHANGÉ (26/12/2026, C2-6b, relecture PR #154) : plus de chaîne EN ici — l'index anglais est construit par `useIndexPerksAnglais` dès que `dbEn` et l'index FR sont là. / EN: ⚠️ CHANGED - no EN chain here anymore: the EN index is built by `useIndexPerksAnglais` as soon as `dbEn` and the FR index exist.
  const demarrerIndex = () => {
    if (!db || !hashesPieces || indexPerks || indexEnCours) return;
    setIndexEnCours(true); setIndexLues(0);
    construireIndexPerksArmes(db, hashesPieces, { onProgression: (n) => setIndexLues(n) })
      .then((idx) => { setIndexPerks(idx); setIndexEnCours(false); })
      .catch(() => setIndexEnCours(false));
  };
  // FR : ⚠️ AJOUT (24/12/2026, C2-4a) - les armes telles que l'explorateur les voit, + le contexte (base du jeu) fourni au module pur. / EN: ⚠️ ADDED - weapons as the explorer sees them, + the context (game DB) given to the pure module.
  const archetypesParHash = useMemo(() => {
    const cache = new Map<number, string | undefined>();
    for (const p of pieces ?? []) {
      if (cache.has(p.itemHash)) continue;
      let nom: string | undefined;
      try { nom = db ? obtenirArmatureArme(db, p.itemHash)?.nom : undefined; } catch { nom = undefined; }
      cache.set(p.itemHash, nom);
    }
    return cache;
  }, [pieces, db]);
  // FR : ⚠️ AJOUT (25/12/2026, C2-4b) - table hash → nom anglais, calculée une fois sur [pieces, dbEn] (pas à chaque frappe). / EN: ⚠️ ADDED - hash → English name table, computed once over [pieces, dbEn] (not on every keystroke).
  const nomsAnglaisParHash = useMemo(() => {
    const m = new Map<number, string>();
    if (!dbEn) return m;
    for (const p of pieces ?? []) {
      if (m.has(p.itemHash)) continue;
      try {
        const nom = obtenirDefinition<DestinyItemDefinition>(dbEn, "DestinyInventoryItemDefinition", p.itemHash)?.displayProperties?.name;
        if (nom) m.set(p.itemHash, nom);
      } catch { /* nom anglais inconnu : ignoré */ }
    }
    return m;
  }, [pieces, dbEn]);
  const armesExplorables = useMemo((): ArmeExplorable[] => (pieces ?? []).map((p) => ({
    cle: p.itemInstanceId ?? `${p.itemHash}-${p.origine}`,
    hash: p.itemHash,
    nom: p.nom ?? `Arme ${p.itemHash}`,
    nomAnglais: nomsAnglaisParHash.get(p.itemHash),   // ⚠️ AJOUT (25/12/2026, C2-4b)
    type: p.typeArme,
    slot: p.slot as string,
    rarete: p.rarete,
    element: (() => { try { return db ? obtenirElementFiltre(db, p.itemHash) : null; } catch { return null; } })(),   // FR : Manifest illisible : null, l'arme passe « Tous les éléments » sans erreur
    archetype: archetypesParHash.get(p.itemHash),
    lieu: p.origine,
    faconnee: !!p.itemInstanceId && faconnees.has(p.itemInstanceId),
    simulee: !!p.itemInstanceId && !!simulations.armes[p.itemInstanceId],
  })), [pieces, db, nomsAnglaisParHash, archetypesParHash, faconnees, simulations]);
  const pieceParCle = useMemo(() => new Map((pieces ?? []).map((p) => [p.itemInstanceId ?? `${p.itemHash}-${p.origine}`, p])), [pieces]);
  // FR : ⚠️ CHANGÉ (24/12/2026, C2-4a) - les perks surlignées de la fenêtre Détails viennent des étiquettes `perk:` du texte ; on garde la clé normalisée ET la valeur tapée (dernier recours d'affichage). / EN: ⚠️ CHANGED - the Details window's highlighted perks come from the text's `perk:` tags; both the normalized key and the typed value are kept.
  const perksSurlignees = useMemo(() => analyserRequete(texte, CLES_ARMES).criteres.filter((c) => c.cle === "perk" && !c.exclu).map((c) => ({ cle: normaliser(c.valeur), valeur: c.valeur })), [texte]);
  const explorableParCle = useMemo(() => new Map(armesExplorables.map((a) => [a.cle, a])), [armesExplorables]);
  // FR : ⚠️ AJOUT (24/12/2026, C2-4a, relecture PR #147) - nom AFFICHÉ de chaque perk tirée (clé normalisée → nom du Manifest), calculé une fois : la ligne « perks trouvés » ne montre jamais la clé normalisée. / EN: ⚠️ ADDED - display name of each rolled perk (normalized key → Manifest name), computed once.
  // FR : ⚠️ CHANGÉ (24/12/2026, C2-4a, relecture PR #147, perf) - calculée seulement quand une étiquette `perk:` est posée (sinon table vide) : des milliers de lectures de définitions pour rien sur un gros coffre. / EN: ⚠️ CHANGED - computed only when a `perk:` tag is set (else empty map): thousands of definition reads for nothing on a large vault.
  // FR : ⚠️ CHANGÉ (26/12/2026, C2-6b, correction de relecture PR #154) - nom AFFICHÉ de chaque perk tirée : lu dans la base FR ET dans la base EN, chacun enregistré sous SA clé (la clé anglaise « rampage » → « Rampage » est ainsi dans la table, pour la ligne « perks trouvés » en mode « tirées »). / EN: ⚠️ CHANGED - display name of each rolled perk: read from BOTH bases, each stored under ITS key (the English key "rampage" → "Rampage" is in the map).
  const nomParClePerks = useMemo(() => {
    const m = new Map<string, string>();
    if ((!db && !dbEn) || perksSurlignees.length === 0) return m;
    const bases = [db, dbEn].filter((b): b is Database => !!b);
    for (const p of pieces ?? []) {
      for (const h of p.perkHashes) {
        for (const b of bases) {
          const nom = obtenirDefinition<DestinyItemDefinition>(b, "DestinyInventoryItemDefinition", h)?.displayProperties?.name;
          if (nom) { const cle = normaliser(nom); if (!m.has(cle)) m.set(cle, nom); }
        }
      }
    }
    return m;
  }, [pieces, db, dbEn, perksSurlignees.length]);
  // FR : ⚠️ AJOUT (26/12/2026, C2-6b) - index de RECHERCHE = index fusionné FR+EN si la base EN est chargée ; sinon l'index FR seul, rien ne change. / EN: ⚠️ ADDED - SEARCH index = merged FR+EN index when the EN base is loaded.
  const indexRecherche = useMemo(() => (indexPerks && indexPerksEn ? fusionnerIndexBilingue(indexPerks, indexPerksEn) : indexPerks), [indexPerks, indexPerksEn]);
  const contexte = useMemo((): ContexteArmes => ({
    perksDe: (a) => {
      if (reglages.perks === "possibles" || a.faconnee) {
        if (!indexRecherche) return null;
        const entree = indexRecherche.armes[a.hash];
        return entree ? new Set(Object.values(entree.colonnes).flat()) : new Set<string>();
      }
      return clesParPiece.get(a.cle) ?? new Set<string>();
    },
    correspondPerks: (a, cles, colonnesDifferentes) => {
      if (reglages.perks === "possibles" || a.faconnee) {
        if (!indexRecherche) return null;
        return correspondPerks(indexRecherche, a.hash, [...cles], colonnesDifferentes);
      }
      const clesArme = clesParPiece.get(a.cle) ?? new Set<string>();
      return cles.every((c) => clesArme.has(c));
    },
    effetsDe: (a) => {
      // FR : ⚠️ CHANGÉ (25/12/2026, C2-4b) - mode « possibles » : descriptions des perks possibles via l'index (effetsArme) ; sinon perks tirées de l'exemplaire. ⚠️ CHANGÉ (26/12/2026, C2-6b) : descriptions lues dans la base FR ET la base EN. / EN: ⚠️ CHANGED - "possible" mode: possible-perk descriptions via the index; otherwise the instance's rolled perks. ⚠️ CHANGED (C2-6b): descriptions read from BOTH the FR and EN bases.
      if (reglages.perks === "possibles") return indexRecherche ? effetsArme(indexRecherche, a.hash) : null;
      const piece = pieceParCle.get(a.cle);
      if (!piece) return null;
      const bases = [db, dbEn].filter((b): b is Database => !!b);
      const descriptions = piece.perkHashes
        .map((h) => bases.map((b) => obtenirDefinition<DestinyItemDefinition>(b, "DestinyInventoryItemDefinition", h)?.displayProperties?.description).filter((d): d is string => !!d))
        .flat()
        .map((d) => normaliser(d));
      return descriptions.join(" ");
    },
    sourceCorrespond: (a, valeur) => (db ? matchesSourceFilter(jointureSource(db, a.hash), valeur) : false),
    antiChampionDe: (a) => (db ? obtenirAntiChampion(db, a.hash) : undefined),
  }), [reglages.perks, indexRecherche, clesParPiece, db, dbEn, pieceParCle]);
  const liste = useMemo(() => {
    if (!pieces) return [];
    return filtrerArmesExplorateur(armesExplorables, texte, reglages, contexte)
      .map((a) => pieceParCle.get(a.cle))
      .filter((p): p is GearPiece => !!p);
  }, [pieces, armesExplorables, texte, reglages, contexte, pieceParCle]);
  // FR : ⚠️ AJOUT (24/12/2026, C2-4a) - ligne `data-perks-trouves` de la carte : les perks de l'arme qui correspondent aux étiquettes `perk:` (tirées ou possibles selon le réglage). / EN: ⚠️ ADDED - the card's `data-perks-trouves` line: the weapon's perks matching the `perk:` tags (rolled or possible, per setting).
  // FR : ⚠️ CHANGÉ (24/12/2026, C2-4a, relecture PR #147) - nom affiché : perks de l'exemplaire d'abord, index en mode « possibles », valeur tapée en dernier recours — jamais la clé normalisée ; et table par clé au lieu d'un `find` par carte. / EN: ⚠️ CHANGED - display name: instance perks first, index in "possible" mode, typed value as last resort — never the normalized key; and a per-key map instead of a `find` per card.
  const perksTrouvees = (p: GearPiece): string[] => {
    if (perksSurlignees.length === 0) return [];
    const a = explorableParCle.get(p.itemInstanceId ?? `${p.itemHash}-${p.origine}`);
    if (!a) return [];
    const perks = contexte.perksDe(a);
    if (!perks) return [];
    return perksSurlignees
      .filter((c) => perks.has(c.cle))
      .map((c) => nomParClePerks.get(c.cle) ?? indexRecherche?.perks.find((x) => x.cle === c.cle)?.nom ?? c.valeur);
  };
  const appliqueReglage = (r: ReglagesArmes) => { setReglages(r); setAffichees(TAILLE_PAGE); };
  const changerTexte = (t: string) => { setTexte(t); setAffichees(TAILLE_PAGE); };
  const lignesPlusDeFiltres: LigneFiltre[] = [
    { id: "faconnee", libelle: "Façonnée", valeurNeutre: "toutes", valeur: reglages.faconnee, onChanger: (v) => appliqueReglage({ ...reglages, faconnee: v as ReglagesArmes["faconnee"] }), options: [{ valeur: "toutes", libelle: "Toutes" }, { valeur: "faconnees", libelle: "Façonnées" }, { valeur: "non-faconnees", libelle: "Non façonnées" }] },
    { id: "simulation", libelle: "Simulation", valeurNeutre: "toutes", valeur: reglages.simulation, onChanger: (v) => appliqueReglage({ ...reglages, simulation: v as ReglagesArmes["simulation"] }), options: [{ valeur: "toutes", libelle: "Toutes" }, { valeur: "simulees", libelle: "Seulement les simulées" }] },
    { id: "doublons", libelle: "Doublons", valeurNeutre: "tous", valeur: reglages.doublons, onChanger: (v) => appliqueReglage({ ...reglages, doublons: v as ReglagesArmes["doublons"] }), options: [{ valeur: "tous", libelle: "Tous" }, { valeur: "doublons", libelle: "Seulement les doublons" }] },
    { id: "lieu", libelle: "Où se trouve l'objet", valeurNeutre: "tous", valeur: reglages.lieu, onChanger: (v) => appliqueReglage({ ...reglages, lieu: v }), options: [{ valeur: "tous", libelle: "Partout" }, ...Object.entries(LIEUX).map(([valeur, libelle]) => ({ valeur, libelle }))] },
    { id: "perks", libelle: "Perks", valeurNeutre: "tirees", valeur: reglages.perks, onChanger: (v) => appliqueReglage({ ...reglages, perks: v as ReglagesArmes["perks"] }), options: [{ valeur: "tirees", libelle: "Tirées sur l'exemplaire" }, { valeur: "possibles", libelle: "Possibles sur l'arme" }] },
    { id: "colonnes", libelle: "Perks dans des colonnes différentes", valeurNeutre: "oui", valeur: reglages.colonnesDifferentes ? "oui" : "non", onChanger: (v) => appliqueReglage({ ...reglages, colonnesDifferentes: v === "oui" }), options: [{ valeur: "oui", libelle: "Oui" }, { valeur: "non", libelle: "Non" }] },
  ];



  if (!membership) return <MessagePrerequis compteManquant quoi="voir vos armes" />;   // ⚠️ CHANGÉ (12/12/2026, A3.4) : bouton « Se connecter »
  if (!db) return <MessagePrerequis manifestManquant quoi="voir vos armes" />;   // ⚠️ CHANGÉ (12/12/2026, A3.4) : bouton « Charger les données du jeu »
  const nbArmesSimulees = armesSimulees(simulations).length;

  return (
    <div>
      <p style={{ margin: "0 0 0.5rem", fontSize: "0.85rem", maxWidth: "70ch" }}>
        Vos armes (personnages et Coffre). Ouvrez une arme pour <strong>simuler</strong> un autre roll : une perk par colonne et un mod. <strong>Rien n'est modifié dans le jeu</strong> : la simulation reste dans l'appli, sur cet ordinateur.
      </p>
      <div style={{ display: "flex", gap: "0.5rem", alignItems: "center", flexWrap: "wrap", marginBottom: "0.6rem" }}>
        {pieces
          ? <BoutonAction id="actions.actualisation-inventaire" libelle="Actualisation de l'inventaire : recharger mon inventaire" onClick={charger} disabled={enCours} hauteur="2.5rem" donnees={{ "actualiser-inventaire": true }} />
          : <BoutonEquerre onClick={charger} disabled={enCours}   /* ⚠️ CHANGÉ (16/12/2026, lot B, B11-forge, règle 2) - bouton texte → BoutonEquerre (attributs conservés, style géré par la charte). / EN: text button → BoutonEquerre. */>{enCours ? "Chargement…" : "Charger mon inventaire"}</BoutonEquerre>}   {/* ⚠️ CHANGÉ (14/12/2026, lot A, A13.5) : cible 24 px. / EN: 24 px target. */}
      </div>
      {erreur && <p role="alert" style={{ fontSize: "0.8rem", color: "#e0a080", margin: "0 0 0.5rem" }}>⚠️ {erreur}</p>}
      {pieces && (
        <>
          {/* FR : ⚠️ CHANGÉ (24/12/2026, C2-4a) - zone de recherche, rangée de filtres, « Plus de filtres » et barre de résultat : le composant commun `ExplorateurForge`. / EN: ⚠️ CHANGED - search field, filter row, "More filters" and result bar: the shared `ExplorateurForge` component. */}
          <ExplorateurForge
            texte={texte}
            onTexte={changerTexte}
            reglages={reglages}
            onReglages={appliqueReglage}
            types={[...new Set((pieces ?? []).map((p) => p.typeArme).filter(Boolean) as string[])].sort((a, b) => a.localeCompare(b, "fr"))}
            raretes={[...new Set((pieces ?? []).map((p) => p.rarete).filter(Boolean) as string[])].sort((a, b) => a.localeCompare(b, "fr"))}
            archetypes={[...new Set(armesExplorables.map((a) => a.archetype).filter(Boolean) as string[])].sort((a, b) => a.localeCompare(b, "fr"))}
            nbResultats={liste.length}
            total={pieces.length}
            libelleTotal="dans l'inventaire"
            unite="armes"
            suggestionsPerks={(debut) => (indexRecherche ? suggestionsPerks(indexRecherche, debut).map((s) => ({ valeur: s.cle, libelle: s.nom })) : [])}
            onIndexPerksDemande={demarrerIndex}
            indexPerksEnCours={indexEnCours || indexEnCoursEn}
            indexPerksLues={indexLues + indexLuesEn}
            lignesPlusDeFiltres={lignesPlusDeFiltres}
            nbSimulations={nbArmesSimulees}
            onEffacerSimulations={() => appliquer(() => SIMULATIONS_VIDES())}
          />
          <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(17rem, 1fr))", gap: "0.5rem" }}>
            {liste.slice(0, affichees).map((p) => (
              <li key={p.itemInstanceId ?? `${p.itemHash}-${p.origine}`}>
                {/* FR : ⚠️ CHANGÉ (04/11/2026, retour utilisateur : icône « Appliquer en jeu » DANS la carte, comme les armures) - la carte devient un div role=button (HTML interdit les boutons imbriqués) ; mêmes attributs data pour les tests. / EN: the card is now a div role=button so the apply icon can live INSIDE it. */}
                <div role="button" tabIndex={0} onClick={() => setOuverte(p)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") setOuverte(p); }} data-arme-possedee={p.itemInstanceId ?? ""} data-lieu={p.origine ?? ""} data-simulee={nbSim(p) > 0 ? "1" : ""} data-faconnee={p.itemInstanceId && faconnees.has(p.itemInstanceId) ? "1" : ""}
                  style={{ textAlign: "left", display: "flex", flexDirection: "column", gap: "0.35rem", padding: "0.4rem", background: "#12151c", color: "var(--fa-texte)", border: `1px solid ${couleurRarete(p)}`, borderRadius: 8, cursor: "pointer" }}>
                  <div style={{ display: "flex", gap: "0.5rem", alignItems: "flex-start" }}>
                  {/* FR : ⚠️ CHANGÉ (14/10/2026, v0.4.10) - ARME FAÇONNÉE : l'icône du jeu (teinte saumon corail) est posée EN BAS À GAUCHE de la vignette de l'arme, comme dans le jeu (demande de l'utilisateur, avec capture). Elle remplace le texte « 🔧 Façonnée » ; nom accessible et infobulle sur l'enveloppe. / EN: ⚠️ CHANGED - the game's icon at the bottom-left of the weapon tile. */}
                  <VignetteArme icone={p.icone} taille={44} reserverPlace faconnee={!!p.itemInstanceId && faconnees.has(p.itemInstanceId)} db={db} itemHash={p.itemHash} />
                  <span style={{ minWidth: 0 }}>
                    <strong style={{ fontSize: "0.85rem", display: "block" }}>{p.nom ?? `Arme ${p.itemHash}`}</strong>   {/* bloc : les icônes passent sous le nom, comme sur les cartes de la Collection */}
                    <IconesArme db={db} itemHash={p.itemHash} type={p.typeArme} slot={p.slot as string} texteAccessible={[p.typeArme, LIBELLES_SLOT[p.slot as string], p.elementArme].filter(Boolean).join(", ")} />
                    <span data-lieu-texte="" style={{ display: "block", fontSize: "0.75rem", color: "#9a968a" }}>{LIEUX[p.origine ?? ""] ?? "Lieu inconnu"}{p.equipe ? " · équipée" : ""}</span>
                    {/* FR : ⚠️ AJOUT (24/12/2026, C2-4a) - quand le texte contient une étiquette `perk:`, la carte liste sous le lieu les perks de l'arme qui correspondent, en cyan. / EN: ⚠️ ADDED - when the text has a `perk:` tag, the card lists under the location the weapon's matching perks, in cyan. */}
                    {perksSurlignees.length > 0 && <span data-perks-trouves="" style={{ display: "block", fontSize: "0.75rem", color: "#52e7ff" }}>{perksTrouvees(p).join(" · ")}</span>}
                    {nbSim(p) > 0 && <span data-badge-simulation="" style={{ fontSize: "0.75rem", color: "#e8c547" }}>Simulation ({nbSim(p)} colonne{nbSim(p) > 1 ? "s" : ""})</span>}
                  </span>
                  </div>
                  {/* FR : ⚠️ AJOUT (04/11/2026, mods-phase-2 variante B) - icône seule « Appliquer en jeu » dans la CARTE d'arme (visible uniquement si la simulation diffère du réel) ; le clic ouvre l'écran de confirmation, sans ouvrir la fenêtre Détails. / EN: icon-only "Apply in game" inside the weapon card. */}
                  <div onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()} style={{ display: "flex" }}>
                    <AppliquerEnJeu db={db} membership={membership} piece={p} compact onSucces={apresEcritureReussie} />
                  </div>
                </div>
              </li>
            ))}
          </ul>
          {liste.length > affichees && <BoutonEquerre onClick={() => setAffichees((n) => n + TAILLE_PAGE)}   /* ⚠️ CHANGÉ (16/12/2026, lot B, B11-forge, règle 2) - bouton texte → BoutonEquerre (attributs conservés, style géré par la charte). / EN: text button → BoutonEquerre. */>Afficher plus ({liste.length - affichees} restantes)</BoutonEquerre>}
        </>
      )}
      {/* FR : ⚠️ CHANGÉ (30/10/2026) - la fenêtre est maintenant LA FENÊTRE UNIQUE `FenetreDetailsPiece` (même contenu, mêmes emplacements que dans Build Analyzer). / EN: ⚠️ CHANGED - the single shared details window. */}
      {/* FR : ⚠️ AJOUT (12/12/2026, ergonomie lot A, A0ter) - comme InventaireArmures : `membership` + `onAppliqueEnJeu` pour afficher « Appliquer en jeu » dans Détails. */}
      {ouverte && (
        <FenetreDetailsPiece db={db} piece={ouverte} membership={membership} onAppliqueEnJeu={apresEcritureReussie} onFermer={() => setOuverte(null)} onLireLore={onLireLore} onRetour={cible && onRetour ? onRetour : undefined} libelleRetour={libelleRetour} onAjouterAuBuild={onAjouterAuBuild} dejaDansBuild={!!(ouverte.itemInstanceId && idsDansBuild?.has(ouverte.itemInstanceId))} perksSurlignees={perksSurlignees.map((c) => c.cle)} />
      )}
    </div>
  );
}
