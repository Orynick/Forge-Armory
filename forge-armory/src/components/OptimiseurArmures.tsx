// FR : ⚠️ AJOUT (29/10/2026, branche draft-mod-armures), OPTIMISEUR de statistiques d'armure, ÉCRAN B (maquette validée par l'utilisateur : « une solution à la fois », onglets) : l'utilisateur fixe ses OBJECTIFS (total visé pour chaque statistique), le moteur cherche, parmi ses armures chargées, les trois meilleures combinaisons de pièces, de mod de statistique et d'ajustement ; l'écran montre une solution à la fois (onglets), ses statistiques face aux objectifs, ses cinq pièces avec ce qui change (en bleu, « avant : … ») ; « Simuler cette solution » l'écrit dans les simulations (le score et Mon Build la voient), « Ajouter ces pièces à Mon Build » les y pose. RIEN N'EST MODIFIÉ EN JEU.
// ⚠️ CHANGÉ (28/12/2026, ergonomie lot C2, C2-9b1) : cet écran est le mode « Viser des valeurs » de la page `optimiseur` (PageOptimiseur) : calcul par le MOTEUR FUSIONNÉ `optimiser()` (optimiseurFusionne.ts) ; réglages à la charte (Classe, « Doctrine prismatique », « Supposer masterwork » en MenuChoix, Exotique à QUATRE choix dont « Un précis… ») ; « Énergie libre » RETIRÉE ; « Enregistrer comme build simulé » en plus. / EN: ⚠️ CHANGED - this screen is the "Target values" mode of the `optimiseur` page: merged engine `optimiser()`, charter settings (class, Prismatic doctrine, masterwork menu, four-way exotic choice), "free energy" removed, plus "Save as simulated build".
import { useEffect, useMemo, useState } from "react";
import BoutonEquerre from "./charte/BoutonEquerre";   // ⚠️ AJOUT (16/12/2026, lot B, B11-forge) : boutons texte en BoutonEquerre (règle 2). / EN: text buttons as BoutonEquerre (rule 2).
import MenuChoix from "./charte/MenuChoix";   // ⚠️ AJOUT (28/12/2026, ergonomie lot C2, C2-9b1) : « Supposer masterwork » et « Un précis… » en menus à puces. / EN: masterwork and "A specific…" as chip menus.
import type { Database } from "sql.js";
import type { GearPiece, StatKey } from "../types/build";
import { LIBELLES_STAT, ORDRE_STATS } from "../data/libellesUI";
import { statPlusDePiece } from "../lib/forge/armure";
import { analyserStatsBase } from "../lib/forge/diagnosticStatsBase";
import { manqueDeLEquipement, DELAI_CALCUL_MS, type OptionPiece, type SolutionPieces } from "../lib/forge/optimiseurPieces";
import { optimiser, type ChoixExotique, type ResultatFusionne, type SolutionFusionnee } from "../lib/forge/optimiseurFusionne";   // ⚠️ CHANGÉ (28/12/2026, C2-9b1) : `optimiserArmures` → `optimiser` (moteur fusionné, mode « valeurs »). / EN: merged engine.
import { SLOTS_ARMURE, type Bloc } from "../lib/forge/optimiseur";
import { simulerSolution, annulerSolution, solutionSimulee, solutionAUneSimulation, lirePrefsOptimiseur, ecrirePrefsOptimiseur, type PrefsOptimiseur } from "../lib/forge/optimiseurSimulation";
import { listeAChasser } from "../lib/forge/optimiseurChasse";   // ⚠️ AJOUT (29/10/2026)
import { construirePlan, planEnTexte } from "../lib/forge/optimiseurPlan";   // ⚠️ AJOUT (29/10/2026)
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
// FR : ⚠️ RETIRÉ (28/12/2026, C2-9b1) - le style `bouton` : il ne servait qu'aux boutons « Énergie libre » retirés. / EN: removed — it only served the removed free-energy buttons.
// ⚠️ RETIRÉ (16/12/2026, lot B, B11-forge) : boutonPrincipal supprimée — « Simuler cette solution » passe en BoutonEquerre standard (pas « enjeu » : simulation locale). / EN: removed — simulate button is now a standard BoutonEquerre.

interface Props {
  db: Database | null;
  /** FR : toutes les armures chargées (personnages et Coffre). */
  pieces: readonly GearPiece[];
  /** FR : la doctrine du build de l'utilisateur est-elle prismatique ? (valeur de départ ; l'utilisateur peut la changer) */
  prismatiqueDuBuild?: boolean;
  /** FR : la classe du build (valeur de départ). */
  classeDuBuild?: string | null;
  /** FR : ⚠️ AJOUT (28/12/2026, ergonomie lot C2, C2-9b1) - itemInstanceId de l'armure exotique de Mon Build (ou null) : « Celle de Mon Build » (grisée sinon) et « exotique introuvable » du moteur. / EN: My Build's exotic armor piece id (or null). */
  exotiqueDuBuild: string | null;
  /** FR : pose une pièce dans Mon Build. Absent : le bouton « Ajouter à Mon Build » n'est pas proposé. */
  onAjouterAuBuild?: (piece: GearPiece) => void;
  /** FR : ⚠️ AJOUT (28/12/2026, C2-9b1) - « Enregistrer comme build simulé » : le flux est factorisé dans la page (PageOptimiseur), qui fait la confirmation et l'enregistrement. / EN: save-as-simulated, factorized in the page. */
  onEnregistrer?: (solution: SolutionFusionnee, masterwork: ModeMasterwork) => void;
  /** FR : ⚠️ AJOUT (28/12/2026, C2-9b1) - champ « Nom du build simulé » piloté par la page (les messages d'erreur/succès sont partagés avec l'ancien formulaire). / EN: save-name field owned by the page (shared messages). */
  nomSaisie?: string;
  onChangerNom?: (nom: string) => void;
}

// FR : ⚠️ AJOUT (28/12/2026, C2-9b1) - conversion SolutionFusionnee → SolutionPieces, la forme attendue par `simulerSolution`/`annulerSolution`/`solutionSimulee`/`listeAChasser`/`construirePlan` (NON modifiés) : en mode « valeurs », `option` est toujours présente. / EN: conversion to the shape the untouched simulation/plan/hunt modules expect; in "valeurs" mode `option` is always present.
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

export default function OptimiseurArmures({ db, pieces, prismatiqueDuBuild = false, classeDuBuild = null, exotiqueDuBuild, onAjouterAuBuild, onEnregistrer, nomSaisie = "", onChangerNom }: Props) {
  const stockage = useMemo(() => stockageNavigateur(), []);
  const [prefs, setPrefs] = useState<PrefsOptimiseur>(() => lirePrefsOptimiseur(stockage));
  useEffect(() => { ecrirePrefsOptimiseur(stockage, prefs); }, [prefs, stockage]);
  const simulations = useSimulations();

  const classesPresentes = useMemo(() => (["titan", "chasseur", "arcaniste"] as const).filter((c) => pieces.some((p) => p.classeRequise === c)), [pieces]);
  const [classe, setClasse] = useState<string>(() => (classeDuBuild && classesPresentes.includes(classeDuBuild as never) ? classeDuBuild : (pieces.find((p) => p.equipe && p.classeRequise)?.classeRequise ?? classesPresentes[0] ?? "")));
  const prismatique = prefs.prismatique ?? prismatiqueDuBuild;
  // FR : ⚠️ AJOUT (28/12/2026, C2-9b1) - choix d'exotique à QUATRE valeurs, en mémoire seulement : au montage, on part de `prefs.exotique` (qui ne prend toujours que « choix »/« aucune » — format de stockage inchangé). / EN: four-way exotic choice, memory only; at mount it starts from `prefs.exotique` (still only "choix"/"aucune" — storage format unchanged).
  const [choixExotique, setChoixExotique] = useState<ChoixExotique>(() => (prefs.exotique === "aucune" ? { genre: "aucune" } : { genre: "outil" }));
  // FR : ⚠️ AJOUT (28/12/2026, C2-9b1) - « Supposer masterwork », en mémoire seulement, « Aucune » par défaut. / EN: "Assume masterwork", memory only, "Aucune" by default.
  const [masterwork, setMasterwork] = useState<ModeMasterwork>("aucun");
  // FR : ⚠️ AJOUT (28/12/2026, C2-9b1) - les armures exotiques des pièces chargées pour la classe choisie (menu « Un précis… »). / EN: the loaded exotic armors of the chosen class ("A specific…" menu).
  const exotiquesDeLaClasse = useMemo(() => pieces.filter((p) => p.isExotic === true && (SLOTS_ARMURE as readonly string[]).includes(p.slot) && p.classeRequise === classe && p.itemInstanceId), [pieces, classe]);

  const [resultat, setResultat] = useState<ResultatFusionne | null>(null);
  const [calcule, setCalcule] = useState<{ cibles: PrefsOptimiseur["cibles"]; classe: string; prismatique: boolean; exotique: ChoixExotique } | null>(null);
  const [onglet, setOnglet] = useState(0);
  const [enCours, setEnCours] = useState(false);
  const [voirEcartees, setVoirEcartees] = useState(false);
  const [ajoutees, setAjoutees] = useState<number | null>(null);
  const [voirPlan, setVoirPlan] = useState(false);   // ⚠️ AJOUT (29/10/2026) : plan « à faire en jeu » (maquette Optimiseur-plan)
  const [coches, setCoches] = useState<Record<string, boolean>>({});
  const [copie, setCopie] = useState<"ok" | "echec" | null>(null);

  const equipees = useMemo(() => pieces.filter((p) => p.equipe && p.classeRequise === classe && (SLOTS_ARMURE as readonly string[]).includes(p.slot)), [pieces, classe]);
  const actuel = useMemo(() => manqueDeLEquipement(equipees, { cibles: prefs.cibles }), [equipees, prefs.cibles]);
  const aDesCibles = Object.keys(prefs.cibles).length > 0;

  function regler(cle: StatKey, delta: number) {
    setPrefs((p) => {
      const courant = p.cibles[cle];
      const cibles = { ...p.cibles };
      if (courant === undefined) { if (delta < 0) return p; cibles[cle] = Math.max(5, Math.ceil((actuel.totaux[cle] ?? 0) / 5) * 5); }   // « − » sur « — » : rien ; « + » : part de l'actuel arrondi aux 5
      else if (courant + delta <= 0) delete cibles[cle];
      else cibles[cle] = Math.min(400, courant + delta);
      return { ...p, cibles };
    });
    setResultat(null);
  }
  // FR : saisie directe d'un objectif : vide ou 0 = statistique non ciblée ; borné à 400.
  function fixer(cle: StatKey, texte: string) {
    const n = Math.round(Number(texte));
    setPrefs((p) => { const cibles = { ...p.cibles }; if (texte.trim() === "" || !Number.isFinite(n) || n <= 0) delete cibles[cle]; else cibles[cle] = Math.min(400, n); return { ...p, cibles }; });
    setResultat(null);
  }
  function calculer() {
    if (!db || !aDesCibles) return;
    setEnCours(true); setAjoutees(null); setVoirPlan(false); setCoches({}); setCopie(null);
    const cibles = { ...prefs.cibles };
    window.setTimeout(() => {
      // FR : ⚠️ CHANGÉ (28/12/2026, C2-9b1) - le calcul passe par le MOTEUR FUSIONNÉ `optimiser()` (mode « valeurs ») ; « Énergie libre » n'est JAMAIS transmise (0), la valeur stockée est ignorée. / EN: ⚠️ CHANGED - the computation goes through the merged engine `optimiser()` ("valeurs" mode); free energy is NEVER sent.
      const r = optimiser(db, pieces, { mode: "valeurs", classe: classe as "titan" | "chasseur" | "arcaniste", prismatique, masterwork, exotique: choixExotique, objectifs: cibles, priorites: [...ORDRE_STATS], delaiMs: DELAI_CALCUL_MS }, exotiqueDuBuild);   // 10 secondes (demande de l'utilisateur)
      setResultat(r); setCalcule({ cibles, classe, prismatique, exotique: choixExotique }); setOnglet(0); setEnCours(false);
    }, 30);
  }

  // FR : ⚠️ AJOUT (28/12/2026, C2-9b1) - « {n} pièces étudiées » et « emplacements manquants » recalculés À L'ÉCRAN (ResultatFusionne ne les porte pas, le moteur n'est pas modifié) : on réplique le filtre de `candidatsDepuisPieces` (classe + emplacement + identifiant, moins les pièces écartées, exclues (« Aucune ») et écartées par le verrou). / EN: candidate count and missing slots recomputed ON SCREEN (mirroring `candidatsDepuisPieces`' filter; the engine is untouched).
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

  const solutionFusionnee: SolutionFusionnee | undefined = resultat?.solutions[onglet];
  const cibleCalc = calcule?.cibles ?? {};
  const solution: SolutionPieces | undefined = solutionFusionnee ? versSolutionPieces(solutionFusionnee, cibleCalc) : undefined;
  const solutionPieces = solution ? solution.pieces : [];
  const details = useMemo(() => solutionPieces.map(({ piece }) => (db ? { analyse: analyserStatsBase(db, piece), plus: statPlusDePiece(db, piece) } : null)), [solutionPieces, db]);
  // FR : ⚠️ AJOUT (29/10/2026) - la liste « à chasser » (sur la MEILLEURE solution, quand elle n'atteint pas tous les objectifs) et le plan « à faire en jeu » de la solution affichée. / EN: ⚠️ ADDED - "to hunt" list (best solution) and in-game plan (shown solution).
  const meilleure = resultat?.solutions[0] ? versSolutionPieces(resultat.solutions[0], cibleCalc) : undefined;
  const aChasser = useMemo(() => (meilleure && meilleure.manque > 0 ? listeAChasser(meilleure, { cibles: cibleCalc }) : []), [meilleure, cibleCalc]);
  const plan = useMemo(() => (solution && calcule ? construirePlan(solution, calcule.classe) : []), [solution, calcule]);
  const simulee = !!solution && solutionSimulee(simulations, solution);
  const aSimulation = !!solution && solutionAUneSimulation(simulations, solution);

  const classeCarte = (actif: boolean) => `fa-encart fa-carte fa-carte--compacte${actif ? " selectionnee" : ""}`;   // ⚠️ AJOUT (28/12/2026, C2-9b1) : classe carte à équerres commune aux réglages. / EN: shared corner-card class.

  return (
    <div data-optimiseur="" style={{ display: "flex", flexDirection: "column", gap: "0.9rem" }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
        {/* FR : ⚠️ RETIRÉ (28/12/2026, C2-9b1) - le titre « Optimiseur de statistiques d'armure » : la page porte « ⚙️ Optimiseur d'armures ». / EN: title removed — the page has its own. */}
        <span style={{ fontSize: "0.8rem", color: "#9a968a" }}>Cherche, parmi vos armures chargées, les pièces et les réglages de mods qui s'approchent le plus de vos objectifs. <strong>Rien n'est modifié en jeu.</strong></span>
      </div>

      {/* réglages */}
      <div data-reglages="" style={{ ...carte, padding: "0.7rem 1rem", display: "flex", flexWrap: "wrap", gap: "0.8rem 1.4rem", alignItems: "center", fontSize: "0.8rem" }}>
        <div role="group" aria-label="Classe" style={{ display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center" }}>   {/* ⚠️ AJOUT (28/12/2026, C2-9b1) : flexWrap — repli à 380 px. / EN: wrap at 380 px. */}
          <span style={{ color: "#9a968a" }}>Classe</span>
          {classesPresentes.length === 0 && <span style={{ color: "#e0c080" }}>aucune armure chargée</span>}
          {classesPresentes.map((c) => (
            // ⚠️ CHANGÉ (16/12/2026, lot B, B11-forge, décision d'Ory du 16/12) : carte à équerres compacte (fa-carte--compacte) ; attributs conservés, style inline retiré.
            // ⚠️ CHANGÉ (28/12/2026, C2-9b1) : changer de classe remet « Un précis… » à « Au choix de l'outil » si la pièce choisie n'est pas de la nouvelle classe.
            <button key={c} type="button" data-classe={c} aria-pressed={classe === c} onClick={() => { setClasse(c); if (choixExotique.genre === "precis") { const p = pieces.find((x) => x.itemInstanceId === choixExotique.itemInstanceId); if (!p || p.classeRequise !== c) setChoixExotique({ genre: "outil" }); } setResultat(null); }} className={classeCarte(classe === c)}>{LIBELLE_CLASSE[c]}</button>
          ))}
        </div>
        {/* FR : ⚠️ CHANGÉ (28/12/2026, C2-9b1) - libellé « Doctrine prismatique » (au lieu de « … équipée ») ; infobulle conservée. / EN: label shortened; tooltip kept. */}
        <label style={{ display: "flex", gap: 6, alignItems: "center" , minHeight: "1.5rem"}} title="Les objets de classe exotiques ne sont permis qu'avec une doctrine prismatique équipée.">
          <input style={{ }} type="checkbox" data-prismatique="" checked={prismatique} onChange={(e) => { setPrefs((p) => ({ ...p, prismatique: e.target.checked })); setResultat(null); }} /> Doctrine prismatique
        </label>
        {/* FR : ⚠️ AJOUT (28/12/2026, C2-9b1) - « Supposer masterwork » en MenuChoix (valeurs actuelles « Aucune » / « Légendaires uniquement » / « Tout »), mémoire seulement, « Aucune » par défaut. / EN: "Assume masterwork" chip menu, memory only. */}
        <MenuChoix id="masterwork-optimiseur" libelle="Supposer masterwork" taille="compacte"
          options={[{ valeur: "aucun", libelle: "Aucune" }, { valeur: "legendaire", libelle: "Légendaires uniquement" }, { valeur: "tout", libelle: "Tout" }]}
          valeurs={[masterwork]}
          onChanger={(vs) => { setMasterwork((vs[0] ?? "aucun") as ModeMasterwork); setResultat(null); }}
        />
        {/* FR : ⚠️ CHANGÉ (28/12/2026, C2-9b1) - Exotique à QUATRE choix : « Au choix de l'outil », « Celle de Mon Build » (grisée sans exotique dans Mon Build), « Un précis… » (MenuChoix des exotiques de la classe, grisé sans exotique chargée), « Aucune ». `prefs.exotique` ne garde que « choix »/« aucune » (format inchangé) ; « monBuild »/« precis » vivent dans l'état du composant. / EN: four-way exotic choice; only "choix"/"aucune" persist. */}
        <div role="group" aria-label="Armure exotique" style={{ display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center" }}>   {/* ⚠️ AJOUT (28/12/2026, C2-9b1) : flexWrap — les quatre choix passent à la ligne à 380 px (rien ne déborde). / EN: wrap at 380 px. */}
          <span style={{ color: "#9a968a" }}>Exotique</span>
          {/* FR : ⚠️ CORRIGÉ (28/12/2026, relecture PR #160, C2-9b1) - « Au choix de l'outil » écrit AUSSI `prefs.exotique = "choix"` (avant : seul l'état local changeait, le stockage gardait « aucune » à la prochaine visite). « monBuild »/« precis » ne touchent pas `prefs.exotique` (mémoire seulement, format inchangé). / EN: ⚠️ FIXED - "tool's choice" also persists `prefs.exotique = "choix"`. */}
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
        {/* FR : ⚠️ RETIRÉ (28/12/2026, C2-9b1) - le réglage « Énergie libre par pièce » (boutons, valeur, data-energie-*) : `prefs.energieLibre` est toujours relu/réécrit tel quel, jamais utilisé. / EN: the "free energy" setting removed; `prefs.energieLibre` is still read/rewritten as-is, never used. */}
      </div>
      {/* FR : ⚠️ AJOUT (28/12/2026, C2-9b1) - le même rappel que l'ancien formulaire de PageOptimiseur, sous les réglages, quand une hypothèse masterwork est active. / EN: the same reminder as the old PageOptimiseur form, under the settings. */}
      {masterwork !== "aucun" && (
        <p data-rappel-masterwork="" style={{ fontSize: "0.75rem", color: "#e0c080", margin: "-0.4rem 0 0" }}>
          ⚠️ Hypothèse « masterwork {masterwork === "tout" ? "tout" : "légendaires"} » : +5 sur les trois stats intrinsèques les plus basses, +2 ailleurs (Armor 3.0). Les items proposés devront RÉELLEMENT être masterworked en jeu pour que ces stats soient atteintes.
        </p>
      )}

      {/* objectifs */}
      <div data-objectifs="" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 10 }}>
        {ORDRE_STATS.map((k) => {
          const c = prefs.cibles[k];
          return (
            <div key={k} data-objectif={k} style={{ ...carte, padding: "0.6rem 0.75rem", display: "flex", flexDirection: "column", gap: 6 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                <span style={{ color: COULEURS[k], fontSize: "0.82rem" }}>{LIBELLES_STAT[k]}</span>
                <span data-actuel={k} style={{ fontSize: "0.75rem", color: "#9a968a" }}>actuel {equipees.length > 0 ? actuel.totaux[k] : "—"}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: "0.75rem", color: "#9a968a" }}>objectif</span>
                <span style={{ display: "inline-flex", alignItems: "center", border: "1px solid #3a3f4b", borderRadius: 6, overflow: "hidden", background: "#12151c" }}>
                  <button type="button" aria-label={`Diminuer l'objectif ${LIBELLES_STAT[k]}`} data-moins={k} onClick={() => regler(k, -5)} style={{ width: 24, height: 24, border: 0, background: "transparent", color: "var(--fa-texte)", cursor: "pointer" }}>−</button>
                  <input type="number" inputMode="numeric" min={0} max={400} step={5} aria-label={`Objectif ${LIBELLES_STAT[k]}`} data-cible={k} placeholder="—" value={c === undefined ? "" : c} onChange={(e) => fixer(k, e.target.value)} style={{ width: 46, textAlign: "center", fontSize: "0.8rem", border: 0, borderLeft: "1px solid #2a2e38", borderRight: "1px solid #2a2e38", background: "transparent", color: c === undefined ? "#9a968a" : "var(--fa-texte)", MozAppearance: "textfield" }} />
                  <button type="button" aria-label={`Augmenter l'objectif ${LIBELLES_STAT[k]}`} data-plus={k} onClick={() => regler(k, 5)} style={{ width: 24, height: 24, border: 0, background: "transparent", color: "var(--fa-texte)", cursor: "pointer" }}>+</button>
                </span>
              </div>
            </div>
          );
        })}
      </div>
      <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
        {/* FR : ⚠️ CHANGÉ (pack v19) - « Calculer les meilleures combinaisons » en bouton charte (`actions.calculer-combinaisons`) ; `data-calculer` conservé. / EN: charter "Calculate best combinations" button. */}
        <BoutonAction
          id="actions.calculer-combinaisons"
          libelle={enCours ? "Calcul en cours…" : "Calculer les meilleures combinaisons"}
          hauteur="2.5rem"
          onClick={calculer}
          disabled={!db || !aDesCibles || enCours || classesPresentes.length === 0}
          donnees={{ "calculer": true }}
        />
        {!aDesCibles && <span data-aide-cibles="" style={{ fontSize: "0.78rem", color: "#e0c080" }}>Fixez au moins un objectif (bouton « + » d'une statistique).</span>}
        {aDesCibles && equipees.length > 0 && <span data-manque-actuel={actuel.manque} style={{ fontSize: "0.78rem", color: "var(--fa-texte-2)" }}>Équipement actuel : <strong style={{ color: actuel.manque === 0 ? "#7fd88f" : "#e0a080" }}>manque {actuel.manque} point{actuel.manque > 1 ? "s" : ""}</strong></span>}
      </div>

      {/* résultat */}
      {resultat && (
        <div data-resultat="" style={{ display: "flex", flexDirection: "column", gap: "0.8rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap", fontSize: "0.78rem", color: "#9a968a" }}>
            {/* FR : ⚠️ CHANGÉ (28/12/2026, C2-9b1) - « {n} pièces étudiées » : `nbCandidats` n'existe pas dans ResultatFusionne ; le compte est recalculé à l'écran (bilanPieces). / EN: candidate count recomputed on screen. */}
            <span data-bilan="">{LIBELLE_CLASSE[calcule?.classe ?? classe] ?? classe} · doctrine prismatique {calcule?.prismatique ? "équipée" : "non équipée"} · {bilanPieces.nbCandidats} pièce{bilanPieces.nbCandidats > 1 ? "s" : ""} étudiée{bilanPieces.nbCandidats > 1 ? "s" : ""}{resultat.ecartees.length > 0 ? `, ${resultat.ecartees.length} écartée${resultat.ecartees.length > 1 ? "s" : ""}` : ""}{!resultat.exact && (resultat.solutions[0]?.manque ?? 0) > 0 ? " · résultat approché (calcul limité dans le temps)" : ""}</span>
            {resultat.ecartees.length > 0 && <BoutonEquerre taille="compacte" type="button" data-voir-ecartees="" onClick={() => setVoirEcartees((v) => !v)}>{voirEcartees ? "Masquer" : "Voir pourquoi"}</BoutonEquerre>}
          </div>
          {voirEcartees && (
            <ul data-ecartees="" style={{ ...carte, margin: 0, listStyle: "none", fontSize: "0.76rem", color: "var(--fa-texte-2)", display: "flex", flexDirection: "column", gap: 3, maxHeight: 220, overflow: "auto" }}>
              {resultat.ecartees.map((e, i) => <li key={`${e.piece.itemInstanceId ?? i}`}><strong>{e.piece.nom}</strong> ({LIBELLE_SLOT[e.piece.slot] ?? e.piece.slot}) : {e.raison}</li>)}
            </ul>
          )}
          {/* FR : ⚠️ AJOUT (28/12/2026, C2-9b1) - « Cette armure exotique n'est pas utilisable pour cette classe et cette doctrine. » quand le moteur rend `exotiqueIntrouvable` ; aucune solution affichée. / EN: unfindable-exotic message; no solution shown. */}
          {resultat.exotiqueIntrouvable && <p data-exotique-introuvable="" style={{ margin: 0, fontSize: "0.85rem", color: "#e0c080" }}>Cette armure exotique n'est pas utilisable pour cette classe et cette doctrine.</p>}
          {/* FR : ⚠️ CHANGÉ (28/12/2026, C2-9b1) - `slotsManquants` n'existe pas dans ResultatFusionne : recalculé à l'écran (bilanPieces). / EN: missing slots recomputed on screen. */}
          {bilanPieces.slotsManquants.length > 0 && <p data-slots-manquants="" style={{ margin: 0, fontSize: "0.8rem", color: "#e0c080" }}>⚠️ Aucune armure disponible pour : {bilanPieces.slotsManquants.map((s) => LIBELLE_SLOT[s] ?? s).join(", ")}. Les solutions ne couvrent pas {bilanPieces.slotsManquants.length > 1 ? "ces emplacements" : "cet emplacement"}.</p>}

          {/* FR : ⚠️ CHANGÉ (28/12/2026, C2-9b1) - texte retouché (retrait de « Énergie libre »). / EN: reworded (free energy removed). */}
          {resultat.solutions.length === 0 && !resultat.exotiqueIntrouvable && <p data-aucune-solution="" style={{ ...carte, margin: 0, fontSize: "0.85rem", color: "#e0c080" }}>Aucune combinaison possible avec ces réglages (essayez d'autoriser une armure exotique ou de vérifier la doctrine prismatique).</p>}

          {solution && solutionFusionnee && (
            <>
              {solution.manque > 0 && <p data-objectifs-non-atteints="" style={{ margin: 0, background: "#2a1f16", border: "1px solid #8f6a4f", borderRadius: 12, padding: "0.7rem 1rem", fontSize: "0.82rem", color: "#e8c9ac" }}><strong>Aucune combinaison de vos armures n'atteint tous vos objectifs.</strong> La plus proche manque {resultat.solutions[0].manque} point{resultat.solutions[0].manque > 1 ? "s" : ""}.</p>}
              <div role="tablist" aria-label="Solutions" style={{ display: "flex", gap: 8, borderBottom: "1px solid #2a2e38", flexWrap: "wrap" }}>
                {resultat.solutions.map((s, i) => {
                  // FR : ⚠️ CHANGÉ (28/12/2026, C2-9b1) - `modifs` n'existe pas dans SolutionFusionnee : compté sur les options (changement de mod de statistique ou d'ajustement). / EN: modifs counted from the options.
                  const solP = versSolutionPieces(s, cibleCalc);
                  return (
                  <button key={i} type="button" role="tab" data-onglet={i} aria-selected={onglet === i} onClick={() => setOnglet(i)} style={{ padding: "0.55rem 0.9rem", border: `1px solid ${onglet === i ? "#3a3f4b" : "transparent"}`, borderBottom: 0, borderRadius: "10px 10px 0 0", background: onglet === i ? "#161922" : "#0d0f14", color: "var(--fa-texte)", fontSize: "0.82rem", display: "flex", gap: 8, alignItems: "center", marginBottom: -1, cursor: "pointer" , minHeight: "1.5rem"}}>
                    <strong style={{ fontWeight: 600 }}>Solution {i + 1}</strong>
                    <span style={{ fontSize: "0.75rem", padding: "1px 8px", borderRadius: 999, border: `1px solid ${s.manque === 0 ? "#4f8f5f" : "#8f6a4f"}`, background: s.manque === 0 ? "#14251a" : "#2a1f16", color: s.manque === 0 ? "#9fe0ae" : "#e8b894" }}>{s.manque === 0 ? "Objectifs atteints" : `Manque ${s.manque}`}</span>
                    <span style={{ fontSize: "0.75rem", color: "#9a968a" }}>{solP.modifs} modification{solP.modifs > 1 ? "s" : ""}</span>
                    {solutionSimulee(simulations, solP) && <span data-onglet-simulee={i} style={{ fontSize: "0.75rem", color: "#e8c547", border: "1px solid #e8c547", borderRadius: 999, padding: "0 0.4rem" }}>simulée</span>}
                  </button>
                  );
                })}
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 16, alignItems: "start" }}>
                {/* statistiques */}
                <div data-stats-solution="" style={{ ...carte, display: "flex", flexDirection: "column", gap: 10 }}>
                  <strong style={{ fontSize: "0.9rem" }}>Statistiques de l'ensemble</strong>
                  {ORDRE_STATS.map((k) => {
                    const c = cibleCalc[k]; const v = solution.totaux[k]; const atteinte = c !== undefined && v >= c; const d = v - (actuel.totaux[k] ?? 0);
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
                  <span style={{ fontSize: "0.75rem", color: "#9a968a", borderTop: "1px solid #2a2e38", paddingTop: 8 }}>Trait blanc : l'objectif. Paliers du jeu : {ORDRE_STATS.filter((k) => cibleCalc[k] !== undefined).map((k) => `${LIBELLES_STAT[k]} T${Math.min(10, Math.floor(Math.max(0, solution.totaux[k]) / 10))}`).join(", ") || "—"}.</span>
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    <BoutonEquerre type="button" data-simuler="" onClick={() => db && mettreAJourSimulations((s) => simulerSolution(s, db, solution))} disabled={!db || simulee}>{simulee ? "Solution simulée" : "Simuler cette solution"}</BoutonEquerre>
                    {solution.modifs === 0 && <span data-aucune-modification="" style={{ fontSize: "0.75rem", color: "#9fe0ae" }}>Cette solution ne demande aucun changement de mod : seules les pièces changent.</span>}
                    {aSimulation && <BoutonEquerre type="button" data-annuler="" onClick={() => mettreAJourSimulations((s) => annulerSolution(s, solution))}>Annuler la simulation de ces pièces</BoutonEquerre>}
                    {onAjouterAuBuild && <BoutonEquerre type="button" data-ajouter-build="" onClick={() => { solution.pieces.forEach(({ piece }) => onAjouterAuBuild(piece)); setAjoutees(solution.pieces.length); }}>Ajouter ces pièces à Mon Build</BoutonEquerre>}
                    {ajoutees !== null && <span data-ajoutees={ajoutees} style={{ fontSize: "0.75rem", color: "#9fe0ae" }}>{ajoutees} pièce{ajoutees > 1 ? "s" : ""} ajoutée{ajoutees > 1 ? "s" : ""} à Mon Build : le score en tient compte{simulee ? " (avec les mods simulés)" : ""}.</span>}
                    {/* FR : ⚠️ AJOUT (28/12/2026, C2-9b1) - « Enregistrer comme build simulé » (mode « valeurs »), seulement si la page fournit le flux ; le champ « Nom du build simulé » est piloté par la page. / EN: "Save as simulated build" (valeurs mode), only when the page provides the flow. */}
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
                          onClick={() => onEnregistrer(solutionFusionnee, masterwork)}
                          title="Enregistrez ce set comme load-out marqué « simulé » (badge 🔨). Le build courant n'est pas modifié."
                        >
                          💾 Enregistrer comme build simulé <BadgeSimule title="Ce load-out sera marqué « simulé » : fruit de l'optimiseur, les armures proposées doivent être réellement possédées et portées." />
                        </BoutonEquerre>
                      </div>
                    )}
                  </div>
                </div>

                {/* tableau des pièces */}
                <div data-pieces-solution="" style={{ ...carte, display: "flex", flexDirection: "column", gap: 2 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8, paddingBottom: 6 }}>
                    <strong style={{ fontSize: "0.9rem" }}>Les {solution.pieces.length} pièces et leurs réglages</strong>
                    <span style={{ fontSize: "0.75rem", color: "#9a968a" }}>en bleu : ce qui change par rapport à ce que vous portez</span>
                  </div>
                  {solution.pieces.map(({ piece, option }, i) => {
                    const d = details[i]; const analyse = d?.analyse; const plus = d?.plus ?? null;
                    return (
                      <div key={piece.itemInstanceId ?? i} data-piece-ligne={piece.slot} style={{ display: "grid", gridTemplateColumns: "70px minmax(0, 1.2fr) minmax(0, 1fr) minmax(0, 1fr)", gap: 12, padding: "0.7rem 0", borderTop: "1px solid #232733", alignItems: "start" }}>
                        <span style={{ fontSize: "0.76rem", color: "#9a968a", paddingTop: 2 }}>{LIBELLE_SLOT[piece.slot] ?? piece.slot}</span>
                        <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                            <strong data-nom-piece="" style={{ fontSize: "0.82rem", fontWeight: 600 }}>{piece.nom}</strong>
                            {/* FR : ⚠️ CHANGÉ (28/12/2026, C2-9b1) - emplacement sous le nom : « ★ équipée », sinon « Coffre » / « Titan » / « Chasseur » / « Arcaniste » / « Courrier » selon l'origine. / EN: location: "★ equipped" else the origin label. */}
                            <span data-lieu="" style={{ fontSize: "0.75rem", padding: "1px 8px", borderRadius: 999, border: "1px solid #3a3f4b", color: "var(--fa-texte-2)" }}>{piece.equipe ? "★ équipée" : LIBELLE_LIEU[piece.origine ?? ""] ?? "Coffre"}</span>
                            {piece.isExotic && <span style={{ fontSize: "0.75rem", padding: "1px 8px", borderRadius: 999, border: "1px solid #c9a227", color: "#e8c547" }}>exotique</span>}
                          </div>
                          <span style={{ fontSize: "0.75rem", color: "#9a968a" }}>{analyse?.archetype ?? "archétype non lu"}{analyse?.tertiaire ? ` · tertiaire ${LIBELLES_STAT[analyse.tertiaire]}` : ""}</span>
                          <span data-stats-piece="" style={{ fontSize: "0.75rem", color: "var(--fa-texte-2)", lineHeight: 1.5 }}>{ORDRE_STATS.map((k) => `${LIBELLES_STAT[k]} ${option.stats[k]}`).join(" · ")}</span>
                        </div>
                        <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                          <span style={{ fontSize: "0.75rem", color: "#9a968a" }}>Mod de statistique</span>
                          <span data-mod="" style={{ fontSize: "0.8rem", color: option.statistiqueChange ? "#7aa2f7" : "var(--fa-texte)" }}>{option.statistique}</span>
                          {option.statistiqueChange && <span data-mod-avant="" style={{ fontSize: "0.75rem", color: "#9a968a" }}>avant : {option.statistiqueAvant}</span>}
                        </div>
                        <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                          <span style={{ fontSize: "0.75rem", color: "#9a968a" }}>Ajustement</span>
                          <span data-ajustement="" style={{ fontSize: "0.8rem", color: option.ajustementChange ? "#7aa2f7" : "var(--fa-texte)" }}>{plus && <span style={{ color: "#7fd88f" }}>⇅ </span>}{option.ajustement}</span>
                          {option.ajustementChange && <span data-ajustement-avant="" style={{ fontSize: "0.75rem", color: "#9a968a" }}>avant : {option.ajustementAvant}</span>}
                        </div>
                      </div>
                    );
                  })}
                  {/* FR : ⚠️ CHANGÉ (28/12/2026, C2-9b1) - texte retouché (retrait de « Énergie libre »). / EN: reworded (free energy removed). */}
                  <span style={{ fontSize: "0.75rem", color: "#9a968a", borderTop: "1px solid #232733", paddingTop: 8 }}>Énergie : chaque pièce tient dans sa capacité. Les autres mods (Source de Super, Siphon…) ne sont pas touchés.</span>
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
                    <span style={{ fontSize: "0.76rem", color: "#9a968a", paddingBottom: 4 , minHeight: "1.5rem"}}>L'appli ne modifie rien en jeu : cochez au fur et à mesure. Dans cet ordre : d'abord les transferts, puis les équipements, puis les mods.</span>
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

              {/* liste « à chasser » : quand la meilleure solution n'atteint pas tous les objectifs */}
              {meilleure && meilleure.manque > 0 && (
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
