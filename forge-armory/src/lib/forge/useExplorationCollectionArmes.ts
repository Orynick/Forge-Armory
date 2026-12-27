// FR : ⚠️ AJOUT (27/12/2026, ergonomie lot C2, C2-6c1) - données de recherche de l'écran « Collection › Armes » de la Forge, sorties telles quelles de `CollectionArmes.tsx` (préparation du bloc compact « Trouver un objet », C2-6c2, spec §2.7) : AUCUN changement de comportement. `actif` (défaut true) : tant qu'il est faux, le hook ne lance AUCUN chargement (pas de catalogue, pas de collections, pas d'index) et rend `null`. / EN: ⚠️ ADDED - search data of the Forge "Collection › Weapons" screen, moved as-is from `CollectionArmes.tsx` (preparation for the compact "Find an item" block, C2-6c2); NO behavior change. `actif` (default true): while false, NO load is started and the hook returns null.
import { useEffect, useMemo, useState } from "react";
import type { Database } from "sql.js";
import type { DestinyMembership } from "../bungie/api";
import { construireCatalogueArmes, valeursDistinctes, type ArmeCatalogue } from "../manifest/catalogueArmes";
import { construireIndexPerksArmes, correspondPerks, effetsArme, fusionnerIndexBilingue, type IndexPerksArmes } from "../manifest/indexPerksArmes";
import { obtenirDefinition } from "../manifest/download";
import { obtenirAntiChampion } from "../manifest/doctrine";
import { jointureSource } from "../../data/sourceObjet";
import { matchesSourceFilter } from "../../data/sourceFilter";
import type { DestinyItemDefinition } from "../../types/manifest";
import type { ArmeExplorable, ContexteArmes, ReglagesArmes } from "./explorateurArmes";
import { classerObtention } from "../bungie/collections";
import { useCollectionsCompte } from "./useCollectionsCompte";
import { useIndexPerksAnglais } from "../useIndexPerksAnglais";   // ⚠️ C2-6b (relecture PR #154) : index anglais, même quand dbEn arrive en retard. / EN: EN index, even when dbEn arrives late.

export interface ExplorationCollectionArmes {
  /** FR : catalogue brut (pour les cartes), ou null (chargement / inactif). / EN: raw catalog (for the cards), or null (loading / inactive). */
  armes: ArmeCatalogue[] | null;
  lues: number;
  erreur: string | null;
  obtenus: ReturnType<typeof useCollectionsCompte>["obtenus"];
  raisonCollections: string | null;
  /** FR : les armes telles que l'explorateur les voit, ou null si inactif. / EN: weapons as the explorer sees them, or null when inactive. */
  explorables: ArmeExplorable[] | null;
  /** FR : contexte fourni au module pur, ou null si inactif. / EN: context given to the pure module, or null when inactive. */
  contexte: ContexteArmes | null;
  valeursMenus: { types: string[]; raretes: string[]; archetypes: string[] };
  /** FR : total T de la barre pour le champ « Définitions » demandé. / EN: bar total T for the requested "Definitions" field. */
  totalPour: (definitions: ReglagesArmes["definitions"]) => number;
  /** FR : index de recherche (fusionné FR+EN si dbEn chargée), état de construction et démarrage manuel. / EN: search index (merged FR+EN when dbEn is loaded), build state and manual start. */
  indexRecherche: IndexPerksArmes | null;
  indexEnCours: boolean;
  indexLues: number;
  demarrerIndex: () => void;
}

export function useExplorationCollectionArmes({ db, dbEn = null, membership, actif = true }: { db: Database | null; dbEn?: Database | null; membership: DestinyMembership | null; actif?: boolean }): ExplorationCollectionArmes {
  const [armes, setArmes] = useState<ArmeCatalogue[] | null>(null);
  const [lues, setLues] = useState(0);
  const [erreur, setErreur] = useState<string | null>(null);
  const { obtenus, raisonCollections } = useCollectionsCompte(membership, actif);

  // FR : le catalogue se construit (une fois par Manifest) pendant que l'écran reste réactif. / EN: the catalog is built (once per Manifest) while the screen stays responsive.
  useEffect(() => {
    setArmes(null); setErreur(null); setLues(0);
    if (!actif || !db) return;   // ⚠️ C2-6c1 : inactif → aucun chargement
    let annule = false;
    construireCatalogueArmes(db, { onProgression: (n) => !annule && setLues(n) })
      .then((liste) => !annule && setArmes(liste))
      .catch((e) => !annule && setErreur((e as Error).message));
    return () => { annule = true; };
  }, [db, actif]);

  const hashesCatalogue = useMemo(() => (armes ? armes.map((a) => a.hash) : null), [armes]);
  const [indexPerks, setIndexPerks] = useState<IndexPerksArmes | null>(null);
  const [indexEnCours, setIndexEnCours] = useState(false);
  const [indexLues, setIndexLues] = useState(0);
  // FR : index ANGLAIS des perks construit par le hook partagé (mêmes hashs), y compris quand `dbEn` arrive EN RETARD (C2-6b, relecture PR #154). / EN: ENGLISH perk index built by the shared hook (same hashes), including when `dbEn` arrives LATE.
  const { indexPerksEn, indexEnCoursEn, indexLuesEn } = useIndexPerksAnglais(dbEn, indexPerks, hashesCatalogue);   // ⚠️ CHANGÉ (27/12/2026, C2-6c1, relecture PR #155) : `dbEn` tel quel, plus `actif ? dbEn : null` — l'index EN ne se construit que si l'index FR existe, et l'index FR ne démarre jamais tant que le hook est inactif (`demarrerIndex` s'arrête sur `!actif`) ; mais il ne faut pas effacer l'index EN quand la partie est cachée (actif repasse à false en changeant de partie). / EN: dbEn as-is — no EN index is wiped when the part is hidden.
  // FR : ⚠️ AJOUT (25/12/2026, C2-4b) - table hash → nom anglais, calculée une fois sur [armes, dbEn] (pas à chaque frappe). / EN: ⚠️ ADDED - hash → English name table, computed once over [armes, dbEn].
  const nomsAnglaisParHash = useMemo(() => {
    const m = new Map<number, string>();
    if (!dbEn) return m;
    for (const a of armes ?? []) {
      if (m.has(a.hash)) continue;
      try {
        const nom = obtenirDefinition<DestinyItemDefinition>(dbEn, "DestinyInventoryItemDefinition", a.hash)?.displayProperties?.name;
        if (nom) m.set(a.hash, nom);
      } catch { /* nom anglais inconnu : ignoré */ }
    }
    return m;
  }, [armes, dbEn]);
  // FR : les armes telles que l'explorateur les voit. / EN: weapons as the explorer sees them.
  const explorables = useMemo((): ArmeExplorable[] | null => {
    if (!actif && !armes) return null;   // ⚠️ C2-6c1 : inactif ET aucune donnée chargée → null ; inactif avec données chargées (partie cachée de la Forge) → on garde le rendu, comme avant
    return (armes ?? []).map((a) => ({
      cle: String(a.hash),
      hash: a.hash,
      nom: a.nom,
      nomAnglais: nomsAnglaisParHash.get(a.hash),
      type: a.type,
      slot: a.slot,
      rarete: a.rarete,
      element: a.element,
      archetype: a.armature,
      obtention: classerObtention(a.collectibleHash, obtenus),
      dansCollections: !!a.collectibleHash,
    }));
  }, [actif, armes, nomsAnglaisParHash, obtenus]);
  // FR : ⚠️ AJOUT (26/12/2026, C2-6b) - index de RECHERCHE = index fusionné FR+EN si la base EN est chargée ; sinon l'index FR seul. / EN: ⚠️ ADDED - SEARCH index = merged FR+EN index when the EN base is loaded; otherwise the FR index alone.
  const indexRecherche = useMemo(() => (indexPerks && indexPerksEn ? fusionnerIndexBilingue(indexPerks, indexPerksEn) : indexPerks), [indexPerks, indexPerksEn]);
  // FR : contexte fourni au module pur. / EN: context given to the pure module.
  const contexte = useMemo((): ContexteArmes | null => {
    if (!actif && !armes) return null;   // ⚠️ C2-6c1 : inactif ET aucune donnée chargée → null ; inactif avec données chargées (partie cachée de la Forge) → on garde le rendu, comme avant
    return {
      perksDe: (a) => {
        if (!indexRecherche) return null;
        const entree = indexRecherche.armes[a.hash];
        return entree ? new Set(Object.values(entree.colonnes).flat()) : new Set<string>();
      },
      correspondPerks: (a, cles, colonnesDifferentes) => (indexRecherche ? correspondPerks(indexRecherche, a.hash, [...cles], colonnesDifferentes) : null),
      effetsDe: (a) => (indexRecherche ? effetsArme(indexRecherche, a.hash) : null),
      sourceCorrespond: (a, valeur) => (db ? matchesSourceFilter(jointureSource(db, a.hash), valeur) : false),
      antiChampionDe: (a) => (db ? obtenirAntiChampion(db, a.hash) : undefined),
    };
  }, [actif, indexRecherche, db]);
  // FR : ⚠️ lot 3, point 5 + C2-4b : l'index des perks possibles de tout le catalogue est lu PAR MORCEAUX au premier besoin ; l'écran déclenche `demarrerIndex` dès que le texte n'est pas vide. ⚠️ C2-6b (relecture PR #154) : l'index anglais est construit par `useIndexPerksAnglais`. / EN: ⚠️ CHANGED - the screen triggers `demarrerIndex` as soon as the text is not empty.
  const demarrerIndex = () => {
    if (!actif || !db || !hashesCatalogue || indexPerks || indexEnCours) return;
    setIndexEnCours(true); setIndexLues(0);
    construireIndexPerksArmes(db, hashesCatalogue, { onProgression: (n) => setIndexLues(n) })
      .then((idx) => { setIndexPerks(idx); setIndexEnCours(false); })
      .catch(() => setIndexEnCours(false));
  };
  const valeursMenus = useMemo(() => ({
    types: valeursDistinctes(armes ?? [], "type"),
    raretes: valeursDistinctes(armes ?? [], "rarete"),
    archetypes: valeursDistinctes(armes ?? [], "armature"),
  }), [armes]);
  // FR : total de la barre = armes du champ « Définitions » demandé. / EN: bar total = weapons of the requested "Definitions" field.
  const totalPour = useMemo(() => (definitions: ReglagesArmes["definitions"]) => {
    if (!armes) return 0;
    if (definitions === "toutes") return armes.length;
    return armes.filter((a) => (definitions === "collections" ? !!a.collectibleHash : !a.collectibleHash)).length;
  }, [armes]);
  return {
    armes, lues, erreur, obtenus, raisonCollections,
    explorables, contexte, valeursMenus, totalPour,
    indexRecherche, indexEnCours: indexEnCours || indexEnCoursEn, indexLues: indexLues + indexLuesEn,
    demarrerIndex,
  };
}
