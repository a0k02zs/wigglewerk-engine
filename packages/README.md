# Wigglewerk packages

Sellable packages for each target market and industry: 5 regions (UK, SG, NA, GCC, EU, in launch order) x 8 industries (3 B2B, 5 B2C) x 3 tiers (Launch, Growth, Scale) = 120 packages.

- `build-catalog.mjs` is the source of truth: service price list, industry service mixes, regional add-ons, priority and FX assumptions.
- `catalog.json` and `MATRIX.md` are generated. Do not edit them by hand. Run `node packages/build-catalog.mjs` after a change.
- The Command Centre reads `catalog.json` at build time (`apps/command-centre/scripts/build-catalog.mjs`) and shows it on the Packages page.

Prices are **indicative**. The head of growth sets final prices. FX rates are planning assumptions. Market and industry rules are planning summaries from each service's market rules file, not legal advice.

## Average market rates for services 19 to 23 (December 2026)

Boss asked for average market rates for these 5 services for now. The other 18 services still have the earlier estimates.

Method: take the published rate band that is nearest to the tier, use its middle, convert USD to GBP at the planning rate of 1.30, and round to the nearest 50. Most sources are US agency guides, so the bands are wide and UK prices can be lower. The prices are before VAT. Media spend is extra.

| Tier | Market band used | Middle, GBP | Price, GBP a month |
|---|---|---|---|
| ASO Starter | $1,500 to 4,000, freelancer or boutique [1] | 2,115 | 2,100 |
| ASO Growth | $2,000 to 7,000, boutique or mid-size agency [2] | 3,462 | 3,450 |
| ASO Scale | $5,000 to 15,000, mid-market [1] | 7,692 | 7,700 |
| Marketplace Starter | $1,500 to 3,500, light management [3] | 1,923 | 1,900 |
| Marketplace Growth | $3,500 to 7,500, mid-size account [3] | 4,231 | 4,250 |
| Marketplace Scale | $7,500 to 15,000, full service [3] | 8,654 | 8,650 |
| Podcast Starter | 2 episodes at $500 to 1,000 [4] and at £350 to 1,000 in London [5], averaged | 1,252 | 1,250 |
| Podcast Growth | $1,500 to 5,000 [4] and $2,000 to 7,000 [6], averaged | 2,981 | 3,000 |
| Podcast Network | $6,000 to 25,000, full-service agency [6] | 11,923 | 11,900 |
| Reputation Starter | $800 to 3,500, small business [7] | 1,654 | 1,650 |
| Reputation Growth | $2,000 to 9,000, mid-market [7] | 4,231 | 4,250 |
| Reputation Scale | $10,000, the top of the managed band; enterprise starts at $5,000 with no upper limit [8] | 7,692 | 7,700 |
| Localise Starter | 10,000 words at £0.07 to 0.12, AI-assisted [9] | 950 | 950 |
| Localise Growth | 40,000 words at £0.07 to 0.12, AI-assisted [9] | 3,800 | 3,800 |
| Localise Global | 60,000 words at £0.10 to 0.18, human [9] | 8,400 | 8,400 |

Reputation Scale is a judgement, not a middle, because no source gives an upper limit. Localise Global now has a limit of 60,000 words, because the market sells translation by the word.

Sources, read on 27 December 2026:
1. https://appfollow.io/blog/app-store-optimization-cost
2. https://foxdata.com/en/blogs/how-much-does-aso-cost-in-2026-real-pricing-compared/
3. https://ecombrainly.com/amazon-advertising-agencies/
4. https://lowerstreet.co/blog/podcast-production-costs
5. https://webtonic.io/blog/best-podcast-production-agencies-london
6. https://quillpodcasting.com/blog-posts/branded-podcast-services
7. https://www.designrush.com/agency/reputation-management-companies/trends/reputation-management-cost
8. https://everything-pr.com/reputation-management-cost
9. https://translations.co.uk/translation-service-rates-in-the-uk/
