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
// FR : ⚠️ AJOUT (chantier draft-encarts-equerres, TODO §30) - le provider des blocs repliables DOIT englober la page entière : DashboardPage consomme lui-même `useBlocRepliable("connexion")` pour son bloc Connexion, et un provider rendu PAR DashboardPage ne couvre pas DashboardPage lui-même (plantage au rendu). / EN: the collapsible-blocks provider must wrap the whole page (DashboardPage itself consumes useBlocRepliable for its Connection block).
import { BlocsRepliablesProvider } from "./components/BlocRepliable";

export default function App() {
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
        <p>
          L'appli n'a pas trouvé ses réglages Bungie : le fichier <code>.env.local</code> est absent ou
          incomplet. C'est normal au tout premier lancement.
        </p>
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
        <p style={{ fontSize: "0.75rem", color: "#7d7a70" }}>Détail technique : {(e as Error).message}</p>
      </div>
      </>
    );
  }

  return (
    <>
      {/* FR : ⚠️ AJOUT (06/10/2026) - logo de fond FIXE derrière tout le contenu, voir components/FondLogo.tsx. / EN: fixed background logo behind all content. */}
      <FondLogo />
      <div className="app-shell">
        <Routes>
          <Route path="/" element={<BlocsRepliablesProvider><DashboardPage /></BlocsRepliablesProvider>} />
          <Route path="/auth/callback" element={<AuthCallbackPage />} />
        </Routes>
      </div>
    </>
  );
}
