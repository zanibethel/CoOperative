import test from "node:test";
import assert from "node:assert/strict";
import { fetchOpenRouterTextQuote, readOpenRouterGenerationCost } from "../lib/billing/openrouter-cost-evidence.ts";

const now = Date.parse("2026-12-07T15:00:00Z");
const quote = { model: "openai/gpt-4.1-mini", approvedEndpointTag: "openai",
  maximumInputTokens: 100, maximumOutputTokens: 100, minimumMarginBps: 2000, approvedBudgetMicrousd: 1000n };
const endpoint = { tag: "openai", model_id: quote.model, provider_name: "OpenAI", status: 0,
  context_length: 8000, max_prompt_tokens: 7000, max_completion_tokens: 1000,
  pricing: { prompt: "0.0000004", completion: "0.0000016", input_cache_read: "0.0000001",
    web_search: "0.01", discount: 0 } };
const gen = { id: "gen-example-1", model: quote.model, providerName: endpoint.provider_name,
  startedAt: new Date(now - 6000).toISOString() };
const generation = { id: gen.id, model: gen.model, provider_name: gen.providerName,
  created_at: new Date(now - 4000).toISOString(), is_byok: false, api_type: "completions",
  cancelled: false, total_cost: 0.00000101, upstream_inference_cost: 0.5, usage: 0.4 };
const fixture = ({ data, status = 200, date = new Date(now - 2000).toUTCString(), age, observe } = {}) => ({
  now: () => now,
  fetcher: async (url, init) => {
    observe?.(url, init);
    return new Response(JSON.stringify({data}), { status, headers: {
      ...(date === null ? {} : { Date: date }), ...(age === undefined ? {} : { Age: age }),
    }});
  },
});
const priceFixture = (endpoints, opts) => fixture({ data: { id: quote.model, endpoints, architecture: { input_modalities: ["text"], output_modalities: ["text"] } }, ...opts });

test("fresh exact endpoint quote accounts for cache use and rounds upward before applying margin", async () => {
  let reads = 0;
  const result = await fetchOpenRouterTextQuote(quote, priceFixture([
    { ...endpoint, tag: "other", pricing: { ...endpoint.pricing, prompt: "0.01" } }, endpoint,
  ], { observe(url, init) {
    reads++;
    assert.equal(url.href, "https://openrouter.ai/api/v1/models/openai/gpt-4.1-mini/endpoints");
    assert.equal(init.method, "GET");
    assert.equal(init.cache, "no-store");
    assert.equal(init.redirect, "error");
    assert.equal(init.headers.Authorization, undefined);
  }}));
  assert.equal(reads, 1);
  assert.equal(result.priceVerifiedAt, "2026-12-07T14:59:58.000Z");
  assert.equal(result.providerCeilingMicrousd, "210");
  assert.equal(result.chargeCeilingMicrousd, "263");
  assert.equal(result.endpointTag, "openai");
  assert.equal((await fetchOpenRouterTextQuote(quote, priceFixture([{ ...endpoint, pricing: {
    ...endpoint.pricing, request: "0.0000000001", input_cache_write: "0.0000000001",
  }}]))).providerCeilingMicrousd, "211");
});
test("a new execution quote reads a changed endpoint price instead of a cached rate", async () => {
  const a = await fetchOpenRouterTextQuote(quote, priceFixture([endpoint]));
  const b = await fetchOpenRouterTextQuote(quote, priceFixture([{ ...endpoint,
    pricing: { ...endpoint.pricing, completion: "0.0000032" } }]));
  assert.equal(a.chargeCeilingMicrousd, "263");
  assert.equal(b.chargeCeilingMicrousd, "463");
  await assert.rejects(fetchOpenRouterTextQuote(quote, fixture({data:{
    id: quote.model, endpoints:[endpoint], architecture:{input_modalities:["audio"],output_modalities:["text"]},
  }})), /unsupported text modality/);
});
test("no budget overshoot, stale response, missing identity, ambiguous endpoint or unsupported price", async () => {
  await assert.rejects(fetchOpenRouterTextQuote({...quote, approvedBudgetMicrousd: 262n}, priceFixture([endpoint])), /budget/);
  await assert.rejects(fetchOpenRouterTextQuote({...quote, maximumOutputTokens: 1001}, priceFixture([endpoint])), /token limits/);
  for (const options of [{age:"61"}, {date:null}, {date:"bad"}, {age:"bad"}, {date:new Date(now-60_100).toUTCString()}]) {
    await assert.rejects(fetchOpenRouterTextQuote(quote, priceFixture([endpoint], options)), /stale|freshness/);
  }
  for (const list of [[endpoint,endpoint], [{...endpoint,model_id:"other/model"}],
    [{...endpoint,tag:"exact/backend"}],[{...endpoint,status:-1}]]) {
    await assert.rejects(fetchOpenRouterTextQuote(quote, priceFixture(list)), /unverified/);
  }
  for (const pricing of [{...endpoint.pricing,surcharge:"0.01"}, {...endpoint.pricing,prompt:""},
    {...endpoint.pricing,completion:"-0.1"}, {...endpoint.pricing,internal_reasoning:"0.00001"}]) {
    await assert.rejects(fetchOpenRouterTextQuote(quote, priceFixture([{...endpoint,pricing}])), /cost|pricing|reasoning/);
  }
});
test("generation evidence is provider-reported billed amount, not usage cost or upstream estimate", async () => {
  const result = await readOpenRouterGenerationCost({ platformApiKey:"fixture",generation:gen },
    fixture({data:generation,observe(url,init) {
      assert.equal(url.href,"https://openrouter.ai/api/v1/generation?id=gen-example-1");
      assert.equal(init.headers.Authorization,"Bearer fixture");
      assert.equal(init.redirect,"error");
      assert.equal(init.method,"GET");
    }}));
  assert.deepEqual(result, { status: "reported", evidenceRef: "openrouter:generation:gen-example-1", providerCostMicrousd: "2" });
});
test("an empty, cancelled or foreign generation never becomes settlement evidence", async () => {
  const read = (f) => readOpenRouterGenerationCost({platformApiKey:"fixture",generation:gen},f);
  assert.deepEqual(await read(fixture({status:404})), {status:"pending"});
  assert.deepEqual(await read(fixture({data:{...generation,total_cost:null}})), {status:"pending"});
  assert.deepEqual(await read(fixture({data:{...generation,cancelled:true}})), {status:"review"});
  for (const patch of [{id:"gen-foreign"},{model:"other/model"},{provider_name:"Azure"},{is_byok:true},
    {api_type:"images"},{created_at:new Date(now-20_000).toISOString()},{total_cost:-1}]) {
    await assert.rejects(read(fixture({data:{...generation,...patch}})), /match|decimal/);
  }
  await assert.rejects(read(fixture({status:503})), /unavailable/);
});
