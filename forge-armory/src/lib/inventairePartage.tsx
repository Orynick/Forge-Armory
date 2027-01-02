// FR : ⚠️ AJOUT (15/12/2026, ergonomie lot B, B3.1) - INVENTAIRE PARTAGÉ : l'inventaire du compte est lu UNE SEULE FOIS
// (l'appel actuel `listerObjetsPossedes`, inchangé — Article II, lecture seule), partagé par les 5 vues
// (ExplorateurCompact « Trouver un objet », InventaireArmes, InventaireArmures, PageOptimiseur, Souhaits — ⚠️ CHANGÉ 02/01/2027, N4c : SelecteurInventaire supprimé), et RELU automatiquement
// après chaque écriture réussie en jeu (`marquerPerime`). La logique (file de lecture, coalescence de
// `marquerPerime`, transitions d'état) est dans des fonctions PURES exportées, testées sans React
// (tests/logique/inventaire-partage.test.ts). / EN: SHARED INVENTORY: the account inventory is read ONCE
// (the existing `listerObjetsPossedes` call, unchanged) and shared by the 5 views, re-read after each
// successful in-game write (`marquerPerime`). The logic (read queue, coalescing, state transitions)
// lives in exported PURE functions, tested without React.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactElement, type ReactNode } from "react";
import type { Database } from "sql.js";
import type { GearPiece } from "../types/build";
import type { DestinyMembership } from "./bungie/api";
import { listerObjetsPossedes, type ResultatInventaire } from "./bungie/inventaire";
import { EVENEMENT_SESSION_EXPIREE } from "./bungie/oauth";

export type EtatInventaire = "attente" | "en-cours" | "pret" | "perime" | "erreur";
export interface InventairePartage {
  etat: EtatInventaire;
  objets: GearPiece[] | null;      // dernier inventaire lu (gardé pendant une relecture)
  chargeA: Date | null;            // heure de la dernière lecture réussie
  erreur: unknown | null;          // erreur brute (B7 la traduit)
  charger: () => Promise<void>;    // lecture (une seule à la fois ; un appel pendant une lecture attend la même)
  marquerPerime: () => void;       // après une écriture réussie : passe à « perime » puis relit une fois
}
export const InventairePartageContext: React.Context<InventairePartage | null> = createContext<InventairePartage | null>(null);   // défaut : null (pages de test sans fournisseur)
export function useInventairePartage(): InventairePartage | null {
  return useContext(InventairePartageContext);
}

// ===================== fonctions pures (testées sans React) =====================

/** FR : machine d'état pure de l'inventaire partagé. / EN: pure state machine of the shared inventory. */
export interface MachineInventaire {
  etat: EtatInventaire;
  objets: GearPiece[] | null;
  chargeA: Date | null;
  erreur: unknown | null;
  /** FR : vrai quand `marquerPerime` a été appelé PENDANT une lecture : UNE seule relecture est programmée après elle. / EN: true when `marquerPerime` was called DURING a read: exactly ONE re-read is scheduled after it. */
  relectureDemandee: boolean;
}

export function machineInitiale(): MachineInventaire {
  return { etat: "attente", objets: null, chargeA: null, erreur: null, relectureDemandee: false };
}

/** FR : début de lecture → « en-cours ». / EN: read start → "en-cours". */
export function transitionDebutLecture(m: MachineInventaire): MachineInventaire {
  if (m.etat === "en-cours") return m;
  return { ...m, etat: "en-cours" };
}

/** FR : lecture réussie → « pret » (objets posés, erreur effacée, relecture consommée). Pendant une relecture, `objets` garde le dernier inventaire lu. / EN: successful read → "pret" (objects set, error cleared, re-read consumed). */
export function transitionSucces(m: MachineInventaire, objets: GearPiece[], chargeA: Date): MachineInventaire {
  return { ...m, etat: "pret", objets, chargeA, erreur: null, relectureDemandee: false };
}

/** FR : échec → « erreur » (PAS de boucle : reste « erreur » jusqu'à un `charger()` explicite). `objets` est gardé. / EN: failure → "erreur" (NO loop: stays until an explicit `charger()`). `objets` is kept. */
export function transitionEchec(m: MachineInventaire, erreur: unknown): MachineInventaire {
  return { ...m, etat: "erreur", erreur };
}

/**
 * FR : `marquerPerime` (après une écriture réussie) : si une lecture est EN COURS, on ne change pas l'état
 * mais on arme `relectureDemandee` (coalescence : 3 appels pendant une lecture = UNE seule relecture) ;
 * sinon on passe à « perime » (la relecture part tout de suite). / EN: `marquerPerime` (after a successful
 * write): if a read is IN PROGRESS, keep the state but arm `relectureDemandee` (coalescing: 3 calls during
 * one read = ONE re-read); otherwise go to "perime" (the re-read starts now).
 */
export function transitionPerime(m: MachineInventaire): MachineInventaire {
  if (m.etat === "en-cours") return { ...m, relectureDemandee: true };
  return { ...m, etat: "perime", relectureDemandee: false };
}

/** FR : session expirée → « erreur » (objets gardé). / EN: expired session → "erreur" (objects kept). */
export function transitionSessionExpiree(m: MachineInventaire): MachineInventaire {
  return { ...m, etat: "erreur" };
}

/** FR : déconnexion → « attente », `objets = null`. / EN: logout → "attente", `objets = null`. */
export function transitionDeconnexion(): MachineInventaire {
  return { etat: "attente", objets: null, chargeA: null, erreur: null, relectureDemandee: false };
}

/**
 * FR : retour de `membership` : déconnexion → attente/objets null ; reconnexion après « erreur »
 * (session expirée) → « attente » + UNE relecture automatique. / EN: membership change: logout →
 * attente/null objects; reconnect after "erreur" (expired session) → "attente" + ONE automatic re-read.
 */
export function transitionMembership(m: MachineInventaire, present: boolean): { machine: MachineInventaire; chargerAuto: boolean } {
  if (!present) return { machine: transitionDeconnexion(), chargerAuto: false };
  if (m.etat === "erreur") return { machine: { ...m, etat: "attente" }, chargerAuto: true };
  return { machine: m, chargerAuto: false };
}

/** FR : chargement automatique : UNIQUEMENT si membership et db présents ET état « attente » (jamais de boucle). / EN: automatic load: ONLY when membership and db are present AND state "attente". */
export function doitChargerAuto(m: MachineInventaire, membershipPresent: boolean, dbPresent: boolean): boolean {
  return membershipPresent && dbPresent && m.etat === "attente";
}

/** FR : après une lecture, consomme une éventuelle relecture demandée (jamais deux à la fois, jamais en rafale). / EN: after a read, consume a pending re-read (never two at once, never in bursts). */
export function consommerRelecture(m: MachineInventaire): { machine: MachineInventaire; relire: boolean } {
  if (!m.relectureDemandee) return { machine: m, relire: false };
  return { machine: { ...m, relectureDemandee: false }, relire: true };
}

/** FR : file de lecture : une seule lecture à la fois — un appel pendant une lecture retourne la MÊME promesse. / EN: read queue: one read at a time — a call during a read returns the SAME promise. */
export interface FileLecture<T> {
  enCours: () => boolean;
  demander: () => Promise<T>;
}
export function creerFileLecture<T>(lire: () => Promise<T>): FileLecture<T> {
  let enCours: Promise<T> | null = null;
  return {
    enCours: () => enCours !== null,
    demander: () => {
      if (!enCours) enCours = lire().finally(() => { enCours = null; });
      return enCours;
    },
  };
}

// ===================== fournisseur =====================

export function InventairePartageProvider(props: { membership: DestinyMembership | null; db: Database | null; children: ReactNode }): ReactElement {
  const { membership, db, children } = props;
  const machineRef = useRef<MachineInventaire>(machineInitiale());
  const [, forcerRendu] = useState(0);
  const setMachine = (m: MachineInventaire) => { machineRef.current = m; forcerRendu((n) => n + 1); };

  // FR : les dépendances courantes, lues par la file au moment de la lecture (pas au montage). / EN: current deps, read by the queue at read time.
  const depsRef = useRef({ membership, db });
  depsRef.current = { membership, db };

  const fileRef = useRef<FileLecture<ResultatInventaire> | null>(null);
  const obtenirFile = (): FileLecture<ResultatInventaire> => {
    if (!fileRef.current) {
      fileRef.current = creerFileLecture(() => {
        const d = depsRef.current;
        return listerObjetsPossedes(d.membership as DestinyMembership, d.db as Database);
      });
    }
    return fileRef.current;
  };

  const chargerRef = useRef<() => Promise<void>>(async () => {});
  const charger = useCallback((): Promise<void> => {
    const d = depsRef.current;
    if (!d.membership || !d.db) return Promise.resolve();
    const file = obtenirFile();
    if (!file.enCours()) setMachine(transitionDebutLecture(machineRef.current));
    return file.demander().then(
      (r) => setMachine(transitionSucces(machineRef.current, r.pieces, new Date())),
      (e) => setMachine(transitionEchec(machineRef.current, e))
    ).then(() => {
      // ⚠️ après la lecture : UNE seule relecture si `marquerPerime` a été appelé pendant (coalescée). / EN: after the read: ONE re-read if `marquerPerime` was called during it (coalesced).
      const c = consommerRelecture(machineRef.current);
      setMachine(c.machine);
      if (c.relire) void chargerRef.current();
    });
  }, []);
  chargerRef.current = charger;

  const marquerPerime = useCallback((): void => {
    const file = obtenirFile();
    const m = transitionPerime(machineRef.current);
    setMachine(m);
    if (m.etat === "perime" && !file.enCours()) void chargerRef.current();
    // si une lecture est en cours : `relectureDemandee` est armé, consommé après elle (jamais deux relectures). / EN: if a read is in progress: `relectureDemandee` is armed, consumed after it (never two re-reads).
  }, []);

  // FR : UNE seule lecture automatique, quand membership et db sont présents et etat === « attente ». / EN: ONE automatic read, when membership and db are present and state is "attente".
  const etat = machineRef.current.etat;
  useEffect(() => {
    if (doitChargerAuto(machineRef.current, !!membership, !!db)) void charger();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [membership, db, etat]);

  // FR : déconnexion → « attente » + objets null ; reconnexion après « erreur » → UNE relecture auto. / EN: logout → "attente" + null objects; reconnect after "erreur" → ONE auto re-read.
  useEffect(() => {
    const t = transitionMembership(machineRef.current, !!membership);
    if (t.machine !== machineRef.current) setMachine(t.machine);
    if (t.chargerAuto) void charger();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [membership]);

  // FR : session expirée (événement global) → « erreur ». / EN: expired session (global event) → "erreur".
  useEffect(() => {
    const surExpiree = () => setMachine(transitionSessionExpiree(machineRef.current));
    window.addEventListener(EVENEMENT_SESSION_EXPIREE, surExpiree);
    return () => window.removeEventListener(EVENEMENT_SESSION_EXPIREE, surExpiree);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const m = machineRef.current;
  const valeur = useMemo<InventairePartage>(
    () => ({ etat: m.etat, objets: m.objets, chargeA: m.chargeA, erreur: m.erreur, charger, marquerPerime }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [m.etat, m.objets, m.chargeA, m.erreur, charger, marquerPerime]
  );

  return <InventairePartageContext.Provider value={valeur}>{children}</InventairePartageContext.Provider>;
}
