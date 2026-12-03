// FR : ⚠️f AJOUT (02/12/2026, chantier draft-souhaits, TODO §29, spec SPEC-SOUHAITS-2026-12-02 VALIDÉE) - VUE « Souhaits » de la Forge (lot 2) : la liste d'armes recherchées, CLASSÉE par catégorie cinétiques → énergétiques → lourdes (spéc §3.2), armes sur 2 ou 3 colonnes (RÉGLABLE, décision à l'aperçu, spéc §6.2). Chaque carte : nom, perks visées (noms via Manifest, badge « ✔ » quand la perk se trouve sur un exemplaire possédé), pièce maîtresse (info affichée, hors badge), source de loot, ligne de possession LISTANT les exemplaires (« sur Titan », « au Coffre »…) avec le « ★ exemplaire complet » SUR l'emplacement de l'exemplaire qui coche toutes les perks (décision utilisateur du 02/12) — moteur `lib/souhaits/stockage.ts` (§3.6, testé). Persistance localStorage + export/import JSON. Le BOUTON de la barre de vues est un PLACEHOLDER TEXTE en attendant l'icône de l'utilisateur (décision §6.1).
// EN: the Forge's "Souhaits" (wishlist) view: slot-ordered weapon wish list with per-perk and complete-instance badges (§3.6), 2/3 columns (preview decision), localStorage + JSON export/import.
import { useEffect, useMemo, useState } from "react";
import { Database } from "sql.js";
import { DestinyMembership } from "../lib/bungie/api";
import { listerObjetsPossedes } from "../lib/bungie/inventaire";
import { obtenirDefinition } from "../lib/manifest/download";
import { obtenirAntiChampion, obtenirElementArme, obtenirSource, type OptionSocket } from "../lib/manifest/doctrine";   // FR : AJOUT (02/12/2026, lot 4) - icônes/élément/champion/source de l'export infographique.
import { LIBELLES_ELEMENT_FR } from "../data/libellesElements";
import { souhaitsVersHtml, type EntreeSouhaitExport, type SectionSouhaitsExport } from "../lib/souhaits/export";   // FR : AJOUT (02/12/2026, lot 4, spec §3.5) - export infographique (JPEG/PNG/PDF via le pont du logiciel installé).
import { obtenirOptionsToutesColonnes } from "../lib/manifest/doctrine";
import { ordonnerColonnesPourAffichage } from "../lib/manifest/colonnesArme";   // FR : AJOUT (02/12/2026, retour d’aperçu) - même ordre de colonnes que la fenêtre Détails.
import { apparierPerksAmeliores, typeEstAmeliore, type OptionJumelee } from "../lib/manifest/perksAmeliores";
import { type ColonneAffichee } from "./ColonnesPerks";   // FR : CHANGÉ (02/12/2026, 2e retour d’aperçu : « uniquement les perks visées, en icônes ») - seul le TYPE reste utilisé.
import IconesArme from "./IconesArme";   // FR : AJOUT (02/12/2026, retour d’utilisateur) - icônes d’élément, type d’arme, munitions, anti-champion sur les cartes.   // FR : AJOUT (02/12/2026, retour d’aperçu) - les perks des souhaits s’affichent comme dans Mon build / Inventaire (ICÔNES, jamais de numéro de hash).
import { urlIcone } from "../lib/manifest/search";   // FR : AJOUT (02/12/2026, lot 4) - URL de l’icône du modèle (https://www.bungie.net/...).   // FR : AJOUT (02/12/2026, lot 3 partie 2) - options de perks PAR COLONNE du modele (meme source que la fenetre Details).
import { GearPiece } from "../types/build";
import { LIBELLES_CATEGORIE, classerSouhaits, emplacementsPossedes, EVENEMENT_SOUHAITS_MODIFIES, exporterSouhaits, importerSouhaits, listerSouhaits, modifierSouhait, rapprocherInventaire, supprimerSouhait, type ExemplairePossede, type Souhait } from "../lib/souhaits/stockage";

interface Props {
  membership: DestinyMembership | null;
  db: Database | null;
}

/** FR : libellé d'emplacement d'un exemplaire, mêmes termes que l'Inventaire. / EN: instance location label. */
function libelleEmplacement(piece: GearPiece): string {
  switch (piece.origine) {
    case "titan": return "sur Titan";
    case "chasseur": return "sur Chasseur";
    case "arcaniste": return "sur Arcaniste";
    case "coffre": return "au Coffre";
    case "courrier": return "au Courrier";
    default: return "emplacement inconnu";
  }
}

/** FR : nom d'un perk via le Manifest (repli : « perk <hash> »). / EN: perk name from the Manifest (fallback: hash). */
function nomPerk(db: Database | null, hash: number): string {
  if (!db) return `perk ${hash}`;
  try {
    const def = obtenirDefinition<{ displayProperties?: { name?: string } }>(db, "DestinySandboxPerkDefinition", hash);
    return def?.displayProperties?.name ?? `perk ${hash}`;
  } catch {
    return `perk ${hash}`;
  }
}

export default function Souhaits({ membership, db }: Props) {
  const [souhaits, setSouhaits] = useState<Souhait[]>(() => listerSouhaits());
  const [objets, setObjets] = useState<GearPiece[] | null>(null);
  const [nbColonnes, setNbColonnes] = useState(3);   // FR : ⚠️f CHANGÉ (02/12/2026, décision de l’utilisateur à l’aperçu) : 3 colonnes. / EN: 3 columns (user decision).   // FR : 2 par défaut, 3 à tester (décision à l'aperçu, spéc §6.2). / EN: 2 by default, 3 to test.
  const [message, setMessage] = useState<string | null>(null);
  // FR : AJOUT (02/12/2026, lot 3 partie 2, spec 6.3) - editeur des perks visees d'un souhait (un seul ouvert a la fois). / EN: one wish's perk editor open at a time.
  const [editionOuverte, setEditionOuverte] = useState<string | null>(null);
  /** FR : change une perk visee (colonne vers hash) ; hash absent : la colonne redevient sans souhait. / EN: set or clear one wished perk. */
  function changerPerkVisee(souhait: Souhait, colonne: number, hash: string) {
    const perks = { ...souhait.perksVisées };
    if (hash) perks[colonne] = Number(hash);
    else delete perks[colonne];
    modifierSouhait(souhait.id, { perksVisées: perks });
    setSouhaits(listerSouhaits());
  }

  // FR : recharge la liste à chaque modification (même mécanisme que le panneau Load-outs). / EN: reload on change, like the Loadouts panel.
  useEffect(() => {
    const recharger = () => setSouhaits(listerSouhaits());
    window.addEventListener(EVENEMENT_SOUHAITS_MODIFIES, recharger);
    return () => window.removeEventListener(EVENEMENT_SOUHAITS_MODIFIES, recharger);
  }, []);

  // FR : inventaire possédé (personnages + Coffre), comme la vue Inventaire — les BADGES exigent les perks par exemplaire. / EN: owned inventory (the badges need per-instance perks).
  useEffect(() => {
    let annule = false;
    if (!membership || !db) return;
    listerObjetsPossedes(membership, db)
      .then((res) => { if (!annule) setObjets(res.pieces); })
      .catch(() => { if (!annule) setObjets([]); });
    return () => { annule = true; };
  }, [membership, db]);

  /** FR : exemplaires possédés d'UN modèle d'arme, vus par le moteur de rapprochement. / EN: owned instances of one weapon model, as seen by the matcher. */
  const exemplairesDe = useMemo(() => {
    const parHash = new Map<number, ExemplairePossede[]>();
    for (const piece of objets ?? []) {
      const liste = parHash.get(piece.itemHash) ?? [];
      liste.push({
        perksParColonne: Object.fromEntries((piece.perksParColonne ?? []).map((p) => [p.socketIndex, p.hash])),
        emplacement: libelleEmplacement(piece),
      });
      parHash.set(piece.itemHash, liste);
    }
    return parHash;
  }, [objets]);

  const groupes = useMemo(() => classerSouhaits(souhaits), [souhaits]);
  // FR : AJOUT (02/12/2026, retour d’aperçu : mêmes perks que Mon build / Inventaire) - colonnes PAR souhait, construites EXACTEMENT comme la fenêtre Détails (obtenirOptionsToutesColonnes + ordonnerColonnesPourAffichage + apparierPerksAmeliores) ; la perk VISÉE est passée comme « équipée » (equipesParColonne) pour le même surlignage que Mon build. / EN: per-wish perk columns like the Details window; the wished perk is marked equipped.
  // FR : AJOUT (02/12/2026, retour d'utilisateur) - type LISIBLE de chaque arme souhaitée (« Fusil à impulsion »...), pour la ligne d'icônes de la carte. / EN: each wished weapon's readable type, for the card's icon line.
  const typesParHash = useMemo((): Record<number, string> => {
    const m: Record<number, string> = {};
    if (!db) return m;
    for (const sw of souhaits) {
      try { m[sw.hashArme] = obtenirDefinition<{ itemTypeDisplayName?: string }>(db, 'DestinyInventoryItemDefinition', sw.hashArme)?.itemTypeDisplayName ?? ''; } catch { /* pas de type */ }
    }
    return m;
  }, [souhaits, db]);
  const colonnesParSouhait = useMemo((): Record<string, ColonneAffichee[]> => {
    const map: Record<string, ColonneAffichee[]> = {};
    if (!db) return map;
    for (const sw of souhaits) {
      try {
        const equipes = Object.entries(sw.perksVisées).map(([c, h]) => ({ socketIndex: Number(c), hash: h }));
        const colonnes = ordonnerColonnesPourAffichage(obtenirOptionsToutesColonnes(db, sw.hashArme, [], { toutesSources: true, equipesParColonne: equipes }));   // FR : CORRIGÉ (02/12/2026, retour « je vois les numéros des hash ») - toutesSources : les perks façonnées manquaient à la liste, le souhait ne résolvait plus son option → repli « perk 12345 ».
        map[sw.id] = colonnes.map((col) => ({ col, items: col.masquee ? col.options.map((option): OptionJumelee<OptionSocket> => ({ option })) : apparierPerksAmeliores(col.options, (o) => typeEstAmeliore(db, o.hash)) }));
      } catch { /* FR : Manifest illisible pour ce modèle : pas de colonnes, la carte garde le repli texte. */ }
    }
    return map;
  }, [souhaits, db]);

  function telechargerJson() {
    const contenu = exporterSouhaits(listerSouhaits());
    const blob = new Blob([contenu], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const lien = document.createElement("a");
    lien.href = url;
    lien.download = "forge-armory-souhaits.json";
    document.body.appendChild(lien);
    lien.click();
    document.body.removeChild(lien);
    setTimeout(() => URL.revokeObjectURL(url), 30_000);
    setMessage("Souhaits exportés (forge-armory-souhaits.json).");
  }

  // FR : AJOUT (02/12/2026, lot 4, spec §3.5) - export INFOGRAPHIQUE de la liste : page HTML autonome (souhaitsVersHtml, même architecture que la fiche des builds) capturée/imprimée par le logiciel installé (pont exporterFiche, comme BarrePartage — les boutons sont MASQUÉS sans le pont). / EN: the wishlist's infographic export via the desktop bridge.
  const pontExport = typeof window !== 'undefined' && (window as unknown as { appBureau?: { exporterFiche?: unknown } }).appBureau?.exporterFiche;
  async function exporterInfographie(format: 'jpeg' | 'png' | 'pdf') {
    const pont = (window as unknown as { appBureau?: { exporterFiche: (html: string, format: 'jpeg' | 'png' | 'pdf', nom: string) => Promise<{ chemin?: string; annule?: boolean }> } }).appBureau;
    if (!pont?.exporterFiche) return;
    const sections: SectionSouhaitsExport[] = groupes.map((groupe) => ({
      libelle: groupe.libelle,
      entrees: groupe.souhaits.map((souhait) => {
        const exemplaires = exemplairesDe.get(souhait.hashArme) ?? [];
        const rapprochement = rapprocherInventaire(souhait, exemplaires);
        let icone: string | undefined;
        let element: string | undefined;
        let champion: EntreeSouhaitExport['champion'];
        let source: string | undefined;
        if (db) {
          try {
            icone = urlIcone(obtenirDefinition<{ displayProperties?: { icon?: string } }>(db, 'DestinyInventoryItemDefinition', souhait.hashArme)?.displayProperties?.icon) || undefined;
          } catch { /* FR : Manifest illisible pour ce modèle : pas d’icône. */ }
          try { const e = obtenirElementArme(db, souhait.hashArme); element = e ? LIBELLES_ELEMENT_FR[e] : undefined; } catch { /* pas d’élément */ }
          try { champion = obtenirAntiChampion(db, souhait.hashArme) ?? undefined; } catch { /* pas d’anti-champion */ }
          try { source = obtenirSource(db, souhait.hashArme); } catch { /* pas de source */ }
        }
        return {
          souhait,
          perksNommées: Object.fromEntries(Object.entries(souhait.perksVisées).map(([c, h]) => [Number(c), nomPerk(db, h)])),
          icone,
          element,
          champion,
          source,
          emplacements: emplacementsPossedes(exemplaires),
          emplacementComplet: rapprochement.exemplaireComplet,
          perksTrouvées: rapprochement.perksTrouvées,
        };
      }),
    }));
    const html = souhaitsVersHtml({ version: __VERSION_APP__, nbColonnes: nbColonnes as 2 | 3, sections });
    const resultat = await pont.exporterFiche(html, format, 'forge-armory-souhaits');
    setMessage(resultat.annule ? 'Export annulé.' : '✅ Export infographique envoyé vers vos téléchargements.');
  }
  async function importerFichier(evenement: React.ChangeEvent<HTMLInputElement>) {
    const fichier = evenement.target.files?.[0];
    evenement.target.value = "";
    if (!fichier) return;
    const resultat = importerSouhaits(await fichier.text());
    setMessage(resultat.ok ? `✅ ${resultat.imports} souhait(s) importé(s).` : `⚠️ ${resultat.erreur}`);
  }

  return (
    <div data-vue-souhaits="">
      {/* FR : barre d'outils de l'onglet : colonnes (2/3, décision à l'aperçu), export, import. / EN: toolbar: columns (2/3), export, import. */}
      <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", flexWrap: "wrap", marginBottom: "0.8rem" }}>
        <span style={{ fontSize: "0.78rem", color: "#9a968a" }}>Colonnes :</span>
        {[2, 3].map((n) => (
          <button key={n} type="button" data-colonnes-souhaits={n} onClick={() => setNbColonnes(n)}
                  style={{ fontSize: "0.75rem", padding: "0.25rem 0.6rem", background: nbColonnes === n ? "#2a2e38" : "transparent", color: nbColonnes === n ? "#e8ebef" : "#b7b3a8", border: "1px solid #2a2e38", borderRadius: 6, cursor: "pointer" }}>
            {n}
          </button>
        ))}
        {pontExport ? (
          <>
            {/* FR : AJOUT (02/12/2026, lot 4, spec 3.5) - export INFOGRAPHIQUE (JPEG/PNG/PDF) : visible uniquement dans le logiciel install (mme regle que l export des builds, pont exporterFiche). / EN: the infographic export, desktop only. */}
            {(["jpeg", "png", "pdf"] as const).map((f) => (
              <button key={f} type="button" data-exporter-infographie={f} onClick={() => exporterInfographie(f)}
                      title={`Exporter la liste de Souhaits en image (${f.toUpperCase()})  mise en page infographique avec filigrane`}
                      style={{ fontSize: "0.75rem", padding: "0.25rem 0.6rem", background: "transparent", color: "#b7b3a8", border: "1px solid #2a2e38", borderRadius: 6, cursor: "pointer" }}>
                ⬇ Infographie {f.toUpperCase()}
              </button>
            ))}
          </>
        ) : (
          <span style={{ fontSize: "0.72rem", color: "#7d7a70" }}>L'export infographique (JPEG/PNG/PDF) est disponible dans le logiciel installé.</span>
        )}
        <button type="button" data-exporter-souhaits="" onClick={telechargerJson} style={{ fontSize: "0.75rem", padding: "0.25rem 0.6rem", background: "transparent", color: "#b7b3a8", border: "1px solid #2a2e38", borderRadius: 6, cursor: "pointer" }}>
          ⬇ Exporter (JSON)
        </button>
        <label style={{ fontSize: "0.75rem", padding: "0.25rem 0.6rem", background: "transparent", color: "#b7b3a8", border: "1px solid #2a2e38", borderRadius: 6, cursor: "pointer" }}>
          ⬆ Importer
          <input type="file" accept="application/json" onChange={importerFichier} style={{ display: "none" }} />
        </label>
        {message && <span style={{ fontSize: "0.78rem", color: "#b7b3a8" }}>{message}</span>}
      </div>

      {souhaits.length === 0 && (
        <p style={{ fontSize: "0.85rem", color: "#b7b3a8" }}>
          Aucun souhait pour l'instant. Ouvrez la fiche Détails d'un modèle d'arme dans la Collection et utilisez « ★ Ajouter aux Souhaits ».
        </p>
      )}

      {groupes.map((groupe) => (
        <section key={groupe.categorie} data-categorie-souhaits={groupe.categorie} style={{ marginBottom: "1rem" }}>
          <h4 style={{ fontSize: "0.9rem", color: "#e0c080", margin: "0 0 0.5rem" }}>{groupe.libelle} ({groupe.souhaits.length})</h4>
          <div style={{ display: "grid", gridTemplateColumns: `repeat(${nbColonnes}, minmax(0, 1fr))`, gap: "0.6rem" }}>
            {groupe.souhaits.map((souhait) => {
              const exemplaires = exemplairesDe.get(souhait.hashArme) ?? [];
              const rapprochement = rapprocherInventaire(souhait, exemplaires);
              const emplacements = emplacementsPossedes(exemplaires);
              return (
                <article key={souhait.id} data-carte-souhait="" style={{ border: "1px solid #2a2e38", borderRadius: 8, padding: "0.6rem 0.7rem", background: "#161922" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: "0.5rem" }}>
                    <strong style={{ fontSize: "0.9rem", color: "#e8ebef" }}>{souhait.nomArme}</strong>
                    {/* FR : AJOUT (02/12/2026, retour d'utilisateur : « on affiche aussi les icônes d'élément, de type d'arme, de munition, etc. ») - le MÊME composant que la fenêtre Détails (type, élément, munitions, anti-champion), lu du Manifest ; masqué sans Manifest. / EN: the same icon line as the Details window; hidden without the Manifest. */}
                    {db && <span data-icones-souhait="" style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem", marginLeft: "0.45rem" }}>
                      <IconesArme db={db} itemHash={souhait.hashArme} type={typesParHash[souhait.hashArme]} slot={souhait.categorie} tailleType={24} taille={16} texteAccessible={[typesParHash[souhait.hashArme], LIBELLES_CATEGORIE[souhait.categorie]].filter(Boolean).join(", ")} />
                    </span>}
                    <button type="button" data-retirer-souhait={souhait.id} title="Retirer des Souhaits"
                            onClick={() => { supprimerSouhait(souhait.id); setSouhaits(listerSouhaits()); }}
                            style={{ background: "none", border: "none", color: "#7d7a70", cursor: "pointer", fontSize: "0.8rem" }}>
                      ✕
                    </button>
                  </div>

                  {/* FR : perks visées + badge ✔ quand la perk se trouve sur un exemplaire possédé (§3.6.1). / EN: wished perks with the found badge. */}
                  {/* FR : CHANGÉ (02/12/2026, 2e retour d'aperçu : « affiche uniquement les perks utiles sélectionnés pour la liste de souhaits » + « je veux afficher les ICÔNES des perks, les noms en info-bulles ») - SEULEMENT les perks visées, en ICÔNES (du Manifest, mêmes icônes que la fenêtre Détails) ; nom + description en INFO-BULLE (title) et pour les lecteurs d'écran (texte masqué visuellement) ; repli nom en texte si l'icône manque ou sans Manifest ; badge §3.6 (✔ obtenue quelque part) et ✕ de retrait rapide conservés. / EN: only the wished perks, as ICONS; names in tooltips. */}
                  {Object.keys(souhait.perksVisées).length > 0 && (
                    <div data-perks-souhait="" style={{ display: "flex", flexWrap: "wrap", gap: "0.3rem 0.45rem", margin: "0.4rem 0" }}>
                      {Object.entries(souhait.perksVisées).map(([colonne, hash]) => {
                        const c = Number(colonne);
                        const item = (colonnesParSouhait[souhait.id] ?? []).find((x) => x.col.socketIndex === c)?.items.find((i) => i.option.hash === hash || i.ameliore?.hash === hash);
                        const estAmelioree = item?.ameliore?.hash === hash;
                        const opt = item?.option;
                        const ameliore = item?.ameliore;
                        const trouvee = rapprochement.perksTrouvées[c] === true;
                        const source = estAmelioree && item?.ameliore ? item.ameliore : opt;   // FR : CORRIGÉ (02/12) - la version AMÉLIORÉE visée donne son nom/son icône, pas la base.
                        const nom = source?.nom ?? opt?.nom ?? nomPerk(db, hash as number);
                        const bulle = `${nom}${opt?.description ? `\n${opt.description}` : ""}${ameliore ? `\n\nVersion améliorée${item?.incertain ? " (probable)" : ""} :\n${ameliore.description ?? ""}` : ""}${trouvee ? "\n\n✔ obtenue sur un de vos exemplaires" : ""}`;
                        return (
                          <span key={colonne} data-perk-visee={hash} title={bulle} style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem", padding: "0.15rem 0.4rem", border: `1px solid ${trouvee ? "#2f5f6b" : "#2a2e38"}`, borderRadius: 8, background: trouvee ? "#10222b" : "transparent" }}>
                            {trouvee && <span aria-hidden="true" style={{ color: "#8ff3ff", fontSize: "0.72rem" }}>✔</span>}
                            {(source?.icone ?? opt?.icone) ? <img src={source?.icone ?? opt?.icone} alt="" width={20} height={20} draggable={false} /> : <span style={{ fontSize: "0.75rem", color: trouvee ? "#8ff3ff" : "#b7b3a8" }}>{nom}</span>}
                            <span style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap" }}>{nom}{trouvee ? " (obtenue sur un exemplaire possédé)" : ""}</span>
                            {ameliore && <span aria-hidden="true" style={{ color: "#e8c547", fontSize: "0.65rem" }}>▲</span>}
                            <button data-retirer-perk={souhait.id} onClick={() => changerPerkVisee(souhait, c, "")} title="Ne plus viser cette perk" style={{ background: "none", border: "none", color: "#7d7a70", cursor: "pointer", fontSize: "0.7rem", padding: 0 }}>✕</button>
                          </span>
                        );
                      })}
                    </div>
                  )}

                  {souhait.pièceMaîtresse && <p style={{ fontSize: "0.75rem", color: "#7d7a70", margin: "0 0 0.3rem" }}>Pièce maîtresse souhaitée : {souhait.pièceMaîtresse}</p>}

                  {/* FR : ligne de possession (§3.6.2) : LISTE les emplacements ; le « ★ exemplaire complet » est SUR l'emplacement de l'exemplaire qui coche toutes les perks. / EN: possession line: locations listed; the ★ sits on the complete instance. */}
                  <p data-possession-souhait="" style={{ fontSize: "0.78rem", margin: 0 }}>
                    {emplacements.length === 0
                      ? <span style={{ color: "#7d7a70" }}>jamais obtenue</span>
                      : <span style={{ color: "#b7b3a8" }}>
                          possédée : {emplacements.map((emp) => (
                            <span key={emp} style={{ color: rapprochement.exemplaireComplet === emp ? "#e0c080" : "#b7b3a8", fontWeight: rapprochement.exemplaireComplet === emp ? 700 : 400 }}>
                              {rapprochement.exemplaireComplet === emp && "★ "}{emp}
                            </span>
                          )).reduce<React.ReactNode[]>((acc, n, i) => (i === 0 ? [n] : [...acc, ", ", n]), [])}
                        </span>}
                  </p>

                  {/* FR : AJOUT (02/12/2026, lot 3 partie 2, spec 6.3) - editeur des perks visees : options de CHAQUE colonne du modele depuis le Manifest (obtenirOptionsToutesColonnes, meme source que la fenetre Details). / EN: per-column target-perk editor from the Manifest. */}
                  <div style={{ marginTop: '0.4rem' }}>
                    <button data-editer-souhait={souhait.id} onClick={() => setEditionOuverte(editionOuverte === souhait.id ? null : souhait.id)} style={{ background: 'none', border: 'none', color: '#7aa2f7', cursor: 'pointer', fontSize: '0.75rem', padding: 0 }}>
                      {editionOuverte === souhait.id ? '▾ Masquer les perks visées' : '▸ Régler les perks visées'}
                    </button>
                    {editionOuverte === souhait.id && (db ? (
                      <div data-editeur-perks='' style={{ display: 'grid', gap: '0.35rem', marginTop: '0.4rem' }}>
                        {obtenirOptionsToutesColonnes(db, souhait.hashArme, [], { toutesSources: true }).map((colonne) => (
                          <label key={colonne.socketIndex} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.75rem', color: '#b7b3a8' }}>
                            <span style={{ minWidth: '4.5rem', color: '#7d7a70' }}>Prise {colonne.socketIndex}</span>
                            <select value={souhait.perksVisées[colonne.socketIndex] ?? ''} onChange={(e) => changerPerkVisee(souhait, colonne.socketIndex, e.target.value)} style={{ flex: 1, fontSize: '0.75rem', background: '#0d0f14', color: '#e8e6df', border: '1px solid #3a3f4b', borderRadius: 6, padding: '0.25rem 0.4rem' }}>
                              <option value=''>— sans souhait —</option>
                              {colonne.options.map((o) => (
                                <option key={o.hash} value={o.hash}>{o.nom}</option>
                              ))}
                            </select>
                          </label>
                        ))}
                      </div>
                    ) : (
                      <p style={{ fontSize: '0.75rem', color: '#7d7a70', margin: '0.3rem 0 0' }}>Chargez le Manifest (onglet Manifest) pour régler les perks visées.</p>
                    ))}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
