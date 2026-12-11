// FR : ⚠️ AJOUT (12/12/2026, ergonomie lot A, A0) - Lanceur des tests d'interface SEULS : `node tests/lancer-interface.mjs` lance tous les scripts `tests/ui/*.py` (et ceux ajoutés plus tard), `node tests/lancer-interface.mjs <nom>,<nom>` ne lance que la liste donnée (noms séparés par des virgules). Pour chaque script : construction de la page (`node tests/ui/build.mjs <nom>`) si `tests/ui/entree-<nom>.tsx` existe, puis `python3 tests/ui/<nom>.py`. Même résumé final et même code de sortie que `tests/lancer-tout.mjs` (0 si tout passe, 1 sinon). Utilisé par la porte `tests-interface` de `.github/workflows/release.yml` avant chaque `.exe`.
// EN: ADDED - runs only the UI tests: every `tests/ui/*.py` script, or a comma-separated list of names. Same final summary and exit code as `tests/lancer-tout.mjs`. Used by the `tests-interface` gate of `.github/workflows/release.yml` before every `.exe`.
import fs from "node:fs";
import { spawnSync } from "node:child_process";
const lancer = (cmd, args) => spawnSync(cmd, args, { encoding: "utf-8" });
const resume = (sortie) => (/(\d+)\/(\d+) contrôles réussis/.exec(sortie) ?? []).slice(1, 3).map(Number);
const argument = process.argv[2]?.trim();
const fichiers = argument
  ? argument.split(",").map((x) => x.trim()).filter(Boolean).map((n) => `${n}.py`)
  : fs.readdirSync("tests/ui").filter((x) => x.endsWith(".py")).sort();
const resultats = [];
for (const f of fichiers) {
  const nom = f.replace(/\.py$/, "");
  // FR : ⚠️ CHANGÉ (12/10/2026) - un test d'interface sans page à construire (pas de `entree-<nom>.tsx`, comme `teinte.py`) est lancé directement. EN: tests without a page to build run directly.
  const b = fs.existsSync(`tests/ui/entree-${nom}.tsx`) ? lancer("node", ["tests/ui/build.mjs", nom]) : { status: 0 };
  if (b.status !== 0) { resultats.push({ nom: `interface · ${nom}`, ok: 0, total: 0, passe: false, note: "construction de la page en échec" }); continue; }
  const r = lancer("python3", [`tests/ui/${f}`]); const [ok, total] = resume(r.stdout + r.stderr);
  resultats.push({ nom: `interface · ${nom}`, ok, total, passe: r.status === 0 && ok === total });
}
console.log("");
for (const r of resultats) console.log(r.passe ? "✅" : "❌", r.nom.padEnd(34), r.total ? `${r.ok}/${r.total}` : "—", r.note ?? "");
const tot = resultats.reduce((s, r) => s + r.ok, 0), all = resultats.reduce((s, r) => s + r.total, 0);
console.log(`\n${resultats.filter((r) => r.passe).length}/${resultats.length} séries réussies — ${tot}/${all} contrôles au total`);
process.exit(resultats.every((r) => r.passe) ? 0 : 1);
