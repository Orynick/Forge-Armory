// FR : Bloc "0. Contexte du build" — sélection du contexte, avec le tableau
// de pondération correspondant affiché à côté (pas de chiffres dupliqués :
// on importe POIDS_PILIERS directement du moteur de scoring, pour qu'un
// changement de pondération ne puisse jamais désynchroniser l'affichage du
// calcul réel).
//
// Placé en tête, AVANT le Pilier 1 : c'est le réglage qui détermine comment
// tous les autres sont pondérés, il doit donc se lire en premier.
//
// EN: "0. Build context" block — selection with the matching weight table
// shown alongside (POIDS_PILIERS imported directly from the scoring engine,
// so a weight change can never desync the display from the real
// calculation). Placed first, BEFORE Pillar 1: it's the setting that
// determines how every other pillar is weighted.

// FR : ⚠️ RETIRÉ (28/12/2026, ergonomie lot C2, C2-13) - TitreCategorie n'est plus rendu par ce bloc : le titre est le titre dessiné DU BlocRepliable « contexte ». / EN: TitreCategorie no longer rendered by this block: the title is the "contexte" block's drawn title.
// ⚠️ CHANGÉ (28/12/2026, ergonomie lot C2, C2-13) - le bloc Contexte est rendu DANS un BlocRepliable (id « contexte »), comme les cartes du score. / EN: the Context block is rendered INSIDE a BlocRepliable (id "contexte"), like the score cards.
import { BlocRepliable, useBlocRepliable } from "./BlocRepliable";
// ⚠️ CHANGÉ (16/12/2026, lot B, B11-analyseur, revue #101) - sur les BoutonEquerre de ce fichier, les réglages de taille inline (padding, minHeight, height, fontSize, border, borderRadius, background) sont retirés : la charte .fa-eq fixe la taille ; seuls les propriétés de placement (margin*, flex*, width, display, gap…) sont gardées. / EN: on this file's BoutonEquerre buttons, inline sizing (padding, minHeight, height, fontSize, border, borderRadius, background) is removed: charter .fa-eq owns the size; only layout properties are kept.
import BoutonEquerre from "./charte/BoutonEquerre";   // ⚠️ AJOUT (16/12/2026, lot B, B11-analyseur) : boutons du bloc Contexte en BoutonEquerre. / EN: Context block buttons as BoutonEquerre.
// FR : ⚠️ CHANGÉ (24/12/2026, ergonomie lot C2, C2-2) - le choix de pondération natif devient un MenuChoix compact sans valeur neutre. / EN: ⚠️ CHANGED - the native weighting choice becomes a compact MenuChoix without a neutral value.
import MenuChoix from "./charte/MenuChoix";
import { useState } from "react";
import { useConfirmation } from "./charte/Confirmation";   // ⚠️ AJOUT (15/12/2026, lot B, B1.1) : remplace window.confirm. / EN: replaces window.confirm.

import { ContexteBuild } from "../lib/scoring/stats";
import { POIDS_PILIERS } from "../lib/scoring/pillars";
import {
  EtatPonderations,
  PoidsEnPourcent,
  activerPonderation,
  enregistrerPonderation,
  ponderationActive,
  supprimerPonderation,
  verifierPoids,
} from "../lib/scoring/ponderations";
import { LIBELLES_CONTEXTE, ORDRE_CONTEXTES } from "./icones/BadgeContexte";
import PastilleContexte, { ECHELLE_CONTEXTE_BLOC } from "./PastilleContexte";
import { LIBELLES_PILIER, ORDRE_PILIERS } from "../data/piliers";

interface Props {
  contexte: ContexteBuild;
  onChanger: (contexte: ContexteBuild) => void;
  /** FR : ⚠️ AJOUT (v0.2.8) - réglages de pondération personnalisés et réglage actif. / EN: custom weighting settings. */
  ponderations: EtatPonderations;
  onPonderations: (etat: EtatPonderations) => void;
}

// FR : ⚠️ CHANGÉ (24/08/2026, passe de débogage) - construit depuis la
// source unique (BadgeContexte) au lieu d'une liste redéclarée ici, qui
// dupliquait les mêmes libellés à un 3e endroit.
// EN: ⚠️ CHANGED (debug pass) - built from the single source instead of a
// locally redeclared list.
const OPTIONS: { valeur: ContexteBuild; libelle: string }[] = ORDRE_CONTEXTES.map((valeur) => ({
  valeur,
  libelle: LIBELLES_CONTEXTE[valeur],
}));

// FR : ⚠️ CHANGÉ (06/09/2026) - libellés ET ordre étaient déclarés ici,
// en doublon de `PilierCarte.tsx` et de l'ordre du tableau `piliers` dans
// `pillars.ts`. Tout vient maintenant de la source unique `data/piliers`.
// EN: ⚠️ CHANGED - labels AND order were declared here, duplicating two
// other places. Everything now comes from the single source.

export default function BlocContexte({ contexte, onChanger, ponderations, onPonderations }: Props) {
  // FR : ⚠️ CHANGÉ (28/09/2026, v0.2.8) - les poids affichés sont ceux
  // RÉELLEMENT utilisés : le réglage personnalisé actif s'il y en a un,
  // sinon ceux du contexte (inchangé).
  // EN: ⚠️ CHANGED - displayed weights are the ones ACTUALLY used.
  const reglageActif = ponderationActive(ponderations);
  const poidsActuels: Record<(typeof ORDRE_PILIERS)[number], number> = reglageActif
    ? (Object.fromEntries(ORDRE_PILIERS.map((cle) => [cle, reglageActif.poids[cle] / 100])) as Record<(typeof ORDRE_PILIERS)[number], number>)
    : POIDS_PILIERS[contexte];

  // FR : éditeur de réglage (ouvert par « Personnaliser »), prérempli avec
  // les poids affichés, pour partir de l'existant.
  // EN: setting editor, pre-filled with the displayed weights.
  const confirmer = useConfirmation();   // ⚠️ AJOUT (15/12/2026, lot B, B1.1)
  const [edition, setEdition] = useState<{ nom: string; poids: PoidsEnPourcent } | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);

  function ouvrirEdition() {
    setErreur(null);
    setEdition({
      nom: reglageActif?.nom ?? "",
      poids: Object.fromEntries(ORDRE_PILIERS.map((cle) => [cle, Math.round(poidsActuels[cle] * 100)])) as PoidsEnPourcent,
    });
  }

  function appliquer(r: { etat: EtatPonderations; erreur?: string }) {
    setErreur(r.erreur ?? null);
    if (!r.erreur) onPonderations(r.etat);
    return !r.erreur;
  }

  function enregistrer() {
    if (!edition) return;
    if (appliquer(enregistrerPonderation(ponderations, edition.nom, edition.poids))) setEdition(null);
  }

  const totalEdition = edition ? ORDRE_PILIERS.reduce((s, cle) => s + (edition.poids[cle] || 0), 0) : 0;
  const erreurEdition = edition ? verifierPoids(edition.poids) : null;

  // FR : ⚠️ CHANGÉ (28/12/2026, ergonomie lot C2, C2-13) - le bloc est un BlocRepliable « contexte » (titre dessiné, replié au départ) ; pas de `aDroite` (pas de note) ; l'ancre `data-bloc-contexte` est gardée sur le contenu. Le cadre `.pilier-carte` et le <h3> disparaissent ici. / EN: the block is a "contexte" BlocRepliable (drawn title, folded by default); no `aDroite`; the `data-bloc-contexte` anchor stays on the content.
  const { ouvert, actif, onBasculer, onActiver } = useBlocRepliable("contexte");
  return (
    // FR : ⚠️ CHANGÉ (30/12/2026, ergonomie lot C3, C3-3) - le « ? » du bloc ouvre la rubrique « Comprendre le score ».
    // EN: the block's "?" opens the "Comprendre le score" section, with no other block change.
    <BlocRepliable id="contexte" ouvert={ouvert} actif={actif} onBasculer={onBasculer} onActiver={onActiver} aide={{ rubrique: "score" }}>
    {/* FR : ⚠️ CORRIGÉ (29/12/2026, BUG-POLICE-BLOCS-SCORE, C2-13 bis) - classe `pilier-contenu` sur le contenu : même raison que PilierCarte (les listes du bloc Contexte perdent leur police sans la classe). / EN: FIXED - `pilier-contenu` class on the content, same reason as PilierCarte. */}
    <div className="pilier-contenu" data-bloc-contexte="" style={{ scrollMarginTop: "0.5rem" }}>

      <p style={{ fontSize: "0.75rem", color: "#9a968a", margin: "0 0 0.5rem" }}>
        Détermine le poids de chaque pilier dans le score global, et la pondération de chaque
        statistique au Pilier 5.
      </p>

      <div style={{ display: "flex", gap: "0.4rem", marginBottom: "0.6rem", flexWrap: "wrap" }}>
        {/* FR : ⚠️ CHANGÉ (07/10/2026, v0.3.6) - boutons fournis par l'utilisateur, partagés avec la rangée sous le nom du build (DashboardPage) : components/PastilleContexte.tsx. L'icône de contexte fait maintenant partie du dessin du bouton. / EN: ⚠️ CHANGED - the user's supplied button artwork, shared with the row under the build name; the icon is part of the artwork. */}
        {OPTIONS.map((opt) => (
          <PastilleContexte key={opt.valeur} valeur={opt.valeur} libelle={opt.libelle} actif={contexte === opt.valeur} onChoisir={() => onChanger(opt.valeur)} echelle={ECHELLE_CONTEXTE_BLOC} />
        ))}
      </div>

      {/* FR : tableau de pondération du contexte SÉLECTIONNÉ - les chiffres
      viennent directement de POIDS_PILIERS, jamais recopiés à la main. */}
      <table style={{ width: "100%", fontSize: "0.75rem", borderCollapse: "collapse" }}>
        <tbody>
          {ORDRE_PILIERS.map((cle) => (
            <tr key={cle} style={{ borderTop: "1px solid #2a2e38" }}>
              <td style={{ padding: "0.25rem 0.4rem 0.25rem 0", color: "var(--fa-texte-2)" }}>{LIBELLES_PILIER[cle]}</td>
              <td style={{ padding: "0.25rem 0", textAlign: "right", width: "3.5rem" }}>
                {Math.round(poidsActuels[cle] * 100)}%
              </td>
              <td style={{ padding: "0.25rem 0 0.25rem 0.5rem", width: "60%" }}>
                <div style={{ height: 6, background: "#2a2e38", borderRadius: 3, overflow: "hidden" }}>
                  <div
                    style={{
                      width: `${poidsActuels[cle] * 100}%`,
                      height: "100%",
                      background: "#7aa2f7",
                    }}
                  />
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* FR : ⚠️ AJOUT (28/09/2026, v0.2.8) - pondération personnalisée
      (demande de l'utilisateur) : choix du réglage, création/modification
      nommée, suppression. Logique et validation dans lib/scoring/ponderations.ts.
      EN: ⚠️ ADDED - custom weighting: pick, create/edit (named), delete. */}
      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap", marginTop: "0.7rem", fontSize: "0.78rem" }}>
        <MenuChoix
          id="ponderation"
          libelle="Pondération"
          taille="compacte"
          options={[{ valeur: "", libelle: "Automatique (selon le contexte)" }, ...ponderations.reglages.map((r) => ({ valeur: r.id, libelle: r.nom }))]}
          valeurs={[ponderations.actif ?? ""]}
          onChanger={(valeurs) => appliquer(activerPonderation(ponderations, valeurs[0] || null))}
        />
        <BoutonEquerre onClick={ouvrirEdition} disabled={edition !== null}>
          ✏️ Personnaliser…
        </BoutonEquerre>  {/* ⚠️ CHANGÉ (16/12/2026, lot B, B11-analyseur) - boutons texte → BoutonEquerre (règle 2). / EN: text buttons → BoutonEquerre (rule 2). */}
        {reglageActif && (
          <BoutonEquerre
            onClick={async () => {   // ⚠️ CHANGÉ (15/12/2026, lot B, B1.1) : async (await confirmer)
              // ⚠️ CHANGÉ (15/12/2026, lot B, B1.1) : window.confirm → confirmation maison (visuel « actions.supprimer » livré). / EN: window.confirm → in-app confirmation.
              if (await confirmer({
                titre: `Supprimer le réglage « ${reglageActif.nom} »`,
                message: <p>Supprimer le réglage « {reglageActif.nom} » ?</p>,
                libelleConfirmer: "Supprimer",
                visuelConfirmer: "actions.supprimer",
              })) appliquer(supprimerPonderation(ponderations, reglageActif.id));
            }}
          >
            🗑 Supprimer ce réglage
          </BoutonEquerre>
        )}
      </div>
      {reglageActif && (
        <p style={{ fontSize: "0.75rem", color: "#e0af68", margin: "0.4rem 0 0" }}>
          Réglage « {reglageActif.nom} » actif : ses poids remplacent ceux du contexte dans le score global. Le
          contexte règle toujours la pondération des statistiques du pilier Statistiques.
        </p>
      )}

      {edition && (
        <div style={{ marginTop: "0.6rem", padding: "0.6rem", border: "1px solid #3a3f4b", borderRadius: 6, fontSize: "0.78rem" }}>
          {ORDRE_PILIERS.map((cle) => (
            <label key={cle} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.5rem", padding: "0.15rem 0" }}>
              <span style={{ color: "var(--fa-texte-2)" }}>{LIBELLES_PILIER[cle]}</span>
              <span style={{ display: "inline-flex", alignItems: "center", gap: "0.25rem" }}>
                <input
                  type="number"
                  min={0}
                  max={100}
                  step={5}
                  value={edition.poids[cle]}
                  onChange={(e) => {
                    const valeur = e.target.value === "" ? 0 : Number(e.target.value);
                    setEdition({ ...edition, poids: { ...edition.poids, [cle]: valeur } });
                  }}
                  style={{ width: "4.5rem", fontSize: "0.78rem", textAlign: "right" }}
                />
                %
              </span>
            </label>
          ))}
          <div style={{ textAlign: "right", margin: "0.3rem 0", color: totalEdition === 100 ? "#9ece6a" : "#e0af68" }}>
            Total : {totalEdition} % {totalEdition === 100 ? "✓" : "(doit faire 100 %)"}
          </div>
          <label style={{ display: "flex", alignItems: "center", gap: "0.4rem", flexWrap: "wrap" }}>
            Nom du réglage
            <input
              type="text"
              value={edition.nom}
              maxLength={40}
              placeholder="ex. Mon réglage raid"
              onChange={(e) => setEdition({ ...edition, nom: e.target.value })}
              style={{ flex: "1 1 160px", fontSize: "0.78rem" }}
            />
          </label>
          <div style={{ display: "flex", gap: "0.4rem", marginTop: "0.5rem" }}>
            <BoutonEquerre onClick={enregistrer} disabled={erreurEdition !== null || !edition.nom.trim()}>
              💾 Enregistrer et activer
            </BoutonEquerre>
            <BoutonEquerre onClick={() => { setEdition(null); setErreur(null); }} >
              Annuler
            </BoutonEquerre>
          </div>
          <p style={{ fontSize: "0.75rem", color: "#9a968a", margin: "0.4rem 0 0" }}>
            Un réglage portant le même nom qu'un réglage existant le remplace.
          </p>
        </div>
      )}
      {erreur && <p style={{ fontSize: "0.75rem", color: "#f7768e", margin: "0.4rem 0 0" }}>⚠️ {erreur}</p>}

      {/* ⚠️ CHANGÉ (12/12/2026, ergonomie lot A, A2) : paragraphe « Détail des choix de pondération : … NOTICE.md » supprimé (l'explication viendra dans le menu d'aide, lot C). */}
    </div>
    </BlocRepliable>
  );
}
