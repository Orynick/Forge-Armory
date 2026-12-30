// FR : ⚠️ AJOUT (15/12/2026, ergonomie lot B, B7.2) - MESSAGE DE DÉFAUT FA-… : encart à équerres (`fa-encart`) qui affiche un code du catalogue
// (src/lib/codesDefaut.ts) : pastille de gravité (« Bloquant »/« Attention »/« Info »), message avec {…} remplacés, « ce qui n'a pas bougé »
// en var(--fa-texte-2), bouton d'action (BoutonEquerre) SEULEMENT si l'appelant fournit la fonction, et <details> « Détail technique »
// ({code}, <pre>{detail}</pre>, « Copier pour le signaler » — copie dans try/catch, le bouton indique « Copié » quelques secondes).
// role="alert" pour bloquant/attention, role="status" pour info. Uniquement les composants B0 et les classes de charte.css : aucun style inventé.
// EN: ⚠️ ADDED - FA-… DEFAULT MESSAGE: corner-bracket card showing a catalogue code: severity pill, message, "what did not change",
// optional action button, and a technical <details> (code, raw detail, copy button). Only B0 components + charter classes.
import { useEffect, useRef, useState } from "react";
import PastilleEtat from "./charte/PastilleEtat";
import BoutonEquerre from "./charte/BoutonEquerre";
import { useAide } from "./AideContexte";
import { entreeDeCode, messageDeCode, type CodeDefaut } from "../lib/codesDefaut";
// FR : ⚠️ CHANGÉ (30/12/2026, ergonomie lot C3, C3-3) - « En savoir plus » ouvre la fiche FA- dans l'aide contextuelle. / EN: "Learn more" opens the FA- entry in contextual help.

export default function MessageDefaut({ code, detail, valeurs, actions }: {
  code: CodeDefaut;
  detail: string;
  valeurs?: Record<string, string>;
  actions?: Partial<Record<string, () => void>>;
}) {
  // FR : ⚠️ AJOUT (30/12/2026, ergonomie lot C3, C3-3) - hors fournisseur, l'ouverture reste sans effet comme pour les autres composants isolés. / EN: outside the provider, opening remains a no-op like for other isolated components.
  const { ouvrir } = useAide();
  const entree = entreeDeCode(code);
  const etatPastille = entree.gravite === "bloquant" ? "erreur" : entree.gravite === "attention" ? "perime" : "en-cours";
  const mot = entree.gravite === "bloquant" ? "Bloquant" : entree.gravite === "attention" ? "Attention" : "Info";
  const onAction = entree.action ? actions?.[entree.action] : undefined;
  // FR : ⚠️ AJOUT (15/12/2026, lot B, B7.2) - après la copie, le bouton indique « Copié » quelques secondes. / EN: after copying, the button says "Copié" for a few seconds.
  const [copie, setCopie] = useState(false);
  const minuteur = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (minuteur.current) clearTimeout(minuteur.current); }, []);
  return (
    <div className="fa-encart" role={entree.gravite === "info" ? "status" : "alert"} data-code-defaut={code} style={{ padding: "0.875rem 1rem 1rem" }}>
      <div style={{ display: "flex", gap: "0.5rem", alignItems: "center", flexWrap: "wrap" }}>
        <PastilleEtat etat={etatPastille}>{mot}</PastilleEtat>
        <span>{messageDeCode(code, valeurs)}</span>
      </div>
      {entree.rienNaBouge && (
        <p style={{ margin: "0.4rem 0 0", color: "var(--fa-texte-2)", fontSize: "0.85rem" }}>{entree.rienNaBouge}</p>
      )}
      {/* FR : ⚠️ CHANGÉ (30/12/2026, ergonomie lot C3, C3-3) - le lien suit l'action sur la même ligne, ou occupe seul cette ligne sans action ; rien d'autre dans le message ne change. / EN: the link follows the action on the same line, or sits alone on that line when there is no action; nothing else in the message changes. */}
      <div style={{ marginTop: "0.6rem", display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
        {onAction && entree.action && <BoutonEquerre onClick={onAction}>{entree.action}</BoutonEquerre>}
        <button
          type="button"
          data-en-savoir-plus=""
          onClick={() => ouvrir({ fiche: code })}
          style={{ minHeight: "22px", padding: 0, border: 0, background: "transparent", color: "#93b4f9", textDecoration: "underline", font: "inherit", cursor: "pointer" }}
        >
          En savoir plus
        </button>
      </div>
      <details style={{ marginTop: "0.6rem" }} data-detail-technique="">
        <summary>Détail technique</summary>
        <p style={{ margin: "0.4rem 0 0", fontSize: "0.8rem", color: "var(--fa-texte-2)" }}>{code}</p>
        <pre style={{ margin: "0.3rem 0", padding: "0.5rem", background: "#0d0f14", border: "1px solid #2a2e38", borderRadius: 6, fontSize: "0.75rem", whiteSpace: "pre-wrap", maxHeight: "10rem", overflowY: "auto" }}>{detail}</pre>
        <BoutonEquerre
          onClick={() => {
            try {
              void navigator.clipboard.writeText(`${code}\n${detail}`);
              setCopie(true);
              if (minuteur.current) clearTimeout(minuteur.current);
              minuteur.current = setTimeout(() => setCopie(false), 3000);
            } catch { /* presse-papiers refusé : l'appli ne plante pas */ }
          }}
        >
          {copie ? "Copié" : "Copier pour le signaler"}
        </BoutonEquerre>
      </details>
    </div>
  );
}
