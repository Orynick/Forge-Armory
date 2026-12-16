// FR : ⚠️ AJOUT (30/11/2026, branche draft-stats-arme, LOT 4 de la spec) - encart repliable « Community Research — Clarity » : la description DÉTAILLÉE d'une perk (chiffres réels testés, en anglais tel quel — Clarity n'existe qu'en anglais et ses conditions interdisent de modifier leur contenu), affichée sous le texte du jeu dans les fenêtres d'armes (Forge, Détails, Collection). Replié par défaut (comme le bloc « Statistiques »). Crédit VISIBLE exigé par leurs conditions : « Données : Clarity » + lien vers d2clarity.com + lien vers leur Discord pour signaler une erreur. Une perk inconnue de Clarity n'affiche RIEN (pas d'encart vide). Lecture tolérante : si la base change de format, l'encart disparaît sans casser le reste. AUCUN usage dans le score (affichage seul).
// EN: ADDED - collapsible "Community Research — Clarity" box: the DETAILED description of a perk (real tested numbers, in English as-is), shown under the game text in weapon windows. Collapsed by default. Visible credit required by their terms. An unknown perk shows nothing. Display only, no score usage.
import { useEffect, useState } from "react";
import {
  LIEN_DISCORD_CLARITY,
  LIEN_SITE_CLARITY,
  type DescriptionClarity,
  type LigneClarity,
} from "../lib/clarity/baseClarity";
import { obtenirDescriptionClarity, sAbonnerClarity, versionClarityChargee } from "../lib/clarity/clarity";

interface Props {
  /** FR : hash de la perk (clé de la base Clarity). / EN: perk hash (key in the Clarity base). */
  hash: number;
  /** FR : (tests) description forcée ; sinon lecture dans la base en mémoire. / EN: (tests) forced description; otherwise read from the in-memory base. */
  description?: DescriptionClarity | null;
}

function rendreLigne(ligne: LigneClarity, i: number) {
  if (ligne.separateur) return <hr key={i} style={{ border: "none", borderTop: "1px solid #2a2e38", margin: "0.3rem 0" }} />;
  return (
    <p key={i} data-pve={ligne.pve ? "1" : undefined} data-pvp={ligne.pvp ? "1" : undefined} data-amelioree={ligne.amelioree ? "1" : undefined} style={{ margin: "0.15rem 0", fontSize: "0.75rem", color: "var(--fa-texte-2)" }}>
      {/* FR : valeurs PvE/PvP séparées (marqueurs `pve`/`pvp` de Clarity) ; la flèche 👅 des versions améliorées est dans le texte. / EN: PvE/PvP values separated (Clarity's pve/pvp markers); the enhanced-version arrow is in the text. */}
      {ligne.pve && <span style={{ color: "#7aa2f7", fontSize: "0.75rem" }}>PvE </span>}
      {ligne.pvp && <span style={{ color: "#e0a080", fontSize: "0.75rem" }}>PvP </span>}
      {ligne.lien ? (
        <a href={ligne.lien} target="_blank" rel="noreferrer" style={{ color: "#7aa2f7" }}>{ligne.texte}</a>
      ) : (
        ligne.texte
      )}
    </p>
  );
}

/**
 * FR : l'encart repliable d'une perk. Renvoie null si Clarity ne connaît pas la perk (jamais d'encart vide). / EN: the collapsible box of one perk. Returns null if Clarity doesn't know the perk (never an empty box).
 */
export default function DescriptionClarity({ hash, description }: Props) {
  const [desc, setDesc] = useState<DescriptionClarity | null>(() => (description !== undefined ? description : obtenirDescriptionClarity(hash)));
  useEffect(() => {
    if (description !== undefined) {
      setDesc(description);
      return;
    }
    setDesc(obtenirDescriptionClarity(hash));
    return sAbonnerClarity(() => setDesc(obtenirDescriptionClarity(hash)));
  }, [hash, description]);
  if (!desc) return null;
  const v = versionClarityChargee();
  return (
    <details data-clarity={hash} data-version-clarity={v ?? ""} style={{ margin: "0.15rem 0 0.3rem", fontSize: "0.75rem" }}>
      <summary style={{ cursor: "pointer", color: "#9a968a", fontSize: "0.75rem" , minHeight: "1.5rem", display: "flex", alignItems: "center"}}>Community Research — Clarity</summary>
      <div data-texte-clarity="" style={{ marginTop: "0.3rem", padding: "0.4rem 0.5rem", background: "#0d0f14", border: "1px solid #2a2e38", borderRadius: 6 }}>
        {desc.lignes.map(rendreLigne)}
      </div>
      <p data-credit-clarity="" style={{ margin: "0.25rem 0 0", fontSize: "0.75rem", color: "#9a968a" }}>
        Données : <a href={LIEN_SITE_CLARITY} target="_blank" rel="noreferrer" style={{ color: "#7aa2f7" }}>Clarity</a> (recherche communautaire, texte anglais affiché tel quel{v !== null ? `, version ${v}` : ""}) —{" "}
        <a href={LIEN_DISCORD_CLARITY} target="_blank" rel="noreferrer" style={{ color: "#7aa2f7" }}>signaler une erreur sur leur Discord</a>
      </p>
    </details>
  );
}

export interface PerkAffichee {
  hash: number;
  nom: string;
}

/**
 * FR : la section « Community Research — Clarity » d'une fenêtre d'arme : une encart repliable par perk affichée que Clarity connaît (les autres n'affichent rien). S'abonne à la base en mémoire : les encarts apparaissent dès que la base est chargée (ou hors ligne, depuis le cache). / EN: the "Community Research — Clarity" section of a weapon window: one collapsible box per displayed perk known to Clarity. Subscribes to the in-memory base: boxes appear as soon as the base is loaded (or offline, from cache).
 */
export function SectionClarity({ perks, resoudre }: { perks: PerkAffichee[]; resoudre?: (hash: number) => DescriptionClarity | null }) {
  const lire = resoudre ?? obtenirDescriptionClarity;
  const [, setTick] = useState(0);
  useEffect(() => {
    if (resoudre) return;
    return sAbonnerClarity(() => setTick((t) => t + 1));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resoudre]);
  const connues = perks.filter((p) => lire(p.hash));
  if (connues.length === 0) return null;
  return (
    <div data-section-clarity="" style={{ marginTop: "0.6rem" }}>
      {connues.map((p) => (
        <div key={p.hash} data-perk-clarity={p.hash}>
          <span style={{ fontSize: "0.75rem", color: "#9a968a" }}>{p.nom}</span>
          <DescriptionClarity hash={p.hash} />
        </div>
      ))}
    </div>
  );
}
