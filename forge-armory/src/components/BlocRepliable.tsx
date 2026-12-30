// FR : ⚠️f AJOUT (22/11/2026, chantier draft-encarts-equerres, TODO §30) - CÂBLAGE DANS L'APPLI du composant « encart à équerres » LIVRÉ PAR L'UTILISATEUR dans le pack v14 (archive de référence : `ressources-installateur/forge-armory/app-assets/composants/BlocRepliable.tsx/.css` — JAMAIS MODIFIÉE ; spec design : `ENCARTS-BLOCS.md`, qui FAIT FOI). Adaptations d'intégration uniquement, sans toucher au design :
//   1. `urlVisuel` (catalogue applicatif) au lieu du `forgeAsset` du pack ; 2. hauteur de titre FLUIDE par défaut (option B validée : `--titre-h` piloté par le CSS de l'appli — aucun débordement mobile, cf. BlocRepliable.css) ; 3. `ref` transmise (l'onglet Inventaire défile vers son bloc) ; 4. CONTEXTE partagé : un seul bloc actif à la fois au niveau de la page (règle d'ENCARTS-BLOCS.md), fourni par `BlocsRepliablesProvider` (DashboardPage).
// EN: app-side wiring of the user's v14 pack component (design untouched): app catalogue, fluid title height (option B), forwarded ref, page-level context enforcing ONE active block at a time.
import { createContext, forwardRef, useCallback, useContext, useState, type CSSProperties, type ReactNode } from "react";
import { urlVisuel } from "../lib/visuelsForge";
import { useAide, type CibleAide } from "./AideContexte";
import "./BlocRepliable.css";
// FR : ⚠️ CHANGÉ (30/12/2026, ergonomie lot C3, C3-3) - branche le bouton « ? » du bloc au contexte d'aide existant. / EN: wires the block's "?" button to the existing help context.

/** FR : les 7 blocs du pack (voir manifest.json, famille « blocs-repliables »). / EN: the pack's 7 block ids. */
// FR : ⚠️ CHANGÉ (15/12/2026, lot B, B5.2) : + "connexion-compte" (nouvel id, l'ancien "connexion" RESTE dans la liste — ni renommé ni réutilisé, Article X). / EN: + "connexion-compte" (new id; the old "connexion" STAYS in the list — not renamed, not reused, Article X).
export const BLOCS_REPLIABLES = ["connexion", "connexion-compte", "mon-build", "inventaire", "manifest", "trouver-objet", "doctrine", "artefact", "sauvegarde", "contexte", "pilier-1", "pilier-2", "pilier-3", "pilier-4", "pilier-5"] as const;   // ⚠️ CHANGÉ (27/12/2026, ergonomie lot C2, C2-6c2) : + "trouver-objet" ; "manifest" et "inventaire" RESTENT dans la liste (ni renommés ni réutilisés, Article X). ⚠️ CHANGÉ (28/12/2026, ergonomie lot C2, C2-13) : + les SIX blocs du score, AJOUTÉS À LA FIN (aucun id existant renommé ni retiré, Article X). / EN: + "trouver-objet"; "manifest"/"inventaire" STAY; + the six score blocks APPENDED (Article X).
export type BlocId = (typeof BLOCS_REPLIABLES)[number];

// FR : ⚠️ AJOUT (28/12/2026, ergonomie lot C2, C2-13) - les six blocs du score, repliés au départ (décision d'Ory du 28/12/2026). / EN: the six score blocks, folded by default (Ory's decision, 28/12/2026).
export const BLOCS_SCORE: readonly BlocId[] = ["contexte", "pilier-1", "pilier-2", "pilier-3", "pilier-4", "pilier-5"];

// FR : ⚠️ AJOUT (12/12/2026, ergonomie lot A, A8) - VRAIS NOMS des blocs pour les lecteurs d'écran (libellés repris des titres des images SVG du pack, `public/assets/blocs-repliables/titre-*-deplie.svg`) ; le `Record<BlocId, string>` garantit à la compilation qu'aucun bloc n'est oublié. / EN: real block NAMES for screen readers (labels from the pack's SVG titles); `Record<BlocId, string>` guarantees at compile time that no block is forgotten.
const LIBELLES_BLOCS: Record<BlocId, string> = {
  connexion: "Connexion à Bungie",
  "connexion-compte": "Connexion",   // ⚠️ AJOUT (15/12/2026, lot B, B5.2) : rubrique Connexion de l'espace Compte (visuel `blocs-repliables.connexion-compte.*` au catalogue). / EN: Connection section of the Account space.
  "mon-build": "Mon Build",
  inventaire: "Mon Inventaire",
  manifest: "Recherche dans le Manifest",   // ⚠️ CHANGÉ (27/12/2026, C2-6c2) : id conservé (Article X) mais plus utilisé par le Build Analyzer ; le bloc actif est « Trouver un objet ». / EN: id kept (Article X) but no longer used by the Build Analyzer.
  "trouver-objet": "Trouver un objet",   // ⚠️ AJOUT (27/12/2026, ergonomie lot C2, C2-6c2). / EN: ⚠️ ADDED.
  doctrine: "Doctrine et Élément",
  artefact: "Artefact",
  sauvegarde: "Sauvegarde et partage du build",
  // ⚠️ AJOUT (28/12/2026, ergonomie lot C2, C2-13) : libellés des six blocs du score (titres dessinés `blocs-repliables.{contexte,pilier-N}.*`). / EN: labels of the six score blocks.
  contexte: "0. Contexte du build",
  "pilier-1": "1. Doctrine élémentaire",
  "pilier-2": "2. Armes et Armures",
  "pilier-3": "3. Artefact",
  "pilier-4": "4. Effets du Build",
  "pilier-5": "5. Statistiques",
};

type Props = {
  id: BlocId;
  ouvert: boolean;
  /** FR : un seul bloc actif à la fois : équerres cyan lumineuses. / EN: one active block at a time: glowing cyan brackets. */
  actif?: boolean;
  onBasculer: () => void;
  /** FR : appelé quand l'utilisateur interagit avec le contenu (clic, focus) : rend le bloc actif. / EN: content interaction marks the block active. */
  onActiver?: () => void;
  /** FR : hauteur d'affichage du titre en px (par défaut : FLUIDE — pilotée par le CSS de l'appli, option B). / EN: title height in px (default: fluid, CSS-driven). */
  hauteurTitre?: number;
  /** FR : ⚠️ AJOUT (28/12/2026, ergonomie lot C2, C2-13) - contenu rendu À DROITE du titre, sur la même ligne et HORS du bouton (ex. la note « 100/100 » d'un pilier) ; visible replié comme déplié. Sans `aDroite`, le rendu est IDENTIQUE à avant. / EN: content rendered to the RIGHT of the title, on the same line and OUTSIDE the button; visible folded or not. Without it, rendering is identical. */
  aDroite?: ReactNode;
  /** FR : ⚠️ AJOUT (30/12/2026, ergonomie lot C3, C3-3) - cible ouverte par le bouton « ? », hors du bouton titre ; absent, le rendu reste strictement identique. / EN: target opened by the "?" button, outside the title button; when absent, rendering stays strictly identical. */
  aide?: CibleAide;
  children: ReactNode;
};

/** FR : ⚠️f AJOUT (intégration) - version avec `ref` du composant du pack (l'onglet Inventaire défile vers son bloc via une ref d'ancre). / EN: ref-forwarding wrapper of the pack's component. */
export const BlocRepliable = forwardRef<HTMLElement, Props>(function BlocRepliable(
  { id, ouvert, actif = false, onBasculer, onActiver, hauteurTitre, aDroite, aide, children },
  ref
) {
  // FR : ⚠️ AJOUT (30/12/2026, ergonomie lot C3, C3-3) - `useAide` est sans effet hors de son fournisseur (tests isolés). / EN: `useAide` is a no-op outside its provider (isolated tests).
  const { ouvrir } = useAide();
  const titre = urlVisuel(`blocs-repliables.${id}.${ouvert ? "deplie" : "replie"}`);
  if (!titre) return null;
  const corpsId = `bloc-corps-${id}`;
  const classes = ["bloc", ouvert && "bloc--ouvert", ouvert && actif && "bloc--actif"].filter(Boolean).join(" ");

  return (
    <section
      className={classes}
      ref={ref}
      style={hauteurTitre !== undefined ? ({ ["--titre-h"]: `${hauteurTitre}px` } as CSSProperties) : undefined}
      data-bloc-repliable={id}
    >
      <div className="bloc__cadre" aria-hidden="true">
        {(["argent", "cyan"] as const).map((c) => (
          <div key={c} className={`bloc__eq bloc__eq--${c}`}>
            {["hd-h", "hd-v", "bg-h", "bg-v", "bd-h", "bd-v"].map((k) => (
              <i key={k} className={`${k.endsWith("h") ? "h" : "v"} ${k}`} />
            ))}
          </div>
        ))}
      </div>

      {/* FR : ⚠️ CHANGÉ (30/12/2026, ergonomie lot C3, C3-3) - avec `aide`, le « ? » suit le titre et précède `aDroite` ; sans `aide`, les deux branches historiques sont conservées à l'identique. / EN: with `aide`, "?" follows the title and precedes `aDroite`; without `aide`, both historical branches remain identical. */}
      {aide !== undefined ? (
        <div className={aDroite !== undefined ? "bloc__entete bloc__entete--avec-droite" : "bloc__entete bloc__entete--avec-aide"}>
          <button type="button" className="bloc__titre" aria-expanded={ouvert} aria-controls={corpsId} onClick={onBasculer} style={{ minHeight: "1.5rem", minWidth: "1.5rem", display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
            <img src={titre} alt={LIBELLES_BLOCS[id]} draggable={false} />
          </button>
          <button type="button" className="bloc__aide" aria-label={`Aide : ${LIBELLES_BLOCS[id]}`} data-aide-bloc={id} onClick={() => ouvrir(aide)}>?</button>
          {aDroite !== undefined && <span className="bloc__a-droite" data-a-droite="">{aDroite}</span>}
        </div>
      ) : aDroite !== undefined ? (
        <div className="bloc__entete bloc__entete--avec-droite">
          <button type="button" className="bloc__titre" aria-expanded={ouvert} aria-controls={corpsId} onClick={onBasculer} style={{ minHeight: "1.5rem", minWidth: "1.5rem", display: "inline-flex", alignItems: "center", justifyContent: "center" }}>  {/* ⚠️ CHANGÉ (12/12/2026, lot A, A11.3 revue) : cible 24 px. */}
            <img src={titre} alt={LIBELLES_BLOCS[id]} draggable={false} />
          </button>
          <span className="bloc__a-droite" data-a-droite="">{aDroite}</span>
        </div>
      ) : (
      <button type="button" className="bloc__titre" aria-expanded={ouvert} aria-controls={corpsId} onClick={onBasculer} style={{ minHeight: "1.5rem", minWidth: "1.5rem", display: "inline-flex", alignItems: "center", justifyContent: "center" }}>  {/* ⚠️ CHANGÉ (12/12/2026, lot A, A11.3 revue) : cible 24 px. */}
        <img src={titre} alt={LIBELLES_BLOCS[id]} draggable={false} />
      </button>
      )}

      <div className="bloc__corps" id={corpsId} role="region" aria-label={LIBELLES_BLOCS[id]}
           onPointerDownCapture={onActiver} onFocusCapture={onActiver}
           {...(ouvert ? {} : { inert: true })}>   {/* ⚠️ CHANGÉ (28/12/2026, ergonomie lot C2, C2-13) : `inert: true` au lieu de `inert: ""` — React 19 avertissait en console (« empty string for a boolean attribute ») dès qu'un bloc est replié, et les six blocs du score démarrent repliés (alerte « aucune erreur console » des séries UI). Même attribut rendu. / EN: `inert: true` instead of `inert: ""` — React 19 warned in the console as soon as a block is folded, and the six score blocks start folded. Same rendered attribute. */}
        <div className="bloc__contenu">
          <div className="bloc__contenu-int">{children}</div>
        </div>
      </div>
    </section>
  );
});

/** FR : l'état des blocs, partagé au niveau de la page. / EN: page-level block state. */
interface EtatBlocs {
  ouverts: ReadonlySet<BlocId>;
  actif: BlocId | null;
  basculer: (id: BlocId) => void;
  activer: (id: BlocId) => void;
  /** FR : ⚠️ AJOUT (28/12/2026, ergonomie lot C2, C2-13) - ouvre le bloc SANS le refermer s'il est déjà ouvert (utile pour « ouvrir puis défiler » depuis le panneau Score) ; rend le bloc actif. / EN: open the block WITHOUT closing it if already open (for "open then scroll" from the Score panel); makes it active. */
  ouvrir: (id: BlocId) => void;
  /** FR : ⚠️ AJOUT (28/12/2026, ergonomie lot C2, C2-13) - replie tous les ids donnés. / EN: fold all the given ids. */
  replierTout: (ids: readonly BlocId[]) => void;
  /** FR : ⚠️ AJOUT (28/12/2026, ergonomie lot C2, C2-13) - déplie tous les ids donnés. / EN: unfold all the given ids. */
  deplierTout: (ids: readonly BlocId[]) => void;
}
const ContexteBlocs = createContext<EtatBlocs | null>(null);

/** FR : ⚠️f AJOUT (intégration, même logique que le pack) - état : plusieurs blocs ouverts, UN SEUL actif. Ouvrir un bloc l'active ; fermer le bloc actif n'en laisse aucun. / EN: pack's hook logic, unchanged. */
export function useBlocsRepliables(ouvertsAuDepart: BlocId[] = [], actifAuDepart: BlocId | null = null) {
  const [ouverts, setOuverts] = useState<Set<BlocId>>(new Set(ouvertsAuDepart));
  const [actif, setActif] = useState<BlocId | null>(actifAuDepart);

  const basculer = useCallback((id: BlocId) => {
    setOuverts((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
        setActif((a) => (a === id ? null : a));
      } else {
        next.add(id);
        setActif(id);
      }
      return next;
    });
  }, []);

  // ⚠️ AJOUT (28/12/2026, ergonomie lot C2, C2-13) : ouvrir / replierTout / deplierTout. / EN: open / replierTout / deplierTout.
  const ouvrir = useCallback((id: BlocId) => {
    setOuverts((prev) => (prev.has(id) ? prev : new Set(prev).add(id)));
    setActif(id);
  }, []);
  const replierTout = useCallback((ids: readonly BlocId[]) => {
    setOuverts((prev) => {
      const next = new Set(prev);
      ids.forEach((id) => next.delete(id));
      return next;
    });
    setActif((a) => (a !== null && ids.includes(a) ? null : a));
  }, []);
  const deplierTout = useCallback((ids: readonly BlocId[]) => {
    setOuverts((prev) => {
      const next = new Set(prev);
      ids.forEach((id) => next.add(id));
      return next;
    });
  }, []);

  return { ouverts, actif, basculer, activer: setActif, ouvrir, replierTout, deplierTout };
}

/** FR : le fournisseur de contexte de la page : tous les blocs OUVERTS au départ SAUF les six blocs du score (décision d'Ory du 28/12/2026, C2-13 : repliés au départ — le panneau Score montre déjà leurs notes), AUCUN actif (les équerres cyan n'apparaissent qu'à l'interaction, règle d'ENCARTS-BLOCS.md). / EN: page provider: all blocks open initially EXCEPT the six score blocks (Ory's decision: folded by default), none active until interaction. */
export function BlocsRepliablesProvider({ children }: { children: ReactNode }) {
  const ouvertsAuDepart = BLOCS_REPLIABLES.filter((id) => !BLOCS_SCORE.includes(id));
  const { ouverts, actif, basculer, activer, ouvrir, replierTout, deplierTout } = useBlocsRepliables(ouvertsAuDepart, null);
  return <ContexteBlocs.Provider value={{ ouverts, actif, basculer, activer, ouvrir, replierTout, deplierTout }}>{children}</ContexteBlocs.Provider>;
}

/** FR : ⚠️ AJOUT (28/12/2026, ergonomie lot C2, C2-13) - accès à l'état brut (ouverts + actions) pour la page (bouton « Tout replier », ouverture depuis le panneau Score). / EN: raw state access (ouverts + actions) for the page ("Fold all" button, opening from the Score panel). */
export function useEtatBlocsRepliables(): EtatBlocs {
  const etat = useContext(ContexteBlocs);
  if (!etat) throw new Error("useEtatBlocsRepliables : aucun BlocsRepliablesProvider au-dessus");
  return etat;
}

/** FR : ce qu'un bloc consomme : ouvert ? actif ? + ses rappels. / EN: what a block consumes. */
export function useBlocRepliable(id: BlocId) {
  const etat = useContext(ContexteBlocs);
  if (!etat) throw new Error("useBlocRepliable : aucun BlocsRepliablesProvider au-dessus");
  return {
    ouvert: etat.ouverts.has(id),
    actif: etat.actif === id,
    onBasculer: () => etat.basculer(id),
    onActiver: () => etat.activer(id),
  };
}
