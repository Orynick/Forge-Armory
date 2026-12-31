// FR : ⚠️ AJOUT (30/12/2026, ergonomie lot C3, C3-4) - extraction des sections de version du CHANGELOG, sans modifier le moteur existant (P1).
// EN: ADDED - extraction of version sections from the CHANGELOG, without changing the existing engine (P1).
import { readFileSync } from "node:fs";
import { sectionChangelog } from "../../src/lib/aide/nouveautes";

const res: boolean[] = [];
const ok = (nom: string, cond: unknown, detail?: unknown) => { res.push(!!cond); console.log(cond ? "✅" : "❌", nom); if (!cond && detail !== undefined) console.log("   détail :", JSON.stringify(detail)); };

const contenu = `# Changelog

## v0.12.0 — 30/11/2026

**Ancienne version**

- Ancienne puce.

## v0.13.0 — 31/12/2026

**Forge : un seul explorateur**

- Première nouveauté.
- Deuxième nouveauté.
`;
ok("section trouvée, titre retiré et espaces de début/fin retirés, intertitres en gras P1 conservés", sectionChangelog(contenu, "0.13.0") === "**Forge : un seul explorateur**\n\n- Première nouveauté.\n- Deuxième nouveauté.", sectionChangelog(contenu, "0.13.0"));
ok("« v0.13.0 » ne trouve pas « v0.13.01 »", sectionChangelog("## v0.13.01\n\n- Ne pas prendre.", "0.13.0") === null);
ok("titre avec « — 31/12/2026 » accepté", sectionChangelog(contenu, "0.13.0")?.includes("Première nouveauté") === true);
ok("dernière section du fichier lue jusqu'à la fin", sectionChangelog("## v0.13.0\n\n- Dernière.", "0.13.0") === "- Dernière.");
ok("titre seul en fin de ligne accepté", sectionChangelog("## v0.13.0", "0.13.0") === null);
ok("section vide ou uniquement blanche → null", sectionChangelog("## v0.13.0\n\n  \n## v0.12.0\n\n- Ancienne.", "0.13.0") === null);
ok("section absente → null", sectionChangelog("## v0.12.0\n\n- Ancienne.", "0.13.0") === null);
ok("CRLF pris en charge", sectionChangelog("## v0.13.0 — 31/12/2026\r\n\r\n- Nouveauté.\r\n", "0.13.0") === "- Nouveauté.");
// FR : ⚠️ CHANGÉ (30/12/2026, ergonomie lot C3, C3-5) - le vrai CHANGELOG a maintenant sa section : on vérifie qu'elle existe pour la version de package.json (sans « -provisoire ») et qu'elle n'est pas vide ; le cas « absente → null » reste couvert par les contrôles ci-dessus.
// EN: CHANGED - the real CHANGELOG now has its section: check it exists for package.json's version (without "-provisoire") and is not empty; "missing → null" stays covered above.
const versionPaquet = (JSON.parse(readFileSync("package.json", "utf-8")) as { version: string }).version.split("-")[0];
const sectionReelle = sectionChangelog(readFileSync("CHANGELOG.md", "utf-8"), versionPaquet);
ok(`le vrai CHANGELOG a une section non vide pour ${versionPaquet}, avec au moins une puce`, sectionReelle !== null && /^- /m.test(sectionReelle), sectionReelle);

console.log(`\n${res.filter(Boolean).length}/${res.length} contrôles réussis`);
process.exit(res.every(Boolean) ? 0 : 1);
