// FR : ⚠️ AJOUT (12/10/2026, v0.4.2) - bouton « TRANSFÉRER VERS » d'une ligne d'objet (Mon Inventaire et Coffre ; demande de l'utilisateur). Règles validées le 12/10/2026 : un objet ÉQUIPÉ n'est pas transférable (bouton grisé, avec l'explication) ; une CONFIRMATION est demandée avant chaque transfert ; UN seul transfert à la fois
// (`bloque` grise les boutons de toutes les lignes pendant qu'un transfert est en cours). Destinations proposées : le Coffre et les trois classes, sauf l'endroit où l'objet est déjà ; une ARMURE n'est proposée qu'au Coffre et à son propre personnage (l'armure est propre à une classe).
// Le résultat (réussite ou échec) est affiché par un bandeau du parent, car la ligne disparaît de sa liste quand l'objet change d'endroit. EN: ⚠️ ADDED - "Transfer to" button of an item row: equipped items blocked, confirmation before each transfer, one at a time, armor only to its own class or the vault.

import { useState } from "react";
import BoutonEquerre from "./charte/BoutonEquerre";   // ⚠️ AJOUT (15/12/2026, lot B, B1.2) : habillage des deux boutons de la confirmation en page. / EN: charter look for the in-page confirmation buttons.
import type { GearPiece } from "../types/build";
import { Lieu, LIBELLES_LIEU } from "../lib/bungie/deplacer";

// FR : ⚠️ CHANGÉ (24/10/2026, tests post-audit, point 5.8) - « courrier » retiré
// de la liste des DESTINATIONS : on n'envoie rien AU courrier (l'API ne le
// permet pas ; c'est le jeu qui y dépose les objets). Il reste dans le type
// `Lieu` (c'est une origine possible, affichée grisée).
// EN: CHANGED - "courrier" removed from the DESTINATIONS list: nothing is
// sent TO the postmaster (the API does not allow it; the game drops items
// there). It stays in the `Lieu` type (it is a possible origin, shown
// disabled).
const LIEUX: Lieu[] = ["chasseur", "titan", "arcaniste", "coffre"];
const COURT: Record<Lieu, string> = { coffre: "Coffre", chasseur: "Chasseur", titan: "Titan", arcaniste: "Arcaniste", courrier: "Courrier" };

/** FR : destinations proposées pour cette pièce. / EN: destinations offered for this piece. */
function destinationsPossibles(piece: GearPiece): Lieu[] {
  return LIEUX.filter((l) => l !== (piece.origine ?? "coffre") && (l === "coffre" || !piece.classeRequise || piece.classeRequise === l));
}

interface Props {
  piece: GearPiece;
  /** FR : vrai quand un transfert est déjà en cours quelque part (un seul à la fois). / EN: true while another transfer is running. */
  bloque?: boolean;
  onTransferer: (piece: GearPiece, cible: Lieu) => Promise<void>;
  /** FR : ⚠️ AJOUT (26/12/2026, C2-6a, décision 1) - bouton d'ouverture en doré (variante « enjeu », règle du lot B : action en jeu) — utilisé par la fenêtre Détails ; sans la prop, les lignes de « Mon Inventaire » sont inchangées. / EN: ⚠️ ADDED - opening button in gold ("enjeu" variant, lot B rule: in-game action) — used by the Details window; without the prop, the "My Inventory" rows are unchanged. */
  enJeu?: boolean;
}

export default function BoutonTransfert({ piece, bloque = false, onTransferer, enJeu = false }: Props) {
  const [etape, setEtape] = useState<"repos" | "choix" | "confirmation" | "encours">("repos");
  const [cible, setCible] = useState<Lieu | null>(null);
  if (!piece.itemInstanceId || !piece.origine) return null;   // sans identifiant d'instance ou sans lieu connu, le transfert est impossible
  // ⚠️ CHANGÉ (16/12/2026, lot B, B11-analyseur, revue #101) - taille forcée retirée du style inline du BoutonEquerre (la charte .fa-eq fixe min-height/padding/bras ; on garde seulement le placement). / EN: forced sizing removed from the BoutonEquerre inline style (charter .fa-eq owns min-height/padding/arms; layout only kept).
  const style = { flexShrink: 0 } as const;

  if (piece.equipe) {
    return (
      <BoutonEquerre taille="compacte"   /* ⚠️ AJOUT (16/12/2026, lot B, B11-analyseur, revue #101 3ᵉ vague) - tous les boutons du transfert en compact (décision Ory). / EN: all transfer buttons compact. */
        style={style} disabled data-transfert-bouton={piece.itemInstanceId} title="Cet objet est équipé : il ne peut pas être transféré. Équipez un autre objet à sa place en jeu, puis réessayez.">
        Transférer vers
      </BoutonEquerre>
    );
  }
  // FR : ⚠️ AJOUT (24/10/2026, tests post-audit, point 5.8) - un objet au
  // courrier (postmaster) ne se déplace pas d'ici : l'API Bungie n'accepte
  // ni transfert ni équipement depuis cet emplacement. Le bouton est grisé
  // avec l'explication, plutôt que de proposer des destinations qui
  // échoueraient toutes.
  // EN: ADDED - a postmaster item cannot be moved from there: the Bungie
  // API accepts neither transfer nor equip from that location. The button is
  // disabled with the explanation, instead of offering destinations that
  // would all fail.
  if (piece.origine === "courrier") {
    return (
      <BoutonEquerre taille="compacte"   /* ⚠️ AJOUT (16/12/2026, lot B, B11-analyseur, revue #101 3ᵉ vague) - tous les boutons du transfert en compact (décision Ory). / EN: all transfer buttons compact. */
        style={style} disabled data-transfert-bouton={piece.itemInstanceId} title="Cet objet est dans le courrier (récupération) : il ne peut pas être transféré d'ici. Récupérez-le d'abord en jeu, puis réessayez.">
        Transférer vers
      </BoutonEquerre>
    );
  }
  const source = piece.origine;
  const viaCoffre = cible !== null && source !== "coffre" && cible !== "coffre";
  async function confirmer() {
    if (!cible) return;
    setEtape("encours");
    try {
      await onTransferer(piece, cible);
    } finally {
      setEtape("repos");
      setCible(null);
    }
  }
  return (
    <>
      <BoutonEquerre taille="compacte"   /* ⚠️ AJOUT (16/12/2026, lot B, B11-analyseur, revue #101 3ᵉ vague) - tous les boutons du transfert en compact (décision Ory). / EN: all transfer buttons compact. */
        variante={enJeu ? "enjeu" : "standard"}   /* ⚠️ AJOUT (26/12/2026, C2-6a) : doré seulement quand `enJeu` (fenêtre Détails). / EN: gold only when `enJeu` (Details window). */
        style={style} data-transfert-bouton={piece.itemInstanceId} disabled={bloque || etape === "encours"} aria-expanded={etape !== "repos"} title={bloque && etape === "repos" ? "Un transfert est déjà en cours : attendez qu'il se termine." : undefined} onClick={() => { setEtape(etape === "repos" ? "choix" : "repos"); setCible(null); }}>
        Transférer vers {etape === "repos" ? "▾" : "▴"}
      </BoutonEquerre>
      {etape !== "repos" && (
        <span role="group" aria-label={`Transférer ${piece.nom}`} data-transfert="" style={{ flexBasis: "100%", display: "flex", gap: "0.4rem", flexWrap: "wrap", alignItems: "center", fontSize: "0.75rem", color: "var(--fa-texte)" }}>
          {etape === "choix" &&
            destinationsPossibles(piece).map((l) => (
              <BoutonEquerre taille="compacte"   /* ⚠️ AJOUT (16/12/2026, lot B, B11-analyseur, revue #101 3ᵉ vague) - tous les boutons du transfert en compact (décision Ory). / EN: all transfer buttons compact. */
        key={l} style={style} onClick={() => { setCible(l); setEtape("confirmation"); }}>
                {COURT[l]}
              </BoutonEquerre>
            ))}
          {etape === "confirmation" && cible && (
            <>
              <span>
                Transférer « {piece.nom} » : {LIBELLES_LIEU[source]} → {LIBELLES_LIEU[cible]} ?{viaCoffre ? " (en passant par le Coffre : deux opérations)" : ""}
              </span>
              {/* ⚠️ CHANGÉ (15/12/2026, lot B, B1.2) : on ne change que l'habillage — « Confirmer » doré à équerres, « Annuler » standard. / EN: look only — gold corner "Confirm", standard "Cancel". */}
              <BoutonEquerre taille="compacte"   /* ⚠️ AJOUT (16/12/2026, lot B, B11-analyseur, revue #101 3ᵉ vague) - tous les boutons du transfert en compact (décision Ory). / EN: all transfer buttons compact. */
        variante="enjeu" onClick={confirmer}>Confirmer</BoutonEquerre>
              <BoutonEquerre taille="compacte"   /* ⚠️ AJOUT (16/12/2026, lot B, B11-analyseur, revue #101 3ᵉ vague) - tous les boutons du transfert en compact (décision Ory). / EN: all transfer buttons compact. */
        onClick={() => { setEtape("repos"); setCible(null); }}>Annuler</BoutonEquerre>
            </>
          )}
          {etape === "encours" && <span>⏳ Transfert en cours…</span>}
        </span>
      )}
    </>
  );
}
