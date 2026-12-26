// FR : ⚠️ AJOUT (30/10/2026, demande de l'utilisateur : « les pop-up de détails qui sont dans le Build Analyzer et Forge devraient être identiques et montrer les mêmes infos aux mêmes endroits ») - LA FENÊTRE DE DÉTAILS UNIQUE d'une arme ou d'une armure : utilisée par l'Inventaire / le Coffre et Mon Build (Build Analyzer) ET par les Forges des armes et des armures. Avant : QUATRE copies différentes (deux dans Build Analyzer, deux dans la Forge) qui ne montraient ni les mêmes informations ni aux mêmes endroits. ORDRE UNIQUE : (1) titre (icône des armes façonnées, nom, saison, icônes de l'objet) et croix ; (2) « Lire le Lore » sous la croix, justifié à droite ; (3) ligne descriptive (type, classe, rareté, lieu, équipée, ensemble) puis la SOURCE ; (4) ensemble et bonus de set (armure) OU particularité d'origine (arme) ; (5) ligne d'actions : « Retour à … », « Mettre dans Mon Build », « Forge : choisir… » ; (6) explication de la simulation ; (7) le corps : simulation des perks (arme) ou des mods (armure) puis, pour l'armure, les emplacements fixes. Les boutons d'ACTION utilisent les visuels de la charte (`BoutonAction`). Rien n'est modifié en jeu.
// EN: ⚠️ ADDED - THE single details window of a weapon or armor piece, used by Build Analyzer (Inventory, My Build) AND the Forge: same information, same places.
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useDialogueClavier } from "../lib/useDialogueClavier";   // ⚠️ AJOUT (12/12/2026, ergonomie lot A, A8) : clavier de la fenêtre (Échap, boucle Tab, focus). / EN: window keyboard handling.
import { useVueVisible } from "./VueVisible";   // FR : ⚠️ CORRIGÉ (23/12/2026, BUG-FENETRE-VUE-CACHEE) - visibilité de la vue propriétaire. / EN: owner-view visibility.
import type { Database } from "sql.js";
import type { DestinyMembership } from "../lib/bungie/api";   // ⚠️ AJOUT (03/11/2026, mods-phase-2)
import type { GearPiece } from "../types/build";
import BoutonLireLore from "./BoutonLireLore";
import BoutonAction from "./BoutonAction";
import AppliquerEnJeu from "./AppliquerEnJeu";   // ⚠️ AJOUT (03/11/2026, mods-phase-2, retour utilisateur) : bouton « Appliquer en jeu » (armures, variante A) dans la fenêtre Détails
import BoutonEquerre from "./charte/BoutonEquerre";   // ⚠️ AJOUT (15/12/2026, lot B, B1.2) : « ★ Ajouter aux Souhaits » en bouton à équerres. / EN: corner button.
import BoutonTransfert from "./BoutonTransfert";   // ⚠️ AJOUT (26/12/2026, ergonomie lot C2, C2-6a, spec §2.6) : « Transférer vers » dans la fenêtre (même composant que Mon Inventaire, Article II : écriture existante déplacée). / EN: ⚠️ ADDED - "Transfer to" in the window (same component as My Inventory, Article II: existing write moved).
import MessageDefaut from "./MessageDefaut";   // ⚠️ AJOUT (26/12/2026, C2-6a) : bandeau d'échec du transfert (même <MessageDefaut> que Mon Inventaire). / EN: transfer failure banner (same <MessageDefaut> as My Inventory).
import { useTransfert } from "../lib/useTransfert";   // ⚠️ AJOUT (26/12/2026, C2-6a) : logique de transfert partagée. / EN: shared transfer logic.
import type { Lieu } from "../lib/bungie/deplacer";   // ⚠️ AJOUT (26/12/2026, C2-6a) : type du lieu final. / EN: final-location type.
// ⚠️ CHANGÉ (15/12/2026, lot B, B1.2, revue #91) : commentaire mods-phase-2 remis sur l'import AppliquerEnJeu (sa ligne d'origine). / EN: comment restored to its original line.
import IconeSaison from "./IconeSaison";
import IconeTitreFaconnee from "./IconeTitreFaconnee";
import IconesArme from "./IconesArme";
import IconeSlotArmure from "./icones/IconeSlotArmure";
import ColonnesPerks, { ColonneAffichee } from "./ColonnesPerks";
import InfobullePerk from "./InfobullePerk";   // FR : ⚠️ AJOUT (19/12/2026, lot C1, C1-3a) : infobulle de perk sur les puces de mods d'armure (spec §2.2 endroit 8). / EN: perk tooltip on armor mod chips (spec §2.2 place 8).
import SimulationModsArmure from "./SimulationModsArmure";
import StatsArme from "./StatsArme";   // ⚠️ AJOUT (30/11/2026, draft-stats-arme, lot 1) : bloc « Statistiques » des vraies stats du jeu (composant 304), branche arme
import { LigneCreditClarity, type PerkAffichee } from "./DescriptionClarity";   // ⚠️ CHANGÉ (19/12/2026, lot C1, C1-1) : la section « Community Research — Clarity » est retirée (spec §2.3), remplacée par la ligne de crédit ; les chiffres Clarity sont dans l'infobulle de chaque perk
import { surlignerVerbesConnus } from "./RenduTextePerk";
import { obtenirBonusSet, obtenirOptionsToutesColonnes, obtenirSource, obtenirIconesPerksArme } from "../lib/manifest/doctrine";
import { ajouterSouhait, listerSouhaits, memesPerks, perksEquipéesParColonne, type CategorieArme } from "../lib/souhaits/stockage";   // FR : AJOUT (02/12/2026, TODO §29, lot 3 partie 2, spec VALIDÉE) - bouton Souhaits.
import type { OptionSocket } from "../lib/manifest/doctrine";
import { ordonnerColonnesPourAffichage } from "../lib/manifest/colonnesArme";
import { apparierPerksAmeliores, typeEstAmeliore, OptionJumelee } from "../lib/manifest/perksAmeliores";
import { colonnesArmure, diagnosticArmure, statsSimulees, regrouperColonnesArmure } from "../lib/forge/armure";
import type { ColonneArmure, PlugArmure, GroupeColonneArmure } from "../lib/forge/armure";
import { choisir, retirerColonne, reinitialiserArme, nbColonnesSimulees, estLeRollReel, armeEstAmelioree, choixEffectif, Simulations } from "../lib/forge/simulation";
import { apercuDeltaPlug, nomStatArme, plugsEffectifsArme } from "../lib/forge/statsArme";   // ⚠️ AJOUT (30/11/2026, draft-stats-arme, lot 2) : aperçu au survol de l'écart apporté par une perk
import { useSimulations, mettreAJourSimulations } from "../lib/forge/storeSimulations";
import { appliquerChangements, estGereeParSimulation } from "../lib/forge/energieMods";
import { estFaconnee } from "../lib/forge/faconnee";
import { obtenirDiagnosticPlugsExemplaire } from "../lib/forge/diagnosticPlugs";
import { couleurRarete } from "../lib/forge/stylesListes";
import { LIBELLES_SLOT as LIBELLES_SLOT_ARMURE } from "../data/libellesUI";

const SLOTS_ARME = ["cinetique", "energie", "lourde"];
const LIBELLES_SLOT: Record<string, string> = { ...LIBELLES_SLOT_ARMURE, cinetique: "Cinétique", energie: "Énergétique", lourde: "Lourde" };
const CLASSES: Record<string, string> = { titan: "Titan", chasseur: "Chasseur", arcaniste: "Arcaniste" };
const LIEUX: Record<string, string> = { titan: "Titan", chasseur: "Chasseur", arcaniste: "Arcaniste", coffre: "Coffre", courrier: "Courrier" };
// ⚠️ CHANGÉ (16/12/2026, lot B, B11-analyseur, revue #101) - taille forcée retirée du style inline du BoutonEquerre (la charte .fa-eq fixe min-height/padding/bras ; on garde seulement le placement). / EN: forced sizing removed from the BoutonEquerre inline style (charter .fa-eq owns min-height/padding/arms; layout only kept).
const styleAction = { display: "inline-flex", alignItems: "center", justifyContent: "center", gap: "0.3rem" } as const;

export interface PropsFenetreDetails {
  db: Database | null;
  piece: GearPiece;
  onFermer: () => void;
  /** FR : « Lire le Lore » : affiché seulement si l'objet a un Lore. */
  onLireLore?: (itemHash: number, nomObjet: string) => void;
  /** FR : bouton « Forge : choisir… » (Build Analyzer seulement : dans la Forge on y est déjà). */
  onOuvrirForge?: (piece: GearPiece) => void;
  /** FR : « Retour à … » : seulement quand on est arrivé par un bouton « Forge ». */
  onRetour?: () => void;
  libelleRetour?: string;
  /** FR : « Mettre dans Mon Build » ; `dejaDansBuild` : la pièce y est déjà (Mon Build, ou ajoutée à l'instant). */
  onAjouterAuBuild?: (piece: GearPiece) => void;
  dejaDansBuild?: boolean;
  /** FR : ⚠️ AJOUT (03/11/2026, mods-phase-2, retour utilisateur : bouton « Appliquer en jeu » dans la pop-up Détails, peu importe d'où elle est ouverte) - le compte Bungie connecté : sans lui, pas d'écriture en jeu (le bouton n'apparaît pas). / EN: the signed-in Bungie account; without it, no in-game write (no button). */
  membership?: DestinyMembership | null;
  /** FR : ⚠️ AJOUT (03/11/2026, mods-phase-2) - re-lecture après un succès complet (la Forge y recharge son inventaire ; absent ailleurs : le message invite à recharger). / EN: reload after full success. */
  onAppliqueEnJeu?: () => void;
  /** FR : ⚠️ AJOUT (30/11/2026, draft-stats-arme, lot 3) - perks recherchées (clés normalisées) : surlignées dans les colonnes quand la fenêtre est ouverte depuis un résultat de recherche. / EN: searched perks: highlighted in the columns. */
  perksSurlignees?: string[];
}

export default function FenetreDetailsPiece({ db, piece: ouverte, onFermer, onLireLore, onOuvrirForge, onRetour, libelleRetour = "la vue d'origine", onAjouterAuBuild, dejaDansBuild = false, membership = null, onAppliqueEnJeu, perksSurlignees }: PropsFenetreDetails) {
  const estArme = SLOTS_ARME.includes(ouverte.slot as string);
  const simulations = useSimulations();
  const appliquer = (transformation: (s: Simulations) => Simulations) => mettreAJourSimulations(transformation);
  const instance = ouverte.itemInstanceId;
  const [messageBuild, setMessageBuild] = useState<string | null>(null);
  const [ajoutee, setAjoutee] = useState(false);
  const [diagnostic, setDiagnostic] = useState<string | null>(null);
  const [voirInutiles, setVoirInutiles] = useState(false);
  const [voirCosmetiques, setVoirCosmetiques] = useState(false);
  // FR : ⚠️ CHANGÉ (12/12/2026, ergonomie lot A, A8) - l'ancien écouteur window « Escape » est RETIRÉ : `useDialogueClavier` gère Échap (pile de fenêtres) + Tab/Shift+Tab + focus, sur la boîte `role="dialog"`. / EN: the old window "Escape" listener is REMOVED: `useDialogueClavier` handles Escape + Tab cycling + focus on the `role="dialog"` box.
  const refBoite = useRef<HTMLDivElement>(null);
  // FR : ⚠️ CORRIGÉ (23/12/2026, BUG-FENETRE-VUE-CACHEE) - une vue masquée désactive le clavier de sa fenêtre, sans changer son état ni la démonter. / EN: a hidden view disables its window's keyboard handling without changing its state or unmounting it.
  const visible = useVueVisible();
  useDialogueClavier(refBoite, onFermer, visible);

  // ---------- ARME ----------
  const faconnee = estArme && estFaconnee(db, ouverte.perkHashes);
  const colonnesAffichees = useMemo((): ColonneAffichee[] => {
    if (!db || !estArme) return [];
    const colonnes = ordonnerColonnesPourAffichage(obtenirOptionsToutesColonnes(db, ouverte.itemHash, ouverte.perkHashes, { inclureMasquees: voirInutiles, toutesSources: faconnee, equipesParColonne: ouverte.perksParColonne }));
    return colonnes.map((col) => ({ col, items: col.masquee ? col.options.map((option): OptionJumelee<OptionSocket> => ({ option })) : apparierPerksAmeliores(col.options, (o) => typeEstAmeliore(db, o.hash)) }));
  }, [db, ouverte, voirInutiles, faconnee, estArme]);
  const armeAmelioree = armeEstAmelioree(colonnesAffichees.filter((c) => !c.col.masquee).map((c) => c.items));
  const simulesArme = instance ? simulations.armes[instance] : undefined;
  // FR : ⚠️ AJOUT (30/11/2026, draft-stats-arme, lot 4) - les perks affichées (base + version améliorée, dédoublonnées par hash) ; ⚠️ CHANGÉ (19/12/2026, lot C1, C1-1) : elles servent à la LIGNE DE CRÉDIT Clarity (condition : Clarity connaît au moins un perk de l'arme), plus à une section.
  const perksPourClarity = useMemo<PerkAffichee[]>(() => {
    const vus = new Set<number>();
    const liste: PerkAffichee[] = [];
    for (const c of colonnesAffichees) {
      for (const item of c.items) {
        for (const opt of [item.option, item.ameliore]) {
          if (!opt || vus.has(opt.hash)) continue;
          vus.add(opt.hash);
          liste.push({ hash: opt.hash, nom: opt.nom });
        }
      }
    }
    return liste;
  }, [colonnesAffichees]);
  function choisirPerk(socketIndex: number, item: OptionJumelee<OptionSocket>) {
    if (!instance) return;
    if (estLeRollReel(item) || simulesArme?.[socketIndex]?.choisi === item.option.hash) appliquer((s) => retirerColonne(s, instance, socketIndex));
    else appliquer((s) => choisir(s, instance, socketIndex, { choisi: item.option.hash, effectif: choixEffectif(item, armeAmelioree) }));
  }
  // FR : ⚠️ AJOUT (30/11/2026, draft-stats-arme, lot 2, point 3 de la spec) - aperçu au SURVOL d'une perk (avant de la choisir) : l'écart sur les stats qu'elle apporterait, ex. « Portée +10, Stabilité −5 » (calcul pur `apercuDeltaPlug`, sur le roll actuel + la simulation en cours). / EN: hover preview of the stat delta a perk would bring.
  const apercuDelta = (socketIndex: number, item: OptionJumelee<OptionSocket>): string | null => {
    if (!db) return null;
    const actuel = ouverte.perksParColonne?.find((p) => p.socketIndex === socketIndex)?.hash;
    const effectif = choixEffectif(item, armeAmelioree);
    if (actuel === effectif) return null;
    const delta = apercuDeltaPlug(db, ouverte.itemHash, plugsEffectifsArme(ouverte, simulesArme), actuel, effectif);
    const textes = Object.entries(delta).filter(([, d]) => d !== 0).map(([h, d]) => `${nomStatArme(db, Number(h))} ${d > 0 ? "+" : "−"}${Math.abs(d)}`);
    return textes.length > 0 ? `Si choisi : ${textes.join(", ")}` : null;
  };

  // ---------- ARMURE ----------
  const choixOuverte = instance ? simulations.armures?.[instance] : undefined;
  const colonnes = useMemo(() => (db && !estArme ? colonnesArmure(db, ouverte, voirCosmetiques) : []), [db, ouverte, voirCosmetiques, estArme]);
  const stats = useMemo(() => (db && !estArme ? statsSimulees(db, ouverte, choixOuverte) : null), [db, ouverte, choixOuverte, estArme]);
  function choisirPlug(col: ColonneArmure, plug: PlugArmure) {
    if (!instance || !col.modifiable) return;
    if (plug.hash === col.equipe.hash || choixOuverte?.[col.socketIndex]?.choisi === plug.hash) appliquer((s) => retirerColonne(s, instance, col.socketIndex, "armures"));
    else appliquer((s) => choisir(s, instance, col.socketIndex, { choisi: plug.hash, effectif: plug.hash }, "armures"));
  }
  function choisirPlugGroupe(groupe: GroupeColonneArmure, plug: PlugArmure) {
    const cible = groupe.colonnes.find((c) => choixOuverte?.[c.socketIndex]?.choisi !== plug.hash) ?? groupe.colonnes[0];
    choisirPlug(cible, plug);
  }

  // ---------- informations communes ----------
  const set = !estArme && db ? obtenirBonusSet(db, ouverte.itemHash) : null;
  const origine = estArme && db ? obtenirIconesPerksArme(db, ouverte.perkHashes, 5).origine : undefined;
  const source = db ? obtenirSource(db, ouverte.itemHash) : undefined;
  const meta = estArme
    ? [ouverte.typeArme, ouverte.rarete, LIEUX[ouverte.origine ?? ""], ouverte.equipe ? "équipée" : ""]
    : [LIBELLES_SLOT[ouverte.slot as string], ouverte.classeRequise ? CLASSES[ouverte.classeRequise] : "", ouverte.isExotic ? "Exotique" : ouverte.rarete, LIEUX[ouverte.origine ?? ""], ouverte.equipe ? "équipée" : "", set ? `ensemble « ${set.nomSet} »` : ""];
  const dansBuild = dejaDansBuild || ajoutee;
  const nbSimArme = instance ? nbColonnesSimulees(simulations, instance) : 0;
  // FR : ⚠️ AJOUT (02/12/2026, TODO §29, lot 3 partie 2, spec §6.3 VALIDÉE) - bouton « ★ Ajouter aux Souhaits » : toute ARME (possédée OU modèle de la Collection). Préremplit les perks visées avec le ROLL ÉQUIPÉ de l'exemplaire inspecté ; modèle non possédé → souhait vide, perks réglées dans l'onglet. Déjà souhaité → le bouton MET À JOUR le roll visé. / EN: the add-to-Souhaits button; prefills the target roll.
  const [messageSouhait, setMessageSouhait] = useState<string | null>(null);
  // FR : CHANGÉ (02/12/2026, retour d'aperçu) - la vérif de doublon est PAR ROLL : la même arme peut être souhaitée avec PLUSIEURS rolls (PvP + PvE) ; seul le même modèle + le même roll est déjà là.
  function rollSouhaitable(): Record<number, number> {
    const perks: Record<number, number> = {};
    for (const c of colonnesAffichees) {
      if (c.col.masquee) continue;
      const item = c.items.find((i) => i.option.equipeEnJeu || i.ameliore?.equipeEnJeu);
      if (!item) continue;
      perks[c.col.socketIndex] = item.ameliore?.equipeEnJeu ? item.ameliore.hash : item.option.hash;
    }
    if (Object.keys(perks).length === 0) Object.assign(perks, perksEquipéesParColonne(ouverte));
    return perks;
  }
  const rollActuel = rollSouhaitable();
  const memeRollDejaSouhaite = listerSouhaits().some((x) => x.hashArme === ouverte.itemHash && memesPerks(x.perksVisées, rollActuel));
  const armeDejaSouhaiteeAutreRoll = !memeRollDejaSouhaite && listerSouhaits().some((x) => x.hashArme === ouverte.itemHash);
  function gererAjouterSouhait() {
    // FR : ⚠️ CORRIGÉ (02/12/2026, 5e retour d'aperçu : « il reste des numéros hash — j'ai l'impression qu'il s'agit de perks cosmétiques ») - le roll équipé est capturé PAR LES COLONNES UTILES DU MODÈLE (colonnesAffichees, déjà calculées par la fenêtre) : les prises COSMÉTIQUES / ORNEMENT (masquées, ex. teintes) ne sont plus copiées dans le souhait — elles ne résolvent aucune icône et s'affichaient en « perk 12345 ». La version AMÉLIORÉE équipée est visée par SON hash. Repli : sans Manifest (colonnesAffichees vide), le roll complet.
    const perks = rollSouhaitable();
    const r = ajouterSouhait({ hashArme: ouverte.itemHash, nomArme: ouverte.nom ?? `arme ${ouverte.itemHash}`, categorie: ouverte.slot as CategorieArme, perksVisées: perks });   // FR : doublon PAR ROLL (02/12) : un roll différent de la même arme crée un NOUVEAU souhait.
    setMessageSouhait(r.ok ? `\u2705 « ${ouverte.nom} » ajouté aux Souhaits${Object.keys(perks).length > 0 ? " — le roll équipé sert de perks visées (modifiable dans l'onglet Souhaits)" : " — les perks visées se règlent dans l'onglet Souhaits"}.` : `\u26a0\ufe0f ${r.erreur}`);
  }

  const fermer = () => { setDiagnostic(null); setMessageBuild(null); onFermer(); };

  // FR : ⚠️ AJOUT (26/12/2026, ergonomie lot C2, C2-6a, spec §2.6, case 22) - « Transférer vers » dans la fenêtre Détails : même composant `BoutonTransfert`, même liste de destinations, même appel `deplacerObjet`, même confirmation (Article II : aucune écriture nouvelle). La logique vient du hook partagé `useTransfert`. Après un transfert dont on connaît le lieu final, la fenêtre continue de montrer le MÊME objet avec son nouvel emplacement (`pieceAJour`) : `BoutonTransfert` propose alors les bonnes destinations. La relecture de l'inventaire se fait par `marquerPerime` (partage) ; sans partage, `onAppliqueEnJeu?.()` recharge chez les appelants qui le fournissent. / EN: ⚠️ ADDED - "Transfer to" in the Details window: same `BoutonTransfert`, same destinations, same `deplacerObjet` call, same confirmation (Article II). Shared `useTransfert` hook. After a transfer with a known final location, the window keeps showing the SAME object with its new location (`pieceAJour`); re-read via `marquerPerime` (shared), else `onAppliqueEnJeu?.()`.
  const [origineLocale, setOrigineLocale] = useState<Lieu | null>(null);
  // FR : ⚠️ CORRIGÉ (26/12/2026, C2-6a, relecture PR #153) - `onLieuFinal` (appelé à chaque lieuFinal, AVEC ou sans partage — dans l'appli réelle le partage est toujours là) met à jour l'origine locale de la fenêtre ; `onAppliqueEnJeu?.()` reste SANS partage seulement, pour ne pas relire deux fois (le partage relit déjà par `marquerPerime`). / EN: ⚠️ FIXED - `onLieuFinal` (called on every final location, with or without shared inventory) updates the window's local origin; `onAppliqueEnJeu?.()` stays without-sharing only, to avoid a double re-read.
  const { transfertEnCours, messageTransfert, transferer, setMessageTransfert } = useTransfert(membership, {
    onLieuFinal: (id, lieu) => { if (id === ouverte.itemInstanceId) setOrigineLocale(lieu); },
    onLieuFinalLocal: () => { onAppliqueEnJeu?.(); },
  });
  // FR : ⚠️ AJOUT (26/12/2026, C2-6a, relecture PR #153) - la fenêtre change d'objet : l'origine locale repart à zéro. / EN: the window shows another object: the local origin resets.
  useEffect(() => { setOrigineLocale(null); }, [ouverte.itemInstanceId]);
  const pieceAJour = useMemo<GearPiece>(() => (origineLocale ? { ...ouverte, origine: origineLocale, equipe: false } : ouverte), [ouverte, origineLocale]);

  // FR : ⚠️ CORRIGÉ (23/12/2026, BUG-FENETRE-VUE-CACHEE) - le portail reste monté dans document.body mais son fond est masqué avec la vue ; tout le reste du style est inchangé. / EN: the portal stays mounted in document.body but its backdrop is hidden with the view; all other styling is unchanged.
  const contenu = (
    <div data-fenetre-details="" onClick={fermer} style={{ position: "fixed", inset: 0, background: "rgba(13,15,20,0.6)", display: visible ? "flex" : "none", alignItems: "center", justifyContent: "center", zIndex: 1000 }}>
      <div ref={refBoite} role="dialog" aria-modal="true" aria-label={estArme ? `Simulation des perks de ${ouverte.nom}` : `Simulation des mods de ${ouverte.nom}`} onClick={(e) => e.stopPropagation()} style={{ background: "#12151c", border: `1px solid ${couleurRarete(ouverte)}`, borderRadius: 10, padding: "1rem", width: "min(52rem, 94vw)", maxHeight: "88vh", overflowY: "auto", color: "var(--fa-texte)", boxShadow: "0 8px 30px rgba(0,0,0,0.5)" }}>
        {/* (1) titre et croix */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem" }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem", flexWrap: "wrap" }}>
            {faconnee && <IconeTitreFaconnee taille={18} />}
            <strong style={{ fontSize: "1rem" }}>{ouverte.nom}</strong>
            <IconeSaison db={db} itemHash={ouverte.itemHash} />
            {estArme
              ? <span data-icones-fenetre="" style={{ display: "inline-flex", alignItems: "center" }}><IconesArme db={db} itemHash={ouverte.itemHash} type={ouverte.typeArme} slot={ouverte.slot as string} tailleType={35} taille={16} texteAccessible={[ouverte.typeArme, LIBELLES_SLOT[ouverte.slot as string], ouverte.elementArme].filter(Boolean).join(", ")} /></span>
              : <IconeSlotArmure slot={ouverte.slot as never} taille={18} />}
          </span>
          {/* FR : ⚠️ CHANGÉ - croix → bouton charte « Fermer » (`actions.fermer`) ; mêmes nom accessible et infobulle. / EN: cross → charter "Close" button; same accessible name and tooltip. */}
          <BoutonAction id="actions.fermer" libelle="Fermer" title="Fermer (Échap)" onClick={fermer} hauteur="2.5rem" />
        </div>
        {/* (2) « Lire le Lore » */}
        {onLireLore && <BoutonLireLore db={db} itemHash={ouverte.itemHash} nomObjet={ouverte.nom ?? ""} onLireLore={onLireLore} />}
        {/* (3) description puis source */}
        <p data-meta-fenetre="" style={{ fontSize: "0.75rem", color: "#9a968a", margin: "0.2rem 0 0" }}>{meta.filter(Boolean).join(" · ")}</p>
        <p data-source-fenetre="" style={{ fontSize: "0.75rem", color: "#9a968a", margin: "0 0 0.5rem" }}>{source ?? "Source inconnue"}</p>
        {/* (4) set (armure) ou particularité d'origine (arme) */}
        {!estArme && (set ? (
          <div data-set-fenetre="" style={{ marginBottom: "0.8rem" }}>
            <strong style={{ fontSize: "0.8rem" }}>🛡️ Set « {set.nomSet} »</strong>
            {set.perks.map((p) => (
              <div key={p.requiredSetCount} style={{ marginTop: "0.4rem" }}>
                <div style={{ fontSize: "0.75rem", color: "#7aa2f7", display: "flex", alignItems: "center", gap: "0.3rem" }}>{p.icone && <img src={p.icone} alt="" width={16} height={16} style={{ borderRadius: 3 }} />}{p.requiredSetCount} pièces — {p.nom}</div>
                {p.description && <div style={{ fontSize: "0.75rem", color: "var(--fa-texte-2)", marginLeft: "0.3rem" }}>{surlignerVerbesConnus(p.description)}</div>}
              </div>
            ))}
          </div>
        ) : <p data-set-fenetre="" style={{ fontSize: "0.75rem", color: "#9a968a", margin: "0 0 0.6rem" }}>Cette armure ne fait partie d'aucun set.</p>)}
        {estArme && origine && (
          <div data-origine-fenetre="" style={{ marginBottom: "0.8rem" }}>
            <strong style={{ fontSize: "0.8rem", display: "inline-flex", alignItems: "center", gap: "0.3rem" }}>
              <img src={origine.icone} alt="" width={16} height={16} style={{ borderRadius: 3 }} />{origine.nom}
              <span style={{ color: "#9a968a", fontWeight: 400, fontSize: "0.75rem" }}>(particularité d'origine)</span>
            </strong>
            {origine.description && <div style={{ fontSize: "0.75rem", color: "var(--fa-texte-2)", marginTop: "0.2rem" }}>{origine.description}</div>}
          </div>
        )}
        {/* (5) actions */}
        {(onRetour || ((onAjouterAuBuild || dansBuild) && instance) || onOuvrirForge || membership) && (
          <div data-ligne-actions="" style={{ display: "flex", gap: "0.6rem", alignItems: "center", flexWrap: "wrap", margin: "0 0 0.6rem" }}>
            {onRetour && (libelleRetour === "Build Analyzer"
              ? <BoutonAction id="actions.retour-build-analyzer" libelle="Retour à Build Analyzer" onClick={() => { fermer(); onRetour(); }} hauteur="2.5rem" donnees={{ "retour-fenetre": true }} />
              : <BoutonEquerre data-retour-fenetre="" onClick={() => { fermer(); onRetour(); }} style={styleAction}>← Retour à {libelleRetour}</BoutonEquerre>)}  {/* ⚠️ CHANGÉ (16/12/2026, lot B, B11-analyseur) - bouton texte → BoutonEquerre (règle 2). / EN: text button → BoutonEquerre (rule 2). */}
            {(onAjouterAuBuild || dansBuild) && instance && (dansBuild
              ? <span data-mettre-dans-build="" data-deja="1" style={{ fontSize: "0.8rem", color: "#7fd88f" }}>✓ Déjà dans Mon Build</span>
              : <BoutonAction id="actions.mettre-dans-mon-build" libelle="Mettre dans Mon Build" onClick={() => { onAjouterAuBuild?.(ouverte); setAjoutee(true); setMessageBuild(`✅ « ${ouverte.nom} » est dans Mon Build : le score tient compte de votre simulation, en temps réel. Rien n'est équipé en jeu.`); }} hauteur="2.5rem" donnees={{ "mettre-dans-build": true }} />)}
            {estArme && (memeRollDejaSouhaite
              ? <span data-deja-souhaite='' style={{ fontSize: '0.8rem', color: '#7fd88f' }}>★ Déjà dans les Souhaits (ce roll)</span>
              : <BoutonAction
                  id={armeDejaSouhaiteeAutreRoll ? "actions.ajouter-roll-souhaits" : "actions.ajouter-souhaits"}
                  libelle={armeDejaSouhaiteeAutreRoll ? "Ajouter ce roll aux Souhaits" : "Ajouter aux Souhaits"}
                  onClick={gererAjouterSouhait}
                  hauteur="2.5rem"
                  title={armeDejaSouhaiteeAutreRoll ? 'Ajouter un AUTRE roll souhaité de cette arme (perks visées : le roll équipé de cet exemplaire)' : 'Ajouter cette arme à la liste de Souhaits (perks visées : le roll équipé de cet exemplaire)'}
                  donnees={{ "ajouter-souhait": true }}
                />)}
            {messageSouhait && <span data-message-souhait='' style={{ fontSize: '0.75rem', color: messageSouhait.startsWith('✅') ? '#7fd88f' : '#e0c080' }}>{messageSouhait}</span>}
            {/* ⚠️ 30/10/2026 : visuel de la charte pour l'ARMURE (`boutons-action.forgemods`) ; ⚠️ 02/11/2026 (pack v11) : l'ARME a elle aussi son visuel (`boutons-action.forgeperks`, 8e bouton) — le bouton texte « 🔨 … » est supprimé. Les deux à hauteur "2.5rem" = barre Forge. */}
            {onOuvrirForge && instance && (
              estArme
                ? <BoutonAction id="actions.forge-perks-arme" libelle="Forge : choisir les perks de cette arme" onClick={() => onOuvrirForge(ouverte)} hauteur="2.5rem" donnees={{ "ouvrir-forge": true }} />
                : <BoutonAction id="actions.forge-mods-armure" libelle="Forge : choisir les mods de cette armure" onClick={() => onOuvrirForge(ouverte)} hauteur="2.5rem" donnees={{ "ouvrir-forge": true }} />
            )}
            {/* FR : ⚠️ AJOUT (03/11/2026, mods-phase-2, retour utilisateur) puis ⚠️ CHANGÉ (variante B, décision utilisateur du 03/11 : le chantier s'étend aux perks d'armes) - bouton « Appliquer en jeu » DANS la fenêtre Détails, peu importe d'où elle est ouverte (Forge, Mon Inventaire/Coffre, Mon Build), pour une ARMURE (mods) comme pour une ARME (perks) possédée dont la simulation diffère du réel. / EN: shared "Apply in game" button in the details window, armor mods AND weapon perks (variant B). */}
            {/* ⚠️ CHANGÉ (15/12/2026, lot B, B1.2) : « Appliquer en jeu » passe EN DERNIER, précédé d'un séparateur (action en jeu, à part). / EN: "Apply in game" goes last, after a separator. */}
            <span className="fa-separateur" aria-hidden="true" />
            {/* FR : ⚠️ AJOUT (26/12/2026, C2-6a, décision 1) - « Transférer vers » APRÈS le séparateur, juste avant « Appliquer en jeu » (règle du lot B), en doré (`enJeu`) ; un seul transfert à la fois (`bloque`) ; le bouton se cache seul sans `itemInstanceId`/origine connue (objet de Collection) et n'est posé que si le compte est connecté. / EN: ⚠️ ADDED - "Transfer to" AFTER the separator, just before "Apply in game" (lot B rule), in gold (`enJeu`); one transfer at a time (`bloque`); the button hides itself without `itemInstanceId`/known origin (Collection item) and is only placed when signed in. */}
            {membership && <BoutonTransfert piece={pieceAJour} bloque={transfertEnCours !== null} onTransferer={transferer} enJeu />}
            <AppliquerEnJeu db={db} membership={membership} piece={ouverte} onSucces={onAppliqueEnJeu} />
            {messageBuild && <span data-message-build="" role="status" style={{ fontSize: "0.75rem", color: "#7fd88f" }}>{messageBuild}</span>}
          </div>
        )}
        {/* FR : ⚠️ AJOUT (26/12/2026, C2-6a) - bandeau du résultat du transfert DANS la fenêtre, sous la ligne d'actions : mêmes textes et même <MessageDefaut> que « Mon Inventaire ». / EN: ⚠️ ADDED - transfer result banner IN the window, under the action row: same texts and same <MessageDefaut> as "My Inventory". */}
        {messageTransfert && (
          messageTransfert.defaut && !messageTransfert.ok ? (
            <div role="status" data-message-transfert-details="" style={{ margin: "0 0 0.6rem" }}>
              <MessageDefaut code={messageTransfert.defaut.code} detail={messageTransfert.defaut.detail} valeurs={messageTransfert.defaut.valeurs} />
              <BoutonEquerre onClick={() => setMessageTransfert(null)} style={{ marginTop: "0.3rem" }}>✕ Fermer</BoutonEquerre>
            </div>
          ) : (
            <p role="status" data-message-transfert-details="" style={{ fontSize: "0.8rem", margin: "0 0 0.6rem", padding: "0.4rem 0.6rem", border: `1px solid ${messageTransfert.ok ? "#4a9e5c" : "#c08040"}`, borderRadius: 6, color: "var(--fa-texte)" }}>
              {messageTransfert.texte}{" "}
              <BoutonEquerre onClick={() => setMessageTransfert(null)} style={{ marginLeft: "0.3rem" }}>✕ Fermer</BoutonEquerre>
            </p>
          )
        )}
        {/* (6) et (7) corps */}
        {estArme ? (
          <>
            {/* ⚠️ AJOUT (30/11/2026, draft-stats-arme, lot 1) : le bloc « Statistiques » des vraies stats du jeu de l'arme (composant 304), avant la simulation des perks ; ⚠️ lot 2 : avec une simulation active, il affiche réel → simulé (±écart). */}
            <StatsArme db={db} piece={ouverte} simulation={simulesArme} />
            <p style={{ fontSize: "0.75rem", color: "#9a968a", margin: "0 0 0.4rem" }}>Simulation locale : rien n'est modifié dans le jeu. Cliquez une perk pour la simuler (une seule par colonne) ; cliquez le roll réel, ou de nouveau la perk simulée, pour revenir au roll réel de la colonne.</p>
            <div data-legende-niveaux="" style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem 0.9rem", alignItems: "center", fontSize: "0.75rem", color: "#9a968a", margin: "0 0 0.6rem" }}>
              <span><span style={{ color: "#7aa2f7" }}>✓</span> roll réel (équipé en jeu)</span>
              {ouverte.plugsDisponiblesParColonne !== undefined ? (
                <>
                  <span><span style={{ display: "inline-block", width: "1.6rem", height: "0.8rem", verticalAlign: "middle", border: "1px solid #b9bcc6", borderRadius: 999 }} /> disponible sur votre exemplaire, non sélectionné</span>
                  <span style={{ color: "#6b6860" }}>nom grisé : possible sur ce modèle, pas sur votre exemplaire</span>
                </>
              ) : <span style={{ color: "#e0c080" }}>disponibilité sur votre exemplaire : non lue (rechargez votre inventaire)</span>}
              <span><span style={{ display: "inline-block", width: "1.6rem", height: "0.8rem", verticalAlign: "middle", border: "1px solid #e8c547", background: "#2a2412", borderRadius: 999 }} /> simulé</span>
            </div>
            <div style={{ display: "flex", gap: "0.6rem", alignItems: "center", flexWrap: "wrap", marginBottom: "0.6rem" }}>
              <label style={{ fontSize: "0.8rem", display: "inline-flex", gap: "0.4rem", alignItems: "center" , minHeight: "1.5rem"}}><input style={{ }} type="checkbox" checked={voirInutiles} onChange={(e) => setVoirInutiles(e.target.checked)} /> Afficher les perks inutiles</label>
              <span data-nb-simulees={nbSimArme} style={{ fontSize: "0.78rem", color: "#e8c547" }}>{nbSimArme > 0 ? `${nbSimArme} colonne${nbSimArme > 1 ? "s" : ""} simulée${nbSimArme > 1 ? "s" : ""}` : "aucune simulation"}</span>
              <BoutonEquerre disabled={!instance || nbSimArme === 0} onClick={() => instance && appliquer((s) => reinitialiserArme(s, instance))} >↺ Revenir au roll réel</BoutonEquerre>  {/* ⚠️ CHANGÉ (16/12/2026, lot B, B11-analyseur) - bouton texte → BoutonEquerre (règle 2). / EN: text button → BoutonEquerre (rule 2). */}
            </div>
            {import.meta.env.DEV && db && (
              <div style={{ marginBottom: "0.6rem" }}>
                <button onClick={() => setDiagnostic(obtenirDiagnosticPlugsExemplaire(db, ouverte))} style={{ fontSize: "0.72rem" }}>🔍 Diagnostic des perks disponibles de cet exemplaire (à copier à Claude)</button>
                {diagnostic && <textarea readOnly value={diagnostic} onFocus={(e) => e.currentTarget.select()} rows={9} style={{ display: "block", width: "100%", marginTop: "0.4rem", fontSize: "0.7rem", background: "#0d0f14", color: "var(--fa-texte-2)", border: "1px solid #3a3f4b", borderRadius: 6, padding: "0.4rem" }} />}
              </div>
            )}
            {colonnesAffichees.length === 0 && <p style={{ fontSize: "0.75rem", color: "#9a968a", margin: 0 }}>Aucune option trouvée pour cette arme.</p>}
            {/* FR : ⚠️ CHANGÉ (19/12/2026, lot C1, C1-1) - plus de prop `texteClarity` (le `title` des puces est remplacé par l'infobulle de perk, spec §2.2 endroit 1). / EN: ⚠️ CHANGED - no more `texteClarity` prop (chips' `title` replaced by the perk tooltip). */}
            <ColonnesPerks colonnes={colonnesAffichees} simules={simulesArme} disponibles={ouverte.plugsDisponiblesParColonne} onChoisir={choisirPerk} onApercu={apercuDelta} perksSurlignees={perksSurlignees} />
            {/* FR : ⚠️ CHANGÉ (19/12/2026, lot C1, C1-1, spec §2.3) - la section « Community Research — Clarity » est RETIRÉE ; à sa place, la ligne de crédit (seulement si Clarity connaît au moins un perk de l'arme). / EN: ⚠️ CHANGED - the "Community Research — Clarity" section is REMOVED; in its place, the credit line (only when Clarity knows at least one perk of the weapon). */}
            <LigneCreditClarity perks={perksPourClarity} />
          </>
        ) : (
          <>
            <p style={{ fontSize: "0.75rem", color: "#9a968a", margin: "0 0 0.6rem" }}>Simulation locale : rien n'est modifié dans le jeu. Les emplacements <em>fixes</em> (archétype, amélioration, ensemble, exotique) ne se changent pas : ils sont listés plus bas, en lecture seule.</p>
            {ouverte.plugsDisponiblesParColonne === undefined && <p data-dispo-non-lue="" style={{ fontSize: "0.75rem", color: "#e0c080", margin: "0 0 0.6rem" }}>⚠️ La disponibilité des mods sur votre exemplaire n'a pas été lue (inventaire chargé avant la mise à jour) : rechargez votre inventaire dans Build Analyzer pour pouvoir en simuler.</p>}
            {instance && stats && db && (
              <SimulationModsArmure db={db} piece={ouverte} colonnes={colonnes} choix={choixOuverte} stats={stats} nbSimulees={nbColonnesSimulees(simulations, instance, "armures")} onChanger={(changements) => appliquer((s) => appliquerChangements(s, instance, colonnes, changements))} onReinitialiser={() => appliquer((s) => reinitialiserArme(s, instance, "armures"))} />
            )}
            <div style={{ display: "flex", gap: "0.6rem", alignItems: "center", flexWrap: "wrap", marginBottom: "0.6rem" }}>
              <label style={{ fontSize: "0.8rem", display: "inline-flex", gap: "0.4rem", alignItems: "center" , minHeight: "1.5rem"}}><input style={{ }} type="checkbox" checked={voirCosmetiques} onChange={(e) => setVoirCosmetiques(e.target.checked)} /> Afficher les emplacements cosmétiques</label>
            </div>
            {import.meta.env.DEV && db && (
              <div style={{ marginBottom: "0.6rem" }}>
                <button onClick={() => setDiagnostic(diagnosticArmure(db, ouverte))} style={{ fontSize: "0.72rem" }}>🔍 Diagnostic des emplacements de cette armure (à copier à Claude)</button>
                {diagnostic && <textarea readOnly value={diagnostic} onFocus={(e) => e.currentTarget.select()} rows={9} style={{ display: "block", width: "100%", marginTop: "0.4rem", fontSize: "0.7rem", background: "#0d0f14", color: "#c8c5bb", border: "1px solid #3a3f4b", borderRadius: 6, padding: "0.4rem" }} />}
              </div>
            )}
            {colonnes.length === 0 && <p style={{ fontSize: "0.75rem", color: "#9a968a", margin: 0 }}>Aucun emplacement lu pour cette armure (rechargez votre inventaire).</p>}
            {regrouperColonnesArmure(colonnes.filter((c: ColonneArmure) => !estGereeParSimulation(c))).map((groupe) => {
              const premier = groupe.colonnes[0];
              const nbSimuleesGroupe = groupe.colonnes.filter((c) => choixOuverte?.[c.socketIndex]?.choisi !== undefined && choixOuverte?.[c.socketIndex]?.choisi !== c.equipe.hash).length;
              return (
              <div key={premier.socketIndex} data-colonne={premier.socketIndex} data-groupe-prises={groupe.colonnes.length > 1 ? groupe.colonnes.map((c) => c.socketIndex).join(",") : ""} data-modifiable={groupe.modifiable ? "1" : ""} data-theorique={groupe.theorique ? "1" : ""} style={{ margin: "0 0 0.7rem" }}>
                <div style={{ fontSize: "0.78rem", fontWeight: 600, color: "#9a968a", margin: "0 0 0.25rem" }}>{groupe.categorie || `Emplacement ${premier.socketIndex}`}{groupe.colonnes.length > 1 && <span data-multiplicite={groupe.colonnes.length}> × {groupe.colonnes.length}</span>}{nbSimuleesGroupe > 0 && <span style={{ color: "#e8c547" }}> · {nbSimuleesGroupe} simulé{nbSimuleesGroupe > 1 ? "s" : ""}</span>}{!groupe.modifiable && <span style={{ fontWeight: 400, color: "#6b6860" }}> · {groupe.fixe ? "fixe" : groupe.cosmetique ? "cosmétique" : "un seul plug disponible"}</span>}</div>
                {groupe.theorique && groupe.modifiable && <p data-plugs-theoriques="" style={{ fontSize: "0.75rem", color: "#9a8a6a", margin: "0 0 0.25rem" }}>Plugs possibles lus sur le modèle du jeu (votre exemplaire n'en liste aucun) : la simulation est locale, rien ne prouve que cette pièce les accepte.</p>}
                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem" }}>
                  {premier.options.map((plug) => {
                    const reel = plug.hash === premier.equipe.hash;
                    const simule = groupe.colonnes.some((c) => choixOuverte?.[c.socketIndex]?.choisi === plug.hash);
                    const niveau = simule ? "simule" : reel ? "reel" : plug.theorique ? "theorique" : "disponible";
                    // FR : ⚠️ CHANGÉ (20/12/2026, lot C1, C1-3a, Converge tour n° 1 — décision d'Ory du 20/12/2026, relecture PR #124) - ENDROIT 8 de la spec §2.2 : TOUTES les puces ont l'infobulle de perk (contenu standard : hash pour Clarity, nom, description) et AUCUNE n'a de `title`. Puce MODIFIABLE : `<button>` (clic = simuler, rôle inchangé). Puce FIXE (groupe non modifiable : archétype, amélioration d'armure, perk exotique, cosmétique) : `<span data-fixe="1">` non interactive, MÊME aspect — un `<button disabled>` ne prend pas le focus et Chrome ne lui envoie pas d'événements souris fiables, la bulle ne marcherait ni au Tab ni au survol ; `fontFamily: "Arial"` et `boxSizing: "border-box"` reproduisent les défauts de la feuille UA de Chromium pour les `<button>` (sinon le `min-height` s'applique au contenu du `<span>` et la puce grandit de 6 px) pour un aspect strictement identique, le nom visible restant lu par les lecteurs d'écran (aucun aria-label, donc aucun rôle à poser). / EN: ⚠️ CHANGED (2026-12-20, lot C1, C1-3a, Converge tour 1 — Ory decision 2026-12-20, PR #124 review) - place 8 of spec §2.2: ALL chips have the perk tooltip (standard content: hash for Clarity, name, description) and NONE has a `title`. MODIFIABLE chip: `<button>` (click = simulate, unchanged role). FIXED chip (non-modifiable group: archetype, armor upgrade, exotic perk, cosmetic): non-interactive `<span data-fixe="1">`, SAME look — a `<button disabled>` takes no focus and Chrome sends it no reliable mouse events, the bubble would work neither on Tab nor on hover; `fontFamily: "Arial"` and `boxSizing: "border-box"` reproduce the Chromium UA sheet defaults for `<button>` (otherwise `min-height` applies to the `<span>` content and the chip grows by 6 px) for a strictly identical look, the visible name remaining read by screen readers (no aria-label, so no role to add).
                    const stylePuce = { display: "inline-flex", alignItems: "center", gap: "0.35rem", padding: "0.2rem 0.55rem", fontSize: "0.78rem", borderRadius: 999, cursor: groupe.modifiable ? "pointer" : "default", color: simule ? "#f4e3a0" : reel ? "var(--fa-texte)" : groupe.modifiable ? "#b9bcc6" : "#8a8a96", background: simule ? "#2a2412" : "#0d0f14", border: `1px solid ${simule ? "#e8c547" : reel ? "#7aa2f7" : "#4a4f5c"}`, opacity: 1, fontStyle: plug.theorique && !reel ? "italic" : "normal", minHeight: "1.5rem" };
                    const contenuPuce = (<>{reel && <span style={{ color: "#7aa2f7" }}>✓</span>}{plug.icone && <img src={plug.icone} alt="" width={18} height={18} style={{ borderRadius: 3 }} />}<span>{plug.nom}</span></>);
                    const puce = groupe.modifiable
                      ? <button key={plug.hash} type="button" onClick={() => (groupe.colonnes.length > 1 ? choisirPlugGroupe(groupe, plug) : choisirPlug(premier, plug))} data-plug={plug.hash} data-niveau={niveau} data-reel={reel ? "1" : ""} data-theorique={plug.theorique ? "1" : ""} style={stylePuce}>{contenuPuce}</button>
                      : <span key={plug.hash} data-fixe="1" data-plug={plug.hash} data-niveau={niveau} data-reel={reel ? "1" : ""} data-theorique={plug.theorique ? "1" : ""} style={{ ...stylePuce, fontFamily: "Arial", boxSizing: "border-box" }}>{contenuPuce}</span>;
                    return <InfobullePerk key={plug.hash} perk={{ hash: plug.hash, nom: plug.nom, description: plug.description }}>{puce}</InfobullePerk>;
                  })}
                </div>
              </div>
              );
            })}
          </>
        )}
      </div>
    </div>
  );
  return typeof document === "undefined" ? contenu : createPortal(contenu, document.body);
}
