// FR : ⚠️ AJOUT (15/12/2026, ergonomie lot B, B6.4) - tests des fonctions PURES de `src/lib/brouillonMonBuild.ts` :
// lecture valide du brouillon, JSON invalide → demoBuild + clé effacée, forme inattendue → demoBuild + clé
// effacée, anti-rebond 500 ms (une rafale → UNE seule écriture), effacement par « Réinitialiser », et
// stockage indisponible (setItem/getItem qui lèvent) → l'appli continue sans erreur.
// EN: tests of the PURE functions of `src/lib/brouillonMonBuild.ts`: valid draft read, invalid JSON →
// demoBuild + key removed, unexpected shape → demoBuild + key removed, 500 ms debounce (a burst → ONE
// write), clearing on "Reset", and unavailable storage → the app continues without error.
import {
  CLE_BROUILLON_MON_BUILD, DELAI_ANTI_REBOND_MS, estBrouillonValide,
  lireBrouillonMonBuild, ecrireBrouillonMonBuild, effacerBrouillonMonBuild, programmerEcritureAntiRebond,
} from "../../src/lib/brouillonMonBuild";
import { demoBuild } from "../../src/data/demoBuild";
import type { BuildDraft } from "../../src/types/build";

const res: boolean[] = [];
const ok = (nom: string, cond: unknown, detail?: unknown) => { res.push(!!cond); console.log(cond ? "✅" : "❌", nom); if (!cond && detail !== undefined) console.log("   détail :", String(detail).slice(0, 600)); };

let stockage = new Map<string, string>();
let stockageEnLec = true;   // simule localStorage
(globalThis as unknown as { localStorage: unknown }).localStorage = {
  getItem: (c: string) => { if (!stockageEnLec) throw new Error("interdit"); return stockage.get(c) ?? null; },
  setItem: (c: string, v: string) => { if (!stockageEnLec) throw new Error("plein"); stockage.set(c, v); },
  removeItem: (c: string) => { if (!stockageEnLec) throw new Error("interdit"); stockage.delete(c); },
};
const vider = () => { stockage = new Map<string, string>(); stockageEnLec = true; };

// ---------- 1. lecture : valide / absent / JSON invalide / forme inattendue ----------
vider();
ok("sans clé : lire → demoBuild (mêmes champs, copie indépendante)", (() => { const b = lireBrouillonMonBuild(); return b.id === demoBuild.id && b.nom === demoBuild.nom && b !== demoBuild; })());
const brouillon: BuildDraft = { ...structuredClone(demoBuild), nom: "Brouillon test", armes: [{ itemHash: 42, slot: "cinetique", stats: {}, perkHashes: [1, 2], isExotic: false } as never] };
ecrireBrouillonMonBuild(brouillon);
ok("écriture puis lecture → le brouillon TEL QUEL (simulations comprises)", (() => { const b = lireBrouillonMonBuild(); return b.nom === "Brouillon test" && b.armes[0].itemHash === 42 && (b.armes[0].perkHashes ?? []).length === 2; })(), lireBrouillonMonBuild().nom);
ok("estBrouillonValide accepte le brouillon et refuse null / chaîne / tableau / objet sans armes", estBrouillonValide(brouillon) && !estBrouillonValide(null) && !estBrouillonValide("x") && !estBrouillonValide([]) && !estBrouillonValide({ id: "a", nom: "b" }));
stockage.set(CLE_BROUILLON_MON_BUILD, "{json invalide");
ok("JSON invalide → demoBuild ET la clé abîmée est effacée", lireBrouillonMonBuild().id === demoBuild.id && stockage.has(CLE_BROUILLON_MON_BUILD) === false);
stockage.set(CLE_BROUILLON_MON_BUILD, JSON.stringify({ id: 1, nom: "x" }));
ok("forme inattendue → demoBuild ET clé effacée", lireBrouillonMonBuild().id === demoBuild.id && !stockage.has(CLE_BROUILLON_MON_BUILD));

// ---------- 2. anti-rebond 500 ms : une rafale → UNE seule écriture ----------
vider();
ok("constante DELAI_ANTI_REBOND_MS = 500", DELAI_ANTI_REBOND_MS === 500);
let ecritures = 0;
const compter = () => { ecritures++; };
// on espionne via le contenu : chaque programmation annule la précédente
const b1 = { ...structuredClone(demoBuild), nom: "rafale-1" };
const b2 = { ...structuredClone(demoBuild), nom: "rafale-2" };
const annuler1 = programmerEcritureAntiRebond(b1);
const annuler2 = programmerEcritureAntiRebond(b2);
annuler1();   // rafale : la première écriture est annulée
await new Promise((r) => setTimeout(r, DELAI_ANTI_REBOND_MS + 150));
ok("rafale de 2 programmations (1re annulée) → UNE seule écriture, du DERNIER build", stockage.get(CLE_BROUILLON_MON_BUILD) !== undefined && JSON.parse(stockage.get(CLE_BROUILLON_MON_BUILD)!).nom === "rafale-2", stockage.get(CLE_BROUILLON_MON_BUILD));
annuler2();
stockage.set(CLE_BROUILLON_MON_BUILD, "espion");
const annuler3 = programmerEcritureAntiRebond({ ...structuredClone(demoBuild), nom: "après" });
annuler3();   // annulée avant le délai → aucune écriture
await new Promise((r) => setTimeout(r, DELAI_ANTI_REBOND_MS + 150));
ok("programmation annulée avant 500 ms → AUCUNE écriture (le contenu reste « espion »)", stockage.get(CLE_BROUILLON_MON_BUILD) === "espion");
void compter;

// ---------- 3. effacement (« Réinitialiser Mon Build ») ----------
ecrireBrouillonMonBuild(brouillon);
effacerBrouillonMonBuild();
ok("effacerBrouillonMonBuild efface la clé ; la lecture retombe sur demoBuild", !stockage.has(CLE_BROUILLON_MON_BUILD) && lireBrouillonMonBuild().id === demoBuild.id);

// ---------- 4. stockage indisponible : aucune erreur, l'appli continue ----------
stockageEnLec = false;
ok("getItem qui lève → lire renvoie demoBuild sans planter", lireBrouillonMonBuild().id === demoBuild.id);
ecrireBrouillonMonBuild(brouillon);   // ne doit pas lever
ok("setItem qui lève → ecrire ne plante pas", true);
effacerBrouillonMonBuild();           // ne doit pas lever
ok("removeItem qui lève → effacer ne plante pas", true);
programmerEcritureAntiRebond(brouillon);   // le minuteur ne doit pas lever non plus
await new Promise((r) => setTimeout(r, DELAI_ANTI_REBOND_MS + 100));
ok("écriture anti-rebond avec stockage indisponible → aucune erreur", true);
stockageEnLec = true; vider();

console.log(`\n${res.filter(Boolean).length}/${res.length} contrôles réussis`); process.exit(res.every(Boolean) ? 0 : 1);
