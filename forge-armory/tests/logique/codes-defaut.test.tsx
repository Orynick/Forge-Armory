// FR : ⚠️ AJOUT (15/12/2026, ergonomie lot B, B7.4) - tests du catalogue FA- (src/lib/codesDefaut.ts) et de `interpreterErreur` :
// les 34 codes de la spec sont présents, ni plus ni moins ; chaque code a un message ; aucun « tu » (règle de vouvoiement.test.ts) ;
// tableau de cas interpreterErreur → code attendu (au moins un cas par règle) + l'ORDRE des règles (SessionExpiree + « Throttle » → CNX-01) ;
// QuotaExceeded → STO-01, mais MAN-04 en contexte manifest ; RIEN ne mène à FA-JEU-02 ; inconnu → APP-00.
// EN: tests of the FA- catalogue and `interpreterErreur`: exactly the 34 spec codes, each with a message, no "tu";
// interpreterErreur cases (at least one per rule) + rule ORDER; QuotaExceeded → STO-01 (MAN-04 in manifest context); nothing maps to FA-JEU-02; unknown → APP-00.
import { renderToStaticMarkup } from "react-dom/server";
import { CATALOGUE_FA, entreeDeCode, messageDeCode, interpreterErreur, type CodeDefaut, type ContexteErreur } from "../../src/lib/codesDefaut";
import MessageDefaut from "../../src/components/MessageDefaut";

const res: boolean[] = [];
const ok = (nom: string, cond: unknown, detail?: unknown) => { res.push(!!cond); console.log(cond ? "✅" : "❌", nom); if (!cond && detail !== undefined) console.log("   détail :", String(detail).slice(0, 600)); };

// ---------- 1. catalogue : 34 codes exacts, ni plus ni moins ----------
const CODES_SPEC: CodeDefaut[] = [
  "FA-CNX-01", "FA-CNX-02", "FA-CNX-03", "FA-CNX-04", "FA-CNX-05", "FA-CNX-06",
  "FA-RES-01", "FA-RES-02", "FA-RES-03", "FA-RES-04", "FA-RES-05",
  "FA-MAN-01", "FA-MAN-02", "FA-MAN-03", "FA-MAN-04", "FA-MAN-05", "FA-MAN-06",
  "FA-INV-01", "FA-INV-02", "FA-INV-03", "FA-INV-04", "FA-INV-05", "FA-INV-06", "FA-INV-07", "FA-INV-08",
  "FA-JEU-01", "FA-JEU-02", "FA-JEU-03", "FA-JEU-04",
  "FA-STO-01", "FA-STO-02", "FA-STO-03", "FA-STO-04",
  "FA-APP-00",
];
ok("catalogue : exactement les 34 codes de la spec, ni plus ni moins", CATALOGUE_FA.length === 34 && CODES_SPEC.every((c) => CATALOGUE_FA.some((e) => e.code === c)) && new Set(CATALOGUE_FA.map((e) => e.code)).size === 34, CATALOGUE_FA.map((e) => e.code).join(","));
ok("chaque code a un message non vide, une gravité valide, et « — » = champ null", CATALOGUE_FA.every((e) => e.message.length > 0 && ["bloquant", "attention", "info"].includes(e.gravite)));
ok("aucun « tu » dans les messages / « ce qui n'a pas bougé » / actions (règle vouvoiement)", CATALOGUE_FA.every((e) => !/\btu\b/i.test(e.message) && !(e.rienNaBouge && /\btu\b/i.test(e.rienNaBouge)) && !(e.action && /\btu\b/i.test(e.action))));
ok("FA-RES-03 : texte exact corrigé (décision d'Ory 16/12) + action « Réessayer », gravité info", entreeDeCode("FA-RES-03").message === "Bungie demande de ralentir : réessayez dans quelques secondes." && entreeDeCode("FA-RES-03").action === "Réessayer" && entreeDeCode("FA-RES-03").gravite === "info");
ok("messageDeCode remplace les {…} (FA-JEU-03 raison, FA-JEU-01 N/M)", messageDeCode("FA-JEU-03", { raison: "ItemNotFound" }) === "Bungie a refusé ce changement : ItemNotFound." && messageDeCode("FA-JEU-01", { N: "2", M: "5" }) === "2 pièces équipées sur 5.");
ok("entreeDeCode lève sur un code inconnu", (() => { try { entreeDeCode("FA-XX-00" as CodeDefaut); return false; } catch { return true; } })());

// ---------- 2. interpreterErreur : au moins un cas par règle, DANS L'ORDRE ----------
class SessionExpiree extends Error { constructor(m: string) { super(m); this.name = "SessionExpiree"; } }
const cas: [string, unknown, ContexteErreur, CodeDefaut][] = [
  ["SessionExpiree → CNX-01", new SessionExpiree("Votre session Bungie a expiré."), "autre", "FA-CNX-01"],
  ["SessionExpiree dont le texte contient « Throttle » → CNX-01 (ORDRE : la session passe avant Throttle)", new SessionExpiree("expiré Throttle"), "autre", "FA-CNX-01"],
  ["TypeError DE FETCH (« Failed to fetch ») → RES-01", new TypeError("Failed to fetch"), "inventaire", "FA-RES-01"],
  ["TypeError de fetch « Network request failed » → RES-01", new TypeError("Network request failed"), "inventaire", "FA-RES-01"],
  ["TypeError de CODE (« Cannot read properties of undefined… ») → PAS RES-01, finit en APP-00 (revue #97)", new TypeError("Cannot read properties of undefined (reading 'x')"), "inventaire", "FA-APP-00"],
  // ⚠️ AJOUT (18/12/2026, lot B, finitions, défaut B7 de la recette) : une erreur de fetch RÉ-EMBALLÉE (chemin du compte) doit donner RES-01 aussi ; une erreur de code ordinaire reste APP-00. / EN: a RE-WRAPPED fetch error must also give RES-01; an ordinary code error stays APP-00.
  ["Error ré-emballée « Failed to fetch » (chemin compte) → RES-01 (finitions 18/12)", new Error("Failed to fetch"), "connexion", "FA-RES-01"],
  ["Error ré-emballée avec cause TypeError « Network request failed » → RES-01 (finitions 18/12)", (() => { const e = new Error("wrapper"); (e as { cause?: unknown }).cause = new TypeError("Network request failed"); return e; })(), "connexion", "FA-RES-01"],
  ["Error ordinaire « Cannot read properties of undefined… » (non-TypeError) → APP-00, PAS RES-01 (revue #97 conservée)", new Error("Cannot read properties of undefined (reading 'x')"), "connexion", "FA-APP-00"],
  ["DestinyThrottledByGameServer → RES-04 (PAS RES-03, revue #97)", new Error("[1234/DestinyThrottledByGameServer] x"), "autre", "FA-RES-04"],
  ["ThrottleLimitExceeded → RES-03 (revue #97)", new Error("[36/ThrottleLimitExceeded] x"), "autre", "FA-RES-03"],
  ["SystemDisabled → RES-02", new Error("[5/SystemDisabled] maintenance"), "autre", "FA-RES-02"],
  ["UnderMaintenance → RES-02", new Error("UnderMaintenance"), "autre", "FA-RES-02"],
  ["Throttle → RES-03", new Error("[36/ThrottleLimitExceeded] slow down"), "autre", "FA-RES-03"],
  ["DestinyServiceFailure → RES-04", new Error("DestinyServiceFailure"), "autre", "FA-RES-04"],
  ["ServiceUnavailable → RES-04", new Error("503 ServiceUnavailable"), "autre", "FA-RES-04"],
  ["NoRoomInDestination → INV-02", new Error("[1642/DestinyNoRoomInDestination] x"), "transfert", "FA-INV-02"],
  ["DestinyItemNotFound → INV-01", new Error("[1623/DestinyItemNotFound] x"), "transfert", "FA-INV-01"],
  ["DestinyItemUniqueEquipRestricted → INV-05", new Error("[1665/DestinyItemUniqueEquipRestricted] x"), "equiper", "FA-INV-05"],
  ["QuotaExceeded → STO-01", new Error("QuotaExceeded"), "stockage", "FA-STO-01"],
  ["QuotaExceeded en contexte manifest → MAN-04", new Error("QuotaExceeded"), "manifest", "FA-MAN-04"],
  ["manifest + « not a database » → MAN-03", new Error("not a database"), "manifest", "FA-MAN-03"],
  ["manifest + « vide » → MAN-03 (mais PAS hors contexte manifest)", new Error("base vide"), "manifest", "FA-MAN-03"],
  ["« base vide » hors contexte manifest → APP-00 (la règle MAN-03 ne s'applique qu'au manifest)", new Error("base vide"), "autre", "FA-APP-00"],
  ["equiper + « [1999/StatutInconnu] Message de Bungie » → JEU-03 avec raison = Message de Bungie", new Error("[1999/StatutInconnu] Message de Bungie"), "equiper", "FA-JEU-03"],
  ["appliquer + « Bungie a refusé » → JEU-03", new Error("Bungie a refusé ce changement"), "appliquer", "FA-JEU-03"],
  ["inconnu → APP-00", new Error("???"), "autre", "FA-APP-00"],
  ["string brute (non-Error) → APP-00", "une erreur en string", "autre", "FA-APP-00"],
];
for (const [nom, e, ctx, attendu] of cas) {
  const r = interpreterErreur(e, ctx);
  ok(`interpreterErreur : ${nom}`, r.code === attendu, `${r.code} (attendu ${attendu})`);
}
const rJeu03 = interpreterErreur(new Error("[1999/StatutInconnu] Message de Bungie"), "equiper");
ok("JEU-03 : valeurs.raison = le Message de Bungie (3e champ de « [code/Statut] Message »)", rJeu03.valeurs?.raison === "Message de Bungie", rJeu03.valeurs);
ok("detail = texte brut de l'erreur (jamais affiché hors du <details>)", interpreterErreur(new Error("texte brut XYZ"), "autre").detail === "texte brut XYZ");
ok("RIEN ne mène à FA-JEU-02 (provisoire, décision du 11/12)", cas.every(([,, ctx]) => interpreterErreur(new Error("Bungie refuse ce changement en pleine activité : passez en orbite"), ctx).code !== "FA-JEU-02") && interpreterErreur(new Error(""), "autre").code !== "FA-JEU-02");

// ---------- 3. MessageDefaut (rendu statique) ----------
// FR : ⚠️ CHANGÉ (30/12/2026, ergonomie lot C3, C3-3) - les contrôles comptent les boutons hors <details> et reconnaissent uniquement le nouveau lien d'aide.
// EN: controls count buttons outside <details> and recognize only the new help link.
const boutonsHorsDetails = (html: string): string[] => Array.from(html.replace(/<details[\s\S]*<\/details>/, "").matchAll(/<button\b[^>]*>[\s\S]*?<\/button>/g), (m) => m[0]);
const estEnSavoirPlus = (bouton: string): boolean => bouton.includes('data-en-savoir-plus=""') && />\s*En savoir plus\s*<\/button>/.test(bouton);
const ligneAction = (html: string): string => html.match(/<div style="[^"]*gap:12px[^"]*">([\s\S]*?)<\/div>/)?.[1] ?? "";
const bloquant = renderToStaticMarkup(<MessageDefaut code="FA-CNX-01" detail="SessionExpiree brut" actions={{ "Se reconnecter": () => {} }} />);
ok("MessageDefaut bloquant : role=\"alert\", fa-encart, pastille « Bloquant », message exact, « ce qui n'a pas bougé », bouton d'action, <details> « Détail technique »", bloquant.includes('role="alert"') && bloquant.includes("fa-encart") && bloquant.includes("Bloquant") && bloquant.includes("Votre session Bungie a expiré.") && bloquant.includes("Votre build en cours est conservé.") && bloquant.includes("Se reconnecter") && bloquant.includes("Détail technique") && bloquant.includes('data-code-defaut="FA-CNX-01"'), bloquant.slice(0, 400));
ok("MessageDefaut : le detail brut n'est QUE dans le <details> (pas en clair hors repli)", !bloquant.replace(/<details[\s\S]*<\/details>/, "").includes("SessionExpiree brut"));
const attentionAide = renderToStaticMarkup(<MessageDefaut code="FA-CNX-02" detail="x" actions={{ "Réessayer": () => {} }} />);
const info = renderToStaticMarkup(<MessageDefaut code="FA-MAN-05" detail="x" />);
// FR : ⚠️ CHANGÉ (30/12/2026, ergonomie lot C3, C3-3) - ancienne assertion : aucun bouton hors <details> ; nouvelle : exactement « En savoir plus », seul sans action, et aucun autre bouton.
// EN: old assertion: no button outside <details>; new: exactly "Learn more", alone without an action, and no other button.
ok("MessageDefaut info (FA-MAN-05, sans action) : role=\"status\", pastille « Info », exactement le bouton « En savoir plus » hors <details>, aucun bouton d'action ni autre bouton", info.includes('role="status"') && info.includes("Info") && boutonsHorsDetails(info).length === 1 && estEnSavoirPlus(boutonsHorsDetails(info)[0]) && boutonsHorsDetails(ligneAction(info)).length === 1, boutonsHorsDetails(info));
ok("MessageDefaut C3-3 : « En savoir plus » est présent une fois pour les trois gravités (FA-CNX-01, FA-CNX-02, FA-MAN-05)", [bloquant, attentionAide, info].every((html) => boutonsHorsDetails(html).filter(estEnSavoirPlus).length === 1), [bloquant, attentionAide, info].map(boutonsHorsDetails));
ok("MessageDefaut C3-3 : avec une action, « En savoir plus » est sur la même ligne et À SA DROITE (FA-CNX-01 et FA-CNX-02)", [bloquant, attentionAide].every((html) => { const boutons = boutonsHorsDetails(ligneAction(html)); return boutons.length === 2 && !estEnSavoirPlus(boutons[0]) && estEnSavoirPlus(boutons[1]); }), [bloquant, attentionAide].map((html) => boutonsHorsDetails(ligneAction(html))));
const att = renderToStaticMarkup(<MessageDefaut code="FA-INV-02" detail="[1642/DestinyNoRoomInDestination] plein" />);
// ⚠️ l'apostrophe est échappée (&#x27;) en rendu statique : on teste « Rien n » + « déplacé. ».
ok("MessageDefaut attention : role=\"alert\", pastille « Attention », message + « Rien n'a été déplacé. »", att.includes('role="alert"') && att.includes("Attention") && att.includes("Plus de place à destination.") && att.includes("Rien n") && att.includes("déplacé."));
const vals = renderToStaticMarkup(<MessageDefaut code="FA-JEU-01" detail="d" valeurs={{ N: "2", M: "5" }} />);
ok("MessageDefaut : les {…} du message sont remplacés par valeurs", vals.includes("2 pièces équipées sur 5.") && !vals.includes("{N}"), vals.slice(0, 300));

console.log(`\n${res.filter(Boolean).length}/${res.length} contrôles réussis`); process.exit(res.every(Boolean) ? 0 : 1);
