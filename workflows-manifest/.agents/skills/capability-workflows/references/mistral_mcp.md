# Mistral MCP tools: platform lookups while authoring

When your session has the Mistral MCP server connected (`https://api.mistral.ai/mcp`), use its tools for one-off lookups and operations on the platform instead of writing `python -c` or `curl` snippets against the API: they need no local `.env` or client setup and return exact names and argument schemas. Tool names below are bare; your client may prefix them (for example `mistral_mcp__list_workflows`). Which tools exist depends on the caller and workspace, so check what is actually listed and fall back to the API snippets in the guides when a tool is missing.

| Task | Tools |
| --- | --- |
| Find the workspace's connectors and their exact names | `list_my_connectors`, `get_connector_details` |
| A connector's tool names and argument schemas | `list_connector_tools` |
| Named credential sets for `credentials_name` | `list_connector_credentials` |
| Registered workflows and the workers serving them | `list_workflows`, `list_workflow_registrations` |
| Start a run | `execute_workflow` |
| Inspect runs | `list_executions`, `get_workflow_execution`, `read_workflow_execution_events`, `get_workflow_execution_logs` |
| Interact with a running execution | `signal_workflow_execution`, `query_workflow_execution`, `update_workflow_execution`, `terminate_workflow_execution` |
| Schedules | `list_workflow_schedules`, `create_workflow_schedule`, `pause_workflow_schedule`, `resume_workflow_schedule`, `trigger_workflow_schedule`, `delete_workflow_schedule` |
| Managed deployments | `deploy_workflow_deployment`, `wait_workflow_deployment_ready`, `get_workflow_deployment`, `get_workflow_deployment_logs` |
| Traces of a run (`get_workflow_execution` returns its `trace_id`) | `get_trace`, `search_traces`, `search_spans` |
| Mistral documentation | `search_mistral_docs`, `read_mistral_docs_page` |

## Rules

- These tools are for you while authoring and debugging. Workflow code cannot call them: it keeps using the plugin activities, `get_mistral_client()`, and `ConnectorClient`.
- No tool calls a connector's tools. Exercise that path with a test run.
- `execute_workflow` does not replace the test run required before reporting a workflow as done.
- Tools that change state (deploy, terminate, schedule changes) act on the real workspace. Confirm with the user before using them.
