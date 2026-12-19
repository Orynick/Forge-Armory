// FR : ⚠️ AJOUT (13/10/2026, v0.4.3) - vue « COLLECTION » de la Forge, ARMES (spécification du 12/10/2026, §3 et §5) : tout ce qui existe dans le jeu, « comme dans le jeu » : COULEURS normales pour une arme obtenue au moins une fois, teinte GRISÉE pour une arme jamais obtenue (état lu dans les collections du compte, lecture seule).
// Liste filtrable (type, emplacement, rareté, élément, archétype, source, obtention) avec recherche par nom ; clic sur une arme : fenêtre avec ses colonnes de perks possibles, SANS sélection. Les colonnes utilisent la MÊME fonction et les MÊMES règles d'ordre et d'étiquette que la popup « Détails » (`obtenirOptionsToutesColonnes`, `colonnesArme.ts`).
// L'interrupteur « Afficher les perks inutiles » (désactivé par défaut) réaffiche les colonnes cosmétiques normalement masquées, marquées « inutile ». Si les collections ne peuvent pas être lues, AUCUNE arme n'est grisée (pas de faux « jamais obtenue ») et la raison est affichée. Une arme hors des Collections du jeu n'a pas d'état : elle reste en couleurs.
// Liste affichée par pages de 60 (le catalogue en compte des milliers). EN: ⚠️ ADDED - Forge "Collection" view for weapons: colours if ever obtained, greyed if never, filters, search, perk columns with the same logic as the Details popup, and a "show useless perks" switch.
import FiligraneSaison from "./FiligraneSaison";
import BoutonEquerre from "./charte/BoutonEquerre";   // ⚠️ AJOUT (16/12/2026, lot B, B11-forge) : boutons texte en BoutonEquerre (règle 2). / EN: text buttons as BoutonEquerre (rule 2).
import IconeSaison from "./IconeSaison";
import MessagePrerequis from "./MessagePrerequis";   // ⚠️ AJOUT (12/12/2026, ergonomie lot A, A3.4)   // ⚠️ AJOUT (14/10/2026, v0.4.11)
import { useEffect, useMemo, useState } from "react";
import type { Database } from "sql.js";
import BoutonLireLore from "./BoutonLireLore";   // ⚠️ AJOUT (21/10/2026, Legendarium étape 5) : bouton « Lire le Lore » (fiche → page de Lore)
import BoutonAction from "./BoutonAction";   // ⚠️ AJOUT : la croix de la fenêtre devient le bouton charte « Fermer » (`actions.fermer`)
import type { DestinyMembership } from "../lib/bungie/api";
import { construireCatalogueArmes, filtrerArmes, valeursDistinctes, FILTRES_ARMES_PAR_DEFAUT, ArmeCatalogue, FiltresArmes } from "../lib/manifest/catalogueArmes";
import { construireIndexPerksArmes, suggestionsPerks } from "../lib/manifest/indexPerksArmes";   // ⚠️ AJOUT (30/11/2026, draft-stats-arme, lot 3) : recherche par perks
import type { IndexPerksArmes } from "../lib/manifest/indexPerksArmes";
import { lireCollections, classerObtention, ObtenusParCollectible } from "../lib/bungie/collections";
import { obtenirOptionsToutesColonnes, ELEMENTS_FILTRE } from "../lib/manifest/doctrine";
import { ordonnerColonnesPourAffichage } from "../lib/manifest/colonnesArme";
import { libelleElement as libelleElementCentral } from "../data/libellesElements";
import type { DamageElement } from "../types/build";
// FR : ⚠️ AJOUT (23/10/2026, audit) - styles partagés des fenêtres liste (dedup). / EN: ⚠️ ADDED - shared list-window styles (dedup).
import { couleurRarete, styleChamp } from "../lib/forge/stylesListes";
import { SessionExpiree } from "../lib/bungie/oauth";
import { obtenirDiagnosticPerksArme } from "../lib/manifest/diagnosticPerksArme";   // ⚠️ AJOUT (13/10/2026, v0.4.3) : diagnostic (npm run dev)
import IconesArme from "./IconesArme";
import ColonnesPerks from "./ColonnesPerks";   // ⚠️ AJOUT (13/10/2026, v0.4.4) : les quatre icônes de la carte
import { apparierPerksAmeliores, typeEstAmeliore, OptionJumelee } from "../lib/manifest/perksAmeliores";   // ⚠️ AJOUT (13/10/2026, v0.4.4) : perks améliorés
import { LigneCreditClarity, type PerkAffichee } from "./DescriptionClarity";   // ⚠️ CHANGÉ (19/12/2026, lot C1, C1-1) : la section « Community Research — Clarity » est retirée (spec §2.3), remplacée par la ligne de crédit ; les chiffres Clarity sont dans l'infobulle de chaque perk

const TAILLE_PAGE = 60;
const LIBELLES_SLOT = { cinetique: "Cinétique", energie: "Énergétique", lourde: "Lourde" } as const;
// FR : ⚠️ CHANGÉ (23/10/2026, audit) - `libelleElement` local remplacé par la version centralisée (`libellesElements.ts`), avec le cas « cinétique » géré ici (l'élément d'une arme cinétique est null côté filtre, mais le libellé affiché reste « Cinétique »).
// EN: ⚠️ CHANGED - local `libelleElement` replaced by the centralised one, with the "kinetic" case handled here.
const libelleElement = (el: string | null) => (!el ? "" : el === "cinetique" ? "Cinétique" : libelleElementCentral(el as DamageElement));



interface Props {
  db: Database | null;
  membership: DestinyMembership | null;
  /** FR : ⚠️ AJOUT (21/10/2026, Legendarium étape 5) - clic du bouton « Lire le Lore » (fiche Détails → Legendarium). / EN: ⚠️ ADDED - "Read the Lore" click (Details sheet → Legendarium). */
  onLireLore?: (itemHash: number, nomObjet: string) => void;
}

export default function CollectionArmes({ db, membership, onLireLore }: Props) {
  const [armes, setArmes] = useState<ArmeCatalogue[] | null>(null);
  const [lues, setLues] = useState(0);
  const [erreur, setErreur] = useState<string | null>(null);
  const [obtenus, setObtenus] = useState<ObtenusParCollectible | null>(null);
  const [raisonCollections, setRaisonCollections] = useState<string | null>(null);
  const [filtres, setFiltres] = useState<FiltresArmes>(FILTRES_ARMES_PAR_DEFAUT);
  // FR : ⚠️ AJOUT (30/11/2026, lot 3) - champ « Perks » : texte saisi, index des perks possibles (construit au premier usage, par morceaux, avec progression).
  const [perksTexte, setPerksTexte] = useState("");
  const [indexPerks, setIndexPerks] = useState<IndexPerksArmes | null>(null);
  const [indexEnCours, setIndexEnCours] = useState(false);
  const [indexLues, setIndexLues] = useState(0);
  const [affichees, setAffichees] = useState(TAILLE_PAGE);
  const [ouverte, setOuverte] = useState<ArmeCatalogue | null>(null);
  const [voirInutiles, setVoirInutiles] = useState(false);
  const [diagnostic, setDiagnostic] = useState<string | null>(null);   // ⚠️ v0.4.3 : texte du diagnostic des perks (npm run dev seulement)

  // FR : le catalogue se construit (une fois par Manifest) pendant que l'écran reste réactif.
  useEffect(() => {
    setArmes(null); setErreur(null); setLues(0);
    if (!db) return;
    let annule = false;
    construireCatalogueArmes(db, { onProgression: (n) => !annule && setLues(n) })
      .then((liste) => !annule && setArmes(liste))
      .catch((e) => !annule && setErreur((e as Error).message));
    return () => { annule = true; };
  }, [db]);

  // FR : les collections du compte (lecture seule) ; toute erreur est expliquée et rien n'est grisé.
  useEffect(() => {
    setObtenus(null); setRaisonCollections(null);
    if (!membership) { setRaisonCollections("vous n'êtes pas connecté à Bungie"); return; }
    let annule = false;
    lireCollections(membership)
      .then((r) => { if (annule) return; if (r.ok) setObtenus(r.obtenus); else setRaisonCollections(r.raison); })
      .catch((e) => !annule && setRaisonCollections(e instanceof SessionExpiree ? "votre session Bungie a expiré : reconnectez-vous" : (e as Error).message));
    return () => { annule = true; };
  }, [membership]);

  const obtentionDe = (a: ArmeCatalogue) => classerObtention(a.collectibleHash, obtenus);
  // ⚠️ lot 3 : le filtre par perks s'appuie sur l'index (null tant qu'il n'est pas construit : aucun résultat, la progression s'affiche).
  const resultats = useMemo(() => (armes ? filtrerArmes(armes, filtres, (a) => classerObtention(a.collectibleHash, obtenus), indexPerks) : []), [armes, filtres, obtenus, indexPerks]);
  const modifier = (p: Partial<FiltresArmes>) => { setFiltres((f) => ({ ...f, ...p })); setAffichees(TAILLE_PAGE); };
  // FR : ⚠️ lot 3, point 5 : au PREMIER usage du champ « Perks », l'index des perks possibles de toutes les armes est lu PAR MORCEAUX, avec progression ; ensuite c'est instantané (cache par Manifest).
  const demarrerIndex = () => {
    if (!db || !armes || indexPerks || indexEnCours) return;
    setIndexEnCours(true); setIndexLues(0);
    construireIndexPerksArmes(db, armes.map((a) => a.hash), { onProgression: (n) => setIndexLues(n) })
      .then((idx) => { setIndexPerks(idx); setIndexEnCours(false); })
      .catch(() => setIndexEnCours(false));
  };
  const suggestions = useMemo(() => (indexPerks ? suggestionsPerks(indexPerks, perksTexte) : []), [indexPerks, perksTexte]);
  const colonnes = useMemo(() => (db && ouverte ? ordonnerColonnesPourAffichage(obtenirOptionsToutesColonnes(db, ouverte.hash, [], { inclureMasquees: voirInutiles })) : []), [db, ouverte, voirInutiles]);
  // FR : ⚠️ AJOUT (13/10/2026, v0.4.4) - chaque perk avec sa VERSION AMÉLIORÉE incluse (spécification du 12/10/2026 : « les perks possibles s'affichent avec leur version améliorée incluse »). Appariement fait par `lib/manifest/perksAmeliores.ts` d'après les diagnostics de l'utilisateur ; les colonnes masquées (cosmétiques, ornements) ne sont jamais appariées. / EN: ⚠️ ADDED - each perk with its enhanced twin.
  const colonnesAffichees = useMemo(() => colonnes.map((col) => ({ col, items: (!db || col.masquee ? col.options.map((option): OptionJumelee<typeof option> => ({ option })) : apparierPerksAmeliores(col.options, (o) => typeEstAmeliore(db, o.hash))) })), [colonnes, db]);
  // FR : ⚠️ AJOUT (30/11/2026, draft-stats-arme, lot 4) - perks affichées (base + améliorée, dédoublonnées) ; ⚠️ CHANGÉ (19/12/2026, lot C1, C1-1) : elles servent à la LIGNE DE CRÉDIT Clarity de la fenêtre, plus à une section.
  const perksPourClarity = useMemo<PerkAffichee[]>(() => {
    const vus = new Set<number>();
    const liste: PerkAffichee[] = [];
    for (const c of colonnesAffichees) {
      for (const item of c.items) {
        for (const opt of [item.option, item.ameliore]) {
          if (!opt || vus.has(opt.hash)) continue;
          vus.add(opt.hash);
          liste.push({ hash: opt.hash, nom: opt.nom });
        }
      }
    }
    return liste;
  }, [colonnesAffichees]);

  if (!db) return <MessagePrerequis manifestManquant quoi="parcourir la collection d'armes" />;   // ⚠️ CHANGÉ (12/12/2026, A3.4)
  if (erreur) return <p style={{ fontSize: "0.9rem", color: "#e08080" }}>⚠️ Impossible de lire les armes dans les données du jeu : {erreur}</p>;
  if (!armes) return <p role="status" style={{ fontSize: "0.9rem", color: "#9a968a" }}>Lecture des armes dans les données du jeu… {lues > 0 ? `${lues} armes trouvées` : ""}</p>;

  const menu = (nom: string, valeur: string, onChange: (v: string) => void, options: [string, string][], desactive = false) => (
    <select aria-label={nom} value={valeur} onChange={(e) => onChange(e.target.value)} disabled={desactive} style={styleChamp}>
      {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
    </select>
  );
  const enCollections = armes.filter((a) => a.collectibleHash).length;
  return (
    <div>
      <p role="status" data-collections={obtenus ? "lues" : "non-lues"} style={{ fontSize: "0.8rem", margin: "0 0 0.6rem", color: obtenus ? "#7fd88f" : "#e0c080" }}>
        {obtenus ? "✅ Collections du compte lues : les armes jamais obtenues sont grisées." : `⚠️ Collections du compte non lues (${raisonCollections ?? "lecture en cours…"}) : aucune arme n'est grisée.`}
      </p>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", marginBottom: "0.6rem" }}>
        <input type="search" aria-label="Rechercher une arme" placeholder="Rechercher par nom, type ou archétype…" value={filtres.texte} onChange={(e) => modifier({ texte: e.target.value })} style={{ ...styleChamp, minWidth: "16rem", flex: "1 1 16rem" }} />
        {menu("Type d'arme", filtres.type, (v) => modifier({ type: v }), [["tous", "Tous types d'arme"], ...valeursDistinctes(armes, "type").map((t): [string, string] => [t, t])])}
        {menu("Emplacement", filtres.slot, (v) => modifier({ slot: v as FiltresArmes["slot"] }), [["tous", "Tous emplacements"], ...(Object.entries(LIBELLES_SLOT) as [string, string][])])}
        {menu("Rareté", filtres.rarete, (v) => modifier({ rarete: v }), [["toutes", "Toutes raretés"], ...valeursDistinctes(armes, "rarete").map((t): [string, string] => [t, t])])}
        {menu("Élément", filtres.element, (v) => modifier({ element: v as FiltresArmes["element"] }), [["tous", "Tous les éléments"], ...ELEMENTS_FILTRE.map((el): [string, string] => [el, libelleElement(el)])])}
        {menu("Archétype", filtres.armature, (v) => modifier({ armature: v }), [["toutes", "Tous archétypes"], ...valeursDistinctes(armes, "armature").map((t): [string, string] => [t, t])])}
        {menu("Source", filtres.source, (v) => modifier({ source: v as FiltresArmes["source"] }), [["collections", `Collections du jeu (${enCollections})`], ["hors", `Hors Collections (${armes.length - enCollections})`], ["tout", `Tout (${armes.length})`]])}
        {menu("Obtention", filtres.obtention, (v) => modifier({ obtention: v as FiltresArmes["obtention"] }), [["toutes", "Obtenues ou non"], ["obtenues", "Obtenues"], ["jamais", "Jamais obtenues"]], !obtenus)}
        <BoutonEquerre taille="compacte" onClick={() => { setFiltres(FILTRES_ARMES_PAR_DEFAUT); setAffichees(TAILLE_PAGE); }}   /* ⚠️ CHANGÉ (16/12/2026, lot B, B11-forge, règle 2) - bouton texte → BoutonEquerre (attributs conservés, style géré par la charte). / EN: text button → BoutonEquerre. */>✕ Réinitialiser les filtres</BoutonEquerre>
      </div>
      {/* FR : ⚠️ AJOUT (30/11/2026, draft-stats-arme, lot 3) - champ « Perks » sous la barre de recherche : suggestions (noms FR du Manifest, à partir de 2 lettres), étiquettes supprimables (✕, max 4), case « Dans des colonnes différentes » (cochée par défaut). */}
      <div data-filtre-perks="" style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem", alignItems: "center", marginBottom: "0.6rem" }}>
        <div style={{ position: "relative" }}>
          <input aria-label="Rechercher par perks" data-input-perks="" placeholder="Perks : 2 lettres min… (ex. Frénésie)" value={perksTexte}
            onChange={(e) => { setPerksTexte(e.target.value); if (e.target.value.trim().length >= 2) demarrerIndex(); }}
            onFocus={() => { if (perksTexte.trim().length >= 2) demarrerIndex(); }}
            style={{ ...styleChamp, minWidth: "15rem" }} />
          {suggestions.length > 0 && (
            <div data-suggestions-perks="" style={{ position: "absolute", zIndex: 20, background: "#12151c", border: "1px solid #3a3f4b", borderRadius: 6, marginTop: 2, maxHeight: "14rem", overflowY: "auto", minWidth: "15rem" }}>
              {suggestions.map((sugg) => (
                <button key={sugg.cle} type="button" data-suggestion-perk={sugg.cle} disabled={filtres.perks.includes(sugg.cle) || filtres.perks.length >= 4}
                  onClick={() => { modifier({ perks: [...filtres.perks, sugg.cle] }); setPerksTexte(""); }}
                  style={{ display: "block", width: "100%", textAlign: "left", padding: "0.3rem 0.5rem", fontSize: "0.78rem", background: "none", border: "none", color: "var(--fa-texte)", cursor: "pointer" }}>
                  {sugg.nom}
                </button>
              ))}
            </div>
          )}
        </div>
        {filtres.perks.map((cle) => {
          const nom = indexPerks?.perks.find((p) => p.cle === cle)?.nom ?? cle;
          return (
            <span key={cle} data-etiquette-perk={cle} style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem", fontSize: "0.75rem", padding: "0.15rem 0.5rem", borderRadius: 999, border: "1px solid #e8c547", background: "#2a2412", color: "#f4e3a0" }}>
              {nom}
              <button type="button" aria-label={`Retirer la perk ${nom}`} data-retirer-perk={cle} onClick={() => modifier({ perks: filtres.perks.filter((p) => p !== cle) })} style={{ background: "none", border: "none", color: "inherit", cursor: "pointer", padding: 0, fontSize: "0.75rem" , minHeight: "1.5rem", minWidth: "1.5rem", display: "inline-flex", alignItems: "center", justifyContent: "center"}}>✕</button>
            </span>
          );
        })}
        {filtres.perks.length > 0 && (
          <label style={{ fontSize: "0.8rem", display: "inline-flex", gap: "0.35rem", alignItems: "center" , minHeight: "1.5rem"}}>
            <input style={{ }} type="checkbox" data-case-colonnes-differentes="" checked={filtres.perksColonnesDifferentes} onChange={(e) => modifier({ perksColonnesDifferentes: e.target.checked })} /> Dans des colonnes différentes
          </label>
        )}
        {indexEnCours && <p role="status" data-progression-index-perks="" style={{ fontSize: "0.75rem", color: "#9a968a", margin: 0 }}>Indexation des perks… {indexLues} arme{indexLues > 1 ? "s" : ""} lue{indexLues > 1 ? "s" : ""}</p>}
      </div>
      <p data-compteur="" style={{ fontSize: "0.8rem", color: "#9a968a", margin: "0 0 0.5rem" }}>{resultats.length} arme{resultats.length > 1 ? "s" : ""}</p>
      <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(17rem, 1fr))", gap: "0.5rem" }}>
        {resultats.slice(0, affichees).map((a) => {
          const etat = obtentionDe(a);
          const grise = etat === "jamais";
          return (
            <li key={a.hash}>
              <button data-arme={a.hash} data-obtention={etat} onClick={() => { setOuverte(a); setVoirInutiles(false); setDiagnostic(null); }} title={`Voir les perks possibles de ${a.nom}`}
                style={{ width: "100%", display: "flex", gap: "0.6rem", alignItems: "center", textAlign: "left", background: "#12151c", color: "var(--fa-texte)", border: `1px solid ${couleurRarete(a)}`, borderRadius: 8, padding: "0.4rem 0.5rem", cursor: "pointer", opacity: grise ? 0.4 : 1, filter: grise ? "grayscale(1)" : "none" }}>
                {/* FR : ⚠️ CHANGÉ (14/10/2026, v0.4.11) - la vignette est enveloppée pour recevoir le FILIGRANE DE SAISON en haut à gauche (comme en jeu). / EN: thumbnail wrapped to receive the season watermark. */}
                  <span style={{ position: "relative", display: "block", width: 44, height: 44, flexShrink: 0 }}>
                    {a.icone ? <img src={a.icone} alt="" width={44} height={44} style={{ borderRadius: 4, display: "block", border: `1px solid ${couleurRarete(a)}` }} /> : <span style={{ display: "block", width: 44, height: 44 }} />}
                    {a.icone && <FiligraneSaison db={db} itemHash={a.hash} taille={44} />}
                  </span>
                <span style={{ minWidth: 0 }}>
                  <strong style={{ display: "block", fontSize: "0.85rem" }}>{a.nom}</strong>
                  {/* FR : ⚠️ CHANGÉ (13/10/2026, v0.4.4), demande de l'utilisateur : quatre ICÔNES (type d'arme, élément, munitions, antichampion) à la place des mots « type · emplacement · élément » ; l'ARMATURE reste en texte ; la mention « Jamais obtenue » est retirée (redondante avec l'effet grisé, qui reste porté par `data-obtention`). EN: four icons replace the words; archetype stays; "never obtained" text removed. */}
                  <IconesArme db={db} itemHash={a.hash} type={a.type} slot={a.slot} texteAccessible={[a.type, LIBELLES_SLOT[a.slot], libelleElement(a.element)].filter(Boolean).join(", ")} />
                  {a.armature && <span data-armature="" style={{ display: "block", fontSize: "0.75rem", color: "#9a968a" }}>{a.armature}</span>}
                  {!a.collectibleHash && <span style={{ fontSize: "0.75rem", color: "#9a968a" }}>Hors Collections du jeu</span>}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {resultats.length > affichees && (
        <BoutonEquerre onClick={() => setAffichees((n) => n + TAILLE_PAGE)}   /* ⚠️ CHANGÉ (16/12/2026, lot B, B11-forge, règle 2) - bouton texte → BoutonEquerre (attributs conservés, style géré par la charte). / EN: text button → BoutonEquerre. */>Afficher plus ({resultats.length - affichees} restantes)</BoutonEquerre>
      )}
      {ouverte && (
        <div onClick={() => setOuverte(null)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 50 }}>
          <div role="dialog" aria-modal="true" aria-label={`Perks possibles de ${ouverte.nom}`} onClick={(e) => e.stopPropagation()} style={{ background: "#12151c", border: `1px solid ${couleurRarete(ouverte)}`, borderRadius: 10, padding: "1rem", width: "min(44rem, 94vw)", maxHeight: "86vh", overflow: "auto", color: "var(--fa-texte)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem" }}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem" }}>
                <strong style={{ fontSize: "1rem" }}>{ouverte.nom}</strong>
                {/* FR : ⚠️ AJOUT (14/10/2026, v0.4.11) - ICÔNE DE SAISON directement à droite du nom (demande de l'utilisateur). / EN: season icon right of the name. */}
                <IconeSaison db={db} itemHash={ouverte.hash} />
              </span>
              {/* FR : ⚠️ CHANGÉ - croix → bouton charte « Fermer » (`actions.fermer`) ; même nom accessible. / EN: cross → charter "Close" button; same accessible name. */}
              <BoutonAction id="actions.fermer" libelle="Fermer" onClick={() => setOuverte(null)} hauteur="2.5rem" />
            </div>
            {/* FR : ⚠️ AJOUT (21/10/2026, Legendarium étape 5) - « Lire le Lore » : EN HAUT DE FICHE, JUSTIFIÉ À DROITE, SOUS LA CROIX (spécification §6), affiché UNIQUEMENT si l'objet a un Lore. / EN: ⚠️ ADDED - "Read the Lore": top of sheet, right-justified, under the close cross (spec §6), shown ONLY if the item has a lore. */}
            {onLireLore && <BoutonLireLore db={db} itemHash={ouverte.hash} nomObjet={ouverte.nom ?? ""} onLireLore={onLireLore} />}
            <p style={{ fontSize: "0.75rem", color: "#9a968a", margin: "0.2rem 0 0.6rem" }}>{[ouverte.type, ouverte.rarete, LIBELLES_SLOT[ouverte.slot], libelleElement(ouverte.element), ouverte.armature].filter(Boolean).join(" · ")} — consultation seule</p>
            <label style={{ fontSize: "0.8rem", display: "inline-flex", gap: "0.4rem", alignItems: "center", marginBottom: "0.6rem" }}>
              <input style={{ minWidth: "1.5rem", minHeight: "1.5rem" }} type="checkbox" checked={voirInutiles} onChange={(e) => setVoirInutiles(e.target.checked)} /> Afficher les perks inutiles
            </label>
            {/* FR : ⚠️ AJOUT (13/10/2026, v0.4.3) - `npm run dev` seulement : décrit les colonnes et options de cette arme avec leurs champs bruts, pour apprendre comment le Manifest relie un perk à sa version améliorée (voir `diagnosticPerksArme.ts`). / EN: dev-only diagnostic button. */}
            {import.meta.env.DEV && (
              <div style={{ marginBottom: "0.6rem" }}>
                <button onClick={() => setDiagnostic(obtenirDiagnosticPerksArme(db!, ouverte.hash))} style={{ fontSize: "0.72rem" }}>🔍 Diagnostic des perks de cette arme (à copier à Claude)</button>
                {diagnostic && <textarea readOnly value={diagnostic} onFocus={(e) => e.currentTarget.select()} rows={10} style={{ display: "block", width: "100%", marginTop: "0.4rem", fontSize: "0.7rem", background: "#0d0f14", color: "var(--fa-texte-2)", border: "1px solid #3a3f4b" }} />}
              </div>
            )}
            {colonnes.length === 0 && <p style={{ fontSize: "0.75rem", color: "#9a968a", margin: 0 }}>Aucune option trouvée pour cette arme.</p>}
            {/* FR : ⚠️ CHANGÉ (13/10/2026, v0.4.6) - la légende et les colonnes sont maintenant dessinées par le composant PARTAGÉ `ColonnesPerks` (même code que l'Inventaire de la Forge), sans changement d'affichage en consultation. / EN: ⚠️ CHANGED - columns now drawn by the shared component. */}
            {/* ⚠️ lot 3, point 6 : les perks recherchées sont surlignées dans la fenêtre de l'arme ouverte depuis un résultat. */}
            {/* FR : ⚠️ CHANGÉ (19/12/2026, lot C1, C1-1) - plus de prop `texteClarity` (le `title` des puces est remplacé par l'infobulle de perk, spec §2.2 endroit 2). / EN: ⚠️ CHANGED - no more `texteClarity` prop. */}
            <ColonnesPerks colonnes={colonnesAffichees} perksSurlignees={filtres.perks} />
            {/* FR : ⚠️ CHANGÉ (19/12/2026, lot C1, C1-1, spec §2.3) - la section « Community Research — Clarity » est RETIRÉE ; à sa place, la ligne de crédit (seulement si Clarity connaît au moins un perk de l'arme). / EN: ⚠️ CHANGED - section REMOVED; in its place, the credit line. */}
            <LigneCreditClarity perks={perksPourClarity} />
          </div>
        </div>
      )}
    </div>
  );
}
