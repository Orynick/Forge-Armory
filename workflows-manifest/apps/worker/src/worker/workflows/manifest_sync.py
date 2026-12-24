"""Collecte hebdomadaire des métadonnées du manifest Destiny 2 (Bungie.net).

Objectif : connaître la version courante du manifest (version + chemins de
contenu) sans stocker le contenu lui-même, et l'enregistrer dans BigQuery.
Aucune donnée de joueur ni contenu protégé n'est stocké : métadonnées seules.

Identité : run schedulé -> le workflow tourne sous l'identité du worker.
- La clé API Bungie est lue depuis la variable d'environnement
  BUNGIE_API_KEY (secret workspace bindé sur le déploiement).
- Le connecteur BigQuery est résolu en run_as="deployment" (credential
  workspace requise sur le connecteur "bigquery_").
"""

import json
import os

import httpx
import pydantic
import mistralai.workflows as workflows
from mistralai.workflows import Depends
from mistralai.workflows.plugins.mistralai.connectors import (
    ToolCallClient,
    connector,
    uses_connectors,
)

bigquery_connector = connector("bigquery_", run_as="deployment")

BUNGIE_MANIFEST_URL = "https://www.bungie.net/Platform/Destiny2/Manifest/"


class ManifestSyncInput(pydantic.BaseModel):
    dry_run: bool = False
    dataset: str = "forge_armory"
    table: str = "manifest_versions"


class ManifestRecord(pydantic.BaseModel):
    version: str
    collected_at: str
    mobile_world_content_path: str
    json_world_content_path: str
    content_paths_json: str


class ManifestSyncOutput(pydantic.BaseModel):
    dry_run: bool
    stored: bool
    record: ManifestRecord


def _sql_quote(value: str) -> str:
    return value.replace("\\", "\\\\").replace("'", "\\'")


@workflows.activity(name="fetch-manifest-metadata")
async def fetch_manifest_metadata(collected_at: str) -> ManifestRecord:
    """Lit les métadonnées du manifest via l'API publique Bungie (métadonnées seules)."""
    api_key = os.environ["BUNGIE_API_KEY"]
    async with httpx.AsyncClient(timeout=30.0) as client:
        response = await client.get(
            BUNGIE_MANIFEST_URL,
            headers={"X-API-Key": api_key},
        )
        response.raise_for_status()
    payload = response.json()
    data = payload.get("Response") or {}
    mobile_paths = data.get("mobileWorldContentPaths") or {}
    json_paths = data.get("jsonWorldContentPaths") or {}
    return ManifestRecord(
        version=str(data.get("version", "")),
        collected_at=collected_at,
        mobile_world_content_path=str(mobile_paths.get("en", "")),
        json_world_content_path=str(json_paths.get("en", "")),
        content_paths_json=json.dumps(mobile_paths, sort_keys=True),
    )


@workflows.activity(name="store-manifest-record")
async def store_manifest_record(
    record: ManifestRecord,
    dataset: str,
    table: str,
    bigquery: ToolCallClient = Depends(bigquery_connector),
) -> None:
    """Crée la table si besoin puis insère une ligne de métadonnées dans BigQuery."""
    create_sql = (
        f"CREATE TABLE IF NOT EXISTS `{dataset}.{table}` ("
        "version STRING NOT NULL,"
        "collected_at TIMESTAMP NOT NULL,"
        "mobile_world_content_path STRING,"
        "json_world_content_path STRING,"
        "content_paths_json STRING"
        ")"
    )
    await bigquery.call_tool(tool_name="execute_sql", arguments={"query": create_sql})

    insert_sql = (
        f"INSERT INTO `{dataset}.{table}` "
        "(version, collected_at, mobile_world_content_path, json_world_content_path, content_paths_json) "
        "VALUES ("
        f"'{_sql_quote(record.version)}', "
        f"TIMESTAMP '{_sql_quote(record.collected_at)}', "
        f"'{_sql_quote(record.mobile_world_content_path)}', "
        f"'{_sql_quote(record.json_world_content_path)}', "
        f"'{_sql_quote(record.content_paths_json)}'"
        ")"
    )
    await bigquery.call_tool(tool_name="execute_sql", arguments={"query": insert_sql})


@workflows.workflow.define(name="manifest-sync")
@uses_connectors(bigquery_connector)
class ManifestSyncWorkflow:
    @workflows.workflow.entrypoint
    async def run(self, input: ManifestSyncInput) -> ManifestSyncOutput:
        collected_at = workflows.workflow.now().isoformat()
        record = await fetch_manifest_metadata(collected_at)
        if input.dry_run:
            return ManifestSyncOutput(dry_run=True, stored=False, record=record)
        await store_manifest_record(record, input.dataset, input.table)
        return ManifestSyncOutput(dry_run=False, stored=True, record=record)
