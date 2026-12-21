import { createRoot } from "react-dom/client";
import "../../src/styles/charte.css";
import "../../src/index.css";

// FR : ⚠️ AJOUT (21/12/2026, lot C1, C1-6) - page minimale du test des équerres, avec les vraies feuilles charte.css et index.css et des éléments aux dimensions stables pour les captures à échelle 8. / EN: ⚠️ ADDED - minimal bracket test page using the real stylesheets and stable element sizes for scale-8 captures.
createRoot(document.getElementById("racine")!).render(
  <main style={{ margin: 0, padding: 24, background: "#080b11", display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 18, width: "max-content" }}>
    <button id="eq" className="fa-eq" style={{ width: 180, minHeight: 40 }}>Détails</button>
    <button id="eq-compact" className="fa-eq fa-eq--compacte" style={{ width: 180, minHeight: 40 }}>Compact</button>
    <button id="eq-actif" className="fa-eq" aria-pressed="true" style={{ width: 180, minHeight: 40 }}>Score (actif)</button>
    <button id="eq-enjeu" className="fa-eq fa-eq--enjeu" style={{ width: 180, minHeight: 40 }}>Équiper en jeu</button>
    <button id="eq-desactive" className="fa-eq" disabled style={{ width: 180, minHeight: 40 }}>Désactivé</button>
    <span id="pastille-pret" className="fa-pastille fa-pastille--pret">Prêt</span>
    <span id="pastille-en-cours" className="fa-pastille fa-pastille--en-cours">En cours</span>
    <span id="pastille-perime" className="fa-pastille fa-pastille--perime">Périmé</span>
    <span id="pastille-simule" className="fa-pastille fa-pastille--simule">Simulé</span>
    <span id="pastille-erreur" className="fa-pastille fa-pastille--erreur">Erreur</span>
    <span id="pastille-attente" className="fa-pastille fa-pastille--attente">Attente</span>
    <div id="carte" className="fa-encart fa-carte selectionnee" style={{ width: 240, height: 100, padding: 16 }}>Titan (choisi)</div>
    <div id="carte-compacte" className="fa-encart fa-carte fa-carte--compacte" style={{ width: 240, minHeight: 40 }}>Compacte</div>
    <section id="encart" className="fa-encart" style={{ width: 420, height: 180, padding: 24 }}>
      <h2 className="fa-encart__titre">Exporter le build</h2>
      <div className="fa-encart__ligne" />
      <p>Choisissez un format. Rien n'est modifié dans le jeu.</p>
    </section>
    <section id="encart-compact" className="fa-encart fa-encart--compact" style={{ width: 420, minHeight: 70 }}>Chasseur — 12 objets</section>
    <section id="encart-enjeu" className="fa-encart fa-encart--enjeu" style={{ width: 420, height: 180, padding: 24 }}>
      <h2 className="fa-encart__titre">Équiper en jeu</h2>
      <div className="fa-encart__ligne" />
      <p>Action en jeu.</p>
    </section>
    <div id="infobulle" className="fa-encart fa-infobulle" style={{ position: "relative", width: 360, minHeight: 120 }}>
      <div className="fa-infobulle__titre">Visage of Dread</div>
      <div className="fa-infobulle__texte">Description du perk.</div>
    </div>
  </main>
);
(window as unknown as { __pret: boolean }).__pret = true;
