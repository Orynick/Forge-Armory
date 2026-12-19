// FR : ⚠️ AJOUT (01/10/2026, v0.3.0) - fenêtre affichée par « Équiper en jeu » quand le
// personnage ne peut pas être déterminé tout seul (demande de l'utilisateur) : elle EXPLIQUE
// la situation et invite à choisir le personnage. Trois situations (voir
// lib/loadouts/classePersonnage.ts) : build sans classe, plusieurs personnages de la classe
// du build, ou aucun personnage de cette classe sur le compte.
// EN: ⚠️ ADDED - window shown when "Equip in game" cannot pick the character by itself.

import IconeClasse from "./icones/IconeClasse";
import Modale from "./Modale";
import BoutonEquerre from "./charte/BoutonEquerre";   // ⚠️ AJOUT (16/12/2026, lot B, B11-loadouts) : boutons texte en BoutonEquerre (règle 2). / EN: text buttons as BoutonEquerre (rule 2).
import { CibleEquipement, NOMS_CLASSE, PersonnageCompte, classeDepuisNom } from "../lib/loadouts/classePersonnage";

interface Props {
  nomBuild: string;
  /** FR : toujours une des trois situations qui demandent une fenêtre (jamais « direct »). / EN: never "direct". */
  cible: Exclude<CibleEquipement, { cas: "direct" }>;
  onChoisir: (personnage: PersonnageCompte) => void;
  onFermer: () => void;
}

export default function ChoixPersonnageEquipement({ nomBuild, cible, onChoisir, onFermer }: Props) {
  const explication =
    cible.cas === "sans-classe"
      ? `« ${nomBuild} » ne mentionne aucune classe de personnage : il a été enregistré sans classe choisie. Choisissez le personnage sur lequel l'équiper.`
      : cible.cas === "plusieurs"
        ? `« ${nomBuild} » est un build ${NOMS_CLASSE[cible.classe]}, et vous avez plusieurs personnages ${NOMS_CLASSE[cible.classe]}. Choisissez celui sur lequel l'équiper.`
        : `« ${nomBuild} » est un build ${NOMS_CLASSE[cible.classe]}, mais ce compte n'a aucun personnage ${NOMS_CLASSE[cible.classe]}. L'armure est propre à chaque classe : rien n'a été équipé.`;
  const candidats = cible.cas === "aucun" ? [] : cible.candidats;

  return (
    <Modale titre={cible.cas === "aucun" ? "Aucun personnage pour ce build" : "Choisir le personnage"} onFermer={onFermer} largeur={420} fermerSurFond>
      <p style={{ fontSize: "0.78rem", color: "var(--fa-texte-2)", margin: "0 0 0.8rem" }}>{explication}</p>
      <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem" }}>
        {candidats.map((p) => {
          const classe = classeDepuisNom(p.classe);
          return (
            <button
              key={p.characterId}
              type="button"
              onClick={() => onChoisir(p)}
              className="fa-encart fa-carte"   /* ⚠️ CHANGÉ (16/12/2026, lot B, B11-loadouts) : carte à équerres (même aspect que les cartes de Doctrine) ; PAS de « selectionnee » (un clic ouvre la confirmation dorée « Équiper en jeu », seule étape qui écrit dans le jeu) ; padding/fontSize/minHeight retirés (gérés par la charte), placement gardé. / EN: bracket card; no "selectionnee" (click opens the gold confirm). */
              style={{ display: "flex", alignItems: "center", gap: "0.6rem", width: "100%", textAlign: "left", border: 0, background: undefined, fontFamily: "inherit", cursor: "pointer" }}
            >
              {classe && <IconeClasse classe={classe} taille={22} />}
              <span>{p.classe}</span>
              <span style={{ marginLeft: "auto", fontSize: "0.75rem", opacity: 0.72 }}>lumière {p.lumiere}</span>
            </button>
          );
        })}
      </div>
      <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "0.9rem" }}>
        <BoutonEquerre onClick={onFermer}>   {/* ⚠️ CHANGÉ (16/12/2026, lot B, B11-loadouts, règle 2) : bouton texte → BoutonEquerre standard. / EN: text button → standard BoutonEquerre. */}
          {cible.cas === "aucun" ? "Fermer" : "Annuler"}
        </BoutonEquerre>
      </div>
    </Modale>
  );
}
