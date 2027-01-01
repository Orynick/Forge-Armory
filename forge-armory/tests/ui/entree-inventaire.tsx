// FR : ⚠️ AJOUT (12/10/2026, v0.4.0) - page de test du VRAI composant `SelecteurInventaire` (faux inventaire, fausse base) avec trois boutons qui jouent le rôle du « Aller à » de la recherche dans le Manifest. / EN: test page of the real inventory component.
import { useState } from "react";
import "../../src/styles/charte.css";   // ⚠️ AJOUT (16/12/2026, lot B, B7, revue #97) : charte embarquée (captures). / EN: charter inlined (captures).
import { createRoot } from "react-dom/client";
import SelecteurInventaire, { CibleInventaire } from "../../src/components/SelecteurInventaire";
import ExplorateurCompact from "../../src/components/ExplorateurCompact";   // ⚠️ AJOUT (01/01/2027, nettoyage, N4b-4a) : avec `?casquechatoyant`, le vrai « Trouver un objet » remplace SelecteurInventaire.
import InfobulleGlobale from "../../src/components/InfobulleGlobale";
import { BlocRepliable, BlocsRepliablesProvider, useBlocRepliable } from "../../src/components/BlocRepliable";   // ⚠️ TODO §30 : SelecteurInventaire consomme `useBlocRepliable` — sans provider au-dessus, la page de test plante au rendu. ⚠️ CHANGÉ (01/01/2027, N4b-4a) : BlocRepliable/useBlocRepliable aussi pour le bloc « trouver-objet ».
import { hashVersIdSqlite } from "../../src/lib/manifest/download";
import { installerFauxBungie } from "./faux/bungie";
import { creerCasqueChatoyant } from "../logique/fixtures/casqueChatoyant";
import { creerFausseDb, manifestArmesDeTest, ajouterArmeModPrecoce, ajouterArmeFaconnee, ajouterSaisons, T_OBJET } from "../logique/fixtures/fauxManifest";
import { InventairePartageContext, InventairePartageProvider, type InventairePartage } from "../../src/lib/inventairePartage";   // ⚠️ AJOUT (26/12/2026, C2-6a) : `?partage` monte le VRAI fournisseur (relecture `marquerPerime` testable via __lecturesInventaire). / EN: `?partage` mounts the REAL provider. ⚠️ CHANGÉ (01/01/2027, N4b-4a) : InventairePartageContext aussi, pour le « Trouver un objet » de `?casquechatoyant`.
import FenetreDetailsPiece from "../../src/components/FenetreDetailsPiece";   // ⚠️ AJOUT (26/12/2026, C2-6a) : `?modele` ouvre la fenêtre sur un MODÈLE (sans itemInstanceId), comme un objet de Collection. / EN: `?modele` opens the window on a MODEL (no itemInstanceId), like a Collection item.
import { AideProvider } from "../../src/components/AideContexte";
import type { GearPiece } from "../../src/types/build";
// FR : ⚠️ CHANGÉ (30/12/2026, ergonomie lot C3, C3-3) - `?aide=1` entoure la vraie fenêtre Détails du fournisseur d'aide ; sans ce paramètre, l'entrée est strictement inchangée.
// EN: `?aide=1` wraps the real Details window in the help provider; without this parameter, the entry is strictly unchanged.

// Bungie : defaultDamageType Kinetic=1, Thermal(Solaire)=3 ; itemType Armor=2, Weapon=3
// ⚠️ v0.4.3 : fausse base COMMUNE (`fixtures/fauxManifest.ts`) ; l'arme 111 reçoit les colonnes (armature, canons, chargeurs, traits, souvenir, mods connus, compte-frags) de l'arme d'essai 5001 pour vérifier la popup « Détails » (non-régression du tri des colonnes).
const defsBase = ajouterArmeFaconnee(ajouterArmeModPrecoce(manifestArmesDeTest()));   // ⚠️ v0.4.11 : + l'arme façonnée d'essai 5020 (utilisée avec `?pool`)
const objets = defsBase[T_OBJET] as Record<number, Record<string, unknown>>;
objets[111] = { ...objets[5001], itemType: 3, defaultDamageType: 3 };
objets[222] = { ...objets[5008], itemType: 3, defaultDamageType: 1 };   // « Arme B » : mods en prise 1, avant des colonnes de perks (popup Détails : ordre à vérifier)
objets[333] = { itemType: 2, defaultDamageType: 0 };
objets[444] = { itemType: 3, defaultDamageType: 1 };
if (/saisons/.test(location.search)) ajouterSaisons(defsBase, [111, 333], { sansHash: /saisonsvoisin/.test(location.search), remplissage: /lent/.test(location.search) ? 100 : 0 });   // `?saisonsvoisin` : sans seasonHash, nom déduit d'un autre objet de même filigrane   // ⚠️ v0.4.11 : filigrane et saison pour l'arme 111 (Arme A) et l'armure 333
// FR : ⚠️ AJOUT (26/10/2026, « Je ne vois pas les nouvelles fenêtres ») - `?casquechatoyant` (+ `&porte` : l'armure est PORTÉE par le Chasseur, équipée, au lieu d'être au Coffre) : la VRAIE fenêtre d'inventaire avec UNE armure : le casque calqué sur le casque chatoyant réel (capacité 11, énergie utilisée 10), fournie par `window.__piecesForge`, pour tester de bout en bout la fenêtre Détails d'une armure. / EN: ⚠️ ADDED - `?casquechatoyant`: the real inventory window with one armor piece (the shared helmet fixture).
const casqueChat = /casquechatoyant/.test(location.search) ? creerCasqueChatoyant({ avecLore: /lore/.test(location.search) }) : null;   // ⚠️ CHANGÉ (12/12/2026, A0bis) : `?lore` active le Lore du casque (de6a6a4)
// FR : ⚠️ AJOUT (19/12/2026, lot C1, C1-3a) - `&plugliste` : ajoute au casque une colonne de plugs LISTÉE et MODIFIABLE (rôle « autre » : catégorie de plug hors `enhancements.`, hors mots fixes/cosmétiques, 2 options → `modifiable` et non gérée par la simulation, donc affichée dans les Détails) → puces `data-plug` ACTIVES dans la fenêtre Détails (endroit 8 de la spec C1 ; aucune fixture existante n'en produit). La base est reconstruite pour inclure les deux nouveaux plugs. / EN: ⚠️ ADDED - `&plugliste`: adds a LISTED, MODIFIABLE plug column to the helmet → ACTIVE data-plug chips in the Details window (spec C1 place 8; no existing fixture produces any). The base is rebuilt to include the two new plugs.
if (casqueChat && /plugliste/.test(location.search)) {
  const objs = casqueChat.objets as Record<number, Record<string, unknown>>;
  const plugListe = (nom: string, description: string) => ({ displayProperties: { name: nom, icon: "/icons/x.png", description }, plug: { plugCategoryIdentifier: "plugs.armor_perk" } });
  objs[9501] = plugListe("Perk listé A", "Effet du perk listé A.");
  objs[9502] = plugListe("Perk listé B", "Effet du perk listé B.");
  // FR : ⚠️ AJOUT (20/12/2026, lot C1, C1-3a, Converge tour n° 1) : descriptions des plugs FIXES 9001/9002 (vides dans la fixture partagée) pour que la bulle des puces fixes (décision d'Ory du 20/12/2026) ait un contenu « Bungie » à afficher — remplies dans la page d'entrée, pas dans la fixture partagée. / EN: ⚠️ ADDED - descriptions for the FIXED plugs 9001/9002 (empty in the shared fixture) so the fixed-chip bubble (Ory decision 2026-12-20) has "Bungie" content to show — filled in the entry page, not in the shared fixture.
  for (const [h, description] of [[9001, "Effet de l'archétype Spécialiste."], [9002, "Effet de l'amélioration d'armure."]] as const) {
    (objs[h] as { displayProperties: { description: string } }).displayProperties.description = description;
  }
  casqueChat.c1.perksParColonne = [...(casqueChat.c1.perksParColonne ?? []), { socketIndex: 7, hash: 9501 }];
  casqueChat.c1.plugsDisponiblesParColonne = { ...(casqueChat.c1.plugsDisponiblesParColonne ?? {}), 7: [9502] };
}
if (casqueChat) (window as unknown as { __piecesForge: unknown[] }).__piecesForge = [{ ...casqueChat.c1, origine: /porte/.test(location.search) ? "chasseur" : "coffre", classeRequise: "chasseur", equipe: /porte/.test(location.search) }];
const fausseDb = (casqueChat ? (/plugliste/.test(location.search) ? creerFausseDb(casqueChat.defs).db : casqueChat.db) : creerFausseDb(defsBase, { ralentirBalayage: /lent/.test(location.search) ? 15 : 0 }).db) as never;   // ⚠️ v0.4.11 (soir) : `?lent` : balayage des saisons ralenti (15 ms par objet de référence)

const MEMBERSHIP_TEST = { membershipId: "1", membershipType: 3, displayName: "Test#1234" } as const;
function Hote() {
  const [cible, setCible] = useState<CibleInventaire | null>(null);
  const aller = (hash: number, nom: string) => () => setCible({ hash, nom, demande: Date.now() });
  // FR : ⚠️ AJOUT (26/12/2026, C2-6a) - `?sansCompte` : non connecté (pas de membership). / EN: `?sansCompte`: signed out.
  return (
    <div className="app-shell">
      <div style={{ position: "fixed", top: 0, right: 0, zIndex: 50, background: "#222", padding: 4 }}>
        <button data-test="aller-A" onClick={aller(111, "Arme A")}>Aller à A</button>
        <button data-test="aller-B" onClick={aller(222, "Arme B")}>Aller à B</button>
        <button data-test="aller-inconnu" onClick={aller(999, "Objet inconnu")}>Aller à inconnu</button>
      </div>
      <div style={{ height: 1800 }}>espace au-dessus de Mon Inventaire (oblige la page à défiler)</div>
      <SelecteurInventaire membership={/sansCompte/.test(location.search) ? null : MEMBERSHIP_TEST} db={fausseDb} onAjouterObjet={(p: { itemInstanceId?: string }) => ((window as unknown as { __ajouts: string[] }).__ajouts ??= []).push(p.itemInstanceId ?? "?")} cible={cible} onEffacerCible={() => setCible(null)} onOuvrirForge={(p) => ((window as unknown as { __forge: string[] }).__forge ??= []).push(p.itemInstanceId ?? "?")} /* ⚠️ CHANGÉ (12/12/2026, A0bis) : onAjouterObjet câblé sur window.__ajouts (fenetre-details.py) */ onLireLore={/lore/.test(location.search) ? (h: number, n: string) => ((window as unknown as { __lore: unknown[] }).__lore ??= []).push([h, n]) : undefined} />   {/* ⚠️ AJOUT (12/12/2026, A0bis) : param ?lore */}   {/* ⚠️ v0.4.9 : espion du bouton « Forge » de la fenêtre Détails */}
      <div style={{ height: 1500 }}>contenu sous Mon Inventaire (comme Mon Build, l'artefact... dans la vraie page : permet à la page de défiler jusqu'à amener le bloc en haut)</div>
    </div>
  );
}
// FR : ⚠️ AJOUT (01/01/2027, nettoyage, N4b-4a) - avec `?casquechatoyant` (et sans `?modele`/`?fenetre=`, déjà traités en N4b-2), le vrai « Trouver un objet » (ExplorateurCompact, dans un BlocRepliable id="trouver-objet" comme dans DashboardPage) remplace `Hote`/`SelecteurInventaire` (plus affiché par l'appli depuis C2). L'inventaire partagé reprend exactement la pièce de `window.__piecesForge` (casque c1, origine « coffre » ou « chasseur » avec `&porte`, équipée, classeRequise), état « pret ». Les espions `window.__ajouts` / `window.__forge` / `window.__lore` restent branchés. / EN: ⚠️ ADDED (01/01/2027, cleanup, N4b-4a) - with `?casquechatoyant`, the real "Find an item" replaces the old inventory list.
function HoteCasqueChatoyant() {
  const partage: InventairePartage = {
    etat: "pret",
    objets: ((window as unknown as { __piecesForge: GearPiece[] }).__piecesForge ?? []) as GearPiece[],
    chargeA: new Date(0),
    erreur: null,
    charger: async () => {},
    marquerPerime: () => {},
  };
  return (
    <InventairePartageContext.Provider value={partage}>
      <div className="app-shell">
        <BlocRepliable id="trouver-objet" {...useBlocRepliable("trouver-objet")}>
          <ExplorateurCompact db={fausseDb} membership={/sansCompte/.test(location.search) ? null : MEMBERSHIP_TEST} onAjouterObjet={(p: GearPiece) => ((window as unknown as { __ajouts: string[] }).__ajouts ??= []).push(p.itemInstanceId ?? "?")} onOuvrirForge={(p: GearPiece) => ((window as unknown as { __forge: string[] }).__forge ??= []).push(p.itemInstanceId ?? "?")} onLireLore={/lore/.test(location.search) ? (h: number, n: string) => ((window as unknown as { __lore: unknown[] }).__lore ??= []).push([h, n]) : undefined} />
        </BlocRepliable>
      </div>
    </InventairePartageContext.Provider>
  );
}
installerFauxBungie();   // ⚠️ v0.4.2 : fausse API Bungie à état (profil et transferts)
// FR : ⚠️ AJOUT (26/12/2026, C2-6a) - `?modele` : la fenêtre Détails ouverte sur un MODÈLE (hash 111, SANS itemInstanceId ni origine), comme un objet de la Collection. / EN: `?modele`: the Details window open on a MODEL (hash 111, NO itemInstanceId/origin), like a Collection item.
const pieceModele: GearPiece = { itemHash: 111, nom: "Arme A (modèle Collection)", slot: "energie", stats: {}, perkHashes: [], isExotic: false, rarete: "Légendaire" } as GearPiece;
// FR : ⚠️ AJOUT (26/12/2026, C2-6a relecture PR #153) - `?fenetre=a2` : fenêtre Détails montée DIRECTEMENT sur l'exemplaire possédé a2 (au Coffre) — elle ne se démonte pas à la relecture de l'inventaire partagé, comme dans l'appli réelle (fenêtre de la Forge). / EN: `?fenetre=a2`: Details window mounted DIRECTLY on the owned piece a2 (in the vault) — it does NOT unmount on the shared-inventory re-read, as in the real app.
const PIECES_FENETRE: Record<string, GearPiece> = {
  a2: { itemInstanceId: "a2", itemHash: 111, nom: "Arme A", slot: "energie", typeArme: "Fusil à impulsion", origine: "coffre", equipe: false, stats: {}, perkHashes: [], isExotic: false, rarete: "Légendaire" } as GearPiece,
};
const mFenetre = /fenetre=([a-z0-9]+)/i.exec(location.search);
// FR : ⚠️ CHANGÉ (01/01/2027, nettoyage, N4b-2) - avec ?modele ou ?fenetre=, la fenêtre Détails est montée SEULE : SelecteurInventaire (plus affiché par l'appli depuis C2) n'y servait que de décor (relevé N4b). / EN: ⚠️ CHANGED (01/01/2027, cleanup, N4b-2) - with ?modele or ?fenetre=, the Details window is mounted ALONE: SelecteurInventaire (no longer displayed by the app since C2) was only decoration there (N4b survey).
const fenetreSeule = /modele/.test(location.search) || !!mFenetre;
// ⚠️ CHANGÉ (01/01/2027, nettoyage, N4b-4a) : avec `?casquechatoyant` (hors `?modele`/`?fenetre=`), c'est le vrai « Trouver un objet » qui est monté à la place de `Hote`.
const casqueSeul = /casquechatoyant/.test(location.search) && !fenetreSeule;
const contenu = <BlocsRepliablesProvider>{!fenetreSeule && (casqueSeul ? <HoteCasqueChatoyant /> : <Hote />)}<InfobulleGlobale />{/modele/.test(location.search) && <FenetreDetailsPiece db={fausseDb} piece={pieceModele} membership={/sansCompte/.test(location.search) ? null : MEMBERSHIP_TEST} onFermer={() => {}} />}{mFenetre && PIECES_FENETRE[mFenetre[1].toLowerCase()] && <FenetreDetailsPiece db={fausseDb} piece={PIECES_FENETRE[mFenetre[1].toLowerCase()]} membership={/sansCompte/.test(location.search) ? null : MEMBERSHIP_TEST} onFermer={() => {}} />}</BlocsRepliablesProvider>;
// FR : ⚠️ AJOUT (26/12/2026, C2-6a) - `?partage` : le VRAI fournisseur d'inventaire partagé (la relecture après écriture est alors réelle et comptée par la fausse API). / EN: `?partage`: the REAL shared-inventory provider (the post-write re-read is real and counted by the fake API).
const contenuAvecAide = /[?&]aide=1/.test(location.search) ? <AideProvider>{contenu}</AideProvider> : contenu;
createRoot(document.getElementById("racine")!).render(/partage/.test(location.search) ? <InventairePartageProvider membership={MEMBERSHIP_TEST} db={fausseDb}>{contenuAvecAide}</InventairePartageProvider> : contenuAvecAide);
(window as unknown as { __pret: boolean }).__pret = true;
