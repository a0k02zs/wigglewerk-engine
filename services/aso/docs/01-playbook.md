# App store optimisation playbook (service 19)

## What the service does
ASO makes an app easier to find and more likely to be installed in the Apple App Store and Google Play. The work has 5 parts:
1. Keyword research per store and locale.
2. Listing text: title, subtitle, keyword field, short and full description, promotional text.
3. Creative: icon, screenshots, preview video, feature graphic. People in screens need a rights grant.
4. Review replies, with bug reports sent to the product team.
5. Listing experiments: Google Play store listing experiments and Apple product page optimisation.

## Who works on it
| Agent employee | Agents (skills) |
|---|---|
| ASO Strategist | keyword_researcher, experiment_designer, reporter |
| Store Listing Writer | listing_writer, creative_briefer |
| Store Review Responder | review_replier |
Shared employees do the rest: Localizer (localisation service) for each new locale, Compliance Officer, QA Checker, Report Writer.

## Approvals
| Gate | Kind | Who |
|---|---|---|
| 90-day plan | plan | seo_lead and client_approver |
| Listing text | copy | seo_lead and client_approver |
| Screenshots | creative | creative_lead or client_approver |
| Test plan, test winner | plan, test_winner | seo_lead or client_approver |
| Red risk review | escalation | account_lead |
| Weekly report | report | seo_lead or analytics_lead |

## KPIs
Shared codes: `impressions`, `conversions` (installs), `cvr`, `avg_rating`, `review_count`. Service-only codes: `aso.product_page_views`, `aso.keywords_top10`, `aso.install_cvr`, `aso.review_reply_rate`.

## Packages (average market rates, December 2026, GBP per month, before VAT)
| Tier | What it includes | Price |
|---|---|---|
| ASO Starter | 1 app, 1 store, 2 locales, monthly listing update, review replies | 2,100 |
| ASO Growth | 1 app, 2 stores, up to 6 locales, 1 experiment a month | 3,450 |
| ASO Scale | Up to 3 apps, all stores and locales, 2 experiments a month, campaign product pages | 7,700 |

Each price is the middle of the matching market rate band. The method and the sources are in `packages/README.md`.

## Tools (free or self-hosted)
| Job | Tool | Cost |
|---|---|---|
| Listings, review replies, store tests | App Store Connect and Google Play Console | Included in the client's developer accounts |
| Keyword research | `aso` library, on our own server | Free, MIT |
| Watch competitor listings | changedetection.io, on our own server | Free, Apache-2.0 |

The free keyword tool reads public store pages. It gives estimated scores, not the search volume data of a paid tool. The stores can block it or change their pages, so each run needs a slow request rate and a failure alert. Check the store terms before the first client run.

## Open questions for Boss
1. Do we sell Apple Search Ads in this service or in search (service 5)? The build puts paid search in service 5.
