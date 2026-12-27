// Real platform links for each service, and deep links into a client's own accounts.
// Platform URLs are the public sign-in or console URLs of each tool. A deep link opens the
// client's own account when the client's account ID is saved under Connections.
import { catalog } from "./catalog.js";
import type { ClientConnections } from "./connections.js";
import type { ServiceCode } from "./types.js";

export interface Platform {
  id: string;
  name: string;
  url: string;
  what: string;
}

export const PLATFORMS: Record<string, Platform> = {
  meta_ads: { id: "meta_ads", name: "Meta Ads Manager", url: "https://adsmanager.facebook.com/adsmanager/manage/campaigns", what: "Facebook and Instagram ads" },
  meta_business: { id: "meta_business", name: "Meta Business Suite", url: "https://business.facebook.com/latest/home", what: "Pages, Instagram, inbox, planner" },
  meta_events: { id: "meta_events", name: "Meta Events Manager", url: "https://business.facebook.com/events_manager2", what: "Pixel and Conversions API" },
  whatsapp: { id: "whatsapp", name: "WhatsApp Manager", url: "https://business.facebook.com/wa/manage/home", what: "WhatsApp Business templates and numbers" },
  google_ads: { id: "google_ads", name: "Google Ads", url: "https://ads.google.com/aw/overview", what: "Search, Performance Max and YouTube ads" },
  ga4: { id: "ga4", name: "Google Analytics 4", url: "https://analytics.google.com/analytics/web/", what: "Site analytics and conversions" },
  gsc: { id: "gsc", name: "Google Search Console", url: "https://search.google.com/search-console", what: "Organic search performance" },
  gtm: { id: "gtm", name: "Google Tag Manager", url: "https://tagmanager.google.com/", what: "Tags and consent mode" },
  looker: { id: "looker", name: "Looker Studio", url: "https://lookerstudio.google.com/", what: "Client dashboards" },
  linkedin_ads: { id: "linkedin_ads", name: "LinkedIn Campaign Manager", url: "https://www.linkedin.com/campaignmanager/", what: "LinkedIn ads and lead forms" },
  tiktok_ads: { id: "tiktok_ads", name: "TikTok Ads Manager", url: "https://ads.tiktok.com/i18n/dashboard", what: "TikTok ads and Spark Ads" },
  tiktok_creators: { id: "tiktok_creators", name: "TikTok One (Creator Marketplace)", url: "https://www.tiktok.com/one", what: "Creator search and briefs" },
  youtube: { id: "youtube", name: "YouTube Studio", url: "https://studio.youtube.com/", what: "Channel uploads and analytics" },
  hubspot: { id: "hubspot", name: "HubSpot", url: "https://app.hubspot.com/", what: "The client's own HubSpot account" },
  bing_ads: { id: "bing_ads", name: "Microsoft Advertising", url: "https://ui.ads.microsoft.com/", what: "Bing and Copilot ads" },
  discord: { id: "discord", name: "Discord", url: "https://discord.com/app", what: "Community server (free)" },
  app_store_connect: { id: "app_store_connect", name: "App Store Connect", url: "https://appstoreconnect.apple.com/", what: "Apple App Store listings and reviews" },
  play_console: { id: "play_console", name: "Google Play Console", url: "https://play.google.com/console/", what: "Google Play listings and reviews" },
  amazon_ads: { id: "amazon_ads", name: "Amazon Ads", url: "https://advertising.amazon.com/", what: "Amazon sponsored ads" },
  seller_central: { id: "seller_central", name: "Amazon Seller Central", url: "https://sellercentral.amazon.com/", what: "Amazon product listings" },
  walmart_connect: { id: "walmart_connect", name: "Walmart Connect", url: "https://advertising.walmart.com/", what: "Walmart retail media" },
  trustpilot: { id: "trustpilot", name: "Trustpilot Business", url: "https://businessapp.b2b.trustpilot.com/", what: "Reviews" },
  google_business: { id: "google_business", name: "Google Business Profile", url: "https://business.google.com/", what: "Local listings and reviews" },
  bing_webmaster: { id: "bing_webmaster", name: "Bing Webmaster Tools", url: "https://www.bing.com/webmasters/", what: "Backlinks, keywords and site scan" },
  clarity: { id: "clarity", name: "Microsoft Clarity", url: "https://clarity.microsoft.com/", what: "Heatmaps and recordings" },
  fcm: { id: "fcm", name: "Firebase Cloud Messaging", url: "https://console.firebase.google.com/", what: "App and web push" },
  // Self-hosted tools link to the project page until Wigglewerk runs its own server.
  aso_lib: { id: "aso_lib", name: "aso keyword library", url: "https://github.com/facundoolano/aso", what: "App store keyword research (self-hosted)" },
  changedetection: { id: "changedetection", name: "changedetection.io", url: "https://github.com/dgtlmoon/changedetection.io", what: "Watches public pages for changes (self-hosted)" },
  jitsi: { id: "jitsi", name: "Jitsi Meet", url: "https://jitsi.org/", what: "Video calls and small webinars (self-hosted)" },
  audacity: { id: "audacity", name: "Audacity", url: "https://www.audacityteam.org/", what: "Podcast recording and editing (desktop app)" },
  castopod: { id: "castopod", name: "Castopod", url: "https://castopod.org/", what: "Podcast hosting and stats (self-hosted)" },
  searxng: { id: "searxng", name: "SearXNG", url: "https://docs.searxng.org/", what: "Web and news mentions (self-hosted)" },
  weblate: { id: "weblate", name: "Weblate", url: "https://weblate.org/", what: "Translation memory and workflow (self-hosted)" },
  libretranslate: { id: "libretranslate", name: "LibreTranslate", url: "https://docs.libretranslate.com/", what: "Machine translation (self-hosted)" },
  penpot: { id: "penpot", name: "Penpot", url: "https://penpot.app/", what: "Design files and brand templates (self-hosted)" },
  mautic: { id: "mautic", name: "Mautic", url: "https://www.mautic.org/", what: "Email flows and lead nurture (self-hosted)" },
  listmonk: { id: "listmonk", name: "listmonk", url: "https://listmonk.app/", what: "Newsletters (self-hosted)" },
  twenty: { id: "twenty", name: "Twenty CRM", url: "https://twenty.com/", what: "CRM and account lists (self-hosted)" },
  activepieces: { id: "activepieces", name: "Activepieces", url: "https://github.com/activepieces/activepieces", what: "App-to-app automation (self-hosted)" },
  postiz: { id: "postiz", name: "Postiz", url: "https://github.com/gitroomhq/postiz-app", what: "Social publishing and calendar (self-hosted)" },
  rsshub: { id: "rsshub", name: "RSSHub", url: "https://github.com/DIYgod/RSSHub", what: "News and social feeds (self-hosted)" },
  comfyui: { id: "comfyui", name: "ComfyUI with Wan 2.2", url: "https://github.com/Comfy-Org/ComfyUI", what: "AI video generation (self-hosted)" },
  kokoro: { id: "kokoro", name: "Kokoro", url: "https://github.com/hexgrad/kokoro", what: "AI voice (self-hosted)" },
  kdenlive: { id: "kdenlive", name: "Kdenlive", url: "https://kdenlive.org/", what: "Video editing (desktop app)" },
  nextcloud: { id: "nextcloud", name: "Nextcloud", url: "https://nextcloud.com/", what: "Client review and file library (self-hosted)" },
  librecrawl: { id: "librecrawl", name: "LibreCrawl", url: "https://github.com/PhialsBasement/LibreCrawl", what: "Technical site crawl (self-hosted)" },
  sitespeed: { id: "sitespeed", name: "sitespeed.io", url: "https://github.com/sitespeedio/sitespeed.io", what: "Page speed tests (self-hosted)" },
  docuseal: { id: "docuseal", name: "DocuSeal", url: "https://www.docuseal.com/", what: "Contract signatures (self-hosted)" },
  wordpress: { id: "wordpress", name: "WordPress", url: "https://wordpress.org/", what: "Website and blog (self-hosted)" },
  languagetool: { id: "languagetool", name: "LanguageTool", url: "https://github.com/languagetool-org/languagetool", what: "Grammar checks (self-hosted)" },
  spiderfoot: { id: "spiderfoot", name: "SpiderFoot", url: "https://github.com/smicallef/spiderfoot", what: "Company research from public sources (self-hosted)" },
  chatwoot: { id: "chatwoot", name: "Chatwoot", url: "https://github.com/chatwoot/chatwoot", what: "Shared chat inbox (self-hosted)" },
  ntfy: { id: "ntfy", name: "ntfy", url: "https://ntfy.sh/", what: "Push notifications (self-hosted)" },
  matomo: { id: "matomo", name: "Matomo", url: "https://matomo.org/", what: "Site analytics (self-hosted)" },
  metabase: { id: "metabase", name: "Metabase", url: "https://www.metabase.com/", what: "Dashboards on our own data (self-hosted)" },
  refferq: { id: "refferq", name: "Refferq", url: "https://github.com/Refferq/Refferq", what: "Affiliate links and commissions (self-hosted)" },
  bigbluebutton: { id: "bigbluebutton", name: "BigBlueButton", url: "https://github.com/bigbluebutton/bigbluebutton", what: "Webinars (self-hosted)" },
  pretix: { id: "pretix", name: "pretix", url: "https://pretix.eu/", what: "Event registration and tickets (self-hosted)" },
  growthbook: { id: "growthbook", name: "GrowthBook", url: "https://github.com/growthbook/growthbook", what: "A/B tests (self-hosted)" },
  discourse: { id: "discourse", name: "Discourse", url: "https://github.com/discourse/discourse", what: "Community forum (self-hosted)" },
};

const BY_SERVICE: Record<ServiceCode, string[]> = {
  email: ["mautic", "listmonk", "ga4"],
  campaigns: ["meta_ads", "google_ads", "linkedin_ads", "tiktok_ads", "ga4", "looker"],
  video: ["comfyui", "kokoro", "kdenlive", "nextcloud", "youtube"],
  social: ["postiz", "meta_business", "linkedin_ads", "tiktok_ads", "penpot", "searxng"],
  search: ["gsc", "bing_webmaster", "google_ads", "bing_ads", "ga4", "librecrawl", "sitespeed"],
  influencer: ["tiktok_creators", "meta_business", "meta_ads", "docuseal"],
  content: ["wordpress", "gsc", "ga4", "languagetool", "penpot"],
  abm: ["twenty", "linkedin_ads", "spiderfoot", "mautic"],
  crm_ops: ["twenty", "mautic", "activepieces", "gtm", "looker"],
  messaging: ["whatsapp", "fcm", "chatwoot", "ntfy"],
  paid_social: ["meta_ads", "meta_events", "linkedin_ads", "tiktok_ads"],
  analytics: ["ga4", "looker", "gtm", "meta_events", "matomo", "metabase"],
  brand: ["penpot", "nextcloud", "searxng"],
  pr: ["searxng", "rsshub", "gsc"],
  affiliate: ["refferq", "ga4", "docuseal"],
  events: ["jitsi", "bigbluebutton", "pretix", "youtube"],
  cro: ["clarity", "growthbook", "ga4", "gtm"],
  community: ["discourse", "discord", "meta_business"],
  aso: ["app_store_connect", "play_console", "aso_lib", "changedetection"],
  retail_media: ["amazon_ads", "seller_central", "walmart_connect"],
  podcast: ["jitsi", "audacity", "castopod", "youtube"],
  reputation: ["trustpilot", "google_business", "searxng", "changedetection"],
  localisation: ["weblate", "libretranslate", "penpot"],
};

const REPO = "https://github.com/a0k02zs/pith-engine";

export interface ServiceLinks {
  platforms: Platform[];
  build_pack: { label: string; url: string }[];
}

export function serviceLinks(code: ServiceCode): ServiceLinks {
  const wf = catalog.workflows.find((w) => w.service === code);
  const folder = wf?.folder ?? code;
  return {
    platforms: (BY_SERVICE[code] ?? []).map((id) => PLATFORMS[id]),
    build_pack: [
      { label: "Service code and docs", url: `${REPO}/tree/main/services/${folder}` },
      { label: "Pipelines (workflow files)", url: `${REPO}/tree/main/services/${folder}/workflows` },
    ],
  };
}

export interface ClientLink {
  platform: string;
  name: string;
  url: string;
  /** true when the link opens the client's own account; false when it opens the tool's home page. */
  deep: boolean;
  needs?: string;
}

const enc = encodeURIComponent;

/** Links into the client's own accounts. Each one is a deep link when the account ID is saved. */
export function clientLinks(conn: ClientConnections): ClientLink[] {
  const m = conn.meta;
  const out: ClientLink[] = [];
  const add = (platform: string, url: string | null, needs: string) =>
    out.push({ platform, name: PLATFORMS[platform].name, url: url ?? PLATFORMS[platform].url, deep: Boolean(url), needs: url ? undefined : needs });
  const act = m.ad_account_id?.replace(/^act_/, "");
  add("meta_ads", act ? `https://adsmanager.facebook.com/adsmanager/manage/campaigns?act=${enc(act)}${m.business_id ? `&business_id=${enc(m.business_id)}` : ""}` : null, "Meta ad account ID");
  add("meta_business", m.business_id ? `https://business.facebook.com/latest/home?business_id=${enc(m.business_id)}${m.page_id ? `&asset_id=${enc(m.page_id)}` : ""}` : null, "Meta Business Manager ID");
  add("meta_events", m.pixel_id ? `https://business.facebook.com/events_manager2/list/dataset/${enc(m.pixel_id)}/overview${m.business_id ? `?business_id=${enc(m.business_id)}` : ""}` : null, "Meta pixel (dataset) ID");
  const g = conn.google_ads.customer_id?.replace(/-/g, "");
  add("google_ads", g ? `https://ads.google.com/aw/overview?__c=${enc(g)}` : null, "Google Ads customer ID");
  const p = conn.ga4.property_id;
  add("ga4", p ? `https://analytics.google.com/analytics/web/#/p${enc(p)}/reports/intelligenthome` : null, "GA4 property ID");
  const site = conn.ga4.site_url;
  add("gsc", site ? `https://search.google.com/search-console?resource_id=${enc(site)}` : null, "Website URL");
  const li = conn.linkedin.ad_account_id;
  add("linkedin_ads", li ? `https://www.linkedin.com/campaignmanager/accounts/${enc(li)}/campaigns` : null, "LinkedIn ad account ID");
  const tt = conn.tiktok.advertiser_id;
  add("tiktok_ads", tt ? `https://ads.tiktok.com/i18n/dashboard?aadvid=${enc(tt)}` : null, "TikTok advertiser ID");
  const hs = conn.hubspot.portal_id;
  add("hubspot", hs ? `https://app.hubspot.com/contacts/${enc(hs)}` : null, "HubSpot portal ID");
  return out;
}
