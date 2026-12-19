// FR : Page de callback OAuth - echange le code contre les tokens.
// ⚠️ BUG CORRIGE (02/08/2026, v1) : en mode developpement, React.StrictMode
// execute deux fois les effets (useEffect), provoquant un double echange du
// meme code d'autorisation (a usage unique cote Bungie) - corrige avec un
// garde-fou useRef.
// ⚠️ AMELIORATION (02/08/2026, v2) : si l'echange echoue et que la personne
// RAFRAICHIT cette page d'erreur (au lieu de repartir du bouton "Connexion
// Bungie.net"), l'URL contient encore le meme code deja consomme -> echec
// garanti a chaque rafraichissement. On nettoie maintenant l'URL (retire
// ?code=...) des que l'echange est tente, pour qu'un rafraichissement ne
// puisse plus renvoyer un vieux code.
// EN: OAuth callback page - exchanges the code for tokens.
// ⚠️ BUG FIXED (2026-08-02, v1): in dev mode, React.StrictMode runs effects
// twice, causing a double exchange of the same authorization code (single-
// use on Bungie's side) - fixed with a useRef guard.
// ⚠️ IMPROVEMENT (2026-08-02, v2): if the exchange fails and the person
// REFRESHES this error page (instead of restarting from the "Connexion
// Bungie.net" button), the URL still holds the same already-consumed code
// -> guaranteed failure on every refresh. We now clean the URL (remove
// ?code=...) as soon as the exchange is attempted, so a refresh can no
// longer resend a stale code.

import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { echangerCodeContreTokens, redirigerVersAutorisation, validerEtatOAuth } from "../lib/bungie/oauth";
// FR : ⚠️ AJOUT (15/12/2026, ergonomie lot B, B6.3) : retour après connexion — après un échange RÉUSSI, on renvoie vers le chemin mémorisé (sessionStorage, clé effacée à la lecture, filtre de sécurité : chemin interne connu uniquement, sinon « / »). Sur échec : la clé est effacée et le comportement actuel est inchangé. Ni l'échange du code OAuth, ni les jetons, ni les clés de session ne changent. / EN: post-login return — after a SUCCESSFUL exchange, navigate to the remembered path (sessionStorage, key removed on read, security filter); on failure the key is cleared and behavior is unchanged. OAuth exchange, tokens and session keys untouched.
import { effacerCheminRetour, preleverCheminRetour } from "../lib/adresses";
import MessageDefaut from "../components/MessageDefaut";   // ⚠️ AJOUT (15/12/2026, lot B, B7.3) : erreurs de connexion en codes FA-. / EN: connexion errors as FA- codes.
import { interpreterErreur, type ErreurInterpretee } from "../lib/codesDefaut";   // ⚠️ AJOUT (15/12/2026, lot B, B7.3). / EN: added.

export default function AuthCallbackPage() {
  const [erreur, setErreur] = useState<string | null>(null);
  // FR : ⚠️ AJOUT (15/12/2026, lot B, B7.3) : code FA- de l'erreur (rendu par <MessageDefaut>). / EN: FA- code of the error.
  const [defaut, setDefaut] = useState<ErreurInterpretee | null>(null);
  const navigate = useNavigate();
  const dejaTente = useRef(false);

  useEffect(() => {
    if (dejaTente.current) return;
    dejaTente.current = true;

    const params = new URLSearchParams(window.location.search);
    const code = params.get("code");
    const state = params.get("state");

    // FR : on retire immédiatement le code de l'URL affichée (sans recharger
    // la page) - un F5 ensuite ne renverra plus jamais ce code déjà tenté.
    // EN: immediately strip the code from the displayed URL (without
    // reloading the page) - an F5 afterwards will never resend this
    // already-attempted code again.
    window.history.replaceState({}, "", "/auth/callback");

    // FR : ⚠️ CHANGÉ (15/12/2026, lot B, B7.3) : code manquant / état invalide → FA-CNX-03 (« Ce lien de connexion n'est plus valable »). / EN: missing code / invalid state → FA-CNX-03.
    if (!code) {
      setErreur("Code d'autorisation manquant dans l'URL.");
      setDefaut({ code: "FA-CNX-03", detail: "code d'autorisation manquant dans l'URL" });
      return;
    }
    if (!validerEtatOAuth(state)) {
      setErreur("État OAuth invalide ou expiré. Relancez la connexion depuis l'application.");
      setDefaut({ code: "FA-CNX-03", detail: "état OAuth invalide ou expiré" });
      return;
    }
    echangerCodeContreTokens(code)
      // FR : ⚠️ CHANGÉ (15/12/2026, lot B, B6.3) : après connexion RÉUSSIE, on renvoie vers le chemin mémorisé avant le départ chez Bungie (la clé est effacée à la lecture ; chemin interne connu seulement, sinon « / »). / EN: after a SUCCESSFUL login, go back to the path remembered before leaving for Bungie (key cleared on read; known internal path only, else "/").
      .then(() => navigate(preleverCheminRetour()))
      .catch((e) => {
        // FR : ⚠️ AJOUT (15/12/2026, lot B, B6.3) : échec de connexion → on efface la clé, le reste du comportement est inchangé. / EN: login failure → clear the key, behavior otherwise unchanged.
        effacerCheminRetour();
        setErreur(e.message);
        setDefaut(interpreterErreur(e, "connexion"));   // ⚠️ AJOUT (15/12/2026, lot B, B7.3) : code FA- du catalogue. / EN: FA- code from the catalogue.
      });
  }, [navigate]);

  if (erreur) {
    // FR : ⚠️ CHANGÉ (15/12/2026, lot B, B7.3) : le texte libre est remplacé par <MessageDefaut> (catalogue FA-) ; l'action « Relancer la connexion »/« Réessayer » appelle la fonction EXISTANTE redirigerVersAutorisation. / EN: free text replaced by <MessageDefaut>; the action calls the EXISTING redirigerVersAutorisation.
    const d = defaut ?? interpreterErreur(new Error(erreur), "connexion");
    return (
      <div className="app-shell">
        <MessageDefaut code={d.code} detail={d.detail} valeurs={d.valeurs} actions={{ "Relancer la connexion": redirigerVersAutorisation, "Réessayer": redirigerVersAutorisation }} />
        <p style={{ fontSize: "0.8rem", color: "var(--fa-texte-2)" }}>
          Le code d'autorisation utilisé ne fonctionne qu'une fois : ne rafraîchissez pas cette
          page, cliquez plutôt sur l'action ci-dessus pour repartir avec un code neuf.
        </p>
      </div>
    );
  }
  return <p>Connexion à Bungie.net en cours...</p>;
}
