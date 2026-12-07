// Draft-only, read-only provider adapter. Not used by an application route.
const api = "https://openrouter.ai/api/v1";
const maxQuoteAgeMs = 60_000;
const denominator = BigInt(10) ** BigInt(18);
const zero = BigInt(0);
const maxDatabaseAmount = BigInt("9223372036854775807");
const exactModel = /^[a-z0-9][a-z0-9._-]*\/[a-z0-9][a-z0-9._-]*$/;
const endpointTag = /^[a-z0-9][a-z0-9-]*(?:\/[a-z0-9][a-z0-9-]*)?$/;
const generationId = /^gen-[a-zA-Z0-9-]{1,150}$/;

const rates = new Set(["prompt", "completion", "request", "input_cache_read", "input_cache_write"]);
// These catalog dimensions are not present in the proposed text-only, tools-off scope.
// A dispatch integration must enforce that scope before reusing this quote.
const excludedDimensions = new Set(["image", "image_output", "audio", "audio_output", "web_search", "internal_reasoning", "discount"]);

type RecordValue = Record<string, unknown>;
type ReadOptions = { fetcher?: typeof fetch; now?: () => number };
function object(value: unknown): RecordValue | undefined {
  return value && typeof value === "object" && !Array.isArray(value) ? value as RecordValue : undefined;
}
function scale(value: unknown): bigint {
  if (typeof value !== "string" && (typeof value !== "number" || !Number.isFinite(value))) {
    throw new Error("Provider cost is not an exact nonnegative decimal.");
  }
  const match = /^(\d{1,9})(?:\.(\d{1,18}))?(?:e([+-]?\d{1,2}))?$/i.exec(String(value));
  if (!match) throw new Error("Provider cost is not an exact nonnegative decimal.");
  const fractional = match[2] ?? "";
  const shift = 18 - fractional.length + Number(match[3] ?? "0");
  if (shift < 0 || shift > 24) throw new Error("Provider cost precision is unsupported.");
  return BigInt(match[1] + fractional) * (BigInt(10) ** BigInt(shift));
}
function ceilDivide(n: bigint, d: bigint) {
  return (n + d - BigInt(1)) / d;
}
function checkedAmount(value: bigint) {
  if (value > maxDatabaseAmount || value < zero) throw new Error("Provider cost is outside ledger limits.");
  return value.toString();
}
const microusd = (value: bigint) => ceilDivide(value * BigInt(1_000_000), denominator);
function tokenBound(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0;
}
function responseTime(headers: Headers, now: number) {
  const date = Date.parse(headers.get("date") ?? "");
  const age = headers.get("age");
  if (!Number.isFinite(now) || !Number.isFinite(date) || date > now + 5_000 ||
      (age !== null && !/^\d{1,8}$/.test(age))) {
    throw new Error("Provider quote freshness could not be verified.");
  }
  const verified = Math.min(now, date, now - Number(age ?? 0) * 1000);
  if (now - verified >= maxQuoteAgeMs) throw new Error("Provider pricing response is stale.");
  return new Date(verified).toISOString();
}
async function providerGet(url: URL, options: ReadOptions, apiKey?: string) {
  // Fixed origin and API path, read only, never follow redirects with a credential.
  return (options.fetcher ?? fetch)(url, {
    method: "GET", cache: "no-store", redirect: "error",
    headers: { Accept: "application/json", ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}) },
    signal: AbortSignal.timeout(5_000),
  });
}

export async function fetchOpenRouterTextQuote(input: {
  model: string;
  approvedEndpointTag: string;
  maximumInputTokens: number;
  maximumOutputTokens: number;
  minimumMarginBps: number;
  approvedBudgetMicrousd: bigint;
}, options: ReadOptions = {}) {
  const { model, approvedEndpointTag, maximumInputTokens, maximumOutputTokens, minimumMarginBps, approvedBudgetMicrousd } = input;
  if (!exactModel.test(model) || !endpointTag.test(approvedEndpointTag) ||
      !tokenBound(maximumInputTokens) || !tokenBound(maximumOutputTokens) ||
      !Number.isInteger(minimumMarginBps) || minimumMarginBps < 0 || minimumMarginBps >= 10_000 ||
      typeof approvedBudgetMicrousd !== "bigint" || approvedBudgetMicrousd <= zero ||
      approvedBudgetMicrousd > maxDatabaseAmount) throw new Error("Invalid guarded text quote inputs.");

  const url = new URL(`${api}/models/${model}/endpoints`);
  const response = await providerGet(url, options);
  if (!response.ok) throw new Error("OpenRouter endpoint pricing is unavailable.");
  const data = object(object(await response.json())?.data);
  const priceVerifiedAt = responseTime(response.headers, (options.now ?? Date.now)());
  const architecture = object(data?.architecture);
  if (data?.id !== model || !Array.isArray(data.endpoints) ||
      !Array.isArray(architecture?.input_modalities) || !architecture.input_modalities.includes("text") ||
      !Array.isArray(architecture.output_modalities) || !architecture.output_modalities.includes("text")) {
    throw new Error("OpenRouter returned a different model or unsupported text modality.");
  }
  const endpoints = data.endpoints.map(object).filter(e => e?.tag === approvedEndpointTag);
  const endpoint = endpoints[0];
  const providerName = endpoint?.provider_name;
  const pricing = object(endpoint?.pricing);
  const context = endpoint?.context_length;
  const inputLimit = endpoint?.max_prompt_tokens ?? context;
  const outputLimit = endpoint?.max_completion_tokens;
  if (endpoints.length !== 1 || endpoint?.status !== 0 || endpoint?.model_id !== model ||
      typeof providerName !== "string" || !providerName.trim() || !pricing ||
      !tokenBound(context) || !tokenBound(inputLimit) || !tokenBound(outputLimit) ||
      maximumInputTokens > inputLimit || maximumOutputTokens > outputLimit ||
      maximumInputTokens + maximumOutputTokens > context) throw new Error("OpenRouter endpoint is unverified or cannot meet token limits.");

  for (const [key, value] of Object.entries(pricing)) {
    if (!rates.has(key) && !excludedDimensions.has(key)) throw new Error("OpenRouter has an unsupported pricing dimension.");
    // Reasoning may be charged without optional equipment; refuse a distinct nonzero rate.
    if (key === "internal_reasoning" && scale(value) !== zero) {
      throw new Error("OpenRouter endpoint has separate reasoning charges.");
    }
  }
  // Charge for the full input plus cache read/write upper bounds; never assume a discount.
  const inputRate = scale(pricing.prompt) + scale(pricing.input_cache_read ?? "0") + scale(pricing.input_cache_write ?? "0");
  const outputRate = scale(pricing.completion);
  const requestRate = scale(pricing.request ?? "0");
  const providerCeiling = microusd(
    inputRate * BigInt(maximumInputTokens) + outputRate * BigInt(maximumOutputTokens) + requestRate
  );
  const chargeCeiling = ceilDivide(providerCeiling * BigInt(10_000), BigInt(10_000 - minimumMarginBps));
  if (chargeCeiling === zero || chargeCeiling > approvedBudgetMicrousd) throw new Error("Provider quote is not eligible for the approved paid budget.");
  return {
    provider: "openrouter" as const, model, endpointTag: approvedEndpointTag, providerName,
    priceSource: `${url.href}#${approvedEndpointTag}`, priceVerifiedAt, minimumMarginBps,
    providerCeilingMicrousd: checkedAmount(providerCeiling), chargeCeilingMicrousd: checkedAmount(chargeCeiling),
  };
}

export async function readOpenRouterGenerationCost(input: {
  platformApiKey: string;
  // From a committed execution binding, never from the caller's payload.
  generation: { id: string; model: string; providerName: string; startedAt: string };
}, options: ReadOptions = {}) {
  const { platformApiKey, generation } = input;
  const now = options.now ?? Date.now;
  const start = Date.parse(generation.startedAt);
  if (!platformApiKey.trim() || !generationId.test(generation.id) || !exactModel.test(generation.model) ||
      !generation.providerName.trim() || !Number.isFinite(start) || start > now()) throw new Error("Invalid OpenRouter execution binding.");
  const url = new URL(`${api}/generation`);
  url.searchParams.set("id", generation.id);
  const response = await providerGet(url, options, platformApiKey);
  if (response.status === 404) return { status: "pending" as const };
  if (!response.ok) throw new Error("OpenRouter generation billing data is unavailable.");
  const data = object(object(await response.json())?.data);
  if (!data || data.id !== generation.id || data.model !== generation.model ||
      data.provider_name !== generation.providerName || data.is_byok !== false || data.api_type !== "completions") {
    throw new Error("OpenRouter generation did not match the funded execution.");
  }
  const created = Date.parse(typeof data.created_at === "string" ? data.created_at : "");
  if (!Number.isFinite(created) || created < start - 5_000 || created > now() + 5_000) {
    throw new Error("OpenRouter generation timestamp did not match the funded execution.");
  }
  if (data.cancelled !== false) return { status: "review" as const };
  if (data.total_cost === null || data.total_cost === undefined) return { status: "pending" as const };
  return {
    status: "reported" as const, evidenceRef: `openrouter:generation:${generation.id}`,
    providerCostMicrousd: checkedAmount(microusd(scale(data.total_cost))),
  };
}
