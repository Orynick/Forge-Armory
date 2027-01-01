// FR : ⚠️ AJOUT (30/12/2026, ergonomie lot C3, C3-4) - vrai DashboardPage dans AideProvider pour la présentation et les nouveautés.
// EN: ADDED - real DashboardPage in AideProvider for presentation and what's new.
// Paramètres (l'URL contient TOUJOURS `presentation=`) : `ancienne=1` (versionVue 0.12.0), `utilisateur=1` (clé Souhaits), `vue=1` (version déjà vue), `expiree=1` (FA-CNX-01), `changelog=1` (faux CHANGELOG avec section 0.13.0).
// EN: parameters (the URL always contains `presentation=`): `ancienne=1` (versionVue 0.12.0), `utilisateur=1` (Wishlists key), `vue=1` (already seen), `expiree=1` (FA-CNX-01), `changelog=1` (fake CHANGELOG with a 0.13.0 section).
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import "../../src/styles/charte.css";
import DashboardPage from "../../src/pages/DashboardPage";
import { AideProvider } from "../../src/components/AideContexte";
import { BlocsRepliablesProvider } from "../../src/components/BlocRepliable";
import { ConfirmationProvider } from "../../src/components/charte/Confirmation";
import { CLE_PRESENTATION, versionCourte } from "../../src/lib/presentation";
import { creerFausseDb, manifestArmesDeTest, ajouterArmeRevisionAPaliers } from "../logique/fixtures/fauxManifest";
import { installerFauxBungie } from "./faux/bungie";

const params = new URLSearchParams(location.search);
const w = window as unknown as {
  __pret: boolean;
  __bungie: { sessionExpiree: boolean; deconnecte?: boolean };
  __manifest?: unknown;
  __WEB__?: boolean;
};
const GARDE_TEST = "__presentationTestInitialise";
if (!sessionStorage.getItem(GARDE_TEST)) {
  localStorage.clear();
  if (params.has("ancienne")) localStorage.setItem(CLE_PRESENTATION, JSON.stringify({ nePlusAfficher: true, versionVue: "0.12.0" }));
  if (params.has("vue")) localStorage.setItem(CLE_PRESENTATION, JSON.stringify({ nePlusAfficher: true, versionVue: versionCourte(__VERSION_APP__) }));   // ⚠️ CHANGÉ (01/01/2027, nettoyage, N0 bis) : version courante, plus « 0.13.0 » en dur. / EN: current version, no longer hard-coded.
  if (params.has("utilisateur")) localStorage.setItem("forge-armory.souhaits.v1", "[]");
  sessionStorage.setItem(GARDE_TEST, "1");
}

installerFauxBungie();
if (params.has("expiree")) w.__bungie.sessionExpiree = true;
w.__WEB__ = true;
const definitions = manifestArmesDeTest();
ajouterArmeRevisionAPaliers(definitions);
w.__manifest = { etat: { fr: "a-jour", en: "a-jour" }, appels: [], simulations: [], db: creerFausseDb(definitions).db };

// FR : ⚠️ CHANGÉ (01/01/2027, nettoyage, N0 bis) - le titre de la fausse section suit la version de l'appli (package.json, via __VERSION_APP__) : écrit en dur « v0.13.0 », il cassait la série dès le passage en 0.13.1-provisoire.
// EN: CHANGED - the fake section title follows the app version (it was hard-coded to v0.13.0 and broke when the version moved to 0.13.1-provisoire).
const FAUX_CHANGELOG = `# Changelog

## v${versionCourte(__VERSION_APP__)} — 31/12/2026

**Forge : un seul explorateur**

- La présentation explique les six écrans au lancement.
- Les nouveautés sont lues dans le CHANGELOG.
`;
// FR : ⚠️ CHANGÉ (30/12/2026, ergonomie lot C3, C3-5) - `changelog=vide` injecte un CHANGELOG SANS section : les cas « sans section » ne dépendent plus du vrai fichier, qui reçoit sa section `## v0.13.0`.
// EN: CHANGED - `changelog=vide` injects a CHANGELOG WITHOUT a section: the "no section" cases no longer depend on the real file, which now has its `## v0.13.0` section.
const CHANGELOG_SANS_SECTION = `# Changelog

> Ce qui change à chaque version de Forge Armory.
`;
const contenuChangelog = params.get("changelog") === "vide" ? CHANGELOG_SANS_SECTION : params.has("changelog") ? FAUX_CHANGELOG : undefined;

createRoot(document.getElementById("racine")!).render(
  <MemoryRouter>
    <ConfirmationProvider>
      <AideProvider contenuChangelog={contenuChangelog}>
        <BlocsRepliablesProvider>
          <DashboardPage contenuChangelog={contenuChangelog} />
        </BlocsRepliablesProvider>
      </AideProvider>
    </ConfirmationProvider>
  </MemoryRouter>,
);
w.__pret = true;
