# Répartition des tâches entre modèles — Forge Armory

**Date :** 24 décembre 2026
**Décision :** décision d'Ory du 24/12/2026.
**Statut :** période d'essai.

Ce document complète la [méthode de travail](README.md) et est consigné dans le [DEVLOG](../../DEVLOG.md).

---

## Répartition des tâches

| Tâche | Modèle |
| --- | --- |
| Specs, plans, relectures Converge, revue de tout ce que Flash a écrit | Opus (Claude) |
| Code, préparation des PR, CI rouge | Flash |
| Points projet, mise à jour de la TODO (retirer ce qui est fait) | Flash |
| Consignations dictées : entrée DEVLOG, ligne d'INDEX, petit commit de doc | Nano |
| Arbitrages de mémoire (synthèse de l'historique) | Opus, en relisant le dépôt — pas Nano |

## Règles

1. **Contrôle indépendant** : celui qui code (Flash) ne relit pas son propre travail ; la revue et l'étape Converge reviennent à Opus.
2. **Fusions vers main** : depuis l'interface GitHub, par Ory ([Constitution, Article XII](CONSTITUTION.md)). Vibe ne fusionne que sur demande explicite d'Ory, après CI verte.
3. **Source de vérité** : le dépôt. Une synthèse faite de mémoire est toujours vérifiée dans le dépôt.
4. **Nano** : uniquement des consignations dont le contenu lui est donné ; pas de synthèse ni de jugement sur l'état du projet.
5. **Période d'essai** : Flash et Nano sont des préversions de Mistral, leur comportement peut changer.

## Période d'essai de Nano

- **Critère de sortie :** 3 consignations de suite relues par Opus sans écart.
- **Écart :** un fait faux ; une information oubliée ou ajoutée sans être demandée ; un mauvais fichier ou un mauvais endroit ; une règle de forme non respectée (date JJ/MM/AAAA, entrée en haut du DEVLOG, séparateur `---`, ce qui est fait retiré de la TODO sans laisser de ✅).
- **En cas d'écart :** la consignation repasse à Flash, le compteur repart à zéro.

### Suivi des consignations de Nano

| date | consignation | PR | relu par Opus | écart (oui/non, lequel) |
| --- | --- | --- | --- | --- |
