// FR : ⚠️ AJOUT (16/12/2026, ergonomie lot B, B10.4) - tests de la fonction PURE
// `segmentsSurlignes` (src/lib/legendarium/surlignage.ts) : accents (« devoreur » surligne
// « Dévoreur », texte d'origine intact), casse avec et sans « Aa », expression exacte surlignée
// en entier, terme exclu JAMAIS surligné, occurrences qui se chevauchent fusionnées, apostrophe
// typographique, texte sans occurrence → un seul segment non surligné.
// EN: tests of the PURE `segmentsSurlignes` function.
import { segmentsSurlignes } from "../../src/lib/legendarium/surlignage";

const res: boolean[] = [];
const ok = (nom: string, cond: unknown, detail?: unknown) => { res.push(!!cond); console.log(cond ? "✅" : "❌", nom); if (!cond && detail !== undefined) console.log("   détail :", JSON.stringify(detail)?.slice(0, 600)); };
const surlignes = (segs: { texte: string; surligne: boolean }[]) => segs.filter((s) => s.surligne).map((s) => s.texte);
const reconstitue = (segs: { texte: string; surligne: boolean }[]) => segs.map((s) => s.texte).join("");

// ---------- 1. accents + texte d'origine intact ----------
let s = segmentsSurlignes("Le Dévoreur dévore les mondes.", "devoreur", false);
ok("accents : « devoreur » surligne « Dévoreur » (et pas « dévore », qui ne contient pas le terme), texte d'origine intact", JSON.stringify(surlignes(s)) === JSON.stringify(["Dévoreur"]) && reconstitue(s) === "Le Dévoreur dévore les mondes.", s);

// ---------- 2. casse ----------
s = segmentsSurlignes("Le Voyageur erre. Le voyageur dort.", "voyageur", false);
ok("sans « Aa » : insensible à la casse, les deux occurrences surlignées", surlignes(s).length === 2 && reconstitue(s) === "Le Voyageur erre. Le voyageur dort.", s);
s = segmentsSurlignes("Le Voyageur erre. Le voyageur dort.", "voyageur", true);
ok("avec « Aa » : seule la minuscule « voyageur » est surlignée (accents ignorés, casse respectée)", JSON.stringify(surlignes(s)) === JSON.stringify(["voyageur"]), s);
s = segmentsSurlignes("Le DÉVOREUR dévore.", "DÉVOREUR", true);
ok("avec « Aa » : « DÉVOREUR » (majuscules) trouvé malgré les accents retirés", JSON.stringify(surlignes(s)) === JSON.stringify(["DÉVOREUR"]), s);

// ---------- 3. expression exacte en entier ----------
s = segmentsSurlignes("L'Ombre du Gardien veille sur la Tour.", "\"ombre du gardien\"", false);
ok("expression exacte entre guillemets : surlignée EN ENTIER (« Ombre du Gardien »), texte intact", JSON.stringify(surlignes(s)) === JSON.stringify(["Ombre du Gardien"]) && reconstitue(s).startsWith("L'Ombre"), s);
s = segmentsSurlignes("La lumière danse.", "« lumière danse »", false);
ok("guillemets français « … » : expression exacte surlignée en entier", JSON.stringify(surlignes(s)) === JSON.stringify(["lumière danse"]), s);

// ---------- 4. terme exclu jamais surligné ----------
s = segmentsSurlignes("Le voyageur rencontre l'Ombre.", "voyageur -ombre", false);
ok("terme exclu « -ombre » : JAMAIS surligné, seul « voyageur » l'est", JSON.stringify(surlignes(s)) === JSON.stringify(["voyageur"]), s);

// ---------- 5. chevauchement fusionné ----------
s = segmentsSurlignes("dévoreur", "vor dévoreur", false);
ok("occurrences qui se chevauchent (« vor » dans « dévoreur » + « dévoreur ») fusionnées en UN seul segment", surlignes(s).length === 1 && surlignes(s)[0] === "dévoreur" && reconstitue(s) === "dévoreur", s);

// ---------- 6. apostrophe typographique ----------
s = segmentsSurlignes("L’Ombre veille.", "l'ombre", false);
ok("apostrophe typographique ’ trouvée avec ' : « L’Ombre » surligné, apostrophe d'origine intacte", JSON.stringify(surlignes(s)) === JSON.stringify(["L’Ombre"]) && reconstitue(s) === "L’Ombre veille.", s);

// ---------- 7. aucune occurrence ----------
s = segmentsSurlignes("Rien ici.", "voyageur", false);
ok("texte sans occurrence → un seul segment, non surligné", s.length === 1 && !s[0].surligne && s[0].texte === "Rien ici.", s);

// ---------- 8. requête vide ----------
s = segmentsSurlignes("Du texte.", "  ", false);
ok("requête vide → un seul segment non surligné", s.length === 1 && !s[0].surligne, s);

console.log(`\n${res.filter(Boolean).length}/${res.length} contrôles réussis`); process.exit(res.every(Boolean) ? 0 : 1);
