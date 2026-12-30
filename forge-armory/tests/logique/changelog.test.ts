// FR : ⚠️f AJOUT (04/12/2026, TODO §33, SPEC-CHANGELOG-2026-12-04) - suite du moteur markdown-lite du CHANGELOG (lib/changelog.ts : blocs titres/sections/listes/citations/paragraphes, gras) + câblage (bouton en bas de page à côté de « Crédits », fenêtre embarquant CHANGELOG.md au build — site ET application).
// EN: CHANGELOG markdown-lite engine suite + wiring controls.

const res: boolean[] = [];
const ok = (nom: string, cond: unknown, detail?: unknown) => { res.push(!!cond); console.log(cond ? "✅" : "❌", nom); if (!cond && detail !== undefined) console.log("   détail :", JSON.stringify(detail)); };
import { analyserChangelog, segmentsGras } from "../../src/lib/changelog";
import { readFileSync } from "node:fs";

const CHEMIN_CHANGELOG = "CHANGELOG.md";

// moteur : structure des blocs
{
  const b = analyserChangelog("# Titre\n\n## Section\n\n- un\n- deux\n\n> citation 1\n> citation 2\n\nParagraphe simple.\n\n---\n");
  ok("titre « # » analysé", b[0].type === "titre" && b[0].texte === "Titre");
  ok("section « ## » analysée", b[1].type === "section" && b[1].texte === "Section");
  ok("liste « - » consécutive en UN bloc", b[2].type === "liste" && (b[2] as { items: string[] }).items.length === 2);
  ok("citation « > » consécutive en UN bloc", b[3].type === "citation" && (b[3] as { lignes: string[] }).lignes.length === 2);
  ok("paragraphe analysé", b[4].type === "paragraphe" && b[4].texte === "Paragraphe simple.");
  ok("« --- » et lignes vides ignorés", b.length === 5);
  ok("texte vide : aucun bloc", analyserChangelog("").length === 0);
  const c = analyserChangelog("- a\nparagraphe\n- b\n");
  ok("une liste est coupée par un paragraphe (deux blocs liste)", c.filter((x) => x.type === "liste").length === 2);
}

// moteur : gras
{
  const s = segmentsGras("avant **gras** après");
  ok("gras « **…** » segmenté (3 segments)", s.length === 3 && s[1].gras && s[1].texte === "gras");
  const s2 = segmentsGras("**tout gras**");
  ok("texte entièrement gras", s2[0].gras && s2[0].texte === "tout gras");
  ok("paire non fermée : texte simple", segmentsGras("a ** b").every((x) => !x.gras));
  ok("morceaux vides retirés", segmentsGras("**a**").length === 1);
}

// FR : ⚠️ CHANGÉ (30/12/2026, ergonomie lot C3, C3-4) - câblage : rôle redéfini le 30/12/2026 (spec C3, Q8) ; assertions inchangées.
// EN: wiring: role redefined on 30/12/2026 (C3 spec, Q8); assertions unchanged.
{
  const fichier = readFileSync(CHEMIN_CHANGELOG, "utf-8");
  ok("CHANGELOG.md : titre « # Changelog »", fichier.startsWith("# Changelog"));
  const b = analyserChangelog(fichier);
  ok("CHANGELOG.md : au moins un titre et une citation (rôle annoncé)", b.some((x) => x.type === "titre") && b.some((x) => x.type === "citation"));
  const dash = readFileSync("src/pages/DashboardPage.tsx", "utf-8");
  ok("bouton « Changelog » en bas de page, à côté de « Crédits » (data-ouvrir-changelog)", /data-ouvrir-changelog=""\s*onClick=\{\(\) => setChangelogOuvert\(true\)\}/.test(dash) && dash.indexOf("data-ouvrir-changelog") > dash.indexOf("data-ouvrir-credits"));
  ok("la fenêtre est montée avec FenetreChangelog", /changelogOuvert && <FenetreChangelog onFermer=\{\(\) => setChangelogOuvert\(false\)\} \/>/.test(dash));
  const fen = readFileSync("src/components/FenetreChangelog.tsx", "utf-8");
  ok("le contenu est EMBARQUÉ au build (CHANGELOG.md?raw, aucune requête réseau)", /from "..\/..\/CHANGELOG.md\?raw"/.test(fen) && !/fetch\(/.test(fen));
  ok("fenêtre accessible (role=dialog, aria-modal, aria-label Changelog, bouton Fermer)", /role="dialog" aria-modal="true" aria-label="Changelog" data-changelog=""/.test(fen) && /data-fermer-changelog=""/.test(fen));
}

if (!res.every(Boolean)) process.exit(1);
console.log(`\n${res.filter(Boolean).length}/${res.length} contrôles réussis`);
