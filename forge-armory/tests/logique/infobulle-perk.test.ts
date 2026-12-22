// FR : ⚠️ AJOUT (19/12/2026, ergonomie lot C1, sous-lot C1-1) - tests de la fonction pure `ceQuiChangeAmelioree` (`src/lib/manifest/perksAmeliores.ts`) : les phrases de la description AMÉLIORÉE absentes de la description de base, affichées dans la rubrique « Version améliorée » de l'infobulle de perk (spec C1 §2.1 point 3, critère 11). Découpe sur « . », « ! », « ? », « ; » SUIVIS d'un espace ou d'une fin de ligne ; comparaison après `trim` ; ordre conservé.
// EN: ⚠️ ADDED (2026-12-19, ergonomics lot C1, sub-lot C1-1) - tests of the pure function `ceQuiChangeAmelioree`: sentences of the ENHANCED description absent from the base description, shown in the "Enhanced version" section of the perk tooltip (spec C1 §2.1 point 3, criterion 11).
import { readFileSync } from "node:fs";
import { ceQuiChangeAmelioree } from "../../src/lib/manifest/perksAmeliores";

const res: boolean[] = [];
const ok = (nom: string, cond: unknown, detail?: unknown) => { res.push(!!cond); console.log(cond ? "✅" : "❌", nom); if (!cond && detail !== undefined) console.log("   détail :", JSON.stringify(detail).slice(0, 500)); };

// ---------- phrases ajoutées SEULES (critère 11) ----------
ok("phrases ajoutées seules : seule la phrase nouvelle est rendue", JSON.stringify(ceQuiChangeAmelioree("Un canon X.", "Un canon X. Duration increased.")) === JSON.stringify(["Duration increased."]));
ok("plusieurs phrases ajoutées : toutes rendues", JSON.stringify(ceQuiChangeAmelioree("Effet P.", "Effet P. Renforcé. Durée augmentée.")) === JSON.stringify(["Renforcé.", "Durée augmentée."]));
ok("base vide : tout le texte amélioré est rendu", JSON.stringify(ceQuiChangeAmelioree("", "Quelque chose.")) === JSON.stringify(["Quelque chose."]));

// ---------- texte identique → vide (critère 11) ----------
ok("texte identique → tableau vide (la bulle affichera « Même texte… »)", ceQuiChangeAmelioree("Effet P.", "Effet P.").length === 0);
ok("améliorée vide → tableau vide", ceQuiChangeAmelioree("Effet P.", "").length === 0);
ok("une phrase MODIFIÉE est rendue ENTIÈRE (comparaison phrase par phrase, sans interprétation)", JSON.stringify(ceQuiChangeAmelioree("Un canon X.", "Un canon X, version améliorée.")) === JSON.stringify(["Un canon X, version améliorée."]));

// ---------- ordre conservé (critère 11) ----------
ok("ordre conservé : les phrases nouvelles gardent leur position relative", JSON.stringify(ceQuiChangeAmelioree("B.", "C. B. A.")) === JSON.stringify(["C.", "A."]));

// ---------- espaces de fin ignorés (critère 11) ----------
ok("espaces de fin ignorés : « Effet P. » et « Effet P.  » sont identiques", ceQuiChangeAmelioree("Effet P.  ", "Effet P.").length === 0 && ceQuiChangeAmelioree("Effet P.", "Effet P.  ").length === 0);
ok("espaces multiples entre phrases ignorés", ceQuiChangeAmelioree("Un.  Deux.", "Un. Deux.").length === 0);
ok("sauts de ligne entre phrases ignorés (fin de ligne = séparateur)", ceQuiChangeAmelioree("Un.\nDeux.", "Un. Deux.").length === 0);

// ---------- découpe : « . », « ! », « ? », « ; » suivis d'un espace ou d'une fin de ligne ----------
ok("« ! » et « ? » suivies d'un espace découpent", JSON.stringify(ceQuiChangeAmelioree("Attention !", "Attention ! Velocité ? Puissance.")) === JSON.stringify(["Velocité ?", "Puissance."]));
ok("« ; » suivi d'un espace découpe", JSON.stringify(ceQuiChangeAmelioree("Base.", "Base. Puissance ; contrôle.")) === JSON.stringify(["Puissance ;", "contrôle."]));
ok("une ponctuation SANS espace derrière ne découpe PAS (« d2clarity.com » reste une seule phrase)", JSON.stringify(ceQuiChangeAmelioree("Voir d2clarity.com.", "Voir d2clarity.com. Nouvelle phrase.")) === JSON.stringify(["Nouvelle phrase."]));
ok("un point en fin de texte découpe (fin de ligne)", JSON.stringify(ceQuiChangeAmelioree("Fin.", "Fin. Suite")) === JSON.stringify(["Suite"]));

const sourceInfobulle = readFileSync("src/components/InfobullePerk.tsx", "utf-8");
const corpsInfobullePerk = sourceInfobulle.split("export default function InfobullePerk")[1] ?? "";
ok("C1-8 : le corps d'InfobullePerk ne contient aucun crochet React", !/\buse[A-Z][A-Za-z0-9]*\s*\(/.test(corpsInfobullePerk));

console.log(`\n${res.filter(Boolean).length}/${res.length} contrôles réussis`);
process.exit(res.every(Boolean) ? 0 : 1);
