// FR : ⚠️ AJOUT (30/12/2026, ergonomie lot C3, C3-3) - contrôles des six cibles d'aide des blocs et de l'identité du HTML de BlocRepliable SANS `aide` avec l'instantané pris sur 0b0d7ea.
// EN: ADDED - checks for the six block help targets and for BlocRepliable HTML WITHOUT `aide` matching the snapshot taken on 0b0d7ea.
import { readFileSync } from "node:fs";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { BlocRepliable } from "../../src/components/BlocRepliable";
import { LEXIQUE, RUBRIQUES } from "../../src/data/aide";

const res: boolean[] = [];
const ok = (nom: string, cond: unknown, detail?: unknown) => { res.push(!!cond); console.log(cond ? "✅" : "❌", nom); if (!cond && detail !== undefined) console.log("   détail :", JSON.stringify(detail).slice(0, 800)); };

const CIBLES = [
  { fichier: "RechercheManifest.tsx", id: "trouver-objet", prop: 'aide={{ lexique: "etiquettes-recherche" }}', lexique: "etiquettes-recherche" },
  { fichier: "GrilleDoctrine.tsx", id: "doctrine", prop: 'aide={{ lexique: "doctrine" }}', lexique: "doctrine" },
  { fichier: "ResumeBuild.tsx", id: "mon-build", prop: 'aide={{ lexique: "simule" }}', lexique: "simule" },
  { fichier: "SelecteurArtefact.tsx", id: "artefact", prop: 'aide={{ lexique: "artefact" }}', lexique: "artefact" },
  { fichier: "BlocPartage.tsx", id: "sauvegarde", prop: 'aide={{ lexique: "load-out" }}', lexique: "load-out" },
] as const;
const idsLexique = new Set(LEXIQUE.map((entree) => entree.id));
for (const cible of CIBLES) {
  const source = readFileSync(`src/components/${cible.fichier}`, "utf-8");
  const balise = source.match(new RegExp(`<BlocRepliable\\b[^>]*\\bid="${cible.id}"[^>]*>`))?.[0] ?? "";
  ok(`C3-3 : ${cible.id} vise le lexique existant « ${cible.lexique} »`, balise.includes(cible.prop) && idsLexique.has(cible.lexique), balise);
}
const sourceContexte = readFileSync("src/components/BlocContexte.tsx", "utf-8");
const baliseContexte = sourceContexte.match(/<BlocRepliable\b[^>]*\bid="contexte"[^>]*>/)?.[0] ?? "";
ok("C3-3 : contexte vise la rubrique existante « score »", baliseContexte.includes('aide={{ rubrique: "score" }}') && RUBRIQUES.some((rubrique) => rubrique.id === "score"), baliseContexte);

const reference: Record<string, string> = JSON.parse(readFileSync("tests/logique/instantanes/bloc-repliable-0b0d7ea.json", "utf-8"));
const rendre = (ouvert: boolean, aDroite?: ReactNode) => renderToStaticMarkup(
  <BlocRepliable id="doctrine" ouvert={ouvert} onBasculer={() => {}} aDroite={aDroite}>
    <span>Contenu de référence</span>
  </BlocRepliable>,
);
const rendus: Record<string, string> = {
  sansDroiteReplie: rendre(false),
  sansDroiteDeplie: rendre(true),
  avecDroiteReplie: rendre(false, <span>17/100</span>),
  avecDroiteDeplie: rendre(true, <span>17/100</span>),
};
for (const cle of Object.keys(rendus)) {
  ok(`C3-3 : HTML sans aide identique à 0b0d7ea (${cle})`, rendus[cle] === reference[cle], { attendu: reference[cle], obtenu: rendus[cle] });
}

const avecAide = renderToStaticMarkup(
  <BlocRepliable id="doctrine" ouvert={false} onBasculer={() => {}} aide={{ lexique: "doctrine" }} aDroite={<span>17/100</span>}>
    <span>Contenu</span>
  </BlocRepliable>,
);
const positionTitre = avecAide.indexOf('class="bloc__titre"');
const positionAide = avecAide.indexOf('data-aide-bloc="doctrine"');
const positionDroite = avecAide.indexOf("data-a-droite");
ok("C3-3 : avec aide, le « ? » est hors du titre, après lui et avant aDroite, avec le libellé accessible exact", positionTitre >= 0 && positionAide > positionTitre && positionDroite > positionAide && avecAide.includes('aria-label="Aide : Doctrine et Élément"') && avecAide.includes('class="bloc__entete bloc__entete--avec-droite"'), avecAide.slice(0, 1800));

console.log(`\n${res.filter(Boolean).length}/${res.length} contrôles réussis`);
process.exit(res.every(Boolean) ? 0 : 1);
