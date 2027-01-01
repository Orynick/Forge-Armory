// FR : ⚠️ AJOUT (01/01/2027, nettoyage, N4a) - texteSurvol et contenuResumePiece déplacés À L'IDENTIQUE depuis SelecteurInventaire.tsx (plus affiché par l'appli depuis C2), pour que ResumeBuild ne dépende plus de ce fichier, supprimé en N4c. / EN: ⚠️ ADDED (01/01/2027, cleanup, N4a) - texteSurvol and contenuResumePiece moved AS-IS from SelecteurInventaire.tsx (no longer displayed by the app since C2), so that ResumeBuild no longer depends on that file, deleted in N4c.
import { type ReactNode } from "react";
import { Database } from "sql.js";
import { GearPiece, StatKey } from "../types/build";
import { obtenirDefinition } from "../lib/manifest/download";
import { normaliser } from "../lib/manifest/search";
import { obtenirCategorieSocketsParIndex, obtenirDescriptionComplete, obtenirSource, obtenirAntiChampion, obtenirBonusSet } from "../lib/manifest/doctrine";
import { LIBELLES_CHAMPION } from "./icones/IconeAntiChampion";
import { ORDRE_STATS, LIBELLES_STAT } from "../data/libellesUI";
import { statPlusDePiece } from "../lib/forge/armure";

/** FR : construit le texte affiché au survol (perks + stats) - tooltip natif, simple et fiable. / EN: builds the hover text (perks + stats) - native tooltip, simple and reliable. */
export function texteSurvol(piece: GearPiece, db: Database): string {
  const source = obtenirSource(db, piece.itemHash);
  const estArmure = ["casque", "gants", "torse", "jambes", "marque"].includes(piece.slot);
  // FR : ⚠️ CORRIGÉ (04/08/2026, v2) - "Anti-[Type]" déplacé à droite du
  // NOM (demande explicite de l'utilisateur), la source reste seule sur
  // sa propre ligne juste en dessous.
  const champion = !estArmure ? obtenirAntiChampion(db, piece.itemHash) : undefined;
  const suffixeChampion = champion ? ` — Anti-${LIBELLES_CHAMPION[champion]}` : "";
  const ligneNom = `${piece.nom ?? ""}${suffixeChampion}`;
  const ligneSource = source ?? "Source inconnue";
  const lignes: string[] = [ligneNom, ligneSource];
  if (estArmure) {
    const statsOrdonnees = ORDRE_STATS.map((cle) => [cle, piece.stats[cle]] as [StatKey, number]);
    const plusInfobulle = statPlusDePiece(db, piece);   // ⚠️ AJOUT (26/10/2026) : le symbole ⇅ de la statistique « + » de l'ajustement (armure légendaire)
    const ligne1 = statsOrdonnees.slice(0, 3).map(([cle, val]) => `${plusInfobulle === cle ? "⇅ " : ""}${LIBELLES_STAT[cle]}: ${val}`).join(" · ");
    const ligne2 = statsOrdonnees.slice(3, 6).map(([cle, val]) => `${plusInfobulle === cle ? "⇅ " : ""}${LIBELLES_STAT[cle]}: ${val}`).join(" · ");
    if (ligne1 || ligne2) lignes.push(`${ligne1}\n${ligne2}`);

    // FR : ⚠️ AJOUT (04/08/2026) - bonus de Set, sur structure confirmée
    // par diagnostic réel (obtenirBonusSet). On liste TOUS les paliers
    // possibles (pas seulement ceux actifs) : l'infobulle porte sur UNE
    // pièce isolée, elle ne sait pas combien de pièces du set sont
    // équipées ailleurs dans le build - c'est "Mon Build" qui affiche les
    // paliers réellement actifs.
    // EN: ⚠️ ADDED (2026-08-04) - Set bonus, on structure confirmed by
    // real diagnostic. ALL possible tiers are listed (not just active
    // ones): the tooltip is about ONE isolated piece, it doesn't know how
    // many set pieces are equipped elsewhere in the build - "Mon Build"
    // is what shows the tiers actually active.
    const set = obtenirBonusSet(db, piece.itemHash);
    if (set) {
      const detailPaliers = set.perks.map((p) => `${p.requiredSetCount}p: ${p.nom}`).join(" · ");
      lignes.push(`\nSet "${set.nomSet}" — ${detailPaliers}`);
    }
  }

  // FR : ⚠️ AJOUT (03/08/2026) - pour les objets EXOTIQUES, on ajoute la
  // description complète des perks (pas juste leur nom) pour visualiser
  // rapidement l'effet exotique sans quitter l'infobulle. Pour le reste
  // (armes/armure non exotiques), on garde juste les noms des perks pour
  // rester concis.
  // EN: ⚠️ ADDED (2026-08-03) - for EXOTIC items, we add the perks' full
  // description (not just their name) to quickly see the exotic effect
  // without leaving the tooltip. For everything else (non-exotic weapons/
  // armor), we keep just the perk names to stay concise.
  const defsPerks = piece.perkHashes
    .map((h) => obtenirDefinition<{ displayProperties?: { name?: string; description?: string } }>(db, "DestinyInventoryItemDefinition", h))
    .filter(Boolean) as Array<{ displayProperties?: { name?: string; description?: string } }>;

  // FR : ⚠️ CHANGÉ (03/08/2026) - pour les EXOTIQUES, on ne montre plus
  // TOUS les perks (mods, cosmétiques compris) mais seulement le(s) perk(s)
  // intrinsèque(s)/exotique(s) + la pièce maîtresse ("PM"), identifiés via
  // la catégorie de leur socket sur l'objet. Réduit le bruit, comme
  // demandé ("seule cette perk devrait s'afficher").
  // EN: ⚠️ CHANGED (2026-08-03) - for EXOTICS, we no longer show ALL perks
  // (mods, cosmetics included) but only the intrinsic/exotic perk(s) +
  // the masterwork ("PM"), identified via their socket's category on the
  // item. Reduces noise, as requested ("only that perk should show").
  if (piece.isExotic) {
    const categorieParSocket = obtenirCategorieSocketsParIndex(db, piece.itemHash);
    const colonnes = piece.perksParColonne?.length
      ? piece.perksParColonne
      : piece.perkHashes.map((hash, i) => ({ socketIndex: i, hash }));

    for (const { socketIndex, hash } of colonnes) {
      const categorieSocket = categorieParSocket.get(socketIndex) ?? "autre";
      if (categorieSocket === "autre") continue; // perk normal/mod/cosmétique - masqué

      // FR : ⚠️ CORRIGÉ (04/08/2026) - utilise maintenant la fonction
      // centrale (concaténation + retrait des conditions de déblocage +
      // détection ornement), au lieu de lire `displayProperties.description`
      // brut directement - c'était le VRAI bug empêchant l'effet du
      // Catalyseur de s'afficher correctement ici.
      // EN: ⚠️ FIXED (2026-08-04) - now uses the central function
      // (concatenation + unlock-condition removal + ornament detection),
      // instead of reading raw `displayProperties.description` directly -
      // this was the REAL bug preventing the Catalyst's effect from
      // showing correctly here.
      const { description, estOrnement } = obtenirDescriptionComplete(db, hash);
      if (estOrnement) continue;

      const def = obtenirDefinition<{ displayProperties?: { name?: string } }>(db, "DestinyInventoryItemDefinition", hash);
      if (def?.displayProperties?.name && description) {
        lignes.push(`\n${def.displayProperties.name} : ${description}`);
      }
    }
  } else if (!estArmure) {
    // FR : ⚠️ CHANGÉ (04/08/2026) - reformaté dans le même style que les
    // exotiques (nom : description, une ligne par perk) au lieu d'une
    // liste plate de noms séparés par virgules - demande de cohérence/
    // lisibilité. Pas de filtrage par catégorie ici (contrairement aux
    // exotiques) pour ne pas risquer la même régression déjà vécue.
    // EN: ⚠️ CHANGED (2026-08-04) - reformatted in the same style as
    // exotics (name: description, one line per perk) instead of a flat
    // comma-separated name list - consistency/readability request. No
    // category filtering here (unlike exotics) to avoid risking the same
    // regression already experienced.
    // FR : ⚠️ AJOUT (04/08/2026) - filtrage avec des mots-clés PRÉCIS
    // confirmés par l'utilisateur (pas une catégorie large devinée, donc
    // sans le risque de régression déjà vécu) : revêtement d'origine,
    // palier/pièce maîtresse, compte-frags, ornement d'origine, effet
    // visuel festif.
    // EN: ⚠️ ADDED (2026-08-04) - filtering with PRECISE keywords
    // confirmed by the user (not a broad guessed category, so without the
    // regression risk already experienced): origin coating, tier/
    // masterwork, kill tracker, origin ornament, festive visual effect.
    // FR : ⚠️ CORRIGÉ (04/08/2026) - élargi de "revetement d'origine" à
    // simplement "revetement", car les revêtements ont probablement des
    // noms variés (pas tous "d'origine" - même piège déjà rencontré avec
    // "palier"/"souvenir"), signalé par l'utilisateur comme toujours
    // visible malgré le filtre précédent.
    const MOTS_A_MASQUER_LEGENDAIRE = ["revetement", "palier", "compte-frags", "ornement d'origine", "effet visuel festif"];
    for (const def of defsPerks) {
      if (!def.displayProperties?.name || !def.displayProperties?.description) continue;
      const nomNorm = normaliser(def.displayProperties.name);
      const descNorm = normaliser(def.displayProperties.description);
      if (MOTS_A_MASQUER_LEGENDAIRE.some((m) => nomNorm.includes(m) || descNorm.includes(m))) continue;
      if (descNorm.includes("ornement d'arme")) continue; // même signal que pour les exotiques
      lignes.push(`\n${def.displayProperties.name} : ${def.displayProperties.description}`);
    }
  }

  return lignes.join("\n");
}

// FR : ⚠️ AJOUT (19/12/2026, lot C1, C1-2) - contenu TEXTE de la bulle « résumé de pièce » (spec §2.2 endroit 6, reprise en endroit 7) : option B décidée par Ory le 19/12/2026 (Analyze C1-2 constat 1) — le TITRE reprend la 1ʳᵉ ligne du texte actuel de `texteSurvol` (nom de la pièce, suffixe « — Anti-Champion » compris), puis le RESTE du texte est rendu inchangé, retours à la ligne gardés (`white-space: pre-line`). Aucun doublon du nom, texte total strictement identique à l'ancien `title`. Pas de bloc Clarity. Partagé avec Mon Build (`ResumeBuild` l'importe, comme `texteSurvol`).
// EN: ⚠️ ADDED - TEXT content of the "piece summary" tooltip (spec §2.2 place 6, reused in place 7): option B decided by Ory on 2026-12-19 — the TITLE takes the first line of the current `texteSurvol` text (piece name, " — Anti-Champion" suffix included), then the REST of the text is rendered unchanged, line breaks kept (`white-space: pre-line`). No duplicated name, total text strictly identical to the old `title`. No Clarity block. Shared with Mon Build (`ResumeBuild` imports it, like `texteSurvol`).
export function contenuResumePiece(piece: GearPiece, db: Database): ReactNode {
  const texte = texteSurvol(piece, db);
  const saut = texte.indexOf("\n");
  const titre = saut >= 0 ? texte.slice(0, saut) : texte;
  const reste = saut >= 0 ? texte.slice(saut + 1) : "";
  return (
    <>
      <p data-infobulle-titre-piece="" className="fa-infobulle__titre"><strong>{titre}</strong></p>
      {reste && <p data-infobulle-texte-piece="" className="fa-infobulle__texte" style={{ whiteSpace: "pre-line" }}>{reste}</p>}
    </>
  );
}
