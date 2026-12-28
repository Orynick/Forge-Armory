// FR : ⚠️ AJOUT (14/10/2026, v0.4.9) - page de test du VRAI composant `ResumeBuild` (Mon Build) avec un build où UNE arme possédée porte des perks SIMULÉS (copie produite par `appliquerSimulationPiece`, comme le fait la page principale), une autre arme possédée sans simulation, une arme NON possédée et une armure. Les clics sur « Forge » sont notés dans `window.__forge`. / EN: ⚠️ ADDED - test page of the real Mon Build component with one simulated owned weapon.
import { createRoot } from "react-dom/client";
// FR : ⚠️ AJOUT (24/12/2026, ergonomie lot C2, C2-2) - la page embarque la charte pour rendre le MenuChoix comme dans l'application réelle. / EN: ⚠️ ADDED - the page embeds the charter so MenuChoix renders as in the real app.
import "../../src/styles/charte.css";
import ResumeBuild from "../../src/components/ResumeBuild";
import { BlocsRepliablesProvider } from "../../src/components/BlocRepliable";
import { ConfirmationProvider } from "../../src/components/charte/Confirmation";   // ⚠️ AJOUT (15/12/2026, lot B, B1) : confirmation maison dans la page de test. / EN: in-app confirmation in the test page.   // ⚠️ TODO §30 : ResumeBuild consomme `useBlocRepliable` — sans provider au-dessus, la page de test plante au rendu.
import { useMemo, useState } from "react";
import { appliquerSimulationPiece, appliquerSimulations } from "../../src/lib/forge/appliquerSimulation";
import { useSimulations } from "../../src/lib/forge/storeSimulations";
import { demoBuild } from "../../src/data/demoBuild";
import { creerCasqueChatoyant } from "../logique/fixtures/casqueChatoyant";
import { creerFausseDb, manifestArmesDeTest, ajouterArmeRevisionAPaliers, ajouterArmeFaconnee, ajouterSaisons } from "../logique/fixtures/fauxManifest";
import type { BuildDraft, GearPiece } from "../../src/types/build";
import { PAS_AJUSTEMENT_STAT } from "../../src/lib/scoring/stats";

// FR : ⚠️ AJOUT (14/10/2026, v0.4.10) - `?faconnees` : « Fusil d'essai » (w2) devient une arme FAÇONNÉE (perk équipé « Arme façonnée », 4029346515) ; `?faconnees=2` : le « Fusil à paliers » (w1), celui aux perks SIMULÉS, l'est aussi (l'icône est lue sur ses perks RÉELS). / EN: ⚠️ ADDED - crafted weapons in Mon Build.
const faconnees = new URLSearchParams(location.search).get("faconnees");
const modeFinitions = new URLSearchParams(location.search).has("finitions");
const modeNegatif = new URLSearchParams(location.search).has("negatif");
const defs = manifestArmesDeTest();
ajouterArmeRevisionAPaliers(defs);
ajouterArmeFaconnee(defs);   // ⚠️ v0.4.11 : l'arme façonnée d'essai 5020 (utilisée avec `?pool`)
if (/saisons/.test(location.search)) ajouterSaisons(defs, [5010, 5005]);   // ⚠️ v0.4.11 : filigrane et saison pour le Fusil à paliers (5010) et l'armure (5005)
// FR : ⚠️ AJOUT (26/10/2026, « Je ne vois pas les nouvelles fenêtres ») - `?casquechatoyant` : Mon Build avec UNE armure, le casque calqué sur le casque chatoyant réel (capacité 11, énergie utilisée 10), pour tester de bout en bout la fenêtre Détails de Mon Build. / EN: ⚠️ ADDED - `?casquechatoyant`: Mon Build with the shared helmet fixture.
const casqueChat = /casquechatoyant/.test(location.search) ? creerCasqueChatoyant({ avecLore: /lore/.test(location.search) }) : null;   // ⚠️ CHANGÉ (12/12/2026, A0bis) : `?lore` active le Lore du casque (de6a6a4)
const { db } = casqueChat ?? creerFausseDb(defs);
const base = { stats: {}, isExotic: false, rarete: "Légendaire", icone: "https://www.bungie.net/icons/x.png" };
const reelle = { ...base, itemHash: 5010, itemInstanceId: "w1", nom: "Fusil à paliers", slot: "energie", typeArme: "Fusil à impulsion", origine: "titan", equipe: true, perkHashes: [6901, 6912, 6921, 6931, ...(faconnees === "2" ? [4029346515] : [])], perksParColonne: [{ socketIndex: 1, hash: 6901 }, { socketIndex: 2, hash: 6912 }, { socketIndex: 3, hash: 6921 }, { socketIndex: 4, hash: 6931 }] } as unknown as GearPiece;   // ⚠️ v0.4.10 : avec `?faconnees=2`, le perk « Arme façonnée » n'est QUE dans `perkHashes` (pas dans `perksParColonne`) : la copie « avec simulation » le perd, l'icône doit donc être lue sur `perkHashesReels`
const simulee = appliquerSimulationPiece(reelle, { 1: { choisi: 6903, effectif: 6904 }, 3: { choisi: 6923, effectif: 6923 } });
// FR : ⚠️ AJOUT (14/10/2026, v0.4.11) - `?pool` : l'arme d'à côté devient « Mesure corrective d'essai » (5020), façonnée, à liste directe d'un perk ET pool derrière, avec son roll réel (dont un perk 7249 absent du Manifest). / EN: ⚠️ ADDED - `?pool` makes the neighbouring weapon a crafted weapon hiding a pool.
const pool = new URLSearchParams(location.search).has("pool");
const autre = pool ? ({ ...base, itemHash: 5020, itemInstanceId: "w2", nom: "Mesure corrective d'essai", slot: "cinetique", typeArme: "Mitrailleuse", origine: "titan", perkHashes: [7201, 7212, 7222, 7231, 7249, 4029346515], perksParColonne: [{ socketIndex: 0, hash: 7201 }, { socketIndex: 1, hash: 7212 }, { socketIndex: 2, hash: 7222 }, { socketIndex: 3, hash: 7231 }, { socketIndex: 4, hash: 7249 }, { socketIndex: 5, hash: 4029346515 }] } as unknown as GearPiece) : { ...base, itemHash: 5001, itemInstanceId: "w2", nom: "Fusil d'essai", slot: "cinetique", typeArme: "Fusil à impulsion", origine: "coffre", perkHashes: faconnees ? [4029346515] : [] } as unknown as GearPiece;
const nonPossedee = { ...base, itemHash: 5002, nom: "Lance-roquettes d'essai", slot: "lourde", typeArme: "Lance-roquettes", isExotic: true, perkHashes: [] } as unknown as GearPiece;
const casque = { ...base, itemHash: 5005, itemInstanceId: new URLSearchParams(location.search).has("sansid") ? undefined : "c1", nom: "Casque d'essai", slot: "casque", classeRequise: "titan", origine: "titan", perkHashes: faconnees ? [4029346515] : [] } as unknown as GearPiece;   // ⚠️ v0.4.10 : avec `?faconnees`, l'ARMURE porte le même perk « Arme façonnée » : elle ne doit PAS recevoir l'icône
(window as unknown as { __forge: GearPiece[] }).__forge = [];
const build = casqueChat ? { ...structuredClone(demoBuild), armes: [], armure: [{ ...casqueChat.c1, origine: "titan", classeRequise: "chasseur", icone: "https://www.bungie.net/icons/x.png" } as unknown as GearPiece] } : { ...structuredClone(demoBuild), armes: [simulee, autre, nonPossedee], armure: [casque] };
// FR : ⚠️ AJOUT (27/10/2026, « travaille sur le lien entre stats simulées et score ») - dans la variante `?casquechatoyant`, un HÔTE joue le rôle de la page principale : il lit le MÊME magasin de simulations et applique la simulation au build AVEC la base du Manifest (`appliquerSimulations(build, simulations, db)`), exactement comme `DashboardPage` ; Mon Build reçoit donc le build « effectif » (statistiques recalculées). / EN: ⚠️ ADDED - in the `?casquechatoyant` variant a host plays the dashboard's role: it applies the simulation to the build with the Manifest.
function Hote() {
  const simulations = useSimulations();
  const effectif = useMemo(() => (casqueChat ? appliquerSimulations(build as never, simulations, db) : build), [simulations]);
  return (
    <ResumeBuild build={effectif as never} membership={{ membershipId: "1", membershipType: 3, displayName: "Test#1234" }} personnages={[{ characterId: "p1", classe: "Titan", lumiere: 2000 }]} db={db}
      onOuvrirForge={(p) => (window as unknown as { __forge: GearPiece[] }).__forge.push(p)} onLireLore={/lore/.test(location.search) ? (h: number, n: string) => ((window as unknown as { __lore: unknown[] }).__lore ??= []).push([h, n]) : undefined} onOuvrirOptimiseur={() => ((window as unknown as { __optimiseur?: number }).__optimiseur = ((window as unknown as { __optimiseur?: number }).__optimiseur ?? 0) + 1)} onOuvrirOptimiseurBuild={() => ((window as unknown as { __optimiseurBuild?: number }).__optimiseurBuild = ((window as unknown as { __optimiseurBuild?: number }).__optimiseurBuild ?? 0) + 1)} />
  );   // ⚠️ AJOUT (12/12/2026, A0bis) : onOuvrirOptimiseur câblé sur window.__optimiseur (optimiseur-ecran.py) ; ⚠️ AJOUT (28/12/2026, C2-9b1) : onOuvrirOptimiseurBuild câblé sur window.__optimiseurBuild
}
function HoteFinitions({ negatif = false }: { negatif?: boolean }) {
  const [buildFinitions, setBuildFinitions] = useState<BuildDraft>(() => ({
    ...structuredClone(demoBuild),
    armes: [],
    armure: [{ ...casque, stats: { sante: negatif ? -10 : 30 }, ...(negatif ? {} : { simulationRejetee: true, energieDepassee: 3 }) } as GearPiece],
    ajustementsStats: negatif ? undefined : { sante: 10 },
  }));
  return (
    <ResumeBuild build={buildFinitions} membership={{ membershipId: "1", membershipType: 3, displayName: "Test#1234" }} personnages={[{ characterId: "p1", classe: "Titan", lumiere: 2000 }]} db={db}
      onChangerAjustement={(cle, delta) => setBuildFinitions((b) => {
        const ajustements = { ...b.ajustementsStats };
        const nouveau = Math.round(delta / PAS_AJUSTEMENT_STAT) * PAS_AJUSTEMENT_STAT;
        if (nouveau === 0) delete ajustements[cle];
        else ajustements[cle] = nouveau;
        return { ...b, ajustementsStats: Object.keys(ajustements).length === 0 ? undefined : ajustements };
      })} />
  );
}

createRoot(document.getElementById("racine")!).render(
  <ConfirmationProvider><BlocsRepliablesProvider><div className="app-shell">
    {casqueChat ? <Hote /> : null}
    {modeFinitions ? <HoteFinitions /> : null}
    {modeNegatif ? <HoteFinitions negatif /> : null}
    {casqueChat || modeFinitions || modeNegatif ? null : <ResumeBuild build={build} membership={{ membershipId: "1", membershipType: 3, displayName: "Test#1234" }} personnages={[{ characterId: "p1", classe: "Titan", lumiere: 2000 }]} db={db}
      onOuvrirForge={(p) => (window as unknown as { __forge: GearPiece[] }).__forge.push(p)} onLireLore={/lore/.test(location.search) ? (h: number, n: string) => ((window as unknown as { __lore: unknown[] }).__lore ??= []).push([h, n]) : undefined} />}
  </div></BlocsRepliablesProvider></ConfirmationProvider>
);
(window as unknown as { __pret: boolean }).__pret = true;
