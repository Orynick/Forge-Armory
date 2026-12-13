// FR : ⚠️ AJOUT (12/12/2026, ergonomie lot A, A1) - TEST QUI IMPOSE LE VOUVOIEMENT : parcourt tous les fichiers src/**/*.ts(x), les analyse avec l'API du compilateur TypeScript (PAS de regex sur le fichier brut : les commentaires et les adresses https:// fausseraient) et signale tout mot isolé de tutoiement (tu, toi, ton, ta, tes, te, t', t’) dans les littéraux de chaîne, les gabarits et le texte JSX. TypeScript est chargé À L'EXÉCUTION (createRequire) pour que le lanceur esbuild ne l'embarque pas. Doit ÉCHOUER avant les remplacements du lot A1 et passer après.
// EN: ADDED - test enforcing "vous" (vouvoiement) in all user-visible strings, parsed with the TypeScript compiler API.
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
const ts = createRequire(import.meta.url)("typescript") as typeof import("typescript");

const res: boolean[] = [];
const ok = (nom: string, cond: unknown, detail?: unknown) => { res.push(!!cond); console.log(cond ? "✅" : "❌", nom); if (!cond && detail !== undefined) console.log("   détail :", JSON.stringify(detail)); };

// FR : liste d'exceptions EXPLICITE { fichier, extrait, raison } — au départ UNIQUEMENT l'outil de diagnostic. Toute autre exception ajoutée ici doit être signalée dans la PR.
// EN: explicit exception list — only the diagnostic tool at first.
const EXCEPTIONS: Array<{ fichier: string; extrait: string; raison: string }> = [
  { fichier: "src/components/DepartagerIconesAmbigues.tsx", extrait: "<fichier entier>", raison: "outil affiché UNIQUEMENT en mode diagnostic (DIAGNOSTICS_ACTIFS), exclu du lot A1" },
];

// FR : mots de tutoiement, mot isolé (bornes Unicode), insensible à la casse. Pour t'/t’ (élision : « t'es », « t'as »), la borne avant le t suffit et une lettre doit suivre l'apostrophe.
// EN: isolated tutoiement words (Unicode word boundaries), case-insensitive.
const MOTS_TUTOIEMENT = /(?<![\p{L}\p{N}_])(?:tu|toi|ton|ta|tes|te)(?![\p{L}\p{N}_])|(?<![\p{L}\p{N}_])t['’](?=[\p{L}])/iu;

const racineSrc = path.join(process.cwd(), "src");
function* fichiersSrc(dir: string): Generator<string> {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) yield* fichiersSrc(p);
    else if (/\.tsx?$/.test(e.name) && !e.name.endsWith(".d.ts")) yield p;
  }
}

const KINDS_UTILES = new Set<number>([
  ts.SyntaxKind.StringLiteral,
  ts.SyntaxKind.NoSubstitutionTemplateLiteral,
  ts.SyntaxKind.TemplateHead,
  ts.SyntaxKind.TemplateMiddle,
  ts.SyntaxKind.TemplateTail,
  ts.SyntaxKind.JsxText,
]);

interface Faute { fichier: string; ligne: number; extrait: string }
const fautes: Faute[] = [];
let nbFichiers = 0;

for (const fichier of fichiersSrc(racineSrc)) {
  nbFichiers++;
  const rel = path.relative(process.cwd(), fichier).split(path.sep).join("/");
  const source = ts.createSourceFile(fichier, fs.readFileSync(fichier, "utf8"), ts.ScriptTarget.Latest, true, fichier.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const visiter = (n: ts.Node): void => {
    if (KINDS_UTILES.has(n.kind)) {
      const texte = (n as ts.StringLiteral).text ?? "";
      const m = texte.match(MOTS_TUTOIEMENT);
      if (m) {
        const ex = EXCEPTIONS.find((e) => e.fichier === rel && (e.extrait === "<fichier entier>" || texte.includes(e.extrait)));
        if (!ex) {
          const { line } = ts.getLineAndCharacterOfPosition(source, n.getStart());
          const i = texte.toLowerCase().search(MOTS_TUTOIEMENT);
          fautes.push({ fichier: rel, ligne: line + 1, extrait: texte.slice(Math.max(0, i - 40), i + 60).replace(/\s+/g, " ") });
        }
      }
    }
    ts.forEachChild(n, visiter);
  };
  visiter(source);
}

for (const f of fautes) console.log(`   ❌ ${f.fichier}:${f.ligne} — « …${f.extrait}… »`);

ok(`le parcours couvre tous les fichiers de src (${nbFichiers} fichiers .ts/.tsx analysés)`, nbFichiers > 50, nbFichiers);
ok("AUCUN tutoiement (tu/toi/ton/ta/tes/te/t'/t’) dans les textes visibles, hors exceptions explicites", fautes.length === 0, fautes);

// FR : ⚠️ AJOUT (12/12/2026, lot A, correctif commentaires JSX) - CONTRÔLE PERMANENT : aucun nœud JsxText ne doit contenir un commentaire de code
// (« // », « /* », « CHANGÉ ( », « AJOUT ( ») : dans le texte JSX, un commentaire s'écrit {/* ... */}, jamais // ou /* */ nu (sinon il s'affiche à l'écran).
// EN: permanent control - no JsxText node may contain a code comment marker.
{
  const fuites: Array<{ fichier: string; ligne: number; extrait: string }> = [];
  const MOTS_FUITE = ["//", "/*", "CHANGÉ (", "AJOUT ("];
  for (const f of fichiersSrc(racineSrc)) {
    if (!f.endsWith(".tsx")) continue;
    const rel = path.relative(process.cwd(), f);
    const source = ts.createSourceFile(rel, fs.readFileSync(f, "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    const visiter = (n: ts.Node) => {
      if (n.kind === ts.SyntaxKind.JsxText) {
        const texte = n.getText(source);
        if (MOTS_FUITE.some((m) => texte.includes(m))) {
          const { line } = ts.getLineAndCharacterOfPosition(source, n.getStart());
          fuites.push({ fichier: rel, ligne: line + 1, extrait: texte.slice(0, 120).replace(/\s+/g, " ") });
        }
      }
      ts.forEachChild(n, visiter);
    };
    visiter(source);
  }
  for (const f of fuites) console.log(`   ❌ ${f.fichier}:${f.ligne} — JsxText avec commentaire « …${f.extrait}… »`);
  ok("AUCUN commentaire de code (//, /*, CHANGÉ (, AJOUT () dans le texte JSX des composants", fuites.length === 0, fuites);
}

console.log(`\n${res.filter(Boolean).length}/${res.length} contrôles réussis`);
process.exit(res.every(Boolean) ? 0 : 1);
