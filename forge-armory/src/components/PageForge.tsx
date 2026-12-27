// FR : ⚠️ AJOUT (12/10/2026, v0.4.0) puis ⚠️ CHANGÉ (13/10/2026, v0.4.3) - page de l'onglet « FORGE » (entre Load-outs et Bibliothèque). Deux vues, calquées sur l'organisation du jeu (spécification du 12/10/2026, §3) : « Collection » (tout ce qui existe dans le jeu : ARMES disponibles depuis la 0.4.3, armures à venir) et « Inventaire » (les objets possédés : sélection des perks, 0.4.4).
// Les deux panneaux restent MONTÉS (le panneau inactif est seulement caché) : changer de vue ne fait perdre ni les filtres ni la recherche. Le Manifest (`db`) est chargé par le bloc « Recherche dans le Manifest » de Build Analyzer.
// EN: ⚠️ ADDED then CHANGED - Forge tab page with two views like the game: Collection (weapons since 0.4.3) and Inventory (weapons, simulation, since 0.4.6). Panels stay mounted so no state is lost.
import { useEffect, useRef, useState } from "react";
import BoutonEquerre from "./charte/BoutonEquerre";   // ⚠️ AJOUT (16/12/2026, lot B, B11-forge) : boutons texte en BoutonEquerre (règle 2). / EN: text buttons as BoutonEquerre (rule 2).
import { Database } from "sql.js";
import type { DestinyMembership } from "../lib/bungie/api";
import CollectionArmes from "./CollectionArmes";
import CollectionArmures from "./CollectionArmures";   // ⚠️ AJOUT (16/10/2026, v0.4.12) : Collection des armures
import InventaireArmes, { CibleForge } from "./InventaireArmes";
import Souhaits from "./Souhaits";   // FR : ⚠️f AJOUT (02/12/2026, TODO §29, spec SPEC-SOUHAITS-2026-12-02 VALIDÉE) - vue « Souhaits » de la Forge.
import InventaireArmures from "./InventaireArmures";   // ⚠️ AJOUT (15/10/2026, v0.4.12) : Forge des armures   // ⚠️ AJOUT (13/10/2026, v0.4.6)
import type { GearPiece } from "../types/build";
import { BoutonSousMenu } from "./SelecteurVues";   // ⚠️ AJOUT (13/10/2026, v0.4.4) : boutons stylisés des sous-menus
import BoutonAction from "./BoutonAction";   // ⚠️ AJOUT (30/10/2026) : boutons d'action visuels de la charte
import { useInventairePartage } from "../lib/inventairePartage";
import type { DemandeRechercheForge } from "./ExplorateurCompact";   // ⚠️ AJOUT (27/12/2026, C2-6c2) : lien « Voir dans la Forge » du bloc compact. / EN: ⚠️ ADDED.
import type { ReglagesArmes } from "../lib/forge/explorateurArmes";
import type { ReglagesArmures } from "../lib/forge/explorateurArmures";

export type OuForge = "collection" | "inventaire" | "souhaits";
export type QuoiForge = "armes" | "armures";
export interface MemoireForge { ou: OuForge; quoi: QuoiForge }

const SLOTS_ARMURE = ["casque", "gants", "torse", "jambes", "marque"];
const LIBELLES_ORIGINE: Record<CibleForge["origine"], string> = { analyseur: "Build Analyzer", loadouts: "Load-outs", forge: "la Forge", bibliotheque: "Legendarium" };

interface Props {
  db: Database | null;
  /** FR : ⚠️ AJOUT (25/12/2026, C2-4b, décision actée) - base anglaise du Manifest, transmise à CollectionArmes et InventaireArmes (noms anglais). / EN: ⚠️ ADDED - EN Manifest base, passed to CollectionArmes and InventaireArmes (English names). */
  dbEn?: Database | null;
  membership?: DestinyMembership | null;
  /** FR : ⚠️ AJOUT (14/10/2026, v0.4.9) - arme envoyée par un bouton « Forge » (fenêtres Détails) : la page passe sur « Inventaire » et l'ouvre. / EN: a weapon sent by a "Forge" button: the page switches to Inventory and opens it. */
  cible?: CibleForge | null;
  /** FR : retour à la vue d'origine (le Build Analyzer reste monté : rien n'est perdu). / EN: back to the originating view. */
  onRetour?: () => void;
  onAjouterAuBuild?: (piece: GearPiece) => void;
  idsDansBuild?: ReadonlySet<string>;
  /** FR : ⚠️ AJOUT (21/10/2026, Legendarium étape 5) - clic du bouton « Lire le Lore » d'une fiche Détails : aiguille vers le Legendarium (remonté à DashboardPage). / EN: ⚠️ ADDED - "Read the Lore" click from a Details sheet: routes to the Legendarium (lifted to DashboardPage). */
  onLireLore?: (itemHash: number, nomObjet: string) => void;
  /** FR : ⚠️ AJOUT (29/10/2026) - doctrine prismatique du build et classe du build : valeurs de départ de l'optimiseur d'armures. / EN: ⚠️ ADDED - build's Prismatic doctrine and class: optimizer defaults. */
  prismatiqueDuBuild?: boolean;
  classeDuBuild?: string | null;
  /** FR : ⚠️ AJOUT (29/10/2026, demande de l'utilisateur : bouton « Optimiseur » aussi dans Mon Build) - vrai quand la page principale demande d'ouvrir directement l'OPTIMISEUR (bouton de Mon Build) ; `onDemandeOptimiseurTraitee` la remet à faux. / EN: ⚠️ ADDED - true when the dashboard asks to open the optimizer directly (My Build button). */
  demandeOptimiseur?: boolean;
  onDemandeOptimiseurTraitee?: () => void;
  /** FR : ⚠️ AJOUT (12/12/2026, ergonomie lot A, A6) - demande « Voir les simulations » de Mon Build : bascule sur la partie concernée et demande le filtre « seulement simulées ». / EN: "see simulations" request from My Build. */
  demandeVoirSimulations?: { objet: "armes" | "armures"; demande: number };
  /** FR : ⚠️ CHANGÉ (24/12/2026, ergonomie lot C2, C2-3) - mémoire Où/Quoi portée par DashboardPage pendant la session, sans stockage. / EN: ⚠️ CHANGED - Where/What memory held by DashboardPage for the session, without storage. */
  memoire?: MemoireForge | null;
  onMemoire?: (memoire: MemoireForge) => void;
  /** FR : ⚠️ AJOUT (27/12/2026, ergonomie lot C2, C2-6c2) - demande « Voir les N résultats dans la Forge → » du bloc compact : règle Où/Quoi (+ mémoire C2-3) et transmet { texte, reglages, demande } à l'écran visé. / EN: ⚠️ ADDED - "See N results in the Forge" request from the compact block. */
  demandeRecherche?: DemandeRechercheForge | null;
  onDemandeRechercheTraitee?: () => void;
}

/** FR : ⚠️ AJOUT (30/10/2026, retour de l'utilisateur : barre « pas cohérente ») - hauteur COMMUNE des CINQ boutons stylisés de la barre (Collection, Inventaire, Armes, Armures, Optimisation) : 2,5 rem = 40 px, le minimum de la charte ; à 2,75 rem (44 px) les cinq boutons (185 px de large chacun) ne tenaient pas sur une ligne dans le cadre de la page et « Optimisation » passait à la ligne. / EN: ⚠️ ADDED - common height of the five stylised buttons of the bar: 2.5rem = 40px (charter minimum), so they fit on one row. */
const HAUTEUR_BOUTONS_BARRE = "clamp(2rem, calc((min(1032px, 100vw - 1.1rem) - 3rem - 5rem) / 6 * 1024 / 4316), 2.05rem)";   // FR : ⚠️f CHANGÉ (02/12/2026, retour d'aperçu : « le bouton Souhaits apparaît sur 2 lignes ») - SIX boutons de ratio uniforme 4316/1024 sur UNE ligne : la hauteur commune est calculée pour que 6 × (hauteur × 4316/1024) + espacements + séparateurs tiennent dans le cadre (formule calquée sur --hauteur-logo-titre, qui fait la même chose pour les QUATRE boutons du sélecteur principal). Plafond 2,05rem depuis C2-3 pour loger les libellés « Où » et « Quoi » à 1 150 px ; au-delà, la rangée enveloppe comme avant (repli naturel sur écran étroit). Règle TAILLE-DES-BOUTONS.md respectée : ON FIXE LA HAUTEUR SEULE. / EN: one row for the SIX ratio-uniform buttons; height-only, charter rule.

export default function PageForge({ db, dbEn = null, membership = null, cible = null, onRetour, onAjouterAuBuild, idsDansBuild, onLireLore, prismatiqueDuBuild = false, classeDuBuild = null, demandeOptimiseur = false, onDemandeOptimiseurTraitee, demandeVoirSimulations, memoire = null, onMemoire, demandeRecherche = null, onDemandeRechercheTraitee }: Props) {
  // FR : ⚠️ CORRIGÉ (24/12/2026, ergonomie lot C2, C2-3, relecture PR #146) - un seul Où et un seul Quoi ; la première ouverture est décidée au montage sans attendre l'inventaire, et l'optimiseur conserve le Où courant. / EN: ⚠️ FIXED - one shared Where and What; first opening is decided at mount without waiting for inventory, and the optimizer keeps the current Where.
  const partage = useInventairePartage();
  const initialisationTerminee = useRef(!onMemoire || memoire !== null);
  const [ou, setOu] = useState<OuForge>(memoire?.ou ?? "collection");
  const [quoi, setQuoi] = useState<QuoiForge>(memoire?.quoi ?? "armes");
  const [optimiseurOuvert, setOptimiseurOuvert] = useState(false);
  const [armuresMontees, setArmuresMontees] = useState(memoire !== null && memoire.ou === "inventaire" && memoire.quoi === "armures");
  const [collectionArmuresMontee, setCollectionArmuresMontee] = useState(memoire !== null && memoire.ou === "collection" && memoire.quoi === "armures");
  const cibleArmure = !!cible && SLOTS_ARMURE.includes(cible.piece.slot as string);

  function monterPartie(ouCible: OuForge, quoiCible: QuoiForge) {
    if (quoiCible !== "armures") return;
    if (ouCible === "inventaire") setArmuresMontees(true);
    if (ouCible === "collection") setCollectionArmuresMontee(true);
  }

  useEffect(() => {
    if (initialisationTerminee.current) return;
    initialisationTerminee.current = true;
    const initial: MemoireForge = membership && partage?.objets ? { ou: "inventaire", quoi: "armes" } : { ou: "collection", quoi: "armes" };
    setOu(initial.ou);
    setQuoi(initial.quoi);
    monterPartie(initial.ou, initial.quoi);
    onMemoire?.(initial);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [membership, partage, onMemoire]);

  function choisirOu(nouveau: OuForge) {
    initialisationTerminee.current = true;
    setOu(nouveau);
    setOptimiseurOuvert(false);
    monterPartie(nouveau, quoi);
    onMemoire?.({ ou: nouveau, quoi });
  }

  function choisirQuoi(nouveau: QuoiForge) {
    if (nouveau === "armures" && ou === "souhaits") return;
    initialisationTerminee.current = true;
    setQuoi(nouveau);
    setOptimiseurOuvert(false);
    monterPartie(ou, nouveau);
    onMemoire?.({ ou, quoi: nouveau });
  }

  function ouvrirOptimiseur() {
    // FR : ⚠️ CORRIGÉ (24/12/2026, ergonomie lot C2, C2-3, relecture PR #146) - l'optimiseur ne change pas le Où mémorisé ; seul son état d'affichage change. / EN: ⚠️ FIXED - the optimizer does not change the memorized Where; only its display state changes.
    initialisationTerminee.current = true;
    setOptimiseurOuvert(true);
    setArmuresMontees(true);
  }

  useEffect(() => {
    if (!cible) return;
    initialisationTerminee.current = true;
    setOptimiseurOuvert(false);
    setOu("inventaire");
    setQuoi(cibleArmure ? "armures" : "armes");
    if (cibleArmure) setArmuresMontees(true);
    onMemoire?.({ ou: "inventaire", quoi: cibleArmure ? "armures" : "armes" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cible?.demande]);

  useEffect(() => {
    const d = demandeVoirSimulations;
    if (d && typeof d.demande === "number" && d.demande > 0) {
      initialisationTerminee.current = true;
      setOptimiseurOuvert(false);
      setOu("inventaire");
      setQuoi(d.objet);
      if (d.objet === "armures") setArmuresMontees(true);
      onMemoire?.({ ou: "inventaire", quoi: d.objet });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [demandeVoirSimulations?.demande]);

  useEffect(() => { if (demandeOptimiseur) { ouvrirOptimiseur(); onDemandeOptimiseurTraitee?.(); } }, [demandeOptimiseur]);   // eslint-disable-line react-hooks/exhaustive-deps

  // FR : ⚠️ AJOUT (27/12/2026, C2-6c2) - lien « Voir dans la Forge » du bloc compact : règle Où et Quoi (et la mémoire C2-3) quand `demande` change ; le texte et les réglages sont transmis à l'écran visé par la prop `demandeRechercheEcran` ci-dessous. / EN: ⚠️ ADDED - compact block's Forge link: sets Where/What (and the C2-3 memory) when `demande` changes.
  useEffect(() => {
    const d = demandeRecherche;
    if (d && typeof d.demande === "number" && d.demande > 0) {
      initialisationTerminee.current = true;
      setOptimiseurOuvert(false);
      setOu(d.ou);
      setQuoi(d.quoi);
      monterPartie(d.ou, d.quoi);
      onMemoire?.({ ou: d.ou, quoi: d.quoi });
      onDemandeRechercheTraitee?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [demandeRecherche?.demande]);
  const demandeRechercheEcran = demandeRecherche ? { texte: demandeRecherche.texte, demande: demandeRecherche.demande, reglages: demandeRecherche.reglages } : undefined;
  const quoiAffiche = ou === "souhaits" ? "armes" : quoi;
  return (
    <div className="pilier-carte" role="region" aria-label="Forge">
      {/* FR : ⚠️ CHANGÉ (13/10/2026, v0.4.4), demande de l'utilisateur en cours de test : le TITRE « Forge » (icône et mot) est retiré de la page : inutile ici, l'onglet « Forge » du sélecteur juste au-dessus porte déjà ce nom. La page garde son NOM pour les lecteurs d'écran (région `aria-label="Forge"`) ; la note grise (périmètre de la Forge) reste, alignée à droite. / EN: ⚠️ CHANGED - the "Forge" title (icon and word) is removed from the page (the selector tab above already says it); the region keeps its accessible name; the grey note stays. */}
      <p data-forge-note="" style={{ margin: "0 0 0.6rem", fontSize: "0.8rem", color: "#9a968a", textAlign: "right" }}>armes et armures : consultation et simulation locale (les mods simulés alimentent le score ; rien n'est modifié en jeu)</p>
      {/* FR : ⚠️ CHANGÉ (13/10/2026, v0.4.4) - les deux onglets en texte sont remplacés par les BOUTONS STYLISÉS (demande de l'utilisateur, après la validation de la 0.4.3) : « Collection » (archive de visuels v4) et « Inventaire » (bouton au format du sélecteur, option 2). Même rôle d'onglet et mêmes noms accessibles qu'avant. / EN: ⚠️ CHANGED - the two text tabs become the stylised buttons. */}
      {/* FR : ⚠️ AJOUT (14/10/2026, v0.4.9) - quand on arrive d'un bouton « Forge » : un retour à la vue d'origine ; elle est restée MONTÉE (cachée), donc la fenêtre Détails et tout le reste sont tels qu'on les a laissés. / EN: ⚠️ ADDED - back button when arriving from a "Forge" button; the origin view stayed mounted, so nothing is lost. */}
      {cible && onRetour && (
        <div data-retour-forge="" style={{ display: "flex", gap: "0.6rem", alignItems: "center", flexWrap: "wrap", margin: "0 0 0.6rem", fontSize: "0.8rem", color: "#9a968a" }}>
          {/* FR : ⚠️ CHANGÉ (30/10/2026, archive « boutons-action-final ») - « Retour à Build Analyzer » utilise le VISUEL de la charte (texte fixe « Retour à Build Analyzer ») ; pour les autres origines (Load-outs…), le bouton texte reste. / EN: ⚠️ CHANGED - charter artwork when returning to Build Analyzer. */}
          {LIBELLES_ORIGINE[cible.origine] === "Build Analyzer"
            ? <BoutonAction id="actions.retour-build-analyzer" libelle="Retour à Build Analyzer" onClick={onRetour} hauteur="2.5rem" donnees={{ "retour-bandeau": true }} />
            : <BoutonEquerre taille="compacte" onClick={onRetour}   /* ⚠️ CHANGÉ (16/12/2026, lot B, B11-forge, règle 2) - bouton texte → BoutonEquerre (attributs conservés, style géré par la charte). / EN: text button → BoutonEquerre. */>← Retour à {LIBELLES_ORIGINE[cible.origine]}</BoutonEquerre>}
          <span>Vous venez de la fenêtre « Détails » de « {cible.piece.nom} ».</span>
        </div>
      )}
      {/* FR : ⚠️ CHANGÉ (19/10/2026, retour de test de la 0.4.12 : « mettre les boutons Armes et Armures à droite du bouton Inventaire ; prévoir un séparateur entre les deux paires de boutons ; utiliser les logos présents dans Forge Armory app assets v5 ») - UNE SEULE BARRE : la paire Collection / Inventaire (boutons stylisés, inchangés), un SÉPARATEUR vertical, puis la paire ARMES / ARMURES (logos v5 `icones.armes` : l'épée, `icones.armures` : le bouclier, entourés comme les boutons du sélécteur) qui AIGUILLE la vue ET la partie : Armes → vue active avec objets armes ; Armures → idem armures. L'état reste PAR vue (comportement conservé : rien ne se recharge quand on change). ⚠️ CORRIGÉ (21/10/2026, régression signalée par l'utilisateur : les anciens boutons « pills » des panneaux n'avaient PAS été retirés — chaque partie apparaissait DEUX FOIS) : la barre est le SEUL sélecteur de la partie ; les attributs `data-objet` / `data-objet-collection` des pills ont été RETIRÉS des panneaux, le bouton logo porte `data-objet-logo` (les tests UI cliquent ces boutons). / EN: FIXED - the bar is the ONLY part selector; the pills' attributes are removed from the panels; the logo button carries `data-objet-logo`. */}
      {/* FR : ⚠️ CHANGÉ (24/12/2026, ergonomie lot C2, C2-3) - deux groupes Où × Quoi ; Souhaits rejoint Où, et Optimisation reste seul à droite jusqu'à C2-9b sans être mémorisé. / EN: ⚠️ CHANGED - two Where × What groups; Wishlist joins Where, and Optimization stays alone on the right until C2-9b without being memorized. */}
      <div data-barre-forge="" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "0.5rem 0.75rem", marginBottom: "0.8rem" }}>
        <div role="tablist" aria-label="Où chercher" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "0.5rem" }}>
          <span data-groupe-forge="ou" style={{ fontSize: "0.75rem", color: "#9a968a" }}>Où</span>
          <BoutonSousMenu identifiant="collection" libelle="Collection" actif={!optimiseurOuvert && ou === "collection"} hauteur={HAUTEUR_BOUTONS_BARRE} onClick={() => choisirOu("collection")} />
          <BoutonSousMenu identifiant="inventaire" libelle="Inventaire" actif={!optimiseurOuvert && ou === "inventaire"} hauteur={HAUTEUR_BOUTONS_BARRE} onClick={() => choisirOu("inventaire")} />
          <BoutonSousMenu identifiant="souhaits" libelle="Souhaits" actif={!optimiseurOuvert && ou === "souhaits"} hauteur={HAUTEUR_BOUTONS_BARRE} onClick={() => choisirOu("souhaits")} />
        </div>
        <span aria-hidden="true" data-separateur-forge="" style={{ alignSelf: "stretch", width: "1px", background: "#3a3f4b", margin: "0.15rem 0.1rem" }} />
        <div role="tablist" aria-label="Quoi chercher" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "0.5rem" }}>
          <span data-groupe-forge="quoi" style={{ fontSize: "0.75rem", color: "#9a968a" }}>Quoi</span>
          <BoutonSousMenu identifiant="armes" objetLogo="armes" libelle="Armes" actif={!optimiseurOuvert && quoiAffiche === "armes"} hauteur={HAUTEUR_BOUTONS_BARRE} onClick={() => choisirQuoi("armes")} />
          <BoutonSousMenu identifiant="armures" objetLogo="armures" libelle="Armures" actif={!optimiseurOuvert && ou !== "souhaits" && quoi === "armures"} hauteur={HAUTEUR_BOUTONS_BARRE} desactive={ou === "souhaits"} raison="Les Souhaits ne contiennent que des armes." onClick={() => choisirQuoi("armures")} />
        </div>
        <span aria-hidden="true" data-separateur-forge="" style={{ alignSelf: "stretch", width: "1px", background: "#3a3f4b", margin: "0.15rem 0.1rem" }} />
        <div data-optimisation-forge="" style={{ display: "flex", alignItems: "center" }}>
          <BoutonSousMenu identifiant="optimisation" objetLogo="optimiseur" actif={optimiseurOuvert} libelle="Optimisation : optimiseur de statistiques d'armure" hauteur={HAUTEUR_BOUTONS_BARRE} onClick={ouvrirOptimiseur} />
        </div>
      </div>
      {/* FR : ⚠️ CORRIGÉ (21/10/2026, régression signalée par l'utilisateur sur le zip de main) - la barre unique du 19/10 AVAIT AJOUTÉ les boutons logo Armes/Armures SANS RETIRER les anciens boutons « pills » des panneaux : chaque partie apparaissait DEUX FOIS (les pills, entourés en rouge sur la capture de l'utilisateur). Les pills sont RETIRÉS des deux panneaux ; le choix de la partie se fait UNIQUEMENT par les boutons logo de la barre (`data-objet-logo`, à droite du séparateur). Les tests qui cliquaient les pills (`data-objet` / `data-objet-collection`) cliquent maintenant les boutons logo. / EN: FIXED - the pills are removed from both panels; the part is chosen only by the logo buttons in the bar. */}
      {/* FR : ⚠️f AJOUT (02/12/2026, TODO §29, spec VALIDÉE) - la vue « Souhaits » : liste d'armes recherchées classée par catégorie, badges de rapprochement (§3.6), export/import JSON. Le bouton d'export INFOGRAPHIQUE (JPEG/PNG/PDF) suivra au lot 4. / EN: the "Souhaits" view. */}
      <div role="tabpanel" aria-label="Souhaits" hidden={optimiseurOuvert || ou !== "souhaits"}>
        <Souhaits membership={membership} db={db} dbEn={dbEn} />   {/* ⚠️ AJOUT (26/12/2026, C2-5b, décision 6) : base anglaise transmise pour la recherche par nom anglais (différence (c)). / EN: ⚠️ ADDED - EN base passed for English-name search. */}
      </div>
<div role="tabpanel" aria-label="Collection" hidden={optimiseurOuvert || ou !== "collection"}>
        <div hidden={quoi !== "armes"}>
          <CollectionArmes db={db} dbEn={dbEn} membership={membership} onLireLore={onLireLore} demandeRecherche={demandeRechercheEcran ? { texte: demandeRechercheEcran.texte, reglages: demandeRechercheEcran.reglages as ReglagesArmes, demande: demandeRechercheEcran.demande } : undefined} />
        </div>
        {collectionArmuresMontee && (
          <div hidden={quoi !== "armures"}>
            <CollectionArmures db={db} membership={membership} onLireLore={onLireLore} demandeRecherche={demandeRechercheEcran ? { texte: demandeRechercheEcran.texte, reglages: demandeRechercheEcran.reglages as ReglagesArmures, demande: demandeRechercheEcran.demande } : undefined} />
          </div>
        )}
      </div>
      {/* FR : ⚠️ CHANGÉ (13/10/2026, v0.4.6) - la vue Inventaire existe : tes armes possédées, leur roll réel et la simulation locale des perks et du mod (voir `InventaireArmes.tsx`). Le panneau reste MONTÉ (caché quand on est sur « Collection ») : l'inventaire chargé, la recherche et la fenêtre ouverte ne sont pas perdus en changeant de vue. / EN: ⚠️ CHANGED - the Inventory view now exists. */}
      <div role="tabpanel" aria-label="Inventaire" hidden={ou !== "inventaire" && !optimiseurOuvert}>
        <div hidden={optimiseurOuvert || quoi !== "armes"}>
          <InventaireArmes db={db} dbEn={dbEn} membership={membership} cible={cibleArmure ? null : cible} onAjouterAuBuild={onAjouterAuBuild} idsDansBuild={idsDansBuild} onRetour={onRetour} libelleRetour={cible ? LIBELLES_ORIGINE[cible.origine] : undefined} onLireLore={onLireLore} actif={ou === "inventaire" && !optimiseurOuvert && quoi === "armes"} filtreSimuleesDemande={demandeVoirSimulations?.demande} demandeRecherche={demandeRechercheEcran ? { texte: demandeRechercheEcran.texte, reglages: demandeRechercheEcran.reglages as ReglagesArmes, demande: demandeRechercheEcran.demande } : undefined} />   {/* ⚠️ AJOUT (12/12/2026, A4) : chargement auto quand la partie est active ; A6 : filtre des simulées */}
        </div>
        {armuresMontees && (
          <div hidden={!optimiseurOuvert && quoi !== "armures"}>
            <InventaireArmures db={db} membership={membership} cible={cibleArmure ? cible : null} onRetour={onRetour} libelleRetour={cible ? LIBELLES_ORIGINE[cible.origine] : undefined} onLireLore={onLireLore} prismatiqueDuBuild={prismatiqueDuBuild} classeDuBuild={classeDuBuild} onAjouterAuBuild={onAjouterAuBuild} idsDansBuild={idsDansBuild} vueOptimiseur={optimiseurOuvert} actif={ou === "inventaire" && !optimiseurOuvert && quoi === "armures"} filtreSimuleesDemande={demandeVoirSimulations?.demande} demandeRecherche={demandeRechercheEcran ? { texte: demandeRechercheEcran.texte, reglages: demandeRechercheEcran.reglages as ReglagesArmures, demande: demandeRechercheEcran.demande } : undefined} />   {/* ⚠️ AJOUT (12/12/2026, A4) : chargement auto — PAS pour l'optimiseur ; A6 : filtre des simulées */}
          </div>
        )}
      </div>
    </div>
  );
}
