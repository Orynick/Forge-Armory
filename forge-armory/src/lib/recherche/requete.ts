// FR : ⚠️ AJOUT (24/12/2026, ergonomie lot C2, C2-1) - module pur de recherche commun : requête historique du Legendarium, critères de l'explorateur, règles de mots et étiquettes. / EN: ⚠️ ADDED (2026-12-24, ergonomics lot C2, C2-1) - shared pure search module: historical Legendarium query, explorer criteria, word rules and tags.
import { normaliserRecherche } from "../manifest/search";

/** FR : ⚠️ AJOUT (22/10/2026, suite 15, demande utilisateur) - une REQUÊTE DE RECHERCHE PARSÉE : supporte les guillemets (expression exacte), le `+` (terme obligatoire) et le `-` (terme exclu). / EN: ADDED - a PARSED SEARCH QUERY: supports quotes (exact phrase), `+` (required term) and `-` (excluded term). */
export interface RequeteRecherche {
  /** FR : termes libres (sans opérateur) : la page correspond si ELLE CONTIENT AU MOINS UN de ces termes (OU). / EN: free terms (no operator): the page matches if it contains AT LEAST ONE of them (OR). */
  termes: string[];
  /** FR : expressions exactes entre guillemets (`"..."` ou `« ... »`) : la page doit contenir CHAQUE expression, telle quelle (sous-chaîne). / EN: exact phrases in quotes (`"..."` or `« ... »`): the page must contain EACH phrase, as-is (substring). */
  exactes: string[];
  /** FR : termes obligatoires (préfixés `+`) : la page doit contenir CHACUN (ET). / EN: required terms (prefixed `+`): the page must contain EACH (AND). */
  obligatoires: string[];
  /** FR : termes exclus (préfixés `-`) : la page NE DOIT PAS contenir (rejetée si présent). / EN: excluded terms (prefixed `-`): the page must NOT contain them (rejected if present). */
  exclus: string[];
}

/** FR : ⚠️ AJOUT (22/10/2026, suite 15) - PARSE la requête de recherche : découpe en termes libres / expressions exactes (`"..."`, `« ... »`) / obligatoires (`+mot`) / exclus (`-mot`). Un `+` ou `-` collé à un guillemet (`+"phrase"`, `-"phrase"`) s'applique à l'expression exacte. Les guillemets non fermés sont tolérés (considérés jusqu'à la fin). / EN: ADDED - PARSES the search query: splits into free terms / exact phrases (`"..."`, `« ... »`) / required (`+term`) / excluded (`-term`). A `+` or `-` glued to a quote (`+"phrase"`, `-"phrase"`) applies to the exact phrase. Unclosed quotes are tolerated (considered up to the end). */
export function parserRecherche(requete: string): RequeteRecherche {
  const termes: string[] = [];
  const exactes: string[] = [];
  const obligatoires: string[] = [];
  const exclus: string[] = [];
  // Découpe en respectant les guillemets : un segment entre guillemets est une expression exacte
  const segments: { texte: string; exact: boolean; prefixe: string }[] = [];
  let courant = "";
  let dansGuillemets = false;
  let guillemet = "";
  const vider = () => {
    const t = courant.trim();
    if (t) segments.push({ texte: t, exact: dansGuillemets, prefixe: prefixeEnAttente });
    courant = "";
    prefixeEnAttente = "";
  };
  const GUILLEMET_DOUBLE = String.fromCharCode(34); // " — échappé pour éviter de casser la chaîne englobante
  let prefixeEnAttente = ""; // préfixe + ou - rencontré juste avant un guillemet ouvrant
  for (const car of requete) {
    if (!dansGuillemets && (car === GUILLEMET_DOUBLE || car === "«")) {
      // Un préfixe + ou - collé juste avant le guillemet s'applique à l'expression exacte
      const t = courant.trim();
      if (t === "+" || t === "-") { prefixeEnAttente = t; courant = ""; }
      else if (t) vider();
      dansGuillemets = true;
      guillemet = car === GUILLEMET_DOUBLE ? GUILLEMET_DOUBLE : "»";
      continue;
    }
    if (dansGuillemets && car === guillemet) {
      vider();
      dansGuillemets = false;
      guillemet = "";
      continue;
    }
    if (!dansGuillemets && car === " ") {
      vider();
      continue;
    }
    courant += car;
  }
  vider(); // dernier segment (guillemet non fermé toléré : considéré comme exact)
  for (const s of segments) {
    // Préfixe + ou - (collé au terme, ou capturé juste avant un guillemet ouvrant)
    let texte = s.texte;
    let prefixe = s.prefixe;
    if (!prefixe && texte.length > 1 && (texte[0] === "+" || texte[0] === "-")) {
      prefixe = texte[0];
      texte = texte.slice(1);
    }
    if (!texte) continue;
    if (prefixe === "+") (s.exact ? exactes : obligatoires).push(texte);
    else if (prefixe === "-") exclus.push(texte); // `-"phrase"` exclut la phrase (sous-chaîne)
    else if (s.exact) exactes.push(texte);
    else termes.push(texte);
  }
  return { termes, exactes, obligatoires, exclus };
}

/** FR : ⚠️ AJOUT (22/10/2026, suite 15) - la requête est-elle VIDE (aucun terme de recherche) ? ⚠️ CHANGÉ (23/10/2026, TODO n°23, page Accomplissements) : EXPORTÉE pour être réutilisée par la recherche des triomphes (même règle : requête vide = tout afficher). / EN: ADDED - is the query EMPTY (no search term)? CHANGED - EXPORTED for reuse by the triumphs search (same rule: empty query = show everything). */
export function requeteVide(r: RequeteRecherche): boolean {
  return r.termes.length === 0 && r.exactes.length === 0 && r.obligatoires.length === 0 && r.exclus.length === 0;
}

/** FR : ⚠️ AJOUT (22/10/2026, suite 15) - une page correspond-elle à la requête parsée ? Règles : (1) chaque terme EXCLU (`-`) rejette la page si présent ; (2) chaque terme OBLIGATOIRE (`+`) et chaque EXPRESSION EXACTE (guillemets) doit être présent ; (3) si des termes libres existent, AU MOINS UN doit être présent (OU) — sauf si des obligatoires/exactes existent déjà (auquel cas les libres sont ignorés, comme Google). Si la requête n'a QUE des exclus, une page sans les exclus correspond. `respecterCasse` : quand VRAI, la comparaison respecte la casse (accents toujours normalisés) ; quand FAUX (défaut), tout est en minuscules. / EN: ADDED - does a page match the parsed query? Rules: (1) each EXCLUDED term (`-`) rejects the page if present; (2) each REQUIRED term (`+`) and each EXACT PHRASE (quotes) must be present; (3) if free terms exist, AT LEAST ONE must be present (OR) — unless required/exact terms already exist (then free terms are ignored, like Google). If the query has ONLY exclusions, a page without them matches. `respecterCasse`: when TRUE, comparison is case-sensitive (accents still normalized); when FALSE (default), everything is lowercased. */
export function correspondRecherche(haystackBrut: string, requete: RequeteRecherche, respecterCasse: boolean): boolean {
  // ⚠️ AJOUT (22/10/2026, suite 15) : `respecterCasse` VRAIMENT appliqué — les accents sont TOUJOURS normalisés (NFD), mais la CASSE est conservée quand demandé (sinon tout en minuscules, comportement historique).
  // FR : ⚠️ CHANGÉ (23/10/2026, audit) - mode insensible à la casse : `normaliser` remplacé par `normaliserRecherche` (même NFD + minuscules, PLUS tolérance aux variantes typographiques françaises). Comportement strictement plus tolérant, cohérent avec la recherche du Manifest. Le mode `respecterCasse` (NFD seul, casse conservée) est inchangé.
  // EN: ⚠️ CHANGED - case-insensitive mode: `normaliser` replaced by `normaliserRecherche` (same NFD + lowercase, PLUS French typographic variants). Strictly more tolerant, consistent with the Manifest search. The `respecterCasse` mode (NFD only, case preserved) is unchanged.
  const prep = (t: string) => (respecterCasse ? t.normalize("NFD").replace(/[\u0300-\u036f]/g, "") : normaliserRecherche(t));
  const haystack = prep(haystackBrut);
  // Exclusions d'abord : présent = rejet
  for (const e of requete.exclus) {
    if (haystack.includes(prep(e))) return false;
  }
  // Obligatoires + exactes : tous doivent être présents
  for (const o of requete.obligatoires) {
    if (!haystack.includes(prep(o))) return false;
  }
  for (const e of requete.exactes) {
    if (!haystack.includes(prep(e))) return false;
  }
  // Termes libres : OU (au moins un), seulement s'il n'y a ni obligatoires ni exactes
  if (requete.termes.length > 0 && requete.obligatoires.length === 0 && requete.exactes.length === 0) {
    if (!requete.termes.some((t) => haystack.includes(prep(t)))) return false;
  }
  return true;
}

/** FR : ⚠️ AJOUT (24/12/2026, ergonomie lot C2, C2-1) - clés de critères écrites « clé: valeur » ; chaque appelant choisit celles qu'il accepte. / EN: ⚠️ ADDED (2026-12-24, ergonomics lot C2, C2-1) - "key: value" criterion keys; each caller chooses the accepted ones. */
export type CleCritere = "perk" | "element" | "type" | "source" | "effet" | "rubrique";
/** FR : ⚠️ AJOUT (24/12/2026, ergonomie lot C2, C2-1) - un critère et son éventuelle exclusion. / EN: ⚠️ ADDED - a criterion and its possible exclusion. */
export interface Critere { cle: CleCritere; valeur: string; exclu: boolean }
/** FR : ⚠️ AJOUT (24/12/2026, ergonomie lot C2, C2-1) - requête de l'explorateur : requête historique + critères. / EN: ⚠️ ADDED - explorer query: historical query + criteria. */
export interface RequeteExplorateur extends RequeteRecherche { criteres: Critere[] }
/** FR : ⚠️ AJOUT (24/12/2026, ergonomie lot C2, C2-1) - règle appliquée aux mots libres. / EN: ⚠️ ADDED - rule applied to free words. */
export type RegleMots = "tous" | "un";

type GenreEtiquette = "critere" | "obligatoire" | "exclu" | "exacte";
interface EtiquetteInterne { id: string; libelle: string; genre: GenreEtiquette; debut: number; fin: number }
interface SegmentAnalyse { texte: string; exact: boolean; prefixe: string; debut: number; fin: number }
interface UniteAnalyse {
  debut: number;
  fin: number;
  ignorer: boolean;
  critere?: Critere;
  libelle?: string;
  genre?: GenreEtiquette;
  etiquette?: EtiquetteInterne;
}
interface AnalyseInterne { requete: RequeteExplorateur; unites: UniteAnalyse[]; etiquettes: EtiquetteInterne[] }

const CLES_TOUTES: readonly CleCritere[] = ["perk", "element", "type", "source", "effet", "rubrique"];
const MEMOIRE_ETIQUETTES = new WeakMap<RequeteExplorateur, EtiquetteInterne[]>();
const GUILLEMET_DOUBLE = String.fromCharCode(34);

function normaliserCle(cle: string): string {
  return cle.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

function cleEtValeur(texte: string): { cle: CleCritere; valeur: string } | undefined {
  const correspondance = /^([^:\s]+):(.*)$/.exec(texte);
  if (!correspondance) return undefined;
  const cle = normaliserCle(correspondance[1]);
  if (!CLES_TOUTES.includes(cle as CleCritere)) return undefined;
  return { cle: cle as CleCritere, valeur: correspondance[2] };
}

function prefixeEtTexte(segment: SegmentAnalyse): { prefixe: string; texte: string } {
  let texte = segment.texte;
  let prefixe = segment.prefixe;
  if (!prefixe && texte.length > 1 && (texte[0] === "+" || texte[0] === "-")) {
    prefixe = texte[0];
    texte = texte.slice(1);
  }
  return { prefixe, texte };
}

function segmentsDe(texte: string): SegmentAnalyse[] {
  const segments: SegmentAnalyse[] = [];
  let courant = "";
  let debutSegment = 0;
  let dansGuillemets = false;
  let guillemet = "";
  let prefixeEnAttente = "";
  const vider = (fin: number, exact: boolean) => {
    const t = courant.trim();
    if (t) segments.push({ texte: t, exact, prefixe: prefixeEnAttente, debut: debutSegment, fin });
    courant = "";
    prefixeEnAttente = "";
  };
  for (let i = 0; i < texte.length; i += 1) {
    const car = texte[i];
    if (!dansGuillemets && (car === GUILLEMET_DOUBLE || car === "«")) {
      const t = courant.trim();
      if (t === "+" || t === "-") {
        prefixeEnAttente = t;
        courant = "";
      } else {
        if (t) vider(i, false);
        debutSegment = i;
      }
      dansGuillemets = true;
      guillemet = car === GUILLEMET_DOUBLE ? GUILLEMET_DOUBLE : "»";
      continue;
    }
    if (dansGuillemets && car === guillemet) {
      vider(i + 1, true);
      dansGuillemets = false;
      guillemet = "";
      continue;
    }
    if (!dansGuillemets && car === " ") {
      vider(i, false);
      continue;
    }
    if (!dansGuillemets && courant === "" && !prefixeEnAttente) debutSegment = i;
    courant += car;
  }
  vider(texte.length, dansGuillemets);
  return segments;
}

function libelleCritere(critere: Critere): string {
  const cle = critere.cle === "element" ? "élément" : critere.cle;
  return `${critere.exclu ? "-" : ""}${cle} : ${critere.valeur}`;
}

function analyserInterne(texte: string, clesPermises: readonly CleCritere[]): AnalyseInterne {
  const segments = segmentsDe(texte);
  const unites: UniteAnalyse[] = [];
  const criteres: Critere[] = [];
  for (let i = 0; i < segments.length; i += 1) {
    const segment = segments[i];
    const info = prefixeEtTexte(segment);
    const cle = segment.exact ? undefined : cleEtValeur(info.texte);
    if (cle && clesPermises.includes(cle.cle)) {
      if (cle.valeur) {
        const critere: Critere = { cle: cle.cle, valeur: cle.valeur, exclu: info.prefixe === "-" };
        criteres.push(critere);
        unites.push({ debut: segment.debut, fin: segment.fin, ignorer: true, critere, libelle: libelleCritere(critere), genre: "critere" });
        continue;
      }
      const suivant = segments[i + 1];
      if (suivant) {
        const infoSuivant = prefixeEtTexte(suivant);
        const cleSuivante = suivant.exact ? undefined : cleEtValeur(infoSuivant.texte);
        const separation = texte.slice(segment.fin, suivant.debut);
        const valeurSuivanteValide = !infoSuivant.prefixe && !(cleSuivante && clesPermises.includes(cleSuivante.cle)) && /^ *$/.test(separation);
        if (valeurSuivanteValide) {
          const critere: Critere = { cle: cle.cle, valeur: infoSuivant.texte, exclu: info.prefixe === "-" };
          criteres.push(critere);
          unites.push({ debut: segment.debut, fin: suivant.fin, ignorer: true, critere, libelle: libelleCritere(critere), genre: "critere" });
          i += 1;
          continue;
        }
      }
      unites.push({ debut: segment.debut, fin: segment.fin, ignorer: true });
      continue;
    }
    const unite: UniteAnalyse = { debut: segment.debut, fin: segment.fin, ignorer: false };
    if (info.prefixe === "+") {
      unite.genre = "obligatoire";
      unite.libelle = segment.exact ? `+"${info.texte}"` : `+${info.texte}`;
    } else if (info.prefixe === "-") {
      unite.genre = "exclu";
      unite.libelle = segment.exact ? `-"${info.texte}"` : `-${info.texte}`;
    } else if (segment.exact) {
      unite.genre = "exacte";
      unite.libelle = `"${info.texte}"`;
    }
    unites.push(unite);
  }
  const caracteres = texte.split("");
  for (const unite of unites) {
    if (unite.ignorer) for (let i = unite.debut; i < unite.fin; i += 1) caracteres[i] = " ";
  }
  const base = parserRecherche(caracteres.join(""));
  const requete: RequeteExplorateur = { ...base, criteres };
  const etiquettes: EtiquetteInterne[] = [];
  for (const unite of unites) {
    if (unite.libelle !== undefined && unite.genre !== undefined) {
      const etiquette: EtiquetteInterne = { id: `e${etiquettes.length}`, libelle: unite.libelle, genre: unite.genre, debut: unite.debut, fin: unite.fin };
      unite.etiquette = etiquette;
      etiquettes.push(etiquette);
    }
  }
  MEMOIRE_ETIQUETTES.set(requete, etiquettes);
  return { requete, unites, etiquettes };
}

// FR : ⚠️ AJOUT (24/12/2026, ergonomie lot C2, C2-1) - analyse la requête historique et extrait les critères parmi les clés permises ; une clé absente reste du texte libre. / EN: ⚠️ ADDED (2026-12-24, ergonomics lot C2, C2-1) - parses the historical query and extracts criteria among allowed keys; an unallowed key remains free text.
export function analyserRequete(texte: string, clesPermises: readonly CleCritere[]): RequeteExplorateur {
  return analyserInterne(texte, clesPermises).requete;
}

// FR : ⚠️ AJOUT (24/12/2026, ergonomie lot C2, C2-1) - correspond à la requête avec la règle « au moins un » historique ou « tous les mots » ; les critères sont laissés à l'appelant. / EN: ⚠️ ADDED - matches the query with the historical "at least one" rule or the "all words" rule; criteria are left to the caller.
export function correspondTexte(haystack: string, r: RequeteRecherche, respecterCasse: boolean, regle: RegleMots): boolean {
  if (regle === "un") return correspondRecherche(haystack, r, respecterCasse);
  const prep = (t: string) => (respecterCasse ? t.normalize("NFD").replace(/[\u0300-\u036f]/g, "") : normaliserRecherche(t));
  const texte = prep(haystack);
  for (const e of r.exclus) if (texte.includes(prep(e))) return false;
  for (const o of r.obligatoires) if (!texte.includes(prep(o))) return false;
  for (const e of r.exactes) if (!texte.includes(prep(e))) return false;
  for (const t of r.termes) if (!texte.includes(prep(t))) return false;
  return true;
}

// FR : à appeler sur l'objet rendu par `analyserRequete` (pas sur une copie) : seul cet objet garde l'ordre de saisie et des id qui concordent avec `retirerEtiquette`.
// EN: call it on the object returned by `analyserRequete` (not a copy): only that object keeps input order and ids matching `retirerEtiquette`.
// FR : ⚠️ AJOUT (24/12/2026, ergonomie lot C2, C2-1) - rend les étiquettes dans l'ordre de saisie, avec des identifiants stables ; les mots libres n'en ont pas. / EN: ⚠️ ADDED - returns tags in input order with stable ids; free words have none.
export function etiquettesDe(r: RequeteExplorateur): Array<{ id: string; libelle: string; genre: "critere" | "obligatoire" | "exclu" | "exacte" }> {
  const memorisees = MEMOIRE_ETIQUETTES.get(r);
  if (memorisees) return memorisees.map(({ id, libelle, genre }) => ({ id, libelle, genre }));
  const etiquettes: Array<{ id: string; libelle: string; genre: GenreEtiquette }> = [];
  const ajouter = (libelle: string, genre: GenreEtiquette) => etiquettes.push({ id: `e${etiquettes.length}`, libelle, genre });
  for (const c of r.criteres) ajouter(libelleCritere(c), "critere");
  for (const o of r.obligatoires) ajouter(`+${o}`, "obligatoire");
  for (const e of r.exclus) ajouter(`-${e}`, "exclu");
  for (const e of r.exactes) ajouter(`"${e}"`, "exacte");
  return etiquettes;
}

function guillemetNonFerme(texte: string): number | undefined {
  let ouvrant: number | undefined;
  let fermant = "";
  for (let index = 0; index < texte.length; index += 1) {
    const car = texte[index];
    if (fermant) {
      if (car === fermant) { ouvrant = undefined; fermant = ""; }
    } else if (car === GUILLEMET_DOUBLE || car === "«") {
      ouvrant = index;
      fermant = car === GUILLEMET_DOUBLE ? GUILLEMET_DOUBLE : "»";
    }
  }
  return ouvrant;
}

// FR : ⚠️ AJOUT (24/12/2026, C2-2, relecture Claude PR #144) - représente les paires de guillemets vides comme des morceaux libres pour ne pas les perdre dans le champ. / EN: ⚠️ ADDED - represents empty quote pairs as free pieces so they are not lost from the field.
function unitesGuillemetsVides(texte: string): UniteAnalyse[] {
  const unites: UniteAnalyse[] = [];
  let ouvrant = -1;
  let fermant = "";
  for (let index = 0; index < texte.length; index += 1) {
    const car = texte[index];
    if (fermant) {
      if (car === fermant) {
        if (texte.slice(ouvrant + 1, index).trim() === "") unites.push({ debut: ouvrant, fin: index + 1, ignorer: false });
        ouvrant = -1;
        fermant = "";
      }
    } else if (car === GUILLEMET_DOUBLE || car === "«") {
      ouvrant = index;
      fermant = car === GUILLEMET_DOUBLE ? GUILLEMET_DOUBLE : "»";
    }
  }
  return unites;
}

// FR : ⚠️ CHANGÉ (24/12/2026, C2-2, relecture Claude PR #144) - découpe les étiquettes terminées sans rogner le morceau en cours : espaces, guillemets et préfixes restent exacts jusqu'à la fin du texte. / EN: ⚠️ CHANGED - splits completed tags without trimming the current piece: spaces, quotes and prefixes stay exact through the end of the text.
export function decouperPourAffichage(texte: string, clesPermises: readonly CleCritere[]): {
  etiquettes: Array<{ id: string; libelle: string; genre: "critere" | "obligatoire" | "exclu" | "exacte"; morceau: string }>;
  saisie: string;
} {
  const analyse = analyserInterne(texte, clesPermises);
  const unites = [...analyse.unites, ...unitesGuillemetsVides(texte)].sort((a, b) => a.debut - b.debut || a.fin - b.fin);
  const derniereUnite = unites[unites.length - 1];
  const ouvrant = guillemetNonFerme(texte);
  let debutEnCours: number | undefined;
  const indexEnCours = unites.findIndex((unite) => unite.etiquette && (unite.fin >= texte.length || texte[unite.fin] !== " "));
  if (indexEnCours >= 0) {
    debutEnCours = unites[indexEnCours].debut;
  } else if (ouvrant !== undefined) {
    debutEnCours = derniereUnite?.fin === texte.length ? derniereUnite.debut : ouvrant;
    if (derniereUnite?.fin !== texte.length && ouvrant > 0) {
      if (texte[ouvrant - 1] !== " ") {
        debutEnCours = texte.lastIndexOf(" ", ouvrant - 1) + 1;
      } else {
        const finMot = ouvrant - 1;
        let debutMot = finMot - 1;
        while (debutMot >= 0 && texte[debutMot] !== " ") debutMot -= 1;
        const mot = texte.slice(debutMot + 1, finMot);
        const cle = /^([^:\s]+):$/.exec(mot);
        if (cle && clesPermises.includes(normaliserCle(cle[1]) as CleCritere)) debutEnCours = debutMot + 1;
      }
    }
  } else if (texte.length > 0 && !texte.endsWith(" ")) {
    debutEnCours = derniereUnite?.debut ?? 0;
  } else if (texte.endsWith(" ") && derniereUnite && !derniereUnite.etiquette) {
    debutEnCours = derniereUnite.debut;
  } else if (texte.endsWith(" ") && derniereUnite?.etiquette && texte.length - derniereUnite.fin > 1) {
    debutEnCours = derniereUnite.fin + 1;
  } else if (texte.length > 0 && !derniereUnite) {
    debutEnCours = 0;
  }
  if (debutEnCours !== undefined) {
    let debut = debutEnCours;
    const precedent = unites.filter((unite) => unite.fin <= debut).pop();
    const minimum = precedent ? precedent.fin + 1 : 0;
    while (debut > minimum && texte[debut - 1] === " ") debut -= 1;
    debutEnCours = debut;
  }
  const terminees = unites.filter((unite) => debutEnCours === undefined || unite.fin <= debutEnCours);
  const etiquettes = terminees.flatMap((unite) => unite.etiquette ? [{
    id: unite.etiquette.id,
    libelle: unite.etiquette.libelle,
    genre: unite.etiquette.genre,
    morceau: texte.slice(unite.debut, unite.fin),
  }] : []);
  const motsTermines = terminees
    .filter((unite) => !unite.etiquette)
    .map((unite) => texte.slice(unite.debut, unite.fin).trim())
    .filter((morceau) => morceau.length > 0);
  let saisie = motsTermines.join(" ");
  if (debutEnCours !== undefined) {
    const courant = texte.slice(debutEnCours);
    saisie = saisie ? `${saisie} ${courant}` : courant;
  }
  // FR : ⚠️ CHANGÉ (24/12/2026, C2-2, relecture Claude PR #144) - une saisie non vide garde une espace finale quand le texte source en finit par une, même après la formation d'une étiquette. / EN: ⚠️ CHANGED - nonempty input keeps one trailing space when the source ends with one, even after a tag forms.
  if (texte.endsWith(" ") && saisie && !saisie.endsWith(" ")) saisie += " ";
  return { etiquettes, saisie };
}

// FR : ⚠️ AJOUT (24/12/2026, ergonomie lot C2, C2-2) - recompose le texte source depuis les morceaux d'étiquettes et la saisie, avec une seule espace entre les morceaux. / EN: ⚠️ ADDED - recomposes source text from tag pieces and input, with one space between pieces.
// FR : ⚠️ CHANGÉ (24/12/2026, C2-2, relecture interne PR #144) - chaque morceau est rogné avant la jointure pour garantir une seule espace même si l'appelant en fournit aux extrémités. / EN: ⚠️ CHANGED - each piece is trimmed before joining to guarantee one space even when the caller supplies edge whitespace.
export function recomposer(morceaux: readonly string[], saisie: string): string {
  return [...morceaux, saisie].map((morceau) => morceau.trim()).filter((morceau) => morceau.length > 0).join(" ");
}

// FR : ⚠️ AJOUT (24/12/2026, C2-2, relecture Claude PR #144) - recompose le texte du champ sans rogner la saisie en cours ; l'espace finale est conservée pour terminer une étiquette. / EN: ⚠️ ADDED - recomposes the field text without trimming current input; the trailing space is preserved to complete a tag.
export function composerChamp(morceaux: readonly string[], saisie: string, conserverEspaceFinale: boolean): string {
  const etiquettes = morceaux.map((morceau) => morceau.trim()).filter((morceau) => morceau.length > 0);
  let resultat = etiquettes.join(" ");
  if (saisie) resultat += `${resultat ? " " : ""}${saisie}`;
  if (conserverEspaceFinale && resultat && !resultat.endsWith(" ")) resultat += " ";
  return resultat;
}

function cleAffichage(cle: CleCritere): string {
  return cle === "element" ? "élément" : cle;
}

// FR : ⚠️ AJOUT (24/12/2026, ergonomie lot C2, C2-4a) - les valeurs (non exclues) des critères d'une clé, dans l'ordre de saisie ; sert au lien entre les menus et les étiquettes. / EN: ⚠️ ADDED (2026-12-24, ergonomics lot C2, C2-4a) - the (non-excluded) values of one key's criteria, in input order; used for the menu ⇄ tag link.
export function valeursCritere(texte: string, cle: CleCritere, clesPermises: readonly CleCritere[]): string[] {
  return analyserInterne(texte, clesPermises).requete.criteres
    .filter((c) => c.cle === cle && !c.exclu)
    .map((c) => c.valeur);
}

// FR : ⚠️ AJOUT (24/12/2026, ergonomie lot C2, C2-4a) - remplace tous les critères NON EXCLUS d'une clé par ces valeurs (entre guillemets si elles contiennent une espace), à la place du premier remplacé ; le reste du texte est gardé. / EN: ⚠️ ADDED (2026-12-24, ergonomics lot C2, C2-4a) - replaces all NON-EXCLUDED criteria of one key with these values (quoted when they contain a space), at the first replaced one's place; the rest of the text is kept.
export function remplacerCriteres(texte: string, cle: CleCritere, valeurs: readonly string[], clesPermises: readonly CleCritere[]): string {
  const analyse = analyserInterne(texte, clesPermises);
  const estRemplace = (unite: UniteAnalyse) => !!unite.critere && unite.critere.cle === cle && !unite.critere.exclu;
  const premierRemplace = analyse.unites.findIndex(estRemplace);
  const morceau = (unite: UniteAnalyse) => texte.slice(unite.debut, unite.fin);
  const nouveaux = valeurs.map((v) => `${cleAffichage(cle)}:${/\s/.test(v) ? `"${v}"` : v}`);
  let morceaux: string[];
  if (premierRemplace >= 0) {
    morceaux = [
      ...analyse.unites.slice(0, premierRemplace).map(morceau),
      ...nouveaux,
      ...analyse.unites.slice(premierRemplace + 1).filter((unite) => !estRemplace(unite)).map(morceau),
    ];
  } else {
    morceaux = [...analyse.unites.map(morceau), ...nouveaux];
  }
  return morceaux.filter((m) => m.trim().length > 0).join(" ").trim();
}

// FR : ⚠️ CHANGÉ (24/12/2026, ergonomie lot C2, C2-1, relecture de la PR #143) - retire l'étiquette demandée en analysant avec les mêmes clés permises que l'appelant, puis rend les autres morceaux dans leur ordre, séparés par une seule espace ; un id inconnu ne change rien.
// EN: ⚠️ CHANGED (24/12/2026, ergonomics lot C2, C2-1, PR #143 review) - removes the requested tag using the caller's same allowed keys, then returns the other pieces in order, separated by one space; an unknown id changes nothing.
export function retirerEtiquette(texte: string, id: string, clesPermises: readonly CleCritere[]): string {
  const analyse = analyserInterne(texte, clesPermises);
  const cible = analyse.unites.find((unite) => unite.etiquette?.id === id);
  if (!cible) return texte;
  return analyse.unites
    .filter((unite) => unite !== cible)
    .map((unite) => texte.slice(unite.debut, unite.fin))
    .filter((morceau) => morceau.trim().length > 0)
    .join(" ")
    .trim();
}
