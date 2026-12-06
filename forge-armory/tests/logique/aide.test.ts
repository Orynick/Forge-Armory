// FR : ⚠️ AJOUT (06/12/2026, chantier draft-aide, SPEC-AIDE-2026-12-06 §5.4) - TESTS du contenu du menu « Aide » (`src/data/aide.ts`) : une entrée par fonctionnalité de la §2 de la spec, ids uniques, titres et textes non vides et courts (règle « 2 à 4 phrases max »). / EN: tests of the Help menu's static content (one entry per spec §2 feature, unique ids, non-empty short title/text).
import { ENTREES_AIDE } from "../../src/data/aide";

const res: boolean[] = [];
const ok = (nom: string, cond: unknown, detail?: unknown) => { res.push(!!cond); console.log(cond ? "✅" : "❌", nom); if (!cond && detail !== undefined) console.log("   détail :", JSON.stringify(detail)); };

// ---------- 1. toutes les fonctionnalités de la spec §2 sont présentes ----------
const idsAttendus = [
  "connexion", "analyseur", "contexte", "mon-build", "recherche", "inventaire", "forge",
  "optimiseur", "loadouts", "partage", "souhaits", "legendarium", "compte",
];
ok("13 entrées (une par fonctionnalité de la spec §2)", ENTREES_AIDE.length === idsAttendus.length, ENTREES_AIDE.length);
ok("chaque fonctionnalité attendue a son entrée, dans l'ordre du menu", idsAttendus.every((id, i) => ENTREES_AIDE[i]?.id === id), ENTREES_AIDE.map((e) => e.id));

// ---------- 2. structure : ids uniques, titres et textes non vides ----------
ok("ids tous uniques", new Set(ENTREES_AIDE.map((e) => e.id)).size === ENTREES_AIDE.length);
ok("chaque entrée a un titre non vide", ENTREES_AIDE.every((e) => e.titre.trim().length > 0));
ok("chaque entrée a un texte non vide", ENTREES_AIDE.every((e) => e.texte.trim().length > 0));

// ---------- 3. concision (règle spec §4 : 2 à 4 phrases, menu compact) ----------
ok("chaque texte fait au plus 4 phrases ('. ' max 4)", ENTREES_AIDE.every((e) => (e.texte.match(/[.!?](?:\s|$)/g) ?? []).length <= 4), ENTREES_AIDE.map((e) => (e.texte.match(/[.!?](?:\s|$)/g) ?? []).length));
ok("chaque texte reste court (moins de 600 caractères)", ENTREES_AIDE.every((e) => e.texte.length <= 600), ENTREES_AIDE.map((e) => e.texte.length));

// ---------- 4. le contenu ne promet rien de faux ----------
ok("l'entrée connexion rappelle que le mot de passe n'est jamais vu", ENTREES_AIDE.find((e) => e.id === "connexion")!.texte.includes("mot de passe"));
ok("l'entrée forge distingue bien simulation locale et écriture réelle en jeu", (() => { const t = ENTREES_AIDE.find((e) => e.id === "forge")!.texte; return t.includes("SIMULER") && t.includes("réel"); })());
ok("l'entrée loadouts mentionne le cache du navigateur (version web)", ENTREES_AIDE.find((e) => e.id === "loadouts")!.texte.includes("cache"));

console.log(`\n${res.filter(Boolean).length}/${res.length} contrôles réussis`);
process.exit(res.every(Boolean) ? 0 : 1);
