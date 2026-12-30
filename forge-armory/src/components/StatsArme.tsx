// FR : ⚠️ AJOUT (30/11/2026, branche draft-stats-arme, lot 1 de la spec « armes : statistiques, recherche par perks, Clarity ») - le bloc « Statistiques » d'une ARME POSSÉDÉE, REPLIABLE ET REPLIÉ PAR DÉFAUT (retour de test du draft, 30/11/2026) : les VRAIES statistiques du jeu (composant 304, champ `statsJeuArme` de la pièce, lu avec l'inventaire - AUCUN calcul de l'appli dans ce lot), dans l'ordre du jeu (ordre `scaledStats` du groupe de stats de l'arme dans le Manifest), nom résolu dans le Manifest (français). Forme identique aux statistiques du personnage dans « Mon Build » : nom à gauche (`#b7b3a8`), valeur chiffrée à droite, barre fine dessous (barre `#7aa2f7` sur piste `#2a2e38`), sur 100. Les stats que le jeu affiche en chiffre seul (drapeau `displayAsNumeric` du groupe de stats) n'ont pas de barre. ⚠️ 02/12/2026 : tableau en DEUX PARTIES — gauche : les 5 lignes canon UNIQUEMENT ; droite : toutes les autres stats (cadence, chargeur, aide à la visée, zoom…), SANS TITRE (certaines sont affichées en jeu ; la répartition est arbitraire) ; les stats à zéro ne sont pas affichées. Sans données (arme d'un build enregistré hors inventaire) : « Statistiques non disponibles pour cet exemplaire », JAMAIS de zéros inventés. Aucun effet sur le score.
// EN: ADDED - the "Stats" block of an OWNED weapon: the REAL in-game stats (component 304, `statsJeuArme`), in the game's order, same bar+number form as the character stats; hidden stats under their own separator; no invented zeros.
import type { Database } from "sql.js";
import type { GearPiece } from "../types/build";
import type { DestinyItemDefinition, DestinyStatDefinition, DestinyStatGroupDefinition, DestinyStatDisplayDefinition } from "../types/manifest";
import { obtenirDefinition } from "../lib/manifest/download";
import { normaliser } from "../lib/manifest/search";
import { comparerStatsArme, calculerStatsArme } from "../lib/forge/statsArme";   // ⚠️ AJOUT (30/11/2026, draft-stats-arme, lot 2) : calcul réel → simulé ; ⚠️ AJOUT (29/12/2026, ergonomie lot C2, C2-14) : `calculerStatsArme` pour les stats du MODÈLE d'une arme sans exemplaire (aucune fonction de calcul nouvelle, réutilisation sans modification). / EN: + calculerStatsArme for the model stats of an instance-less weapon (no new calc function, reused unmodified).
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
 * FR : les stats de la partie DROITE du tableau (au minimum Aide à la visée, Zoom, Efficacité en l'air, Direction du recul) sont classées PAR LE NOM résolu dans le Manifest (français, et anglais en secours) plutôt que par un hash deviné. ⚠️ (02/12/2026, retour utilisateur) : on ne les appelle plus « cachées » — CERTAINES SONT AFFICHÉES EN JEU ; la répartition gauche/droite est plus ou moins arbitraire, sans titre affiché. / EN: right-part stats are classified by their Manifest NAME (FR + EN). They are NOT labelled "hidden" in the UI: some of them ARE shown in game; the left/right split is more or less arbitrary.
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

/**
 * FR : ⚠️ AJOUT (02/12/2026, retour utilisateur sur le draft) - le tableau des stats est en DEUX PARTIES. Partie GAUCHE, 5 lignes « canon » UNIQUEMENT (une stat par ligne), remplies par le PREMIER nom trouvé parmi les variantes selon le type d'arme : 1. impact (ou rayon de souffle), 2. portée (ou vélocité, vitesse de coup, précision), 3. stabilité (ou résistance de la garde), 4. maniement (ou endurance de la garde, vitesse de charge, persistance), 5. rechargement (ou vitesse de charge). Partie DROITE : TOUTES les autres stats (cadence de tir, taille du chargeur, aide à la visée, zoom…), une par ligne, dans l'ordre du jeu. Noms comparés normalisés (sans accents), le nom affiché reste celui du Manifest. / EN: the stats table has TWO parts: LEFT, ONLY the 5 canonical rows; RIGHT, all other stats.
 */
export const CANAUX_STATS_GAUCHE: string[][] = [
  ["impact", "rayon du souffle", "rayon de souffle"],
  ["portee", "velocite", "vitesse de coup", "precision"],
  ["stabilite", "resistance de la garde"],
  ["maniement", "endurance de la garde", "vitesse de charge", "persistance"],
  ["rechargement", "vitesse de charge"],
];

export interface RepartitionStatsArme {
  /** FR : partie gauche : UNIQUEMENT les 5 « canaux » canon remplis (5 lignes max). / EN: left part: ONLY the 5 canonical slots filled (5 rows max). */
  gauche: StatArmeAffichee[];
  /** FR : partie droite : TOUTES les autres stats (cadence, chargeur, aide à la visée, zoom…), dans l'ordre du jeu. / EN: right part: ALL other stats, in game order. */
  droite: StatArmeAffichee[];
}

/**
 * FR : répartit les stats en deux parties : GAUCHE = les 5 canaux canon UNIQUEMENT (chaque canal prend la PREMIÈRE stat, dans l'ordre du jeu, dont le nom normalisé contient une de ses variantes, sans répéter une stat déjà prise) ; DROITE = toutes les autres stats, dans l'ordre du jeu. ⚠️ CORRIGÉ (02/12/2026, retour utilisateur) : avant, les stats non reconnues par les canaux restaient à gauche — elles passent à droite. PURE. / EN: splits the stats: LEFT = the 5 canonical slots only; RIGHT = all other stats in game order. Pure.
 */
export function repartirStatsArme(stats: StatArmeAffichee[]): RepartitionStatsArme {
  const gauche: StatArmeAffichee[] = [];
  const pris = new Set<number>();
  for (const canal of CANAUX_STATS_GAUCHE) {
    const trouve = stats.find((s) => !pris.has(s.statHash) && canal.some((c) => normaliser(s.nom).includes(c)));
    if (trouve) {
      pris.add(trouve.statHash);
      gauche.push(trouve);
    }
  }
  const droite = stats.filter((s) => !pris.has(s.statHash));
  return { gauche, droite };
}

/**
 * FR : ⚠️ AJOUT (02/12/2026, retour utilisateur) - une stat « à zéro » n'est PAS affichée : valeur de base 0 ET (pas de simulation active sur la ligne OU valeur simulée aussi 0). En simulation, une stat réelle à 0 mais simulée non nulle RESTE affichée (réel → simulé). PURE. / EN: a zero stat is NOT displayed. Pure.
 */
export function statArmeEstAZero(s: StatArmeAffichee, reel: number | undefined, simule: number | undefined): boolean {
  return (reel ?? s.valeur) === 0 && (simule === undefined || simule === 0);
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
  // FR : ⚠️ AJOUT (29/12/2026, ergonomie lot C2, C2-14) - une arme SANS exemplaire (`!piece.itemInstanceId` : objet de la Collection, `pieceDepuisDefinition`) n'a pas de `statsJeuArme` : sans simulation, ses valeurs de base viennent du MODÈLE, `calculerStatsArme(db, itemHash, [])` (perks/mods/maîtresse absents), passées par `listerStatsArme` comme les vraies stats. Avec simulation : le comportement actuel (comparerStatsArme) ne change pas. / EN: ⚠️ ADDED - an instance-less weapon: without simulation, base values come from the MODEL via calculerStatsArme(db, itemHash, []), through listerStatsArme like real stats. With simulation: unchanged.
  const sansExemplaire = !piece.itemInstanceId;
  const comp = db ? comparerStatsArme(db, piece, simActive ? simulation : undefined) : null;
  let valeursBase = piece.statsJeuArme ?? (simActive && comp ? comp.calculeReel : undefined);
  if (sansExemplaire && !piece.statsJeuArme && !simActive && db) {
    valeursBase = calculerStatsArme(db, piece.itemHash, []).affichees;
  }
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
  // FR : ⚠️ CHANGÉ (29/12/2026, ergonomie lot C2, C2-14) - arme sans exemplaire : le texte d'indisponibilité parle du MODÈLE (« …pour ce modèle. »), pas de l'exemplaire. Arme possédée : inchangé (« …pour cet exemplaire. »). / EN: ⚠️ CHANGED - instance-less weapon: the unavailable text says "for this model"; owned weapon unchanged.
  const indisponibles = !valeursBase || stats.length === 0;
  // FR : valeurs affichées par stat (lot 2 : réel → simulé), calculées UNE fois : elles servent au filtre des zéros ET au rendu.
  const valeurs = new Map<number, { reel: number | undefined; delta: number; simule: number | undefined; approximatif: boolean }>();
  for (const s of stats) {
    const reel = piece.statsJeuArme?.[s.statHash] ?? comp?.calculeReel[s.statHash];
    const delta = comp?.delta?.[s.statHash] ?? 0;
    const simule = comp?.delta !== undefined && reel !== undefined ? reel + delta : undefined;
    valeurs.set(s.statHash, { reel, delta, simule, approximatif: !!comp?.approximatifs[s.statHash] });
  }
  // FR : ⚠️ AJOUT (02/12/2026, retour utilisateur) : on N'AFFICHE PAS les stats à zéro (une stat réelle à 0 mais simulée non nulle reste affichée).
  const statsAffichees = stats.filter((s) => !statArmeEstAZero(s, valeurs.get(s.statHash)?.reel, valeurs.get(s.statHash)?.simule));
  // FR : ⚠️ AJOUT (02/12/2026, retour utilisateur) : tableau en DEUX PARTIES — gauche : les 5 canaux canon (+ le reste), droite : les stats cachées.
  const { gauche, droite } = repartirStatsArme(statsAffichees);
  const ligne = (s: StatArmeAffichee) => {
    // FR : lot 2 - réel → simulé : la barre suit la valeur SIMULÉE ; hausse #7fd88f, baisse #e0a080 (mêmes couleurs que l'évolution des stats du personnage), valeur réelle en gris #7d7a70, écart « +N »/« −N ».
    const v = valeurs.get(s.statHash)!;
    const { reel, delta, simule, approximatif } = v;
    const affichee = simule ?? s.valeur;
    return (
      <div key={s.statHash} data-stat-arme={s.statHash} data-approximatif={approximatif ? "1" : ""} style={{ marginBottom: "3px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.4rem", fontSize: "0.75rem" }}>
          <span style={{ color: "var(--fa-texte-2)" }}>{s.nom}</span>
          <span data-valeur-stat-arme={s.statHash}>
            {simule !== undefined && delta !== 0 ? (
              <>
                <span data-valeur-reelle={s.statHash} style={{ color: "#9a968a" }}>{reel}</span>
                <span style={{ margin: "0 0.2rem", color: "#9a968a" }}>→</span>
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
      {/* FR : ⚠️ CHANGÉ (29/12/2026, ergonomie lot C2, C2-14) - arme sans exemplaire : le titre devient « Statistiques du modèle » ; une arme possédée garde « Statistiques ». / EN: ⚠️ CHANGED - instance-less weapon: the title becomes "Statistiques du modèle"; an owned weapon keeps "Statistiques". */}
      <summary data-titre-stats-arme="" style={{ cursor: "pointer", fontSize: "0.75rem", color: "#9a968a", margin: "0 0 0.25rem" , minHeight: "1.5rem", display: "flex", alignItems: "center" }}>{sansExemplaire ? "Statistiques du modèle" : "Statistiques"}</summary>
      {/* FR : ⚠️ AJOUT (29/12/2026, ergonomie lot C2, C2-14) - sous le titre, pour une arme sans exemplaire (avec ou sans simulation) : la phrase `data-stats-modele`. / EN: ⚠️ ADDED - under the title, for an instance-less weapon: the `data-stats-modele` sentence. */}
      {sansExemplaire && !indisponibles && (
        <p data-stats-modele="" style={{ fontSize: "0.75rem", color: "#9a968a", margin: "0 0 0.35rem" }}>Sans perks ni mods : celles de votre exemplaire peuvent différer.</p>
      )}
      {indisponibles ? (
        <p data-stats-arme-indisponibles="" style={{ fontSize: "0.75rem", color: "#9a968a", margin: 0 }}>{sansExemplaire ? "Statistiques non disponibles pour ce modèle." : "Statistiques non disponibles pour cet exemplaire."}</p>
      ) : (
        <>
          {gauche.length === 0 && droite.length === 0 ? (
            <p data-stats-toutes-zero="" style={{ fontSize: "0.75rem", color: "#9a968a", margin: 0 }}>Toutes les statistiques de cet exemplaire sont à zéro.</p>
          ) : (
            // FR : ⚠️ AJOUT (02/12/2026) : tableau en deux parties — GAUCHE : les 5 lignes canon UNIQUEMENT (impact/rayon de souffle, portée/vélocité/vitesse de coup/précision, stabilité/résistance de la garde, maniement/endurance de la garde/vitesse de charge/persistance, rechargement/vitesse de charge) ; DROITE : toutes les autres stats, une par ligne, SANS TITRE — ⚠️ CHANGÉ (02/12/2026, retour utilisateur) : plus de « Statistiques cachées », car certaines de ces stats SONT affichées en jeu ; la répartition gauche/droite est plus ou moins arbitraire.
            <div data-tableau-stats-arme="" style={{ display: "flex", gap: "1.2rem", alignItems: "flex-start" }}>
              <div data-partie-gauche="" style={{ flex: 1, minWidth: 0 }}>{gauche.map(ligne)}</div>
              {droite.length > 0 && <div data-partie-droite="" style={{ flex: 1, minWidth: 0 }}>{droite.map(ligne)}</div>}
            </div>
          )}
          {/* ⚠️ LOT 2 : la mention sous le bloc quand une simulation est active — seuls comptent l'arme de base, le canon/viseur, le chargeur, les perks à bonus permanent, la pièce maîtresse et le mod ; les bonus CONDITIONNELS (ex. Frénésie) ne modifient aucune barre. */}
          {simActive && (
            <p data-note-conditionnels="" style={{ fontSize: "0.75rem", color: "#9a968a", margin: "0.35rem 0 0" }}>
              Simulation : canon, viseur, chargeur, perks à bonus permanent, pièce maîtresse et mod comptés ; les bonus conditionnels (ex. Frénésie) ne le sont pas. « ≈ » = le calcul de l'appli diffère du jeu sur cette stat : les vraies valeurs sont affichées.
            </p>
          )}
        </>
      )}
    </details>
  );
}
