// The Claude agent adapter: runs an agent step of any service through the Claude API.
//
// For 1 step it:
// 1. finds the prompt by step.agent.prompt_ref and the service's shared preamble,
// 2. fills the preamble with the client brain and the market rules of the run's markets,
// 3. sends the step input (run input, outputs of earlier steps, reviewer feedback) and the output schema,
// 4. reads the JSON answer and checks it against the output schema.
//
// An answer that is not valid JSON or does not match the schema throws a retryable error, so the runner tries the step again.
// The adapter never sends, posts, spends or signs: agent steps only return JSON. Tool steps and gates stay as they are.
import Anthropic from "@anthropic-ai/sdk";
import { loadAgentRegistry, type AgentRegistry, type PromptEntry } from "./agent-registry.ts";
import type { AgentResult, StepContext } from "./types.ts";

/** The part of the SDK client the adapter uses. Tests pass a fake. */
export interface MessagesClient {
  beta: { messages: { create(body: Record<string, unknown>, options?: Record<string, unknown>): Promise<unknown> } };
}

export interface ClaudeAgentOptions {
  /** Default: a new Anthropic client. It reads ANTHROPIC_API_KEY or an `ant auth login` profile. */
  client?: MessagesClient;
  registry?: AgentRegistry;
  /** The client brain for the run. Default: run.input.brain. */
  brain?: (ctx: StepContext) => Promise<Record<string, unknown> | undefined> | Record<string, unknown> | undefined;
  /** Model for every step, in place of the model the step or the prompt names. */
  model?: string;
  /** output_config.effort. Default: not sent (the model's own default). */
  effort?: "low" | "medium" | "high" | "xhigh" | "max";
  max_tokens?: number;
  /** Server-side refusal fallback. Default true. Not sent for Haiku models, which have none. */
  fallbacks?: boolean;
}

/** Thrown when the model's answer cannot be used. retryable tells the runner whether to try the step again. */
export class AgentOutputError extends Error {
  retryable: boolean;
  constructor(message: string, retryable: boolean) {
    super(message);
    this.retryable = retryable;
  }
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

function lookup(path: string, vars: Record<string, unknown>): unknown {
  let cur: unknown = vars;
  for (const key of path.split(".")) {
    if (!isObject(cur) || !(key in cur)) return undefined;
    cur = cur[key];
  }
  return cur;
}

/** Replaces {name} and {a.b} with values from vars. Objects become JSON. A name with no value stays as it is. */
export function fill(text: string, vars: Record<string, unknown>): string {
  return text.replace(/\{([a-z_][a-z0-9_]*(?:\.[a-z0-9_]+)*)\}/gi, (whole, path: string) => {
    const v = lookup(path, vars);
    if (v === undefined || v === null) return whole;
    return typeof v === "string" ? v : JSON.stringify(v);
  });
}

/** The market rules for the run's markets: global rules plus 1 entry per market when the file lists countries, else the whole file. */
export function rulesFor(rules: Record<string, unknown> | undefined, markets: string[]): Record<string, unknown> {
  if (!rules) return {};
  const countries = rules.countries;
  if (!isObject(countries) || !markets.length) return rules;
  const picked: Record<string, unknown> = {};
  for (const m of markets) if (m in countries) picked[m] = countries[m];
  const { countries: _drop, ...rest } = rules;
  return { ...rest, countries: picked };
}

export function buildRequest(ctx: StepContext, prompt: PromptEntry, registry: AgentRegistry, brain: Record<string, unknown>, opts: ClaudeAgentOptions) {
  const run = ctx.run;
  const clientName = (isObject(brain.organization) && typeof brain.organization.name === "string" ? brain.organization.name : undefined)
    ?? (typeof brain.client_name === "string" ? brain.client_name : run.client_id);
  const marketRules = rulesFor(registry.marketRules(prompt.dir), run.markets);
  const vars = { ...run.input, input: run.input, brain: { ...brain, client_name: clientName }, client: { name: clientName, id: run.client_id }, market_rules: marketRules, markets: run.markets };
  const system = [fill(prompt.preamble, vars), fill(prompt.task, vars)].filter(Boolean).join("\n\n");

  const schemaId = ctx.step.agent?.output_schema;
  const schema = schemaId ? registry.schemas.get(schemaId)?.schema : undefined;
  // The brain is in the system prompt already, so the step input leaves it out.
  const { brain: _brain, ...runInput } = run.input;
  const stepInput = {
    workflow: ctx.workflow.id,
    step: ctx.step.id,
    markets: run.markets,
    input: runInput,
    earlier_steps: ctx.inputs,
    ...(ctx.feedback ? { reviewer_feedback: ctx.feedback } : {}),
  };
  const user = [
    `<step_input>\n${JSON.stringify(stepInput)}\n</step_input>`,
    schema
      ? `Answer with 1 JSON object that matches this JSON Schema (${schemaId}). Write nothing before or after the JSON.\n<output_schema>\n${JSON.stringify(schema)}\n</output_schema>`
      : "Answer with 1 JSON object. Write nothing before or after the JSON.",
  ].join("\n\n");

  const model = opts.model ?? ctx.step.agent?.model ?? prompt.model;
  const useFallbacks = (opts.fallbacks ?? true) && !/haiku/i.test(model);
  const body: Record<string, unknown> = {
    model,
    max_tokens: opts.max_tokens ?? 16000,
    // The system prompt is the same for every run of this step for this client, so it is cached.
    system: [{ type: "text", text: system, cache_control: { type: "ephemeral" } }],
    messages: [{ role: "user", content: user }],
  };
  if (opts.effort) body.output_config = { effort: opts.effort };
  if (useFallbacks) {
    body.betas = ["server-side-fallback-2026-07-01"];
    body.fallbacks = "default";
  }
  return { body, schemaId };
}

/** The JSON object in the last text block of the answer. A ```json fence around it is allowed. */
export function parseAnswer(response: { content?: unknown; stop_reason?: string }): unknown {
  const stop = response.stop_reason;
  if (stop === "refusal") throw new AgentOutputError("the model declined this step", false);
  if (stop === "max_tokens") throw new AgentOutputError("the answer was cut off at max_tokens", false);
  if (stop && stop !== "end_turn" && stop !== "stop_sequence") throw new AgentOutputError(`the answer stopped with ${stop}`, true);
  const blocks = Array.isArray(response.content) ? response.content : [];
  const texts = blocks.filter((b): b is { type: "text"; text: string } => isObject(b) && b.type === "text" && typeof b.text === "string");
  const last = texts.at(-1)?.text.trim();
  if (!last) throw new AgentOutputError("the answer has no text", true);
  const fenced = /^```(?:json)?\s*([\s\S]*?)\s*```$/.exec(last);
  try {
    return JSON.parse(fenced ? fenced[1] : last);
  } catch {
    throw new AgentOutputError("the answer is not valid JSON", true);
  }
}

/** The agent handler for the engine. Pass it as handlers.agent. */
export function claudeAgent(opts: ClaudeAgentOptions = {}): (ctx: StepContext) => Promise<AgentResult> {
  const registry = opts.registry ?? loadAgentRegistry();
  let client = opts.client;
  return async (ctx) => {
    const ref = ctx.step.agent?.prompt_ref;
    if (!ref) throw new AgentOutputError(`step ${ctx.step.id} has no prompt_ref`, false);
    const prompt = registry.prompts.get(ref);
    if (!prompt) throw new AgentOutputError(`no prompt file has ref ${ref}`, false);
    const brain = (await (opts.brain ? opts.brain(ctx) : (isObject(ctx.run.input.brain) ? ctx.run.input.brain : undefined))) ?? { client_id: ctx.run.client_id };
    const { body, schemaId } = buildRequest(ctx, prompt, registry, brain, opts);

    client ??= new Anthropic() as unknown as MessagesClient;
    let response: {
      content?: unknown; stop_reason?: string; model?: string; usage?: { input_tokens?: number; output_tokens?: number; cache_read_input_tokens?: number; cache_creation_input_tokens?: number };
    };
    try {
      response = (await client.beta.messages.create(body)) as typeof response;
    } catch (e) {
      // The SDK already retried rate limits, overloads and network errors. A bad request or bad credentials will not get better.
      if (e instanceof Anthropic.APIError && [400, 401, 403, 404].includes(e.status ?? 0)) throw new AgentOutputError(`Claude API ${e.status}: ${e.message}`, false);
      throw e;
    }
    const output = parseAnswer(response);
    if (!isObject(output)) throw new AgentOutputError("the answer is not a JSON object", true);
    if (schemaId) {
      const check = registry.validate(schemaId, output);
      if (!check.valid) throw new AgentOutputError(`the answer does not match ${schemaId}: ${check.errors.slice(0, 5).join("; ")}`, true);
    }
    const u = response.usage ?? {};
    return {
      output,
      model: response.model ?? (body.model as string),
      input_tokens: (u.input_tokens ?? 0) + (u.cache_read_input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0),
      output_tokens: u.output_tokens,
    };
  };
}
