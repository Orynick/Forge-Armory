// FR : ⚠️f AJOUT (02/12/2026, chantier draft-souhaits, TODO §29, lot 4, spec §3.5 VALIDÉE) - EXPORT INFOGRAPHIQUE de la liste de Souhaits : page HTML AUTONOME (même architecture que l'export des builds, `lib/loadouts/exportFiche.ts` — le logiciel installé la capture en JPEG/PNG et l'imprime en PDF, donc une SEULE source de rendu). Décision utilisateur du 02/12 : « on garde l'architecture, on adapte la mise en page au contexte liste ». Mise en page : sections par catégorie dans l'ordre cinétiques → énergétiques → lourdes, armes sur 2-3 colonnes (la même valeur que l'onglet), par arme : icône du modèle, nom, perks visées avec badge ✔, pièce maîtresse, source de loot, ligne de possession avec le ★ exemplaire complet SUR l'emplacement concerné (§3.6.2). Filigrane logo Forge Armory + mention « mise en image » créditée Bungie / Destiny 2 (comme l'export des builds). SÉCURITÉ (mêmes règles que la fiche) : tout texte est échappé, seules les images de www.bungie.net sont admises (filtrées ici, bloquées aussi par la CSP de la page et par le logiciel). Logique PURE : toutes les données (noms de perks, icônes, source) sont INJECTÉES — testable sans Manifest. / EN: the wishlist's infographic export: a standalone HTML page (same architecture as the build sheet export), data injected, escaped, bungie.net-only images.
import { echapper, ORIGINE_ICONES } from "../htmlExport";
import { emblemeSvg, OPACITE_FILIGRANE } from "../../data/emblemeForgeArmory";
import { CHEMINS_ICONES_CHAMPION, LIBELLES_CHAMPION, type TypeChampion } from "../../components/icones/IconeAntiChampion";
import type { Souhait } from "./stockage";

/** FR : ce que le composant résout pour chaque arme souhaitée (icône/élément/source viennent du Manifest, noms des perks aussi) — le module reste PUR. / EN: per-wish display data, resolved by the caller. */
export interface EntreeSouhaitExport {
  souhait: Souhait;
  /** FR : noms des perks visées, par colonne. / EN: wished perk names by column. */
  perksNommées: Record<number, string>;
  /** FR : icône du MODÈLE (https://www.bungie.net/...) — toute autre origine est refusée. / EN: model icon (bungie.net only). */
  icone?: string;
  /** FR : libellé de l'élément de dégâts. / EN: damage element label. */
  element?: string;
  /** FR : type anti-champion (icône + libellé venus de la charte). / EN: anti-champion type. */
  champion?: TypeChampion;
  /** FR : source de loot (obtenirSource). / EN: loot source. */
  source?: string;
  /** FR : emplacements possédés, sans doublon (emplacementsPossedes) ; `emplacementComplet` : le ★ va SUR cet emplacement (§3.6.2). / EN: owned locations; the ★ sits on the complete instance. */
  emplacements: string[];
  emplacementComplet: string | null;
  /** FR : badge §3.6 par perk visée : vrai si AU MOINS un exemplaire possédé porte cette perk (moteur rapprocherInventaire). / EN: per-wished-perk found badge (§3.6 matcher). */
  perksTrouvées: Record<number, boolean>;
}

/** FR : une section = une catégorie d'arme (l'ordre cinétiques → énergétiques → lourdes est donné PAR L'APPELANT, déjà classé par classerSouhaits). / EN: one section = one weapon slot, pre-ordered by the caller. */
export interface SectionSouhaitsExport {
  libelle: string;
  entrees: EntreeSouhaitExport[];
}

const CSS = `
*{box-sizing:border-box;margin:0}
body{font-family:'Segoe UI',system-ui,sans-serif;background:#0d0f14;color:#e8e6df;width:900px;padding:28px}
h1{font-size:22px;color:#e0c080;letter-spacing:.04em;margin-bottom:2px}
.sous-titre{font-size:12px;color:#9a968a;margin-bottom:18px}
h2{font-size:15px;color:#e0c080;margin:18px 0 8px;border-bottom:1px solid #2a2e38;padding-bottom:4px}
.grille{display:grid;gap:10px}
.carte{background:#161922;border:1px solid #2a2e38;border-radius:8px;padding:10px 12px;break-inside:avoid}
.carte-entete{display:flex;align-items:center;gap:8px;margin-bottom:4px}
.carte-entete img{width:32px;height:32px;border-radius:4px;background:#0d0f14}
.carte-nom{font-size:15px;font-weight:600}
.carte-element{font-size:11px;color:#9a968a}
.perks{font-size:12px;color:#b7b3a8;margin:4px 0}
.perk{margin:1px 0}
.perk.trouvee{color:#8ff3ff}
.maitresse,.source{font-size:11px;color:#9a968a}
.possession{font-size:11px;margin-top:4px;color:#b7b3a8}
.possession .complet{color:#e0c080;font-weight:700}
.possession .jamais{color:#7d7a70}
.champion{display:inline-flex;align-items:center;gap:3px;font-size:11px;color:#b7b3a8;margin-left:6px}
.pied{margin-top:22px;font-size:10px;color:#7d7a70;border-top:1px solid #2a2e38;padding-top:8px}
.filigrane{position:absolute;inset:0;overflow:hidden;pointer-events:none}
.filigrane svg{position:absolute;left:50%;top:50%;width:760px;height:auto;transform:translate(-50%,-50%);opacity:${OPACITE_FILIGRANE}}
@media print{body{width:auto}}
`;

/** FR : icône anti-champion de la charte, SVG vectoriel inline (net en capture). / EN: the charter's anti-champion icon, inline SVG. */
function iconeChampion(type: TypeChampion): string {
  const { viewBox, d } = CHEMINS_ICONES_CHAMPION[type];
  return `<svg viewBox="${echapper(viewBox)}" width="13" height="13" fill="#b7b3a8"><path d="${echapper(d)}"/></svg>`;
}

function carte(entree: EntreeSouhaitExport): string {
  const perks = Object.entries(entree.souhait.perksVisées)
    .map(([colonne, hash]) => {
      const c = Number(colonne);
      const nom = entree.perksNommées[c] ?? `perk ${hash}`;
      const trouvee = entree.perksTrouvées[c] === true;
      return `<div class="perk${trouvee ? " trouvee" : ""}">${trouvee ? "✔ " : "◯ "}${echapper(nom)}</div>`;
    })
    .join("");
  const possession =
    entree.emplacements.length === 0
      ? `<span class="jamais">jamais obtenue</span>`
      : "possédée : " +
        entree.emplacements
          .map((emp) =>
            entree.emplacementComplet === emp
              ? `<span class="complet">★ ${echapper(emp)}</span>`
              : echapper(emp)
          )
          .join(", ");
  return `<div class="carte">
  <div class="carte-entete">
    ${entree.icone && entree.icone.startsWith(ORIGINE_ICONES) ? `<img src="${echapper(entree.icone)}" alt="">` : ""}
    <span>
      <span class="carte-nom">${echapper(entree.souhait.nomArme)}</span>
      <span class="carte-element">${entree.element ? echapper(entree.element) : ""}</span>
      ${entree.champion ? `<span class="champion" title="${echapper(LIBELLES_CHAMPION[entree.champion])}">${iconeChampion(entree.champion)} Anti-${echapper(LIBELLES_CHAMPION[entree.champion])}</span>` : ""}
    </span>
  </div>
  ${perks ? `<div class="perks">${perks}</div>` : `<div class="perks">— aucune perk visée —</div>`}
  ${entree.souhait.pièceMaîtresse ? `<div class="maitresse">Pièce maîtresse souhaitée : ${echapper(entree.souhait.pièceMaîtresse)}</div>` : ""}
  ${entree.source ? `<div class="source">Source : ${echapper(entree.source)}</div>` : ""}
  <div class="possession">${possession}</div>
</div>`;
}

/**
 * FR : la page HTML AUTONOME complète de la liste de Souhaits, prête à être capturée (JPEG/PNG) ou imprimée (PDF). Déterministe : mêmes données, même page. / EN: the complete standalone HTML page, ready to be captured or printed.
 */
export function souhaitsVersHtml(opts: { version: string; nbColonnes: 2 | 3; sections: SectionSouhaitsExport[] }): string {
  const sections = opts.sections
    .map((section) => {
      if (section.entrees.length === 0) return "";
      const cartes = section.entrees.map(carte).join("");
      return `<h2>${echapper(section.libelle)}</h2><div class="grille" style="grid-template-columns:repeat(${opts.nbColonnes},minmax(0,1fr))">${cartes}</div>`;
    })
    .join("");
  return `<!doctype html>
<html lang="fr"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src ${ORIGINE_ICONES}; style-src 'unsafe-inline'">
<title>Forge Armory — Souhaits</title>
<style>${CSS}</style></head>
<body>
<div class="filigrane" aria-hidden="true">${emblemeSvg("fa-export")}</div>
<h1>Forge Armory — Souhaits</h1>
<p class="sous-titre">Liste d'armes recherchées — v${echapper(opts.version)} — Forge Armory, créateur : Orynick/Orygamer</p>
${sections || `<p class="sous-titre">Aucun souhait pour l'instant.</p>`}
<p class="pied">Mise en image par Forge Armory — univers, armes et perks créés par Bungie (Destiny 2). Projet de fan, non affilié à Bungie.</p>
</body></html>`;
}
