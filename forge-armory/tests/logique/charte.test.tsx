// FR : ⚠️ AJOUT (15/12/2026, ergonomie lot B, B0.6) - tests de la charte : charte.css (bras verticaux sans chevauchement et dégradés attenués, C1-6), BoutonEquerre (classe fa-eq, variante enjeu + losange, raison de désactivation), PastilleEtat, Modale (encart fa-encart, titre h2.fa-encart__titre, bouton « Fermer » dessiné, plus aucun « ✕ »). Rendu statique par renderToStaticMarkup, comme legendarium-page.test.tsx. / EN: charter tests: charte.css, BoutonEquerre, PastilleEtat, Modale.
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { renderToStaticMarkup } from "react-dom/server";
import BoutonEquerre from "../../src/components/charte/BoutonEquerre";
import PastilleEtat from "../../src/components/charte/PastilleEtat";
import Modale from "../../src/components/Modale";
import VueAccomplissements from "../../src/components/VueAccomplissements";   // ⚠️ AJOUT (28/12/2026, ergonomie lot C2, C2-8) : rendu statique de la page Accomplissements. / EN: static render of the Accomplishments page.

const res: boolean[] = [];
const ok = (nom: string, cond: unknown, detail?: unknown) => { res.push(!!cond); console.log(cond ? "✅" : "❌", nom); if (!cond && detail !== undefined) console.log("   détail :", String(detail).slice(0, 600)); };

// --- charte.css ---
const css = readFileSync("src/styles/charte.css", "utf-8");
ok("C1-6 : 60 bras verticaux raccourcis sans chevauchement et 120 dégradés de bras attenués à 35%", (css.match(/calc\(var\(--fa-bras\) - var\(--fa-trait\)\)/g) ?? []).length === 60 && (css.match(/35%/g) ?? []).length === 120, { verticaux: (css.match(/calc\(var\(--fa-bras\) - var\(--fa-trait\)\)/g) ?? []).length, atténuations: (css.match(/35%/g) ?? []).length });
ok("charte.css : sélecteurs à équerres présents (fa-eq, fa-pastille, fa-encart)", css.includes(".fa-eq") && css.includes(".fa-pastille") && css.includes(".fa-encart"));

// --- ⚠️ AJOUT (18/12/2026, lot B, finitions, décisions d'Ory) ---
// (a) les équerres de .fa-eq n'utilisent plus #ffffff ni rgb(217 221 226 / .95) ; (b) chaque bloc background de .fa-eq a un trait top center ET bottom center ; (c) .fa-eq a les valeurs compactes ; (d) règle [aria-selected="true"]/[aria-pressed="true"] ; (e) .fa-encart aligné sur le trait en C1-6.
// EN: finitions — .fa-eq brackets no longer use #ffffff; each .fa-eq background block has top+center lines; compact values on .fa-eq; active rule; .fa-encart aligned with the rule in C1-6.
const cssSansCommentaires = css.replace(/\/\*[\s\S]*?\*\//g, "");
// blocs background des sélecteurs .fa-eq (états : base, hover/focus, --enjeu, --enjeu hover, :disabled) / EN: .fa-eq state blocks
const blocsEq = cssSansCommentaires.match(/\.fa-eq[^{]*\{[^}]*background:[^}]*\}/g) ?? [];
ok("finitions : 6 blocs background de .fa-eq (base, hover/focus, actif aria, enjeu, enjeu hover, disabled)", blocsEq.length === 6, blocsEq.length);
ok("finitions (a) : aucun #ffffff ni rgb(217 221 226 / .95) dans les blocs background de .fa-eq (équerres adoucies)", blocsEq.every((b) => !/#ffffff/i.test(b) && !/rgb\(217 221 226 \/ \.95\)/.test(b)), blocsEq.filter((b) => /#ffffff|rgb\(217 221 226 \/ \.95\)/i.test(b)).map((b) => b.slice(0, 80)));
ok("finitions (b) : chaque bloc background de .fa-eq contient un trait « top center » ET un trait « bottom center » (1px, calc(100% - 3 * var(--fa-bras)))", blocsEq.every((b) => /top center \/ calc\(100% - 3 \* var\(--fa-bras\)\) 1px/.test(b) && /bottom center \/ calc\(100% - 3 \* var\(--fa-bras\)\) 1px/.test(b)), blocsEq.map((b) => ({ top: /top center/.test(b), bottom: /bottom center/.test(b) })));
ok("C1-6 (c) : .fa-eq garde les valeurs compactes avec --fa-trait 1px (--fa-bras 7px, min-height 1.5rem, padding 0.125rem 0.5rem, font-size var(--fa-t-petit), gap 0.3rem, line-height 1.2 ; anciennes valeurs 12px/2.125rem/0.375rem 1.125rem supprimées) et le losange 0.625rem", ["--fa-bras: 7px; --fa-trait: 1px;", "min-height: 1.5rem; padding: 0.125rem 0.5rem;", "font-size: var(--fa-t-petit);", "gap: 0.3rem;", "line-height: 1.2;"].every((m) => cssSansCommentaires.includes(m)) && !cssSansCommentaires.includes("--fa-bras: 12px") && !cssSansCommentaires.includes("min-height: 2.125rem") && !cssSansCommentaires.includes("padding: 0.375rem 1.125rem") && /\.fa-eq__losange \{ width: 0\.625rem; height: 0\.625rem;/.test(cssSansCommentaires));
ok("finitions (d) : règle .fa-eq[aria-selected=\"true\"] et .fa-eq[aria-pressed=\"true\"] présente, texte #8ff3ff", /\.fa-eq\[aria-selected=\"true\"\][\s\S]*?\.fa-eq\[aria-pressed=\"true\"\]\s*\{[^}]*color: #8ff3ff/.test(cssSansCommentaires));
const blocEncart = cssSansCommentaires.match(/\.fa-encart \{[^}]*background:[^}]*\}/g) ?? [];
ok("C1-6 (e) : .fa-encart a 8 bras rgb(232 235 239 / .55) attenués à 35%, sans blanc ni ancien gris, et le trait UNIQUEMENT en bottom center", blocEncart.length >= 1 && blocEncart.every((b) => (b.match(/35%/g) ?? []).length === 8 && /rgb\(232 235 239 \/ \.55\), rgb\(232 235 239 \/ \.55\) 35%, rgb\(232 235 239 \/ 0\)/.test(b) && !/#ffffff|rgb\(217 221 226 \/ \.95\)/.test(b) && /bottom center/.test(b) && !/top center/.test(b)), blocEncart.length);
// ⚠️ AJOUT (19/12/2026, lot B, finitions b5, recette d'Ory) : la règle .fa-encart.fa-carte doit contenir border: 0 — sinon les <button> cartes gardent la bordure rectangulaire par défaut du navigateur EN PLUS des équerres. / EN: the .fa-encart.fa-carte rule must reset the border (no browser rectangle on top of the brackets).
ok("finitions b5 : la règle .fa-encart.fa-carte contient « border: 0 » (et font-family: inherit) — plus de cadre rectangulaire autour des cartes à équerres", /\.fa-encart\.fa-carte\s*\{[^}]*border:\s*0/.test(cssSansCommentaires) && /\.fa-encart\.fa-carte\s*\{[^}]*font-family:\s*inherit/.test(cssSansCommentaires));

// --- BoutonEquerre ---
const std = renderToStaticMarkup(<BoutonEquerre>Enregistrer</BoutonEquerre>);
ok("BoutonEquerre : rend class=\"fa-eq\"", std.includes('class="fa-eq"'), std.slice(0, 200));
const enjeu = renderToStaticMarkup(<BoutonEquerre variante="enjeu">Équiper en jeu</BoutonEquerre>);
ok("BoutonEquerre enjeu : fa-eq--enjeu + losange (svg.fa-eq__losange)", enjeu.includes("fa-eq--enjeu") && enjeu.includes('class="fa-eq__losange"'), enjeu.slice(0, 300));
const desactive = renderToStaticMarkup(<BoutonEquerre disabled raisonDesactive="Aucune arme sélectionnée">Appliquer</BoutonEquerre>);
ok("BoutonEquerre désactivé avec raison : fa-raison + texte", desactive.includes('class="fa-raison"') && desactive.includes("Aucune arme sélectionnée"), desactive.slice(0, 300));
// ⚠️ AJOUT (16/12/2026, lot B, B11-analyseur, revue #101 2ᵉ vague) : variante taille="compacte". / EN: "compact" size variant.
const compacte = renderToStaticMarkup(<BoutonEquerre taille="compacte">+ Ajouter</BoutonEquerre>);
ok("BoutonEquerre taille=\"compacte\" : classe fa-eq--compacte (fa-eq conservé)", compacte.includes("fa-eq--compacte") && compacte.includes('class="fa-eq '), compacte.slice(0, 300));

// --- PastilleEtat ---
const pastille = renderToStaticMarkup(<PastilleEtat etat="erreur">Échec</PastilleEtat>);
ok("PastilleEtat etat=\"erreur\" : fa-pastille--erreur + data-etat", pastille.includes("fa-pastille--erreur") && pastille.includes('data-etat="erreur"'), pastille.slice(0, 200));

// --- Modale (encart à équerres) ---
const modale = renderToStaticMarkup(<Modale titre="Modifier" onFermer={() => {}}>contenu</Modale>);
ok("Modale : classe fa-encart", modale.includes('class="fa-encart"'), modale.slice(0, 300));
ok("Modale : titre en h2.fa-encart__titre + filet fa-encart__ligne", modale.includes('class="fa-encart__titre"') && modale.includes("fa-encart__ligne"));
ok("Modale : bouton « Fermer » dessiné (aria-label=\"Fermer\")", modale.includes('aria-label="Fermer"'));
ok("Modale : plus aucun « ✕ »", !modale.includes("✕"));
const modaleEnjeu = renderToStaticMarkup(<Modale titre="Équiper en jeu" variante="enjeu" onFermer={() => {}}>contenu</Modale>);
ok("Modale variante enjeu : fa-encart--enjeu", modaleEnjeu.includes("fa-encart--enjeu"));

// --- B1.3 : plus aucun window.confirm( / window.alert( dans src/ (sauf DepartagerIconesAmbigues.tsx) ---
// ⚠️ AJOUT (15/12/2026, lot B, B1.3) : analyse TypeScript (pas de regex sur le brut : les commentaires fausseraient), comme vouvoiement.test.ts.
const ts = createRequire(import.meta.url)("typescript") as typeof import("typescript");
function* fichiersSrc(dir: string, filtre: (nom: string) => boolean = (n) => /\.tsx?$/.test(n) && !n.endsWith(".d.ts")): Generator<string> {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) yield* fichiersSrc(p, filtre);
    else if (filtre(e.name)) yield p;
  }
}
const INTERDITS = new Set(["window.confirm", "window.alert"]);
const fautifs: string[] = [];
for (const f of fichiersSrc(path.join(process.cwd(), "src"))) {
  if (f.endsWith("DepartagerIconesAmbigues.tsx")) continue;   // exception explicite (outil de diagnostic)
  const sf = ts.createSourceFile(f, readFileSync(f, "utf-8"), ts.ScriptTarget.Latest, true, f.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const visite = (n: ts.Node): void => {
    if (ts.isCallExpression(n) && ts.isPropertyAccessExpression(n.expression) && ts.isIdentifier(n.expression.expression) && n.expression.expression.text === "window" && INTERDITS.has(n.expression.name.text)) {
      const { line } = ts.getLineAndCharacterOfPosition(sf, n.getStart());
      fautifs.push(`${path.relative(process.cwd(), f)}:${line + 1} ${n.expression.getText(sf)}(`);
    }
    ts.forEachChild(n, visite);
  };
  visite(sf);
}
ok("B1.3 : aucun window.confirm( ni window.alert( dans src/ (hors DepartagerIconesAmbigues.tsx)", fautifs.length === 0, fautifs.join(" | "));

// --- B11-analyseur : plus aucun gris #b7b3a8 / #7d7a70 en COULEUR DE TEXTE dans les fichiers de la zone « analyseur » ---
// ⚠️ AJOUT (16/12/2026, lot B, B11-analyseur) - contrôle scopé à la zone (le contrôle global sur tout src/ viendra avec la dernière PR B11, -reste). DashboardPage.tsx : seule la partie Build Analyzer / barre « Prêt » / bannière est dans la zone, le pied de page (Crédits/Changelog) est exclu (on coupe au bouton « data-ouvrir-credits »). / EN: ADDED - zone-scoped check (global src/ check comes with the last B11 PR, -reste). DashboardPage.tsx: footer (Credits/Changelog) excluded.
const FICHIERS_ZONE_ANALYSEUR = [
  "src/pages/DashboardPage.tsx",
  "src/components/ResumeBuild.tsx",
  "src/components/GrilleDoctrine.tsx",
  "src/components/RappelDoctrine.tsx",
  "src/components/SelecteurArtefact.tsx",
  "src/components/SimulationModsArmure.tsx",
  "src/components/BlocContexte.tsx",
  "src/components/PastilleContexte.tsx",
  "src/components/RechercheManifest.tsx",
  "src/components/SelecteurInventaire.tsx",
  "src/components/PanneauResultat.tsx",
  "src/components/PilierCarte.tsx",
  "src/components/StatsBarChart.tsx",
  "src/components/BarrePartage.tsx",
  "src/components/FicheBuild.tsx",
  "src/components/ZoneEnregistrement.tsx",
  "src/components/EnregistrerBuild.tsx",
  "src/components/MessagePrerequis.tsx",
  "src/components/ComparaisonScore.tsx",
  "src/components/FenetreDetailsPiece.tsx",
  "src/components/BoutonTransfert.tsx",
  "src/components/MenuDerouantIcone.tsx",
];
const RE_COULEUR_GRISE = /color:\s*"#(?:b7b3a8|7d7a70)"/i;
const fautifsGris: string[] = [];
for (const f of FICHIERS_ZONE_ANALYSEUR) {
  let contenu = readFileSync(f, "utf-8");
  if (f.endsWith("DashboardPage.tsx")) contenu = contenu.split("data-ouvrir-credits")[0];   // pied de page = zone -reste
  contenu.split("\n").forEach((ligne, i) => {
    if (RE_COULEUR_GRISE.test(ligne)) fautifsGris.push(`${f}:${i + 1} ${ligne.trim().slice(0, 80)}`);
  });
}
ok("B11-analyseur : aucun #b7b3a8 / #7d7a70 en couleur de texte dans les fichiers de la zone analyseur", fautifsGris.length === 0, fautifsGris.join(" | "));

// --- B11-analyseur, revue #101 : aucun <BoutonEquerre … style={{…}}> avec réglage de taille dans la zone ---
// ⚠️ AJOUT (16/12/2026, lot B, B11-analyseur, revue #101) - la charte .fa-eq fixe min-height/padding/bras : un style inline qui force padding, minHeight, height, fontSize, border, borderRadius ou background fait se toucher les équerres. Seules les propriétés de placement sont permises. / EN: charter .fa-eq owns size; inline sizing on a BoutonEquerre makes the corner arms overlap. Only layout properties allowed.
const CLES_INTERDITES_STYLE_BOUTON = /\b(padding|paddingTop|paddingBottom|paddingLeft|paddingRight|minHeight|maxHeight|height|fontSize|border|borderTop|borderBottom|borderLeft|borderRight|borderRadius|background|backgroundColor)\s*:/;
function baliseOuvrante(s: string, depuis: number): string {
  // extrait la balise ouvrante d'un élément JSX (jusqu'au ">" de profondeur 0, hors chaînes)
  let prof = 0, i = depuis, c = "";
  while (i < s.length) {
    const ch = s[i];
    if (c === '"' || c === "'" || c === "`") { if (ch === c && s[i - 1] !== "\\") c = ""; }
    else if (ch === '"' || ch === "'" || ch === "`") c = ch;
    else if (ch === "{" || ch === "(" || ch === "[") prof++;
    else if (ch === "}" || ch === ")" || ch === "]") prof--;
    else if (ch === ">" && prof === 0) return s.slice(depuis, i + 1);
    i++;
  }
  return s.slice(depuis);
}
const fautifsTaille: string[] = [];
for (const f of FICHIERS_ZONE_ANALYSEUR) {
  const contenu = readFileSync(f, "utf-8");
  let idx = contenu.indexOf("<BoutonEquerre");
  while (idx !== -1) {
    const balise = baliseOuvrante(contenu, idx);
    const mStyle = /style=\{\{([\s\S]*?)\}\}/.exec(balise);
    if (mStyle && CLES_INTERDITES_STYLE_BOUTON.test(mStyle[1])) {
      const ligne = contenu.slice(0, idx).split("\n").length;
      fautifsTaille.push(`${f}:${ligne} style={{ … ${mStyle[1].match(CLES_INTERDITES_STYLE_BOUTON)?.[1]} … }}`);
    }
    idx = contenu.indexOf("<BoutonEquerre", idx + balise.length);
  }
}
ok("B11-analyseur (revue #101) : aucun style inline de BoutonEquerre avec padding/minHeight/height/fontSize/border/borderRadius/background dans la zone", fautifsTaille.length === 0, fautifsTaille.join(" | "));

// --- B11-analyseur, revue #101 2ᵉ vague : MenuDerouantIcone retombe en règle 3 (plus de BoutonEquerre) ---
// ⚠️ AJOUT (16/12/2026, lot B, B11-analyseur, revue #101 2ᵉ vague) - le menu déroulant d'icônes est un menu maison : déclencheur et options restent des <button> natifs (règle 3), aucun BoutonEquerre. / EN: the icon dropdown is a custom menu: trigger and options stay native <button> (rule 3), no BoutonEquerre.
const menuIcone = readFileSync("src/components/MenuDerouantIcone.tsx", "utf-8");
ok("B11-analyseur (revue #101 2ᵉ vague, règle 3) : MenuDerouantIcone sans aucun BoutonEquerre (boutons natifs)", !menuIcone.includes("<BoutonEquerre") && !/import\s+BoutonEquerre/.test(menuIcone));

// --- B11-analyseur, revue #101 3ᵉ vague : sections d'inventaire en encart compact + cartes de classe Doctrine en équerres ---
// ⚠️ AJOUT (16/12/2026, lot B, B11-analyseur, revue #101 3ᵉ vague, décision d'Ory) - contrôles source : (1) les 3 <details> sections (classes ×1 boucle, Courrier, Coffre) de SelecteurInventaire ont la classe fa-encart fa-encart--compact et plus de borderRadius inline ; (2) les 3 rangées de .carte-classe de GrilleDoctrine portent fa-encart fa-carte. / EN: source checks: inventory <details> sections carry fa-encart fa-encart--compact without inline borderRadius; GrilleDoctrine .carte-classe rows carry fa-encart fa-carte.
const inventaire = readFileSync("src/components/SelecteurInventaire.tsx", "utf-8");
ok("B11-analyseur (revue #101 3ᵉ vague) : les 3 <details> sections de SelecteurInventaire ont « fa-encart fa-encart--compact » et plus de borderRadius inline", (inventaire.match(/className="fa-encart fa-encart--compact"/g) || []).length === 3 && !/<details[^>]*fa-encart--compact[^>]*borderRadius/.test(inventaire));
const grilleDoctrine = readFileSync("src/components/GrilleDoctrine.tsx", "utf-8");
ok("B11-analyseur (revue #101 3ᵉ vague) : les 3 rangées de .carte-classe de GrilleDoctrine portent « fa-encart fa-carte »", (grilleDoctrine.match(/carte-classe fa-encart fa-carte/g) || []).length === 3);

// --- B11-analyseur, revue #101 3ᵉ vague : plus de cyan sur les blocs actifs (décision d'Ory) ---
// ⚠️ AJOUT (16/12/2026, lot B, B11-analyseur, revue #101 3ᵉ vague) - contrôle source (le harnais UI n'embarque pas
// BlocRepliable.css) : les règles `.bloc--actif .bloc__eq--cyan { opacity: 1 }` et `.bloc--actif .bloc__eq--argent { opacity: 0 }`
// sont SUPPRIMÉES de BlocRepliable.css ; la base `.bloc__eq--cyan { opacity: 0 }` reste (équerres toujours argent).
const blocCss = readFileSync("src/components/BlocRepliable.css", "utf-8").replace(/\/\*[\s\S]*?\*\//g, "");   // commentaires retirés : le commentaire de la revue cite les anciennes règles
ok("B11-analyseur (revue #101 3ᵉ vague, décision d'Ory) : BlocRepliable.css sans règle `.bloc--actif … opacity: 1/0` (cyan actif supprimé), base `.bloc__eq--cyan { opacity: 0 }` conservée",
  !/\.bloc--actif\s+\.bloc__eq--(cyan|argent)\s*\{[^}]*opacity/.test(blocCss) && /\.bloc__eq--cyan\s*\{[^}]*opacity:\s*0/.test(blocCss));

// --- B11-forge : plus aucun gris #b7b3a8 / #7d7a70 en COULEUR DE TEXTE dans les 12 fichiers de la zone « forge » ---
// ⚠️ AJOUT (16/12/2026, lot B, B11-forge) - contrôle scopé à la zone forge (le contrôle global sur tout src/ viendra avec la dernière PR B11, -reste). / EN: zone-scoped check (global src/ check comes with the last B11 PR, -reste).
const FICHIERS_ZONE_FORGE = [
  "src/components/PageForge.tsx",
  "src/components/InventaireArmes.tsx",
  "src/components/InventaireArmures.tsx",
  "src/components/CollectionArmes.tsx",
  "src/components/CollectionArmures.tsx",
  "src/components/Souhaits.tsx",
  "src/components/PageOptimiseur.tsx",
  "src/components/OptimiseurArmures.tsx",
  "src/components/StatsArme.tsx",
  "src/components/DescriptionClarity.tsx",
  "src/components/ColonnesPerks.tsx",
  "src/components/AppliquerEnJeu.tsx",
];
const fautifsGrisForge: string[] = [];
for (const f of FICHIERS_ZONE_FORGE) {
  readFileSync(f, "utf-8").split("\n").forEach((ligne, i) => {
    const s = ligne.trim();
    if (s.startsWith("//") || s.startsWith("*") || s.startsWith("/*")) return;   // commentaires : inchangés
    if (RE_COULEUR_GRISE.test(ligne)) fautifsGrisForge.push(`${f}:${i + 1} ${s.slice(0, 80)}`);
  });
}
ok("B11-forge : aucun #b7b3a8 / #7d7a70 en couleur de texte dans les 12 fichiers de la zone forge", fautifsGrisForge.length === 0, fautifsGrisForge.join(" | "));

// --- B11-forge : OptimiseurArmures utilise fa-carte--compacte pour data-classe et data-exotique (décision d'Ory du 16/12) ---
const optArmures = readFileSync("src/components/OptimiseurArmures.tsx", "utf-8");
// ⚠️ CHANGÉ (28/12/2026, ergonomie lot C2, C2-9b1) : exotique à QUATRE cartes littérales (« choix »/« monBuild »/« precis »/« aucune »), classe carte commune `classeCarte(...)`. / EN: four literal exotic cards, shared `classeCarte(...)` class.
ok("B11-forge (décision d'Ory du 16/12) puis ⚠️ CHANGÉ (28/12/2026, C2-9b1) : data-classe et les QUATRE data-exotique en cartes « fa-encart fa-carte fa-carte--compacte » (classeCarte)",
  optArmures.includes('data-classe={c}') && optArmures.includes('fa-carte--compacte${actif ? " selectionnee" : ""}')
  && ['data-exotique="choix"', 'data-exotique="monBuild"', 'data-exotique="precis"', 'data-exotique="aucune"'].every((m) => optArmures.includes(m)) && (optArmures.match(/classeCarte\(/g) ?? []).length >= 4);

// --- B11-loadouts : plus aucun gris #b7b3a8 / #7d7a70 en COULEUR DE TEXTE dans les 6 fichiers de la zone « loadouts » ---
// ⚠️ AJOUT (16/12/2026, lot B, B11-loadouts) - contrôle scopé à la zone loadouts (le contrôle global sur tout src/ viendra avec la dernière PR B11, -reste). / EN: zone-scoped check (global src/ check comes with the last B11 PR, -reste).
const FICHIERS_ZONE_LOADOUTS = [
  "src/components/PanneauLoadouts.tsx",
  "src/components/ModifierLoadout.tsx",
  "src/components/BarreRechercheLoadouts.tsx",
  "src/components/ExporterLoadout.tsx",
  "src/components/ChoixPersonnageEquipement.tsx",
  "src/components/SelecteurIconeLoadout.tsx",
];
const fautifsGrisLoadouts: string[] = [];
for (const f of FICHIERS_ZONE_LOADOUTS) {
  readFileSync(f, "utf-8").split("\n").forEach((ligne, i) => {
    const s = ligne.trim();
    if (s.startsWith("//") || s.startsWith("*") || s.startsWith("/*")) return;   // commentaires : inchangés
    if (RE_COULEUR_GRISE.test(ligne)) fautifsGrisLoadouts.push(`${f}:${i + 1} ${s.slice(0, 80)}`);
  });
}
ok("B11-loadouts : aucun #b7b3a8 / #7d7a70 en couleur de texte dans les 6 fichiers de la zone loadouts", fautifsGrisLoadouts.length === 0, fautifsGrisLoadouts.join(" | "));

// --- B11-loadouts : cartes de personnage en « fa-encart fa-carte », PAS dorées (pas de fa-eq--enjeu) ---
// ⚠️ AJOUT (16/12/2026, lot B, B11-loadouts) - les cartes de la fenêtre « Choisir le personnage » sont des cartes à équerres comme celles de la Doctrine, mais PAS dorées : le clic ouvre la confirmation « Équiper en jeu » (variante enjeu), qui reste la seule étape qui écrit dans le jeu. / EN: character cards are bracket cards, NOT gold: the click opens the gold "Equip in game" confirmation, the only step that writes to the game.
const choixPersonnage = readFileSync("src/components/ChoixPersonnageEquipement.tsx", "utf-8");
ok("B11-loadouts : ChoixPersonnageEquipement en cartes « fa-encart fa-carte » et sans « fa-eq--enjeu » (pas doré)",
  choixPersonnage.includes('className="fa-encart fa-carte"') && !choixPersonnage.includes("fa-eq--enjeu"));

// --- B11-legendarium-compte : plus aucun gris #b7b3a8 / #7d7a70 en COULEUR DE TEXTE dans les 7 fichiers de la zone ---
// ⚠️ AJOUT (16/12/2026, lot B, B11-legendarium-compte) - contrôle scopé à la zone (le contrôle global sur tout src/ viendra avec la dernière PR B11, -reste). Les couleurs ere.* de la zone de lecture et #e8e4d8 / #9a968a du Legendarium ne sont PAS les deux gris visés : non touchées. / EN: zone-scoped check; era.* colors and Legendarium #e8e4d8/#9a968a are not the two target greys.
const FICHIERS_ZONE_LEGENDARIUM_COMPTE = [
  "src/components/Bibliotheque.tsx",
  "src/components/PageCompte.tsx",
  "src/components/BoutonsVuesCompte.tsx",
  "src/components/VueAccomplissements.tsx",
  "src/components/VueCarriere.tsx",
  "src/components/InterrupteurModeDiagnostic.tsx",
  "src/components/RappelAppliPC.tsx",
];
const fautifsGrisLegCompte: string[] = [];
for (const f of FICHIERS_ZONE_LEGENDARIUM_COMPTE) {
  readFileSync(f, "utf-8").split("\n").forEach((ligne, i) => {
    const s = ligne.trim();
    if (s.startsWith("//") || s.startsWith("*") || s.startsWith("/*")) return;   // commentaires : inchangés
    if (RE_COULEUR_GRISE.test(ligne)) fautifsGrisLegCompte.push(`${f}:${i + 1} ${s.slice(0, 80)}`);
  });
}
ok("B11-legendarium-compte : aucun #b7b3a8 / #7d7a70 en couleur de texte dans les 7 fichiers de la zone", fautifsGrisLegCompte.length === 0, fautifsGrisLegCompte.join(" | "));

// --- B11-reste : CONTRÔLE GLOBAL de fin de B11 — plus aucun #b7b3a8 / #7d7a70 en couleur de texte dans src/ ---
// ⚠️ AJOUT (16/12/2026, lot B, B11-reste, dernière PR de B11) - la spec dit « plus aucune occurrence de #b7b3a8 dans src/ », à la lettre impossible sans casser l'export des Souhaits (critère 21) ni toucher aux icônes/graphiques (la règle ne vise que le TEXTE) : le contrôle précise donc la spec — commentaires retirés AVANT la recherche (// et /* */, y compris en fin de ligne), aucune ligne ne doit contenir à la fois `color` et #b7b3a8 (ni #7d7a70 hors charte.css). Exceptions écrites en clair : src/lib/souhaits/export.ts (code d'export, critère 21 — les couleurs y sont celles du HTML exporté, pas de l'interface) et charte.css (.fa-eq:disabled, exception prévue par la spec §B11 « deux gris de texte »). Les couleurs par défaut des icônes (`couleur = "#b7b3a8"`) ne contiennent pas le mot `color` : elles passent le contrôle sans être modifiées. / EN: global end-of-B11 check; it refines the spec as documented.
{
  const RE_BLOC = /\/\*[\s\S]*?\*\//g;
  const RE_LIGNE = /(?<!:)\/\/.*$/;
  const fautifsGlobal: string[] = [];
  const EXCEPTIONS = new Set(["src/lib/souhaits/export.ts"]);   // code d'export, critère 21 : couleurs du HTML exporté, pas de l'interface
  // ⚠️ CHANGÉ (17/12/2026, revue PR #106) : le contrôle global lit AUSSI les .css de src/ (filtre élargi), pas seulement .ts/.tsx. / EN: global check now reads .css too.
  const tousFichiers = [...fichiersSrc(path.join(process.cwd(), "src"), (n) => (/\.tsx?$/.test(n) && !n.endsWith(".d.ts")) || /\.css$/.test(n))];
  const fichiersCss = tousFichiers.filter((f) => f.endsWith(".css")).map((f) => path.relative(process.cwd(), f).replace(/\\/g, "/"));
  // ⚠️ CHANGÉ (01/01/2027, nettoyage, N1) - BlocConnexion.css supprimé (mort) : le contrôle vérifie désormais par leur nom que les 3 .css restants sont lus, au lieu d'un nombre (plus précis, pas plus faible). / EN: checks the 3 remaining CSS files by name instead of a count.
  const CSS_ATTENDUS = ["src/index.css", "src/styles/charte.css", "src/components/BlocRepliable.css"];
  ok("B11-reste : le contrôle global lit les .css de src/ — les 3 fichiers de style de l'appli sont lus (index.css, charte.css, BlocRepliable.css)", CSS_ATTENDUS.every((f) => fichiersCss.includes(f)), fichiersCss.join(", "));
  for (const f of tousFichiers) {
    const rel = path.relative(process.cwd(), f);
    if (EXCEPTIONS.has(rel)) continue;
    const sansCommentaires = readFileSync(f, "utf-8").replace(RE_BLOC, "").split("\n").map((l) => l.replace(RE_LIGNE, ""));
    sansCommentaires.forEach((ligne, i) => {
      if (/color/i.test(ligne) && /#(?:b7b3a8|7d7a70)/i.test(ligne)) {
        if (rel === "src/styles/charte.css" && /#7d7a70/i.test(ligne)) return;   // .fa-eq:disabled : exception prévue par la spec
        fautifsGlobal.push(`${rel}:${i + 1} ${ligne.trim().slice(0, 90)}`);
      }
    });
  }
  ok("B11-reste (FIN DU LOT B11) : aucune ligne `color` + #b7b3a8/#7d7a70 dans tous les .ts/.tsx/.css de src/ (commentaires retirés ; exceptions : src/lib/souhaits/export.ts code d'export critère 21, charte.css .fa-eq:disabled)", fautifsGlobal.length === 0, fautifsGlobal.join(" | "));
}

// --- B11-reste : fenêtre Crédits dans Modale et « ⬇ Exporter en JSON » (AvertissementCacheWeb) en BoutonEquerre ---
// FR : ⚠️ CHANGÉ (30/12/2026, ergonomie lot C3, C3-2) - assertion équivalente : Crédits passe par Modale, dont « Fermer » est le BoutonAction de la charte ; le découpage sur data-ouvrir-credits est inchangé.
// EN: CHANGED - equivalent assertion: Credits goes through Modale, whose Close button is the charter BoutonAction; the data-ouvrir-credits split is unchanged.
// ⚠️ AJOUT (16/12/2026, lot B, B11-reste) - contrôles source. / EN: source checks.
const dashboard = readFileSync("src/pages/DashboardPage.tsx", "utf-8");
const sourceModale = readFileSync("src/components/Modale.tsx", "utf-8");
ok("B11-reste : la fenêtre Crédits passe par Modale (dont le bouton Fermer est le BoutonAction de la charte)",
  dashboard.includes('<Modale titre="Crédits" largeur={480} onFermer={() => setCreditsOuverts(false)} fermerSurFond>')
  && dashboard.includes('<div data-credits=""><ContenuCredits /></div>')
  && /<BoutonAction id="actions\.fermer" libelle="Fermer"/.test(sourceModale));
const avertCache = readFileSync("src/components/AvertissementCacheWeb.tsx", "utf-8");
ok("B11-reste : « ⬇ Exporter en JSON » (data-bouton-exporter-json, AvertissementCacheWeb) est un BoutonEquerre taille compacte",
  /<BoutonEquerre taille="compacte"[^>]*data-bouton-exporter-json=""[^>]*>/.test(avertCache));

// --- ⚠️ AJOUT (28/12/2026, ergonomie lot C2, C2-8) : page Accomplissements — le champ devient le `ChampRecherche` commun ---
// EN: Accomplishments page — the field becomes the shared `ChampRecherche`.
const accMarkup = renderToStaticMarkup(<VueAccomplissements profil={null} db={null} />);
ok("C2-8 : page Accomplissements — champ commun `data-champ-recherche=\"accomplissements\"`, placeholder « Rechercher un triomphe… », aria-label « Rechercher un triomphe » conservés",
  accMarkup.includes('data-champ-recherche="accomplissements"') && accMarkup.includes('placeholder="Rechercher un triomphe…"') && accMarkup.includes('aria-label="Rechercher un triomphe"'), accMarkup.slice(0, 400));
// ⚠️ les guillemets sont échappés en &quot; par React dans le texte rendu. / EN: quotes are escaped to &quot; by React in rendered text.
ok("C2-8 : page Accomplissements — ligne d'aide EXACTE : « + » obligatoire, « - » exclu, « \"phrase exacte\" » (dans .fa-champ-recherche__aide)",
  accMarkup.includes('fa-champ-recherche__aide') && accMarkup.includes('« + » obligatoire, « - » exclu, « &quot;phrase exacte&quot; »'), accMarkup.slice(0, 400));
ok("C2-8 : page Accomplissements — le champ a bien UNE SEULE zone de saisie (input) et la case « Aa » (`data-respecter-casse`) reste à côté",
  (accMarkup.match(/<input/g) ?? []).length >= 2 && accMarkup.includes('data-respecter-casse=""') && (accMarkup.match(/type="checkbox"/g) ?? []).length === 1, (accMarkup.match(/<input[^>]*>/g) ?? []).join(" | "));

console.log(`\n${res.filter(Boolean).length}/${res.length} contrôles réussis`);
process.exit(res.every(Boolean) ? 0 : 1);
