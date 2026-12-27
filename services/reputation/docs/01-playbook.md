# Review and reputation playbook (service 22)

## What the service does
1. Monitor: every hour, read new reviews and mentions, sort them by risk and route.
2. Route: replies go to the community service, red issues go to the PR crisis workflow, suspected fakes go to the fake review check, wrong AI facts go to the search service (GEO).
3. Fake review check: score the signals, check customer records, check the platform policy, report with legal approval.
4. Listings: every week, compare listings and AI answers with the brain and push approved fixes.
5. Monthly report.

## How it works with other services
| Service | What it does here |
|---|---|
| Community (service 18) | Writes and posts review replies (`community.review_reply`) and asks for reviews |
| PR and thought leadership | Runs a crisis (`pr.crisis`) |
| Search (SEO, SEM, GEO) | Fixes wrong facts in AI answers |

## Who works on it
| Agent employee | Agents (skills) |
|---|---|
| Reputation Monitor | mention_classifier, risk_triager |
| Review Integrity Analyst | fake_review_investigator |
| Listings Manager | listings_auditor, reputation_strategist |
| Report Writer (shared) | reporter |

## Approvals
| Gate | Kind | Who |
|---|---|---|
| Reputation plan | plan | pr_lead and client_approver |
| Escalation of a red issue | escalation | pr_lead or account_lead, 1 hour |
| Reports of fake reviews | escalation | pr_lead and client_legal |
| Listing fixes | data_change | pr_lead or client_approver |

## KPIs
Service-only codes: `reputation.avg_rating`, `reputation.review_count`, `reputation.reply_rate`, `reputation.reply_hours`, `reputation.negative_share`, `reputation.listing_accuracy`.

## Packages (indicative prices, GBP per month)
| Tier | What it includes | Price |
|---|---|---|
| Reputation Starter | 1 to 3 locations, 3 platforms, monitoring and listings | 900 |
| Reputation Growth | Up to 15 locations, all platforms, fake review checks | 2,000 |
| Reputation Scale | Multi-brand, multi-market, 24/7 red alerts | 4,000 |

## Open questions for Boss
1. Which listening tool to use (Brand24, Talkwalker or Mention), and which listings tool (Yext, Uberall or BrightLocal).
2. Do we sell 24/7 alert cover, or business hours only?
