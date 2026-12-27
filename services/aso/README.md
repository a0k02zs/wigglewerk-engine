# App store optimisation service (service 19)

This folder holds the Wigglewerk app store optimisation (ASO) service. It covers keyword research, listing text, screenshot briefs, review replies, listing experiments, campaign listing assets and the weekly report, for the Apple App Store and Google Play. The markets are UK, EU, North America (US and Canada), GCC and Singapore.

The service uses the shared engine contracts in `/engine/contracts` (v0.1.3). It does not copy them. The tests read the contracts from the repo, so a change to the engine also runs the CI of this service.

## Layout

| Path | What it holds |
|---|---|
| `workflows/` | 7 workflow definitions. Each one validates against `engine/contracts/schemas/workflow-definition.json`. |
| `prompts/` | `_preamble.md` and 6 agent prompts (`ref: aso/<name>@1`). |
| `schemas/` | The output schema for each agent (`$id: aso/<name>@1`). |
| `config/market-rules.json` | Rules per engine market code. GCC markets inherit from `AE`. EU countries without their own entry use `EU_DEFAULT`. |
| `src/rules.ts` | Rule functions: store limits, keyword field waste, competitor terms, review reply routes, the experiment verdict. |
| `src/registry.ts` | Loads the workflows and prompts, and validates agent output. |
| `docs/` | Playbook: scope, packages, approvals, KPIs and open questions. |

## Agents

| Prompt | Model | What it does |
|---|---|---|
| `aso/keyword_researcher@1` | claude-opus-5-5 | Finds and scores store keywords per locale and groups them. |
| `aso/listing_writer@1` | claude-opus-5-5 | Writes store listing text inside the store limits. |
| `aso/creative_briefer@1` | claude-sonnet-5-5 | Writes the screenshot, icon and preview video brief. |
| `aso/review_replier@1` | claude-sonnet-5-5 | Drafts replies to app store reviews and spots bug reports. |
| `aso/experiment_designer@1` | claude-opus-5-5 | Designs store listing A/B tests with a stop rule. |
| `aso/reporter@1` | claude-opus-5-5 | Writes the weekly or monthly report and the learnings for the brain. |

## Workflows

| Workflow | Purpose |
|---|---|
| `aso.campaign_assets` | Campaign child run: write promotional text and a custom product page for a campaign, then finish with the artifact_ids. aso.campaign_go_live publishes them after svc.campaigns/market.launched. |
| `aso.campaign_go_live` | Starts on svc.campaigns/market.launched: publish the approved promotional text and custom product pages for the market. |
| `aso.experiment` | Design and run 1 store listing experiment, then apply the winner after a person approves it. |
| `aso.listing_update` | Write new listing text and a screenshot brief, get approval, submit to the store and wait for store review. |
| `aso.onboard` | Audit the live listing in each store and locale, research keywords and agree the 90-day plan. |
| `aso.review_reply` | Draft a reply to each new app store review. Bugs go to the product team. Red risk goes to a person. |
| `aso.weekly_report` | Weekly ASO report. A person reviews it before the client sees it. |

## Run the tests

```bash
cd services/aso
npm ci
npm run typecheck
npm test
```

The market rules are a planning summary, not legal advice. A local lawyer must confirm each market before launch.
