"""Application identity shared by app-local libraries and generated modules."""

import os

from pydantic import AliasChoices, Field

from env._base import BaseEnv


class Env(BaseEnv):
    app_name: str = "app-workspace"
    # The deployed app's public origin, which Mistral Apps injects; unset elsewhere.
    public_origin: str | None = Field(
        default=None,
        validation_alias=AliasChoices("__APPS_PUBLIC_ORIGIN", "__SPACES_PUBLIC_ORIGIN"),
    )


def deployed_app_name() -> str:
    """The app's name read off ``DEPLOYMENT_NAME`` on Mistral Apps, else ``""``.

    Mistral Apps names each module's deployment after the app: the agent runs as ``<app>-agent``,
    the other modules get the worker's name, ``<app>-worker``. Unrelated to ``env.app_name``, with
    no fallback to it. Read at each call rather than at import, so a settings default built on it
    sees the current environment.
    """
    app, _, role = os.environ.get("DEPLOYMENT_NAME", "").rpartition("-")
    return app if role in ("agent", "worker") else ""


env = Env()
