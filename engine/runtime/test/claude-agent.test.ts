import { describe, expect, it } from "vitest";
import { loadAgentRegistry } from "../src/agent-registry.ts";
import { AgentOutputError, buildRequest, claudeAgent, fill, parseAnswer, rulesFor, type MessagesClient } from "../src/claude-agent.ts";
import { loadWorkflows } from "../src/load.ts";
import { MemoryStore } from "../src/memory-store.ts";
import { mockHandlers } from "../src/mock.ts";
import { Engine } from "../src/runner.ts";
import type { RunState, Step, StepContext, Workflow } from "../src/types.ts";
import { CLIENT, wf } from "./helpers.ts";

const registry = loadAgentRegistry();

const brain = {
  client_id: CLIENT, version: 1, status: "draft", organization: { name: "Wigglewerk" },
  voice: { summary: "Expert and calm." }, sender_identity: { trading_name: "Wigglewerk" },
  approved_claims: [], banned_terms: [{ term: "guaranteed" }],
};

const goodPost = {
  caption: "Your brand can look smaller than your business.", variants: ["Hook 2", "Hook 3"], hashtags: ["#Branding", "#BrandStrategy", "#Marketing"],
  first_comment: null, cta: "Book a Wiggle Check", alt_text: "Bold type on a warm background.", visual: {}, video_brief: null,
  claims_used: [], new_claims: ["We find the cause in 5 days."], labels: { disclosure: null, ai_generated: false }, needs_human: true, blockers: [],
};

const writeStep: Step = { id: "write", type: "agent", agent: { prompt_ref: "social/creator@1", model: "claude-opus-5-5", output_schema: "social/post@1" } };

function fakeClient(answer: (body: Record<string, unknown>) => unknown) {
  const bodies: Record<string, unknown>[] = [];
  const client: MessagesClient = {
    beta: {
      messages: {
        create: async (body) => {
          bodies.push(body);
          return answer(body);
        },
      },
    },
  };
  return { client, bodies };
}

const reply = (text: string, stop_reason = "end_turn") => ({
  model: "claude-opus-5-5", stop_reason, content: [{ type: "text", text }], usage: { input_tokens: 10, output_tokens: 20, cache_read_input_tokens: 5 },
});

function ctxFor(step: Step, input: Record<string, unknown> = {}, markets = ["GB"]): StepContext {
  const workflow: Workflow = wf("social.test", [step]);
  const run = {
    id: "r1", client_id: CLIENT, workflow_id: workflow.id, workflow_version: 1, service: "social", markets, status: "running",
    input: { ...input, brain }, started_by: "test", started_at: "2026-12-23T00:00:00Z", steps: {}, history: [], waiting_events: [],
  } as RunState;
  return { run, workflow, step, attempt: 1, inputs: { plan: { slot: 1 } }, idempotency_key: "k", now: new Date() };
}

describe("agent registry", () => {
  it("reads every prompt and schema with no problems", () => {
    expect(registry.problems).toEqual([]);
    expect(registry.prompts.size).toBeGreaterThan(100);
    expect(registry.schemas.size).toBeGreaterThan(100);
  });

  it("resolves the prompt and the output schema of every agent step in every service", () => {
    const missing: string[] = [];
    for (const { workflow } of loadWorkflows().workflows) {
      for (const s of workflow.steps.filter((s) => s.type === "agent")) {
        const ref = s.agent?.prompt_ref;
        if (!ref || !registry.prompts.has(ref)) missing.push(`${workflow.id}.${s.id}: prompt ${ref}`);
        const schema = s.agent?.output_schema;
        if (schema && !registry.schemas.has(schema)) missing.push(`${workflow.id}.${s.id}: schema ${schema}`);
      }
    }
    expect(missing).toEqual([]);
  });
});

describe("prompt filling", () => {
  it("fills names and paths and leaves unknown names", () => {
    expect(fill("{brain.client_name} in {market}, {unknown}", { brain: { client_name: "Wigglewerk" }, market: "GB" })).toBe("Wigglewerk in GB, {unknown}");
    expect(fill("{brain}", { brain: { a: 1 } })).toBe('{"a":1}');
  });

  it("keeps only the run's markets from the market rules", () => {
    const rules = { global: { x: 1 }, countries: { GB: { lang: "en-GB" }, DE: { lang: "de" } } };
    expect(rulesFor(rules, ["GB"])).toEqual({ global: { x: 1 }, countries: { GB: { lang: "en-GB" } } });
    expect(rulesFor(undefined, ["GB"])).toEqual({});
  });

  it("builds a request with the brain in a cached system prompt, the schema in the message and a refusal fallback", () => {
    const ctx = ctxFor(writeStep, { slot: { platform: "linkedin" } });
    const { body, schemaId } = buildRequest(ctx, registry.prompts.get("social/creator@1")!, registry, brain, {});
    const system = (body.system as { text: string; cache_control: unknown }[])[0];
    expect(schemaId).toBe("social/post@1");
    expect(body.model).toBe("claude-opus-5-5");
    expect(system.text).toContain("for the client Wigglewerk");
    expect(system.text).not.toContain("{brain}");
    expect(system.text).not.toContain("{market_rules}");
    expect(system.cache_control).toEqual({ type: "ephemeral" });
    expect(body.fallbacks).toBe("default");
    const user = (body.messages as { content: string }[])[0].content;
    expect(user).toContain('"$id":"social/post@1"');
    expect(user).toContain('"earlier_steps":{"plan":{"slot":1}}');
    expect(user).not.toContain('"brain"');
  });

  it("sends no fallback for a Haiku model", () => {
    const step: Step = { ...writeStep, agent: { ...writeStep.agent, model: "claude-haiku-5-5" } };
    const { body } = buildRequest(ctxFor(step), registry.prompts.get("social/creator@1")!, registry, brain, {});
    expect(body.fallbacks).toBeUndefined();
    expect(body.betas).toBeUndefined();
  });
});

describe("answers", () => {
  it("reads JSON from the last text block, with or without a fence", () => {
    expect(parseAnswer(reply('{"a":1}'))).toEqual({ a: 1 });
    expect(parseAnswer(reply('```json\n{"a":2}\n```'))).toEqual({ a: 2 });
  });

  it("refuses a declined or cut off answer without a retry, and retries bad JSON", () => {
    const err = (r: unknown) => {
      try {
        parseAnswer(r as never);
      } catch (e) {
        return e as AgentOutputError;
      }
      throw new Error("no error");
    };
    expect(err(reply("{}", "refusal")).retryable).toBe(false);
    expect(err(reply('{"a":', "max_tokens")).retryable).toBe(false);
    expect(err(reply("not json")).retryable).toBe(true);
  });

  it("returns a valid answer with its token counts", async () => {
    const { client, bodies } = fakeClient(() => reply(JSON.stringify(goodPost)));
    const res = await claudeAgent({ client, registry })(ctxFor(writeStep));
    expect(res.output).toEqual(goodPost);
    expect(res.input_tokens).toBe(15);
    expect(res.output_tokens).toBe(20);
    expect(bodies).toHaveLength(1);
  });

  it("throws a retryable error when the answer does not match the schema", async () => {
    const { client } = fakeClient(() => reply(JSON.stringify({ caption: "x" })));
    await expect(claudeAgent({ client, registry })(ctxFor(writeStep))).rejects.toMatchObject({ retryable: true, message: expect.stringContaining("social/post@1") });
  });
});

describe("in the engine", () => {
  async function engineWith(answers: unknown[]) {
    let i = 0;
    const { client, bodies } = fakeClient(() => answers[Math.min(i++, answers.length - 1)]);
    const base = mockHandlers();
    const store = new MemoryStore();
    let now = Date.parse("2026-12-23T09:00:00Z");
    const engine = new Engine({ store, handlers: { ...base, agent: claudeAgent({ client, registry }) }, clock: () => new Date(now), policy: { backoff_ms: 1000 } });
    await engine.registerWorkflow(wf("social.try", [writeStep]));
    const run = await engine.start({ client_id: CLIENT, workflow_id: "social.try", input: { brain }, markets: ["GB"] });
    await engine.settle();
    const advance = async () => {
      now += 60_000;
      await engine.tick();
      await engine.settle();
    };
    return { store, run, bodies, advance };
  }

  it("finishes a run with the agent's answer as the step output", async () => {
    const { store, run } = await engineWith([reply(JSON.stringify(goodPost))]);
    const r = (await store.getRun(run.id))!;
    expect(r.status).toBe("succeeded");
    expect(r.steps.write.output).toEqual(goodPost);
  });

  it("tries the step again after an answer that does not match, then succeeds", async () => {
    const { store, run, bodies, advance } = await engineWith([reply('{"caption":"x"}'), reply(JSON.stringify(goodPost))]);
    expect((await store.getRun(run.id))!.steps.write.status).toBe("retry");
    await advance();
    const r = (await store.getRun(run.id))!;
    expect(r.status).toBe("succeeded");
    expect(bodies).toHaveLength(2);
  });

  it("fails the step on a refusal without trying again", async () => {
    const { store, run, bodies } = await engineWith([reply("{}", "refusal")]);
    const r = (await store.getRun(run.id))!;
    expect(r.status).toBe("failed");
    expect(bodies).toHaveLength(1);
  });
});
