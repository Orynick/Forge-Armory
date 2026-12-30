// FR : ⚠️ CHANGÉ (28/10/2026, « la version installable devra aussi afficher les vraies stats ») : les statistiques du JEU sont maintenant LES `stats` de l'armure quand les SIX sont là (la reconstruction d'après le Manifest est gardée dans `statsReconstruites`, avec repli sur elle si le jeu est incomplet) et le composant 304 est demandé EN PRODUCTION aussi.
// FR : ⚠️ AJOUT (28/10/2026, branche draft-mod-armures), « diag d'abord » après le diagnostic des statistiques de base (la plupart des armures du nouveau système avaient des statistiques « illisibles » : l'appli les RECONSTRUIT d'après les plugs du Manifest) : TEST du CHARGEMENT de l'inventaire : les statistiques RÉELLES du jeu (composant `ItemStats`) présentes dans la réponse sont posées sur les ARMURES (`statsJeu`), la valeur 0 comprise ; jamais sur les armes ; aucune clé si le composant est absent ; les statistiques reconstruites (`stats`) restent inchangées ; et, hors mode développement, le composant 304 n'est PAS demandé (requête identique à avant). Le profil Bungie est FAUSSÉ (fetch bouchonné), le Manifest aussi : jamais d'appel réel à Bungie.
// EN: ⚠️ ADDED - test of the inventory loading: real in-game stats (API `ItemStats`) are put on ARMOR pieces as `statsJeu` (zero included), never on weapons; reconstructed `stats` unchanged; the 304 component is NOT requested outside dev mode.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { listerObjetsPossedes } from "../../src/lib/bungie/inventaire";
import { extraireStatsJeuArme } from "../../src/lib/bungie/plugsDisponibles";
import StatsArme, { listerStatsArme, estStatArmeCachee, repartirStatsArme, statArmeEstAZero, type StatArmeAffichee } from "../../src/components/StatsArme";   // ⚠️ AJOUT (30/11/2026, draft-stats-arme, lot 1) : fonction pure d'ordonnancement + rendu du bloc ; ⚠️ 02/12/2026 : répartition en deux parties + filtre des zéros
import type { GearPiece } from "../../src/types/build";
import { creerFausseDb, T_OBJET, T_RARETE } from "./fixtures/fauxManifest";

const res: boolean[] = [];
const ok = (nom: string, cond: unknown, detail?: unknown) => { res.push(!!cond); console.log(cond ? "✅" : "❌", nom); if (!cond && detail !== undefined) console.log("   détail :", JSON.stringify(detail).slice(0, 700)); };
const LEGENDAIRE = 4008398120;
const objet = (nom: string, type: number, bucket: number, extra: Record<string, unknown> = {}) => ({ displayProperties: { name: nom, icon: `/icons/${nom}.png`, description: "" }, itemType: type, itemTypeDisplayName: nom, inventory: { bucketTypeHash: bucket, tierTypeHash: LEGENDAIRE }, sockets: { socketEntries: [], socketCategories: [] }, ...extra });
const { db } = creerFausseDb({
  [T_OBJET]: {
    211: objet("Casque d'essai", 2, 3448274439, { classType: 0 }),
    212: objet("Plastron d'essai", 2, 14239492, { classType: 0 }),
    213: objet("Gants d'essai", 2, 3551918588, { classType: 0 }),
    214: objet("Jambières d'essai", 2, 20886954, { classType: 0 }),
    9901: { displayProperties: { name: "Intrinsèque d'essai", icon: "/icons/i.png", description: "" }, plug: { plugCategoryIdentifier: "armor_stats" }, investmentStats: [{ statTypeHash: 8801, value: 7 }] },
    111: objet("Arme A", 3, 1498876634, { defaultDamageType: 1, equippingBlock: { ammoType: 1 } }),
    // ⚠️ AJOUT (30/11/2026, draft-stats-arme, lot 1) : arme 112 avec un GROUPE de stats (comme une vraie arme du Manifest) : ordre `scaledStats` volontairement mélangé pour prouver que l'affichage suit le groupe, pas les hash.
    112: objet("Fusil stats d'essai", 3, 1498876634, { defaultDamageType: 1, equippingBlock: { ammoType: 1 }, stats: { statGroupHash: 9500 } })
  },
  [T_RARETE]: { [LEGENDAIRE]: { displayProperties: { name: "Légendaire" } } },
  DestinyDamageTypeDefinition: { 1: { enumValue: 1, displayProperties: { name: "Cinétique", icon: "/icons/c.png" } } },
  DestinyStatDefinition: { 8801: { displayProperties: { name: "Santé" } }, 8802: { displayProperties: { name: "Corps à corps" } }, 8803: { displayProperties: { name: "Grenade" } }, 8804: { displayProperties: { name: "Super" } }, 8805: { displayProperties: { name: "Classe" } }, 8806: { displayProperties: { name: "Armes" } }, 8899: { displayProperties: { name: "Puissance" } },
    // ⚠️ AJOUT (30/11/2026, lot 1) : noms FR des stats d'arme de l'arme 112 (9999 volontairement absent : repli de nom).
    9001: { displayProperties: { name: "Impact" } }, 9002: { displayProperties: { name: "Portée" } }, 9003: { displayProperties: { name: "Stabilité" } }, 9004: { displayProperties: { name: "Maniement" } }, 9005: { displayProperties: { name: "Vitesse de rechargement" } }, 9006: { displayProperties: { name: "Aide à la visée" } }, 9007: { displayProperties: { name: "Zoom" } }, 9008: { displayProperties: { name: "Efficacité en l'air" } }, 9009: { displayProperties: { name: "Direction du recul" } }, 9010: { displayProperties: { name: "Cadence de tir" } }, 9011: { displayProperties: { name: "Taille du chargeur" } } },
  // ⚠️ AJOUT (30/11/2026, lot 1) : groupe de stats de l'arme 112 — ordre du jeu volontairement différent de l'ordre numérique des hash.
  DestinyStatGroupDefinition: { 9500: { maximumValue: 100, scaledStats: [
    { statHash: 9003, maximumValue: 100, displayAsNumeric: false },
    { statHash: 9001, maximumValue: 100, displayAsNumeric: false },
    { statHash: 9010, maximumValue: 100, displayAsNumeric: true },
    { statHash: 9002, maximumValue: 100, displayAsNumeric: false },
    { statHash: 9006, maximumValue: 100, displayAsNumeric: false },
    { statHash: 9004, maximumValue: 100, displayAsNumeric: false },
    { statHash: 9007, maximumValue: 100, displayAsNumeric: true },
    { statHash: 9005, displayAsNumeric: false },
    { statHash: 9008, maximumValue: 100, displayAsNumeric: false },
    { statHash: 9009, maximumValue: 100, displayAsNumeric: true },
    { statHash: 9011, maximumValue: 100, displayAsNumeric: true }
  ] } }
});
const jeu = (v: number[]) => ({ stats: { "8801": { statHash: 8801, value: v[0] }, "8802": { statHash: 8802, value: v[1] }, "8803": { statHash: 8803, value: v[2] }, "8804": { statHash: 8804, value: v[3] }, "8805": { statHash: 8805, value: v[4] }, "8806": { statHash: 8806, value: v[5] }, "8899": { statHash: 8899, value: 1999 } } });
const profil = {
  characters: { data: { "id-titan": { classType: 0, light: 1800 } } },
  profileInventory: { data: { items: [{ itemHash: 211, itemInstanceId: "c1" }, { itemHash: 212, itemInstanceId: "c2" }, { itemHash: 111, itemInstanceId: "w1" }, { itemHash: 213, itemInstanceId: "c3" }, { itemHash: 214, itemInstanceId: "c4" }, { itemHash: 111, itemInstanceId: "w2" }] } },   // ⚠️ w2 (30/11) : une arme SANS composant 304
  characterInventories: { data: { "id-titan": { items: [] } } },
  characterEquipment: { data: { "id-titan": { items: [] } } },
  itemComponents: { sockets: { data: { c3: { sockets: [{ plugHash: 9901, isEnabled: true }] }, c4: { sockets: [{ plugHash: 9901, isEnabled: true }] } } }, instances: { data: {} }, reusablePlugs: { data: {} }, stats: { data: { c1: jeu([0, 5, 5, 25, 40, 25]), w1: jeu([1, 2, 3, 4, 5, 6]), c3: jeu([10, 10, 10, 20, 30, 25]), c4: { stats: { "8801": { statHash: 8801, value: 9 }, "8802": { statHash: 8802, value: 9 }, "8803": { statHash: 8803, value: 9 } } } } } }
};
(globalThis as Record<string, unknown>).localStorage = { getItem: (cle: string) => (cle === "d2ba.bungie.tokens" ? JSON.stringify({ access_token: "faux", expires_at: Date.now() + 3_600_000, membership_id: "1" }) : null), setItem: () => {}, removeItem: () => {} };
let urlAppele = "";
(globalThis as Record<string, unknown>).fetch = async (url: string) => { urlAppele = String(url); return { ok: true, clone: () => ({ text: async () => "" }), json: async () => ({ ErrorCode: 1, Response: profil }) } as never; };
const r = await listerObjetsPossedes({ membershipType: 3, membershipId: "1", displayName: "Test" } as never, db as never);
const p = (id: string) => r.pieces.find((x) => x.itemInstanceId === id)!;

ok("STATISTIQUES DU JEU POSÉES SUR L'ARMURE : le casque c1 porte `statsJeu` : Santé 0 (la valeur 0 est CONSERVÉE), Mêlée 5, Grenade 5, Super 25, Classe 40, Arme 25 ; la statistique « Puissance » (hors des six) est ignorée", JSON.stringify(p("c1").statsJeu) === '{"sante":0,"melee":5,"grenade":5,"super":25,"classe":40,"arme":25}', p("c1").statsJeu);
ok("PAS DE COMPOSANT POUR CETTE ARMURE : aucune clé `statsJeu` (jamais un objet vide ni des zéros inventés) ; ses autres champs sont intacts", p("c2") !== undefined && !("statsJeu" in p("c2")) && p("c2").slot === "torse", p("c2"));
ok("UNE ARME N'A JAMAIS `statsJeu`, même si le composant lui en donne (ses statistiques n'ont rien à voir avec celles d'une armure)", p("w1") !== undefined && !("statsJeu" in p("w1")), p("w1"));
ok("LES STATISTIQUES DU JEU SONT LES `stats` DE L'ARMURE (« la version installable devra aussi afficher les vraies stats ») quand les SIX sont là : `stats` = celles du jeu (Santé 0 comprise), pour le casque c1 comme pour les gants c3", JSON.stringify(p("c1").stats) === '{"sante":0,"melee":5,"grenade":5,"super":25,"classe":40,"arme":25}' && JSON.stringify(p("c3").stats) === '{"sante":10,"melee":10,"grenade":10,"super":20,"classe":30,"arme":25}', [p("c1").stats, p("c3").stats]);
ok("LA RECONSTRUCTION D'APRÈS LE MANIFEST EST GARDÉE À PART quand le jeu la remplace : gants c3 : `statsReconstruites` = { Santé 7 } (le plug intrinsèque d'essai), distincte de `stats` ; casque c1 (aucun plug) : `statsReconstruites` = objet vide", JSON.stringify(p("c3").statsReconstruites) === '{"sante":7}' && JSON.stringify(p("c1").statsReconstruites) === "{}", [p("c3").statsReconstruites, p("c1").statsReconstruites]);
ok("STATISTIQUES DU JEU INCOMPLÈTES (3 sur 6) : elles ne font PAS foi : `stats` reste la reconstruction (Santé 7), AUCUN mélange des deux ; `statsJeu` garde ce que le jeu a donné (pour le diagnostic) ; pas de `statsReconstruites`", JSON.stringify(p("c4").stats) === '{"sante":7}' && JSON.stringify(p("c4").statsJeu) === '{"sante":9,"melee":9,"grenade":9}' && !("statsReconstruites" in p("c4")), p("c4"));
ok("SANS COMPOSANT : `stats` reste la reconstruction d'avant (ici aucun plug : objet vide), sans `statsJeu` ni `statsReconstruites`", JSON.stringify(p("c2").stats) === "{}" && !("statsReconstruites" in p("c2")) && !("statsJeu" in p("c2")), p("c2"));
ok("UNE ARME GARDE SES `stats` D'AVANT (le composant 304 alimente `statsJeuArme`, jamais `stats` ni `statsReconstruites`) : aucune trace du composant sur `stats`", JSON.stringify(p("w1").stats) === "{}" && !("statsReconstruites" in p("w1")), p("w1"));
ok("LE COMPOSANT 304 EST DEMANDÉ EN PRODUCTION AUSSI (ici, hors mode développement) : 102, 200, 201, 205, 300, 302, 304, 305, 310", /components=102,200,201,205,300,302,304,305,310$/.test(urlAppele), urlAppele);

// ---------- ⚠️ LOT 1 (30/11/2026, branche draft-stats-arme) : les vraies stats du jeu sur les ARMES ----------
ok("STATISTIQUES DU JEU POSÉES SUR L'ARME AUSSI (`statsJeuArme`, clé = statHash) : w1 porte les SEPT stats du composant 304, y compris « Puissance » (8899 : AUCUN filtrage par nom pour une arme, contrairement à l'armure)", JSON.stringify(p("w1").statsJeuArme) === '{"8801":1,"8802":2,"8803":3,"8804":4,"8805":5,"8806":6,"8899":1999}', p("w1").statsJeuArme);
ok("UNE ARME SANS COMPOSANT 304 n'a AUCUNE clé `statsJeuArme` (jamais d'objet vide ni de zéros inventés)", p("w2") !== undefined && !("statsJeuArme" in p("w2")) && p("w2").slot === "cinetique", p("w2"));
ok("UNE ARMURE n'a JAMAIS `statsJeuArme` (ses six stats du jeu restent dans `statsJeu`) ; l'arme w1 n'a toujours pas `statsJeu`", !("statsJeuArme" in p("c1")) && !("statsJeuArme" in p("c3")) && !("statsJeu" in p("w1")) && !("statsJeuArme" in p("c2")), [p("c1"), p("w1")]);
ok("EXTRACTEUR PUR `extraireStatsJeuArme` : absent/mal formé/tout vide → undefined ; valeur non numérique ignorée ; statHash pris dans l'entrée OU dans la clé numérique ; la valeur 0 est conservée", extraireStatsJeuArme(undefined) === undefined && extraireStatsJeuArme(null) === undefined && extraireStatsJeuArme({ stats: null }) === undefined && extraireStatsJeuArme({ stats: {} }) === undefined && JSON.stringify(extraireStatsJeuArme({ stats: { "4284893193": { value: 62 }, "abc": { statHash: 9001, value: "x" }, "9002": { statHash: 9002, value: 0 }, "zz": { value: 5 } } })) === '{"9002":0,"4284893193":62}', extraireStatsJeuArme({ stats: { "4284893193": { value: 62 }, "abc": { statHash: 9001, value: "x" }, "9002": { statHash: 9002, value: 0 }, "zz": { value: 5 } } }));

// ---------- ⚠️ LOT 1 : ordonnancement/affichage des stats d'arme (fonction pure `listerStatsArme`) ----------
const statsGroupe = listerStatsArme(db as never, 112, { 9002: 62, 9001: 34, 9005: 58, 9006: 75, 9007: 30, 9010: 450, 9011: 17, 9999: 5 });
ok("ORDRE DU JEU : `listerStatsArme` suit l'ordre `scaledStats` du groupe de stats de l'arme (pas l'ordre des hash) : [Impact 9001, Cadence 9010, Portée 9002, Aide à la visée 9006, Zoom 9007, Rechargement 9005, Chargeur 9011], puis la stat hors groupe (9999) par hash croissant", JSON.stringify(statsGroupe.map((s) => s.statHash)) === "[9001,9010,9002,9006,9007,9005,9011,9999]", statsGroupe.map((s) => s.statHash));
ok("NOMS DU MANIFEST (français) résolus par hash ; repli lisible `Statistique <hash>` quand la définition manque (9999)", statsGroupe[0].nom === "Impact" && statsGroupe[3].nom === "Aide à la visée" && statsGroupe[7].nom === "Statistique 9999", statsGroupe.map((s) => s.nom));
ok("DRAPEAU `displayAsNumeric` du groupe : chiffre seul (sans barre) pour Cadence de tir, Zoom, Taille du chargeur ; barre pour les autres ; borne = maximumValue de la stat, sinon du groupe (100 ici, y compris pour 9005 qui n'en a pas)", JSON.stringify(statsGroupe.map((s) => [s.numerique, s.maximum])) === "[[false,100],[true,100],[false,100],[false,100],[true,100],[false,100],[true,100],[false,100]]", statsGroupe.map((s) => [s.numerique, s.maximum]));
ok("STATS CACHÉES repérées PAR LE NOM : Aide à la visée et Zoom (même en chiffre seul) ; visibles : Impact, Portée, Rechargement, Cadence, Chargeur et la stat inconnue 9999", JSON.stringify(statsGroupe.map((s) => s.cachee)) === "[false,false,false,true,true,false,false,false]", statsGroupe.map((s) => s.cachee));
ok("SANS GROUPE (db null) : ordre par hash croissant, noms en repli, barre sur 100 ; sans données → liste vide", JSON.stringify(listerStatsArme(null, 112, { 9002: 62, 9001: 34 }).map((s) => [s.statHash, s.nom, s.maximum])) === '[[9001,"Statistique 9001",100],[9002,"Statistique 9002",100]]' && listerStatsArme(db as never, 112, undefined).length === 0, listerStatsArme(null, 112, { 9002: 62, 9001: 34 }));
ok("CLASSIFICATION PAR NOM (FR + EN) : aide à la visée / aim assistance, zoom, efficacité en l'air / airborne, direction du recul / recoil sont cachées ; impact, portée, stabilité, maniement, rechargement, cadence ne le sont pas", ["Aide à la visée", "Aim Assistance", "Zoom", "Efficacité en l'air", "Airborne Effectiveness", "Direction du recul", "Recoil Direction"].every(estStatArmeCachee) && !["Impact", "Portée", "Stabilité", "Maniement", "Vitesse de rechargement", "Cadence de tir"].some(estStatArmeCachee));

// ---------- ⚠️ repliable, REPLIÉ PAR DÉFAUT (retour de test du draft, 30/11/2026) ----------
const htmlStats = renderToStaticMarkup(createElement(StatsArme, { db: null, piece: { itemHash: 112, slot: "energie", stats: {}, isExotic: false, perkHashes: [], statsJeuArme: { 9001: 34, 9006: 75 } } as unknown as GearPiece }));
const baliseDetails = /<details\b[^>]*>/.exec(htmlStats)?.[0] ?? "";
ok("BLOC REPLIABLE ET REPLIÉ PAR DÉFAUT : <details> SANS attribut `open`, <summary> « Statistiques » ; les lignes restent dans le DOM (le navigateur les masque tant que `open` est absent)", baliseDetails.startsWith("<details") && !/\bopen\b/.test(baliseDetails) && htmlStats.includes("<summary") && htmlStats.includes("Statistiques") && htmlStats.includes("Statistique 9001") && htmlStats.includes("Statistique 9006"), [baliseDetails, htmlStats.slice(0, 300)]);
// ⚠️ CHANGÉ (29/12/2026, ergonomie lot C2, C2-14) : la pièce de ce rendu n'a PAS d'`itemInstanceId` → c'est un objet de la COLLECTION → le message devient « …pour ce MODÈLE. ». / EN: CHANGED - this piece has no itemInstanceId → Collection object → "…for this MODEL."
const htmlIndispo = renderToStaticMarkup(createElement(StatsArme, { db: null, piece: { itemHash: 112, slot: "energie", stats: {}, isExotic: false, perkHashes: [] } as unknown as GearPiece }));
ok("SANS DONNÉES, objet de Collection (sans itemInstanceId) — ⚠️ réécrit C2-14 : bloc replié par défaut, message « Statistiques non disponibles pour ce modèle. », AUCUNE valeur inventée", !/<details\b[^>]*\bopen\b/.test(htmlIndispo) && htmlIndispo.includes("Statistiques non disponibles pour ce modèle.") && !htmlIndispo.includes("data-valeur-stat-arme"), htmlIndispo.slice(0, 300));
// ⚠️ AJOUT (29/12/2026, C2-14) : non-régression — arme POSSÉDÉE (itemInstanceId présent) sans composant 304 garde « …pour cet exemplaire. ». / EN: owned weapon without 304 keeps "…for this instance."
const htmlIndispoPossede = renderToStaticMarkup(createElement(StatsArme, { db: null, piece: { itemHash: 112, itemInstanceId: "w1", slot: "energie", stats: {}, isExotic: false, perkHashes: [] } as unknown as GearPiece }));
ok("SANS DONNÉES, arme possédée (itemInstanceId) — C2-14 : message « Statistiques non disponibles pour cet exemplaire. » INCHANGÉ", htmlIndispoPossede.includes("Statistiques non disponibles pour cet exemplaire.") && !htmlIndispoPossede.includes("data-stats-modele") && !htmlIndispoPossede.includes("pour ce modèle"), htmlIndispoPossede.slice(0, 300));

// ---------- ⚠️ MODIF 02/12/2026 (retour utilisateur sur le draft) : stats à zéro masquées + tableau en DEUX PARTIES ----------
const mk = (statHash: number, nom: string, cachee = false, valeur = 50): StatArmeAffichee => ({ statHash, nom, valeur, numerique: false, maximum: 100, cachee });
{
  const toutes = [mk(9003, "Stabilité"), mk(9001, "Impact"), mk(9010, "Cadence de tir"), mk(9002, "Portée"), mk(9006, "Aide à la visée", true), mk(9004, "Maniement"), mk(9007, "Zoom", true), mk(9005, "Vitesse de rechargement"), mk(9008, "Efficacité en l'air", true), mk(9009, "Direction du recul", true), mk(9011, "Taille du chargeur")];
  const rep = repartirStatsArme(toutes);
  ok("RÉPARTITION 2 PARTIES : gauche = UNIQUEMENT les 5 canaux canon [Impact, Portée, Stabilité, Maniement, Rechargement] ; droite = TOUTES les autres stats dans l'ordre du jeu [Cadence, Aide à la visée, Zoom, Efficacité en l'air, Direction du recul, Chargeur] (02/12 : les non reconnues passent à droite, plus à gauche)", JSON.stringify(rep.gauche.map((s) => s.statHash)) === "[9001,9002,9003,9004,9005]" && JSON.stringify(rep.droite.map((s) => s.statHash)) === "[9010,9006,9007,9008,9009,9011]", { g: rep.gauche.map((s) => s.nom), d: rep.droite.map((s) => s.nom) });
}
{
  const rep = repartirStatsArme([mk(1, "Rayon du souffle"), mk(2, "Vélocité"), mk(3, "Stabilité"), mk(4, "Maniement"), mk(5, "Vitesse de rechargement")]);
  ok("VARIANTES DE NOMS (lance-roquettes) : canal 1 = rayon du souffle, canal 2 = vélocité ; droite vide", JSON.stringify(rep.gauche.map((s) => s.nom)) === '["Rayon du souffle","Vélocité","Stabilité","Maniement","Vitesse de rechargement"]' && rep.droite.length === 0, rep.gauche.map((s) => s.nom));
  const repGrenades = repartirStatsArme([mk(1, "Rayon du souffle"), mk(2, "Vélocité"), mk(3, "Coups par minute"), mk(4, "Chargeur")]);
  ok("VARIANTES DE NOMS (lance-grenades) : Rayon du souffle en tête de la partie gauche avant Vélocité ; Coups par minute et Chargeur à droite", JSON.stringify(repGrenades.gauche.map((s) => s.nom)) === '["Rayon du souffle","Vélocité"]' && JSON.stringify(repGrenades.droite.map((s) => s.nom)) === '["Coups par minute","Chargeur"]', { g: repGrenades.gauche.map((s) => s.nom), d: repGrenades.droite.map((s) => s.nom) });
  const repGlaive = repartirStatsArme([mk(1, "Vitesse de coup"), mk(2, "Précision"), mk(3, "Résistance de la garde"), mk(4, "Endurance de la garde"), mk(5, "Persistance")]);
  ok("VARIANTES (glaive/épée) : gauche = [vitesse de coup, résistance de la garde, endurance de la garde] (canaux 1 et 5 vides) ; droite = [précision, persistance] (non reconnues → droite)", JSON.stringify(repGlaive.gauche.map((s) => s.nom)) === '["Vitesse de coup","Résistance de la garde","Endurance de la garde"]' && JSON.stringify(repGlaive.droite.map((s) => s.nom)) === '["Précision","Persistance"]', { g: repGlaive.gauche.map((s) => s.nom), d: repGlaive.droite.map((s) => s.nom) });
  const repFusion = repartirStatsArme([mk(1, "Impact"), mk(2, "Portée"), mk(3, "Stabilité"), mk(4, "Maniement"), mk(5, "Vitesse de charge")]);
  ok("VARIANTES (fusion) : canal 4 = maniement (pas vitesse de charge), canal 5 = vitesse de charge ; droite vide", JSON.stringify(repFusion.gauche.map((s) => s.nom)) === '["Impact","Portée","Stabilité","Maniement","Vitesse de charge"]' && repFusion.droite.length === 0, repFusion.gauche.map((s) => s.nom));
}
ok("ZÉRO : statArmeEstAZero — valeur 0 sans simulation → masquée ; valeur 0 MAIS simulée non nulle → affichée (réel → simulé) ; valeur non nulle → affichée", statArmeEstAZero(mk(1, "Impact", false, 0), 0, undefined) === true && statArmeEstAZero(mk(1, "Impact", false, 0), 0, 5) === false && statArmeEstAZero(mk(1, "Impact", false, 30), 30, undefined) === false && statArmeEstAZero(mk(1, "Impact", false, 0), undefined, undefined) === true);
{
  const html = renderToStaticMarkup(createElement(StatsArme, { db: db as never, piece: { itemHash: 112, slot: "energie", stats: {}, isExotic: false, perkHashes: [], statsJeuArme: { 9001: 34, 9002: 62, 9003: 0, 9004: 45, 9005: 58, 9006: 75, 9007: 30, 9008: 0, 9009: 12, 9010: 450, 9011: 0 } } as unknown as GearPiece }));
  const dansGauche = (h: number) => html.indexOf(`data-stat-arme="${h}"`) > html.indexOf('data-partie-gauche=""') && html.indexOf(`data-stat-arme="${h}"`) < html.indexOf('data-partie-droite=""');
  const dansDroite = (h: number) => html.indexOf(`data-stat-arme="${h}"`) > html.indexOf('data-partie-droite=""');
  ok("RENDU 2 PARTIES : tableau `data-tableau-stats-arme` ; gauche = UNIQUEMENT les 5 canaux [9001,9002,9004,9005] (9003 à zéro masquée) ; droite = toutes les autres [9010,9006,9007,9009] ; SANS TITRE « Statistiques cachées » (02/12)",
    html.includes('data-tableau-stats-arme=""') && html.includes('data-partie-gauche=""') && html.includes('data-partie-droite=""') && !html.includes("Statistiques cachées") && !html.includes("data-separateur-cachees")
    && [9001, 9002, 9004, 9005].every(dansGauche) && [9010, 9006, 9007, 9009].every(dansDroite) && ![9010, 9006, 9007, 9009].some(dansGauche)
    && html.indexOf('data-stat-arme="9001"') < html.indexOf('data-stat-arme="9002"') && html.indexOf('data-stat-arme="9002"') < html.indexOf('data-stat-arme="9004"') && html.indexOf('data-stat-arme="9004"') < html.indexOf('data-stat-arme="9005"'),
    html.replace(/></g, ">\n<").split("\n").filter((l) => l.includes("data-stat-arme") || l.includes("data-partie")).join(" | "));
  ok("RENDU ZÉROS MASQUÉS : les stats à 0 (9003 Stabilité, 9008 Efficacité en l'air, 9011 Taille du chargeur) N'ont AUCUNE ligne ; les non nulles oui", !html.includes('data-stat-arme="9003"') && !html.includes('data-stat-arme="9008"') && !html.includes('data-stat-arme="9011"') && html.includes('data-stat-arme="9001"') && html.includes('data-stat-arme="9006"'), html.includes('data-stat-arme="9003"'));
}
{
  const html = renderToStaticMarkup(createElement(StatsArme, { db: null, piece: { itemHash: 112, slot: "energie", stats: {}, isExotic: false, perkHashes: [], statsJeuArme: { 9001: 0, 9002: 0 } } as unknown as GearPiece }));
  ok("TOUTES LES STATS À ZÉRO : pas le message « non disponibles » (les données existent), mais la mention « toutes à zéro », aucune ligne de stat", html.includes("data-stats-toutes-zero") && !html.includes("data-valeur-stat-arme") && !html.includes("non disponibles"), html.slice(0, 300));
}
{
  // ⚠️ RÈGLE MÉTIER (02/12/2026) : les stats d'une arme ne se modifient QUE via perks/mods/pièce maîtresse — JAMAIS de +/- directs : le bloc stats est en LECTURE SEULE (aucun champ de saisie, aucun bouton).
  const html = renderToStaticMarkup(createElement(StatsArme, { db: db as never, piece: { itemHash: 112, slot: "energie", stats: {}, isExotic: false, perkHashes: [], statsJeuArme: { 9001: 34, 9006: 75 } } as unknown as GearPiece }));
  ok("RÈGLE MÉTIER 02/12 : le bloc stats d'une arme est en lecture seule — aucun <input> ni <button> (pas de +/- directs ; seules les perks/mods/pièce maîtresse changent les stats, via la simulation de perks)", !html.includes("<input") && !html.includes("<button"), html.slice(0, 200));
}

console.log(`\n${res.filter(Boolean).length}/${res.length} contrôles réussis`);
process.exit(res.every(Boolean) ? 0 : 1);
