// Finds the prompts and output schemas of every service, for the Claude agent adapter.
// Prompts: services/<dir>/prompts/<name>.md with a "ref" and a "model" header, and 1 shared _preamble.md per service.
// Schemas: services/<dir>/schemas/*.json, found by their $id (for example "social/post@1").
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { Ajv2020, type ValidateFunction } from "ajv/dist/2020.js";
import addFormatsModule from "ajv-formats";
import { REPO_ROOT } from "./load.ts";

const addFormats = addFormatsModule as unknown as (ajv: Ajv2020) => Ajv2020;

export interface PromptEntry {
  ref: string;
  model: string;
  task: string;
  /** The service folder name, for example "social" or "paid-social". */
  dir: string;
  preamble: string;
  file: string;
}

export interface SchemaEntry {
  id: string;
  dir: string;
  schema: Record<string, unknown>;
}

export interface AgentRegistry {
  prompts: Map<string, PromptEntry>;
  schemas: Map<string, SchemaEntry>;
  /** Problems found while reading the files: bad headers, duplicate refs, schemas that do not compile. */
  problems: string[];
  /** The market rules file of a service folder, or undefined. */
  marketRules(dir: string): Record<string, unknown> | undefined;
  validate(schemaId: string, data: unknown): { valid: boolean; errors: string[] };
}

const HEADER = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/;

function header(text: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const line of text.split(/\r?\n/)) {
    const m = /^([a-z_]+):\s*(.+)$/.exec(line.trim());
    if (m) out[m[1]] = m[2].trim();
  }
  return out;
}

const subdirs = (path: string) => (existsSync(path) ? readdirSync(path).filter((d) => statSync(join(path, d)).isDirectory()).sort() : []);

export function loadAgentRegistry(root: string = REPO_ROOT): AgentRegistry {
  const prompts = new Map<string, PromptEntry>();
  const schemas = new Map<string, SchemaEntry>();
  const problems: string[] = [];
  const validators = new Map<string, Ajv2020>();
  const rulesCache = new Map<string, Record<string, unknown> | undefined>();
  const services = join(root, "services");

  for (const dir of subdirs(services)) {
    const promptDir = join(services, dir, "prompts");
    if (existsSync(promptDir)) {
      const preambleFile = join(promptDir, "_preamble.md");
      const preamble = existsSync(preambleFile) ? readFileSync(preambleFile, "utf8").trim() : "";
      for (const name of readdirSync(promptDir).filter((f) => f.endsWith(".md") && !f.startsWith("_")).sort()) {
        const file = join("services", dir, "prompts", name);
        const m = HEADER.exec(readFileSync(join(promptDir, name), "utf8"));
        const h = m ? header(m[1]) : {};
        if (!m || !h.ref || !h.model) {
          problems.push(`${file}: no header with ref and model`);
          continue;
        }
        if (prompts.has(h.ref)) problems.push(`${file}: ref ${h.ref} is also in ${prompts.get(h.ref)!.file}`);
        prompts.set(h.ref, { ref: h.ref, model: h.model, task: m[2].trim(), dir, preamble, file });
      }
    }
    const schemaDir = join(services, dir, "schemas");
    if (existsSync(schemaDir)) {
      const ajv = new Ajv2020({ allErrors: true, strict: false });
      addFormats(ajv);
      for (const name of readdirSync(schemaDir).filter((f) => f.endsWith(".json")).sort()) {
        const file = join("services", dir, "schemas", name);
        try {
          const schema = JSON.parse(readFileSync(join(schemaDir, name), "utf8"));
          const id = typeof schema.$id === "string" ? schema.$id : undefined;
          if (!id) {
            problems.push(`${file}: no $id`);
            continue;
          }
          if (schemas.has(id)) problems.push(`${file}: $id ${id} is also in services/${schemas.get(id)!.dir}`);
          ajv.addSchema(schema);
          schemas.set(id, { id, dir, schema });
        } catch (e) {
          problems.push(`${file}: ${e instanceof Error ? e.message : e}`);
        }
      }
      validators.set(dir, ajv);
    }
  }

  const compiled = new Map<string, ValidateFunction>();
  return {
    prompts,
    schemas,
    problems,
    marketRules(dir) {
      if (!rulesCache.has(dir)) {
        const file = join(services, dir, "config", "market-rules.json");
        rulesCache.set(dir, existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : undefined);
      }
      return rulesCache.get(dir);
    },
    validate(schemaId, data) {
      const entry = schemas.get(schemaId);
      if (!entry) return { valid: false, errors: [`unknown output schema ${schemaId}`] };
      let fn = compiled.get(schemaId);
      if (!fn) {
        fn = validators.get(entry.dir)!.getSchema(schemaId);
        if (!fn) return { valid: false, errors: [`output schema ${schemaId} does not compile`] };
        compiled.set(schemaId, fn);
      }
      const valid = fn(data) as boolean;
      return { valid, errors: valid ? [] : (fn.errors ?? []).map((e) => `${e.instancePath || "/"} ${e.message ?? "is not valid"}`) };
    },
  };
}
