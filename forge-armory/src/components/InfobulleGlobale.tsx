import { useEffect, useLayoutEffect, useSyncExternalStore, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { LIEN_DISCORD_CLARITY, LIEN_SITE_CLARITY } from "../lib/clarity/baseClarity";
import { obtenirDescriptionClarity, sAbonnerClarity, versionClarityChargee } from "../lib/clarity/clarity";
import { ceQuiChangeAmelioree } from "../lib/manifest/perksAmeliores";
import { LignesClarity } from "./DescriptionClarity";

export interface VersionAmelioreeInfobulle {
  hash: number;
  nom: string;
  description: string;
  incertain?: boolean;
}

export interface ContenuPerkInfobulle {
  hash?: number;
  nom: string;
  mention?: string;
  description?: string | null;
  amelioree?: VersionAmelioreeInfobulle | null;
  apercu?: string | null;
}

export interface ContenuInfobulle {
  perk?: ContenuPerkInfobulle;
  texte?: ReactNode;
}

type ModeOuverture = "souris" | "clavier" | "doigt";
type Position = { gauche: number; haut: number };

interface EtatInfobulle extends ContenuInfobulle {
  declencheur: HTMLElement | null;
  cadre: HTMLElement | null;
  mode: ModeOuverture | null;
  ouverte: boolean;
  position: Position | null;
}

const ID_BULLE = "infobulle-perk-globale";
const ETAT_FERME: EtatInfobulle = { declencheur: null, cadre: null, mode: null, ouverte: false, position: null };
let etat: EtatInfobulle = ETAT_FERME;
let bulleDom: HTMLDivElement | null = null;
let minuteurOuverture: number | null = null;
let minuteurFermeture: number | null = null;
let enAttente: HTMLElement | null = null;
let etatAuPointeur: boolean | null = null;
let declencheurAria: HTMLElement | null = null;
let ariaPrecedent: string | null = null;
const auditeurs = new Set<() => void>();

function emettre() {
  auditeurs.forEach((auditeur) => auditeur());
}

function sAbonner(auditeur: () => void) {
  auditeurs.add(auditeur);
  return () => auditeurs.delete(auditeur);
}

function obtenirEtat() {
  return etat;
}

let requeteTactile: MediaQueryList | null = null;
export function estEcranTactile() {
  if (typeof window === "undefined") return false;
  requeteTactile ??= window.matchMedia("(hover: none)");
  return requeteTactile.matches;
}

function annulerMinuteurs() {
  if (minuteurOuverture !== null) {
    window.clearTimeout(minuteurOuverture);
    minuteurOuverture = null;
  }
  if (minuteurFermeture !== null) {
    window.clearTimeout(minuteurFermeture);
    minuteurFermeture = null;
  }
  enAttente = null;
}

function annulerFermeture() {
  if (minuteurFermeture !== null) {
    window.clearTimeout(minuteurFermeture);
    minuteurFermeture = null;
  }
}

function restaurerAria() {
  if (!declencheurAria) return;
  if (ariaPrecedent === null) declencheurAria.removeAttribute("aria-describedby");
  else declencheurAria.setAttribute("aria-describedby", ariaPrecedent);
  declencheurAria = null;
  ariaPrecedent = null;
}

function fermerInfobulle() {
  annulerMinuteurs();
  restaurerAria();
  etatAuPointeur = null;
  etat = ETAT_FERME;
  emettre();
}

function ouvrirMaintenant(declencheur: HTMLElement, contenu: ContenuInfobulle, mode: ModeOuverture) {
  if (!declencheur.isConnected) return;
  annulerMinuteurs();
  restaurerAria();
  declencheurAria = declencheur;
  ariaPrecedent = declencheur.getAttribute("aria-describedby");
  declencheur.setAttribute("aria-describedby", ID_BULLE);
  const cadre = declencheur.closest<HTMLElement>("span.fa-infobulle-declencheur");
  etat = {
    declencheur,
    cadre: cadre ?? declencheur,
    perk: contenu.perk,
    texte: contenu.texte,
    mode,
    ouverte: true,
    position: null,
  };
  emettre();
}

export function programmerOuvertureInfobulle(declencheur: HTMLElement, contenu: ContenuInfobulle) {
  if (estEcranTactile()) return;
  if ((etat.ouverte && etat.declencheur === declencheur) || (minuteurOuverture !== null && enAttente === declencheur)) return;
  if (minuteurOuverture !== null) window.clearTimeout(minuteurOuverture);
  enAttente = declencheur;
  minuteurOuverture = window.setTimeout(() => {
    minuteurOuverture = null;
    enAttente = null;
    ouvrirMaintenant(declencheur, contenu, "souris");
  }, 300);
}

export function programmerFermetureInfobulle(declencheur?: HTMLElement) {
  if (estEcranTactile()) return;
  if (minuteurOuverture !== null && (!declencheur || enAttente === declencheur)) {
    window.clearTimeout(minuteurOuverture);
    minuteurOuverture = null;
    enAttente = null;
  }
  if (etat.mode !== "souris" || (declencheur && etat.declencheur !== declencheur) || minuteurFermeture !== null) return;
  minuteurFermeture = window.setTimeout(() => {
    minuteurFermeture = null;
    if (etat.mode !== "souris") return;
    restaurerAria();
    etat = ETAT_FERME;
    emettre();
  }, 150);
}

export function surFocusInfobulle(declencheur: HTMLElement, cible: EventTarget | null, contenu: ContenuInfobulle) {
  const element = cible as HTMLElement | null;
  if (element?.hasAttribute?.("data-infobulle-i")) return;
  let clavier = true;
  try {
    clavier = element?.matches(":focus-visible") ?? true;
  } catch {
    clavier = true;
  }
  if (!clavier) return;
  ouvrirMaintenant(declencheur, contenu, "clavier");
}

export function surBlurInfobulle(declencheur: HTMLElement, vers: EventTarget | null) {
  if (etat.declencheur !== declencheur) return;
  const cible = vers as Node | null;
  if (cible && (etat.cadre?.contains(cible) || bulleDom?.contains(cible))) return;
  if (etat.mode === "clavier") fermerInfobulle();
}

export function memoriserPointeurInfobulle(declencheur: HTMLElement) {
  etatAuPointeur = etat.ouverte && etat.declencheur === declencheur;
}

export function basculerInfobulle(declencheur: HTMLElement, contenu: ContenuInfobulle) {
  const etaitOuverte = etatAuPointeur ?? (etat.ouverte && etat.declencheur === declencheur);
  etatAuPointeur = null;
  if (etaitOuverte) fermerInfobulle();
  else ouvrirMaintenant(declencheur, contenu, "doigt");
}

function ContenuPerk({ perk }: { perk: ContenuPerkInfobulle }) {
  const [, setTick] = useState(0);
  useEffect(() => sAbonnerClarity(() => setTick((t) => t + 1)), []);
  const descriptionBase = perk.hash !== undefined ? obtenirDescriptionClarity(perk.hash) : undefined;
  const descriptionAmelioree = perk.amelioree ? obtenirDescriptionClarity(perk.amelioree.hash) : null;
  const version = versionClarityChargee();
  const changes = perk.amelioree ? ceQuiChangeAmelioree(perk.description ?? "", perk.amelioree.description) : [];
  return (
    <>
      <p data-infobulle-titre="" className="fa-infobulle__titre">
        <strong>{perk.nom}</strong>
        {perk.mention && <span className="fa-infobulle__mention"> {perk.mention}</span>}
      </p>
      {perk.description && (
        <div data-infobulle-bungie="">
          <p className="fa-infobulle__etiquette">Bungie</p>
          <p className="fa-infobulle__texte">{perk.description}</p>
        </div>
      )}
      {perk.amelioree && (
        <div data-infobulle-amelioree="">
          <p className="fa-infobulle__etiquette">Version améliorée</p>
          {perk.amelioree.incertain && <p className="fa-infobulle__probable">(probable : les données du jeu ne la nomment pas « améliorée », elle est reconnue par sa position)</p>}
          <p className="fa-infobulle__texte">
            {changes.length > 0
              ? changes.join(" ")
              : descriptionBase
                ? "Même texte que la version de base dans le jeu ; les chiffres sont dans Clarity ci-dessous."
                : "Même texte que la version de base dans le jeu."}
          </p>
        </div>
      )}
      {descriptionBase && (
        <div data-infobulle-clarity="">
          <hr className="fa-infobulle__separateur" />
          <p className="fa-infobulle__etiquette">Clarity · recherche communautaire, en anglais</p>
          <LignesClarity description={descriptionBase} />
          {descriptionAmelioree && (
            <>
              <p className="fa-infobulle__etiquette">Version améliorée — Clarity</p>
              <LignesClarity description={descriptionAmelioree} />
            </>
          )}
          <p data-credit-clarity="" className="fa-infobulle__credit">
            Données : <a href={LIEN_SITE_CLARITY} target="_blank" rel="noreferrer">Clarity</a> (recherche communautaire, texte anglais affiché tel quel{version !== null ? `, version ${version}` : ""}) —{" "}
            <a href={LIEN_DISCORD_CLARITY} target="_blank" rel="noreferrer">signaler une erreur sur leur Discord</a>
          </p>
        </div>
      )}
      {perk.apercu && <p data-infobulle-apercu="" className="fa-infobulle__texte">{perk.apercu}</p>}
    </>
  );
}

function majPosition() {
  const declencheur = etat.declencheur;
  const bulle = bulleDom;
  if (!etat.ouverte || !declencheur || !bulle) return;
  if (!declencheur.isConnected) {
    fermerInfobulle();
    return;
  }
  const rectangle = (etat.cadre ?? declencheur).getBoundingClientRect();
  const marge = 8;
  const largeur = Math.min(360, window.innerWidth - 2 * marge);
  const hauteur = bulle.offsetHeight;
  const gauche = Math.min(Math.max(rectangle.left, marge), Math.max(marge, window.innerWidth - largeur - marge));
  let haut = rectangle.bottom + marge;
  if (haut + hauteur > window.innerHeight - marge) {
    haut = rectangle.top - hauteur - marge;
    if (haut < marge) haut = marge;
  }
  if (etat.position?.gauche === gauche && etat.position.haut === haut) return;
  etat = { ...etat, position: { gauche, haut } };
  emettre();
}

export default function InfobulleGlobale() {
  const courant = useSyncExternalStore(sAbonner, obtenirEtat);

  useEffect(() => () => fermerInfobulle(), []);

  useEffect(() => {
    if (!courant.ouverte) return;
    const surTouche = (evenement: KeyboardEvent) => {
      if (evenement.key !== "Escape") return;
      evenement.preventDefault();
      evenement.stopPropagation();
      fermerInfobulle();
    };
    const surPointeur = (evenement: PointerEvent) => {
      const cible = evenement.target as Node | null;
      if (!cible || etat.cadre?.contains(cible) || bulleDom?.contains(cible)) return;
      fermerInfobulle();
    };
    document.addEventListener("keydown", surTouche, true);
    document.addEventListener("pointerdown", surPointeur, true);
    return () => {
      document.removeEventListener("keydown", surTouche, true);
      document.removeEventListener("pointerdown", surPointeur, true);
    };
  }, [courant.ouverte]);

  // FR : ⚠️ CORRIGÉ (24/12/2026, BUG-MOLETTE-BULLE) - la molette reste dans la bulle tant qu'elle peut y défiler ; sinon elle est convertie puis transmise au premier parent défilant du déclencheur. Hors fenêtre, `contain` est neutralisé pour laisser la chaîne native à la page, sans preventDefault ni défilement manuel. / EN: ⚠️ FIXED - wheel stays in the tooltip while it can scroll; otherwise it is converted and forwarded to the trigger's first scrollable parent. Outside windows, `contain` is neutralized so native chaining can scroll the page, with no preventDefault or manual scrolling.
  useEffect(() => {
    if (!courant.ouverte) return;
    const bulle = bulleDom;
    if (!bulle) return;
    const parentDefilant = () => {
      let parent = etat.declencheur?.parentElement ?? null;
      while (parent) {
        const overflowY = getComputedStyle(parent).overflowY;
        if ((overflowY === "auto" || overflowY === "scroll") && parent.scrollHeight > parent.clientHeight) return parent;
        parent = parent.parentElement;
      }
      return null;
    };
    bulle.style.overscrollBehavior = parentDefilant() ? "" : "auto";
    const surMolette = (evenement: WheelEvent) => {
      if (evenement.deltaY === 0) return;
      const bullePeutDefiler = evenement.deltaY > 0
        ? bulle.scrollTop + bulle.clientHeight < bulle.scrollHeight - 1
        : bulle.scrollTop > 0;
      if (bullePeutDefiler) return;
      const parent = parentDefilant();
      if (!parent) return;
      const facteur = evenement.deltaMode === 1 ? 16 : evenement.deltaMode === 2 ? parent.clientHeight : 1;
      evenement.preventDefault();
      parent.scrollBy({ top: evenement.deltaY * facteur });
    };
    bulle.addEventListener("wheel", surMolette, { passive: false });
    return () => {
      bulle.removeEventListener("wheel", surMolette);
      bulle.style.overscrollBehavior = "";
    };
  }, [courant.ouverte, courant.declencheur]);

  useEffect(() => {
    if (!courant.ouverte || !courant.declencheur) return;
    const observateur = new MutationObserver(() => {
      if (!etat.declencheur?.isConnected) fermerInfobulle();
    });
    observateur.observe(document.body, { childList: true, subtree: true });
    return () => observateur.disconnect();
  }, [courant.ouverte, courant.declencheur]);

  useLayoutEffect(() => {
    if (!courant.ouverte) return;
    majPosition();
    window.addEventListener("resize", majPosition);
    window.addEventListener("scroll", majPosition, true);
    return () => {
      window.removeEventListener("resize", majPosition);
      window.removeEventListener("scroll", majPosition, true);
    };
  }, [courant.ouverte, courant.declencheur]);

  if (!courant.ouverte) return null;
  return createPortal(
    <div
      ref={(element) => { bulleDom = element; }}
      id={ID_BULLE}
      role="tooltip"
      data-infobulle-perk=""
      className="fa-encart fa-infobulle"
      style={{ left: courant.position?.gauche ?? 0, top: courant.position?.haut ?? 0, visibility: courant.position ? "visible" : "hidden" }}
      onMouseEnter={annulerFermeture}
      onMouseLeave={() => programmerFermetureInfobulle()}
    >
      {courant.perk ? <ContenuPerk perk={courant.perk} /> : courant.texte}
    </div>,
    document.body
  );
}
