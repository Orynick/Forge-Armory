// FR : ⚠️ AJOUT (30/12/2026, ergonomie lot C3, C3-2) - crédits partagés par le pied de page et la rubrique d'aide, avec le crédit Clarity.
// EN: ADDED - credits shared by the footer and help section, including the Clarity credit.
export default function ContenuCredits() {
  const styleParagraphe = { fontSize: "0.8rem", color: "var(--fa-texte-2)" } as const;
  const styleLien = { color: "#7aa2f7" } as const;
  return (
    <>
      <p style={styleParagraphe}>
        Forge Armory est un projet de fan, non affilié à Bungie. Destiny 2 est une marque de Bungie, Inc. Les noms de saisons, descriptions de sources et autres données du jeu appartiennent à Bungie.
      </p>
      <p style={styleParagraphe}>
        <strong>Données de saisons et de sources</strong> :{" "}
        <a href="https://github.com/DestinyItemManager/d2-additional-info" target="_blank" rel="noreferrer" style={styleLien}>d2-additional-info</a>{" "}
        — Destiny Item Manager, <a href="https://github.com/DestinyItemManager/d2-additional-info/blob/master/LICENSE" target="_blank" rel="noreferrer" style={styleLien}>licence MIT</a>.
        Les tables de correspondance (saisons, sources de loot) en sont dérivées et régénérées par <code>data/rebuild-source-filters.ts</code>.
      </p>
      <p style={styleParagraphe}>
        <strong>Descriptions détaillées des perks</strong> : <a href="https://d2clarity.com" target="_blank" rel="noreferrer" style={styleLien}>Clarity (d2clarity.com)</a>, affichées telles quelles avec leur crédit, conformément à leurs conditions.
      </p>
    </>
  );
}
