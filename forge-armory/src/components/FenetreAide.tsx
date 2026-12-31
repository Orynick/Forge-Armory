// FR : ⚠️ AJOUT (30/12/2026, ergonomie lot C3, C3-2) - fenêtre d'aide responsive, recherche, lexique, fiches FA, score et crédits.
// EN: ADDED - responsive help window with search, glossary, FA cards, score and credits.
// FR : ⚠️ CHANGÉ (30/12/2026, ergonomie lot C3, C3-2, relecture) - messages dans la liste des codes et retours vers les listes (décisions d'Ory).
// EN: CHANGED - messages in the code list and back-to-list controls (Ory's decisions).
import { Fragment, useEffect, useId, useState, type ReactNode } from "react";
import { FICHES_FA, LEXIQUE, MESURES_PILIERS, PHRASE_PONDERATION, PHRASE_SCORE, RUBRIQUES, type EntreeLexique, type IdRubrique } from "../data/aide";
import { LIBELLES_PILIER, ORDRE_PILIERS } from "../data/piliers";
import { chercherDansAide, normaliserAide, type ResultatAide } from "../lib/aide/rechercheAide";
import { entreeDeCode, type CodeDefaut } from "../lib/codesDefaut";
import { POIDS_PILIERS } from "../lib/scoring/pillars";
import type { CibleAide } from "./AideContexte";
import ContenuCredits from "./ContenuCredits";
import Modale from "./Modale";
import { TEXTE_EXPLICATION_SCORE } from "./PanneauResultat";
import BoutonEquerre from "./charte/BoutonEquerre";
import PastilleEtat from "./charte/PastilleEtat";
import { useAide } from "./AideContexte";
import { ContenuSectionChangelog } from "./FenetreNouveautes";
import { sectionChangelog } from "../lib/aide/nouveautes";
import { versionCourte } from "../lib/presentation";
import contenuChangelogDefaut from "../../CHANGELOG.md?raw";
// FR : ⚠️ CHANGÉ (30/12/2026, ergonomie lot C3, C3-4) - les rubriques présentation/nouveautés ouvrent les vraies fenêtres et le Changelog existant.
// EN: CHANGED - presentation/what's new rubriques open the real windows and the existing Changelog.
// FR : ⚠️ CHANGÉ (30/12/2026, ergonomie, C3 corrections chasse) - #3 : les requêtes longues sans espace passent à la ligne dans le message sans résultat.
// EN: CHANGED - bug-hunt #3: long queries without spaces wrap in the no-result message.
// FR : ⚠️ CHANGÉ (31/12/2026, ergonomie, C3 recette d'Ory) - tableau des poids : colonnes des contextes élargies (9 % → 12 %, « Ce qu'il mesure » 40 % → 30 %, « Pilier » 24 % → 22 %) et en-têtes des contextes sans coupure en plein mot (« Roaming » coupé sur deux lignes, relevé par Ory). Sous 700 px, comportement inchangé (chantier smartphone).
// EN: CHANGED - weights table: wider context columns and no mid-word break in their headers ("Roaming" was split over two lines). Below 700px unchanged (smartphone work).

const LEXIQUE_TRIES = [...LEXIQUE].sort((a, b) => a.terme.localeCompare(b.terme, "fr"));
const CONTEXTES_POIDS = [
  { cle: "neutre", titre: "Neutre" },
  { cle: "roaming", titre: "Roaming" },
  { cle: "dps", titre: "DPS" },
  { cle: "pvp", titre: "PvP" },
] as const;
const FAMILLES_FA = [
  { prefixe: "FA-CNX", titre: "Connexion (FA-CNX)" },
  { prefixe: "FA-RES", titre: "Réseau et serveurs (FA-RES)" },
  { prefixe: "FA-MAN", titre: "Données du jeu (FA-MAN)" },
  { prefixe: "FA-INV", titre: "Inventaire (FA-INV)" },
  { prefixe: "FA-JEU", titre: "Actions en jeu (FA-JEU)" },
  { prefixe: "FA-STO", titre: "Enregistrement (FA-STO)" },
  { prefixe: "FA-APP", titre: "Autre (FA-APP)" },
] as const;
const TEXTE_SCORE_SANS_ICONE = TEXTE_EXPLICATION_SCORE.replace(/^ℹ️\s*/, "");
const STYLE_LIEN = { background: "none", border: 0, color: "#7aa2f7", cursor: "pointer", padding: 0, minHeight: "22px", textDecoration: "underline", font: "inherit" } as const;
const CSS_AIDE = `
.fa-aide__colonnes { display: grid; grid-template-columns: 230px minmax(0, 1fr); gap: 20px; align-items: start; }
.fa-aide__table { width: 100%; border-collapse: collapse; table-layout: fixed; font-size: 0.75rem; }
.fa-aide__table th, .fa-aide__table td { padding: 0.375rem 0.25rem; border-bottom: 1px solid #3a3f4b; vertical-align: top; overflow-wrap: anywhere; }
.fa-aide__table thead th { color: var(--fa-texte-2); font-weight: 600; }
.fa-aide__table th:nth-child(1) { width: 22%; }
.fa-aide__table th:nth-child(2) { width: 30%; }
.fa-aide__table th:nth-child(n+3) { width: 12%; }
.fa-aide__table thead th:nth-child(n+3) { overflow-wrap: normal; }
@media (max-width: 700px) {
  .fa-aide__colonnes { grid-template-columns: minmax(0, 1fr); }
  .fa-aide__table { font-size: 0.6875rem; }
  .fa-aide__table th, .fa-aide__table td { padding: 0.25rem 0.125rem; }
  .fa-aide__table thead th:nth-child(n+3) { overflow-wrap: anywhere; }
}
`;

interface SegmentAide {
  texte: string;
  surligne: boolean;
}

function normaliserCaractereAide(caractere: string): string {
  return caractere.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/’/g, "'");
}

function segmentsAide(texte: string, requete: string): SegmentAide[] {
  const termes = normaliserAide(requete).split(" ").filter(Boolean);
  if (!texte || termes.length === 0) return [{ texte, surligne: false }];
  let normalise = "";
  const indexOrigine: number[] = [];
  for (let i = 0; i < texte.length; i++) {
    const caractereNormalise = normaliserCaractereAide(texte[i]);
    for (let j = 0; j < caractereNormalise.length; j++) {
      normalise += caractereNormalise[j];
      indexOrigine.push(i);
    }
  }
  const plages: Array<[number, number]> = [];
  for (const terme of termes) {
    let position = 0;
    while ((position = normalise.indexOf(terme, position)) !== -1) {
      plages.push([indexOrigine[position], indexOrigine[position + terme.length - 1] + 1]);
      position += terme.length;
    }
  }
  if (plages.length === 0) return [{ texte, surligne: false }];
  plages.sort((a, b) => a[0] - b[0]);
  const fusion: Array<[number, number]> = [];
  for (const plage of plages) {
    const dernier = fusion[fusion.length - 1];
    if (dernier && plage[0] <= dernier[1]) dernier[1] = Math.max(dernier[1], plage[1]);
    else fusion.push(plage);
  }
  const segments: SegmentAide[] = [];
  let curseur = 0;
  for (const [debut, fin] of fusion) {
    if (debut > curseur) segments.push({ texte: texte.slice(curseur, debut), surligne: false });
    segments.push({ texte: texte.slice(debut, fin), surligne: true });
    curseur = fin;
  }
  if (curseur < texte.length) segments.push({ texte: texte.slice(curseur), surligne: false });
  return segments;
}

function TexteSurligne({ texte, requete }: { texte: string; requete: string }) {
  return (
    <>
      {segmentsAide(texte, requete).map((segment, index) => segment.surligne
        ? <mark key={index} className="fa-surlignage">{segment.texte}</mark>
        : <span key={index}>{segment.texte}</span>)}
    </>
  );
}

function rubriqueDeCible(cible: CibleAide): IdRubrique {
  if ("rubrique" in cible) return cible.rubrique;
  return "lexique" in cible ? "lexique" : "que-faire-si";
}

function messageSansParametres(code: CodeDefaut): string {
  return entreeDeCode(code).message.replace(/\{(?:N|M|compte|raison)\}/g, "…");
}

function DefinitionLexique({ entree, requete, onChoisir, onRetour }: { entree: EntreeLexique; requete: string; onChoisir: (id: string) => void; onRetour?: () => void }) {
  const lies = (entree.voirAussi ?? []).map((id) => LEXIQUE.find((candidate) => candidate.id === id)).filter((candidate): candidate is EntreeLexique => Boolean(candidate));
  return (
    <div data-definition-lexique={entree.id}>
      {onRetour && <button type="button" data-retour-lexique="" onClick={onRetour} style={{ ...STYLE_LIEN, display: "block", marginBottom: "0.75rem" }}>← Tous les termes</button>}
      <h3 style={{ marginTop: 0, fontSize: "1rem" }}><TexteSurligne texte={entree.terme} requete={requete} /></h3>
      <p><TexteSurligne texte={entree.definition} requete={requete} /></p>
      {lies.length > 0 && (
        <p style={{ color: "var(--fa-texte-2)" }}>
          Voir aussi :{" "}
          {lies.map((lie, index) => (
            <Fragment key={lie.id}>
              {index > 0 && ", "}
              <button type="button" data-terme-lexique={lie.id} onClick={() => onChoisir(lie.id)} style={STYLE_LIEN}>{lie.terme}</button>
            </Fragment>
          ))}
        </p>
      )}
    </div>
  );
}

function DetailFiche({ code, requete, onRetour }: { code: CodeDefaut; requete: string; onRetour?: () => void }) {
  const catalogue = entreeDeCode(code);
  const fiche = FICHES_FA.find((candidate) => candidate.code === code);
  if (!fiche) return null;
  const pastille = catalogue.gravite === "bloquant"
    ? { etat: "erreur", mot: "Bloquant" } as const
    : catalogue.gravite === "attention"
      ? { etat: "perime", mot: "Attention" } as const
      : { etat: "en-cours", mot: "Info" } as const;
  return (
    <div data-fiche-aide-ouverte={code}>
      {onRetour && <button type="button" data-retour-fiches="" onClick={onRetour} style={{ ...STYLE_LIEN, display: "block", marginBottom: "0.75rem" }}>← Tous les codes</button>}
      <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
        <PastilleEtat etat={pastille.etat}>{pastille.mot}</PastilleEtat>
        <strong>{code}</strong>
      </div>
      <p><TexteSurligne texte={messageSansParametres(code)} requete={requete} /></p>
      {catalogue.rienNaBouge && <p>Ce qui n'a pas bougé : <TexteSurligne texte={catalogue.rienNaBouge} requete={requete} /></p>}
      <p>Pourquoi : <TexteSurligne texte={fiche.pourquoi} requete={requete} /></p>
      <p>Que faire : <TexteSurligne texte={fiche.queFaire} requete={requete} /></p>
      {catalogue.action && <p>Bouton proposé : « <TexteSurligne texte={catalogue.action} requete={requete} /> »</p>}
    </div>
  );
}

function ContenuScore({ requete }: { requete: string }) {
  const parties = TEXTE_SCORE_SANS_ICONE.split("cohérence théorique");
  return (
    <div data-comprendre-score="">
      <p>
        {parties.map((partie, index) => (
          <Fragment key={index}>
            {index > 0 && <strong><TexteSurligne texte="cohérence théorique" requete={requete} /></strong>}
            <TexteSurligne texte={partie} requete={requete} />
          </Fragment>
        ))}
      </p>
      <p><TexteSurligne texte={PHRASE_SCORE} requete={requete} /></p>
      <table className="fa-aide__table" data-poids-piliers="">
        <thead>
          <tr>{["Pilier", "Ce qu'il mesure", ...CONTEXTES_POIDS.map((contexte) => contexte.titre)].map((titre) => <th key={titre} scope="col">{titre}</th>)}</tr>
        </thead>
        <tbody>
          {ORDRE_PILIERS.map((cle) => (
            <tr key={cle} data-pilier={cle}>
              <th scope="row"><TexteSurligne texte={LIBELLES_PILIER[cle]} requete={requete} /></th>
              <td><TexteSurligne texte={MESURES_PILIERS[cle]} requete={requete} /></td>
              {CONTEXTES_POIDS.map((contexte) => <td key={contexte.cle} data-contexte={contexte.cle}>{Math.round(POIDS_PILIERS[contexte.cle][cle] * 100)} %</td>)}
            </tr>
          ))}
        </tbody>
      </table>
      <p><TexteSurligne texte={PHRASE_PONDERATION} requete={requete} /></p>
    </div>
  );
}

export default function FenetreAide({ cible, onFermer, contenuChangelog = contenuChangelogDefaut }: { cible: CibleAide; onFermer: () => void; contenuChangelog?: string }) {
  // FR : ⚠️ AJOUT (30/12/2026, ergonomie lot C3, C3-4) - actions du fournisseur unique, sans effet hors provider. / EN: single-provider actions, no-op outside the provider.
  const { ouvrirPresentation, ouvrirChangelog } = useAide();
  const idRecherche = useId();
  const [rubrique, setRubrique] = useState<IdRubrique>(() => rubriqueDeCible(cible));
  const [lexiqueOuvert, setLexiqueOuvert] = useState<string | null>(() => "lexique" in cible ? cible.lexique : null);
  const [ficheOuverte, setFicheOuverte] = useState<CodeDefaut | null>(() => "fiche" in cible ? cible.fiche : null);
  const [requete, setRequete] = useState("");
  const [indexResultat, setIndexResultat] = useState(0);

  useEffect(() => {
    setRubrique(rubriqueDeCible(cible));
    setLexiqueOuvert("lexique" in cible ? cible.lexique : null);
    setFicheOuverte("fiche" in cible ? cible.fiche : null);
    setRequete("");
    setIndexResultat(0);
  }, [cible]);

  const rechercheActive = normaliserAide(requete).length >= 2;
  const recherche: ReturnType<typeof chercherDansAide> = rechercheActive ? chercherDansAide(requete) : { resultats: [] };
  const resultatCourant: ResultatAide | undefined = recherche.resultats[indexResultat] ?? recherche.resultats[0];
  const indexCourant = resultatCourant ? recherche.resultats.indexOf(resultatCourant) : -1;
  const entreeOuverte = lexiqueOuvert ? LEXIQUE.find((entree) => entree.id === lexiqueOuvert) : undefined;
  const versionActuelle = versionCourte(__VERSION_APP__);
  const sectionNouveautes = sectionChangelog(contenuChangelog, versionActuelle);
  const estSite = typeof __WEB__ !== "undefined" && __WEB__;

  const revenirAuxRubriques = () => {
    setRequete("");
    setIndexResultat(0);
  };
  const choisirRubrique = (id: IdRubrique) => {
    setRubrique(id);
    setLexiqueOuvert(null);
    setFicheOuverte(null);
    revenirAuxRubriques();
  };
  const ouvrirLexique = (id: string) => {
    setRubrique("lexique");
    setLexiqueOuvert(id);
    setFicheOuverte(null);
    revenirAuxRubriques();
  };
  const ouvrirFiche = (code: CodeDefaut) => {
    setRubrique("que-faire-si");
    setFicheOuverte(code);
    setLexiqueOuvert(null);
    revenirAuxRubriques();
  };

  let contenu: ReactNode;
  if (rechercheActive) {
    if (!resultatCourant) {
      contenu = <p role="status" data-aucun-resultat-aide="" style={{ overflowWrap: "anywhere" }}>Aucun résultat pour « {requete.trim()} ». Essayez un autre mot, ou parcourez les rubriques.</p>;
    } else {
      const synonymeVisible = recherche.synonyme && resultatCourant.type === "lexique" && resultatCourant.titre === recherche.synonyme.terme;
      contenu = (
        <>
          {synonymeVisible && recherche.synonyme && (
            <p data-synonyme-aide="" style={{ color: "var(--fa-texte-2)", fontSize: "0.75rem" }}>
              <TexteSurligne texte={`${resultatCourant.origine} · « ${recherche.synonyme.tape} » vous a mené à ${recherche.synonyme.terme}, le terme du jeu`} requete={requete} />
            </p>
          )}
          {resultatCourant.type === "lexique" && (() => {
            const entree = LEXIQUE.find((candidate) => candidate.id === resultatCourant.id);
            return entree ? <DefinitionLexique entree={entree} requete={requete} onChoisir={ouvrirLexique} /> : null;
          })()}
          {resultatCourant.type === "fiche" && <DetailFiche code={resultatCourant.code} requete={requete} />}
          {resultatCourant.type === "score" && <ContenuScore requete={requete} />}
        </>
      );
    }
  } else if (rubrique === "presentation") {
    contenu = (
      <>
        <p>Les six écrans du premier lancement, pour retrouver l'essentiel de l'appli.</p>
        {/* FR : ⚠️ AJOUT (30/12/2026, ergonomie lot C3, C3-4) - remplace l'aide par la présentation à l'écran 1. / EN: replaces help with the presentation at screen 1. */}
        <BoutonEquerre type="button" data-revoir-presentation="" onClick={() => ouvrirPresentation(1)}>Revoir la présentation</BoutonEquerre>
      </>
    );
  } else if (rubrique === "score") {
    contenu = <ContenuScore requete="" />;
  } else if (rubrique === "lexique") {
    contenu = entreeOuverte ? (
      <DefinitionLexique entree={entreeOuverte} requete="" onChoisir={ouvrirLexique} onRetour={() => setLexiqueOuvert(null)} />
    ) : (
      <div data-liste-lexique="">
        {LEXIQUE_TRIES.map((entree) => (
          <button key={entree.id} type="button" data-terme-lexique={entree.id} onClick={() => ouvrirLexique(entree.id)} style={{ display: "block", width: "100%", margin: "0 0 0.375rem", padding: "0.375rem", textAlign: "left", background: "none", border: 0, color: "var(--fa-texte)", cursor: "pointer", font: "inherit", minHeight: "22px" }}>
            {entree.terme}
          </button>
        ))}
      </div>
    );
  } else if (rubrique === "que-faire-si") {
    contenu = ficheOuverte ? <DetailFiche code={ficheOuverte} requete="" onRetour={() => setFicheOuverte(null)} /> : (
      <div data-liste-fiches="">
        {FAMILLES_FA.map((famille) => (
          <section key={famille.prefixe}>
            <h3 style={{ fontSize: "0.875rem", marginBottom: "0.5rem" }}>{famille.titre}</h3>
            <div style={{ marginBottom: "1rem" }}>
              {FICHES_FA.filter((fiche) => fiche.code.startsWith(famille.prefixe)).map((fiche) => (
                <button key={fiche.code} type="button" data-fiche-aide={fiche.code} onClick={() => ouvrirFiche(fiche.code)} style={{ ...STYLE_LIEN, boxSizing: "border-box", display: "block", width: "100%", margin: "0 0 0.375rem", padding: "0.375rem", textAlign: "left", whiteSpace: "normal", overflowWrap: "anywhere", minHeight: "28px" }}>
                  <strong>{fiche.code}</strong> · {messageSansParametres(fiche.code)}
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>
    );
  } else if (rubrique === "nouveautes") {
    contenu = (
      <>
        {sectionNouveautes !== null
          ? <ContenuSectionChangelog section={sectionNouveautes} />
          : <p>Les nouveautés de cette version seront écrites à sa sortie.</p>}
        {/* FR : ⚠️ AJOUT (30/12/2026, ergonomie lot C3, C3-4) - remplace l'aide par la fenêtre Changelog existante, avec ou sans section. / EN: replaces help with the existing Changelog window, with or without a section. */}
        <BoutonEquerre type="button" data-voir-changelog="" onClick={ouvrirChangelog} style={{ marginTop: "0.75rem" }}>Voir tout le Changelog</BoutonEquerre>
      </>
    );
  } else {
    contenu = (
      <div data-credits-aide="">
        <ContenuCredits />
        <p>Un problème, une idée ? Signalez-le sur la page du projet :</p>
        <p><a href="https://github.com/Orynick/Forge-Armory/issues" target="_blank" rel="noreferrer" style={{ color: "#7aa2f7" }}>github.com/Orynick/Forge-Armory/issues</a></p>
        <p style={{ color: "var(--fa-texte-2)", fontSize: "0.75rem" }}>Forge Armory {__VERSION_APP__} — {estSite ? "site" : "application installée"}</p>
      </div>
    );
  }

  return (
    <Modale titre="Aide" largeur={900} onFermer={onFermer} fermerSurFond>
      <div data-fenetre-aide="" style={{ fontSize: "0.875rem", color: "var(--fa-texte)" }}>
        <style>{CSS_AIDE}</style>
        <div style={{ marginBottom: "1rem" }}>
          <label htmlFor={idRecherche} style={{ display: "block", marginBottom: "0.375rem", fontWeight: 600 }}>Chercher un mot</label>
          <input
            id={idRecherche}
            type="search"
            value={requete}
            onChange={(evenement) => { setRequete(evenement.target.value); setIndexResultat(0); }}
            placeholder="Ex. : façonnée, Surcharge d'arme, FA-CNX-02"
            data-focus-initial=""
            data-recherche-aide=""
            autoComplete="off"
            style={{ boxSizing: "border-box", width: "100%", padding: "0.5rem", border: "1px solid #3a3f4b", borderRadius: 4, background: "#0d1118", color: "var(--fa-texte)", font: "inherit" }}
          />
        </div>
        <div className="fa-aide__colonnes">
          <div data-colonne-sommaire="" style={{ minWidth: 0 }}>
            {rechercheActive ? (
              <section aria-label="Résultats de la recherche">
                <p aria-live="polite" data-compte-resultats-aide="">{recherche.resultats.length} résultat{recherche.resultats.length === 1 ? "" : "s"}</p>
                <div>
                  {recherche.resultats.map((resultat, index) => (
                    <button
                      key={resultat.type === "lexique" ? resultat.id : resultat.type === "fiche" ? resultat.code : "score"}
                      type="button"
                      data-resultat-aide=""
                      data-index-resultat={index}
                      aria-current={index === indexCourant ? "true" : undefined}
                      onClick={() => setIndexResultat(index)}
                      style={{ display: "block", width: "100%", marginBottom: "0.375rem", padding: "0.5rem", textAlign: "left", background: "none", border: `1px solid ${index === indexCourant ? "#52a9c0" : "transparent"}`, borderRadius: 4, color: "var(--fa-texte)", cursor: "pointer", font: "inherit" }}
                    >
                      <strong style={{ display: "block", fontSize: "0.875rem", color: index === indexCourant ? "#8ff3ff" : "var(--fa-texte)" }}>{resultat.titre}</strong>
                      <span style={{ display: "block", marginTop: "0.25rem", color: "var(--fa-texte-2)", fontSize: "0.75rem" }}>{resultat.origine}</span>
                    </button>
                  ))}
                </div>
                <BoutonEquerre type="button" onClick={revenirAuxRubriques}>← Revenir aux rubriques</BoutonEquerre>
              </section>
            ) : (
              <nav aria-label="Rubriques de l'aide" data-sommaire-rubriques="">
                {RUBRIQUES.map((entree) => {
                  const actif = rubrique === entree.id;
                  return (
                    <button
                      key={entree.id}
                      type="button"
                      data-rubrique={entree.id}
                      aria-current={actif ? "true" : undefined}
                      onClick={() => choisirRubrique(entree.id)}
                      style={{ display: "block", width: "100%", marginBottom: "0.375rem", padding: "0.5rem", textAlign: "left", background: "none", border: `1px solid ${actif ? "#52a9c0" : "transparent"}`, borderRadius: 4, color: "var(--fa-texte)", cursor: "pointer", font: "inherit" }}
                    >
                      <strong style={{ display: "block", fontSize: "0.875rem", color: actif ? "#8ff3ff" : "var(--fa-texte)" }}>{entree.titre}</strong>
                      <span style={{ display: "block", marginTop: "0.25rem", color: "var(--fa-texte-2)", fontSize: "0.75rem" }}>{entree.id === "nouveautes" ? entree.resume.replace("{version}", versionActuelle) : entree.resume}</span>
                    </button>
                  );
                })}
              </nav>
            )}
          </div>
          <div data-colonne-contenu="" style={{ minWidth: 0 }}>{contenu}</div>
        </div>
      </div>
    </Modale>
  );
}
