// FR : ⚠️ AJOUT (30/11/2026, branche draft-stats-arme, lot 1 de la spec « armes : statistiques, recherche par perks, Clarity ») - le bloc « Statistiques » d'une ARME POSSÉDÉE, REPLIABLE ET REPLIÉ PAR DÉFAUT (retour de test du draft, 30/11/2026) : les VRAIES statistiques du jeu (composant 304, champ `statsJeuArme` de la pièce, lu avec l'inventaire - AUCUN calcul de l'appli dans ce lot), dans l'ordre du jeu (ordre `scaledStats` du groupe de stats de l'arme dans le Manifest), nom résolu dans le Manifest (français). Forme identique aux statistiques du personnage dans « Mon Build » : nom à gauche (`#b7b3a8`), valeur chiffrée à droite, barre fine dessous (barre `#7aa2f7` sur piste `#2a2e38`), sur 100. Les stats que le jeu affiche en chiffre seul (drapeau `displayAsNumeric` du groupe de stats) n'ont pas de barre. Celles que le jeu ne montre pas dans sa fiche (au minimum Aide à la visée, Zoom, Efficacité en l'air, Direction du recul) passent sous un séparateur « Statistiques cachées », même forme. Sans données (arme d'un build enregistré hors inventaire) : « Statistiques non disponibles pour cet exemplaire », JAMAIS de zéros inventés. Aucun effet sur le score.
// EN: ADDED - the "Stats" block of an OWNED weapon: the REAL in-game stats (component 304, `statsJeuArme`), in the game's order, same bar+number form as the character stats; hidden stats under their own separator; no invented zeros.
import type { Database } from "sql.js";
import type { GearPiece } from "../types/build";
import type { DestinyItemDefinition, DestinyStatDefinition, DestinyStatGroupDefinition, DestinyStatDisplayDefinition } from "../types/manifest";
import { obtenirDefinition } from "../lib/manifest/download";
import { normaliser } from "../lib/manifest/search";
import { comparerStatsArme } from "../lib/forge/statsArme";   // ⚠️ AJOUT (30/11/2026, draft-stats-arme, lot 2) : calcul réel → simulé
import type { SimulationArme } from "../lib/forge/simulation";

/** FR : une statistique d'arme prête à l'affichage. / EN: a weapon stat ready for display. */
export interface StatArmeAffichee {
  statHash: number;
  /** FR : nom du Manifest (français) ; repli lisible si la définition manque. / EN: Manifest name (French); readable fallback when the definition is missing. */
  nom: string;
  /** FR : valeur telle que le jeu la donne. / EN: the value as the game gives it. */
  valeur: number;
  /** FR : affichée en chiffre seul, sans barre (drapeau `displayAsNumeric` du groupe de stats). / EN: shown as a bare number, no bar. */
  numerique: boolean;
  /** FR : borne de la barre (100 pour les stats d'arme). / EN: bar bound (100 for weapon stats). */
  maximum: number;
  /** FR : stat cachée : le jeu ne la montre pas dans sa fiche d'arme. / EN: hidden stat: the game does not show it in the weapon sheet. */
  cachee: boolean;
}

/**
 * FR : une statistique d'arme que le JEU ne montre pas dans sa fiche est dite « cachée » (au minimum Aide à la visée, Zoom, Efficacité en l'air, Direction du recul). Comme pour les six stats d'armure (`resoudreStatKey`), on classe PAR LE NOM résolu dans le Manifest (français, et anglais en secours) plutôt que par un hash deviné : ça s'auto-corrige tant que Bungie ne renomme pas complètement la stat. / EN: a weapon stat the game never surfaces in its UI is "hidden"; classified by its Manifest NAME (FR + EN), not by a guessed hash.
 */
export function estStatArmeCachee(nomStat: string): boolean {
  const n = normaliser(nomStat);
  return ["aide a la visee", "aim assistance", "zoom", "efficacite en l'air", "efficacite en lair", "airborne", "direction du recul", "recoil"].some((l) => n.includes(l));
}

/**
 * FR : la liste ORDONNÉE des statistiques du jeu d'une arme, prête à l'affichage : d'abord les stats du groupe de stats de l'arme (`scaledStats`, dans l'ordre du jeu) présentes dans `statsJeuArme`, puis les autres par statHash croissant. `displayAsNumeric` et la borne de la barre viennent du groupe ; sans groupe (ou sans `db`), barre sur 100 par défaut. Renvoie [] quand il n'y a aucune donnée. Fonction PURE (le `db` n'est qu'en lecture).
 * EN: the ORDERED in-game stats of a weapon: the weapon's stat group's `scaledStats` first (game order), then the rest by ascending hash. Pure function (db is read-only).
 */
export function listerStatsArme(db: Database | null, itemHash: number, statsJeuArme: Record<number, number> | undefined): StatArmeAffichee[] {
  if (!statsJeuArme) return [];
  const def = db ? obtenirDefinition<DestinyItemDefinition>(db, "DestinyInventoryItemDefinition", itemHash) : undefined;
  const groupe = db && def?.stats?.statGroupHash !== undefined ? obtenirDefinition<DestinyStatGroupDefinition>(db, "DestinyStatGroupDefinition", def.stats.statGroupHash) : undefined;
  const scaled: DestinyStatDisplayDefinition[] = groupe?.scaledStats ?? [];
  const parHash = new Map<number, DestinyStatDisplayDefinition>();
  for (const s of scaled) if (typeof s.statHash === "number") parHash.set(s.statHash, s);

  const valeurDe = (statHash: number): number | undefined => statsJeuArme[statHash];
  const nomDe = (statHash: number): string =>
    (db ? obtenirDefinition<DestinyStatDefinition>(db, "DestinyStatDefinition", statHash)?.displayProperties?.name : undefined) ?? `Statistique ${statHash}`;

  const sortie: StatArmeAffichee[] = [];
  const vus = new Set<number>();
  // FR : d'abord DANS L'ORDRE DU GROUPE (l'ordre du jeu), seules celles que le jeu a données.
  for (const s of scaled) {
    const v = valeurDe(s.statHash);
    if (v === undefined || vus.has(s.statHash)) continue;
    vus.add(s.statHash);
    const nom = nomDe(s.statHash);
    sortie.push({ statHash: s.statHash, nom, valeur: v, numerique: s.displayAsNumeric === true, maximum: (s.maximumValue ?? groupe?.maximumValue ?? 100) || 100, cachee: estStatArmeCachee(nom) });
  }
  // FR : puis les stats hors groupe (ou sans groupe), par hash croissant : ordre déterministe.
  for (const h of Object.keys(statsJeuArme).map(Number).filter((h) => !vus.has(h)).sort((a, b) => a - b)) {
    const v = valeurDe(h);
    if (v === undefined) continue;
    const nom = nomDe(h);
    sortie.push({ statHash: h, nom, valeur: v, numerique: false, maximum: groupe?.maximumValue ?? 100, cachee: estStatArmeCachee(nom) });
  }
  return sortie;
}

interface Props {
  db: Database | null;
  /** FR : l'arme ouverte (ses `statsJeuArme` servent ; absentes = « non disponibles »). / EN: the opened weapon. */
  piece: GearPiece;
  /** FR : ⚠️ AJOUT (lot 2, draft-stats-arme) - la simulation active sur cet exemplaire (Forge) : le bloc affiche alors réel → simulé (±écart). / EN: the active simulation on this instance. */
  simulation?: SimulationArme;
}

export default function StatsArme({ db, piece, simulation }: Props) {
  // FR : ⚠️ LOT 2 - quand une simulation est active, on calcule les stats du roll réel et du roll simulé (logique pure `lib/forge/statsArme.ts`) et on compare le calcul du roll réel aux vraies stats du jeu (repère « ≈ » si écart). Sans donnée du jeu mais simulation active : on s'appuie sur le calcul.
  const simActive = !!simulation && Object.keys(simulation).length > 0;
  const comp = db ? comparerStatsArme(db, piece, simActive ? simulation : undefined) : null;
  const valeursBase = piece.statsJeuArme ?? (simActive && comp ? comp.calculeReel : undefined);
  let stats = listerStatsArme(db, piece.itemHash, valeursBase);
  if (comp) {
    // FR : une stat calculée mais absente des valeurs de base (ex. apportée par un perk simulé) a aussi sa ligne.
    const vus = new Set(stats.map((s) => s.statHash));
    for (const h of new Set([...Object.keys(comp.calculeReel), ...Object.keys(comp.delta ?? {})].map(Number))) {
      if (vus.has(h)) continue;
      const extra = listerStatsArme(db, piece.itemHash, { [h]: comp.calculeReel[h] ?? 0 });
      if (extra.length > 0) { stats = [...stats, extra[0]]; vus.add(h); }
    }
  }
  const indisponibles = !valeursBase || stats.length === 0;
  const visibles = stats.filter((s) => !s.cachee);
  const cachees = stats.filter((s) => s.cachee);
  const ligne = (s: StatArmeAffichee) => {
    // FR : lot 2 - réel → simulé : la barre suit la valeur SIMULÉE ; hausse #7fd88f, baisse #e0a080 (mêmes couleurs que l'évolution des stats du personnage), valeur réelle en gris #7d7a70, écart « +N »/« −N ».
    const reel = piece.statsJeuArme?.[s.statHash] ?? comp?.calculeReel[s.statHash];
    const delta = comp?.delta?.[s.statHash] ?? 0;
    const simule = comp?.delta !== undefined && reel !== undefined ? reel + delta : undefined;
    const affichee = simule ?? s.valeur;
    const approximatif = !!comp?.approximatifs[s.statHash];
    return (
      <div key={s.statHash} data-stat-arme={s.statHash} data-approximatif={approximatif ? "1" : ""} style={{ marginBottom: "3px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.4rem", fontSize: "0.72rem" }}>
          <span style={{ color: "#b7b3a8" }}>{s.nom}</span>
          <span data-valeur-stat-arme={s.statHash}>
            {simule !== undefined && delta !== 0 ? (
              <>
                <span data-valeur-reelle={s.statHash} style={{ color: "#7d7a70" }}>{reel}</span>
                <span style={{ margin: "0 0.2rem", color: "#7d7a70" }}>→</span>
                <span data-valeur-simulee={s.statHash}>{simule}</span>
                <span data-delta-stat-arme={s.statHash} title="Écart apporté par la simulation (bonus conditionnels non comptés)" style={{ marginLeft: 4, color: delta > 0 ? "#7fd88f" : "#e0a080" }}>
                  {delta > 0 ? "+" : "−"}{Math.abs(delta)}
                </span>
              </>
            ) : (
              reel ?? s.valeur
            )}
            {approximatif && <span data-approxime="" title="Le calcul de l'appli pour le roll réel diffère de la valeur du jeu sur cette stat : les vraies valeurs sont affichées et l'écart simulé est calculé à partir d'elles" style={{ marginLeft: 4, color: "#e8c547" }}>≈</span>}
          </span>
        </div>
        {!s.numerique && (
          <div style={{ height: 4, background: "#2a2e38", borderRadius: 2, overflow: "hidden" }} title={`${affichee} / ${s.maximum}`}>
            <div style={{ width: `${Math.max(0, Math.min(100, Math.round((affichee / s.maximum) * 100)))}%`, height: "100%", background: "#7aa2f7" }} />
          </div>
        )}
      </div>
    );
  };
  // FR : ⚠️ CHANGÉ (30/11/2026, retour de test du draft : « les stats soient repliables, repliées par défaut ») - le bloc devient un <details>/<summary> NATIF, REPLIÉ PAR DÉFAUT (pas d'attribut `open`) : même mécanisme et même triangle ▸/▾ que les autres blocs repliables de l'appli (index.css). Aucun état React à synchroniser.
  // EN: CHANGED - the block is a native collapsible <details>/<summary>, COLLAPSED by default.
  return (
    <details data-bloc-stats-arme="" {...(indisponibles ? { "data-indisponibles": "1" as const } : {})} style={{ border: "1px solid #2a2e38", borderRadius: 6, padding: "0.4rem 0.6rem", marginBottom: "0.6rem" }}>
      <summary data-titre-stats-arme="" style={{ cursor: "pointer", fontSize: "0.7rem", color: "#7d7a70", margin: "0 0 0.25rem" }}>Statistiques</summary>
      {indisponibles ? (
        <p data-stats-arme-indisponibles="" style={{ fontSize: "0.75rem", color: "#7d7a70", margin: 0 }}>Statistiques non disponibles pour cet exemplaire.</p>
      ) : (
        <>
          {visibles.map(ligne)}
          {cachees.length > 0 && (
            <>
              <div data-separateur-cachees="" style={{ fontSize: "0.62rem", color: "#7d7a70", margin: "0.35rem 0 0.25rem" }}>Statistiques cachées</div>
              {cachees.map(ligne)}
            </>
          )}
          {/* ⚠️ LOT 2 : la mention sous le bloc quand une simulation est active — seuls comptent l'arme de base, le canon/viseur, le chargeur, les perks à bonus permanent, la pièce maîtresse et le mod ; les bonus CONDITIONNELS (ex. Frénésie) ne modifient aucune barre. */}
          {simActive && (
            <p data-note-conditionnels="" style={{ fontSize: "0.62rem", color: "#7d7a70", margin: "0.35rem 0 0" }}>
              Simulation : canon, viseur, chargeur, perks à bonus permanent, pièce maîtresse et mod comptés ; les bonus conditionnels (ex. Frénésie) ne le sont pas. « ≈ » = le calcul de l'appli diffère du jeu sur cette stat : les vraies valeurs sont affichées.
            </p>
          )}
        </>
      )}
    </details>
  );
}
