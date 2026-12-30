// FR : ⚠️ AJOUT (16/12/2026, ergonomie lot B, B8.1/B8.2) - panneau « Résultat » de la vue
// Build Analyzer : à partir de LARGEUR_PANNEAU px (1 000 depuis le 18/12/2026, finitions lot B),
// colonne de droite fixe (sticky) dans un encart à équerres ; en dessous, barre fixée en bas de
// l'écran avec bouton « Détails » dépliable (Échap referme). Le HAUT du panneau reçoit le bloc
// « Score global » déménagé depuis DashboardPage (B8.3, mêmes composants/textes/attributs
// data-…), suivi de la bascule « Score » / « Effets du build » (persistée, clé
// forge-armory.panneau-resultat.v1).
// EN: ⚠️ ADDED - "Result" panel of the Build Analyzer view: from LARGEUR_PANNEAU px (1000 since
// 18/12/2026, lot B finitions), sticky right column in a corner-bracket card; below, a
// bottom-fixed bar with an unfoldable "Detail" button (Escape closes). The panel's TOP receives
// the "Global score" block moved from DashboardPage (B8.3, same components/texts/data-… attrs),
// followed by the "Score" / "Build effects" switch (persisted, key forge-armory.panneau-resultat.v1).
import { ReactNode, useEffect, useRef, useState } from "react";
import { TEXTE_EXPLICATION_SCORE } from "./PanneauResultat.texte";
export { TEXTE_EXPLICATION_SCORE } from "./PanneauResultat.texte";
import type { BuildScoreResult, PillarScore } from "../types/build";
import { LIBELLES_PILIER } from "../data/piliers";
import BoutonEquerre from "./charte/BoutonEquerre";
import Modale from "./Modale";
import { DetailPilier } from "./PilierCarte";
import { useAide } from "./AideContexte";
// FR : ⚠️ CHANGÉ (30/12/2026, ergonomie lot C3, C3-3) - la bulle ⓘ propose l'accès direct à la rubrique « Comprendre le score ». / EN: the ⓘ bubble now links directly to the "Comprendre le score" help section.

// FR : ⚠️ CHANGÉ (30/12/2026, ergonomie lot C3, C3-3) - `TEXTE_EXPLICATION_SCORE` est réexporté ici à l'identique depuis `PanneauResultat.texte.ts` pour éviter son accès avant initialisation dans le cycle d'aide.
// EN: `TEXTE_EXPLICATION_SCORE` is re-exported here unchanged from `PanneauResultat.texte.ts` to avoid access before initialization in the help cycle.

/** FR : ⚠️ AJOUT (16/12/2026, lot B, B8.1, revue #98, décision d'Ory du 16/12/2026) - bouton « ⓘ »
 * à droite du score, PARTOUT où le score est affiché (haut du panneau dans les deux vues, barre du
 * bas) : ouvre la fenêtre de l'appli « Ce que mesure ce score » (Modale 1100 > barre 800, aucun z-index
 * changé ; Échap / « Fermer » / clic hors fenêtre ferment, le focus revient sur le bouton).
 * EN: ⚠️ ADDED - "ⓘ" button to the right of the score, everywhere the score is shown: opens the app
 * window "What this score measures". */
export function BoutonInfoScore() {
  // FR : ⚠️ AJOUT (30/12/2026, ergonomie lot C3, C3-3) - réutilise le fournisseur d'aide de l'appli, sans effet dans les entrées de test isolées. / EN: reuses the app's help provider, with no effect in isolated test entries.
  const { ouvrir } = useAide();
  const [ouvert, setOuvert] = useState(false);
  const [survol, setSurvol] = useState(false);
  const [focus, setFocus] = useState(false);
  // ⚠️ CHANGÉ (16/12/2026, lot B, B11-analyseur) - cyan de survol #4dd0e1 → cyan charte #8ff3ff (comme .fa-eq:hover), avec la même lueur. / EN: hover cyan → charter cyan #8ff3ff, same glow.
  const couleur = survol || focus ? "#8ff3ff" : "var(--fa-texte-2)";
  const [t1, t2] = TEXTE_EXPLICATION_SCORE.split("cohérence théorique");
  return (
    <>
      <button
        type="button"
        data-info-score=""
        aria-label="Ce que mesure ce score"
        aria-haspopup="dialog"
        onClick={() => setOuvert(true)}
        onMouseEnter={() => setSurvol(true)}
        onMouseLeave={() => setSurvol(false)}
        onFocus={() => setFocus(true)}
        onBlur={() => setFocus(false)}
        style={{ fontSize: "var(--fa-t-normal)", color: couleur, background: "none", border: 0, cursor: "pointer", padding: 0, filter: survol || focus ? "drop-shadow(0 0 5px rgb(63 220 255 / .55))" : undefined }}
      >
        ⓘ
      </button>
      {ouvert && (
        <Modale titre="Ce que mesure ce score" largeur={480} onFermer={() => setOuvert(false)} fermerSurFond>
          <p style={{ fontSize: "var(--fa-t-normal)", margin: 0 }}>
            {t1}
            <strong>cohérence théorique</strong>
            {t2}
          </p>
          {/* FR : ⚠️ AJOUT (30/12/2026, ergonomie lot C3, C3-3) - ferme cette fenêtre puis ouvre l'aide sur « Comprendre le score », pour ne laisser qu'un seul dialogue. / EN: closes this window then opens help on "Comprendre le score", leaving only one dialog. */}
          <p style={{ fontSize: "var(--fa-t-normal)", margin: "0.6rem 0 0" }}>
            <button
              type="button"
              data-en-savoir-plus-score=""
              onClick={() => { setOuvert(false); ouvrir({ rubrique: "score" }); }}
              style={{ minHeight: "22px", padding: 0, border: 0, background: "transparent", color: "#93b4f9", textDecoration: "underline", font: "inherit", cursor: "pointer" }}
            >
              En savoir plus : Comprendre le score
            </button>
          </p>
        </Modale>
      )}
    </>
  );
}

/** FR : largeur à partir de laquelle le panneau passe en colonne de droite (spec B8.1). ⚠️ CHANGÉ (18/12/2026, lot B, finitions, décision d'Ory) : 1 100 → 1 000. / EN: width from which the panel becomes a right column (spec B8.1). ⚠️ CHANGED (18/12/2026, lot B, finitions, Ory's decision): 1100 → 1000. */
export const LARGEUR_PANNEAU = 1000;

/** FR : clé NOUVELLE de persistance de la vue du panneau (Article X : aucune clé existante touchée). / EN: NEW persistence key for the panel view (Article X: no existing key touched). */
export const CLE_PANNEAU_RESULTAT = "forge-armory.panneau-resultat.v1";

export type VuePanneau = "score" | "effets";

/** FR : relit la vue retenue ; valeur absente ou inconnue → "score" ; stockage indisponible → "score", sans erreur. / EN: reads the saved view; missing or unknown value → "score"; storage unavailable → "score", no error. */
export function lireVuePanneau(): VuePanneau {
  try {
    const v = globalThis.localStorage?.getItem(CLE_PANNEAU_RESULTAT);
    return v === "effets" ? "effets" : "score";
  } catch {
    return "score";
  }
}

/** FR : écrit la vue choisie ; stockage plein ou interdit → ignoré, l'appli continue. / EN: writes the chosen view; full or forbidden storage → ignored, the app continues. */
export function ecrireVuePanneau(vue: VuePanneau): void {
  try {
    globalThis.localStorage?.setItem(CLE_PANNEAU_RESULTAT, vue);
  } catch {
    // stockage indisponible : la bascule reste en mémoire, sans persistance.
  }
}

/** FR : vrai quand la fenêtre fait au moins `seuil` px de large (réagit au redimensionnement). / EN: true when the window is at least `seuil` px wide (reacts to resize). */
export function useAuDessusDe(seuil: number): boolean {
  const [large, setLarge] = useState(() => typeof window !== "undefined" && window.innerWidth >= seuil);
  useEffect(() => {
    const maj = () => setLarge(window.innerWidth >= seuil);
    maj();
    window.addEventListener("resize", maj);
    return () => window.removeEventListener("resize", maj);
  }, [seuil]);
  return large;
}

interface Props {
  resultat: BuildScoreResult;
  /** FR : ⚠️ CHANGÉ (16/12/2026, lot B, B8.3, revue #98, décision d'Ory du 16/12/2026) - le bloc
  /* « Score global » déménagé depuis DashboardPage est SPLITÉ en deux : `hautScore` (titre dessiné +
  /* ligne du grand score + écart simulé + ⓘ) rendu AVANT la bascule, et `hautSuite` (badges,
  /* comparaison, pastille, « Build rempli », emplacements vides) rendu APRÈS. Mêmes composants,
  /* textes, data-… ; seul l'ordre change. / EN: ⚠️ CHANGED - the moved "Global score" block is SPLIT:
  /* `hautScore` before the switch, `hautSuite` after. Same components/texts/data-…; only the order
  /* changes. */
  hautScore: ReactNode;
  hautSuite: ReactNode;
  /** FR : nom du réglage de contexte affiché dans la ligne « Contexte : {nom} ». / EN: context setting name shown in the "Context: {name}" line. */
  nomContexte: string;
  /** FR : ⚠️ AJOUT (16/12/2026, lot B, B8.1, revue #98) - écart simulé (score simulé − score réel),
  // pris dans `comparaisonScore.delta`, valeur DÉJÀ calculée par la page (aucun nouveau calcul,
  // Article I) ; null sans simulation. Affiché à côté du score de la barre du bas.
  // EN: ⚠️ ADDED - simulated delta (simulated − real score), taken from `comparaisonScore.delta`,
  // already computed by the page (no new calculation, Article I); null without simulation.
  // Shown next to the bottom bar's score. */
  ecartSimule: number | null;
  onOuvrirPilier: (pilier: PillarScore["pilier"]) => void;
  onOuvrirContexte: () => void;
}

/** FR : ⚠️ AJOUT (16/12/2026, lot B, B8.1, revue #98) - pastille d'écart simulé « +{n} simulé » /
 * « −{n} simulé » en #e8c547 (vrai signe moins « − »), rien si n = 0. / EN: ⚠️ ADDED - simulated-delta
 * pill "+{n} simulé" / "−{n} simulé" in #e8c547 (real minus sign), nothing if n = 0. */
function ecartSimuleSpan(ecart: number | null) {
  if (ecart === null || ecart === 0) return null;
  return (
    <span data-ecart-simule="" style={{ color: "#e8c547", fontSize: "0.85rem" }}>
      {ecart > 0 ? `+${ecart} simulé` : `−${Math.abs(ecart)} simulé`}
    </span>
  );
}

export default function PanneauResultat({ resultat, hautScore, hautSuite, nomContexte, ecartSimule, onOuvrirPilier, onOuvrirContexte }: Props) {
  const large = useAuDessusDe(LARGEUR_PANNEAU);
  const [vuePanneau, setVuePanneau] = useState<VuePanneau>(() => lireVuePanneau());
  const [ouvert, setOuvert] = useState(false);
  const refBarre = useRef<HTMLDivElement | null>(null);
  const [hauteurBarre, setHauteurBarre] = useState(0);

  // FR : ⚠️ AJOUT (16/12/2026, lot B, B8.2) - la page garde un espace sous la barre fixée
  // (mesure réelle de la barre, re-mesurée à chaque dépliement). / EN: ⚠️ ADDED - the page
  // keeps a spacer under the fixed bar (actual bar height, re-measured on each unfold).
  useEffect(() => {
    if (large) return;
    const mesurer = () => setHauteurBarre(refBarre.current?.offsetHeight ?? 0);
    mesurer();
    const obs = new ResizeObserver(mesurer);
    if (refBarre.current) obs.observe(refBarre.current);
    return () => obs.disconnect();
  }, [large, ouvert, vuePanneau]);

  // FR : ⚠️ AJOUT (16/12/2026, lot B, B8.2) - Échap referme le détail déplié de la barre. / EN: ⚠️ ADDED - Escape closes the unfolded bar detail.
  useEffect(() => {
    if (!ouvert) return;
    const auClavier = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOuvert(false);
    };
    window.addEventListener("keydown", auClavier);
    return () => window.removeEventListener("keydown", auClavier);
  }, [ouvert]);

  const choisir = (vue: VuePanneau) => {
    setVuePanneau(vue);
    ecrireVuePanneau(vue);
  };

  const pilierEffets = resultat.piliers.find((p) => p.pilier === "verbes_element") ?? null;

  const contenu = (
    <>
      {/* FR : ⚠️ CHANGÉ (16/12/2026, lot B, B8.1, revue #98, décision d'Ory du 16/12/2026) - la
      bascule se place juste sous la ligne du grand score, AVANT « Build rempli à … » et le reste
      du bloc. / EN: ⚠️ CHANGED - the switch sits right under the big score line, BEFORE "Build
      filled at …" and the rest of the block. */}
      {hautScore}
      <div role="tablist" aria-label="Vue du résultat" style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", margin: "0.75rem 0" }}>
        <BoutonEquerre role="tab" aria-selected={vuePanneau === "score"} data-vue-panneau="score" onClick={() => choisir("score")}>
          Score
        </BoutonEquerre>
        <BoutonEquerre role="tab" aria-selected={vuePanneau === "effets"} data-vue-panneau="effets" onClick={() => choisir("effets")}>
          Effets du build
        </BoutonEquerre>
      </div>
      {hautSuite}
      {vuePanneau === "score" ? (
        <div style={{ display: "flex", flexDirection: "column", gap: "0.35rem", alignItems: "stretch" }}>
          {resultat.piliers.map((p) => (
            <BoutonEquerre key={p.pilier} data-ouvrir-pilier={p.pilier} onClick={() => onOuvrirPilier(p.pilier)} style={{ textAlign: "left" }}>
              {LIBELLES_PILIER[p.pilier]} · {p.score}/100
            </BoutonEquerre>
          ))}
          <BoutonEquerre data-ouvrir-contexte="" onClick={onOuvrirContexte} style={{ textAlign: "left" }}>
            Contexte : {nomContexte}
          </BoutonEquerre>
        </div>
      ) : (
        // FR : ⚠️ AJOUT (16/12/2026, lot B, B8.1) - vue « Effets du build » = contenu du pilier 4
        // et lui seul, rendu par le MÊME code que la carte du pilier (DetailPilier) : aucun
        // calcul nouveau (Article I). / EN: ⚠️ ADDED - "Build effects" view = pillar 4 content
        // only, rendered by the SAME code as the pillar card (DetailPilier): no new
        // computation (Article I).
        pilierEffets && <DetailPilier pilier={pilierEffets} />
      )}
    </>
  );

  // FR : ⚠️ AJOUT (16/12/2026, lot B, B8.2) - écran étroit : barre fixée en bas (z-index 800,
  // SOUS l'onglet/tiroir des load-outs 900 et les fenêtres 1100), score + remplissage +
  // « Détails » qui déplie le reste du panneau vers le haut. / EN: ⚠️ ADDED - narrow screen:
  // bottom-fixed bar (z-index 800, BELOW the loadouts tab/drawer 900 and windows 1100),
  // score + completion + "Detail" unfolding the rest of the panel upward.
  if (!large) {
    return (
      <>
        <div
          ref={refBarre}
          data-panneau-resultat=""
          data-barre-basse=""
          // FR : ⚠️ CHANGÉ (16/12/2026, lot B, B8.2, revue #98) - filet du haut : `var(--fa-filet)`
          // n'existe pas dans charte.css (couleur en dur inventée) → même filet que le haut de la
          // barre « Prêt » (B4). / EN: ⚠️ CHANGED - top border: `var(--fa-filet)` does not exist in
          // charte.css (invented hard-coded color) → same border as the top of the "Ready" bar (B4).
          style={{ position: "fixed", left: 0, right: 0, bottom: 0, zIndex: 800, background: "var(--fa-plaque)", borderTop: "1px solid rgb(217 221 226 / .18)" }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", padding: "0.5rem 1rem", flexWrap: "wrap" }}>
            <div data-score-barre="" style={{ fontSize: "1.5rem", fontWeight: 700 }}>
              {resultat.scoreGlobal}/100
            </div>
            {/* FR : ⚠️ AJOUT (16/12/2026, lot B, B8.1, revue #98, décision d'Ory du 16/12/2026) -
            bouton « ⓘ » à côté du score de la barre du bas (repliée ou dépliée). / EN: ⚠️ ADDED -
            "ⓘ" button next to the bottom bar's score (folded or unfolded). */}
            <BoutonInfoScore />
            {ecartSimuleSpan(ecartSimule)}
            <div style={{ fontSize: "0.8rem" }}>
              Build rempli à {resultat.completion.taux}% · {resultat.completion.remplis}/{resultat.completion.total}
            </div>
            {/* ⚠️ CHANGÉ (19/12/2026, lot B, finitions b5, demande d'Ory : « Détails » comme ailleurs) : texte « Détail » → « Détails » ; attributs data-detail-panneau / aria-* inchangés. / EN: CHANGED - label "Détail" → "Détails"; data-detail-panneau / aria-* unchanged. */}
            <BoutonEquerre aria-expanded={ouvert} data-detail-panneau="" onClick={() => setOuvert((o) => !o)}>
              Détails
            </BoutonEquerre>
          </div>
          {ouvert && (
            // FR : ⚠️ CHANGÉ (16/12/2026, lot B, B8.2, revue #98) - séparateur du détail déplié : même
            // filet que le haut de la barre (voir ci-dessus). / EN: ⚠️ CHANGED - separator of the
            // unfolded detail: same border as the top of the bar (see above).
            <div data-panneau-deplie="" style={{ maxHeight: "60vh", overflowY: "auto", borderTop: "1px solid rgb(217 221 226 / .18)", padding: "0.75rem 1rem" }}>
              {contenu}
            </div>
          )}
        </div>
        <div aria-hidden="true" style={{ height: hauteurBarre }} />
      </>
    );
  }

  // FR : ⚠️ AJOUT (16/12/2026, lot B, B8.1) - écran large : colonne de droite, sticky. / EN: ⚠️ ADDED - wide screen: sticky right column.
  return (
    // FR : ⚠️ CHANGÉ (16/12/2026, lot B, B8.2, revue #98, décision d'Ory du 16/12/2026 ; seuil 1 100 → 1 000 le 18/12/2026, finitions) - hauteur
    // limitée à l'écran : maxHeight calc(100vh - 2rem) + défilement interne (sous LARGEUR_PANNEAU, rien ne
    // change : la barre du bas a déjà son maximum de 60vh). / EN: ⚠️ CHANGED - height limited to the
    // screen: maxHeight calc(100vh - 2rem) + internal scroll (below LARGEUR_PANNEAU, no change: the bottom bar
    // already has its 60vh max).
    <div className="fa-encart" data-panneau-resultat="" style={{ position: "sticky", top: "1rem", alignSelf: "start", maxHeight: "calc(100vh - 2rem)", overflowY: "auto" }}>
      {contenu}
    </div>
  );
}
