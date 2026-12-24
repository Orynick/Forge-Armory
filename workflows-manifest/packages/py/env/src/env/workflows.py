import os
from typing import Self

from pydantic import model_validator

from env._base import BaseEnv

_PUBLIC_API = "https://api.mistral.ai"


class Env(BaseEnv):
    # The API the worker registers on and `get_client()` calls: WORKFLOWS_BASE_URL, else SERVER_URL,
    # which the platform sets on a managed worker, else MISTRAL_BASE_URL, else the public API. A
    # self-hosted platform's worker token is refused by the public API. SERVER_URL is read from the
    # process environment only: no app declares it, and a blank one in `.env` would reach the SDK.
    # `mistral_base_url` is input only.
    workflows_base_url: str = ""
    mistral_base_url: str | None = None
    # The app's worker deployment, where this process starts workflow runs: DEPLOYMENT_NAME, the
    # worker's own name, unless WORKFLOWS_DEPLOYMENT_NAME names it. A process that is a deployment of
    # its own (the managed agent, `<app>-agent`) sets the latter, so every reader of
    # `deployment_name` targets the worker. Read `deployment_name`: `workflows_deployment_name` is
    # input only.
    deployment_name: str | None = None
    workflows_deployment_name: str | None = None

    @model_validator(mode="after")
    def _base_url(self) -> Self:
        server_url = os.environ.get("SERVER_URL", "").strip()
        self.workflows_base_url = self.workflows_base_url or server_url or self.mistral_base_url or _PUBLIC_API
        return self

    @model_validator(mode="after")
    def _worker_deployment(self) -> Self:
        # An empty value (the generated .env's) leaves DEPLOYMENT_NAME in force.
        if self.workflows_deployment_name:
            self.deployment_name = self.workflows_deployment_name
        return self


env = Env()
