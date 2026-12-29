// FR : ⚠️ AJOUT (29/12/2026, ergonomie lot C2, C2-14) - TEST LOGIQUE 14.5 : valeurs « modèle » d'une arme sans exemplaire (`calculerStatsArme(db, hash, [])`, réutilisée sans modification) : pour chaque arme du faux Manifest, chaque valeur affichée est finie, entre 0 et le `maximum` de sa stat (groupe de stats, 100 par défaut), sans NaN ; une arme qui a des `investmentStats` a au moins une stat non nulle. / EN: ADDED - "model" values of an instance-less weapon: finite, 0..maximum, no NaN; a weapon with investmentStats has at least one non-zero stat.
import { calculerStatsArme } from "../../src/lib/forge/statsArme";
import { obtenirDefinition } from "../../src/lib/manifest/download";
import type { DestinyItemDefinition, DestinyStatGroupDefinition } from "../../src/types/manifest";
import { creerFausseDb, manifestArmesDeTest, ajouterArmesReference, ajouterArmeRevisionAPaliers, T_OBJET } from "./fixtures/fauxManifest";

const res: boolean[] = [];
const ok = (nom: string, cond: unknown, detail?: unknown) => { res.push(!!cond); console.log(cond ? "✅" : "❌", nom); if (!cond && detail !== undefined) console.log("   détail :", JSON.stringify(detail).slice(0, 700)); };

const defs = manifestArmesDeTest();
ajouterArmeRevisionAPaliers(defs);
ajouterArmesReference(defs);
// ⚠️ C2-14 : l'arme 5103 a des investmentStats de base + un groupe (comme dans entree-trouver-objet). / EN: weapon 5103 has base investmentStats + a stat group.
defs["DestinyStatDefinition"] = { ...(defs["DestinyStatDefinition"] as Record<number, unknown> ?? {}), 9001: { displayProperties: { name: "Impact" } }, 9002: { displayProperties: { name: "Portée" } }, 9003: { displayProperties: { name: "Cadence de tir" } } };
defs["DestinyStatGroupDefinition"] = { ...(defs["DestinyStatGroupDefinition"] as Record<number, unknown> ?? {}), 9100: { maximumValue: 100, scaledStats: [ { statHash: 9001, maximumValue: 100 }, { statHash: 9002, maximumValue: 100 }, { statHash: 9003, displayAsNumeric: true, maximumValue: 100 } ] } };
(defs[T_OBJET] as Record<number, Record<string, unknown>>)[5103].investmentStats = [ { statTypeHash: 9001, value: 55 }, { statTypeHash: 9002, value: 40 }, { statTypeHash: 9003, value: 30 } ];
(defs[T_OBJET] as Record<number, Record<string, unknown>>)[5103].stats = { statGroupHash: 9100 };

const { db } = creerFausseDb(defs);
const objets = defs[T_OBJET] as Record<number, { itemType?: number; inventory?: { bucketTypeHash?: number }; investmentStats?: unknown[] }>;
const armes = Object.entries(objets).filter(([, o]) => o.itemType === 1 || (o.inventory?.bucketTypeHash !== undefined && [3448274439, 2465295065, 953998645, 14239492, 20886954, 1498876634].includes(o.inventory.bucketTypeHash!) && o.itemType !== 2));

let toutesOk = true; const details: unknown[] = [];
for (const [hash, def] of armes) {
  const h = Number(hash);
  const { affichees } = calculerStatsArme(db, h, []);
  const groupe = def.stats?.statGroupHash !== undefined ? obtenirDefinition<DestinyStatGroupDefinition>(db, "DestinyStatGroupDefinition", def.stats.statGroupHash) : undefined;
  const maxParStat = new Map<number, number>((groupe?.scaledStats ?? []).filter((s) => typeof s.statHash === "number").map((s) => [s.statHash as number, s.maximumValue ?? groupe?.maximumValue ?? 100]));
  for (const [sh, v] of Object.entries(affichees)) {
    const hh = Number(sh);
    const max = maxParStat.get(hh) ?? groupe?.maximumValue ?? 100;
    if (!Number.isFinite(v) || v < 0 || v > max) { toutesOk = false; details.push({ h, stat: hh, v, max }); }
  }
  const aInvest = Array.isArray(def.investmentStats) && def.investmentStats.length > 0;
  if (aInvest && !Object.values(affichees).some((v) => v > 0)) { toutesOk = false; details.push({ h, invest: true, affichees }); }
}
ok(`14.5 C2-14 : pour chacune des ${armes.length} armes du faux Manifest, chaque valeur « modèle » est finie, dans [0, maximum de sa stat], sans NaN ; une arme avec investmentStats a au moins une stat non nulle`, toutesOk, details);

console.log(`\n${res.filter(Boolean).length}/${res.length} contrôles réussis`);
if (res.some((r) => !r)) throw new Error("échec");
