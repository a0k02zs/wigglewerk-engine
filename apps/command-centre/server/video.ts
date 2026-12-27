// Video studio (beta): AI ads made with Wan 2.2 on a self-hosted ComfyUI server.
// Runway and Higgsfield are paid. They stay off, and the studio offers them only when their server keys are set.
// Flow: brief -> script and storyboard -> variants (3 takes, plus 1 per paid engine that is on) -> creative approval -> export.
// Rules from services/video/docs/05-market-rules.md and engine/specs/compliance-rules.json:
// - consent before likeness (G8): no real person's face or voice without written consent;
// - every AI ad carries an AI label (Meta "AI info", TikTok AI-generated label, YouTube synthetic
//   content disclosure, EU AI Act Art. 50 in EU markets);
// - the client approves the final ad (video.job approve_final_client: creative_lead + client_approver, 2 people);
// - video never publishes: social and paid publish the exports.
// Server addresses and API keys stay on the server. Without an engine the studio simulates the jobs.
import { complianceFor, marketGroupOf } from "./catalog.js";
import type { Fetch } from "./connections.js";
import { ApiError } from "./store.js";

export type EngineId = "wan" | "runway" | "higgsfield";
export type Platform = "meta_reels" | "tiktok" | "youtube_shorts" | "meta_feed";
export type Aspect = "9:16" | "1:1" | "16:9";

export interface VideoBrief {
  title: string;
  product: string;
  audience: string;
  objective: "awareness" | "consideration" | "conversions";
  platforms: Platform[];
  duration_s: 15 | 30;
  aspect: Aspect;
  markets: string[];
  offer: string;
  cta: string;
  style: string;
  key_frame_url: string | null;
  uses_real_likeness: boolean;
  likeness_consent_ref: string | null;
}

export interface Shot {
  id: string;
  n: number;
  seconds: number;
  visual: string;
  camera: string;
  on_screen_text: string;
  engine: EngineId;
  prompt: string;
}

export interface Job {
  shot_id: string;
  engine: EngineId;
  mode: "live" | "simulated";
  job_id: string;
  status: "queued" | "running" | "succeeded" | "failed";
  output_url: string | null;
  error: string | null;
  polls: number;
}

export interface Variant {
  id: string;
  label: string;
  mix: EngineId | "mixed";
  status: "generating" | "ready" | "failed";
  jobs: Job[];
  poster: string;
  gen_seconds: number;
  preview_score: number | null;
  selected: boolean;
}

export interface Finding {
  rule: string;
  severity: "block" | "warn" | "info";
  message: string;
}

export interface VideoProject {
  id: string;
  client_id: string;
  created_by: string;
  created_at: string;
  updated_at: string;
  brief: VideoBrief;
  script: { hook: string; voiceover: string[]; cta: string } | null;
  shots: Shot[];
  variants: Variant[];
  status: "brief" | "storyboard" | "generating" | "review" | "in_approval" | "approved" | "changes_requested" | "rejected" | "exported";
  checks: { outcome: "pass" | "warn" | "block"; findings: Finding[]; ai_labels: Array<{ platform: string; label: string }> };
  approval_id: string | null;
  last_comment: string | null;
  export: { at: string; by: string; files: Array<{ platform: string; aspect: Aspect; label: string; url: string | null }>; handoff: string } | null;
}

export const PLATFORM_LABELS: Record<Platform, { name: string; ai_label: string }> = {
  meta_reels: { name: "Instagram and Facebook Reels", ai_label: 'Meta "AI info" label on' },
  meta_feed: { name: "Facebook and Instagram feed", ai_label: 'Meta "AI info" label on' },
  tiktok: { name: "TikTok", ai_label: "TikTok AI-generated content label on" },
  youtube_shorts: { name: "YouTube Shorts", ai_label: "YouTube altered or synthetic content disclosure: yes" },
};

// ---------- engines ----------

export const ENGINE_NAMES: Record<EngineId, string> = { wan: "Wan 2.2", runway: "Runway", higgsfield: "Higgsfield" };

export interface EngineStatus {
  id: EngineId;
  name: string;
  /** true for a paid service. The studio offers it only when it is live. */
  paid: boolean;
  live: boolean;
  note: string;
}

export interface EngineEnv {
  COMFYUI_URL?: string;
  COMFYUI_TOKEN?: string;
  RUNWAYML_API_SECRET?: string;
  RUNWAY_MODEL?: string;
  HF_API_KEY_ID?: string;
  HF_API_KEY_SECRET?: string;
  HIGGSFIELD_I2V_PATH?: string;
}

const WAN_SIZE: Record<Aspect, [number, number]> = { "9:16": [704, 1280], "1:1": [960, 960], "16:9": [1280, 704] };
const WAN_FPS = 24;
const MAX_IMAGE_BYTES = 20 * 1024 * 1024;
const WAN_NEGATIVE = "overexposed, static, blurred details, subtitles, text, watermark, logo, still picture, low quality, JPEG artefacts, deformed hands, extra fingers, deformed face, fused limbs, cluttered background";

/** Seconds of video one job makes. Wan makes up to 5 s per clip; the paid engines make 5 s or 10 s. */
export function clipSeconds(engine: EngineId, seconds: number): number {
  return engine === "wan" ? Math.min(5, Math.max(1, Math.round(seconds))) : seconds > 5 ? 10 : 5;
}

/** The ComfyUI graph for Wan 2.2 TI2V 5B (Apache-2.0), from the official ComfyUI template. */
export function wanGraph(prompt: string, aspect: Aspect, seconds: number, seed: number, image: string | null): Record<string, unknown> {
  const [width, height] = WAN_SIZE[aspect];
  return {
    "37": { class_type: "UNETLoader", inputs: { unet_name: "wan2.2_ti2v_5B_fp16.safetensors", weight_dtype: "default" } },
    "38": { class_type: "CLIPLoader", inputs: { clip_name: "umt5_xxl_fp8_e4m3fn_scaled.safetensors", type: "wan", device: "default" } },
    "39": { class_type: "VAELoader", inputs: { vae_name: "wan2.2_vae.safetensors" } },
    "48": { class_type: "ModelSamplingSD3", inputs: { model: ["37", 0], shift: 8 } },
    "6": { class_type: "CLIPTextEncode", inputs: { clip: ["38", 0], text: prompt } },
    "7": { class_type: "CLIPTextEncode", inputs: { clip: ["38", 0], text: WAN_NEGATIVE } },
    ...(image ? { "56": { class_type: "LoadImage", inputs: { image } } } : {}),
    // The frame count must be a multiple of 4, plus 1.
    "55": { class_type: "Wan22ImageToVideoLatent", inputs: { vae: ["39", 0], width, height, length: clipSeconds("wan", seconds) * WAN_FPS + 1, batch_size: 1, ...(image ? { start_image: ["56", 0] } : {}) } },
    "3": { class_type: "KSampler", inputs: { model: ["48", 0], positive: ["6", 0], negative: ["7", 0], latent_image: ["55", 0], seed, steps: 20, cfg: 5, sampler_name: "uni_pc", scheduler: "simple", denoise: 1 } },
    "8": { class_type: "VAEDecode", inputs: { samples: ["3", 0], vae: ["39", 0] } },
    "57": { class_type: "CreateVideo", inputs: { images: ["8", 0], fps: WAN_FPS } },
    "58": { class_type: "SaveVideo", inputs: { video: ["57", 0], filename_prefix: "wigglewerk/ad", format: "auto", codec: "auto" } },
  };
}

/** The server downloads the key frame itself, so it refuses addresses that can point inside a private network. */
export function publicImageUrl(raw: string): URL {
  const u = new URL(raw);
  const host = u.hostname.toLowerCase();
  const isIp = /^[\d.]+$/.test(host) || host.includes(":");
  if (u.protocol !== "https:" || u.port || u.username || isIp || !host.includes(".") || /\.(local|internal|localhost|lan|home|corp)\.?$/.test(host)) {
    throw new Error("The key frame must be on a public https website.");
  }
  return u;
}

interface ComfyFile { filename?: string; subfolder?: string; type?: string }
interface ComfyHistory { status?: { status_str?: string }; outputs?: Record<string, Record<string, unknown>> }

const RUNWAY_RATIO: Record<Aspect, string> = { "9:16": "720:1280", "1:1": "960:960", "16:9": "1280:720" };

export class Engines {
  constructor(private env: EngineEnv, private fetcher: Fetch) {}

  status(): EngineStatus[] {
    return [
      { id: "wan", name: "Wan 2.2 (self-hosted)", paid: false, live: Boolean(this.env.COMFYUI_URL), note: this.env.COMFYUI_URL ? "Live: text or image to video on our ComfyUI server" : "Simulated: set COMFYUI_URL on the server" },
      { id: "runway", name: "Runway", paid: true, live: Boolean(this.env.RUNWAYML_API_SECRET), note: this.env.RUNWAYML_API_SECRET ? `Live: ${this.env.RUNWAY_MODEL || "gen4.5"} image to video` : "Simulated: set RUNWAYML_API_SECRET on the server" },
      { id: "higgsfield", name: "Higgsfield", paid: true, live: Boolean(this.env.HF_API_KEY_ID && this.env.HF_API_KEY_SECRET), note: this.env.HF_API_KEY_ID ? "Live: image to video" : "Simulated: set HF_API_KEY_ID and HF_API_KEY_SECRET on the server" },
    ];
  }

  isLive(id: EngineId) {
    return this.status().find((e) => e.id === id)!.live;
  }

  /** The paid engines that have a key. With none, every job runs on the free engine. */
  paidLive(): EngineId[] {
    return this.status().filter((e) => e.paid && e.live).map((e) => e.id);
  }

  /** ComfyUI has no sign-in of its own, so it must sit behind a proxy. COMFYUI_TOKEN goes to that proxy. */
  private comfy(path: string, init: RequestInit = {}): Promise<Response> {
    const auth: Record<string, string> = this.env.COMFYUI_TOKEN ? { Authorization: `Bearer ${this.env.COMFYUI_TOKEN}` } : {};
    return this.fetcher(`${this.env.COMFYUI_URL!.replace(/\/+$/, "")}${path}`, { ...init, headers: { ...(init.headers as Record<string, string>), ...auth } });
  }

  private keyFrames = new Map<string, Promise<string>>();

  /** One upload serves all the shots of a project. A failed upload is not kept, so the next job tries again. */
  private keyFrame(url: string, name: string): Promise<string> {
    let up = this.keyFrames.get(url);
    if (!up) {
      up = this.uploadKeyFrame(url, name);
      this.keyFrames.set(url, up);
      up.catch(() => this.keyFrames.delete(url));
    }
    return up;
  }

  /** Copies the key frame to the ComfyUI input folder and returns its name there. */
  private async uploadKeyFrame(url: string, name: string): Promise<string> {
    const res = await this.fetcher(publicImageUrl(url).href, { redirect: "error" });
    const type = res.headers.get("content-type") ?? "";
    if (!res.ok || !/^image\/(png|jpeg|webp)\b/.test(type)) throw new Error("The key frame is not a PNG, JPEG or WebP image.");
    if (Number(res.headers.get("content-length") ?? 0) > MAX_IMAGE_BYTES) throw new Error("The key frame is larger than 20 MB.");
    const blob = await res.blob();
    if (blob.size > MAX_IMAGE_BYTES) throw new Error("The key frame is larger than 20 MB.");
    const form = new FormData();
    form.append("image", blob, `${name}.${type.includes("png") ? "png" : type.includes("webp") ? "webp" : "jpg"}`);
    const up = await this.comfy("/upload/image", { method: "POST", body: form });
    const saved = (await up.json().catch(() => ({}))) as { name?: string; subfolder?: string };
    if (!up.ok || !saved.name) throw new Error(`ComfyUI upload HTTP ${up.status}`);
    return saved.subfolder ? `${saved.subfolder}/${saved.name}` : saved.name;
  }

  /** Starts one shot. Wan works from text or a key frame. The paid engines need a key and a key frame. */
  async submit(engine: EngineId, shot: Shot, brief: VideoBrief, simId: string, seed = 1): Promise<Job> {
    const base = { shot_id: shot.id, engine, output_url: null, error: null, polls: 0 };
    if (!this.isLive(engine) || (engine !== "wan" && !brief.key_frame_url)) return { ...base, mode: "simulated", job_id: simId, status: "queued" };
    try {
      if (engine === "wan") {
        const image = brief.key_frame_url ? await this.keyFrame(brief.key_frame_url, simId) : null;
        const res = await this.comfy("/prompt", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ prompt: wanGraph(shot.prompt.slice(0, 1000), brief.aspect, shot.seconds, seed, image) }),
        });
        const body = (await res.json().catch(() => ({}))) as { prompt_id?: string; error?: { message?: string } };
        if (!res.ok || !body.prompt_id) throw new Error(`ComfyUI: ${body.error?.message ?? `HTTP ${res.status}`}`);
        return { ...base, mode: "live", job_id: body.prompt_id, status: "queued" };
      }
      if (engine === "runway") {
        const res = await this.fetcher("https://api.dev.runwayml.com/v1/image_to_video", {
          method: "POST",
          headers: { Authorization: `Bearer ${this.env.RUNWAYML_API_SECRET}`, "X-Runway-Version": "2024-11-06", "Content-Type": "application/json" },
          body: JSON.stringify({ promptImage: brief.key_frame_url, promptText: shot.prompt.slice(0, 1000), model: this.env.RUNWAY_MODEL || "gen4.5", ratio: RUNWAY_RATIO[brief.aspect], duration: shot.seconds > 5 ? 10 : 5 }),
        });
        const body = (await res.json().catch(() => ({}))) as { id?: string; error?: string };
        if (!res.ok || !body.id) throw new Error(body.error ?? `Runway HTTP ${res.status}`);
        return { ...base, mode: "live", job_id: body.id, status: "queued" };
      }
      const path = this.env.HIGGSFIELD_I2V_PATH || "/higgsfield-ai/dop/standard";
      const res = await this.fetcher(`https://api.higgsfield.ai${path}`, {
        method: "POST",
        headers: { Authorization: `Key ${this.env.HF_API_KEY_ID}:${this.env.HF_API_KEY_SECRET}`, "Content-Type": "application/json" },
        body: JSON.stringify({ image_url: brief.key_frame_url, prompt: shot.prompt.slice(0, 1000), duration: shot.seconds > 5 ? 10 : 5 }),
      });
      const body = (await res.json().catch(() => ({}))) as { request_id?: string; detail?: string };
      if (!res.ok || !body.request_id) throw new Error(body.detail ?? `Higgsfield HTTP ${res.status}`);
      return { ...base, mode: "live", job_id: body.request_id, status: "queued" };
    } catch (e) {
      return { ...base, mode: "live", job_id: "", status: "failed", error: (e as Error).message };
    }
  }

  async poll(job: Job): Promise<void> {
    if (job.status === "succeeded" || job.status === "failed") return;
    job.polls += 1;
    if (job.mode === "simulated") {
      job.status = job.polls >= 2 ? "succeeded" : "running";
      return;
    }
    try {
      if (job.engine === "wan") {
        const res = await this.comfy(`/history/${encodeURIComponent(job.job_id)}`);
        if (!res.ok) throw new Error(`ComfyUI HTTP ${res.status}`);
        const h = ((await res.json()) as Record<string, ComfyHistory>)[job.job_id];
        job.error = null;
        if (!h) return void (job.status = "running");
        const file = Object.values(h.outputs ?? {}).flatMap((o) => Object.values(o)).flat().find((f): f is ComfyFile => /\.(mp4|webm|mov|mkv)$/i.test((f as ComfyFile | null)?.filename ?? ""));
        if (h.status?.status_str === "error" || !file) (job.status = "failed"), (job.error = "ComfyUI could not make this shot. See the ComfyUI log.");
        else {
          job.status = "succeeded";
          job.output_url = `${this.env.COMFYUI_URL!.replace(/\/+$/, "")}/view?${new URLSearchParams({ filename: file.filename!, subfolder: file.subfolder ?? "", type: file.type ?? "output" })}`;
        }
        return;
      }
      if (job.engine === "runway") {
        const res = await this.fetcher(`https://api.dev.runwayml.com/v1/tasks/${encodeURIComponent(job.job_id)}`, {
          headers: { Authorization: `Bearer ${this.env.RUNWAYML_API_SECRET}`, "X-Runway-Version": "2024-11-06" },
        });
        const b = (await res.json().catch(() => ({}))) as { status?: string; output?: string[]; failure?: string };
        if (b.status === "SUCCEEDED") (job.status = "succeeded"), (job.output_url = b.output?.[0] ?? null);
        else if (b.status === "FAILED" || b.status === "CANCELLED") (job.status = "failed"), (job.error = b.failure ?? "Runway task failed");
        else job.status = "running";
        return;
      }
      const res = await this.fetcher(`https://api.higgsfield.ai/requests/${encodeURIComponent(job.job_id)}/status`, {
        headers: { Authorization: `Key ${this.env.HF_API_KEY_ID}:${this.env.HF_API_KEY_SECRET}` },
      });
      const b = (await res.json().catch(() => ({}))) as { status?: string; video?: { url?: string } };
      if (b.status === "completed") (job.status = "succeeded"), (job.output_url = b.video?.url ?? null);
      else if (b.status && ["failed", "nsfw", "canceled"].includes(b.status)) (job.status = "failed"), (job.error = `Higgsfield: ${b.status}`);
      else job.status = "running";
    } catch (e) {
      job.error = (e as Error).message;
    }
  }
}

// ---------- brief -> script and storyboard ----------

const PLATFORM_SET = new Set<Platform>(["meta_reels", "meta_feed", "tiktok", "youtube_shorts"]);

export function validateBrief(raw: Record<string, unknown>, clientMarkets: string[]): VideoBrief {
  const s = (k: string) => String(raw[k] ?? "").trim();
  const errors: string[] = [];
  const platforms = (Array.isArray(raw.platforms) ? raw.platforms : []).map(String).filter((p): p is Platform => PLATFORM_SET.has(p as Platform));
  const markets = (Array.isArray(raw.markets) ? raw.markets : clientMarkets).map(String).filter((m) => clientMarkets.includes(m));
  const key = s("key_frame_url");
  if (!s("product")) errors.push("Say what the ad sells.");
  if (!s("audience")) errors.push("Say who the ad is for.");
  if (!platforms.length) errors.push("Pick at least 1 platform.");
  if (!markets.length) errors.push("Pick at least 1 of the client's markets.");
  if (key && !/^https:\/\/\S+$/.test(key)) errors.push("The key frame must be an https:// image URL.");
  if (errors.length) throw new ApiError(400, errors.join(" "));
  const objective = (["awareness", "consideration", "conversions"].includes(s("objective")) ? s("objective") : "conversions") as VideoBrief["objective"];
  return {
    title: s("title") || `${s("product")} AI ad`,
    product: s("product"), audience: s("audience"), objective, platforms,
    duration_s: Number(raw.duration_s) === 30 ? 30 : 15,
    aspect: (["9:16", "1:1", "16:9"].includes(s("aspect")) ? s("aspect") : "9:16") as Aspect,
    markets, offer: s("offer"), cta: s("cta") || "Shop now", style: s("style") || "bright, natural light, premium",
    key_frame_url: key || null,
    uses_real_likeness: raw.uses_real_likeness === true,
    likeness_consent_ref: s("likeness_consent_ref") || null,
  };
}

export function storyboard(b: VideoBrief, tone: string): { script: VideoProject["script"]; shots: Shot[] } {
  const hook = b.objective === "awareness" ? `Meet ${b.product}.` : b.objective === "consideration" ? `Why ${b.audience.split(/[,.]/)[0].toLowerCase()} switch to ${b.product}.` : `${b.offer || b.product}: ${b.cta.toLowerCase()} today.`;
  const beats: Array<[string, string, string]> = [
    [`Close-up hero shot of ${b.product}, ${b.style}`, "slow push-in", hook],
    [`A customer from the audience (${b.audience}) uses ${b.product} in a real setting`, "handheld follow", "Made for you"],
    [`Detail shot that shows the main benefit of ${b.product}`, "macro orbit", "The difference you can see"],
    [`End card: ${b.product} with the offer ${b.offer || ""}`.trim(), "locked-off", b.cta],
  ];
  if (b.duration_s === 30) {
    beats.splice(2, 0, [`Before and after moment with ${b.product}`, "match cut", "Before. After."], [`Social proof: reviews and ratings on screen next to ${b.product}`, "slow pan", "Loved by customers"]);
  }
  const each = Math.round((b.duration_s / beats.length) * 10) / 10;
  const shots = beats.map(([visual, camera, text], i): Shot => {
    return {
      id: `s${i + 1}`, n: i + 1, seconds: each, visual, camera, on_screen_text: text, engine: "wan",
      prompt: `${visual}. Camera: ${camera}. ${b.aspect} vertical-safe framing, ${b.style}. Tone: ${tone || "on brand"}. No text in the image, no logos other than the product, no real person's likeness.`,
    };
  });
  return {
    script: { hook, voiceover: beats.map((x) => x[2]), cta: b.cta },
    shots,
  };
}

export function runChecks(b: VideoBrief): VideoProject["checks"] {
  const findings: Finding[] = [];
  if (b.uses_real_likeness && !b.likeness_consent_ref) {
    findings.push({ rule: "G8-LIKENESS-CONSENT", severity: "block", message: "This ad uses a real person's face or voice. Add the written consent reference before generation." });
  }
  if (b.uses_real_likeness && b.likeness_consent_ref) {
    findings.push({ rule: "G8-LIKENESS-CONSENT", severity: "info", message: `Consent on file: ${b.likeness_consent_ref}. Keep it with the export.` });
  }
  if (/\d+\s?%|clinically|guarantee|best|no\.?\s?1|number one|cure/i.test(`${b.offer} ${b.product}`)) {
    findings.push({ rule: "G-CLAIM-APPROVED", severity: "warn", message: "The offer or product line has a claim. It needs proof and a claim approval before the ad goes live." });
  }
  const ai_labels: Array<{ platform: string; label: string }> = b.platforms.map((p) => ({ platform: PLATFORM_LABELS[p].name, label: PLATFORM_LABELS[p].ai_label }));
  for (const m of b.markets) {
    const r = complianceFor(m);
    if (marketGroupOf(m) === "EU" || r?.laws.some((l) => l.startsWith("EU AI Act"))) {
      if (!findings.some((f) => f.rule === "EU-AI-LABEL")) findings.push({ rule: "EU-AI-LABEL", severity: "info", message: "EU AI Act Art. 50: say in the ad that the video is AI-generated." });
    }
    if (r?.disclosure_labels.length) ai_labels.push({ platform: `Market ${m}`, label: `Paid ad label: ${r.disclosure_labels[0]}` });
  }
  findings.push({ rule: "VIDEO-AI-LABEL", severity: "info", message: "Realistic AI video: turn on each platform's AI label when it is published." });
  const outcome = findings.some((f) => f.severity === "block") ? "block" : findings.some((f) => f.severity === "warn") ? "warn" : "pass";
  return { outcome, findings, ai_labels };
}

// ---------- posters for the variant cards (no network needed) ----------

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

export function poster(label: string, aspect: Aspect, text: string, hue: number): string {
  const [w, h] = aspect === "9:16" ? [180, 320] : aspect === "1:1" ? [240, 240] : [320, 180];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${hue},60%,38%)"/><stop offset="1" stop-color="hsl(${(hue + 50) % 360},65%,18%)"/></linearGradient></defs><rect width="${w}" height="${h}" fill="url(#g)"/><circle cx="${w / 2}" cy="${h / 2}" r="22" fill="rgba(255,255,255,.18)"/><path d="M${w / 2 - 7} ${h / 2 - 11}l18 11-18 11z" fill="#fff"/><text x="12" y="24" fill="#fff" font-family="Fira Sans,Arial,sans-serif" font-size="13" font-weight="700">${esc(label)}</text><text x="12" y="${h - 30}" fill="#fff" font-family="Fira Sans,Arial,sans-serif" font-size="12">${esc(text.slice(0, 34))}</text><text x="12" y="${h - 12}" fill="rgba(255,255,255,.75)" font-family="Fira Sans,Arial,sans-serif" font-size="10">AI-generated · preview</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
