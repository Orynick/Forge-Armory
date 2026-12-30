// FR : ⚠️ AJOUT (12/12/2026, ergonomie lot A, A0) - Lanceur des tests d'interface SEULS : `node tests/lancer-interface.mjs` lance tous les scripts `tests/ui/*.py` (et ceux ajoutés plus tard), `node tests/lancer-interface.mjs <nom>,<nom>` ne lance que la liste donnée (noms séparés par des virgules), `node tests/lancer-interface.mjs --liste <fichier>` lit les noms dans un fichier (un par ligne, lignes vides et lignes « # » ignorées ; un nom sans `tests/ui/<nom>.py` fait échouer le lanceur avec un message clair). Pour chaque script : construction de la page (`node tests/ui/build.mjs <nom>`) si `tests/ui/entree-<nom>.tsx` existe, puis `python3 tests/ui/<nom>.py`. Même résumé final et même code de sortie que `tests/lancer-tout.mjs` (0 si tout passe, 1 sinon). Utilisé par la porte `tests-interface` de `.github/workflows/release.yml` avant chaque `.exe`.
// FR : ⚠️ CHANGÉ (12/12/2026, ergonomie lot A, A0.4 bis) - `resume` renvoie [0, 0] quand le bilan « N/N contrôles réussis » est absent (plus de « NaN/NaN » dans le résumé) ; quand un script échoue, ses lignes « ❌ » (ou sa sortie) sont affichées pour permettre l'inventaire des échecs. EN: resume returns [0, 0] when the summary line is missing (no more NaN/NaN); failing scripts print their ❌ lines.
// EN: ADDED - runs only the UI tests: every `tests/ui/*.py` script, a comma-separated list, or a `--liste <file>` list. Same final summary and exit code as `tests/lancer-tout.mjs`. Used by the `tests-interface` gate of `.github/workflows/release.yml` before every `.exe`.
import fs from "node:fs";
import { spawnSync } from "node:child_process";
const lancer = (cmd, args) => spawnSync(cmd, args, { encoding: "utf-8" });
const resume = (sortie) => { const m = /(\d+)\/(\d+) contrôles réussis/.exec(sortie); return m ? [Number(m[1]), Number(m[2])] : [0, 0]; };
const args = process.argv.slice(2);
let fichiers;
if (args[0] === "--liste") {
  const chemin = args[1];
  if (!chemin || !fs.existsSync(chemin)) { console.error(`❌ --liste : fichier introuvable : ${chemin ?? "(argument manquant)"}`); process.exit(1); }
  const noms = fs.readFileSync(chemin, "utf-8").split("\n").map((l) => l.trim()).filter((l) => l && !l.startsWith("#"));
  const inconnus = noms.filter((n) => !fs.existsSync(`tests/ui/${n}.py`));
  if (inconnus.length) { console.error(`❌ --liste : nom(s) inconnu(s) dans ${chemin} (pas de tests/ui/<nom>.py) : ${inconnus.join(", ")}`); process.exit(1); }
  fichiers = noms.map((n) => `${n}.py`);
} else if (args[0]) {
  fichiers = args[0].split(",").map((x) => x.trim()).filter(Boolean).map((n) => `${n}.py`);
} else {
  fichiers = fs.readdirSync("tests/ui").filter((x) => x.endsWith(".py")).sort();
}
const resultats = [];
for (const f of fichiers) {
  const nom = f.replace(/\.py$/, "");
  // FR : ⚠️ CHANGÉ (12/10/2026) - un test d'interface sans page à construire (pas de `entree-<nom>.tsx`, comme `teinte.py`) est lancé directement. EN: tests without a page to build run directly.
  const b = fs.existsSync(`tests/ui/entree-${nom}.tsx`) ? lancer("node", ["tests/ui/build.mjs", nom]) : { status: 0, stdout: "", stderr: "" };
  if (b.status !== 0) {
    resultats.push({ nom: `interface · ${nom}`, ok: 0, total: 0, passe: false, note: "construction de la page en échec" });
    console.log(`  sortie de build.mjs ${nom} :\n${(b.stdout + b.stderr).split("\n").filter(Boolean).slice(-15).join("\n")}`);
    continue;
  }
  const r = lancer("python3", [`tests/ui/${f}`]); const [ok, total] = resume(r.stdout + r.stderr);
  if (process.env.CI) console.log((r.stdout + "\n" + r.stderr).split("\n").filter((l) => l.includes("%%CAPTURE")).join("\n"));
  resultats.push({ nom: `interface · ${nom}`, ok, total, passe: r.status === 0 && ok === total });
  if (!(r.status === 0 && ok === total)) {
    // FR : ⚠️ AJOUT (12/12/2026, ergonomie lot A, A0.4 bis) - détail de l'échec : lignes « ❌ » du script, sinon les 15 dernières lignes de sa sortie. EN: failure detail for the PR inventory.
    const lignes = (r.stdout + "\n" + r.stderr).split("\n").filter((l) => l.includes("❌"));
    console.log(lignes.length ? lignes.join("\n") : (r.stdout + r.stderr).split("\n").filter(Boolean).slice(-15).join("\n"));
  }
}
console.log("");
for (const r of resultats) console.log(r.passe ? "✅" : "❌", r.nom.padEnd(34), r.total ? `${r.ok}/${r.total}` : "—", r.note ?? "");
const tot = resultats.reduce((s, r) => s + r.ok, 0), all = resultats.reduce((s, r) => s + r.total, 0);
console.log(`\n${resultats.filter((r) => r.passe).length}/${resultats.length} séries réussies — ${tot}/${all} contrôles au total`);
process.exit(resultats.every((r) => r.passe) ? 0 : 1);
