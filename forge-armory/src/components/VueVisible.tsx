// FR : ⚠️ CORRIGÉ (23/12/2026, BUG-FENETRE-VUE-CACHEE) - contexte qui indique si la vue propriétaire est visible, afin de masquer ses portails sans les démonter.
// EN: ⚠️ FIXED (23/12/2026, BUG-FENETRE-VUE-CACHEE) - context reporting whether the owner view is visible, so its portals can be hidden without being unmounted.
import { createContext, useContext } from "react";

export const VueVisibleContext = createContext(true);

export function useVueVisible(): boolean {
  return useContext(VueVisibleContext);
}
