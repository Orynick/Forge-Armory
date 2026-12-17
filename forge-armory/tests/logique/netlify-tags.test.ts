// FR : ⚠️f AJOUT (15/12/2026, SPEC-NETLIFY-TAGS-2026-12-15, décision de l'utilisateur « builder Netlify uniquement sur les tags ») - câblage de la parade aux crédits Netlify : le garde `ignore` du netlify.toml (comparaison du SHA du commit aux tags refs/tags/v* du dépôt public, repli de disponibilité), le workflow déclenché à la publication d'une release (build hook, secret BUILD_HOOK_NETLIFY, annulation propre sans le secret).
// EN: wiring controls of the Netlify tags-only builds.
import { readFileSync } from "node:fs";
import { existsSync } from "node:fs";

const res: boolean[] = [];
const ok = (nom: string, cond: unknown, detail?: unknown) => { res.push(!!cond); console.log(cond ? "✅" : "❌", nom); if (!cond && detail !== undefined) console.log("   détail :", JSON.stringify(detail)); };

// 1. netlify.toml : le garde ignore
{
  const n = readFileSync("../netlify.toml", "utf-8");
  ok("netlify.toml : directive [build] ignore présente", /^\s*ignore\s*=\s*'/m.test(n));
  ok("le garde compare le SHA du commit (git rev-parse HEAD)", /git rev-parse HEAD/.test(n));
  ok("le garde consulte les tags de version du dépôt (refs/tags/v*)", /refs\/tags\/v\*/.test(n));
  ok("le garde SKIPPÉ les commits non tagués (exit 1)", /non tagu\u00e9.*SKIPP\u00c9[\s\S]*exit 1/.test(n));
  ok("repli de disponibilité : build si la vérification des tags échoue", /impossible[\s\S]*le build continue[\s\S]*exit 0/.test(n));
  ok("les contextes économes (branch-deploy / deploy-preview neutralisés) sont conservés", /context\.branch-deploy/.test(n) && /context\.deploy-preview/.test(n));
}

// 2. le workflow de déclenchement
{
  const w = readFileSync("../.github/workflows/deploy-netlify-release.yml", "utf-8");
  ok("workflow : déclenché à la publication d'une release uniquement", /release:[\s\S]*types:\s*\[published\]/.test(w) && !/push:/.test(w));
  ok("workflow : appelle le build hook Netlify (secret BUILD_HOOK_NETLIFY)", /secrets\.BUILD_HOOK_NETLIFY/.test(w) && /curl[\s\S]*BUILD_HOOK_NETLIFY/.test(w));
  ok("workflow : s'annule proprement si le secret est absent (marche à suivre affichée, exit 0)", /absent[\s\S]*exit 0/.test(w));
}

// 3. la spec existe et décrit la règle + le pourquoi du hook
{
  const spec = readFileSync("documentation/specs/SPEC-NETLIFY-TAGS-2026-12-15.md", "utf-8");
  ok("spec : présente, règle « tags uniquement » et rôle du hook documentés", /uniquement sur les tags/.test(spec) && /build hook/i.test(spec));
  ok("spec : les deux réglages une-fois sont documentés (hook Netlify + secret GitHub)", /Build hooks/.test(spec) && /BUILD_HOOK_NETLIFY/.test(spec));
}

if (!res.every(Boolean)) process.exit(1);
console.log(`\n${res.filter(Boolean).length}/${res.length} contrôles réussis`);
