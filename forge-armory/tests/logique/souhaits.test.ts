// FR : ⚠️ AJOUT (02/12/2026, chantier draft-souhaits, TODO §29) - TESTS du socle « Souhaits » (`src/lib/souhaits/stockage.ts`, spec SPEC-SOUHAITS-2026-12-02 VALIDÉE) : CRUD localStorage (stockage injecté), refus de doublon, classement cinétiques→énergétiques→lourdes, et le MOTEUR DE RAPPROCHEMENT du §3.6 : badge par perk (« je l'ai quelque part »), badge « ★ exemplaire complet » (UN SEUL et même exemplaire — deux demi-exemplaires ≠ un complet), badge désignant l'emplacement de l'exemplaire, aucun badge sans exemplaire. Export/import JSON (aller-retour, entrées invalides).
// EN: tests of the Souhaits core: CRUD, duplicate refusal, slot ordering, the §3.6 matching engine (per-perk badge, single-instance complete badge), JSON round-trip.
import { ajouterSouhait, classerSouhaits, CATEGORIES_ARME, CLE_STOCKAGE, emplacementsPossedes, exporterSouhaits, importerSouhaits, listerSouhaits, modifierSouhait, rapprocherInventaire, supprimerSouhait, type ExemplairePossede, type Souhait } from "../../src/lib/souhaits/stockage";

const res: boolean[] = [];
const ok = (nom: string, cond: unknown, detail?: unknown) => { res.push(!!cond); console.log(cond ? "✅" : "❌", nom); if (!cond && detail !== undefined) console.log("   détail :", JSON.stringify(detail)); };

function fauxStockage() {
  const stockage: Record<string, string> = {};
  return {
    s: {
      getItem: (k: string) => stockage[k] ?? null,
      setItem: (k: string, v: string) => { stockage[k] = v; },
      removeItem: (k: string) => { delete stockage[k]; },
    },
    brut: stockage,
  };
}

function souhait(nom: string, hash: number, categorie: Souhait["categorie"], perks: Record<number, number>): Omit<Souhait, "id" | "ajouteLe"> {
  return { hashArme: hash, nomArme: nom, categorie, perksVisées: perks };
}

const Z = { A: 111, B: 222, C: 333, D: 444 };
const wish = souhait("Arme X", 555, "energie", { 6: Z.A, 7: Z.B, 8: Z.C, 9: Z.D });

// exemplaire : perks par colonne + emplacement
const ex = (perks: Record<number, number>, emplacement: string): ExemplairePossede => ({ perksParColonne: perks, emplacement: emplacement });

// ---------- 1. CRUD ----------
const { s } = fauxStockage();
ok("liste vide au départ", listerSouhaits(s).length === 0);
ok("ajout ok", ajouterSouhait(wish, s).ok);
ok("le souhait ajouté est relu tel quel (nom, catégorie, perks)", (() => { const l = listerSouhaits(s); return l.length === 1 && l[0].nomArme === "Arme X" && l[0].categorie === "energie" && l[0].perksVisées[6] === Z.A; })());
ok("doublon REFUSÉ : même modèle + EXACTEMENT le même roll (décision du 02/12, retour d'aperçu)", ajouterSouhait(wish, s).ok === false);
ok("même modèle + roll DIFFÉRENT : AUTORISÉ (un roll PvP + un roll PvE)", ajouterSouhait(souhait("Arme X", 555, "energie", { 6: Z.B, 7: Z.A }), s).ok === true && listerSouhaits(s).length === 2);
ok("la liste contient bien DEUX souhaits de la même arme", listerSouhaits(s).filter((x) => x.hashArme === 555).length === 2);
ok("modification ok (perks visées changées)", (() => { const id = listerSouhaits(s)[0].id; const r = modifierSouhait(id, { perksVisées: { 6: Z.B, 7: Z.C } }, s); return r.ok && listerSouhaits(s)[0].perksVisées[6] === Z.B; })());
ok("suppression ok (il reste l'autre roll)", (() => { const id = listerSouhaits(s)[0].id; return supprimerSouhait(id, s).ok && listerSouhaits(s).length === 1; })());
ok("suppression du second roll : liste vide", (() => { const id = listerSouhaits(s)[0].id; return supprimerSouhait(id, s).ok && listerSouhaits(s).length === 0; })());
ok("suppression d'un id inconnu = refus", supprimerSouhait("n'existe-pas", s).ok === false);
ok("corruption localStorage → liste vide, pas d'exception", (() => { s.setItem(CLE_STOCKAGE, "{pas un json"); return listerSouhaits(s).length === 0; })());

// ---------- 2. classement (cinétiques → énergétiques → lourdes, spec §3.2) ----------
const { s: s2 } = fauxStockage();
ajouterSouhait(souhait("Lourde 1", 1, "lourde", {}), s2);
ajouterSouhait(souhait("Cinétique 1", 2, "cinetique", {}), s2);
ajouterSouhait(souhait("Énergétique 1", 3, "energie", {}), s2);
ajouterSouhait(souhait("Cinétique 2", 4, "cinetique", {}), s2);
const groupes = classerSouhaits(listerSouhaits(s2));
ok("classement : ordre cinétiques → énergétiques → lourdes", groupes.map((g) => g.categorie).join(",") === "cinetique,energie,lourde");
ok("classement : libellés affichables", groupes[0].libelle === "Armes cinétiques" && groupes[1].libelle === "Armes énergétiques" && groupes[2].libelle === "Armes lourdes");
ok("classement : 2 cinétiques, catégories sans souhahit absentes", groupes[0].souhaits.length === 2 && groupes[1].souhaits.length === 1 && groupes[2].souhaits.length === 1);
ok("CATEGORIES_ARME : l'ordre constant est exposé", CATEGORIES_ARME.join(",") === "cinetique,energie,lourde");

// ---------- 3. rapprochement (spec §3.6) ----------
const w = { id: "w", hashArme: 555, nomArme: "Arme X", categorie: "energie" as const, perksVisées: { 6: Z.A, 7: Z.B, 8: Z.C, 9: Z.D }, ajouteLe: "2026" };
// 0 exemplaire : aucun badge, jamais de faux « obtenue »
const r0 = rapprocherInventaire(w, []);
ok("0 exemplaire : aucune perk trouvée, aucun badge complet", Object.values(r0.perksTrouvées).every((v) => !v) && r0.exemplaireComplet === null);
// 1 exemplaire partiel (A et B seulement)
const rPartiel = rapprocherInventaire(w, [ex({ 6: Z.A, 7: Z.B, 8: 999, 9: 888 }, "au Coffre")]);
ok("exemplaire partiel : badges sur les perks A et B seules", rPartiel.perksTrouvées[6] === true && rPartiel.perksTrouvées[7] === true && rPartiel.perksTrouvées[8] === false && rPartiel.perksTrouvées[9] === false);
ok("exemplaire partiel : PAS de badge complet", rPartiel.exemplaireComplet === null);
// deux demi-exemplaires (A,B sur l'un ; C,D sur l'autre) ≠ un complet
const rDeux = rapprocherInventaire(w, [ex({ 6: Z.A, 7: Z.B }, "sur Titan"), ex({ 8: Z.C, 9: Z.D }, "au Coffre")]);
ok("deux demi-exemplaires : les 4 perks ont leur badge (« je l'ai quelque part »)", Object.values(rDeux.perksTrouvées).every((v) => v));
ok("deux demi-exemplaires : PAS de badge complet (spéc §3.6.3)", rDeux.exemplaireComplet === null);
// un seul et même exemplaire complet → badge + EMPLACEMENT de l'exemplaire (décision 02/12 : le badge s'affiche sur l'exemplaire concerné)
const rComplet = rapprocherInventaire(w, [ex({ 6: Z.B, 7: Z.A }, "sur Titan"), ex({ 6: Z.A, 7: Z.B, 8: Z.C, 9: Z.D }, "au Coffre")]);
ok("exemplaire complet : badge présent", rComplet.exemplaireComplet !== null);
ok("exemplaire complet : le badge désigne l'EMPLACEMENT de l'exemplaire complet (« au Coffre »)", rComplet.exemplaireComplet === "au Coffre");
// la pièce maîtresse n'entre PAS dans le badge (décision 02/12 : perks seules)
ok("badge complet = perks seules (la pièce maîtresse est hors moteur)", rComplet.exemplaireComplet === "au Coffre" && !("pièceMaîtresse" in rComplet));

// emplacements de possession (ligne de la carte)
ok("emplacements possédés : liste sans doublon, ordre de lecture", emplacementsPossedes([ex({}, "sur Titan"), ex({}, "au Coffre"), ex({}, "sur Titan")]).join("|") === "sur Titan|au Coffre");
ok("emplacements possédés : [] = jamais obtenue", emplacementsPossedes([]).length === 0);

// ---------- 4. export / import JSON ----------
const { s: s3 } = fauxStockage();
ajouterSouhait(wish, s3);
const json = exporterSouhaits(listerSouhaits(s3));
const { s: s4 } = fauxStockage();
const imp = importerSouhaits(json, s4);
ok("export → import : aller-retour complet", imp.ok && imp.imports === 1 && listerSouhaits(s4)[0].nomArme === "Arme X");
ok("import remplace TOUTE la liste", importerSouhaits(exporterSouhaits([listerSouhaits(s4)[0], { ...listerSouhaits(s4)[0], id: "x", hashArme: 9, nomArme: "Autre" }]), s4).ok && listerSouhaits(s4).length === 2);
ok("import d'un JSON invalide = refus, rien n'est écrit", importerSouhaits("n'est pas du json", s4).ok === false && listerSouhaits(s4).length === 2);
ok("import d'une version inconnue = refus", importerSouhaits(JSON.stringify({ version: 99, souhaits: [] }), s4).ok === false);
ok("import sans aucun souhait valide = refus", importerSouhaits(JSON.stringify({ version: 1, souhaits: [{ nimporte: true }] }), s4).ok === false);

console.log(`\n${res.filter(Boolean).length}/${res.length} contrôles réussis`);
process.exit(res.every(Boolean) ? 0 : 1);
