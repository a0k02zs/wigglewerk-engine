# Marketplace and retail media playbook (service 20)

## What the service does
The service sells more on marketplaces with 2 levers: better product pages (retail readiness) and retail media ads.
1. Catalogue audit: titles, bullets, images, A+ content, ratings, stock, buy box, suppressed listings.
2. Product detail pages written per marketplace and locale.
3. Retail media campaigns: sponsored products, sponsored brands, sponsored display and retail DSP. New campaigns are created paused; Campaigns (service 2) or a person activates them.
4. Daily optimisation: keyword harvest, negatives, bid moves inside the spend policy, G7 pauses.
5. Weekly report.

## Marketplaces by market
UK: Amazon, Tesco. US: Amazon, Walmart, Target. Canada: Amazon, Walmart. Singapore: Shopee, Lazada, Amazon. GCC: Amazon, noon. EU: Amazon, plus bol (NL, BE) and Zalando (DE, NL).

## Who works on it
| Agent employee | Agents (skills) |
|---|---|
| Marketplace Manager | catalogue_auditor, listing_writer |
| Retail Media Buyer | campaign_builder, keyword_harvester, bid_optimiser |
| Report Writer (shared) | reporter |

## Approvals
| Gate | Kind | Who |
|---|---|---|
| 90-day plan | plan | performance_marketer and client_approver |
| Product page | copy | content_lead and client_approver |
| Campaign budget | budget | performance_marketer and client_finance |
| Moves above the spend policy | budget_change | performance_marketer |
| Weekly report | report | performance_marketer or analytics_lead |

## KPIs
Shared codes: `spend`, `revenue`, `conversions`, `roas`, `cpa`, `impression_share`. Service-only codes: `retail_media.acos`, `retail_media.tacos`, `retail_media.new_to_brand_orders`, `retail_media.buy_box_share`, `retail_media.suppressed_listings`.

## Packages (average market rates, December 2026, GBP per month, media at cost, before VAT)
| Tier | What it includes | Price |
|---|---|---|
| Marketplace Starter | 1 marketplace, up to 50 SKUs, sponsored products | 1,900 |
| Marketplace Growth | 2 marketplaces, up to 200 SKUs, all ad types, A+ content | 4,250 |
| Marketplace Scale | Up to 5 marketplaces, retail DSP, multi-market | 8,650 |

Each price is the middle of the matching market rate band. The method and the sources are in `packages/README.md`.

## Tools (free or self-hosted)
| Job | Tool | Cost |
|---|---|---|
| Amazon ads | Amazon Ads API, direct | No API fee |
| Amazon listings and sales | Selling Partner API, direct | No API fee; the client needs a Professional selling plan |
| Walmart and noon | The marketplace's own ad console and API | No tool licence; API access needs approval |
| Bid and budget rules | The pure functions in this service | Free, our own code |

A marketplace cannot be self-hosted. The build connects to each one directly and does not use a paid tool in between.

## Open questions for Boss
1. Should the campaigns playbook give a budget share to retail media for B2C product launches? The build does not change the playbook splits.
