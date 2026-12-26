// FR : ⚠️ AJOUT (15/10/2026, v0.4.12), demande de l'utilisateur : « Go les armures » - FORGE DES ARMURES, ÉTAPE 1 : tes armures possédées (personnages et Coffre) ; une fenêtre par armure avec ses EMPLACEMENTS (archétype, amélioration, mods, mods d'ajustement…), le plug équipé et les plugs DISPONIBLES sur l'exemplaire ; SIMULATION LOCALE des MODS, avec l'effet sur les six statistiques. Comme pour les armes (étape 0.4.6) : RIEN n'est modifié dans le jeu, et la simulation n'influence PAS encore le score ni Mon Build (étape suivante, quand les données réelles de l'utilisateur auront été vérifiées : voir le diagnostic en `npm run dev`).
// ⚠️ HYPOTHÈSE de conception (voir `lib/forge/armure.ts`) : on ne peut changer que les MODS ; l'archétype, l'amélioration, le bonus d'ensemble et le perk exotique sont fixes. Le magasin de simulations est celui des armes (clé = identifiant d'exemplaire + index de prise) ; `appliquerSimulations` ne parcourt que les armes du build, donc une simulation d'armure est inerte pour le score. EN: ⚠️ ADDED - armor Forge step 1: owned armor list, a window per piece with its sockets, local simulation of mods with the stat effect; not linked to the score yet.
import { useEffect, useMemo, useRef, useState } from "react";
import MessagePrerequis from "./MessagePrerequis";   // ⚠️ AJOUT (12/12/2026, ergonomie lot A, A3.4)
import BoutonEquerre from "./charte/BoutonEquerre";   // ⚠️ AJOUT (16/12/2026, lot B, B11-forge) : boutons texte en BoutonEquerre (règle 2). / EN: text buttons as BoutonEquerre (rule 2).
import type { Database } from "sql.js";
import type { DestinyMembership } from "../lib/bungie/api";
import type { GearPiece } from "../types/build";
import { listerObjetsPossedes } from "../lib/bungie/inventaire";
import { SessionExpiree } from "../lib/bungie/oauth";
import { useInventairePartage } from "../lib/inventairePartage";   // ⚠️ AJOUT (15/12/2026, lot B, B3.3) : inventaire partagé si fournisseur présent. / EN: shared inventory when a provider is present.
import { obtenirBonusSet } from "../lib/manifest/doctrine";
import { statsSimulees } from "../lib/forge/armure";
import { DIAGNOSTICS_ACTIFS } from "../lib/diagnosticsArchives";   // ⚠️ AJOUT (24/10/2026)
import { diagnosticEnergieMods, diagnosticModsEnDouble } from "../lib/forge/diagnosticEnergie";   // ⚠️ AJOUT (24/10/2026)
import { diagnosticStatsBaseArmures } from "../lib/forge/diagnosticStatsBase";   // ⚠️ AJOUT (27/10/2026)
import { reinitialiserArme, nbColonnesSimulees, armuresSimulees, Simulations } from "../lib/forge/simulation";
import AppliquerEnJeu from "./AppliquerEnJeu";   // ⚠️ AJOUT (03/11/2026, mods-phase-2, retour utilisateur) : bouton + écran de confirmation PARTAGÉS avec la fenêtre Détails
import { useSimulations, mettreAJourSimulations } from "../lib/forge/storeSimulations";
import StatsArmure from "./StatsArmure";   // ⚠️ AJOUT (27/10/2026)
import FenetreDetailsPiece from "./FenetreDetailsPiece";   // ⚠️ AJOUT (30/10/2026) : la fenêtre de détails UNIQUE (Build Analyzer et Forge)
import BoutonAction from "./BoutonAction";   // ⚠️ AJOUT (31/10/2026) : visuel de la charte « Actualisation de l'inventaire » (remplace le texte « Recharger ») 
import OptimiseurArmures from "./OptimiseurArmures";   // ⚠️ AJOUT (29/10/2026) : l'optimiseur de statistiques d'armure (troisième partie de la barre)
import { LIBELLES_SLOT } from "../data/libellesUI";
// FR : ⚠️ AJOUT (23/10/2026, audit) - styles partagés des fenêtres liste (dedup). / EN: ⚠️ ADDED - shared list-window styles (dedup).
import { couleurRarete } from "../lib/forge/stylesListes";
import IconeClasse from "./icones/IconeClasse";
import IconeSlotArmure from "./icones/IconeSlotArmure";
import VignetteArme from "./VignetteArme";
import ExplorateurForge from "./ExplorateurForge";   // ⚠️ AJOUT (26/12/2026, C2-5a) : explorateur commun. / EN: shared explorer.
import MenuChoix from "./charte/MenuChoix";   // ⚠️ AJOUT (26/12/2026, C2-5a) : menus des armures. / EN: armor menus.
import type { LigneFiltre } from "./charte/PlusDeFiltres";   // ⚠️ AJOUT (26/12/2026, C2-5a)
import { CLES_ARMURES, filtrerArmuresExplorateur, REGLAGES_ARMURES_PAR_DEFAUT, type ArmureExplorable, type ContexteArmures, type ReglagesArmures } from "../lib/forge/explorateurArmures";   // ⚠️ AJOUT (26/12/2026, C2-5a) : module pur des armures. / EN: pure armor module.
import { analyserRequete } from "../lib/recherche/requete";   // ⚠️ AJOUT (26/12/2026, C2-5a relecture) : détection d'une étiquette effet:.
import { texteEffetsArmure } from "../lib/manifest/catalogueArmures";   // ⚠️ AJOUT (26/12/2026, C2-5a, décision 2) : texte des effets (perk exotique + bonus d'ensemble). / EN: effect text.
import type { CibleForge } from "./InventaireArmes";

const TAILLE_PAGE = 60;
const SLOTS_ARMURE = ["casque", "gants", "torse", "jambes", "marque"];
const CLASSES: Record<string, string> = { titan: "Titan", chasseur: "Chasseur", arcaniste: "Arcaniste" };
// FR : ⚠️ AJOUT (24/10/2026, tests post-audit, point 5.8) - « Courrier » dans
// les libellés de lieu : un objet en attente au postmaster est listé (origine
// « courrier »), même s'il ne peut pas être simulé ici.
// EN: ADDED - "Courrier" in the location labels: a postmaster item is listed
// (origin "courrier"), even though it cannot be simulated here.
const LIEUX: Record<string, string> = { titan: "Titan", chasseur: "Chasseur", arcaniste: "Arcaniste", coffre: "Coffre", courrier: "Courrier" };

const estArmure = (p: GearPiece) => SLOTS_ARMURE.includes(p.slot as string);


interface Props {
  db: Database | null;
  membership: DestinyMembership | null;
  /** FR : ⚠️ AJOUT (16/10/2026, v0.4.12) - l'armure possédée envoyée par le bouton « Forge » d'une fenêtre Détails : sa fenêtre s'ouvre toute seule (sans attendre le chargement de l'inventaire). / EN: ⚠️ ADDED - the owned armor sent by a Details window's "Forge" button; its window opens by itself. */
  cible?: CibleForge | null;
  /** FR : retour à la vue d'origine (Build Analyzer, Load-outs…), proposé dans la fenêtre quand on vient d'un bouton « Forge ». / EN: back to the originating view. */
  onRetour?: () => void;
  libelleRetour?: string;
  /** FR : ⚠️ AJOUT (21/10/2026, Legendarium étape 5) - clic du bouton « Lire le Lore » (fiche Détails → Legendarium). / EN: ⚠️ ADDED - "Read the Lore" click (Details sheet → Legendarium). */
  onLireLore?: (itemHash: number, nomObjet: string) => void;
  /** FR : ⚠️ AJOUT (29/10/2026) - pose une pièce dans Mon Build (transite ici UNIQUEMENT pour l'écran de l'optimiseur : « Ajouter ces pièces à Mon Build »). / EN: adds a piece to My Build (only forwarded to the optimizer screen here). */
  onAjouterAuBuild?: (piece: GearPiece) => void;
  /** FR : ⚠️ AJOUT (29/10/2026) - identifiants d'exemplaire déjà dans Mon Build (badge « Déjà dans Mon Build » de la fenêtre). / EN: instance ids already in My Build. */
  idsDansBuild?: ReadonlySet<string>;
  /** FR : ⚠️ AJOUT (29/10/2026) - doctrine prismatique du build et classe du build : valeurs de départ de l'optimiseur. / EN: build's Prismatic doctrine and class: optimizer defaults. */
  prismatiqueDuBuild?: boolean;
  classeDuBuild?: string | null;
  /** FR : ⚠️ AJOUT (29/10/2026) - vrai quand la partie « optimiseur » est active : le composant affiche alors l'optimiseur à la place de la liste. / EN: true when the "optimizer" part is active: the optimizer is shown instead of the list. */
  vueOptimiseur?: boolean;
  /** FR : ⚠️ AJOUT (12/12/2026, A6) - demande « Voir les simulations » : à chaque nouvelle valeur > 0, le filtre « Seulement les … simulées » s'active. / EN: filter request. */
  filtreSimuleesDemande?: number;
  /** FR : ⚠️ AJOUT (12/12/2026, A4) - vrai quand la partie « armures » de l'inventaire est active : l'inventaire se charge tout seul (une fois). PAS pour l'optimiseur. / EN: active part → auto-load. */
  actif?: boolean;
}
// FR : ⚠️ RETIRÉ (30/10/2026) - la fenêtre de détails est devenue la fenêtre UNIQUE `FenetreDetailsPiece` ; ce style de bouton d'action ne sert plus ici. / EN: removed - the details window is now the shared one.

export default function InventaireArmures({ db, membership, cible = null, onRetour, libelleRetour = "la vue d'origine", onLireLore, onAjouterAuBuild, idsDansBuild, prismatiqueDuBuild = false, classeDuBuild = null, vueOptimiseur = false, filtreSimuleesDemande, actif = false }: Props) {
  const partage = useInventairePartage();   // ⚠️ AJOUT (15/12/2026, lot B, B3.3) : si non null, liste/état/erreur viennent du partage. / EN: when not null, list/state/error come from the share.
  const [piecesLocales, setPieces] = useState<GearPiece[] | null>(null);
  const [enCoursLocal, setEnCours] = useState(false);
  const [erreurLocal, setErreur] = useState<string | null>(null);
  const pieces = partage ? (partage.objets ? partage.objets.filter(estArmure) : null) : piecesLocales;
  const enCours = partage ? partage.etat === "en-cours" || partage.etat === "perime" : enCoursLocal;
  const erreur = partage ? (partage.erreur ? (partage.erreur instanceof SessionExpiree ? "Votre session Bungie a expiré : reconnectez-vous, puis réessayez." : String((partage.erreur as Error).message ?? partage.erreur)) : null) : erreurLocal;
  // FR : ⚠️ CHANGÉ (26/12/2026, C2-5a) - l'état de la recherche devient `texte` + `reglages` (module pur `explorateurArmures.ts`), comme les armes. / EN: ⚠️ CHANGED - search state becomes `texte` + `reglages` (pure module), like weapons.
  const [texte, setTexte] = useState("");
  const [reglages, setReglages] = useState<ReglagesArmures>(REGLAGES_ARMURES_PAR_DEFAUT);
  // ⚠️ CHANGÉ (26/12/2026, C2-5a) : demande « Voir les simulations » → réglage « Seulement les simulées » (une fois par demande).
  useEffect(() => {
    if (typeof filtreSimuleesDemande === "number" && filtreSimuleesDemande > 0) setReglages((r) => ({ ...r, simulation: "simulees" }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtreSimuleesDemande]);
  const [affichees, setAffichees] = useState(TAILLE_PAGE);
  const [ouverte, setOuverte] = useState<GearPiece | null>(null);
  const [diagnosticDoublons, setDiagnosticDoublons] = useState<string | null>(null);   // ⚠️ AJOUT (24/10/2026) : texte du diagnostic des mods en double
  const [diagnosticEnergie, setDiagnosticEnergie] = useState<string | null>(null);   // ⚠️ AJOUT (24/10/2026) : texte du diagnostic global des coûts d'énergie
  const [diagnosticStatsBase, setDiagnosticStatsBase] = useState<string | null>(null);   // ⚠️ AJOUT (27/10/2026) : texte du diagnostic global des statistiques de base
  useEffect(() => { if (cible) { setOuverte(cible.piece); } }, [cible?.demande]);   // eslint-disable-line react-hooks/exhaustive-deps
  const simulations = useSimulations();


  // FR : ⚠️ AJOUT (12/12/2026, ergonomie lot A, A4) - chargement AUTOMATIQUE de l'inventaire quand la partie est active (une seule tentative par montage ; en cas d'échec, le message d'erreur existant s'affiche et le bouton « Charger mon inventaire » reste pour réessayer). Lecture seule du profil (même appel listerObjetsPossedes). / EN: auto-load when the part is active, one attempt per mount.
  const tentativeAuto = useRef(false);
  useEffect(() => { tentativeAuto.current = false; }, [membership]);   // reconnexion : on retente une fois
  useEffect(() => {
    if (partage) return;   // ⚠️ AJOUT (15/12/2026, lot B, B3.3) : avec fournisseur, le chargement auto est géré par le provider (une seule lecture). / EN: with a provider, auto-load is handled by the provider (one read).
    if (actif && membership && db && pieces === null && !enCours && !tentativeAuto.current) {
      tentativeAuto.current = true;
      void charger();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- charger est stable (fonction du composant)
  }, [actif, membership, db, pieces, enCours]);
  async function charger() {
    // ⚠️ CHANGÉ (15/12/2026, lot B, B3.3) : avec fournisseur, le chargement passe par le partage. / EN: with a provider, loading goes through the share.
    if (partage) { await partage.charger(); return; }
    if (!membership || !db) return;
    setEnCours(true); setErreur(null);
    try {
      const r = await listerObjetsPossedes(membership, db);
      setPieces(r.pieces.filter(estArmure)); setAffichees(TAILLE_PAGE);
    } catch (e) {
      setErreur(e instanceof SessionExpiree ? "Votre session Bungie a expiré : reconnectez-vous, puis réessayez." : (e as Error).message);
    } finally {
      setEnCours(false);
    }
  }

  // ⚠️ AJOUT (15/12/2026, lot B, B3.4) : après une écriture RÉUSSIE en jeu (« Appliquer en jeu ») : relecture via le partage (marquerPerime), sinon rechargement local. / EN: after a SUCCESSFUL in-game write: re-read via the share (marquerPerime), else local reload.
  const apresEcritureReussie = () => { if (partage) partage.marquerPerime(); else void charger(); };
  const nbSim = (p: GearPiece) => (p.itemInstanceId ? nbColonnesSimulees(simulations, p.itemInstanceId, "armures") : 0);
  /** FR : nom de l'ensemble d'armure (Armor 3.0), lu une fois par armure. / EN: armor set name, read once per piece. */
  const ensembles = useMemo(() => {
    const m = new Map<GearPiece, string | undefined>();
    if (db) for (const p of pieces ?? []) { try { m.set(p, obtenirBonusSet(db, p.itemHash)?.nomSet); } catch { m.set(p, undefined); } }
    return m;
  }, [pieces, db]);
  // FR : ⚠️ AJOUT (26/12/2026, C2-5a) - les armures telles que l'explorateur les voit, + contexte (texte des effets, lu une fois par hash). / EN: ⚠️ ADDED - armor as the explorer sees it, + context (effect text, read once per hash).
  const armuresExplorables = useMemo((): ArmureExplorable[] => (pieces ?? []).map((p) => ({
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
  })), [pieces, ensembles, simulations]);   // eslint-disable-line react-hooks/exhaustive-deps
  const pieceParCle = useMemo(() => new Map((pieces ?? []).map((p) => [p.itemInstanceId ?? `${p.itemHash}-${p.origine}`, p])), [pieces]);
  // FR : ⚠️ CORRIGÉ (26/12/2026, C2-5a relecture PR #151) - les effets ne sont lus (plusieurs requêtes Manifest par armure) que si une étiquette effet: est posée. / EN: ⚠️ CORRECTED - effects are only read (several Manifest queries per armor) when an effet: tag is set.
  const aUnEffet = useMemo(() => analyserRequete(texte, CLES_ARMURES).criteres.some((c) => c.cle === "effet"), [texte]);
  const effetsParHash = useMemo(() => {
    const m = new Map<number, string>();
    if (db && aUnEffet) for (const p of pieces ?? []) {
      if (m.has(p.itemHash)) continue;
      try { m.set(p.itemHash, texteEffetsArmure(db, p.itemHash)); } catch { m.set(p.itemHash, ""); }
    }
    return m;
  }, [pieces, db, aUnEffet]);
  const contexte = useMemo((): ContexteArmures => ({ effetsDe: (a) => effetsParHash.get(a.hash) ?? null }), [effetsParHash]);
  const liste = useMemo(() => (pieces ? filtrerArmuresExplorateur(armuresExplorables, texte, reglages, contexte) : []), [pieces, armuresExplorables, texte, reglages, contexte]);
  const resultats = useMemo(() => liste.map((a) => pieceParCle.get(a.cle)).filter((p): p is GearPiece => !!p), [liste, pieceParCle]);
  const appliqueReglage = (r: ReglagesArmures) => { setReglages(r); setAffichees(TAILLE_PAGE); };
  const changerTexte = (t: string) => { setTexte(t); setAffichees(TAILLE_PAGE); };
  // FR : ⚠️ AJOUT (19/10/2026) - les ensembles DISTINCTS des armures chargées, pour le filtre « Ensemble » (comme le menu de la Collection). / EN: distinct set names for the Ensemble filter.
  const ensemblesDistincts = useMemo(() => [...new Set((pieces ?? []).map((p) => ensembles.get(p)).filter((n): n is string => !!n))].sort((a, b) => a.localeCompare(b, "fr")), [pieces, ensembles]);

  const instance = ouverte?.itemInstanceId;
  const choixOuverte = instance ? simulations.armures?.[instance] : undefined;
  void choixOuverte;   // lu par la fenêtre de détails via le magasin partagé
  const appliquer = (transformation: (s: Simulations) => Simulations) => mettreAJourSimulations(transformation);
  /** FR : ⚠️ CHANGÉ (branche draft-mod-armures) - efface les simulations des ARMURES chargées (bloc `armures`, pas celui des armes). / EN: clears the loaded armor pieces' simulations only (`armures` block). */
  const idsAvecSimulation = (pieces ?? []).filter((p) => p.itemInstanceId && nbSim(p) > 0).map((p) => p.itemInstanceId as string);
  const nbArmuresSim = armuresSimulees(simulations).length;

  // FR : ⚠️ AJOUT (26/12/2026, C2-5a) - menus des armures (choix unique, à la charte) + « Plus de filtres » Inventaire + ligne d'aide. / EN: ⚠️ ADDED - armor menus (single choice, charter) + Inventory "More filters" + help line.
  const AIDE_ARMURES = "En français · « effet: » · « + » obligatoire, « - » exclu, « \"phrase exacte\" »";
  const raretesDistinctes = useMemo(() => [...new Set((pieces ?? []).map((p) => p.rarete).filter((r): r is string => !!r))].sort((a, b) => a.localeCompare(b, "fr")), [pieces]);
  const menusArmures = (
    <>
      <MenuChoix id="armures-classe" libelle="Classe" valeurNeutre="toutes" options={[{ valeur: "toutes", libelle: "Toutes les classes" }, ...Object.entries(CLASSES).map(([valeur, libelle]) => ({ valeur, libelle }))]} valeurs={[reglages.classe]} onChanger={(vs) => appliqueReglage({ ...reglages, classe: vs[0] ?? "toutes" })} />
      <MenuChoix id="armures-emplacement" libelle="Emplacement" valeurNeutre="tous" options={[{ valeur: "tous", libelle: "Tous les emplacements" }, ...SLOTS_ARMURE.map((sl): { valeur: string; libelle: string } => ({ valeur: sl, libelle: LIBELLES_SLOT[sl as keyof typeof LIBELLES_SLOT] }))]} valeurs={[reglages.slot]} onChanger={(vs) => appliqueReglage({ ...reglages, slot: vs[0] ?? "tous" })} />
      <MenuChoix id="armures-rarete" libelle="Rareté" valeurNeutre="toutes" options={[{ valeur: "toutes", libelle: "Toutes raretés" }, ...raretesDistinctes.map((r) => ({ valeur: r, libelle: r }))]} valeurs={[reglages.rarete]} onChanger={(vs) => appliqueReglage({ ...reglages, rarete: vs[0] ?? "toutes" })} />
      <MenuChoix id="armures-ensemble" libelle="Ensemble" valeurNeutre="tous" options={[{ valeur: "tous", libelle: "Tous les ensembles" }, ...ensemblesDistincts.map((n) => ({ valeur: n, libelle: n }))]} valeurs={[reglages.ensemble]} onChanger={(vs) => appliqueReglage({ ...reglages, ensemble: vs[0] ?? "tous" })} />
    </>
  );
  const lignesPlusDeFiltres: LigneFiltre[] = [
    { id: "simulation", libelle: "Simulation", valeurNeutre: "toutes", valeur: reglages.simulation, onChanger: (v) => appliqueReglage({ ...reglages, simulation: v as ReglagesArmures["simulation"] }), options: [{ valeur: "toutes", libelle: "Toutes" }, { valeur: "simulees", libelle: "Seulement les simulées" }] },
    { id: "doublons", libelle: "Doublons", valeurNeutre: "tous", valeur: reglages.doublons, onChanger: (v) => appliqueReglage({ ...reglages, doublons: v as ReglagesArmures["doublons"] }), options: [{ valeur: "tous", libelle: "Tous" }, { valeur: "doublons", libelle: "Seulement les doublons" }] },
    { id: "lieu", libelle: "Où se trouve l'objet", valeurNeutre: "tous", valeur: reglages.lieu, onChanger: (v) => appliqueReglage({ ...reglages, lieu: v }), options: [{ valeur: "tous", libelle: "Partout" }, ...Object.entries(LIEUX).map(([valeur, libelle]) => ({ valeur, libelle }))] },
   // ⚠️ CHANGÉ (12/12/2026, A3.4)

  ];

  if (!membership) return <MessagePrerequis compteManquant quoi="voir vos armures" />;   // ⚠️ CHANGÉ (12/12/2026, A3.4)
  if (!db) return <MessagePrerequis manifestManquant quoi="voir vos armures" />;

  // FR : ⚠️ AJOUT (29/10/2026) - la partie « optimiseur » de la barre : l'écran de l'optimiseur réutilise l'inventaire des armures. La LISTE reste montée (cachée) : rien n'est rechargé en basculant. La fenêtre de détails reste montée au-dessus si elle est ouverte. / EN: the "optimizer" part reuses the armor inventory; the list stays mounted (hidden).
  return (
    <div>
      {vueOptimiseur && (
        <div>
          {pieces === null ? (
            <div data-optimiseur-charger="" style={{ margin: "0 0 0.6rem" }}>
              <p style={{ fontSize: "0.85rem", color: "#e0c080", margin: "0 0 0.4rem" }}>⚠️ Chargez d'abord votre inventaire pour lancer l'optimiseur.</p>
              <BoutonEquerre onClick={charger} disabled={enCours}>{enCours ? "Chargement…" : "Charger mon inventaire"}</BoutonEquerre>   {/* ⚠️ CHANGÉ (14/12/2026, lot A, A13.5) : cible 24 px sur les deux boutons. / EN: 24 px target on both buttons. */}
            </div>
          ) : (
            <OptimiseurArmures db={db} pieces={pieces} prismatiqueDuBuild={prismatiqueDuBuild} classeDuBuild={classeDuBuild} onAjouterAuBuild={onAjouterAuBuild} />
          )}
        </div>
      )}
      <div data-vue-armures="" hidden={vueOptimiseur}>
      <p style={{ margin: "0 0 0.5rem", fontSize: "0.85rem", maxWidth: "70ch" }}>
        Vos armures (personnages et Coffre). Ouvrez une armure pour voir ses <strong>emplacements</strong> et <strong>simuler</strong> d'autres <strong>mods</strong>, avec l'effet sur les statistiques. <strong>Rien n'est modifié dans le jeu</strong> ; la simulation reste dans l'appli, mais <strong>le score et Mon Build en tiennent compte</strong> (statistiques recalculées, « réel → simulé » à côté du score). Une simulation qui dépasse l'énergie de la pièce est ignorée par le score.
      </p>
      <div style={{ display: "flex", gap: "0.5rem", alignItems: "center", flexWrap: "wrap", marginBottom: "0.6rem" }}>
        {pieces
          ? <BoutonAction id="actions.actualisation-inventaire" libelle="Actualisation de l'inventaire : recharger mon inventaire" onClick={charger} disabled={enCours} hauteur="2.5rem" donnees={{ "actualiser-inventaire": true }} />
          : <BoutonEquerre onClick={charger} disabled={enCours}>{enCours ? "Chargement…" : "Charger mon inventaire"}</BoutonEquerre>}   {/* ⚠️ CHANGÉ (14/12/2026, lot A, A13.5) : cible 24 px sur les deux boutons. / EN: 24 px target on both buttons. */}
        {idsAvecSimulation.length > 0 && <BoutonEquerre taille="compacte" onClick={() => appliquer((s) => idsAvecSimulation.reduce((acc, id) => reinitialiserArme(acc, id, "armures"), s))} data-effacer-simulations-armures="">✕ Effacer les simulations d'armures ({idsAvecSimulation.length})</BoutonEquerre>}
        {/* ⚠️ RETIRÉ (26/12/2026, C2-5a relecture PR #151) : « ✕ Effacer TOUTES les simulations d'armures » — doublon du bouton « ✕ Effacer toutes les simulations (n) » de la barre (même action sur armuresSimulees). */}
      </div>
      {erreur && <p role="alert" style={{ fontSize: "0.8rem", color: "#e0a080", margin: "0 0 0.5rem" }}>⚠️ {erreur}</p>}
      {pieces && (
        <>
          {/* FR : ⚠️ CHANGÉ (26/12/2026, C2-5a) - zone de recherche, menus, « Plus de filtres » et barre de résultat : le composant commun `ExplorateurForge` (barre « sur T dans l'inventaire »). / EN: ⚠️ CHANGED - search field, menus, "More filters" and result bar: the shared `ExplorateurForge`. */}
          <ExplorateurForge
            texte={texte}
            onTexte={changerTexte}
            clesPermises={CLES_ARMURES}
            placeholder="Nom ou ensemble…"
            ariaLabel="Rechercher une armure"
            idChamp="armures"
            aide={AIDE_ARMURES}
            menus={menusArmures}
            onToutEffacer={() => { setTexte(""); setReglages(REGLAGES_ARMURES_PAR_DEFAUT); setAffichees(TAILLE_PAGE); }}
            nbResultats={liste.length}
            total={pieces?.length ?? 0}
            libelleTotal="dans l'inventaire"
            unite="armures"
            lignesPlusDeFiltres={lignesPlusDeFiltres}
            nbSimulations={nbArmuresSim}
            onEffacerSimulations={() => appliquer((s) => armuresSimulees(s).reduce((acc, id) => reinitialiserArme(acc, id, "armures"), s))}
          />
          {/* FR : ⚠️ AJOUT (24/10/2026, demande de l'utilisateur : « un diagnostic pour relever rapidement combien coûte chaque mod de chaque pièce d'armure ») - diagnostic GLOBAL (toutes les armures chargées, pas seulement celle qui est ouverte) : coût de chaque mod, énergie de chaque pièce, écarts. Réservé au mode développement, comme les autres diagnostics ; registre : `DIAGNOSTICS_ACTIFS.coutsEnergieMods`. EN: ⚠️ ADDED - GLOBAL energy-cost diagnostic (all loaded armors), dev mode only. */}
          {import.meta.env.DEV && DIAGNOSTICS_ACTIFS.coutsEnergieMods && (
            <div data-diagnostic-energie="" style={{ marginBottom: "0.6rem" }}>
              <button onClick={() => setDiagnosticEnergie(diagnosticEnergieMods(db, pieces))} style={{ fontSize: "0.72rem" }}>🔍 Diagnostic : coûts d'énergie des mods de toutes les armures chargées (à copier à Claude)</button>
              {diagnosticEnergie && <textarea readOnly data-diagnostic-energie-texte="" value={diagnosticEnergie} onFocus={(e) => e.currentTarget.select()} rows={14} style={{ display: "block", width: "100%", marginTop: "0.4rem", fontSize: "0.7rem", background: "#0d0f14", color: "#c8c5bb", border: "1px solid #3a3f4b", borderRadius: 6, padding: "0.4rem" }} />}
            </div>
          )}
          {/* FR : ⚠️ AJOUT (24/10/2026, « Diag d'abord ») - second diagnostic GLOBAL : les mods qui existent en deux versions de coûts différents (même nom, hashes différents), avec la comparaison brute de leurs définitions du Manifest. Mode développement seulement ; registre : `DIAGNOSTICS_ACTIFS.modsEnDouble`. EN: ⚠️ ADDED - GLOBAL duplicate-mod diagnostic, dev mode only. */}
          {import.meta.env.DEV && DIAGNOSTICS_ACTIFS.modsEnDouble && (
            <div data-diagnostic-doublons="" style={{ marginBottom: "0.6rem" }}>
              <button onClick={() => setDiagnosticDoublons(diagnosticModsEnDouble(db, pieces))} style={{ fontSize: "0.72rem" }}>🔍 Diagnostic : mods en double, même nom et coûts différents (à copier à Claude)</button>
              {diagnosticDoublons && <textarea readOnly data-diagnostic-doublons-texte="" value={diagnosticDoublons} onFocus={(e) => e.currentTarget.select()} rows={14} style={{ display: "block", width: "100%", marginTop: "0.4rem", fontSize: "0.7rem", background: "#0d0f14", color: "#c8c5bb", border: "1px solid #3a3f4b", borderRadius: 6, padding: "0.4rem" }} />}
            </div>
          )}
          {/* FR : ⚠️ AJOUT (27/10/2026, branche draft-mod-armures) - troisième diagnostic GLOBAL : statistiques de base de toutes les armures chargées (réelles − mod de statistique − ajustement), forme, archétype, comparaison appli/jeu. Mode développement seulement ; registre : `DIAGNOSTICS_ACTIFS.statsBase`. / EN: ⚠️ ADDED - GLOBAL base-stats diagnostic, dev mode only. */}
          {import.meta.env.DEV && DIAGNOSTICS_ACTIFS.statsBase && (
            <div data-diagnostic-stats-base="" style={{ marginBottom: "0.6rem" }}>
              <button onClick={() => setDiagnosticStatsBase(diagnosticStatsBaseArmures(db, pieces ?? []))} style={{ fontSize: "0.72rem" }}>🔍 Diagnostic : statistiques de base des armures chargées (à copier à Claude)</button>
              {diagnosticStatsBase && <textarea readOnly data-diagnostic-stats-base-texte="" value={diagnosticStatsBase} onFocus={(e) => e.currentTarget.select()} rows={16} style={{ display: "block", width: "100%", marginTop: "0.4rem", fontSize: "0.7rem", background: "#0d0f14", color: "#c8c5bb", border: "1px solid #3a3f4b", borderRadius: 6, padding: "0.4rem" }} />}
            </div>
          )}
          <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(17rem, 1fr))", gap: "0.5rem" }}>
            {resultats.slice(0, affichees).map((p) => (
              <li key={p.itemInstanceId ?? `${p.itemHash}-${p.origine}`}>
                {/* FR : ⚠️ CHANGÉ (03/11/2026, retour utilisateur : « le bouton devrait apparaître dans la carte ») - la carte devient un div role=button (un vrai <button> ne peut pas contenir le bouton « Appliquer en jeu » : HTML interdit les boutons imbriqués) ; même attributs data pour les tests. / EN: the card is now a div role=button so the apply button can live INSIDE it. */}
                <div role="button" tabIndex={0} onClick={() => setOuverte(p)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") setOuverte(p); }} data-armure-possedee={p.itemInstanceId ?? ""} data-lieu={p.origine ?? ""} data-simulee={nbSim(p) > 0 ? "1" : ""}
                  style={{ textAlign: "left", display: "flex", flexDirection: "column", gap: "0.35rem", padding: "0.4rem", background: "#12151c", color: "var(--fa-texte)", border: `1px solid ${couleurRarete(p)}`, borderRadius: 8, cursor: "pointer" }}>
                  <div style={{ display: "flex", gap: "0.5rem", alignItems: "flex-start" }}>
                  <VignetteArme icone={p.icone} taille={44} reserverPlace db={db} itemHash={p.itemHash} />
                  <span style={{ minWidth: 0 }}>
                    <strong style={{ fontSize: "0.85rem", display: "block" }}>{p.nom ?? `Armure ${p.itemHash}`}</strong>
                    <span data-meta-armure="" style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem", fontSize: "0.75rem", color: "var(--fa-texte-2)" }}>
                      <IconeSlotArmure slot={p.slot as never} taille={16} />
                      <span>{LIBELLES_SLOT[p.slot]}</span>
                      {p.classeRequise && <><IconeClasse classe={p.classeRequise} taille={14} /><span>{CLASSES[p.classeRequise]}</span></>}
                    </span>
                    {ensembles.get(p) && <span data-ensemble="" style={{ display: "block", fontSize: "0.75rem", color: "#9a968a" }}>Ensemble « {ensembles.get(p)} »</span>}
                    <span data-lieu-texte="" style={{ display: "block", fontSize: "0.75rem", color: "#9a968a" }}>{LIEUX[p.origine ?? ""] ?? "Lieu inconnu"}{p.equipe ? " · équipée" : ""}</span>
                    {/* FR : ⚠️ AJOUT (27/10/2026) - les deux lignes de six statistiques sur la carte (celles de l'armure ; les statistiques SIMULÉES quand la carte porte une simulation), avec le ⇅ vert devant la statistique « + » de l'ajustement. */}
                     {db && <StatsArmure db={db} piece={p} stats={nbSim(p) > 0 && p.itemInstanceId ? statsSimulees(db, p, simulations.armures?.[p.itemInstanceId]).simulees : undefined} />}
                     {nbSim(p) > 0 && <span data-badge-simulation="" style={{ fontSize: "0.75rem", color: "#e8c547" }}>Simulation ({nbSim(p)} emplacement{nbSim(p) > 1 ? "s" : ""})</span>}
                  </span>
                  </div>
                  {/* FR : ⚠️ AJOUT (03/11/2026, mods-phase-2) puis ⚠️ DÉPLACÉ DANS LA CARTE (retour utilisateur du 03/11) - bouton « Appliquer en jeu » : UNIQUEMENT si la simulation diffère de l'état réel ; le clic ouvre l'écran de confirmation (rien n'est écrit avant), sans ouvrir la fenêtre Détails. / EN: "Apply in game" button INSIDE the card, only when the simulation differs from the real state. */}
                  <div onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()} style={{ display: "flex" }}>
                    <AppliquerEnJeu db={db} membership={membership} piece={p} compact onSucces={apresEcritureReussie} />
                  </div>
                </div>
              </li>
            ))}
          </ul>
          {resultats.length > affichees && <BoutonEquerre onClick={() => setAffichees((n) => n + TAILLE_PAGE)} style={{ marginTop: "0.6rem" }}>Afficher plus ({resultats.length - affichees} restantes)</BoutonEquerre>}
        </>
      )}
      </div>
      {/* FR : ⚠️ CHANGÉ (30/10/2026) - la fenêtre est maintenant LA FENÊTRE UNIQUE `FenetreDetailsPiece` (même contenu, mêmes emplacements que dans Build Analyzer). / EN: the single shared details window. */}
      {ouverte && (
        <FenetreDetailsPiece db={db} piece={ouverte} membership={membership} onAppliqueEnJeu={apresEcritureReussie} onFermer={() => setOuverte(null)} onLireLore={onLireLore} onRetour={cible && onRetour ? onRetour : undefined} libelleRetour={libelleRetour} onAjouterAuBuild={onAjouterAuBuild} dejaDansBuild={!!(ouverte.itemInstanceId && idsDansBuild?.has(ouverte.itemInstanceId))} />
      )}
    </div>
  );
}
