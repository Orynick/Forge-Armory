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
import { useInventairePartage } from "../lib/inventairePartage";   // ⚠️ AJOUT (15/12/2026, lot B, B3.3) : inventaire partagé si fournisseur présent (la source des exemplaires et la relecture après écriture passent par le hook C2-6c1 ; le partage reste lu ici pour `apresEcritureReussie`). / EN: shared inventory when a provider is present.
import { normaliser } from "../lib/manifest/search";
import { obtenirDefinition } from "../lib/manifest/download";
import type { DestinyItemDefinition } from "../types/manifest";
import { suggestionsPerks } from "../lib/manifest/indexPerksArmes";   // ⚠️ AJOUT (30/11/2026, draft-stats-arme, lot 3) : suggestions de perks dans la recherche
import { nbColonnesSimulees, armesSimulees, SIMULATIONS_VIDES, Simulations } from "../lib/forge/simulation";
import { useSimulations, mettreAJourSimulations } from "../lib/forge/storeSimulations";   // ⚠️ v0.4.9 : magasin PARTAGÉ avec la page principale (le score réagit)
import IconesArme from "./IconesArme";
import BoutonAction from "./BoutonAction";   // ⚠️ AJOUT (30/10/2026) : boutons d'action visuels de la charte
import FenetreDetailsPiece from "./FenetreDetailsPiece";
import AppliquerEnJeu from "./AppliquerEnJeu";   // ⚠️ AJOUT (04/11/2026, mods-phase-2 variante B + visuels fournis) : icône « Appliquer en jeu » dans la carte d’arme   // ⚠️ AJOUT (30/10/2026) : la fenêtre de détails UNIQUE (Build Analyzer et Forge)
import ExplorateurForge, { LIBELLES_SLOT } from "./ExplorateurForge";   // ⚠️ AJOUT (24/12/2026, C2-4a) : explorateur commun (recherche, filtres, barre de résultat)
import { CLES_ARMES, filtrerArmesExplorateur, REGLAGES_ARMES_PAR_DEFAUT, type ReglagesArmes } from "../lib/forge/explorateurArmes";
import { analyserRequete } from "../lib/recherche/requete";
import { useExplorationInventaireArmes } from "../lib/forge/useExplorationInventaireArmes";   // ⚠️ AJOUT (27/12/2026, ergonomie lot C2, C2-6c1) : données de recherche déplacées dans le hook partagé (sans changement de comportement). / EN: search data moved to the shared hook.
import type { LigneFiltre } from "./charte/PlusDeFiltres";
// FR : ⚠️ AJOUT (23/10/2026, audit) - styles partagés des fenêtres liste (dedup). / EN: ⚠️ ADDED - shared list-window styles (dedup).
import { couleurRarete } from "../lib/forge/stylesListes";

const TAILLE_PAGE = 60;
// FR : ⚠️ CHANGÉ (27/12/2026, ergonomie lot C2, C2-6c1) - SLOTS_ARME/estArme partent dans le hook (filtrage des armes dans la source des exemplaires). / EN: ⚠️ CHANGED - SLOTS_ARME/estArme moved to the hook.
// FR : ⚠️ AJOUT (24/10/2026, tests post-audit, point 5.8) - « Courrier » dans
// les libellés de lieu : un objet en attente au postmaster est listé (origine
// « courrier »), même s'il ne peut pas être simulé ici.
// EN: ADDED - "Courrier" in the location labels: a postmaster item is listed
// (origin "courrier"), even though it cannot be simulated here.
const LIEUX: Record<string, string> = { titan: "Titan", chasseur: "Chasseur", arcaniste: "Arcaniste", coffre: "Coffre", courrier: "Courrier" };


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
  actif?: boolean;  /** FR : ⚠️ AJOUT (27/12/2026, ergonomie lot C2, C2-6c2) - demande « Voir dans la Forge » du bloc compact : { texte, reglages, demande } appliqués quand `demande` change. / EN: ⚠️ ADDED. */
  demandeRecherche?: { texte: string; reglages: ReglagesArmes; demande: number };

}

export default function InventaireArmes({ db, dbEn = null, membership, cible = null, onAjouterAuBuild, idsDansBuild, onRetour, libelleRetour = "la vue d'origine", onLireLore, filtreSimuleesDemande, actif = false, demandeRecherche }: Props) {
  const partage = useInventairePartage();   // ⚠️ AJOUT (15/12/2026, lot B, B3.3) : si non null, la relecture après une écriture réussie passe par `marquerPerime` (ici) ; la source des exemplaires elle-même est gérée par le hook (C2-6c1). / EN: when not null, the post-write re-read goes through `marquerPerime`; the instance source itself is handled by the hook.
  // FR : ⚠️ CHANGÉ (24/12/2026, C2-4a) - l'état de la recherche devient `texte` + `reglages` (lus par le module pur `explorateurArmes.ts`). / EN: ⚠️ CHANGED (2026-12-24, C2-4a) - the search state becomes `texte` + `reglages` (read by the pure `explorateurArmes.ts` module).
  const [texte, setTexte] = useState("");
  // FR : ⚠️ AJOUT (27/12/2026, ergonomie lot C2, C2-6c2) - demande « Voir dans la Forge » du bloc compact : applique texte et réglages quand `demande` change. Prop facultative : sans elle, rien ne change. / EN: ⚠️ ADDED - compact block's Forge link: applies text and settings when `demande` changes.
  const demandeRef = useRef(0);
  useEffect(() => {
    const d = demandeRecherche;
    if (d && typeof d.demande === "number" && d.demande > demandeRef.current) {
      demandeRef.current = d.demande;
      setTexte(d.texte);
      setReglages(d.reglages);
      setAffichees(TAILLE_PAGE);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [demandeRecherche?.demande]);
  const [reglages, setReglages] = useState<ReglagesArmes>(REGLAGES_ARMES_PAR_DEFAUT);
  // ⚠️ AJOUT (12/12/2026, A6) : demande « Voir les simulations » → filtre « seulement simulées » activé (une fois par demande).
  // FR : ⚠️ CHANGÉ (24/12/2026, C2-4a) : le filtre passe par `reglages.simulation`. / EN: ⚠️ CHANGED - the filter goes through `reglages.simulation`.
  useEffect(() => {
    if (typeof filtreSimuleesDemande === "number" && filtreSimuleesDemande > 0) setReglages((r) => ({ ...r, simulation: "simulees" }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtreSimuleesDemande]);
  const [affichees, setAffichees] = useState(TAILLE_PAGE);
  const [ouverte, setOuverte] = useState<GearPiece | null>(null);
  // FR : ⚠️ CHANGÉ (27/12/2026, ergonomie lot C2, C2-6c1) - données de recherche déplacées dans `useExplorationInventaireArmes` (source des exemplaires, chargement auto, explorables, contexte, index FR+EN, tables des cartes) : AUCUN changement de comportement. L'écran garde son état d'interface (texte, réglages, pagination, fenêtre, simulations). `onRecharge` rend le `setAffichees(TAILLE_PAGE)` d'origine après un chargement local. / EN: ⚠️ CHANGED - search data moved to `useExplorationInventaireArmes`; the screen keeps its UI state.
  const { pieces, enCours, erreur, recharger, explorables: armesExplorables, contexte, pieceParCle, valeursMenus, total, indexRecherche, indexEnCours, indexLues, demarrerIndex, faconnees } = useExplorationInventaireArmes({ db, dbEn, membership, actif, reglagesPerks: reglages.perks, onRecharge: () => setAffichees(TAILLE_PAGE) });
  // FR : ⚠️ CORRIGÉ (28/12/2026, BUG-PERKS-FACONNEES-INVENTAIRE, C2-4 ter) - l'index des perks possibles démarre DÈS QUE la recherche n'est pas vide (comme `CollectionArmes.tsx`), et aussi quand l'inventaire arrive APRÈS le texte (lien « Voir dans la Forge » avec inventaire pas encore chargé) : sinon un mot libre ou une étiquette arrivée toute faite oubliait en silence les armes façonnées (leurs perks possibles valent null tant que l'index n'existe pas). L'appel depuis les suggestions (`onIndexPerksDemande={demarrerIndex}`) est conservé ; `demarrerIndex` se garde tout seul s'il manque quelque chose. / EN: ⚠️ FIXED - the possible-perks index starts as soon as the search is non-empty (like `CollectionArmes.tsx`), and when the inventory arrives after the text; the suggestions call is kept.
  useEffect(() => {
    if (texte.trim() !== "" && pieces && !indexRecherche && !indexEnCours) demarrerIndex();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [texte, pieces, db, indexRecherche, indexEnCours]);
  // FR : les simulations viennent du MAGASIN PARTAGÉ (`storeSimulations.ts`) : la page principale les applique au score.
  const simulations = useSimulations();
  const appliquer = (transformation: (s: Simulations) => Simulations) => mettreAJourSimulations(transformation);
  const [, setMessageBuild] = useState<string | null>(null);
  // FR : ⚠️ AJOUT (v0.4.9) - une arme envoyée par un bouton « Forge » s'ouvre directement (même si l'inventaire de la Forge n'est pas chargé). / EN: an arriving target opens directly.
  useEffect(() => { if (cible) { setOuverte(cible.piece); setMessageBuild(null); } }, [cible?.demande]);   // eslint-disable-line react-hooks/exhaustive-deps

  // ⚠️ AJOUT (15/12/2026, lot B, B3.4) : après une écriture RÉUSSIE en jeu (« Appliquer en jeu ») : relecture via le partage (marquerPerime), sinon rechargement local. / EN: after a SUCCESSFUL in-game write: re-read via the share (marquerPerime), else local reload. ⚠️ CHANGÉ (27/12/2026, C2-6c1) : le rechargement local passe par `recharger` du hook.
  const apresEcritureReussie = () => { if (partage) partage.marquerPerime(); else recharger(); };
  const nbSim = (p: GearPiece) => (p.itemInstanceId ? nbColonnesSimulees(simulations, p.itemInstanceId) : 0);
  // FR : ⚠️ AJOUT (24/12/2026, C2-4a) - les perks surlignées de la fenêtre Détails viennent des étiquettes `perk:` du texte ; on garde la clé normalisée ET la valeur tapée (dernier recours d'affichage). / EN: ⚠️ CHANGED - the Details window's highlighted perks come from the text's `perk:` tags; both the normalized key and the typed value are kept.
  const perksSurlignees = useMemo(() => analyserRequete(texte, CLES_ARMES).criteres.filter((c) => c.cle === "perk" && !c.exclu).map((c) => ({ cle: normaliser(c.valeur), valeur: c.valeur })), [texte]);
  // FR : ⚠️ CHANGÉ (27/12/2026, ergonomie lot C2, C2-6c1) - `armesExplorables` vient du hook (même calcul, déplacé) ; `explorableParCle` reste ici (table par clé pour la ligne cyan des cartes). / EN: ⚠️ CHANGED - `armesExplorables` comes from the hook; `explorableParCle` stays here.
  const explorableParCle = useMemo(() => new Map((armesExplorables ?? []).map((a) => [a.cle, a])), [armesExplorables]);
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
  // FR : ⚠️ CHANGÉ (27/12/2026, ergonomie lot C2, C2-6c1) - `indexRecherche` (fusion FR+EN) et `contexte` viennent du hook (mêmes calculs, déplacés). / EN: ⚠️ CHANGED - `indexRecherche` (merged FR+EN) and `contexte` come from the hook.
  const liste = useMemo(() => {
    if (!pieces || !armesExplorables || !contexte) return [];
    return filtrerArmesExplorateur(armesExplorables, texte, reglages, contexte)
      .map((a) => pieceParCle.get(a.cle))
      .filter((p): p is GearPiece => !!p);
  }, [pieces, armesExplorables, texte, reglages, contexte, pieceParCle]);
  // FR : ⚠️ AJOUT (24/12/2026, C2-4a) - ligne `data-perks-trouves` de la carte : les perks de l'arme qui correspondent aux étiquettes `perk:` (tirées ou possibles selon le réglage). / EN: ⚠️ ADDED - the card's `data-perks-trouves` line: the weapon's perks matching the `perk:` tags (rolled or possible, per setting).
  // FR : ⚠️ CHANGÉ (24/12/2026, C2-4a, relecture PR #147) - nom affiché : perks de l'exemplaire d'abord, index en mode « possibles », valeur tapée en dernier recours — jamais la clé normalisée ; et table par clé au lieu d'un `find` par carte. / EN: ⚠️ CHANGED - display name: instance perks first, index in "possible" mode, typed value as last resort — never the normalized key; and a per-key map instead of a `find` per card.
  const perksTrouvees = (p: GearPiece): string[] => {
    if (perksSurlignees.length === 0 || !contexte) return [];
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
          ? <BoutonAction id="actions.actualisation-inventaire" libelle="Actualisation de l'inventaire : recharger mon inventaire" onClick={recharger} disabled={enCours} hauteur="2.5rem" donnees={{ "actualiser-inventaire": true }} />
          : <BoutonEquerre onClick={recharger} disabled={enCours}   /* ⚠️ CHANGÉ (16/12/2026, lot B, B11-forge, règle 2) - bouton texte → BoutonEquerre (attributs conservés, style géré par la charte). / EN: text button → BoutonEquerre. */>{enCours ? "Chargement…" : "Charger mon inventaire"}</BoutonEquerre>}   {/* ⚠️ CHANGÉ (14/12/2026, lot A, A13.5) : cible 24 px. / EN: 24 px target. */}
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
            types={valeursMenus.types}
            raretes={valeursMenus.raretes}
            archetypes={valeursMenus.archetypes}
            nbResultats={liste.length}
            total={total}
            libelleTotal="dans l'inventaire"
            unite="armes"
            // FR : ⚠️ CHANGÉ (28/12/2026, ergonomie lot C2, C2-11) - la VALEUR d'une suggestion de perk est le NOM affiché (accentué), pas la clé normalisée : l'étiquette posée garde ses accents (« perk : Frénésie »), et le lien « Voir dans la Forge » emporte `perk:Frénésie`. Le résultat ne change pas (correspondance sur le nom normalisé) ; les espaces restent entre guillemets (`ChampRecherche.choisirSuggestion`). / EN: ⚠️ CHANGED - a perk suggestion's VALUE is the display NAME (accented), not the normalized key.
            suggestionsPerks={(debut) => (indexRecherche ? suggestionsPerks(indexRecherche, debut).map((s) => ({ valeur: s.nom, libelle: s.nom })) : [])}
            onIndexPerksDemande={demarrerIndex}
            indexPerksEnCours={indexEnCours}
            indexPerksLues={indexLues}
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
