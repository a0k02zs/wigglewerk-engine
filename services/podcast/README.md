# Podcast production service (service 21)

This folder holds the Wigglewerk podcast production service. It covers the show plan, guest research and booking, episode preparation, editing, show notes, publishing, social clips, host-read ad scripts and the monthly report. Every speaker needs a signed recording release (rights scope `recording_release`) before an episode or a clip goes live.

The service uses the shared engine contracts in `/engine/contracts` (v0.1.3). It does not copy them. The tests read the contracts from the repo, so a change to the engine also runs the CI of this service.

## Layout

| Path | What it holds |
|---|---|
| `workflows/` | 6 workflow definitions. Each one validates against `engine/contracts/schemas/workflow-definition.json`. |
| `prompts/` | `_preamble.md` and 7 agent prompts (`ref: podcast/<name>@1`). |
| `schemas/` | The output schema for each agent (`$id: podcast/<name>@1`). |
| `config/market-rules.json` | Rules per engine market code. GCC markets inherit from `AE`. EU countries without their own entry use `EU_DEFAULT`. |
| `src/rules.ts` | Rule functions: missing recording releases (G8), loudness and length checks, sponsor disclosure, clip lengths, release dates. |
| `src/registry.ts` | Loads the workflows and prompts, and validates agent output. |
| `docs/` | Playbook: scope, packages, approvals, KPIs and open questions. |

## Agents

| Prompt | Model | What it does |
|---|---|---|
| `podcast/show_strategist@1` | claude-opus-5-5 | Plans the show: format, audience, cadence, segments and the first episodes. |
| `podcast/guest_researcher@1` | claude-opus-5-5 | Finds and vets guests, and drafts the invite. |
| `podcast/episode_producer@1` | claude-opus-5-5 | Writes the episode outline, questions, intro, outro and fact checks. |
| `podcast/show_notes_writer@1` | claude-sonnet-5-5 | Writes the title, description, chapters, links and social posts from the transcript. |
| `podcast/clip_picker@1` | claude-sonnet-5-5 | Picks short clips for social video from the transcript. |
| `podcast/ad_read_writer@1` | claude-sonnet-5-5 | Writes host-read ad scripts for campaigns and sponsors. |
| `podcast/reporter@1` | claude-opus-5-5 | Writes the weekly or monthly report and the learnings for the brain. |

## Workflows

| Workflow | Purpose |
|---|---|
| `podcast.campaign_assets` | Campaign child run: write host-read ad scripts for a campaign, approve them and finish with the artifact_ids. |
| `podcast.clips` | Pick clips from a published episode, check releases and send them to social media as a post set. |
| `podcast.episode` | Produce 1 episode: prepare, record, edit, check the release, write the show notes, approve and publish. Then start the clips. |
| `podcast.guest_booking` | Research guests, approve a shortlist, record them as parties and collect the invite answer and the recording release. |
| `podcast.monthly_report` | Monthly show report. A person reviews it before the client sees it. |
| `podcast.show_launch` | Plan a new show or a new season, agree it, record the trailer and set up the feed. |

## Run the tests

```bash
cd services/podcast
npm ci
npm run typecheck
npm test
```

The market rules are a planning summary, not legal advice. A local lawyer must confirm each market before launch.
