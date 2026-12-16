// FR : ⚠️ AJOUT (16/12/2026, ergonomie lot B, B10) - surlignage des termes POSITIFS d'une recherche
// dans le texte d'une page lue (Bibliotheque) : `segmentsSurlignes` renvoie le texte découpé en
// segments { texte, surligne }, rendu en React (<mark className="fa-surlignage">) — JAMAIS de
// dangerouslySetInnerHTML. Mêmes règles de normalisation que la recherche (`correspondRecherche`) :
// sans « Aa », `normaliserRecherche` (accents, casse, variantes typographiques) ; avec « Aa », accents
// ignorés mais casse respectée. Termes exclus (`-mot`) : JAMAIS surlignés. Expression exacte : surlignée
// EN ENTIER. ⚠️ PIÈGE géré : la normalisation change le texte (positions décalées) → on construit une
// correspondance CARACTÈRE PAR CARACTÈRE entre le texte d'origine et sa version normalisée (chaque
// caractère d'origine normalisé séparément, index d'origine conservé), on cherche dans la version
// normalisée, puis on entoure les CARACTÈRES D'ORIGINE : le texte affiché ne change jamais (accents,
// majuscules, ponctuation identiques). Les occurrences qui se chevauchent sont fusionnées.
// EN: highlighting of the POSITIVE terms of a search in a read page: `segmentsSurlignes` splits the
// text into { texte, surligne } segments, rendered in React — same normalization rules as the search;
// excluded terms never highlighted; char-by-char mapping so the displayed text is never altered.
import { parserRecherche } from "./modele";
import { normaliserRecherche } from "../manifest/search";

export interface SegmentSurligne {
  texte: string;
  surligne: boolean;
}

/** FR : prépare un texte exactement comme `correspondRecherche` (mêmes règles de normalisation). / EN: prepares a text exactly like `correspondRecherche`. */
function prep(texte: string, respecterCasse: boolean): string {
  return respecterCasse ? texte.normalize("NFD").replace(/[\u0300-\u036f]/g, "") : normaliserRecherche(texte);
}

/** FR : découpe `texte` en segments à surligner pour les termes positifs de `requeteBrute`. / EN: splits `texte` into segments to highlight for the positive terms of `requeteBrute`. */
export function segmentsSurlignes(texte: string, requeteBrute: string, respecterCasse: boolean): SegmentSurligne[] {
  const requete = parserRecherche(requeteBrute.trim());
  // Termes positifs = libres + obligatoires + exactes (PAS les exclus)
  const positifs = [...requete.termes, ...requete.obligatoires, ...requete.exactes];
  if (texte === "" || positifs.length === 0) return [{ texte, surligne: false }];
  // Correspondance caractère par caractère : texte normalisé + index d'origine de chaque caractère normalisé
  let normalise = "";
  const indexOrigine: number[] = [];
  for (let i = 0; i < texte.length; i++) {
    const n = prep(texte[i], respecterCasse);
    for (let j = 0; j < n.length; j++) {
      normalise += n[j];
      indexOrigine.push(i);
    }
  }
  // Plages à surligner, en index D'ORIGINE
  const plages: Array<[number, number]> = [];
  for (const terme of positifs) {
    const tn = prep(terme, respecterCasse);
    if (!tn) continue;
    let pos = 0;
    while ((pos = normalise.indexOf(tn, pos)) !== -1) {
      const debut = indexOrigine[pos];
      const fin = indexOrigine[pos + tn.length - 1] + 1;
      plages.push([debut, fin]);
      pos += tn.length;
    }
  }
  if (plages.length === 0) return [{ texte, surligne: false }];
  plages.sort((a, b) => a[0] - b[0]);
  // Fusion des chevauchements (ex. « vor » et « dévoreur » → un seul <mark>)
  const fusion: Array<[number, number]> = [];
  for (const p of plages) {
    const dernier = fusion[fusion.length - 1];
    if (dernier && p[0] <= dernier[1]) dernier[1] = Math.max(dernier[1], p[1]);
    else fusion.push([p[0], p[1]]);
  }
  const segments: SegmentSurligne[] = [];
  let cur = 0;
  for (const [d, f] of fusion) {
    if (d > cur) segments.push({ texte: texte.slice(cur, d), surligne: false });
    segments.push({ texte: texte.slice(d, f), surligne: true });
    cur = f;
  }
  if (cur < texte.length) segments.push({ texte: texte.slice(cur), surligne: false });
  return segments;
}
