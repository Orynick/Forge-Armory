// FR : ⚠️ AJOUT (24/12/2026, ergonomie lot C2, C2-4a) - explorateur de la Forge : zone de recherche à étiquettes, rangée de filtres à la charte, « Plus de filtres » et barre de résultat. Utilisé par InventaireArmes (C2-4a) et CollectionArmes (C2-4b) ; les cartes restent dans l'écran appelant. / EN: ⚠️ ADDED (2026-12-24, ergonomics lot C2, C2-4a) - Forge explorer: tag search field, charter filter row, "More filters" and result bar. Used by InventaireArmes (C2-4a) and CollectionArmes (C2-4b); the cards stay in the calling screen.
import { useState, type ReactElement, type ReactNode } from "react";
import ChampRecherche from "./charte/ChampRecherche";
import MenuChoix, { type OptionChoix } from "./charte/MenuChoix";
import PlusDeFiltres, { type LigneFiltre } from "./charte/PlusDeFiltres";
import BoutonEquerre from "./charte/BoutonEquerre";
import { analyserRequete, decouperPourAffichage, remplacerCriteres, valeursCritere, type CleCritere } from "../lib/recherche/requete";
import { CLES_ARMES, REGLAGES_ARMES_PAR_DEFAUT, type ReglagesArmes } from "../lib/forge/explorateurArmes";
import { ELEMENTS_FILTRE } from "../lib/manifest/doctrine";
import { LIBELLES_ELEMENT_FR } from "../data/libellesElements";
import { SOURCE_FILTER_SUGGESTIONS } from "../data/sourceFilter";
import { normaliser } from "../lib/manifest/search";

/** FR : libellés des emplacements d'arme (était dans InventaireArmes). / EN: weapon slot labels (was in InventaireArmes). */
export const LIBELLES_SLOT: Record<string, string> = { cinetique: "Cinétique", energie: "Énergétique", lourde: "Lourde" };

const AIDE_RECHERCHE = "En français ou en anglais · « perk: », « élément: », « effet: » · « + » obligatoire, « - » exclu, « \"phrase exacte\" »";

const OPTIONS_ANTI_CHAMPION: OptionChoix[] = [
  { valeur: "implacable", libelle: "Anti-Implacable" },
  { valeur: "surcharge", libelle: "Anti-Surchargé" },
  { valeur: "bloqueur", libelle: "Anti-Bloqueur" },
];

const OPTIONS_ELEMENT: OptionChoix[] = ELEMENTS_FILTRE.map((el) => ({
  valeur: el === "cinetique" ? "Cinétique" : LIBELLES_ELEMENT_FR[el],
  libelle: el === "cinetique" ? "Cinétique" : LIBELLES_ELEMENT_FR[el],
}));

const OPTIONS_SOURCE: OptionChoix[] = SOURCE_FILTER_SUGGESTIONS.map((e) => ({ valeur: e.valeur, libelle: `${e.prefixe}${e.libelle}` }));

const NEUTRE = "__tous__";

function normaliserSansEspacesTirets(texte: string): string {
  return normaliser(texte).replace(/[\s-]+/g, "");
}

export interface PropsExplorateurForge {
  texte: string;
  onTexte: (texte: string) => void;
  // FR : ⚠️ AJOUT (26/12/2026, C2-5a, décision 1) - facultatifs : quand `menus` et `onToutEffacer` sont fournis (armures), l'explorateur ne gère pas les réglages « armes » ; sans eux, comportement identique aux armes. / EN: ⚠️ ADDED - optional: when `menus` and `onToutEffacer` are provided (armor), the explorer does not handle the weapon settings; without them, identical to weapons.
  reglages?: ReglagesArmes;
  onReglages?: (r: ReglagesArmes) => void;
  /** FR : clés de critères du champ (défaut CLES_ARMES). / EN: criterion keys of the field (default CLES_ARMES). */
  clesPermises?: readonly CleCritere[];
  placeholder?: string;
  ariaLabel?: string;
  aide?: string;
  idChamp?: string;
  /** FR : remplace les 7 menus des armes dans la rangée (« Plus de filtres » et « ✕ Tout effacer » restent). / EN: replaces the 7 weapon menus in the row ("More filters" and "✕ Clear all" stay). */
  menus?: ReactNode;
  /** FR : remplace la remise à zéro des réglages par « ✕ Tout effacer ». / EN: replaces the settings reset of "✕ Clear all". */
  onToutEffacer?: () => void;
  /** FR : valeurs présentes dans la liste (avant filtre) pour les menus des armes ; inutilisées quand `menus` est fourni. / EN: values present in the (unfiltered) list, for the weapon menus; unused when `menus` is provided. */
  types?: string[];
  raretes?: string[];
  archetypes?: string[];
  /** FR : N résultats et T total (« sur T dans l'inventaire »). / EN: N results and T total ("sur T dans l'inventaire"). */
  nbResultats: number;
  total: number;
  libelleTotal: string;
  /** FR : unité du compteur (« armes » → « 1 arme », « Aucune arme »). / EN: counter unit ("armes" → "1 arme", "Aucune arme"). */
  unite: string;
  /** FR : suggestions de perks pour le champ (déclenche aussi la préparation de l'index). / EN: perk suggestions for the field (also triggers index preparation). */
  suggestionsPerks?: (debut: string) => Array<{ valeur: string; libelle: string }>;
  onIndexPerksDemande?: () => void;
  indexPerksEnCours?: boolean;
  indexPerksLues?: number;
  /** FR : lignes de « Plus de filtres » (l'écran choisit celles qui ont un sens pour son « Où »). / EN: "More filters" rows (the screen picks those meaningful for its "Où"). */
  lignesPlusDeFiltres: LigneFiltre[];
  /** FR : Inventaire seulement : bouton « Effacer toutes les simulations » dans la barre, s'il y en a. / EN: Inventory only: "Clear all simulations" button in the bar, when there are some. */
  nbSimulations?: number;
  onEffacerSimulations?: () => void;
  /** FR : ⚠️ AJOUT (27/12/2026, ergonomie lot C2, C2-6c2, spec §2.7) - bloc compact « Trouver un objet » : espacements serrés et PAS de barre « N … sur T … » (l'appelant affiche sa liste courte et son lien). Sans `compact`, la Forge ne change pas. / EN: ⚠️ ADDED - compact block: tighter spacing and NO "N of T" bar (the caller shows its short list and link). Without `compact`, the Forge is unchanged. */
  compact?: boolean;
}

export default function ExplorateurForge(props: PropsExplorateurForge): ReactElement {
  const { texte } = props;
  const reglages = props.reglages ?? REGLAGES_ARMES_PAR_DEFAUT;
  const clesPermises = props.clesPermises ?? CLES_ARMES;
  const [refusPerks, setRefusPerks] = useState(false);

  // FR : 4 perks au plus : une 5ᵉ étiquette perk: n'est pas ajoutée (les 4 premières sont gardées), le message s'affiche sous le champ. / EN: at most 4 perks: a 5th perk: tag is not added (the first 4 are kept), the message shows under the field.
  const changerTexte = (nouveau: string) => {
    const perks = analyserRequete(nouveau, clesPermises).criteres.filter((c) => c.cle === "perk" && !c.exclu).map((c) => c.valeur);
    if (perks.length > 4) {
      setRefusPerks(true);
      props.onTexte(`${remplacerCriteres(nouveau, "perk", perks.slice(0, 4), clesPermises)} `);   // espace finale : la dernière étiquette se pose
      return;
    }
    setRefusPerks(false);
    props.onTexte(nouveau);
  };

  const effacerTout = () => {
    setRefusPerks(false);
    props.onTexte("");
    if (props.onToutEffacer) props.onToutEffacer();
    else props.onReglages?.(REGLAGES_ARMES_PAR_DEFAUT);
  };

  // FR : ⚠️ CHANGÉ (28/12/2026, ergonomie lot C2, C2-11) - calcul PUR des suggestions (séparé du déclenchement de l'index), réutilisé par le message « Terminez le critère… » sans effet de bord au rendu. / EN: ⚠️ CHANGED - PURE suggestion calc (split from the index trigger), reused by the "Finish the criterion…" message with no render side effect.
  const calculerSuggestions = (cle: CleCritere, debut: string): Array<{ valeur: string; libelle: string }> => {
    const q = normaliser(debut);
    if (cle === "perk") return props.suggestionsPerks?.(debut) ?? [];
    if (cle === "element") return OPTIONS_ELEMENT.filter((o) => normaliser(o.valeur).includes(q) || normaliser(o.libelle).includes(q));
    if (cle === "type") return (props.types ?? []).map((t) => ({ valeur: t, libelle: t })).filter((o) => normaliserSansEspacesTirets(o.valeur).includes(normaliserSansEspacesTirets(debut)));
    if (cle === "source") return OPTIONS_SOURCE.filter((o) => normaliser(o.valeur).includes(q) || normaliser(o.libelle).includes(q));
    return [];
  };
  const suggestions = (cle: CleCritere, debut: string): Array<{ valeur: string; libelle: string }> => {
    if (cle === "perk" && debut.length >= 2) props.onIndexPerksDemande?.();
    return calculerSuggestions(cle, debut);
  };

  // FR : lien menus ⇄ étiquettes, une seule vérité (le texte) : les menus Type, Élément et Source lisent `valeursCritere` et écrivent `remplacerCriteres`. / EN: menu ⇄ tag link, one single truth (the text): Type, Element and Source menus read `valeursCritere` and write `remplacerCriteres`.
  const optionsType: OptionChoix[] = (props.types ?? []).map((t) => ({ valeur: t, libelle: t }));
  const valeurAffichage = (options: OptionChoix[], v: string, parCleAussi?: (option: OptionChoix, n: string) => boolean): string =>
    options.find((o) => o.valeur === v || normaliser(o.valeur) === normaliser(v) || (parCleAussi?.(o, normaliser(v)) ?? false))?.valeur ?? v;
  const valeursType = valeursCritere(texte, "type", clesPermises).map((v) => valeurAffichage(optionsType, v, (o, n) => normaliserSansEspacesTirets(o.valeur) === n));
  const valeursElement = valeursCritere(texte, "element", clesPermises).map((v) => {
    const n = normaliser(v);
    if (n === "arc" || n === "cryo-electrique") return "Cryo-électrique";
    if (n === "cinetique") return "Cinétique";
    return valeurAffichage(OPTIONS_ELEMENT, v);
  });
  const valeursSource = valeursCritere(texte, "source", clesPermises).map((v) => {
    const n = normaliser(v);
    return OPTIONS_SOURCE.find((o) => o.valeur === v || normaliser(o.libelle).includes(n))?.valeur ?? v;
  });

  const menuMultipleLie = (id: string, libelle: string, libelleNeutre: string, options: OptionChoix[], cle: CleCritere, valeurs: string[]) => (
    <MenuChoix
      id={id}
      libelle={libelle}
      multiple
      valeurNeutre={NEUTRE}
      options={[{ valeur: NEUTRE, libelle: libelleNeutre }, ...options]}
      valeurs={valeurs.length > 0 ? valeurs : [NEUTRE]}
      onChanger={(vs) => { const r = remplacerCriteres(texte, cle, vs.filter((v) => v !== NEUTRE), clesPermises); changerTexte(r ? `${r} ` : r); }}   // espace finale : les étiquettes posées se ferment
    />
  );

  const menuSimpleReglage = (id: string, libelle: string, libelleNeutre: string, options: OptionChoix[], valeur: string, applique: (v: string) => void, valeurNeutre = "tous") => (
    <MenuChoix
      id={id}
      libelle={libelle}
      valeurNeutre={valeurNeutre}
      options={[{ valeur: valeurNeutre, libelle: libelleNeutre }, ...options]}
      valeurs={[valeur]}
      onChanger={(vs) => applique(vs[0] ?? valeurNeutre)}
    />
  );

  const singulier = props.unite.endsWith("s") ? props.unite.slice(0, -1) : props.unite;
  const compteur = props.nbResultats === 0 ? `Aucune ${singulier}` : props.nbResultats === 1 ? `1 ${singulier}` : `${props.nbResultats} ${props.unite}`;

  // FR : ⚠️ CHANGÉ (28/12/2026, ergonomie lot C2, C2-11) - pendant la frappe d'un critère (`clé:début` en cours de saisie, clé permise avec ou sans accents), avec 0 résultat et AU MOINS UNE suggestion : le message « Terminez le critère… » remplace « Aucun objet ne correspond. » (attribut `data-critere-en-cours`). Sinon, « Aucun objet ne correspond. » reste. Le filtrage ne change pas (instantanés identiques). / EN: ⚠️ CHANGED - while typing a criterion (`key:prefix` in progress, allowed key with or without accents), with 0 results and AT LEAST ONE suggestion: the "Finish the criterion…" message replaces "No item matches." (attribute `data-critere-en-cours`). Otherwise unchanged; filtering untouched.
  const saisieEnCours = decouperPourAffichage(texte, clesPermises).saisie;
  const mCritere = /^([^:\s]+):([\s\S]*)$/.exec(saisieEnCours);
  const cleSaisie = mCritere ? (normaliser(mCritere[1]) as CleCritere) : null;
  const critereEnCours = props.nbResultats === 0 && !!mCritere && !!cleSaisie && clesPermises.includes(cleSaisie) && calculerSuggestions(cleSaisie, mCritere[2]).length > 0;

  return (
    <div data-explorateur-forge="">
      <ChampRecherche
        id={props.idChamp ?? "armes"}
        texte={texte}
        onChanger={changerTexte}
        clesPermises={clesPermises}
        placeholder={props.placeholder ?? "Nom, type ou perk…"}
        ariaLabel={props.ariaLabel ?? "Rechercher une arme"}
        aide={props.aide ?? AIDE_RECHERCHE}
        suggestions={suggestions}
      />
      {refusPerks && <p role="status" style={{ fontSize: "0.75rem", color: "#e0a080", margin: "0.25rem 0 0" }}>4 perks au plus.</p>}
      {props.indexPerksEnCours && <p role="status" data-progression-index-perks="" style={{ fontSize: "0.75rem", color: "#9a968a", margin: "0.25rem 0 0" }}>Indexation des perks… {props.indexPerksLues ?? 0} arme{(props.indexPerksLues ?? 0) > 1 ? "s" : ""} lue{(props.indexPerksLues ?? 0) > 1 ? "s" : ""}</p>}
      {/* FR : ⚠️ AJOUT (24/12/2026, C2-4a, relecture PR #147) - className fa-explorateur-rangée : le panneau « Plus de filtres » s'ouvre sous la rangée, pleine largeur, sans déplacer « ✕ Tout effacer » (charte.css). / EN: ⚠️ ADDED - fa-explorateur-rangée class: the "More filters" panel opens below the row, full width, without moving "✕ Tout effacer". */}
      <div data-rangée-filtres="" className="fa-explorateur-rangée" style={{ display: "flex", flexWrap: "wrap", gap: props.compact ? "0.3rem" : "0.5rem", alignItems: "center", margin: props.compact ? "0.3rem 0" : "0.5rem 0" }}>
        {/* FR : ⚠️ AJOUT (26/12/2026, C2-5a, décision 1) - `menus` fourni (armures) : il remplace les 7 menus des armes ; « Plus de filtres » et « ✕ Tout effacer » restent à leur place. / EN: ⚠️ ADDED - `menus` provided (armor): it replaces the 7 weapon menus; "More filters" and "✕ Clear all" stay in place. */}
        {props.menus ?? (
          <>
        {menuMultipleLie("armes-type", "Type d'arme", "Tous types d'arme", optionsType, "type", valeursType)}
        {menuSimpleReglage("armes-emplacement", "Emplacement", "Tous emplacements", Object.entries(LIBELLES_SLOT).map(([valeur, libelle]) => ({ valeur, libelle })), reglages.slot, (v) => props.onReglages?.({ ...reglages, slot: v }))}
        {menuMultipleLie("armes-element", "Élément", "Tous les éléments", OPTIONS_ELEMENT, "element", valeursElement)}
        {menuSimpleReglage("armes-rarete", "Rareté", "Toutes raretés", (props.raretes ?? []).map((r) => ({ valeur: r, libelle: r })), reglages.rarete, (v) => props.onReglages?.({ ...reglages, rarete: v }), "toutes")}
        <MenuChoix
          id="armes-source"
          libelle="Source"
          valeurNeutre="tous"
          options={[{ valeur: "tous", libelle: "Toutes les sources" }, ...OPTIONS_SOURCE]}
          valeurs={valeursSource.length > 0 ? [valeursSource[0]] : ["tous"]}
          onChanger={(vs) => { const r = remplacerCriteres(texte, "source", vs[0] === "tous" ? [] : [vs[0]], clesPermises); changerTexte(r ? `${r} ` : r); }}
        />
        {menuSimpleReglage("armes-anti-champion", "Anti-champion", "Tous anti-champions", OPTIONS_ANTI_CHAMPION, reglages.antiChampion, (v) => props.onReglages?.({ ...reglages, antiChampion: v }))}
        {menuSimpleReglage("armes-archetype", "Archétype", "Tous archétypes", (props.archetypes ?? []).map((a) => ({ valeur: a, libelle: a })), reglages.archetype, (v) => props.onReglages?.({ ...reglages, archetype: v }))}
          </>
        )}
        <PlusDeFiltres lignes={props.lignesPlusDeFiltres} />
        <BoutonEquerre data-tout-effacer="" onClick={effacerTout}>✕ Tout effacer</BoutonEquerre>
      </div>
      {/* FR : ⚠️ CHANGÉ (27/12/2026, C2-6c2) - en mode `compact`, la barre de résultat n'est PAS rendue (l'appelant affiche sa liste courte + son lien). / EN: ⚠️ CHANGED - in `compact` mode, the result bar is NOT rendered. */}
      {!props.compact && (
      <div data-barre-resultat="" data-nb-armes-possedees={props.nbResultats} style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", alignItems: "center", justifyContent: "space-between", margin: "0 0 0.5rem" }}>
        <p data-nb-armes-possedees={props.nbResultats} style={{ fontSize: "0.8rem", color: "#9a968a", margin: 0 }}>{compteur} sur {props.total} {props.libelleTotal}</p>
        {props.nbSimulations !== undefined && props.nbSimulations > 0 && props.onEffacerSimulations && (
          <BoutonEquerre taille="compacte" onClick={props.onEffacerSimulations} data-effacer-simulations="">✕ Effacer toutes les simulations ({props.nbSimulations})</BoutonEquerre>
        )}
      </div>
      )}
      {props.nbResultats === 0 && (
        <div style={{ margin: "0 0 0.5rem" }}>
          {/* ⚠️ CHANGÉ (28/12/2026, C2-11) : message « Terminez le critère… » quand un critère est en cours de frappe avec des suggestions. / EN: "Finish the criterion…" message while a criterion is being typed with suggestions. */}
          {critereEnCours
            ? <p data-critere-en-cours="" style={{ fontSize: "0.85rem", margin: "0 0 0.4rem" }}>Terminez le critère : choisissez une suggestion, ou tapez une espace.</p>
            : <p style={{ fontSize: "0.85rem", margin: "0 0 0.4rem" }}>Aucun objet ne correspond.</p>}
          <BoutonEquerre data-tout-effacer-aucun-resultat="" onClick={effacerTout}>✕ Tout effacer</BoutonEquerre>
        </div>
      )}
    </div>
  );
}
