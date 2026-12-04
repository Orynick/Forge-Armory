// FR : ⚠️f AJOUT (02/12/2026, chantier draft-souhaits, TODO §29, lot 4, spec §3.5 VALIDÉE) - TESTS de l'export infographique des Souhaits (`src/lib/souhaits/export.ts`) : page HTML AUTONOME (titre + version, CSP images bungie.net uniquement, AUCUN script), sections dans l'ordre donné (cinétiques → énergétiques → lourdes — l'appelant classe), 2/3 colonnes, badges ✔ par perk et ★ sur l'emplacement complet, « jamais obtenue », échappement HTML des textes, filigrane logo, crédit Bungie. Données INJECTÉES : testable sans Manifest.
// EN: tests of the wishlist infographic export: standalone page, CSP, sections, columns, badges, escaping, watermark, credit — injected data, no Manifest needed.
import { souhaitsVersHtml, type SectionSouhaitsExport } from "../../src/lib/souhaits/export";
import type { Souhait } from "../../src/lib/souhaits/stockage";

const res: boolean[] = [];
const ok = (nom: string, cond: unknown, detail?: unknown) => { res.push(!!cond); console.log(cond ? "✅" : "❌", nom); if (!cond && detail !== undefined) console.log("   détail :", JSON.stringify(detail)); };

function souhaite(nom: string, categorie: Souhait["categorie"], perks: Record<number, number> = {}): Souhait {
  return { id: `id-${nom}`, hashArme: 1, nomArme: nom, categorie, perksVisées: perks, ajouteLe: "2026-12-02" };
}

const sections: SectionSouhaitsExport[] = [
  { libelle: "Armes cinétiques", entrees: [{ souhait: souhaite("Fusil à <impulsion> & «dur»", "cinetique", { 6: 111, 7: 222 }), perksNommées: { 6: "Perk A", 7: "Perk B" }, icone: "https://www.bungie.net/img/test.png", source: "Épreuve", emplacements: ["sur Titan", "au Coffre"], emplacementComplet: "au Coffre", perksTrouvées: { 6: true, 7: false } }] },
  { libelle: "Armes énergétiques", entrees: [{ souhait: souhaite("Arme jamais obtenue", "energie"), perksNommées: {}, emplacements: [], emplacementComplet: null, perksTrouvées: {} }] },
  { libelle: "Armes lourdes", entrees: [] },
];

const html = souhaitsVersHtml({ version: "0.7.1", nbColonnes: 2, sections });

// ---------- 1. structure de la page ----------
ok("page HTML autonome : doctype + lang fr + charset", html.startsWith("<!doctype html>") && html.includes('<html lang="fr">') && html.includes('charset="utf-8"'));
ok("CSP : images bungie.net UNIQUESMENT, styles inline, rien d'autre", html.includes("default-src 'none'; img-src https://www.bungie.net/; style-src 'unsafe-inline'"));
ok("AUCUN script dans la page d'export", !html.includes("<script"));
ok("titre : « Forge Armory — Souhaits »", html.includes("<title>Forge Armory — Souhaits</title>") && html.includes("Forge Armory — Souhaits"));
ok("la version de l'appli apparaît (v0.7.1)", html.includes("v0.7.1"));
ok("filigrane logo présent (div.filigrane + svg)", html.includes('class="filigrane"') && html.includes("<svg"));
ok("mention « mise en image » + crédit Bungie / Destiny 2 en pied de page", html.includes("Mise en image par Forge Armory") && html.includes("Bungie") && html.includes("Destiny 2"));
ok("mention non-affiliation (projet de fan)", html.includes("non affilié"));

// ---------- 2. sections & colonnes ----------
ok("sections dans l'ORDRE donné (cinétiques puis énergétiques)", html.indexOf("Armes cinétiques") < html.indexOf("Armes énergétiques"));
ok("section VIDE absente (Armes lourdes n'apparaît pas)", !html.includes("Armes lourdes"));
ok("2 colonnes demandées → repeat(2,...)", html.includes("repeat(2,minmax(0,1fr))"));
ok("3 colonnes demandées → repeat(3,...)", souhaitsVersHtml({ version: "x", nbColonnes: 3, sections: [{ libelle: "S", entrees: sections[0].entrees }] }).includes("repeat(3,minmax(0,1fr))"));

// ---------- 3. cartes ----------
ok("icône bungie.net du modèle incluse", html.includes("https://www.bungie.net/img/test.png"));
ok("icône d'une AUTRE origine REFUSÉE (sécurité, même règle que la fiche)", !souhaitsVersHtml({ version: "x", nbColonnes: 2, sections: [{ libelle: "S", entrees: [{ ...sections[0].entrees[0], icone: "https://exemple.malveillant/x.png" }] }] }).includes("exemple.malveillant"));
ok("ÉCHAPPEMENT : « < » et « & » du nom d'arme neutralisés", html.includes("Fusil à &lt;impulsion&gt;") && !html.includes("<impulsion>"));
ok("badge ✔ sur la perk trouvée, ◯ sur l'autre", html.includes("✔ Perk A") && html.includes("◯ Perk B"));
ok("perk SANS badge quand aucun exemplaire n'est chargé (jamais de faux « obtenue »)", !souhaitsVersHtml({ version: "x", nbColonnes: 2, sections: [{ libelle: "S", entrees: [{ ...sections[1].entrees[0], perksNommées: { 6: "Perk X" }, souhait: { ...sections[1].entrees[0].souhait, perksVisées: { 6: 111 } }, perksTrouvées: { 6: false } }] }] }).includes("✔"));
ok("« jamais obtenue » pour un modèle non possédé", html.includes("jamais obtenue"));
ok("possession listée + ★ SUR l'emplacement complet (« ★ au Coffre »)", html.includes("possédée : sur Titan,") && html.includes("★ au Coffre"));
ok("aucune perk visée → mention explicite", souhaitsVersHtml({ version: "x", nbColonnes: 2, sections: [{ libelle: "S", entrees: sections[1].entrees }] }).includes("— aucune perk visée —"));
ok("liste vide : message « Aucun souhait »", souhaitsVersHtml({ version: "x", nbColonnes: 2, sections: [] }).includes("Aucun souhait"));

console.log(`\n${res.filter(Boolean).length}/${res.length} contrôles réussis`);
process.exit(res.every(Boolean) ? 0 : 1);
