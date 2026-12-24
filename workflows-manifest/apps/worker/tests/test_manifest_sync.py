import json

import mistralai.workflows as workflows

from worker.workflows.manifest_sync import (
    ManifestRecord,
    _sql_quote,
    fetch_manifest_metadata,
)

FAKE_MANIFEST = {
    "Response": {
        "version": "12345.6.78",
        "mobileWorldContentPaths": {"en": "/common/destiny2_content/sqlite/en/abc.content"},
        "jsonWorldContentPaths": {"en": "/common/destiny2_content/json/en/abc.json"},
    }
}


class _FakeResponse:
    def raise_for_status(self) -> None:
        return None

    def json(self):
        return FAKE_MANIFEST


class _FakeAsyncClient:
    def __init__(self, *args, **kwargs):
        pass

    async def __aenter__(self):
        return self

    async def __aexit__(self, *args):
        return False

    async def get(self, url, headers=None):
        assert headers is not None and headers.get("X-API-Key") == "test-key"
        assert url == "https://www.bungie.net/Platform/Destiny2/Manifest/"
        return _FakeResponse()


def test_sql_quote_escapes_quotes_and_backslashes():
    assert _sql_quote("l'orage") == "l\\'orage"
    assert _sql_quote("a\\b") == "a\\\\b"


async def test_fetch_manifest_metadata(monkeypatch):
    monkeypatch.setenv("BUNGIE_API_KEY", "test-key")
    monkeypatch.setattr("httpx.AsyncClient", _FakeAsyncClient)
    record = await fetch_manifest_metadata("2026-12-09T06:00:00+00:00")
    assert record.version == "12345.6.78"
    assert record.mobile_world_content_path.endswith("abc.content")
    json.loads(record.content_paths_json)


def test_workflow_is_discoverable():
    from worker.workflows.manifest_sync import ManifestSyncWorkflow

    discovered = workflows.discover_all_workflows_in_package("worker.workflows")
    assert ManifestSyncWorkflow in discovered
    definition = ManifestSyncWorkflow.__temporal_workflow_definition
    assert definition.name == "manifest-sync"
