# Engine contract changelog

## Free and self-hosted tools for all 23 services — 2026-12-28 (contract version stays 0.1.3)

Boss decided that all services use free or self-hosted tools. `specs/free-tools.md` lists the tool, the licence and the cost that stays for each job.

- **Registry:** 22 descriptions in `enums.tool_registry` name the new tools. No tool name, action name, schema or event changed. The tools `canva` and `figma` keep their names, but the default adapter is Penpot.
- **Workflows:** 7 step titles and 1 agent read action name changed (`hotjar.surveys.read` is now `surveys.read` in `cro.optimization_test`). No step, gate or order changed.
- **Client accounts:** if a client already pays for a tool such as HubSpot or Salesforce, the service can still use the client's account.
- **Not built:** the adapters and the servers for these tools do not exist yet.

## Free and self-hosted tools for services 19 to 23 — 2026-12-27 (contract version stays 0.1.3)

Boss decided that these 5 services use only free or self-hosted tools. The descriptions of `app_store`, `podcast`, `listings`, `listening` and `translation` in `enums.tool_registry` name the new tools. No tool name, action name, schema or event changed, so no workflow changes its behaviour. The adapters are still not built.

## 0.1.3 — 2026-12-27 (additive; 5 new services)

Boss added 5 services. Each one has its own folder, agents, workflows, rules and tests, like the first 18.

- **Services:** `enums.services` adds `aso` (19, app store optimisation), `retail_media` (20, marketplace and retail media), `podcast` (21, podcast production), `reputation` (22, review and reputation management) and `localisation` (23).
- **Tools:** `enums.tool_registry` adds `app_store`, `retail_media`, `podcast`, `listings`, `listening` and `translation` (provider adapters, not built yet), and the service-local functions `aso`, `reputation` and `localisation`.
- **Codes:** `channels` adds `app_store_listing`, `marketplace_listing` and `podcast_episode`. `artifact_kinds` adds `app_listing`, `product_listing`, `podcast_episode` and `glossary`. `party_kinds` adds `guest` (podcast guests); `party.json` and the `parties` check in `db/001_core.sql` and `db/002_runtime.sql` follow. `rights_scopes` adds `recording_release`; `rights-grant.json` follows.
- **Campaigns:** `campaigns.launch` adds `activate_retail_media`. Retail media creates its campaigns paused in `retail_media.campaign_assets`, and Campaigns turns them on after the go-live gate, like the other ad platforms (G1).
- **Reuse:** reputation sends review replies to `community.review_reply` and red issues to `pr.crisis`. Other services ask localisation for a job with the event `svc.localisation/job.requested`.
- **Checks:** the lint and the simulator cover 170 workflows (30 new) with 0 errors.

## Rename to Wigglewerk — 2026-11-17 (contract version stays 0.1.2)

The company was renamed from Pith to Wigglewerk on 2026-11-15. Every name changed in the same way: `Pith` to `Wigglewerk`, `pith` to `wigglewerk` and `PITH` to `WIGGLEWERK`. Nothing else changed.

- **Schema ids:** `https://pith.marketing/...` is now `https://wigglewerk.marketing/...`. The server is `https://engine.wigglewerk.marketing/v0`.
- **Headers:** `Pith-Contract-Version` is now `Wigglewerk-Contract-Version`, `x-pith-user` is now `x-wigglewerk-user`, `x-pith-actor` is now `x-wigglewerk-actor`.
- **Data names:** CRM fields `pithm_*` are now `wigglewerk_*`. SQL names such as `pith_fee`, `pith_fees` and `pith_service_roi` are now `wigglewerk_*`.
- **Settings:** environment variables `PITH_*` are now `WIGGLEWERK_*`. The Command Centre still reads a `PITH_*` setting when its `WIGGLEWERK_*` name is not set, so a live deployment keeps working.
- **Packages:** npm packages `@pith/*` are now `@wigglewerk/*`.

Nothing was deployed with the old names except the Command Centre, so no data needs a migration.

## 0.1.2 — 2026-11-13 (additive; the engine runtime exists)

`engine/runtime` now runs the workflow definitions. The contract changes below make the definitions exact enough to run. No API path, schema field or event changed.

- **Runtime:** `engine/runtime` has the runner (runs, gates, waits, branches, loops, subflows, retries), the guardrails G1, G2, G5, G6 and G10 in code, a memory store and a Postgres store, the HTTP API for workflows, runs and approvals, and a run simulator. `db/002_runtime.sql` adds the columns and the table it needs.
- **Workflow spec:** `specs/workflow.md` §1a states how a run moves through `needs` and branches, and §1b states the expression language (names `run`, `now` and `event`, 1 number type, a missing field is null). The workflow linter and `POST /workflows` now use the same code.
- **Expressions:** all 236 expressions parse and use only defined names. 49 used early-draft names in 0.1.1.
- **Joins:** in 26 workflows a step did not run on 1 path, because the next step needed only the branch. Each join step now needs the last step of the side path. Examples: `pr.crisis` did not escalate a level 3 issue after the pause; `crm_ops.sla_watch` did not watch the SLA after an after-hours reply; `cro.optimization_test` did not record a test that shipped.
- **G5:** 3 affiliate workflows sent partner messages with no `audiences.resolve` step. Each now resolves the partners first.
- **Tools:** `enums.tool_registry` adds `messaging` (service-local pure functions: `flows.match`, `channel.plan`). `messaging.triggered_send` uses them and no longer reads undefined names.
- **Simulator:** `node engine/runtime/scripts/simulate.ts` runs 143 workflows on about 6,900 paths with 0 failures. CI runs it.

Not built yet: the Claude agent adapter, the provider tool adapters, the compliance service, cron triggers and the loader for service-local functions. A run that reaches such a step fails with "no adapter is connected".

## 0.1.1 — 2026-11-12 (additive; nothing is breaking)

Found by the whole-project audit. A new check, `engine/scripts/lint_workflows.mjs`, reads every workflow in the repository and fails CI on a broken reference.

- **Engine actions:** `enums.engine_actions` adds `brain.save_draft`, `claims.propose`, `contacts.upsert`, `contacts.fulfil_dsr`, `consents.put`, `consents.withdraw`, `conversions.record`, `artifacts.query`, `artifacts.update`, `artifacts.retire`, `rights.list` and `reports.publish`. 34 workflow steps called engine actions that were not in the registry (URL strings, early-draft names, or names with arguments). They now use these codes.
- **API:** `GET /artifacts`, `PATCH /artifacts/{artifact_id}` and `POST /clients/{client_id}/reports` back the new actions. `GET /clients/{client_id}/rights` takes `expiring_before`.
- **Tools:** `enums.tool_registry` adds `paid_social` (service-local pure functions, the same pattern as `crm_ops`) and `research` (site crawl and public source collection, read only). Brand used 3 tool names that were not in the registry.
- **Subflows:** 12 subflow steps started workflows that did not exist. 3 targets now point at the existing workflow (`video.job`, `content.piece`). 8 workflows were added in their services: `analytics.campaign_tracking`, `email.nurture_flow`, `abm.invite_sequence`, `social.post_set`, `paid_social.boost`, `paid_social.campaign_assets`, `influencer.campaign_assets`, `content.campaign_assets`.
- **Campaign assets (service-integration item 9):** a `campaign_assets` child run finishes with its artifact ids and never waits for `svc.campaigns/market.launched`. 4 services waited for that event inside the child run, while `campaigns.launch` waits for the child runs before it sends the event (deadlock). The publish half is now `<service>.campaign_go_live` (messaging, community, events). Search creates its campaigns paused and Campaigns activates them.
- **Expressions:** `specs/workflow.md` defines `event` for `wait.match` and lists the early-draft names that are not defined. 49 of 216 expressions still use those names; the lint warns, and the services fix them before the runner exists.
- **Vendored copies:** 7 services kept a stale copy of `enums.json`. The copies moved to `services/<name>/vendor/engine/`, and `engine/scripts/sync_vendor.mjs --check` fails CI when a copy differs.

## 0.1.0 — 2026-10-21 (all changes below are inside 0.1.0; nothing is breaking)

First publish. Then these service requests were added the same day:

- **Campaigns (2):** brain read = `GET /clients/{id}/brain`; approval decisions `approved | rejected | changes_requested` adopted; compliance returns `pass | warn | block` (your `fail` = `block`); your events become `svc.campaigns/<noun>.<verb>`; KPIs `roas, cpa, pipeline_value, cost_per_opportunity, incremental_lift, ctr, cvr` exist as named.
- **Email (1):** contact and consent fields match your draft (`consent_bases` adds `double_opt_in`, `corporate_subscriber`, `casl_business_exemption`, `prior_express_written`, `opt_out_regime`); `sender_identity` in the brand profile; `suppressed` + `suppression_reason`; your `email.sent` etc. = `engine/outbound.recorded` with `service=email, type=sent`.
- **Video (3):** likeness and voice consent = `rights-grant.json` (scope `likeness`, `voice_clone`, `avatar`); `media_rules` in the brand profile; "needs-human" = `warn`; KPIs `hook_rate, hold_rate, completion_rate, cost_per_finished_video, days_brief_to_delivery`.
- **Influencer (6):** creators = `party.json` (`kind=creator`, `licences[]` with `uae_media_council` / `mawthooq`); approval kinds `shortlist, contract, content, payout`; rules `G-PAID-DISCLOSURE`, `AE-INFLUENCER-LICENCE`, `SA-INFLUENCER-LICENCE`, `EU-AI-LABEL`; payouts = `engine/outbound.recorded` `type=payout_sent`.
- **Content (7):** kinds unprefixed (`plan`, `copy`, `claim` with `service=content`); roles `native_editor`, `client_marketing_lead`, `external_contact` added; service-only KPIs as `content.<name>`; `geo.citation_share` = `ai_citation_share`; `artifact_kinds` adds blog, whitepaper, ebook, case_study; brand score = `POST /artifacts/{id}/brand-score`, 0 to 100.
- **Search (5):** 12 KPI codes added; role `client_developer`; guardrail G9 (live site changes always need a `go_live` gate); rules `UK-VAT-PRICE`, `EU-OMNIBUS-PRICE`, `GCC-ARABIC-B2C`, `CA-SPECIAL-AD`, `G-AI-IMAGE-LABEL`; brain `organization.same_as[]`.
- **Paid social (11):** 9 KPI codes added; rules `G-LIST-UPLOAD`, `G-SENSITIVE-TARGETING`, `G-MINOR-TARGETING`, `G-POLITICAL`, `G-RESTRICTED-PRODUCT`, `UK-HFSS`, `GCC-ALCOHOL`; `eligible_bases.paid_ad` per market; list uploads use `/audiences/resolve` with `channel=paid_ad, purpose=marketing` (no separate purpose); request fields `paid.targeting`, `paid.political`, `paid.product_category`. Your `ps.*` codes map: pixel → `UK-COOKIE`/`EU-COOKIE`, creator disclosure → `G-PAID-DISCLOSURE`, licence → `AE/SA-INFLUENCER-LICENCE`, AI → `EU-AI-LABEL`/`G-AI-IMAGE-LABEL`, language → `QC-FRENCH`/`GCC-ARABIC-B2C`, claims → `G-CLAIM-APPROVED`, special category → `US/CA-SPECIAL-AD`.
- **Analytics (12):** ownership split recorded in `specs/analytics.md`; KPIs `attributed_revenue, mmm_roi, tracking_coverage` added.
- **Affiliate (15):** payout batch payload `{lines[], totals_by_currency}`; `/audiences/resolve` accepts `party_ids[]` (consents can now belong to a party); KPIs `activation_rate, reversal_rate, payout_amount, partner_revenue_concentration, epc`.
- **Events (16):** 9 KPI codes added; `registered, attended, no_show` event types; channel `in_person_event`.
- **Community (18):** 5 KPI codes added; new tool risk `remove` and guardrail G10: removals need no check or gate.
- **Video (3), second round:** 9 KPI codes added; rules `FR-IMAGE-LABEL`, `QC-FRENCH-MASTER`, `AE-FILM-CONSENT`, `US-FAKE-TESTIMONIAL`; `rights-grant` adds `voice_languages`, `edit_scope`, `fee`, `guardian_evidence_ref`. Rights pattern: check `GET /clients/{id}/rights?party_id=…&active_on=` in a `check` step first; only if a grant is missing, open a gate or `wait` on `engine/rights.changed` with a timeout.
- **Messaging (10):** suppression and opt-out syncs use risk `remove` (G10, never blocked); `services/messaging/market-rules.yaml` is the channel overlay for sms, whatsapp and push in `compliance-rules.json` (SG DNC freshness now 21 days); `/audiences/resolve` returns `send_window`; contact fields `whatsapp_window_open_until` and `push_tokens[]`; posted client events emit `engine/client.event`.
- **Analytics (12), second round:** role `client_marketing_lead` confirmed in enums; `enums.attribution_models` adds `last_non_direct`, `time_decay`, `b2b_account`; 14 KPI codes added.
- **Brand (13):** brand profile adds `messaging`, `boilerplate`, `taglines`, `voice.tone_by_situation`, `voice.style_rules`, `visual.logo_rules`, `visual.templates`, `visual.color_roles`. Brand owns the brand-score rubric per client.
- **Campaigns (2), second round:** service-integration.md item 9: every channel registers `<service>.campaign_assets` and waits for `svc.campaigns/market.launched`.
- **Email (1), second round:** `enums.tool_risk_meaning` and `enums.tool_registry`; ESP list sync = `write_internal`, suppression/pause = `remove`; email overlay `config/email-market-rules.json` linked from compliance-rules.json.
- **Content (7), second round:** new step type `task` for human work (interviews); case study release = a `copy` gate with `external_contact` for the text, plus a `rights_grants` row with scope `case_study_release` (or `testimonial`) for ongoing use and expiry.
- **New mechanism:** `compliance-rules.json` → `service_overlays` lets a service own extra rules for its own work (ABM, PR, paid social, video so far). The gate merges them for that service.
- **PR (14):** party fields `do_not_contact` (global opt-out when `client_id` is null) and `consent_basis`; rule `G-DO-NOT-CONTACT`; compliance request `audience.party_ids[]`; engine actions `client.pause_scheduled` (risk remove) and `client.resume_scheduled` in `enums.engine_actions`; client fields `is_listed`, `exchange`; `pr_lead` decides press and crisis escalations. Citation targets come from the Search thread (`svc.search/*`), not from the engine. `pr.*` KPIs are fine as service-only codes.
- **Social (4):** brand profile `social` block (`autonomy_level`, `pillars`, `accounts`, `time_windows`, `pause_list`) and `native_editor_languages`; role `community_manager`; `social.*` KPIs fine; pausing a scheduled queue is risk `remove` (G10), or call `engine` action `client.pause_scheduled`.
- **ABM (8):** approval kind `handoff` (client_sales); company fields `tier`, `fit_score`, `intent_score`, `engagement_score`, `cluster`, `scores_updated_at`; ABM events stay in the ABM spec (service-owned names need no engine change); ABM rules via `service_overlays.abm`.
- **CRO (17):** rules `G-DARK-PATTERN`, `SG-GST-PRICE`, `GCC-VAT-PRICE`, `UK-DRIP-PRICE`, `CA-DRIP-PRICE`, `QC-TRACKING-OFF`; `UK-COOKIE` and `EU-COOKIE` now name A/B test, heatmap and session-recording tools; `experiment.pause` (all traffic back to control) is risk `remove` (G10); `cro.*` KPIs and `svc.cro/*` events are fine as service-owned names.
- **CRM ops (9):** lifecycle stages `sal`, `nurture`, `disqualified`; approval kind `data_change` (ops_lead, 72 h; only skip: first-party import of 500 rows or fewer); `enums.conversion_kinds` lists purchase, lead, mql, sal, sql, opportunity, closed_won, closed_lost, registration, booking. The engine is the record of consent; CRM mirroring of `engine/consent.changed` as risk `remove` is right.
- **PR (14), second round:** tool `mailbox` in `enums.tool_registry` (action `drafts.create`, risk `write_internal`; a person sends the draft); engine actions `parties.upsert` (write_internal) and `metrics.query` (read), the same as the `/parties` and `/metrics` endpoints; `service_overlays.pr` now points to `services/pr-thought-leadership/config/compliance-overlay.json`.
- **Influencer (6), second round:** engine action `rights.create` (write_internal, the same as `POST /clients/{client_id}/rights`); `parties.upsert` (above) also covers creators saved as `kind=creator`. Action names inside an external tool (`influencer`, `esign`, `payout`) stay service-owned; the engine checks the step's risk, not the action name.
- **Campaigns (2), third round:** engine action `spend_policies.upsert` with risk `spend` (not write_internal): it writes caps that a `budget` or `budget_change` gate approved earlier in the same run (G1), and `set_by` is that approver, because spend_policies are the caps agents cannot change on their own. Paid tool action names (`campaigns.activate`, `budgets.apply_within_policy`, `budgets.apply`) stay service-owned; the step risk decides the gate.
- **CRM ops (9), second round:** tool `crm_ops` in `enums.tool_registry` for service-local pure functions in `services/crm_ops` (`score.calculate`, `score_model.publish_version`).
