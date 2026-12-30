// FR : ⚠️ AJOUT (27/12/2026, ergonomie lot C2, C2-6c2, spec §2.7) - bloc compact « Trouver un objet » du Build Analyzer : cherche EXACTEMENT comme la Forge grâce aux hooks partagés de C2-6c1 (`useExploration*`), avec `actif` = « ce Où/ce Quoi est choisi ET la recherche ou un filtre n'est pas vide » (décision 3 : rien n'est chargé tant que le bloc ne sert pas). Où au départ : Inventaire si l'inventaire est chargé, sinon Collection, tant que l'utilisateur n'a pas cliqué (décision 2). Liste courte : 6 lignes au plus ; lien « Voir les N résultats dans la Forge → » (décision 5). / EN: ⚠️ ADDED - compact "Find an item" block of the Build Analyzer: searches exactly like the Forge via the C2-6c1 shared hooks.
import { useEffect, useMemo, useState } from "react";
import type { Database } from "sql.js";
import type { DestinyMembership } from "../lib/bungie/api";
import type { GearPiece } from "../types/build";
import { useInventairePartage } from "../lib/inventairePartage";
import ExplorateurForge, { LIBELLES_SLOT } from "./ExplorateurForge";
import MenuChoix, { type OptionChoix } from "./charte/MenuChoix";
import type { LigneFiltre } from "./charte/PlusDeFiltres";
import BoutonEquerre from "./charte/BoutonEquerre";
import { BoutonSousMenu } from "./SelecteurVues";
import FenetreDetailsPiece from "./FenetreDetailsPiece";
import MessageDefaut from "./MessageDefaut";   // ⚠️ AJOUT (27/12/2026, C2-6c2, correction de relecture PR #156) : erreur de chargement du hook actif en code FA-… (<MessageDefaut>), comme l'écran Forge correspondant. / EN: active hook load error as an FA-… code (<MessageDefaut>), like the matching Forge screen.
import { interpreterErreur } from "../lib/codesDefaut";
import { CLES_ARMES, REGLAGES_ARMES_PAR_DEFAUT, filtrerArmesExplorateur, type ArmeExplorable, type ReglagesArmes } from "../lib/forge/explorateurArmes";
import { CLES_ARMURES, REGLAGES_ARMURES_PAR_DEFAUT, filtrerArmuresExplorateur, type ArmureExplorable, type ReglagesArmures } from "../lib/forge/explorateurArmures";
import { useExplorationCollectionArmes } from "../lib/forge/useExplorationCollectionArmes";
import { useExplorationInventaireArmes } from "../lib/forge/useExplorationInventaireArmes";
import { useExplorationCollectionArmures } from "../lib/forge/useExplorationCollectionArmures";
import { useExplorationInventaireArmures } from "../lib/forge/useExplorationInventaireArmures";
import { pieceDepuisDefinition, ouAuDepart, libelleLienForge } from "../lib/forge/explorateurCompact";
import { analyserRequete, remplacerCriteres, valeursCritere } from "../lib/recherche/requete";
import { suggestionsPerks } from "../lib/manifest/indexPerksArmes";
import { ELEMENTS_FILTRE } from "../lib/manifest/doctrine";
import { LIBELLES_ELEMENT_FR, libelleElement as libelleElementCentral } from "../data/libellesElements";
import { LIBELLES_SLOT as LIBELLES_SLOT_UI } from "../data/libellesUI";   // ⚠️ AJOUT (27/12/2026, C2-6c2) : libellés d'emplacement ARMES ET ARMURES pour la méta des lignes (« Casque · Ensemble… »). / EN: weapon AND armor slot labels for row meta.
import { SOURCE_FILTER_SUGGESTIONS } from "../data/sourceFilter";
import { normaliser } from "../lib/manifest/search";
import type { ArmureCatalogue } from "../lib/manifest/catalogueArmures";
import type { DamageElement } from "../types/build";

const TAILLE_LISTE = 6;
const LIEUX: Record<string, string> = { titan: "Titan", chasseur: "Chasseur", arcaniste: "Arcaniste", coffre: "Coffre", courrier: "Courrier" };
const CLASSES: Record<string, string> = { titan: "Titan", chasseur: "Chasseur", arcaniste: "Arcaniste" };
const SLOTS_ARMURE = ["casque", "gants", "torse", "jambes", "marque"];

const OPTIONS_ELEMENT: OptionChoix[] = ELEMENTS_FILTRE.map((el) => ({ valeur: el === "cinetique" ? "Cinétique" : LIBELLES_ELEMENT_FR[el], libelle: el === "cinetique" ? "Cinétique" : LIBELLES_ELEMENT_FR[el] }));
const OPTIONS_SOURCE: OptionChoix[] = SOURCE_FILTER_SUGGESTIONS.map((e) => ({ valeur: e.valeur, libelle: `${e.prefixe}${e.libelle}` }));
const OPTIONS_ANTI_CHAMPION: OptionChoix[] = [
  { valeur: "implacable", libelle: "Anti-Implacable" },
  { valeur: "surcharge", libelle: "Anti-Surchargé" },
  { valeur: "bloqueur", libelle: "Anti-Bloqueur" },
];
const NEUTRE = "__tous__";

const libelleElement = (el: string | null) => (!el ? "" : el === "cinetique" ? "Cinétique" : libelleElementCentral(el as DamageElement));

/** FR : un réglage est « actif » s'il diffère du défaut (la recherche vide + réglages par défaut = bloc au repos, rien n'est chargé ni affiché). / EN: a setting is "active" when it differs from the default. */
function reglageActif<T extends object>(r: T, defaut: T): boolean {
  return (Object.keys(defaut) as (keyof T)[]).some((k) => r[k] !== defaut[k]);
}

export type OuCompact = "collection" | "inventaire";
export type QuoiCompact = "armes" | "armures";
export interface DemandeRechercheForge {
  ou: OuCompact;
  quoi: QuoiCompact;
  texte: string;
  reglages: ReglagesArmes | ReglagesArmures;
  demande: number;
}

interface Props {
  db: Database | null;
  dbEn?: Database | null;
  membership?: DestinyMembership | null;
  onAjouterObjet?: (piece: GearPiece) => void;
  onOuvrirForge?: (piece: GearPiece) => void;
  onLireLore?: (itemHash: number, nomObjet: string) => void;
  /** FR : « Voir les N résultats dans la Forge → » : emporte Où, Quoi, le texte ET les réglages (décision 5). / EN: the Forge link carries Where, What, text AND settings. */
  onVoirDansForge?: (d: DemandeRechercheForge) => void;
  /** FR : ⚠️ AJOUT (27/12/2026, C2-6c2) - le texte courant du bloc, remonté à chaque changement (diagnostic de recherche du bloc « Trouver un objet », préparation EN à la première recherche). / EN: current text, reported on change. */
  onTexteVu?: (t: string) => void;
}

export default function ExplorateurCompact({ db, dbEn = null, membership = null, onAjouterObjet, onOuvrirForge, onLireLore, onVoirDansForge, onTexteVu }: Props) {
  const partage = useInventairePartage();
  const inventaireCharge = !!partage?.objets;
  // FR : décision 2 : tant que l'utilisateur n'a pas cliqué sur Où, le bloc suit « Inventaire si l'inventaire est chargé, sinon Collection » (il peut donc passer sur Inventaire quand l'inventaire arrive après l'ouverture) ; dès qu'il a cliqué, son choix tient pour la session (état local, aucune clé de stockage). / EN: decision 2.
  const [ouFige, setOuFige] = useState(false);
  const [ou, setOu] = useState<OuCompact>(() => ouAuDepart(inventaireCharge));
  const [quoi, setQuoi] = useState<QuoiCompact>("armes");
  useEffect(() => { if (!ouFige) setOu(ouAuDepart(inventaireCharge)); }, [inventaireCharge, ouFige]);
  const choisirOu = (v: OuCompact) => { setOuFige(true); setOu(v); };
  const choisirQuoi = (v: QuoiCompact) => setQuoi(v);

  const [texte, setTexte] = useState("");
  useEffect(() => { onTexteVu?.(texte); }, [texte, onTexteVu]);
  const [reglagesArmes, setReglagesArmes] = useState<ReglagesArmes>(REGLAGES_ARMES_PAR_DEFAUT);
  const [reglagesArmures, setReglagesArmures] = useState<ReglagesArmures>(REGLAGES_ARMURES_PAR_DEFAUT);
  const aUnEffet = useMemo(() => analyserRequete(texte, quoi === "armures" ? CLES_ARMURES : CLES_ARMES).criteres.some((c) => c.cle === "effet"), [texte, quoi]);   // ⚠️ C2-5a : effets lus seulement si une étiquette effet: est posée
  // FR : filtre actif = recherche non vide OU un réglage non par défaut (décision 3 : c'est aussi le `actif` des hooks). / EN: active filter = non-empty search OR a non-default setting (decision 3: also the hooks' `actif`).
  const filtreActif = (texte.trim() !== "") || (quoi === "armes" ? reglageActif(reglagesArmes, REGLAGES_ARMES_PAR_DEFAUT) : reglageActif(reglagesArmures, REGLAGES_ARMURES_PAR_DEFAUT));

  // FR : les QUATRE hooks, `actif` = ce Où/ce Quoi est choisi ET le filtre est actif (décision 3). Les données déjà chargées restent (comportement des hooks). / EN: the FOUR hooks, `actif` = this Where/What is selected AND the filter is active.
  const actifCA = ou === "collection" && quoi === "armes" && filtreActif;
  const actifIA = ou === "inventaire" && quoi === "armes" && filtreActif;
  const actifCAR = ou === "collection" && quoi === "armures" && filtreActif;
  const actifIAR = ou === "inventaire" && quoi === "armures" && filtreActif;
  const ca = useExplorationCollectionArmes({ db, dbEn, membership, actif: actifCA });
  const ia = useExplorationInventaireArmes({ db, dbEn, membership, actif: actifIA, reglagesPerks: reglagesArmes.perks });
  const car = useExplorationCollectionArmures({ db, membership, actif: actifCAR, aUnEffet });
  const iar = useExplorationInventaireArmures({ db, membership, actif: actifIAR, aUnEffet });

  // FR : l'index des perks démarre dès que le texte n'est pas vide dans la partie active (comme les écrans de la Forge). / EN: the perk index starts as soon as the text is non-empty in the active part (like the Forge screens).
  const demarrerIndexActif = ou === "collection" ? ca.demarrerIndex : ia.demarrerIndex;
  const indexActif = ou === "collection" ? { indexRecherche: ca.indexRecherche, indexEnCours: ca.indexEnCours, indexLues: ca.indexLues } : { indexRecherche: ia.indexRecherche, indexEnCours: ia.indexEnCours, indexLues: ia.indexLues };
  useEffect(() => { if (quoi === "armes" && filtreActif && texte.trim() !== "" && (ou === "collection" ? actifCA : actifIA)) demarrerIndexActif(); }, [quoi, filtreActif, texte, ou, actifCA, actifIA, demarrerIndexActif]);

  const armeParHash = useMemo(() => new Map((ca.armes ?? []).map((a) => [a.hash, a])), [ca.armes]);
  const armureParHash = useMemo(() => new Map((car.armures ?? []).map((a) => [a.hash, a])), [car.armures]);

  // FR : la liste du (Où, Quoi) actif, filtrée par le module pur, triée par nom (les modules trient), tronquée à 6 lignes pour l'affichage. / EN: the active (Where, What) list, filtered by the pure module, sorted by name, truncated to 6 rows for display.
  const listeArmes: ArmeExplorable[] = useMemo(() => {
    if (quoi !== "armes" || !filtreActif) return [];
    if (ou === "collection") return (actifCA && ca.explorables && ca.contexte) ? filtrerArmesExplorateur(ca.explorables, texte, reglagesArmes, ca.contexte) : [];
    return (actifIA && ia.explorables && ia.contexte) ? filtrerArmesExplorateur(ia.explorables, texte, reglagesArmes, ia.contexte) : [];
  }, [quoi, filtreActif, ou, texte, reglagesArmes, actifCA, ca.explorables, ca.contexte, actifIA, ia.explorables, ia.contexte]);
  const listeArmures: ArmureExplorable[] = useMemo(() => {
    if (quoi !== "armures" || !filtreActif) return [];
    if (ou === "collection") return (actifCAR && car.explorables && car.contexte) ? filtrerArmuresExplorateur(car.explorables, texte, reglagesArmures, car.contexte) : [];
    return (actifIAR && iar.explorables && iar.contexte) ? filtrerArmuresExplorateur(iar.explorables, texte, reglagesArmures, iar.contexte) : [];
  }, [quoi, filtreActif, ou, texte, reglagesArmures, actifCAR, car.explorables, car.contexte, actifIAR, iar.explorables, iar.contexte]);

  // FR : la pièce derrière chaque ligne (exemplaire en Inventaire, objet construit depuis la définition en Collection — décision 4). / EN: the piece behind each row (instance in Inventory, definition-built item in Collection — decision 4).
  const pieceDeLigne = (e: ArmeExplorable | ArmureExplorable): GearPiece | null => {
    if (ou === "inventaire") {
      const parCle = quoi === "armes" ? ia.pieceParCle : iar.pieceParCle;
      return parCle.get(e.cle) ?? null;
    }
    if (quoi === "armes") {
      const a = armeParHash.get(e.hash);
      return a ? pieceDepuisDefinition({ hash: a.hash, nom: a.nom, icone: a.icone, slot: a.slot, isExotic: a.estExotique }) : null;
    }
    const a = armureParHash.get(e.hash) as ArmureCatalogue | undefined;
    return a ? pieceDepuisDefinition({ hash: a.hash, nom: a.nom, icone: a.icone, slot: a.slot, isExotic: a.estExotique }) : null;
  };

  const [ouverte, setOuverte] = useState<GearPiece | null>(null);

  // ---------- menus (décision 1) ----------
  const valeursType = valeursCritere(texte, "type", CLES_ARMES).map((v) => (ca.valeursMenus.types.find((t) => normaliser(t) === normaliser(v)) ?? v));
  const optionsType: OptionChoix[] = ca.valeursMenus.types.map((t) => ({ valeur: t, libelle: t }));
  const valeursElement = valeursCritere(texte, "element", CLES_ARMES).map((v) => {
    const n = normaliser(v);
    if (n === "arc" || n === "cryo-electrique") return "Cryo-électrique";
    if (n === "cinetique") return "Cinétique";
    return OPTIONS_ELEMENT.find((o) => o.valeur === v || normaliser(o.valeur) === n)?.valeur ?? v;
  });
  const valeursSource = valeursCritere(texte, "source", CLES_ARMES).map((v) => OPTIONS_SOURCE.find((o) => o.valeur === v || normaliser(o.libelle).includes(normaliser(v)))?.valeur ?? v);
  const ecrireTag = (cle: "type" | "element" | "source", vs: string[]) => {
    const r = remplacerCriteres(texte, cle, vs.filter((v) => v !== NEUTRE), CLES_ARMES);
    setTexte(r ? `${r} ` : r);
  };
  const menusArmes = (
    <>
      <MenuChoix id="compact-armes-type" libelle="Type d'arme" multiple valeurNeutre={NEUTRE} options={[{ valeur: NEUTRE, libelle: "Tous types d'arme" }, ...optionsType]} valeurs={valeursType.length > 0 ? valeursType : [NEUTRE]} onChanger={(vs) => ecrireTag("type", vs)} />
      <MenuChoix id="compact-armes-emplacement" libelle="Emplacement" valeurNeutre="tous" options={[{ valeur: "tous", libelle: "Tous emplacements" }, ...Object.entries(LIBELLES_SLOT).map(([valeur, libelle]) => ({ valeur, libelle }))]} valeurs={[reglagesArmes.slot]} onChanger={(vs) => setReglagesArmes((r) => ({ ...r, slot: vs[0] ?? "tous" }))} />
      <MenuChoix id="compact-armes-element" libelle="Élément" multiple valeurNeutre={NEUTRE} options={[{ valeur: NEUTRE, libelle: "Tous les éléments" }, ...OPTIONS_ELEMENT]} valeurs={valeursElement.length > 0 ? valeursElement : [NEUTRE]} onChanger={(vs) => ecrireTag("element", vs)} />
      <MenuChoix id="compact-armes-rarete" libelle="Rareté" valeurNeutre="toutes" options={[{ valeur: "toutes", libelle: "Toutes raretés" }, ...ca.valeursMenus.raretes.map((r) => ({ valeur: r, libelle: r }))]} valeurs={[reglagesArmes.rarete]} onChanger={(vs) => setReglagesArmes((r) => ({ ...r, rarete: vs[0] ?? "toutes" }))} />
    </>
  );
  const lignesArmes: LigneFiltre[] = useMemo(() => [
    { id: "anti-champion", libelle: "Anti-champion", valeurNeutre: "tous", valeur: reglagesArmes.antiChampion, onChanger: (v: string) => setReglagesArmes((r) => ({ ...r, antiChampion: v })), options: [{ valeur: "tous", libelle: "Tous" }, ...OPTIONS_ANTI_CHAMPION] },
    { id: "source", libelle: "Source", valeurNeutre: "toutes", valeur: valeursSource[0] ?? "toutes", onChanger: (v: string) => ecrireTag("source", v === "toutes" ? [] : [v]), options: [{ valeur: "toutes", libelle: "Toutes les sources" }, ...OPTIONS_SOURCE] },
    ...(ou === "inventaire" ? [
      { id: "doublons", libelle: "Doublons", valeurNeutre: "tous", valeur: reglagesArmes.doublons, onChanger: (v: string) => setReglagesArmes((r) => ({ ...r, doublons: v as ReglagesArmes["doublons"] })), options: [{ valeur: "tous", libelle: "Tous" }, { valeur: "doublons", libelle: "Seulement les doublons" }] },
      { id: "lieu", libelle: "Où se trouve l'objet", valeurNeutre: "tous", valeur: reglagesArmes.lieu, onChanger: (v: string) => setReglagesArmes((r) => ({ ...r, lieu: v })), options: [{ valeur: "tous", libelle: "Partout" }, ...Object.entries(LIEUX).map(([valeur, libelle]) => ({ valeur, libelle }))] },
      { id: "faconnee", libelle: "Façonnée", valeurNeutre: "toutes", valeur: reglagesArmes.faconnee, onChanger: (v: string) => setReglagesArmes((r) => ({ ...r, faconnee: v as ReglagesArmes["faconnee"] })), options: [{ valeur: "toutes", libelle: "Toutes" }, { valeur: "faconnees", libelle: "Façonnées" }, { valeur: "non-faconnees", libelle: "Non façonnées" }] },
    ] : []),
  ], [texte, reglagesArmes, ou, ca.valeursMenus.types, ca.valeursMenus.raretes]);   // eslint-disable-line react-hooks/exhaustive-deps
  const menusArmures = (
    <>
      <MenuChoix id="compact-armures-classe" libelle="Classe" valeurNeutre="toutes" options={[{ valeur: "toutes", libelle: "Toutes les classes" }, ...Object.entries(CLASSES).map(([valeur, libelle]) => ({ valeur, libelle }))]} valeurs={[reglagesArmures.classe]} onChanger={(vs) => setReglagesArmures((r) => ({ ...r, classe: vs[0] ?? "toutes" }))} />
      <MenuChoix id="compact-armures-emplacement" libelle="Emplacement" valeurNeutre="tous" options={[{ valeur: "tous", libelle: "Tous les emplacements" }, ...SLOTS_ARMURE.map((sl) => ({ valeur: sl, libelle: LIBELLES_SLOT[sl as keyof typeof LIBELLES_SLOT] }))]} valeurs={[reglagesArmures.slot]} onChanger={(vs) => setReglagesArmures((r) => ({ ...r, slot: vs[0] ?? "tous" }))} />
      <MenuChoix id="compact-armures-rarete" libelle="Rareté" valeurNeutre="toutes" options={[{ valeur: "toutes", libelle: "Toutes raretés" }, ...car.valeursMenus.raretes.map((r) => ({ valeur: r, libelle: r }))]} valeurs={[reglagesArmures.rarete]} onChanger={(vs) => setReglagesArmures((r) => ({ ...r, rarete: vs[0] ?? "toutes" }))} />
    </>
  );
  const lignesArmures: LigneFiltre[] = useMemo(() => [
    { id: "ensemble", libelle: "Ensemble", valeurNeutre: "tous", valeur: reglagesArmures.ensemble, onChanger: (v: string) => setReglagesArmures((r) => ({ ...r, ensemble: v })), options: [{ valeur: "tous", libelle: "Tous les ensembles" }, ...car.valeursMenus.ensembles.map((n) => ({ valeur: n, libelle: n }))] },
    ...(ou === "inventaire" ? [
      { id: "doublons", libelle: "Doublons", valeurNeutre: "tous", valeur: reglagesArmures.doublons, onChanger: (v: string) => setReglagesArmures((r) => ({ ...r, doublons: v as ReglagesArmures["doublons"] })), options: [{ valeur: "tous", libelle: "Tous" }, { valeur: "doublons", libelle: "Seulement les doublons" }] },
      { id: "lieu", libelle: "Où se trouve l'objet", valeurNeutre: "tous", valeur: reglagesArmures.lieu, onChanger: (v: string) => setReglagesArmures((r) => ({ ...r, lieu: v })), options: [{ valeur: "tous", libelle: "Partout" }, ...Object.entries(LIEUX).map(([valeur, libelle]) => ({ valeur, libelle }))] },
    ] : []),
  ], [reglagesArmures, ou, car.valeursMenus]);   // eslint-disable-line react-hooks/exhaustive-deps

  const liste = quoi === "armes" ? listeArmes : listeArmures;
  const total = quoi === "armes" ? (ou === "collection" ? ca.totalPour(reglagesArmes.definitions) : ia.total) : (ou === "collection" ? car.totalPour(reglagesArmures.definitions) : iar.total);
  // FR : ⚠️ AJOUT (27/12/2026, C2-6c2, correction de relecture PR #156) - état du hook actif quand le filtre est actif : « Aucun objet ne correspond. » ne vaut QUE quand les données sont là et que le filtre ne garde rien. Données brutes encore null sans erreur → chargement (ligne data-compact-chargement, avec la progression « lues » rendue par les hooks Collection) ; Où = Inventaire sans membership → data-compact-connexion ; erreur rendue par le hook → même affichage FA-… par <MessageDefaut> que l'écran Forge correspondant (data-compact-erreur). / EN: active hook state when the filter is active: "No item matches" only once data is loaded and nothing passes the filter.
  const donneesBrutesNull = ou === "collection" ? (quoi === "armes" ? ca.armes === null : car.armures === null) : (quoi === "armes" ? ia.pieces === null : iar.pieces === null);
  const erreurActive = filtreActif ? (ou === "collection" ? (quoi === "armes" ? ca.erreur : car.erreur) : (quoi === "armes" ? ia.erreur : iar.erreur)) : null;
  const connexionRequise = filtreActif && ou === "inventaire" && !membership;
  const chargement = filtreActif && !connexionRequise && !erreurActive && donneesBrutesNull;
  const luesActif = ou === "collection" ? (quoi === "armes" ? ca.lues : car.lues) : null;
  const texteChargement = luesActif !== null ? `Chargement des ${quoi === "armes" ? "armes" : "armures"}…${luesActif > 0 ? ` ${luesActif} lues` : ""}` : "Chargement des données…";
  const defautActif = erreurActive ? interpreterErreur(new Error(erreurActive), ou === "inventaire" ? "inventaire" : "manifest") : null;
  // ⚠️ au repos (filtre inactif), pendant le chargement, sans membership ou en erreur : nbResultats ≠ 0 pour que l'explorateur ne rende PAS « Aucun objet ne correspond. »
  const nbResultats = filtreActif && !chargement && !connexionRequise && !erreurActive ? liste.length : 1;

  const lignes = liste.slice(0, TAILLE_LISTE);
  const metaLigne = (e: ArmeExplorable | ArmureExplorable): string => {
    if (quoi === "armes") {
      const a = e as ArmeExplorable;
      return [a.type, LIBELLES_SLOT_UI[a.slot as keyof typeof LIBELLES_SLOT_UI], libelleElement(a.element)].filter(Boolean).join(" · ");
    }
    const a = e as ArmureExplorable;
    return [LIBELLES_SLOT_UI[a.slot as keyof typeof LIBELLES_SLOT_UI], a.ensemble].filter(Boolean).join(" · ");
  };
  const droiteLigne = (e: ArmeExplorable | ArmureExplorable): { texte: string; attr: string } => {
    if (ou === "inventaire") {
      const lieu = (e as ArmeExplorable).lieu ?? "";
      const piece = pieceDeLigne(e);
      const equipe = piece?.equipe ? " · équipée" : "";
      return { texte: `${LIEUX[lieu] ?? lieu}${equipe}`, attr: lieu };
    }
    const etat = e.obtention ?? "inconnu";
    return { texte: etat === "obtenu" ? "obtenue" : etat === "jamais" ? "jamais obtenue" : "", attr: etat };
  };

  return (
    <div data-explorateur-compact="">
      {/* FR : barre Où × Quoi, mêmes boutons dessinés que la Forge, en 24 px (prop `taille="compacte"`, spec §2.7/§9). / EN: Where × What bar, same drawn buttons as the Forge, 24 px high. */}
      <div data-barre-compact="" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "0.4rem 0.6rem", marginBottom: "0.5rem" }}>
        <div role="tablist" aria-label="Où chercher" data-groupe-compact="ou" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "0.4rem" }}>
          <span style={{ fontSize: "0.75rem", color: "#9a968a" }}>Où</span>
          <BoutonSousMenu identifiant="collection" libelle="Collection" actif={ou === "collection"} taille="compacte" onClick={() => choisirOu("collection")} />
          <BoutonSousMenu identifiant="inventaire" libelle="Inventaire" actif={ou === "inventaire"} taille="compacte" onClick={() => choisirOu("inventaire")} />
        </div>
        <span aria-hidden="true" style={{ alignSelf: "stretch", width: "1px", background: "#3a3f4b", margin: "0.1rem 0" }} />
        <div role="tablist" aria-label="Quoi chercher" data-groupe-compact="quoi" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "0.4rem" }}>
          <span style={{ fontSize: "0.75rem", color: "#9a968a" }}>Quoi</span>
          <BoutonSousMenu identifiant="armes" objetLogo="armes" libelle="Armes" actif={quoi === "armes"} taille="compacte" onClick={() => choisirQuoi("armes")} />
          <BoutonSousMenu identifiant="armures" objetLogo="armures" libelle="Armures" actif={quoi === "armures"} taille="compacte" onClick={() => choisirQuoi("armures")} />
        </div>
      </div>
      <ExplorateurForge
        compact
        texte={texte}
        onTexte={setTexte}
        clesPermises={quoi === "armes" ? CLES_ARMES : CLES_ARMURES}
        placeholder={quoi === "armes" ? "Nom, type ou perk…" : "Nom ou ensemble…"}
        ariaLabel={quoi === "armes" ? "Rechercher une arme" : "Rechercher une armure"}
        idChamp={quoi === "armes" ? "compact-armes" : "compact-armures"}
        {...(quoi === "armes"
          // FR : ⚠️ CHANGÉ (28/12/2026, ergonomie lot C2, C2-11) - la VALEUR d'une suggestion de perk est le NOM affiché (accentué), pas la clé normalisée : l'étiquette posée garde ses accents (« perk : Frénésie »), et le lien « Voir dans la Forge » emporte `perk:Frénésie`. Le résultat ne change pas (correspondance sur le nom normalisé) ; les espaces restent entre guillemets (`ChampRecherche.choisirSuggestion`). / EN: ⚠️ CHANGED - a perk suggestion's VALUE is the display NAME (accented), not the normalized key.
          ? { reglages: reglagesArmes, onReglages: setReglagesArmes, menus: menusArmes, types: ca.valeursMenus.types, raretes: ca.valeursMenus.raretes, suggestionsPerks: (debut: string) => (indexActif.indexRecherche ? suggestionsPerks(indexActif.indexRecherche, debut).map((x) => ({ valeur: x.nom, libelle: x.nom })) : []), onIndexPerksDemande: demarrerIndexActif, indexPerksEnCours: indexActif.indexEnCours, indexPerksLues: indexActif.indexLues }
          : { menus: menusArmures, onToutEffacer: () => { setTexte(""); setReglagesArmures(REGLAGES_ARMURES_PAR_DEFAUT); } })}
        nbResultats={nbResultats}
        total={total}
        libelleTotal={ou === "inventaire" ? "dans l'inventaire" : "dans le jeu"}
        unite={quoi === "armes" ? "armes" : "armures"}
        lignesPlusDeFiltres={quoi === "armes" ? lignesArmes : lignesArmures}
      />
      {/* FR : liste courte : 6 lignes au plus, seulement quand le filtre est actif (décision 3 / spec §2.7 : au repos, seule la barre est visible). / EN: short list: at most 6 rows, only when the filter is active. */}
      {filtreActif && (
        <ul data-compact-liste="" style={{ listStyle: "none", margin: "0.4rem 0 0", padding: 0 }}>
          {/* FR : ⚠️ AJOUT (27/12/2026, C2-6c2, correction de relecture PR #156) - états du hook actif : chargement (avec progression « lues » des hooks Collection), connexion requise (Inventaire sans membership), erreur FA-… (<MessageDefaut>) — JAMAIS « Aucun objet ne correspond. » dans ces états. / EN: active hook states: loading, sign-in required, FA-… error — never "No item matches" in these states. */}
          {connexionRequise && (
            <li data-compact-connexion="" style={{ fontSize: "0.85rem", color: "#9a968a", padding: "0.3rem 0.2rem" }}>Connectez-vous à Bungie pour chercher dans votre inventaire.</li>
          )}
          {!connexionRequise && defautActif && (
            <li data-compact-erreur="" style={{ padding: "0.3rem 0.2rem" }}>
              <MessageDefaut code={defautActif.code} detail={defautActif.detail} valeurs={defautActif.valeurs} />
            </li>
          )}
          {!connexionRequise && !defautActif && chargement && (
            <li data-compact-chargement="" style={{ fontSize: "0.85rem", color: "#9a968a", padding: "0.3rem 0.2rem" }}>{texteChargement}</li>
          )}
          {lignes.map((e) => {
            const piece = pieceDeLigne(e);
            const droite = droiteLigne(e);
            return (
              <li key={e.cle} data-compact-ligne={e.cle} data-compact-lieu={ou === "inventaire" ? droite.attr : undefined} data-compact-obtention={ou === "collection" ? droite.attr : undefined}
                  style={{ display: "flex", alignItems: "center", gap: "0.5rem", padding: "0.3rem 0.2rem", borderBottom: "1px solid #23262e" }}>
                <button type="button" onClick={() => piece && setOuverte(piece)} title={`Voir les détails de ${e.nom}`}
                  style={{ display: "flex", alignItems: "center", gap: "0.5rem", flex: 1, minWidth: 0, background: "none", border: "none", padding: 0, cursor: "pointer", color: "var(--fa-texte)", textAlign: "left" }}>
                  {(e as ArmeExplorable).hash !== undefined && (armeParHash.get(e.hash)?.icone ?? armureParHash.get(e.hash)?.icone ?? (piece?.icone)) && (
                    <img src={armeParHash.get(e.hash)?.icone ?? armureParHash.get(e.hash)?.icone ?? piece?.icone} alt="" width={28} height={28} style={{ borderRadius: 4, flexShrink: 0 }} />
                  )}
                  <span style={{ minWidth: 0 }}>
                    <strong style={{ fontSize: "0.85rem", display: "block" }}>{e.nom}</strong>
                    <span style={{ fontSize: "0.75rem", color: "#9a968a" }}>{metaLigne(e)}</span>
                  </span>
                </button>
                <span data-compact-droite="" style={{ fontSize: "0.75rem", color: "#9a968a", flexShrink: 0 }}>{droite.texte}</span>
                {onAjouterObjet && piece && (
                  <BoutonEquerre taille="compacte" data-compact-ajouter={e.cle} onClick={() => onAjouterObjet(piece)}>+ Mon Build</BoutonEquerre>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {/* FR : lien vers la Forge (décision 5 : emporte Où, Quoi, texte ET réglages). À 0 résultat actif : « Aucun objet ne correspond. » (rendu par l'explorateur) et pas de lien. / EN: link to the Forge; at 0 active results: no link. */}
      {filtreActif && liste.length > 0 && onVoirDansForge && (
        <BoutonEquerre data-compact-voir-forge="" onClick={() => onVoirDansForge({ ou, quoi, texte, reglages: quoi === "armes" ? reglagesArmes : reglagesArmures, demande: Date.now() })} style={{ marginTop: "0.5rem" }}>
          {libelleLienForge(liste.length)}
        </BoutonEquerre>
      )}
      {ouverte && (
        <FenetreDetailsPiece db={db} piece={ouverte} membership={membership} onFermer={() => setOuverte(null)} onLireLore={onLireLore} onOuvrirForge={onOuvrirForge} onAjouterAuBuild={onAjouterObjet} />
      )}
    </div>
  );
}
