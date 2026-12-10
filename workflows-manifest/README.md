# workflows-manifest — collecte du manifest Destiny 2

Workflow Mistral (`manifest-sync`) qui interroge l'API publique Bungie
(`GET /Platform/Destiny2/Manifest/`) et enregistre **uniquement les métadonnées**
(version, date de collecte, chemins de contenu) dans BigQuery. Aucun contenu de
jeu ni donnée de joueur n'est stocké.

## Prérequis côté Studio (à faire à la main, aucune valeur de secret ici)

1. **Secret workspace** `BUNGIE_API_KEY` : Studio › Secrets. Bindé sur le
   déploiement en variable d'environnement `BUNGIE_API_KEY` (voir
   `deploy_workflow_deployment` `secrets`). Clé API Bungie à créer sur
   bungie.net/developer (header `X-API-Key`).
2. **Credential workspace** sur le connecteur `bigquery_` : Studio › Context ›
   Connectors › bigquery_ › Credentials, scope workspace — obligatoire car le
   run est schedulé (identité du worker, `run_as="deployment"`).
3. Dataset BigQuery `forge_armory`, table `manifest_versions` (créée
   automatiquement par le workflow).

## Lancer en local

```bash
cd workflows-manifest
cp .env.example .env  # puis renseigner MISTRAL_API_KEY
mistral apps dev --filter worker
```

Test dry-run (ne touche pas BigQuery) :

```bash
BUNGIE_API_KEY=... python -c "..."  # ou via Studio : exécution avec {"dry_run": true}
```

Tests unitaires :

```bash
cd apps/worker && uv run pytest tests/test_manifest_sync.py
```

## Schedule

Hebdomadaire, lundi 6h (Europe/Paris), créé via
`mistral_mcp_create_workflow_schedule` sur le workflow `manifest-sync`.
