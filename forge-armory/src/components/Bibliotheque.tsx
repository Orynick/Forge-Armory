// FR : ⚠️ CHANGÉ (13/10/2026, v0.4.4) : cette page s'appelle maintenant « LEGENDARIUM » (ancienne « Bibliothèque », demande de l'utilisateur) ; le fichier et l'identifiant interne gardent l'ancien nom.
// FR : ⚠️ AJOUT (28/09/2026, v0.2.8) - Bibliothèque, outil annexe de consultation du lore (demande de l'utilisateur), affichée via le sélecteur placé sous le bloc Connexion.
// FR : ⚠️ CHANGÉ (21/10/2026, étape 2, chantier Legendarium) - le panneau « en construction » est REMPLACÉ par la bibliothèque de Lore (spécification §4, verrouillée) : trois zones (bandeau titre + recherche + indicateur de cache ; colonne latérale sections → livres ; zone de lecture avec précédent/suivant), palette « Parchemin / Hologramme » verrouillée, Grimoire D1 = REPLI STATIQUE EMBARQUÉ (6 livres / 834 cartes FR, hors-ligne — l'API D1 de Bungie ne sert plus de contenu, diagnostic du 21/10/2026), sections D2 depuis le Manifest via le cache existant. LECTURE PASSIVE : aucun état persistant, aucune écriture, aucun impact sur le scoring. Les props `pageCible` / `provenance` / `onRetourObjet` préparent l'étape 5 (lien profond depuis les fiches Détails + bouton de retour). Le module `grimoire` (et son JSON de 930 Ko) est importé DYNAMIQUEMENT : le bundle principal n'en porte pas le poids, le chunk n'est chargé qu'à l'ouverture de la page.
// EN: ⚠️ CHANGED - the "under construction" panel is REPLACED by the Lore library (spec §4, locked): three zones (header with title + search + cache indicator; sidebar sections → books; reading zone with previous/next), locked "Parchment / Hologram" palette, D1 Grimoire = EMBEDDED STATIC FALLBACK (6 books / 834 French cards, offline — Bungie's D1 API no longer serves content, diagnostic of 21/10/2026), D2 sections from the Manifest via the existing cache. PASSIVE READING: no persisted state, no writes, no scoring impact.

import { Database } from "sql.js";
import { useEffect, useMemo, useState } from "react";
import MessagePrerequis from "./MessagePrerequis";   // ⚠️ AJOUT (12/12/2026, ergonomie lot A, A3.4)
// ⚠️ CHANGÉ (27/12/2026, ergonomie lot C2, C2-7, spec §2.8) : le champ du Legendarium devient le `ChampRecherche` commun (étiquettes, suggestions `rubrique:`) ; le surlignage reçoit le texte SANS les critères `rubrique:` (nouvelle prop `motCleSurlignage` de ZoneLecture). / EN: CHANGED - the Legendarium field becomes the shared `ChampRecherche` (tags, `rubrique:` suggestions); highlighting gets the text WITHOUT `rubrique:` criteria (new `motCleSurlignage` prop of ZoneLecture).
import { SECTIONS, categoriesDeLegendes, livresDeSection, ordrePages, rechercherPages, trouverPage, rubriquesLegendarium, CLES_LEGENDARIUM } from "../lib/legendarium/modele";
import ChampRecherche from "./charte/ChampRecherche";   // ⚠️ AJOUT (27/12/2026, C2-7) : champ à étiquettes commun. / EN: shared tag-based search field.
import { analyserRequete, etiquettesDe, retirerEtiquette, type CleCritere } from "../lib/recherche/requete";   // ⚠️ AJOUT (27/12/2026, C2-7) : calcul du texte de surlignage (sans les critères). / EN: highlight text (criteria stripped).
import { segmentsSurlignes } from "../lib/legendarium/surlignage";   // ⚠️ AJOUT (16/12/2026, lot B, B10) : surlignage des termes positifs dans la page lue. / EN: highlighting of positive terms in the read page.
import BoutonEquerre from "./charte/BoutonEquerre";   // ⚠️ AJOUT (16/12/2026, lot B, B10) : barre « Résultat i / N » en boutons charte (Précédent/Suivant avec raisonDesactive). / EN: charter buttons for the "Result i / N" bar.
import type { DiagnosticLore } from "../lib/legendarium/modele";   // ⚠️ AJOUT (21/10/2026, suite 8) : type du diagnostic dev des Lores (bouton « Lire le Lore » absent)
import type { ResultatRechercheLore } from "../lib/legendarium/modele";
import { PALETTE, ereDeSection } from "../lib/legendarium/palette";
import type { DiagnosticGrimoire } from "../lib/legendarium/grimoire"; // ⚠️ type uniquement : le module (et son JSON de 930 Ko) est importé dynamiquement plus bas
import type { CategorieLore, GroupeClassePages, LivreLore, PageLore, ProvenanceObjet, SectionLegendarium } from "../lib/legendarium/types";
import { urlIcone, normaliserRecherche } from "../lib/manifest/search";   // ⚠️ CHANGÉ (27/12/2026, C2-7) : `normaliserRecherche` aussi importé (suggestions de `rubrique:`). / EN: normaliserRecherche too (`rubrique:` suggestions). ⚠️ AJOUT (21/10/2026, suite 10) : URL complète des couvertures de livres (chemin relatif Bungie → https://www.bungie.net…)
import IconeClasse, { LIBELLES as LIBELLES_CLASSE } from "./icones/IconeClasse";   // ⚠️ AJOUT (22/10/2026, suite 13) : icône locale de classe (repli si le Manifest n'en porte pas)
import { rendreExportLore, telechargerExport } from "../lib/legendarium/exportImage";   // ⚠️ AJOUT (22/10/2026, bonus Legendarium) : export infographique (JPEG/PNG) de la page de Lore

interface Props {
  db: Database | null;
  /** FR : lien profond vers une page (forme `lore:<hashLore>` ou `item:<hashObjet>`) — branché à l'étape 5 (fiches Détails). / EN: deep link to a page — wired at step 5 (Details sheets). */
  pageCible?: string;
  /** FR : provenance transitoire (page atteinte depuis une fiche Détails) → bouton de retour vers l'objet. Jamais persistée. / EN: transient origin (page reached from a Details sheet) → back button to the item. Never persisted. */
  provenance?: ProvenanceObjet;
  /** FR : action du bouton de retour vers l'objet (même mécanique que le bouton « Forge »). / EN: back-to-item action (same mechanics as the "Forge" button). */
  onRetourObjet?: () => void;
}

/** FR : bandeau supérieur (spécification §4 zone 1) : titre, recherche par mots-clés (toujours accessible), indicateur de cache. / EN: top banner (spec §4 zone 1): title, keyword search (always available), cache indicator. */
// FR : ⚠️ CHANGÉ (22/10/2026, suite 15) - la recherche accepte les guillemets (phrase exacte), + (terme obligatoire), - (terme exclu) ; la case « Aa » active le RESPECT DE LA CASSE (désactivé par défaut = comportement historique insensible à la casse). / EN: CHANGED - search supports quotes (exact phrase), + (required term), - (excluded term); the "Aa" checkbox enables CASE SENSITIVITY (off by default = historical case-insensitive behavior).
export function BandeauLegendarium({ motCle, onChangerMotCle, dbPresent, nbResultats, respecterCasse, onChangerRespecterCasse, rubriques }: { motCle: string; onChangerMotCle: (m: string) => void; dbPresent: boolean; nbResultats: number; respecterCasse: boolean; onChangerRespecterCasse: (v: boolean) => void; /** FR : ⚠️ AJOUT (27/12/2026, C2-7) - rubriques du Legendarium, pour les suggestions de `rubrique:` (prop optionnelle : les rendus de test existants ne la passent pas). / EN: ADDED - the Legendarium rubriques, for `rubrique:` suggestions (optional prop). */ rubriques?: string[] }) {
  // FR : ⚠️ AJOUT (27/12/2026, C2-7) - suggestions de `rubrique:` : les rubriques dont le nom normalisé COMMENCE PAR ce qui est tapé (normalisé), 8 au plus, sans doublon (la liste est déjà dédoublonnée) ; `[]` pour toute autre clé. / EN: ADDED - `rubrique:` suggestions: rubriques whose normalized name STARTS WITH the normalized input, at most 8, deduplicated; `[]` for any other key.
  const suggestionsRubriques = (cle: CleCritere, debut: string): { valeur: string; libelle: string }[] => {
    if (cle !== "rubrique" || !rubriques) return [];
    const d = normaliserRecherche(debut);
    const out: { valeur: string; libelle: string }[] = [];
    for (const r of rubriques) {
      if (out.length >= 8) break;
      if (normaliserRecherche(r).startsWith(d)) out.push({ valeur: r, libelle: r });
    }
    return out;
  };
  return (
    <header data-bandeau-legendarium="">
      <h3><span>Legendarium</span></h3>
      <div style={{ display: "flex", gap: "0.6rem", alignItems: "center", flexWrap: "wrap" }}>
        {/* ⚠️ CHANGÉ (27/12/2026, ergonomie lot C2, C2-7, spec §2.8) : le champ devient le `ChampRecherche` commun (étiquettes « × », suggestions), comme la Forge ; seule clé permise : `rubrique`. `aria-label` et `placeholder` gardés au caractère près (les tests les visent). / EN: CHANGED - the field becomes the shared `ChampRecherche` (tags « × », suggestions), like the Forge; only `rubrique` allowed. aria-label and placeholder kept verbatim. */}
        <div style={{ flex: "1 1 16rem", minWidth: "12rem" }}>
          <ChampRecherche
            id="legendarium"
            texte={motCle}
            onChanger={onChangerMotCle}
            clesPermises={CLES_LEGENDARIUM}
            placeholder="Rechercher un mot-clé…"
            aide={'« + » obligatoire, « - » exclu, « "phrase exacte" », « rubrique: »'}
            ariaLabel="Rechercher dans le Lore"
            suggestions={suggestionsRubriques}
          />
        </div>
        {/* ⚠️ AJOUT (22/10/2026, suite 15) : case « Aa » = respecter la casse (recherche avancée : guillemets, +, -). EN MEMOIRE uniquement. */}
        <label title="Respecter la casse (Aa) — sinon la recherche ignore majuscules/minuscules" style={{ display: "flex", alignItems: "center", gap: "0.25rem", fontSize: "0.8rem", color: "#9a968a", cursor: "pointer", userSelect: "none", whiteSpace: "nowrap" , minHeight: "1.5rem"}}>
          <input type="checkbox" data-respecter-casse="" checked={respecterCasse} onChange={(e) => onChangerRespecterCasse(e.target.checked)} />
          <span style={{ fontWeight: 600 }}>Aa</span>
        </label>
        {motCle.trim() !== "" && <span style={{ fontSize: "0.8rem", color: "#9a968a" }}>{nbResultats} résultat(s)</span>}
      </div>
      {dbPresent ? (
        <p style={{ margin: "0.4rem 0 0.6rem", fontSize: "0.8rem", color: "#7fd88f" }}>
          ✅ Données du jeu chargées : le Legendarium aura tout ce qu'il lui faut.
        </p>
      ) : (
        // ⚠️ CHANGÉ (12/12/2026, A3.4) : « ⚠️ Manifest pas encore chargé. Chargez-le… » → message de prérequis AVEC bouton « Charger les données du jeu ».
        <MessagePrerequis manifestManquant quoi="lire le Legendarium" />
      )}
    </header>
  );
}

/** FR : ⚠️ AJOUT (21/10/2026, suite 10) - hiérarchie EN JEU de la section « Légendes D2 » : catégorie → livre → pages. ⚠️ CHANGÉ (22/10/2026, suite 11, remarques utilisateur) : (1) les catégories sont des SECTIONS REPLIABLES (déplier/replier), REPLIÉES PAR DÉFAUT ; (2) les tuiles de livres N'AFFICHENT PLUS la couverture d'illustration (inutile dans le menu de sélection) : titre + nombre de pages seulement. La couverture reste affichée EN HAUT de la page de lecture (`data-couverture-page`). / EN: ADDED - the IN-GAME hierarchy of the "Légendes D2" section: category → book → pages. CHANGED - the categories are COLLAPSIBLE sections, COLLAPSED BY DEFAULT; the book tiles NO LONGER show the cover illustration (useless in the selection menu): title + page count only. The cover stays at the TOP of the reading page (`data-couverture-page`). */
export function ArbreCategories({ categories, pageId, onOuvrirLivre }: {
  categories: CategorieLore[];
  pageId: string | null;
  onOuvrirLivre: (l: LivreLore) => void;
}) {
  // FR : ⚠️ AJOUT (22/10/2026, suite 11) - état des catégories dépliées, EN MÉMOIRE UNIQUEMENT (lecture passive). Toutes repliées par défaut.
  const [ouvertes, setOuvertes] = useState<Set<number>>(new Set());
  const basculer = (hash: number) => {
    setOuvertes((prev) => {
      const next = new Set(prev);
      if (next.has(hash)) next.delete(hash); else next.add(hash);
      return next;
    });
  };
  return (
    <div data-arbre-categories="">
      {categories.map((cat) => {
        const ouverte = ouvertes.has(cat.hash);
        return (
          <section key={cat.hash} data-categorie={cat.hash} style={{ marginBottom: "0.35rem" }}>
            <button
              data-categorie-titre=""
              data-categorie-replier=""
              aria-expanded={ouverte}
              onClick={() => basculer(cat.hash)}
              style={{ margin: 0, fontSize: "0.8rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em", color: "#9a968a", display: "flex", alignItems: "center", gap: "0.35rem", background: "none", border: "none", cursor: "pointer", padding: "0.15rem 0", textAlign: "left", width: "100%" , minHeight: "1.5rem"}}
            >
              <span aria-hidden="true" style={{ fontSize: "0.75rem", width: "0.8rem", display: "inline-block" }}>{ouverte ? "▾" : "▸"}</span>
              {cat.icone && <img src={urlIcone(cat.icone)} alt="" width={14} height={14} style={{ borderRadius: "2px" }} />}
              {cat.titre}
            </button>
            {ouverte && (
              <ul data-livres-categorie="" style={{ listStyle: "none", margin: "0.2rem 0 0.4rem", padding: 0, paddingLeft: "1rem" }}>
                {cat.livres.map((l) => (
                  <li key={l.id}>
                    {/* ⚠️ CHANGÉ (22/10/2026, suite 12) : LigneLivre — compteur de pages justifié à droite, SUR UNE LIGNE (remarque utilisateur). */}
                    <LigneLivre titre={l.titre} nbPages={l.pages.length} actif={l.pages.some((p) => p.id === pageId)} onClick={() => onOuvrirLivre(l)} dataAttr={{ "data-livre": l.id }} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}

/** FR : ⚠️ AJOUT (22/10/2026, suite 12) - UNE LIGNE de livre dans la colonne latérale : le titre (tronqué avec « … » si trop long) + le NOMBRE DE PAGES JUSTIFIÉ À DROITE, SUR UNE SEULE LIGNE (remarque utilisateur : « fait tenir l'affichage du nombre de pages sur une ligne… justifiée à droite du menu de sélection »). Le titre s'étire (`flex: 1`), le compteur reste collé à droite (`marginLeft: "auto"`). / EN: ADDED - ONE book line in the sidebar: the title (truncated with "…" if too long) + the PAGE COUNT JUSTIFIED TO THE RIGHT, ON ONE SINGLE LINE (user remark: "keep the page count on one line… justified to the right of the selection menu"). The title stretches (`flex: 1`), the counter stays glued to the right (`marginLeft: "auto"`). */
function LigneLivre({ titre, nbPages, actif, onClick, dataAttr }: {
  titre: string;
  nbPages: number;
  actif: boolean;
  onClick: () => void;
  /** FR : attribut(s) data-* posé(s) sur le bouton (ex: `{ "data-livre": l.id }` pour un livre, `{ "data-page": p.id }` pour une page directe). / EN: data-* attribute(s) on the button (e.g. `{ "data-livre": l.id }` for a book, `{ "data-page": p.id }` for a direct page). */
  dataAttr?: Record<string, string>;
}) {
  return (
    <button
      {...dataAttr}
      aria-current={actif ? "page" : undefined}
      onClick={onClick}
      title={`${titre} — ${nbPages} page${nbPages > 1 ? "s" : ""}`}
      style={{ background: "none", border: "none", cursor: "pointer", padding: "0.1rem 0", fontSize: "0.82rem", color: actif ? "#e8e4d8" : "#9a968a", textAlign: "left", display: "flex", alignItems: "baseline", width: "100%", gap: "0.4rem" , minHeight: "1.5rem"}}
    >
      <span style={{ flex: "1 1 auto", minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{titre}</span>
      <span style={{ marginLeft: "auto", flexShrink: 0, fontSize: "0.75rem", color: "#9a968a", whiteSpace: "nowrap" }}>{nbPages} page{nbPages > 1 ? "s" : ""}</span>
    </button>
  );
}

/** FR : ⚠️ AJOUT (22/10/2026, suite 11) - un GROUPE REPLIABLE de livres (dans la colonne latérale) : un titre cliquable (déplier/replier) + la liste des livres quand il est ouvert. REPLIÉ PAR DÉFAUT. Utilisé pour la section « Armes et Armures » (« Ensembles d'armures » → un livre par ensemble). ⚠️ CHANGÉ (22/10/2026, suite 12) : chaque livre est rendu par `LigneLivre` (compteur de pages justifié à droite sur une ligne). / EN: ADDED - a COLLAPSIBLE group of books (in the sidebar): a clickable title (expand/collapse) + the book list when open. COLLAPSED BY DEFAULT. Used for the "Armes et Armures" section ("Ensembles d'armures" → one book per set). CHANGED - each book is rendered by `LigneLivre` (page count justified to the right on one line). */
function GroupeLivres({ groupe, livres, pageId, onOuvrirLivre }: {
  groupe: string;
  livres: LivreLore[];
  pageId: string | null;
  onOuvrirLivre: (l: LivreLore) => void;
}) {
  // FR : replié par défaut (état en mémoire uniquement, lecture passive).
  const [ouvert, setOuvert] = useState(false);
  const totalPages = livres.reduce((n, l) => n + l.pages.length, 0);
  return (
    <section data-groupe={groupe} style={{ marginBottom: "0.35rem" }}>
      {/* ⚠️ CHANGÉ (14/12/2026, lot A, A13.5) : cible 24 px sur le bouton titre du groupe. / EN: 24 px target on the group title button. */}
      <button
        data-groupe-titre=""
        aria-expanded={ouvert}
        onClick={() => setOuvert((o) => !o)}
        style={{ margin: 0, fontSize: "0.8rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em", color: "#9a968a", display: "flex", alignItems: "center", gap: "0.35rem", background: "none", border: "none", cursor: "pointer", padding: "0.15rem 0", textAlign: "left", width: "100%", minHeight: "1.5rem" }}
      >
        <span aria-hidden="true" style={{ fontSize: "0.75rem", width: "0.8rem", display: "inline-block" }}>{ouvert ? "▾" : "▸"}</span>
        <span style={{ flex: "1 1 auto", minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{groupe}</span>
        <span style={{ marginLeft: "auto", flexShrink: 0, fontWeight: 400, textTransform: "none", letterSpacing: 0, fontSize: "0.75rem", color: "#9a968a", whiteSpace: "nowrap" }}>{totalPages} page{totalPages > 1 ? "s" : ""}</span>
      </button>
      {ouvert && (
        <ul data-livres="" style={{ listStyle: "none", margin: "0.2rem 0 0.4rem", padding: 0, paddingLeft: "1rem" }}>
          {livres.map((l) => (
            <li key={l.id}>
              <LigneLivre titre={l.titre} nbPages={l.pages.length} actif={l.pages.some((p) => p.id === pageId)} onClick={() => onOuvrirLivre(l)} dataAttr={{ "data-livre": l.id }} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** FR : ⚠️ CHANGÉ (22/10/2026, suite 14, correction d'un malentendu) - un livre affiché comme un REPLIABLE DE CLASSES (`livre.groupesPages`) : niveau 1 = le livre (replié par défaut, compteur de pages justifié à droite) ; niveau 2 = la CLASSE (Titan/Chasseur/Arcaniste, dans l'ordre verrouillé, avec icône Manifest quand disponible sinon icône locale `IconeClasse`, repliée par défaut) ; niveau 3 = SOIT un sous-niveau repliable PAR ENSEMBLE (nom de l'ensemble → liste des noms de pièces, clic direct — hiérarchie ARMURES : Classe → Ensemble → pièces), SOIT directement la liste des NOMS D'OBJETS (clic direct — hiérarchie cosmétiques « Autres » : Classe → noms). Le groupe sans classe (« Sans classe ») n'a ni icône ni libellé de classe. / EN: CHANGED - a book shown as a COLLAPSIBLE BY CLASS (`livre.groupesPages`): level 1 = the book (collapsed by default, page count justified right); level 2 = the CLASS (Titan/Hunter/Warlock, locked order, Manifest icon when available else local `IconeClasse`, collapsed by default); level 3 = EITHER a sub-level collapsible BY SET (set name → list of piece names, direct click — ARMOR hierarchy: Class → Set → pieces), OR directly the list of ITEM NAMES (direct click — cosmetics "Other" hierarchy: Class → names). The classless group ("Sans classe") has neither icon nor class label. */
function LivreAvecGroupes({ livre, pageId, onOuvrirPage }: {
  livre: LivreLore;
  pageId: string | null;
  onOuvrirPage: (id: string) => void;
}) {
  // FR : replié par défaut (état en mémoire uniquement, lecture passive).
  const [ouvert, setOuvert] = useState(false);
  const groupes = livre.groupesPages ?? [];
  return (
    <div data-livre-groupees="" style={{ marginBottom: "0.15rem" }}>
      {/* ⚠️ CHANGÉ (14/12/2026, lot A, A13.5) : cible 24 px sur le bouton titre du livre groupé. / EN: 24 px target on the grouped book title button. */}
      <button
        data-livre={livre.id}
        data-groupe-titre=""
        aria-expanded={ouvert}
        onClick={() => setOuvert((o) => !o)}
        title={`${livre.titre} — ${livre.pages.length} page${livre.pages.length > 1 ? "s" : ""}`}
        style={{ background: "none", border: "none", cursor: "pointer", padding: "0.1rem 0", fontSize: "0.82rem", color: livre.pages.some((p) => p.id === pageId) ? "#e8e4d8" : "#9a968a", textAlign: "left", display: "flex", alignItems: "center", width: "100%", gap: "0.35rem", minHeight: "1.5rem" }}
      >
        <span aria-hidden="true" style={{ fontSize: "0.75rem", width: "0.8rem", display: "inline-block", flexShrink: 0 }}>{ouvert ? "▾" : "▸"}</span>
        <span style={{ flex: "1 1 auto", minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{livre.titre}</span>
        <span style={{ marginLeft: "auto", flexShrink: 0, fontSize: "0.75rem", color: "#9a968a", whiteSpace: "nowrap" }}>{livre.pages.length} page{livre.pages.length > 1 ? "s" : ""}</span>
      </button>
      {ouvert && (
        <div data-classes="" style={{ paddingLeft: "1rem" }}>
          {groupes.map((g, i) => (
            <GroupeClasse key={g.classe ?? `sans-${i}`} groupe={g} pageId={pageId} onOuvrirPage={onOuvrirPage} />
          ))}
        </div>
      )}
    </div>
  );
}

/** FR : ⚠️ CHANGÉ (22/10/2026, suite 14, correction d'un malentendu) - un groupe de pages d'une CLASSE (niveau 2 repliable, replié par défaut) : titre = icône de classe (Manifest, repli icône locale `IconeClasse` 14px) + libellé (Titan/Chasseur/Arcaniste) + compteur justifié à droite ; contenu = SOIT des SOUS-GROUPES repliables PAR ENSEMBLE (`groupe.ensembles`, niveau 3 : nom d'ensemble → noms de pièces, clic direct), SOIT directement la liste des NOMS (`groupe.pages`, clic direct). Sans classe (`groupe.classe` absent) : titre « Sans classe », sans icône. / EN: CHANGED - a group of one CLASS's pages (level-2 collapsible, collapsed by default): title = class icon (Manifest, fallback local `IconeClasse` 14px) + label (Titan/Hunter/Warlock) + count justified right; content = EITHER SUB-GROUPS collapsible BY SET (`groupe.ensembles`, level 3: set name → piece names, direct click), OR directly the list of NAMES (`groupe.pages`, direct click). Classless (`groupe.classe` absent): title "Sans classe", no icon. */
function GroupeClasse({ groupe, pageId, onOuvrirPage }: {
  groupe: GroupeClassePages;
  pageId: string | null;
  onOuvrirPage: (id: string) => void;
}) {
  const [ouvert, setOuvert] = useState(false);
  const nbPages = (groupe.ensembles ?? []).reduce((n, e) => n + e.pages.length, 0) + (groupe.pages ?? []).length;
  return (
    <section data-classe={groupe.classe ?? "sans"} style={{ marginBottom: "0.1rem" , minHeight: "1.5rem"}}>
      <button
        data-classe-titre=""
        aria-expanded={ouvert}
        onClick={() => setOuvert((o) => !o)}
        style={{ margin: 0, fontSize: "0.78rem", fontWeight: 600, color: "#9a968a", display: "flex", alignItems: "center", gap: "0.3rem", background: "none", border: "none", cursor: "pointer", padding: "0.1rem 0", textAlign: "left", width: "100%" }}
      >
        <span aria-hidden="true" style={{ fontSize: "0.75rem", width: "0.7rem", display: "inline-block", flexShrink: 0 }}>{ouvert ? "▾" : "▸"}</span>
        {groupe.classe && (
          groupe.icône ? (
            <img src={urlIcone(groupe.icône)} alt="" width={14} height={14} style={{ borderRadius: "2px", flexShrink: 0 }} />
          ) : (
            <IconeClasse classe={groupe.classe} taille={14} />
          )
        )}
        <span style={{ flex: "1 1 auto", minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{groupe.classe ? LIBELLES_CLASSE[groupe.classe] : "Sans classe"}</span>
        <span style={{ marginLeft: "auto", flexShrink: 0, fontSize: "0.75rem", color: "#9a968a", whiteSpace: "nowrap" }}>{nbPages} page{nbPages > 1 ? "s" : ""}</span>
      </button>
      {ouvert && (
        <div style={{ paddingLeft: "1rem" }}>
          {/* ⚠️ AJOUT (22/10/2026, suite 14) : quand le groupe porte `ensembles`, un TROISIÈME niveau repliable par NOM D'ENSEMBLE (hiérarchie Classe → Ensemble → pièces) ; sinon la liste directe des noms (Classe → noms). */}
          {groupe.ensembles && groupe.ensembles.length > 0 ? (
            <ul data-livres="" style={{ listStyle: "none", margin: "0.1rem 0 0.3rem", padding: 0 }}>
              {groupe.ensembles.map((e) => (
                <li key={e.titre}>
                  <SousGroupeEnsemble ensemble={e} pageId={pageId} onOuvrirPage={onOuvrirPage} />
                </li>
              ))}
            </ul>
          ) : (
            <ul data-livres="" style={{ listStyle: "none", margin: "0.1rem 0 0.3rem", padding: 0 }}>
              {(groupe.pages ?? []).map((p) => (
                <li key={p.id}>
                  <LigneLivre titre={p.titre} nbPages={1} actif={p.id === pageId} onClick={() => onOuvrirPage(p.id)} dataAttr={{ "data-page": p.id }} />
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}

/** FR : ⚠️ AJOUT (22/10/2026, suite 14, correction d'un malentendu) - un SOUS-GROUPE repliable par NOM D'ENSEMBLE (niveau 3 de la hiérarchie armures : Classe → Ensemble → pièces) : titre = nom de l'ensemble + compteur de pièces justifié à droite, replié par défaut ; contenu = la liste des NOMS DE PIÈCES (casque, gants…), chaque nom ouvre DIRECTEMENT la page de Lore. / EN: ADDED - a SUB-GROUP collapsible by SET NAME (level 3 of the armor hierarchy: Class → Set → pieces): title = the set's name + piece count justified right, collapsed by default; content = the list of PIECE NAMES (helmet, gauntlets…), each name opens the lore page DIRECTLY. */
function SousGroupeEnsemble({ ensemble, pageId, onOuvrirPage }: {
  ensemble: { titre: string; pages: PageLore[] };
  pageId: string | null;
  onOuvrirPage: (id: string) => void;
}) {
  const [ouvert, setOuvert] = useState(false);
  return (
    <section data-ensemble={ensemble.titre} style={{ marginBottom: "0.1rem" , minHeight: "1.5rem"}}>
      <button
        data-ensemble-titre=""
        aria-expanded={ouvert}
        onClick={() => setOuvert((o) => !o)}
        title={`${ensemble.titre} — ${ensemble.pages.length} pièce${ensemble.pages.length > 1 ? "s" : ""}`}
        style={{ margin: 0, fontSize: "0.76rem", fontWeight: 500, color: "#9a968a", display: "flex", alignItems: "center", gap: "0.3rem", background: "none", border: "none", cursor: "pointer", padding: "0.1rem 0", textAlign: "left", width: "100%" }}
      >
        <span aria-hidden="true" style={{ fontSize: "0.75rem", width: "0.7rem", display: "inline-block", flexShrink: 0 }}>{ouvert ? "▾" : "▸"}</span>
        <span style={{ flex: "1 1 auto", minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{ensemble.titre}</span>
        <span style={{ marginLeft: "auto", flexShrink: 0, fontSize: "0.75rem", color: "#9a968a", whiteSpace: "nowrap" }}>{ensemble.pages.length} pièce{ensemble.pages.length > 1 ? "s" : ""}</span>
      </button>
      {ouvert && (
        <ul data-livres="" style={{ listStyle: "none", margin: "0.1rem 0 0.3rem", padding: 0, paddingLeft: "1rem" }}>
          {ensemble.pages.map((p) => (
            <li key={p.id}>
              <LigneLivre titre={p.titre} nbPages={1} actif={p.id === pageId} onClick={() => onOuvrirPage(p.id)} dataAttr={{ "data-page": p.id }} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}


/** FR : ⚠️ AJOUT (22/10/2026, suite 12, remarque utilisateur) - un livre affiché comme un REPLIABLE DE NOMS D'OBJETS (`livre.listePages === true`) : le titre du livre (le type : « Cinétiques », « Spectres »…) est cliquable (déplier/replier, REPLIÉ PAR DÉFAUT), et quand il est ouvert, la liste affiche le NOM DE CHAQUE PAGE (objet porteur) — chaque nom ouvre DIRECTEMENT la page de Lore de cet objet (plus besoin d'ouvrir le livre puis de chercher la bonne page). Le compteur total de pages est justifié à droite du titre. / EN: ADDED - a book shown as a COLLAPSIBLE LIST OF ITEM NAMES (`livre.listePages === true`): the book's title (the type: "Kinetic", "Ghosts"…) is clickable (expand/collapse, COLLAPSED BY DEFAULT), and when open, the list shows EACH PAGE'S NAME (carrier item) — each name opens THAT item's lore page DIRECTLY (no need to open the book then look for the right page). The total page count is justified to the right of the title. */
function GroupePages({ livre, pageId, onOuvrirPage }: {
  livre: LivreLore;
  pageId: string | null;
  onOuvrirPage: (id: string) => void;
}) {
  // FR : replié par défaut (état en mémoire uniquement, lecture passive).
  const [ouvert, setOuvert] = useState(false);
  return (
    <section data-groupe={livre.titre} data-liste-pages="" style={{ marginBottom: "0.35rem" }}>
      {/* ⚠️ CHANGÉ (14/12/2026, lot A, A13.5) : le minHeight posé par A11 était sur la <section>, pas sur le bouton — retiré ici, posé sur le bouton juste en dessous. / EN: the minHeight set by A11 was on the <section>, not the button — removed here, set on the button just below. */}
      <button
        data-groupe-titre=""
        aria-expanded={ouvert}
        onClick={() => setOuvert((o) => !o)}
        style={{ margin: 0, fontSize: "0.8rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em", color: "#9a968a", display: "flex", alignItems: "center", gap: "0.35rem", background: "none", border: "none", cursor: "pointer", padding: "0.15rem 0", textAlign: "left", width: "100%", minHeight: "1.5rem" }}
      >
        <span aria-hidden="true" style={{ fontSize: "0.75rem", width: "0.8rem", display: "inline-block" }}>{ouvert ? "▾" : "▸"}</span>
        <span style={{ flex: "1 1 auto", minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{livre.titre}</span>
        <span style={{ marginLeft: "auto", flexShrink: 0, fontWeight: 400, textTransform: "none", letterSpacing: 0, fontSize: "0.75rem", color: "#9a968a", whiteSpace: "nowrap" }}>{livre.pages.length} page{livre.pages.length > 1 ? "s" : ""}</span>
      </button>
      {ouvert && (
        <ul data-livres="" style={{ listStyle: "none", margin: "0.2rem 0 0.4rem", padding: 0, paddingLeft: "1rem" }}>
          {livre.pages.map((p) => (
            <li key={p.id}>
              <LigneLivre titre={p.titre} nbPages={1} actif={p.id === pageId} onClick={() => onOuvrirPage(p.id)} dataAttr={{ "data-page": p.id }} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** FR : ⚠️ CHANGÉ (22/10/2026, suite 14, correction d'un malentendu) - la liste des livres d'une section, DANS L'ORDRE DU MODÈLE : (1) un livre `groupesPages` (armures « Ensembles d'armures », cosmétiques « Autres ») devient un REPLIABLE DE CLASSES (`LivreAvecGroupes`, replié par défaut : Classe → [Ensemble →] noms, clic direct) ; (2) un livre `listePages` (armes/cosmétiques par type) devient un REPLIABLE DE NOMS D'OBJETS (`GroupePages`, replié par défaut) ; (3) les livres portant un `groupe` (repli Grimoire D1 ou autre) sont regroupés dans un repliable (`GroupeLivres`, replié par défaut) ; (4) les livres sans groupe ni marqueurs (Grimoire D1) restent une LISTE PLATE. / EN: CHANGED - a section's book list, IN MODEL ORDER: (1) a `groupesPages` book (armor "Ensembles d'armures", cosmetics "Autres") becomes a COLLAPSIBLE BY CLASS (`LivreAvecGroupes`, collapsed by default: Class → [Set →] names, direct click); (2) a `listePages` book (weapons/cosmetics by type) becomes a COLLAPSIBLE LIST OF ITEM NAMES (`GroupePages`, collapsed by default); (3) books carrying a `groupe` are grouped in a collapsible (`GroupeLivres`, collapsed by default); (4) books with neither (D1 Grimoire) stay a FLAT LIST. */
function ListeLivresGroupee({ livres, pageId, onOuvrirLivre, onOuvrirPage }: {
  livres: LivreLore[];
  pageId: string | null;
  onOuvrirLivre: (l: LivreLore) => void;
  /** FR : ouvre une PAGE directement (utilisé par les repliables de noms d'objets et les repliables de classes). / EN: opens a PAGE directly (used by the item-name and by-class collapsibles). */
  onOuvrirPage: (id: string) => void;
}) {
  // Regrouper en préservant l'ordre d'apparition : repliables de classes, repliables de pages, groupes de livres, livres seuls (liste plate)
  const blocs: { genre: "classes" | "pages" | "groupe" | "plat"; nom: string; livres: LivreLore[] }[] = [];
  const indexParNom = new Map<string, number>();
  for (const l of livres) {
    // ⚠️ AJOUT (22/10/2026, suite 14) : un livre avec `groupesPages` = son propre repliable de CLASSES (titre = nom du livre, ex: « Ensembles d'armures », « Autres »).
    if (l.groupesPages && l.groupesPages.length > 0) {
      blocs.push({ genre: "classes", nom: l.titre, livres: [l] });
      continue;
    }
    if (l.listePages) {
      // ⚠️ AJOUT (22/10/2026, suite 12) : livre « liste de pages » = son propre repliable de noms (titre = type)
      blocs.push({ genre: "pages", nom: l.titre, livres: [l] });
      continue;
    }
    const nom = l.groupe;
    if (!nom) {
      // Livre sans groupe : on l'ajoute tel quel (sera rendu dans la liste plate de repli)
      blocs.push({ genre: "plat", nom: "", livres: [l] });
      continue;
    }
    const i = indexParNom.get(nom);
    if (i === undefined) {
      indexParNom.set(nom, blocs.length);
      blocs.push({ genre: "groupe", nom, livres: [l] });
    } else {
      blocs[i].livres.push(l);
    }
  }
  return (
    <div data-liste-livres="">
      {blocs.map((b, i) =>
        b.genre === "classes" ? (
          <LivreAvecGroupes key={`classes-${b.livres[0].id}`} livre={b.livres[0]} pageId={pageId} onOuvrirPage={onOuvrirPage} />
        ) : b.genre === "pages" ? (
          <GroupePages key={`pages-${b.livres[0].id}`} livre={b.livres[0]} pageId={pageId} onOuvrirPage={onOuvrirPage} />
        ) : b.genre === "groupe" ? (
          <GroupeLivres key={b.nom} groupe={b.nom} livres={b.livres} pageId={pageId} onOuvrirLivre={onOuvrirLivre} />
        ) : (
          <ul key={`sans-groupe-${i}`} data-livres="" style={{ listStyle: "none", margin: "0.2rem 0 0.4rem", padding: 0 }}>
            {b.livres.map((l) => (
              <li key={l.id}>
                <LigneLivre titre={l.titre} nbPages={l.pages.length} actif={l.pages.some((p) => p.id === pageId)} onClick={() => onOuvrirLivre(l)} dataAttr={{ "data-livre": l.id }} />
              </li>
            ))}
          </ul>
        )
      )}
    </div>
  );
}

/** FR : colonne latérale gauche (spécification §4 zone 2) : fil des quatre sections, puis les livres de la section active. / EN: left sidebar (spec §4 zone 2): the four sections, then the active section's books. */
export function ColonneSections({ section, livres, categories, pageId, grimoireEnChargement, onChangerSection, onOuvrirLivre, onOuvrirPage }: {
  section: SectionLegendarium;
  livres: LivreLore[];
  /** FR : ⚠️ AJOUT (21/10/2026, suite 10) - hiérarchie catégorie → livre de la section « légendes » (liste vide = retombe sur la liste plate de livres, ex: repli Manifest vieilli). / EN: ADDED - the category → book hierarchy of the "légendes" section (empty = falls back to the flat book list, e.g. old Manifest fallback). */
  categories?: CategorieLore[];
  pageId: string | null;
  grimoireEnChargement: boolean;
  onChangerSection: (s: SectionLegendarium) => void;
  onOuvrirLivre: (l: LivreLore) => void;
  /** FR : ⚠️ AJOUT (22/10/2026, suite 12) - ouvre une PAGE directement (repliables de noms d'objets : « Cinétiques », « Spectres »…). / EN: ADDED - opens a PAGE directly (item-name collapsibles: "Kinetic", "Ghosts"…). */
  onOuvrirPage: (id: string) => void;
}) {
  return (
    <nav data-colonne-sections="" aria-label="Sections et livres" style={{ flex: "0 1 16rem", minWidth: "12rem" }}>
      <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
        {SECTIONS.map((s) => {
          const active = s.id === section;
          return (
            <li key={s.id} style={{ marginBottom: "0.5rem" , minHeight: "1.5rem"}}>
              <button
                data-section={s.id}
                aria-pressed={active}
                onClick={() => onChangerSection(s.id)}
                style={{ minHeight: "1.5rem", /* ⚠️ CHANGÉ (12/12/2026, lot A, A11.3 revue) : cible 24 px. */  fontWeight: active ? 700 : 400, fontSize: "0.95rem", background: "none", border: "none", color: active ? "#e8e4d8" : "#9a968a", cursor: "pointer", padding: "0.15rem 0", textAlign: "left" }}
              >
                {s.libelle}
              </button>
              {active && (
                grimoireEnChargement && s.id === "grimoire" ? (
                  <p style={{ margin: "0.2rem 0 0", paddingLeft: "0.8rem", fontSize: "0.8rem", color: "#9a968a" }}>Chargement du Grimoire…</p>
                ) : s.id === "legendes" && categories && categories.length > 0 ? (
                  // ⚠️ AJOUT (21/10/2026, suite 10) : hiérarchie EN JEU catégorie → livre (couvertures) → pages
                  <div style={{ margin: "0.2rem 0 0", paddingLeft: "0.8rem" }}>
                    <ArbreCategories categories={categories} pageId={pageId} onOuvrirLivre={onOuvrirLivre} />
                  </div>
                ) : livres.length > 0 ? (
                  // ⚠️ CHANGÉ (22/10/2026, suite 12) : liste groupée — repliables de NOMS D'OBJETS (`listePages`, ex: Cinétiques/Spectres), groupes repliables par `groupe` (ex: Ensembles d'armures), liste plate sinon (Grimoire D1).
                  <div style={{ margin: "0.2rem 0 0", paddingLeft: "0.8rem" }}>
                    <ListeLivresGroupee livres={livres} pageId={pageId} onOuvrirLivre={onOuvrirLivre} onOuvrirPage={onOuvrirPage} />
                  </div>
                ) : (
                  <p style={{ margin: "0.2rem 0 0", paddingLeft: "0.8rem", fontSize: "0.8rem", color: "#9a968a" }}>Aucun contenu (Manifest pas encore chargé).</p>
                )
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** FR : zone de lecture centrale (spécification §4 zone 3) : œilleton du livre, titre de la page, sous-titre, libellé chronologique, texte, parcours inverse (objets porteurs), navigation précédent/suivant, bouton de retour vers l'objet (si provenance). Palette verrouillée appliquée ici. / EN: central reading zone (spec §4 zone 3): book eyebrow, page title, subtitle, chronological label, text, reverse path (carrier items), previous/next navigation, back-to-item button (if origin). The locked palette is applied here. */
export function ZoneLecture({ section, livre, page, idPrecedente, idSuivante, onOuvrirPage, provenance, onRetourObjet, indexPage, totalPages, avecExport = false, motCle, motCleSurlignage, respecterCasse, contexteResultat }: {
  section: SectionLegendarium;
  livre: LivreLore;
  page: PageLore;
  idPrecedente: string | null;
  idSuivante: string | null;
  onOuvrirPage: (id: string) => void;
  provenance?: ProvenanceObjet;
  onRetourObjet?: () => void;
  /** FR : ⚠️ AJOUT (22/10/2026, bonus Legendarium) - active le bouton d'export infographique (JPEG/PNG) en haut à droite de la page. / EN: ADDED - enables the infographic export (JPEG/PNG) button at the top right of the page. */
  avecExport?: boolean;
  /** FR : ⚠️ AJOUT (22/10/2026, suite 13, remarque utilisateur) - position de la page DANS LE LIVRE (0-based) et nombre total de pages du livre, pour le compteur « page X/Y » affiché au niveau du titre du livre (œilleton), justifié à droite. `undefined` = pas de compteur (ex: page hors livre). / EN: ADDED - the page's POSITION IN THE BOOK (0-based) and the book's total page count, for the "page X/Y" counter shown at the book title (eyebrow), justified right. `undefined` = no counter (e.g. page outside a book). */
  indexPage?: number;
  totalPages?: number;
  /** FR : ⚠️ AJOUT (16/12/2026, lot B, B10) - mot-clé de recherche en cours + « Aa » : quand la page est
   * lue DEPUIS un résultat, les termes positifs sont surlignés (<mark className="fa-surlignage">)
   * dans le titre et le texte, SANS jamais modifier le texte affiché. / EN: current search keyword +
   * "Aa": when the page is read FROM a result, positive terms are highlighted, displayed text never altered. */
  motCle?: string;
  /** FR : ⚠️ AJOUT (27/12/2026, ergonomie lot C2, C2-7) - texte de surlignage : le mot-clé SANS les critères `rubrique:` (sinon `rubrique: Gardiens` surlignerait « Gardiens » dans la page). Par défaut = `motCle`. La barre « Résultat i / N » garde, elle, le texte complet tapé. / EN: ADDED - highlight text: the keyword WITHOUT `rubrique:` criteria (else `rubrique: Gardiens` would highlight « Gardiens » in the page). Defaults to `motCle`. The « Result i / N » bar keeps the full typed text. */
  motCleSurlignage?: string;
  respecterCasse?: boolean;
  /** FR : ⚠️ AJOUT (16/12/2026, lot B, B10) - présent quand la page est lue DEPUIS un résultat :
   * la barre « Résultat {i} / {N} pour « {motCle} » » s'affiche au-dessus de la zone de lecture.
   * / EN: present when the page is read FROM a result: the "Result {i} / {N} for « {motCle} »" bar shows above the reading zone. */
  contexteResultat?: {
    index: number;
    total: number;
    onPrecedent: () => void;
    onSuivant: () => void;
    onRetourResultats: () => void;
    onEffacerRecherche: () => void;
  };
}) {
  const ere = PALETTE[ereDeSection(section)];
  // FR : ⚠️ AJOUT (16/12/2026, lot B, B10) - rendu du texte avec surlignage des termes positifs
  // (fonction pure `segmentsSurlignes` : correspondance caractère par caractère, le texte d'origine
  // n'est JAMAIS modifié). / EN: text rendering with positive-term highlighting (pure function,
  // original text never altered).
  // FR : ⚠️ CHANGÉ (27/12/2026, C2-7) : le surlignage porte sur `motCleSurlignage` (texte sans les critères `rubrique:`) ; la barre « Résultat i / N » garde `motCle` (texte complet). / EN: CHANGED - highlighting uses `motCleSurlignage` (text without `rubrique:` criteria); the « Result i / N » bar keeps `motCle` (full text).
  const motCleSur = motCleSurlignage ?? motCle;
  const motCleActif = (motCleSur ?? "").trim() !== "";
  const rendreTexte = (texte: string) => {
    if (!motCleActif) return texte;
    return segmentsSurlignes(texte, motCleSur ?? "", Boolean(respecterCasse)).map((s, i) =>
      s.surligne ? <mark key={i} className="fa-surlignage">{s.texte}</mark> : <span key={i}>{s.texte}</span>
    );
  };
  // FR : ⚠️ AJOUT (22/10/2026, bonus Legendarium) - export infographique : état « en cours » (le rendu canvas + le chargement des images prennent quelques centaines de ms) et gestionnaire du clic. Aucun état persistant (mémoire uniquement). / EN: ADDED - infographic export: "in progress" state (canvas rendering + image loading take a few hundred ms) and click handler. No persisted state (memory only).
  const [exportEnCours, setExportEnCours] = useState(false);
  const [exportErreur, setExportErreur] = useState<string | null>(null);
  const gererExport = async () => {
    setExportErreur(null);
    setExportEnCours(true);
    try {
      const resultat = await rendreExportLore({ section, livre, page, indexPage });
      telechargerExport(resultat, "png");
    } catch (e) {
      setExportErreur((e as Error).message || "Export impossible");
    } finally {
      setExportEnCours(false);
    }
  };
  return (
    <article
      data-zone-lecture=""
      data-ere={ereDeSection(section)}
      style={{ backgroundColor: ere.fondPage, border: `1px solid ${ere.bordure}`, boxShadow: ere.lueur ?? "none", borderRadius: "6px", padding: "1rem 1.2rem" }}
    >
      {/* FR : ⚠️ AJOUT (16/12/2026, lot B, B10) - page lue DEPUIS un résultat : barre au-dessus de
      la zone de lecture — « Résultat {i} / {N} pour « {motCle} » » + BoutonEquerre « Résultat précédent » /
      « Résultat suivant » (désactivés aux bouts avec raisonDesactive « Premier résultat » / « Dernier résultat »),
      « Retour aux résultats » (réaffiche la liste, même recherche) et « Effacer la recherche »
      (vide motCle ; la page en cours reste ouverte). / EN: ⚠️ ADDED - page read FROM a result: bar
      above the reading zone with the counter and the four charter buttons. */}
      {contexteResultat && (
        <div data-barre-resultat="" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "0.5rem", marginBottom: "0.6rem", padding: "0.4rem 0.6rem", border: `1px solid ${ere.bordure}`, borderRadius: 6 }}>
          <span data-compteur-resultat="" style={{ fontSize: "0.85rem", color: ere.couleurCorps }}>
            Résultat {contexteResultat.index + 1} / {contexteResultat.total} pour « {(motCle ?? "").trim()} »
          </span>
          <BoutonEquerre data-resultat-precedent="" disabled={contexteResultat.index === 0} raisonDesactive="Premier résultat" onClick={contexteResultat.onPrecedent}>Résultat précédent</BoutonEquerre>   {/* ⚠️ CHANGÉ (16/12/2026, lot B, B11, décision d'Ory du 16/12) : « Précédent » → « Résultat précédent » (ne plus confondre avec la navigation de PAGE « ← Précédent »). / EN: renamed. */}
          <BoutonEquerre data-resultat-suivant="" disabled={contexteResultat.index >= contexteResultat.total - 1} raisonDesactive="Dernier résultat" onClick={contexteResultat.onSuivant}>Résultat suivant</BoutonEquerre>   {/* ⚠️ CHANGÉ (16/12/2026, lot B, B11, décision d'Ory du 16/12) : « Suivant » → « Résultat suivant ». / EN: renamed. */}
          <BoutonEquerre data-retour-resultats="" onClick={contexteResultat.onRetourResultats}>Retour aux résultats</BoutonEquerre>
          <BoutonEquerre data-effacer-recherche="" onClick={contexteResultat.onEffacerRecherche}>Effacer la recherche</BoutonEquerre>
        </div>
      )}
      {/* FR : ⚠️ AJOUT (22/10/2026, bonus Legendarium) - ligne d'actions EN HAUT DE LA PAGE : le bouton de retour (s'il y a une provenance) à GAUCHE, et le bouton d'EXPORT INFOGRAPHIQUE (JPEG/PNG) à DROITE (« en haut à droite de la page », demande de l'utilisateur). / EN: ADDED - action row at the TOP of the page: the back button (if origin) on the LEFT, and the INFOGRAPHIC EXPORT (JPEG/PNG) button on the RIGHT ("at the top right of the page", user request). */}
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "0.6rem", marginBottom: "0.6rem" }}   /* ⚠️ AJOUT (16/12/2026, lot B, B11, revue #105) : flexWrap — à 380 px un bouton entier passe à la ligne plutôt que d'être écrasé. */>
        <span>
          {provenance && onRetourObjet && (
            <BoutonEquerre taille="compacte" data-retour-objet="" onClick={onRetourObjet}>   {/* ⚠️ CHANGÉ (16/12/2026, lot B, B11, revue #105) : taille compacte — à 380 px le bouton tenait sur une ligne en style ere, il passait sur 2 lignes en standard. « Retour vers … » garde le retour à la ligne NORMAL (pas de nowrap : un nom d'objet long doit pouvoir passer à la ligne). */}   {/* ⚠️ CHANGÉ (16/12/2026, lot B, B11-legendarium-compte, règle 2) : bouton texte → BoutonEquerre standard (attributs conservés, style géré par la charte). / EN: text button → standard BoutonEquerre. */}
              ← Retour vers {provenance.nomObjet}
            </BoutonEquerre>
          )}
        </span>
        {avecExport && (
          <span style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem" }}>
            {exportErreur && <span role="alert" style={{ fontSize: "0.75rem", color: "#e08080" }}>{exportErreur}</span>}
            <BoutonEquerre
              taille="compacte"
              style={{ whiteSpace: "nowrap" }}   /* ⚠️ AJOUT (16/12/2026, lot B, B11, revue #105) : jamais de retour à la ligne DANS le bouton (refusé par Ory à 380 px). */
              data-export-image=""
              onClick={gererExport}
              disabled={exportEnCours}
              title="Exporter cette page de Lore en image (PNG) — filigrane Forge Armory + crédit Bungie"
            >   {/* ⚠️ CHANGÉ (16/12/2026, lot B, B11-legendarium-compte, règle 2) : bouton texte → BoutonEquerre standard (`disabled`/`title` conservés, style géré par la charte). / EN: text button → standard BoutonEquerre. */}
              {exportEnCours ? "Export…" : "⭳ Exporter en image"}
            </BoutonEquerre>
          </span>
        )}
      </div>
      {/* FR : ⚠️ AJOUT (21/10/2026, demande de l'utilisateur) - barre de navigation AU-DESSUS de la page (la même existe EN-DESSOUS) : Précédent · Suivant, centrée, hors du texte de Lore. / EN: ADDED - navigation bar ABOVE the page (the same exists BELOW): Previous · Next, centered, outside the lore text. */}
      <div data-nav-haut="" style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "0.6rem", marginBottom: "0.9rem" , minHeight: "1.5rem" }}>   {/* ⚠️ AJOUT (16/12/2026, lot B, B11, revue #105) : flexWrap par sécurité. */}
        <BoutonEquerre taille="compacte" style={{ whiteSpace: "nowrap" }} data-nav-precedente="" disabled={!idPrecedente} onClick={() => idPrecedente && onOuvrirPage(idPrecedente)}>← Précédent</BoutonEquerre>   {/* ⚠️ CHANGÉ (16/12/2026, lot B, B11, revue #105) : compacte + nowrap — une seule ligne même à 380 px. */}   {/* ⚠️ CHANGÉ (16/12/2026, lot B, B11-legendarium-compte, règle 2) : bouton texte → BoutonEquerre standard (`disabled` conservé, style géré par la charte). / EN: text button → standard BoutonEquerre. */}
        <BoutonEquerre taille="compacte" style={{ whiteSpace: "nowrap" }} data-nav-suivante="" disabled={!idSuivante} onClick={() => idSuivante && onOuvrirPage(idSuivante)}>Suivant →</BoutonEquerre>   {/* ⚠️ CHANGÉ (16/12/2026, lot B, B11, revue #105) : idem. */}   {/* ⚠️ CHANGÉ (16/12/2026, lot B, B11-legendarium-compte, règle 2) : idem. / EN: same. */}
      </div>
      {/* FR : ⚠️ AJOUT (21/10/2026, suite 10) - quand le livre a une catégorie (section Légendes D2, hiérarchie en jeu), l'œilleton l'affiche : « La Lumière · La Frontière sans foi ni loi ». ⚠️ CHANGÉ (22/10/2026, suite 13, remarque utilisateur) : l'œilleton est une LIGNE FLEX — le titre du livre à gauche, et le COMPTEUR « page X/Y » JUSTIFIÉ À DROITE (quand la page est dans le livre). Ex: « La Lumière · La Frontière sans foi ni loi » … « page 1/14 ». / EN: ADDED - when the book has a category (D2 Légendes section, in-game hierarchy), the eyebrow shows it: "The Light · The Forsaken Shore". CHANGED - the eyebrow is a FLEX LINE — the book title on the left, and the "page X/Y" COUNTER JUSTIFIED RIGHT (when the page is in the book). E.g. "The Light · The Forsaken Shore" … "page 1/14". */}
      <p data-oeilleton="" style={{ color: ere.oeilleton, fontSize: "0.75rem", textTransform: "uppercase", letterSpacing: "0.08em", margin: "0 0 0.3rem", display: "flex", alignItems: "baseline", gap: "0.6rem" }}>
        <span style={{ flex: "1 1 auto", minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{livre.categorie ? `${livre.categorie} · ${livre.titre}` : livre.titre}</span>
        {indexPage !== undefined && totalPages !== undefined && totalPages > 0 && (
          <span data-compteur-page="" style={{ marginLeft: "auto", flexShrink: 0, textTransform: "none", letterSpacing: 0, whiteSpace: "nowrap" }}>page {indexPage + 1}/{totalPages}</span>
        )}
      </p>
      {/* FR : ⚠️ CHANGÉ (22/10/2026, suite 12, remarque utilisateur) - COUVERTURE du livre : FLOTTANTE EN HAUT À GAUCHE (`float: left`), le titre et le texte s'écoulent À DROITE puis CONTINUENT SOUS l'image — jamais de superposition, jamais de « colonne » réservée à l'image (pas de grille 2 colonnes). TAILLE : `max-width: 45%` + `height: auto` SANS `width` forcée → l'image n'est JAMAIS agrandie au-delà de sa taille naturelle (elle ne pixellise plus ; une image plus petite s'affiche telle quelle, une grande est réduite proprement). Les blocs suivants (parcours inverse, nav du bas) portent `clear: both` pour ne JAMAIS remonter à côté de l'image. / EN: CHANGED - the book's COVER: FLOATS TOP-LEFT (`float: left`), the title and text flow TO THE RIGHT then CONTINUE BELOW the image — never overlapping, never a reserved "column" for the image (no 2-column grid). SIZE: `max-width: 45%` + `height: auto` WITHOUT forced `width` → the image is NEVER upscaled beyond its natural size (no more pixelation; a small image shows as-is, a big one is cleanly downscaled). The following blocks (reverse path, bottom nav) carry `clear: both` so they NEVER climb up beside the image. */}
      {livre.couvertureUrl && (
        <img data-couverture-page="" src={livre.couvertureUrl} alt={livre.titre} style={{ float: "left", maxWidth: "45%", height: "auto", borderRadius: "4px", margin: "0 0.9rem 0.6rem 0" }} loading="lazy" />
      )}
      {/* FR : ⚠️ CHANGÉ (16/12/2026, lot B, B10) - titre et texte rendus via `rendreTexte` :
      quand la page est lue depuis un résultat, les termes positifs y sont entourés de
      <mark className="fa-surlignage"> (mêmes règles de normalisation que la recherche). Sans recherche
      active, le rendu est strictement identique à avant. / EN: ⚠️ CHANGED - title and text rendered via
      `rendreTexte`: when read from a result, positive terms get <mark className="fa-surlignage">. */}
      <h4 style={{ fontFamily: ere.policeTitre, color: ere.couleurTitre, fontWeight: ere.graisseTitre, fontSize: "1.25rem", margin: "0 0 0.2rem" }}>{rendreTexte(page.titre)}</h4>
      {page.sousTitre && <p style={{ color: ere.oeilleton, fontStyle: "italic", fontSize: "0.9rem", margin: "0 0 0.4rem" }}>{page.sousTitre}</p>}
      {page.libelleChrono && <p style={{ color: ere.oeilleton, fontSize: "0.75rem", margin: "0 0 0.6rem" }}>{page.libelleChrono}</p>}
      <div data-texte-lore="" style={{ fontFamily: ere.policeCorps, color: ere.couleurCorps, lineHeight: 1.65, fontSize: "0.95rem", whiteSpace: "pre-wrap" }}>{rendreTexte(page.texte)}</div>
      {page.porteurs && page.porteurs.length > 0 && (
        // ⚠️ AJOUT (22/10/2026, suite 12) : `clear: "both"` — le bloc ne remonte JAMAIS à côté de la couverture flottante (pas de superposition quand le texte est court).
        <div data-parcours-inverse="" style={{ clear: "both", marginTop: "0.8rem", borderTop: `1px solid ${ere.bordure}`, paddingTop: "0.5rem" }}>
          <p style={{ color: ere.oeilleton, fontSize: "0.75rem", margin: "0 0 0.3rem" }}>{page.porteurs.length > 1 ? "Objets portant ce Lore :" : "Objet portant ce Lore :"}</p>
          <ul style={{ margin: 0, paddingLeft: "1.1rem", color: ere.couleurCorps, fontSize: "0.85rem" }}>
            {page.porteurs.map((p) => <li key={p.hash}>{p.nom} — {p.emplacement}</li>)}
          </ul>
        </div>
      )}
      {/* ⚠️ AJOUT (22/10/2026, suite 12) : `clear: "both"` — la nav du bas ne remonte jamais à côté de la couverture flottante (quand la page n'a pas de parcours inverse). */}
      <div data-nav-bas="" style={{ clear: "both", display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "0.6rem", marginTop: "0.9rem" , minHeight: "1.5rem" }}>   {/* ⚠️ AJOUT (16/12/2026, lot B, B11, revue #105) : flexWrap par sécurité. */}
        <BoutonEquerre taille="compacte" style={{ whiteSpace: "nowrap" }} data-nav-precedente="" disabled={!idPrecedente} onClick={() => idPrecedente && onOuvrirPage(idPrecedente)}>← Précédent</BoutonEquerre>   {/* ⚠️ CHANGÉ (16/12/2026, lot B, B11, revue #105) : compacte + nowrap — une seule ligne même à 380 px. */}   {/* ⚠️ CHANGÉ (16/12/2026, lot B, B11-legendarium-compte, règle 2) : bouton texte → BoutonEquerre standard (`disabled` conservé, style géré par la charte). / EN: text button → standard BoutonEquerre. */}
        <BoutonEquerre taille="compacte" style={{ whiteSpace: "nowrap" }} data-nav-suivante="" disabled={!idSuivante} onClick={() => idSuivante && onOuvrirPage(idSuivante)}>Suivant →</BoutonEquerre>   {/* ⚠️ CHANGÉ (16/12/2026, lot B, B11, revue #105) : idem. */}   {/* ⚠️ CHANGÉ (16/12/2026, lot B, B11-legendarium-compte, règle 2) : idem. / EN: same. */}
      </div>
    </article>
  );
}

/** FR : résultats de la recherche par mots-clés (spécification §6) : liste cliquable, limitée à 50 affichés. / EN: keyword search results (spec §6): clickable list, capped at 50 shown. */
// ⚠️ CHANGÉ (16/12/2026, lot B, B10) : `onOuvrir` reçoit AUSSI l'index du résultat dans la liste
// (pour la barre « Résultat i / N » pendant la lecture). / EN: onOuvrir also receives the result's index.
export function ResultatsRecherche({ motCle, resultats, onOuvrir }: { motCle: string; resultats: ResultatRechercheLore[]; onOuvrir: (r: ResultatRechercheLore, index: number) => void }) {
  if (resultats.length === 0) {
    return <p data-resultats-vides="" style={{ color: "#9a968a", fontSize: "0.9rem" }}>Aucun résultat pour « {motCle.trim()} ».</p>;
  }
  const affiches = resultats.slice(0, 50);
  return (
    <div data-resultats-recherche="">
      <ul style={{ listStyle: "none", margin: 0, padding: 0 , minHeight: "1.5rem"}}>
        {affiches.map((r, i) => (
          <li key={`${r.section}:${r.page.id}`} style={{ marginBottom: "0.3rem" }}>
            <button onClick={() => onOuvrir(r, i)} style={{ background: "none", border: "1px solid #4a463c", borderRadius: "4px", color: "#e8e4d8", cursor: "pointer", padding: "0.35rem 0.6rem", textAlign: "left", width: "100%" }}>
              <span style={{ display: "block", fontSize: "0.95rem" }}>{r.page.titre}</span>
              <span style={{ display: "block", fontSize: "0.75rem", color: "#9a968a" }}>{SECTIONS.find((s) => s.id === r.section)?.libelle} · {(r.categorie ?? r.livre.categorie) ? `${r.categorie ?? r.livre.categorie} · ` : ""}{r.livre.titre}{r.page.sousTitre ? ` · ${r.page.sousTitre}` : ""}</span>
            </button>
          </li>
        ))}
      </ul>
      {resultats.length > affiches.length && (
        <p style={{ fontSize: "0.8rem", color: "#9a968a" }}>… et {resultats.length - affiches.length} autre(s) résultat(s) — affinez le mot-clé.</p>
      )}
    </div>
  );
}

export default function Bibliotheque({ db, pageCible, provenance, onRetourObjet }: Props) {
  // FR : état EN MÉMOIRE UNIQUEMENT (lecture passive, aucune persistance) : section, page, mot-clé de recherche, livres du Grimoire D1 (chargés une fois à l'ouverture), diagnostic dev.
  const [section, setSection] = useState<SectionLegendarium>("grimoire");
  const [pageId, setPageId] = useState<string | null>(null);
  const [motCle, setMotCle] = useState("");
  // FR : ⚠️ AJOUT (16/12/2026, lot B, B10) - index du résultat en cours de lecture DANS la liste
  // courante (état EN MÉMOIRE uniquement, Article X) : quand il est posé, la page s'affiche (pas la
  // liste) avec la barre « Résultat i / N ». / EN: ⚠️ ADDED - index of the result being read in the
  // current list (in-memory only): when set, the page is shown (not the list) with the "Result i / N" bar.
  const [indexResultat, setIndexResultat] = useState<number | null>(null);
  // FR : ⚠️ AJOUT (22/10/2026, suite 15) - « Aa » = respecter la casse pour la recherche (état EN MEMOIRE uniquement, lecture passive). Désactivé par défaut = comportement historique. / EN: ADDED - "Aa" = case-sensitive search (in-memory state only, passive reading). Off by default = historical behavior.
  const [respecterCasse, setRespecterCasse] = useState(false);
  const [livresGrimoire, setLivresGrimoire] = useState<LivreLore[] | null>(null);
  // FR : ⚠️ AJOUT (20/10/2026) - diagnostic dev du Grimoire D1. ⚠️ RÉSULTAT (21/10/2026) : HTTP 200, clé acceptée, 0 livre / 0 carte — Bungie ne sert plus de contenu Grimoire via l'API D1 ; le repli statique embarqué prend le relais. Le module est importé dynamiquement (le JSON de 930 Ko reste hors du bundle principal en production : ce bloc est du code mort en build).
  const [diag, setDiag] = useState<DiagnosticGrimoire | null>(null);
  const [diagOuvert, setDiagOuvert] = useState(false);
  // FR : ⚠️ AJOUT (21/10/2026, suite 8) - diagnostic dev des LORES D2 : l'utilisateur ne voit PAS le bouton « Lire le Lore » dans les fiches. Ce diagnostic vérifie avec le VRAI Manifest si la table `DestinyLoreDefinition` existe et si les objets portent un champ `lore`. Un seul balayage, dev uniquement. / EN: ADDED - dev diagnostic of D2 lores: the user does NOT see the "Read the Lore" button in sheets. Checks with the REAL Manifest whether the `DestinyLoreDefinition` table exists and whether items carry a `lore` field. One scan, dev only.
  const [diagLore, setDiagLore] = useState<DiagnosticLore | null>(null);

  // FR : le Grimoire D1 est lu UNE FOIS à l'ouverture (API legacy, repli statique embarqué si l'API ne convient pas — c'est le cas constaté). Import dynamique : le chunk (JSON de 930 Ko inclus) n'est chargé qu'ici, pas au démarrage de l'appli.
  useEffect(() => {
    let annule = false;
    import("../lib/legendarium/grimoire").then(({ lireGrimoire }) => lireGrimoire()).then((livres) => { if (!annule) setLivresGrimoire(livres); });
    return () => { annule = true; };
  }, []);

  // FR : diagnostic dev (import dynamique aussi : en production, `import.meta.env.DEV` est false, Rollup élimine ce bloc, le chunk diagnostic n'est jamais demandé).
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    let annule = false;
    import("../lib/legendarium/grimoire").then(({ diagnostiquerGrimoire }) => diagnostiquerGrimoire()).then((d) => { if (!annule) setDiag(d); });
    return () => { annule = true; };
  }, []);

  // FR : ⚠️ AJOUT (21/10/2026, suite 8) - diagnostic dev des Lores D2 (bouton « Lire le Lore » absent des fiches) : un seul balayage de la table des objets, exécuté UNE FOIS quand le Manifest est prêt. En production, `import.meta.env.DEV` est false : Rollup élimine ce bloc.
  useEffect(() => {
    if (!import.meta.env.DEV || !db) return;
    let annule = false;
    import("../lib/legendarium/modele").then(({ diagnostiquerLore }) => diagnostiquerLore(db)).then((d) => { if (!annule) setDiagLore(d); });
    return () => { annule = true; };
  }, [db]);

  // FR : sections D2 depuis le Manifest (cache existant, via le modèle — index des porteurs en un seul balayage).
  const livresD2 = useMemo(() => {
    if (!db) return { legendes: [] as LivreLore[], objets: [] as LivreLore[], cosmetiques: [] as LivreLore[] };
    return {
      legendes: livresDeSection(db, "legendes"),
      objets: livresDeSection(db, "objets"),
      cosmetiques: livresDeSection(db, "cosmetiques"),
    };
  }, [db]);
  // FR : ⚠️ AJOUT (21/10/2026, suite 10) - hiérarchie catégorie → livre → pages de la section « légendes » (navigation en jeu, avec couvertures). Vide si l'arbre de présentation est absent : la colonne retombe alors sur la liste plate.
  const categoriesLegendes = useMemo(() => (db ? categoriesDeLegendes(db) : []), [db]);
  const livresParSection = useMemo(() => ({ grimoire: livresGrimoire ?? [], ...livresD2 }), [livresGrimoire, livresD2]);
  const livresSection = useMemo(() => (livresParSection[section] ?? []).filter((l) => l.pages.length > 0), [livresParSection, section]);
  // FR : ⚠️ AJOUT (27/12/2026, ergonomie lot C2, C2-7) - rubriques du Legendarium (suggestions de `rubrique:` dans le champ), dans l'ordre de la colonne de gauche. / EN: ADDED - the Legendarium rubriques (for `rubrique:` suggestions), in left-column order.
  const rubriques = useMemo(() => rubriquesLegendarium(livresParSection), [livresParSection]);
  // FR : ⚠️ AJOUT (27/12/2026, ergonomie lot C2, C2-7) - texte de SURLIGNAGE : le mot-clé sans les critères `rubrique:` (retirés du dernier au premier pour garder les id d'étiquettes valides), calculé avec les mêmes fonctions pures que le champ. La barre « Résultat i / N » garde le texte complet. / EN: ADDED - HIGHLIGHT text: the keyword without `rubrique:` criteria (removed last-to-first to keep tag ids valid), computed with the same pure functions as the field. The « Result i / N » bar keeps the full text.
  const motCleSurlignage = useMemo(() => {
    let t = motCle;
    const ets = etiquettesDe(analyserRequete(t, CLES_LEGENDARIUM)).filter((e) => e.genre === "critere");
    for (let i = ets.length - 1; i >= 0; i--) t = retirerEtiquette(t, ets[i].id, CLES_LEGENDARIUM);
    return t;
  }, [motCle]);

  // FR : lien profond (étape 5) : `pageCible` résolu dès que les livres sont prêts.
  useEffect(() => {
    if (!pageCible) return;
    const trouve = trouverPage(livresParSection, pageCible, db);
    if (trouve) {
      setSection(trouve.section);
      setPageId(trouve.page.id);
      setMotCle("");
      setIndexResultat(null);
    }
  }, [pageCible, livresParSection, db]);

  // FR : ⚠️ CHANGÉ (21/10/2026) - page affichée = ÉTAT DÉRIVÉ (pas d'effet) : la page sélectionnée si elle existe dans la section active, SINON la première page du premier livre. Le rendu serveur affiche donc déjà du contenu (testable), et le premier affichage n'est pas vide.
  // ⚠️ CHANGÉ (16/12/2026, lot B, B10) : avec une recherche active, la page s'affiche quand elle est lue
  // DEPUIS un résultat (indexResultat posé et toujours dans la liste recalculée) ; si l'utilisateur modifie
  // la recherche pendant la lecture, la liste se recalcule et l'affichage revient à la liste.
  // EN: ⚠️ CHANGED - with an active search, the page shows when read FROM a result; editing the search
  // while reading falls back to the list.
  const rechercheActive = motCle.trim() !== "";
  const resultats = useMemo(() => (rechercheActive ? rechercherPages(livresParSection, motCle, { respecterCasse }) : []), [livresParSection, motCle, respecterCasse, rechercheActive]);
  const depuisResultat =
    rechercheActive && indexResultat !== null && pageId !== null && resultats[indexResultat] !== undefined && resultats[indexResultat].page.id === pageId;
  const selection = useMemo(() => {
    if (rechercheActive) {
      if (depuisResultat && pageId) {
        for (const livre of livresSection) {
          const p = livre.pages.find((x) => x.id === pageId);
          if (p) return { livre, page: p };
        }
      }
      return null;
    }
    if (pageId) {
      for (const livre of livresSection) {
        const p = livre.pages.find((x) => x.id === pageId);
        if (p) return { livre, page: p };
      }
    }
    const premier = livresSection[0];
    return premier ? { livre: premier, page: premier.pages[0] } : null;
  }, [pageId, livresSection, rechercheActive, depuisResultat]);
  const livreActif = selection?.livre ?? null;
  const pageActive = selection?.page ?? null;
  const ordre = useMemo(() => ordrePages(livresSection), [livresSection]);
  // ⚠️ CHANGÉ (22/10/2026, suite 13) : `indexPage` = position DANS LE LIVRE ACTIF (pour le compteur « page X/Y » de l'œilleton), distinct de l'index dans l'ORDRE APLATI de la section (pour précédent/suivant).
  const indexPageLivre = pageActive && livreActif ? livreActif.pages.findIndex((p) => p.id === pageActive.id) : -1;
  const indexPage = pageActive ? ordre.indexOf(pageActive.id) : -1;
  const idPrecedente = indexPage > 0 ? ordre[indexPage - 1] : null;
  const idSuivante = indexPage >= 0 && indexPage < ordre.length - 1 ? ordre[indexPage + 1] : null;
  const changerSection = (s: SectionLegendarium) => {
    setSection(s);
    setMotCle("");
    setIndexResultat(null);
    const livres = (livresParSection[s] ?? []).filter((l) => l.pages.length > 0);
    setPageId(livres.length > 0 ? livres[0].pages[0].id : null);
  };
  const ouvrirPage = (id: string) => { setMotCle(""); setIndexResultat(null); setPageId(id); };
  const ouvrirLivre = (livre: LivreLore) => { setMotCle(""); setIndexResultat(null); if (livre.pages.length > 0) setPageId(livre.pages[0].id); };
  // FR : ⚠️ CHANGÉ (16/12/2026, lot B, B10) - ouvrirResultat NE VIDE PLUS motCle : la recherche reste
  // pendant la lecture (barre « Résultat i / N », surlignage). `ouvrirPage` et `ouvrirLivre` vident
  // toujours la recherche (inchangés). / EN: ⚠️ CHANGED - ouvrirResultat no longer clears the keyword.
  const ouvrirResultat = (r: ResultatRechercheLore, index: number) => { setSection(r.section); setPageId(r.page.id); setIndexResultat(index); };
  // FR : ⚠️ AJOUT (16/12/2026, lot B, B10) - navigation précédent/suivant DANS la liste de résultats courante. / EN: previous/next within the current result list.
  const allerAuResultat = (index: number) => {
    const r = resultats[index];
    if (!r) return;
    setSection(r.section);
    setPageId(r.page.id);
    setIndexResultat(index);
  };

  return (
    <div className="pilier-carte" data-vue-legendarium="">
      <BandeauLegendarium motCle={motCle} onChangerMotCle={setMotCle} dbPresent={Boolean(db)} nbResultats={resultats.length} respecterCasse={respecterCasse} onChangerRespecterCasse={setRespecterCasse} rubriques={rubriques} />
      <div style={{ display: "flex", gap: "0.8rem", flexWrap: "wrap", alignItems: "flex-start" }}>
        <ColonneSections section={section} livres={livresSection} categories={categoriesLegendes} pageId={pageId} grimoireEnChargement={livresGrimoire === null} onChangerSection={changerSection} onOuvrirLivre={ouvrirLivre} onOuvrirPage={ouvrirPage} />
        <div style={{ flex: "1 1 30rem", minWidth: "min(100%, 22rem)" }}>
          {rechercheActive && !depuisResultat ? (
            <ResultatsRecherche motCle={motCle} resultats={resultats} onOuvrir={ouvrirResultat} />
          ) : pageActive && livreActif ? (
            <ZoneLecture
              section={section}
              livre={livreActif}
              page={pageActive}
              idPrecedente={idPrecedente}
              idSuivante={idSuivante}
              onOuvrirPage={ouvrirPage}
              provenance={provenance}
              onRetourObjet={onRetourObjet}
              indexPage={indexPageLivre >= 0 ? indexPageLivre : undefined}
              totalPages={livreActif.pages.length}
              avecExport={true}
              // ⚠️ AJOUT (16/12/2026, lot B, B10) : surlignage + barre « Résultat i / N » quand la page est lue depuis un résultat. / EN: highlighting + "Result i / N" bar when read from a result.
              motCle={motCle}
              motCleSurlignage={motCleSurlignage}
              respecterCasse={respecterCasse}
              contexteResultat={depuisResultat && indexResultat !== null ? {
                index: indexResultat,
                total: resultats.length,
                onPrecedent: () => allerAuResultat(indexResultat - 1),
                onSuivant: () => allerAuResultat(indexResultat + 1),
                onRetourResultats: () => setIndexResultat(null),
                onEffacerRecherche: () => setMotCle(""),
              } : undefined}
            />
          ) : (
            <div data-accueil-legendarium="" style={{ padding: "1rem", color: "#9a968a", fontSize: "0.9rem" }}>
              <p style={{ margin: "0 0 0.3rem" }}>Bienvenue dans le Legendarium.</p>
              <p style={{ margin: 0 }}>Choisissez une section puis un livre dans la colonne de gauche pour commencer la lecture.</p>
            </div>
          )}
        </div>
      </div>
      {import.meta.env.DEV && diag && (
        <details data-diagnostic-grimoire="" style={{ marginTop: "0.5rem", fontSize: "0.75rem", color: "var(--fa-texte-2)" }} open={diagOuvert} onToggle={(e) => setDiagOuvert((e.target as HTMLDetailsElement).open)}>
          <summary style={{ cursor: "pointer" }}>🔍 Diagnostic Grimoire D1 (dev, à copier à Claude) — {diag.contenuVide ? `⚠️ API vide (HTTP ${diag.statutHttp}, clé OK) → repli statique : ${diag.repliLivres} livre(s), ${diag.repliCartes} carte(s)` : diag.ok ? `✅ ${diag.livres} livre(s), ${diag.cartes} carte(s) de l'API` : diag.erreurBungie ? `❌ ${diag.erreurBungie}` : diag.erreur ? `❌ ${diag.erreur}` : diag.clePresente ? `⏳ HTTP ${diag.statutHttp}` : "❌ aucune clé"}</summary>
          <pre style={{ whiteSpace: "pre-wrap", fontSize: "0.68rem" }}>{JSON.stringify(diag, null, 2)}</pre>
        </details>
      )}
      {/* FR : ⚠️ AJOUT (21/10/2026, suite 8) - diagnostic dev des LORES D2 : le bouton « Lire le Lore » n'apparaît pas dans les fiches Détails de l'utilisateur. Ce panneau dit si la table `DestinyLoreDefinition` existe, combien de Lores elle contient, et combien d'objets portent un `lore` lisible. À copier à Claude. / EN: ADDED - dev diagnostic of D2 lores: the "Read the Lore" button doesn't show in the user's Details sheets. This panel tells whether the `DestinyLoreDefinition` table exists, how many lores it holds, and how many items carry a readable `lore`. Copy to Claude. */}
      {import.meta.env.DEV && diagLore && (
        <details data-diagnostic-lore="" style={{ marginTop: "0.5rem", fontSize: "0.75rem", color: "var(--fa-texte-2)" }}>
          <summary style={{ cursor: "pointer" }}>🔍 Diagnostic Lores D2 (dev, à copier à Claude) — {diagLore.erreur ? `❌ ${diagLore.erreur}` : !diagLore.tableLoreExiste ? `❌ table DestinyLoreDefinition ABSENTE` : diagLore.nbLores === 0 ? `⚠️ table DestinyLoreDefinition VIDE` : diagLore.nbObjetsAvecLoreLisible === 0 ? `⚠️ ${diagLore.nbLores} Lore(s) mais AUCUN objet avec un lore lisible (sur ${diagLore.nbObjets} objets)` : `✅ ${diagLore.nbLores} Lore(s) dont ${diagLore.nbLoresAvecCorps} avec corps ; ${diagLore.nbObjetsAvecLoreLisible} objet(s) avec un lore lisible`}</summary>
          <pre style={{ whiteSpace: "pre-wrap", fontSize: "0.68rem" }}>{JSON.stringify(diagLore, null, 2)}</pre>
        </details>
      )}
    </div>
  );
}
