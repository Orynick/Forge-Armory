// FR : ⚠️ AJOUT (28/09/2026, v0.2.8) - bloc « Partage du build », sous
// l'Artefact (demande de l'utilisateur) : exporter le build EN COURS sans
// devoir l'enregistrer dans les loadouts. Mêmes boutons que la fiche
// « 👁 Voir » (composant commun BarrePartage) : fichier JSON réimportable,
// texte pur, JPEG, PNG, PDF.
//
// Rien n'est enregistré : le loadout est construit en mémoire par
// `construireLoadout`, la fonction qu'utilise l'enregistrement lui-même, puis
// la fiche par `construireFiche`, comme pour un loadout sauvegardé. Le
// fichier JSON produit est donc strictement identique à celui d'un build
// enregistré, et s'importe avec le même bouton.
//
// EN: ⚠️ ADDED - "share build" block, below the Artifact: export the CURRENT
// build without saving it. Same buttons as the "View" sheet. Nothing is
// saved: the loadout is built in memory by the same function saving uses.
//
// FR : ⚠️ CHANGÉ (07/10/2026, v0.3.8) - le bloc devient « SAUVEGARDE ET PARTAGE DE BUILD » (demande de l'utilisateur) :
// il accueille le bouton « 💾 Enregistrer le build… », qui ouvre la fenêtre components/EnregistrerBuild.tsx (nom, description, icône).
// La zone d'enregistrement a quitté le panneau des Loadouts ; le partage sans enregistrer est INCHANGÉ. Après un enregistrement, une
// confirmation s'affiche ici, avec un bouton pour ouvrir l'onglet Load-outs (`onVoirLoadouts`).
// EN: ⚠️ CHANGED - the block becomes "SAVE AND SHARE BUILD": it hosts the "Save build" button and its window; sharing is unchanged.

import { useMemo, useState } from "react";
import { Database } from "sql.js";
import { BuildDraft } from "../types/build";
import { construireLoadout, serialiserUnLoadout } from "../lib/loadouts/stockage";
import { construireFiche } from "../lib/loadouts/fiche";
import { telechargerFichierTexte } from "../lib/telechargement";
import BarrePartage from "./BarrePartage";
import EnregistrerBuild from "./EnregistrerBuild";
import { BoutonVue } from "./SelecteurVues";
import { BlocRepliable, useBlocRepliable } from "./BlocRepliable";   // FR : AJOUT (22/11/2026) - encart à équerres du pack v14 (TitreRepliable n’est plus utilisé PAR CE BLOC).
import BoutonAction from "./BoutonAction";   // ⚠️ AJOUT (pack v19) : bouton charte « Enregistrer le build… » (`actions.enregistrer-le-build`)

interface Props {
  build: BuildDraft;
  db: Database | null;
  /** FR : ⚠️ AJOUT (06/10/2026, v0.3.3) - pseudo Bungie affiché dans le bloc Connexion : le build partagé est celui de l'utilisateur, il le signe. null/absent si non connecté. / EN: ⚠️ ADDED - the connected user's handle: the shared build is theirs, so it carries it. */
  auteur?: string | null;
  /** FR : ⚠️ AJOUT (07/10/2026, v0.3.8) - ouvre l'onglet Load-outs (proposé après un enregistrement). Absent = pas de bouton. / EN: ⚠️ ADDED - opens the Load-outs tab (offered after a save). */
  onVoirLoadouts?: () => void;
  /**
   * FR : ⚠️ AJOUT (20/10/2026, branche draft-optimiseur) - vrai si le build en cours porte des perks
   * SIMULÉS (Forge) : l'enregistrement depuis ce bloc est alors marqué « simulation ». Le build
   * reçu ici est le build RÉEL (sans simulation appliquée), d'où ce paramètre explicite.
   * EN: true if the current build carries SIMULATED perks (Forge): saving from this block is then marked.
   */
  avecPerksSimules?: boolean;
}

/** FR : nom utilisé si le champ est laissé vide. / EN: name used when the field is left empty. */
const NOM_PAR_DEFAUT = "Mon build";

export default function BlocPartage({ build, db, auteur = null, onVoirLoadouts, avecPerksSimules = false }: Props) {
  // FR : nom propre à ce bloc. Le nom interne du build en cours n'est pas
  // fiable (il reste celui du build de démonstration tant qu'on ne charge
  // pas de loadout), d'où un champ explicite.
  // EN: block-specific name; the current build's internal name isn't reliable.
  const [nom, setNom] = useState("");
  // FR : ⚠️ AJOUT (07/10/2026, v0.3.8) - fenêtre d'enregistrement ouverte ou non, et nom du dernier build enregistré (pour la confirmation). / EN: ⚠️ ADDED - save window state and last saved name.
  const [saisieOuverte, setSaisieOuverte] = useState(false);
  const [dernierEnregistre, setDernierEnregistre] = useState<string | null>(null);
  const nomEffectif = nom.trim() || NOM_PAR_DEFAUT;

  const loadout = useMemo(() => construireLoadout(nomEffectif, build, "", "", auteur ?? ""), [nomEffectif, build, auteur]);
  const fiche = useMemo(() => construireFiche(loadout, db), [loadout, db]);

  function exporterJson() {
    const { contenu, nomFichier } = serialiserUnLoadout(loadout);
    telechargerFichierTexte(contenu, nomFichier);
  }

  return (
    // FR : ⚠️ CHANGÉ (30/12/2026, ergonomie lot C3, C3-3) - le « ? » du bloc ouvre le lexique « Load-out ».
    // EN: the block's "?" opens the "Load-out" glossary entry, with no other block change.
    <BlocRepliable id="sauvegarde" {...useBlocRepliable("sauvegarde")} aide={{ lexique: "load-out" }}>
      {/* FR : CHANGÉ (22/11/2026, chantier draft-encarts-equerres, TODO §30) - le <details>/cadre pilier-carte est remplacé par le composant BlocRepliable du pack v14 : encart à équerres, 4 états, un seul bloc actif à la fois (spec SPEC-ENCARTS-EQUERRES-2026-11-22 ; design : ENCARTS-BLOCS.md fait foi). Le titre est rendu PAR le composant ; le contenu ci-dessous est inchangé.
      EN: the old <details> card is replaced by the v14 pack BlocRepliable (bracket encart); content unchanged. */}
      <p style={{ fontSize: "0.75rem", color: "var(--fa-texte-2)", margin: "0 0 0.6rem" }}>
      {/* ⚠️ CHANGÉ (12/12/2026, ergonomie lot A, A1) : vouvoiement — « tu/tes/ton » → « vous/vos/votre » dans le texte visible. EN: vouvoiement. */}
        Enregistrez le build affiché dans Mon Build parmi vos Load-outs, ou partagez-le sans l'enregistrer.
      </p>

      <div data-sauvegarde="" style={{ display: "flex", alignItems: "center", gap: "0.6rem", flexWrap: "wrap", marginBottom: "0.4rem" }}>
        {/* FR : ⚠️ CHANGÉ (pack v19) - bouton charte « Enregistrer le build… » (`actions.enregistrer-le-build`) ;
        `data-enregistrer-build` est conservé (tests et câblage). / EN: charter "Save build" button (v19 pack). */}
        <BoutonAction
          id="actions.enregistrer-le-build"
          libelle="Enregistrer le build…"
          hauteur="2.5rem"
          onClick={() => {
            setDernierEnregistre(null);
            setSaisieOuverte(true);
          }}
          donnees={{ "enregistrer-build": true }}
        />
        <span style={{ fontSize: "0.75rem", color: "#9a968a" }}>Pour le retrouver, le charger ou l'équiper plus tard (onglet Load-outs).</span>
      </div>
      {dernierEnregistre && (
        // FR : ⚠️ CHANGÉ (07/10/2026, v0.3.11) - le bouton texte « Ouvrir l'onglet Load-outs » est remplacé par le BOUTON STYLISÉ du sélecteur (« Load-outs »), à 28 px de haut (demande de l'utilisateur). Même libellé accessible. / EN: ⚠️ CHANGED - the text button is replaced by the stylised selector button, 28 px high.
        <div role="status" data-confirmation-sauvegarde="" style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: "0.3rem 0.7rem", fontSize: "0.75rem", color: "#7fd88f", margin: "0.4rem 0 0" }}>
          {/* ⚠️ CHANGÉ (12/12/2026, ergonomie lot A, A1) : vouvoiement — « tu/tes/ton » → « vous/vos/votre » dans le texte visible. EN: vouvoiement. */}
          <span>✅ « {dernierEnregistre} » est enregistré dans vos Load-outs.</span>
          {onVoirLoadouts && <BoutonVue vue="loadouts" libelle="Ouvrir l'onglet Load-outs" hauteur="28px" onClick={onVoirLoadouts} />}
        </div>
      )}

      <div style={{ borderTop: "1px solid #2a2e38", margin: "0.7rem 0 0.6rem" }} />
      <div style={{ fontSize: "0.8rem", fontWeight: 600, marginBottom: "0.4rem" }}>Partage, sans enregistrer</div>
      <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.8rem", marginBottom: "0.75rem", flexWrap: "wrap" }}>
        Nom du build
        <input
          type="text"
          value={nom}
          onChange={(e) => setNom(e.target.value)}
          placeholder={NOM_PAR_DEFAUT}
          maxLength={80}
          style={{ flex: "1 1 220px", maxWidth: 360, fontSize: "0.8rem" }}
        />
      </label>
      <BarrePartage fiche={fiche} onExporterJson={exporterJson} />
      {saisieOuverte && (
        <EnregistrerBuild
          build={build}
          auteur={auteur}
          avecPerksSimules={avecPerksSimules}
          nomInitial={nom.trim()}
          onEnregistre={(nomEnregistre) => {
            setSaisieOuverte(false);
            setDernierEnregistre(nomEnregistre);
          }}
          onAnnuler={() => setSaisieOuverte(false)}
        />
      )}
    </BlocRepliable>
  );
}
