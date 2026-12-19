// FR : ⚠️f AJOUT (04/12/2026, TODO §33, SPEC-CHANGELOG-2026-12-04) - moteur PUR de rendu « markdown-lite » pour le CHANGELOG de l'application (bouton en bas de page, site ET logiciel installé). Aucune dépendance, aucun import : le composant FenetreChangelog lui passe le texte EMBARQUÉ au build (`CHANGELOG.md?raw`) et reçoit des blocs structurés. Portée volontairement réduite (spec §3) : titres, sections, gras, listes, citations — le CHANGELOG ne contient que du texte simple.
// EN: pure markdown-lite renderer for the in-app CHANGELOG (structured blocks; bold segments).

/** FR : un bloc de contenu analysé du CHANGELOG. / EN: one parsed content block. */
export type BlocChangelog =
  | { type: "titre"; texte: string }   // FR : ligne « # … » (titre du fichier). / EN: "# " line.
  | { type: "section"; texte: string } // FR : ligne « ## … » (une version/section). / EN: "## " line.
  | { type: "citation"; lignes: string[] } // FR : bloc de lignes « > … ». / EN: "> " block.
  | { type: "liste"; items: string[] } // FR : lignes « - … » consécutives. / EN: consecutive "- " lines.
  | { type: "paragraphe"; texte: string }; // FR : toute autre ligne non vide. / EN: any other non-empty line.

/** FR : analyse le texte en blocs : les lignes « --- » sont ignorées, les lignes vides séparent les blocs. / EN: parse into blocks; "---" ignored, blank lines separate. */
export function analyserChangelog(texte: string): BlocChangelog[] {
  const blocs: BlocChangelog[] = [];
  let citation: string[] = [];
  let liste: string[] = [];
  const vider = () => {
    if (citation.length > 0) blocs.push({ type: "citation", lignes: citation });
    if (liste.length > 0) blocs.push({ type: "liste", items: liste });
    citation = [];
    liste = [];
  };
  for (const ligneBrute of texte.split("\n")) {
    const ligne = ligneBrute.trim();
    if (ligne === "" || ligne === "---") { vider(); continue; }
    if (ligne.startsWith("> ")) { citation.push(ligne.slice(2)); continue; }
    if (ligne.startsWith("- ")) { liste.push(ligne.slice(2)); continue; }
    vider();
    if (ligne.startsWith("# ")) blocs.push({ type: "titre", texte: ligne.slice(2) });
    else if (ligne.startsWith("## ")) blocs.push({ type: "section", texte: ligne.slice(3) });
    else blocs.push({ type: "paragraphe", texte: ligne });
  }
  vider();
  return blocs;
}

/** FR : segmente un texte selon le gras « **…** » (pour le rendu du CHANGELOG : rôle, dates, versions). Les paires non fermées restent du texte simple. / EN: split on "**…**" bold segments; unclosed markers stay literal. */
export function segmentsGras(texte: string): { texte: string; gras: boolean }[] {
  const morceaux = texte.split("**");
  // FR : un « ** » NON FERMÉ (nombre IMPAIR de marqueurs) reste du texte simple. / EN: an unclosed "**" marker stays literal.
  if (morceaux.length % 2 === 0) return [{ texte, gras: false }];
  return morceaux.map((m, i) => ({ texte: m, gras: i % 2 === 1 })).filter((s) => s.texte !== "");
}
