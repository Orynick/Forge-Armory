// FR : ⚠️ AJOUT (26/12/2026, ergonomie lot C2, C2-6a) - tests des fonctions PURES de message du transfert partagé (`src/lib/useTransfert.ts`), du hook partagé `src/lib/useTransfert.ts` (les fonctions y vivent ; ⚠️ CHANGÉ 02/01/2027, N4c : extraites à l'origine de SelecteurInventaire.tsx, supprimé) : message de résultat (succès, échec avec lieuFinal, échec sans lieuFinal) et message d'exception (session expirée → FA-CNX-01, autre erreur → catalogue FA- contexte « transfert »). / EN: ⚠️ ADDED - tests of the PURE message builders of the shared transfer hook.
import { messageDeResultatTransfert, messageDErreurTransfert } from "../../src/lib/useTransfert";
import { SessionExpiree } from "../../src/lib/bungie/oauth";
import type { ResultatDeplacement } from "../../src/lib/bungie/deplacer";

const res: boolean[] = [];
const ok = (nom: string, cond: unknown, detail?: unknown) => { res.push(!!cond); console.log(cond ? "✅" : "❌", nom); if (!cond && detail !== undefined) console.log("   détail :", JSON.stringify(detail).slice(0, 900)); };

const succes: ResultatDeplacement = { ok: true, lieuFinal: "titan", message: "Transféré : le Coffre → le Titan." };
const echecAvecLieu: ResultatDeplacement = { ok: false, lieuFinal: "coffre", message: "…dans le Coffre.", defaut: { code: "FA-INV-07", detail: "étape 2" } };
const echecSansLieu: ResultatDeplacement = { ok: false, message: "Cet objet est équipé : il ne peut pas être transféré." };

const mOk = messageDeResultatTransfert("Arme A", succes);
ok("succès (avec lieuFinal) : ✅ « nom » — message, defaut absent", mOk.ok === true && mOk.texte === "✅ « Arme A » — Transféré : le Coffre → le Titan." && mOk.defaut === undefined, mOk);
const mE1 = messageDeResultatTransfert("Arme A", echecAvecLieu);
ok("échec AVEC lieuFinal (2e étape, objet au Coffre) : ⚠️ « nom » — message + defaut FA-INV-07", mE1.ok === false && mE1.texte.startsWith("⚠️ « Arme A » —") && mE1.defaut?.code === "FA-INV-07", mE1);
const mE2 = messageDeResultatTransfert("Arme A", echecSansLieu);
ok("échec SANS lieuFinal (refus avant toute écriture) : ⚠️ + message du plan, defaut absent", mE2.ok === false && mE2.texte === "⚠️ « Arme A » — Cet objet est équipé : il ne peut pas être transféré." && mE2.defaut === undefined, mE2);
const mS = messageDErreurTransfert("Arme A", new SessionExpiree());
ok("exception session expirée → FA-CNX-01, texte « session Bungie a expiré »", mS.ok === false && mS.defaut?.code === "FA-CNX-01" && mS.texte.includes("session Bungie a expiré"), mS);
const mX = messageDErreurTransfert("Arme A", new Error("boom"));
ok("autre exception → catalogue FA- (contexte « transfert »), ⚠️ « nom » — …", mX.ok === false && mX.texte.startsWith("⚠️ « Arme A » —") && !!mX.defaut && mX.defaut.code.startsWith("FA-"), mX);

console.log(`\n${res.filter(Boolean).length}/${res.length} contrôles réussis`);
process.exit(res.every(Boolean) ? 0 : 1);
