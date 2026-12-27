// FR : ⚠️ AJOUT (27/12/2026, ergonomie lot C2, C2-6c1) - données de recherche de l'écran « Inventaire › Armes » de la Forge, sorties telles quelles de `InventaireArmes.tsx` (préparation du bloc compact « Trouver un objet », C2-6c2, spec §2.7) : AUCUN changement de comportement. `actif` (défaut true) : tant qu'il est faux, le hook ne lance AUCUN chargement (ni inventaire, ni index) et rend `null` ; à vrai, c'est le `actif` actuel de l'écran (chargement auto quand la partie est active). `reglagesPerks` = mode « Perks : tirées / possibles » (le contexte en dépend). / EN: ⚠️ ADDED - search data of the Forge "Inventory › Weapons" screen, moved as-is from `InventaireArmes.tsx`; NO behavior change. `actif` (default true): while false, NO load is started and the hook returns null; when true, it is the screen's current `actif` (auto-load when the part is active). `reglagesPerks` = "rolled / possible" perks mode (the context depends on it).
import { useEffect, useMemo, useRef, useState } from "react";
import type { Database } from "sql.js";
import type { DestinyMembership } from "../bungie/api";
import type { GearPiece } from "../../types/build";
import { listerObjetsPossedes } from "../bungie/inventaire";
import { SessionExpiree } from "../bungie/oauth";
import { useInventairePartage } from "../inventairePartage";
import { obtenirElementFiltre, obtenirAntiChampion, obtenirArmatureArme } from "../manifest/doctrine";
import { normaliser } from "../manifest/search";
import { obtenirDefinition } from "../manifest/download";
import type { DestinyItemDefinition } from "../../types/manifest";
import { construireIndexPerksArmes, correspondPerks, hashesVersClesPerks, effetsArme, fusionnerIndexBilingue, type IndexPerksArmes } from "../manifest/indexPerksArmes";
import { estFaconnee } from "./faconnee";
import { useSimulations } from "./storeSimulations";
import { jointureSource } from "../../data/sourceObjet";
import { matchesSourceFilter } from "../../data/sourceFilter";
import type { ArmeExplorable, ContexteArmes, ReglagesArmes } from "./explorateurArmes";
import { useIndexPerksAnglais } from "../useIndexPerksAnglais";   // ⚠️ C2-6b (relecture PR #154) : index anglais, même quand dbEn arrive en retard. / EN: EN index, even when dbEn arrives late.

const SLOTS_ARME = ["cinetique", "energie", "lourde"];
const estArme = (p: GearPiece) => SLOTS_ARME.includes(p.slot as string);

export interface ExplorationInventaireArmes {
  /** FR : exemplaires possédés (armes seules), ou null (chargement / inactif). / EN: owned instances (weapons only), or null (loading / inactive). */
  pieces: GearPiece[] | null;
  enCours: boolean;
  erreur: string | null;
  /** FR : recharge la source (partage, ou chargement local comme aujourd'hui). / EN: reloads the source (share, or local load as today). */
  recharger: () => void;
  explorables: ArmeExplorable[] | null;
  contexte: ContexteArmes | null;
  /** FR : table cle → exemplaire (filtrage + cartes). / EN: key → instance map (filtering + cards). */
  pieceParCle: Map<string, GearPiece>;
  valeursMenus: { types: string[]; raretes: string[]; archetypes: string[] };
  total: number;
  indexRecherche: IndexPerksArmes | null;
  indexEnCours: boolean;
  indexLues: number;
  demarrerIndex: () => void;
  /** FR : armes façonnées (« forgées »), par identifiant d'exemplaire (cartes). / EN: crafted weapons, by instance id (cards). */
  faconnees: Set<string>;
}

export function useExplorationInventaireArmes({ db, dbEn = null, membership, actif = true, reglagesPerks, onRecharge }: { db: Database | null; dbEn?: Database | null; membership: DestinyMembership | null; actif?: boolean; reglagesPerks: ReglagesArmes["perks"]; onRecharge?: () => void }): ExplorationInventaireArmes {
  const partage = useInventairePartage();   // ⚠️ AJOUT (15/12/2026, lot B, B3.3) : si non null, liste/état/erreur viennent du partage. / EN: when not null, list/state/error come from the share.
  const [piecesLocales, setPieces] = useState<GearPiece[] | null>(null);
  const [enCoursLocal, setEnCours] = useState(false);
  const [erreurLocal, setErreur] = useState<string | null>(null);
  const pieces = partage ? (partage.objets ? partage.objets.filter(estArme) : null) : piecesLocales;
  const enCours = partage ? partage.etat === "en-cours" || partage.etat === "perime" : enCoursLocal;
  const erreur = partage ? (partage.erreur ? (partage.erreur instanceof SessionExpiree ? "Votre session Bungie a expiré : reconnectez-vous, puis réessayez." : String((partage.erreur as Error).message ?? partage.erreur)) : null) : erreurLocal;
  const simulations = useSimulations();

  // FR : ⚠️ AJOUT (12/12/2026, ergonomie lot A, A4) - chargement AUTOMATIQUE de l'inventaire quand la partie est active (une seule tentative par montage ; en cas d'échec, le message d'erreur existant s'affiche et le bouton « Charger mon inventaire » reste pour réessayer). Lecture seule du profil (même appel listerObjetsPossedes). / EN: auto-load when the part is active, one attempt per mount.
  const tentativeAuto = useRef(false);
  useEffect(() => { tentativeAuto.current = false; }, [membership]);   // reconnexion : on retente une fois
  async function charger() {
    // ⚠️ CHANGÉ (15/12/2026, lot B, B3.3) : avec fournisseur, le chargement passe par le partage. / EN: with a provider, loading goes through the share.
    if (partage) { await partage.charger(); return; }
    if (!membership || !db) return;
    setEnCours(true); setErreur(null);
    try {
      const r = await listerObjetsPossedes(membership, db);
      setPieces(r.pieces.filter(estArme)); onRecharge?.();
    } catch (e) {
      setErreur(e instanceof SessionExpiree ? "Votre session Bungie a expiré : reconnectez-vous, puis réessayez." : (e as Error).message);
    } finally {
      setEnCours(false);
    }
  }
  useEffect(() => {
    if (partage) return;   // ⚠️ AJOUT (15/12/2026, lot B, B3.3) : avec fournisseur, le chargement auto est géré par le provider (une seule lecture). / EN: with a provider, auto-load is handled by the provider (one read).
    if (actif && membership && db && pieces === null && !enCours && !tentativeAuto.current) {
      tentativeAuto.current = true;
      void charger();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- charger est stable (fonction du composant)
  }, [actif, membership, db, pieces, enCours]);

  // FR : ⚠️ AJOUT (14/10/2026, v0.4.10) - les armes FAÇONNÉES (« forgées ») : calculées une fois par chargement de l'inventaire (le repli par le nom interroge le Manifest), pas à chaque affichage. / EN: crafted weapons, computed once per inventory load.
  const faconnees = useMemo(() => new Set((pieces ?? []).filter((p) => p.itemInstanceId && estFaconnee(db, p.perkHashes)).map((p) => p.itemInstanceId as string)), [pieces, db]);
  // FR : ⚠️ CHANGÉ (26/12/2026, C2-6b) - clés (noms normalisés) des perks RÉELLEMENT tirées sur chaque exemplaire : FR ∪ EN (base anglaise) quand `dbEn` est chargée. / EN: ⚠️ CHANGED - rolled perk keys per instance: FR ∪ EN when `dbEn` is loaded.
  const clesParPiece = useMemo(() => new Map((pieces ?? []).map((p) => {
    const fr = db ? hashesVersClesPerks(db, p.perkHashes) : new Set<string>();
    if (!dbEn) return [p.itemInstanceId ?? "", fr] as const;
    for (const c of hashesVersClesPerks(dbEn, p.perkHashes)) fr.add(c);
    return [p.itemInstanceId ?? "", fr] as const;
  })), [pieces, db, dbEn]);
  const hashesPieces = useMemo(() => (pieces ? [...new Set(pieces.map((p) => p.itemHash))] : null), [pieces]);
  const [indexPerks, setIndexPerks] = useState<IndexPerksArmes | null>(null);
  const [indexEnCours, setIndexEnCours] = useState(false);
  const [indexLues, setIndexLues] = useState(0);
  // FR : index ANGLAIS des perks construit par le hook partagé (mêmes hashs), y compris quand `dbEn` arrive EN RETARD (C2-6b, relecture PR #154). / EN: ENGLISH perk index built by the shared hook (same hashes), including when `dbEn` arrives LATE.
  const { indexPerksEn, indexEnCoursEn, indexLuesEn } = useIndexPerksAnglais(dbEn, indexPerks, hashesPieces);   // ⚠️ CHANGÉ (27/12/2026, C2-6c1, relecture PR #155) : `dbEn` tel quel, plus `actif ? dbEn : null` — idem : pas d'effacement de l'index EN quand la partie est cachée (l'index FR, lui, ne démarre jamais tant que le hook est inactif). / EN: dbEn as-is — the EN index is not wiped when the part is hidden.
  // FR : lot 3, point 5 : l'index des perks possibles (mode « possibles », et « tirées » pour les armes façonnées) est construit au premier usage, par morceaux, avec progression. ⚠️ C2-6b (relecture PR #154) : l'index anglais est construit par `useIndexPerksAnglais`. / EN: ⚠️ CHANGED - the EN index is built by `useIndexPerksAnglais`.
  const demarrerIndex = () => {
    if (!actif || !db || !hashesPieces || indexPerks || indexEnCours) return;
    setIndexEnCours(true); setIndexLues(0);
    construireIndexPerksArmes(db, hashesPieces, { onProgression: (n) => setIndexLues(n) })
      .then((idx) => { setIndexPerks(idx); setIndexEnCours(false); })
      .catch(() => setIndexEnCours(false));
  };
  // FR : ⚠️ AJOUT (24/12/2026, C2-4a) - les armes telles que l'explorateur les voit. / EN: ⚠️ ADDED - weapons as the explorer sees them.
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
  // FR : ⚠️ AJOUT (25/12/2026, C2-4b) - table hash → nom anglais, calculée une fois sur [pieces, dbEn]. / EN: ⚠️ ADDED - hash → English name table, computed once over [pieces, dbEn].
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
  const explorables = useMemo((): ArmeExplorable[] | null => {
    if (!actif && !pieces) return null;   // ⚠️ C2-6c1 : inactif ET aucune donnée chargée → null ; inactif avec données chargées (partie cachée de la Forge) → on garde le rendu, comme avant
    return (pieces ?? []).map((p) => ({
      cle: p.itemInstanceId ?? `${p.itemHash}-${p.origine}`,
      hash: p.itemHash,
      nom: p.nom ?? `Arme ${p.itemHash}`,
      nomAnglais: nomsAnglaisParHash.get(p.itemHash),
      type: p.typeArme,
      slot: p.slot as string,
      rarete: p.rarete,
      element: (() => { try { return db ? obtenirElementFiltre(db, p.itemHash) : null; } catch { return null; } })(),   // FR : Manifest illisible : null, l'arme passe « Tous les éléments » sans erreur
      archetype: archetypesParHash.get(p.itemHash),
      lieu: p.origine,
      faconnee: !!p.itemInstanceId && faconnees.has(p.itemInstanceId),
      simulee: !!p.itemInstanceId && !!simulations.armes[p.itemInstanceId],
    }));
  }, [actif, pieces, db, nomsAnglaisParHash, archetypesParHash, faconnees, simulations]);
  const pieceParCle = useMemo(() => new Map((pieces ?? []).map((p) => [p.itemInstanceId ?? `${p.itemHash}-${p.origine}`, p])), [pieces]);
  // FR : ⚠️ AJOUT (26/12/2026, C2-6b) - index de RECHERCHE = index fusionné FR+EN si la base EN est chargée ; sinon l'index FR seul. / EN: ⚠️ ADDED - SEARCH index = merged FR+EN index when the EN base is loaded.
  const indexRecherche = useMemo(() => (indexPerks && indexPerksEn ? fusionnerIndexBilingue(indexPerks, indexPerksEn) : indexPerks), [indexPerks, indexPerksEn]);
  const contexte = useMemo((): ContexteArmes | null => {
    if (!actif && !pieces) return null;   // ⚠️ C2-6c1 : inactif ET aucune donnée chargée → null ; inactif avec données chargées (partie cachée de la Forge) → on garde le rendu, comme avant
    return {
      perksDe: (a) => {
        if (reglagesPerks === "possibles" || a.faconnee) {
          if (!indexRecherche) return null;
          const entree = indexRecherche.armes[a.hash];
          return entree ? new Set(Object.values(entree.colonnes).flat()) : new Set<string>();
        }
        return clesParPiece.get(a.cle) ?? new Set<string>();
      },
      correspondPerks: (a, cles, colonnesDifferentes) => {
        if (reglagesPerks === "possibles" || a.faconnee) {
          if (!indexRecherche) return null;
          return correspondPerks(indexRecherche, a.hash, [...cles], colonnesDifferentes);
        }
        const clesArme = clesParPiece.get(a.cle) ?? new Set<string>();
        return cles.every((c) => clesArme.has(c));
      },
      effetsDe: (a) => {
        // FR : ⚠️ CHANGÉ (25/12/2026, C2-4b) - mode « possibles » : descriptions des perks possibles via l'index (effetsArme) ; sinon perks tirées de l'exemplaire. ⚠️ CHANGÉ (26/12/2026, C2-6b) : descriptions lues dans la base FR ET la base EN. / EN: ⚠️ CHANGED - "possible" mode: possible-perk descriptions via the index; otherwise the instance's rolled perks. ⚠️ CHANGED (C2-6b): descriptions read from BOTH the FR and EN bases.
        if (reglagesPerks === "possibles") return indexRecherche ? effetsArme(indexRecherche, a.hash) : null;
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
    };
  }, [actif, reglagesPerks, indexRecherche, clesParPiece, db, dbEn, pieceParCle]);
  const valeursMenus = useMemo(() => ({
    types: [...new Set((pieces ?? []).map((p) => p.typeArme).filter(Boolean) as string[])].sort((a, b) => a.localeCompare(b, "fr")),
    raretes: [...new Set((pieces ?? []).map((p) => p.rarete).filter(Boolean) as string[])].sort((a, b) => a.localeCompare(b, "fr")),
    archetypes: [...new Set((explorables ?? []).map((a) => a.archetype).filter(Boolean) as string[])].sort((a, b) => a.localeCompare(b, "fr")),
  }), [pieces, explorables]);
  return {
    pieces, enCours, erreur,
    recharger: () => { void charger(); },
    explorables, contexte, pieceParCle, valeursMenus,
    total: pieces?.length ?? 0,
    indexRecherche, indexEnCours: indexEnCours || indexEnCoursEn, indexLues: indexLues + indexLuesEn,
    demarrerIndex, faconnees,
  };
}
