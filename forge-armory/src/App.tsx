// FR : Composant racine - routes principales, + garde-fou de configuration
// (message clair si .env.local est incomplet, plutot qu'un plantage confus
// plus tard dans le flux OAuth).
// EN: Root component - main routes, + config guard (clear message if
// .env.local is incomplete, instead of a confusing crash later in the
// OAuth flow).

import { Route, Routes } from "react-router-dom";
import DashboardPage from "./pages/DashboardPage";
import AuthCallbackPage from "./pages/AuthCallbackPage";
import { verifierConfig } from "./lib/bungie/config";
import FondLogo from "./components/FondLogo";
import InfobulleGlobale from "./components/InfobulleGlobale";
// FR : ⚠️ AJOUT (chantier draft-encarts-equerres, TODO §30) - le provider des blocs repliables DOIT englober la page entière : DashboardPage consomme lui-même `useBlocRepliable("connexion")` pour son bloc Connexion, et un provider rendu PAR DashboardPage ne couvre pas DashboardPage lui-même (plantage au rendu). / EN: the collapsible-blocks provider must wrap the whole page (DashboardPage itself consumes useBlocRepliable for its Connection block).
import { BlocsRepliablesProvider } from "./components/BlocRepliable";
import { ConfirmationProvider } from "./components/charte/Confirmation";   // ⚠️ AJOUT (15/12/2026, ergonomie lot B, B0.5) : confirmations maison (remplace window.confirm). / EN: in-app confirmations.
// FR : ⚠️ CHANGÉ (30/12/2026, ergonomie lot C3, C3-2) - AideProvider entoure les routes à l'intérieur de ConfirmationProvider.
// EN: CHANGED - AideProvider wraps the routes inside ConfirmationProvider.
import { AideProvider } from "./components/AideContexte";

export default function App() {
  // FR : ⚠️ AJOUT (23/11/2026) - dans le LOGICIEL INSTALLÉ (__WEB__ faux, build de
  // production), le message « créez un .env.local » n'a aucun sens : les réglages
  // sont incrustés à la fabrication. Un exe sans réglages = exe fabriqué sans les
  // variables du dépôt -> message propre + renvoi vers la release officielle.
  // EN: in the INSTALLED app the ".env.local" hint makes no sense (settings are
  // baked at build time); show a proper message pointing at the official release.
  const estInstalle = typeof __WEB__ !== "undefined" && __WEB__ === false && !import.meta.env.DEV;
  try {
    verifierConfig();
  } catch (e) {
    // FR : ⚠️ CHANGÉ (21/09/2026) - message réécrit pour un débutant, en
    // prévision de l'archive invité "sans clé" : un invité qui lance l'appli
    // avant d'avoir créé son `.env.local` atterrit ici. L'ancien texte
    // listait des noms de variables techniques (VITE_BUNGIE_...) sans dire
    // quoi faire. Il renvoie maintenant au pas-à-pas du README et reprend
    // les deux pièges les plus fréquents. Le détail technique reste affiché,
    // en petit, pour le dépannage.
    // EN: ⚠️ CHANGED - message rewritten for beginners, ahead of the
    // "no-key" invite archive: points to the README walkthrough and the two
    // most common pitfalls; technical detail kept, small, for debugging.
    return (
      <>
        {/* FR : ⚠️ AJOUT (06/10/2026) - logo de fond fixe, voir components/FondLogo.tsx. / EN: fixed background logo. */}
        <FondLogo />
      <div className="app-shell">
        <h1>Configuration incomplète</h1>
        {estInstalle ? (
        <p>
          Cette copie de l'application installée n'a pas été fabriquée avec ses réglages Bungie
          (clé API / client OAuth absents à la compilation).{" "}
          <strong>Retéléchargez la dernière version</strong> depuis la page{" "}
          <a href="https://github.com/Orynick/Forge-Armory/releases/latest" target="_blank" rel="noopener noreferrer">
            Releases du dépôt GitHub
          </a>
          {" "}— si le problème persiste avec la dernière release, ouvrez un ticket sur le dépôt.
        </p>
        ) : (
        <p>
          L'appli n'a pas trouvé ses réglages Bungie : le fichier <code>.env.local</code> est absent ou
          incomplet. C'est normal au tout premier lancement.
        </p>)}
        {!estInstalle && (
        <ol>
          <li>
            Suivez la section <strong>« Créer votre propre application Bungie »</strong> du fichier{" "}
            <code>NOTICE.md</code> (étapes A à D, une dizaine de minutes).
          </li>
          <li>
            Vérifiez que le fichier s'appelle exactement <code>.env.local</code> — et pas{" "}
            <code>.env.local.txt</code>.
          </li>
          <li>
            Relancez l'appli : <code>Ctrl</code> + <code>C</code> dans la fenêtre de commande, puis{" "}
            <code>npm run dev</code>.
          </li>
        </ol>
        )}
        <p style={{ fontSize: "0.75rem", color: "#9a968a" }}>Détail technique : {(e as Error).message}</p>
      </div>
      </>
    );
  }

  return (
    <>
      {/* FR : ⚠️ AJOUT (06/10/2026) - logo de fond FIXE derrière tout le contenu, voir components/FondLogo.tsx. / EN: fixed background logo behind all content. */}
      <FondLogo />
      <div className="app-shell">
        {/* ⚠️ AJOUT (15/12/2026, ergonomie lot B, B0.5) : ConfirmationProvider à l'intérieur de BlocsRepliablesProvider, autour de tout le rendu normal. / EN: ConfirmationProvider inside BlocsRepliablesProvider, around the normal render. */}
        <ConfirmationProvider>
          {/* FR : ⚠️ CHANGÉ (30/12/2026, ergonomie lot C3, C3-2) - le provider d'aide rend la fenêtre unique autour des routes.
          EN: CHANGED - the help provider renders the single help window around the routes. */}
          <AideProvider>
            <Routes>
              {/* FR : ⚠️ CHANGÉ (15/12/2026, ergonomie lot B, B6.1) : la route du tableau de bord devient `path="/*"` (une adresse par vue, lues par DashboardPage via useLocation) ; la route `/auth/callback` RESTE avant. Le choix BrowserRouter (site) / HashRouter (.exe) est inchangé (main.tsx). / EN: dashboard route becomes `path="/*"` (one address per view, read by DashboardPage via useLocation); `/auth/callback` stays first. Router choice unchanged (main.tsx). */}
              <Route path="/auth/callback" element={<AuthCallbackPage />} />
              <Route path="/*" element={<BlocsRepliablesProvider><DashboardPage /></BlocsRepliablesProvider>} />
            </Routes>
          </AideProvider>
        </ConfirmationProvider>
      </div>
      <InfobulleGlobale />
    </>
  );
}
