// FR : ⚠️ AJOUT (19/12/2026, ergonomie lot C1, sous-lot C1-2) - tests de `obtenirIconesPerksArme` / `obtenirPerksArmeNommes` (`src/lib/manifest/doctrine.ts`), critère 12 de la spec C1 : `IconesPerksArme` gagne un champ `perks` (même ordre et même longueur que `colonnes`, chaque entrée `{ hash, nom, description, icone }` avec `perks[i].icone === colonnes[i]`) et `origine` gagne `hash` — pour que les icônes de Mon Build / Mon Inventaire puissent ouvrir l'infobulle de perk (endroits 4, 5 et 7). `colonnes` (tableau d'URL) doit rester STRICTEMENT inchangé (Article X : fiche du build et exports n'y touchent pas). Écrit AVANT le code (Article III) : rouge tant que T02 n'est pas fait ; les contrôles lisent `perks` via des replis pour s'exécuter tous sans planter.
// EN: ⚠️ ADDED (2026-12-19, ergonomics lot C1, sub-lot C1-2) - tests of `obtenirIconesPerksArme` / `obtenirPerksArmeNommes`, criterion 12: `perks` field (same order/length as `colonnes`, `perks[i].icone === colonnes[i]`) and `origine.hash` — so Mon Build / Inventory icons can open the perk tooltip (places 4, 5, 7). `colonnes` (URL array) must stay strictly unchanged (Article X). Written BEFORE the code (Article III): red until T02 lands; controls read `perks` via fallbacks so they all run without crashing.
import { obtenirIconesPerksArme, obtenirPerksArmeNommes } from "../../src/lib/manifest/doctrine";
import { creerFausseDb, manifestArmesDeTest, ajouterArmeRevisionAPaliers } from "./fixtures/fauxManifest";

const res: boolean[] = [];
const ok = (nom: string, cond: unknown, detail?: unknown) => { res.push(!!cond); console.log(cond ? "✅" : "❌", nom); if (!cond && detail !== undefined) console.log("   détail :", JSON.stringify(detail).slice(0, 500)); };

interface PerkLu { hash?: number; nom?: string; description?: string; icone?: string }
interface ResultatLu { colonnes: string[]; perks?: PerkLu[]; origine?: (PerkLu & { hash?: number }) | undefined }
const lire = (hashes: number[], maximum = 5): ResultatLu => obtenirIconesPerksArme(db as never, hashes, maximum) as unknown as ResultatLu;

const { db } = creerFausseDb(ajouterArmeRevisionAPaliers(manifestArmesDeTest()));
// Perks de colonnes avec descriptions (fixtures `ajouterArmeRevisionAPaliers`) + une particularité d'origine (6951).
const HASHES = [6901, 6911, 6921, 6931, 6951];
const URLS_ATTENDUES = ["Canon-X", "Chargeur-X", "Trait-P", "Crosse-de-contrepoids"].map((n) => `https://www.bungie.net/icons/${n}.png`);

// ---------- critère 12 : perks aligné sur colonnes ----------
const r = lire(HASHES);
const P = r.perks ?? [];
ok("perks existe et a la MÊME longueur que colonnes", Array.isArray(r.perks) && P.length === r.colonnes.length, { perks: Array.isArray(r.perks) ? P.length : "absent", colonnes: r.colonnes.length });
ok("même ordre : perks[i].icone === colonnes[i] pour chaque i", P.length === r.colonnes.length && P.every((p, i) => p.icone === r.colonnes[i]), P.map((p, i) => [p.icone, r.colonnes[i]]));
ok("ordre des hashes conservé (6901, 6911, 6921, 6931 — l'origine 6951 n'est PAS dans perks)", JSON.stringify(P.map((p) => p.hash)) === JSON.stringify([6901, 6911, 6921, 6931]), P.map((p) => p.hash));
ok("chaque entrée de perks porte hash, nom, description, icone", P.length > 0 && P.every((p) => typeof p.hash === "number" && !!p.nom && typeof p.description === "string" && !!p.icone), P[0]);
ok("nom et description du Manifest sont portés (« Canon X » / « Un canon X. »)", P[0]?.nom === "Canon X" && P[0]?.description === "Un canon X." && P[1]?.description === "Un chargeur X.", P.slice(0, 2));

// ---------- critère 12 / Article X : colonnes (URLs) STRICTEMENT inchangé ----------
ok("colonnes (URLs) identique à avant sur les mêmes données", JSON.stringify(r.colonnes) === JSON.stringify(URLS_ATTENDUES), r.colonnes);

// ---------- origine gagne hash ----------
ok("origine.hash présent (6951) avec nom, description et icone inchangés", r.origine?.hash === 6951 && r.origine?.nom === "Particularité X" && r.origine?.description === "Origine X." && r.origine?.icone === "https://www.bungie.net/icons/Particularit-X.png", r.origine);
ok("sans particularité d'origine dans les hashes : origine absente, perks toujours aligné", (() => { const s = lire([6901, 6911]); const sp = s.perks ?? []; return s.origine === undefined && sp.length === s.colonnes.length && sp[0]?.hash === 6901; })());

// ---------- limite `maximum` respectée par les deux tableaux ----------
ok("maximum = 2 : colonnes ET perks tronqués à 2, toujours alignés", (() => { const m = lire(HASHES, 2); const mp = m.perks ?? []; return m.colonnes.length === 2 && mp.length === 2 && mp.every((p, i) => p.icone === m.colonnes[i]); })());

// ---------- cache : la nouvelle forme y est stockée ----------
ok("cache : un second appel rend la même forme enrichie (même objet)", (() => { const a = obtenirIconesPerksArme(db as never, HASHES, 5); const b = lire(HASHES); return a === (b as unknown) && Array.isArray(b.perks) && (b.perks?.length ?? 0) === b.colonnes.length; })());

// ---------- obtenirPerksArmeNommes : enrichissement additif ----------
ok("obtenirPerksArmeNommes : colonnes enrichies (hash + description EN PLUS de nom + icone), origine avec hash", (() => { const n = obtenirPerksArmeNommes(db as never, HASHES, 5) as unknown as { colonnes: PerkLu[]; origine?: PerkLu }; return n.colonnes[0]?.hash === 6901 && n.colonnes[0]?.nom === "Canon X" && n.colonnes[0]?.description === "Un canon X." && !!n.colonnes[0]?.icone && n.origine?.hash === 6951; })(), obtenirPerksArmeNommes(db as never, HASHES, 5));

console.log(`\n${res.filter(Boolean).length}/${res.length} contrôles réussis`);
process.exit(res.every(Boolean) ? 0 : 1);
