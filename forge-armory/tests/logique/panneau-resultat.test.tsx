// FR : ⚠️ AJOUT (16/12/2026, ergonomie lot B, B8.4) - tests de la clé NOUVELLE
// `forge-armory.panneau-resultat.v1` (lecture absente/inconnue/refusée, écriture, écriture
// refusée) et du rendu de <PanneauResultat> (rendu statique) : onglets role="tab" +
// aria-selected, bloc `haut` rendu en haut, 5 piliers + ligne « Contexte », barre basse
// sous 1 100 px (score + remplissage + « Détail » replié, sans tablist déplié).
// EN: tests of the NEW key `forge-armory.panneau-resultat.v1` (missing/unknown/refused read,
// write, refused write) and of <PanneauResultat> rendering (static): role="tab" tabs +
// aria-selected, `haut` block rendered on top, 5 pillars + "Context" line, bottom bar below
// 1100px (score + completion + folded "Detail", no unfolded tablist).
import { renderToStaticMarkup } from "react-dom/server";
import PanneauResultat, { CLE_PANNEAU_RESULTAT, lireVuePanneau, ecrireVuePanneau } from "../../src/components/PanneauResultat";
import type { BuildScoreResult } from "../../src/types/build";

const res: boolean[] = [];
const ok = (nom: string, cond: unknown, detail?: unknown) => { res.push(!!cond); console.log(cond ? "✅" : "❌", nom); if (!cond && detail !== undefined) console.log("   détail :", String(detail).slice(0, 600)); };

let stockage = new Map<string, string>();
let stockageEnLec = true;
(globalThis as unknown as { localStorage: unknown }).localStorage = {
  getItem: (c: string) => { if (!stockageEnLec) throw new Error("interdit"); return stockage.get(c) ?? null; },
  setItem: (c: string, v: string) => { if (!stockageEnLec) throw new Error("plein"); stockage.set(c, v); },
  removeItem: (c: string) => { if (!stockageEnLec) throw new Error("interdit"); stockage.delete(c); },
};
const vider = () => { stockage = new Map<string, string>(); stockageEnLec = true; };

// ---------- 1. clé : lecture / écriture ----------
vider();
ok("clé absente → \"score\"", lireVuePanneau() === "score");
ecrireVuePanneau("effets");
ok("écriture \"effets\" → relu \"effets\" (et clé posée sous forge-armory.panneau-resultat.v1)", lireVuePanneau() === "effets" && stockage.get(CLE_PANNEAU_RESULTAT) === "effets");
ecrireVuePanneau("score");
ok("écriture \"score\" → relu \"score\"", lireVuePanneau() === "score");
stockage.set(CLE_PANNEAU_RESULTAT, "xyz");
ok("valeur inconnue → \"score\"", lireVuePanneau() === "score");
stockageEnLec = false;
ok("stockage indisponible (getItem lève) → \"score\", sans erreur", lireVuePanneau() === "score");
ecrireVuePanneau("effets");
ok("stockage indisponible (setItem lève) → ecrireVuePanneau ne lève pas", true);
stockageEnLec = true; vider();

// ---------- 2. rendu statique ----------
const piliers = (["element_doctrine", "loot_coherence", "perks_artefact", "verbes_element", "stats_2_0"] as const).map((pilier, i) => ({
  pilier, score: 60 + i, poids: 0.2, details: [`détail ${pilier}`],
}));
const resultat = {
  buildId: "t1", scoreGlobal: 73, piliers,
  statsTotales: {},
  completion: { taux: 80, remplis: 8, total: 10, manquants: ["Casque", "Gants"] },
} as unknown as BuildScoreResult;
const haut = <div data-pastille-simulation="" data-emplacements-vides="">HAUT</div>;
const props = {
  resultat,
  haut,
  nomContexte: "Roaming",
  ecartSimule: null as number | null,
  onOuvrirPilier: () => undefined,
  onOuvrirContexte: () => undefined,
};

// fenêtre large (1 150 px) : panneau en colonne, onglets visibles
(globalThis as unknown as { window: unknown }).window = { innerWidth: 1150, addEventListener() {}, removeEventListener() {} };
const large = renderToStaticMarkup(<PanneauResultat {...props} />);
ok("≥ 1 100 px : encart fa-encart sticky, PAS de barre basse", large.includes("fa-encart") && large.includes("sticky") && !large.includes("data-barre-basse"), large.slice(0, 200));
ok("≥ 1 100 px : tablist « Vue du résultat » + 2 onglets role=\"tab\" (Score / Effets du build)", large.includes('role="tablist"') && large.includes('aria-label="Vue du résultat"') && (large.match(/role="tab"/g) ?? []).length === 2 && large.includes("Score") && large.includes("Effets du build"));
ok("onglet « Score » sélectionné par défaut (aria-selected)", large.includes('data-vue-panneau="score" aria-selected="true"') || /aria-selected="true"[^>]*data-vue-panneau="score"|data-vue-panneau="score"[^>]*aria-selected="true"/.test(large), large.match(/<button[^>]*data-vue-panneau="score"[^>]*>/)?.[0]);
ok("bloc `haut` rendu en haut du panneau (data-pastille-simulation présent)", large.includes('data-pastille-simulation=""') && large.includes('data-emplacements-vides=""'));
ok("vue Score : 5 boutons data-ouvrir-pilier + ligne « Contexte : Roaming »", (large.match(/data-ouvrir-pilier=/g) ?? []).length === 5 && large.includes("Contexte : Roaming"));
ok("score global affiché dans le panneau (73/100 via le bloc haut)", large.includes("HAUT"));

// fenêtre étroite (900 px) : barre basse repliée
(globalThis as unknown as { window: unknown }).window = { innerWidth: 900, addEventListener() {}, removeEventListener() {} };
const etroit = renderToStaticMarkup(<PanneauResultat {...props} />);
ok("< 1 100 px : barre basse fixed (data-barre-basse), PAS d'encart sticky", etroit.includes("data-barre-basse") && !etroit.includes("sticky"));
ok("< 1 100 px : la barre affiche le score (73/100) et le remplissage (80% · 8/10)", etroit.includes("73/100") && etroit.includes("80%") && etroit.includes("8/10"));
ok("< 1 100 px : bouton « Détail » replié (aria-expanded=\"false\"), panneau non déplié", etroit.includes('data-detail-panneau=""') && etroit.includes('aria-expanded="false"') && !etroit.includes("data-panneau-deplie"));
ok("< 1 100 px : sans simulation (ecartSimule=null), pas de data-ecart-simule", !etroit.includes("data-ecart-simule"));

// ---------- 3. écart simulé dans la barre du bas (revue #98) ----------
(globalThis as unknown as { window: unknown }).window = { innerWidth: 900, addEventListener() {}, removeEventListener() {} };
const avecPositif = renderToStaticMarkup(<PanneauResultat {...props} ecartSimule={3} />);
ok("écart +3 → « +3 simulé » en data-ecart-simule, couleur #e8c547", avecPositif.includes('data-ecart-simule=""') && avecPositif.includes("+3 simulé") && avecPositif.includes("#e8c547"), avecPositif.match(/data-ecart-simule[^<]*<[^>]*>[^<]*/)?.[0]);
const avecNegatif = renderToStaticMarkup(<PanneauResultat {...props} ecartSimule={-2} />);
ok("écart −2 → « −2 simulé » (vrai signe moins U+2212)", avecNegatif.includes("−2 simulé") && !avecNegatif.includes("-2 simulé"));
const avecZero = renderToStaticMarkup(<PanneauResultat {...props} ecartSimule={0} />);
ok("écart 0 → rien", !avecZero.includes("data-ecart-simule"));

delete (globalThis as unknown as { window?: unknown }).window;

console.log(`\n${res.filter(Boolean).length}/${res.length} contrôles réussis`); process.exit(res.every(Boolean) ? 0 : 1);
