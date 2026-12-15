// FR : ⚠️ AJOUT (15/12/2026, ergonomie lot B, B6.4) - page de test des ADRESSES (B6.1/B6.3) : même structure de routes
// qu'App.tsx (route /auth/callback AVANT, tableau de bord en `path="/*"`), avec le VRAI BrowserRouter (comme le site ;
// servie en HTTP loopback par adresses.py, avec repli SPA, pour que history.pushState/replaceState fonctionnent).
// `window.__chemin` = pathname courant (sonde). Le faux Manifest est câblé comme dans entree-parcours (window.__manifest).
// Aucun appel réseau réel. / EN: ADDRESS test page (B6.1/B6.3): same route structure as App.tsx (/auth/callback first,
// dashboard on `path="/*"`), with the REAL BrowserRouter (like the website; served over loopback HTTP by adresses.py
// with SPA fallback so history.pushState/replaceState work). `window.__chemin` = current pathname (probe).
// No real network call.
import { useEffect } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import "../../src/styles/charte.css";   // ⚠️ AJOUT (15/12/2026, lot B, B6.4) : la page charge la charte (build.mjs l'embarque alors dans le HTML). / EN: the page loads the charter.
import DashboardPage from "../../src/pages/DashboardPage";
import AuthCallbackPage from "../../src/pages/AuthCallbackPage";
import { BlocsRepliablesProvider } from "../../src/components/BlocRepliable";
import { ConfirmationProvider } from "../../src/components/charte/Confirmation";
import { installerFauxBungie } from "./faux/bungie";
import { creerFausseDb, manifestArmesDeTest, ajouterArmeRevisionAPaliers } from "../logique/fixtures/fauxManifest";

const w = window as unknown as { __pret: boolean; __chemin: string; __manifest?: unknown; __bungie: { sessionExpiree: boolean; deconnecte?: boolean } };
installerFauxBungie();
// FR : `?deconnecte=1` : session absente (barre « Prêt » sur « Connexion à Bungie »), pour tester le retour après connexion. / EN: `?deconnecte=1`: no session (Ready bar shows "Connexion à Bungie"), to test the post-login return.
if (new URLSearchParams(location.search).has("deconnecte")) w.__bungie.deconnecte = true;
const defsC = manifestArmesDeTest();
ajouterArmeRevisionAPaliers(defsC);
w.__manifest = { etat: { fr: "a-jour", en: "a-jour" }, appels: [], simulations: [], db: creerFausseDb(defsC).db };

function SondeChemin() {
  const loc = useLocation();
  useEffect(() => { w.__chemin = loc.pathname; }, [loc.pathname]);
  return null;
}

createRoot(document.getElementById("racine")!).render(
  <BrowserRouter>
    <ConfirmationProvider>
      <Routes>
        <Route path="/auth/callback" element={<AuthCallbackPage />} />
        <Route path="/*" element={<BlocsRepliablesProvider><SondeChemin /><DashboardPage /></BlocsRepliablesProvider>} />
      </Routes>
    </ConfirmationProvider>
  </BrowserRouter>
);
w.__pret = true;
