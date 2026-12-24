// FR : ⚠️ AJOUT (12/12/2026, ergonomie lot A, A8) - hook CLAVIER des fenêtres modales : pile de dialogues au niveau du module (seule la fenêtre du DESSUS réagit), Échap ferme, Tab/Shift+Tab tournent parmi les éléments focusables VISIBLES de la fenêtre, le focus est posé sur le conteneur à l'ouverture (jamais sur un bouton : évite d'activer « Appliquer » ou « Supprimer » par un Entrée réflexe) et rendu à l'élément d'avant à la fermeture. Les fonctions de la pile et du calcul du focus suivant sont PURES et exportées pour les tests (Node sans DOM : tests/logique/dialogue-clavier.test.ts) ; le comportement réel est testé par tests/ui/dialogue-clavier.py.
// EN: keyboard hook for modal windows: module-level dialog stack (only the top one reacts), Escape closes, Tab/Shift+Tab cycle through the window's VISIBLE focusable elements, focus is set on the container at open (never on a button) and restored to the previous element at close. Stack and next-focus functions are PURE and exported for tests.
import { useEffect, useId, useRef, type RefObject } from "react";

const pileDialogues: string[] = [];
let stylesPageSauvegardes: { overflowHtml: string; paddingRightBody: string } | null = null;

// FR : ⚠️ CORRIGÉ (24/12/2026, BUG-MOLETTE-BULLE) - la première fenêtre active bloque la page en compensant la barre de défilement par un padding, et le dépilement de la dernière restaure exactement les styles d'origine, y compris lorsqu'une fenêtre devient inactive. / EN: ⚠️ FIXED - the first active window blocks page scrolling and compensates the disappearing scrollbar; dequeuing the last one restores the exact original styles, including when a window becomes inactive.
function synchroniserBlocagePage(): void {
  const html = document.documentElement;
  const body = document.body;
  if (pileDialogues.length > 0) {
    if (stylesPageSauvegardes) return;
    const largeurBarre = window.innerWidth - html.clientWidth;
    stylesPageSauvegardes = { overflowHtml: html.style.overflow, paddingRightBody: body.style.paddingRight };
    html.style.overflow = "hidden";
    body.style.paddingRight = `${largeurBarre}px`;
    return;
  }
  if (!stylesPageSauvegardes) return;
  html.style.overflow = stylesPageSauvegardes.overflowHtml;
  body.style.paddingRight = stylesPageSauvegardes.paddingRightBody;
  stylesPageSauvegardes = null;
}

export function empilerDialogue(id: string): void {
  pileDialogues.push(id);
}
export function depilerDialogue(id: string): void {
  const i = pileDialogues.lastIndexOf(id);
  if (i >= 0) pileDialogues.splice(i, 1);
}
export function estAuSommet(id: string): boolean {
  return pileDialogues[pileDialogues.length - 1] === id;
}
/** FR : index du focus suivant parmi `nb` éléments focusables : en avant, retour au premier depuis le dernier ; en arrière (Shift+Tab), retour au dernier depuis le premier OU depuis le conteneur (index −1) ; aucun focusable → −1 (le focus reste sur le conteneur). / EN: next focus index among `nb` focusables, wrapping; −1 = none. */
export function listeFocusSuivant(nb: number, indexActuel: number, arriere: boolean): number {
  if (nb <= 0) return -1;
  if (arriere) return indexActuel <= 0 ? nb - 1 : indexActuel - 1;
  return (indexActuel + 1) % nb;
}

const SELECTEUR_FOCUSABLES =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function useDialogueClavier(ref: RefObject<HTMLElement | null>, onFermer: () => void, actif = true): void {
  const id = useId();
  // FR : ⚠️ CHANGÉ (12/12/2026, ergonomie lot A, A8) - `onFermer` dans une ref : l'effet ne se rejoue PAS à chaque rendu (sinon le focus serait re-posé sur le conteneur à chaque frappe, par ex. dans les Crédits pilotés par `actif`). / EN: `onFermer` in a ref: the effect does not re-run on every render.
  const refOnFermer = useRef(onFermer);
  useEffect(() => {
    refOnFermer.current = onFermer;
  }, [onFermer]);
  useEffect(() => {
    if (!actif) return;
    const conteneur = ref.current;
    if (!conteneur) return;
    const precedent = document.activeElement as HTMLElement | null;
    empilerDialogue(id);
    synchroniserBlocagePage();
    if (!conteneur.hasAttribute("tabindex")) conteneur.tabIndex = -1;
    const initial = conteneur.querySelector<HTMLElement>("[data-focus-initial]");
    (initial ?? conteneur).focus();
    const surTouche = (e: globalThis.KeyboardEvent) => {
      if (!estAuSommet(id)) return;
      if (e.key === "Escape") {
        e.preventDefault();
        refOnFermer.current();
        return;
      }
      if (e.key !== "Tab") return;
      const focusables = Array.from(conteneur.querySelectorAll<HTMLElement>(SELECTEUR_FOCUSABLES)).filter((el) => el.getClientRects().length > 0);
      e.preventDefault();
      const suivant = listeFocusSuivant(focusables.length, focusables.indexOf(document.activeElement as HTMLElement), e.shiftKey);
      (suivant < 0 ? conteneur : focusables[suivant]).focus();
    };
    document.addEventListener("keydown", surTouche);
    return () => {
      document.removeEventListener("keydown", surTouche);
      depilerDialogue(id);
      synchroniserBlocagePage();
      if (precedent && document.contains(precedent)) precedent.focus();
    };
  }, [actif, id, ref]);
}
