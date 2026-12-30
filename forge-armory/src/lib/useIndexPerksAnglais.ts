// FR : ⚠️ AJOUT (26/12/2026, ergonomie lot C2, C2-6b, correction de relecture PR #154) - hook partagé des 3 écrans Forge (Collection › Armes, Inventaire › Armes, Souhaits) : construit l'index ANGLAIS des perks sur `dbEn` avec la MÊME fonction et les MÊMES hashs que l'index français, DÈS QUE `dbEn` ET l'index français sont là — y compris quand la base anglaise arrive EN RETARD (chargée en arrière-plan après la construction de l'index français). Si `dbEn` change (nouvelle base) ou passe à `null`, l'index anglais est remis à null et reconstruit (ou abandonné) par le même effet ; le cache par base (C2-4 bis) ne relit que les hashes manquants. / EN: ⚠️ ADDED - shared hook for the 3 Forge screens: builds the ENGLISH perk index on `dbEn` with the SAME function and SAME hashes as the French index, AS SOON AS `dbEn` AND the French index exist — including when the English base arrives LATE (background load after the French index was built). If `dbEn` changes or becomes null, the English index is reset and rebuilt (or dropped) by the same effect.
import { useEffect, useRef, useState } from "react";
import type { Database } from "sql.js";
import { construireIndexPerksArmes, type IndexPerksArmes } from "./manifest/indexPerksArmes";

export interface IndexPerksAnglais {
  indexPerksEn: IndexPerksArmes | null;
  indexEnCoursEn: boolean;
  indexLuesEn: number;
}

// FR : `hashes` doit être MÉMOÏSÉ par l'appelant (mêmes hashs que l'index français). / EN: `hashes` must be MEMOIZED by the caller (same hashes as the French index).
export function useIndexPerksAnglais(dbEn: Database | null, indexPerks: IndexPerksArmes | null, hashes: number[] | null): IndexPerksAnglais {
  const [indexPerksEn, setIndexPerksEn] = useState<IndexPerksArmes | null>(null);
  const [indexEnCoursEn, setIndexEnCoursEn] = useState(false);
  const [indexLuesEn, setIndexLuesEn] = useState(0);
  const dbEnPrecedente = useRef<Database | null>(null);
  const derniersHashesEn = useRef("");
  useEffect(() => {
    // FR : nouvelle base anglaise (ou plus de base) : l'index anglais est remis à null, reconstruit sur la nouvelle base (le cache par base fait le reste) ou abandonné si dbEn passe à null. / EN: new English base (or no more base): the English index is reset, rebuilt on the new base (the per-base cache does the rest) or dropped if dbEn becomes null.
    if (dbEn !== dbEnPrecedente.current) { dbEnPrecedente.current = dbEn; setIndexPerksEn(null); derniersHashesEn.current = ""; }
    if (!dbEn || !indexPerks || !hashes || indexEnCoursEn) return;
    const cle = hashes.join(",");
    if (indexPerksEn && derniersHashesEn.current === cle) return;   // rien de nouveau à lire
    setIndexEnCoursEn(true); setIndexLuesEn(0);
    construireIndexPerksArmes(dbEn, hashes, { onProgression: (n) => setIndexLuesEn(n) })
      .then((idx) => { derniersHashesEn.current = cle; setIndexPerksEn(idx); setIndexEnCoursEn(false); })
      .catch(() => { derniersHashesEn.current = ""; setIndexEnCoursEn(false); });   // échec : on pourra réessayer au prochain changement
  }, [dbEn, indexPerks, indexPerksEn, indexEnCoursEn, hashes]);
  return { indexPerksEn, indexEnCoursEn, indexLuesEn };
}
