// FR : ⚠️ CHANGÉ (19/12/2026, ergonomie lot C1, sous-lot C1-1) - RENDU CLARITY partagé. Avant : encart repliable « Community Research — Clarity » (`DescriptionClarity`) + section de fenêtre d'arme (`SectionClarity`). Depuis C1-1 (spec §2.3) : la section et l'encart sont SUPPRIMÉS (les chiffres Clarity sont dans l'infobulle de chaque perk, `InfobullePerk`) ; restent exportés : `LignesClarity` (le rendu des lignes PvE / PvP, liens, séparateurs — réutilisé par l'infobulle, inchangé) et `LigneCreditClarity` (la ligne de crédit en bas des fenêtres d'arme, à la place de la section, affichée seulement si Clarity connaît au moins un perk de l'arme). Texte anglais affiché TEL QUEL (les conditions de Clarity interdisent de modifier leur contenu) ; crédit visible exigé. Lecture tolérante : si la base change de format, rien ne s'affiche et rien ne casse. AUCUN usage dans le score (affichage seul).
// EN: ⚠️ CHANGED (2026-12-19, ergonomics lot C1, sub-lot C1-1) - shared Clarity rendering. Before: collapsible "Community Research — Clarity" box + weapon-window section. Since C1-1 (spec §2.3): section and box are REMOVED (Clarity numbers live in each perk's tooltip, `InfobullePerk`); exported instead: `LignesClarity` (the PvE / PvP lines rendering, links, separators — reused by the tooltip, unchanged) and `LigneCreditClarity` (the credit line at the bottom of weapon windows, shown only when Clarity knows at least one perk of the weapon). English text shown AS-IS; visible credit required. Tolerant reading. Display only, no score usage.
import { useEffect, useState } from "react";
import {
  LIEN_DISCORD_CLARITY,
  LIEN_SITE_CLARITY,
  type DescriptionClarity,
  type LigneClarity,
} from "../lib/clarity/baseClarity";
import { obtenirDescriptionClarity, sAbonnerClarity } from "../lib/clarity/clarity";

function rendreLigne(ligne: LigneClarity, i: number) {
  if (ligne.separateur) return <hr key={i} style={{ border: "none", borderTop: "1px solid #2a2e38", margin: "0.3rem 0" }} />;
  return (
    <p key={i} data-pve={ligne.pve ? "1" : undefined} data-pvp={ligne.pvp ? "1" : undefined} data-amelioree={ligne.amelioree ? "1" : undefined} style={{ margin: "0.15rem 0", fontSize: "0.75rem", color: "var(--fa-texte-2)" }}>
      {/* FR : valeurs PvE/PvP séparées (marqueurs `pve`/`pvp` de Clarity) ; la flèche 👅 des versions améliorées est dans le texte. / EN: PvE/PvP values separated (Clarity's pve/pvp markers); the enhanced-version arrow is in the text. */}
      {ligne.pve && <span style={{ color: "#7aa2f7", fontSize: "0.75rem" }}>PvE </span>}
      {ligne.pvp && <span style={{ color: "#e0a080", fontSize: "0.75rem" }}>PvP </span>}
      {ligne.lien ? (
        <a href={ligne.lien} target="_blank" rel="noreferrer" style={{ color: "#7aa2f7" }}>{ligne.texte}</a>
      ) : (
        ligne.texte
      )}
    </p>
  );
}

/**
 * FR : ⚠️ AJOUT (19/12/2026, lot C1, C1-1) - le rendu des LIGNES d'une description Clarity (PvE / PvP, liens, séparateurs), tel qu'affiché aujourd'hui : réutilisé par l'infobulle de perk (`InfobullePerk`). / EN: ⚠️ ADDED - the rendering of a Clarity description's LINES (PvE / PvP, links, separators), as displayed today: reused by the perk tooltip (`InfobullePerk`).
 */
export function LignesClarity({ description }: { description: DescriptionClarity }) {
  return <>{description.lignes.map(rendreLigne)}</>;
}

export interface PerkAffichee {
  hash: number;
  nom: string;
}

/**
 * FR : ⚠️ AJOUT (19/12/2026, lot C1, C1-1, spec §2.3) - la LIGNE DE CRÉDIT en bas d'une fenêtre d'arme, à la place de l'ancienne section « Community Research — Clarity » : « Les textes « Clarity » des infobulles viennent de la recherche communautaire Clarity, en anglais, affichés tels quels — » puis les deux liens « Clarity » (site) et « signaler une erreur sur leur Discord ». Affichée SEULEMENT si Clarity connaît au moins un perk de l'arme (même condition que l'ancienne section ; jamais de ligne vide). S'abonne à la base en mémoire : la ligne apparaît dès que la base est chargée (ou hors ligne, depuis le cache). / EN: ⚠️ ADDED - the CREDIT LINE at the bottom of a weapon window, replacing the old "Community Research — Clarity" section. Shown ONLY when Clarity knows at least one perk of the weapon (same condition as the old section). Subscribes to the in-memory base.
 */
export function LigneCreditClarity({ perks, resoudre }: { perks: PerkAffichee[]; resoudre?: (hash: number) => DescriptionClarity | null }) {
  const lire = resoudre ?? obtenirDescriptionClarity;
  const [, setTick] = useState(0);
  useEffect(() => {
    if (resoudre) return;
    return sAbonnerClarity(() => setTick((t) => t + 1));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resoudre]);
  const connues = perks.filter((p) => lire(p.hash));
  if (connues.length === 0) return null;
  return (
    <p data-ligne-credit-clarity="" style={{ margin: "0.6rem 0 0", fontSize: "0.75rem", color: "#9a968a" }}>
      Les textes « Clarity » des infobulles viennent de la recherche communautaire Clarity, en anglais, affichés tels quels —{" "}
      <a href={LIEN_SITE_CLARITY} target="_blank" rel="noreferrer" style={{ color: "#7aa2f7" }}>Clarity</a>
      {" — "}
      <a href={LIEN_DISCORD_CLARITY} target="_blank" rel="noreferrer" style={{ color: "#7aa2f7" }}>signaler une erreur sur leur Discord</a>
    </p>
  );
}
