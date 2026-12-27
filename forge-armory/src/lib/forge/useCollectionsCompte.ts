// FR : ⚠️ AJOUT (27/12/2026, ergonomie lot C2, C2-6c1) - lecture des collections du compte (lecture seule), partagée par les deux Collections de la Forge (armes et armures) : même effet, mêmes messages, aucune lecture en double. `actif` (défaut true) : tant qu'il est faux, AUCUNE lecture n'est lancée et le hook rend `null`. / EN: ⚠️ ADDED - account collections read (read-only), shared by both Forge Collections; `actif` (default true): while false, NO read is started and the hook returns null.
import { useEffect, useState } from "react";
import type { DestinyMembership } from "../bungie/api";
import { lireCollections, type ObtenusParCollectible } from "../bungie/collections";
import { SessionExpiree } from "../bungie/oauth";

export interface CollectionsCompte {
  obtenus: ObtenusParCollectible | null;
  raisonCollections: string | null;
}

export function useCollectionsCompte(membership: DestinyMembership | null, actif = true): CollectionsCompte {
  const [obtenus, setObtenus] = useState<ObtenusParCollectible | null>(null);
  const [raisonCollections, setRaisonCollections] = useState<string | null>(null);
  // FR : les collections du compte (lecture seule) ; toute erreur est expliquée et rien n'est grisé. / EN: account collections (read-only); any error is explained and nothing is greyed.
  useEffect(() => {
    setObtenus(null); setRaisonCollections(null);
    if (!actif) return;   // ⚠️ C2-6c1 : inactif → aucune lecture, hook null
    if (!membership) { setRaisonCollections("vous n'êtes pas connecté à Bungie"); return; }
    let annule = false;
    lireCollections(membership)
      .then((r) => { if (annule) return; if (r.ok) setObtenus(r.obtenus); else setRaisonCollections(r.raison); })
      .catch((e) => !annule && setRaisonCollections(e instanceof SessionExpiree ? "votre session Bungie a expiré : reconnectez-vous" : (e as Error).message));
    return () => { annule = true; };
  }, [membership, actif]);
  return { obtenus, raisonCollections };
}
