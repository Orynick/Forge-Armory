"""Settings for optional OTLP log and metric export.

Log export uses the configured application credential and remains inert when no credential is present.
Metric export sends no credential and remains inert until its endpoint is configured.
"""

from env._base import BaseEnv


class Env(BaseEnv):
    # Public OTLP ingestion endpoint; override for another compatible collector.
    telemetry_endpoint: str = "https://api.mistral.ai/telemetry/v1/logs"

    # Name shown for this exporting service.
    telemetry_service_name: str = "app-workspace"

    # Set false to disable export for the application: its logs, and the API's and MCP server's spans.
    telemetry_enabled: bool = True

    # Bound shutdown time so queued telemetry cannot delay application termination indefinitely.
    telemetry_export_timeout_seconds: float = 5.0

    # Metrics collector's OTLP/HTTP base URL; unset disables metric export.
    otel_metrics_endpoint: str | None = None


env = Env()
