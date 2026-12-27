# Review and reputation management service (service 22)

This folder holds the Wigglewerk review and reputation management service. It watches reviews and mentions every hour, sorts them, sends replies through the community service (`community.review_reply`), sends red issues to the PR crisis workflow (`pr.crisis`), checks suspected fake reviews, keeps business listings correct, and writes the monthly report. It never writes review replies itself: the community service owns replies.

The service uses the shared engine contracts in `/engine/contracts` (v0.1.3). It does not copy them. The tests read the contracts from the repo, so a change to the engine also runs the CI of this service.

## Layout

| Path | What it holds |
|---|---|
| `workflows/` | 5 workflow definitions. Each one validates against `engine/contracts/schemas/workflow-definition.json`. |
| `prompts/` | `_preamble.md` and 6 agent prompts (`ref: reputation/<name>@1`). |
| `schemas/` | The output schema for each agent (`$id: reputation/<name>@1`). |
| `config/market-rules.json` | Rules per engine market code. GCC markets inherit from `AE`. EU countries without their own entry use `EU_DEFAULT`. |
| `src/rules.ts` | Rule functions: the spike alert level, the fake review score, NAP mismatches, review ask rules per market, reply times. |
| `src/registry.ts` | Loads the workflows and prompts, and validates agent output. |
| `docs/` | Playbook: scope, packages, approvals, KPIs and open questions. |

## Agents

| Prompt | Model | What it does |
|---|---|---|
| `reputation/mention_classifier@1` | claude-haiku-5-5 | Sorts each new review and mention by sentiment, topic, risk and route. |
| `reputation/risk_triager@1` | claude-opus-5-5 | Assesses a red or amber issue and writes the holding line and the escalation brief. |
| `reputation/fake_review_investigator@1` | claude-opus-5-5 | Checks a suspected fake review against platform rules and writes the report. |
| `reputation/listings_auditor@1` | claude-sonnet-5-5 | Finds wrong or missing business facts on listings and AI answers. |
| `reputation/reputation_strategist@1` | claude-opus-5-5 | Sets up monitoring and writes the review growth plan per market. |
| `reputation/reporter@1` | claude-opus-5-5 | Writes the weekly or monthly report and the learnings for the brain. |

## Workflows

| Workflow | Purpose |
|---|---|
| `reputation.fake_review` | Check suspected fake reviews and, with legal approval, report them to the platform. |
| `reputation.listings_sync` | Weekly: find wrong business facts on listings and AI answers, approve the fixes and push them. |
| `reputation.monitor` | Hourly: read new reviews and mentions, sort them and send each one to the right place. |
| `reputation.monthly_report` | Monthly reputation report. A person reviews it before the client sees it. |
| `reputation.onboard` | Set up monitoring for a new client: platforms, keywords, alert rules and the review growth plan. |

## Run the tests

```bash
cd services/reputation
npm ci
npm run typecheck
npm test
```

The market rules are a planning summary, not legal advice. A local lawyer must confirm each market before launch.
