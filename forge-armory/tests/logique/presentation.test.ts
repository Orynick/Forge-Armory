// FR : ⚠️ AJOUT (30/12/2026, ergonomie lot C3, C3-4) - règles de lancement, stockage protégé, détection P3 et Article X.
// EN: ADDED - launch rules, protected storage, P3 detection and Article X.
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { CLE_PRESENTATION, estDejaUtilisateur, ecrireEtatPresentation, lireEtatPresentation, quoiAfficher, versionCourte, type EtatPresentation } from "../../src/lib/presentation";

const res: boolean[] = [];
const ok = (nom: string, cond: unknown, detail?: unknown) => { res.push(!!cond); console.log(cond ? "✅" : "❌", nom); if (!cond && detail !== undefined) console.log("   détail :", JSON.stringify(detail)); };

class StockageMemoire implements Storage {
  private valeurs = new Map<string, string>();
  get length(): number { return this.valeurs.size; }
  clear(): void { this.valeurs.clear(); }
  getItem(cle: string): string | null { return this.valeurs.get(cle) ?? null; }
  key(index: number): string | null { return [...this.valeurs.keys()][index] ?? null; }
  removeItem(cle: string): void { this.valeurs.delete(cle); }
  setItem(cle: string, valeur: string): void { this.valeurs.set(cle, valeur); }
}
const installer = (stockage: Storage) => { (globalThis as unknown as { localStorage: Storage }).localStorage = stockage; };

ok("versionCourte retire le suffixe de préversion et conserve une version stable", versionCourte("0.13.0-provisoire") === "0.13.0" && versionCourte("0.13.0") === "0.13.0");
ok("règle 1 : nouvel utilisateur sans état → présentation", quoiAfficher(null, "0.13.0-provisoire", false, false) === "presentation");
ok("règle 2 : utilisateur existant sans état → nouveautés seulement si une section existe", quoiAfficher(null, "0.13.0", true, true) === "nouveautes" && quoiAfficher(null, "0.13.0", true, false) === "rien");
ok("règle 3 : nePlusAfficher faux → présentation, même avec une section", quoiAfficher({ nePlusAfficher: false, versionVue: "0.13.0" }, "0.13.0", true, true) === "presentation" && quoiAfficher({ nePlusAfficher: false, versionVue: "0.12.0" }, "0.13.0", true, false) === "presentation");
ok("règle 4 : ancienne version avec section → nouveautés ; sans section → rien", quoiAfficher({ nePlusAfficher: true, versionVue: "0.12.0" }, "0.13.0-provisoire", true, true) === "nouveautes" && quoiAfficher({ nePlusAfficher: true, versionVue: "0.12.0" }, "0.13.0-provisoire", true, false) === "rien");
ok("règle 5 : version déjà vue → rien ; versionVue null avec section → nouveautés", quoiAfficher({ nePlusAfficher: true, versionVue: "0.13.0" }, "0.13.0-provisoire", true, true) === "rien" && quoiAfficher({ nePlusAfficher: true, versionVue: null }, "0.13.0", true, true) === "nouveautes");

let memoire = new StockageMemoire();
installer(memoire);
ok("lireEtatPresentation : clé absente → null", lireEtatPresentation() === null);
memoire.setItem(CLE_PRESENTATION, "{illisible");
ok("lireEtatPresentation : JSON illisible → null", lireEtatPresentation() === null);
for (const brut of ["null", "[]", '{"nePlusAfficher":"oui","versionVue":"0.13.0"}', '{"nePlusAfficher":true,"versionVue":13}', '{"nePlusAfficher":true}']) {
  memoire.setItem(CLE_PRESENTATION, brut);
  ok(`lireEtatPresentation : types invalides → null (${brut})`, lireEtatPresentation() === null);
}
const etat: EtatPresentation = { nePlusAfficher: false, versionVue: "0.12.0" };
memoire.setItem(CLE_PRESENTATION, JSON.stringify(etat));
ok("lireEtatPresentation : état valide relu avec ses deux champs", JSON.stringify(lireEtatPresentation()) === JSON.stringify(etat));
installer({ getItem: () => { throw new Error("refusé"); } } as Storage);
ok("lireEtatPresentation : stockage qui lève → null", lireEtatPresentation() === null);

memoire = new StockageMemoire();
installer(memoire);
ecrireEtatPresentation(etat);
ok("ecrireEtatPresentation : écrit l'état JSON sous l'unique clé", memoire.getItem(CLE_PRESENTATION) === JSON.stringify(etat));
installer({ setItem: () => { throw new Error("plein"); } } as Storage);
ok("ecrireEtatPresentation : stockage qui lève → ignoré sans erreur", (() => { try { ecrireEtatPresentation(etat); return true; } catch { return false; } })());

ok("estDejaUtilisateur : stockage vide → faux", estDejaUtilisateur(new StockageMemoire()) === false);
const seulementPresentation = new StockageMemoire();
seulementPresentation.setItem(CLE_PRESENTATION, JSON.stringify(etat));
ok("estDejaUtilisateur : seulement la clé de présentation → faux (P3)", estDejaUtilisateur(seulementPresentation) === false);
const souhaits = new StockageMemoire(); souhaits.setItem("forge-armory.souhaits.v1", "[]");
ok("estDejaUtilisateur : clé forge-armory.souhaits.v1 → vrai", estDejaUtilisateur(souhaits));
const ancien = new StockageMemoire(); ancien.setItem("d2-build-analyzer.loadouts.v1", "[]");
ok("estDejaUtilisateur : clé d2-build-analyzer… → vrai", estDejaUtilisateur(ancien));
const sansRapport = new StockageMemoire(); sansRapport.setItem("autre.cle", "x");
ok("estDejaUtilisateur : clé sans préfixe métier → faux", !estDejaUtilisateur(sansRapport));
ok("estDejaUtilisateur : stockage qui lève → faux", !estDejaUtilisateur({ get length(): number { throw new Error("refusé"); } } as Storage));

function fichiersSrc(dossier: string): string[] {
  return readdirSync(dossier, { withFileTypes: true }).flatMap((entree) => {
    const chemin = join(dossier, entree.name);
    return entree.isDirectory() ? fichiersSrc(chemin) : /\.tsx?$/.test(entree.name) ? [chemin] : [];
  });
}
const extraireCles = (sources: string[]) => [...new Set(sources.flatMap((source) => source.match(/(?:forge-armory|d2-build-analyzer)\.[A-Za-z0-9._-]+\.v[0-9]+/g) ?? []))].sort();
const sourcesActuelles = fichiersSrc("src").map((chemin) => readFileSync(chemin, "utf-8"));
const clesActuelles = extraireCles(sourcesActuelles);
const clesBase: string[] = JSON.parse(readFileSync("tests/logique/instantanes/cles-stockage-8de39e2.json", "utf-8"));
const ajouts = clesActuelles.filter((cle) => !clesBase.includes(cle));
const retraits = clesBase.filter((cle) => !clesActuelles.includes(cle));
ok("Article X : depuis 8de39e2, seule clé nouvelle = forge-armory.presentation.v1, aucune clé existante retirée", ajouts.length === 1 && ajouts[0] === CLE_PRESENTATION && retraits.length === 0, { ajouts, retraits });

console.log(`\n${res.filter(Boolean).length}/${res.length} contrôles réussis`);
process.exit(res.every(Boolean) ? 0 : 1);
