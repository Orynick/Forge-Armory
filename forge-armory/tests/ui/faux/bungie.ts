// FR : ⚠️ AJOUT (12/10/2026, v0.4.2) - FAUSSE API BUNGIE À ÉTAT, installée à la place de `window.fetch` dans les pages de test : répond aux deux seuls appels que fait « Transférer vers » (lecture du profil, composants 102/200/201/205, et TransferItem), applique RÉELLEMENT les déplacements dans un modèle, et refuse
// comme Bungie : objet absent de l'endroit annoncé (1623), objet équipé, place manquante. `window.__bungie` : { modele (où est chaque objet), appels (journal), echecs (file de statuts d'erreur, un par appel de transfert ; null = succès), delai (ms) }. EN: ⚠️ ADDED - stateful fake Bungie API replacing fetch in test pages.
type Endroit = "coffre" | "titan" | "chasseur" | "arcaniste";
interface Obj { hash: number; endroit: Endroit; equipe: boolean }
const IDS: Record<string, Endroit> = { "id-titan": "titan", "id-chasseur": "chasseur", "id-arcaniste": "arcaniste" };
const CLASSTYPE: Record<Endroit, number> = { titan: 0, chasseur: 1, arcaniste: 2, coffre: -1 };
export function installerFauxBungie() {
  const etat = {
    modele: { a1: { hash: 111, endroit: "titan", equipe: true }, a2: { hash: 111, endroit: "coffre", equipe: false }, b1: { hash: 222, endroit: "chasseur", equipe: false }, c1: { hash: 333, endroit: "arcaniste", equipe: false }, d1: { hash: 444, endroit: "coffre", equipe: false }, w1: { hash: 5010, endroit: "titan", equipe: true }, w3: { hash: 5003, endroit: "coffre", equipe: false } } as Record<string, Obj>,   // ⚠️ AJOUT (15/12/2026, lot B, B3.5, revue #93) : w3 « Arc d'essai » (hash 5003 du faux Manifest, au Coffre) — 2e pièce équiper-able pour le test de succès partiel du parcours connexion.   // ⚠️ AJOUT (15/12/2026, lot B, B3.5) : « w1 » (Fusil à paliers, hash 5010 du faux Manifest) — lu par le VRAI listerObjetsPossedes dans le parcours connexion (l'inventaire partagé n'est pas remplacé par le faux module). / EN: w1 added so the real inventory read in the connexion parcours yields a weapon known to the fake Manifest.
    appels: [] as { op: string; characterId: string; itemId: string }[],
    echecs: [] as (string | null)[],
    echecsEquip: [] as (string | null)[],   // ⚠️ AJOUT (15/12/2026, lot B, B3.5, revue #93) : file de statuts d'erreur, un par appel d'ÉQUIPEMENT (POST /EquipItem/) ; null = succès. Permet de simuler un succès partiel d'un lot (parcours-inventaire). / EN: error-status queue, one per EQUIP call (POST /EquipItem/); null = success. Allows simulating a partial batch success.
    delai: 0,
    sessionExpiree: false,
    ecritures: 0,   // ⚠️ AJOUT (12/12/2026, ergonomie lot A, A12) : compteur d'appels d'ÉCRITURE (POST) — exposé dans `window.__ecrituresBungie` pour les parcours (parcours-equiper vérifie 0 écriture avant confirmation).
    lectures: 0,   // ⚠️ AJOUT (15/12/2026, ergonomie lot B, B3.5) : compteur de LECTURES d'inventaire (GET /Profile/) — exposé dans `window.__lecturesInventaire` pour le parcours-inventaire (une seule lecture partagée, une relecture après une écriture réussie).
  };
  (window as unknown as { __bungie: typeof etat }).__bungie = etat;
  // ⚠️ CHANGÉ (15/12/2026, lot B, B3.5, revue #93) : `location` réaliste — 2 = coffre (LIEU_COFFRE d'equiper.ts), 1 = inventaire d'un personnage ; sinon équiper depuis le coffre échouait « emplacement non géré (code 1) ». / EN: realistic `location` — 2 = vault, 1 = character inventory; otherwise equipping from the vault failed with "ungefär location (code 1)".
  const elements = (f: (o: Obj) => boolean, location = 1) => Object.entries(etat.modele).filter(([, o]) => f(o)).map(([id, o]) => ({ itemInstanceId: id, itemHash: o.hash, location }));
  const reponse = (corps: unknown) => ({ ok: true, status: 200, json: async () => corps, text: async () => JSON.stringify(corps) });
  (window as unknown as { fetch: unknown }).fetch = async (url: string, init?: { body?: string; method?: string }) => {
    if (etat.delai) await new Promise((r) => setTimeout(r, etat.delai));
    if ((init?.method ?? "GET").toUpperCase() === "POST") {   // ⚠️ AJOUT (12/12/2026, ergonomie lot A, A12) : toute écriture Bungie est un POST
      etat.ecritures++;
      (window as unknown as { __ecrituresBungie: number }).__ecrituresBungie = etat.ecritures;
      // ⚠️ AJOUT (15/12/2026, lot B, B3.5, revue #93) : un POST /EquipItem/ peut être mis en échec par la file `echecsEquip` (succès partiel simulé). / EN: an /EquipItem/ POST can be failed via the `echecsEquip` queue (simulated partial success).
      if (String(url).includes("/EquipItem/")) {
        const prevu = etat.echecsEquip.shift();
        if (prevu) return reponse({ ErrorCode: 1642, ErrorStatus: prevu, Message: "Échec simulé par la fausse API." });
      }
    }
    // ⚠️ AJOUT (12/12/2026, ergonomie lot A, A12) : comptes liés factices, pour que le DashboardPage de test soit « connecté » avec un membership (la Forge a besoin de `memberships[0]`).
    if (String(url).includes("/User/GetMembershipsForCurrentUser/")) {
      return reponse({ ErrorCode: 1, Response: { destinyMemberships: [{ membershipId: "4611686918400000000", membershipType: 3, displayName: "Test#1234", bungieGlobalDisplayName: "Test", bungieGlobalDisplayNameCode: 1234 }], primaryMembershipId: "4611686918400000000", bungieNetUser: { cachedBungieGlobalDisplayName: "Test", cachedBungieGlobalDisplayNameCode: 1234 } } });
    }
    if (String(url).includes("/Profile/")) {
      // ⚠️ CHANGÉ (15/12/2026, lot B, B3.5) : toute lecture /Profile/ (inventaire ...310 OU équipement 102/200/201/205) reçoit le MÊME corps — l'appli relit le même profil. Seule la lecture d'inventaire (310) est comptée. / EN: every /Profile/ read gets the same body; only the inventory read (310) is counted.
      if (String(url).includes("310")) {
        etat.lectures++;   // ⚠️ AJOUT (15/12/2026, lot B, B3.5) : lecture D'INVENTAIRE uniquement (composants ...310 de listerObjetsPossedes — pas la lecture d'équipement 102/200/201/205 d'équiper).
        (window as unknown as { __lecturesInventaire: number }).__lecturesInventaire = etat.lectures;
      }
      const parPerso = (equipe: boolean) => Object.fromEntries(Object.entries(IDS).map(([id, e]) => [id, { items: elements((o) => o.endroit === e && o.equipe === equipe) }]));
      return reponse({ ErrorCode: 1, Response: {
        profileInventory: { data: { items: elements((o) => o.endroit === "coffre", 2) } },
        characterInventories: { data: parPerso(false) },
        characterEquipment: { data: parPerso(true) },
        characters: { data: Object.fromEntries(Object.entries(IDS).map(([id, e]) => [id, { classType: CLASSTYPE[e] }])) },
        // ⚠️ AJOUT (15/12/2026, lot B, B3.5) : composants « itemComponents » pour w1 (prises réelles + perks disponibles) — permet au parcours-inventaire d'ouvrir Détails sur « Fusil à paliers » et de simuler la perk 6903. / EN: itemComponents for w1 (real sockets + available plugs) so the inventory parcours can open Details and simulate perk 6903.
        // ⚠️ AJOUT (27/12/2026, C2-6c2) : une page de test peut poser `window.__socketsSupplementaires` (id d'exemplaire → sockets) pour des exemplaires en plus du modèle. / EN: a test page can set `window.__socketsSupplementaires` for extra instances.
        itemComponents: {
          sockets: { data: { w1: { sockets: [ { plugHash: 0, isEnabled: false }, { plugHash: 6901, isEnabled: true }, { plugHash: 6912, isEnabled: true }, { plugHash: 6921, isEnabled: true }, { plugHash: 6931, isEnabled: true } ] }, ...((window as unknown as { __socketsSupplementaires?: Record<string, unknown> }).__socketsSupplementaires ?? {}) } },
          reusablePlugs: { data: { w1: { reusablePlugItems: [6901, 6903, 6902, 6904].map((h) => ({ plugItemHash: h })) } } },
        },
      } });
    }
    if (String(url).includes("/TransferItem/")) {
      const b = JSON.parse(init?.body ?? "{}") as { itemId: string; characterId: string; transferToVault: boolean };
      etat.appels.push({ op: b.transferToVault ? "envoyer" : "tirer", characterId: b.characterId, itemId: b.itemId });
      const prevu = etat.echecs.shift();
      if (prevu) return reponse({ ErrorCode: 1642, ErrorStatus: prevu, Message: "Échec simulé par la fausse API." });
      const o = etat.modele[b.itemId];
      const introuvable = () => reponse({ ErrorCode: 1623, ErrorStatus: "DestinyItemNotFound", Message: "Objet absent de l'endroit annoncé." });
      if (!o) return introuvable();
      if (b.transferToVault) { if (o.endroit !== IDS[b.characterId] || o.equipe) return introuvable(); o.endroit = "coffre"; }
      else { if (o.endroit !== "coffre") return introuvable(); o.endroit = IDS[b.characterId]; }
      return reponse({ ErrorCode: 1, ErrorStatus: "Success", Response: 1 });
    }
    return reponse({ ErrorCode: 1, Response: {} });
  };
}
