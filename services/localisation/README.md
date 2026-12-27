# Localisation service (service 23)

This folder holds the Wigglewerk localisation service. It builds a glossary per language, localises artifacts for every other service (`localisation.job`, started by the event `svc.localisation/job.requested`), transcreates creative lines, and writes the monthly report. It is the home of the shared Localizer employee. A native editor reviews every Gulf Arabic and Quebec French job, and any job with a low quality score.

The service uses the shared engine contracts in `/engine/contracts` (v0.1.3). It does not copy them. The tests read the contracts from the repo, so a change to the engine also runs the CI of this service.

## Layout

| Path | What it holds |
|---|---|
| `workflows/` | 4 workflow definitions. Each one validates against `engine/contracts/schemas/workflow-definition.json`. |
| `prompts/` | `_preamble.md` and 6 agent prompts (`ref: localisation/<name>@1`). |
| `schemas/` | The output schema for each agent (`$id: localisation/<name>@1`). |
| `config/market-rules.json` | Rules per engine market code. GCC markets inherit from `AE`. EU countries without their own entry use `EU_DEFAULT`. |
| `src/rules.ts` | Rule functions: length budgets per language, right to left languages, placeholder and glossary checks, native review rules, languages per market. |
| `src/registry.ts` | Loads the workflows and prompts, and validates agent output. |
| `docs/` | Playbook: scope, packages, approvals, KPIs and open questions. |

## Agents

| Prompt | Model | What it does |
|---|---|---|
| `localisation/glossary_builder@1` | claude-opus-5-5 | Builds the brand glossary and style guide for one target language. |
| `localisation/translator@1` | claude-opus-5-5 | Post-edits machine translation into fluent, on-brand copy that keeps the meaning. |
| `localisation/transcreator@1` | claude-opus-5-5 | Rewrites headlines, slogans and ads for the culture of the market. |
| `localisation/qa_reviewer@1` | claude-sonnet-5-5 | Checks translated copy for meaning, terms, placeholders, length and format. |
| `localisation/cultural_reviewer@1` | claude-opus-5-5 | Checks copy and images for cultural, religious and legal fit in the market. |
| `localisation/reporter@1` | claude-opus-5-5 | Writes the weekly or monthly report and the learnings for the brain. |

## Workflows

| Workflow | Purpose |
|---|---|
| `localisation.job` | Localise artifacts for other services: machine translation, post-edit, checks, native review when needed, and save the new artifacts. |
| `localisation.market_pack` | Build the glossary and style guide for a new language and save them to the brain after native review. |
| `localisation.monthly_report` | Monthly localisation report. A person reviews it before the client sees it. |
| `localisation.transcreate` | Transcreate headlines, slogans and ads for a market, with options for the client to choose. |

## Run the tests

```bash
cd services/localisation
npm ci
npm run typecheck
npm test
```

The market rules are a planning summary, not legal advice. A local lawyer must confirm each market before launch.
