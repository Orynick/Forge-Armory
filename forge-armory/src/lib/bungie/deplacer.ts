// FR : ⚠️ AJOUT (12/10/2026, v0.4.2) - DÉPLACEMENT D'UN OBJET entre le Coffre et les personnages (bouton « Transférer vers » de Mon Inventaire et du Coffre ; demande de l'utilisateur). S'appuie sur `transfererObjet` (qui a déjà servi, en conditions réelles, à l'équipement des loadouts).
// RÈGLES (validées par l'utilisateur le 12/10/2026) : (1) un objet ÉQUIPÉ n'est jamais déplacé : on l'explique ; (2) UN seul objet à la fois ; (3) une confirmation est demandée par l'interface AVANT d'appeler ce module.
// MÉTHODE : (a) LIRE la position RÉELLE de l'objet chez Bungie (profil en direct), jamais l'état affiché : leçon du bug « objet introuvable » (1623) de l'équipement des loadouts ; (b) PLANIFIER (fonction pure, testée) : refuser ou décider les étapes ; (c) EXÉCUTER les étapes dans l'ordre.
// L'API ne transfère qu'entre UN personnage et le Coffre : d'un personnage à un autre, l'objet passe par le Coffre (deux étapes). Si la seconde étape échoue, l'objet reste dans le Coffre et le message le dit. Une session expirée (`SessionExpiree`) remonte à l'appelant.
// EN: ⚠️ ADDED - moves one item between the vault and characters ("Transfer to" button). Reads the item's REAL position live, plans (pure, tested), then executes; character-to-character goes through the vault (two steps).

import type { GearPiece } from "../../types/build";
import type { DestinyMembership } from "./api";
import { SessionExpiree } from "./oauth";
// FR : ⚠️ AJOUT (15/12/2026, lot B, B7.3) : la traduction des erreurs Bungie passe par le catalogue FA- (`interpreterErreur`), la fonction `expliquerErreurTransfert` est REMPLACÉE (ses anciens messages disparaissent). / EN: error translation goes through the FA- catalogue (`interpreterErreur`); `expliquerErreurTransfert` is REPLACED.
import { interpreterErreur, messageDeCode, type ErreurInterpretee } from "../codesDefaut";
import { lireProfilEquipement, localiserDansProfil, transfererObjet, PositionObjet, ProfilEquipement, LIEU_COURRIER } from "./equiper";

export type Lieu = "coffre" | "titan" | "chasseur" | "arcaniste" | "courrier";
export const LIBELLES_LIEU: Record<Lieu, string> = { coffre: "le Coffre", titan: "le Titan", chasseur: "le Chasseur", arcaniste: "l'Arcaniste", courrier: "le courrier" };


export type CodeRefus = "equipe" | "courrier" | "introuvable" | "inconnue" | "deja" | "classe" | "sans-personnage";
export type Etape = { op: "envoyer" | "tirer"; characterId: string };
export type Plan =
  | { ok: true; source: Lieu; cible: Lieu; etapes: Etape[]; viaCoffre: boolean }
  | { ok: false; code: CodeRefus; message: string; lieuActuel?: Lieu };
export interface ResultatDeplacement {
  ok: boolean;
  message: string;
  /** FR : ⚠️ AJOUT (15/12/2026, lot B, B7.3) : code FA- de l'échec (affiché par <MessageDefaut>) ; absent en cas de succès. / EN: FA- code of the failure (rendered by <MessageDefaut>); absent on success. */
  defaut?: ErreurInterpretee;
  /** FR : où est l'objet APRÈS l'opération, quand on le sait (succès, ou échec à la seconde étape : le Coffre) : l'interface s'en sert pour se mettre à jour. / EN: where the item is after the operation, when known. */
  lieuFinal?: Lieu;
}

/** FR : fonction PURE : refuse, ou décide les étapes, d'après la position RÉELLE de l'objet. / EN: PURE function: refuses, or decides the steps, from the item's real position. */
export function planifierDeplacement(entree: { position: PositionObjet; classes?: Record<string, Lieu>; cible: Lieu; classeRequise?: Lieu }): Plan {
  const { position, classes, cible, classeRequise } = entree;
  if (position.etat === "introuvable") return { ok: false, code: "introuvable", message: "Bungie ne trouve plus cet objet : votre inventaire a changé en jeu. Rechargez votre inventaire, puis réessayez." };
  if (position.etat === "inconnue") return { ok: false, code: "inconnue", message: `Impossible de vérifier où se trouve l'objet chez Bungie (${position.raison}). Rien n'a été déplacé.` };
  if (position.equipe) return { ok: false, code: "equipe", message: "Cet objet est équipé : il ne peut pas être transféré. Équipez un autre objet à sa place en jeu, puis réessayez." };
  if (position.location === LIEU_COURRIER) return { ok: false, code: "courrier", message: "Cet objet est dans le courrier (récupération) : il ne peut pas être transféré d'ici." };
  let source: Lieu;
  if (position.characterId) {
    const classe = classes?.[position.characterId];
    if (!classe) return { ok: false, code: "inconnue", message: "Impossible de savoir à quelle classe appartient le personnage qui porte l'objet. Rien n'a été déplacé." };
    source = classe;
  } else source = "coffre";
  if (source === cible) return { ok: false, code: "deja", message: `L'objet est déjà dans ${LIBELLES_LIEU[cible]}.`, lieuActuel: source };
  if (cible !== "coffre" && classeRequise && classeRequise !== cible) return { ok: false, code: "classe", message: `Une armure ${classeRequise === "arcaniste" ? "d'Arcaniste" : classeRequise === "titan" ? "de Titan" : "de Chasseur"} ne peut aller que chez un personnage de cette classe, ou au Coffre.` };
  const idDe = (lieu: Lieu): string | undefined => Object.entries(classes ?? {}).find(([, c]) => c === lieu)?.[0];
  const etapes: Etape[] = [];
  if (source !== "coffre") { const id = position.characterId!; etapes.push({ op: "envoyer", characterId: id }); }
  if (cible !== "coffre") {
    const id = idDe(cible);
    if (!id) return { ok: false, code: "sans-personnage", message: `Aucun personnage ${cible === "arcaniste" ? "Arcaniste" : cible === "titan" ? "Titan" : "Chasseur"} sur ce compte.` };
    etapes.push({ op: "tirer", characterId: id });
  }
  return { ok: true, source, cible, etapes, viaCoffre: source !== "coffre" && cible !== "coffre" };
}

// FR : ⚠️ SUPPRIMÉ (15/12/2026, lot B, B7.3) : `expliquerErreurTransfert` est remplacée par `interpreterErreur(e, "transfert")` (catalogue FA-, planche 10). / EN: REMOVED - replaced by `interpreterErreur(e, "transfert")`.

export type Transferer = (characterId: string, versCoffre: boolean) => Promise<void>;

/** FR : exécute les étapes dans l'ordre. Échec à la 1re étape : rien n'a bougé. Échec à la 2e : l'objet est dans le Coffre. / EN: executes the steps in order. */
export async function executerPlan(plan: Extract<Plan, { ok: true }>, transferer: Transferer): Promise<ResultatDeplacement> {
  for (let i = 0; i < plan.etapes.length; i++) {
    const etape = plan.etapes[i];
    try {
      await transferer(etape.characterId, etape.op === "envoyer");
    } catch (e) {
      if (e instanceof SessionExpiree) throw e;
      // FR : ⚠️ CHANGÉ (15/12/2026, lot B, B7.3) : traduction via le catalogue FA- — échec à la 1re étape : code de l'erreur Bungie ; échec à la 2e étape : FA-INV-07 (l'objet est au Coffre). La LOGIQUE (étapes, Coffre) ne change pas. / EN: translation via the FA- catalogue — 1st-step failure: Bungie error's code; 2nd-step failure: FA-INV-07. The transfer LOGIC is unchanged.
      const d = interpreterErreur(e, "transfert");
      if (i === 0) return { ok: false, message: messageDeCode(d.code, d.valeurs), defaut: d };
      return { ok: false, lieuFinal: "coffre", message: messageDeCode("FA-INV-07"), defaut: { code: "FA-INV-07", detail: d.detail, valeurs: d.valeurs } };
    }
  }
  const via = plan.viaCoffre ? " (en passant par le Coffre)" : "";
  return { ok: true, lieuFinal: plan.cible, message: `Transféré : ${LIBELLES_LIEU[plan.source]} → ${LIBELLES_LIEU[plan.cible]}${via}.` };
}

export interface DependancesDeplacement {
  lireProfil: (membership: DestinyMembership) => Promise<{ ok: true; profil: ProfilEquipement } | { ok: false; raison: string }>;
  transferer: (membership: DestinyMembership, characterId: string, itemInstanceId: string, itemHash: number, versCoffre: boolean) => Promise<void>;
}
const DEPENDANCES_REELLES: DependancesDeplacement = { lireProfil: lireProfilEquipement, transferer: transfererObjet };

/** FR : point d'entrée : lit la position réelle, planifie, exécute. `dependances` n'est remplacé que par les tests. / EN: entry point; `dependances` is only replaced by tests. */
export async function deplacerObjet(membership: DestinyMembership, piece: GearPiece, cible: Lieu, dependances: DependancesDeplacement = DEPENDANCES_REELLES): Promise<ResultatDeplacement> {
  if (!piece.itemInstanceId) return { ok: false, message: "Cet objet n'a pas d'identifiant d'instance : il ne peut pas être transféré." };
  const lecture = await dependances.lireProfil(membership);
  if (!lecture.ok) return { ok: false, message: `Impossible de vérifier où se trouve l'objet chez Bungie (${lecture.raison}). Rien n'a été déplacé.` };
  const position = localiserDansProfil(lecture.profil, piece.itemInstanceId);
  const plan = planifierDeplacement({ position, classes: lecture.profil.classes, cible, classeRequise: piece.classeRequise });
  if (!plan.ok) return { ok: false, message: plan.message, lieuFinal: plan.code === "deja" ? plan.lieuActuel : undefined };
  return executerPlan(plan, (characterId, versCoffre) => dependances.transferer(membership, characterId, piece.itemInstanceId!, piece.itemHash, versCoffre));
}
