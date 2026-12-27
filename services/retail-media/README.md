# Marketplace and retail media service (service 20)

This folder holds the Wigglewerk marketplace and retail media service. It covers the catalogue audit, product detail pages, retail media campaigns (sponsored products, sponsored brands, sponsored display and retail DSP), daily bid optimisation and the weekly report. Marketplaces: Amazon, Walmart, Target, Tesco, noon, Shopee, Lazada, bol and Zalando, by market.

The service uses the shared engine contracts in `/engine/contracts` (v0.1.3). It does not copy them. The tests read the contracts from the repo, so a change to the engine also runs the CI of this service.

## Layout

| Path | What it holds |
|---|---|
| `workflows/` | 5 workflow definitions. Each one validates against `engine/contracts/schemas/workflow-definition.json`. |
| `prompts/` | `_preamble.md` and 6 agent prompts (`ref: retail_media/<name>@1`). |
| `schemas/` | The output schema for each agent (`$id: retail_media/<name>@1`). |
| `config/market-rules.json` | Rules per engine market code. GCC markets inherit from `AE`. EU countries without their own entry use `EU_DEFAULT`. |
| `src/rules.ts` | Rule functions: marketplace field limits, ACOS, the next bid, the G7 pause rule, keyword harvest and the spend policy check. |
| `src/registry.ts` | Loads the workflows and prompts, and validates agent output. |
| `docs/` | Playbook: scope, packages, approvals, KPIs and open questions. |

## Agents

| Prompt | Model | What it does |
|---|---|---|
| `retail_media/catalogue_auditor@1` | claude-sonnet-5-5 | Audits the product catalogue on each marketplace and ranks the fixes. |
| `retail_media/listing_writer@1` | claude-opus-5-5 | Writes product titles, bullets, descriptions, backend search terms and A+ content. |
| `retail_media/keyword_harvester@1` | claude-haiku-5-5 | Moves converting search terms to exact match and finds negatives. |
| `retail_media/campaign_builder@1` | claude-opus-5-5 | Builds the retail media campaign structure and budget, created paused. |
| `retail_media/bid_optimiser@1` | claude-opus-5-5 | Proposes daily bid, budget and pause moves inside the spend policy. |
| `retail_media/reporter@1` | claude-opus-5-5 | Writes the weekly or monthly report and the learnings for the brain. |

## Workflows

| Workflow | Purpose |
|---|---|
| `retail_media.campaign_assets` | Campaign child run: build the retail media campaigns, approve the budget, create them paused and finish with the artifact_ids. campaigns.launch activates them. |
| `retail_media.listing_optimise` | Rewrite the product detail page of 1 SKU, get approval and update the marketplace. |
| `retail_media.onboard` | Connect the marketplace accounts, audit the catalogue and agree the plan. |
| `retail_media.optimize_daily` | Daily: harvest keywords, move bids inside the spend policy, pause losers (G7) and send bigger moves to a person. |
| `retail_media.weekly_report` | Weekly retail media report. A person reviews it before the client sees it. |

## Run the tests

```bash
cd services/retail-media
npm ci
npm run typecheck
npm test
```

The market rules are a planning summary, not legal advice. A local lawyer must confirm each market before launch.
