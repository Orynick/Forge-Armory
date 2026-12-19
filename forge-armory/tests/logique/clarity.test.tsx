// FR : ⚠️ AJOUT (30/11/2026, branche draft-stats-arme, LOT 4) - tests de la base de descriptions CLARITY (Live-Clarity-Database) : parsing tolérant du format réel (vérifié sur le dépôt le 30/11/2026), décision de retéléchargement via versions.json, orchestration avec dépendances factices (cache à jour / version changée / hors ligne / format cassé / détection au démarrage suivant), texte d'infobulle. ⚠️ CHANGÉ (19/12/2026, lot C1, C1-1) : plus de `SectionClarity` ni d'encart repliable (supprimés, spec §2.3) ; le rendu des lignes (`LignesClarity`, réutilisé par l'infobulle de perk) et la ligne de crédit des fenêtres (`LigneCreditClarity`) sont testés. Critères d'acceptation 13-15 de la spec d'origine, critère 8 de la spec C1.
// EN: ⚠️ ADDED - tests of the CLARITY descriptions base: tolerant parsing of the real format, download decision via versions.json, orchestration with fake deps, tooltip text. ⚠️ CHANGED (2026-12-19, lot C1, C1-1): no more `SectionClarity` or collapsible box (removed, spec §2.3); the lines rendering (`LignesClarity`, reused by the perk tooltip) and the windows' credit line (`LigneCreditClarity`) are tested.
import { renderToStaticMarkup } from "react-dom/server";
import {
  deciderTelechargement,
  extraireDescription,
  normaliserBaseClarity,
  resoudreBaseClarity,
  texteClarityPourInfobulle,
  type CacheClarity,
  type DepsClarity,
} from "../../src/lib/clarity/baseClarity";
import { LignesClarity, LigneCreditClarity } from "../../src/components/DescriptionClarity";

const res: boolean[] = [];
const ok = (nom: string, cond: unknown, detail?: unknown) => { res.push(!!cond); console.log(cond ? "✅" : "❌", nom); if (!cond && detail !== undefined) console.log("   détail :", String(typeof detail === "string" ? detail : JSON.stringify(detail)).slice(0, 500)); };

// ---------- fixture au format RÉEL de descriptions/clarity.json (entrée Rampage 288411554, vérifiée sur le dépôt) ----------
const ENTREE_RAMPAGE = {
  hash: 288411554,
  name: "Rampage",
  type: "Weapon Trait Enhanced",
  lastUpload: 1709252348445,
  uploadedBy: "Stardust",
  descriptions: {
    en: [
      { linesContent: [{ text: "Weapon Kills grant a Stack of Rampage. Maximum of 3 Stacks." }] },
      { classNames: ["spacer"] },
      { linesContent: [{ text: "Stacks expire one at a time every " }, { text: "\u{1F445}", classNames: ["enhancedArrow"] }, { text: "5 seconds." }] },
      { classNames: ["spacer"] },
      { linesContent: [{ text: "Grants a 10%|21%|33.1% damage increase at 1|2|3 Stacks." }] },
      { linesContent: [{ text: "PvE: 10%|21%|33.1%. " }, { text: "PvP: 10%|21%|33%.", classNames: ["pvp"] }] },
      { linesContent: [{ text: "Research: " }, { text: "d2clarity.com", classNames: ["link"], link: "https://d2clarity.com", title: "Clarity" }] },
    ],
  },
};
const ENTREE_KILL_CLIP = {
  hash: 1015611457,
  name: "Kill Clip",
  type: "Weapon Trait",
  descriptions: { en: [{ linesContent: [{ text: "Finishing a reload within 3.6 seconds of a kill grants 25% increased damage for 5 seconds." }] }] },
};
const BASE_V1 = { "288411554": ENTREE_RAMPAGE, "1015611457": ENTREE_KILL_CLIP };
const BASE_V2 = { "288411554": { ...ENTREE_RAMPAGE, descriptions: { en: [{ linesContent: [{ text: "Grants a 10%|21%|33.1%|43% damage increase at 1|2|3|4 Stacks." }] }] } }, "1015611457": ENTREE_KILL_CLIP };

// ---------- 1. parsing (format réel) ----------
const desc = extraireDescription(ENTREE_RAMPAGE);
ok("parse : hash + nom + type lus", !!desc && desc.hash === 288411554 && desc.nom === "Rampage" && desc.type === "Weapon Trait Enhanced", desc);
ok("parse : 7 blocs = 7 lignes (spacers conservés comme séparateurs)", !!desc && desc.lignes.length === 7 && desc.lignes.filter((l) => l.separateur).length === 2, desc?.lignes);
ok("parse : les linesContent d'un bloc sont JOINTS (phrase éclatée) et la flèche 👅 + marqueur enhancedArrow sont rendus", !!desc && desc.lignes[2].texte === "Stacks expire one at a time every \u{1F445}5 seconds." && desc.lignes[2].amelioree, desc?.lignes[2]);
ok("parse : marqueurs pve/pvp relevés sur la bonne ligne", !!desc && !desc.lignes[5].pve && desc.lignes[5].pvp, desc?.lignes[5]);
ok("parse : lien de la ligne conservé", !!desc && desc.lignes[6].lien === "https://d2clarity.com", desc?.lignes[6]);

// ---------- 2. lecture TOLÉRANTE (si Clarity change de format, rien ne casse) ----------
ok("tolérant : hash non numérique → null", extraireDescription({ hash: "abc", descriptions: { en: [] } }) === null);
ok("tolérant : pas de descriptions → null", extraireDescription({ hash: 1 }) === null);
ok("tolérant : descriptions.en pas un tableau → null", extraireDescription({ hash: 2, descriptions: { en: "non" } }) === null);
ok("tolérant : blocs vides → null (jamais d'encart vide)", extraireDescription({ hash: 3, descriptions: { en: [] } }) === null);
ok("tolérant : entrée null / non-objet → null", extraireDescription(null) === null && extraireDescription("x") === null);
ok("tolérant : blocs non-objets ignorés, entrée lisible sinon", extraireDescription({ hash: 4, descriptions: { en: [null, { linesContent: [{ text: "OK." }] }, 42] } })?.lignes.length === 1);

// ---------- 3. normalisation de la base entière ----------
const map = normaliserBaseClarity(BASE_V1);
ok("base : objet keyé par hash-chaîne → 2 descriptions indexées par hash numérique", map.size === 2 && map.get(288411554)?.nom === "Rampage" && map.get(1015611457) !== undefined);
ok("base : forme tableau acceptée aussi", normaliserBaseClarity([ENTREE_RAMPAGE]).size === 1);
ok("base : entrées illisibles ignorées, base garbage → map vide", normaliserBaseClarity({ a: { hash: "x" }, b: null }).size === 0 && normaliserBaseClarity(null).size === 0 && normaliserBaseClarity("zzz").size === 0);

// ---------- 4. décision de retéléchargement ----------
ok("version : identique au cache → PAS de retéléchargement", deciderTelechargement(2.0646, 2.0646) === false);
ok("version : différente → retéléchargement", deciderTelechargement(2.07, 2.0646) === true);
ok("version : pas de cache → retéléchargement", deciderTelechargement(2.0646, null) === true);
ok("version : version distante illisible → JAMAIS de retéléchargement (le cache n'est pas sacrifié)", deciderTelechargement("x", null) === false && deciderTelechargement(NaN, 1) === false && deciderTelechargement(undefined, null) === false);

// ---------- 5. orchestration avec dépendances factices ----------
function faussesDeps(over: Partial<DepsClarity> & { cache?: CacheClarity | null; versions?: unknown; base?: unknown; echecVersions?: boolean; echecBase?: boolean }) {
  const appels = { lireBase: 0, ecrireCache: 0 };
  let cache = over.cache ?? null;
  const dep: DepsClarity = {
    lireVersions: async () => { if (over.echecVersions) throw new Error("hors ligne"); return over.versions; },
    lireBase: async () => { appels.lireBase++; if (over.echecBase) throw new Error("hors ligne"); return over.base; },
    lireCache: async () => cache,
    ecrireCache: async (v, brut) => { appels.ecrireCache++; cache = { version: v, brut }; },
  };
  return { dep, appels, getCache: () => cache };
}

// 5a. cache à jour : pas de retéléchargement, base servie depuis le cache
{
  const f = faussesDeps({ cache: { version: 2.0646, brut: BASE_V1 }, versions: { descriptions: 2.0646 }, base: BASE_V2 });
  const r = await resoudreBaseClarity(f.dep);
  ok("orchestration : cache à jour → base NON retéléchargée, descriptions servies depuis le cache", r.telecharge === false && f.appels.lireBase === 0 && r.descriptions.get(288411554)?.lignes[4].texte.includes("33.1% damage") && f.appels.ecrireCache === 0, r);
}
// 5b. version changée : retéléchargement + écriture du cache + nouvelle base en mémoire
{
  const f = faussesDeps({ cache: { version: 2.0646, brut: BASE_V1 }, versions: { descriptions: 2.07 }, base: BASE_V2 });
  const r = await resoudreBaseClarity(f.dep);
  ok("orchestration : version changée → retéléchargement, cache réécrit (version 2.07), nouvelle base servie", r.telecharge === true && f.appels.lireBase === 1 && f.appels.ecrireCache === 1 && r.version === 2.07 && r.descriptions.get(288411554)?.lignes[0].texte.includes("4 Stacks"), { telecharge: r.telecharge, version: r.version });
}
// 5c. hors ligne (versions.json illisible) : la dernière copie du cache sert (critère 14)
{
  const f = faussesDeps({ cache: { version: 2.0646, brut: BASE_V1 }, echecVersions: true, echecBase: true });
  const r = await resoudreBaseClarity(f.dep);
  ok("orchestration : hors ligne → dernière copie du cache servie, aucun retéléchargement, rien ne lève", r.telecharge === false && f.appels.lireBase === 0 && r.descriptions.size === 2 && r.version === 2.0646, r);
}
// 5d. pas de cache + téléchargement impossible → base vide, rien ne lève
{
  const f = faussesDeps({ cache: null, versions: { descriptions: 2.07 }, echecBase: true });
  const r = await resoudreBaseClarity(f.dep);
  ok("orchestration : pas de cache + hors ligne → map vide, version null, AUCUNE exception", r.descriptions.size === 0 && r.version === null && r.telecharge === false);
}
// 5e. format cassé (base illisible) avec cache présent : retombe sur le cache
{
  const f = faussesDeps({ cache: { version: 2.0646, brut: BASE_V1 }, versions: { descriptions: 2.07 }, base: "garbage" });
  const r = await resoudreBaseClarity(f.dep);
  ok("orchestration : base distante illisible → cache conservé (pas écrasé), pas d'exception", r.descriptions.size === 2 && r.version === 2.0646 && f.getCache()?.version === 2.0646, r);
}
// 5f. une nouvelle version est détectée au démarrage suivant (critère 15) : deux « sessions » avec le même cache persistant
{
  const f = faussesDeps({ cache: null, versions: { descriptions: 2.0646 }, base: BASE_V1 });
  const s1 = await resoudreBaseClarity(f.dep);
  const f2 = faussesDeps({ cache: f.getCache(), versions: { descriptions: 2.07 }, base: BASE_V2 });
  const s2 = await resoudreBaseClarity(f2.dep);
  ok("orchestration : démarrage suivant avec versions.json incrémenté → nouvelle base retéléchargée", s1.telecharge === true && s2.telecharge === true && s2.descriptions.get(288411554)?.lignes[0].texte.includes("4 Stacks"));
}

// ---------- 6. texte d'infobulle ----------
ok("infobulle : null si pas de description", texteClarityPourInfobulle(null) === null);
ok("infobulle : lignes jointes par des sauts de ligne, séparateurs exclus", texteClarityPourInfobulle(desc) === desc!.lignes.filter((l) => !l.separateur).map((l) => l.texte).join("\n") && !texteClarityPourInfobulle(desc)!.includes("\n\n"), texteClarityPourInfobulle(desc)?.slice(0, 80));

// ---------- 7. rendu des LIGNES (réutilisé par l'infobulle de perk, C1-1) ----------
const htmlLignes = renderToStaticMarkup(<LignesClarity description={desc!} />);
ok("lignes : description détaillée avec les vrais chiffres (10%|21%|33.1%)", htmlLignes.includes("10%|21%|33.1%"));
ok("lignes : marqueurs PvE/PvP rendus (data-pvp sur la ligne PvP)", htmlLignes.includes('data-pvp="1"'));
ok("lignes : séparateurs rendus (2 spacers → 2 <hr>)", (htmlLignes.match(/<hr[ >]/g) ?? []).length === 2, htmlLignes.slice(0, 200));
ok("lignes : lien de la ligne rendu cliquable", htmlLignes.includes('href="https://d2clarity.com"'));
ok("lignes : la flèche 👅 des versions améliorées est dans le texte (data-amelioree)", htmlLignes.includes('data-amelioree="1"') && htmlLignes.includes("\u{1F445}"));

// ---------- 8. ligne de crédit des fenêtres d'arme (C1-1, spec §2.3, critère 8) ----------
const htmlCredit = renderToStaticMarkup(
  <LigneCreditClarity perks={[{ hash: 288411554, nom: "Rampage" }, { hash: 999, nom: "Perk inconnue" }]} resoudre={(h) => (h === 288411554 ? desc : null)} />
);
ok("crédit : affiché quand Clarity connaît AU MOINS un perk de l'arme, texte mot pour mot", htmlCredit.includes("Les textes « Clarity » des infobulles viennent de la recherche communautaire Clarity, en anglais, affichés tels quels —") && htmlCredit.includes('data-ligne-credit-clarity'), htmlCredit.slice(0, 300));
ok("crédit : les deux liens « Clarity » (site) et « signaler une erreur sur leur Discord »", htmlCredit.includes('href="https://d2clarity.com"') && htmlCredit.includes('href="https://d2clarity.com/discord"') && htmlCredit.includes("signaler une erreur sur leur Discord"));
ok("crédit : aucune perk connue → RIEN (jamais de ligne vide)", renderToStaticMarkup(<LigneCreditClarity perks={[{ hash: 999, nom: "X" }]} resoudre={() => null} />) === "");

console.log(`\n${res.filter(Boolean).length}/${res.length} contrôles réussis`);
process.exit(res.every(Boolean) ? 0 : 1);
