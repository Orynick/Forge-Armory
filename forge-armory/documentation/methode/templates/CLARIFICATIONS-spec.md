# CLARIFY — questions ciblées sur une spec

**Étape :** Clarify — voir [`../README.md`](../README.md) §2, étape 2.
**Où ça s'écrit :** dans la spec elle-même, section **« Clarifications »** (ajoutée en fin de spec, avant « Risques »). Pas de fichier séparé.

> But : lever le flou **avant** la validation, en allant chercher les réponses auprès d'Ory au lieu d'attendre qu'il lise les `[À CLARIFIER]`. L'assistant ne devine jamais une réponse.

---

## Règles pour l'assistant

1. **Repérer** dans la spec : les `[À CLARIFIER]`, les mots vagues (« rapide », « clair », « si possible », « etc. »), les cas limites non traités (liste vide, pas connecté, Manifest absent, site vs `.exe`, téléphone), les comportements contradictoires entre deux sections.
2. **Trier** : ne poser que les questions dont la réponse change ce qui sera codé ou testé. Le reste se règle par une valeur par défaut raisonnable, **écrite** dans la spec comme telle.
3. **Poser au plus 5 questions par tour**, une par une ou groupées, chacune :
   - en français simple, sans jargon (Ory ne code pas) ;
   - avec 2 à 4 réponses possibles, **la recommandée en premier** et sa raison en une ligne ;
   - Ory peut toujours répondre autre chose.
4. **Écrire chaque réponse dans la spec** au moment où elle est donnée : la section concernée est corrigée, et la ligne est ajoutée au journal ci-dessous.
5. **Recommencer** tant qu'il reste une question qui change le codage. Un tour peut conclure « aucune question » : on l'écrit quand même.

## Section à ajouter dans la spec

```markdown
## Clarifications

### Tour du AAAA-MM-JJ
| # | Question | Réponse d'Ory | Section de la spec mise à jour |
|---|---|---|---|
| 1 | ... | ... | §2, §5 critère 3 |

Valeurs par défaut retenues sans question (Ory peut les changer) :
- ...
```

## Fin de l'étape

- [ ] Plus aucun `[À CLARIFIER]` qui change le codage (un `[À CLARIFIER]` restant doit dire pourquoi il ne bloque pas)
- [ ] Toutes les réponses reportées dans les sections concernées, pas seulement dans le journal
