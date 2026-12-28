// FR : ⚠️ AJOUT (23/10/2026, branche draft-optimiseur) - PAGE DÉDIÉE de l'OPTIMISEUR v2, devenue (⚠️ CHANGÉ 28/12/2026, ergonomie lot C2, C2-9b1) la page de l'OPTIMISEUR FUSIONNÉ, à deux modes :
//   - « Viser des valeurs » (défaut) : l'écran de l'optimiseur d'armures (`OptimiseurArmures`), calcul par le moteur fusionné `optimiser()` ;
//   - « Atteindre des minimums » : l'ancien formulaire (inchangé en C2-9b1 ; refait en C2-9b2).
// La page ne fait que câbler : chargement de l'inventaire (partagé ou local), choix du mode (mémoire seulement), et « Enregistrer comme build simulé » factorisé pour les deux modes.
// SÉPARATION (contrat) : la page est HORS SCORING — elle ne lit pas le score ; « Ajouter ces pièces à Mon Build » modifie Mon Build (comme le faisait déjà l'optimiseur de la Forge) ; la seule autre écriture est l'enregistrement, qui produit un loadout marqué « simulé ».
// EN: ⚠️ ADDED then CHANGED - DEDICATED page of the optimizer v2, now the MERGED optimizer page with two modes. OUTSIDE scoring; "Add these pieces to My Build" does modify My Build; the only other write is the simulation-marked save.

import { useMemo, useState } from "react";
import { useConfirmation } from "./charte/Confirmation";   // ⚠️ AJOUT (15/12/2026, lot B, B1.1) : remplace window.confirm. / EN: replaces window.confirm.
import BoutonEquerre from "./charte/BoutonEquerre";   // ⚠️ AJOUT (16/12/2026, lot B, B11-forge) : boutons texte en BoutonEquerre (règle 2). / EN: text buttons as BoutonEquerre (rule 2).

import { Database } from "sql.js";
import MessagePrerequis from "./MessagePrerequis";   // ⚠️ AJOUT (12/12/2026, ergonomie lot A, A3.4)
import { BuildDraft, GearPiece, SlotArmure, StatKey } from "../types/build";
import { DestinyMembership } from "../lib/bungie/api";
import { listerObjetsPossedes } from "../lib/bungie/inventaire";
import { SessionExpiree } from "../lib/bungie/oauth";
import { useInventairePartage } from "../lib/inventairePartage";   // ⚠️ AJOUT (15/12/2026, lot B, B3.3) : inventaire partagé si fournisseur présent. / EN: shared inventory when a provider is present.
import {
  EntreePiece,
  ModeExotique,
  ModeMasterwork,
  ResultatOptimiseur,
  optimiserBuild,
  pieceVersEntree,
} from "../data/buildOptimizer";
import { ORDRE_STATS, LIBELLES_STAT, LIBELLES_SLOT } from "../data/libellesUI";
import { poserPieceDansBuild } from "../types/build";
import { enregistrerLoadout } from "../lib/loadouts/stockage";
import { doctrineManquante, messageDoctrineIncomplete } from "../lib/loadouts/doctrineIncomplete";
import BadgeSimule from "./BadgeSimule";
import BoutonAction from "./BoutonAction";   // ⚠️ AJOUT (pack v19) : « Retour à Build Analyzer » et « Lancer l'optimisation » en boutons charte
import OptimiseurArmures from "./OptimiseurArmures";   // ⚠️ AJOUT (28/12/2026, ergonomie lot C2, C2-9b1) : mode « Viser des valeurs » de l'optimiseur fusionné. / EN: "Target values" mode.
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
  /** FR : ⚠️ AJOUT (28/12/2026, C2-9b1) - la doctrine du build est-elle prismatique ? Valeur de départ du mode « valeurs » (même expression que pour PageForge). / EN: is the build's doctrine Prismatic? Starting value of "valeurs" mode. */
  prismatiqueDuBuild?: boolean;
  /** FR : ⚠️ AJOUT (28/12/2026, C2-9b1) - pose une pièce dans Mon Build (« Ajouter ces pièces à Mon Build » du mode « valeurs »). / EN: adds a piece to My Build. */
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
  // --- état du formulaire (mode « minimums » ; inchangé en C2-9b1) ---
  const confirmer = useConfirmation();   // ⚠️ AJOUT (15/12/2026, lot B, B1.1)
  const [mode, setMode] = useState<ModeOptimiseur>("valeurs");   // ⚠️ AJOUT (28/12/2026, C2-9b1) : mode de l'optimiseur, gardé en mémoire seulement (aucun stockage) ; défaut « Viser des valeurs ». / EN: optimizer mode, memory only, no storage; default "valeurs".
  const [minimums, setMinimums] = useState<Partial<Record<StatKey, number>>>({});
  const [priorites, setPriorites] = useState<StatKey[]>([...ORDRE_STATS]);
  const [modeExotique, setModeExotique] = useState<ModeExotique>("tous");
  const [exotiqueFixe, setExotiqueFixe] = useState<string>("");
  const [masterwork, setMasterwork] = useState<ModeMasterwork>("aucun");
  // --- état de l'inventaire et du calcul ---
  const partage = useInventairePartage();   // ⚠️ AJOUT (15/12/2026, lot B, B3.3) : si non null, liste/état/erreur viennent du partage. / EN: when not null, list/state/error come from the share.
  const [piecesLocales, setPieces] = useState<GearPiece[] | null>(null);
  const [chargementLocal, setChargement] = useState(false);
  const [erreurChargementLocal, setErreurChargement] = useState<string | null>(null);
  const pieces = partage ? partage.objets : piecesLocales;
  const chargement = partage ? partage.etat === "en-cours" || partage.etat === "perime" : chargementLocal;
  const erreurChargement = partage ? (partage.erreur ? (partage.erreur instanceof SessionExpiree ? "Votre session Bungie a expiré : reconnectez-vous, puis réessayez." : String((partage.erreur as Error).message ?? partage.erreur)) : null) : erreurChargementLocal;
  const [calculEnCours, setCalculEnCours] = useState(false);
  const [progression, setProgression] = useState(false); // vrai au-delà de 500 ms (indicateur)
  const [resultat, setResultat] = useState<ResultatOptimiseur | null>(null);
  // --- état de l'enregistrement ---
  const [nomSaisie, setNomSaisie] = useState("");
  const [nomTouche, setNomTouche] = useState(false);
  const [messageEnregistrement, setMessageEnregistrement] = useState<string | null>(null);
  const [erreurEnregistrement, setErreurEnregistrement] = useState<string | null>(null);

  // FR : ⚠️ AJOUT (28/12/2026, C2-9b1) - l'armure exotique de Mon Build (« Celle de Mon Build » du mode « valeurs »), ou null. / EN: My Build's exotic armor piece (or null).
  const exotiqueDuBuild = useMemo(() => {
    const p = build.armure.find((a) => a.isExotic === true && (SLOTS as readonly string[]).includes(a.slot));
    return p?.itemInstanceId ?? null;
  }, [build.armure]);

  const exotiquesPossedes = useMemo(
    () => (pieces ?? []).filter((p) => p.isExotic && p.classeRequise === classe && ["casque", "gants", "torse", "jambes", "marque"].includes(p.slot)),
    [pieces, classe]
  );

  // FR : la classe est requise (pas d'armure « toute classe ») : sans classe choisie, pas de calcul possible.
  // EN: a class is required (no universal armor): without a chosen class, no computation is possible.
  const classePrete = classe !== null;

  async function chargerInventaire() {
    // ⚠️ CHANGÉ (15/12/2026, lot B, B3.3) : avec fournisseur, le chargement passe par le partage. / EN: with a provider, loading goes through the share.
    if (partage) { await partage.charger(); return; }
    if (!membership || !db || !classePrete) return;
    setChargement(true);
    setErreurChargement(null);
    setResultat(null);
    try {
      const r = await listerObjetsPossedes(membership, db);
      setPieces(r.pieces);
    } catch (e) {
      setErreurChargement(e instanceof SessionExpiree ? "Votre session Bungie a expiré : reconnectez-vous, puis réessayez." : (e as Error).message);
    } finally {
      setChargement(false);
    }
  }

  function lancerCalcul() {
    if (!pieces || !classe) return;
    setCalculEnCours(true);
    setProgression(false);
    setMessageEnregistrement(null);
    setErreurEnregistrement(null);
    // FR : l'indicateur de progression apparaît si le calcul dépasse 500 ms (contrat) : on arme
    // un minuteur, le calcul étant SYNCHRONE (module pur, ~0,9 s pour 200 pièces).
    // EN: the progress indicator shows past 500 ms (contract): arm a timer, the computation
    // being SYNCHRONOUS (pure module, ~0.9 s for 200 pieces).
    const minuteur = window.setTimeout(() => setProgression(true), 500);
    try {
      const entrees: EntreePiece[] = pieces.map(pieceVersEntree);
      const res = optimiserBuild({
        pieces: entrees,
        classe,
        minimums,
        priorites,
        modeExotique,
        exotiqueFixe: modeExotique === "fixe" ? exotiqueFixe || undefined : undefined,
        masterwork,
      });
      setResultat(res);
    } finally {
      window.clearTimeout(minuteur);
      setProgression(false);
      setCalculEnCours(false);
    }
  }

  // FR : « Enregistrer comme build simulé » — flux de sauvegarde EXISTANT (enregistrerLoadout),
  // marqué estSimulation = true : le badge 🔨 simulé apparaîtra dans la liste des Load-outs ET
  // dans l'infographie d'export. Le build courant n'est PAS modifié par l'enregistrement.
  // ⚠️ CHANGÉ (28/12/2026, C2-9b1) : factorisé pour les DEUX modes ; en mode « valeurs » (`opts.phraseMods`),
  // la confirmation porte en plus « Les réglages de mods ne sont pas enregistrés : suivez le plan en jeu. »
  // (et si la doctrine est incomplète, UNE SEULE fenêtre « Doctrine incomplète » avec cette phrase ajoutée).
  // Le load-out contient les 5 pièces seulement (+ les armes du build courant) : aucun mod simulé.
  // EN: "Save as simulated build" — the EXISTING save flow, flagged estSimulation = true. ⚠️ CHANGED - factorized
  // for BOTH modes; in "valeurs" mode the confirmation also says the mod settings are not saved.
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
    const mw = opts?.masterwork ?? masterwork;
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

  // FR : ⚠️ AJOUT (28/12/2026, C2-9b1) - enregistrement depuis le mode « valeurs » : les 5 pièces de la solution seulement. / EN: save from "valeurs" mode: the solution's 5 pieces only.
  function enregistrerDepuisValeurs(solution: SolutionFusionnee, mw: ModeMasterwork) {
    const idsArmure = solution.pieces.map(({ piece }) => piece.itemInstanceId ?? `hash:${piece.itemHash}`);
    const exotiqueId = solution.pieces.find(({ piece }) => piece.isExotic)?.piece.itemInstanceId ?? null;
    void enregistrer(idsArmure, exotiqueId, { phraseMods: true, masterwork: mw });
  }

  const piecesParId = useMemo(() => new Map((pieces ?? []).map((p) => [p.itemInstanceId ?? `hash:${p.itemHash}`, p])), [pieces]);

  // FR : ⚠️ AJOUT (28/12/2026, C2-9b1) - les messages d'enregistrement, partagés par les deux modes (mêmes textes que l'ancien formulaire). / EN: shared save messages (same texts as the old form).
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
          {/* FR : ⚠️ AJOUT (28/12/2026, ergonomie lot C2, C2-9b1) - groupe de deux cartes à équerres, même classe CSS que les boutons « Classe » ; texte gris à droite selon le mode. / EN: two corner cards, same CSS class as the "Classe" buttons; grey text on the right per mode. */}
          <div role="group" aria-label="Mode de l'optimiseur" style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap", marginBottom: "0.75rem" }}>
            {(["valeurs", "minimums"] as const).map((m) => (
              <button key={m} type="button" data-mode-optimiseur={m} aria-pressed={mode === m} onClick={() => setMode(m)} className={`fa-encart fa-carte fa-carte--compacte${mode === m ? " selectionnee" : ""}`}>
                {m === "valeurs" ? "Viser des valeurs" : "Atteindre des minimums"}
              </button>
            ))}
            <span style={{ fontSize: "0.75rem", color: "#9a968a" }}>{mode === "valeurs" ? "· s'approcher le plus possible des valeurs choisies, sans ordre" : "· minimums à atteindre, puis les stats dans votre ordre de priorité"}</span>
          </div>

          {mode === "valeurs" ? (
            <>
              {/* FR : ⚠️ AJOUT (28/12/2026, C2-9b1) - mode « Viser des valeurs » : l'écran de l'optimiseur d'armures (moteur fusionné), avec l'exotique de Mon Build, « Ajouter à Mon Build » et l'enregistrement factorisé. / EN: "Target values" mode: the armor optimizer screen. */}
              <OptimiseurArmures
                db={db}
                pieces={pieces}
                prismatiqueDuBuild={prismatiqueDuBuild}
                classeDuBuild={classe}
                exotiqueDuBuild={exotiqueDuBuild}
                onAjouterAuBuild={onAjouterAuBuild}
                onEnregistrer={enregistrerDepuisValeurs}
                nomSaisie={nomSaisie}
                onChangerNom={(v) => { setNomSaisie(v); setNomTouche(true); }}
              />
              {blocMessages}
            </>
          ) : (
            <>
      {/* FR : ⚠️ CHANGÉ (28/12/2026, C2-9b1) - le texte d'introduction (« Propose les meilleurs ensembles… Hors scoring… ») ne s'affiche QU'EN MODE « minimums » (il décrit l'ancien formulaire). / EN: the intro text shows only in "minimums" mode. */}
      <p style={{ fontSize: "0.8rem", color: "var(--fa-texte-2)" }}>
        Propose les meilleurs ensembles d'armures de votre compte (coffre + tous les personnages) pour des
        minimums de stats. <strong>Hors scoring</strong> : cette page ne modifie ni le score ni votre build courant ;
        l'enregistrement se fait via « Enregistrer comme build simulé ».
      </p>

          {/* --- formulaire (mode « minimums » ; inchangé en C2-9b1) --- */}
          <fieldset style={{ border: "1px solid #2a2e38", borderRadius: 6, padding: "0.6rem", marginBottom: "0.75rem" }}>
            <legend style={{ fontSize: "0.75rem", color: "var(--fa-texte-2)" }}>Objectifs (minimum par stat, 0 à 100)</legend>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))", gap: "0.4rem" }}>
              {ORDRE_STATS.map((cle) => (
                <label key={cle} style={{ fontSize: "0.75rem", color: "var(--fa-texte-2)", display: "flex", alignItems: "center", gap: "0.3rem" }}>
                  {LIBELLES_STAT[cle]}
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step={5}
                    value={minimums[cle] ?? ""}
                    data-minimum-stat={cle}
                    onChange={(e) => {
                      const v = e.target.valueAsNumber;
                      setMinimums((m) => {
                        const next = { ...m };
                        if (Number.isFinite(v)) next[cle] = Math.max(0, Math.min(100, v));
                        else delete next[cle];
                        return next;
                      });
                    }}
                    style={{ width: "4.5rem", fontSize: "0.75rem", background: "#0d0f14", color: "var(--fa-texte)", border: "1px solid #3a3f4b", borderRadius: 4, padding: "0.15rem 0.3rem" }}
                  />
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset style={{ border: "1px solid #2a2e38", borderRadius: 6, padding: "0.6rem", marginBottom: "0.75rem" }}>
            <legend style={{ fontSize: "0.75rem", color: "var(--fa-texte-2)" }}>Priorité des statistiques (la plus prioritaire en premier)</legend>
            <div style={{ display: "flex", gap: "0.3rem", flexWrap: "wrap" }} data-liste-priorites="">
              {priorites.map((cle, i) => (
                <span key={cle} style={{ display: "inline-flex", alignItems: "center", gap: "0.15rem", fontSize: "0.75rem" }}>
                  <span style={{ color: "#e8c547" }}>{i + 1}.</span>
                  <BoutonEquerre taille="compacte" type="button" data-priorite={cle} onClick={() => setPriorites((p) => p.filter((x) => x !== cle))} title={`Retirer ${LIBELLES_STAT[cle]} de la liste`}>
                    {LIBELLES_STAT[cle]} ✕
                  </BoutonEquerre>
                </span>
              ))}
              <select
                aria-label="Ajouter une stat à la liste des priorités"
                value=""
                onChange={(e) => {
                  const cle = e.target.value as StatKey;
                  if (cle && !priorites.includes(cle)) setPriorites((p) => [...p, cle]);
                }}
                style={{ minHeight: "1.5rem",   fontSize: "0.75rem" }}
              >
                <option value="">+ ajouter…</option>
                {ORDRE_STATS.filter((c) => !priorites.includes(c)).map((c) => (
                  <option key={c} value={c}>{LIBELLES_STAT[c]}</option>
                ))}
              </select>
              <BoutonEquerre taille="compacte" type="button" onClick={() => setPriorites((p) => [...p].reverse())} title="Inverser l'ordre des priorités">
                Inverser
              </BoutonEquerre>
            </div>
          </fieldset>

          <fieldset style={{ border: "1px solid #2a2e38", borderRadius: 6, padding: "0.6rem", marginBottom: "0.75rem" }}>
            <legend style={{ fontSize: "0.75rem", color: "var(--fa-texte-2)" }}>Exotique et masterwork</legend>
            <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap", fontSize: "0.75rem", alignItems: "center" }}>
              <label style={{ display: "flex", alignItems: "center", gap: "0.3rem" }}>
                Exotique :
                <select value={modeExotique} data-mode-exotique="" onChange={(e) => setModeExotique(e.target.value as ModeExotique)} style={{ minHeight: "1.5rem",   fontSize: "0.75rem" }}>
                  <option value="tous">Essayer tous ceux du personnage ({exotiquesPossedes.length})</option>
                  <option value="aucun">Aucun</option>
                  <option value="fixe">Un précis…</option>
                </select>
                {modeExotique === "fixe" && (
                  <select value={exotiqueFixe} data-exotique-fixe="" onChange={(e) => setExotiqueFixe(e.target.value)} style={{ minHeight: "1.5rem",   fontSize: "0.75rem" }}>
                    <option value="">— choisir —</option>
                    {exotiquesPossedes.map((p) => (
                      <option key={p.itemInstanceId ?? `hash:${p.itemHash}`} value={p.itemInstanceId ?? `hash:${p.itemHash}`}>{p.nom ?? `Exotique ${p.itemHash}`}</option>
                    ))}
                  </select>
                )}
              </label>
              <label style={{ display: "flex", alignItems: "center", gap: "0.3rem" }}>
                Supposer masterwork :
                <select value={masterwork} data-mode-masterwork="" onChange={(e) => setMasterwork(e.target.value as ModeMasterwork)} style={{ minHeight: "1.5rem",   fontSize: "0.75rem" }}>
                  <option value="aucun">Aucune</option>
                  <option value="legendaire">Légendaires uniquement</option>
                  <option value="tout">Tout</option>
                </select>
              </label>
            </div>
            {/* FR : ⚠️ RAPPEL VISIBLE (contrat) : les items choisis doivent RÉELLEMENT être masterworked
            quand une hypothèse est active. / EN: VISIBLE REMINDER (contract): chosen items must REALLY
            be masterworked when an assumption is active. */}
            {masterwork !== "aucun" && (
              <p data-rappel-masterwork="" style={{ fontSize: "0.75rem", color: "#e0c080", margin: "0.4rem 0 0" }}>
                ⚠️ Hypothèse « masterwork {masterwork === "tout" ? "tout" : "légendaires"} » : +5 sur les trois stats intrinsèques les plus basses, +2 ailleurs (Armor 3.0). Les items proposés devront RÉELLEMENT être masterworked en jeu pour que ces stats soient atteintes.
              </p>
            )}
          </fieldset>

          <div style={{ display: "flex", gap: "0.5rem", alignItems: "center", flexWrap: "wrap", marginBottom: "0.75rem" }}>
            {/* FR : ⚠️ CHANGÉ (pack v19) - « Lancer l'optimisation » en bouton charte (`actions.lancer-optimisation`) ; `data-bouton-lancer` conservé. / EN: charter "Run optimization" button. */}
            <BoutonAction
              id="actions.lancer-optimisation"
              libelle={calculEnCours ? "Calcul en cours…" : "Lancer l’optimisation"}
              hauteur="2.5rem"
              onClick={lancerCalcul}
              disabled={calculEnCours || (modeExotique === "fixe" && !exotiqueFixe)}
              donnees={{ "bouton-lancer": true }}
            />
            {calculEnCours && progression && <span style={{ fontSize: "0.75rem", color: "#e8c547" }} data-progression="">Calcul long… (inventaire important)</span>}
          </div>

          {/* --- résultats (mode « minimums » ; inchangé en C2-9b1) --- */}
          {resultat && (
            <div data-zone-resultats="">
              <p style={{ fontSize: "0.75rem", color: "#9a968a" }} data-resume-calcul="">
                {resultat.atteignable
                  ? `Ensemble(s) trouvé(s) : ${resultat.groupes.filter((g) => g.sets.length > 0).length} groupe(s) atteignable(s).`
                  : "Aucun ensemble n'atteint tous les minimums avec cet inventaire."}
                {" "}{resultat.nbCombinaisons.toLocaleString("fr-FR")} combinaisons énumérées, {resultat.nbElages.toLocaleString("fr-FR")} élagages, calcul en {resultat.dureeMs} ms.
              </p>
              {resultat.groupes.map((g) => (
                <div key={g.exotiqueId ?? "sans-exotique"} style={{ border: "1px solid #2a2e38", borderRadius: 6, padding: "0.5rem", marginBottom: "0.5rem" }} data-groupe-exotique={g.exotiqueId ?? "aucun"}>
                  <strong style={{ fontSize: "0.8rem" }}>
                    {g.exotiqueId ? `Exotique : ${g.nomExotique ?? g.exotiqueId}` : "Sans exotique"}
                  </strong>
                  {g.sets.length === 0 && <p style={{ fontSize: "0.75rem", color: "#9a968a" }}>Aucun ensemble atteignable pour ce groupe.</p>}
                  {g.sets.map((set) => {
                    const piecesSet = set.pieces.map((id) => piecesParId.get(id)).filter((p): p is GearPiece => !!p);
                    const exotique = piecesSet.find((p) => p.isExotic);
                    return (
                      <div key={set.rang} style={{ marginTop: "0.4rem", fontSize: "0.75rem" }} data-set-rang={set.rang}>
                        <div style={{ color: "#e8c547" }} data-paliers-set="">
                          #{set.rang + 1} — {ORDRE_STATS.map((cle, i) => `${LIBELLES_STAT[cle]} T${set.paliers[i]}`).join(" · ")}
                          {" "}(sans masterwork : {ORDRE_STATS.map((cle, i) => `${LIBELLES_STAT[cle]} T${set.paliersSansMasterwork[i]}`).join(" · ")})
                        </div>
                        <ul style={{ listStyle: "none", padding: 0, margin: "0.25rem 0" }}>
                          {SLOTS.map((slot) => {
                            const p = piecesSet.find((x) => x.slot === slot);
                            return (
                              <li key={slot}>
                                {LIBELLES_SLOT[slot]} : {p ? <span>{p.nom ?? `Objet ${p.itemHash}`}{p.isExotic ? " (exotique)" : ""}{p.estMasterwork ? " (masterworked)" : ""}</span> : <em style={{ color: "#e08080" }}>aucune pièce</em>}
                              </li>
                            );
                          })}
                        </ul>
                        {set.pieces.every((id) => piecesParId.has(id)) && (
                          <div style={{ display: "flex", gap: "0.4rem", alignItems: "center", flexWrap: "wrap" }}>
                            <input
                              type="text"
                              placeholder="Nom du build simulé"
                              value={nomSaisie}
                              data-nom-build-simule=""
                              onChange={(e) => { setNomSaisie(e.target.value); setNomTouche(true); }}
                              style={{ flex: 1, minWidth: "10rem", fontSize: "0.75rem", background: "#0d0f14", color: "var(--fa-texte)", border: "1px solid #3a3f4b", borderRadius: 4, padding: "0.2rem 0.4rem" }}
                            />
                            <BoutonEquerre taille="compacte"
                              type="button"
                              data-enregistrer-simule=""
                              disabled={nomSaisie.trim() === ""}
                              onClick={() => void enregistrer(set.pieces, g.exotiqueId)}
                              // ⚠️ CHANGÉ (12/12/2026, ergonomie lot A, A1) : vouvoiement — « tu/tes/ton » → « vous/vos/votre » dans le texte visible. EN: vouvoiement.
                              title="Enregistrez ce set comme load-out marqué « simulé » (badge 🔨). Le build courant n'est pas modifié."
                            >
                              💾 Enregistrer comme build simulé <BadgeSimule title="Ce load-out sera marqué « simulé » : fruit de l'optimiseur, les armures proposées doivent être réellement possédées et portées." />
                            </BoutonEquerre>
                          </div>
                        )}
                        {exotique && <span style={{ fontSize: "0.75rem", color: "#9a968a" }}>Exotique porté : {exotique.nom ?? exotique.itemHash}</span>}
                      </div>
                    );
                  })}
                </div>
              ))}
              {/* FR : ⚠️ CHANGÉ (28/12/2026, C2-9b1) - les messages d'enregistrement sont le bloc partagé `blocMessages` (mêmes textes). / EN: shared messages block. */}
              {blocMessages}
            </div>
          )}
            </>
          )}
        </>
      )}
    </div>
  );
}
