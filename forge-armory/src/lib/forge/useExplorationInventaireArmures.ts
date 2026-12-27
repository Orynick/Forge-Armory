// FR : ⚠️ AJOUT (27/12/2026, ergonomie lot C2, C2-6c1) - données de recherche de l'écran « Inventaire › Armures » de la Forge, sorties telles quelles de `InventaireArmures.tsx` (préparation du bloc compact « Trouver un objet », C2-6c2, spec §2.7) : AUCUN changement de comportement. `actif` (défaut true) : tant qu'il est faux, aucun chargement n'est lancé et le hook rend `null` ; à vrai, c'est le `actif` actuel de l'écran (chargement auto quand la partie est active). `aUnEffet` : vrai quand une étiquette `effet:` est posée (règle C2-5a). / EN: ⚠️ ADDED - search data of the Forge "Inventory › Armors" screen, moved as-is; NO behavior change. `actif` (default true): while false, nothing loads and the hook returns null; when true, it is the screen's current `actif`. `aUnEffet`: true when an `effet:` tag is set (rule C2-5a).
import { useEffect, useMemo, useRef, useState } from "react";
import type { Database } from "sql.js";
import type { DestinyMembership } from "../bungie/api";
import type { GearPiece } from "../../types/build";
import { listerObjetsPossedes } from "../bungie/inventaire";
import { SessionExpiree } from "../bungie/oauth";
import { useInventairePartage } from "../inventairePartage";
import { obtenirBonusSet } from "../manifest/doctrine";
import { texteEffetsArmure } from "../manifest/catalogueArmures";
import { nbColonnesSimulees } from "./simulation";
import { useSimulations } from "./storeSimulations";
import type { ArmureExplorable, ContexteArmures } from "./explorateurArmures";

const SLOTS_ARMURE = ["casque", "gants", "torse", "jambes", "marque"];
const estArmure = (p: GearPiece) => SLOTS_ARMURE.includes(p.slot as string);

export interface ExplorationInventaireArmures {
  pieces: GearPiece[] | null;
  enCours: boolean;
  erreur: string | null;
  recharger: () => void;
  explorables: ArmureExplorable[] | null;
  contexte: ContexteArmures | null;
  /** FR : nom d'ensemble par pièce (cartes + explorables). / EN: set name per piece (cards + explorables). */
  ensembles: Map<GearPiece, string | undefined>;
  pieceParCle: Map<string, GearPiece>;
  valeursMenus: { raretes: string[]; ensembles: string[] };
  total: number;
  /** FR : nb de colonnes simulées par pièce (badges des cartes). / EN: simulated column count per piece (card badges). */
  nbSim: (p: GearPiece) => number;
}

export function useExplorationInventaireArmures({ db, membership, actif = true, aUnEffet, onRecharge }: { db: Database | null; membership: DestinyMembership | null; actif?: boolean; aUnEffet: boolean; onRecharge?: () => void }): ExplorationInventaireArmures {
  const partage = useInventairePartage();   // ⚠️ AJOUT (15/12/2026, lot B, B3.3) : si non null, liste/état/erreur viennent du partage. / EN: when not null, list/state/error come from the share.
  const [piecesLocales, setPieces] = useState<GearPiece[] | null>(null);
  const [enCoursLocal, setEnCours] = useState(false);
  const [erreurLocal, setErreur] = useState<string | null>(null);
  const pieces = partage ? (partage.objets ? partage.objets.filter(estArmure) : null) : piecesLocales;
  const enCours = partage ? partage.etat === "en-cours" || partage.etat === "perime" : enCoursLocal;
  const erreur = partage ? (partage.erreur ? (partage.erreur instanceof SessionExpiree ? "Votre session Bungie a expiré : reconnectez-vous, puis réessayez." : String((partage.erreur as Error).message ?? partage.erreur)) : null) : erreurLocal;
  const simulations = useSimulations();
  const nbSim = (p: GearPiece) => (p.itemInstanceId ? nbColonnesSimulees(simulations, p.itemInstanceId, "armures") : 0);

  // FR : ⚠️ AJOUT (12/12/2026, ergonomie lot A, A4) - chargement AUTOMATIQUE de l'inventaire quand la partie est active (une seule tentative par montage). / EN: auto-load when the part is active, one attempt per mount.
  const tentativeAuto = useRef(false);
  useEffect(() => { tentativeAuto.current = false; }, [membership]);   // reconnexion : on retente une fois
  async function charger() {
    // ⚠️ CHANGÉ (15/12/2026, lot B, B3.3) : avec fournisseur, le chargement passe par le partage. / EN: with a provider, loading goes through the share.
    if (partage) { await partage.charger(); return; }
    if (!membership || !db) return;
    setEnCours(true); setErreur(null);
    try {
      const r = await listerObjetsPossedes(membership, db);
      setPieces(r.pieces.filter(estArmure)); onRecharge?.();
    } catch (e) {
      setErreur(e instanceof SessionExpiree ? "Votre session Bungie a expiré : reconnectez-vous, puis réessayez." : (e as Error).message);
    } finally {
      setEnCours(false);
    }
  }
  useEffect(() => {
    if (partage) return;   // ⚠️ avec fournisseur, le chargement auto est géré par le provider (une seule lecture). / EN: with a provider, auto-load is handled by the provider.
    if (actif && membership && db && pieces === null && !enCours && !tentativeAuto.current) {
      tentativeAuto.current = true;
      void charger();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- charger est stable (fonction du composant)
  }, [actif, membership, db, pieces, enCours]);

  /** FR : nom de l'ensemble d'armure (Armor 3.0), lu une fois par armure. / EN: armor set name, read once per piece. */
  const ensembles = useMemo(() => {
    const m = new Map<GearPiece, string | undefined>();
    if (db) for (const p of pieces ?? []) { try { m.set(p, obtenirBonusSet(db, p.itemHash)?.nomSet); } catch { m.set(p, undefined); } }
    return m;
  }, [pieces, db]);
  // FR : ⚠️ AJOUT (26/12/2026, C2-5a) - les armures telles que l'explorateur les voit. / EN: ⚠️ ADDED - armors as the explorer sees them.
  const explorables = useMemo((): ArmureExplorable[] | null => {
    if (!actif && !pieces) return null;   // ⚠️ C2-6c1 : inactif ET aucune donnée chargée → null ; inactif avec données chargées (partie cachée de la Forge) → on garde le rendu, comme avant
    return (pieces ?? []).map((p) => ({
      cle: p.itemInstanceId ?? `${p.itemHash}-${p.origine}`,
      hash: p.itemHash,
      nom: p.nom ?? `Armure ${p.itemHash}`,
      ensemble: ensembles.get(p),
      classe: p.classeRequise,
      slot: p.slot,
      rarete: p.rarete,
      exotique: !!p.isExotic,
      lieu: p.origine,
      simulee: nbSim(p) > 0,
    }));
  }, [actif, pieces, ensembles, simulations]);   // eslint-disable-line react-hooks/exhaustive-deps
  const pieceParCle = useMemo(() => new Map((pieces ?? []).map((p) => [p.itemInstanceId ?? `${p.itemHash}-${p.origine}`, p])), [pieces]);
  // FR : ⚠️ CORRIGÉ (26/12/2026, C2-5a relecture PR #151) - les effets ne sont lus que si une étiquette effet: est posée. / EN: ⚠️ CORRECTED - effects are only read when an effet: tag is set.
  const effetsParHash = useMemo(() => {
    const m = new Map<number, string>();
    if (db && aUnEffet) for (const p of pieces ?? []) {
      if (m.has(p.itemHash)) continue;
      try { m.set(p.itemHash, texteEffetsArmure(db, p.itemHash)); } catch { m.set(p.itemHash, ""); }
    }
    return m;
  }, [pieces, db, aUnEffet]);
  const contexte = useMemo((): ContexteArmures | null => ((!actif && !pieces) ? null : { effetsDe: (a) => effetsParHash.get(a.hash) ?? null }), [actif, pieces, effetsParHash]);   // ⚠️ C2-6c1 : inactif avec données chargées (partie cachée) → contexte gardé, comme avant
  // FR : les ensembles DISTINCTS des armures chargées, pour le filtre « Ensemble ». / EN: distinct set names for the Ensemble filter.
  const ensemblesDistincts = useMemo(() => [...new Set((pieces ?? []).map((p) => ensembles.get(p)).filter((n): n is string => !!n))].sort((a, b) => a.localeCompare(b, "fr")), [pieces, ensembles]);
  const raretesDistinctes = useMemo(() => [...new Set((pieces ?? []).map((p) => p.rarete).filter((r): r is string => !!r))].sort((a, b) => a.localeCompare(b, "fr")), [pieces]);
  return {
    pieces, enCours, erreur,
    recharger: () => { void charger(); },
    explorables, contexte, ensembles, pieceParCle,
    valeursMenus: { raretes: raretesDistinctes, ensembles: ensemblesDistincts },
    total: pieces?.length ?? 0,
    nbSim,
  };
}
