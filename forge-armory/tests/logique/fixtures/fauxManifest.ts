// FR : ⚠️ AJOUT (13/10/2026, v0.4.3) - FAUX MANIFEST pour les tests de la Forge : une fausse base qui se lit comme la vraie (`prepare`, `bind`, `step`, `getAsObject`, `free`), avec des armes d'essai fidèles à la structure de Bungie (armature en prise 0, pools aléatoires, colonnes cosmétiques, mods connus,
// exotique, arme hors Collections, objets à exclure). Aucune donnée réelle de Bungie : ces tests prouvent la LOGIQUE ; les données réelles se vérifient avec les listes de tests et les diagnostics. EN: ⚠️ ADDED - fake Manifest for the Forge tests.
import { hashVersIdSqlite } from "../../../src/lib/manifest/download";

export const T_OBJET = "DestinyInventoryItemDefinition", T_PLUGSET = "DestinyPlugSetDefinition", T_CATEGORIE = "DestinySocketCategoryDefinition", T_RARETE = "DestinyItemTierTypeDefinition";
export type Defs = Record<string, Record<number, unknown>>;
const HASH_EXOTIQUE = 2759499571, HASH_LEGENDAIRE = 4008398120;
const BUCKET = { cinetique: 1498876634, energie: 2465295065, lourde: 953998645 };

/** FR : fausse base : `LIKE '%motif%'` (sous-chaîne) et `id = ?` sont pris en charge, comme les deux requêtes que fait l'appli. / EN: fake database supporting the two query shapes the app uses. */
export function creerFausseDb(defs: Defs, options: { ralentirBalayage?: number } = {}): { db: never; requetes: string[] } {   // ⚠️ v0.4.11 (soir) : `ralentirBalayage` = millisecondes d'attente à CHAQUE ligne lue par la requête de balayage des saisons (LIKE), pour tester ce qui se passe PENDANT le balayage
  const requetes: string[] = [];
  const db = {
    exec: () => [],
    prepare: (sql: string) => {
      requetes.push(sql);
      const m = /FROM (\w+)(?:\s+WHERE\s+(.*))?$/.exec(sql.trim());
      const table = m?.[1] ?? "", where = m?.[2] ?? "";
      const lignes = Object.entries(defs[table] ?? {}).map(([h, d]) => ({ id: hashVersIdSqlite(+h), json: JSON.stringify(d) }));
      let choisies = lignes, courant = -1;
      return {
        bind: (a: number[]) => { if (/id\s*=\s*\?/.test(where)) choisies = lignes.filter((l) => l.id === a[0]); },
        step: () => {
          if (courant === -1) {
            const like = /LIKE\s+'(.*)'/.exec(where);
            if (like) { const coeur = like[1].replace(/^%|%$/g, ""); choisies = lignes.filter((l) => l.json.includes(coeur)); }
          }
          if (options.ralentirBalayage && /LIKE/.test(where)) { const t = Date.now(); while (Date.now() - t < options.ralentirBalayage) { /* attente volontaire */ } }
          courant++; return courant < choisies.length;
        },
        getAsObject: () => ({ id: choisies[courant].id, json: choisies[courant].json }),
        free: () => {},
      };
    },
  };
  return { db: db as never, requetes };
}

const plug = (nom: string, description = "", extra: Record<string, unknown> = {}) => ({ displayProperties: { name: nom, icon: `/icons/${nom.replace(/\W+/g, "-")}.png`, description }, ...extra });
// FR : ⚠️ CHANGÉ (13/10/2026, v0.4.4) - `equippingBlock.ammoType` : 1 principales, 3 lourdes (comme le Manifest de Bungie ; sans lui l'icône de munitions de la carte n'apparaît pas). / EN: ⚠️ CHANGED - ammo type added.
const arme = (nom: string, o: { type: string; degats: number; bucket: number; tier: number; collectible?: number; sockets: unknown[]; categories?: unknown[]; extra?: Record<string, unknown> }) => ({
  displayProperties: { name: nom, icon: `/icons/${nom.replace(/\W+/g, "-")}.png`, description: "" },
  itemType: 3, itemTypeDisplayName: o.type, defaultDamageType: o.degats, inventory: { bucketTypeHash: o.bucket, tierTypeHash: o.tier }, equippingBlock: { ammoType: o.bucket === BUCKET.lourde ? 3 : 1 },
  ...(o.collectible ? { collectibleHash: o.collectible } : {}),
  sockets: { socketEntries: o.sockets, socketCategories: o.categories ?? [] }, ...(o.extra ?? {}),
});

/**
 * FR : ⚠️ AJOUT (13/10/2026) - ajoute l'arme 5008 « Pompe à mod précoce » dont la colonne des MODS CONNUS est en prise 1, AVANT les colonnes de traits (prise 2) et de chargeurs (prise 3) : seule une arme comme celle-là prouve que les mods sont vraiment relégués EN BAS
 * (dans l'arme 5001 ils sont déjà en dernière prise : un tri absent ne se verrait pas). Ordre attendu à l'affichage : Colonne 1 (armature), Colonne 3 (traits), Colonne 4 (chargeurs), Mods utilisables. / EN: weapon whose mod column comes BEFORE perk columns.
 */
export function ajouterArmeModPrecoce(defs: Defs): Defs {
  (defs[T_OBJET] as Record<number, unknown>)[5008] = arme("Pompe à mod précoce", { type: "Fusil à pompe", degats: 1, bucket: BUCKET.cinetique, tier: HASH_LEGENDAIRE, collectible: 9008,
    sockets: [{ singleInitialItemHash: 6001 }, { reusablePlugItems: [{ plugItemHash: 6601 }, { plugItemHash: 6602 }] }, { randomizedPlugSetHash: 8002 }, { randomizedPlugSetHash: 8001 }] });
  return defs;
}

/** FR : ⚠️ AJOUT (13/10/2026) - ajoute l'arme 5009 dont une colonne de traits contient un perk et son JUMEAU AMÉLIORÉ (même nom, type « Trait amélioré », catégorie de plug « frames.enhanced ») : pour tester le diagnostic. Structure INVENTÉE (le vrai Manifest n'a pas été vu). / EN: weapon with a perk and its enhanced twin (invented structure). */
export function ajouterArmeAmelioree(defs: Defs): Defs {
  (defs[T_PLUGSET] as Record<number, unknown>)[8003] = { reusablePlugItems: [{ plugItemHash: 6301 }, { plugItemHash: 6310 }, { plugItemHash: 6302 }] };
  (defs[T_OBJET] as Record<number, unknown>)[6301] = plug("Trait 1a", "Effet A.", { itemTypeDisplayName: "Trait", plug: { plugCategoryIdentifier: "frames" } });
  (defs[T_OBJET] as Record<number, unknown>)[6310] = plug("Trait 1a", "Effet A, renforcé.", { itemTypeDisplayName: "Trait amélioré", plug: { plugCategoryIdentifier: "frames.enhanced" } });
  (defs[T_OBJET] as Record<number, unknown>)[5009] = arme("Fusil à traits améliorés", { type: "Fusil à impulsion", degats: 3, bucket: BUCKET.energie, tier: HASH_LEGENDAIRE, collectible: 9009,
    sockets: [{ singleInitialItemHash: 6001 }, { randomizedPlugSetHash: 8003 }, { reusablePlugItems: [{ plugItemHash: 6401 }] }] });
  return defs;
}

/**
 * FR : ⚠️ AJOUT (13/10/2026, v0.4.4) - ajoute l'arme 5010 « Fusil à paliers » avec la VRAIE structure des perks améliorés, relevée dans les diagnostics de l'utilisateur (Confiance, révision « à paliers ») : une version améliorée est un objet DISTINCT, de même nom que sa base, dans la même colonne, typé « Canon amélioré », « Chargeur amélioré », « Attribut amélioré » ou « Mod d'arme amélioré ». Elle contient :
 * canons (2 paires), chargeurs (1 paire + le cas AMBIGU « Chargeur abandonné » : même type pour les deux, le second listé après), attributs (1 paire + 1 perk sans jumeau), mods (1 paire + « Stabilité améliorée » SANS base), une colonne cosmétique à doublons (« Souvenir du champion » ×2, masquée par défaut) et une colonne d'ORIGINE avec deux homonymes SANS aucun amélioré (à ne PAS fusionner).
 * EN: ⚠️ ADDED - weapon 5010 with the REAL enhanced-perk structure seen in the user's diagnostics.
 */
export function ajouterArmeRevisionAPaliers(defs: Defs): Defs {
  const objets = defs[T_OBJET] as Record<number, unknown>, jeux = defs[T_PLUGSET] as Record<number, unknown>;
  const p = (nom: string, type: string, plugCat: string, description = "") => plug(nom, description, { itemTypeDisplayName: type, plug: { plugCategoryIdentifier: plugCat } });
  objets[6901] = p("Canon X", "Canon", "barrels", "Un canon X."); objets[6902] = p("Canon X", "Canon amélioré", "barrels", "Un canon X, version améliorée.");
  objets[6903] = p("Canon Y", "Canon", "barrels", "Un canon Y."); objets[6904] = p("Canon Y", "Canon amélioré", "barrels", "Un canon Y, version améliorée.");
  objets[6911] = p("Chargeur X", "Chargeur", "magazines", "Un chargeur X."); objets[6912] = p("Chargeur X", "Chargeur amélioré", "magazines", "Un chargeur X, version améliorée.");
  objets[6913] = p("Chargeur abandonné", "Chargeur", "magazines", "Recharge vite, petit chargeur."); objets[6914] = p("Chargeur abandonné", "Chargeur", "magazines", "Recharge vite, petit chargeur (version suivante du Manifest).");
  objets[6921] = p("Trait P", "Attribut", "frames", "Effet P."); objets[6922] = p("Trait P", "Attribut amélioré", "frames", "Effet P, renforcé."); objets[6923] = p("Trait Q", "Attribut", "frames", "Effet Q.");
  objets[6931] = p("Crosse de contrepoids", "Mod d'arme", "v400.weapon.mod_guns", "Mod de crosse."); objets[6932] = p("Crosse de contrepoids", "Mod d'arme amélioré", "v400.weapon.mod_guns", "Mod de crosse, amélioré."); objets[6933] = p("Stabilité améliorée", "Mod d'arme amélioré", "v400.weapon.mod_damage", "Stabilité +10");
  objets[6941] = p("Souvenir du champion", "Revêtement", "shader", "Appliquez ce revêtement."); objets[6942] = p("Souvenir du champion", "Revêtement", "shader", "Appliquez ce revêtement (autre).");
  objets[6951] = p("Particularité X", "Particularité d'origine", "origins", "Origine X."); objets[6952] = p("Particularité X", "Particularité d'origine", "origins", "Origine X (réédition).");
  jeux[8101] = { reusablePlugItems: [6901, 6903, 6902, 6904].map((h) => ({ plugItemHash: h })) };      // les bases d'abord, puis les améliorées : comme dans les diagnostics réels
  jeux[8102] = { reusablePlugItems: [6911, 6913, 6912, 6914].map((h) => ({ plugItemHash: h })) };
  jeux[8103] = { reusablePlugItems: [6921, 6923, 6922].map((h) => ({ plugItemHash: h })) };
  objets[5010] = arme("Fusil à paliers", { type: "Fusil à impulsion", degats: 3, bucket: BUCKET.energie, tier: HASH_LEGENDAIRE, collectible: 9010,
    sockets: [{ singleInitialItemHash: 6001 }, { randomizedPlugSetHash: 8101 }, { randomizedPlugSetHash: 8102 }, { randomizedPlugSetHash: 8103 }, { reusablePlugItems: [6931, 6932, 6933].map((h) => ({ plugItemHash: h })) }, { reusablePlugItems: [6941, 6942].map((h) => ({ plugItemHash: h })) }, { reusablePlugItems: [6951, 6952].map((h) => ({ plugItemHash: h })) }],
    categories: [{ socketCategoryHash: 7001, socketIndexes: [0] }, { socketCategoryHash: 7002, socketIndexes: [1, 2, 3, 6] }, { socketCategoryHash: 7004, socketIndexes: [4] }, { socketCategoryHash: 7003, socketIndexes: [5] }] });
  return defs;
}

/**
 * FR : ⚠️ AJOUT (14/10/2026, v0.4.11) - ARME FAÇONNÉE d'essai (hash 5020), construite comme la Mesure corrective vue dans le diagnostic réel : CHAQUE colonne de perks a une LISTE DIRECTE d'un seul perk (`reusablePlugItems`, le perk « par défaut ») ET un vrai POOL derrière (jeu de plugs partagé ou aléatoire) que l'ancienne règle « première source non vide » ignorait. Prise 1 : canons (pool partagé), 2 : chargeurs (pool aléatoire), 3 et 4 : traits (pools aléatoires), 5 : le perk « Arme façonnée ».
 * Le perk 7249 (« Perk équipé hors pool ») n'est dans AUCUNE source : il sert à vérifier qu'un perk équipé absent du Manifest apparaît quand même. / EN: ⚠️ ADDED - a crafted test weapon: a one-perk direct list hiding a real pool.
 */
export function ajouterArmeFaconnee(defs: Defs): Defs {
  const objets = defs[T_OBJET] as Record<number, unknown>, jeux = defs[T_PLUGSET] as Record<number, unknown>;
  const p = (nom: string, type: string, plugCat: string, description = "") => plug(nom, description, { itemTypeDisplayName: type, plug: { plugCategoryIdentifier: plugCat } });
  objets[7201] = p("Armature d'attaque", "Armature intrinsèque", "intrinsics", "Armature de la mitrailleuse.");
  objets[7211] = p("Rainurage polygonal", "Canon", "barrels", "Un canon par défaut."); objets[7212] = p("Frein tête-de-flèche", "Canon", "barrels", "Un frein de bouche."); objets[7213] = p("Canon lisse", "Canon", "barrels", "Un canon lisse.");
  objets[7221] = p("Chargeur tactique", "Chargeur", "magazines", "Un chargeur par défaut."); objets[7222] = p("Chargeur en alliage", "Chargeur", "magazines", "Un chargeur léger."); objets[7223] = p("Gros chargeur", "Chargeur", "magazines", "Un chargeur large.");
  objets[7231] = p("Munitions déstabilisantes", "Attribut", "frames", "Effet déstabilisant."); objets[7234] = p("Rafale d'élan", "Attribut", "frames", "Effet d'élan."); objets[7235] = p("Tir en rafale", "Attribut", "frames", "Effet de rafale.");
  objets[7241] = p("Décompte meurtrier", "Attribut", "frames", "Effet de décompte."); objets[7242] = p("Démoralisation", "Attribut", "frames", "Effet de démoralisation."); objets[7243] = p("Tireur d'élite", "Attribut", "frames", "Effet de précision."); objets[7249] = p("Perk équipé hors pool", "Attribut", "frames", "Un perk que le Manifest ne liste pas.");
  jeux[8211] = { reusablePlugItems: [7211, 7212, 7213].map((h) => ({ plugItemHash: h })) };
  jeux[8212] = { reusablePlugItems: [7221, 7222, 7223].map((h) => ({ plugItemHash: h })) };
  jeux[8213] = { reusablePlugItems: [7231, 7234, 7235].map((h) => ({ plugItemHash: h })) };
  jeux[8214] = { reusablePlugItems: [7241, 7242, 7243].map((h) => ({ plugItemHash: h })) };
  objets[5020] = arme("Mesure corrective d'essai", { type: "Mitrailleuse", degats: 3, bucket: BUCKET.energie, tier: HASH_LEGENDAIRE, collectible: 9020,
    sockets: [{ singleInitialItemHash: 7201 }, { reusablePlugItems: [{ plugItemHash: 7211 }], reusablePlugSetHash: 8211 }, { reusablePlugItems: [{ plugItemHash: 7221 }], randomizedPlugSetHash: 8212 }, { reusablePlugItems: [{ plugItemHash: 7231 }], randomizedPlugSetHash: 8213 }, { reusablePlugItems: [{ plugItemHash: 7241 }], randomizedPlugSetHash: 8214 }, { singleInitialItemHash: 4029346515 }],
    categories: [{ socketCategoryHash: 7001, socketIndexes: [0] }, { socketCategoryHash: 7002, socketIndexes: [1, 2, 3, 4] }] });
  return defs;
}

/**
 * FR : ⚠️ AJOUT (15/10/2026, v0.4.12) - ARMURES d'essai pour la Forge des armures : un casque (5301 : archétype FIXE, amélioration FIXE, un emplacement de MOD à trois plugs, un emplacement d'AJUSTEMENT à deux plugs, un emplacement COSMÉTIQUE de teinture à trois plugs), un plastron EXOTIQUE (5302 : archétype, perk exotique fixe, un emplacement de mod) et une marque de classe (5303 : un seul perk exotique). Les mods donnent des statistiques (`investmentStats`), l'ajustement en retire à l'une pour en donner à l'autre ; les six statistiques sont définies dans `DestinyStatDefinition` (noms français, résolus PAR LE NOM comme l'application). / EN: ⚠️ ADDED - test armors for the armor Forge.
 */
export function ajouterArmureForge(defs: Defs): Defs {
  const objets = defs[T_OBJET] as Record<number, unknown>;
  defs["DestinyStatDefinition"] = { 8801: { displayProperties: { name: "Santé" } }, 8802: { displayProperties: { name: "Corps à corps" } }, 8803: { displayProperties: { name: "Grenade" } }, 8804: { displayProperties: { name: "Super" } }, 8805: { displayProperties: { name: "Classe" } }, 8806: { displayProperties: { name: "Armes" } } };
  const cat = (defs[T_CATEGORIE] ?? (defs[T_CATEGORIE] = {})) as Record<number, unknown>;
  cat[7601] = { displayProperties: { name: "Archétype" } }; cat[7602] = { displayProperties: { name: "Mods d'armure" } }; cat[7603] = { displayProperties: { name: "Apparence" } };
  const pl = (nom: string, categorie: string, inv: Array<[number, number]>, description = "") => ({ ...plug(nom, description, { plug: { plugCategoryIdentifier: categorie } }), investmentStats: inv.map(([statTypeHash, value]) => ({ statTypeHash, value })) });
  objets[7401] = pl("Archétype Bastion", "armor_stats", [[8801, 17], [8805, 12]]);
  objets[7402] = pl("Amélioration d'armure", "armor.masterworks.v2", [[8801, 5], [8802, 5], [8803, 5]]);
  objets[7411] = pl("Mod de santé", "enhancements.v2_general", [[8801, 10]], "Augmente la santé.");
  objets[7412] = pl("Mod de classe", "enhancements.v2_general", [[8805, 10]], "Augmente la classe.");
  objets[7413] = pl("Mod d'armes", "enhancements.v2_general", [[8806, 10]], "Augmente les armes.");
  objets[7421] = pl("Ajustement : mêlée vers grenade", "enhancements.v2_tuning", [[8802, 5], [8803, -5]]);
  objets[7422] = pl("Ajustement : super vers classe", "enhancements.v2_tuning", [[8804, 5], [8805, -5]]);
  objets[7431] = pl("Teinture rouge", "shader", []); objets[7432] = pl("Teinture bleue", "shader", []); objets[7433] = pl("Teinture verte", "shader", []);
  objets[7441] = pl("Perk exotique d'essai", "intrinsics", [], "Un effet exotique narratif.");
  objets[198000] = pl("Emplacement de mod vide", "enhancements.v2_general", [], "Un emplacement vide.");   // ⚠️ AJOUT (19/10/2026) : le plug « vide » des prises répétées du casque 5304 (comme les « Emplacement de mod vide » réels des diagnostics de l'utilisateur)
  const entrees = (...hashes: number[]) => hashes.map((h) => ({ singleInitialItemHash: h }));
  // FR : ⚠️ AJOUT (19/10/2026) - jeux de plugs des prises de MODS et d'AJUSTEMENT du casque 5301 (les mêmes entrées que le catalogue, `8301` : les trois mods, `8302` : les deux ajustements) : le COMPLÉMENT PAR LE MODÈLE de `colonnesArmure` en a besoin quand l'exemplaire liste zéro plug (le cas réel de l'utilisateur). / EN: plug sets of the helmet's mod sockets, needed by the model-based completion.
  (defs[T_PLUGSET] as Record<number, unknown>)[8301] = { reusablePlugItems: [7411, 7412, 7413].map((h) => ({ plugItemHash: h })) };
  (defs[T_PLUGSET] as Record<number, unknown>)[8302] = { reusablePlugItems: [7421, 7422].map((h) => ({ plugItemHash: h })) };
  objets[5301] = { displayProperties: { name: "Casque de bastion d'essai", icon: "/icons/casque.png" }, sockets: { socketEntries: [{ singleInitialItemHash: 7401 }, { singleInitialItemHash: 7402 }, { singleInitialItemHash: 7411, reusablePlugSetHash: 8301 }, { singleInitialItemHash: 7421, reusablePlugSetHash: 8302 }, { singleInitialItemHash: 7431 }], socketCategories: [{ socketCategoryHash: 7601, socketIndexes: [0, 1] }, { socketCategoryHash: 7602, socketIndexes: [2, 3] }, { socketCategoryHash: 7603, socketIndexes: [4] }] } };
  objets[5302] = { displayProperties: { name: "Plastron exotique d'essai", icon: "/icons/plastron.png" }, sockets: { socketEntries: entrees(7401, 7441, 7412), socketCategories: [{ socketCategoryHash: 7601, socketIndexes: [0, 1] }, { socketCategoryHash: 7602, socketIndexes: [2] }] } };
  // FR : ⚠️ AJOUT (19/10/2026, retour de test de la 0.4.12) - « Casque à prises répétées » (5304), calqué sur le cas RÉEL du Masque de chasse ultime de l'utilisateur (trois prises de mods IDENTIQUES : même catégorie, même jeu de plugs 8301, équipées vides) : sert au REGROUPEMENT des prises identiques de `regrouperColonnesArmure`. / EN: "helmet with repeated sockets", mirroring the real case of three identical mod sockets.
  objets[5304] = { displayProperties: { name: "Casque à prises répétées d'essai", icon: "/icons/casque.png" }, sockets: { socketEntries: [{ singleInitialItemHash: 7401 }, { singleInitialItemHash: 198000, reusablePlugSetHash: 8301 }, { singleInitialItemHash: 198000, reusablePlugSetHash: 8301 }, { singleInitialItemHash: 198000, reusablePlugSetHash: 8301 }], socketCategories: [{ socketCategoryHash: 7601, socketIndexes: [0] }, { socketCategoryHash: 7602, socketIndexes: [1, 2, 3] }] } };
  objets[5303] = { displayProperties: { name: "Marque de classe d'essai", icon: "/icons/marque.png" }, sockets: { socketEntries: entrees(7441), socketCategories: [{ socketCategoryHash: 7601, socketIndexes: [0] }] } };
  return defs;
}

/**
 * FR : ⚠️ AJOUT (16/10/2026, v0.4.12) - CATALOGUE D'ARMURES DU JEU pour la Collection des armures : reprend `ajouterArmureForge` (5301 casque, 5302 plastron exotique, 5303 marque de classe) en leur donnant ce qu'une armure du Manifest a (type 2, classe, seau d'emplacement, rareté, lot de Collections, emplacements AVEC leurs jeux de plugs possibles), et ajoute : 5311 des gants du même ENSEMBLE que le casque (« Ensemble de bastion d'essai », bonus à 2 et 4 pièces), 5312 des jambières exotiques HORS Collections, 5313 un casque ancien hors Collections ; puis des objets qui ne sont PAS des armures du catalogue et doivent être ignorés : 5320 sans nom, 5321 masqué, 5322 au seau inconnu, 5323 factice, 5324 de type 20 (le `LIKE` attrape aussi 20). Collections du faux compte : 9101, 9103, 9104 obtenues ; 9102 (le plastron exotique) JAMAIS obtenue. / EN: ⚠️ ADDED - a game armor catalogue for the armor Collection, plus items that must be ignored.
 */
export function ajouterCatalogueArmures(defs: Defs): Defs {
  ajouterArmureForge(defs);
  const objets = defs[T_OBJET] as Record<number, unknown>, jeux = defs[T_PLUGSET] as Record<number, unknown>;
  const BUCKET_ARMURE = { casque: 3448274439, gants: 3551918588, torse: 14239492, jambes: 20886954, marque: 1585787867 };
  const pl = (nom: string, categorie: string, inv: Array<[number, number]>, description = "") => ({ ...plug(nom, description, { plug: { plugCategoryIdentifier: categorie } }), investmentStats: inv.map(([statTypeHash, value]) => ({ statTypeHash, value })) });
  objets[7403] = pl("Archétype Éclaireur", "armor_stats", [[8804, 17], [8806, 12]]);
  jeux[8301] = { reusablePlugItems: [7411, 7412, 7413].map((h) => ({ plugItemHash: h })) };
  jeux[8302] = { reusablePlugItems: [7421, 7422].map((h) => ({ plugItemHash: h })) };
  jeux[8303] = { reusablePlugItems: [7401, 7403].map((h) => ({ plugItemHash: h })) };
  jeux[8304] = { reusablePlugItems: [7431, 7432, 7433].map((h) => ({ plugItemHash: h })) };
  const armure = (nom: string, o: { slot: keyof typeof BUCKET_ARMURE; classType: number; tier: number; collectible?: number; sockets: unknown[]; categories: unknown[] }) => ({
    displayProperties: { name: nom, icon: `/icons/${nom.replace(/\W+/g, "-")}.png`, description: "" }, itemType: 2, classType: o.classType, inventory: { bucketTypeHash: BUCKET_ARMURE[o.slot], tierTypeHash: o.tier },
    ...(o.collectible ? { collectibleHash: o.collectible } : {}), sockets: { socketEntries: o.sockets, socketCategories: o.categories },
  });
  objets[5301] = armure("Casque de bastion d'essai", { slot: "casque", classType: 0, tier: HASH_LEGENDAIRE, collectible: 9101, sockets: [{ singleInitialItemHash: 7401, randomizedPlugSetHash: 8303 }, { singleInitialItemHash: 7402 }, { singleInitialItemHash: 7411, reusablePlugSetHash: 8301 }, { singleInitialItemHash: 7421, randomizedPlugSetHash: 8302 }, { singleInitialItemHash: 7431, reusablePlugSetHash: 8304 }], categories: [{ socketCategoryHash: 7601, socketIndexes: [0, 1] }, { socketCategoryHash: 7602, socketIndexes: [2, 3] }, { socketCategoryHash: 7603, socketIndexes: [4] }] });
  objets[5302] = armure("Plastron exotique d'essai", { slot: "torse", classType: 2, tier: HASH_EXOTIQUE, collectible: 9102, sockets: [{ singleInitialItemHash: 7401 }, { singleInitialItemHash: 7441 }, { singleInitialItemHash: 7412, reusablePlugSetHash: 8301 }], categories: [{ socketCategoryHash: 7601, socketIndexes: [0, 1] }, { socketCategoryHash: 7602, socketIndexes: [2] }] });
  objets[5303] = armure("Marque de classe d'essai", { slot: "marque", classType: 1, tier: HASH_LEGENDAIRE, collectible: 9103, sockets: [{ singleInitialItemHash: 7441 }], categories: [{ socketCategoryHash: 7601, socketIndexes: [0] }] });
  objets[5311] = armure("Gants de bastion d'essai", { slot: "gants", classType: 0, tier: HASH_LEGENDAIRE, collectible: 9104, sockets: [{ singleInitialItemHash: 7401 }, { singleInitialItemHash: 7402 }], categories: [{ socketCategoryHash: 7601, socketIndexes: [0, 1] }] });
  objets[5312] = armure("Jambières exotiques d'essai", { slot: "jambes", classType: 1, tier: HASH_EXOTIQUE, sockets: [{ singleInitialItemHash: 7441 }], categories: [{ socketCategoryHash: 7601, socketIndexes: [0] }] });
  objets[5313] = armure("Casque d'essai ancien", { slot: "casque", classType: 2, tier: HASH_LEGENDAIRE, sockets: [{ singleInitialItemHash: 7401 }], categories: [{ socketCategoryHash: 7601, socketIndexes: [0] }] });
  const base = (nom: string) => ({ displayProperties: { name: nom, icon: "/icons/x.png", description: "" }, itemType: 2, classType: 0, inventory: { bucketTypeHash: BUCKET_ARMURE.casque, tierTypeHash: HASH_LEGENDAIRE } });
  objets[5320] = base("");
  objets[5321] = { ...base("Armure masquée d'essai"), redacted: true };
  objets[5322] = { ...base("Armure au seau inconnu"), inventory: { bucketTypeHash: 123, tierTypeHash: HASH_LEGENDAIRE } };
  objets[5323] = { ...base("Armure factice d'essai"), itemCategoryHashes: [3109687656] };
  objets[5325] = { ...base("Armure au seau d'arme"), inventory: { bucketTypeHash: 1498876634, tierTypeHash: HASH_LEGENDAIRE } };   // type armure mais seau d'ARME (cinétique) : doit être écartée
  objets[5324] = { displayProperties: { name: "Faux objet de type 20", icon: "/icons/x.png", description: "" }, itemType: 20, inventory: { bucketTypeHash: BUCKET_ARMURE.casque, tierTypeHash: HASH_LEGENDAIRE } };   // seau d'armure VALIDE : seule la vérification du type (20, pas 2) peut l'écarter
  defs["DestinyEquipableItemSetDefinition"] = { 9701: { displayProperties: { name: "Ensemble de bastion d'essai" }, setItems: [5301, 5311], setPerks: [{ requiredSetCount: 4, sandboxPerkHash: 9712 }, { requiredSetCount: 2, sandboxPerkHash: 9711 }] } };
  defs["DestinySandboxPerkDefinition"] = { 9711: { displayProperties: { name: "Bonus à deux pièces", description: "Effet à deux pièces.", icon: "/icons/bonus2.png" } }, 9712: { displayProperties: { name: "Bonus à quatre pièces", description: "Effet à quatre pièces.", icon: "/icons/bonus4.png" } } };
  return defs;
}

/**
 * FR : ⚠️ AJOUT (14/10/2026, v0.4.11) - donne un FILIGRANE DE SAISON (`iconWatermark`) et une saison (`seasonHash` 9001, table `DestinySeasonDefinition` : « Saison de la Sorcière », n° 22) aux objets indiqués. Utilisé seulement par les pages de test avec `?saisons` : les autres tests ne voient aucun filigrane. / EN: ⚠️ ADDED - gives the listed items a season watermark and a season (test pages with `?saisons` only).
 */
export const T_SAISON = "DestinySeasonDefinition";
export function ajouterSaisons(defs: Defs, hashes: number[], options: { sansHash?: boolean; remplissage?: number } = {}): Defs {
  const objets = defs[T_OBJET] as Record<number, Record<string, unknown>>;
  // FR : `sansHash` (v0.4.11, soir) : les objets n'ont QUE le filigrane (comme la Mesure corrective, l'As de pique et l'Eyasluna de l'utilisateur) ; un AUTRE objet du Manifest (9999999) a le même filigrane ET son seasonHash : le nom doit alors être déduit du filigrane. / EN: items have only the watermark; another item shares it and knows its season.
  for (const h of hashes) if (objets[h]) objets[h] = { ...objets[h], iconWatermark: "/img/saison-sorciere.png", ...(options.sansHash ? {} : { seasonHash: 9001 }) };
  // FR : `remplissage` : N objets de plus qui ont un seasonHash (de quoi rallonger le balayage quand il est ralenti). / EN: N more items with a seasonHash, to lengthen a slowed scan.
  for (let i = 0; i < (options.remplissage ?? 0); i++) objets[9990000 + i] = { displayProperties: { name: `Remplissage ${i}` }, iconWatermark: `/img/remplissage-${i}.png`, seasonHash: 9001 };
  if (options.sansHash) objets[9999999] = { displayProperties: { name: "Objet de référence" }, iconWatermark: "/img/saison-sorciere.png", seasonHash: 9001 };
  defs[T_SAISON] = { 9001: { displayProperties: { name: "Saison de la Sorcière" }, seasonNumber: 22 } };
  return defs;
}

/** FR : armes d'essai. Hash : 5001 « Fusil d'essai » (légendaire, cinétique... voir plus bas), 5002 exotique lourd, 5003 sans Collection, 5004 masqué (redacted), 5005 une ARMURE, 5006 sans nom, 5007 objet de la catégorie factice. / EN: test weapons. */
export function manifestArmesDeTest(): Defs {
  return {
    [T_RARETE]: { [HASH_LEGENDAIRE]: { displayProperties: { name: "Légendaire" } }, [HASH_EXOTIQUE]: { displayProperties: { name: "Exotique" } } },
    [T_CATEGORIE]: { 7001: { displayProperties: { name: "Armature" } }, 7002: { displayProperties: { name: "Perks d'arme" } }, 7003: { displayProperties: { name: "Souvenir" } }, 7004: { displayProperties: { name: "Mods d'arme" } } },
    [T_PLUGSET]: {
      8001: { reusablePlugItems: [{ plugItemHash: 6201 }, { plugItemHash: 6202 }] },
      8002: { reusablePlugItems: [{ plugItemHash: 6301 }, { plugItemHash: 6302 }, { plugItemHash: 6303 }] },
    },
    [T_OBJET]: {
      5001: arme("Fusil d'essai", { type: "Fusil à impulsion", degats: 3, bucket: BUCKET.energie, tier: HASH_LEGENDAIRE, collectible: 9001,
        sockets: [
          { singleInitialItemHash: 6001 },
          { reusablePlugItems: [{ plugItemHash: 6101 }, { plugItemHash: 6102 }] },
          { randomizedPlugSetHash: 8001 },
          { randomizedPlugSetHash: 8002 },
          { reusablePlugItems: [{ plugItemHash: 6401 }] },
          { reusablePlugItems: [{ plugItemHash: 6601 }, { plugItemHash: 6602 }] },
          { reusablePlugItems: [{ plugItemHash: 6701 }] },
        ],
        categories: [{ socketCategoryHash: 7001, socketIndexes: [0] }, { socketCategoryHash: 7002, socketIndexes: [1, 2, 3] }, { socketCategoryHash: 7003, socketIndexes: [4] }, { socketCategoryHash: 7004, socketIndexes: [5, 6] }] }),
      5002: arme("Lance-roquettes d'essai", { type: "Lance-roquettes", degats: 4, bucket: BUCKET.lourde, tier: HASH_EXOTIQUE, collectible: 9002, sockets: [{ singleInitialItemHash: 6003 }, { reusablePlugItems: [{ plugItemHash: 6801 }] }] }),
      5003: arme("Arc d'essai", { type: "Arc", degats: 1, bucket: BUCKET.cinetique, tier: HASH_LEGENDAIRE, sockets: [{ singleInitialItemHash: 6001 }, { reusablePlugItems: [{ plugItemHash: 6101 }] }] }),
      5004: arme("Arme masquée", { type: "Fusil automatique", degats: 2, bucket: BUCKET.cinetique, tier: HASH_LEGENDAIRE, collectible: 9004, sockets: [], extra: { redacted: true } }),
      5005: { displayProperties: { name: "Casque d'essai", icon: "/icons/casque.png" }, itemType: 2, itemTypeDisplayName: "Casque", inventory: { bucketTypeHash: 3448274439, tierTypeHash: HASH_LEGENDAIRE } },
      5006: arme("", { type: "Fusil automatique", degats: 2, bucket: BUCKET.cinetique, tier: HASH_LEGENDAIRE, sockets: [] }),
      5007: arme("Arme factice", { type: "Fusil automatique", degats: 2, bucket: BUCKET.cinetique, tier: HASH_LEGENDAIRE, sockets: [], extra: { itemCategoryHashes: [3109687656] } }),
      6001: plug("Armature adaptative"), 6003: plug("Œil d'essai"),
      6101: plug("Canon A", "Un canon."), 6102: plug("Canon B", "Un autre canon."),
      6201: plug("Chargeur A"), 6202: plug("Chargeur B"),
      6301: plug("Trait 1a", "Effet A."), 6302: plug("Trait 1b", "Effet B."), 6303: plug("Trait 1c", "Effet C."),
      6401: plug("Souvenir: Test"),
      6601: plug("Crosse de contrepoids", "Mod de crosse."), 6602: plug("Poignée de sprint", "Mod de poignée."),
      6701: plug("Compte-frags"), 6801: plug("Perk exotique", "Effet exotique."),
    },
  };
}

// FR : ⚠️ AJOUT (24/12/2026, ergonomie lot C2, C2-0) - objets nouveaux pour les recherches de référence R1 à R19, sans modifier les objets existants. / EN: ⚠️ ADDED (2026-12-24, ergonomics lot C2, C2-0) - new objects for reference searches R1 to R19, without changing existing objects.
export function ajouterArmesReference(defs: Defs): Defs {
  const objets = defs[T_OBJET] as Record<number, unknown>;
  objets[6501] = plug("Frénésie", "Effet de frénésie de référence.");
  objets[6502] = plug("Main de maître", "Effet de main de maître de référence.");
  objets[6503] = plug("Dévoration", "Effet de dévoration de référence.");
  const distinctes = [
    { reusablePlugItems: [{ plugItemHash: 6501 }] },
    { reusablePlugItems: [{ plugItemHash: 6502 }] },
  ];
  const memeColonne = [
    { reusablePlugItems: [{ plugItemHash: 6501 }, { plugItemHash: 6502 }] },
    { reusablePlugItems: [{ plugItemHash: 6503 }] },
  ];
  const reference = (hash: number, nom: string, description: string, o: { type: string; degats: number; bucket: number; tier: number; collectible?: number }, colonnes: unknown[]) => {
    objets[hash] = arme(nom, { ...o, sockets: [{ singleInitialItemHash: 6001 }, ...structuredClone(colonnes)], categories: [{ socketCategoryHash: 7001, socketIndexes: [0] }, { socketCategoryHash: 7002, socketIndexes: [1, 2] }], extra: { displayProperties: { name: nom, icon: "/icons/reference.png", description } } });
  };
  reference(5101, "Fusil à pompe solaire référence", "Dévoration solaire de référence.", { type: "Fusil à pompe", degats: 3, bucket: BUCKET.energie, tier: HASH_LEGENDAIRE, collectible: 9201 }, distinctes);
  reference(5102, "Fusil jumeau de référence", "Dévoration cinétique de référence.", { type: "Fusil à pompe", degats: 1, bucket: BUCKET.cinetique, tier: HASH_LEGENDAIRE, collectible: 9202 }, distinctes);
  reference(5103, "Fusil jumeau de référence", "Description sans le terme cherche.", { type: "Fusil à pompe", degats: 1, bucket: BUCKET.cinetique, tier: HASH_LEGENDAIRE, collectible: 9203 }, memeColonne);
  reference(5104, "Fusil à pompe exotique référence", "Dévoration abyssale de référence.", { type: "Fusil à pompe", degats: 4, bucket: BUCKET.lourde, tier: HASH_EXOTIQUE, collectible: 9204 }, distinctes);
  reference(5105, "Arc hors collection référence", "Dévoration hors collection de référence.", { type: "Arc", degats: 1, bucket: BUCKET.cinetique, tier: HASH_LEGENDAIRE }, distinctes);
  reference(5106, "Fusil de trials référence", "Dévoration de trials de référence.", { type: "Fusil à impulsion", degats: 3, bucket: BUCKET.energie, tier: HASH_LEGENDAIRE, collectible: 9205 }, distinctes);
  defs["DestinyCollectibleDefinition"] = {
    ...(defs["DestinyCollectibleDefinition"] ?? {}),
    9201: { displayProperties: { name: "Collectible référence raid A" }, sourceHash: 160129377 },
    9202: { displayProperties: { name: "Collectible référence raid B" }, sourceHash: 160129377 },
    9203: { displayProperties: { name: "Collectible référence trials A" }, sourceHash: 139599745 },
    9204: { displayProperties: { name: "Collectible référence gambit" }, sourceHash: 186854335 },
    9205: { displayProperties: { name: "Collectible référence trials B" }, sourceHash: 139599745 },
  };
  return defs;
}

// FR : ⚠️ AJOUT (24/12/2026, ergonomie lot C2, C2-0) - variante anglaise de la base de référence, avec exactement les mêmes hashs ; les traductions nouvelles portent « devour » pour R18. / EN: ⚠️ ADDED (2026-12-24, ergonomics lot C2, C2-0) - English variant of the reference base with exactly the same hashes; new translations carry “devour” for R18.
export function manifestArmesReferenceAnglais(): Defs {
  const defs = structuredClone(ajouterArmesReference(manifestArmesDeTest()));
  const objets = defs[T_OBJET] as Record<number, { displayProperties?: { name?: string; description?: string; icon?: string } }>;
  const traductions: Record<number, { nom: string; description: string }> = {
    5101: { nom: "Reference solar shotgun", description: "Devour solar reference." },
    5102: { nom: "Reference twin gun", description: "Devour kinetic reference." },
    5103: { nom: "Reference twin gun", description: "Description without the searched term." },
    5104: { nom: "Reference exotic shotgun", description: "Devour abyssal reference." },
    5105: { nom: "Reference out-of-collections bow", description: "Devour out-of-collections reference." },
    5106: { nom: "Reference trials gun", description: "Devour trials reference." },
  };
  for (const [hash, texte] of Object.entries(traductions)) {
    const objet = objets[Number(hash)];
    objet.displayProperties = { ...objet.displayProperties, name: texte.nom, description: texte.description };
  }
  for (const [hash, nom] of [[6501, "Rampage"], [6502, "Master of Arms"], [6503, "Devour"]] as Array<[number, string]>) {
    const objet = objets[hash];
    objet.displayProperties = { ...objet.displayProperties, name: nom };
  }
  return defs;
}
