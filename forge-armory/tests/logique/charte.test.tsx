// FR : ⚠️ AJOUT (15/12/2026, ergonomie lot B, B0.6) - tests de la charte : charte.css (4 « top left » par sélecteur à équerres, au moins 26 en tout), BoutonEquerre (classe fa-eq, variante enjeu + losange, raison de désactivation), PastilleEtat, Modale (encart fa-encart, titre h2.fa-encart__titre, bouton « Fermer » dessiné, plus aucun « ✕ »). Rendu statique par renderToStaticMarkup, comme legendarium-page.test.tsx. / EN: charter tests: charte.css, BoutonEquerre, PastilleEtat, Modale.
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import BoutonEquerre from "../../src/components/charte/BoutonEquerre";
import PastilleEtat from "../../src/components/charte/PastilleEtat";
import Modale from "../../src/components/Modale";

const res: boolean[] = [];
const ok = (nom: string, cond: unknown, detail?: unknown) => { res.push(!!cond); console.log(cond ? "✅" : "❌", nom); if (!cond && detail !== undefined) console.log("   détail :", String(detail).slice(0, 600)); };

// --- charte.css ---
const css = readFileSync("src/styles/charte.css", "utf-8");
ok("charte.css : au moins 26 occurrences de « top left » (4 coins par sélecteur à équerres)", css.split("top left").length - 1 >= 26, `${css.split("top left").length - 1} occurrences`);
ok("charte.css : sélecteurs à équerres présents (fa-eq, fa-pastille, fa-encart)", css.includes(".fa-eq") && css.includes(".fa-pastille") && css.includes(".fa-encart"));

// --- BoutonEquerre ---
const std = renderToStaticMarkup(<BoutonEquerre>Enregistrer</BoutonEquerre>);
ok("BoutonEquerre : rend class=\"fa-eq\"", std.includes('class="fa-eq"'), std.slice(0, 200));
const enjeu = renderToStaticMarkup(<BoutonEquerre variante="enjeu">Équiper en jeu</BoutonEquerre>);
ok("BoutonEquerre enjeu : fa-eq--enjeu + losange (svg.fa-eq__losange)", enjeu.includes("fa-eq--enjeu") && enjeu.includes('class="fa-eq__losange"'), enjeu.slice(0, 300));
const desactive = renderToStaticMarkup(<BoutonEquerre disabled raisonDesactive="Aucune arme sélectionnée">Appliquer</BoutonEquerre>);
ok("BoutonEquerre désactivé avec raison : fa-raison + texte", desactive.includes('class="fa-raison"') && desactive.includes("Aucune arme sélectionnée"), desactive.slice(0, 300));

// --- PastilleEtat ---
const pastille = renderToStaticMarkup(<PastilleEtat etat="erreur">Échec</PastilleEtat>);
ok("PastilleEtat etat=\"erreur\" : fa-pastille--erreur + data-etat", pastille.includes("fa-pastille--erreur") && pastille.includes('data-etat="erreur"'), pastille.slice(0, 200));

// --- Modale (encart à équerres) ---
const modale = renderToStaticMarkup(<Modale titre="Modifier" onFermer={() => {}}>contenu</Modale>);
ok("Modale : classe fa-encart", modale.includes('class="fa-encart"'), modale.slice(0, 300));
ok("Modale : titre en h2.fa-encart__titre + filet fa-encart__ligne", modale.includes('class="fa-encart__titre"') && modale.includes("fa-encart__ligne"));
ok("Modale : bouton « Fermer » dessiné (aria-label=\"Fermer\")", modale.includes('aria-label="Fermer"'));
ok("Modale : plus aucun « ✕ »", !modale.includes("✕"));
const modaleEnjeu = renderToStaticMarkup(<Modale titre="Équiper en jeu" variante="enjeu" onFermer={() => {}}>contenu</Modale>);
ok("Modale variante enjeu : fa-encart--enjeu", modaleEnjeu.includes("fa-encart--enjeu"));

console.log(`\n${res.filter(Boolean).length}/${res.length} contrôles réussis`);
process.exit(res.every(Boolean) ? 0 : 1);
