// FR : ⚠️f CORRIGÉ (17/12/2026, relecture de Claude de la PR #111 — deux défauts bloquants : sémantique Netlify INVERSÉE et workflow jamais déclenché par GITHUB_TOKEN) - câblage de « builder Netlify uniquement sur les tags » : [build] ignore = "exit 0" (TOUS les builds de commits ANNULÉS ; les builds de HOOKS ne sont jamais soumis à `ignore`, cf. docs.netlify.com « Ignore builds »), publication automatique par le hook appelé à la DERNIÈRE étape de release.yml, relance manuelle par workflow_dispatch uniquement.
// EN: wiring controls of the tags-only Netlify builds (corrected semantics).
import { readFileSync } from "node:fs";

const res: boolean[] = [];
const ok = (nom: string, cond: unknown, detail?: unknown) => { res.push(!!cond); console.log(cond ? "✅" : "❌", nom); if (!cond && detail !== undefined) console.log("   détail :", JSON.stringify(detail)); };

// 1. netlify.toml : la garde (sémantique CORRIGÉE : exit 0 = build ANNULÉ)
{
  const n = readFileSync("../netlify.toml", "utf-8");
  ok("netlify.toml : [build] ignore = \"exit 0\" (tout build de commit est ANNULÉ)", /^\s*ignore\s*=\s*"exit 0"/m.test(n));
  ok("netlify.toml : plus AUCUNE commande de garde par tags (l'ancienne version inversée est retirée)", !/ls-remote/.test(n) && !/rev-parse/.test(n));
  ok("netlify.toml : le commentaire cite la règle officielle (exit 0 = annulé) et le rôle du hook", /exit 0 = build ANNUL/.test(n) && /hook/i.test(n));
  ok("netlify.toml : les contextes économes (branch-deploy / deploy-preview neutralisés) sont conservés", /context\.branch-deploy/.test(n) && /context\.deploy-preview/.test(n));
}

// 2. release.yml : le hook est la DERNIÈRE étape du job qui publie la release (après l'upload des assets)
{
  const r = readFileSync("../.github/workflows/release.yml", "utf-8");
  const iUpload = r.indexOf("gh release upload");
  const iHook = r.indexOf("Netlify — publier le site de la version (build hook)");
  ok("release.yml : l'étape du hook existe APRÈS l'upload des assets", iUpload !== -1 && iHook !== -1 && iHook > iUpload);
  ok("release.yml : le secret passe par env:, pas interpolé dans le script", /env:\s*\n\s*BUILD_HOOK_NETLIFY: \$\{\{ secrets\.BUILD_HOOK_NETLIFY \}\}/.test(r) && !/\$\{\{ secrets\.BUILD_HOOK_NETLIFY \}\}".*\n.*(curl|POST)/.test(r));
  ok("release.yml : sortie propre (exit 0 + marche à suivre) si le secret est absent", /BUILD_HOOK_NETLIFY absent[\s\S]*exit 0/.test(r));
  ok("release.yml : le hook est appelé (curl POST) avec le secret lu de l'environnement", /curl -fsS -X POST -d '\{\}' "\$BUILD_HOOK_NETLIFY"/.test(r));
}

// 3. deploy-netlify-release.yml : relance MANUELLE uniquement
{
  const w = readFileSync("../.github/workflows/deploy-netlify-release.yml", "utf-8");
  ok("workflow manuel : nom « Netlify — republier le site »", /name: Netlify — republier le site/.test(w));
  const blocOn = w.slice(w.indexOf("on:"), w.indexOf("jobs:"));
  ok("workflow manuel : UNIQUEMENT workflow_dispatch (aucun release:, aucun push: comme déclencheur)", /workflow_dispatch:/.test(blocOn) && !/\brelease:/.test(blocOn) && !/\bpush:/.test(blocOn));
  ok("workflow manuel : sortie propre sans le secret + appel du hook", /absent[\s\S]*exit 0/.test(w) && /curl -fsS -X POST/.test(w));
}

// 4. la spec décrit la solution corrigée et les deux règles officielles
{
  const spec = readFileSync("documentation/specs/SPEC-NETLIFY-TAGS-2026-12-15.md", "utf-8");
  ok("spec : statut « validée (Ory, 19/12/2026) » (mise à jour après la validation, plus « brouillon »)", /\*\*valid\u00e9e \(Ory, 19\/12\/2026\)\*\*/i.test(spec) && !/en attente de validation/i.test(spec));
  ok("spec : cite la règle des exit codes Netlify (exit 0 = annulé)", /exit 0 = build ANNUL/i.test(spec));
  ok("spec : cite la règle GITHUB_TOKEN (ne déclenche pas d'autre workflow)", /GITHUB_TOKEN[\s\S]*d[eé]clench/.test(spec));
  ok("spec : la conséquence est écrite (correctif visible à la version suivante ou par relance manuelle)", /version SUIVANTE|version suivante[\s\S]*republier|republier[\s\S]*version suivante/i.test(spec));
  ok("spec : le chemin exact du menu Netlify (Project configuration › Build & deploy › Continuous deployment › Build hooks)", /Project configuration › Build & deploy › Continuous deployment › Build hooks/.test(spec));
}

if (!res.every(Boolean)) process.exit(1);
console.log(`\n${res.filter(Boolean).length}/${res.length} contrôles réussis`);
