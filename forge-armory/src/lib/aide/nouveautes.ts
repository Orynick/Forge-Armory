// FR : ⚠️ AJOUT (30/12/2026, ergonomie lot C3, C3-4) - extraction pure de la section d'une version dans le CHANGELOG.
// EN: ADDED - pure extraction of a version's section from the CHANGELOG.

export function sectionChangelog(contenu: string, version: string): string | null {
  const lignes = contenu.split(/\r?\n/);
  const titre = `## v${version}`;
  const debut = lignes.findIndex((ligneBrute) => {
    const ligne = ligneBrute.trimEnd();
    return ligne === titre || (ligne.startsWith(titre) && (ligne[titre.length] === " " || ligne[titre.length] === "-"));
  });
  if (debut < 0) return null;
  let fin = lignes.length;
  for (let i = debut + 1; i < lignes.length; i += 1) {
    if (lignes[i].startsWith("## ")) {
      fin = i;
      break;
    }
  }
  const section = lignes.slice(debut + 1, fin).join("\n").trim();
  return section || null;
}
