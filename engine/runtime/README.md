# Wigglewerk engine runtime

This package runs the service workflows (`services/*/workflows/*.json`). It applies the guardrails in code.
It needs Node 22.18 or later. Node runs the TypeScript files directly. There is no build step.

The rules of a run are in [`engine/specs/workflow.md`](../specs/workflow.md), sections 1a and 1b.

## What is in the package

| File | Function |
|---|---|
| `src/expr.ts` | Evaluates the expressions of a workflow (a subset of CEL). |
| `src/graph.ts` | Checks a definition. The linter and `POST /workflows` use the same checks. |
| `src/runner.ts` | The `Engine`: starts runs, moves them through the steps, handles gates, waits, retries and child runs. |
| `src/guardrails.ts` | Guardrails G1, G2, G5, G6 and G10 at run time. |
| `src/memory-store.ts` | A store in memory. Use it for tests and the simulator. |
| `src/pg-store.ts` | The Postgres store. It uses the tables of `engine/db/001_core.sql` and `002_runtime.sql`. |
| `src/server.ts` | The HTTP API (`engine/contracts/openapi.yaml`) and the start command. |
| `src/simulate.ts` | The run simulator. It tries every outcome of every decision point of a workflow. |
| `src/mock.ts` | Handlers that do no real work. Tests, the simulator and development use them. |
| `src/agent-registry.ts` | Finds the prompt and the output schema of every agent step in `services/*/prompts` and `services/*/schemas`. |
| `src/claude-agent.ts` | The Claude agent adapter. It runs an agent step on the Claude API and checks the answer against the output schema. |
| `scripts/try-agent.ts` | Runs 1 agent step on 1 client brain, outside a workflow, to test a prompt. |

## Commands

Run these commands in `engine/runtime`.

| Command | Result |
|---|---|
| `npm ci` | Installs the packages. |
| `npm run typecheck` | Checks the types. |
| `npm test` | Runs the tests. The Postgres tests run only when `DATABASE_URL` is set. |
| `npm run simulate` | Simulates all workflows. The command fails when a path fails or a step never runs. |
| `npm run migrate` | Applies the database schema. You can run it again safely. |
| `npm start` | Starts the engine and the HTTP API. |

**Warning:** the Postgres tests delete the schema `engine` and make it again. Give them a test database only.

A local Postgres that has no `pgvector` extension can run the tests with `WIGGLEWERK_DB_NO_VECTOR=1`.

## Start the engine

1. Make a Postgres 16 database that has the `pgvector` extension.
2. Set `DATABASE_URL` and run `npm run migrate`.
3. Set `WIGGLEWERK_ENGINE_SERVICE_TOKEN`.
4. Run `npm start`.

The engine registers each workflow in `services/*/workflows` when it starts. It prints the definitions it refuses.

| Variable | Function |
|---|---|
| `DATABASE_URL` | The Postgres database. Necessary unless `WIGGLEWERK_ENGINE_DEV=1`. |
| `WIGGLEWERK_ENGINE_SERVICE_TOKEN` | The bearer token of the services. 24 characters or more. |
| `WIGGLEWERK_ENGINE_USER_TOKENS` | JSON: token to `{ "id", "roles", "client_ids" }`. A temporary source of people until personal sign-in exists. |
| `PORT` | Default `8787`. |
| `WIGGLEWERK_ENGINE_TICK_SECONDS` | How frequently the engine looks for waits, retries and timeouts that are due. Default `30`. |
| `WIGGLEWERK_ENGINE_DEV` | `1` lets the engine start with no token and with the memory store. Do not set it in production. |
| `WIGGLEWERK_ENGINE_HANDLERS` | `mock` uses the handlers that do no work. This works only with `WIGGLEWERK_ENGINE_DEV=1`. |
| `WIGGLEWERK_ENGINE_AGENT` | `claude` runs agent steps on the Claude API. The engine then needs Claude API credentials: `ant auth login`, or set `ANTHROPIC_API_KEY`. |
| `WIGGLEWERK_ENGINE_AGENT_EFFORT` | Optional: `low`, `medium`, `high`, `xhigh` or `max`. Without it each model uses its own default. |

Do not put a token in the repository.

## Limits

- **1 engine process for each database.** The process takes a Postgres advisory lock. A second process stops with an error.
- **Only the agent adapter is built.** With `WIGGLEWERK_ENGINE_AGENT=claude`, agent steps run on the Claude API. A tool step or a compliance check still fails with "no adapter is connected". Those adapters are a different build.
- **The brain comes from the run input.** The agent adapter reads the client brain from `input.brain` until the engine has a brain store.
- **No cron triggers.** A caller must start a run through `POST /runs` or an event.
- **No loader for the functions of a service.** A `check` step that calls a service function (for example `flows.match`) needs a handler.
- **People come from `WIGGLEWERK_ENGINE_USER_TOKENS`.** Personal sign-in and roles are a different build.

## The simulator

`npm run simulate` runs each workflow on the real runner with the memory store. A path is 1 run with 1 list of choices:
each target of a branch, a skipped and a not skipped gate, an approval and a changes request, an event and a timeout.

The limit is 250 ordered paths for each workflow. Above the limit, the simulator adds 250 random paths with a fixed seed.

`simulate.config.json` gives fixtures by workflow id:

- `input`, `markets`: the input of the run.
- `outputs`: outputs of agent and tool steps, when a later step needs a value.
- `impossible`: paths that the data cannot take. Each entry needs a reason.

## The Claude agent adapter

`claudeAgent()` in `src/claude-agent.ts` runs 1 agent step:

1. It finds the prompt by `agent.prompt_ref` and the service's `_preamble.md`.
2. It fills `{brain}`, `{brain.client_name}`, `{market_rules}` and the other `{names}` of the prompt. The market rules are the service's `config/market-rules.json`, cut to the markets of the run.
3. It sends the step input and the output schema. The system prompt is cached, because it is the same for each run of the step for 1 client.
4. It reads the JSON answer and checks it against `agent.output_schema`.

An answer that is not JSON or does not match the schema throws a retryable error, so the runner tries the step again. A refusal or an answer cut off at `max_tokens` fails the step at once. A request uses the model that the step names; Opus and Sonnet requests turn on the server-side refusal fallback. The adapter only returns JSON. It never sends, posts, spends or signs.

To test 1 prompt on a client brain, with no workflow run:

```bash
node scripts/try-agent.ts --prompt social/creator@1 --brain brain.json --input input.json --markets GB,AE --dry   # prints the request, calls nothing
ant auth login   # or set ANTHROPIC_API_KEY, ant CLI: https://platform.claude.com/docs/en/cli-sdks-libraries/cli/quickstart
node scripts/try-agent.ts --prompt social/creator@1 --brain brain.json --input input.json --markets GB,AE         # calls Claude; billed
```

