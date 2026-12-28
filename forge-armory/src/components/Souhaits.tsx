// FR : ⚠️f AJOUT (02/12/2026, chantier draft-souhaits, TODO §29, spec SPEC-SOUHAITS-2026-12-02 VALIDÉE) - VUE « Souhaits » de la Forge (lot 2) : la liste d'armes recherchées, CLASSÉE par catégorie cinétiques → énergétiques → lourdes (spéc §3.2), armes sur 2 ou 3 colonnes (RÉGLABLE, décision à l'aperçu, spéc §6.2). Chaque carte : nom, perks visées (noms via Manifest, badge « ✔ » quand la perk se trouve sur un exemplaire possédé), pièce maîtresse (info affichée, hors badge), source de loot, ligne de possession LISTANT les exemplaires (« sur Titan », « au Coffre »…) avec le « ★ exemplaire complet » SUR l'emplacement de l'exemplaire qui coche toutes les perks (décision utilisateur du 02/12) — moteur `lib/souhaits/stockage.ts` (§3.6, testé). Persistance localStorage + export/import JSON. Le BOUTON de la barre de vues est un PLACEHOLDER TEXTE en attendant l'icône de l'utilisateur (décision §6.1).
// EN: the Forge's "Souhaits" (wishlist) view: slot-ordered weapon wish list with per-perk and complete-instance badges (§3.6), 2/3 columns (preview decision), localStorage + JSON export/import.
import { useEffect, useMemo, useRef, useState } from "react";
import BoutonEquerre from "./charte/BoutonEquerre";   // ⚠️ AJOUT (16/12/2026, lot B, B11-forge) : boutons texte en BoutonEquerre (règle 2). / EN: text buttons as BoutonEquerre (rule 2).
// FR : ⚠️ CHANGÉ (24/12/2026, ergonomie lot C2, C2-2) - les sélecteurs de perks visées deviennent des MenuChoix compacts, avec les mêmes hash et la même colonne. / EN: ⚠️ CHANGED - wished-perk native selectors become compact MenuChoix, with the same hashes and column.
import MenuChoix from "./charte/MenuChoix";
import { useConfirmation } from "./charte/Confirmation";   // FR : ⚠️ AJOUT (20/12/2026, lot C1, C1-4) - confirmation maison avant de retirer un souhait. / EN: in-app confirmation before removing a wish.
import { Database } from "sql.js";
import MessagePrerequis from "./MessagePrerequis";   // ⚠️ AJOUT (12/12/2026, ergonomie lot A, A3.4)
import { DestinyMembership } from "../lib/bungie/api";
import { listerObjetsPossedes } from "../lib/bungie/inventaire";
import MessageDefaut from "./MessageDefaut";   // ⚠️ AJOUT (15/12/2026, lot B, B7.3) : erreurs en codes FA-. / EN: errors as FA- codes.
import { interpreterErreur, messageDeCode, type ErreurInterpretee } from "../lib/codesDefaut";   // ⚠️ AJOUT (15/12/2026, lot B, B7.3) : catalogue FA-. / EN: FA- catalogue.
import { SessionExpiree } from "../lib/bungie/oauth";   // ⚠️ AJOUT (12/12/2026, A5) : message d'erreur inventaire (session expirée)
import { useInventairePartage } from "../lib/inventairePartage";   // ⚠️ AJOUT (15/12/2026, lot B, B3.3) : inventaire partagé si fournisseur présent. / EN: shared inventory when a provider is present.
import { libelleColonne } from "../lib/manifest/colonnesArme";   // ⚠️ AJOUT (12/12/2026, A5) : numérotation des colonnes comme dans Détails
import { obtenirDefinition } from "../lib/manifest/download";
import { obtenirAntiChampion, obtenirElementArme, obtenirSource, type OptionSocket } from "../lib/manifest/doctrine";   // FR : AJOUT (02/12/2026, lot 4) - icônes/élément/champion/source de l'export infographique.
import { LIBELLES_ELEMENT_FR } from "../data/libellesElements";
import { souhaitsVersHtml, type EntreeSouhaitExport, type SectionSouhaitsExport } from "../lib/souhaits/export";   // FR : AJOUT (02/12/2026, lot 4, spec §3.5) - export infographique (JPEG/PNG/PDF via le pont du logiciel installé).
import { obtenirOptionsToutesColonnes } from "../lib/manifest/doctrine";
import { ordonnerColonnesPourAffichage } from "../lib/manifest/colonnesArme";   // FR : AJOUT (02/12/2026, retour d’aperçu) - même ordre de colonnes que la fenêtre Détails.
import { apparierPerksAmeliores, typeEstAmeliore, type OptionJumelee } from "../lib/manifest/perksAmeliores";
import { type ColonneAffichee } from "./ColonnesPerks";   // FR : CHANGÉ (02/12/2026, 3e retour : « présentation CALQUÉE sur Inventaire / Mon Build ») - le composant PARTAGÉ dessine les perks (mêmes puces icône+nom que partout).   // FR : CHANGÉ (02/12/2026, 2e retour d’aperçu : « uniquement les perks visées, en icônes ») - seul le TYPE reste utilisé.
import IconesArme from "./IconesArme";
import InfobullePerk from "./InfobullePerk";   // FR : ⚠️ AJOUT (19/12/2026, lot C1, C1-2) - l'infobulle de perk remplace le `title` des icônes de perks visées (spec §2.2 endroit 3). / EN: the perk tooltip replaces the wished-perk icons' `title` (spec §2.2 place 3).
import VignetteArme from "./VignetteArme";   // FR : AJOUT (02/12/2026, 3e retour) - vignette de l'arme, MÊME composant que la vue Inventaire.   // FR : AJOUT (02/12/2026, retour d’utilisateur) - icônes d’élément, type d’arme, munitions, anti-champion sur les cartes.   // FR : AJOUT (02/12/2026, retour d’aperçu) - les perks des souhaits s’affichent comme dans Mon build / Inventaire (ICÔNES, jamais de numéro de hash).
import { urlIcone } from "../lib/manifest/search";   // FR : AJOUT (02/12/2026, lot 4) - URL de l’icône du modèle (https://www.bungie.net/...).   // FR : AJOUT (02/12/2026, lot 3 partie 2) - options de perks PAR COLONNE du modele (meme source que la fenetre Details).
import { GearPiece } from "../types/build";
import { LIBELLES_CATEGORIE, classerSouhaits, emplacementsPossedes, EVENEMENT_SOUHAITS_MODIFIES, exporterSouhaits, importerSouhaits, listerSouhaits, modifierSouhait, rapprocherInventaire, supprimerSouhait, type ExemplairePossede, type Souhait } from "../lib/souhaits/stockage";
// FR : ⚠️ AJOUT (26/12/2026, ergonomie lot C2, C2-5b) - la vue passe sur l'explorateur commun des armes (spec §2.5 case 18) : catalogue des armes (mis en cache par base), index des perks possibles sur les seuls hashes des souhaits, module pur `explorateurArmes.ts`, composant `ExplorateurForge`. / EN: ⚠️ ADDED - the view moves to the shared weapon explorer: weapon catalogue (cached per base), possible-perks index over the wishes' hashes only, pure module, shared component.
import { construireCatalogueArmes, type ArmeCatalogue } from "../lib/manifest/catalogueArmes";
import { construireIndexPerksArmes, suggestionsPerks, correspondPerks, effetsArme, fusionnerIndexBilingue, type IndexPerksArmes } from "../lib/manifest/indexPerksArmes";   // ⚠️ AJOUT (26/12/2026, C2-6b) : fusionnerIndexBilingue
import ExplorateurForge from "./ExplorateurForge";
import { filtrerArmesExplorateur, REGLAGES_ARMES_PAR_DEFAUT, type ContexteArmes, type ReglagesArmes } from "../lib/forge/explorateurArmes";
import type { LigneFiltre } from "./charte/PlusDeFiltres";
import { jointureSource } from "../data/sourceObjet";
import { matchesSourceFilter } from "../data/sourceFilter";
import type { DestinyItemDefinition } from "../types/manifest";
import { filtrerSections, souhaitsVersExplorables } from "../lib/souhaits/explorateur";
import { useIndexPerksAnglais } from "../lib/useIndexPerksAnglais";   // ⚠️ AJOUT (26/12/2026, C2-6b, relecture PR #154) : index anglais, même quand dbEn arrive en retard. / EN: EN index, even when dbEn arrives late.

interface Props {
  membership: DestinyMembership | null;
  db: Database | null;
  /** FR : ⚠️ AJOUT (26/12/2026, C2-5b, décision 6) - base anglaise du Manifest (noms anglais, différence (c)), transmise par `PageForge`. / EN: ⚠️ ADDED - EN Manifest base (English names), passed by `PageForge`. */
  dbEn?: Database | null;
}

/** FR : réglages neutres des Souhaits : ceux des armes, avec `perk:` sur les perks POSSIBLES du modèle (comme la Collection) ; « Définitions » et « Obtenue ou non » sans objet ici (champs absents). / EN: neutral Wishlist settings: the weapons' ones, with `perk:` on the model's POSSIBLE perks (like the Collection). */
const REGLAGES_SOUHAITS_PAR_DEFAUT: ReglagesArmes = { ...REGLAGES_ARMES_PAR_DEFAUT, perks: "possibles", definitions: "toutes", obtention: "toutes" };

/** FR : libellé d'emplacement d'un exemplaire, mêmes termes que l'Inventaire. / EN: instance location label. */
function libelleEmplacement(piece: GearPiece): string {
  switch (piece.origine) {
    case "titan": return "sur Titan";
    case "chasseur": return "sur Chasseur";
    case "arcaniste": return "sur Arcaniste";
    case "coffre": return "au Coffre";
    case "courrier": return "au Courrier";
    default: return "emplacement inconnu";
  }
}

/** FR : nom d'un perk via le Manifest (repli : « perk <hash> »). / EN: perk name from the Manifest (fallback: hash). */
function nomPerk(db: Database | null, hash: number): string {
  if (!db) return `perk ${hash}`;
  try {
    const def = obtenirDefinition<{ displayProperties?: { name?: string } }>(db, "DestinySandboxPerkDefinition", hash);
    return def?.displayProperties?.name ?? `perk ${hash}`;
  } catch {
    return `perk ${hash}`;
  }
}

export default function Souhaits({ membership, db, dbEn = null }: Props) {
  const confirmer = useConfirmation();   // FR : ⚠️ AJOUT (20/12/2026, lot C1, C1-4) - demande de confirmation avant suppression. / EN: confirmation request before deletion.
  const [souhaits, setSouhaits] = useState<Souhait[]>(() => listerSouhaits());
  const partage = useInventairePartage();   // ⚠️ AJOUT (15/12/2026, lot B, B3.3) : si non null, l'inventaire vient du partage (lecture unique). / EN: when not null, the inventory comes from the share (single read).
  const [objetsLocaux, setObjets] = useState<GearPiece[] | null>(null);
  const [erreurInventaireLocal, setErreurInventaire] = useState<string | null>(null);   // ⚠️ AJOUT (12/12/2026, A5) : erreur de lecture de l'inventaire, affichée en haut de la liste   // ⚠️ CHANGÉ (15/12/2026, lot B, B3.3) : renommé `erreurInventaireLocal` (état local, sans fournisseur). / EN: renamed (local state, no provider).
  const objets = partage ? partage.objets : objetsLocaux;
  // FR : ⚠️ CHANGÉ (15/12/2026, lot B, B7.3) : l'erreur d'inventaire est interprétée (catalogue FA-, contexte inventaire) et rendue par <MessageDefaut> ; le texte libre disparaît. / EN: the inventory error is interpreted (FA- catalogue) and rendered by <MessageDefaut>.
  const erreurBrute = partage ? partage.erreur : (erreurInventaireLocal ? new Error(erreurInventaireLocal) : null);
  const dInv = erreurBrute ? interpreterErreur(erreurBrute, "inventaire") : null;
  const erreurInventaire = erreurBrute ? messageDeCode(dInv!.code) : null;   // ⚠️ AJOUT (12/12/2026, A5) : erreur de lecture de l'inventaire, affichée en haut de la liste
  const [nbColonnes, setNbColonnes] = useState(3);   // FR : ⚠️f CHANGÉ (02/12/2026, décision de l’utilisateur à l’aperçu) : 3 colonnes. / EN: 3 columns (user decision).   // FR : 2 par défaut, 3 à tester (décision à l'aperçu, spéc §6.2). / EN: 2 by default, 3 to test.
  const [message, setMessage] = useState<string | null>(null);
  // FR : ⚠️ AJOUT (15/12/2026, lot B, B7.3) : code FA- du message d'erreur (rendu par <MessageDefaut>). / EN: FA- code of the error message (rendered by <MessageDefaut>).
  const [defautMessage, setDefautMessage] = useState<ErreurInterpretee | null>(null);
  // FR : AJOUT (02/12/2026, lot 3 partie 2, spec 6.3) - editeur des perks visees d'un souhait (un seul ouvert a la fois). / EN: one wish's perk editor open at a time.
  const [editionOuverte, setEditionOuverte] = useState<string | null>(null);
  /** FR : change une perk visee (colonne vers hash) ; hash absent : la colonne redevient sans souhait. / EN: set or clear one wished perk. */
  function changerPerkVisee(souhait: Souhait, colonne: number, hash: string) {
    const perks = { ...souhait.perksVisées };
    if (hash) perks[colonne] = Number(hash);
    else delete perks[colonne];
    modifierSouhait(souhait.id, { perksVisées: perks });
    setSouhaits(listerSouhaits());
  }

  // FR : recharge la liste à chaque modification (même mécanisme que le panneau Load-outs). / EN: reload on change, like the Loadouts panel.
  useEffect(() => {
    const recharger = () => setSouhaits(listerSouhaits());
    window.addEventListener(EVENEMENT_SOUHAITS_MODIFIES, recharger);
    return () => window.removeEventListener(EVENEMENT_SOUHAITS_MODIFIES, recharger);
  }, []);

  // FR : inventaire possédé (personnages + Coffre), comme la vue Inventaire — les BADGES exigent les perks par exemplaire. / EN: owned inventory (the badges need per-instance perks).
  useEffect(() => {
    let annule = false;
    if (partage) return;   // ⚠️ AJOUT (15/12/2026, lot B, B3.3) : avec fournisseur, plus de lecture ici (le provider lit une fois). / EN: with a provider, no read here (the provider reads once).
    if (!membership || !db) return;
    setErreurInventaire(null);   // ⚠️ AJOUT (12/12/2026, A5)
    listerObjetsPossedes(membership, db)
      .then((res) => { if (!annule) setObjets(res.pieces); })
      .catch((e) => { if (!annule) { setObjets([]); setErreurInventaire(e instanceof SessionExpiree ? "Votre session Bungie a expiré : reconnectez-vous, puis rouvrez Souhaits." : "Impossible de lire votre inventaire : les pastilles « possédé » ne sont pas à jour."); } });   // ⚠️ CHANGÉ (12/12/2026, A5) : l'erreur devient VISIBLE
    return () => { annule = true; };
  }, [membership, db, partage]);

  /** FR : exemplaires possédés d'UN modèle d'arme, vus par le moteur de rapprochement. / EN: owned instances of one weapon model, as seen by the matcher. */
  const exemplairesDe = useMemo(() => {
    const parHash = new Map<number, ExemplairePossede[]>();
    for (const piece of objets ?? []) {
      const liste = parHash.get(piece.itemHash) ?? [];
      liste.push({
        perksParColonne: Object.fromEntries((piece.perksParColonne ?? []).map((p) => [p.socketIndex, p.hash])),
        emplacement: libelleEmplacement(piece),
      });
      parHash.set(piece.itemHash, liste);
    }
    return parHash;
  }, [objets]);

  const groupes = useMemo(() => classerSouhaits(souhaits), [souhaits]);
  // FR : ⚠️ AJOUT (26/12/2026, ergonomie lot C2, C2-5b) - l'explorateur des armes au-dessus des sections (spec §2.5 case 18) : mêmes recherche et filtres qu'Inventaire › Armes ; `perk:` et les mots libres sur les perks portent sur les perks POSSIBLES du modèle (index construit au premier besoin et dès que le texte n'est pas vide, sur les seuls hashes des souhaits — le complément à la demande de C2-4 bis s'en charge). / EN: ⚠️ ADDED - the weapon explorer above the sections: same search and filters as Inventory › Weapons; `perk:` and free words on perks match the model's POSSIBLE perks (index built on first need and as soon as the text is not empty, over the wishes' hashes only).
  const [catalogue, setCatalogue] = useState<ArmeCatalogue[] | null>(null);
  useEffect(() => {
    setCatalogue(null);
    if (!db) return;
    let annule = false;
    construireCatalogueArmes(db)   // FR : mis en cache par base : gratuit si la Collection l'a déjà construit. / EN: cached per base: free if the Collection already built it.
      .then((l) => { if (!annule) setCatalogue(l); })
      .catch(() => { if (!annule) setCatalogue([]); });   // FR : catalogue illisible : les souhaits gardent leur nom figé, les menus restent vides. / EN: unreadable catalogue: wishes keep their frozen name, menus stay empty.
    return () => { annule = true; };
  }, [db]);
  const [texte, setTexte] = useState("");
  const [reglages, setReglages] = useState<ReglagesArmes>(REGLAGES_SOUHAITS_PAR_DEFAUT);
  const [indexPerks, setIndexPerks] = useState<IndexPerksArmes | null>(null);
  const [indexEnCours, setIndexEnCours] = useState(false);
  const [indexLues, setIndexLues] = useState(0);
  const hashesSouhaits = useMemo(() => [...new Set(souhaits.map((s) => s.hashArme))], [souhaits]);
  // FR : ⚠️ CHANGÉ (26/12/2026, C2-6b, correction de relecture PR #154) - index ANGLAIS des perks construit par le hook partagé (mêmes hashs), y compris quand `dbEn` arrive EN RETARD, après l'index français. / EN: ⚠️ CHANGED - ENGLISH perk index built by the shared hook (same hashes), including when `dbEn` arrives LATE.
  const { indexPerksEn, indexEnCoursEn, indexLuesEn } = useIndexPerksAnglais(dbEn, indexPerks, hashesSouhaits.length > 0 ? hashesSouhaits : null);
  const armeParHash = useMemo(() => new Map((catalogue ?? []).map((a) => [a.hash, a])), [catalogue]);
  // FR : table hash → nom anglais, calculée une fois sur [souhaits, dbEn] (pas à chaque frappe). / EN: hash → English name table, computed once over [souhaits, dbEn].
  const nomsAnglaisParHash = useMemo(() => {
    const m = new Map<number, string>();
    if (!dbEn) return m;
    for (const s of souhaits) {
      if (m.has(s.hashArme)) continue;
      try {
        const nom = obtenirDefinition<DestinyItemDefinition>(dbEn, "DestinyInventoryItemDefinition", s.hashArme)?.displayProperties?.name;
        if (nom) m.set(s.hashArme, nom);
      } catch { /* nom anglais inconnu : ignoré */ }
    }
    return m;
  }, [souhaits, dbEn]);
  const armesExplorables = useMemo(() => souhaitsVersExplorables(souhaits, armeParHash, nomsAnglaisParHash), [souhaits, armeParHash, nomsAnglaisParHash]);
  // FR : ⚠️ AJOUT (26/12/2026, C2-6b) - index de RECHERCHE = index fusionné FR+EN si la base EN est chargée ; sinon l'index FR seul, rien ne change. / EN: ⚠️ ADDED - SEARCH index = merged FR+EN index when the EN base is loaded.
  const indexRecherche = useMemo(() => (indexPerks && indexPerksEn ? fusionnerIndexBilingue(indexPerks, indexPerksEn) : indexPerks), [indexPerks, indexPerksEn]);
  // FR : contexte identique à celui de la Collection, sur l'index des hashes des souhaits. / EN: context identical to the Collection's, over the wishes' hashes index.
  const contexte = useMemo((): ContexteArmes => ({
    perksDe: (a) => {
      if (!indexRecherche) return null;
      const entree = indexRecherche.armes[a.hash];
      return entree ? new Set(Object.values(entree.colonnes).flat()) : new Set<string>();
    },
    correspondPerks: (a, cles, colonnesDifferentes) => (indexRecherche ? correspondPerks(indexRecherche, a.hash, [...cles], colonnesDifferentes) : null),
    effetsDe: (a) => (indexRecherche ? effetsArme(indexRecherche, a.hash) : null),
    sourceCorrespond: (a, valeur) => (db ? matchesSourceFilter(jointureSource(db, a.hash), valeur) : false),
    antiChampionDe: (a) => (db ? obtenirAntiChampion(db, a.hash) : undefined),
  }), [indexRecherche, db]);
  const liste = useMemo(() => filtrerArmesExplorateur(armesExplorables, texte, reglages, contexte), [armesExplorables, texte, reglages, contexte]);
  // FR : un filtre est « actif » quand le texte n'est pas vide OU qu'un réglage filtrant n'est pas neutre (`colonnesDifferentes` et le mode de perks ne filtrent pas seuls) : c'est lui qui masque les sections vides et fait suivre les compteurs. / EN: a filter is "active" when the text is not empty or a filtering setting is not neutral; it is what hides empty sections and drives the counters.
  const filtreActif = useMemo(() => {
    if (texte.trim() !== "") return true;
    const champs: (keyof ReglagesArmes)[] = ["slot", "rarete", "antiChampion", "archetype", "faconnee", "simulation", "doublons", "lieu", "obtention", "definitions"];
    return champs.some((c) => reglages[c] !== REGLAGES_SOUHAITS_PAR_DEFAUT[c]);
  }, [texte, reglages]);
  const clesActives = useMemo(() => (filtreActif ? new Set(liste.map((a) => a.cle)) : null), [filtreActif, liste]);
  const groupesAffiches = useMemo(() => filtrerSections(souhaits, clesActives), [souhaits, clesActives]);
  // FR : menus : types, raretés et archétypes PRÉSENTS parmi les souhaits. / EN: menus: types, rarities and archetypes PRESENT among the wishes.
  const types = useMemo(() => [...new Set(armesExplorables.map((a) => a.type).filter((v): v is string => !!v))].sort((x, y) => x.localeCompare(y, "fr")), [armesExplorables]);
  const raretes = useMemo(() => [...new Set(armesExplorables.map((a) => a.rarete).filter((v): v is string => !!v))].sort((x, y) => x.localeCompare(y, "fr")), [armesExplorables]);
  const archetypes = useMemo(() => [...new Set(armesExplorables.map((a) => a.archetype).filter((v): v is string => !!v))].sort((x, y) => x.localeCompare(y, "fr")), [armesExplorables]);
  // FR : l'index des perks possibles des seuls hashes des souhaits, au premier besoin (suggestions `perk:`) et dès que le texte n'est pas vide (les mots libres cherchent aussi les noms des perks). / EN: the possible-perks index of the wishes' hashes only, on first need and as soon as the text is not empty.
  // FR : ⚠️ CORRIGÉ (26/12/2026, C2-5b, relecture PR #152) - l'index est COMPLÉTÉ quand la liste de souhaits grandit (import JSON, ou ajout depuis une fenêtre Détails arrivé par EVENEMENT_SOUHAITS_MODIFIES) : on rappelle `construireIndexPerksArmes` avec les hashes du moment ; le cache de C2-4 bis ne relit QUE les hashes manquants et rend le MÊME objet si rien ne manque (gratuit quand on ne fait que retirer un souhait). Un échec laisse l'index précédent en place. / EN: ⚠️ FIXED - the index is COMPLETED when the wish list grows: `construireIndexPerksArmes` is called again with the current hashes; the C2-4 bis cache re-reads ONLY the missing hashes and returns the SAME object when nothing is missing. A failure keeps the previous index.
  const derniersHashes = useRef<number[]>([]);
  const construireOuCompleter = () => {
    if (!db || hashesSouhaits.length === 0 || indexEnCours) return;
    if (indexPerks && derniersHashes.current.join(",") === hashesSouhaits.join(",")) return;   // rien de nouveau à lire
    derniersHashes.current = hashesSouhaits;
    setIndexEnCours(true); setIndexLues(0);
    construireIndexPerksArmes(db, hashesSouhaits, { onProgression: (n) => setIndexLues(n) })
      .then((idx) => { setIndexPerks(idx); setIndexEnCours(false); })   // ⚠️ CHANGÉ (26/12/2026, C2-6b, relecture PR #154) : plus de chaîne EN ici — `useIndexPerksAnglais` construit l'index EN dès que dbEn et l'index FR sont là (mêmes hashs), même en retard.
      .catch(() => { derniersHashes.current = []; setIndexEnCours(false); });   // échec : l'index précédent reste en place, on pourra réessayer
  };
  const demarrerIndex = () => { if (!indexPerks) construireOuCompleter(); };   // suggestions `perk:` (le texte est non vide à ce moment-là)
  useEffect(() => { if (texte.trim() !== "" || indexPerks) construireOuCompleter(); }, [texte, db, hashesSouhaits, indexPerks, indexEnCours]);   // eslint-disable-line react-hooks/exhaustive-deps
  // FR : « Plus de filtres », Souhaits : une seule ligne (décision 3). / EN: "More filters", Wishlist: a single row (decision 3).
  const lignesPlusDeFiltres: LigneFiltre[] = useMemo(() => [
    { id: "colonnes", libelle: "Perks dans des colonnes différentes", valeurNeutre: "oui", valeur: reglages.colonnesDifferentes ? "oui" : "non", onChanger: (v) => setReglages({ ...reglages, colonnesDifferentes: v === "oui" }), options: [{ valeur: "oui", libelle: "Oui" }, { valeur: "non", libelle: "Non" }] },
  ], [reglages]);
  // FR : AJOUT (02/12/2026, retour d’aperçu : mêmes perks que Mon build / Inventaire) - colonnes PAR souhait, construites EXACTEMENT comme la fenêtre Détails (obtenirOptionsToutesColonnes + ordonnerColonnesPourAffichage + apparierPerksAmeliores) ; la perk VISÉE est passée comme « équipée » (equipesParColonne) pour le même surlignage que Mon build. / EN: per-wish perk columns like the Details window; the wished perk is marked equipped.
  const infosArmeParHash = useMemo((): Record<number, { type: string; icone?: string; rarete?: string; estExotique: boolean }> => {
    const m: Record<number, { type: string; icone?: string; rarete?: string; estExotique: boolean }> = {};
    if (!db) return m;
    for (const sw of souhaits) {
      if (m[sw.hashArme]) continue;
      try {
        const def = obtenirDefinition<{ displayProperties?: { icon?: string; name?: string }; itemTypeDisplayName?: string; inventory?: { tierType?: number } }>(db, 'DestinyInventoryItemDefinition', sw.hashArme);
        const tier = def?.inventory?.tierType;
        m[sw.hashArme] = {
          type: def?.itemTypeDisplayName ?? '',
          icone: urlIcone(def?.displayProperties?.icon),
          rarete: tier !== undefined ? obtenirDefinition<{ displayProperties?: { name?: string } }>(db, 'DestinyItemTierTypeDefinition', tier)?.displayProperties?.name : undefined,
          estExotique: tier === 6,
        };
      } catch { /* pas d'infos : carte sans vignette */ }
    }
    return m;
  }, [souhaits, db]);
  const colonnesParSouhait = useMemo((): Record<string, ColonneAffichee[]> => {
    const map: Record<string, ColonneAffichee[]> = {};
    if (!db) return map;
    for (const sw of souhaits) {
      try {
        const equipes = Object.entries(sw.perksVisées).map(([c, h]) => ({ socketIndex: Number(c), hash: h }));
        const colonnes = ordonnerColonnesPourAffichage(obtenirOptionsToutesColonnes(db, sw.hashArme, [], { toutesSources: true, equipesParColonne: equipes }));   // FR : CORRIGÉ (02/12/2026, retour « je vois les numéros des hash ») - toutesSources : les perks façonnées manquaient à la liste, le souhait ne résolvait plus son option → repli « perk 12345 ».
// FR : CHANGÉ (02/12/2026, 3e retour : « affiche uniquement les perks utiles sélectionnées » + « présentation calquée ») - chaque colonne est FILTRÉE aux seules options VISÉES (la base OU sa version améliorée) ; les puces restent dessinées par le composant PARTAGÉ ColonnesPerks, comme dans Inventaire/Mon Build/Collection.
        const visées = new Set(Object.values(sw.perksVisées));
        map[sw.id] = colonnes.map((col) => {
          const appariees = col.masquee ? col.options.map((option): OptionJumelee<OptionSocket> => ({ option })) : apparierPerksAmeliores(col.options, (o) => typeEstAmeliore(db, o.hash));
          const items = appariees.filter((i) => visées.has(i.option.hash) || (i.ameliore !== undefined && visées.has(i.ameliore.hash)));
          return items.length > 0 ? { col, items } : null;
        }).filter((x): x is ColonneAffichee => x !== null);
      } catch { /* FR : Manifest illisible pour ce modèle : pas de colonnes, la carte garde le repli texte. */ }
    }
    return map;
  }, [souhaits, db]);

  function telechargerJson() {
    const contenu = exporterSouhaits(listerSouhaits());
    const blob = new Blob([contenu], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const lien = document.createElement("a");
    lien.href = url;
    lien.download = "forge-armory-souhaits.json";
    document.body.appendChild(lien);
    lien.click();
    document.body.removeChild(lien);
    setTimeout(() => URL.revokeObjectURL(url), 30_000);
    setMessage("Souhaits exportés (forge-armory-souhaits.json).");
  }

  // FR : AJOUT (02/12/2026, lot 4, spec §3.5) - export INFOGRAPHIQUE de la liste : page HTML autonome (souhaitsVersHtml, même architecture que la fiche des builds) capturée/imprimée par le logiciel installé (pont exporterFiche, comme BarrePartage — les boutons sont MASQUÉS sans le pont). / EN: the wishlist's infographic export via the desktop bridge.
  const pontExport = typeof window !== 'undefined' && (window as unknown as { appBureau?: { exporterFiche?: unknown } }).appBureau?.exporterFiche;
  async function exporterInfographie(format: 'jpeg' | 'png' | 'pdf') {
    const pont = (window as unknown as { appBureau?: { exporterFiche: (html: string, format: 'jpeg' | 'png' | 'pdf', nom: string) => Promise<{ chemin?: string; annule?: boolean }> } }).appBureau;
    if (!pont?.exporterFiche) return;
    const sections: SectionSouhaitsExport[] = groupes.map((groupe) => ({
      libelle: groupe.libelle,
      entrees: groupe.souhaits.map((souhait) => {
        const exemplaires = exemplairesDe.get(souhait.hashArme) ?? [];
        const rapprochement = rapprocherInventaire(souhait, exemplaires);
        let icone: string | undefined;
        let element: string | undefined;
        let champion: EntreeSouhaitExport['champion'];
        let source: string | undefined;
        if (db) {
          try {
            icone = urlIcone(obtenirDefinition<{ displayProperties?: { icon?: string } }>(db, 'DestinyInventoryItemDefinition', souhait.hashArme)?.displayProperties?.icon) || undefined;
          } catch { /* FR : Manifest illisible pour ce modèle : pas d’icône. */ }
          try { const e = obtenirElementArme(db, souhait.hashArme); element = e ? LIBELLES_ELEMENT_FR[e] : undefined; } catch { /* pas d’élément */ }
          try { champion = obtenirAntiChampion(db, souhait.hashArme) ?? undefined; } catch { /* pas d’anti-champion */ }
          try { source = obtenirSource(db, souhait.hashArme); } catch { /* pas de source */ }
        }
        return {
          souhait,
          perksNommées: Object.fromEntries(Object.entries(souhait.perksVisées).map(([c, h]) => [Number(c), nomPerk(db, h)])),
          icone,
          element,
          champion,
          source,
          emplacements: emplacementsPossedes(exemplaires),
          emplacementComplet: rapprochement.exemplaireComplet,
          perksTrouvées: rapprochement.perksTrouvées,
        };
      }),
    }));
    const html = souhaitsVersHtml({ version: __VERSION_APP__, nbColonnes: nbColonnes as 2 | 3, sections });
    const resultat = await pont.exporterFiche(html, format, 'forge-armory-souhaits');
    setMessage(resultat.annule ? 'Export annulé.' : '✅ Export infographique envoyé vers vos téléchargements.');
  }
  async function importerFichier(evenement: React.ChangeEvent<HTMLInputElement>) {
    const fichier = evenement.target.files?.[0];
    evenement.target.value = "";
    if (!fichier) return;
    const resultat = importerSouhaits(await fichier.text());
    // FR : ⚠️ CHANGÉ (15/12/2026, lot B, B7.3) : fichier invalide → FA-STO-03 ; succès inchangé. / EN: invalid file → FA-STO-03; success unchanged.
    if (resultat.ok) { setMessage(`✅ ${resultat.imports} souhait(s) importé(s).`); setDefautMessage(null); }
    else { setMessage(`⚠️ ${resultat.erreur}`); setDefautMessage({ code: "FA-STO-03", detail: resultat.erreur ?? "" }); }
  }

  return (
    <div data-vue-souhaits="">
      {/* FR : barre d'outils de l'onglet : colonnes (2/3, décision à l'aperçu), export, import. / EN: toolbar: columns (2/3), export, import. */}
      <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", flexWrap: "wrap", marginBottom: "0.8rem" }}>
        <span style={{ fontSize: "0.78rem", color: "#9a968a" }}>Colonnes :</span>
        {[2, 3].map((n) => (
          // ⚠️ AJOUT (16/12/2026, lot B, B11-forge) : aria-pressed ajouté sur les puces de colonnes (règle 3 inchangée sinon).
          <button key={n} type="button" data-colonnes-souhaits={n} aria-pressed={nbColonnes === n} onClick={() => setNbColonnes(n)}
                  style={{ fontSize: "0.75rem", padding: "0.25rem 0.6rem", background: nbColonnes === n ? "#2a2e38" : "transparent", color: nbColonnes === n ? "#e8ebef" : "var(--fa-texte-2)", border: "1px solid #2a2e38", borderRadius: 6, cursor: "pointer" , minHeight: "1.5rem"}}>
            {n}
          </button>
        ))}
        {pontExport ? (
          <>
            {/* FR : AJOUT (02/12/2026, lot 4, spec 3.5) - export INFOGRAPHIQUE (JPEG/PNG/PDF) : visible uniquement dans le logiciel install (mme regle que l export des builds, pont exporterFiche). / EN: the infographic export, desktop only. */}
            {(["jpeg", "png", "pdf"] as const).map((f) => (
              <BoutonEquerre taille="compacte" key={f} type="button" data-exporter-infographie={f} onClick={() => exporterInfographie(f)} title={`Exporter la liste de Souhaits en image (${f.toUpperCase()}) mise en page infographique avec filigrane`}   /* ⚠️ CHANGÉ (16/12/2026, lot B, B11-forge, règle 2) - bouton texte → BoutonEquerre (attributs conservés, style géré par la charte). / EN: text button → BoutonEquerre. */>
                ⬇ Infographie {f.toUpperCase()}
              </BoutonEquerre>
            ))}
          </>
        ) : (
          <span style={{ fontSize: "0.75rem", color: "#9a968a" }}>L'export infographique (JPEG/PNG/PDF) est disponible dans le logiciel installé.</span>
        )}
        <BoutonEquerre taille="compacte" type="button" data-exporter-souhaits="" onClick={telechargerJson}   /* ⚠️ CHANGÉ (16/12/2026, lot B, B11-forge, règle 2) - bouton texte → BoutonEquerre (attributs conservés, style géré par la charte). / EN: text button → BoutonEquerre. */>   {/* ⚠️ CHANGÉ (12/12/2026, ergonomie lot A, A11.3) : cible 24 px. */}
          ⬇ Exporter (JSON)
        </BoutonEquerre>
        <label className="fa-eq fa-eq--compacte">   {/* ⚠️ CHANGÉ (16/12/2026, lot B, B11-forge) : « Importer » en équerres compactes (même aspect que les boutons voisins) ; <label> et <input type=file> inchangés, aucun changement de fonctionnement. / EN: compact bracket label; label+file input unchanged. */}   {/* ⚠️ CHANGÉ (12/12/2026, ergonomie lot A, A11.3) : cible 24 px. */}
          ⬆ Importer
          <input type="file" accept="application/json" onChange={importerFichier} style={{ display: "none" }} />
        </label>
        {message && defautMessage && (
          // FR : ⚠️ CHANGÉ (15/12/2026, lot B, B7.3) : message d'erreur → <MessageDefaut>. / EN: error message → <MessageDefaut>.
          <div style={{ margin: "0 0 0.6rem" }}><MessageDefaut code={defautMessage.code} detail={defautMessage.detail} /></div>
        )}
        {message && !defautMessage && <span style={{ fontSize: "0.78rem", color: "var(--fa-texte-2)" }}>{message}</span>}
      </div>

      {/* ⚠️ AJOUT (12/12/2026, A5) : erreur de lecture de l'inventaire, visible en haut de la liste */}
      {/* FR : ⚠️ CHANGÉ (15/12/2026, lot B, B7.3) : l'erreur d'inventaire des Souhaits → <MessageDefaut> (contexte inventaire ; FA-CNX-01 si session expirée). / EN: wishes inventory error → <MessageDefaut> (inventaire context). */}
      {erreurInventaire && dInv && (
        <div data-erreur-inventaire-souhaits="">
          <MessageDefaut code={dInv.code} detail={dInv.detail} />
        </div>
      )}

      {/* FR : ⚠️ AJOUT (26/12/2026, C2-5b) - l'explorateur des armes au-dessus des sections (absent quand la liste est vide : le message « Aucun souhait » reste seul) ; barre « N armes sur T dans vos Souhaits ». Les exports gardent TOUTE la liste quel que soit le filtre (décision 7). / EN: ⚠️ ADDED - the weapon explorer above the sections (absent when the list is empty); bar "N weapons out of T in your Wishlist". Exports keep the WHOLE list whatever the filter. */}
      {souhaits.length > 0 && (
        <ExplorateurForge
          texte={texte}
          onTexte={setTexte}
          reglages={reglages}
          onReglages={setReglages}
          onToutEffacer={() => setReglages(REGLAGES_SOUHAITS_PAR_DEFAUT)}
          types={types}
          raretes={raretes}
          archetypes={archetypes}
          nbResultats={liste.length}
          total={souhaits.length}
          libelleTotal="dans vos Souhaits"
          unite="armes"
          // FR : ⚠️ CHANGÉ (28/12/2026, ergonomie lot C2, C2-11) - la VALEUR d'une suggestion de perk est le NOM affiché (accentué), pas la clé normalisée : l'étiquette posée garde ses accents (« perk : Frénésie »), et le lien « Voir dans la Forge » emporte `perk:Frénésie`. Le résultat ne change pas (correspondance sur le nom normalisé) ; les espaces restent entre guillemets (`ChampRecherche.choisirSuggestion`). / EN: ⚠️ CHANGED - a perk suggestion's VALUE is the display NAME (accented), not the normalized key.
          suggestionsPerks={(debut) => (indexRecherche ? suggestionsPerks(indexRecherche, debut).map((x) => ({ valeur: x.nom, libelle: x.nom })) : [])}
          onIndexPerksDemande={demarrerIndex}
          indexPerksEnCours={indexEnCours || indexEnCoursEn}
          indexPerksLues={indexLues + indexLuesEn}
          lignesPlusDeFiltres={lignesPlusDeFiltres}
        />
      )}

      {souhaits.length === 0 && (
        <p style={{ fontSize: "0.85rem", color: "var(--fa-texte-2)" }}>
          Aucun souhait pour l'instant. Ouvrez la fiche Détails d'un modèle d'arme dans la Collection et utilisez « Ajouter aux Souhaits ».
        </p>
      )}

      {groupesAffiches.map((groupe) => (
        <section key={groupe.categorie} data-categorie-souhaits={groupe.categorie} style={{ marginBottom: "1rem" }}>
          <h4 style={{ fontSize: "0.9rem", color: "#e0c080", margin: "0 0 0.5rem" }}>{groupe.libelle} ({groupe.souhaits.length})</h4>
          <div style={{ display: "grid", gridTemplateColumns: `repeat(${nbColonnes}, minmax(0, 1fr))`, gap: "0.6rem" }}>
            {groupe.souhaits.map((souhait) => {
              const exemplaires = exemplairesDe.get(souhait.hashArme) ?? [];
              const rapprochement = rapprocherInventaire(souhait, exemplaires);
              const emplacements = emplacementsPossedes(exemplaires);
              return (
                // FR : ⚠️ CHANGÉ (24/12/2026, ergonomie lot C2, C2-2) - sur petit écran, la carte en édition occupe toute la grille pour que le MenuChoix ne soit pas écrasé à zéro pixel. / EN: ⚠️ CHANGED - on small screens, the editing card spans the grid so MenuChoix is not collapsed to zero width.
                <article key={souhait.id} data-carte-souhait="" className={editionOuverte === souhait.id ? "fa-souhait--edition" : undefined} style={{ border: "1px solid #2a2e38", borderRadius: 8, padding: "0.6rem 0.7rem", background: "#161922" }}>
                  {/* FR : ⚠️f CHANGÉ (02/12/2026, 3e retour d'aperçu : « la présentation doit être CALQUÉE sur ce qu'on a fait dans Inventaire, Mon Build, etc. — positionnement des icônes ET type d'icônes ») - carte façon Collection/Inventaire : VIGNETTE de l'arme (même composant VignetteArme que l'Inventaire, filigrane de saison, bordure de rareté), nom en bloc, IconesArme SOUS le nom ; perks dessinées par le composant PARTAGÉ ColonnesPerks (mêmes puces icône + nom que partout, noms en info-bulles), FILTRÉES aux seules perks visées. / EN: the card is a carbon copy of the Collection/Inventory presentation. */}
                  <div style={{ display: "flex", gap: "0.6rem", alignItems: "center" }}>
                    <span style={{ position: "relative", display: "block", flexShrink: 0 }}>
                      <VignetteArme icone={infosArmeParHash[souhait.hashArme]?.icone} taille={44} reserverPlace db={db} itemHash={souhait.hashArme} />
                    </span>
                    <span style={{ minWidth: 0, flex: 1 }}>
                      <strong style={{ display: "block", fontSize: "0.85rem", color: "var(--fa-texte)" }}>{souhait.nomArme}</strong>
                      <IconesArme db={db} itemHash={souhait.hashArme} type={infosArmeParHash[souhait.hashArme]?.type} slot={souhait.categorie} texteAccessible={[infosArmeParHash[souhait.hashArme]?.type, LIBELLES_CATEGORIE[souhait.categorie]].filter(Boolean).join(", ")} />
                    </span>
                  </div>

                  {/* FR : perks visées uniquement, dessinées par le composant partagé (ColonnesPerks) — même présentation que la fenêtre Détails/Collection ; badge §3.6 : la possession reste donnée par la ligne ci-dessous. / EN: only the wished perks, drawn by the shared component. */}
                  {(colonnesParSouhait[souhait.id]?.length ?? 0) > 0 && (
                    <div data-perks-souhait="" style={{ display: "flex", flexWrap: "wrap", gap: "3px", alignItems: "center", margin: "0.45rem 0" }}>
                      {Object.entries(souhait.perksVisées).map(([colonne, hash]) => {
                        const c = Number(colonne);
                        const item = (colonnesParSouhait[souhait.id] ?? []).find((x) => x.col.socketIndex === c)?.items.find((i) => i.option.hash === hash || i.ameliore?.hash === hash);
                        const ameliore = item?.ameliore?.hash === hash ? item.ameliore : undefined;
                        const opt = item?.option;
                        const nom = ameliore?.nom ?? opt?.nom ?? nomPerk(db, hash as number);
                        const icone = ameliore?.icone ?? opt?.icone;
                        const description = ameliore?.description ?? opt?.description;
                        const trouvee = rapprochement.perksTrouvées[c] === true;
                        if (!item && colonnesParSouhait[souhait.id] !== undefined) return null;   // FR : CORRIGÉ (02/12, 5e retour) - une perk visée sans colonne utile (prise cosmétique/données anciennes) n'est PAS affichée : elle ne résout ni icône ni nom, et le repli « perk hash » disparaît avec elle.
                        // FR : ⚠️ CHANGÉ (19/12/2026, lot C1, C1-2) - l'icône de la perk VISÉE ouvre l'infobulle de perk (spec §2.2 endroit 3) : contenu standard du perk visé TEL QUEL (hash visé pour Clarity, nom, description — pas de rubrique « Version améliorée » : le hash visé peut être lui-même une version améliorée, voir Analyze C1-2 constat 3), mention « ✔ obtenue sur un de vos exemplaires » quand l'icône est marquée obtenue. Plus de `title` (critère 6) ; le nom masqué (lecteurs d'écran) et le badge ✔ visible sont conservés ; le clic ne change pas (critère 7). / EN: ⚠️ CHANGED - the wished perk's icon opens the perk tooltip (spec §2.2 place 3): standard content of the wished perk AS-IS (wished hash for Clarity, name, description — no "Enhanced version" section), "✔ obtenue…" mention when marked obtained. No more `title`; hidden name and visible ✔ badge kept; click unchanged.
                        return (
                          <InfobullePerk key={colonne} perk={{ hash: Number(hash), nom, description, mention: trouvee ? "✔ obtenue sur un de vos exemplaires" : undefined }}>
                            <span data-perk-visee={hash} style={{ position: "relative", display: "inline-flex" }}>
                              {icone ? <img src={icone} alt="" width={18} height={18} draggable={false} style={{ borderRadius: 3 }} /> : <span style={{ fontSize: "0.75rem", color: "var(--fa-texte-2)" }}>{nom}</span>}
                              <span style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap" }}>{nom}</span>
                              {trouvee && <span aria-hidden="true" style={{ position: "absolute", top: -5, right: -5, fontSize: "0.75rem", color: "#8ff3ff" }}>✔</span>}
                            </span>
                          </InfobullePerk>
                        );
                      })}
                    </div>
                  )}

                  {souhait.pièceMaîtresse && <p style={{ fontSize: "0.75rem", color: "#9a968a", margin: "0 0 0.3rem" }}>Pièce maîtresse souhaitée : {souhait.pièceMaîtresse}</p>}

                  {/* FR : ligne de possession (§3.6.2) : LISTE les emplacements ; le « ★ exemplaire complet » est SUR l'emplacement de l'exemplaire qui coche toutes les perks. / EN: possession line: locations listed; the ★ sits on the complete instance. */}
                  <p data-possession-souhait="" style={{ fontSize: "0.78rem", margin: 0 }}>
                    {emplacements.length === 0
                      ? <span style={{ color: "#9a968a" }}>jamais obtenue</span>
                      : <span style={{ color: "var(--fa-texte-2)" }}>
                          possédée : {emplacements.map((emp) => (
                            <span key={emp} style={{ color: rapprochement.exemplaireComplet === emp ? "#e0c080" : "var(--fa-texte-2)", fontWeight: rapprochement.exemplaireComplet === emp ? 700 : 400 }}>
                              {rapprochement.exemplaireComplet === emp && "★ "}{emp}
                            </span>
                          )).reduce<React.ReactNode[]>((acc, n, i) => (i === 0 ? [n] : [...acc, ", ", n]), [])}
                        </span>}
                  </p>

                  <div style={{ marginTop: '0.4rem' }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", flexWrap: "wrap" }}>
                      <BoutonEquerre taille="compacte" data-editer-souhait={souhait.id} onClick={() => setEditionOuverte(editionOuverte === souhait.id ? null : souhait.id)} aria-expanded={editionOuverte === souhait.id}   /* ⚠️ CHANGÉ (16/12/2026, lot B, B11-forge, règle 2) - bouton texte → BoutonEquerre (attributs conservés, style géré par la charte). / EN: text button → BoutonEquerre. */>  {/* ⚠️ CHANGÉ (12/12/2026, lot A, A11.3 revue 3) : cible 24 px. */}
                        {editionOuverte === souhait.id ? '▾ Masquer les perks visées' : '▸ Régler les perks visées'}
                      </BoutonEquerre>
                      {/* FR : ⚠️ AJOUT (20/12/2026, lot C1, C1-4) - « Retirer » compact à droite de l'éditeur, avec confirmation maison et nom accessible ; aucun title. / EN: compact “Remove” button to the right of the editor, with in-app confirmation and accessible name; no title. */}
                      <BoutonEquerre taille="compacte" data-retirer-souhait={souhait.id} aria-label={`Retirer ${souhait.nomArme} des Souhaits`} style={{ marginLeft: "auto" }} onClick={async () => {
                        const confirme = await confirmer({
                          titre: `Retirer « ${souhait.nomArme} » des Souhaits`,
                          message: <p>Retirer « {souhait.nomArme} » de votre liste de Souhaits ? Ses perks visées seront perdues.</p>,
                          libelleConfirmer: "Retirer",
                          variante: "standard",
                        });
                        if (confirme) { supprimerSouhait(souhait.id); setSouhaits(listerSouhaits()); }
                      }}>
                        Retirer
                      </BoutonEquerre>
                    </div>
                    {editionOuverte === souhait.id && (db ? (
                      <div data-editeur-perks='' style={{ display: 'grid', gap: '0.35rem', marginTop: '0.4rem' }}>
                        {obtenirOptionsToutesColonnes(db, souhait.hashArme, [], { toutesSources: true }).map((colonne) => (
                          <div key={colonne.socketIndex} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.75rem', color: 'var(--fa-texte-2)', minWidth: 0 }}>
                            <span style={{ minWidth: '4.5rem', flexShrink: 0, color: '#9a968a' }}>{libelleColonne(colonne)}</span>
                            <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
                              <MenuChoix
                                id={`souhait-${souhait.id}-${colonne.socketIndex}`}
                                libelle={libelleColonne(colonne)}
                                taille="compacte"
                                valeurNeutre=""
                                afficherLibelle={false}
                                options={[{ valeur: '', libelle: '— sans souhait —' }, ...colonne.options.map((o) => ({ valeur: String(o.hash), libelle: o.nom }))]}
                                valeurs={[String(souhait.perksVisées[colonne.socketIndex] ?? '')]}
                                onChanger={(valeurs) => changerPerkVisee(souhait, colonne.socketIndex, valeurs[0] ?? '')}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      // ⚠️ CHANGÉ (12/12/2026, A3.4) : message de prérequis AVEC bouton
                      <MessagePrerequis manifestManquant quoi="régler les perks visées" style={{ margin: '0.3rem 0 0' }} />
                    ))}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
