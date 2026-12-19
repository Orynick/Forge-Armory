import { PillarScore, StatBlock } from "../types/build";
import TitreCategorie, { CategorieTitre } from "./TitreCategorie";
import StatsBarChart from "./StatsBarChart";
import BadgeSimule from "./BadgeSimule";   // ⚠️ AJOUT (20/10/2026, branche draft-optimiseur)
// FR : ⚠️ CHANGÉ (06/09/2026) - les libellés étaient redéclarés ici, en
// 3e copie indépendante. Importés depuis la source unique désormais.
// EN: ⚠️ CHANGED - labels were redeclared here as a 3rd independent copy.
// Now imported from the single source.
import { LIBELLES_PILIER as LIBELLES } from "../data/piliers";
import { MARQUE_SIMULE } from "../lib/scoring/marqueSimule";   // ⚠️ AJOUT (27/10/2026)

/**
 * FR : ⚠️ AJOUT (27/10/2026, « dans le bloc Effets du Build, quand un des verbes vient d'une perk simulée, mets le badge « simulé » à côté de l'origine du verbe ») - remplace chaque marqueur de perk simulé par le badge « 🔨 simulé », au même style que celui de Mon Build. Le texte sans marqueur est rendu tel quel.
 * EN: ⚠️ ADDED - replaces each simulated-perk marker by the "simulé" badge (same style as Mon Build).
 */
function avecBadges(texte: string) {
  const parties = texte.split(MARQUE_SIMULE);
  if (parties.length === 1) return texte;
  return parties.flatMap((p, i) => (i < parties.length - 1 ? [p, " ", <span key={`b${i}`} data-badge-simule-verbe="" title="Ce verbe vient d'un perk ou d'un mod SIMULÉ dans la Forge : pris en compte dans le score, pas appliqué en jeu." style={{ fontSize: "0.75rem", color: "#e8c547", border: "1px solid #e8c547", borderRadius: 999, padding: "0 0.4rem", cursor: "help" }}>🔨 simulé</span>] : [p]));
}

interface Props {
  pilier: PillarScore;
  /** FR : Stats à afficher en graphique - fourni seulement pour le pilier 5. / EN: Stats to chart - only provided for pillar 5. */
  stats?: Partial<StatBlock>;
}

/** FR : ⚠️ AJOUT (07/10/2026, v0.3.15) - le titre illustré de chaque pilier. / EN: ⚠️ ADDED - each pillar's illustrated title. */
const TITRE_PAR_PILIER: Partial<Record<PillarScore["pilier"], CategorieTitre>> = {
  element_doctrine: "pilier-1",
  loot_coherence: "pilier-2",   // ⚠️ 08/10/2026 : Armes et Armures est maintenant le pilier 2 (même logo, le chiffre du titre a changé)
  perks_artefact: "pilier-3",   // ⚠️ 08/10/2026 : l'Artefact est maintenant le pilier 3
  verbes_element: "pilier-4",
  stats_2_0: "pilier-5",
};

// FR : ⚠️ CHANGÉ (16/12/2026, lot B, B8.1) - le rendu du DÉTAIL d'un pilier (la liste
// groupée « titre + sous-lignes ») est extrait dans `DetailPilier`, exporté : le panneau
// Résultat (B8) réutilise le MÊME code pour sa vue « Effets du build » (pilier 4), aucun
// rendu dupliqué. / EN: ⚠️ CHANGED - the pillar DETAIL rendering (grouped "heading +
// sub-lines" list) is extracted into the exported `DetailPilier`: the Result panel (B8)
// reuses the SAME code for its "Build effects" view (pillar 4), no duplicated rendering.
export function DetailPilier({ pilier }: { pilier: PillarScore }) {
  // FR : ⚠️ AJOUT (04/08/2026) - regroupe les détails en "titre + sous-lignes"
  // pour un VRAI retrait visuel (sous-liste imbriquée), plutôt que de simples
  // espaces en début de texte qui ne décalaient presque rien. Une ligne de
  // `verbes.ts` commençant par 2 espaces est une sous-ligne du dernier titre.
  // EN: ⚠️ ADDED - groups details into "heading + sub-lines" for a REAL indent
  // (nested sub-list) rather than leading spaces that barely shifted anything.
  // FR : ⚠️ AJOUT (20/10/2026, branche draft-optimiseur) - si le pilier porte des lignes
  // MARQUÉES (`detailsMarques`, même longueur que `details`), on garde le drapeau `simule` par
  // ligne : une ligne « effet » marquée affiche le badge « simulé » (même badge que Mon
  // Build). Sans `detailsMarques`, tout est non simulé (affichage texte inchangé).
  // EN: if the pillar carries MARKED lines (`detailsMarques`, same length as `details`),
  // we keep each line's `simule` flag: a marked "effect" line shows the "simulated" badge
  // (same badge as Mon Build). Without `detailsMarques`, everything is not simulated
  // (text display unchanged).
  const marques = pilier.detailsMarques;
  const simuleLigne = (i: number) => marques?.[i]?.simule === true;
  // ⚠️ FUSION (28/10/2026, propagation v0.5.6) : les DEUX systèmes de badge coexistent —
  // `simuleLigne(i)` (ajustements de stats, branche) + `avecBadges` (marqueur MARQUE_SIMULE
  // des perks/mods simulés, main v0.5.6). Les lignes portent les deux traitements.
  const groupes: { titre: string; titreSimule: boolean; sousLignes: { texte: string; simule: boolean }[] }[] = [];
  pilier.details.forEach((ligne, i) => {
    if (ligne.startsWith("  ") && groupes.length > 0) {
      groupes[groupes.length - 1].sousLignes.push({ texte: ligne.trim(), simule: simuleLigne(i) });
    } else {
      groupes.push({ titre: ligne, titreSimule: simuleLigne(i), sousLignes: [] });
    }
  });

  return (
    <ul>
      {groupes.map((g, i) => (
        <li key={i}>
          {avecBadges(g.titre)}
          {g.titreSimule && <BadgeSimule />}
          {g.sousLignes.length > 0 && (
            <ul style={{ marginTop: "0.15rem" }}>
              {g.sousLignes.map((s, j) => (
                <li key={j}>
                  {avecBadges(s.texte)}
                  {s.simule && <BadgeSimule />}
                </li>
              ))}
            </ul>
          )}
        </li>
      ))}
    </ul>
  );
}

export default function PilierCarte({ pilier, stats }: Props) {
  return (
    // FR : ⚠️ CHANGÉ (16/12/2026, lot B, B8.1) - `data-pilier` sur la carte : ancre du clic
    // d'un pilier dans le panneau Résultat (défilement jusqu'ici). / EN: ⚠️ CHANGED - `data-pilier`
    // on the card: anchor for a pillar click in the Result panel (scrolls here).
    <div className="pilier-carte" data-pilier={pilier.pilier}>
      <h3>
        {/* FR : ⚠️ CHANGÉ (07/10/2026, v0.3.15) - titre illustré de la carte (1 à 5) ; repli sur le texte si un pilier n'a pas de titre illustré (futur pilier). / EN: ⚠️ CHANGED - illustrated card title; falls back to text for a pillar without one. */}
        {TITRE_PAR_PILIER[pilier.pilier] ? <TitreCategorie categorie={TITRE_PAR_PILIER[pilier.pilier]!} /> : <span>{LIBELLES[pilier.pilier]}</span>}
        <span>{pilier.score}/100</span>
      </h3>
      {/* FR : ⚠️ AJOUT (25/08/2026) - légende pour ⛓️/🔋, demande de
      l'utilisateur. Visible UNIQUEMENT sur ce pilier : ce sont les 2 seuls
      symboles qu'il introduit (chaînes de verbes, ressources générées),
      inutile de l'afficher sur les 4 autres piliers qui ne les utilisent
      jamais.
      EN: ⚠️ ADDED - legend for ⛓️/🔋. Shown ONLY on this pillar, the only
      one that introduces these 2 symbols. */}
      {pilier.pilier === "verbes_element" && (
        <p style={{ fontSize: "0.75rem", color: "#9a968a", margin: "0 0 0.4rem" }}>
          ⛓️ Chaîne de verbes détectée · 🔋 Énergie d'aptitude générée
        </p>
      )}
      {/* FR : ⚠️ CHANGÉ (23/10/2026, branche draft-optimiseur) - le graphique du pilier 5 est en
      LECTURE SEULE : les boutons −/+ d'ajustement ont été retirés (la simulation se fait dans
      « Mon Build ») ; les totaux affichés sont déjà ajustés par le scoring.
      EN: pillar 5's chart is READ-ONLY: the −/+ adjustment buttons were removed (simulation
      lives in "Mon Build"); displayed totals are already adjusted by the scoring. */}
      {pilier.pilier === "stats_2_0" && stats && (
        <StatsBarChart stats={stats} />
      )}
      {/* FR : ⚠️ AJOUT (20/10/2026, branche draft-optimiseur) - le pilier 5 marqué « simulé »
      (ajustements de stats actifs) porte le badge dans son titre, en plus du badge par ligne de détail.
      EN: pillar 5 flagged "simulated" (active stat adjustments) also carries the badge in its title. */}
      {pilier.pilier === "stats_2_0" && pilier.detailsMarques?.some((l) => l.simule) && (
        <span style={{ marginLeft: "0.3rem" }}>
          <BadgeSimule title="Ce pilier reflète des ajustements de stats simulés (boutons −/+), pas votre équipement réel." />
        </span>
      )}
      {/* FR : ⚠️ CHANGÉ (16/12/2026, lot B, B8.1) - détail rendu par `DetailPilier` (même code
      que la vue « Effets du build » du panneau Résultat). / EN: ⚠️ CHANGED - detail rendered by
      `DetailPilier` (same code as the Result panel's "Build effects" view). */}
      <DetailPilier pilier={pilier} />
    </div>
  );
}
