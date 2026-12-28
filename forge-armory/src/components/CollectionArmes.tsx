// FR : ⚠️ AJOUT (13/10/2026, v0.4.3) - vue « COLLECTION » de la Forge, ARMES (spécification du 12/10/2026, §3 et §5) : tout ce qui existe dans le jeu, « comme dans le jeu » : COULEURS normales pour une arme obtenue au moins une fois, teinte GRISÉE pour une arme jamais obtenue (état lu dans les collections du compte, lecture seule).
// Liste filtrable (type, emplacement, rareté, élément, archétype, source, obtention) avec recherche par nom ; clic sur une arme : fenêtre avec ses colonnes de perks possibles, SANS sélection. Les colonnes utilisent la MÊME fonction et les MÊMES règles d'ordre et d'étiquette que la popup « Détails » (`obtenirOptionsToutesColonnes`, `colonnesArme.ts`).
// L'interrupteur « Afficher les perks inutiles » (désactivé par défaut) réaffiche les colonnes cosmétiques normalement masquées, marquées « inutile ». Si les collections ne peuvent pas être lues, AUCUNE arme n'est grisée (pas de faux « jamais obtenue ») et la raison est affichée. Une arme hors des Collections du jeu n'a pas d'état : elle reste en couleurs.
// Liste affichée par pages de 60 (le catalogue en compte des milliers). EN: ⚠️ ADDED - Forge "Collection" view for weapons: colours if ever obtained, greyed if never, filters, search, perk columns with the same logic as the Details popup, and a "show useless perks" switch.
import FiligraneSaison from "./FiligraneSaison";
import BoutonEquerre from "./charte/BoutonEquerre";   // ⚠️ AJOUT (16/12/2026, lot B, B11-forge) : boutons texte en BoutonEquerre (règle 2). / EN: text buttons as BoutonEquerre (rule 2).
import IconeSaison from "./IconeSaison";
import MessagePrerequis from "./MessagePrerequis";   // ⚠️ AJOUT (12/12/2026, ergonomie lot A, A3.4)   // ⚠️ AJOUT (14/10/2026, v0.4.11)
import { useEffect, useMemo, useRef, useState } from "react";
import type { Database } from "sql.js";
import BoutonLireLore from "./BoutonLireLore";   // ⚠️ AJOUT (21/10/2026, Legendarium étape 5) : bouton « Lire le Lore » (fiche → page de Lore)
import BoutonAction from "./BoutonAction";   // ⚠️ AJOUT : la croix de la fenêtre devient le bouton charte « Fermer » (`actions.fermer`)
import type { DestinyMembership } from "../lib/bungie/api";
// FR : ⚠️ CHANGÉ (25/12/2026, C2-4b) - l'écran passe sur l'explorateur commun `ExplorateurForge` + module pur `explorateurArmes.ts` ; `filtrerArmes`/`FiltresArmes` restent dans `catalogueArmes.ts` (l'instantané les utilise). / EN: ⚠️ CHANGED - the screen moves to the shared `ExplorateurForge` explorer + pure module; `filtrerArmes`/`FiltresArmes` stay in `catalogueArmes.ts` (the snapshot uses them).
import { ArmeCatalogue } from "../lib/manifest/catalogueArmes";
import { suggestionsPerks } from "../lib/manifest/indexPerksArmes";   // ⚠️ AJOUT (30/11/2026, draft-stats-arme, lot 3) : suggestions de perks dans la recherche
import ExplorateurForge from "./ExplorateurForge";   // ⚠️ AJOUT (25/12/2026, C2-4b) : explorateur commun
import { CLES_ARMES, filtrerArmesExplorateur, REGLAGES_ARMES_PAR_DEFAUT, type ArmeExplorable, type ReglagesArmes } from "../lib/forge/explorateurArmes";
import { analyserRequete } from "../lib/recherche/requete";
import { useExplorationCollectionArmes } from "../lib/forge/useExplorationCollectionArmes";   // ⚠️ AJOUT (27/12/2026, ergonomie lot C2, C2-6c1) : données de recherche déplacées dans le hook partagé (sans changement de comportement). / EN: search data moved to the shared hook.
import type { LigneFiltre } from "./charte/PlusDeFiltres";
import { classerObtention } from "../lib/bungie/collections";   // ⚠️ CHANGÉ (27/12/2026, C2-6c1) : lireCollections/ObtenusParCollectible partent dans `useCollectionsCompte` ; classerObtention reste (état d'affichage des cartes).
import { obtenirOptionsToutesColonnes } from "../lib/manifest/doctrine";   // ⚠️ CHANGÉ (25/12/2026, C2-4b) : ELEMENTS_FILTRE n'est plus utilisé (les menus <select> disparaissent) ; obtenirAntiChampion est déplacé dans le contexte (hook C2-6c1)
import { normaliser } from "../lib/manifest/search";
import { ordonnerColonnesPourAffichage } from "../lib/manifest/colonnesArme";
import { libelleElement as libelleElementCentral } from "../data/libellesElements";
import type { DamageElement } from "../types/build";
// FR : ⚠️ AJOUT (23/10/2026, audit) - styles partagés des fenêtres liste (dedup). / EN: ⚠️ ADDED - shared list-window styles (dedup).
import { couleurRarete } from "../lib/forge/stylesListes";   // ⚠️ CHANGÉ (25/12/2026, C2-4b) : styleChamp n'est plus utilisé (les champs <input>/<select> disparaissent)
import { obtenirDiagnosticPerksArme } from "../lib/manifest/diagnosticPerksArme";   // ⚠️ AJOUT (13/10/2026, v0.4.3) : diagnostic (npm run dev)
import IconesArme from "./IconesArme";
import ColonnesPerks from "./ColonnesPerks";   // ⚠️ AJOUT (13/10/2026, v0.4.4) : les quatre icônes de la carte
import { apparierPerksAmeliores, typeEstAmeliore, OptionJumelee } from "../lib/manifest/perksAmeliores";   // ⚠️ AJOUT (13/10/2026, v0.4.4) : perks améliorés
import { LigneCreditClarity, type PerkAffichee } from "./DescriptionClarity";   // ⚠️ CHANGÉ (19/12/2026, lot C1, C1-1) : la section « Community Research — Clarity » est retirée (spec §2.3), remplacée par la ligne de crédit ; les chiffres Clarity sont dans l'infobulle de chaque perk

const TAILLE_PAGE = 60;
const LIBELLES_SLOT = { cinetique: "Cinétique", energie: "Énergétique", lourde: "Lourde" } as const;
// FR : ⚠️ CHANGÉ (23/10/2026, audit) - `libelleElement` local remplacé par la version centralisée (`libellesElements.ts`), avec le cas « cinétique » géré ici (l'élément d'une arme cinétique est null côté filtre, mais le libellé affiché reste « Cinétique »).
// EN: ⚠️ CHANGED - local `libelleElement` replaced by the centralised one, with the "kinetic" case handled here.
const libelleElement = (el: string | null) => (!el ? "" : el === "cinetique" ? "Cinétique" : libelleElementCentral(el as DamageElement));



interface Props {
  db: Database | null;
  /** FR : ⚠️ AJOUT (25/12/2026, C2-4b) - base anglaise du Manifest (noms anglais, différence (c)). / EN: ⚠️ ADDED - EN Manifest base (English names, difference (c)). */
  dbEn?: Database | null;
  membership: DestinyMembership | null;
  /** FR : ⚠️ AJOUT (21/10/2026, Legendarium étape 5) - clic du bouton « Lire le Lore » (fiche Détails → Legendarium). / EN: ⚠️ ADDED - "Read the Lore" click (Details sheet → Legendarium). */
  onLireLore?: (itemHash: number, nomObjet: string) => void;
  /** FR : ⚠️ AJOUT (27/12/2026, ergonomie lot C2, C2-6c2) - demande « Voir dans la Forge » du bloc compact : { texte, reglages, demande } appliqués quand `demande` change. / EN: ⚠️ ADDED. */
  demandeRecherche?: { texte: string; reglages: ReglagesArmes; demande: number };
}

export default function CollectionArmes({ db, dbEn = null, membership, onLireLore, demandeRecherche }: Props) {
  // FR : ⚠️ CHANGÉ (27/12/2026, ergonomie lot C2, C2-6c1) - données de recherche déplacées dans `useExplorationCollectionArmes` (catalogue, collections, explorables, contexte, menus, total, index FR+EN) : AUCUN changement de comportement. L'écran garde son état d'interface (texte, réglages, pagination, fenêtre, diagnostics). / EN: ⚠️ CHANGED - search data moved to `useExplorationCollectionArmes`; the screen keeps its UI state.
  const { armes, lues, erreur, obtenus, raisonCollections, explorables: armesExplorables, contexte, valeursMenus, totalPour, indexRecherche, indexEnCours, indexLues, demarrerIndex } = useExplorationCollectionArmes({ db, dbEn, membership, actif: true });
  // FR : ⚠️ CHANGÉ (25/12/2026, C2-4b) - l'état de la recherche devient `texte` + `reglages` (module pur `explorateurArmes.ts`), comme l'Inventaire. / EN: ⚠️ CHANGED - search state becomes `texte` + `reglages` (pure module), like the Inventory.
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
  const [reglages, setReglages] = useState<ReglagesArmes>(REGLAGES_ARMES_PAR_DEFAUT);
  const [affichees, setAffichees] = useState(TAILLE_PAGE);
  const [ouverte, setOuverte] = useState<ArmeCatalogue | null>(null);
  const [voirInutiles, setVoirInutiles] = useState(false);
  const [diagnostic, setDiagnostic] = useState<string | null>(null);   // ⚠️ v0.4.3 : texte du diagnostic des perks (npm run dev seulement)

  const obtentionDe = (a: ArmeCatalogue) => classerObtention(a.collectibleHash, obtenus);
  const armeParHash = useMemo(() => new Map((armes ?? []).map((a) => [a.hash, a])), [armes]);
  const liste = useMemo(() => (armes && armesExplorables && contexte ? filtrerArmesExplorateur(armesExplorables, texte, reglages, contexte) : []), [armes, armesExplorables, texte, reglages, contexte]);
  const resultats = useMemo(() => liste.map((a) => armeParHash.get(a.hash)).filter((a): a is ArmeCatalogue => !!a), [liste, armeParHash]);
  const appliqueReglage = (r: ReglagesArmes) => { setReglages(r); setAffichees(TAILLE_PAGE); };
  const changerTexte = (t: string) => { setTexte(t); setAffichees(TAILLE_PAGE); };
  // FR : ⚠️ CHANGÉ (26/12/2026, C2-6b, relecture PR #154) - l'index anglais est construit par le hook partagé (dans `useExplorationCollectionArmes`, via `useIndexPerksAnglais`) dès que `dbEn` et l'index FR sont là (même si `dbEn` arrive après). / EN: ⚠️ CHANGED - the EN index is built by the shared hook as soon as `dbEn` and the FR index exist.
  // FR : lot 3, point 5 + C2-4b : l'index des perks possibles de tout le catalogue est lu PAR MORCEAUX au premier besoin, et DÈS QUE le texte n'est pas vide (les mots libres cherchent aussi les noms des perks) ; ensuite c'est instantané (cache par Manifest). / EN: the index is read in chunks at first need, as soon as the text is not empty.
  useEffect(() => { if (texte.trim() !== "" && db && armes && !indexRecherche && !indexEnCours) demarrerIndex(); }, [texte, db, armes, indexRecherche, indexEnCours]);
  // FR : ⚠️ AJOUT (25/12/2026, C2-4b) - étiquettes `perk:` du texte (clé + valeur tapée) : surlignées dans la fenêtre + ligne `data-perks-trouves` des cartes.
  const perksSurlignees = useMemo(() => analyserRequete(texte, CLES_ARMES).criteres.filter((c) => c.cle === "perk" && !c.exclu).map((c) => ({ cle: normaliser(c.valeur), valeur: c.valeur })), [texte]);
  // FR : ⚠️ CORRIGÉ (25/12/2026, C2-4b, relecture PR #150) - tables par clé au lieu d'une recherche linéaire par carte (2 208 armes × perks). / EN: ⚠️ CORRECTED - keyed tables instead of a linear scan per card.
  const explorableParHash = useMemo(() => new Map((armesExplorables ?? []).map((a) => [a.hash, a])), [armesExplorables]);
  const nomPerkParCle = useMemo(() => {
    if (perksSurlignees.length === 0 || !indexRecherche) return new Map<string, string>();
    return new Map(indexRecherche.perks.map((p) => [p.cle, p.nom]));
  }, [indexRecherche, perksSurlignees.length]);
  const perksTrouvees = (a: ArmeExplorable): string[] => {
    if (perksSurlignees.length === 0 || !contexte) return [];
    const perks = contexte.perksDe(a);
    if (!perks) return [];
    // FR : nom affiché pris dans la table de l'index, jamais la clé normalisée ; dernier recours : la valeur tapée. / EN: display name from the index table, never the normalized key; last resort: the typed value.
    return perksSurlignees.filter((c) => perks.has(c.cle)).map((c) => nomPerkParCle.get(c.cle) ?? c.valeur);
  };
  // FR : ⚠️ CHANGÉ (27/12/2026, ergonomie lot C2, C2-6c1) - total de la barre = `totalPour` du hook (même calcul, déplacé). / EN: ⚠️ CHANGED - bar total = the hook's `totalPour` (same computation, moved).
  const total = totalPour(reglages.definitions);
  // FR : ⚠️ AJOUT (25/12/2026, C2-4b) - « Plus de filtres », Collection : ces lignes (décision : pas de « Façonnée »). ⚠️ CORRIGÉ (25/12/2026, C2-4b, relecture PR #150) : « Obtenue ou non » n'est proposée que quand les collections du compte sont lues (`obtenus` non null) — sinon toutes les armes sont « inconnues » et le filtre n'a pas de sens ; si `obtenus` repasse à null (déconnexion), le réglage revient à « toutes ». / EN: ⚠️ CORRECTED - "Obtained or not" is only offered when account collections are read; on logout the setting resets to "all".
  useEffect(() => { if (!obtenus && reglages.obtention !== "toutes") appliqueReglage({ ...reglages, obtention: "toutes" }); }, [obtenus, reglages]);
  const lignesPlusDeFiltres: LigneFiltre[] = useMemo(() => [
    { id: "colonnes", libelle: "Perks dans des colonnes différentes", valeurNeutre: "oui", valeur: reglages.colonnesDifferentes ? "oui" : "non", onChanger: (v) => appliqueReglage({ ...reglages, colonnesDifferentes: v === "oui" }), options: [{ valeur: "oui", libelle: "Oui" }, { valeur: "non", libelle: "Non" }] },
    ...(obtenus ? [{ id: "obtention", libelle: "Obtenue ou non", valeurNeutre: "toutes", valeur: reglages.obtention, onChanger: (v: string) => appliqueReglage({ ...reglages, obtention: v as ReglagesArmes["obtention"] }), options: [{ valeur: "toutes", libelle: "Toutes" }, { valeur: "obtenues", libelle: "Obtenues" }, { valeur: "jamais", libelle: "Jamais obtenues" }] }] : []),
    { id: "definitions", libelle: "Définitions", valeurNeutre: "collections", valeur: reglages.definitions, onChanger: (v) => appliqueReglage({ ...reglages, definitions: v as ReglagesArmes["definitions"] }), options: [{ valeur: "collections", libelle: "Collections du jeu" }, { valeur: "hors", libelle: "Hors Collections" }, { valeur: "toutes", libelle: "Toutes" }] },
  ], [reglages, obtenus]);
  const colonnes = useMemo(() => (db && ouverte ? ordonnerColonnesPourAffichage(obtenirOptionsToutesColonnes(db, ouverte.hash, [], { inclureMasquees: voirInutiles })) : []), [db, ouverte, voirInutiles]);
  // FR : ⚠️ AJOUT (13/10/2026, v0.4.4) - chaque perk avec sa VERSION AMÉLIORÉE incluse (spécification du 12/10/2026 : « les perks possibles s'affichent avec leur version améliorée incluse »). Appariement fait par `lib/manifest/perksAmeliores.ts` d'après les diagnostics de l'utilisateur ; les colonnes masquées (cosmétiques, ornements) ne sont jamais appariées. / EN: ⚠️ ADDED - each perk with its enhanced twin.
  const colonnesAffichees = useMemo(() => colonnes.map((col) => ({ col, items: (!db || col.masquee ? col.options.map((option): OptionJumelee<typeof option> => ({ option })) : apparierPerksAmeliores(col.options, (o) => typeEstAmeliore(db, o.hash))) })), [colonnes, db]);
  // FR : ⚠️ AJOUT (30/11/2026, draft-stats-arme, lot 4) - perks affichées (base + améliorée, dédoublonnées) ; ⚠️ CHANGÉ (19/12/2026, lot C1, C1-1) : elles servent à la LIGNE DE CRÉDIT Clarity de la fenêtre, plus à une section.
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

  if (!db) return <MessagePrerequis manifestManquant quoi="parcourir la collection d'armes" />;   // ⚠️ CHANGÉ (12/12/2026, A3.4)
  if (erreur) return <p style={{ fontSize: "0.9rem", color: "#e08080" }}>⚠️ Impossible de lire les armes dans les données du jeu : {erreur}</p>;
  if (!armes) return <p role="status" style={{ fontSize: "0.9rem", color: "#9a968a" }}>Lecture des armes dans les données du jeu… {lues > 0 ? `${lues} armes trouvées` : ""}</p>;

  return (
    <div>
      <p role="status" data-collections={obtenus ? "lues" : "non-lues"} style={{ fontSize: "0.8rem", margin: "0 0 0.6rem", color: obtenus ? "#7fd88f" : "#e0c080" }}>
        {obtenus ? "✅ Collections du compte lues : les armes jamais obtenues sont grisées." : `⚠️ Collections du compte non lues (${raisonCollections ?? "lecture en cours…"}) : aucune arme n'est grisée.`}
      </p>
      {/* FR : ⚠️ CHANGÉ (25/12/2026, C2-4b) - zone de recherche, rangée de filtres, « Plus de filtres » et barre de résultat : le composant commun `ExplorateurForge` (barre « sur T dans le jeu »). / EN: ⚠️ CHANGED - search field, filter row, "More filters" and result bar: the shared `ExplorateurForge` component. */}
      <ExplorateurForge
        texte={texte}
        onTexte={changerTexte}
        reglages={reglages}
        onReglages={appliqueReglage}
        types={valeursMenus.types}
        raretes={valeursMenus.raretes}
        archetypes={valeursMenus.archetypes}
        nbResultats={resultats.length}
        total={total}
        libelleTotal="dans le jeu"
        unite="armes"
        // FR : ⚠️ CHANGÉ (28/12/2026, ergonomie lot C2, C2-11) - la VALEUR d'une suggestion de perk est le NOM affiché (accentué), pas la clé normalisée : l'étiquette posée garde ses accents (« perk : Frénésie »), et le lien « Voir dans la Forge » emporte `perk:Frénésie`. Le résultat ne change pas (correspondance sur le nom normalisé) ; les espaces restent entre guillemets (`ChampRecherche.choisirSuggestion`). / EN: ⚠️ CHANGED - a perk suggestion's VALUE is the display NAME (accented), not the normalized key.
        suggestionsPerks={(debut) => (indexRecherche ? suggestionsPerks(indexRecherche, debut).map((x) => ({ valeur: x.nom, libelle: x.nom })) : [])}
        onIndexPerksDemande={demarrerIndex}
        indexPerksEnCours={indexEnCours}
        indexPerksLues={indexLues}
        lignesPlusDeFiltres={lignesPlusDeFiltres}
      />
      <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(17rem, 1fr))", gap: "0.5rem" }}>
        {resultats.slice(0, affichees).map((a) => {
          const etat = obtentionDe(a);
          const grise = etat === "jamais";
          return (
            <li key={a.hash}>
              <button data-arme={a.hash} data-obtention={etat} onClick={() => { setOuverte(a); setVoirInutiles(false); setDiagnostic(null); }} title={`Voir les perks possibles de ${a.nom}`}
                style={{ width: "100%", display: "flex", gap: "0.6rem", alignItems: "center", textAlign: "left", background: "#12151c", color: "var(--fa-texte)", border: `1px solid ${couleurRarete(a)}`, borderRadius: 8, padding: "0.4rem 0.5rem", cursor: "pointer", opacity: grise ? 0.4 : 1, filter: grise ? "grayscale(1)" : "none" }}>
                {/* FR : ⚠️ CHANGÉ (14/10/2026, v0.4.11) - la vignette est enveloppée pour recevoir le FILIGRANE DE SAISON en haut à gauche (comme en jeu). / EN: thumbnail wrapped to receive the season watermark. */}
                  <span style={{ position: "relative", display: "block", width: 44, height: 44, flexShrink: 0 }}>
                    {a.icone ? <img src={a.icone} alt="" width={44} height={44} style={{ borderRadius: 4, display: "block", border: `1px solid ${couleurRarete(a)}` }} /> : <span style={{ display: "block", width: 44, height: 44 }} />}
                    {a.icone && <FiligraneSaison db={db} itemHash={a.hash} taille={44} />}
                  </span>
                <span style={{ minWidth: 0 }}>
                  <strong style={{ display: "block", fontSize: "0.85rem" }}>{a.nom}</strong>
                  {/* FR : ⚠️ CHANGÉ (13/10/2026, v0.4.4), demande de l'utilisateur : quatre ICÔNES (type d'arme, élément, munitions, antichampion) à la place des mots « type · emplacement · élément » ; l'ARMATURE reste en texte ; la mention « Jamais obtenue » est retirée (redondante avec l'effet grisé, qui reste porté par `data-obtention`). EN: four icons replace the words; archetype stays; "never obtained" text removed. */}
                  <IconesArme db={db} itemHash={a.hash} type={a.type} slot={a.slot} texteAccessible={[a.type, LIBELLES_SLOT[a.slot], libelleElement(a.element)].filter(Boolean).join(", ")} />
                  {a.armature && <span data-armature="" style={{ display: "block", fontSize: "0.75rem", color: "#9a968a" }}>{a.armature}</span>}
                  {/* FR : ⚠️ AJOUT (25/12/2026, C2-4b) - étiquette `perk:` posée : la carte liste sous l'archétype les perks trouvées, en cyan (noms de l'index). / EN: ⚠️ ADDED - a `perk:` tag is set: the card lists the matching perks under the archetype, in cyan (index names). */}
                  {perksSurlignees.length > 0 && <span data-perks-trouves="" style={{ display: "block", fontSize: "0.75rem", color: "#52e7ff" }}>{perksTrouvees(explorableParHash.get(a.hash) ?? { cle: String(a.hash), hash: a.hash, nom: a.nom, slot: a.slot, element: a.element }).join(" · ")}</span>}
                  {!a.collectibleHash && <span style={{ fontSize: "0.75rem", color: "#9a968a" }}>Hors Collections du jeu</span>}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {resultats.length > affichees && (
        <BoutonEquerre onClick={() => setAffichees((n) => n + TAILLE_PAGE)}   /* ⚠️ CHANGÉ (16/12/2026, lot B, B11-forge, règle 2) - bouton texte → BoutonEquerre (attributs conservés, style géré par la charte). / EN: text button → BoutonEquerre. */>Afficher plus ({resultats.length - affichees} restantes)</BoutonEquerre>
      )}
      {ouverte && (
        <div onClick={() => setOuverte(null)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 50 }}>
          <div role="dialog" aria-modal="true" aria-label={`Perks possibles de ${ouverte.nom}`} onClick={(e) => e.stopPropagation()} style={{ background: "#12151c", border: `1px solid ${couleurRarete(ouverte)}`, borderRadius: 10, padding: "1rem", width: "min(44rem, 94vw)", maxHeight: "86vh", overflow: "auto", color: "var(--fa-texte)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem" }}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem" }}>
                <strong style={{ fontSize: "1rem" }}>{ouverte.nom}</strong>
                {/* FR : ⚠️ AJOUT (14/10/2026, v0.4.11) - ICÔNE DE SAISON directement à droite du nom (demande de l'utilisateur). / EN: season icon right of the name. */}
                <IconeSaison db={db} itemHash={ouverte.hash} />
              </span>
              {/* FR : ⚠️ CHANGÉ - croix → bouton charte « Fermer » (`actions.fermer`) ; même nom accessible. / EN: cross → charter "Close" button; same accessible name. */}
              <BoutonAction id="actions.fermer" libelle="Fermer" onClick={() => setOuverte(null)} hauteur="2.5rem" />
            </div>
            {/* FR : ⚠️ AJOUT (21/10/2026, Legendarium étape 5) - « Lire le Lore » : EN HAUT DE FICHE, JUSTIFIÉ À DROITE, SOUS LA CROIX (spécification §6), affiché UNIQUEMENT si l'objet a un Lore. / EN: ⚠️ ADDED - "Read the Lore": top of sheet, right-justified, under the close cross (spec §6), shown ONLY if the item has a lore. */}
            {onLireLore && <BoutonLireLore db={db} itemHash={ouverte.hash} nomObjet={ouverte.nom ?? ""} onLireLore={onLireLore} />}
            <p style={{ fontSize: "0.75rem", color: "#9a968a", margin: "0.2rem 0 0.6rem" }}>{[ouverte.type, ouverte.rarete, LIBELLES_SLOT[ouverte.slot], libelleElement(ouverte.element), ouverte.armature].filter(Boolean).join(" · ")} — consultation seule</p>
            <label style={{ fontSize: "0.8rem", display: "inline-flex", gap: "0.4rem", alignItems: "center", marginBottom: "0.6rem" }}>
              <input style={{ minWidth: "1.5rem", minHeight: "1.5rem" }} type="checkbox" checked={voirInutiles} onChange={(e) => setVoirInutiles(e.target.checked)} /> Afficher les perks inutiles
            </label>
            {/* FR : ⚠️ AJOUT (13/10/2026, v0.4.3) - `npm run dev` seulement : décrit les colonnes et options de cette arme avec leurs champs bruts, pour apprendre comment le Manifest relie un perk à sa version améliorée (voir `diagnosticPerksArme.ts`). / EN: dev-only diagnostic button. */}
            {import.meta.env.DEV && (
              <div style={{ marginBottom: "0.6rem" }}>
                <button onClick={() => setDiagnostic(obtenirDiagnosticPerksArme(db!, ouverte.hash))} style={{ fontSize: "0.72rem" }}>🔍 Diagnostic des perks de cette arme (à copier à Claude)</button>
                {diagnostic && <textarea readOnly value={diagnostic} onFocus={(e) => e.currentTarget.select()} rows={10} style={{ display: "block", width: "100%", marginTop: "0.4rem", fontSize: "0.7rem", background: "#0d0f14", color: "var(--fa-texte-2)", border: "1px solid #3a3f4b" }} />}
              </div>
            )}
            {colonnes.length === 0 && <p style={{ fontSize: "0.75rem", color: "#9a968a", margin: 0 }}>Aucune option trouvée pour cette arme.</p>}
            {/* FR : ⚠️ CHANGÉ (13/10/2026, v0.4.6) - la légende et les colonnes sont maintenant dessinées par le composant PARTAGÉ `ColonnesPerks` (même code que l'Inventaire de la Forge), sans changement d'affichage en consultation. / EN: ⚠️ CHANGED - columns now drawn by the shared component. */}
            {/* ⚠️ lot 3, point 6 : les perks recherchées sont surlignées dans la fenêtre de l'arme ouverte depuis un résultat. */}
            {/* FR : ⚠️ CHANGÉ (19/12/2026, lot C1, C1-1) - plus de prop `texteClarity` (le `title` des puces est remplacé par l'infobulle de perk, spec §2.2 endroit 2). / EN: ⚠️ CHANGED - no more `texteClarity` prop. */}
            <ColonnesPerks colonnes={colonnesAffichees} perksSurlignees={perksSurlignees.map((c) => c.cle)} />   {/* ⚠️ CHANGÉ (25/12/2026, C2-4b) : clés des étiquettes `perk:` du texte */}
            {/* FR : ⚠️ CHANGÉ (19/12/2026, lot C1, C1-1, spec §2.3) - la section « Community Research — Clarity » est RETIRÉE ; à sa place, la ligne de crédit (seulement si Clarity connaît au moins un perk de l'arme). / EN: ⚠️ CHANGED - section REMOVED; in its place, the credit line. */}
            <LigneCreditClarity perks={perksPourClarity} />
          </div>
        </div>
      )}
    </div>
  );
}
