// FR : ⚠️ AJOUT (16/10/2026, v0.4.12), demande de l'utilisateur : « on enchaîne sur les armures de la Collection » - TOUTES LES ARMURES DU JEU (Manifest), avec leurs emplacements et leurs plugs possibles, grisées quand le compte ne les a jamais obtenues (collections du compte, comme pour les armes). LECTURE SEULE : rien n'est simulé, rien n'est écrit ; pas de lien avec le score.
// Une fenêtre par armure : son ENSEMBLE et ses bonus (Armor 3.0), puis ses EMPLACEMENTS lus dans la définition du modèle (archétype, amélioration… avec tous les plugs possibles et leurs bonus de statistiques). Les emplacements de MODS (listes très longues) et COSMÉTIQUES sont repliés par défaut (cases à cocher). ⚠️ Structure réelle des armures non vérifiée sur le Manifest de l'utilisateur : voir le diagnostic en `npm run dev`. EN: ⚠️ ADDED - the game's armors (Manifest) with their sockets and possible plugs, greyed when never obtained; read-only.
import { useEffect, useMemo, useRef, useState } from "react";
import BoutonEquerre from "./charte/BoutonEquerre";   // ⚠️ AJOUT (16/12/2026, lot B, B11-forge) : boutons texte en BoutonEquerre (règle 2). / EN: text buttons as BoutonEquerre (rule 2).
import MessagePrerequis from "./MessagePrerequis";   // ⚠️ AJOUT (12/12/2026, ergonomie lot A, A3.4)
// FR : ⚠️ AJOUT (23/10/2026, audit) - styles partagés des fenêtres liste (dedup). / EN: ⚠️ ADDED - shared list-window styles (dedup).
import { couleurRarete } from "../lib/forge/stylesListes";
import type { Database } from "sql.js";
import BoutonLireLore from "./BoutonLireLore";   // ⚠️ AJOUT (21/10/2026, Legendarium étape 5) : bouton « Lire le Lore » (fiche → page de Lore)
import BoutonAction from "./BoutonAction";   // ⚠️ AJOUT : la croix de la fenêtre devient le bouton charte « Fermer » (`actions.fermer`)
import type { DestinyMembership } from "../lib/bungie/api";
import { ArmureCatalogue } from "../lib/manifest/catalogueArmures";   // ⚠️ CHANGÉ (26/12/2026, C2-5a) : `filtrerArmures`/`FiltresArmures` restent dans le module (instantané). ⚠️ CHANGÉ (27/12/2026, C2-6c1) : construireCatalogueArmures/valeursDistinctesArmures/texteEffetsArmure partent dans le hook. / EN: catalog build moved to the hook.
import ExplorateurForge from "./ExplorateurForge";   // ⚠️ AJOUT (26/12/2026, C2-5a) : explorateur commun. / EN: shared explorer.
import MenuChoix from "./charte/MenuChoix";   // ⚠️ AJOUT (26/12/2026, C2-5a) : menus des armures. / EN: armor menus.
import type { LigneFiltre } from "./charte/PlusDeFiltres";   // ⚠️ AJOUT (26/12/2026, C2-5a)
import { CLES_ARMURES, filtrerArmuresExplorateur, REGLAGES_ARMURES_PAR_DEFAUT, type ReglagesArmures } from "../lib/forge/explorateurArmures";   // ⚠️ AJOUT (26/12/2026, C2-5a) : module pur des armures. / EN: pure armor module.
import { useExplorationCollectionArmures } from "../lib/forge/useExplorationCollectionArmures";   // ⚠️ AJOUT (27/12/2026, ergonomie lot C2, C2-6c1) : données de recherche déplacées dans le hook partagé (sans changement de comportement). / EN: search data moved to the shared hook.
import { analyserRequete } from "../lib/recherche/requete";   // ⚠️ AJOUT (26/12/2026, C2-5a relecture) : détection d'une étiquette effet:.
import { classerObtention } from "../lib/bungie/collections";   // ⚠️ CHANGÉ (27/12/2026, C2-6c1) : lireCollections/ObtenusParCollectible partent dans `useCollectionsCompte` ; classerObtention reste (état d'affichage des cartes).
import { obtenirBonusSet } from "../lib/manifest/doctrine";
import { colonnesModeleArmure, diagnosticArmureManifest, PlugArmure } from "../lib/forge/armure";
import { LIBELLES_SLOT, LIBELLES_STAT, ORDRE_STATS } from "../data/libellesUI";
import FiligraneSaison from "./FiligraneSaison";
import IconeSaison from "./IconeSaison";
import IconeClasse from "./icones/IconeClasse";
import IconeSlotArmure from "./icones/IconeSlotArmure";

const TAILLE_PAGE = 60;
const CLASSES: Record<string, string> = { titan: "Titan", chasseur: "Chasseur", arcaniste: "Arcaniste" };


const signe = (n: number) => (n > 0 ? `+${n}` : `−${Math.abs(n)}`);
/** FR : « Santé +17 · Classe +12 » : les bonus de statistiques d'un plug, dans l'ordre habituel des six statistiques. / EN: a plug's stat bonuses. */
const texteStats = (p: PlugArmure) => ORDRE_STATS.filter((k) => p.stats[k]).map((k) => `${LIBELLES_STAT[k]} ${signe(p.stats[k] as number)}`).join(" · ");

interface Props {
  db: Database | null;
  membership: DestinyMembership | null;
  /** FR : ⚠️ AJOUT (21/10/2026, Legendarium étape 5) - clic du bouton « Lire le Lore » (fiche Détails → Legendarium). / EN: ⚠️ ADDED - "Read the Lore" click (Details sheet → Legendarium). */
  onLireLore?: (itemHash: number, nomObjet: string) => void;  /** FR : ⚠️ AJOUT (27/12/2026, ergonomie lot C2, C2-6c2) - demande « Voir dans la Forge » du bloc compact : { texte, reglages, demande } appliqués quand `demande` change. / EN: ⚠️ ADDED. */
  demandeRecherche?: { texte: string; reglages: ReglagesArmures; demande: number };

}

export default function CollectionArmures({ db, membership, onLireLore, demandeRecherche }: Props) {
  // FR : ⚠️ CHANGÉ (26/12/2026, C2-5a) - l'état de la recherche devient `texte` + `reglages` (module pur `explorateurArmures.ts`). / EN: ⚠️ CHANGED - search state becomes `texte` + `reglages` (pure module).
  const [texte, setTexte] = useState("");
  // FR : ⚠️ AJOUT (27/12/2026, ergonomie lot C2, C2-6c2) - demande « Voir dans la Forge » du bloc compact : applique texte et réglages quand `demande` change. Prop facultative : sans elle, rien ne change. / EN: ⚠️ ADDED - compact block's Forge link: applies text and settings when `demande` changes.
  const demandeRef = useRef(0);
  useEffect(() => {
    const d = demandeRecherche;
    if (d && typeof d.demande === "number" && d.demande > demandeRef.current) {
      demandeRef.current = d.demande;
      setTexte(d.texte);
      setReglages(d.reglages);
      setAffichees(TAILLE_PAGE);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [demandeRecherche?.demande]);
  const [reglages, setReglages] = useState<ReglagesArmures>(REGLAGES_ARMURES_PAR_DEFAUT);
  const [affichees, setAffichees] = useState(TAILLE_PAGE);
  const [ouverte, setOuverte] = useState<ArmureCatalogue | null>(null);
  const [voirMods, setVoirMods] = useState(false);
  const [voirCosmetiques, setVoirCosmetiques] = useState(false);
  const [diagnostic, setDiagnostic] = useState<string | null>(null);
  // FR : ⚠️ CORRIGÉ (26/12/2026, C2-5a relecture PR #151) - les effets ne sont lus (plusieurs requêtes Manifest par armure, ~3 000 en Collection) que si une étiquette effet: est posée (règle C2-5a, transmise au hook via `aUnEffet`). / EN: ⚠️ CORRECTED - effects are only read when an effet: tag is set (rule C2-5a, passed to the hook via `aUnEffet`).
  const aUnEffet = useMemo(() => analyserRequete(texte, CLES_ARMURES).criteres.some((c) => c.cle === "effet"), [texte]);
  // FR : ⚠️ CHANGÉ (27/12/2026, ergonomie lot C2, C2-6c1) - données de recherche déplacées dans `useExplorationCollectionArmures` (catalogue, collections, explorables, contexte/effets, menus, total) : AUCUN changement de comportement. L'écran garde son état d'interface (texte, réglages, pagination, fenêtre, diagnostics). / EN: ⚠️ CHANGED - search data moved to `useExplorationCollectionArmures`; the screen keeps its UI state.
  const { armures, lues, erreur, obtenus, raisonCollections, explorables: armuresExplorables, contexte, valeursMenus, totalPour } = useExplorationCollectionArmures({ db, membership, actif: true, aUnEffet });

  const obtentionDe = (a: ArmureCatalogue) => classerObtention(a.collectibleHash, obtenus);
  const armureParHash = useMemo(() => new Map((armures ?? []).map((a) => [a.hash, a])), [armures]);
  // FR : ⚠️ CHANGÉ (27/12/2026, ergonomie lot C2, C2-6c1) - `armuresExplorables` et `contexte` viennent du hook (mêmes calculs, déplacés). / EN: ⚠️ CHANGED - `armuresExplorables` and `contexte` come from the hook.
  const liste = useMemo(() => (armures && armuresExplorables && contexte ? filtrerArmuresExplorateur(armuresExplorables, texte, reglages, contexte) : []), [armures, armuresExplorables, texte, reglages, contexte]);
  const resultats = useMemo(() => liste.map((a) => armureParHash.get(a.hash)).filter((a): a is ArmureCatalogue => !!a), [liste, armureParHash]);
  const appliqueReglage = (r: ReglagesArmures) => { setReglages(r); setAffichees(TAILLE_PAGE); };
  const changerTexte = (t: string) => { setTexte(t); setAffichees(TAILLE_PAGE); };
  // FR : ⚠️ CHANGÉ (27/12/2026, ergonomie lot C2, C2-6c1) - total de la barre = `totalPour` du hook (même calcul, déplacé). / EN: ⚠️ CHANGED - bar total = the hook's `totalPour` (same computation, moved).
  const total = totalPour(reglages.definitions);
  const colonnes = useMemo(() => (db && ouverte ? colonnesModeleArmure(db, ouverte.hash, { mods: voirMods, cosmetiques: voirCosmetiques }) : []), [db, ouverte, voirMods, voirCosmetiques]);
  const bonus = useMemo(() => { if (!db || !ouverte) return undefined; try { return obtenirBonusSet(db, ouverte.hash); } catch { return undefined; } }, [db, ouverte]);
  // FR : ⚠️ AJOUT (26/12/2026, C2-5a) - menus des armures (comme l'Inventaire) + « Plus de filtres » Collection + ligne d'aide. / EN: ⚠️ ADDED - armor menus (like Inventory) + Collection "More filters" + help line.
  const AIDE_ARMURES = "En français · « effet: » · « + » obligatoire, « - » exclu, « \"phrase exacte\" »";
  const SLOTS_ARMURE = ["casque", "gants", "torse", "jambes", "marque"] as const;
  const menusArmures = (
    <>
      <MenuChoix id="armures-classe" libelle="Classe" valeurNeutre="toutes" options={[{ valeur: "toutes", libelle: "Toutes les classes" }, ...Object.entries(CLASSES).map(([valeur, libelle]) => ({ valeur, libelle }))]} valeurs={[reglages.classe]} onChanger={(vs) => appliqueReglage({ ...reglages, classe: vs[0] ?? "toutes" })} />
      <MenuChoix id="armures-emplacement" libelle="Emplacement" valeurNeutre="tous" options={[{ valeur: "tous", libelle: "Tous les emplacements" }, ...SLOTS_ARMURE.map((sl): { valeur: string; libelle: string } => ({ valeur: sl, libelle: LIBELLES_SLOT[sl] }))]} valeurs={[reglages.slot]} onChanger={(vs) => appliqueReglage({ ...reglages, slot: vs[0] ?? "tous" })} />
      <MenuChoix id="armures-rarete" libelle="Rareté" valeurNeutre="toutes" options={[{ valeur: "toutes", libelle: "Toutes raretés" }, ...valeursMenus.raretes.map((r) => ({ valeur: r, libelle: r }))]} valeurs={[reglages.rarete]} onChanger={(vs) => appliqueReglage({ ...reglages, rarete: vs[0] ?? "toutes" })} />
      <MenuChoix id="armures-ensemble" libelle="Ensemble" valeurNeutre="tous" options={[{ valeur: "tous", libelle: "Tous les ensembles" }, ...valeursMenus.ensembles.map((n) => ({ valeur: n, libelle: n }))]} valeurs={[reglages.ensemble]} onChanger={(vs) => appliqueReglage({ ...reglages, ensemble: vs[0] ?? "tous" })} />
    </>
  );
  // FR : ⚠️ AJOUT (26/12/2026, C2-5a, décision 4) - « Obtenue ou non » seulement si les collections du compte sont lues ; remise à « Toutes » sinon (règle C2-4b). / EN: ⚠️ ADDED - "Obtained or not" only when account collections are read; reset to "All" otherwise.
  useEffect(() => { if (!obtenus && reglages.obtention !== "toutes") appliqueReglage({ ...reglages, obtention: "toutes" }); }, [obtenus, reglages]);
  const lignesPlusDeFiltres: LigneFiltre[] = useMemo(() => [
    ...(obtenus ? [{ id: "obtention", libelle: "Obtenue ou non", valeurNeutre: "toutes", valeur: reglages.obtention, onChanger: (v: string) => appliqueReglage({ ...reglages, obtention: v as ReglagesArmures["obtention"] }), options: [{ valeur: "toutes", libelle: "Toutes" }, { valeur: "obtenues", libelle: "Obtenues" }, { valeur: "jamais", libelle: "Jamais obtenues" }] }] : []),
    { id: "definitions", libelle: "Définitions", valeurNeutre: "collections", valeur: reglages.definitions, onChanger: (v) => appliqueReglage({ ...reglages, definitions: v as ReglagesArmures["definitions"] }), options: [{ valeur: "collections", libelle: "Collections du jeu" }, { valeur: "hors", libelle: "Hors Collections" }, { valeur: "toutes", libelle: "Toutes" }] },
  ], [reglages, obtenus]);

  if (!db) return <MessagePrerequis manifestManquant quoi="parcourir la collection d'armures" />;   // ⚠️ CHANGÉ (12/12/2026, A3.4)
  if (erreur) return <p style={{ fontSize: "0.9rem", color: "#e08080" }}>⚠️ Impossible de lire les armures dans les données du jeu : {erreur}</p>;
  if (!armures) return <p role="status" style={{ fontSize: "0.9rem", color: "#9a968a" }}>Lecture des armures dans les données du jeu… {lues > 0 ? `${lues} armures trouvées` : ""}</p>;


  return (
    <div>
      <p role="status" data-collections-armures={obtenus ? "lues" : "non-lues"} style={{ fontSize: "0.8rem", margin: "0 0 0.6rem", color: obtenus ? "#7fd88f" : "#e0c080" }}>
        {obtenus ? "✅ Collections du compte lues : les armures jamais obtenues sont grisées." : `⚠️ Collections du compte non lues (${raisonCollections ?? "lecture en cours…"}) : aucune armure n'est grisée.`}
      </p>
      {/* FR : ⚠️ CHANGÉ (26/12/2026, C2-5a) - zone de recherche, menus, « Plus de filtres » et barre de résultat : le composant commun `ExplorateurForge` (barre « sur T dans le jeu »). / EN: ⚠️ CHANGED - search field, menus, "More filters" and result bar: the shared `ExplorateurForge`. */}
      <ExplorateurForge
        texte={texte}
        onTexte={changerTexte}
        clesPermises={CLES_ARMURES}
        placeholder="Nom ou ensemble…"
        ariaLabel="Rechercher une armure"
        idChamp="armures-collection"
        aide={AIDE_ARMURES}
        menus={menusArmures}
        onToutEffacer={() => { setTexte(""); setReglages(REGLAGES_ARMURES_PAR_DEFAUT); setAffichees(TAILLE_PAGE); }}
        nbResultats={liste.length}
        total={total}
        libelleTotal="dans le jeu"
        unite="armures"
        lignesPlusDeFiltres={lignesPlusDeFiltres}
      />
      <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(17rem, 1fr))", gap: "0.5rem" }}>
        {resultats.slice(0, affichees).map((a) => {
          const etat = obtentionDe(a);
          return (
            <li key={a.hash}>
              <button data-armure-collection={a.hash} data-obtention={etat} onClick={() => { setOuverte(a); setVoirMods(false); setVoirCosmetiques(false); setDiagnostic(null); }} title={`Voir les emplacements de ${a.nom}`}
                style={{ width: "100%", display: "flex", gap: "0.6rem", alignItems: "center", textAlign: "left", background: "#12151c", color: "var(--fa-texte)", border: `1px solid ${couleurRarete(a)}`, borderRadius: 8, padding: "0.4rem", cursor: "pointer", opacity: etat === "jamais" ? 0.45 : 1 }}>
                <span style={{ position: "relative", display: "block", width: 44, height: 44, flexShrink: 0 }}>
                  {a.icone ? <img src={a.icone} alt="" width={44} height={44} style={{ borderRadius: 4, display: "block", border: `1px solid ${couleurRarete(a)}` }} /> : <span style={{ display: "block", width: 44, height: 44 }} />}
                  {a.icone && <FiligraneSaison db={db} itemHash={a.hash} taille={44} />}
                </span>
                <span style={{ minWidth: 0 }}>
                  <strong style={{ fontSize: "0.85rem", display: "block" }}>{a.nom}</strong>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem", fontSize: "0.75rem", color: "var(--fa-texte-2)" }}>
                    <IconeSlotArmure slot={a.slot as never} taille={16} />
                    <span>{LIBELLES_SLOT[a.slot]}</span>
                    {a.classe && <><IconeClasse classe={a.classe} taille={14} /><span>{CLASSES[a.classe]}</span></>}
                  </span>
                  {a.ensemble && <span data-ensemble-carte="" style={{ display: "block", fontSize: "0.75rem", color: "#9a968a" }}>Ensemble « {a.ensemble} »</span>}
                  {etat === "jamais" && <span style={{ display: "block", fontSize: "0.75rem", color: "#9a968a" }}>jamais obtenue</span>}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {resultats.length > affichees && <BoutonEquerre onClick={() => setAffichees((n) => n + TAILLE_PAGE)}   /* ⚠️ CHANGÉ (16/12/2026, lot B, B11-forge, règle 2) - bouton texte → BoutonEquerre (attributs conservés, style géré par la charte). / EN: text button → BoutonEquerre. */>Afficher plus ({resultats.length - affichees} restantes)</BoutonEquerre>}
      {ouverte && (
        <div onClick={() => setOuverte(null)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 50 }}>
          <div role="dialog" aria-modal="true" aria-label={`Emplacements de ${ouverte.nom}`} onClick={(e) => e.stopPropagation()} style={{ background: "#12151c", border: `1px solid ${couleurRarete(ouverte)}`, borderRadius: 10, padding: "1rem", width: "min(52rem, 94vw)", maxHeight: "88vh", overflowY: "auto", color: "var(--fa-texte)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem" }}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem", flexWrap: "wrap" }}>
                <strong style={{ fontSize: "1rem" }}>{ouverte.nom}</strong>
                <IconeSaison db={db} itemHash={ouverte.hash} />
                <IconeSlotArmure slot={ouverte.slot as never} taille={18} />
              </span>
              {/* FR : ⚠️ CHANGÉ - croix → bouton charte « Fermer » (`actions.fermer`) ; même nom accessible. / EN: cross → charter "Close" button; same accessible name. */}
              <BoutonAction id="actions.fermer" libelle="Fermer" onClick={() => { setOuverte(null); setDiagnostic(null); }} hauteur="2.5rem" />
            </div>
            {/* FR : ⚠️ AJOUT (21/10/2026, Legendarium étape 5) - « Lire le Lore » : EN HAUT DE FICHE, JUSTIFIÉ À DROITE, SOUS LA CROIX (spécification §6), affiché UNIQUEMENT si l'objet a un Lore. / EN: ⚠️ ADDED - "Read the Lore": top of sheet, right-justified, under the close cross (spec §6), shown ONLY if the item has a lore. */}
            {onLireLore && <BoutonLireLore db={db} itemHash={ouverte.hash} nomObjet={ouverte.nom ?? ""} onLireLore={onLireLore} />}
            <p style={{ fontSize: "0.75rem", color: "#9a968a", margin: "0.2rem 0 0.4rem" }}>{[LIBELLES_SLOT[ouverte.slot], ouverte.classe ? CLASSES[ouverte.classe] : "", ouverte.estExotique ? "Exotique" : ouverte.rarete, obtentionDe(ouverte) === "jamais" ? "jamais obtenue" : obtentionDe(ouverte) === "obtenu" ? "obtenue" : ""].filter(Boolean).join(" · ")} — consultation : rien n'est simulé ni modifié.</p>
            {bonus && (
              <div data-bonus-ensemble="" style={{ margin: "0 0 0.7rem", padding: "0.4rem 0.6rem", border: "1px solid #2b3040", borderRadius: 8, background: "#0f1218" }}>
                <div style={{ fontSize: "0.8rem", fontWeight: 600 }}>Ensemble « {bonus.nomSet} »</div>
                {bonus.perks.map((p) => (
                  <div key={`${p.requiredSetCount}-${p.nom}`} data-bonus-piece={p.requiredSetCount} title={p.description} style={{ fontSize: "0.75rem", color: "var(--fa-texte-2)", marginTop: "0.2rem", display: "flex", gap: "0.4rem", alignItems: "baseline" }}>
                    {p.icone && <img src={p.icone} alt="" width={16} height={16} style={{ alignSelf: "center" }} />}
                    <strong style={{ color: "var(--fa-texte)" }}>{p.requiredSetCount} pièces : {p.nom}</strong>
                    <span style={{ color: "#8d8a80" }}>{p.description}</span>
                  </div>
                ))}
              </div>
            )}
            <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap", margin: "0 0 0.6rem" }}>
              <label style={{ fontSize: "0.8rem", display: "inline-flex", gap: "0.4rem", alignItems: "center" , minHeight: "1.5rem"}}>
                <input style={{ }} type="checkbox" checked={voirMods} onChange={(e) => setVoirMods(e.target.checked)} /> Afficher aussi les emplacements de mods (listes longues)
              </label>
              <label style={{ fontSize: "0.8rem", display: "inline-flex", gap: "0.4rem", alignItems: "center" }}>
                <input style={{ minWidth: "1.5rem", minHeight: "1.5rem" }} type="checkbox" checked={voirCosmetiques} onChange={(e) => setVoirCosmetiques(e.target.checked)} /> Afficher les emplacements cosmétiques
              </label>
            </div>
            {import.meta.env.DEV && (
              <div style={{ marginBottom: "0.6rem" }}>
                <button onClick={() => setDiagnostic(db ? diagnosticArmureManifest(db, ouverte.hash) : null)} style={{ fontSize: "0.72rem" }}>🔍 Diagnostic des emplacements de ce modèle d'armure (à copier à Claude)</button>
                {diagnostic && <textarea readOnly value={diagnostic} onFocus={(e) => e.currentTarget.select()} rows={9} style={{ display: "block", width: "100%", marginTop: "0.4rem", fontSize: "0.7rem", background: "#0d0f14", color: "#c8c5bb", border: "1px solid #3a3f4b", borderRadius: 6, padding: "0.4rem" }} />}
              </div>
            )}
            {colonnes.length === 0 && <p data-aucun-emplacement="" style={{ fontSize: "0.75rem", color: "#9a968a", margin: 0 }}>Aucun emplacement à afficher pour ce modèle (les mods et les cosmétiques sont repliés : cochez les cases ci-dessus pour les voir).</p>}
            {colonnes.map((col) => (
              <div key={col.socketIndex} data-colonne-modele={col.socketIndex} data-genre={col.mod ? "mods" : col.cosmetique ? "cosmetique" : col.fixe ? "fixe" : "autre"} style={{ margin: "0 0 0.7rem" }}>
                <div style={{ fontSize: "0.78rem", fontWeight: 600, color: "#9a968a", margin: "0 0 0.25rem" }}>{col.categorie || `Emplacement ${col.socketIndex}`}<span style={{ fontWeight: 400, color: "#6b6860" }}> · {col.options.length} possible{col.options.length > 1 ? "s" : ""}{col.fixe ? " · fixe" : ""}{col.mod ? " · mods" : ""}{col.cosmetique ? " · cosmétique" : ""}</span></div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem" }}>
                  {col.options.map((plug) => (
                    <span key={plug.hash} data-plug-modele={plug.hash} title={[plug.description, texteStats(plug)].filter(Boolean).join(" — ") || plug.nom}
                      style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem", padding: "0.2rem 0.55rem", fontSize: "0.78rem", borderRadius: 999, color: "#b9bcc6", background: "#0d0f14", border: "1px solid #4a4f5c" }}>
                      {plug.icone && <img src={plug.icone} alt="" width={18} height={18} style={{ borderRadius: 3 }} />}
                      <span>{plug.nom}</span>
                      {texteStats(plug) && <span data-stats-plug="" style={{ fontSize: "0.75rem", color: "#8d8a80" }}>({texteStats(plug)})</span>}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
