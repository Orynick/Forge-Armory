// FR : ⚠️ AJOUT (12/12/2026, ergonomie lot A, A8) - test des fonctions PURES du hook clavier des fenêtres (`src/lib/useDialogueClavier.ts`) : la pile de dialogues (empiler/dépiler/estAuSommet) et le calcul du focus suivant (listeFocusSuivant). Le comportement DOM réel est couvert par tests/ui/dialogue-clavier.py. / EN: test of the PURE functions of the keyboard dialog hook: the dialog stack and the next-focus calculation.
import { empilerDialogue, depilerDialogue, estAuSommet, listeFocusSuivant } from "../../src/lib/useDialogueClavier";

const res: boolean[] = [];
const ok = (nom: string, cond: unknown, detail?: unknown) => { res.push(!!cond); console.log(cond ? "✅" : "❌", nom); if (!cond && detail !== undefined) console.log("   détail :", JSON.stringify(detail).slice(0, 500)); };

empilerDialogue("premiere");
empilerDialogue("seconde");
ok("deux fenêtres empilées → seule la seconde est au sommet", !estAuSommet("premiere") && estAuSommet("seconde"));
depilerDialogue("seconde");
ok("on dépile la seconde → la première redevient au sommet", estAuSommet("premiere") && !estAuSommet("seconde"));
depilerDialogue("absente");
ok("dépiler un identifiant absent ne change rien", estAuSommet("premiere"));
depilerDialogue("premiere");
ok("pile vide → aucun sommet", !estAuSommet("premiere") && !estAuSommet("seconde") && !estAuSommet("absente"));

ok("Tab depuis le dernier → 0 (retour au premier)", listeFocusSuivant(3, 2, false) === 0);
ok("Tab depuis le premier → 1", listeFocusSuivant(3, 0, false) === 1);
ok("Tab depuis le conteneur (index −1) → 0 (premier)", listeFocusSuivant(3, -1, false) === 0);
ok("Shift+Tab depuis 0 → dernier", listeFocusSuivant(3, 0, true) === 2);
ok("Shift+Tab depuis le conteneur (index −1) → dernier", listeFocusSuivant(3, -1, true) === 2);
ok("Shift+Tab depuis le milieu → précédent", listeFocusSuivant(3, 2, true) === 1);
ok("aucun focusable → −1 (le focus reste sur le conteneur), en avant comme en arrière", listeFocusSuivant(0, -1, false) === -1 && listeFocusSuivant(0, 0, true) === -1);

console.log(`\n${res.filter(Boolean).length}/${res.length} contrôles réussis`); process.exit(res.every(Boolean) ? 0 : 1);
