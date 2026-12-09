"""On Mistral Apps each module's deployment is named after the app, `<app>-agent` or `<app>-worker`."""

import pytest
from env.app import deployed_app_name


@pytest.mark.parametrize(
    ("deployment", "expected"),
    [
        ("shop-agent", "shop"),
        ("shop-worker", "shop"),
        ("my-shop-worker", "my-shop"),
        ("-worker", ""),
        ("shop-api", ""),
    ],
)
def test_the_app_name_is_read_off_the_deployment(
    monkeypatch: pytest.MonkeyPatch, deployment: str, expected: str
) -> None:
    monkeypatch.setenv("DEPLOYMENT_NAME", deployment)
    assert deployed_app_name() == expected
