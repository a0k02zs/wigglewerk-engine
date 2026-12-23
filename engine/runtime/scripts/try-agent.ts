// Runs 1 agent step on the Claude API, outside a workflow run, to test a prompt on a client brain.
// Nothing is sent, posted or saved: the script prints the agent's JSON answer.
//
//   node scripts/try-agent.ts --prompt social/creator@1 --brain brain.json [--input input.json] [--markets GB,AE] [--effort medium] [--dry]
//
// --dry prints the request and calls nothing. Without --dry the script needs Claude API credentials
// (`ant auth login`, or ANTHROPIC_API_KEY) and the call is billed.
import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { loadAgentRegistry } from "../src/agent-registry.ts";
import { buildRequest, claudeAgent } from "../src/claude-agent.ts";
import { loadWorkflows } from "../src/load.ts";
import type { RunState, StepContext, Workflow } from "../src/types.ts";

const { values } = parseArgs({
  options: {
    prompt: { type: "string" },
    brain: { type: "string" },
    input: { type: "string" },
    markets: { type: "string", default: "GB" },
    effort: { type: "string" },
    model: { type: "string" },
    dry: { type: "boolean", default: false },
  },
});
if (!values.prompt || !values.brain) {
  console.error("usage: node scripts/try-agent.ts --prompt <ref> --brain <brain.json> [--input <input.json>] [--markets GB,AE] [--effort medium] [--model id] [--dry]");
  process.exit(2);
}

const registry = loadAgentRegistry();
const prompt = registry.prompts.get(values.prompt);
if (!prompt) throw new Error(`no prompt file has ref ${values.prompt}`);
// Take the step that uses this prompt, so the output schema and model match the workflow.
const found = loadWorkflows().workflows.map((w) => w.workflow).flatMap((w) => w.steps.map((s) => ({ w, s }))).find(({ s }) => s.agent?.prompt_ref === values.prompt);
const workflow: Workflow = found?.w ?? { id: "try", version: 1, service: prompt.dir, steps: [] };
const step = found?.s ?? { id: "try", type: "agent" as const, agent: { prompt_ref: values.prompt } };

const brain = JSON.parse(readFileSync(values.brain, "utf8"));
const input = values.input ? JSON.parse(readFileSync(values.input, "utf8")) : {};
const run = {
  id: "try-run", client_id: String(brain.client_id ?? "try-client"), workflow_id: workflow.id, workflow_version: workflow.version, service: workflow.service,
  markets: values.markets!.split(",").map((m) => m.trim().toUpperCase()).filter(Boolean), status: "running", input: { ...input, brain },
  started_by: "try-agent", started_at: new Date().toISOString(), steps: {}, history: [], waiting_events: [],
} as RunState;
const ctx: StepContext = { run, workflow, step, attempt: 1, inputs: input.earlier_steps ?? {}, idempotency_key: "try", now: new Date() };
const effort = values.effort as "low" | "medium" | "high" | "xhigh" | "max" | undefined;

if (values.dry) {
  const { body, schemaId } = buildRequest(ctx, prompt, registry, brain, { effort, model: values.model });
  console.log(JSON.stringify({ workflow: workflow.id, step: step.id, output_schema: schemaId ?? null, request: body }, null, 2));
} else {
  const result = await claudeAgent({ registry, effort, model: values.model })(ctx);
  console.log(JSON.stringify(result, null, 2));
}
