// FR : ⚠️ AJOUT (26/12/2026, ergonomie lot C2, C2-6a) - logique de transfert PARTAGÉE entre le « Trouver un objet » (`ExplorateurCompact.tsx`) et la fenêtre Détails (`FenetreDetailsPiece.tsx`) : extraite telle quelle de `SelecteurInventaire.tsx` (v0.4.2, supprimé en N4c le 02/01/2027), SANS aucun changement de comportement. ⚠️ CHANGÉ 02/01/2027, N4c. Article II : même appel `deplacerObjet`, même confirmation (faite par `BoutonTransfert`), aucune écriture nouvelle, aucune confirmation ajoutée ni retirée. / EN: ⚠️ ADDED - SHARED transfer logic between "My Inventory" and the Details window: extracted as-is from `SelecteurInventaire.tsx`, no behavior change. Article II: same `deplacerObjet` call, same confirmation, no new write.
import { useState } from "react";
import type { GearPiece } from "../types/build";
import { deplacerObjet, type Lieu, type ResultatDeplacement } from "./bungie/deplacer";
import type { DestinyMembership } from "./bungie/api";
import { SessionExpiree } from "./bungie/oauth";
import { interpreterErreur, messageDeCode, type ErreurInterpretee } from "./codesDefaut";
import { useInventairePartage } from "./inventairePartage";

/** FR : message du bandeau de résultat d'un transfert. / EN: transfer result banner message. */
export interface MessageTransfert { ok: boolean; texte: string; defaut?: ErreurInterpretee }

/** FR : fonction PURE : message du bandeau à partir du résultat de `deplacerObjet` (succès, échec avec ou sans `lieuFinal`). / EN: PURE function: banner message from the `deplacerObjet` result (success, failure with or without `lieuFinal`). */
export function messageDeResultatTransfert(nom: string | undefined, r: ResultatDeplacement): MessageTransfert {
  return { ok: r.ok, texte: r.ok ? `✅ « ${nom} » — ${r.message}` : `⚠️ « ${nom} » — ${r.message}`, defaut: r.ok ? undefined : r.defaut };
}

/** FR : fonction PURE : message du bandeau en cas d'exception — session expirée → FA-CNX-01, sinon catalogue FA- (contexte « transfert »). / EN: PURE function: banner message on exception — expired session → FA-CNX-01, else FA- catalogue ("transfert" context). */
export function messageDErreurTransfert(nom: string | undefined, e: unknown): MessageTransfert {
  const d = e instanceof SessionExpiree ? { code: "FA-CNX-01" as const, detail: (e as Error).message } : interpreterErreur(e, "transfert");
  return { ok: false, texte: `⚠️ « ${nom} » — ${messageDeCode(d.code, d.valeurs)}`, defaut: d };
}

export interface OptionsTransfert {
  /** FR : sans inventaire partagé, quand le lieu final est connu : l'appelant met à jour sa source locale (liste de « Mon Inventaire »). / EN: without shared inventory, when the final location is known: the caller updates its local source (the "My Inventory" list). */
  onLieuFinalLocal?: (itemInstanceId: string, lieu: Lieu) => void;
  /** FR : ⚠️ AJOUT (26/12/2026, C2-6a, relecture PR #153) - appelée à CHAQUE `r.lieuFinal`, AVEC ou sans partage : la fenêtre Détails s'en sert pour son origine locale (dans l'appli réelle, le partage est toujours là, et la fenêtre reste ouverte après la relecture). / EN: ⚠️ ADDED - called on EVERY `r.lieuFinal`, with OR without shared inventory: the Details window uses it for its local origin (in the real app the shared inventory is always present, and the window stays open after the re-read). */
  onLieuFinal?: (itemInstanceId: string, lieu: Lieu) => void;
}

/**
 * FR : hook de transfert : rend l'état (`transfertEnCours` = id d'instance de l'objet en cours, `messageTransfert`) et `transferer(piece, cible)`. Refus si pas de `membership`, pas d'`itemInstanceId`, ou un transfert déjà en cours ; appel de `deplacerObjet(membership, piece, cible)` ; si `r.lieuFinal` : `partage.marquerPerime()` quand le partage existe, sinon `onLieuFinalLocal` ; message du bandeau ; en exception : `messageDErreurTransfert`. / EN: transfer hook: returns the state and `transferer(piece, cible)`; refuses without membership/instance id/while busy; calls `deplacerObjet`; on `r.lieuFinal`: `marquerPerime()` (shared) or `onLieuFinalLocal`; banner message; on exception: `messageDErreurTransfert`.
 */
export function useTransfert(membership: DestinyMembership | null, options: OptionsTransfert = {}) {
  const partage = useInventairePartage();
  const [transfertEnCours, setTransfertEnCours] = useState<string | null>(null);
  const [messageTransfert, setMessageTransfert] = useState<MessageTransfert | null>(null);
  async function transferer(piece: GearPiece, cible: Lieu): Promise<void> {
    if (!membership || !piece.itemInstanceId || transfertEnCours) return;
    const id = piece.itemInstanceId;
    setTransfertEnCours(id);
    setMessageTransfert(null);
    try {
      const r = await deplacerObjet(membership, piece, cible);
      if (r.lieuFinal) {
        options.onLieuFinal?.(id, r.lieuFinal);   // ⚠️ AJOUT (26/12/2026, C2-6a, relecture PR #153) : à chaque lieuFinal, avec ou sans partage (origine locale de la fenêtre Détails). / EN: on every lieuFinal, with or without shared inventory.
        if (partage) partage.marquerPerime();   // FR : transfert réussi (ou 2e étape échouée : objet au Coffre) → relecture partagée. / EN: successful transfer (or failed 2nd step: item in the vault) → shared re-read.
        else options.onLieuFinalLocal?.(id, r.lieuFinal);
      }
      setMessageTransfert(messageDeResultatTransfert(piece.nom, r));
    } catch (e) {
      setMessageTransfert(messageDErreurTransfert(piece.nom, e));
    } finally {
      setTransfertEnCours(null);
    }
  }
  return { transfertEnCours, messageTransfert, transferer, setMessageTransfert };
}
