// FR : ⚠️ AJOUT (23/10/2026, branche draft-optimiseur) - test du CÂBLAGE de la page OPTIMISEUR
// de build v2 (qui lit le TEXTE du code, comme cablage-forge.test.ts) :
//   1. la SÉPARATION (contrat) : la page optimiseur ne touche JAMAIS au build courant
//      (`setMonBuild` absent), ne lit pas le score (`evaluerBuild` absent), et sa seule écriture
//      est `enregistrerLoadout` marquée `estSimulation = true` ;
//   2. le FORMULAIRE : minimums 0-100 par stat, liste des priorités, choix de l'exotique
//      (tous/aucun/fixe), option « supposer masterwork » + RAPPEL visible ;
//   3. le PÉRIMÈTRE : inventaire du COMPTE ENTIER (`listerObjetsPossedes`), filtre strict sur la
//      classe du build courant (pas d'armure « toute classe ») ;
//   4. les RÉSULTATS : affichage en PALIERS (T), triés par priorité (`rang`), indicateur de
//      progression au-delà de 500 ms (`dureeMs`) ;
//   5. l'INFOGRAPHIE : le badge « 🔨 simulé » d'un loadout marqué simulation apparaît dans
//      l'en-tête de l'export (`ficheVersHtml` sur `FicheBuild.estSimulation`) ;
//   6. le CÂBLAGE : « Mon Build » ouvre la page (bouton « Optimiser »), la page est une VUE
//      (`VueApp` = « optimiseur ») mais PAS un onglet du sélecteur (pas de doublon).
// EN: test of the WIRING of the build optimizer v2 PAGE (reads the code TEXT, like
// cablage-forge.test.ts): strict separation (never touches the current build or the score, only
// write is a simulation-marked save), form (per-stat minimums, priorities, exotic choice,
// masterwork assumption + visible reminder), whole-account scope with a strict class filter,
// results in TIERS sorted by priority with a >500 ms progress indicator, the "🔨 simulated" badge
// in the export infographic, and the wiring (button in "Mon Build", a view but not a selector tab).
import fs from "node:fs";

const res: boolean[] = [];
const ok = (nom: string, cond: unknown, detail?: unknown) => { res.push(!!cond); console.log(cond ? "✅" : "❌", nom); if (!cond && detail !== undefined) console.log("   détail :", JSON.stringify(detail).slice(0, 400)); };
const page = fs.readFileSync("src/pages/DashboardPage.tsx", "utf-8");
const resume = fs.readFileSync("src/components/ResumeBuild.tsx", "utf-8");
const optimiseur = fs.readFileSync("src/components/PageOptimiseur.tsx", "utf-8");
const selecteur = fs.readFileSync("src/components/SelecteurVues.tsx", "utf-8");
const fiche = fs.readFileSync("src/lib/loadouts/fiche.ts", "utf-8");
const exportFiche = fs.readFileSync("src/lib/loadouts/exportFiche.ts", "utf-8");
const code = (t: string) => t.split("\n").filter((l) => !/^\s*(\/\/|\*|\{\/\*)/.test(l)).join("\n");   // sans les lignes de commentaire
const O = code(optimiseur);
const P = code(page);

// ---------- 1. la SÉPARATION (contrat non négociable) ----------
ok("SÉPARATION : la page optimiseur n'appelle JAMAIS `setMonBuild` (le build courant n'est pas modifié)", !/setMonBuild/.test(O));
ok("SÉPARATION : la page optimiseur ne lit PAS le score (`evaluerBuild` absent)", !/evaluerBuild|scoreGlobal/.test(O));
ok("SÉPARATION : la page optimiseur n'importe PAS le module de scoring", !/lib\/scoring/.test(O));
ok("SÉPARATION : la seule écriture de la page est `enregistrerLoadout` (flux de sauvegarde existant)", /enregistrerLoadout\(/.test(O) && !/setMonBuild|window\.fetch|fetch\(|POST|method:/.test(O));
ok("SÉPARATION : l'enregistrement est FORCÉ « simulé » (`estSimulation = true` en dernier argument)", /enregistrerLoadout\([\s\S]{0,200},\s*true\)/.test(O));
ok("SÉPARATION : la page reçoit le build RÉEL (`monBuild`), jamais `buildEffectif` (pas de perks simulés enregistrés via l'optimiseur)", /<PageOptimiseur[\s\S]{0,300}build=\{monBuild\}/.test(P) && !/<PageOptimiseur[\s\S]{0,300}build=\{buildEffectif\}/.test(P));

// ---------- 2. le FORMULAIRE ----------
// ⚠️ CHANGÉ (28/12/2026, ergonomie lot C2, C2-9b2) : l'ancien formulaire « minimums » a disparu ; les deux modes vivent sur le même écran (`OptimiseurArmures`). Les contrôles de l'ancien formulaire sont RÉÉCRITS sur le nouvel écran, ou deviennent des contrôles d'absence.
const ecranBrut = fs.readFileSync("src/components/OptimiseurArmures.tsx", "utf-8");
const E = code(ecranBrut);
const ESansCommentaires = ecranBrut.replace(/\/\/[^\n]*/g, "").replace(/\{\/\*[\s\S]*?\*\//g, "");   // code sans AUCUN commentaire, pour les contrôles d'absence. / EN: comment-free code, for absence checks.
const O_SANS_COMMENTAIRES = optimiseur.replace(/\/\/[^\n]*/g, "").replace(/\{\/\*[\s\S]*?\*\//g, "");
ok("FORM (C2-9b2) : minimum par stat en mode « minimums » — champ number `data-minimum={k}`, pas 5, min 0, max 200 en minimums (`borneMax` = 400 en valeurs / 200 en minimums)", /"data-minimum": k/.test(E) && /min=\{0\}/.test(E) && /max=\{borneMax\}/.test(E) && /step=\{5\}/.test(E) && /mode === "valeurs" \? 400 : 200/.test(E));
ok("FORM (C2-9b2) : les 6 stats ont une carte (`ORDRE_STATS.map`) ; en mode « minimums », chaque stat avec un minimum porte une pastille de priorité (`data-pastille-priorite={k}`) réordonnable au clavier (← → via `deplacerPriorite`) et en glisser-déposer natif (`placerPriorite`), avec la ligne `data-ordre-priorite`", /ORDRE_STATS\.map\(\(k\) =>/.test(E) && /data-pastille-priorite=\{k\}/.test(E) && /deplacerPriorite\(o, k, e\.key === "ArrowLeft" \? -1 : 1\)/.test(E) && /placerPriorite\(o, source as StatKey, k\)/.test(E) && /data-ordre-priorite/.test(E));
ok("FORM (C2-9b2) : l'ancien formulaire est RETIRÉ — « Inverser », « + ajouter… », `data-liste-priorites`, `data-minimum-stat`, `data-mode-exotique`, `data-exotique-fixe`, `data-mode-masterwork`, `data-groupe-exotique`, `data-set-rang`, `data-paliers-set`, `data-progression`, `data-zone-resultats`, `nbCombinaisons` absents de la page ET de l'écran (code sans commentaires)", !/Inverser|\+ ajouter|data-liste-priorites|data-minimum-stat|data-mode-exotique|data-exotique-fixe|data-mode-masterwork|data-groupe-exotique|data-set-rang|data-paliers-set|data-progression|data-zone-resultats|nbCombinaisons/.test(O_SANS_COMMENTAIRES + ESansCommentaires));
ok("FORM (C2-9b2) : l'exotique se choisit par les 4 cartes de l'écran (`data-exotique` choix/monBuild/precis/aucune, « Un précis… » en MenuChoix `exotique-precis`) ; l'ancien select « tous/aucun/fixe » est absent", ['data-exotique="choix"', 'data-exotique="monBuild"', 'data-exotique="precis"', 'data-exotique="aucune"'].every((m) => E.includes(m)) && /id="exotique-precis"/.test(E) && !/value="tous"/.test(O_SANS_COMMENTAIRES + ESansCommentaires));
ok("FORM : « Supposer masterwork » en MenuChoix `id=\"masterwork-optimiseur\"` de l'écran (aucune / légendaires / tout) ; l'ancien select `data-mode-masterwork` est absent", /id="masterwork-optimiseur"/.test(E) && /valeur: "aucun"/.test(E) && /valeur: "legendaire"/.test(E) && /valeur: "tout"/.test(E) && !/data-mode-masterwork/.test(O_SANS_COMMENTAIRES + ESansCommentaires));
ok("FORM : RAPPEL visible quand une hypothèse masterwork est active, DANS L'ÉCRAN (`data-rappel-masterwork`, les items doivent RÉELLEMENT être masterworked)", /data-rappel-masterwork/.test(E) && /masterwork !== "aucun"/.test(E) && /R\u00c9ELLEMENT/.test(ecranBrut));

// ---------- 3. le PÉRIMÈTRE ----------
ok("PÉRIMÈTRE : l'inventaire vient du COMPTE ENTIER (`listerObjetsPossedes` : coffre + tous les personnages)", /listerObjetsPossedes\(membership, db\)/.test(O));
// ⚠️ CHANGÉ (28/12/2026, C2-9b2) : l'ancien formulaire (et `pieceVersEntree`/`optimiserBuild`) est retiré de la page ; l'écran passe les pièces telles quelles au moteur fusionné.
ok("PÉRIMÈTRE (C2-9b2) : la page n'importe plus `optimiserBuild`/`pieceVersEntree` (ancien formulaire retiré) ; l'écran importe le moteur fusionné `optimiseurFusionne` et appelle `optimiser(db, pieces, { mode, … })` avec le mode de la page", !/optimiserBuild|pieceVersEntree|EntreePiece/.test(O_SANS_COMMENTAIRES) && /optimiseurFusionne/.test(E) && /optimiser\(db, pieces, \{[\s\S]{0,60}\bmode,/.test(E) && /prioritesPourMoteur\(ordre\)/.test(E));
ok("PÉRIMÈTRE : filtre STRICT sur la classe du build courant (la page transmet `classe`, le module filtre `classeRequise === classe`)", /classe,/.test(O) && /build\.subclass\.classe/.test(O));
ok("PÉRIMÈTRE : sans classe choisie, pas de calcul (pas d'armure « toute classe »)", /!classePrete/.test(O) && /pas d'armure/.test(optimiseur));

// ---------- 4. les RÉSULTATS ----------
// ⚠️ CHANGÉ (28/12/2026, C2-9b2) : plus de liste par groupes d'exotique ni de paliers de l'ancien formulaire : des ONGLETS « Solution {i} » sur l'écran commun (avec le nom de l'exotique en mode « minimums »), pastille « manque », et AUCUN indicateur de progression/diagnostic du calcul de l'ancien formulaire.
ok("RÉSULTATS (C2-9b2) : onglets « Solution {i} » (`data-onglet={i}`) sur l'écran commun, avec le nom de l'exotique en mode « minimums » (`s.libelleExotique`) et la pastille « manque » ; en mode « minimums », ni compte de modifications ni marque « simulée »", /data-onglet=\{i\}/.test(E) && /Solution \{i \+ 1\}/.test(E) && /s\.libelleExotique/.test(E) && /mode === "valeurs" && solP && solutionSimulee/.test(E));
ok("RÉSULTATS (C2-9b2) : l'ancien affichage par groupes d'exotique, paliers, progression 500 ms et diagnostic du calcul est RETIRÉ de la page (contrôle d'absence, déjà couvert par le contrôle FORM ci-dessus)", !/data-groupe-exotique|data-set-rang|paliersSansMasterwork|data-progression|nbElages/.test(O_SANS_COMMENTAIRES));

// ---------- 5. l'INFOGRAPHIE (badge « simulé ») ----------
ok("INFOGRAPHIE : `FicheBuild` porte `estSimulation` (rempli par `construireFiche` depuis le loadout)", /estSimulation\?: boolean/.test(fiche) && /estSimulation: loadout\.estSimulation === true/.test(fiche));
ok("INFOGRAPHIE : `ficheVersHtml` affiche le badge « 🔨 simulé » dans l'en-tête quand `estSimulation`", /f\.estSimulation/.test(exportFiche) && /badge-simule/.test(exportFiche) && /data-badge-simule/.test(exportFiche));
ok("INFOGRAPHIE : le badge a les MÊMES couleurs que celui de l'appli (#e8c547)", /\.badge-simule\{[^}]*color:#e8c547[^}]*border:1px solid #e8c547/.test(exportFiche));

// ---------- 6. le CÂBLAGE ----------
// ⚠️ CHANGÉ (15/12/2026, lot B, B6.1) : setVue("optimiseur") → navigate(cheminDeVue("optimiseur")) ; ⚠️ CHANGÉ (28/12/2026, ergonomie lot C2, C2-9b1, Clarify Q5) : les DEUX boutons de Mon Build mènent à la vue « optimiseur ».
ok("CÂBLAGE : « Mon Build » ouvre la page de l'optimiseur FUSIONNÉ par SES DEUX boutons — `onOuvrirOptimiseur={ouvrirOptimiseur}` (bouton « Optimiseur » sous les stats, qui navigue vers `cheminDeVue(\"optimiseur\")`) ET `onOuvrirOptimiseurBuild={() => navigate(cheminDeVue(\"optimiseur\"))}` (« ⚙️ Optimiser le build »)", /data-bouton-optimiseur-build/.test(resume) && /onOuvrirOptimiseurBuild\?: \(\) => void/.test(resume) && /<ResumeBuild[\s\S]{0,1200}onOuvrirOptimiseurBuild=\{\(\) => navigate\(cheminDeVue\("optimiseur"\)\)\}/.test(P) && /onOuvrirOptimiseur=\{ouvrirOptimiseur\}/.test(P) && /function ouvrirOptimiseur\(\) \{[^}]*navigate\(cheminDeVue\("optimiseur"\)\)/s.test(P));
// ⚠️ AJOUT (28/12/2026, ergonomie lot C2, C2-9b1) : la page de l'optimiseur fusionné : titre, choix du mode, mode « valeurs » = OptimiseurArmures sur `optimiser()`, props exotique/onAjouterAuBuild.
const optArmuresEcran = ecranBrut;   // ⚠️ CHANGÉ (28/12/2026, C2-9b2) : lu plus haut. / EN: read above.
ok("C2-9b1 : la page s'intitule « ⚙️ Optimiseur d'armures » et propose les DEUX modes (data-mode-optimiseur=\"valeurs\"/\"minimums\", défaut « valeurs », mémoire seulement)", /⚙️ Optimiseur d'armures/.test(optimiseur) && /data-mode-optimiseur=\{m\}/.test(optimiseur) && /useState<ModeOptimiseur>\("valeurs"\)/.test(optimiseur));
const optArmuresCode = optArmuresEcran.replace(/\/\/[^\n]*/g, "").replace(/\{\/\*[\s\S]*?\*\/\}/g, "");   // ⚠️ AJOUT (28/12/2026, C2-9b1) : code sans commentaires pour le contrôle d'absence « Énergie libre ». / EN: code only for the free-energy absence check.
// ⚠️ CHANGÉ (28/12/2026, C2-9b2) : UN SEUL `OptimiseurArmures` monté dans les deux modes, qui reçoit `mode={mode}` ; le calcul passe par `optimiser(db, pieces, { mode, … })`.
ok("C2-9b1+C2-9b2 : la page monte UN SEUL `OptimiseurArmures` avec `mode={mode}`, `exotiqueDuBuild`, `onAjouterAuBuild`, `onEnregistrer`, et le calcul passe par `optimiser(` (moteur fusionné, `mode` de la page) ; « Énergie libre » retirée de l'écran (`data-energie-` absent du code, `energieLibre` jamais transmis au moteur)", /<OptimiseurArmures[\s\S]{0,700}mode=\{mode\}[\s\S]{0,300}exotiqueDuBuild=\{exotiqueDuBuild\}[\s\S]{0,300}onAjouterAuBuild=\{onAjouterAuBuild\}[\s\S]{0,300}onEnregistrer=/.test(optimiseur) && /optimiser\(db, pieces, \{[\s\S]{0,60}\bmode,/.test(optArmuresEcran) && !/data-energie-/.test(optArmuresCode) && !/energieLibre:/.test(optArmuresCode));
ok("C2-9b1 : exotique à QUATRE choix dans l'écran des valeurs (data-exotique choix/monBuild/precis/aucune, « Un précis… » en MenuChoix id=exotique-precis) et « Supposer masterwork » en MenuChoix id=masterwork-optimiseur", ['data-exotique="choix"', 'data-exotique="monBuild"', 'data-exotique="precis"', 'data-exotique="aucune"'].every((m) => optArmuresEcran.includes(m)) && /id="exotique-precis"/.test(optArmuresEcran) && /id="masterwork-optimiseur"/.test(optArmuresEcran) && /data-rappel-masterwork/.test(optArmuresEcran) && /data-exotique-introuvable/.test(optArmuresEcran));
ok("C2-9b1 : la page reçoit `prismatiqueDuBuild` et `onAjouterAuBuild` de DashboardPage (mêmes expressions que l'ancienne PageForge)", /<PageOptimiseur[\s\S]{0,500}prismatiqueDuBuild=\{monBuild\.subclass\.element === "prismatique"\}[\s\S]{0,200}onAjouterAuBuild=\{ajouterObjetAuBuild\}/.test(P));
ok("CÂBLAGE : la page est une VUE (`VueApp` contient « optimiseur »)", /export type VueApp = [^;]*"optimiseur"/.test(selecteur));
// ⚠️ CHANGÉ (15/12/2026, lot B, B5.1) : le sélecteur a CINQ onglets depuis B5 (« Compte » en dernier) — l'optimiseur n'en fait toujours pas partie.
ok("CÂBLAGE : la page N'EST PAS un onglet du sélecteur (pas dans `VUES`, pas de doublon)", !/valeur: "optimiseur"/.test(selecteur) && (selecteur.match(/\{ valeur: "/g) ?? []).length === 5);
// ⚠️ CHANGÉ (pack v19) : le retour est désormais le bouton charte « Retour à Build Analyzer » (BoutonAction) ; on accepte les deux formes.
ok("CÂBLAGE : la page a un bouton « Retour » vers la vue d'origine", /onRetour/.test(O) && /<(button|BoutonAction)[\s\S]{0,160}onClick=\{onRetour\}/.test(O));

console.log(`\n${res.filter(Boolean).length}/${res.length} contrôles réussis`); process.exit(res.every(Boolean) ? 0 : 1);
