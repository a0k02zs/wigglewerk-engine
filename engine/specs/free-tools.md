# Free and self-hosted tools for all 23 services

Boss decided on 2026-12-28 that every service uses free tools. This file is the single list. If a playbook names a different default, this file is right.

"Self-hosted" means that the software has no licence fee and runs on our own server. The server itself is not free. Licences were checked in December 2026. Check a licence again before you install a tool.

**Status:** no server and no tool adapter in this list is built yet. The app links to the project page of each self-hosted tool until our own server runs.

## 1. Rules

1. Use the free tool in section 2 by default.
2. If a client already pays for a tool (for example HubSpot, Salesforce or Klaviyo), use the client's account. Do not move the client.
3. Do not start a paid tool, plan or trial without a decision from Boss.
4. Use the unmodified community edition of each tool. AGPL tools ask you to publish your source changes if other people use your changed version over a network.
5. Put every self-hosted tool behind a sign-in and https. ComfyUI has no sign-in of its own.
6. Do not sell a self-hosted tool to clients as a hosted product. The pretix terms do not permit it. Run one instance for our own events, or one for each client.

## 2. Tools by service

| # | Service | Free tools | Cost that stays |
|---|---|---|---|
| 1 | Email marketing | Mautic (flows), listmonk (newsletters) | An SMTP service for volume. Brevo sends 300 emails each day free, with a "Sent with Brevo" sticker |
| 2 | Campaigns | Native ad consoles and APIs, GA4, Looker Studio | Ad spend |
| 3 | Video production | ComfyUI with Wan 2.2, Kokoro (voice), Kdenlive, FFmpeg, Nextcloud (client review) | A server with an NVIDIA GPU |
| 4 | Social media | Postiz, native schedulers, SearXNG, RSSHub, Penpot | None. Postiz needs our own developer app on each platform, and the platform must approve it |
| 5 | SEO, SEM and GEO | Search Console, Bing Webmaster Tools, LibreCrawl, sitespeed.io, PageSpeed Insights | Ad spend. AI engine API calls for the visibility tracker |
| 6 | Influencer | TikTok One, Meta creator marketplace, own creator list, DocuSeal (contracts) | Creator fees and bank fees |
| 7 | Content | WordPress, LanguageTool, Penpot, Nextcloud | None |
| 8 | ABM | Twenty, Mautic, SpiderFoot, public company registers | Ad spend |
| 9 | CRM and automation | Twenty, Mautic, Activepieces. HubSpot free is an option for 2 users or fewer | None |
| 10 | SMS, WhatsApp and push | Firebase Cloud Messaging, ntfy, WhatsApp Cloud API, Chatwoot (inbox), YOURLS (short links) | SMS fees and WhatsApp template fees |
| 11 | Paid social | Native ad consoles and APIs | Ad spend |
| 12 | Analytics | GA4, Tag Manager, Looker Studio, BigQuery free tier, Matomo, Metabase | BigQuery above 10 GiB of storage or 1 TiB of queries each month |
| 13 | Brand | Penpot, Nextcloud, SearXNG | Font and image licences, if the client wants paid ones |
| 14 | PR and thought leadership | SearXNG, RSSHub, own journalist list, client newsroom | A paid wire, only when a listed client must use one |
| 15 | Affiliate and referral | Refferq, DocuSeal | Commissions and bank fees |
| 16 | Events and webinars | Jitsi, BigBlueButton, YouTube Live, pretix | Payment fees for paid tickets |
| 17 | CRO | GrowthBook, Microsoft Clarity | None |
| 18 | Community and reviews | Discourse, Discord, Google Business Profile | None |
| 19 | App store optimisation | App Store Connect, Play Console, `aso` library, changedetection.io | Apple and Google developer accounts (the client pays) |
| 20 | Retail media | Marketplace APIs, direct | Ad spend and marketplace selling fees |
| 21 | Podcast | Jitsi, Audacity, OBS, FFmpeg, whisper.cpp, Castopod | None |
| 22 | Reputation | SearXNG, RSSHub, changedetection.io, free listing accounts | None. The free Trustpilot account has no API |
| 23 | Localisation | Weblate, LibreTranslate, Penpot | Human translators. LibreTranslate has no Tamil |

## 3. Costs that no free tool removes

1. **Ad spend, creator fees and affiliate commissions.** These are the client's media and partner budgets.
2. **SMS and WhatsApp templates.** Carriers and Meta charge for each message. The first 1,000 WhatsApp service messages each month are free for each number. Use push, email and WhatsApp replies first.
3. **Agents.** The agents use the Claude API, which charges for use. A free option is a local model through Ollama (MIT). Its quality on our workflows is not tested, so the default stays Claude until Boss decides.
4. **Servers.** The self-hosted tools need at least 1 server, and video needs a GPU. The official GPU memory figure for the Wan 2.2 5B model is 24 GB. With ComfyUI offload, 8 GB is possible but slower.
5. **App hosting.** The Vercel Hobby plan is for non-commercial use. Use the paid plan, or run the Command Centre on our own server.

## 4. Licences

| Licence | Tools |
|---|---|
| MIT | Activepieces (community edition), Chatwoot and GrowthBook (each without its enterprise folder), LibreCrawl, sitespeed.io, SpiderFoot, Refferq, YOURLS, whisper.cpp, `aso`, Ollama |
| Apache-2.0 | Wan 2.2, Kokoro, Jitsi, changedetection.io, ntfy (also GPLv2) |
| GPL | Mautic, Matomo, ComfyUI, Kdenlive, WordPress, Discourse, Weblate, Audacity, OBS, FFmpeg (LGPL or GPL, it depends on the build) |
| LGPL | BigBlueButton, LanguageTool |
| AGPL-3.0 | listmonk, Twenty (some files are commercial), Postiz, DocuSeal (extra terms), Nextcloud, Metabase, pretix (extra terms), Castopod, SearXNG, RSSHub, LibreTranslate |
| MPL-2.0 | Penpot |
| Free service, not open source | GA4, Tag Manager, Looker Studio, Search Console, Bing Webmaster Tools, Clarity, Firebase Cloud Messaging, Discord, YouTube, native ad consoles, listing accounts |

## 5. Tools that we do not use

- **n8n:** its Sustainable Use License limits commercial use. Activepieces has an MIT edition.
- **HunyuanVideo:** its licence excludes the EU and the UK, which are our markets.
- **Cal.diy:** its project says that it is for personal use, not for production.
- **Runway and Higgsfield:** paid. The Video studio code for them stays, but it is off and hidden without a key.
