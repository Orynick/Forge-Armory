// FR : ⚠️ AJOUT (19/12/2026, ergonomie lot C1, sous-lot C1-1) - INFOBULLE DE PERK, composant UNIQUE pour toute l'appli (spec C1 §2.1, maquette validée `apercus/infobulles-groupes-1-et-2.png` « option 1 »). Remplace l'infobulle du navigateur (`title`) sur les perks : s'ouvre au SURVOL après 300 ms (reste ouverte tant que la souris est sur le perk OU sur la bulle — on peut y cliquer les liens Clarity —, se ferme 150 ms après les avoir quittés), au FOCUS CLAVIER aussitôt (fermeture à la perte du focus), et au DOIGT par un petit « i » de 24 × 24 px dans le coin bas-droit du perk (SEULEMENT sur écran tactile, `@media (hover: none)` — décision d'Ory du 19/12/2026, Clarify n° 3 ; toucher ailleurs ferme). UNE SEULE bulle ouverte dans toute l'appli. Échap ferme la bulle SEULEMENT : écouteur en phase de CAPTURE sur `document`, propagation arrêtée, seulement quand elle est ouverte — elle intercepte la touche AVANT `useDialogueClavier` (pile de fenêtres du lot A), qui ne voit donc pas le premier Échap. Le clic sur le perk GARDE son rôle actuel (la bulle n'en a aucun). Position : sous le perk, alignée à gauche, au-dessus s'il manque la place, jamais hors écran (marge 8 px), largeur `min(360px, 100vw − 16px)`, rendue dans `document.body` (portail) au-dessus des fenêtres (z-index 1200 > Modale 1100). Accessibilité : `role="tooltip"` + `id`, `aria-describedby` sur le déclencheur quand elle est ouverte, `tabIndex={0}` sur une puce qui n'est pas un bouton. CONTENU : soit un contenu standard « perk » (`perk` : nom, mention cyan facultative, description, version améliorée, hash Clarity, aperçu de stats), soit un contenu texte simple (`texte`, pour le résumé de pièce en C1-2). Un élément DÉSACTIVÉ garde son `title` et n'a PAS de bulle (spec §2.1 — aucun cas dans les endroits 1-2 de C1-1).
// EN: ⚠️ ADDED (2026-12-19, ergonomics lot C1, sub-lot C1-1) - PERK TOOLTIP, single component for the whole app (spec C1 §2.1, validated mockup "option 1"). Replaces the browser tooltip (`title`) on perks: opens on HOVER after 300 ms (stays open while the mouse is on the perk OR the bubble, closes 150 ms after leaving both), on KEYBOARD FOCUS immediately (closes on blur), and on TOUCH via a small 24 × 24 px "i" at the perk's bottom-right corner (ONLY on touch screens, `@media (hover: none)`; tapping elsewhere closes). ONLY ONE bubble open app-wide. Escape closes the bubble ONLY: capture-phase listener on `document`, propagation stopped, only while open — it intercepts the key BEFORE `useDialogueClavier` (lot A window stack). The perk's click KEEPS its current role. Position: below the perk, left-aligned, above if no room, never off-screen (8 px margin), width `min(360px, 100vw − 16px)`, rendered in `document.body` (portal) above windows (z-index 1200 > Modale 1100). Accessibility: `role="tooltip"` + `id`, `aria-describedby` on the trigger while open, `tabIndex={0}` on a non-button chip. CONTENT: either a standard "perk" content (`perk`) or a simple text content (`texte`, for the piece summary in C1-2). A DISABLED element keeps its `title` and has NO bubble.
import { cloneElement, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type FocusEvent as FocusEventReact, type ReactElement, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { LIEN_DISCORD_CLARITY, LIEN_SITE_CLARITY } from "../lib/clarity/baseClarity";
import { obtenirDescriptionClarity, sAbonnerClarity, versionClarityChargee } from "../lib/clarity/clarity";
import { ceQuiChangeAmelioree } from "../lib/manifest/perksAmeliores";
import { LignesClarity } from "./DescriptionClarity";

/** FR : la version améliorée d'un perk, pour l'infobulle. / EN: a perk's enhanced version, for the tooltip. */
export interface VersionAmelioreeInfobulle {
  hash: number;
  nom: string;
  description: string;
  /** FR : vrai si l'appariement ne repose que sur la position (ligne « probable » affichée). / EN: true when pairing relies on position only ("probable" line shown). */
  incertain?: boolean;
}

/** FR : le contenu standard « perk » de l'infobulle (spec C1 §2.1). / EN: the standard "perk" tooltip content (spec C1 §2.1). */
export interface ContenuPerkInfobulle {
  /** FR : hash du perk de base (clé de la base Clarity). ⚠️ CHANGÉ (20/12/2026, lot C1, C1-3b) : OPTIONNEL — les perks d'artefact (`PerkArtefact` = tier/nom/description) n'ont pas de hash Manifest : sans hash, pas de bloc Clarity (jamais d'encart vide), le contenu standard (titre + « Bungie » + description) s'affiche quand même. Tous les appelants C1-1/C1-2/C1-3a fournissent un hash : comportement inchangé pour eux. / EN: base perk hash (Clarity base key). ⚠️ CHANGED (2026-12-20, lot C1, C1-3b): OPTIONAL — artifact perks have no Manifest hash: without hash, no Clarity block (never an empty card), the standard content (title + "Bungie" + description) still shows. All C1-1/C1-2/C1-3a callers provide a hash: unchanged behavior for them. */
  hash?: number;
  nom: string;
  /** FR : mention courte en cyan à droite du nom, si le contexte en donne une. / EN: short cyan mention right of the name, when the context provides one. */
  mention?: string;
  description?: string | null;
  amelioree?: VersionAmelioreeInfobulle | null;
  /** FR : aperçu de stats (« Si choisi : Portée +10… »), seulement là où il existe aujourd'hui. / EN: stats preview, only where it exists today. */
  apercu?: string | null;
}

interface PropsDeclencheur {
  "aria-describedby"?: string;
  tabIndex?: number;
}

interface PropsInfobullePerk {
  /** FR : l'élément déclencheur (bouton ou puce) — ses gestionnaires (clic…) sont conservés. / EN: the trigger element (button or chip) — its handlers (click…) are preserved. */
  children: ReactElement<PropsDeclencheur>;
  perk?: ContenuPerkInfobulle;
  /** FR : contenu texte simple (résumé de pièce, C1-2) — utilisé si `perk` est absent. / EN: simple text content (piece summary, C1-2) — used when `perk` is absent. */
  texte?: ReactNode;
}

// FR : UNE SEULE bulle ouverte dans toute l'appli : le fermeur de la bulle active, au niveau du module. / EN: ONLY ONE bubble open app-wide: the active bubble's closer, at module level.
let fermeurBulleActive: (() => void) | null = null;

// FR : écran tactile (`@media (hover: none)` — même requête que le CSS du « i ») : les minuteurs de SURVOL n'y ont pas de sens — les événements souris de compatibilité d'un tap (mousemove/mouseout) ne doivent ni ouvrir ni fermer la bulle ; au doigt, la bulle se pilote par le « i », le toucher ailleurs, Échap et la perte du focus (spec §2.1). / EN: touch screen (`@media (hover: none)` — same query as the "i" CSS): hover timers make no sense there — compatibility mouse events of a tap must neither open nor close the bubble; on touch, the bubble is driven by the "i", tapping elsewhere, Escape and blur (spec §2.1).
const estEcranTactile = (): boolean => window.matchMedia("(hover: none)").matches;

// FR : ⚠️ CHANGÉ (19/12/2026, lot C1, C1-1, relecture PR #121) - MODE D'OUVERTURE mémorisé (« souris », « clavier », « doigt ») : la fermeture ne dépend PLUS de l'heuristique `:focus-visible` du navigateur. Règles : ouverte À LA SOURIS → elle se ferme 150 ms après que la souris a quitté le perk ET la bulle, QUEL QUE SOIT le focus (un lien Clarity cliqué dans la bulle, qui garde le focus, ne la bloque plus — bug de la PR #121 : bulle coincée ouverte) ; ouverte AU CLAVIER → seule la perte du focus (ou Échap) la ferme ; ouverte AU DOIGT → le « i » ou un toucher ailleurs la ferme. / EN: ⚠️ CHANGED - open MODE memorized ("mouse", "keyboard", "touch"): closing no longer depends on the browser's `:focus-visible` heuristic. Rules: opened by MOUSE → closes 150 ms after the mouse leaves perk AND bubble, WHATEVER the focus (a clicked Clarity link keeping focus no longer blocks it — PR #121 bug: bubble stuck open); opened by KEYBOARD → only focus loss (or Escape) closes it; opened by TOUCH → the "i" or tapping elsewhere closes it.
type ModeOuverture = "souris" | "clavier" | "doigt";

/** FR : le contenu standard « perk » (ordre fixe de la spec §2.1, sections vides omises). S'abonne à la base Clarity : le bloc apparaît dès qu'elle est chargée. / EN: the standard "perk" content (fixed order of spec §2.1, empty sections omitted). Subscribes to the Clarity base. */
function ContenuPerk({ perk }: { perk: ContenuPerkInfobulle }) {
  const [, setTick] = useState(0);
  useEffect(() => sAbonnerClarity(() => setTick((t) => t + 1)), []);
  // FR : ⚠️ CHANGÉ (20/12/2026, lot C1, C1-3b) : garde `perk.hash !== undefined` — les perks d'artefact n'ont pas de hash Manifest → pas de bloc Clarity (règle : jamais d'encart vide). / EN: ⚠️ CHANGED - guard `perk.hash !== undefined`: artifact perks have no Manifest hash → no Clarity block (rule: never an empty card).
  const descriptionBase = perk.hash !== undefined ? obtenirDescriptionClarity(perk.hash) : undefined;
  const descriptionAmelioree = perk.amelioree ? obtenirDescriptionClarity(perk.amelioree.hash) : null;
  const version = versionClarityChargee();
  const changes = perk.amelioree ? ceQuiChangeAmelioree(perk.description ?? "", perk.amelioree.description) : [];
  return (
    <>
      <p data-infobulle-titre="" className="fa-infobulle__titre">
        <strong>{perk.nom}</strong>
        {perk.mention && <span className="fa-infobulle__mention"> {perk.mention}</span>}
      </p>
      {perk.description && (
        <div data-infobulle-bungie="">
          <p className="fa-infobulle__etiquette">Bungie</p>
          <p className="fa-infobulle__texte">{perk.description}</p>
        </div>
      )}
      {perk.amelioree && (
        <div data-infobulle-amelioree="">
          <p className="fa-infobulle__etiquette">Version améliorée</p>
          {perk.amelioree.incertain && <p className="fa-infobulle__probable">(probable : les données du jeu ne la nomment pas « améliorée », elle est reconnue par sa position)</p>}
          <p className="fa-infobulle__texte">
            {changes.length > 0
              ? changes.join(" ")
              : descriptionBase
                ? "Même texte que la version de base dans le jeu ; les chiffres sont dans Clarity ci-dessous."
                : "Même texte que la version de base dans le jeu."}
          </p>
        </div>
      )}
      {descriptionBase && (
        <div data-infobulle-clarity="">
          <hr className="fa-infobulle__separateur" />
          <p className="fa-infobulle__etiquette">Clarity · recherche communautaire, en anglais</p>
          <LignesClarity description={descriptionBase} />
          {descriptionAmelioree && (
            <>
              <p className="fa-infobulle__etiquette">Version améliorée — Clarity</p>
              <LignesClarity description={descriptionAmelioree} />
            </>
          )}
          {/* FR : ligne de crédit ACTUELLE, texte inchangé (spec §2.1 point 4), avec ses deux liens. / EN: CURRENT credit line, unchanged text (spec §2.1 point 4), with its two links. */}
          <p data-credit-clarity="" className="fa-infobulle__credit">
            Données : <a href={LIEN_SITE_CLARITY} target="_blank" rel="noreferrer">Clarity</a> (recherche communautaire, texte anglais affiché tel quel{version !== null ? `, version ${version}` : ""}) —{" "}
            <a href={LIEN_DISCORD_CLARITY} target="_blank" rel="noreferrer">signaler une erreur sur leur Discord</a>
          </p>
        </div>
      )}
      {perk.apercu && <p data-infobulle-apercu="" className="fa-infobulle__texte">{perk.apercu}</p>}
    </>
  );
}

export default function InfobullePerk({ children, perk, texte }: PropsInfobullePerk) {
  const idReact = useId();
  const idBulle = `infobulle-perk-${idReact.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const [ouverte, setOuverte] = useState(false);
  const [position, setPosition] = useState<{ gauche: number; haut: number } | null>(null);
  const refCadre = useRef<HTMLSpanElement | null>(null);
  const refBulle = useRef<HTMLDivElement | null>(null);
  const refOuverte = useRef(false);
  const refMode = useRef<ModeOuverture | null>(null);
  const minuteurOuverture = useRef<number | null>(null);
  const minuteurFermeture = useRef<number | null>(null);

  const annulerMinuteurs = useCallback(() => {
    if (minuteurOuverture.current !== null) { window.clearTimeout(minuteurOuverture.current); minuteurOuverture.current = null; }
    if (minuteurFermeture.current !== null) { window.clearTimeout(minuteurFermeture.current); minuteurFermeture.current = null; }
  }, []);

  const fermer: () => void = useCallback(() => {
    annulerMinuteurs();
    refOuverte.current = false;
    refMode.current = null;
    setOuverte(false);
    setPosition(null);
    if (fermeurBulleActive === fermer) fermeurBulleActive = null;
  }, [annulerMinuteurs]);

  const ouvrirMaintenant = useCallback((mode: ModeOuverture) => {
    if (minuteurFermeture.current !== null) { window.clearTimeout(minuteurFermeture.current); minuteurFermeture.current = null; }
    fermeurBulleActive?.();   // une seule bulle ouverte : fermer la précédente
    fermeurBulleActive = fermer;
    refOuverte.current = true;
    refMode.current = mode;
    setOuverte(true);
  }, [fermer]);

  const programmerOuverture = useCallback(() => {
    if (estEcranTactile()) return;   // au doigt : c'est le « i » qui ouvre
    if (refOuverte.current || minuteurOuverture.current !== null) return;
    minuteurOuverture.current = window.setTimeout(() => { minuteurOuverture.current = null; ouvrirMaintenant("souris"); }, 300);
  }, [ouvrirMaintenant]);

  const programmerFermeture = useCallback(() => {
    if (estEcranTactile()) return;   // au doigt : pas de fermeture « au survol » (événements souris de compatibilité du tap)
    // FR : ⚠️ CHANGÉ (19/12/2026, lot C1, C1-1, Converge tour n° 2) - annuler D'ABORD le minuteur d'ouverture, AVANT le test du mode : tant que la bulle n'est pas encore ouverte, refMode vaut null et un test du mode en premier sortirait sans annuler le minuteur → la bulle s'ouvrirait 300 ms après l'entrée ALORS QUE la souris a déjà quitté le perk (survol < 300 ms) et resterait coincée ouverte, aucun mouseleave ne viendra la refermer (bug signalé en relecture de la PR #121 ; les tests « survol rapide » et « balayage » de tests/ui/infobulle-perk.py étaient rouges avant ce correctif). / EN: ⚠️ CHANGED - cancel the opening timer FIRST, BEFORE the mode test: while the bubble is not open yet, refMode is null and a mode test first would return without cancelling the timer → the bubble would open 300 ms after entry ALTHOUGH the mouse has already left the perk (hover < 300 ms) and stay stuck open, no mouseleave will come to close it (bug reported in PR #121 review; the "quick hover" and "sweep" tests in tests/ui/infobulle-perk.py were red before this fix).
    if (minuteurOuverture.current !== null) { window.clearTimeout(minuteurOuverture.current); minuteurOuverture.current = null; }
    // FR : seule une bulle ouverte À LA SOURIS se ferme par la souris — quel que soit le focus (un lien cliqué dans la bulle ne la bloque plus). Ouverte au clavier : seule la perte du focus (ou Échap) la ferme ; au doigt : le « i » ou un toucher ailleurs. / EN: only a MOUSE-opened bubble closes on mouse leave, whatever the focus.
    if (refMode.current !== "souris") return;
    if (minuteurFermeture.current !== null) return;
    minuteurFermeture.current = window.setTimeout(() => { minuteurFermeture.current = null; fermer(); }, 150);
  }, [fermer]);

  const surFocus = useCallback((e: FocusEventReact) => {
    const cible = e.target as HTMLElement;
    // FR : le « i » tactile a SA propre bascule (clic) : son focus ne doit pas ouvrir la bulle par le chemin clavier (sinon focus puis clic se neutraliseraient au doigt). / EN: the touch "i" has its own toggle (click): its focus must not open the bubble via the keyboard path.
    if (cible.hasAttribute?.("data-infobulle-i")) return;
    let clavier = true;
    try { clavier = cible.matches(":focus-visible"); } catch { clavier = true; }
    if (!clavier) return;   // focus par clic ou par doigt : n'ouvre pas (le survol ou le « i » suffisent)
    annulerMinuteurs();
    ouvrirMaintenant("clavier");
  }, [annulerMinuteurs, ouvrirMaintenant]);

  const surBlur = useCallback((e: FocusEventReact) => {
    const vers = e.relatedTarget as Node | null;
    if (vers && (refCadre.current?.contains(vers) || refBulle.current?.contains(vers))) return;
    // FR : seule une bulle ouverte AU CLAVIER se ferme à la perte du focus ; ouverte à la souris, elle suit la souris (150 ms après avoir quitté perk et bulle), quel que soit le focus. / EN: only a KEYBOARD-opened bubble closes on blur; a mouse-opened one follows the mouse, whatever the focus.
    if (refMode.current === "clavier") fermer();
  }, [fermer]);

  // FR : bascule du « i » tactile — l'état est lu au POINTERDOWN (avant que le focus ou le clic ne le modifie) : le toucher ouvre ou ferme la bulle, de façon déterministe. / EN: touch "i" toggle — state read at POINTERDOWN (before focus or click could change it): tapping opens or closes the bubble, deterministically.
  const refOuverteAuPointeur = useRef(false);
  const basculer = useCallback(() => {
    if (refOuverteAuPointeur.current) fermer(); else ouvrirMaintenant("doigt");
  }, [fermer, ouvrirMaintenant]);

  // FR : Échap intercepté en phase de CAPTURE (avant `useDialogueClavier`, écouteur en phase de bulle) et toucher/clic ailleurs ferment — SEULEMENT quand la bulle est ouverte. / EN: Escape intercepted in CAPTURE phase (before `useDialogueClavier`) and tap/click elsewhere close — ONLY while open.
  useEffect(() => {
    if (!ouverte) return;
    const surTouche = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      e.stopPropagation();
      fermer();
    };
    const surPointeur = (e: PointerEvent) => {
      const cible = e.target as Node | null;
      if (!cible) return;
      if (refCadre.current?.contains(cible) || refBulle.current?.contains(cible)) return;
      fermer();
    };
    document.addEventListener("keydown", surTouche, true);
    document.addEventListener("pointerdown", surPointeur, true);
    return () => {
      document.removeEventListener("keydown", surTouche, true);
      document.removeEventListener("pointerdown", surPointeur, true);
    };
  }, [ouverte, fermer]);

  // FR : position — sous le perk aligné à gauche, au-dessus s'il manque la place en bas, jamais hors écran (marge 8 px) ; recalculée au défilement et au redimensionnement tant que la bulle est ouverte. / EN: position — below the perk, left-aligned, above if no room below, never off-screen (8 px margin); recomputed on scroll and resize while open.
  useLayoutEffect(() => {
    if (!ouverte) return;
    const maj = () => {
      const declencheur = refCadre.current?.getBoundingClientRect();
      const bulle = refBulle.current;
      if (!declencheur || !bulle) return;
      const marge = 8;
      const largeur = Math.min(360, window.innerWidth - 2 * marge);
      const hauteur = bulle.offsetHeight;
      const gauche = Math.min(Math.max(declencheur.left, marge), Math.max(marge, window.innerWidth - largeur - marge));
      let haut = declencheur.bottom + marge;
      if (haut + hauteur > window.innerHeight - marge) {
        haut = declencheur.top - hauteur - marge;
        if (haut < marge) haut = marge;
      }
      setPosition({ gauche, haut });
    };
    maj();
    window.addEventListener("resize", maj);
    window.addEventListener("scroll", maj, true);
    return () => {
      window.removeEventListener("resize", maj);
      window.removeEventListener("scroll", maj, true);
    };
  }, [ouverte]);

  // FR : à la destruction (fenêtre fermée…), libérer la bulle active et les minuteurs. / EN: on unmount, release the active bubble and timers.
  useEffect(() => () => {
    annulerMinuteurs();
    if (fermeurBulleActive === fermer) fermeurBulleActive = null;
  }, [annulerMinuteurs, fermer]);

  // FR : le déclencheur porte `aria-describedby` vers la bulle quand elle est ouverte ; une puce qui n'est pas un bouton reçoit `tabIndex={0}` (atteignable au Tab). / EN: the trigger carries `aria-describedby` while open; a non-button chip gets `tabIndex={0}`.
  const propsDeclencheur: PropsDeclencheur = {
    "aria-describedby": ouverte ? idBulle : children.props["aria-describedby"],
    ...(typeof children.type === "string" && children.type !== "button" && children.props.tabIndex === undefined ? { tabIndex: 0 } : {}),
  };
  const declencheur = cloneElement(children, propsDeclencheur);

  return (
    <>
      <span
        ref={refCadre}
        className="fa-infobulle-declencheur"
        data-infobulle-declencheur=""
        onMouseEnter={programmerOuverture}
        onMouseLeave={programmerFermeture}
        onFocus={surFocus}
        onBlur={surBlur}
      >
        {declencheur}
        {/* FR : le « i » tactile (24 × 24 px, coin bas-droit) — visible SEULEMENT en `@media (hover: none)` (CSS) ; hors de l'ordre de Tab (le déclencheur ouvre déjà au focus clavier), nommé pour les lecteurs d'écran. / EN: the touch "i" (24 × 24 px, bottom-right corner) — visible ONLY in `@media (hover: none)` (CSS); out of the Tab order (the trigger already opens on keyboard focus), named for screen readers. */}
        <button
          type="button"
          className="fa-infobulle-i"
          data-infobulle-i=""
          tabIndex={-1}
          aria-label={perk ? `Lire la description de ${perk.nom}` : "Lire la description"}
          onPointerDown={() => { refOuverteAuPointeur.current = refOuverte.current; }}
          onClick={basculer}
        >
          i
        </button>
      </span>
      {ouverte && createPortal(
        <div
          ref={refBulle}
          id={idBulle}
          role="tooltip"
          data-infobulle-perk=""
          className="fa-encart fa-infobulle"
          style={{ left: position?.gauche ?? 0, top: position?.haut ?? 0, visibility: position ? "visible" : "hidden" }}
          onMouseEnter={() => { if (minuteurFermeture.current !== null) { window.clearTimeout(minuteurFermeture.current); minuteurFermeture.current = null; } }}
          onMouseLeave={programmerFermeture}
        >
          {perk ? <ContenuPerk perk={perk} /> : texte}
        </div>,
        document.body
      )}
    </>
  );
}
