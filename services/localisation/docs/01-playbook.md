# Localisation playbook (service 23)

## What the service does
1. Market pack: a glossary and a style guide for each language, reviewed by a native editor and saved to the brain.
2. Jobs for other services: machine translation with the translation memory, post-edit, rule checks, quality check, cultural check, native review when needed, then new artifacts.
3. Transcreation: 3 options for each headline, slogan or ad line, with a back translation.
4. Monthly report.

## Languages by market
| Market | Languages |
|---|---|
| UK | en-GB |
| US | en-US |
| Canada | en-CA, fr-CA (Quebec: French first) |
| Singapore | en-SG, zh-SG, ms-SG, ta-SG |
| UAE and GCC | ar, en (native review always) |
| EU | de-DE, fr-FR, nl-NL and others |

## How other services use it
A service sends the event `svc.localisation/job.requested` with `artifact_ids`, `target_locales` and `requested_by`. The service answers with `svc.localisation/job.done`. The shared Localizer employee in the agent roster is this service.

## Who works on it
| Agent employee | Agents (skills) |
|---|---|
| Localizer (shared) | translator, qa_reviewer |
| Transcreation Writer | transcreator, glossary_builder |
| Cultural Reviewer | cultural_reviewer |
| Report Writer (shared) | reporter |

People: a native editor for each language (freelance or in house).

## Approvals
| Gate | Kind | Who |
|---|---|---|
| Glossary | template | native_editor, then content_lead or client_approver |
| Native review | content or copy | native_editor |
| Localised copy | content (can be skipped after a trial) | content_lead or client_approver |
| Transcreation choice | copy | content_lead or client_approver |

## KPIs
Service-only codes: `localisation.words`, `localisation.cost_per_word`, `localisation.qa_score`, `localisation.native_rate`, `localisation.turnaround_hours`.

## Packages (indicative prices, GBP per month)
| Tier | What it includes | Price |
|---|---|---|
| Localise Starter | 1 extra language, up to 10,000 words | 800 |
| Localise Growth | 3 languages, up to 40,000 words, transcreation | 2,200 |
| Localise Global | 6 or more languages including Arabic, native review on all | 4,500 |

## Open questions for Boss
1. Which translation tool to use (DeepL, Google, or a TMS such as Phrase or Lokalise).
2. Do we hire native editors as freelancers per language, or use an agency?
