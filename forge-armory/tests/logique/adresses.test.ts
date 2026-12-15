// FR : ⚠️ AJOUT (15/12/2026, ergonomie lot B, B6.4) - tests des fonctions PURES de `src/lib/adresses.ts` :
// aller-retour vue ↔ chemin pour TOUTES les vues et rubriques, « /compte » seul, chemin inconnu → « / »,
// valeurs legacy « carriere »/« accomplissements », et le filtre de sécurité du retour après connexion
// (B6.3 : « //site.com », « https://… », « /\\x », « /inconnu », chemin externe → « / » ; chemins internes
// connus acceptés ; preleverCheminRetour efface la clé).
// EN: tests of the PURE functions of `src/lib/adresses.ts`: round-trip view ↔ path for all views and
// rubrics, bare "/compte", unknown path → "/", legacy values, and the post-login return security filter.
import {
  cheminDeVue, vueDeChemin, estCheminConnu, cheminRetourSecurise,
  CLE_RETOUR_CONNEXION, memoriserCheminRetour, effacerCheminRetour, preleverCheminRetour,
} from "../../src/lib/adresses";
import type { VueApp } from "../../src/components/SelecteurVues";
import type { RubriqueCompte } from "../../src/components/PageCompte";

const res: boolean[] = [];
const ok = (nom: string, cond: unknown, detail?: unknown) => { res.push(!!cond); console.log(cond ? "✅" : "❌", nom); if (!cond && detail !== undefined) console.log("   détail :", String(detail).slice(0, 600)); };

// ---------- 1. table exacte vue → chemin ----------
ok("analyseur → « / »", cheminDeVue("analyseur") === "/");
ok("loadouts → « /load-outs »", cheminDeVue("loadouts") === "/load-outs");
ok("forge → « /forge »", cheminDeVue("forge") === "/forge");
ok("bibliotheque → « /legendarium »", cheminDeVue("bibliotheque") === "/legendarium");
ok("optimiseur → « /optimiseur »", cheminDeVue("optimiseur") === "/optimiseur");
ok("compte sans rubrique → « /compte/carriere »", cheminDeVue("compte") === "/compte/carriere");
ok("compte carriere → « /compte/carriere »", cheminDeVue("compte", "carriere") === "/compte/carriere");
ok("compte accomplissements → « /compte/accomplissements »", cheminDeVue("compte", "accomplissements") === "/compte/accomplissements");
ok("compte connexion → « /compte/connexion »", cheminDeVue("compte", "connexion") === "/compte/connexion");
ok("legacy « carriere » → « /compte/carriere »", cheminDeVue("carriere") === "/compte/carriere");
ok("legacy « accomplissements » → « /compte/accomplissements »", cheminDeVue("accomplissements") === "/compte/accomplissements");

// ---------- 2. chemin → vue (aller-retour) ----------
const vues: VueApp[] = ["analyseur", "loadouts", "forge", "bibliotheque", "compte", "optimiseur"];
ok("aller-retour vue → chemin → vue pour TOUTES les vues", vues.every((v) => vueDeChemin(cheminDeVue(v)).vue === v), vues.map((v) => [v, cheminDeVue(v), vueDeChemin(cheminDeVue(v))]));
const rubriques: RubriqueCompte[] = ["carriere", "accomplissements", "connexion"];
ok("aller-retour rubrique → chemin → { compte, rubrique } pour les 3 rubriques", rubriques.every((r) => { const d = vueDeChemin(cheminDeVue("compte", r)); return d.vue === "compte" && d.rubrique === r; }), rubriques.map((r) => [r, cheminDeVue("compte", r), vueDeChemin(cheminDeVue("compte", r))]));
ok("« /compte » seul → { compte, carriere }", (() => { const d = vueDeChemin("/compte"); return d.vue === "compte" && d.rubrique === "carriere"; })(), vueDeChemin("/compte"));
ok("chemin inconnu → « / » (vue analyseur)", vueDeChemin("/inconnu").vue === "analyseur" && vueDeChemin("/compte/inconnu").vue === "analyseur" && vueDeChemin("").vue === "analyseur", [vueDeChemin("/inconnu"), vueDeChemin("/compte/inconnu")]);
ok("chemin avec slash final toléré (« /forge/ » → forge)", vueDeChemin("/forge/").vue === "forge");

// ---------- 3. filtre de sécurité du retour après connexion (B6.3) ----------
ok("« //site.com » → « / » (pas de protocole implicite)", cheminRetourSecurise("//site.com") === "/");
ok("« https://evil.com » → « / » (contient « : »)", cheminRetourSecurise("https://evil.com") === "/");
ok("« /\\x » → « / » (contient « \\ »)", cheminRetourSecurise("/\\x") === "/");
ok("« /inconnu » → « / » (pas dans la table)", cheminRetourSecurise("/inconnu") === "/");
ok("« javascript:alert(1) » → « / »", cheminRetourSecurise("javascript:alert(1)") === "/");
ok("null / vide / non-string → « / »", cheminRetourSecurise(null) === "/" && cheminRetourSecurise("") === "/");
ok("chemins internes connus acceptés tels quels", ["/", "/load-outs", "/forge", "/legendarium", "/compte", "/compte/carriere", "/compte/accomplissements", "/compte/connexion", "/optimiseur"].every((c) => cheminRetourSecurise(c) === c && estCheminConnu(c)));

// ---------- 4. sessionStorage : mémoriser / prélever (efface la clé) / effacer ----------
const session = new Map<string, string>();
(globalThis as unknown as { sessionStorage: unknown }).sessionStorage = {
  getItem: (c: string) => session.get(c) ?? null,
  setItem: (c: string, v: string) => void session.set(c, v),
  removeItem: (c: string) => void session.delete(c),
};
ok("sans clé mémorisée, preleverCheminRetour() → « / »", preleverCheminRetour() === "/" && session.has(CLE_RETOUR_CONNEXION) === false);
memoriserCheminRetour("/compte/connexion");
ok("memoriserCheminRetour écrit la clé", session.get(CLE_RETOUR_CONNEXION) === "/compte/connexion");
ok("preleverCheminRetour() renvoie le chemin ET efface la clé", preleverCheminRetour() === "/compte/connexion" && session.has(CLE_RETOUR_CONNEXION) === false);
memoriserCheminRetour("//evil.com");
ok("clé mémorisée dangereuse → prelever renvoie « / » et efface quand même", preleverCheminRetour() === "/" && session.has(CLE_RETOUR_CONNEXION) === false);
memoriserCheminRetour("/forge"); effacerCheminRetour();
ok("effacerCheminRetour efface la clé", session.has(CLE_RETOUR_CONNEXION) === false);

console.log(`\n${res.filter(Boolean).length}/${res.length} contrôles réussis`); process.exit(res.every(Boolean) ? 0 : 1);
