// FR : ⚠️ AJOUT (15/12/2026, ergonomie lot B, B4.1) - BARRE « PRÊT » : rendue par DashboardPage juste au-dessus de <SelecteurViews>, sur toutes les vues, À L'INTÉRIEUR de <InventairePartageProvider> (elle lit useInventairePartage()). Non connectée : bouton charte « Connexion à Bungie » + texte gris + <RappelAppliPC /> poussé à droite. Connectée : pastilles PastilleEtat (Compte, Données du jeu, Inventaire, Simulations — textes exacts de la spec §3 B4.1), « Actualiser » (testerConnexion puis partage.charger()), espace flexible, « Détails » (aria-expanded / aria-controls="detail-barre-pret"). Le détail (B4.2, div.fa-encart) : tableau de 5 lignes, paragraphe exact pendant un téléchargement + « Annuler le chargement » (demandeAnnulation de RechercheManifest), paragraphe « Chargement annulé… » après annulation, étapes déjà passées suivies de « ✓ », et s'ouvre DE LUI-MÊME quand un TÉLÉCHARGEMENT commence (pas une simple lecture du cache). Uniquement les composants de B0 (BoutonEquerre, PastilleEtat, BoutonAction) et les classes de charte.css.
// EN: ⚠️ ADDED - "READY" BAR: rendered by DashboardPage just above <SelecteurViews>, on every view, INSIDE <InventairePartageProvider>. Not connected: charter "Connect to Bungie" button + grey text + <RappelAppliPC /> pushed right. Connected: PastilleEtat pills (Account, Game data, Inventory, Simulations — exact spec texts), "Refresh", flexible space, "Details" toggle. The details panel (B4.2) opens by itself when a DOWNLOAD starts.
import { useEffect, useRef, useState, type ReactElement } from "react";
import BoutonAction from "./BoutonAction";
import BoutonEquerre from "./charte/BoutonEquerre";
import PastilleEtat from "./charte/PastilleEtat";
import RappelAppliPC from "./RappelAppliPC";
import { useInventairePartage, type EtatInventaire } from "../lib/inventairePartage";
import type { EtatManifest } from "./MessagePrerequis";
import MessageDefaut from "./MessageDefaut";   // ⚠️ AJOUT (15/12/2026, lot B, B7.3) : erreurs du détail en codes FA-. / EN: detail errors as FA- codes.
import { interpreterErreur } from "../lib/codesDefaut";   // ⚠️ AJOUT (15/12/2026, lot B, B7.3) : catalogue FA-. / EN: FA- catalogue.

export interface PropsBarrePret {
  connecte: boolean;
  /** FR : nom Bungie (pseudo#1234) ; null tant que le compte n'est pas lu. / EN: Bungie name; null until the account is read. */
  nomBungie: string | null;
  /** FR : lecture du compte en cours (« Tester la connexion » / « Actualiser »). / EN: account being read. */
  enCours: boolean;
  erreurTest: string | null;
  etatManifest: EtatManifest;
  /** FR : ⚠️ AJOUT (15/12/2026, lot B, B4.2) - étapes de chargement DÉJÀ PASSÉES (exposées par RechercheManifest pour le détail, suivies de « ✓ »). / EN: steps ALREADY DONE (exposed by RechercheManifest for the details, shown with "✓"). */
  etapesPassees: string[];
  onLancerConnexion: () => void;
  onDemanderChargement: () => void;
  onDemanderAnnulation: () => void;
  onActualiser: () => void | Promise<void>;
  simulationActive: boolean;
  nbSimulations: number;
  onVoirSimulations: () => void;
}

/** FR : heure locale « HH:MM » (2 chiffres) de la dernière lecture. / EN: local time "HH:MM". */
function hhmm(d: Date): string {
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

/** FR : pastille de l'inventaire partagé, textes exacts de la spec B4.1. / EN: shared-inventory pill, exact spec texts. */
function pastilleInventaire(etat: EtatInventaire, chargeA: Date | null): ReactElement {
  switch (etat) {
    case "en-cours": return <PastilleEtat etat="en-cours">Lecture de l'inventaire…</PastilleEtat>;
    case "pret": return <PastilleEtat etat="pret">Inventaire chargé à {chargeA ? hhmm(chargeA) : "--:--"}</PastilleEtat>;
    case "perime": return <PastilleEtat etat="perime">Inventaire à relire…</PastilleEtat>;
    case "erreur": return <PastilleEtat etat="erreur">Inventaire : échec</PastilleEtat>;
    default: return <PastilleEtat etat="attente">Inventaire en attente</PastilleEtat>;
  }
}

export default function BarrePret(props: PropsBarrePret): ReactElement {
  const { connecte, nomBungie, enCours, erreurTest, etatManifest, etapesPassees, onLancerConnexion, onDemanderChargement, onDemanderAnnulation, onActualiser, simulationActive, nbSimulations, onVoirSimulations } = props;
  const partage = useInventairePartage();
  const [ouvert, setOuvert] = useState(false);
  const [annule, setAnnule] = useState(false);
  // FR : ⚠️ AJOUT (15/12/2026, lot B, B4.1, revue #94) : « Actualiser » grisé pendant TOUTE l'opération (compte PUIS inventaire, en séquentiel). / EN: "Refresh" disabled during the whole operation (account THEN inventory, sequential).
  const [enCoursActualisation, setEnCoursActualisation] = useState(false);

  // FR : le détail s'ouvre DE LUI-MÊME quand un TÉLÉCHARGEMENT commence (étape « Téléchargement… »), pas à une simple lecture du cache (« Vérification… ») ; une seule fois par téléchargement. / EN: the details open BY THEMSELVES when a DOWNLOAD starts ("Téléchargement…" step), not on a plain cache read ("Vérification…"); once per download.
  const etape = etatManifest.etape;
  const baseEtape = etape ? etape.replace(/ [:·].*$/, "") : null;
  const telechargement = !!baseEtape && baseEtape.startsWith("Téléchargement");
  const dernierTelechargementOuvert = useRef<string | null>(null);
  useEffect(() => {
    if (telechargement && baseEtape && dernierTelechargementOuvert.current !== baseEtape) {
      dernierTelechargementOuvert.current = baseEtape;
      setOuvert(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [telechargement, baseEtape]);
  // FR : une annulation affichée reste jusqu'au prochain chargement ; un nouveau chargement la fait disparaître. / EN: a shown cancel stays until the next load; a new load clears it.
  useEffect(() => { if (etape !== null) setAnnule(false); }, [etape]);

  const barre = (
    <div
      role="region"
      aria-label="État de l'appli"
      data-barre-pret=""
      style={{
        background: "var(--fa-plaque)",
        borderTop: "1px solid rgb(217 221 226 / .18)",
        borderBottom: "1px solid rgb(217 221 226 / .35)",
        display: "flex",
        flexWrap: "wrap",
        gap: "0.625rem",
        alignItems: "center",
        padding: "0.625rem 0.75rem",
      }}
    >
      {!connecte && (
        <>
          <BoutonAction id="actions.connexion-bungie" libelle="Connexion à Bungie" onClick={onLancerConnexion} />
          <span style={{ color: "var(--fa-texte-2)" }}>pour lire vos personnages, votre inventaire et équiper vos builds.</span>
          <span style={{ marginLeft: "auto" }}><RappelAppliPC /></span>
        </>
      )}
      {connecte && (
        <>
          {enCours
            ? <PastilleEtat etat="en-cours">Lecture du compte…</PastilleEtat>
            : <PastilleEtat etat="pret">{nomBungie ?? "Compte"} · connecté</PastilleEtat>}
          {etatManifest.etat === "absent" && (
            <>
              <PastilleEtat etat="attente">Données du jeu absentes</PastilleEtat>
              <BoutonEquerre onClick={onDemanderChargement} data-charger-donnees="">Charger les données du jeu</BoutonEquerre>
            </>
          )}
          {etatManifest.etat === "en-cours" && (
            <PastilleEtat etat="en-cours">Données du jeu · {etape ?? "…"}</PastilleEtat>
          )}
          {etatManifest.etat === "pret" && <PastilleEtat etat="pret">Données du jeu prêtes</PastilleEtat>}
          {etatManifest.etat === "erreur" && (
            <>
              <PastilleEtat etat="erreur">Données du jeu : échec</PastilleEtat>
              <BoutonEquerre onClick={onDemanderChargement} data-reessayer-donnees="">Réessayer</BoutonEquerre>
            </>
          )}
          {partage && pastilleInventaire(partage.etat, partage.chargeA)}
          {simulationActive && (
            <>
              <PastilleEtat etat="simule">{nbSimulations} simulation(s) active(s)</PastilleEtat>
              <BoutonEquerre onClick={onVoirSimulations} data-voir-simulations-barre="">Voir</BoutonEquerre>
            </>
          )}
          {/* FR : ⚠️ CHANGÉ (15/12/2026, lot B, B4.1, revue #94) : « Actualiser » en SÉQUENTIEL — d'abord onActualiser() (testerConnexion, relit le compte), PUIS partage?.charger() (inventaire) — et grisé pendant toute l'opération. / EN: "Refresh" is SEQUENTIAL — onActualiser() first, then partage?.charger() — and disabled during the whole operation. */}
          <BoutonEquerre
            onClick={async () => {
              setEnCoursActualisation(true);
              try {
                await onActualiser();
                await partage?.charger();
              } finally {
                setEnCoursActualisation(false);
              }
            }}
            disabled={enCours || enCoursActualisation}
            data-actualiser-barre=""
          >
            Actualiser
          </BoutonEquerre>
          <span style={{ flex: 1 }} />
          {/* ⚠️ CHANGÉ (19/12/2026, lot B, finitions b5, demande d'Ory : « Détails » comme ailleurs) : texte « Détail » → « Détails » ; data-detail-barre / aria-* / id inchangés. / EN: CHANGED - label "Détail" → "Détails"; data-detail-barre / aria-* / id unchanged. */}
          <BoutonEquerre
            aria-expanded={ouvert}
            aria-controls="detail-barre-pret"
            onClick={() => setOuvert((o) => !o)}
            data-detail-barre=""
          >
            Détails
          </BoutonEquerre>
        </>
      )}
    </div>
  );

  // FR : pastilles du DÉTAIL (5 lignes) — Collections et Index des perks déduits du Manifest (textes non imposés par la spec pour ces deux lignes). / EN: DETAIL pills (5 rows) — Collections and Perks index derived from the Manifest.
  const perksEnCours = !!baseEtape && baseEtape.startsWith("Préparation des perks");
  const detail = (
    <div className="fa-encart" id="detail-barre-pret" data-detail-barre-pret="" style={{ marginTop: "0.5rem", padding: "0.75rem 1rem" }}>
      {telechargement && (
        <div style={{ display: "flex", gap: "0.75rem", alignItems: "center", flexWrap: "wrap", marginBottom: "0.5rem" }}>
          <p style={{ margin: 0, flex: "1 1 30rem" }} data-paragraphe-telechargement="">
            Les données du jeu (environ 200 Mo la première fois, puis seulement les mises à jour) se chargent maintenant. Sans elles, l'appli ne peut pas afficher correctement vos objets : noms, icônes, perks et scores.
          </p>
          <BoutonEquerre onClick={() => { setAnnule(true); onDemanderAnnulation(); }} data-annuler-chargement="">Annuler le chargement</BoutonEquerre>
        </div>
      )}
      {annule && etatManifest.etat === "absent" && (
        <div style={{ display: "flex", gap: "0.75rem", alignItems: "center", flexWrap: "wrap", marginBottom: "0.5rem" }}>
          <p style={{ margin: 0, flex: "1 1 30rem" }} data-paragraphe-annule="">
            Chargement annulé. Sans les données du jeu, l'appli ne peut pas afficher correctement vos objets.
          </p>
          <BoutonEquerre onClick={onDemanderChargement} data-charger-donnees="">Charger les données du jeu</BoutonEquerre>
        </div>
      )}
      {/* FR : ⚠️ CHANGÉ (15/12/2026, lot B, B4.2, revue #94) : verticalAlign "top" sur tous les <th>/<td> du tableau, pour que l'en-tête de ligne reste en face de sa pastille quand la liste « ✓ » s'affiche. / EN: verticalAlign "top" on all table cells so row headers stay aligned with their pill. */}
      <table style={{ borderCollapse: "collapse" }}>
        <tbody>
          <tr>
            <th scope="row" style={{ textAlign: "left", padding: "0.25rem 1rem 0.25rem 0", fontWeight: 600, verticalAlign: "top" }}>Compte</th>
            <td style={{ verticalAlign: "top" }}>
              {enCours
                ? <PastilleEtat etat="en-cours">Lecture du compte…</PastilleEtat>
                : <PastilleEtat etat="pret">{nomBungie ?? "Compte"} · connecté</PastilleEtat>}
              {/* FR : ⚠️ CHANGÉ (15/12/2026, lot B, B7.3 ; 18/12/2026, lot B, finitions, défaut B7 de la recette) : erreur de compte → <MessageDefaut> (contexte connexion) AVEC le bouton d'action du catalogue : pour FA-RES-01, « Réessayer » relance la même lecture que « Actualiser » (onActualiser). / EN: account error → <MessageDefaut> (connexion context) WITH the catalogue action button: for FA-RES-01, "Réessayer" re-runs the same read as "Actualiser" (onActualiser). */}
              {erreurTest && (() => { const d = interpreterErreur(new Error(erreurTest), "connexion"); return <MessageDefaut code={d.code} detail={d.detail} valeurs={d.valeurs} actions={{ "Réessayer": () => { void onActualiser(); } }} />; })()}
            </td>
          </tr>
          <tr>
            <th scope="row" style={{ textAlign: "left", padding: "0.25rem 1rem 0.25rem 0", fontWeight: 600, verticalAlign: "top" }}>Données du jeu</th>
            <td style={{ verticalAlign: "top" }}>
              {etatManifest.etat === "absent" && <PastilleEtat etat="attente">Données du jeu absentes</PastilleEtat>}
              {etatManifest.etat === "en-cours" && <PastilleEtat etat="en-cours">Données du jeu · {etape ?? "…"}</PastilleEtat>}
              {etatManifest.etat === "pret" && <PastilleEtat etat="pret">Données du jeu prêtes</PastilleEtat>}
              {etatManifest.etat === "erreur" && <PastilleEtat etat="erreur">Données du jeu : échec</PastilleEtat>}
              {/* FR : ⚠️ AJOUT (15/12/2026, lot B, B7.3 ; 18/12/2026, finitions) : l'erreur brute du chargement des données du jeu → <MessageDefaut> (contexte manifest) AVEC ses boutons d'action du catalogue (« Charger les données du jeu », « Relancer », « Retélécharger », « Réessayer » → onDemanderChargement) ; l'état « absent » garde son paragraphe exact de B4. / EN: raw game-data error → <MessageDefaut> (manifest context) WITH its catalogue action buttons (→ onDemanderChargement); the "absent" state keeps its exact B4 paragraph. */}
              {etatManifest.etat === "erreur" && etatManifest.erreur && (() => { const d = interpreterErreur(new Error(etatManifest.erreur), "manifest"); return <MessageDefaut code={d.code} detail={d.detail} valeurs={d.valeurs} actions={{ "Charger les données du jeu": onDemanderChargement, "Relancer": onDemanderChargement, "Retélécharger": onDemanderChargement, "Réessayer": onDemanderChargement }} />; })()}
              {etatManifest.etat === "en-cours" && etapesPassees.length > 0 && (
                // FR : ⚠️ CHANGÉ (15/12/2026, lot B, B4.2, revue #94) : plus de puce devant la coche — listStyle "none" et paddingLeft 0, on n'affiche que « ✓ … ». / EN: no bullet before the checkmark anymore — only « ✓ … ».
                <ul style={{ margin: "0.25rem 0 0", paddingLeft: 0, listStyle: "none" }} data-etapes-passees="">
                  {etapesPassees.map((e) => <li key={e}>✓ {e}</li>)}
                </ul>
              )}
            </td>
          </tr>
          <tr>
            <th scope="row" style={{ textAlign: "left", padding: "0.25rem 1rem 0.25rem 0", fontWeight: 600, verticalAlign: "top" }}>Inventaire</th>
            <td style={{ verticalAlign: "top" }}>
              {partage ? pastilleInventaire(partage.etat, partage.chargeA) : <PastilleEtat etat="attente">Inventaire en attente</PastilleEtat>}
              {/* FR : ⚠️ AJOUT (15/12/2026, lot B, B7.3) : erreur brute de l'inventaire partagé → <MessageDefaut> (contexte inventaire), action « Actualiser l'inventaire » → partage.charger(). ⚠️ CHANGÉ (18/12/2026, lot B, finitions b2, recette) : « Réessayer » (action du catalogue pour FA-RES-01/RES-03/RES-04/RES-05/INV-02…) est aussi branchée → partage.charger() — sinon le FA-RES-01 de la ligne Inventaire n'avait aucun bouton d'action. / EN: raw shared-inventory error → <MessageDefaut> (inventaire context), action "Actualiser l'inventaire" → partage.charger(). CHANGED (18/12/2026, finitions b2): "Réessayer" (catalogue action) also wired → partage.charger(). */}
              {partage?.etat === "erreur" && partage.erreur != null && (() => { const d = interpreterErreur(partage.erreur, "inventaire"); return <MessageDefaut code={d.code} detail={d.detail} valeurs={d.valeurs} actions={{ "Actualiser l'inventaire": () => { void partage.charger(); }, "Réessayer": () => { void partage.charger(); } }} />; })()}
            </td>
          </tr>
          <tr>
            <th scope="row" style={{ textAlign: "left", padding: "0.25rem 1rem 0.25rem 0", fontWeight: 600, verticalAlign: "top" }}>Collections</th>
            <td style={{ verticalAlign: "top" }}>{etatManifest.etat === "pret"
              ? <PastilleEtat etat="pret">Collections prêtes</PastilleEtat>
              : <PastilleEtat etat="attente">Collections en attente</PastilleEtat>}</td>
          </tr>
          <tr>
            <th scope="row" style={{ textAlign: "left", padding: "0.25rem 1rem 0.25rem 0", fontWeight: 600, verticalAlign: "top" }}>Index des perks</th>
            <td style={{ verticalAlign: "top" }}>{etatManifest.etat === "pret"
              ? <PastilleEtat etat="pret">Index des perks prêt</PastilleEtat>
              : perksEnCours
                ? <PastilleEtat etat="en-cours">Préparation des perks…</PastilleEtat>
                : <PastilleEtat etat="attente">Index des perks en attente</PastilleEtat>}</td>
          </tr>
        </tbody>
      </table>
    </div>
  );

  return (
    <>
      {barre}
      {ouvert && connecte && detail}
    </>
  );
}
