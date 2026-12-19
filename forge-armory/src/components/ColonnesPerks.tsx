// FR : ⚠️ AJOUT (13/10/2026, v0.4.6) - AFFICHAGE PARTAGÉ des colonnes de perks d'une arme : légende des versions améliorées, une colonne par `socketIndex` (même ordre et mêmes libellés que la popup « Détails »), chaque perk une seule fois avec son ▲ s'il a une version améliorée. Utilisé par la Collection (consultation seule) ET par l'Inventaire de la Forge (SÉLECTION), pour que le tri et l'affichage ne divergent jamais
// (consigne de la spécification : « toute évolution du tri doit être testée dans la popup Détails ET dans la Forge »). Le code est celui de la fenêtre de la Collection de la 0.4.4, déplacé tel quel ; sans `onChoisir` le rendu est IDENTIQUE à l'ancien (puces en `<span>`).
// Avec `onChoisir` (Inventaire) : dans une colonne NON masquée qui propose au moins deux perks, chaque puce devient un BOUTON (`aria-pressed` = choix simulé) ; le roll RÉEL est marqué « ✓ » (que ce soit la version de base ou la version améliorée du perk) ; un choix simulé est doré. Une colonne d'un seul perk (l'armature) et les colonnes masquées ne sont jamais sélectionnables. EN: ⚠️ ADDED - shared perk columns display (consultation or selection).
// FR : ⚠️ CHANGÉ (19/12/2026, ergonomie lot C1, sous-lot C1-1) - chaque puce ouvre l'INFOBULLE DE PERK (`InfobullePerk`, spec C1 §2.2 endroits 1 et 2) : plus de `title` (critère 6), le contenu (description Bungie, « Version améliorée » avec seulement ce qui change, bloc Clarity, aperçu de stats) est passé au composant ; la légende `data-legende-amelioration` a son nouveau texte (spec §2.2) ; la prop `texteClarity` est RETIRÉE (plus aucun usage). Les états (✓ roll réel, simulé, niveaux) et les textes masqués pour lecteurs d'écran sont INCHANGÉS. EN: ⚠️ CHANGED - each chip opens the PERK TOOLTIP (`InfobullePerk`): no more `title`, content passed to the component; new legend text; `texteClarity` prop REMOVED. States and screen-reader-only texts UNCHANGED.
import type { CSSProperties } from "react";
import type { ColonneOptionsArme, OptionSocket } from "../lib/manifest/doctrine";
import type { OptionJumelee } from "../lib/manifest/perksAmeliores";
import { libelleColonne } from "../lib/manifest/colonnesArme";
import { normaliser } from "../lib/manifest/search";   // ⚠️ AJOUT (30/11/2026, draft-stats-arme, lot 3) : surlignage des perks recherchées
import { niveauDePerk, NiveauPerk, SimulationArme } from "../lib/forge/simulation";
import InfobullePerk from "./InfobullePerk";   // ⚠️ AJOUT (19/12/2026, lot C1, C1-1) : l'infobulle de perk remplace le `title` des puces (spec §2.2 endroits 1 et 2). / EN: the perk tooltip replaces the chips' `title`.

export interface ColonneAffichee { col: ColonneOptionsArme; items: OptionJumelee<OptionSocket>[] }
const MASQUE_VISUEL: CSSProperties = { position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap" };

interface Props {
  colonnes: ColonneAffichee[];
  /** FR : (Inventaire) les choix simulés de l'arme, par index de prise. / EN: (Inventory) the simulated choices. */
  simules?: SimulationArme;
  /** FR : ⚠️ AJOUT (13/10/2026, v0.4.7) - (Inventaire) les perks DISPONIBLES sur l'exemplaire, par index de prise ; absent = non lu : aucun niveau « possible » n'est alors affiché. / EN: perks available on the instance, by socket index. */
  disponibles?: Record<number, number[]>;
  /** FR : présent seulement dans l'Inventaire : rend les puces sélectionnables. / EN: only in Inventory: makes chips selectable. */
  onChoisir?: (socketIndex: number, item: OptionJumelee<OptionSocket>) => void;
  /** FR : ⚠️ AJOUT (30/11/2026, draft-stats-arme, lot 2) - aperçu au survol : texte de l'écart de stats apporté par la perk (ex. « Si choisi : Portée +10, Stabilité −5 »), affiché dans l'infobulle de la puce. / EN: hover preview text shown in the chip's tooltip. */
  onApercu?: (socketIndex: number, item: OptionJumelee<OptionSocket>) => string | null;
  /** FR : ⚠️ AJOUT (30/11/2026, draft-stats-arme, lot 3, point 6 de la spec) - perks recherchées (clés = noms normalisés) : surlignées dans les colonnes de l'arme ouverte depuis un résultat. / EN: searched perks (normalized keys): highlighted in the columns of a weapon opened from a result. */
  perksSurlignees?: string[];
}

export default function ColonnesPerks({ colonnes, simules, disponibles, onChoisir, onApercu, perksSurlignees }: Props) {
  const nbAmeliores = colonnes.reduce((n, c) => n + c.items.filter((i) => i.ameliore).length, 0);
  return (
    <>
      {nbAmeliores > 0 && (
        // FR : ⚠️ CHANGÉ (19/12/2026, lot C1, C1-1) - nouveau texte de la légende, mot pour mot (spec C1 §2.2). / EN: ⚠️ CHANGED - new legend text, word for word (spec C1 §2.2).
        <p data-legende-amelioration="" style={{ fontSize: "0.75rem", color: "#e8c547", margin: "0 0 0.6rem" }}>▲ = ce perk existe aussi en version améliorée ({nbAmeliores}). Survolez un perk (au doigt : touchez son « i ») pour lire ses deux versions.</p>
      )}
      {colonnes.map(({ col, items }) => {
        const selectionnable = !!onChoisir && !col.masquee && items.length > 1;
        const choixSimule = simules?.[col.socketIndex];
        return (
          <div key={col.socketIndex} data-colonne={col.socketIndex} data-masquee={col.masquee ?? ""} style={{ marginBottom: "0.6rem", opacity: col.masquee ? 0.65 : 1 }}>
            <strong style={{ fontSize: "0.75rem", color: "#9a968a" }}>{libelleColonne(col)}{col.masquee ? ` — inutile (${col.masquee === "ornement" ? "ornement" : "cosmétique"})` : ""}</strong>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem", marginTop: "0.25rem" }}>
              {items.map((item) => {
                const { option: opt, ameliore, incertain } = item;
                const reel = !!(opt.equipeEnJeu || ameliore?.equipeEnJeu);
                const simule = !!choixSimule && choixSimule.choisi === opt.hash;
                const reelRemplace = reel && !!choixSimule && !simule;   // le roll réel, mis de côté par un choix simulé dans cette colonne
                // FR : ⚠️ AJOUT (13/10/2026, v0.4.7) - le niveau du perk (réel, simulé, disponible sur l'exemplaire, possible sur le modèle) : seulement dans l'Inventaire. / EN: the perk level, Inventory only.
                const niveau: NiveauPerk | "" = onChoisir && !col.masquee ? niveauDePerk(item, col.socketIndex, disponibles, choixSimule) : "";
                // ⚠️ AJOUT (30/11/2026, lot 2) : l'aperçu de l'écart de stats au survol, seulement quand la puce est sélectionnable.
                const apercu = selectionnable && onApercu ? onApercu(col.socketIndex, item) : null;
                // ⚠️ AJOUT (lot 3) : la perk recherchée est surlignée (contour doré) dans la fenêtre ouverte depuis un résultat.
                const surligne = !!perksSurlignees?.includes(normaliser(opt.nom));
                const attributs = {
                  "data-perk": opt.hash, "data-surligne": surligne ? "1" : "", "data-ameliore": ameliore ? ameliore.hash : "", "data-incertain": incertain ? "1" : "",
                  "data-reel": reel ? "1" : "", "data-simule": simule ? "1" : "", "data-niveau": niveau, "data-effectif": simule ? choixSimule!.effectif : "",
                  // FR : ⚠️ CHANGÉ (19/12/2026, lot C1, C1-1) - plus de `title` (critère 6) : le contenu (description, version améliorée, Clarity, aperçu) part dans l'infobulle de perk. / EN: ⚠️ CHANGED - no more `title` (criterion 6): content (description, enhanced version, Clarity, preview) goes to the perk tooltip.
                  style: {
                    minHeight: "1.5rem",   /* ⚠️ CHANGÉ (12/12/2026, lot A, A11.3 revue) : cible 24 px. */
                    fontSize: "0.75rem", padding: "0.15rem 0.5rem", borderRadius: 999, color: simule ? "#f3e7b0" : niveau === "possible" ? "#6b6860" : "#c9c5b8", display: "inline-flex", alignItems: "center", gap: "0.3rem",
                    // FR : contour : doré (simulé), bleu (roll réel), GRIS CLAIR (disponible sur l'exemplaire), sinon discret ; nom GRISÉ pour « possible sur le modèle ». / EN: border and text colour per level.
                    border: simule ? "1px solid #e8c547" : reel && onChoisir ? `1px ${reelRemplace ? "dashed" : "solid"} #7aa2f7` : niveau === "disponible" ? "1px solid #b9bcc6" : `1px ${col.masquee ? "dashed" : "solid"} #2a2e38`,
                    background: simule ? "#2a2412" : reel && onChoisir && !reelRemplace ? "#1a2436" : "transparent",
                    cursor: selectionnable ? "pointer" : "default",
                    outline: surligne ? "2px solid #e8c547" : "none",
                  } as CSSProperties,
                };
                const contenu = (
                  <>
                    {reel && onChoisir && <span aria-hidden="true" style={{ color: "#7aa2f7" }}>✓</span>}
                    {opt.icone && <img src={opt.icone} alt="" width={16} height={16} style={niveau === "possible" ? { opacity: 0.55 } : undefined} />}
                    {opt.nom}
                    {ameliore && (
                      <span data-amelioration="" style={{ display: "inline-flex", alignItems: "center", gap: "0.15rem", color: "#e8c547", borderLeft: "1px solid #3a3f4b", paddingLeft: "0.3rem" }}>
                        {ameliore.icone && <img src={ameliore.icone} alt="" width={16} height={16} />}
                        <span aria-hidden="true">▲</span>
                        <span style={MASQUE_VISUEL}>version améliorée{incertain ? " probable" : ""}</span>
                      </span>
                    )}
                    {onChoisir && reel && <span style={MASQUE_VISUEL}>, roll réel{reelRemplace ? " (remplacé par votre simulation)" : ""}</span>}
                    {niveau === "disponible" && <span style={MASQUE_VISUEL}>, disponible sur votre exemplaire, non sélectionné en jeu</span>}
                    {niveau === "possible" && <span style={MASQUE_VISUEL}>, possible sur ce modèle d'arme mais pas disponible sur votre exemplaire</span>}
                    {simule && <span data-etiquette-simule="" style={{ fontSize: "0.75rem", color: "#e8c547" }}>simulé{choixSimule!.effectif !== choixSimule!.choisi ? " (▲ comptée)" : ""}</span>}   {/* FR : « ▲ comptée » = pour le build, c'est la VERSION AMÉLIORÉE de ce perk qui sera comptée (l'arme est une arme améliorée). */}
                  </>
                );
                // FR : ⚠️ CHANGÉ (19/12/2026, lot C1, C1-1) - la puce (bouton sélectionnable ou puce simple) est enveloppée dans l'infobulle de perk ; son clic garde son rôle (simuler), la bulle n'en a aucun. / EN: ⚠️ CHANGED - the chip (selectable button or simple chip) is wrapped in the perk tooltip; its click keeps its role (simulate).
                const puce = selectionnable
                  ? <button type="button" aria-pressed={simule} onClick={() => onChoisir!(col.socketIndex, item)} {...attributs}>{contenu}</button>
                  : <span {...attributs}>{contenu}</span>;
                return (
                  <InfobullePerk
                    key={opt.hash}
                    perk={{
                      hash: opt.hash,
                      nom: opt.nom,
                      description: opt.description,
                      amelioree: ameliore ? { hash: ameliore.hash, nom: ameliore.nom, description: ameliore.description, incertain } : null,
                      apercu,
                    }}
                  >
                    {puce}
                  </InfobullePerk>
                );
              })}
            </div>
          </div>
        );
      })}
    </>
  );
}
