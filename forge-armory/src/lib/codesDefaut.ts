// FR : ⚠️ AJOUT (15/12/2026, ergonomie lot B, B7.1) - CODES DE DÉFAUT FA-… : catalogue de la planche 10 (34 codes, textes EXACTS de la spec, aucun « tu »)
// + `interpreterErreur(e, contexte)` (règles DANS L'ORDRE de la spec, sur String(e) + e.message). Fonctions PURES, sans React, testables.
// `detail` = texte brut de l'erreur, JAMAIS affiché en clair hors du <details> « Détail technique » de MessageDefaut.
// FA-JEU-02 existe dans le catalogue mais AUCUNE règle n'y mène (provisoire, décision du 11/12/2026).
// EN: ⚠️ ADDED - FA-… DEFAULT CODES: plate-10 catalogue (34 codes, exact spec texts, no "tu") + `interpreterErreur` (rules in spec order).
// PURE functions, no React. `detail` = raw error text, NEVER shown outside the technical <details>.

export type GraviteDefaut = "bloquant" | "attention" | "info";

export type CodeDefaut =
  | "FA-CNX-01" | "FA-CNX-02" | "FA-CNX-03" | "FA-CNX-04" | "FA-CNX-05" | "FA-CNX-06"
  | "FA-RES-01" | "FA-RES-02" | "FA-RES-03" | "FA-RES-04" | "FA-RES-05"
  | "FA-MAN-01" | "FA-MAN-02" | "FA-MAN-03" | "FA-MAN-04" | "FA-MAN-05" | "FA-MAN-06"
  | "FA-INV-01" | "FA-INV-02" | "FA-INV-03" | "FA-INV-04" | "FA-INV-05" | "FA-INV-06" | "FA-INV-07" | "FA-INV-08"
  | "FA-JEU-01" | "FA-JEU-02" | "FA-JEU-03" | "FA-JEU-04"
  | "FA-STO-01" | "FA-STO-02" | "FA-STO-03" | "FA-STO-04"
  | "FA-APP-00";

export interface EntreeDefaut {
  code: CodeDefaut;
  gravite: GraviteDefaut;
  message: string;
  /** FR : « ce qui n'a pas bougé » ; « — » = aucun. / EN: "what did not change"; "—" = none. */
  rienNaBouge: string | null;
  /** FR : libellé du bouton d'action ; « — » = aucun. / EN: action button label; "—" = none. */
  action: string | null;
}

/** FR : catalogue de la planche 10, textes exacts (mot pour mot). / EN: plate-10 catalogue, exact texts. */
export const CATALOGUE_FA: EntreeDefaut[] = [
  { code: "FA-CNX-01", gravite: "bloquant", message: "Votre session Bungie a expiré.", rienNaBouge: "Votre build en cours est conservé.", action: "Se reconnecter" },
  { code: "FA-CNX-02", gravite: "attention", message: "La connexion à Bungie n'a pas abouti.", rienNaBouge: "Rien n'a été modifié.", action: "Réessayer" },
  { code: "FA-CNX-03", gravite: "attention", message: "Ce lien de connexion n'est plus valable.", rienNaBouge: null, action: "Relancer la connexion" },
  { code: "FA-CNX-04", gravite: "bloquant", message: "Ce compte Bungie n'a pas de compte Destiny 2.", rienNaBouge: null, action: "Ouvrir bungie.net" },
  { code: "FA-CNX-05", gravite: "info", message: "Plusieurs comptes Destiny : l'appli utilise {compte}.", rienNaBouge: null, action: null },
  { code: "FA-CNX-06", gravite: "bloquant", message: "Cette copie n'a pas ses réglages Bungie.", rienNaBouge: null, action: "Télécharger la dernière version" },
  { code: "FA-RES-01", gravite: "attention", message: "Impossible de joindre Bungie. Vérifiez votre connexion Internet ; si elle fonctionne, les serveurs de Bungie ont peut-être un souci.", rienNaBouge: "Vos builds enregistrés restent disponibles.", action: "Réessayer" },   // FR : ⚠️ CHANGÉ (20/12/2026, lot C1, C1-4) - nouveau message FA-RES-01 validé ; rienNaBouge, action et détection réseau inchangés. / EN: validated FA-RES-01 message; other fields and network detection unchanged.
  { code: "FA-RES-02", gravite: "attention", message: "Les serveurs de Bungie sont en maintenance.", rienNaBouge: null, action: "Réessayer plus tard" },
  { code: "FA-RES-03", gravite: "info", message: "Bungie demande de ralentir : réessayez dans quelques secondes.", rienNaBouge: null, action: "Réessayer" },   // ⚠️ CHANGÉ (16/12/2026, lot B, B7.1, revue #97, décision d'Ory du 16/12) : plus de « nouvel essai automatique » (faux) ; action « Réessayer » (fonction existante de l'appelant). / EN: no more "automatic retry"; action "Réessayer".
  { code: "FA-RES-04", gravite: "attention", message: "Les serveurs de Destiny ne répondent pas pour l'instant.", rienNaBouge: null, action: "Réessayer" },
  { code: "FA-RES-05", gravite: "attention", message: "Bungie a répondu de façon inattendue.", rienNaBouge: null, action: "Réessayer" },
  { code: "FA-MAN-01", gravite: "info", message: "L'appli a besoin des données du jeu (environ 200 Mo, une seule fois).", rienNaBouge: null, action: "Charger les données du jeu" },
  { code: "FA-MAN-02", gravite: "attention", message: "Le téléchargement s'est arrêté à {N} %.", rienNaBouge: null, action: "Relancer" },
  { code: "FA-MAN-03", gravite: "attention", message: "Le fichier reçu de Bungie est inutilisable.", rienNaBouge: null, action: "Retélécharger" },
  { code: "FA-MAN-04", gravite: "bloquant", message: "Plus assez de place pour les données du jeu.", rienNaBouge: null, action: null },
  { code: "FA-MAN-05", gravite: "info", message: "Bungie a publié une mise à jour des données : téléchargement en cours.", rienNaBouge: null, action: null },
  { code: "FA-MAN-06", gravite: "info", message: "Données locales abîmées : reconstruction en cours.", rienNaBouge: null, action: null },
  { code: "FA-INV-01", gravite: "attention", message: "Cet objet a bougé en jeu depuis le dernier chargement.", rienNaBouge: null, action: "Actualiser l'inventaire" },
  { code: "FA-INV-02", gravite: "attention", message: "Plus de place à destination.", rienNaBouge: "Rien n'a été déplacé.", action: "Réessayer" },
  { code: "FA-INV-03", gravite: "info", message: "Un objet équipé ne peut pas être transféré.", rienNaBouge: null, action: null },
  { code: "FA-INV-04", gravite: "info", message: "L'objet est au Courrier : récupérez-le en jeu d'abord.", rienNaBouge: null, action: null },
  { code: "FA-INV-05", gravite: "attention", message: "Une seule arme et une seule armure exotiques à la fois.", rienNaBouge: null, action: null },
  { code: "FA-INV-06", gravite: "attention", message: "Aucun personnage de cette classe sur ce compte.", rienNaBouge: null, action: null },
  { code: "FA-INV-07", gravite: "attention", message: "L'objet est dans le Coffre : la seconde étape a échoué.", rienNaBouge: null, action: "Finir le transfert" },
  { code: "FA-INV-08", gravite: "info", message: "Cet objet ne peut pas quitter ce personnage.", rienNaBouge: null, action: null },
  { code: "FA-JEU-01", gravite: "attention", message: "{N} pièces équipées sur {M}.", rienNaBouge: null, action: "Voir le détail" },
  { code: "FA-JEU-02", gravite: "attention", message: "Bungie refuse ce changement en pleine activité : passez en orbite ou dans une zone sociale.", rienNaBouge: null, action: null },
  { code: "FA-JEU-03", gravite: "attention", message: "Bungie a refusé ce changement : {raison}.", rienNaBouge: "Rien d'autre n'a changé.", action: null },
  { code: "FA-JEU-04", gravite: "info", message: "Ces mods dépassent l'énergie de la pièce : le score les ignore.", rienNaBouge: null, action: "Retirer un mod" },
  { code: "FA-STO-01", gravite: "bloquant", message: "Impossible d'enregistrer : l'espace est plein.", rienNaBouge: null, action: "Exporter mes builds" },
  { code: "FA-STO-02", gravite: "attention", message: "Ce navigateur bloque l'enregistrement local.", rienNaBouge: null, action: null },
  { code: "FA-STO-03", gravite: "attention", message: "Ce fichier n'est pas un build Forge Armory valide.", rienNaBouge: null, action: null },
  { code: "FA-STO-04", gravite: "info", message: "Vos builds vivent dans ce navigateur : pensez à les exporter.", rienNaBouge: null, action: null },
  { code: "FA-APP-00", gravite: "attention", message: "Quelque chose s'est mal passé.", rienNaBouge: "Rien n'a été modifié en jeu.", action: "Copier le détail pour le signaler" },
];

/** FR : entrée du catalogue pour un code. / EN: catalogue entry for a code. */
export function entreeDeCode(code: CodeDefaut): EntreeDefaut {
  const trouvee = CATALOGUE_FA.find((e) => e.code === code);
  if (!trouvee) throw new Error(`code de défaut inconnu : ${code}`);
  return trouvee;
}

/** FR : message du catalogue, avec les « {…} » remplacés par `valeurs`. / EN: catalogue message with "{…}" replaced by `valeurs`. */
export function messageDeCode(code: CodeDefaut, valeurs?: Record<string, string>): string {
  let message = entreeDeCode(code).message;
  for (const [cle, valeur] of Object.entries(valeurs ?? {})) message = message.split(`{${cle}}`).join(valeur);
  return message;
}

export type ContexteErreur = "connexion" | "inventaire" | "transfert" | "equiper" | "appliquer" | "manifest" | "stockage" | "autre";

export interface ErreurInterpretee {
  code: CodeDefaut;
  /** FR : texte BRUT de l'erreur (jamais affiché en clair hors du repli « Détail technique »). / EN: RAW error text (never shown outside the technical details). */
  detail: string;
  valeurs?: Record<string, string>;
}

/** FR : interprète une erreur, règles DANS L'ORDRE de la spec, sur String(e) + e.message. FA-JEU-02 n'est jamais renvoyé (provisoire). / EN: interprets an error, rules IN spec order; FA-JEU-02 is never returned (provisional). */
export function interpreterErreur(e: unknown, contexte: ContexteErreur): ErreurInterpretee {
  const message = e instanceof Error ? e.message : String(e);
  const texte = `${String(e)} ${message}`;
  const detail = message || String(e);
  // FR : SessionExpiree (par nom, robuste aux doubles modules) → CNX-01. / EN: SessionExpiree (by name, robust to duplicated modules) → CNX-01.
  if (e instanceof Error && e.name === "SessionExpiree") return { code: "FA-CNX-01", detail };
  // FR : ⚠️ CHANGÉ (16/12/2026, lot B, B7.1, revue #97 ; 18/12/2026, lot B, finitions, défaut B7 de la recette) : une erreur de fetch est reconnue même RÉ-EMBALLÉE (message « Failed to fetch » ou `cause` réseau) — sinon une coupure réseau sur le chemin du compte donnait FA-APP-00 au lieu de FA-RES-01. Une erreur de code ordinaire (« Cannot read properties… ») ne correspond pas au motif réseau et reste FA-APP-00 (revue #97 inchangée). Navigateur hors ligne inchangé. / EN: fetch failure recognized even when RE-WRAPPED (network message or `cause`) — otherwise an account-path network cut gave FA-APP-00 instead of FA-RES-01. An ordinary code error ("Cannot read properties…") does not match the network pattern and stays FA-APP-00 (review #97 unchanged). Offline browser unchanged.
  const EST_RESEAU = /Failed to fetch|NetworkError|Load failed|fetch failed|Network request failed/i;
  const cause = e instanceof Error ? (e as { cause?: unknown }).cause : undefined;   // ⚠️ (18/12/2026, lot B, finitions) : cast — Error.cause exige lib es2022, non dispo ici. / EN: cast — Error.cause needs lib es2022, not available here.
  if (EST_RESEAU.test(message) || (cause != null && EST_RESEAU.test(String(cause)))) return { code: "FA-RES-01", detail };
  if (typeof navigator !== "undefined" && navigator.onLine === false) return { code: "FA-RES-01", detail };
  if (/SystemDisabled|UnderMaintenance/i.test(texte)) return { code: "FA-RES-02", detail };
  if (/Throttle(?!dByGameServer)/i.test(texte)) return { code: "FA-RES-03", detail };   // ⚠️ CHANGÉ (16/12/2026, lot B, B7.1, revue #97) : « ThrottledByGameServer » relève de RES-04 (règle suivante), pas de RES-03. / EN: ThrottledByGameServer belongs to RES-04.
  if (/DestinyServiceFailure|DestinyUnexpectedError|DestinyThrottledByGameServer|ServiceUnavailable/i.test(texte)) return { code: "FA-RES-04", detail };
  if (/NoRoomInDestination/i.test(texte)) return { code: "FA-INV-02", detail };
  if (/DestinyItemNotFound/i.test(texte)) return { code: "FA-INV-01", detail };
  if (/DestinyItemUniqueEquipRestricted/i.test(texte)) return { code: "FA-INV-05", detail };
  if (/QuotaExceeded/i.test(texte)) return { code: contexte === "manifest" ? "FA-MAN-04" : "FA-STO-01", detail };
  if (contexte === "manifest" && /vide|invalide|not a database/i.test(texte)) return { code: "FA-MAN-03", detail };
  // FR : refus de Bungie en contexte equiper/appliquer (texte « Bungie a refusé » ou « [code/Statut] Message ») → JEU-03, raison = Message de Bungie. / EN: Bungie refusal in equiper/appliquer context → JEU-03, raison = Bungie's Message.
  if ((contexte === "equiper" || contexte === "appliquer") && /Bungie a refusé|\[\d+\//.test(texte)) {
    const m = /\[(\d+)\/([^\]]+)\]\s*([^\n]*)/.exec(message);
    return { code: "FA-JEU-03", detail, valeurs: { raison: (m?.[3] ?? "").trim() || message } };
  }
  return { code: "FA-APP-00", detail };
}
