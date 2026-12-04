// FR : Processus principal Electron — la "coquille" qui transforme l'appli
// web en logiciel Windows. Écrit en CommonJS (.cjs) parce que le
// package.json du projet déclare "type": "module" : Electron charge ce
// fichier avec `require`, pas en module ES.
// EN: Electron main process. CommonJS (.cjs) on purpose: the project's
// package.json declares "type": "module", but Electron loads this file
// with `require`.

const { app, BrowserWindow, ipcMain, shell, protocol, net, session, dialog, safeStorage } = require("electron");
const path = require("node:path");
const fs = require("node:fs/promises");
const fsSync = require("node:fs");
const { pathToFileURL } = require("node:url");
// FR : ⚠️ AJOUT (02/10/2026) - garantie « une seule page » de l'export PDF (voir pdfFiche.cjs).
// EN: ⚠️ ADDED - "single page" guarantee for the PDF export.
const pdfFiche = require("./pdfFiche.cjs");
// FR : ⚠️ AJOUT (05/10/2026) - dossier de données figé lors du renommage en « Forge Armory » (voir dossierDonnees.cjs).
// EN: ⚠️ ADDED - data folder frozen at the "Forge Armory" rename.
const { choisirDossierDonnees, systemeReel } = require("./dossierDonnees.cjs");

// FR : ⚠️ AJOUT (05/10/2026, v0.3.0) - RENOMMAGE EN « FORGE ARMORY » SANS PERDRE LES DONNÉES DE L'UTILISATEUR.
// Electron range les builds enregistrés, les pondérations, le cache du Manifest et la session Bungie dans un
// dossier de `%APPDATA%` dont le nom dépend du nom de l'application : sans cette ligne, le nouveau nom
// pouvait faire lire un dossier vide. On repère l'ancien dossier (voir dossierDonnees.cjs : rien n'est
// déplacé, copié ni supprimé) et on dit à Electron de continuer à l'utiliser. DOIT être appelé AVANT que
// l'application soit prête (`ready`). En cas d'erreur, on garde le réglage par défaut d'Electron : le logiciel
// démarre quand même, plutôt que de planter.
// EN: ⚠️ ADDED - RENAME TO "FORGE ARMORY" WITHOUT LOSING USER DATA. We locate the old data folder and tell
// Electron to keep using it. MUST run before the app is ready. On error, Electron's default is kept.
try {
  const choixDossier = choisirDossierDonnees(app.getPath("appData"), systemeReel());
  app.setPath("userData", choixDossier.dossier);
  app.setPath("sessionData", choixDossier.dossier);
  console.log(`[Forge Armory] dossier de données : ${choixDossier.dossier} (${choixDossier.raison})`);
} catch (erreurDossier) {
  console.warn("[Forge Armory] dossier de données : réglage par défaut conservé :", erreurDossier && erreurDossier.message);
}

// FR : ⚠️ AJOUT (26/09/2026) - adresse interne stable pour l'appli installée.
//
// Problème corrigé : l'appli était chargée en `file://`. Or Chromium
// restreint le stockage (IndexedDB) pour cette adresse : le cache du
// Manifest et les builds enregistrés pouvaient être refusés ou effacés
// d'un lancement à l'autre — d'où un Manifest à retélécharger à chaque
// fois (~100 Mo) et des builds à réimporter.
//
// En servant les mêmes fichiers via un schéma déclaré « standard » et
// « sécurisé », l'appli obtient une ORIGINE stable et un stockage
// persistant, exactement comme une page web classique. Rien d'autre ne
// change : ce sont les mêmes fichiers du dossier `dist`, lus localement,
// sans serveur réseau ni port ouvert.
//
// EN: ⚠️ ADDED - stable internal address for the installed app. It used to
// load over `file://`, for which Chromium restricts IndexedDB: the Manifest
// cache and saved builds could be refused or wiped between launches. Serving
// the same `dist` files through a scheme declared standard + secure gives
// the app a stable ORIGIN and persistent storage, with no network server.
const SCHEMA_APP = "app";
protocol.registerSchemesAsPrivileged([
  { scheme: SCHEMA_APP, privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } },
]);

// FR : en développement, l'appli est servie par Vite (HTTPS local via
// mkcert) ; une fois installée, elle est lue depuis les fichiers produits
// par `vite build`.
// EN: in dev the app is served by Vite over local HTTPS; once installed it
// is read from the files produced by `vite build`.
const URL_DEV = process.env.URL_DEV_VITE || "https://127.0.0.1:5173";
const enDev = !app.isPackaged;

// FR : l'URL de retour déclarée sur le portail Bungie. Elle n'est JAMAIS
// chargée dans le logiciel : on intercepte la redirection juste avant,
// pour récupérer le code d'autorisation. C'est ce qui évite d'embarquer un
// serveur web et un certificat dans l'application installée — et ça permet
// de NE RIEN changer sur l'application Bungie existante.
// EN: the redirect URL registered on the Bungie portal. It is NEVER loaded
// here: we intercept the redirection just before it happens to grab the
// authorization code. This avoids embedding a web server and certificate,
// and requires NO change to the existing Bungie application.
const PREFIXE_RETOUR = "https://127.0.0.1:5173/auth/callback";

// FR : ⚠️ AJOUT (v0.5.3, correctif « fenêtre blanche à la connexion ») - la
// fenêtre de connexion a sa PROPRE session (partition en mémoire), HORS du
// filtre « liste blanche » de la session principale. `onBeforeRequest` filtre
// AUSSI les navigations de page (mainFrame), pas seulement les requêtes de
// ressources : avec la session principale, le clic sur la plateforme (Steam,
// PlayStation, Xbox, Google, Epic…) naviguait vers le fournisseur d'identité,
// hors de la liste blanche : la navigation était annulée, et la fenêtre
// restait blanche. La fenêtre reste isolée (sandbox, aucun preload, URL
// initiale validée) ; la session en mémoire ne laisse aucun cookie Bungie
// persister sur disque non plus.
// EN: ⚠️ ADDED (v0.5.3, "blank window at login" fix) - the login window gets
// its OWN session (in-memory partition), OUTSIDE the main session's
// whitelist filter. `onBeforeRequest` filters page navigations (mainFrame)
// too, not only resource requests: with the main session, clicking the
// platform (Steam, PlayStation, Xbox, Google, Epic…) navigated to the
// identity provider, outside the whitelist: the navigation was cancelled and
// the window stayed blank. The window stays isolated (sandbox, no preload,
// validated initial URL); the in-memory session also leaves no Bungie cookie
// persisted on disk.
const PARTITION_CONNEXION = "connexion-bungie"; // FR : sans « persist: » -> en mémoire
let sessionConnexionPreparee = false;

// FR : prépare la session de la fenêtre de connexion. AUCUNE liste blanche
// d'hôtes ici : les fournisseurs d'identité (Steam, PlayStation, Xbox,
// Google, Epic…) et leurs CDN sont imprévisibles, et en bloquer un
// re-créerait le bug « fenêtre blanche ». Seul garde-fou : le web uniquement
// (http/https) — aucun protocole dangereux (file:, chrome:, etc.) — et le
// refus de TOUTE permission matérielle.
// EN: prepares the login window's session. NO host whitelist here: identity
// providers (Steam, PlayStation, Xbox, Google, Epic…) and their CDNs are
// unpredictable, and blocking one would re-create the "blank window" bug.
// Only guardrails: web only (http/https) — no dangerous scheme (file:,
// chrome:, etc.) — and deny-all hardware permissions.
function preparerSessionConnexion() {
  const ses = session.fromPartition(PARTITION_CONNEXION);
  if (sessionConnexionPreparee) return ses;
  ses.webRequest.onBeforeRequest({ urls: ["*://*/*"] }, (details, rappel) => {
    try {
      const url = new URL(details.url);
      if (url.protocol === "https:" || url.protocol === "http:") return rappel({});
    } catch {
      /* URL illisible : on bloque */
    }
    rappel({ cancel: true });
  });
  ses.setPermissionRequestHandler((_contenu, _permission, rappel) => rappel(false));
  ses.setPermissionCheckHandler(() => false);
  sessionConnexionPreparee = true;
  return ses;
}

let fenetrePrincipale = null;

function creerFenetrePrincipale() {
  fenetrePrincipale = new BrowserWindow({
    width: 1280,
    height: 860,
    // FR : ⚠️ AJOUT (12/10/2026, v0.4.0) - largeur minimale : en dessous, les quatre boutons du sélecteur ne tiendraient plus sur une ligne (hauteur plancher de 41,6 px).
    minWidth: 820,
    minHeight: 560,
    backgroundColor: "#0d0f14",
    autoHideMenuBar: true,
    // FR : ⚠️ CHANGÉ (05/10/2026) - « Forge Armory » est le nom, « Destiny 2 Build Analyzer » le sous-titre. Le titre de la page (index.html) prend le relais au chargement.
    // EN: ⚠️ CHANGED - "Forge Armory" is the name, "Destiny 2 Build Analyzer" the subtitle.
    title: "Forge Armory — Destiny 2 Build Analyzer",
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  // FR : tout lien externe s'ouvre dans le navigateur par défaut, jamais
  // dans une fenêtre du logiciel (évite de transformer l'appli en
  // navigateur improvisé).
  // EN: external links open in the default browser, never inside the app.
  fenetrePrincipale.webContents.setWindowOpenHandler(({ url }) => {
    // FR : ⚠️ DURCI (26/09/2026, audit externe) - `openExternal` ouvrait
    // n'importe quelle adresse. Or il transmet l'adresse au système, qui
    // peut agir dessus selon son type (un lien `file:` ou un protocole
    // applicatif peut lancer un programme). On limite donc aux adresses web.
    // EN: ⚠️ HARDENED (external audit) - `openExternal` handed ANY address to
    // the OS, which may act on it depending on its scheme. Web only now.
    try {
      const cible = new URL(url);
      if (cible.protocol === "https:" || cible.protocol === "http:") shell.openExternal(url);
    } catch {
      /* adresse illisible : on ignore */
    }
    return { action: "deny" };
  });

  // FR : ⚠️ AJOUT (26/09/2026, audit externe) - la fenêtre principale ne doit
  // jamais NAVIGUER ailleurs que sur l'appli elle-même. Sans ce garde-fou, un
  // lien inattendu remplacerait l'appli par une page distante dans la même
  // fenêtre, qui conserve le pont `appBureau`.
  // EN: ⚠️ ADDED (external audit) - the main window must never navigate away
  // from the app itself; otherwise a remote page would replace it while
  // keeping the `appBureau` bridge.
  fenetrePrincipale.webContents.on("will-navigate", (evenement, url) => {
    const autorise = enDev ? url.startsWith(URL_DEV) : url.startsWith(`${SCHEMA_APP}://`);
    if (!autorise) evenement.preventDefault();
  });

  if (enDev) {
    fenetrePrincipale.loadURL(URL_DEV);
  } else {
    fenetrePrincipale.loadURL(`${SCHEMA_APP}://local/index.html`);
  }
}

// FR : en développement seulement, le certificat local de mkcert n'est pas
// reconnu par Electron : on l'accepte explicitement, et UNIQUEMENT pour
// l'adresse du serveur de développement. Aucune autre adresse n'est
// concernée, y compris bungie.net qui garde une vérification normale.
// EN: in dev only, accept mkcert's local certificate, and ONLY for the dev
// server address. Every other address keeps normal verification.
app.on("certificate-error", (evenement, _contenu, url, _erreur, _certificat, rappel) => {
  if (enDev && url.startsWith(URL_DEV)) {
    evenement.preventDefault();
    rappel(true);
    return;
  }
  rappel(false);
});

/**
 * FR : ouvre la page de connexion Bungie dans une fenêtre dédiée et rend
 * le code d'autorisation. La fenêtre se ferme dès que Bungie redirige vers
 * l'URL de retour : cette redirection est interceptée, jamais chargée.
 * EN: opens Bungie's login page in a dedicated window and returns the
 * authorization code. The redirect to the return URL is intercepted, never
 * loaded.
 */
ipcMain.handle("bungie:connexion", async (_evenement, urlAutorisation) => {
  // FR : ⚠️ AJOUT (26/09/2026, audit externe) - l'URL venait du renderer et
  // était ouverte telle quelle. Même si elle est construite par notre propre
  // code, un canal IPC doit toujours valider ce qu'il reçoit : c'est le
  // principe « ne jamais faire confiance au renderer ». On n'ouvre donc que
  // la page d'autorisation de Bungie, rien d'autre.
  // EN: ⚠️ ADDED (external audit) - the URL came from the renderer and was
  // opened as-is. An IPC channel must always validate its input: only
  // Bungie's authorization page is allowed.
  let urlValidee;
  try {
    urlValidee = new URL(urlAutorisation);
  } catch {
    throw new Error("URL de connexion invalide.");
  }
  if (urlValidee.protocol !== "https:" || urlValidee.hostname !== "www.bungie.net") {
    throw new Error(`Adresse de connexion refusée : ${urlValidee.origin}`);
  }

  return new Promise((resoudre, rejeter) => {
    const fenetreAuth = new BrowserWindow({
      width: 520,
      height: 780,
      parent: fenetrePrincipale ?? undefined,
      modal: true,
      autoHideMenuBar: true,
      title: "Connexion Bungie.net",
      // FR : ⚠️ DURCI (26/09/2026, audit externe) - cette fenêtre affiche une
      // page DISTANTE (bungie.net) : `sandbox: true` l'isole davantage, et
      // aucun preload n'y est chargé, donc aucun pont n'y est exposé.
      // EN: ⚠️ HARDENED (external audit) - this window shows a REMOTE page:
      // `sandbox: true` isolates it further, and no preload is loaded there.
      webPreferences: {
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
        // FR : ⚠️ AJOUT (v0.5.3) - session DÉDIÉE (voir PARTITION_CONNEXION) :
        // sans cela, la fenêtre partage la session principale et son filtre
        // « liste blanche », qui annule les navigations vers les fournisseurs
        // d'identité -> fenêtre blanche au clic sur la plateforme.
        // EN: ⚠️ ADDED (v0.5.3) - DEDICATED session (see PARTITION_CONNEXION):
        // without it the window shares the main session and its whitelist
        // filter, which cancels navigations to identity providers -> blank
        // window when clicking the platform.
        partition: PARTITION_CONNEXION,
      },
    });
    // FR : la session dédiée est préparée AVANT tout chargement de page.
    // EN: the dedicated session is prepared BEFORE any page is loaded.
    preparerSessionConnexion();

    let termine = false;

    const traiterUrl = (evenement, url) => {
      if (!url.startsWith(PREFIXE_RETOUR)) return;
      evenement.preventDefault(); // FR : on ne charge JAMAIS cette adresse
      termine = true;
      const parametres = new URL(url).searchParams;
      const erreur = parametres.get("error");
      if (erreur) rejeter(new Error(`Bungie a refusé la connexion : ${erreur}`));
      else resoudre({ code: parametres.get("code"), state: parametres.get("state") });
      if (!fenetreAuth.isDestroyed()) fenetreAuth.destroy();
    };

    // FR : les deux événements sont nécessaires — selon les cas, Bungie
    // renvoie par une redirection (will-redirect) ou par une navigation
    // déclenchée depuis la page (will-navigate).
    // EN: both events are needed: depending on the case Bungie returns via
    // a redirect or via a page-triggered navigation.
    fenetreAuth.webContents.on("will-redirect", traiterUrl);
    fenetreAuth.webContents.on("will-navigate", traiterUrl);

    fenetreAuth.on("closed", () => {
      if (!termine) rejeter(new Error("Connexion annulée : la fenêtre Bungie a été fermée."));
    });

    fenetreAuth.loadURL(urlValidee.toString());
  });
});

// ---------------------------------------------------------------------------
// FR : ⚠️ AJOUT (27/09/2026, v0.2.5) - export infographique d'une fiche de
// build, en PNG ou en PDF (demande de l'utilisateur, cahier des charges v7).
//
// L'appli construit UNE page HTML autonome (src/lib/loadouts/exportFiche.ts).
// Ici, cette même page est rendue dans une fenêtre invisible, puis :
//   - PNG : capturée à l'échelle 2 (1800 px de large, comme la maquette) ;
//   - PDF : imprimée sur une page unique aux dimensions exactes du contenu.
// Les deux sorties viennent donc du même rendu Chromium : elles ne peuvent
// pas diverger.
//
// Sécurité (la page contient des noms pouvant venir d'un build importé) :
//   - la fenêtre est isolée (sandbox, aucun pont, aucune navigation) ;
//   - sa session dédiée, en mémoire, ne laisse passer QUE les icônes de
//     www.bungie.net (tout autre accès réseau est refusé) ;
//   - le canal n'accepte que la fenêtre principale, un format connu, une
//     taille raisonnable, et le nom de fichier est nettoyé ;
//   - le fichier n'est écrit qu'à l'endroit choisi par l'utilisateur.
//
// EN: ⚠️ ADDED - infographic export of a build sheet (PNG or PDF). The app
// builds ONE standalone HTML page; it is rendered here in a hidden, isolated
// window, then captured at scale 2 (PNG) or printed on a single page of the
// exact content size (PDF). Same Chromium render for both. The window is
// sandboxed, its in-memory session only allows www.bungie.net icons, and the
// channel validates its sender and inputs.
// ---------------------------------------------------------------------------
const LARGEUR_EXPORT = 900; // FR : doit rester égal à LARGEUR_EXPORT de exportFiche.ts
const ECHELLE_PNG = 2; // FR : aussi utilisée pour le JPEG / EN: also used for JPEG
// FR : ⚠️ AJOUT (27/09/2026, v0.2.6) - table UNIQUE des formats d'export
// (le JPEG s'ajoute au PNG et au PDF, demande de l'utilisateur). Le canal
// refuse tout format absent de cette table. Qualité JPEG 92 : aucune
// perte visible sur le texte (mesuré : aucun pixel nettement différent du
// PNG). ⚠️ Le JPEG n'est PAS forcément plus léger : la fiche est faite de
// grands aplats, que le PNG compresse très bien (essai sans icônes : JPEG
// 368 Ko, PNG 311 Ko).
// EN: ⚠️ ADDED - SINGLE table of export formats; the channel rejects any
// format missing from it. JPEG quality 92: no visible loss on text. JPEG is
// NOT necessarily lighter: the sheet is mostly flat colours, which PNG
// compresses very well.
const FORMATS_EXPORT = {
  jpeg: { extension: "jpg", filtre: ["jpg", "jpeg"], nom: "Image JPEG", titre: "Enregistrer l'image de la fiche" },
  png: { extension: "png", filtre: ["png"], nom: "Image PNG", titre: "Enregistrer l'image de la fiche" },
  pdf: { extension: "pdf", filtre: ["pdf"], nom: "Document PDF", titre: "Enregistrer le PDF de la fiche" },
};
const QUALITE_JPEG = 92;
const TAILLE_MAX_HTML = 5 * 1024 * 1024;
const PARTITION_EXPORT = "export-fiche"; // FR : sans « persist: » -> en mémoire seulement
// FR : délai maximal d'une génération. Au-delà, la fenêtre invisible est
// détruite et l'utilisateur reçoit un message clair, au lieu d'une attente
// sans fin si un rendu venait à bloquer.
// EN: max generation time; past it, the hidden window is destroyed and a
// clear error is returned instead of an endless wait.
const DELAI_MAX_EXPORT_MS = 30000;
let sessionExportPreparee = false;

function preparerSessionExport() {
  const ses = session.fromPartition(PARTITION_EXPORT);
  if (sessionExportPreparee) return ses;
  ses.webRequest.onBeforeRequest((details, rappel) => {
    const autorise = details.url.startsWith("data:") || details.url.startsWith("https://www.bungie.net/");
    rappel({ cancel: !autorise });
  });
  ses.setPermissionRequestHandler((_contenu, _permission, rappel) => rappel(false));
  sessionExportPreparee = true;
  return ses;
}

// FR : attend les icônes (15 s au plus), retire celles qui n'ont pas pu se
// charger (la case neutre reste, sans pictogramme d'image cassée), puis
// renvoie la hauteur réelle de la page.
// EN: waits for icons (15 s max), removes failed ones, returns page height.
const SCRIPT_PREPARATION = `(async () => {
  const images = [...document.images];
  const attentes = images.map((i) => i.complete ? null : new Promise((r) => {
    i.addEventListener("load", r, { once: true });
    i.addEventListener("error", r, { once: true });
  }));
  await Promise.race([Promise.all(attentes), new Promise((r) => setTimeout(r, 15000))]);
  for (const i of images) {
    if (i.complete && i.naturalWidth > 0) continue;
    // FR : ⚠️ AJOUT (v0.2.6) - une icône porteuse d'information (l'élément
    // d'une arme) est remplacée par son texte de repli plutôt que retirée.
    // EN: an informative icon is replaced by its fallback text.
    const repli = i.getAttribute("data-repli");
    if (repli) {
      const texte = document.createElement("span");
      texte.className = "element-texte";
      texte.textContent = repli;
      const parent = i.parentElement;
      if (parent && parent.classList.contains("element")) parent.replaceWith(texte);
      else i.replaceWith(texte);
    } else {
      i.remove();
    }
  }
  if (document.fonts && document.fonts.ready) await document.fonts.ready;
  return Math.ceil(document.documentElement.getBoundingClientRect().height);
})()`;

async function rendreFicheExport(html, format) {
  const fenetre = new BrowserWindow({
    show: false,
    width: LARGEUR_EXPORT,
    height: 1200,
    useContentSize: true,
    backgroundColor: "#0b0e13",
    webPreferences: {
      session: preparerSessionExport(),
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false,
    },
  });
  fenetre.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  fenetre.webContents.on("will-navigate", (evenement) => evenement.preventDefault());
  const debogueur = fenetre.webContents.debugger;
  let delaiDepasse = false;
  const minuteur = setTimeout(() => {
    delaiDepasse = true;
    if (!fenetre.isDestroyed()) fenetre.destroy();
  }, DELAI_MAX_EXPORT_MS);
  try {
    await fenetre.loadURL(`data:text/html;charset=utf-8;base64,${Buffer.from(html, "utf8").toString("base64")}`);
    debogueur.attach("1.3");
    const { result } = await debogueur.sendCommand("Runtime.evaluate", {
      expression: SCRIPT_PREPARATION,
      awaitPromise: true,
      returnByValue: true,
    });
    const hauteur = Math.max(200, Math.min(20000, Math.ceil(Number(result && result.value) || 0)));

    if (format === "png" || format === "jpeg") {
      // FR : taille et échelle imposées, pour une image identique quel que
      // soit le réglage d'affichage de Windows (100 %, 125 %, 150 %...).
      // ⚠️ CHANGÉ (v0.2.6) : même capture pour le PNG et le JPEG, seul le
      // format d'encodage diffère.
      // EN: forced size and scale, same image whatever Windows display
      // scaling. ⚠️ CHANGED: same capture for PNG and JPEG, only encoding differs.
      await debogueur.sendCommand("Emulation.setDeviceMetricsOverride", {
        width: LARGEUR_EXPORT,
        height: hauteur,
        deviceScaleFactor: ECHELLE_PNG,
        mobile: false,
      });
      const { data } = await debogueur.sendCommand("Page.captureScreenshot", {
        format,
        ...(format === "jpeg" ? { quality: QUALITE_JPEG } : {}),
        captureBeyondViewport: true,
        clip: { x: 0, y: 0, width: LARGEUR_EXPORT, height: hauteur, scale: 1 },
      });
      return Buffer.from(data, "base64");
    }

    // FR : ⚠️ CHANGÉ (02/10/2026) - le PDF devait tenir sur UNE page, mais l'utilisateur en obtenait
    // DEUX (sur son Windows, défaut non reproductible ailleurs) : la hauteur était mesurée à l'écran,
    // alors que l'impression met parfois le contenu en page un peu plus haut. On mesure maintenant
    // aussi sous le média « print », on ajoute une marge de sécurité, on impose la taille de la page
    // par un style réservé à l'impression et on n'imprime que la première page. Voir pdfFiche.cjs.
    // ⚠️ La branche PNG/JPEG ci-dessus n'est PAS modifiée.
    // EN: ⚠️ CHANGED - the PDF must fit on ONE page but the user got TWO; the height is now also
    // measured under the print media, with a safety margin, a print-only style forcing the page size,
    // and only page 1 printed. The PNG/JPEG branch above is NOT modified.
    await debogueur.sendCommand("Emulation.setEmulatedMedia", { media: "print" });
    const { result: mesureImpression } = await debogueur.sendCommand("Runtime.evaluate", {
      expression: pdfFiche.EXPRESSION_HAUTEUR,
      returnByValue: true,
    });
    await debogueur.sendCommand("Emulation.setEmulatedMedia", { media: "" });
    const hauteurPage = pdfFiche.hauteurPagePdf(hauteur, mesureImpression && mesureImpression.value);
    await debogueur.sendCommand("Runtime.evaluate", {
      expression: pdfFiche.expressionInjectionCss(LARGEUR_EXPORT, hauteurPage),
      returnByValue: true,
    });
    debogueur.detach();
    return await fenetre.webContents.printToPDF(pdfFiche.optionsPdf(LARGEUR_EXPORT, hauteurPage));
  } catch (erreur) {
    if (delaiDepasse) throw new Error("la génération a dépassé 30 secondes et a été interrompue.");
    throw erreur;
  } finally {
    clearTimeout(minuteur);
    if (!fenetre.isDestroyed()) {
      if (debogueur.isAttached()) debogueur.detach();
      fenetre.destroy();
    }
  }
}

ipcMain.handle("fiche:exporter", async (evenement, html, format, nomFichier) => {
  if (!fenetrePrincipale || evenement.sender !== fenetrePrincipale.webContents) {
    throw new Error("Demande d'export refusée : origine inattendue.");
  }
  if (!Object.prototype.hasOwnProperty.call(FORMATS_EXPORT, format)) throw new Error("Format d'export inconnu.");
  const infosFormat = FORMATS_EXPORT[format];
  if (typeof html !== "string" || html.length === 0 || html.length > TAILLE_MAX_HTML) {
    throw new Error("Contenu d'export invalide.");
  }
  const nomSur =
    String(nomFichier ?? "")
      .replace(/[^a-zA-Z0-9._-]+/g, "-")
      .replace(/^[-.]+|[-.]+$/g, "")
      .slice(0, 80) || "fiche-build";

  // FR : filet de sécurité supplémentaire, au cas où une étape ne rendrait
  // jamais la main même après destruction de la fenêtre.
  // EN: extra safety net in case a step never returns.
  const donnees = await Promise.race([
    rendreFicheExport(html, format),
    new Promise((_resoudre, rejeter) =>
      setTimeout(() => rejeter(new Error("la génération a dépassé 30 secondes et a été interrompue.")), DELAI_MAX_EXPORT_MS + 5000)
    ),
  ]);

  const { canceled, filePath } = await dialog.showSaveDialog(fenetrePrincipale, {
    title: infosFormat.titre,
    defaultPath: path.join(app.getPath("downloads"), `${nomSur}.${infosFormat.extension}`),
    filters: [{ name: infosFormat.nom, extensions: infosFormat.filtre }],
  });
  if (canceled || !filePath) return { annule: true };
  await fs.writeFile(filePath, donnees);
  return { chemin: filePath };
});

/**
 * FR : sert les fichiers de `dist` sur l'adresse interne. Un garde-fou
 * empêche de sortir de ce dossier : une adresse contenant « .. » ne peut
 * pas atteindre le reste du disque.
 * EN: serves `dist` files on the internal address, with a guard preventing
 * path traversal outside that folder.
 */
function installerProtocoleApp() {
  const racine = path.resolve(path.join(__dirname, "..", "dist"));
  protocol.handle(SCHEMA_APP, (requete) => {
    const chemin = decodeURIComponent(new URL(requete.url).pathname);
    const fichier = path.resolve(path.join(racine, chemin === "/" ? "index.html" : chemin));
    if (fichier !== racine && !fichier.startsWith(racine + path.sep)) {
      return new Response("Accès refusé", { status: 403 });
    }
    return net.fetch(pathToFileURL(fichier).toString());
  });
}

/**
 * FR : ⚠️ AJOUT (26/09/2026) - CORRECTIF : « OriginHeaderDoesNotMatchKey ».
 *
 * Bungie compare l'adresse d'origine des requêtes à celle déclarée sur le
 * portail développeur (`https://127.0.0.1:5173`). En développement, la page
 * vient justement de cette adresse : tout va bien. Mais dans le LOGICIEL
 * installé, la page est servie depuis l'adresse interne `app://local`
 * (nécessaire pour que le stockage soit conservé) : Bungie refuse alors
 * l'appel, ce qui cassait à la fois la connexion (erreur 400) et le
 * chargement du Manifest (sa version ne pouvait plus être demandée, d'où un
 * Manifest annoncé « non chargé » alors qu'il était bien en cache).
 *
 * On réécrit donc deux en-têtes, uniquement pour bungie.net :
 *  1. à l'ALLER, l'origine annoncée redevient celle déclarée sur le portail ;
 *  2. au RETOUR, l'autorisation renvoyée par Bungie est réécrite vers
 *     l'adresse interne, sinon le moteur d'affichage bloquerait la réponse.
 *
 * Les navigations de page (la fenêtre de connexion Bungie) sont exclues :
 * on ne touche qu'aux appels de données.
 *
 * EN: ⚠️ ADDED - FIX for "OriginHeaderDoesNotMatchKey". Bungie compares the
 * request Origin with the one registered on the developer portal. The
 * installed app serves its page from `app://local` (needed for persistent
 * storage), so Bungie rejected the calls - breaking both login (400) and the
 * Manifest (its version could no longer be fetched, so a cached Manifest was
 * reported as "not loaded"). We rewrite the Origin on the way out, and the
 * allow-origin header on the way back. Page navigations are excluded.
 */
const ORIGINE_DECLAREE = "https://127.0.0.1:5173";
const ORIGINE_APP = `${SCHEMA_APP}://local`;

// FR : ⛔ AJOUT (21/10/2026, branche draft-sec) - STOCKAGE CHIFFRÉ DES JETONS.
//
// Jusqu'ici, les jetons OAuth Bungie et le jeton DIM étaient écrits en clair
// dans `localStorage` (donc en clair dans le leveldb de %APPDATA%) : tout
// processus ou logiciel malveillant capable de lire ce dossier obtenait une
// session Bungie valide. Electron expose `safeStorage`, qui chiffre une chaîne
// avec les clés de l'OS (DPAPI sous Windows, Trousseau sous macOS, kwallet /
// libsecret sous Linux) : la valeur au repos n'est lisible que pour
// l'utilisateur courant.
//
// Trois canaux IPC, réservés à la fenêtre principale :
//   - `securite:lire`    : renvoie la valeur déchiffrée, ou null ;
//   - `securite:ecrire`  : chiffre la valeur reçue et l'écrit sur disque ;
//   - `securite:effacer` : supprime la valeur.
// Le processus principal ne voit un jeton en clair que le temps d'un appel
// IPC (inévitable pour chiffrer), mais rien n'est jamais écrit en clair.
//
// Garde-fou : si safeStorage est indisponible (Linux sans kwallet/libsecret,
// ou version d'Electron trop ancienne), `safeStorage.isEncryptionAvailable()`
// renvoie false et le renderer retombe sur localStorage, en le signalant en
// console.
// EN: ENCRYPTED TOKEN STORAGE. Until now, the Bungie OAuth tokens and the DIM
// token were written in cleartext in localStorage (hence in cleartext in the
// %APPDATA% leveldb): any process or malware able to read that folder got a
// valid Bungie session. Electron's `safeStorage` encrypts a string with the
// OS keys (DPAPI on Windows, Keychain on macOS, kwallet/libsecret on Linux):
// the value at rest is only readable by the current user.
// Two IPC channels, restricted to the main window: `securite:lire` returns the
// encrypted (base64) value or null; `securite:ecrire` encrypts and writes;
// `securite:effacer` deletes. The renderer does the base64 decoding: the main
// process never sees a cleartext token, it only encrypts/decrypts bytes.
// Fallback: if safeStorage is unavailable (Linux without kwallet/libsecret,
// or an old Electron), `isEncryptionAvailable()` returns false and the
// renderer falls back to localStorage, warning in the console.
// FR : les valeurs chiffrées vivent dans un petit fichier JSON du dossier
// userData (une entrée par clé, chacune chiffrée individuellement par
// safeStorage) : safeStorage ne fournit que du chiffrement, pas de stockage.
// Écriture SYNCHRONE au fil de l'eau : si l'appli plante juste après un
// login, le jeton est déjà à l'abri (pas de risque de perdre la session en
// cas de coupure).
// EN: encrypted values live in a small JSON file in userData (one entry per
// key, each encrypted individually by safeStorage): safeStorage provides
// encryption only, not storage. SYNCHRONOUS write-through: if the app crashes
// right after a login, the token is already safe (no risk of losing the
// session on a crash).
const CHEMIN_STOCKAGE_SECURISE = path.join(app.getPath("userData"), "stockage-securise.json");

function lireCoffre() {
  try {
    return JSON.parse(fsSync.readFileSync(CHEMIN_STOCKAGE_SECURISE, "utf8"));
  } catch {
    return {};
  }
}

function ecrireCoffre(coffre) {
  try {
    fsSync.writeFileSync(CHEMIN_STOCKAGE_SECURISE, JSON.stringify(coffre));
  } catch (erreur) {
    console.warn("[Forge Armory] stockage sécurisé illisible en écriture :", erreur && erreur.message);
  }
}

function valeurSecuriseeDisponible() {
  return typeof safeStorage.isEncryptionAvailable === "function" && safeStorage.isEncryptionAvailable();
}

// FR : le renderer envoie/reçoit des chaînes en clair ; c'est le processus
// principal qui chiffre (safeStorage) avant d'écrire sur disque, et qui
// déchiffre après lecture. Ainsi aucun jeton en clair ne transite par un
// canal IPC ni ne persiste en clair.
// EN: the renderer sends/receives plain strings; the main process encrypts
// (safeStorage) before writing to disk and decrypts after reading. No
// cleartext token ever crosses an IPC channel or persists in cleartext.
ipcMain.handle("securite:disponible", (evenement) => {
  if (!fenetrePrincipale || evenement.sender !== fenetrePrincipale.webContents) return false;
  return valeurSecuriseeDisponible();
});

ipcMain.handle("securite:lire", (evenement, cle) => {
  if (!fenetrePrincipale || evenement.sender !== fenetrePrincipale.webContents) return null;
  if (typeof cle !== "string" || cle.length === 0 || cle.length > 200) return null;
  if (!valeurSecuriseeDisponible()) return null;
  const coffre = lireCoffre();
  const brut = coffre[cle];
  if (typeof brut !== "string") return null;
  try {
    return safeStorage.decryptString(Buffer.from(brut, "base64"));
  } catch {
    return null;
  }
});

ipcMain.handle("securite:ecrire", (evenement, cle, valeur) => {
  if (!fenetrePrincipale || evenement.sender !== fenetrePrincipale.webContents) return false;
  if (typeof cle !== "string" || cle.length === 0 || cle.length > 200) return false;
  if (typeof valeur !== "string" || valeur.length === 0 || valeur.length > 1_000_000) return false;
  if (!valeurSecuriseeDisponible()) return false;
  const coffre = lireCoffre();
  coffre[cle] = safeStorage.encryptString(valeur).toString("base64");
  ecrireCoffre(coffre);
  return true;
});

ipcMain.handle("securite:effacer", (evenement, cle) => {
  if (!fenetrePrincipale || evenement.sender !== fenetrePrincipale.webContents) return false;
  if (typeof cle !== "string" || cle.length === 0 || cle.length > 200) return false;
  const coffre = lireCoffre();
  if (!(cle in coffre)) return true;
  delete coffre[cle];
  ecrireCoffre(coffre);
  return true;
});

// FR : ⛔ AJOUT (21/10/2026, branche draft-sec) - RÉSEAU : LISTE BLANCHE.
//
// Défense en profondeur : même si un jour un contenu injecté dans la page
// parvenait à s'exécuter (XSS), il ne pourrait rien exfiltrer. La session par
// défaut n'autorise que :
//   - l'origine interne de l'app (`app://local`) ;
//   - https://www.bungie.net (API + icônes) ;
//   - https://api.destinyitemmanager.com (export DIM) ;
//   - https://api.github.com (vérification de version de d2-additional-info) ;
//   - en développement UNIQUEMENT : le serveur Vite (https://127.0.0.1:5173)
//     et le HMR websocket (wss://127.0.0.1:5173).
// Toute autre requête est annulée.
// ⚠️ v0.5.3 (correctif « fenêtre blanche à la connexion ») : ce filtre
// (`onBeforeRequest`) porte AUSSI sur les navigations de page
// (resourceType « mainFrame »), pas seulement sur les requêtes de
// ressources/fetch — un commentaire erroné disait le contraire. Sur la
// session principale, le clic sur la plateforme (Steam, PlayStation, Xbox,
// Google, Epic…) naviguait vers le fournisseur d'identité, hors de la liste
// blanche : la navigation était annulée et la fenêtre restait blanche.
// C'est pourquoi la fenêtre de connexion Bungie a sa PROPRE session
// (PARTITION_CONNEXION), hors de ce filtre.
// EN: NETWORK WHITELIST. Defense in depth: even if injected content ever ran in
// the page (XSS), it could exfiltrate nothing. The default session only
// allows: the app's internal origin (app://local), https://www.bungie.net (API
// + icons), https://api.destinyitemmanager.com (DIM export),
// https://api.github.com (d2-additional-info version check),
// https://raw.githubusercontent.com (⚠️ AJOUT 30/11/2026, draft-stats-arme,
// lot 4 : base de descriptions Clarity, Live-Clarity-Database), and in DEV
// ONLY the Vite server (https://127.0.0.1:5173) and its HMR websocket
// (wss://127.0.0.1:5173). Every other request is cancelled.
// ⚠️ v0.5.3 (fix "blank window at login"): this filter
// (`onBeforeRequest`) ALSO applies to page navigations
// (resourceType "mainFrame"), not only to resource/fetch requests — an
// erroneous comment said otherwise. On the main session, clicking the
// platform (Steam, PlayStation, Xbox, Google, Epic…) navigated to the
// identity provider, outside the whitelist: the navigation was cancelled and
// the window stayed blank. That is why the Bungie login window gets its OWN
// session (PARTITION_CONNEXION), outside this filter.
const HOTES_AUTORISES = [
  "https://www.bungie.net",
  "https://api.destinyitemmanager.com",
  "https://api.github.com",
  // ⚠️ AJOUT (30/11/2026, draft-stats-arme, lot 4) : base de descriptions Clarity (raw.githubusercontent.com).
  "https://raw.githubusercontent.com",
];

function restreindreReseauSessionPrincipale() {
  const ses = session.defaultSession;
  // FR : l'appli n'utilise AUCUNE permission matérielle (pas de caméra, micro,
  // géolocalisation, notification, MIDI, etc.) : on refuse tout, par défaut.
  // EN: the app uses NO hardware permission (no camera, mic, geolocation,
  // notification, MIDI...): deny everything, by default.
  ses.setPermissionRequestHandler((_contenu, _permission, rappel) => rappel(false));
  ses.setPermissionCheckHandler(() => false);
  ses.webRequest.onBeforeRequest({ urls: ["*://*/*"] }, (details, rappel) => {
    const url = new URL(details.url);
    if (url.protocol === `${SCHEMA_APP}:`) return rappel({});
    if (url.protocol !== "https:" && url.protocol !== "http:") return rappel({ cancel: true });
    if (HOTES_AUTORISES.some((h) => url.origin === h)) return rappel({});
    if (enDev && url.origin === URL_DEV) return rappel({});
    // FR : ⚠️ CORRIGÉ (23/10/2026, audit) - le bloc « websocket HMR de Vite »
    // (ws:/wss: en dev) était SUPPRIMÉ ici : il était INJOIGNABLE (la ligne
    // précédente annule déjà tout protocole autre que http/https, ws: et wss:
    // compris) et contenait de toute façon une faute de précédence
    // (`enDev && a || b`). Le HMR de Vite passe par le port HTTP de
    // `URL_DEV` (déjà autorisé ci-dessus) ; le canal websocket, lui, est
    // bloqué par le refus général des non-http(s) - comportement voulu.
    // EN: ⚠️ FIXED - the "Vite HMR websocket (ws:/wss:, dev only)" block was
    // REMOVED here: it was UNREACHABLE (the line above already cancels every
    // non-http(s) protocol, ws: and wss: included) and also had an operator
    // precedence bug (`enDev && a || b`). Vite's HMR goes through the HTTP
    // port of `URL_DEV` (already allowed above); the websocket channel is
    // blocked by the general non-http(s) refusal - intended behavior.
    console.warn(`[Forge Armory] requête bloquée (hors liste blanche) : ${details.url}`);
    rappel({ cancel: true });
  });
}

function alignerOriginePourBungie() {
  const filtre = { urls: ["https://www.bungie.net/*"] };
  const navigations = new Set(["mainFrame", "subFrame"]);

  session.defaultSession.webRequest.onBeforeSendHeaders(filtre, (details, suite) => {
    if (navigations.has(details.resourceType)) return suite({ requestHeaders: details.requestHeaders });
    suite({ requestHeaders: { ...details.requestHeaders, Origin: ORIGINE_DECLAREE } });
  });

  session.defaultSession.webRequest.onHeadersReceived(filtre, (details, suite) => {
    if (navigations.has(details.resourceType)) return suite({ responseHeaders: details.responseHeaders });
    const entetes = { ...details.responseHeaders };
    // FR : les noms d'en-tête ne sont pas sensibles à la casse : on retire
    // toutes les variantes avant d'écrire la nôtre, sinon deux valeurs
    // contradictoires peuvent coexister et la réponse reste bloquée.
    // EN: header names are case-insensitive: drop every variant first.
    for (const nom of Object.keys(entetes)) {
      if (nom.toLowerCase() === "access-control-allow-origin") delete entetes[nom];
    }
    entetes["Access-Control-Allow-Origin"] = [ORIGINE_APP];
    suite({ responseHeaders: entetes });
  });
}

app.whenReady().then(() => {
  if (!enDev) {
    installerProtocoleApp();
    alignerOriginePourBungie();
    // FR : ⛔ AJOUT (21/10/2026, draft-sec) - défense en profondeur réseau :
    // liste blanche des hôtes + refus de TOUTE permission matérielle, dans le
    // logiciel installé. En développement le filtre n'est PAS appliqué (le
    // serveur Vite, le HMR et les outils de debug doivent rester libres).
    // EN: network defense in depth: host whitelist + deny-all hardware
    // permissions, in the installed app. In development the filter is NOT
    // applied (the Vite server, HMR and debug tooling must stay free).
    restreindreReseauSessionPrincipale();
  }
  creerFenetrePrincipale();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) creerFenetrePrincipale();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
