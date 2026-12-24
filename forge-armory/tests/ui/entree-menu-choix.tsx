// FR : ⚠️ AJOUT (24/12/2026, ergonomie lot C2, C2-2) - page d'essai des trois pièces de la charte avec des données factices. / EN: ⚠️ ADDED - test page for the three charter components with fake data.
import "../../src/styles/charte.css";
import { createRoot } from "react-dom/client";
import { useState } from "react";
import MenuChoix from "../../src/components/charte/MenuChoix";
import ChampRecherche from "../../src/components/charte/ChampRecherche";
import PlusDeFiltres from "../../src/components/charte/PlusDeFiltres";

const OPTIONS_SIMPLES = [
  { valeur: "tous", libelle: "Tous les types" },
  { valeur: "arc", libelle: "Arc" },
  { valeur: "fusil", libelle: "Fusil à pompe" },
];
const OPTIONS_MULTIPLES = [
  { valeur: "tous", libelle: "Tous les éléments" },
  { valeur: "arc", libelle: "Arc" },
  { valeur: "solaire", libelle: "Solaire" },
  { valeur: "stase", libelle: "Stase" },
];
const TEXTE_INITIAL = 'perk:Frénésie +Saladin "Bannière de Fer" fusil ';

function App() {
  const [simple, setSimple] = useState(["tous"]);
  const [multiple, setMultiple] = useState(["arc", "solaire"]);
  const [registre, setRegistre] = useState("auto");
  const [long, setLong] = useState("tous");
  const [dansFenetre, setDansFenetre] = useState("tous");
  const [texte, setTexte] = useState(TEXTE_INITIAL);
  const [texteRubrique, setTexteRubrique] = useState("perk:x +Saladin ");
  const [rarete, setRarete] = useState("tous");
  const [source, setSource] = useState("toutes");
  const [fenetreOuverte, setFenetreOuverte] = useState(true);
  return (
    <main style={{ padding: "1rem", display: "grid", gap: "0.75rem", maxWidth: "70rem" }}>
      <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
        <MenuChoix id="simple" libelle="Type d'arme" options={OPTIONS_SIMPLES} valeurs={simple} onChanger={setSimple} valeurNeutre="tous" />
        <MenuChoix id="multiple" libelle="Élément" options={OPTIONS_MULTIPLES} valeurs={multiple} onChanger={setMultiple} valeurNeutre="tous" multiple />
        <MenuChoix id="registre" libelle="Pondération" options={[{ valeur: "auto", libelle: "Automatique" }, { valeur: "manuel", libelle: "Manuel" }]} valeurs={[registre]} onChanger={(v) => setRegistre(v[0] ?? "auto")} taille="compacte" />
        <MenuChoix id="long" libelle="Liste longue" options={[{ valeur: "tous", libelle: "Toutes" }, ...Array.from({ length: 30 }, (_, i) => ({ valeur: `v${i}`, libelle: `Option ${i}` }))]} valeurs={[long]} onChanger={(v) => setLong(v[0] ?? "tous")} valeurNeutre="tous" />
      </div>
      <ChampRecherche id="recherche" texte={texte} onChanger={setTexte} clesPermises={["perk", "rubrique"]} placeholder="Rechercher…" aide="Aide de recherche" ariaLabel="Recherche à étiquettes" suggestions={(cle, debut) => {
        if (cle !== "perk") return [];
        return [
          { valeur: "Frénésie", libelle: "Frénésie" },
          { valeur: "Main de maître", libelle: "Main de maître" },
          { valeur: "Fusil", libelle: "Fusil" },
        ].filter((s) => s.valeur.toLocaleLowerCase("fr").startsWith(debut.toLocaleLowerCase("fr")));
      }} />
      <ChampRecherche id="recherche-rubrique" texte={texteRubrique} onChanger={setTexteRubrique} clesPermises={["rubrique"]} placeholder="Rubrique…" ariaLabel="Recherche par rubrique" />
      <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap" }}>
        <button type="button" data-texte-termine onClick={() => setTexte(TEXTE_INITIAL)}>Texte terminé</button>
        <button type="button" data-texte-sans-espace onClick={() => setTexte(TEXTE_INITIAL.trimEnd())}>Texte sans espace</button>
        <button type="button" data-texte-en-cours onClick={() => setTexte("perk:Fré")}>Texte en cours</button>
        <button type="button" data-texte-sans-libre onClick={() => setTexte("perk:Frénésie +Saladin ")}>Texte sans mot libre</button>
        <button type="button" data-texte-vide onClick={() => setTexte("")}>Texte vide</button>
        <button type="button" data-texte-doublon onClick={() => setTexte("perk:Frénésie perk:Frénésie +Saladin ")}>Texte doublon</button>
      </div>
      <PlusDeFiltres lignes={[
        { id: "rarete", libelle: "Rareté", options: [{ valeur: "tous", libelle: "Toutes" }, { valeur: "legendaire", libelle: "Légendaire" }, { valeur: "exotique", libelle: "Exotique" }], valeur: rarete, onChanger: setRarete, valeurNeutre: "tous" },
        { id: "source", libelle: "Source", options: [{ valeur: "toutes", libelle: "Toutes" }, { valeur: "raid", libelle: "Raid" }, { valeur: "donjon", libelle: "Donjon" }], valeur: source, onChanger: setSource, valeurNeutre: "toutes" },
      ]} />
      <div data-fenetre-test data-ouverte={fenetreOuverte} onKeyDown={(e) => { if (e.key === "Escape") setFenetreOuverte(false); }} style={{ padding: "0.5rem" }}>
        Fenêtre de test
        <MenuChoix id="dans-fenetre" libelle="Dans la fenêtre" options={OPTIONS_SIMPLES} valeurs={[dansFenetre]} onChanger={(v) => setDansFenetre(v[0] ?? "tous")} valeurNeutre="tous" />
      </div>
      <button type="button" data-autre>Autre contrôle</button>
      <pre data-etat style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{JSON.stringify({ simple, multiple, registre, long, dansFenetre, texte, texteRubrique, rarete, source, fenetreOuverte })}</pre>
      <div style={{ height: "1200px", minHeight: "1200px" }} data-espace-defilement />
    </main>
  );
}

createRoot(document.getElementById("racine")!).render(<App />);
(window as unknown as { __pret: boolean }).__pret = true;
