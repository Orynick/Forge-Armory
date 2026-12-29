// FR : ⚠️ AJOUT (29/10/2026, branche draft-mod-armures), OPTIMISEUR de statistiques d'armure, ÉCRAN B (maquette validée par l'utilisateur : « une solution à la fois », onglets) : l'utilisateur fixe ses OBJECTIFS (mode « Viser des valeurs ») ou ses MINIMUMS (mode « Atteindre des minimums »), le moteur cherche parmi ses armures chargées les meilleures combinaisons ; l'écran montre une solution à la fois (onglets), ses statistiques face aux objectifs/minimums, ses cinq pièces ; « Simuler cette solution » (mode valeurs seulement) l'écrit dans les simulations (le score et Mon Build la voient), « Ajouter ces pièces à Mon Build » les y pose. RIEN N'EST MODIFIÉ EN JEU.
// ⚠️ CHANGÉ (28/12/2026, ergonomie lot C2, C2-9b1) : mode « Viser des valeurs » de la page `optimiseur` (PageOptimiseur) : moteur fusionné `optimiser()`, réglages à la charte, exotique à QUATRE choix, « Énergie libre » RETIRÉE, « Enregistrer comme build simulé ».
// ⚠️ CHANGÉ (28/12/2026, ergonomie lot C2, C2-9b2) : le composant reçoit le `mode` des DEUX modes et reste monté quand on change de mode : en mode « minimums », cartes « minimum » avec pastilles de priorité (glisser-déposer natif + ← →), tableau « Les 5 pièces » avec « Masterwork supposé », pas de simulation ni de « à chasser », plan sans étapes « mod ». / EN: ⚠️ CHANGED - the component gets the `mode` of BOTH modes: "minimums" brings minimum cards with priority badges (native drag-and-drop + ← →), the "Les 5 pièces" table with "Masterwork supposé", no simulation/hunt, plan without "mod" steps.
import { useEffect, useMemo, useRef, useState } from "react";
import BoutonEquerre from "./charte/BoutonEquerre";   // ⚠️ AJOUT (16/12/2026, lot B, B11-forge) : boutons texte en BoutonEquerre (règle 2). / EN: text buttons as BoutonEquerre (rule 2).
import MenuChoix from "./charte/MenuChoix";   // ⚠️ AJOUT (28/12/2026, ergonomie lot C2, C2-9b1) : « Supposer masterwork » et « Un précis… » en menus à puces. / EN: masterwork and "A specific…" as chip menus.
import type { Database } from "sql.js";
import type { GearPiece, StatKey } from "../types/build";
import { LIBELLES_STAT, ORDRE_STATS } from "../data/libellesUI";
import { statPlusDePiece } from "../lib/forge/armure";
import { analyserStatsBase } from "../lib/forge/diagnosticStatsBase";
import { manqueDeLEquipement, DELAI_CALCUL_MS, type OptionPiece, type SolutionPieces } from "../lib/forge/optimiseurPieces";
import { optimiser, type ChoixExotique, type ModeOptimiseur, type ResultatFusionne, type SolutionFusionnee } from "../lib/forge/optimiseurFusionne";   // ⚠️ CHANGÉ (28/12/2026, C2-9b1) : `optimiserArmures` → `optimiser` (moteur fusionné). / EN: merged engine.
import { SLOTS_ARMURE, type Bloc } from "../lib/forge/optimiseur";
import { simulerSolution, annulerSolution, solutionSimulee, solutionAUneSimulation, lirePrefsOptimiseur, ecrirePrefsOptimiseur, type PrefsOptimiseur } from "../lib/forge/optimiseurSimulation";
import { listeAChasser } from "../lib/forge/optimiseurChasse";   // ⚠️ AJOUT (29/10/2026)
import { construirePlan, planEnTexte } from "../lib/forge/optimiseurPlan";   // ⚠️ AJOUT (29/10/2026) ; ⚠️ CHANGÉ (28/12/2026, C2-9b2) : accepte une pièce sans `option`. / EN: accepts a piece without `option`.
import { ajouterPriorite, deplacerPriorite, placerPriorite, prioritesPourMoteur, retirerPriorite } from "../lib/forge/prioritesOptimiseur";   // ⚠️ AJOUT (28/12/2026, C2-9b2) : pastilles de priorité (mode « minimums »). / EN: priority badges.
import { stockageNavigateur } from "../lib/forge/simulation";
import BoutonAction from "./BoutonAction";   // ⚠️ AJOUT (pack v19) : « Calculer les meilleures combinaisons » en bouton charte (`actions.calculer-combinaisons`)
import BadgeSimule from "./BadgeSimule";   // ⚠️ AJOUT (28/12/2026, C2-9b1) : badge « simulé » du bouton « Enregistrer comme build simulé ». / EN: simulated badge on the save button.
import { useSimulations, mettreAJourSimulations } from "../lib/forge/storeSimulations";
import type { ModeMasterwork } from "../data/buildOptimizer";   // ⚠️ AJOUT (28/12/2026, C2-9b1) : type de « Supposer masterwork ». / EN: masterwork mode type.

const COULEURS: Record<StatKey, string> = { sante: "#e08a6f", melee: "#e0b36f", grenade: "#8fc77a", super: "#b59be0", classe: "#6fb8e0", arme: "#e0d66f" };
const LIBELLE_SLOT: Record<string, string> = { casque: "Casque", gants: "Gants", torse: "Torse", jambes: "Jambes", marque: "Objet de classe" };
const LIBELLE_CLASSE: Record<string, string> = { titan: "Titan", chasseur: "Chasseur", arcaniste: "Arcaniste" };
// FR : ⚠️ AJOUT (28/12/2026, C2-9b1) - libellés de LIEU sous le nom de la pièce (spec §2.9 précisions du 28/12). / EN: location labels under the piece name.
const LIBELLE_LIEU: Record<string, string> = { coffre: "Coffre", titan: "Titan", chasseur: "Chasseur", arcaniste: "Arcaniste", courrier: "Courrier" };
const ECHELLE = 180;   // largeur de barre : 180 points = pleine largeur
const pct = (v: number) => Math.max(0, Math.min(100, (v / ECHELLE) * 100));
const signe = (n: number) => (n >= 0 ? `+${n}` : `−${Math.abs(n)}`);

const carte = { background: "#161922", border: "1px solid #3a3f4b", borderRadius: 12, padding: "1rem" } as const;

interface Props {
  db: Database | null;
  /** FR : toutes les armures chargées (personnages et Coffre). */
  pieces: readonly GearPiece[];
  /** FR : ⚠️ AJOUT (28/12/2026, ergonomie lot C2, C2-9b2) - le mode de la page ; défaut « valeurs » (les pages de test de l'écran valeurs restent valides). Le composant RESTE MONTÉ quand on change de mode. / EN: the page's mode; default "valeurs". */
  mode?: ModeOptimiseur;
  prismatiqueDuBuild?: boolean;
  /** FR : la classe du build (valeur de départ). */
  classeDuBuild?: string | null;
  /** FR : ⚠️ AJOUT (28/12/2026, C2-9b1) - itemInstanceId de l'armure exotique de Mon Build (ou null) : « Celle de Mon Build » (grisée sinon) et « exotique introuvable » du moteur. / EN: My Build's exotic armor piece id (or null). */
  exotiqueDuBuild: string | null;
  /** FR : pose une pièce dans Mon Build. Absent : le bouton « Ajouter à Mon Build » n'est pas proposé. */
  onAjouterAuBuild?: (piece: GearPiece) => void;
  /** FR : ⚠️ CHANGÉ (28/12/2026, C2-9b2) - « Enregistrer comme build simulé » : le flux est factorisé dans la page ; il reçoit le MODE (la phrase sur les mods n'est posée qu'en mode « valeurs »). / EN: the page's factorized save flow; it gets the MODE. */
  onEnregistrer?: (solution: SolutionFusionnee, masterwork: ModeMasterwork, mode: ModeOptimiseur) => void;
  /** FR : ⚠️ AJOUT (28/12/2026, C2-9b1) - champ « Nom du build simulé » piloté par la page (les messages d'erreur/succès sont partagés). / EN: save-name field owned by the page. */
  nomSaisie?: string;
  onChangerNom?: (nom: string) => void;
}

// FR : ⚠️ AJOUT (28/12/2026, C2-9b1) - conversion SolutionFusionnee → SolutionPieces, la forme attendue par `simulerSolution`/`annulerSolution`/`solutionSimulee`/`listeAChasser` (NON modifiés) : ne sert plus qu'au mode « valeurs » (⚠️ C2-9b2 : en mode « minimums », aucun de ces appels). / EN: conversion to the shape the untouched simulation/hunt modules expect; only used in "valeurs" mode now.
function versSolutionPieces(s: SolutionFusionnee, cibles: Partial<Record<StatKey, number>>): SolutionPieces {
  const manqueParStat: Partial<Bloc> = {};
  for (const k of ORDRE_STATS) if (cibles[k] !== undefined) manqueParStat[k] = Math.max(0, (cibles[k] as number) - s.totaux[k]);
  return {
    pieces: s.pieces.map(({ piece, option }) => ({ piece, option: option as OptionPiece })),
    totaux: { ...s.totaux },
    manque: s.manque,
    manquePondere: s.manque,
    manqueParStat,
    modifs: s.pieces.filter(({ option }) => !!option && (option.statistiqueChange || option.ajustementChange)).length,
    exotiques: s.pieces.filter(({ piece }) => piece.isExotic).length,
  };
}

export default function OptimiseurArmures({ db, pieces, mode = "valeurs", prismatiqueDuBuild = false, classeDuBuild = null, exotiqueDuBuild, onAjouterAuBuild, onEnregistrer, nomSaisie = "", onChangerNom }: Props) {
  const stockage = useMemo(() => stockageNavigateur(), []);
  const [prefs, setPrefs] = useState<PrefsOptimiseur>(() => lirePrefsOptimiseur(stockage));
  useEffect(() => { ecrirePrefsOptimiseur(stockage, prefs); }, [prefs, stockage]);
  const simulations = useSimulations();

  const classesPresentes = useMemo(() => (["titan", "chasseur", "arcaniste"] as const).filter((c) => pieces.some((p) => p.classeRequise === c)), [pieces]);
  const [classe, setClasse] = useState<string>(() => (classeDuBuild && classesPresentes.includes(classeDuBuild as never) ? classeDuBuild : (pieces.find((p) => p.equipe && p.classeRequise)?.classeRequise ?? classesPresentes[0] ?? "")));
  const prismatique = prefs.prismatique ?? prismatiqueDuBuild;
  // FR : ⚠️ AJOUT (28/12/2026, C2-9b1) - choix d'exotique à QUATRE valeurs, en mémoire seulement (au montage, depuis `prefs.exotique` qui ne prend que « choix »/« aucune »). / EN: four-way exotic choice, memory only.
  const [choixExotique, setChoixExotique] = useState<ChoixExotique>(() => (prefs.exotique === "aucune" ? { genre: "aucune" } : { genre: "outil" }));
  // FR : ⚠️ AJOUT (28/12/2026, C2-9b1) - « Supposer masterwork », en mémoire seulement, « Aucune » par défaut. / EN: "Assume masterwork", memory only.
  const [masterwork, setMasterwork] = useState<ModeMasterwork>("aucun");
  // FR : ⚠️ AJOUT (28/12/2026, C2-9b1) - les armures exotiques des pièces chargées pour la classe choisie (menu « Un précis… »). / EN: the loaded exotic armors of the chosen class.
  const exotiquesDeLaClasse = useMemo(() => pieces.filter((p) => p.isExotic === true && (SLOTS_ARMURE as readonly string[]).includes(p.slot) && p.classeRequise === classe && p.itemInstanceId), [pieces, classe]);
  // FR : ⚠️ AJOUT (28/12/2026, C2-9b2) - minimums du mode « Atteindre des minimums » et ordre des priorités : état du composant, AUCUN stockage. / EN: "minimums" mode minimums and priority order: component state, NO storage.
  const [minimums, setMinimums] = useState<Partial<Record<StatKey, number>>>({});
  const [ordre, setOrdre] = useState<StatKey[]>([]);
  const enCoursDrag = useRef<StatKey | null>(null);
  // FR : ⚠️ CORRIGÉ (28/12/2026, BUG-PASTILLES-GLISSER, C2-12) - carte visée pendant un glisser-déposer (contour cyan + `data-cible-depot`). / EN: card hovered during a drag-and-drop (cyan outline + `data-cible-depot`).
  const [cibleDepot, setCibleDepot] = useState<StatKey | null>(null);

  const [resultat, setResultat] = useState<ResultatFusionne | null>(null);
  const [calcule, setCalcule] = useState<{ cibles: Partial<Record<StatKey, number>>; classe: string; prismatique: boolean; exotique: ChoixExotique; mode: ModeOptimiseur } | null>(null);
  const [onglet, setOnglet] = useState(0);
  const [enCours, setEnCours] = useState(false);
  const [voirEcartees, setVoirEcartees] = useState(false);
  const [ajoutees, setAjoutees] = useState<number | null>(null);
  const [voirPlan, setVoirPlan] = useState(false);
  const [coches, setCoches] = useState<Record<string, boolean>>({});
  const [copie, setCopie] = useState<"ok" | "echec" | null>(null);

  // FR : ⚠️ AJOUT (28/12/2026, C2-9b2) - changer de mode efface le résultat affiché (mais garde réglages, objectifs et minimums) : le composant RESTE monté. / EN: switching modes clears the shown result (but keeps settings, targets and minimums): the component STAYS mounted.
  useEffect(() => { setResultat(null); setOnglet(0); }, [mode]);

  const equipees = useMemo(() => pieces.filter((p) => p.equipe && p.classeRequise === classe && (SLOTS_ARMURE as readonly string[]).includes(p.slot)), [pieces, classe]);
  const ciblesActuelles = mode === "valeurs" ? prefs.cibles : minimums;
  const actuel = useMemo(() => manqueDeLEquipement(equipees, { cibles: ciblesActuelles }), [equipees, ciblesActuelles]);
  const aDesCibles = Object.keys(ciblesActuelles).length > 0;
  const borneMax = mode === "valeurs" ? 400 : 200;   // ⚠️ AJOUT (28/12/2026, C2-9b2) : minimums bornés à 200 (précisions avant C2-9b2). / EN: minimums capped at 200.

  function regler(cle: StatKey, delta: number) {
    if (mode === "valeurs") {
      setPrefs((p) => {
        const courant = p.cibles[cle];
        const cibles = { ...p.cibles };
        if (courant === undefined) { if (delta < 0) return p; cibles[cle] = Math.max(5, Math.ceil((actuel.totaux[cle] ?? 0) / 5) * 5); }   // « − » sur « — » : rien ; « + » : part de l'actuel arrondi aux 5
        else if (courant + delta <= 0) delete cibles[cle];
        else cibles[cle] = Math.min(400, courant + delta);
        return { ...p, cibles };
      });
    } else {
      const courant = minimums[cle];
      let nextValeur: number | undefined;
      if (courant === undefined) { if (delta < 0) nextValeur = undefined; else nextValeur = Math.max(5, Math.ceil((actuel.totaux[cle] ?? 0) / 5) * 5); }
      else if (courant + delta <= 0) nextValeur = undefined;
      else nextValeur = Math.min(borneMax, courant + delta);
      setMinimums((m) => { const next = { ...m }; if (nextValeur === undefined) delete next[cle]; else next[cle] = nextValeur; return next; });
      // ⚠️ C2-9b2 : poser un minimum ajoute la stat à la fin des priorités, l'enlever la retire. / EN: setting a minimum appends the stat, removing it drops it.
      setOrdre((o) => (nextValeur === undefined ? retirerPriorite(o, cle) : ajouterPriorite(o, cle)));
    }
    setResultat(null);
  }
  // FR : saisie directe (objectif en valeurs, minimum en minimums) : vide ou 0 = non ciblée ; bornée (400 / 200). / EN: direct input (target in "valeurs", minimum in "minimums"): empty or 0 = untargeted; capped (400 / 200).
  function fixer(cle: StatKey, texte: string) {
    const n = Math.round(Number(texte));
    if (mode === "valeurs") {
      setPrefs((p) => { const cibles = { ...p.cibles }; if (texte.trim() === "" || !Number.isFinite(n) || n <= 0) delete cibles[cle]; else cibles[cle] = Math.min(400, n); return { ...p, cibles }; });
    } else {
      const mettre = texte.trim() !== "" && Number.isFinite(n) && n > 0 ? Math.min(borneMax, n) : undefined;
      setMinimums((m) => { const next = { ...m }; if (mettre === undefined) delete next[cle]; else next[cle] = mettre; return next; });
      setOrdre((o) => (mettre === undefined ? retirerPriorite(o, cle) : ajouterPriorite(o, cle)));
    }
    setResultat(null);
  }
  function calculer() {
    if (!db || !aDesCibles) return;
    setEnCours(true); setAjoutees(null); setVoirPlan(false); setCoches({}); setCopie(null);
    const cibles = { ...ciblesActuelles };
    window.setTimeout(() => {
      // FR : ⚠️ CHANGÉ (28/12/2026, C2-9b1 + C2-9b2) - calcul par le MOTEUR FUSIONNÉ `optimiser()` avec le mode de la page ; en mode « valeurs » : `delaiMs` transmis, jamais d'`energieLibre` ; en mode « minimums » : les minimums et `prioritesPourMoteur(ordre)`. / EN: merged engine with the page's mode; "valeurs": `delaiMs` sent, never `energieLibre`; "minimums": minimums + `prioritesPourMoteur(ordre)`.
      const r = optimiser(db, pieces, {
        mode,
        classe: classe as "titan" | "chasseur" | "arcaniste",
        prismatique,
        masterwork,
        exotique: choixExotique,
        objectifs: cibles,
        priorites: mode === "valeurs" ? [...ORDRE_STATS] : prioritesPourMoteur(ordre),
        ...(mode === "valeurs" ? { delaiMs: DELAI_CALCUL_MS } : {}),
      }, exotiqueDuBuild);
      setResultat(r); setCalcule({ cibles, classe, prismatique, exotique: choixExotique, mode }); setOnglet(0); setEnCours(false);
    }, 30);
  }

  // FR : ⚠️ AJOUT (28/12/2026, C2-9b1) - « {n} pièces étudiées » et « emplacements manquants » recalculés À L'ÉCRAN (même calcul dans les deux modes). / EN: candidate count and missing slots recomputed ON SCREEN (same in both modes).
  const bilanPieces = useMemo(() => {
    if (!resultat || !calcule) return { nbCandidats: 0, slotsManquants: [] as string[] };
    const idsEcartees = new Set(resultat.ecartees.map((e) => e.piece.itemInstanceId));
    const verrouId = calcule.exotique.genre === "monBuild" ? exotiqueDuBuild : calcule.exotique.genre === "precis" ? calcule.exotique.itemInstanceId : null;
    const verrouPiece = verrouId ? pieces.find((p) => p.itemInstanceId === verrouId) ?? null : null;
    const utilisable = (p: GearPiece) => (SLOTS_ARMURE as readonly string[]).includes(p.slot) && p.classeRequise === calcule.classe && !!p.itemInstanceId
      && !idsEcartees.has(p.itemInstanceId as string)
      && !(calcule.exotique.genre === "aucune" && p.isExotic)
      && !(verrouPiece && p.slot === verrouPiece.slot && p.itemInstanceId !== verrouPiece.itemInstanceId);
    const dispos = pieces.filter(utilisable);
    return { nbCandidats: dispos.length, slotsManquants: (SLOTS_ARMURE as readonly string[]).filter((s) => !dispos.some((p) => p.slot === s)) };
  }, [resultat, calcule, pieces, exotiqueDuBuild]);

  // FR : ⚠️ CHANGÉ (28/12/2026, ergonomie lot C2, C2-12) - mode « minimums » : les onglets affichent une COPIE TRIÉE de `resultat.solutions` (d'abord `manque === 0`, puis `manque` croissant, tri stable sur l'index d'origine) ; tout ce qui lit la solution affichée lit cette liste (solution, tableau, « Ajouter à Mon Build », enregistrement, plan). En mode « valeurs », AUCUN changement : l'ordre du moteur est gardé. / EN: ⚠️ CHANGED - "minimums" mode: tabs show a SORTED COPY of `resultat.solutions`; "valeurs" mode: engine order kept.
  const solutionsAffichees = useMemo(() => {
    if (!resultat) return [];
    if (mode !== "minimums") return resultat.solutions;
    return resultat.solutions
      .map((s, i) => [s, i] as [SolutionFusionnee, number])
      .sort((a, b) => ((a[0].manque === 0 ? 0 : 1) - (b[0].manque === 0 ? 0 : 1)) || (a[0].manque - b[0].manque) || (a[1] - b[1]))
      .map(([s]) => s);
  }, [resultat, mode]);
  const solutionFusionnee: SolutionFusionnee | undefined = solutionsAffichees[onglet];
  const cibleCalc = calcule?.cibles ?? {};
  // FR : ⚠️ CHANGÉ (28/12/2026, C2-9b2) - la conversion ne sert qu'en mode « valeurs » (simulation, « à chasser »). / EN: conversion only in "valeurs" mode (simulation, hunt).
  const solution: SolutionPieces | undefined = mode === "valeurs" && solutionFusionnee ? versSolutionPieces(solutionFusionnee, cibleCalc) : undefined;
  const solutionPieces = solution ? solution.pieces : (solutionFusionnee?.pieces ?? []);
  const details = useMemo(() => solutionPieces.map(({ piece }) => (db ? { analyse: analyserStatsBase(db, piece), plus: statPlusDePiece(db, piece) } : null)), [solutionPieces, db]);
  const meilleure = mode === "valeurs" && resultat?.solutions[0] ? versSolutionPieces(resultat.solutions[0], cibleCalc) : undefined;
  const aChasser = useMemo(() => (mode === "valeurs" && meilleure && meilleure.manque > 0 ? listeAChasser(meilleure, { cibles: cibleCalc }) : []), [mode, meilleure, cibleCalc]);
  // FR : ⚠️ CHANGÉ (28/12/2026, C2-9b2) - le plan est construit sur la solution TELLE QUELLE (pièce sans `option` acceptée en mode « minimums ») : identique au bit près en mode « valeurs ». / EN: the plan is built on the solution AS-IS (piece without `option` accepted in "minimums"): bit-identical in "valeurs".
  const plan = useMemo(() => (solutionFusionnee && calcule ? construirePlan(solutionFusionnee, calcule.classe) : []), [solutionFusionnee, calcule]);
  const simulee = mode === "valeurs" && !!solution && solutionSimulee(simulations, solution);
  const aSimulation = mode === "valeurs" && !!solution && solutionAUneSimulation(simulations, solution);

  const classeCarte = (actif: boolean) => `fa-encart fa-carte fa-carte--compacte${actif ? " selectionnee" : ""}`;

  return (
    <div data-optimiseur="" style={{ display: "flex", flexDirection: "column", gap: "0.9rem" }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
        {/* FR : ⚠️ CHANGÉ (28/12/2026, C2-9b2) - texte d'introduction selon le mode. / EN: intro text per mode. */}
        {mode === "valeurs" ? (
          <span style={{ fontSize: "0.8rem", color: "#9a968a" }}>Cherche, parmi vos armures chargées, les pièces et les réglages de mods qui s'approchent le plus de vos objectifs. <strong>Rien n'est modifié en jeu.</strong></span>
        ) : (
          <span style={{ fontSize: "0.8rem", color: "#9a968a" }}>Cherche, parmi vos armures chargées, les pièces qui atteignent vos minimums, puis les meilleures selon votre ordre de priorité. <strong>Rien n'est modifié en jeu.</strong></span>
        )}
      </div>

      {/* réglages (communs aux deux modes) */}
      <div data-reglages="" style={{ ...carte, padding: "0.7rem 1rem", display: "flex", flexWrap: "wrap", gap: "0.8rem 1.4rem", alignItems: "center", fontSize: "0.8rem" }}>
        <div role="group" aria-label="Classe" style={{ display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center" }}>
          <span style={{ color: "#9a968a" }}>Classe</span>
          {classesPresentes.length === 0 && <span style={{ color: "#e0c080" }}>aucune armure chargée</span>}
          {classesPresentes.map((c) => (
            <button key={c} type="button" data-classe={c} aria-pressed={classe === c} onClick={() => { setClasse(c); if (choixExotique.genre === "precis") { const p = pieces.find((x) => x.itemInstanceId === choixExotique.itemInstanceId); if (!p || p.classeRequise !== c) setChoixExotique({ genre: "outil" }); } setResultat(null); }} className={classeCarte(classe === c)}>{LIBELLE_CLASSE[c]}</button>
          ))}
        </div>
        <label style={{ display: "flex", gap: 6, alignItems: "center" , minHeight: "1.5rem"}} title="Les objets de classe exotiques ne sont permis qu'avec une doctrine prismatique équipée.">
          <input style={{ }} type="checkbox" data-prismatique="" checked={prismatique} onChange={(e) => { setPrefs((p) => ({ ...p, prismatique: e.target.checked })); setResultat(null); }} /> Doctrine prismatique
        </label>
        <MenuChoix id="masterwork-optimiseur" libelle="Supposer masterwork" taille="compacte"
          options={[{ valeur: "aucun", libelle: "Aucune" }, { valeur: "legendaire", libelle: "Légendaires uniquement" }, { valeur: "tout", libelle: "Tout" }]}
          valeurs={[masterwork]}
          onChanger={(vs) => { setMasterwork((vs[0] ?? "aucun") as ModeMasterwork); setResultat(null); }}
        />
        <div role="group" aria-label="Armure exotique" style={{ display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center" }}>
          <span style={{ color: "#9a968a" }}>Exotique</span>
          {/* ⚠️ CORRIGÉ (28/12/2026, relecture PR #160) : « Au choix de l'outil » persiste aussi `prefs.exotique = "choix"`. / EN: also persists prefs. */}
          <button type="button" data-exotique="choix" aria-pressed={choixExotique.genre === "outil"} onClick={() => { setChoixExotique({ genre: "outil" }); setPrefs((p) => ({ ...p, exotique: "choix" })); setResultat(null); }} className={classeCarte(choixExotique.genre === "outil")}>Au choix de l'outil</button>
          <button type="button" data-exotique="monBuild" aria-pressed={choixExotique.genre === "monBuild"} aria-disabled={!exotiqueDuBuild || undefined} title={exotiqueDuBuild ? undefined : "Mon Build ne porte pas d'armure exotique."} onClick={() => { if (!exotiqueDuBuild) return; setChoixExotique({ genre: "monBuild" }); setResultat(null); }} className={classeCarte(choixExotique.genre === "monBuild")} style={!exotiqueDuBuild ? { opacity: 0.45, cursor: "default" } : undefined}>Celle de Mon Build</button>
          <span data-exotique="precis" aria-pressed={choixExotique.genre === "precis"} aria-disabled={exotiquesDeLaClasse.length === 0 || undefined} title={exotiquesDeLaClasse.length === 0 ? "Aucune armure exotique chargée pour cette classe." : undefined} style={{ display: "inline-flex", alignItems: "center", ...(exotiquesDeLaClasse.length === 0 ? { opacity: 0.45, cursor: "default", pointerEvents: "none" } : {}) }}>
            <MenuChoix id="exotique-precis" libelle="Un précis…" taille="compacte"
              options={exotiquesDeLaClasse.map((p) => ({ valeur: p.itemInstanceId as string, libelle: `${p.nom ?? "Exotique"} · ${LIBELLE_SLOT[p.slot] ?? p.slot}` }))}
              valeurs={choixExotique.genre === "precis" ? [choixExotique.itemInstanceId] : []}
              onChanger={(vs) => { if (vs[0]) { setChoixExotique({ genre: "precis", itemInstanceId: vs[0] }); setResultat(null); } }}
            />
          </span>
          <button type="button" data-exotique="aucune" aria-pressed={choixExotique.genre === "aucune"} onClick={() => { setChoixExotique({ genre: "aucune" }); setPrefs((p) => ({ ...p, exotique: "aucune" })); setResultat(null); }} className={classeCarte(choixExotique.genre === "aucune")}>Aucune</button>
        </div>
        <span style={{ flexBasis: "100%", fontSize: "0.75rem", color: "#9a968a" }}>« Au choix de l'outil » essaie tous les exotiques du personnage</span>
      </div>
      {masterwork !== "aucun" && (
        <p data-rappel-masterwork="" style={{ fontSize: "0.75rem", color: "#e0c080", margin: "-0.4rem 0 0" }}>
          ⚠️ Hypothèse « masterwork {masterwork === "tout" ? "tout" : "légendaires"} » : +5 sur les trois stats intrinsèques les plus basses, +2 ailleurs (Armor 3.0). Les items proposés devront RÉELLEMENT être masterworked en jeu pour que ces stats soient atteintes.
        </p>
      )}

      {/* cartes de stats : « objectif » en mode valeurs, « minimum » (+ pastille de priorité) en mode minimums */}
      <div data-objectifs="" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 10 }}>
        {ORDRE_STATS.map((k) => {
          const c = ciblesActuelles[k];
          const rang = mode === "minimums" ? ordre.indexOf(k) + 1 : 0;
          return (
            // FR : ⚠️ CORRIGÉ (28/12/2026, BUG-PASTILLES-GLISSER, C2-12) - en mode « minimums », TOUTE la carte d'une stat qui a un minimum reçoit le dépôt (la pastille ronde de 22 px seule était une zone trop petite) : `onDragOver`/`onDrop` sur la carte, contour cyan `#8ff3ff` + `data-cible-depot` pendant le survol. Une carte SANS minimum n'a aucun gestionnaire : le navigateur montre « interdit » et l'ordre ne change pas. / EN: ⚠️ FIXED - in "minimums" mode, the WHOLE card of a stat with a minimum is the drop zone; hover shows a cyan outline + `data-cible-depot`. A card without a minimum has no handler.
            <div key={k} data-objectif={k} data-carte-minimum={mode === "minimums" ? "" : undefined}
              {...(mode === "minimums" && c !== undefined ? {
                "data-cible-depot": cibleDepot === k ? "" : undefined,
                // ⚠️ C2-12 : `onDragEnter` aussi (Chromium ne tire `dragover` qu'à intervalles ; sans `dragenter`, le survol restait sans retour visuel) ; la carte source du glisser n'est pas mise en évidence. / EN: onDragEnter too (Chromium fires dragover only at intervals); the dragged card itself is not highlighted.
                onDragEnter: (e: React.DragEvent) => { e.preventDefault(); if (enCoursDrag.current !== k) setCibleDepot(k); },
                onDragOver: (e: React.DragEvent) => { e.preventDefault(); e.dataTransfer.dropEffect = "move"; if (enCoursDrag.current !== k) setCibleDepot(k); },
                onDragLeave: (e: React.DragEvent) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setCibleDepot(null); },
                onDrop: (e: React.DragEvent) => {
                  e.preventDefault(); e.stopPropagation();
                  const source = enCoursDrag.current ?? e.dataTransfer.getData("text/plain");
                  if (source && source !== k) { setOrdre((o) => placerPriorite(o, source as StatKey, k)); setResultat(null); }
                  enCoursDrag.current = null; setCibleDepot(null);
                },
              } : {})}
              style={{ ...carte, padding: "0.6rem 0.75rem", display: "flex", flexDirection: "column", gap: 6, ...(cibleDepot === k ? { border: "1px solid #8ff3ff" } : {}) }}>
              {/* FR : ⚠️ CHANGÉ (29/12/2026, ergonomie lot C2, C2-14) - l'en-tête de la carte (nom + « actuel N ») tient sur UNE ligne : flex-wrap: nowrap, gap réductible 0.25rem, min-width: 0 sur le nom ; « actuel N » en nowrap. Rien n'est coupé ni ne déborde. / EN: ⚠️ CHANGED - the card header (name + "current N") fits on ONE line: nowrap, 0.25rem gap, min-width: 0 on the name; "current N" nowrap. Nothing cut or overflowing. */}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", flexWrap: "nowrap", gap: "0.25rem" }}>
                <span style={{ color: COULEURS[k], fontSize: "0.82rem", display: "inline-flex", gap: 6, alignItems: "center", minWidth: 0 }}>
                  {LIBELLES_STAT[k]}
                  {/* FR : ⚠️ AJOUT (28/12/2026, C2-9b2) - pastille de priorité (mode « minimums », stat qui a un minimum) : bouton draggable, ← → au clavier, glisser-déposer natif (aucune bibliothèque). / EN: priority badge ("minimums" mode, stat with a minimum): draggable button, ← → keys, native drag-and-drop (no library). */}
                  {mode === "minimums" && c !== undefined && rang > 0 && (
                    <button
                      type="button"
                      data-pastille-priorite={k}
                      draggable
                      aria-label={`Priorité ${rang} : ${LIBELLES_STAT[k]}. Utilisez ← et → pour changer l'ordre.`}
                      title={`Priorité ${rang} : ${LIBELLES_STAT[k]}. Glissez une pastille, ou ← → au clavier.`}
                      onKeyDown={(e) => {
                        if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
                        e.preventDefault();
                        setOrdre((o) => deplacerPriorite(o, k, e.key === "ArrowLeft" ? -1 : 1));
                        setResultat(null);
                      }}
                      onDragStart={(e) => { enCoursDrag.current = k; e.dataTransfer.setData("text/plain", k); e.dataTransfer.effectAllowed = "move"; }}
                      onDragEnd={() => { enCoursDrag.current = null; setCibleDepot(null); }}
                      // ⚠️ C2-12 : stopPropagation pour que le dépôt sur la pastille ne soit pas traité DEUX fois (pastille + carte) ; le dépôt sur la pastille continue de marcher. / EN: stopPropagation so a drop on the badge is not handled twice (badge + card); dropping on the badge still works.
                      onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); e.dataTransfer.dropEffect = "move"; }}
                      onDrop={(e) => { e.preventDefault(); e.stopPropagation(); const source = enCoursDrag.current ?? e.dataTransfer.getData("text/plain"); if (source && source !== k) { setOrdre((o) => placerPriorite(o, source as StatKey, k)); setResultat(null); } enCoursDrag.current = null; setCibleDepot(null); }}
                      // ⚠️ CHANGÉ (28/12/2026, relecture PR #161, C2-9b2) : cyan de la sélection #8ff3ff (comme .fa-eq[aria-pressed="true"]) — JAMAIS le doré #e8c547, réservé au « simulé » (charte). Focus clavier : voir la règle [data-pastille-priorite]:focus-visible dans charte.css. / EN: selection cyan, never the gold reserved for "simulated"; keyboard focus via the charte.css rule.
                      style={{ width: 22, height: 22, borderRadius: "50%", border: "1px solid #8ff3ff", background: "#232733", color: "#8ff3ff", fontSize: "0.72rem", fontWeight: 700, cursor: "grab", display: "inline-flex", alignItems: "center", justifyContent: "center", padding: 0 }}
                    >{rang}</button>
                  )}
                </span>
                <span data-actuel={k} style={{ fontSize: "0.75rem", color: "#9a968a", whiteSpace: "nowrap" }}>actuel {equipees.length > 0 ? actuel.totaux[k] : "—"}</span>
              </div>
              {/* ⚠️ CHANGÉ (28/12/2026, C2-12) : au moins 6 px entre le mot et le cadre (gap 8 + retour à la ligne possible). / EN: at least 6 px between the label and the buttons frame. */}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                {/* FR : ⚠️ CHANGÉ (28/12/2026, C2-9b2) - « minimum » en mode minimums (data-minimum), « objectif » en valeurs (data-cible). / EN: "minimum" in "minimums" mode (data-minimum), "objectif" in "valeurs" (data-cible). */}
                <span data-mot-carte={k} style={{ fontSize: "0.75rem", color: "#9a968a" }}>{mode === "valeurs" ? "objectif" : "minimum"}</span>
                <span data-cadre-boutons={k} style={{ display: "inline-flex", alignItems: "center", border: "1px solid #3a3f4b", borderRadius: 6, overflow: "hidden", background: "#12151c" }}>
                  {/* ⚠️ CHANGÉ (28/12/2026, ergonomie lot C2, C2-12) : boutons − / + de 28 × 28 px, fond #232733, signe #e8ebef 1 rem gras, filet 1 px #3a3f4b entre bouton et champ ; au survol/focus clavier le signe passe en cyan #8ff3ff (règle charte.css sur [data-moins]/[data-plus]). / EN: 28×28 px buttons, #232733 background, #e8ebef 1rem bold sign, 1px #3a3f4b separators; cyan on hover/keyboard focus (charte.css rule). */}
                  <button type="button" aria-label={mode === "valeurs" ? `Diminuer l'objectif ${LIBELLES_STAT[k]}` : `Diminuer le minimum ${LIBELLES_STAT[k]}`} data-moins={k} onClick={() => regler(k, -5)} style={{ width: 28, height: 28, border: 0, borderRight: "1px solid #3a3f4b", background: "#232733", fontSize: "1rem", fontWeight: 700, cursor: "pointer" }}>−</button>
                  <input type="number" inputMode="numeric" min={0} max={borneMax} step={5} aria-label={mode === "valeurs" ? `Objectif ${LIBELLES_STAT[k]}` : `Minimum ${LIBELLES_STAT[k]}`} {...(mode === "valeurs" ? { "data-cible": k } : { "data-minimum": k })} placeholder="—" value={c === undefined ? "" : c} onChange={(e) => fixer(k, e.target.value)} style={{ width: 46, textAlign: "center", fontSize: "0.8rem", border: 0, background: "transparent", color: c === undefined ? "#9a968a" : "var(--fa-texte)", MozAppearance: "textfield" }} />
                  <button type="button" aria-label={mode === "valeurs" ? `Augmenter l'objectif ${LIBELLES_STAT[k]}` : `Augmenter le minimum ${LIBELLES_STAT[k]}`} data-plus={k} onClick={() => regler(k, 5)} style={{ width: 28, height: 28, border: 0, borderLeft: "1px solid #3a3f4b", background: "#232733", fontSize: "1rem", fontWeight: 700, cursor: "pointer" }}>+</button>
                </span>
              </div>
            </div>
          );
        })}
      </div>
      {/* FR : ⚠️ AJOUT (28/12/2026, C2-9b2) - ligne « Ordre de priorité » (mode minimums, au moins un minimum). / EN: "Priority order" line ("minimums" mode, at least one minimum). */}
      {mode === "minimums" && ordre.length > 0 && (
        <span data-ordre-priorite="" style={{ fontSize: "0.78rem", color: "#9a968a" }}>Ordre de priorité : {ordre.map((k, i) => `${i + 1} ${LIBELLES_STAT[k]}`).join(" · ")} — glissez une pastille ou utilisez ← → pour le changer.</span>
      )}
      <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
        <BoutonAction
          id="actions.calculer-combinaisons"
          libelle={enCours ? "Calcul en cours…" : "Calculer les meilleures combinaisons"}
          hauteur="2.5rem"
          onClick={calculer}
          disabled={!db || !aDesCibles || enCours || classesPresentes.length === 0}
          donnees={{ "calculer": true }}
        />
        {/* ⚠️ CHANGÉ (28/12/2026, C2-9b2) : en mode minimums, l'aide dit « Fixez au moins un minimum… ». / EN: in "minimums" mode, the help says "Set at least one minimum…". */}
        {!aDesCibles && <span data-aide-cibles="" style={{ fontSize: "0.78rem", color: "#e0c080" }}>{mode === "valeurs" ? "Fixez au moins un objectif (bouton « + » d'une statistique)." : "Fixez au moins un minimum (bouton « + » d'une statistique)."}</span>}
        {/* FR : ⚠️ CHANGÉ (29/12/2026, ergonomie lot C2, C2-14) - « Équipement actuel : manque N points » sur UNE ligne (white-space: nowrap) ; le parent garde flex-wrap: wrap, donc si la place manque la phrase ENTIÈRE passe sous le bouton. / EN: ⚠️ CHANGED - the "current equipment: missing N points" line on ONE line (nowrap); the parent keeps flex-wrap: wrap, so the whole phrase wraps below the button if needed. */}
        {aDesCibles && equipees.length > 0 && <span data-manque-actuel={actuel.manque} style={{ fontSize: "0.78rem", color: "var(--fa-texte-2)", whiteSpace: "nowrap" }}>Équipement actuel : <strong style={{ color: actuel.manque === 0 ? "#7fd88f" : "#e0a080" }}>manque {actuel.manque} point{actuel.manque > 1 ? "s" : ""}</strong></span>}
      </div>

      {/* résultat */}
      {resultat && (
        <div data-resultat="" style={{ display: "flex", flexDirection: "column", gap: "0.8rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap", fontSize: "0.78rem", color: "#9a968a" }}>
            <span data-bilan="">{LIBELLE_CLASSE[calcule?.classe ?? classe] ?? classe} · doctrine prismatique {calcule?.prismatique ? "équipée" : "non équipée"} · {bilanPieces.nbCandidats} pièce{bilanPieces.nbCandidats > 1 ? "s" : ""} étudiée{bilanPieces.nbCandidats > 1 ? "s" : ""}{resultat.ecartees.length > 0 ? `, ${resultat.ecartees.length} écartée${resultat.ecartees.length > 1 ? "s" : ""}` : ""}{!resultat.exact && (solutionsAffichees[0]?.manque ?? 0) > 0 ? " · résultat approché (calcul limité dans le temps)" : ""}</span>
            {resultat.ecartees.length > 0 && <BoutonEquerre taille="compacte" type="button" data-voir-ecartees="" onClick={() => setVoirEcartees((v) => !v)}>{voirEcartees ? "Masquer" : "Voir pourquoi"}</BoutonEquerre>}
          </div>
          {voirEcartees && (
            <ul data-ecartees="" style={{ ...carte, margin: 0, listStyle: "none", fontSize: "0.76rem", color: "var(--fa-texte-2)", display: "flex", flexDirection: "column", gap: 3, maxHeight: 220, overflow: "auto" }}>
              {resultat.ecartees.map((e, i) => <li key={`${e.piece.itemInstanceId ?? i}`}><strong>{e.piece.nom}</strong> ({LIBELLE_SLOT[e.piece.slot] ?? e.piece.slot}) : {e.raison}</li>)}
            </ul>
          )}
          {resultat.exotiqueIntrouvable && <p data-exotique-introuvable="" style={{ margin: 0, fontSize: "0.85rem", color: "#e0c080" }}>Cette armure exotique n'est pas utilisable pour cette classe et cette doctrine.</p>}
          {bilanPieces.slotsManquants.length > 0 && <p data-slots-manquants="" style={{ margin: 0, fontSize: "0.8rem", color: "#e0c080" }}>⚠️ Aucune armure disponible pour : {bilanPieces.slotsManquants.map((s) => LIBELLE_SLOT[s] ?? s).join(", ")}. Les solutions ne couvrent pas {bilanPieces.slotsManquants.length > 1 ? "ces emplacements" : "cet emplacement"}.</p>}

          {solutionsAffichees.length === 0 && !resultat.exotiqueIntrouvable && <p data-aucune-solution="" style={{ ...carte, margin: 0, fontSize: "0.85rem", color: "#e0c080" }}>Aucune combinaison possible avec ces réglages (essayez d'autoriser une armure exotique ou de vérifier la doctrine prismatique).</p>}

          {solutionFusionnee && (
            <>
              {solutionFusionnee.manque > 0 && <p data-objectifs-non-atteints="" style={{ margin: 0, background: "#2a1f16", border: "1px solid #8f6a4f", borderRadius: 12, padding: "0.7rem 1rem", fontSize: "0.82rem", color: "#e8c9ac" }}><strong>Aucune combinaison de vos armures n'atteint tous vos objectifs.</strong> La plus proche manque {solutionsAffichees[0]?.manque ?? 0} point{(solutionsAffichees[0]?.manque ?? 0) > 1 ? "s" : ""}.</p>}
              <div role="tablist" aria-label="Solutions" style={{ display: "flex", gap: 8, borderBottom: "1px solid #2a2e38", flexWrap: "wrap" }}>
                {solutionsAffichees.map((s, i) => {
                  const solP = mode === "valeurs" ? versSolutionPieces(s, cibleCalc) : undefined;
                  return (
                  <button key={i} type="button" role="tab" data-onglet={i} aria-selected={onglet === i} onClick={() => setOnglet(i)} style={{ padding: "0.55rem 0.9rem", border: `1px solid ${onglet === i ? "#3a3f4b" : "transparent"}`, borderBottom: 0, borderRadius: "10px 10px 0 0", background: onglet === i ? "#161922" : "#0d0f14", color: "var(--fa-texte)", fontSize: "0.82rem", display: "flex", gap: 8, alignItems: "center", marginBottom: -1, cursor: "pointer" , minHeight: "1.5rem"}}>
                    {/* FR : ⚠️ CHANGÉ (28/12/2026, C2-9b2) - mode « minimums » : « Solution {i} · {exotique} » (ou « Solution {i} ») ; pas de compte de modifications ni de marque « simulée » (mode valeurs seulement). / EN: "minimums" mode: "Solution {i} · {exotic}" (or "Solution {i}"); no mod count, no "simulée" badge ("valeurs" only). */}
                    <strong style={{ fontWeight: 600 }}>Solution {i + 1}{mode === "minimums" && s.libelleExotique ? ` · ${s.libelleExotique}` : ""}</strong>
                    <span style={{ fontSize: "0.75rem", padding: "1px 8px", borderRadius: 999, border: `1px solid ${s.manque === 0 ? "#4f8f5f" : "#8f6a4f"}`, background: s.manque === 0 ? "#14251a" : "#2a1f16", color: s.manque === 0 ? "#9fe0ae" : "#e8b894" }}>{s.manque === 0 ? (mode === "valeurs" ? "Objectifs atteints" : "objectifs atteints") : (mode === "valeurs" ? `Manque ${s.manque}` : `il manque ${s.manque}`)}</span>
                    {mode === "valeurs" && solP && <span style={{ fontSize: "0.75rem", color: "#9a968a" }}>{solP.modifs} modification{solP.modifs > 1 ? "s" : ""}</span>}
                    {mode === "valeurs" && solP && solutionSimulee(simulations, solP) && <span data-onglet-simulee={i} style={{ fontSize: "0.75rem", color: "#e8c547", border: "1px solid #e8c547", borderRadius: 999, padding: "0 0.4rem" }}>simulée</span>}
                  </button>
                  );
                })}
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 16, alignItems: "start" }}>
                {/* statistiques */}
                <div data-stats-solution="" style={{ ...carte, display: "flex", flexDirection: "column", gap: 10 }}>
                  <strong style={{ fontSize: "0.9rem" }}>Statistiques de l'ensemble</strong>
                  {ORDRE_STATS.map((k) => {
                    const c = cibleCalc[k]; const v = solutionFusionnee.totaux[k]; const atteinte = c !== undefined && v >= c; const d = v - (actuel.totaux[k] ?? 0);
                    return (
                      <div key={k} data-stat-solution={k} style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8, fontSize: "0.8rem" }}>
                          <span style={{ color: COULEURS[k], minWidth: 58 }}>{LIBELLES_STAT[k]}</span>
                          {equipees.length > 0 && <span style={{ color: "#9a968a", fontSize: "0.75rem" }}>{actuel.totaux[k]} → {v} ({signe(d)})</span>}
                          <span data-etat={k} style={{ color: c === undefined ? "#9a968a" : atteinte ? "#7fd88f" : "#e0a080", minWidth: 86, textAlign: "right" }}><strong style={{ fontWeight: 600 }}>{v}</strong> {c === undefined ? "non ciblée" : atteinte ? "atteinte" : `manque ${c - v}`}</span>
                        </div>
                        <div aria-hidden="true" style={{ position: "relative", height: 7, borderRadius: 4, background: "#232733" }}>
                          <span style={{ position: "absolute", left: 0, top: 0, height: 7, borderRadius: 4, width: `${pct(v)}%`, background: COULEURS[k], opacity: c === undefined ? 0.35 : 0.9 }} />
                          {c !== undefined && <span style={{ position: "absolute", top: -3, width: 2, height: 13, background: "#e8e6df", left: `${pct(c)}%` }} />}
                        </div>
                      </div>
                    );
                  })}
                  <span style={{ fontSize: "0.75rem", color: "#9a968a", borderTop: "1px solid #2a2e38", paddingTop: 8 }}>Trait blanc : {mode === "valeurs" ? "l'objectif" : "le minimum"}. Paliers du jeu : {ORDRE_STATS.filter((k) => cibleCalc[k] !== undefined).map((k) => `${LIBELLES_STAT[k]} T${Math.min(10, Math.floor(Math.max(0, solutionFusionnee.totaux[k]) / 10))}`).join(", ") || "—"}.</span>
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    {/* FR : ⚠️ RETIRÉ en mode « minimums » (28/12/2026, C2-9b2) : « Simuler cette solution » / « Annuler la simulation » — rien à simuler (aucun réglage de mods). / EN: REMOVED in "minimums" mode: nothing to simulate. */}
                    {mode === "valeurs" && solution && <BoutonEquerre type="button" data-simuler="" onClick={() => db && mettreAJourSimulations((s) => simulerSolution(s, db, solution))} disabled={!db || simulee}>{simulee ? "Solution simulée" : "Simuler cette solution"}</BoutonEquerre>}
                    {mode === "valeurs" && solution?.modifs === 0 && <span data-aucune-modification="" style={{ fontSize: "0.75rem", color: "#9fe0ae" }}>Cette solution ne demande aucun changement de mod : seules les pièces changent.</span>}
                    {mode === "valeurs" && aSimulation && <BoutonEquerre type="button" data-annuler="" onClick={() => mettreAJourSimulations((s) => annulerSolution(s, solution as SolutionPieces))}>Annuler la simulation de ces pièces</BoutonEquerre>}
                    {onAjouterAuBuild && <BoutonEquerre type="button" data-ajouter-build="" onClick={() => { solutionFusionnee.pieces.forEach(({ piece }) => onAjouterAuBuild(piece)); setAjoutees(solutionFusionnee.pieces.length); }}>Ajouter ces pièces à Mon Build</BoutonEquerre>}
                    {ajoutees !== null && <span data-ajoutees={ajoutees} style={{ fontSize: "0.75rem", color: "#9fe0ae" }}>{ajoutees} pièce{ajoutees > 1 ? "s" : ""} ajoutée{ajoutees > 1 ? "s" : ""} à Mon Build : le score en tient compte{simulee ? " (avec les mods simulés)" : ""}.</span>}
                    {onEnregistrer && (
                      <div style={{ display: "flex", gap: "0.4rem", alignItems: "center", flexWrap: "wrap", borderTop: "1px solid #2a2e38", paddingTop: 8 }}>
                        <input
                          type="text"
                          placeholder="Nom du build simulé"
                          value={nomSaisie}
                          data-nom-build-simule=""
                          onChange={(e) => onChangerNom?.(e.target.value)}
                          style={{ flex: 1, minWidth: "10rem", fontSize: "0.75rem", background: "#0d0f14", color: "var(--fa-texte)", border: "1px solid #3a3f4b", borderRadius: 4, padding: "0.2rem 0.4rem" }}
                        />
                        <BoutonEquerre taille="compacte"
                          type="button"
                          data-enregistrer-simule=""
                          disabled={nomSaisie.trim() === ""}
                          onClick={() => onEnregistrer(solutionFusionnee, masterwork, mode)}
                          title="Enregistrez ce set comme load-out marqué « simulé » (badge 🔨). Le build courant n'est pas modifié."
                        >
                          💾 Enregistrer comme build simulé <BadgeSimule title="Ce load-out sera marqué « simulé » : fruit de l'optimiseur, les armures proposées doivent être réellement possédées et portées." />
                        </BoutonEquerre>
                      </div>
                    )}
                  </div>
                </div>

                {/* tableau des pièces : en mode « minimums », « Les 5 pièces » + colonne « Masterwork supposé » (pas de colonnes de mods) */}
                <div data-pieces-solution="" style={{ ...carte, display: "flex", flexDirection: "column", gap: 2 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8, paddingBottom: 6 }}>
                    {/* ⚠️ CHANGÉ (28/12/2026, C2-9b2) : titre « Les 5 pièces » en mode minimums ; pas de « en bleu » (rien ne change de mod). / EN: "Les 5 pièces" title in "minimums" mode; no "in blue" note. */}
                    <strong style={{ fontSize: "0.9rem" }}>Les {solutionFusionnee.pieces.length} pièces{mode === "valeurs" ? " et leurs réglages" : ""}</strong>
                    {mode === "valeurs" && <span style={{ fontSize: "0.75rem", color: "#9a968a" }}>en bleu : ce qui change par rapport à ce que vous portez</span>}
                  </div>
                  {solutionFusionnee.pieces.map(({ piece, option, masterworkSuppose }, i) => {
                    const d = details[i]; const analyse = d?.analyse; const plus = d?.plus ?? null;
                    return (
                      // ⚠️ CHANGÉ (28/12/2026, C2-9b2) : 3 colonnes en mode minimums (pas de colonnes « Mod de statistique »/« Ajustement »). / EN: 3 columns in "minimums" mode.
                      <div key={piece.itemInstanceId ?? i} data-piece-ligne={piece.slot} style={{ display: "grid", gridTemplateColumns: mode === "valeurs" ? "70px minmax(0, 1.2fr) minmax(0, 1fr) minmax(0, 1fr)" : "70px minmax(0, 1.4fr) minmax(0, 1fr)", gap: 12, padding: "0.7rem 0", borderTop: "1px solid #232733", alignItems: "start" }}>
                        <span style={{ fontSize: "0.76rem", color: "#9a968a", paddingTop: 2 }}>{LIBELLE_SLOT[piece.slot] ?? piece.slot}</span>
                        <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                            <strong data-nom-piece="" style={{ fontSize: "0.82rem", fontWeight: 600 }}>{piece.nom}</strong>
                            <span data-lieu="" style={{ fontSize: "0.75rem", padding: "1px 8px", borderRadius: 999, border: "1px solid #3a3f4b", color: "var(--fa-texte-2)" }}>{piece.equipe ? "★ équipée" : LIBELLE_LIEU[piece.origine ?? ""] ?? "Coffre"}</span>
                            {piece.isExotic && <span style={{ fontSize: "0.75rem", padding: "1px 8px", borderRadius: 999, border: "1px solid #c9a227", color: "#e8c547" }}>exotique</span>}
                          </div>
                          <span style={{ fontSize: "0.75rem", color: "#9a968a" }}>{analyse?.archetype ?? "archétype non lu"}{analyse?.tertiaire ? ` · tertiaire ${LIBELLES_STAT[analyse.tertiaire]}` : ""}</span>
                          {/* ⚠️ CHANGÉ (28/12/2026, C2-9b2) : stats LUES de la pièce en mode minimums (pas d'option), stats de l'option en mode valeurs. / EN: READ stats in "minimums" (no option), option stats in "valeurs". */}
                          <span data-stats-piece="" style={{ fontSize: "0.75rem", color: "var(--fa-texte-2)", lineHeight: 1.5 }}>{ORDRE_STATS.map((k) => `${LIBELLES_STAT[k]} ${mode === "valeurs" ? (option as OptionPiece).stats[k] : (piece.stats?.[k] ?? 0)}`).join(" · ")}</span>
                        </div>
                        {mode === "valeurs" ? (
                          <>
                            <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                              <span style={{ fontSize: "0.75rem", color: "#9a968a" }}>Mod de statistique</span>
                              <span data-mod="" style={{ fontSize: "0.8rem", color: (option as OptionPiece).statistiqueChange ? "#7aa2f7" : "var(--fa-texte)" }}>{(option as OptionPiece).statistique}</span>
                              {(option as OptionPiece).statistiqueChange && <span data-mod-avant="" style={{ fontSize: "0.75rem", color: "#9a968a" }}>avant : {(option as OptionPiece).statistiqueAvant}</span>}
                            </div>
                            <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                              <span style={{ fontSize: "0.75rem", color: "#9a968a" }}>Ajustement</span>
                              <span data-ajustement="" style={{ fontSize: "0.8rem", color: (option as OptionPiece).ajustementChange ? "#7aa2f7" : "var(--fa-texte)" }}>{plus && <span style={{ color: "#7fd88f" }}>⇅ </span>}{(option as OptionPiece).ajustement}</span>
                              {(option as OptionPiece).ajustementChange && <span data-ajustement-avant="" style={{ fontSize: "0.75rem", color: "#9a968a" }}>avant : {(option as OptionPiece).ajustementAvant}</span>}
                            </div>
                          </>
                        ) : (
                          // FR : ⚠️ AJOUT (28/12/2026, C2-9b2) - colonne « Masterwork supposé » (oui/non), à la place des colonnes de mods. / EN: "Masterwork supposé" column (oui/non), replacing the mod columns.
                          <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                            <span style={{ fontSize: "0.75rem", color: "#9a968a" }}>Masterwork supposé</span>
                            <span data-masterwork-suppose={masterworkSuppose ? "oui" : "non"} style={{ fontSize: "0.8rem", color: masterworkSuppose ? "#7fd88f" : "var(--fa-texte)" }}>{masterworkSuppose ? "oui" : "non"}</span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                  {/* FR : ⚠️ CHANGÉ (28/12/2026, C2-9b2) - pied du tableau : en mode « minimums », « Ce mode choisit des pièces sans régler leurs mods. » à la place de la ligne « Énergie : … ». / EN: table footer: in "minimums" mode, "Ce mode choisit…" replaces the "Énergie :" line. */}
                  {mode === "valeurs"
                    ? <span style={{ fontSize: "0.75rem", color: "#9a968a", borderTop: "1px solid #232733", paddingTop: 8 }}>Énergie : chaque pièce tient dans sa capacité. Les autres mods (Source de Super, Siphon…) ne sont pas touchés.</span>
                    : <span data-sans-mods="" style={{ fontSize: "0.75rem", color: "#9a968a", borderTop: "1px solid #232733", paddingTop: 8 }}>Ce mode choisit des pièces sans régler leurs mods.</span>}
                </div>
              </div>
              {/* plan « à faire en jeu » */}
              <div data-plan="" style={{ ...carte, display: "flex", flexDirection: "column", gap: 4 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                  <strong style={{ fontSize: "0.9rem" }}>À faire en jeu</strong>
                  <BoutonEquerre taille="compacte" type="button" data-voir-plan="" aria-expanded={voirPlan} onClick={() => setVoirPlan((v) => !v)}>{voirPlan ? "Masquer le plan" : "Voir le plan à suivre en jeu"}</BoutonEquerre>
                </div>
                {voirPlan && (
                  <>
                    <span style={{ fontSize: "0.76rem", color: "#9a968a", paddingBottom: 4 , minHeight: "1.5rem"}}>L'appli ne modifie rien en jeu : cochez au fur et à mesure. Dans cet ordre : d'abord les transferts, puis les équipements{mode === "valeurs" ? ", puis les mods" : ""}.</span>
                    {plan.length === 0 && <span data-plan-vide="" style={{ fontSize: "0.82rem", color: "#9fe0ae" }}>Rien à faire : ces pièces sont déjà portées par votre personnage, avec les bons mods.</span>}
                    {plan.map((e, i) => (
                      <label key={`${onglet}-${i}`} data-plan-etape={e.genre} style={{ display: "flex", alignItems: "flex-start", gap: 12, padding: "0.6rem 0", borderTop: "1px solid #232733", cursor: "pointer" }}>
                        <input type="checkbox" checked={!!coches[`${onglet}-${i}`]} onChange={(ev) => setCoches((c) => ({ ...c, [`${onglet}-${i}`]: ev.target.checked }))} style={{ minWidth: "1.5rem", minHeight: "1.5rem",   marginTop: 3 }} />
                        <span style={{ display: "flex", flexDirection: "column", gap: 2, flex: 1 }}>
                          <span style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                            <strong style={{ fontSize: "0.82rem", fontWeight: 600, textDecoration: coches[`${onglet}-${i}`] ? "line-through" : "none", opacity: coches[`${onglet}-${i}`] ? 0.6 : 1 }}>{e.titre}</strong>
                            <span style={{ fontSize: "0.75rem", color: e.genre === "mod" ? "#7aa2f7" : e.genre === "equipement" ? "#7fd88f" : "#9a968a", whiteSpace: "nowrap" }}>{e.genre === "transfert" ? "transfert" : e.genre === "equipement" ? "équipement" : "mod"}</span>
                          </span>
                          <span style={{ fontSize: "0.76rem", color: "#9a968a" }}>{e.detail}</span>
                        </span>
                      </label>
                    ))}
                    {plan.length > 0 && (
                      <div style={{ display: "flex", gap: 10, alignItems: "center", paddingTop: 8, borderTop: "1px solid #232733" }}>
                        <BoutonEquerre taille="compacte" type="button" data-copier-plan="" onClick={() => { const t = planEnTexte(plan); (navigator.clipboard?.writeText(t) ?? Promise.reject(new Error("indisponible"))).then(() => setCopie("ok"), () => setCopie("echec")); }}>Copier la liste</BoutonEquerre>
                        {copie === "ok" && <span data-copie="ok" style={{ fontSize: "0.75rem", color: "#9fe0ae" }}>Liste copiée.</span>}
                        {copie === "echec" && <span data-copie="echec" style={{ fontSize: "0.75rem", color: "#e0c080" }}>Copie impossible ici : sélectionnez le texte du plan à la main.</span>}
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* liste « à chasser » : mode « valeurs » seulement (⚠️ C2-9b2) */}
              {mode === "valeurs" && meilleure && meilleure.manque > 0 && (
                <div data-a-chasser="" style={{ ...carte, display: "flex", flexDirection: "column", gap: 4 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8, flexWrap: "wrap" }}>
                    <strong style={{ fontSize: "0.9rem" }}>À chasser</strong>
                    <span style={{ fontSize: "0.75rem", color: "#9a968a" }}>classé par manque restant, une pièce de la meilleure solution remplacée à la fois</span>
                  </div>
                  <span style={{ fontSize: "0.76rem", color: "#9a968a", paddingBottom: 6 }}>On vous indique le type d'armure à viser, pas une pièce précise : n'importe quelle armure de ce profil convient. Estimation pour une pièce de palier 5 maîtrisée, avec un mod +10 et sans ajustement ; les exotiques ne sont pas proposées.</span>
                  {aChasser.length === 0 && <span data-chasser-vide="" style={{ fontSize: "0.82rem", color: "#e0c080" }}>Remplacer une seule pièce par une meilleure armure ne rapprocherait pas davantage de vos objectifs.</span>}
                  {aChasser.map((c, i) => (
                    <div key={`${c.slot}-${c.archetype}-${c.tertiaire}`} data-chasse={i} style={{ display: "grid", gridTemplateColumns: "28px 100px minmax(0, 1.1fr) minmax(0, 1fr) 110px", gap: 10, padding: "0.6rem 0", borderTop: "1px solid #232733", alignItems: "center" }}>
                      <span style={{ width: 22, height: 22, borderRadius: "50%", background: "#232733", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.75rem", fontWeight: 600 }}>{i + 1}</span>
                      <span style={{ fontSize: "0.8rem" }}>{LIBELLE_SLOT[c.slot] ?? c.slot}</span>
                      <span style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                        <strong data-chasse-archetype="" style={{ fontSize: "0.82rem", fontWeight: 600 }}>{c.archetype}</strong>
                        <span style={{ fontSize: "0.75rem", color: "#9a968a" }}>primaire {LIBELLES_STAT[c.primaire]} 30 · secondaire {LIBELLES_STAT[c.secondaire]} 25</span>
                      </span>
                      <span style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                        <span data-chasse-tertiaire="" style={{ fontSize: "0.82rem", color: COULEURS[c.tertiaire] }}>tertiaire {LIBELLES_STAT[c.tertiaire]}</span>
                        <span style={{ fontSize: "0.75rem", color: "#9a968a" }}>remplace : {c.remplace}</span>
                      </span>
                      <span data-chasse-apres="" style={{ fontSize: "0.8rem", textAlign: "right", color: c.manqueApres === 0 ? "#7fd88f" : "#e8b894" }}>{c.manqueApres === 0 ? "objectifs atteints" : `manque ${c.manqueApres}`}<br /><span style={{ fontSize: "0.75rem", color: "#7fd88f" }}>−{c.gain}</span></span>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
