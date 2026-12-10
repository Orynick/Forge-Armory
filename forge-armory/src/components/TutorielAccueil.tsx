// FR : ⚠️ AJOUT (chantier draft-tutoriel-accueil) - TUTORIEL D'ACCUEIL : petit
// diaporama (4 étapes) affiché AU LANCEMENT tant que la marque `d2ba.tutorielAccueil.vu`
// est absente (voir lib/tutorielAccueil.ts). Même habillage que la modale
// (fond assombri, boîte centrée) mais z-index 1200, au-dessus de tout. Bouton
// « Passer le tutoriel » TOUJOURS visible (demande utilisateur : on peut zapper
// si on connaît déjà) ; Échap ferme aussi. Toute fermeture (passer, Échap,
// « C'est parti ! ») pose la marque : le tutoriel ne revient plus. Accessibilité :
// rôle dialog, libellé, focus posé sur la boîte au montage, étapes annoncées
// (`aria-live`). Attributs `data-*` pour les tests.
// EN: onboarding tutorial: a small 4-step slideshow shown AT LAUNCH while the
// `d2ba.tutorielAccueil.vu` flag is absent. A "Skip" button is always visible;
// Escape also closes. Any closing path sets the flag.

import { ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { marquerTutorielAccueilVu, tutorielAccueilVu } from "../lib/tutorielAccueil";

interface Etape {
  titre: string;
  corps: ReactNode;
}

// FR : contenu des 4 étapes, rédigé d'après ce que fait réellement l'appli
// (bloc Connexion, 5 piliers de src/data/piliers.ts, 4 vues de SelecteurVues).
// EN: the 4 steps, written from what the app actually does.
const ETAPES: Etape[] = [
  {
    titre: "Bienvenue dans Forge Armory",
    corps: (
      <>
        <p style={{ margin: "0 0 0.5rem" }}>
          Forge Armory est un <strong>analyseur de builds Destiny 2</strong> : à partir de vos données
          Bungie.net, il attribue à votre build un <strong>score sur 5 piliers</strong>.
        </p>
        <p style={{ margin: 0 }}>
          Rien n'est modifié dans le jeu sans une action explicite de votre part (« Appliquer en jeu »,
          « Transférer vers »).
        </p>
      </>
    ),
  },
  {
    titre: "Connectez votre compte Bungie.net",
    corps: (
      <>
        <p style={{ margin: "0 0 0.5rem" }}>
          Le bloc <strong>« Connexion »</strong> en haut de page est le point de départ : cliquez sur{" "}
          <strong>« Connexion Bungie.net »</strong>, autorisez l'application sur bungie.net, puis revenez ici.
        </p>
        <p style={{ margin: 0 }}>
          Vos données sont lues <strong>en lecture seule</strong> et restent sur votre machine.
        </p>
      </>
    ),
  },
  {
    titre: "Le score sur 5 piliers",
    corps: (
      <>
        <p style={{ margin: "0 0 0.4rem" }}>Le Build Analyzer note votre build sur :</p>
        <ul>
          <li><strong>Doctrine élémentaire</strong> — cohérence entre l'élément de la sous-classe et la doctrine</li>
          <li><strong>Armes et Armures</strong> — cohérence de l'équipement</li>
          <li><strong>Artefact</strong> — perks de l'artefact saisonnier</li>
          <li><strong>Effets du Build</strong> — les verbes élémentaires actifs</li>
          <li><strong>Statistiques</strong> — les six statistiques du build</li>
        </ul>
        <p style={{ margin: "0.5rem 0 0" }}>Le score global agrège les cinq piliers.</p>
      </>
    ),
  },
  {
    titre: "Quatre vues pour tout faire",
    corps: (
      <>
        <ul>
          <li><strong>Build Analyzer</strong> — votre build et son score</li>
          <li><strong>Load-outs</strong> — enregistrer, charger et partager vos loadouts</li>
          <li><strong>Forge</strong> — simuler perks et mods sans toucher au jeu</li>
          <li><strong>Legendarium</strong> — les livres de lore de Destiny 2</li>
        </ul>
        <p style={{ margin: "0.5rem 0 0" }}>
          Ce tutoriel ne s'affiche qu'au premier lancement — le bouton <strong>« Passer »</strong> le zappera
          à tout moment.
        </p>
      </>
    ),
  },
];

export default function TutorielAccueil() {
  // FR : lecture synchrone au montage (pas d'effet) : pas de flash d'un rendu
  // sans tutoriel. Si le stockage est indisponible, `tutorielAccueilVu()` renvoie
  // faux et le tutoriel s'affiche (il reviendra au prochain lancement).
  // EN: synchronous read on mount (no effect): no flash of a tutorial-less render.
  const [vu, setVu] = useState<boolean>(() => tutorielAccueilVu());
  const [etape, setEtape] = useState(0);
  const refBoite = useRef<HTMLDivElement>(null);
  const derniere = etape === ETAPES.length - 1;

  const fermer = useCallback(() => {
    marquerTutorielAccueilVu();
    setVu(true);
  }, []);

  useEffect(() => {
    if (vu) return;
    const surTouche = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") fermer();
    };
    window.addEventListener("keydown", surTouche);
    refBoite.current?.focus();
    return () => window.removeEventListener("keydown", surTouche);
  }, [vu, fermer]);

  if (vu) return null;

  const { titre, corps } = ETAPES[etape];

  return (
    <div className="tutoriel-accueil__fond" data-tutoriel-accueil="">
      <div
        ref={refBoite}
        role="dialog"
        aria-modal="true"
        aria-label="Tutoriel de présentation de Forge Armory"
        tabIndex={-1}
        className="tutoriel-accueil__boite"
        data-etape={etape + 1}
        data-nb-etapes={ETAPES.length}
      >
        <div className="tutoriel-accueil__entete">
          <strong style={{ fontSize: "0.95rem" }} data-etape-titre="">{titre}</strong>
          <span className="tutoriel-accueil__etape" aria-hidden="true">
            {etape + 1} / {ETAPES.length}
          </span>
        </div>
        <div className="tutoriel-accueil__corps" aria-live="polite">
          {corps}
        </div>
        <div className="tutoriel-accueil__pied">
          <button type="button" className="tutoriel-bouton tutoriel-bouton--passer" data-bouton-passer="" onClick={fermer}>
            Passer le tutoriel
          </button>
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
            <div className="tutoriel-accueil__points" data-progression="">
              {ETAPES.map((e, i) => (
                <span
                  key={i}
                  className="tutoriel-accueil__point"
                  data-actif={i === etape}
                  title={`Étape ${i + 1} : ${e.titre}`}
                />
              ))}
            </div>
            <button
              type="button"
              className="tutoriel-bouton"
              data-bouton-precedent=""
              disabled={etape === 0}
              onClick={() => setEtape((e) => Math.max(0, e - 1))}
            >
              Précédent
            </button>
            <button
              type="button"
              className="tutoriel-bouton tutoriel-bouton--primaire"
              data-bouton-suivant=""
              onClick={() => (derniere ? fermer() : setEtape((e) => e + 1))}
            >
              {derniere ? "C'est parti !" : "Suivant"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
