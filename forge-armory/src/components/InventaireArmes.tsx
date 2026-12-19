// FR : ⚠️ AJOUT (13/10/2026, v0.4.6) - vue « INVENTAIRE » de la Forge (spécification du 12/10/2026, §4) : tes ARMES POSSÉDÉES (personnages et Coffre, lues par la même fonction que « Mon Inventaire »), avec pour chacune son ROLL RÉEL (marqué ✓) et la possibilité de SIMULER un autre roll : une perk par colonne et un mod, parmi les options possibles de CETTE colonne (jamais deux perks dans une colonne).
// PHASE 1 de la spécification : AUCUNE écriture vers Bungie, jamais. La simulation est enregistrée localement (`lib/forge/simulation.ts`, par exemplaire et par index de prise) et rechargée au démarrage ; elle n'est pas encore branchée au scoring (étape suivante). Le chargement de l'inventaire est déclenché par un bouton, comme dans « Mon Inventaire » (il interroge Bungie).
// Les colonnes sont celles de la popup « Détails » (même fonction, même ordre, mod en bas), dessinées par le composant partagé `ColonnesPerks`. Version d'un perk simulé : sa version AMÉLIORÉE si l'arme en a déjà une dans son roll réel (voir `armeEstAmelioree`). EN: ⚠️ ADDED - Forge "Inventory" view: owned weapons with their real roll and a local what-if simulation; nothing is ever written to Bungie.
import VignetteArme from "./VignetteArme";   // ⚠️ AJOUT (14/10/2026, v0.4.10)
import { useEffect, useMemo, useRef, useState } from "react";
import BoutonEquerre from "./charte/BoutonEquerre";   // ⚠️ AJOUT (16/12/2026, lot B, B11-forge) : boutons texte en BoutonEquerre (règle 2). / EN: text buttons as BoutonEquerre (rule 2).
import MessagePrerequis from "./MessagePrerequis";   // ⚠️ AJOUT (12/12/2026, ergonomie lot A, A3.4)
import type { Database } from "sql.js";
import type { DestinyMembership } from "../lib/bungie/api";
import type { GearPiece } from "../types/build";
import { listerObjetsPossedes } from "../lib/bungie/inventaire";
import { SessionExpiree } from "../lib/bungie/oauth";
import { useInventairePartage } from "../lib/inventairePartage";   // ⚠️ AJOUT (15/12/2026, lot B, B3.3) : inventaire partagé si fournisseur présent. / EN: shared inventory when a provider is present.
import { ELEMENTS_FILTRE, obtenirElementFiltre } from "../lib/manifest/doctrine";
import { LIBELLES_ELEMENT_FR } from "../data/libellesElements";   // ⚠️ AJOUT (19/10/2026) : filtre par élément, comme la Collection
import { normaliser } from "../lib/manifest/search";
import { construireIndexPerksArmes, suggestionsPerks, correspondPerks, hashesVersClesPerks } from "../lib/manifest/indexPerksArmes";   // ⚠️ AJOUT (30/11/2026, draft-stats-arme, lot 3) : recherche par perks dans l'Inventaire
import type { IndexPerksArmes } from "../lib/manifest/indexPerksArmes";
import { nbColonnesSimulees, armesSimulees, SIMULATIONS_VIDES, Simulations } from "../lib/forge/simulation";
import { useSimulations, mettreAJourSimulations } from "../lib/forge/storeSimulations";   // ⚠️ v0.4.9 : magasin PARTAGÉ avec la page principale (le score réagit)
import { estFaconnee } from "../lib/forge/faconnee";   // ⚠️ AJOUT (14/10/2026, v0.4.10) : armes façonnées (« forgées »)
import IconesArme from "./IconesArme";
import BoutonAction from "./BoutonAction";   // ⚠️ AJOUT (30/10/2026) : boutons d'action visuels de la charte
import FenetreDetailsPiece from "./FenetreDetailsPiece";
import AppliquerEnJeu from "./AppliquerEnJeu";   // ⚠️ AJOUT (04/11/2026, mods-phase-2 variante B + visuels fournis) : icône « Appliquer en jeu » dans la carte d’arme   // ⚠️ AJOUT (30/10/2026) : la fenêtre de détails UNIQUE (Build Analyzer et Forge)
// FR : ⚠️ AJOUT (23/10/2026, audit) - styles partagés des fenêtres liste (dedup). / EN: ⚠️ ADDED - shared list-window styles (dedup).
import { couleurRarete, styleChamp } from "../lib/forge/stylesListes";

const TAILLE_PAGE = 60;
const SLOTS_ARME = ["cinetique", "energie", "lourde"];
const LIBELLES_SLOT: Record<string, string> = { cinetique: "Cinétique", energie: "Énergétique", lourde: "Lourde" };
// FR : ⚠️ AJOUT (24/10/2026, tests post-audit, point 5.8) - « Courrier » dans
// les libellés de lieu : un objet en attente au postmaster est listé (origine
// « courrier »), même s'il ne peut pas être simulé ici.
// EN: ADDED - "Courrier" in the location labels: a postmaster item is listed
// (origin "courrier"), even though it cannot be simulated here.
const LIEUX: Record<string, string> = { titan: "Titan", chasseur: "Chasseur", arcaniste: "Arcaniste", coffre: "Coffre", courrier: "Courrier" };

const estArme = (p: GearPiece) => SLOTS_ARME.includes(p.slot as string);


/** FR : ⚠️ AJOUT (14/10/2026, v0.4.9) - une arme à ouvrir DIRECTEMENT (bouton « Forge » des fenêtres Détails) ; `demande` change à chaque envoi, même pour la même arme. / EN: a weapon to open directly (the "Forge" button of the Details windows). */
export interface CibleForge { piece: GearPiece; origine: "analyseur" | "loadouts" | "forge" | "bibliotheque"; demande: number }

interface Props {
  db: Database | null;
  membership: DestinyMembership | null;
  cible?: CibleForge | null;
  /** FR : ⚠️ AJOUT (v0.4.9) - pose l'arme dans Mon Build (même fonction que « + Ajouter » de Mon Inventaire). / EN: puts the weapon in Mon Build. */
  onAjouterAuBuild?: (piece: GearPiece) => void;
  /** FR : identifiants d'exemplaire déjà dans Mon Build. / EN: instance ids already in Mon Build. */
  idsDansBuild?: ReadonlySet<string>;
  /** FR : ⚠️ AJOUT (14/10/2026, v0.4.10) - retour à la vue d'origine, proposé DANS la fenêtre de l'arme (le bandeau de la page est masqué par le fond sombre de la fenêtre, qui s'ouvre seule à l'arrivée). `libelleRetour` : le nom de cette vue. / EN: back to the originating view, offered INSIDE the weapon window. */
  onRetour?: () => void;
  libelleRetour?: string;
  /** FR : ⚠️ AJOUT (21/10/2026, Legendarium étape 5) - clic du bouton « Lire le Lore » (fiche Détails → Legendarium). / EN: ⚠️ ADDED - "Read the Lore" click (Details sheet → Legendarium). */
  onLireLore?: (itemHash: number, nomObjet: string) => void;
  /** FR : ⚠️ AJOUT (12/12/2026, A6) - demande « Voir les simulations » : à chaque nouvelle valeur > 0, le filtre « Seulement les … simulées » s'active. / EN: filter request. */
  filtreSimuleesDemande?: number;
  /** FR : ⚠️ AJOUT (12/12/2026, A4) - vrai quand cette partie est la vue active de la Forge : l'inventaire se charge tout seul (une fois). / EN: active part → auto-load. */
  actif?: boolean;
}

export default function InventaireArmes({ db, membership, cible = null, onAjouterAuBuild, idsDansBuild, onRetour, libelleRetour = "la vue d'origine", onLireLore, filtreSimuleesDemande, actif = false }: Props) {
  const partage = useInventairePartage();   // ⚠️ AJOUT (15/12/2026, lot B, B3.3) : si non null, liste/état/erreur viennent du partage. / EN: when not null, list/state/error come from the share.
  const [piecesLocales, setPieces] = useState<GearPiece[] | null>(null);
  const [enCoursLocal, setEnCours] = useState(false);
  const [erreurLocal, setErreur] = useState<string | null>(null);
  const pieces = partage ? (partage.objets ? partage.objets.filter(estArme) : null) : piecesLocales;
  const enCours = partage ? partage.etat === "en-cours" || partage.etat === "perime" : enCoursLocal;
  const erreur = partage ? (partage.erreur ? (partage.erreur instanceof SessionExpiree ? "Votre session Bungie a expiré : reconnectez-vous, puis réessayez." : String((partage.erreur as Error).message ?? partage.erreur)) : null) : erreurLocal;
  const [recherche, setRecherche] = useState("");
  const [lieu, setLieu] = useState("tous");
  // FR : ⚠️ AJOUT (19/10/2026, demande : « dans la Collection il y a un certain nombre de filtres ; mets les mêmes filtres pour l'Inventaire ») - type, emplacement, rareté et élément des armes POSSÉDÉES (l'archétype et la source/obtention de la Collection n'ont pas de sens ici : l'utilisateur possède déjà l'objet). / EN: same filters as the Collection where they make sense for owned weapons.
  const [typeArme, setTypeArme] = useState("tous");
  const [slotArme, setSlotArme] = useState("tous");
  const [rareteArme, setRareteArme] = useState("toutes");
  const [elementArme, setElementArme] = useState("tous");
  const [seulementSimulees, setSeulementSimulees] = useState(false);
  // ⚠️ AJOUT (12/12/2026, A6) : demande « Voir les simulations » → filtre « seulement simulées » activé (une fois par demande).
  useEffect(() => {
    if (typeof filtreSimuleesDemande === "number" && filtreSimuleesDemande > 0) setSeulementSimulees(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtreSimuleesDemande]);
  const [seulementFaconnees, setSeulementFaconnees] = useState(false);   // ⚠️ AJOUT (14/10/2026, v0.4.10)
  // FR : ⚠️ AJOUT (30/11/2026, lot 3) - recherche par perks dans l'Inventaire : perks choisies (clés normalisées), « perks tirées » (réellement sur l'exemplaire, défaut) ou « perks possibles » ; les armes FAÇONNÉES passent en « possibles » même en mode « tirées ».
  const [perksTexte, setPerksTexte] = useState("");
  const [perksChoisis, setPerksChoisis] = useState<string[]>([]);
  const [perksColonnesDifferentes, setPerksColonnesDifferentes] = useState(true);
  const [perksTirees, setPerksTirees] = useState(true);
  const [indexPerks, setIndexPerks] = useState<IndexPerksArmes | null>(null);
  const [indexEnCours, setIndexEnCours] = useState(false);
  const [indexLues, setIndexLues] = useState(0);
  const [affichees, setAffichees] = useState(TAILLE_PAGE);
  const [ouverte, setOuverte] = useState<GearPiece | null>(null);
  // FR : les simulations viennent du MAGASIN PARTAGÉ (`storeSimulations.ts`) : la page principale les applique au score.
  const simulations = useSimulations();
  const appliquer = (transformation: (s: Simulations) => Simulations) => mettreAJourSimulations(transformation);
  const [, setMessageBuild] = useState<string | null>(null);
  // FR : ⚠️ AJOUT (v0.4.9) - une arme envoyée par un bouton « Forge » s'ouvre directement (même si l'inventaire de la Forge n'est pas chargé). / EN: an arriving target opens directly.
  useEffect(() => { if (cible) { setOuverte(cible.piece); setMessageBuild(null); } }, [cible?.demande]);   // eslint-disable-line react-hooks/exhaustive-deps


  // FR : ⚠️ AJOUT (12/12/2026, ergonomie lot A, A4) - chargement AUTOMATIQUE de l'inventaire quand la partie est active (une seule tentative par montage ; en cas d'échec, le message d'erreur existant s'affiche et le bouton « Charger mon inventaire » reste pour réessayer). Lecture seule du profil (même appel listerObjetsPossedes). / EN: auto-load when the part is active, one attempt per mount.
  const tentativeAuto = useRef(false);
  useEffect(() => { tentativeAuto.current = false; }, [membership]);   // reconnexion : on retente une fois
  useEffect(() => {
    if (partage) return;   // ⚠️ AJOUT (15/12/2026, lot B, B3.3) : avec fournisseur, le chargement auto est géré par le provider (une seule lecture). / EN: with a provider, auto-load is handled by the provider (one read).
    if (actif && membership && db && pieces === null && !enCours && !tentativeAuto.current) {
      tentativeAuto.current = true;
      void charger();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- charger est stable (fonction du composant)
  }, [actif, membership, db, pieces, enCours]);
  async function charger() {
    // ⚠️ CHANGÉ (15/12/2026, lot B, B3.3) : avec fournisseur, le chargement passe par le partage. / EN: with a provider, loading goes through the share.
    if (partage) { await partage.charger(); return; }
    if (!membership || !db) return;
    setEnCours(true); setErreur(null);
    try {
      const r = await listerObjetsPossedes(membership, db);
      setPieces(r.pieces.filter(estArme)); setAffichees(TAILLE_PAGE);
    } catch (e) {
      setErreur(e instanceof SessionExpiree ? "Votre session Bungie a expiré : reconnectez-vous, puis réessayez." : (e as Error).message);
    } finally {
      setEnCours(false);
    }
  }

  // ⚠️ AJOUT (15/12/2026, lot B, B3.4) : après une écriture RÉUSSIE en jeu (« Appliquer en jeu ») : relecture via le partage (marquerPerime), sinon rechargement local. / EN: after a SUCCESSFUL in-game write: re-read via the share (marquerPerime), else local reload.
  const apresEcritureReussie = () => { if (partage) partage.marquerPerime(); else void charger(); };
  const nbSim = (p: GearPiece) => (p.itemInstanceId ? nbColonnesSimulees(simulations, p.itemInstanceId) : 0);
  // FR : ⚠️ AJOUT (14/10/2026, v0.4.10) - les armes FAÇONNÉES (« forgées ») : calculées une fois par chargement de l'inventaire (le repli par le nom interroge le Manifest), pas à chaque affichage. / EN: crafted weapons, computed once per inventory load.
  const faconnees = useMemo(() => new Set((pieces ?? []).filter((p) => p.itemInstanceId && estFaconnee(db, p.perkHashes)).map((p) => p.itemInstanceId as string)), [pieces, db]);
  // FR : ⚠️ lot 3 - clés (noms normalisés) des perks RÉELLEMENT tirées sur chaque exemplaire, calculées une fois par chargement.
  const clesParPiece = useMemo(() => new Map((pieces ?? []).map((p) => [p.itemInstanceId ?? "", db ? hashesVersClesPerks(db, p.perkHashes) : new Set<string>()])), [pieces, db]);
  // FR : lot 3, point 5 : l'index des perks possibles (mode « possibles », et « tirées » pour les armes façonnées) est construit au premier usage, par morceaux, avec progression.
  const demarrerIndex = () => {
    if (!db || !pieces || indexPerks || indexEnCours) return;
    setIndexEnCours(true); setIndexLues(0);
    construireIndexPerksArmes(db, [...new Set(pieces.map((p) => p.itemHash))], { onProgression: (n) => setIndexLues(n) })
      .then((idx) => { setIndexPerks(idx); setIndexEnCours(false); })
      .catch(() => setIndexEnCours(false));
  };
  const suggestionsPerksListe = useMemo(() => (indexPerks ? suggestionsPerks(indexPerks, perksTexte) : []), [indexPerks, perksTexte]);
  // FR : une arme possédée correspond-elle aux perks choisies ? Mode « tirées » (défaut) : perks réellement sur l'exemplaire — sauf arme façonnée, qui passe en « possibles » ; mode « possibles » : index par colonnes.
  const perksOk = (p: GearPiece): boolean => {
    if (perksChoisis.length === 0) return true;
    const faconnee = !!p.itemInstanceId && faconnees.has(p.itemInstanceId);
    if (perksTirees && !faconnee) {
      const cles = clesParPiece.get(p.itemInstanceId ?? "") ?? new Set<string>();
      return perksChoisis.every((c) => cles.has(c));
    }
    if (!indexPerks) return false;
    return correspondPerks(indexPerks, p.itemHash, perksChoisis, perksColonnesDifferentes);
  };
  const liste = useMemo(() => {
    if (!pieces) return [];
    const q = normaliser(recherche);
      // FR : ⚠️ AJOUT (19/10/2026) - mêmes filtres que la Collection (type, emplacement, rareté, élément) sur les armes possédées ; l'élément est lu dans le Manifest (caché quand il est illisible, comme sur les cartes). / EN: the Collection's filters, applied to owned weapons; element read from the Manifest.
    const elementDe = (p: GearPiece) => { try { return db ? obtenirElementFiltre(db, p.itemHash) : undefined; } catch { return undefined; } };   // FR : Manifest absent ou table illisible : l'arme passe le filtre « Tous les éléments » sans erreur
    return pieces
      .filter((p) => (lieu === "tous" || p.origine === lieu) && (typeArme === "tous" || p.typeArme === typeArme) && (slotArme === "tous" || p.slot === slotArme) && (rareteArme === "toutes" || p.rarete === rareteArme) && (elementArme === "tous" || elementDe(p) === elementArme) && (!q || normaliser(`${p.nom ?? ""} ${p.typeArme ?? ""}`).includes(q)) && (!seulementSimulees || (!!p.itemInstanceId && !!simulations.armes[p.itemInstanceId])) && (!seulementFaconnees || (!!p.itemInstanceId && faconnees.has(p.itemInstanceId))) && perksOk(p))
      .sort((a, b) => (a.nom ?? "").localeCompare(b.nom ?? "", "fr"));
  }, [pieces, recherche, lieu, typeArme, slotArme, rareteArme, elementArme, seulementSimulees, seulementFaconnees, faconnees, simulations, db, perksChoisis, perksTirees, perksColonnesDifferentes, indexPerks, clesParPiece]);



  if (!membership) return <MessagePrerequis compteManquant quoi="voir vos armes" />;   // ⚠️ CHANGÉ (12/12/2026, A3.4) : bouton « Se connecter »
  if (!db) return <MessagePrerequis manifestManquant quoi="voir vos armes" />;   // ⚠️ CHANGÉ (12/12/2026, A3.4) : bouton « Charger les données du jeu »
  const nbArmesSimulees = armesSimulees(simulations).length;

  return (
    <div>
      <p style={{ margin: "0 0 0.5rem", fontSize: "0.85rem", maxWidth: "70ch" }}>
        Vos armes (personnages et Coffre). Ouvrez une arme pour <strong>simuler</strong> un autre roll : une perk par colonne et un mod. <strong>Rien n'est modifié dans le jeu</strong> : la simulation reste dans l'appli, sur cet ordinateur.
      </p>
      <div style={{ display: "flex", gap: "0.5rem", alignItems: "center", flexWrap: "wrap", marginBottom: "0.6rem" }}>
        {pieces
          ? <BoutonAction id="actions.actualisation-inventaire" libelle="Actualisation de l'inventaire : recharger mon inventaire" onClick={charger} disabled={enCours} hauteur="2.5rem" donnees={{ "actualiser-inventaire": true }} />
          : <BoutonEquerre onClick={charger} disabled={enCours}   /* ⚠️ CHANGÉ (16/12/2026, lot B, B11-forge, règle 2) - bouton texte → BoutonEquerre (attributs conservés, style géré par la charte). / EN: text button → BoutonEquerre. */>{enCours ? "Chargement…" : "Charger mon inventaire"}</BoutonEquerre>}   {/* ⚠️ CHANGÉ (14/12/2026, lot A, A13.5) : cible 24 px. / EN: 24 px target. */}
        {nbArmesSimulees > 0 && <BoutonEquerre taille="compacte" onClick={() => appliquer(() => SIMULATIONS_VIDES())} data-effacer-simulations=""   /* ⚠️ CHANGÉ (16/12/2026, lot B, B11-forge, règle 2) - bouton texte → BoutonEquerre (attributs conservés, style géré par la charte). / EN: text button → BoutonEquerre. */>✕ Effacer toutes les simulations ({nbArmesSimulees})</BoutonEquerre>}
      </div>
      {erreur && <p role="alert" style={{ fontSize: "0.8rem", color: "#e0a080", margin: "0 0 0.5rem" }}>⚠️ {erreur}</p>}
      {pieces && (
        <>
          <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", marginBottom: "0.5rem" }}>
            <input aria-label="Rechercher une arme possédée" placeholder="Rechercher par nom ou type…" value={recherche} onChange={(e) => { setRecherche(e.target.value); setAffichees(TAILLE_PAGE); }} style={{ ...styleChamp, minWidth: "16rem", flex: "1 1 16rem" }} />
            <select aria-label="Où se trouve l'arme" value={lieu} onChange={(e) => { setLieu(e.target.value); setAffichees(TAILLE_PAGE); }} style={{ ...styleChamp, minHeight: "1.5rem" }}>
              <option value="tous">Partout</option>
              {Object.entries(LIEUX).map(([cle, nom]) => <option key={cle} value={cle}>{nom}</option>)}
            </select>
            {/* FR : ⚠️ AJOUT (19/10/2026, demande de l'utilisateur : « mets les mêmes filtres que la Collection ») - type, emplacement, rareté et élément des armes POSSÉDÉES (les valeurs viennent des pièces chargées, pas du catalogue du jeu : seules les valeurs réellement présentes sont proposées). / EN: the Collection's filters on owned weapons; only values present in the loaded inventory are offered. */}
            <select aria-label="Type d'arme possédée" value={typeArme} onChange={(e) => { setTypeArme(e.target.value); setAffichees(TAILLE_PAGE); }} style={{ ...styleChamp, minHeight: "1.5rem" }}>
              <option value="tous">Tous types d'arme</option>
              {[...new Set((pieces ?? []).map((p) => p.typeArme).filter(Boolean))].sort((a, b) => String(a).localeCompare(String(b), "fr")).map((t) => <option key={t} value={t as string}>{t}</option>)}
            </select>
            <select aria-label="Emplacement de l'arme possédée" value={slotArme} onChange={(e) => { setSlotArme(e.target.value); setAffichees(TAILLE_PAGE); }} style={{ ...styleChamp, minHeight: "1.5rem" }}>
              <option value="tous">Tous emplacements</option>
              {Object.entries(LIBELLES_SLOT).map(([cle, nom]) => <option key={cle} value={cle}>{nom}</option>)}
            </select>
            <select aria-label="Rareté de l'arme possédée" value={rareteArme} onChange={(e) => { setRareteArme(e.target.value); setAffichees(TAILLE_PAGE); }} style={{ ...styleChamp, minHeight: "1.5rem" }}>
              <option value="toutes">Toutes raretés</option>
              {[...new Set((pieces ?? []).map((p) => p.rarete).filter(Boolean))].sort((a, b) => String(a).localeCompare(String(b), "fr")).map((r) => <option key={r} value={r as string}>{r}</option>)}
            </select>
            <select aria-label="Élément de l'arme possédée" value={elementArme} onChange={(e) => { setElementArme(e.target.value); setAffichees(TAILLE_PAGE); }} style={{ ...styleChamp, minHeight: "1.5rem" }}>
              <option value="tous">Tous les éléments</option>
              {ELEMENTS_FILTRE.map((el) => <option key={el} value={el}>{el === "cinetique" ? "Cinétique" : LIBELLES_ELEMENT_FR[el as keyof typeof LIBELLES_ELEMENT_FR]}</option>)}
            </select>
            <label style={{ fontSize: "0.8rem", display: "inline-flex", gap: "0.35rem", alignItems: "center" , minHeight: "1.5rem"}}>
              <input style={{ }} type="checkbox" checked={seulementSimulees} onChange={(e) => { setSeulementSimulees(e.target.checked); setAffichees(TAILLE_PAGE); }} /> Seulement les armes simulées
            </label>
            <label style={{ fontSize: "0.8rem", display: "inline-flex", gap: "0.35rem", alignItems: "center" }}>
              <input style={{ minWidth: "1.5rem", minHeight: "1.5rem" }} type="checkbox" checked={seulementFaconnees} onChange={(e) => { setSeulementFaconnees(e.target.checked); setAffichees(TAILLE_PAGE); }} /> Seulement les armes façonnées
            </label>
          </div>
          {/* FR : ⚠️ AJOUT (30/11/2026, draft-stats-arme, lot 3) - recherche par perks dans l'Inventaire : champ avec suggestions, étiquettes supprimables (max 4), case « perks tirées » (défaut : perks réellement sur l'exemplaire ; les armes façonnées passent en « possibles ») et case « Dans des colonnes différentes ». */}
          <div data-filtre-perks="" style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem", alignItems: "center", marginBottom: "0.5rem" }}>
            <div style={{ position: "relative" }}>
              <input aria-label="Rechercher mes armes par perks" data-input-perks="" placeholder="Perks : 2 lettres min… (ex. Frénésie)" value={perksTexte}
                onChange={(e) => { setPerksTexte(e.target.value); setAffichees(TAILLE_PAGE); if (e.target.value.trim().length >= 2) demarrerIndex(); }}
                onFocus={() => { if (perksTexte.trim().length >= 2) demarrerIndex(); }}
                style={{ ...styleChamp, minWidth: "15rem" }} />
              {suggestionsPerksListe.length > 0 && (
                <div data-suggestions-perks="" style={{ position: "absolute", zIndex: 20, background: "#12151c", border: "1px solid #3a3f4b", borderRadius: 6, marginTop: 2, maxHeight: "14rem", overflowY: "auto", minWidth: "15rem" }}>
                  {suggestionsPerksListe.map((sugg) => (
                    <button key={sugg.cle} type="button" data-suggestion-perk={sugg.cle} disabled={perksChoisis.includes(sugg.cle) || perksChoisis.length >= 4}
                      onClick={() => { setPerksChoisis((l) => [...l, sugg.cle]); setPerksTexte(""); setAffichees(TAILLE_PAGE); }}
                      style={{ display: "block", width: "100%", textAlign: "left", padding: "0.3rem 0.5rem", fontSize: "0.78rem", background: "none", border: "none", color: "var(--fa-texte)", cursor: "pointer" , minHeight: "1.5rem"}}>
                      {sugg.nom}
                    </button>
                  ))}
                </div>
              )}
            </div>
            {perksChoisis.map((cle) => {
              const nom = indexPerks?.perks.find((p) => p.cle === cle)?.nom ?? cle;
              return (
                <span key={cle} data-etiquette-perk={cle} style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem", fontSize: "0.75rem", padding: "0.15rem 0.5rem", borderRadius: 999, border: "1px solid #e8c547", background: "#2a2412", color: "#f4e3a0" }}>
                  {nom}
                  <button type="button" aria-label={`Retirer la perk ${nom}`} data-retirer-perk={cle} onClick={() => { setPerksChoisis((l) => l.filter((p) => p !== cle)); setAffichees(TAILLE_PAGE); }} style={{ background: "none", border: "none", color: "inherit", cursor: "pointer", padding: 0, fontSize: "0.75rem" , minHeight: "1.5rem", minWidth: "1.5rem", display: "inline-flex", alignItems: "center", justifyContent: "center"}}>✕</button>
                </span>
              );
            })}
            {perksChoisis.length > 0 && (
              <>
                <label style={{ fontSize: "0.8rem", display: "inline-flex", gap: "0.35rem", alignItems: "center" }}>
                  <input style={{ minWidth: "1.5rem", minHeight: "1.5rem" }} type="checkbox" data-case-perks-tirees="" checked={perksTirees} onChange={(e) => { setPerksTirees(e.target.checked); setAffichees(TAILLE_PAGE); }} /> perks tirées (réelles sur l'exemplaire)
                </label>
                <label style={{ fontSize: "0.8rem", display: "inline-flex", gap: "0.35rem", alignItems: "center" }}>
                  <input style={{ minWidth: "1.5rem", minHeight: "1.5rem" }} type="checkbox" data-case-colonnes-differentes="" checked={perksColonnesDifferentes} onChange={(e) => { setPerksColonnesDifferentes(e.target.checked); setAffichees(TAILLE_PAGE); }} /> Dans des colonnes différentes
                </label>
              </>
            )}
            {indexEnCours && <p role="status" data-progression-index-perks="" style={{ fontSize: "0.75rem", color: "#9a968a", margin: 0 }}>Indexation des perks… {indexLues} arme{indexLues > 1 ? "s" : ""} lue{indexLues > 1 ? "s" : ""}</p>}
          </div>
          <p data-nb-armes-possedees={liste.length} style={{ fontSize: "0.8rem", color: "#9a968a", margin: "0 0 0.5rem" }}>{liste.length} arme{liste.length > 1 ? "s" : ""}{liste.length === 0 ? " : aucune ne correspond." : ""}</p>
          <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(17rem, 1fr))", gap: "0.5rem" }}>
            {liste.slice(0, affichees).map((p) => (
              <li key={p.itemInstanceId ?? `${p.itemHash}-${p.origine}`}>
                {/* FR : ⚠️ CHANGÉ (04/11/2026, retour utilisateur : icône « Appliquer en jeu » DANS la carte, comme les armures) - la carte devient un div role=button (HTML interdit les boutons imbriqués) ; mêmes attributs data pour les tests. / EN: the card is now a div role=button so the apply icon can live INSIDE it. */}
                <div role="button" tabIndex={0} onClick={() => setOuverte(p)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") setOuverte(p); }} data-arme-possedee={p.itemInstanceId ?? ""} data-lieu={p.origine ?? ""} data-simulee={nbSim(p) > 0 ? "1" : ""} data-faconnee={p.itemInstanceId && faconnees.has(p.itemInstanceId) ? "1" : ""}
                  style={{ textAlign: "left", display: "flex", flexDirection: "column", gap: "0.35rem", padding: "0.4rem", background: "#12151c", color: "var(--fa-texte)", border: `1px solid ${couleurRarete(p)}`, borderRadius: 8, cursor: "pointer" }}>
                  <div style={{ display: "flex", gap: "0.5rem", alignItems: "flex-start" }}>
                  {/* FR : ⚠️ CHANGÉ (14/10/2026, v0.4.10) - ARME FAÇONNÉE : l'icône du jeu (teinte saumon corail) est posée EN BAS À GAUCHE de la vignette de l'arme, comme dans le jeu (demande de l'utilisateur, avec capture). Elle remplace le texte « 🔧 Façonnée » ; nom accessible et infobulle sur l'enveloppe. / EN: ⚠️ CHANGED - the game's icon at the bottom-left of the weapon tile. */}
                  <VignetteArme icone={p.icone} taille={44} reserverPlace faconnee={!!p.itemInstanceId && faconnees.has(p.itemInstanceId)} db={db} itemHash={p.itemHash} />
                  <span style={{ minWidth: 0 }}>
                    <strong style={{ fontSize: "0.85rem", display: "block" }}>{p.nom ?? `Arme ${p.itemHash}`}</strong>   {/* bloc : les icônes passent sous le nom, comme sur les cartes de la Collection */}
                    <IconesArme db={db} itemHash={p.itemHash} type={p.typeArme} slot={p.slot as string} texteAccessible={[p.typeArme, LIBELLES_SLOT[p.slot as string], p.elementArme].filter(Boolean).join(", ")} />
                    <span data-lieu-texte="" style={{ display: "block", fontSize: "0.75rem", color: "#9a968a" }}>{LIEUX[p.origine ?? ""] ?? "Lieu inconnu"}{p.equipe ? " · équipée" : ""}</span>
                    {nbSim(p) > 0 && <span data-badge-simulation="" style={{ fontSize: "0.75rem", color: "#e8c547" }}>Simulation ({nbSim(p)} colonne{nbSim(p) > 1 ? "s" : ""})</span>}
                  </span>
                  </div>
                  {/* FR : ⚠️ AJOUT (04/11/2026, mods-phase-2 variante B) - icône seule « Appliquer en jeu » dans la CARTE d'arme (visible uniquement si la simulation diffère du réel) ; le clic ouvre l'écran de confirmation, sans ouvrir la fenêtre Détails. / EN: icon-only "Apply in game" inside the weapon card. */}
                  <div onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()} style={{ display: "flex" }}>
                    <AppliquerEnJeu db={db} membership={membership} piece={p} compact onSucces={apresEcritureReussie} />
                  </div>
                </div>
              </li>
            ))}
          </ul>
          {liste.length > affichees && <BoutonEquerre onClick={() => setAffichees((n) => n + TAILLE_PAGE)}   /* ⚠️ CHANGÉ (16/12/2026, lot B, B11-forge, règle 2) - bouton texte → BoutonEquerre (attributs conservés, style géré par la charte). / EN: text button → BoutonEquerre. */>Afficher plus ({liste.length - affichees} restantes)</BoutonEquerre>}
        </>
      )}
      {/* FR : ⚠️ CHANGÉ (30/10/2026) - la fenêtre est maintenant LA FENÊTRE UNIQUE `FenetreDetailsPiece` (même contenu, mêmes emplacements que dans Build Analyzer). / EN: ⚠️ CHANGED - the single shared details window. */}
      {/* FR : ⚠️ AJOUT (12/12/2026, ergonomie lot A, A0ter) - comme InventaireArmures : `membership` + `onAppliqueEnJeu` pour afficher « Appliquer en jeu » dans Détails. */}
      {ouverte && (
        <FenetreDetailsPiece db={db} piece={ouverte} membership={membership} onAppliqueEnJeu={apresEcritureReussie} onFermer={() => setOuverte(null)} onLireLore={onLireLore} onRetour={cible && onRetour ? onRetour : undefined} libelleRetour={libelleRetour} onAjouterAuBuild={onAjouterAuBuild} dejaDansBuild={!!(ouverte.itemInstanceId && idsDansBuild?.has(ouverte.itemInstanceId))} perksSurlignees={perksChoisis} />
      )}
    </div>
  );
}
