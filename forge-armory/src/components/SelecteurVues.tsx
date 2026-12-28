// FR : ⚠️ AJOUT (06/10/2026, v0.3.5) - SÉLECTEUR DE VUES (Build Analyzer, Load-outs, Bibliothèque) avec les NOUVEAUX BOUTONS fournis par l'utilisateur (archive « forge-armory-boutons-final », conservée dans
// `ressources-installateur/forge-armory/boutons-selecteur/` ; les 6 SVG utilisés sont dans `public/boutons/`). Chaque bouton = logo + cadre + titre, un seul SVG (titre en TRACÉS : aucune police à charger), deux
// états : au repos et sélectionné (lueur). Les six SVG ont exactement le même cadre (viewBox 0 0 4316 1024) : affichés à la MÊME hauteur, la largeur suit, et la lueur reste DANS le cadre, donc la taille ne
// change pas au clic (règles d'intégration de l'archive). Les deux états sont superposés et on bascule leur opacité : pas de scintillement au changement d'image, les deux sont déjà chargés.
// Chemins : `import.meta.env.BASE_URL` (« / » dans le navigateur, « ./ » dans le logiciel installé) : un chemin absolu cassait déjà les badges de contexte dans le logiciel (voir BadgeContexte.tsx).
// EN: ⚠️ ADDED - VIEW SELECTOR with the user's NEW BUTTONS: one SVG per button and state (title as paths, no font), same frame, shown at the same height, glow stays inside the frame so size never changes on click;
// both states are stacked and cross-faded (no flicker).

import { useEffect, useRef, type CSSProperties } from "react";
// FR : ⚠️ AJOUT (pack v19) - le catalogue déclare désormais les onglets verticaux des tiroirs
// (`selecteur.tiroir-loadouts` / `selecteur.tiroir-solo`, cadre transposé 1024 × 4316, `orientation: "verticale"`).
// EN: the v19 catalogue declares the vertical drawer tabs (transposed 1024 × 4316 frame).
import { forgeAsset } from "../data/forge/forgeAssets";

// FR : ⚠️ AJOUT (23/10/2026, branche draft-optimiseur) - la vue « optimiseur » (page dédiée de
// l'optimiseur de build v2, ouverte par le bouton « ⚙️ Optimiser » de « Mon Build ») est un membre
// de `VueApp` MAIS PAS un onglet de ce sélecteur (elle ne figure pas dans `VUES`, comme « carriere »
// et « accomplissements » : pas de doublon de bouton).
// EN: the "optimizer" view (dedicated build optimizer v2 page, opened by "Mon Build"'s "⚙️ Optimize"
// button) is a member of `VueApp` BUT NOT a tab of this selector (not in `VUES`, like "carriere" and
// "accomplissements": no duplicate button).
export type VueApp = "analyseur" | "loadouts" | "forge" | "bibliotheque" | "carriere" | "accomplissements" | "optimiseur" | "compte";   // ⚠️ CHANGÉ (15/12/2026, lot B, B5.1) : + « compte » (5ᵉ onglet, espace Compte) ; « carriere »/« accomplissements » restent des valeurs LEGACY qui mènent à « compte » (DashboardPage les aiguille). / EN: + "compte" (5th tab, Account space); "carriere"/"accomplissements" remain LEGACY values routed to "compte".

// FR : ⚠️ CHANGÉ (07/10/2026, v0.3.16) - les fichiers viennent du catalogue de l'archive « forge-armory-app-assets » (`urlVisuel`, identifiants `selecteur.<vue>.repos|selectionne`) au lieu de chemins écrits ici. / EN: ⚠️ CHANGED - files now come from the supplied catalogue.
import { urlVisuel } from "../lib/visuelsForge";

/** FR : l'ordre est celui demandé : Build Analyzer, Load-outs, Forge, Legendarium (Forge ajoutée en v0.4.0 ; « Bibliothèque » renommée « Legendarium » en v0.4.4). / EN: the requested order. */
/** FR : ⚠️ 22/10/2026 (TODO §25, retour utilisateur « les boutons apparaissent en double ») : les PAGES « Carrière » et « Accomplissements » du compte (ouvertes par les boutons du même nom du bloc Connexion ; `VueApp` = « carriere » / « accomplissements ») ne SONT PAS des onglets de ce sélecteur : elles ne figurent PAS dans `VUES`, pour ne pas doublonner les boutons du bloc Connexion. Le sélecteur garde ses QUATRE onglets de navigation. ⚠️ CHANGÉ (15/12/2026, lot B, B5.1) : CINQ onglets depuis B5 — « Compte » ajouté EN DERNIER (les rubriques Carrière/Accomplissements/Connexion vivent DANS la vue « compte », plus ici). / EN: FIVE tabs since B5 — "Compte" added LAST. */
const VUES: { valeur: VueApp; libelle: string; fichier: string }[] = [
  { valeur: "analyseur", libelle: "Build Analyzer", fichier: "build-analyzer" },
  { valeur: "loadouts", libelle: "Load-outs", fichier: "loadouts" },
  { valeur: "forge", libelle: "Forge", fichier: "forge" },   // ⚠️ AJOUT (12/10/2026, v0.4.0) : nouvel onglet, entre Load-outs et Bibliothèque (demande de l'utilisateur)
  // FR : ⚠️ CHANGÉ (13/10/2026, v0.4.4), demande de l'utilisateur : le bouton « Bibliothèque » devient « LEGENDARIUM » (visuels de l'archive v5 : `selecteur.legendarium.*`). L'IDENTIFIANT INTERNE reste « bibliotheque » (la vue choisie est mémorisée et les tests la nomment ainsi) : seuls le libellé affiché, lu par les lecteurs d'écran, et les images changent. / EN: ⚠️ CHANGED - the "Library" button is now "Legendarium"; the internal id stays "bibliotheque" (the chosen view is remembered).
  { valeur: "bibliotheque", libelle: "Legendarium", fichier: "legendarium" },
  // FR : ⚠️ AJOUT (15/12/2026, lot B, B5.1) : 5ᵉ onglet « Compte » EN DERNIER (espace Compte : Carrière, Accomplissements, Connexion — PageCompte.tsx). Le bouton est ALLUMÉ quand la vue est « compte » (DashboardPage normalise les anciennes valeurs « carriere »/« accomplissements » en « compte »). Visuels `selecteur.compte.repos|selectionne` déjà au catalogue (archive v26) : AUCUN repli BoutonEquerre. / EN: 5th "Compte" tab LAST (Account space) — lit whenever the view is "compte".
  { valeur: "compte", libelle: "Compte", fichier: "compte" },
];

/**
 * FR : ⚠️ AJOUT (07/10/2026, v0.3.11) - UN bouton stylisé du sélecteur, utilisable SEUL (demande de l'utilisateur : dans la confirmation d'enregistrement, remplacer le bouton texte « Ouvrir l'onglet Load-outs » par le bouton stylisé du
 * sélecteur, à 28 px). Même dessin, mêmes deux états superposés, même éclaircissement au survol que dans le sélecteur ; `hauteur` (par exemple « 28px ») remplace la hauteur du sélecteur, la largeur suit le rapport du cadre.
 * Dans le sélecteur il garde son rôle d'onglet (`roleOnglet`) ; seul, c'est un simple bouton d'action : son libellé reste accessible (`aria-label`, infobulle) puisque le titre est dans l'image.
 * EN: ⚠️ ADDED - ONE stylised selector button, usable on its own, at any height (here 28 px in the save confirmation).
 */
export function BoutonVue({ vue, libelle, actif = false, hauteur, roleOnglet = false, onClick }: { vue: VueApp; libelle: string; actif?: boolean; hauteur?: string; roleOnglet?: boolean; onClick: () => void }) {
  const fichier = VUES.find((v) => v.valeur === vue)!.fichier;
  return (
    <button
      type="button"
      role={roleOnglet ? "tab" : undefined}
      aria-selected={roleOnglet ? actif : undefined}
      aria-label={libelle}
      title={libelle}
      className="bouton-vue"
      data-actif={actif}
      data-vue={vue}
      onClick={onClick}
      style={hauteur ? ({ "--hauteur-bouton": hauteur } as CSSProperties) : undefined}
    >
      <img className="bouton-vue__repos" src={urlVisuel(`selecteur.${fichier}.repos`)} alt="" draggable={false} />
      <img className="bouton-vue__actif" src={urlVisuel(`selecteur.${fichier}.selectionne`)} alt="" draggable={false} />
    </button>
  );
}

/**
 * FR : ⚠️ AJOUT (13/10/2026, v0.4.4) - BOUTON STYLISÉ d'un SOUS-MENU de la Forge (« Collection », « Inventaire »), demande de l'utilisateur : « une fois les tests réalisés, on utilisera le bouton stylisé pour sélectionner la Collection (archive v4) ; pour l'Inventaire, un bouton au format du sélecteur » (option 2 du 13/10/2026). Mêmes images à deux états superposés, mêmes règles CSS (`bouton-vue` : survol, anneau de focus clavier,
 * lueur contenue dans le cadre) et même cadre 4316 × 1024 que les boutons du sélecteur principal ; seule la hauteur diffère (`hauteur`, 2,75 rem par défaut : au-dessus du minimum de 40 px de la charte). C'est un ONGLET (`role="tab"`) : son nom est dans `aria-label` puisque le titre est dans l'image.
 * EN: ⚠️ ADDED - stylised button of a Forge sub-menu (Collection, Inventory): same two stacked states and CSS as the main selector, smaller height.
 */
export function BoutonSousMenu({ identifiant, libelle, actif, hauteur, taille = "standard", onClick, objetLogo, desactive = false, raison }: { identifiant: "collection" | "inventaire" | "armes" | "armures" | "optimisation" | "souhaits"; libelle: string; actif: boolean; hauteur?: string; /** FR : ⚠️ AJOUT (27/12/2026, ergonomie lot C2, C2-6c2, spec §2.7/§9) - `"compacte"` : bouton compact (bloc compact « Trouver un objet ») ; sans `taille`, la Forge ne change pas (`hauteur` ou 2,75 rem par défaut). / EN: ⚠️ ADDED - "compact": 24 px-high button (compact block); without `taille`, the Forge is unchanged. */ taille?: "standard" | "compacte"; onClick: () => void; objetLogo?: string; desactive?: boolean; raison?: string }) {
  // FR : ⚠️ CHANGÉ (28/12/2026, ergonomie lot C2, C2-11, décision d'Ory) - bouton « compacte » (bloc « Trouver un objet ») : 24 px → 32 px de haut ; la Forge ne change pas (`hauteur` ou 2,75 rem). / EN: ⚠️ CHANGED - "compact" button: 24 px → 32 px high; the Forge is unchanged.
  const hauteurEffective = taille === "compacte" ? "32px" : (hauteur ?? "2.75rem");
  // FR : ⚠️ CHANGÉ (30/10/2026, retour de l'utilisateur : « vérifie les boutons Armes et Armures, c'est pas cohérent ») - le composant sert AUSSI aux boutons « Armes », « Armures » et « Optimisation » de la barre de la Forge (boutons stylisés de la charte, `selecteur.armes|armures|optimisation`, deux états chacun) : même cadre, même hauteur, même survol, même lueur que « Collection » et « Inventaire » ; `objetLogo` pose `data-objet-logo` (les tests et le câblage s'y accrochent). / EN: ⚠️ CHANGED - also used for the Weapons / Armor / Optimization buttons: same charter artwork as Collection / Inventory.
  // FR : ⚠️ CHANGÉ (24/12/2026, ergonomie lot C2, C2-3) - `desactive` grise le bouton sans le retirer du clavier : aria-disabled et raison lisible, mais clic et Entrée sans effet. / EN: ⚠️ CHANGED - `desactive` dims the button without removing it from keyboard navigation: aria-disabled and readable reason, with no click or Enter action.
  return (
    <button
      type="button"
      role="tab"
      aria-selected={actif}
      aria-disabled={desactive || undefined}
      aria-label={libelle}
      title={desactive ? (raison ?? libelle) : libelle}
      className={desactive ? "bouton-vue bouton-vue--desactive" : "bouton-vue"}
      data-actif={actif}
      data-desactive={desactive ? "" : undefined}
      data-sous-menu={identifiant}
      data-objet-logo={objetLogo}
      onClick={desactive ? undefined : onClick}
      style={{ "--hauteur-bouton": hauteurEffective } as CSSProperties}
      data-taille-bouton={taille}
    >
      {/* FR : ⚠️f AJOUT (02/12/2026, chantier draft-souhaits, TODO §29, décision §6.1 de la spec) - PLACEHOLDER TEXTE tant que l'icône de l'utilisateur n'est pas livrée : si le visuel `selecteur.<identifiant>` n'existe pas au catalogue, le bouton affiche son LIBELLÉ stylé (même cadre, même hauteur — l'icône remplacera le texte dès livraison, sans changer ce câblage). / EN: text placeholder until the user's icon ships. */}
      {urlVisuel(`selecteur.${identifiant}.repos`)
        ? <>
            <img className="bouton-vue__repos" src={urlVisuel(`selecteur.${identifiant}.repos`)} alt="" draggable={false} />
            <img className="bouton-vue__actif" src={urlVisuel(`selecteur.${identifiant}.selectionne`)} alt="" draggable={false} />
          </>
        : <span data-bouton-vue-texte="" style={{ fontWeight: 600, fontSize: taille === "compacte" ? "0.75rem" : "0.85rem", color: actif ? "#e8ebef" : "var(--fa-texte-2)", letterSpacing: "0.02em" }}>{libelle}</span>}   {/* ⚠️ CHANGÉ (28/12/2026, C2-11) : libellé de repli « compacte » : 0,7 rem → 0,75 rem. / EN: fallback label: 0.7rem → 0.75rem. */}
    </button>
  );
}

export default function SelecteurVues({ vue, onChanger }: { vue: VueApp; onChanger: (vue: VueApp) => void }) {
  return (
    <div role="tablist" aria-label="Vue" className="selecteur-vues">
      {VUES.map((opt) => (
        <BoutonVue key={opt.valeur} vue={opt.valeur} libelle={opt.libelle} actif={vue === opt.valeur} roleOnglet onClick={() => onChanger(opt.valeur)} />
      ))}
    </div>
  );
}

/**
 * FR : ⚠️ AJOUT (pack v19) - ONGLET VERTICAL d'un tiroir latéral : la plaque verticale de la charte
 * (famille `selecteur`, cadre transposé 1024 × 4316) affichée en HAUTEUR fixe (`hauteurMinPx` du
 * catalogue, 160 px), largeur auto (règle TAILLE-DES-BOUTONS : jamais largeur + hauteur en CSS).
 * Le compteur dynamique (nombre de load-outs, score Solo) reste en texte HTML à côté : le texte de
 * l'image est en tracés, donc fixe. / EN: vertical tab of a side drawer; the dynamic counter stays HTML text.
 */
export function BoutonTiroir({ id, libelle, infobulle, compteur, cote, onClick, onMargeChange }: { id: "selecteur.tiroir-loadouts" | "selecteur.tiroir-solo"; libelle: string; infobulle: string; compteur?: string; cote: "left" | "right"; onClick: () => void; onMargeChange?: (marge: number) => void }) {
  const a = forgeAsset(id);
  const hauteur = a?.hauteurMinPx ?? 160;
  const refBouton = useRef<HTMLButtonElement>(null);
  // FR : ⚠️ AJOUT (20/12/2026, lot C1, C1-4) - mesurer la largeur réelle et ne transmettre que la marge additionnelle manquante, sans double dégagement avec le `.app-shell` (décision d'Ory). / EN: measure the real width and report only the missing additional margin, without double spacing with the app shell (Ory's decision).
  useEffect(() => {
    const bouton = refBouton.current;
    if (!bouton || !onMargeChange) return;
    const mesurer = () => {
      const shell = bouton.closest(".app-shell");
      const reservation = shell
        ? Math.max(0, document.documentElement.clientWidth - shell.getBoundingClientRect().right) + (parseFloat(getComputedStyle(shell).paddingRight) || 0)
        : 0;
      onMargeChange(Math.max(0, bouton.getBoundingClientRect().width + 4 - reservation));
    };
    mesurer();
    const observateur = new ResizeObserver(mesurer);
    observateur.observe(bouton);
    window.addEventListener("resize", mesurer);
    return () => { observateur.disconnect(); window.removeEventListener("resize", mesurer); onMargeChange(0); };
  }, [onMargeChange]);
  return (
    <button
      ref={refBouton}
      type="button"
      aria-label={libelle}
      title={infobulle}
      onClick={onClick}
      style={{ position: "fixed", top: "40%", zIndex: 900, display: "flex", flexDirection: "column", alignItems: "center", gap: "0.25rem", padding: "0.3rem 0.2rem", border: 0, background: "transparent", cursor: "pointer", borderRadius: cote === "right" ? "6px 0 0 6px" : "0 6px 6px 0", ...(cote === "right" ? { right: 0 } : { left: 0 }) } as CSSProperties}
    >
      <img src={urlVisuel(id)} alt="" draggable={false} style={{ display: "block", height: hauteur, width: "auto" }} />
      {compteur && <span style={{ fontSize: "0.75rem", color: "var(--fa-texte-2)" }}>{compteur}</span>}
    </button>
  );
}
