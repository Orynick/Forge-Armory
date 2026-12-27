// FR : ⚠️ AJOUT (27/12/2026, ergonomie lot C2, C2-6c1) - données de recherche de l'écran « Collection › Armures » de la Forge, sorties telles quelles de `CollectionArmures.tsx` (préparation du bloc compact « Trouver un objet », C2-6c2, spec §2.7) : AUCUN changement de comportement. `actif` (défaut true) : tant qu'il est faux, aucun chargement n'est lancé et le hook rend `null`. `aUnEffet` : vrai quand une étiquette `effet:` est posée (les effets ne sont lus que dans ce cas, règle C2-5a). / EN: ⚠️ ADDED - search data of the Forge "Collection › Armors" screen, moved as-is; NO behavior change. `actif` (default true): while false, nothing loads and the hook returns null. `aUnEffet`: true when an `effet:` tag is set (effects are only read then, rule C2-5a).
import { useEffect, useMemo, useState } from "react";
import type { Database } from "sql.js";
import type { DestinyMembership } from "../bungie/api";
import { construireCatalogueArmures, valeursDistinctesArmures, texteEffetsArmure, type ArmureCatalogue } from "../manifest/catalogueArmures";
import { classerObtention } from "../bungie/collections";
import type { ArmureExplorable, ContexteArmures, ReglagesArmures } from "./explorateurArmures";
import { useCollectionsCompte } from "./useCollectionsCompte";

export interface ExplorationCollectionArmures {
  armures: ArmureCatalogue[] | null;
  lues: number;
  erreur: string | null;
  obtenus: ReturnType<typeof useCollectionsCompte>["obtenus"];
  raisonCollections: string | null;
  explorables: ArmureExplorable[] | null;
  contexte: ContexteArmures | null;
  valeursMenus: { raretes: string[]; ensembles: string[] };
  totalPour: (definitions: ReglagesArmures["definitions"]) => number;
}

export function useExplorationCollectionArmures({ db, membership, actif = true, aUnEffet }: { db: Database | null; membership: DestinyMembership | null; actif?: boolean; aUnEffet: boolean }): ExplorationCollectionArmures {
  const [armures, setArmures] = useState<ArmureCatalogue[] | null>(null);
  const [lues, setLues] = useState(0);
  const [erreur, setErreur] = useState<string | null>(null);
  const { obtenus, raisonCollections } = useCollectionsCompte(membership, actif);

  // FR : le catalogue se construit (une fois par Manifest) pendant que l'écran reste réactif. / EN: the catalog is built (once per Manifest) while the screen stays responsive.
  useEffect(() => {
    setArmures(null); setErreur(null); setLues(0);
    if (!actif || !db) return;   // ⚠️ C2-6c1 : inactif → aucun chargement
    let annule = false;
    construireCatalogueArmures(db, { onProgression: (n) => !annule && setLues(n) })
      .then((liste) => !annule && setArmures(liste))
      .catch((e) => !annule && setErreur((e as Error).message));
    return () => { annule = true; };
  }, [db, actif]);

  // FR : les armures telles que l'explorateur les voit. / EN: armors as the explorer sees them.
  const explorables = useMemo((): ArmureExplorable[] | null => {
    if (!actif && !armures) return null;   // ⚠️ C2-6c1 : inactif ET aucune donnée chargée → null ; inactif avec données chargées (partie cachée de la Forge) → on garde le rendu, comme avant
    return (armures ?? []).map((a) => ({
      cle: String(a.hash),
      hash: a.hash,
      nom: a.nom,
      ensemble: a.ensemble,
      classe: a.classe,
      slot: a.slot,
      rarete: a.rarete,
      exotique: a.estExotique,
      obtention: classerObtention(a.collectibleHash, obtenus),
      dansCollections: !!a.collectibleHash,
    }));
  }, [actif, armures, obtenus]);
  // FR : ⚠️ CORRIGÉ (26/12/2026, C2-5a relecture PR #151) - les effets ne sont lus (plusieurs requêtes Manifest par armure, ~3 000 en Collection) que si une étiquette effet: est posée. / EN: ⚠️ CORRECTED - effects are only read when an effet: tag is set.
  const effetsParHash = useMemo(() => {
    const m = new Map<number, string>();
    if (db && aUnEffet) for (const a of armures ?? []) {
      if (m.has(a.hash)) continue;
      try { m.set(a.hash, texteEffetsArmure(db, a.hash)); } catch { m.set(a.hash, ""); }
    }
    return m;
  }, [armures, db, aUnEffet]);
  const contexte = useMemo((): ContexteArmures | null => ((!actif && !armures) ? null : { effetsDe: (a) => effetsParHash.get(a.hash) ?? null }), [actif, armures, effetsParHash]);   // ⚠️ C2-6c1 : inactif avec données chargées (partie cachée) → contexte gardé, comme avant
  const valeursMenus = useMemo(() => ({
    raretes: valeursDistinctesArmures(armures ?? [], "rarete"),
    ensembles: valeursDistinctesArmures(armures ?? [], "ensemble"),
  }), [armures]);
  // FR : total de la barre = armures du champ « Définitions » demandé. / EN: bar total = armors of the requested "Definitions" field.
  const totalPour = useMemo(() => (definitions: ReglagesArmures["definitions"]) => {
    if (!armures) return 0;
    if (definitions === "toutes") return armures.length;
    return armures.filter((a) => (definitions === "collections" ? !!a.collectibleHash : !a.collectibleHash)).length;
  }, [armures]);
  return { armures, lues, erreur, obtenus, raisonCollections, explorables, contexte, valeursMenus, totalPour };
}
