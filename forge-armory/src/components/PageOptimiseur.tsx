// FR : ⚠️ AJOUT (23/10/2026, branche draft-optimiseur) - PAGE DÉDIÉE de l'OPTIMISEUR v2, devenue (⚠️ CHANGÉ 28/12/2026, ergonomie lot C2, C2-9b1) la page de l'OPTIMISEUR FUSIONNÉ, à deux modes, et (⚠️ CHANGÉ 28/12/2026, C2-9b2) LES DEUX MODES VIVENT SUR LE MÊME ÉCRAN (`OptimiseurArmures` reçoit le `mode` et reste monté quand on change de mode ; l'ancien formulaire « minimums » a disparu) :
//   - « Viser des valeurs » (défaut) : objectifs + réglages de mods, moteur fusionné `optimiser()` ;
//   - « Atteindre des minimums » : minimums + pastilles de priorité, même moteur.
// La page ne fait que câbler : chargement de l'inventaire (partagé ou local), choix du mode (mémoire seulement), et « Enregistrer comme build simulé » factorisé pour les deux modes.
// SÉPARATION (contrat) : la page est HORS SCORING — elle ne lit pas le score ; « Ajouter ces pièces à Mon Build » modifie Mon Build (comme le faisait déjà l'optimiseur de la Forge) ; la seule autre écriture est l'enregistrement, qui produit un loadout marqué « simulé ».
// EN: ⚠️ ADDED then CHANGED - DEDICATED page of the merged optimizer, two modes on ONE screen (`OptimiseurArmures` gets the `mode` and stays mounted; the old "minimums" form is gone). OUTSIDE scoring; "Add these pieces to My Build" does modify My Build; the only other write is the simulation-marked save.

import { useMemo, useState } from "react";
import { useConfirmation } from "./charte/Confirmation";   // ⚠️ AJOUT (15/12/2026, lot B, B1.1) : remplace window.confirm. / EN: replaces window.confirm.
import BoutonEquerre from "./charte/BoutonEquerre";   // ⚠️ AJOUT (16/12/2026, lot B, B11-forge) : boutons texte en BoutonEquerre (règle 2). / EN: text buttons as BoutonEquerre (rule 2).

import { Database } from "sql.js";
import MessagePrerequis from "./MessagePrerequis";   // ⚠️ AJOUT (12/12/2026, ergonomie lot A, A3.4)
import { BuildDraft, GearPiece, SlotArmure } from "../types/build";
import { DestinyMembership } from "../lib/bungie/api";
import { listerObjetsPossedes } from "../lib/bungie/inventaire";
import { SessionExpiree } from "../lib/bungie/oauth";
import { useInventairePartage } from "../lib/inventairePartage";   // ⚠️ AJOUT (15/12/2026, lot B, B3.3) : inventaire partagé si fournisseur présent. / EN: shared inventory when a provider is present.
import type { ModeMasterwork } from "../data/buildOptimizer";
import { poserPieceDansBuild } from "../types/build";
import { enregistrerLoadout } from "../lib/loadouts/stockage";
import { doctrineManquante, messageDoctrineIncomplete } from "../lib/loadouts/doctrineIncomplete";
import BoutonAction from "./BoutonAction";   // ⚠️ AJOUT (pack v19) : « Retour à Build Analyzer » en bouton charte
import OptimiseurArmures from "./OptimiseurArmures";   // ⚠️ AJOUT (28/12/2026, ergonomie lot C2, C2-9b1) : l'écran des DEUX modes. / EN: the screen of BOTH modes.
import type { ModeOptimiseur, SolutionFusionnee } from "../lib/forge/optimiseurFusionne";   // ⚠️ AJOUT (28/12/2026, C2-9b1). / EN: merged engine types.

// FR : les 5 emplacements d'armure, dans l'ordre d'affichage. / EN: the 5 armor slots, display order.
const SLOTS: SlotArmure[] = ["casque", "gants", "torse", "jambes", "marque"];

// FR : ⚠️ AJOUT (28/12/2026, C2-9b1) - phrase ajoutée à la confirmation d'enregistrement en mode « valeurs » (Q7 : les pièces seulement dans le load-out). / EN: phrase added to the save confirmation in "valeurs" mode.
const PHRASE_MODS_NON_ENREGISTRES = "Les réglages de mods ne sont pas enregistrés : suivez le plan en jeu.";

interface Props {
  /** FR : build courant (réel) — sert à reprendre classe, doctrine, artefact, armes, et l'exotique porté (« Celle de Mon Build »). « Ajouter ces pièces à Mon Build » LE modifie (via `onAjouterAuBuild`). / EN: the current (real) build — provides class, doctrine, artifact, weapons, the worn exotic. */
  build: BuildDraft;
  membership: DestinyMembership | null;
  db: Database | null;
  /** FR : pseudo Bungie (auteur de l'enregistrement), ou null si non connecté. / EN: Bungie handle (save author), or null when not connected. */
  auteur: string | null;
  /** FR : retour à la vue d'origine (bouton « Retour »). / EN: back to the origin view (the "Back" button). */
  onRetour: () => void;
  /** FR : ⚠️ AJOUT (28/12/2026, C2-9b1) - la doctrine du build est-elle prismatique ? Valeur de départ du réglage « Doctrine prismatique » (même expression que pour PageForge). / EN: is the build's doctrine Prismatic? Starting value of the "Doctrine prismatique" setting. */
  prismatiqueDuBuild?: boolean;
  /** FR : ⚠️ AJOUT (28/12/2026, C2-9b1) - pose une pièce dans Mon Build (« Ajouter ces pièces à Mon Build »). / EN: adds a piece to My Build. */
  onAjouterAuBuild?: (piece: GearPiece) => void;
}

/** Construit le BuildDraft d'un résultat : doctrine/artefact du build courant + armes du build courant + armures proposées. */
function buildDepuisResultat(build: BuildDraft, piecesParId: Map<string, GearPiece>, idsArmure: string[], idsArmes: string[]): BuildDraft {
  let resultat: BuildDraft = { ...build, armure: [], armes: [] };
  for (const id of idsArmure) {
    const p = piecesParId.get(id);
    if (p) resultat = poserPieceDansBuild(resultat, p);
  }
  for (const id of idsArmes) {
    const p = piecesParId.get(id);
    if (p) resultat = poserPieceDansBuild(resultat, p);
  }
  return resultat;
}

export default function PageOptimiseur({ build, membership, db, auteur, onRetour, prismatiqueDuBuild = false, onAjouterAuBuild }: Props) {
  const classe = build.subclass.classe;
  const confirmer = useConfirmation();   // ⚠️ AJOUT (15/12/2026, lot B, B1.1)
  const [mode, setMode] = useState<ModeOptimiseur>("valeurs");   // ⚠️ AJOUT (28/12/2026, C2-9b1) : mode de l'optimiseur, gardé en mémoire seulement (aucun stockage) ; défaut « Viser des valeurs ». / EN: optimizer mode, memory only, no storage; default "valeurs".
  // --- état de l'inventaire ---
  const partage = useInventairePartage();   // ⚠️ AJOUT (15/12/2026, lot B, B3.3) : si non null, liste/état/erreur viennent du partage. / EN: when not null, list/state/error come from the share.
  const [piecesLocales, setPieces] = useState<GearPiece[] | null>(null);
  const [chargementLocal, setChargement] = useState(false);
  const [erreurChargementLocal, setErreurChargement] = useState<string | null>(null);
  const pieces = partage ? partage.objets : piecesLocales;
  const chargement = partage ? partage.etat === "en-cours" || partage.etat === "perime" : chargementLocal;
  const erreurChargement = partage ? (partage.erreur ? (partage.erreur instanceof SessionExpiree ? "Votre session Bungie a expiré : reconnectez-vous, puis réessayez." : String((partage.erreur as Error).message ?? partage.erreur)) : null) : erreurChargementLocal;
  // --- état de l'enregistrement ---
  const [nomSaisie, setNomSaisie] = useState("");
  const [nomTouche, setNomTouche] = useState(false);
  const [messageEnregistrement, setMessageEnregistrement] = useState<string | null>(null);
  const [erreurEnregistrement, setErreurEnregistrement] = useState<string | null>(null);

  // FR : ⚠️ AJOUT (28/12/2026, C2-9b1) - l'armure exotique de Mon Build (« Celle de Mon Build »), ou null. / EN: My Build's exotic armor piece (or null).
  const exotiqueDuBuild = useMemo(() => {
    const p = build.armure.find((a) => a.isExotic === true && (SLOTS as readonly string[]).includes(a.slot));
    return p?.itemInstanceId ?? null;
  }, [build.armure]);

  // FR : la classe est requise (pas d'armure « toute classe ») : sans classe choisie, pas de calcul possible.
  // EN: a class is required (no universal armor): without a chosen class, no computation is possible.
  const classePrete = classe !== null;

  async function chargerInventaire() {
    // ⚠️ CHANGÉ (15/12/2026, lot B, B3.3) : avec fournisseur, le chargement passe par le partage. / EN: with a provider, loading goes through the share.
    if (partage) { await partage.charger(); return; }
    if (!membership || !db || !classePrete) return;
    setChargement(true);
    setErreurChargement(null);
    try {
      const r = await listerObjetsPossedes(membership, db);
      setPieces(r.pieces);
    } catch (e) {
      setErreurChargement(e instanceof SessionExpiree ? "Votre session Bungie a expiré : reconnectez-vous, puis réessayez." : (e as Error).message);
    } finally {
      setChargement(false);
    }
  }

  // FR : « Enregistrer comme build simulé » — flux de sauvegarde EXISTANT (enregistrerLoadout),
  // marqué estSimulation = true : le badge 🔨 simulé apparaîtra dans la liste des Load-outs ET
  // dans l'infographie d'export. Le build courant n'est PAS modifié par l'enregistrement.
  // ⚠️ CHANGÉ (28/12/2026, C2-9b1 + C2-9b2) : factorisé pour les DEUX modes ; la phrase sur les mods
  // (`opts.phraseMods`, mode « valeurs » seulement) n'est posée que si `opts.phraseMods` ; si la doctrine
  // est incomplète, UNE SEULE fenêtre « Doctrine incomplète » (avec la phrase ajoutée en mode « valeurs »).
  // La phrase sur l'hypothèse masterwork va dans la DESCRIPTION dans les deux modes.
  // Le load-out contient les 5 pièces seulement (+ les armes du build courant) : aucun mod simulé.
  // EN: "Save as simulated build" — the EXISTING save flow, flagged estSimulation = true. ⚠️ CHANGED - factorized
  // for BOTH modes; the mods phrase ("valeurs" mode only) only when `opts.phraseMods`; the masterwork phrase goes
  // into the DESCRIPTION in both modes.
  async function enregistrer(idsArmure: string[], exotiqueId: string | null, opts?: { phraseMods?: boolean; masterwork?: ModeMasterwork }) {
    if (!pieces) return;
    const nom = nomSaisie.trim();
    if (!nom) {
      setNomTouche(true);
      return;
    }
    const manquants = doctrineManquante(build);
    const phrase = opts?.phraseMods ? PHRASE_MODS_NON_ENREGISTRES : null;
    if (manquants.length > 0) {
      // ⚠️ CHANGÉ (15/12/2026, lot B, B1.1) : window.confirm → confirmation maison ; ⚠️ CHANGÉ (28/12/2026, C2-9b1) : en mode valeurs, la phrase sur les mods est ajoutée à la fin de CETTE fenêtre (une seule). / EN: in-app confirmation; in "valeurs" mode the mods phrase is appended to THIS single window.
      const ok = await confirmer({
        titre: "Doctrine incomplète",
        message: <p style={{ whiteSpace: "pre-line" }}>{messageDoctrineIncomplete(manquants)}{phrase ? `\n\n${phrase}` : ""}</p>,
        libelleConfirmer: "Enregistrer quand même",
      });
      if (!ok) return;
    } else if (phrase) {
      // FR : ⚠️ AJOUT (28/12/2026, C2-9b1) - mode « valeurs », doctrine complète : fenêtre « Enregistrer comme build simulé ». / EN: "valeurs" mode, complete doctrine: the save confirmation window.
      const ok = await confirmer({
        titre: "Enregistrer comme build simulé",
        message: <p>{phrase}</p>,
        libelleConfirmer: "Enregistrer",
      });
      if (!ok) return;
    }
    const piecesParId = new Map(pieces.map((p) => [p.itemInstanceId ?? `hash:${p.itemHash}`, p]));
    // FR : les armes du build courant sont reprises telles quelles (elles peuvent être sur les
    // personnages ou dans le coffre) ; seules les 5 armures viennent de l'optimiseur.
    // EN: the current build's weapons are reused as-is (they can be on characters or in the
    // vault); only the 5 armor pieces come from the optimizer.
    const idsArmesBuild = build.armes.filter((a) => a.itemHash !== 0 && a.itemInstanceId).map((a) => a.itemInstanceId as string);
    const buildPropose = buildDepuisResultat(build, piecesParId, idsArmure, idsArmesBuild);
    // FR : ⚠️ CHANGÉ (28/12/2026, C2-9b2) - la phrase masterwork va dans la description dans les DEUX modes. / EN: the masterwork phrase goes into the description in BOTH modes.
    const mw = opts?.masterwork ?? "aucun";
    const description = `Ensemble proposé par l'optimiseur (classe ${classe})${exotiqueId ? ", exotique porté" : ", sans exotique"}. Fruit d'une simulation : les armures proposées doivent être réellement possédées et portées en jeu.`
      + (mw !== "aucun" ? " Hypothèse masterwork appliquée : les items choisis doivent RÉELLEMENT être masterworked." : "");
    const res = enregistrerLoadout(nom, buildPropose, description, "", auteur ?? "", true);
    if (!res.ok) {
      setErreurEnregistrement(res.erreur ?? "Enregistrement impossible.");
      setMessageEnregistrement(null);
      return;
    }
    setErreurEnregistrement(null);
    setMessageEnregistrement(`Load-out « ${nom} » enregistré comme build simulé.`);
    setNomSaisie("");
    setNomTouche(false);
  }

  // FR : ⚠️ CHANGÉ (28/12/2026, C2-9b2) - enregistrement depuis l'écran commun, pour les DEUX modes : les 5 pièces de la solution seulement ; la phrase sur les mods seulement en mode « valeurs ». / EN: save from the shared screen, for BOTH modes: the solution's 5 pieces only; the mods phrase in "valeurs" mode only.
  function enregistrerDepuisModes(solution: SolutionFusionnee, mw: ModeMasterwork, modeOptimiseur: ModeOptimiseur) {
    const idsArmure = solution.pieces.map(({ piece }) => piece.itemInstanceId ?? `hash:${piece.itemHash}`);
    const exotiqueId = solution.pieces.find(({ piece }) => piece.isExotic)?.piece.itemInstanceId ?? null;
    void enregistrer(idsArmure, exotiqueId, { phraseMods: modeOptimiseur === "valeurs", masterwork: mw });
  }

  // FR : les messages d'enregistrement, partagés par les deux modes (mêmes textes que l'ancien formulaire). / EN: shared save messages (same texts as the old form).
  const blocMessages = (
    <>
      {nomTouche && nomSaisie.trim() === "" && (
        <div role="alert" data-nom-vide="" style={{ fontSize: "0.75rem", color: "#e08080" }}>Le nom ne peut pas être vide.</div>
      )}
      {erreurEnregistrement && <p style={{ color: "#e08080" }}>⚠️ {erreurEnregistrement}</p>}
      {messageEnregistrement && <p style={{ color: "#7fd47f" }} data-message-enregistrement="">✅ {messageEnregistrement}</p>}
    </>
  );

  return (
    <div className="pilier-carte" data-page-optimiseur="">
      <h3>
        {/* FR : ⚠️ CHANGÉ (28/12/2026, C2-9b1) - titre de la page de l'optimiseur FUSIONNÉ. / EN: merged optimizer page title. */}
        <span>⚙️ Optimiseur d'armures</span>
        {/* FR : ⚠️ CHANGÉ (pack v19) - retour vers la vue d'origine (Build Analyzer) en bouton charte. / EN: charter back button. */}
        <BoutonAction id="actions.retour-build-analyzer" libelle="Retour à Build Analyzer" onClick={onRetour} hauteur="2.5rem" />
      </h3>

      {/* --- zone de chargement de l'inventaire (compte entier), partagée par les deux modes --- */}
      <div style={{ marginBottom: "0.75rem", display: "flex", gap: "0.5rem", alignItems: "center", flexWrap: "wrap" }}>
        <BoutonEquerre type="button" data-bouton-charger-inventaire="" onClick={chargerInventaire} disabled={!membership || !db || !classePrete || chargement}>
          {chargement ? "Chargement de l'inventaire…" : pieces ? "Recharger l'inventaire du compte" : "Charger l'inventaire du compte"}
        </BoutonEquerre>
        {pieces && <span style={{ fontSize: "0.75rem", color: "#9a968a" }} data-nb-pieces={pieces.length}>{pieces.length} objets possédés (coffre + personnages)</span>}
        {!classePrete && <span style={{ fontSize: "0.75rem", color: "#e0c080" }}>Choisissez d'abord une classe dans « Mon Build » (pas d'armure « toute classe »).</span>}
        {/* ⚠️ CHANGÉ (12/12/2026, A3.4) : le parent est un conteneur flex — un paragraphe y est valide. */}
        {!membership && <MessagePrerequis compteManquant quoi="charger votre inventaire" style={{ margin: 0 }} />}
      </div>
      {erreurChargement && <p style={{ color: "#e08080" }}>⚠️ {erreurChargement}</p>}

      {pieces && classePrete && (
        <>
          {/* --- choix du mode (mémoire seulement ; défaut « Viser des valeurs ») --- */}
          {/* FR : ⚠️ AJOUT (28/12/2026, ergonomie lot C2, C2-9b1) - groupe de deux cartes à équerres, même classe CSS que les boutons « Classe » ; texte gris à droite selon le mode. Le composant `OptimiseurArmures` RESTE MONTÉ (⚠️ C2-9b2). / EN: two corner cards, same CSS class as the "Classe" buttons; grey text on the right per mode. The `OptimiseurArmures` component STAYS MOUNTED. */}
          <div role="group" aria-label="Mode de l'optimiseur" style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap", marginBottom: "0.75rem" }}>
            {(["valeurs", "minimums"] as const).map((m) => (
              <button key={m} type="button" data-mode-optimiseur={m} aria-pressed={mode === m} onClick={() => setMode(m)} className={`fa-encart fa-carte fa-carte--compacte${mode === m ? " selectionnee" : ""}`}>
                {m === "valeurs" ? "Viser des valeurs" : "Atteindre des minimums"}
              </button>
            ))}
            <span style={{ fontSize: "0.75rem", color: "#9a968a" }}>{mode === "valeurs" ? "· s'approcher le plus possible des valeurs choisies, sans ordre" : "· minimums à atteindre, puis les stats dans votre ordre de priorité"}</span>
          </div>

          {/* FR : ⚠️ CHANGÉ (28/12/2026, C2-9b1 + C2-9b2) - UN SEUL `OptimiseurArmures`, monté dans les deux modes, qui reçoit le `mode` : réglages communs, puis l'écran du mode (valeurs : objectifs + mods ; minimums : minimums + pastilles). / EN: ONE `OptimiseurArmures`, mounted in both modes, receiving the `mode`. */}
          <OptimiseurArmures
            db={db}
            pieces={pieces}
            mode={mode}
            prismatiqueDuBuild={prismatiqueDuBuild}
            classeDuBuild={classe}
            exotiqueDuBuild={exotiqueDuBuild}
            onAjouterAuBuild={onAjouterAuBuild}
            onEnregistrer={enregistrerDepuisModes}
            nomSaisie={nomSaisie}
            onChangerNom={(v) => { setNomSaisie(v); setNomTouche(true); }}
          />
          {blocMessages}
        </>
      )}
    </div>
  );
}
