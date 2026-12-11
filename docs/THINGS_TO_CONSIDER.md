# Things to Consider — CoOperative

## November 23, 2026 — Existing execution-cost, registry, and Unison health considerations

**Status:** Execution-time billing safeguards Recommend / verification pending; new route Evaluate; worker connectivity Evaluate. **Last reviewed:** 2026-11-25.

**Evidence:** Connected registry scan `98895ffe-35d0-4438-bdc8-056bbc3b7356` completed 13:01 UTC: **689 discovered (+4 versus Nov 22), 1 new, 14 changed, 0 newly missing**. Discovery count delta is not the same as new-route event count. No actual provider invoice, routing benchmark, or verified production margin test was obtained. Six Unison nodes are registered; latest stored heartbeat remains **2026-10-15 05:42 UTC**. Reuters Nov 23 reports a sharp AI-equity rebound after Nvidia leadership news, but share-price movements are not evidence of inference-price changes. TLDR Nov 23 full editions were not independently retrievable. Sources: connected Supabase scan; https://www.reuters.com/commentary/reuters-open-interest/global-markets-view-usa-2026-11-23/ .

**Possible solution / recommendation:** Compare route-level changes with provider-native pricing and actual billed receipts; verify execution-time maximum-cost reservation, minimum margin, retries/fallback and reconciliation in capped nonproduction tests. Read-only verify worker heartbeats, task claims and OS patch state before assigning workloads. No provider promotion, routing/pricing, credentials, security policy or deployment change without approval.


**2026-11-24 evidence (last reviewed):** Scan `017b4284-e19e-43d1-8476-a5d555188244` completed 13:01 UTC: 685 discovered (-4), 0 new, 20 changed, 4 missing; 613 scored routes. Six registered workers, latest heartbeat Oct 15 05:42 UTC. Billing and worker statuses unchanged; verify missing fallback routes and bounded actual-cost receipts. OpenAI/Cisco Shirudo (Nov 23, https://openai.com/index/introducing-shirudo/) adds an Evaluate-only Linux runtime mitigation candidate under existing runtime security consideration: signed eBPF shields, operator approval, controlled test evidence only. Consider disposable Linux VM evaluation, compatibility, privilege, rollback and overhead; not a patch substitute or applicable by default to managed hosting/Mac/Windows/Android. No production changes.

**2026-11-25 evidence (last reviewed):** Scan `15c84d88-056f-4cc1-bf6f-3404f1c9aa72` completed 13:01 UTC: 682 discovered (-3), 3 new, 20 updated, 6 missing; 2,449 task-score rows. New OpenRouter Solar Mini 4.5, Solar Pro 4 Contributor and MiMo v2.6 Flash MOPD; missing Mistral Medium 3/3.1, MiMo v2.5, Dots 3 Note free and Kling v3 pro/std. Pricing metadata changed on DeepSeek/Qwen/GLM and others. Billing Recommend / verification pending; routes Evaluate only. Six registered workers, latest heartbeat Oct 15 unchanged. Verify fallback and provider-native terms with capped receipts; no production changes.

## November 22, 2026 — Existing execution-time billing and Unison health considerations

**Status:** Billing controls Recommend / production verification pending; registry changes Evaluate; worker health Evaluate. **Last reviewed:** 2026-11-22.

**Evidence:** Connected registry scan `358fcff2-41c6-400f-9cb3-f42cf050dbfa` completed 13:01 UTC: **685 discovered (unchanged), 0 new, 15 changed, 0 newly missing**. Metadata changes are not execution invoices. Six Unison nodes registered; latest stored heartbeat 2026-10-15. TLDR AI Nov 20 highlights tool retrieval and Stripe agent evaluations (https://tldr.tech/ai/archives); neither proves safe delegated permissions or payment integration.

**Possible solution / recommendation:** Validate changed prices against provider-native terms and capped receipts, with maximum-cost reservation, minimum-margin enforcement, fallback and actual-cost reconciliation. Audit worker heartbeats and task claims read-only; keep tool discovery separate from user authorization. No routing, billing, security-policy, production or permission changes without approval.


## November 21, 2026 — Existing registry/billing and worker-health considerations

**Status:** Execution-time billing Recommend / production verification pending; route changes Evaluate; Unison worker connectivity Evaluate. **Last reviewed:** 2026-11-21.

**Evidence:** Connected scan `bca674f6-fd9a-45fa-9def-354eca23b3b0` completed 13:01 UTC: **685 discovered (-5 vs Nov 20), 2 new, 24 changed, 7 newly missing**. This is metadata, not execution or billing proof. Six registered Unison nodes; newest stored heartbeat 2026-10-15. TLDR AI Nov 20 discusses Gemini tool retrieval, isolated Mac computer use and agent evaluation; claims require provider-native confirmation (https://signup.tldr.tech/ai/2026-11-20).

**Possible solution / recommendation:** Validate missing/fallback routes, execution-time provider pricing, maximum-cost reservation, minimum-margin enforcement and actual-cost reconciliation with capped receipts; read-only worker heartbeat/claim audit. Assess tool retrieval with scoped authorization, never autonomous payment or permission expansion. No production changes without approval.


## November 20, 2026 — Registry pricing/fallback and Unison worker evidence

**Status:** Execution-time billing controls **Recommend / production verification pending**; new route **Evaluate**; worker health **Evaluate**. **Last reviewed:** 2026-11-20.

**Evidence:** Connected scan `f5fc3754-4cc9-426e-819e-270a028b0c69` completed 13:01 UTC: **690 discovered (-3), 1 new, 36 changed, 4 newly missing** versus Nov 19 (693/2/15/0). New: `mistralai/pixtral-large-2502`; missing: North Mini Code free, Inkling 2 Small free, Grok Build 0.1 and Llama 3.2 1B Instruct. Discovery is not an execution/billing receipt. `unison_nodes` has 6 records but newest `last_seen_at` is Oct 15; worker health is not established. TLDR AI Nov 19 highlights Gemini 4 Neon, but vendor pricing/benchmark claims need primary verification (https://ai.tldr.tech/p/2026-11-19-tldr-ai).

**Possible solution / recommendation:** Reconcile affected routes against official provider pricing and availability; run capped execution-time price/reservation/margin/retry/fallback/actual-cost tests, plus read-only worker-heartbeat and task-claim verification. No model promotion, permissions, routing, pricing, policy or deployment changes without approval.


Living backlog of external findings, possible upgrades, and solution ideas that may improve CoOperative.

These are **not approved implementation tasks**. Each item should be re-validated against the current codebase, current provider/docs state, cost, security, and product goals before implementation. Move an item forward only after explicit user approval.

Last reviewed: 2026-12-05


## November 19, 2026 — Gemini 4 Neon and execution-price drift (existing considerations)

**Status:** Recommend (existing execution-time billing safeguards, approval gated); Evaluate (new route)  
**Last reviewed:** 2026-11-19

**Evidence:** Connected model scan completed 2026-11-19 13:01 UTC: **693 discovered (+2), 2 new, 15 updated, 0 newly missing**. New OpenRouter routes are `google/gemini-4-neon` and its batch variant. All 15 updates include pricing-field changes (DeepSeek, Kimi, Qwen, GLM, image/video providers). Registry metadata is not a verified provider charge. November 19 reporting also highlights new AI-enabled cybersecurity demand (https://www.reuters.com/legal/litigation/palo-altos-raised-sales-forecast-powers-cybersecurity-stock-rally-2026-11-19/).

**Possible solution / recommendation:** Continue authoritative execution-time pricing, maximum-cost reservation, margin enforcement and actual-cost reconciliation. Compare Neon coding/tool results with current routes using capped, isolated tests and verified billing receipts; evaluate agent authorization and credential isolation against existing controls. Do not promote routes, expand permissions, or change production pricing without approval.


## November 13, 2026 — Registry pricing and new candidate routes

**Status:** Recommend (existing execution-time billing protections); Evaluate (new routes)  
**Last reviewed:** 2026-11-13

**Evidence:** Connected registry scan completed 2026-11-13 13:01 UTC: **680 discovered (+5), 5 new, 25 updated, 0 newly missing**. New routes include Gemini 4 Hydrogen (standard/batch), Inkling 2 Small, Seedream 5.5, and Particle 1 free. Existing Ripple, Kimi, and DeepSeek routes have pricing-field changes. These are registry observations, not validated execution costs or capabilities. Reuters Nov 13 reports Cerebras raised its outlook, but that does not validate any specific inference route (https://www.reuters.com/technology/cerebras-shares-surge-profit-surprise-forecast-raise-ease-ai-spending-worries-2026-11-13/).

**Possible solution / recommendation:** Keep execution-time authoritative pricing, maximum-cost reservation, margin floor, and actual-cost reconciliation as the existing approval-gated priority. Compare changed route pricing and benchmark newly discovered routes in capped nonproduction tests; do not promote routes or change prices automatically.

## November 9, 2026 — Registry cost drift (existing billing/registry considerations)

**Status:** Recommend (billing controls, approval gated); Evaluate (route changes)  
**Last reviewed:** 2026-11-09

**Evidence:** Connected `ai_model_scan_runs` completed 2026-11-09 13:01 UTC: 667 discovered, 0 new, 20 changed, 0 newly missing. Nineteen changes include pricing fields (DeepSeek V4 Pro/Flash, GPT-OSS 120B/20B, GLM, Qwen and other routes); registry snapshots are not provider invoices. Reuters Nov 9 reports continued AI infrastructure volatility and concern over returns on AI capital expenditure (https://www.reuters.com/business/citigroup-downgrades-us-equities-neutral-ai-concerns-2026-11-09/).

**Possible solution / recommendation:** Reconcile price-delta evidence against provider-native quotes and billed usage; continue existing draft PR #193's execution-time quote, maximum-cost reservation, minimum-margin enforcement, and actual-cost reconciliation tests. No automatic route promotion or paid fallback, pricing change, or deployment. Keep existing registry and billing entries as the canonical implementation considerations.


## November 10, 2026 — Registry contraction, routing benchmark and agent security

**Status:** Recommend (existing billing protection, approval gated); Evaluate (routing benchmark and agent-security verification)  
**Last reviewed:** 2026-11-10

**Evidence:** Connected registry scan completed 2026-11-10 13:01 UTC: **652 routes, 6 new, 64 changed, 2 newly missing** (prior day 667/0/20/0). The route total fell 15; catalog metadata alone does not establish provider invoices or permanent delistings. OpenRouter's Nov 6 official Auto/Auto Code router announcement claims up to 4× benchmark improvement and faster routing; vendor-reported, not a CoOperative benchmark (https://openrouter.ai/blog/auto-and-auto-code-routers/). Uber's Nov 6 engineering report describes tool-boundary intent checks, prompt provenance and shadow replay (https://www.uber.com/gb/en/blog/securing-ai-agents/).

**Possible solution / recommendation:** Preserve the existing billing and deterministic authorization considerations. Verify registry deltas against provider-native prices and available fallback models; complete draft PR #193 quote/reserve/margin/actual-cost tests before any paid routing changes. Evaluate OpenRouter Auto Code only in bounded shadow comparisons of correctness, total billed cost, latency and policy compliance. Evaluate tool-intent provenance/replay on privileged agent actions without granting new permissions. No production routing, pricing or security-policy changes.


## Status key

- **Consider** — useful signal; needs research.
- **Evaluate** — worth benchmarking or prototyping.
- **Recommend** — current evidence supports implementation; still requires approval.
- **Approved** — user explicitly approved implementation.
- **Implemented** — landed and verified.
- **Rejected / Superseded** — intentionally not pursuing.

---

## 1. Prime Inference as an additional open-model provider

**Status:** Evaluate  
**Added:** 2026-10-05  
**Source:** Prime Intellect / TLDR AI

### Finding
Prime Inference advertises an OpenAI-compatible inference surface for open models with provider/data-center failover, usage tracking, and structured tool-call/schema support.

### Why it may matter
This maps closely to CoOperative's provider abstraction and fallback goals:
- replaceable providers underneath the CoOperative experience;
- cheapest-capable routing;
- failover instead of hard failure;
- structured tool calls;
- measurable cost/reliability data.

### Possible solution
Add Prime Inference only as a **candidate provider adapter** behind the existing routing contract. Do not make it a default route until measured.

### Recommended evaluation
Benchmark against current free/community/paid routes using the same eval set:
1. tool-call correctness and schema compliance;
2. refusal behavior by request category;
3. latency and timeout rate;
4. failover behavior;
5. model availability;
6. effective cost per successful task;
7. output quality by CoOperative agent role.

### Recommendation
Prototype behind a feature flag and keep it outside production routing until it beats or usefully complements an existing route.

Reference: https://www.primeintellect.ai/blog/prime-inference

---

## 2. Whistle for local/on-device speech-to-text

**Status:** Evaluate  
**Added:** 2026-10-05  
**Source:** Cactus / TLDR AI; NVIDIA Nemotron (2026-10-28)

### Finding
Whistle is presented as a very small on-device speech-to-text model designed to run on CPU and support multiple languages.

### Why it may matter
CoOperativeLocalAI needs voice without making every utterance dependent on a paid cloud speech API. A local STT layer could improve:
- privacy;
- offline/local capability;
- latency on supported hardware;
- marginal cost;
- phone-to-PC local AI workflows.

### Possible solution
Create a local speech adapter for CoOperativeLocalAI with:
`microphone/audio -> local STT -> normalized text -> existing CoOperative chat/tool pipeline`.

Keep cloud speech as an optional fallback when local quality is insufficient.

### Recommended evaluation
Test on the Mac and Windows node hardware for:
- real-time factor;
- CPU/RAM use;
- microphone noise tolerance;
- punctuation;
- names/domain vocabulary;
- English/Spanish quality;
- command/tool-input accuracy.

### Recommendation
This is a high-value prototype candidate because the integration can remain modular and reversible.

**2026-10-30 evidence:** NVIDIA's open-weight Nemotron 3.5 Transcribe (Oct 28) adds 40-language, speaker-attributed, instruction-selectable transcription and up-to-one-hour audio, but its 30B-total/~4.3B-active speech architecture and GPU-oriented benchmarks are not proof it fits the existing CPU/Mac/Galaxy nodes. Compare hosted transcription or a separately provisioned GPU worker against Whistle/local STT on representative creator audio, cost per accurate minute, privacy and latency; do not install/promote automatically. Source: https://research.nvidia.com/labs/nemotron/NVIDIA-Nemotron-3.5-Transcribe/ .

Reference: https://cactuscompute.com/blog/whistle

---

## 3. Hard AI budget caps with graceful fallback

**Current intelligence review:** 2026-12-11 — Recommend / draft PR #193 incomplete. Dec 11 scan: 27 pricing-field updates among 31 changed routes; registry metadata is not a live quote. PR #193 remains open, draft, unmerged and reports no paid-path wiring, authoritative pricing adapter or atomic reservation. Verify bounded retries, margin and invoice reconciliation before release.

**Current review (2026-12-03):** Dec 3 scan: 677 routes, 6 new, 32 updated, 4 missing; 18 existing routes with pricing-field changes (58 update events Dec 1–3). Native quote refresh, atomic maximum-cost reservation, task-wide retry caps, margin and reconciliation remain recommended; verify production implementation. Scan ccac1245-121c-4bd0-badd-19b5c733a8ff.

**Status:** Recommend / draft PR #193 incomplete  
**Added:** 2026-10-05  
**Last reviewed:** 2026-12-11  
**Source:** industry discussion / current CoOperative cost-control direction

### Finding
Soft warnings are not enough for an orchestration product that may fan one user request into several provider calls.

### Why it may matter
CoOperative already treats the selected Model Mixer option as a request-level quality/cost ceiling and only permits paid AI when the user/profile has balance. Enforcement should be deterministic.

### Possible solution
Enforce layered hard caps:
- per sub-call;
- per request/mission;
- per user/profile balance;
- optional daily/monthly workspace cap.

Before a paid call:
1. estimate maximum allowed charge;
2. reserve/validate sufficient balance;
3. choose the cheapest capable route within the ceiling;
4. if the next route would exceed the cap, try deterministic/local/free/community alternatives;
5. if no acceptable route remains, return an explicit upgrade/cost choice instead of silently overspending.

### Recommended implementation
Keep budget enforcement outside the model itself in deterministic routing/ledger code. Models can suggest escalation; they cannot authorize spending above the cap.

### 2026-10-07 evidence update
Strict local/free-only routing and fixed Stripe price mapping have landed, which strengthens deterministic no-paid behavior and least-privilege checkout. The broader layered cap contract is not yet proven end to end: quoted cost, reservation, provider cost, user debit, concurrency, retry/failover, and refund/release still need one reconciliation test matrix.

### 2026-10-23 evidence update
Draft PR #193 adds pricing freshness, worst-case charge, minimum margin, and reconciliation primitives but is not wired to paid execution. Authoritative provider quotes, atomic reservations, idempotent retries, and persisted actual invoices remain unverified. The Oct 23 registry scan found 16 changed routes, including price changes, underscoring the need for execution-time verification.

### 2026-10-24 evidence update
The latest model scan found 669 routes, one new and 14 changed, including multiple provider pricing changes. These registry observations are not authoritative execution-time quotes. PR #193 remains draft and not wired to paid routes; enforce verified price, reservation, minimum margin, actual-cost reconciliation, and idempotency before any deployment.

### Recommendation
Keep PR #193 draft. Implement only after reviewing the complete quote/debit/markup path so quoted cost, reserved cost, actual provider cost, and user deduction remain reconcilable.

---

**2026-10-25 evidence:** The 13:00 UTC (08:00 Central) registry scan completed with 667 discovered routes (vs 669 Oct 24), one new, seven changed, and **three missing** (`openai/gpt-3.5-turbo`, `gpt-3.5-turbo-instruct`, and `gpt-3.5-turbo:batch` on OpenRouter). Price fields changed on several routes, including DeepSeek V4 Pro and Kimi. A registry snapshot is not a verified execution-time provider quote. PR #193 remains draft and unintegrated; preserve fail-closed spending.

**2026-10-26 evidence:** Registry scan completed at 13:01 UTC with 667 routes, zero new/missing, **23 changed** (versus seven changed Oct 25). OpenRouter `deepseek/deepseek-v4-flash-0731` registry input/output prices rose from $0.04444/$0.13332 to $0.44/$1.32 per million tokens (~9.9x); `deepseek/deepseek-v4-pro` also rose from $0.2088/$0.4176 to $0.95526/$1.91052. These are registry observations, **not** verified provider invoices or live execution quotes. Prioritize fail-closed quote freshness, max-charge reservation, minimum margin and actual-cost reconciliation in draft PR #193; no merge or production routing/pricing change.

**2026-10-27 evidence:** The completed registry scan found 8 missing routes, including a free NVIDIA Nemotron route and several Mistral batch variants; these must not silently trigger paid fallbacks. Continue the unmerged PR #193 maximum-cost reservation and provider-price reconciliation work; do not infer execution-time prices from registry fingerprints.

**2026-10-28 evidence:** Completed scan: 664 routes, 1 new, 31 changed, 0 missing. OpenRouter DeepSeek V4 Flash observed prompt price changed $0.05 to $0.091 per 1M tokens while completion changed $0.45 to $0.182; economics depend on input/output mix. Registry snapshots are not provider-authoritative execution quotes. PR #193 remains open/draft; execution-time price verification, atomic max-cost reservation, margin floor, idempotency and actual-cost reconciliation remain unverified. No paid-route or billing changes approved.

**2026-10-29 evidence:** Completed registry scan found 657 routes (664 Oct 28), 1 new, 29 changed, 8 missing. Missing legacy OpenRouter OpenAI routes and price-field changes reinforce execution-time price/availability verification. PR #193 is still draft and unmerged; no authoritative paid-call reconciliation or reservation acceptance demonstrated. Keep fail-closed margin and no silent paid fallback.

**2026-10-30 evidence:** Completed registry scan discovered 658 routes (vs 657), 2 new, 21 changed, 1 missing. The existing Mistral Large 4 OpenRouter price fell from $1.36/$4.18 to $0.70/$2.10 per million input/output tokens. This provider snapshot matches Mistral's new announced hosted list price, but is not an authoritative quote at execution time. Draft PR #193 still lacks verified end-to-end paid execution reservation/reconciliation. Recommendation unchanged: fail closed; no paid route or price policy change.

**2026-10-31 evidence:** Completed 13:00 UTC scan: 658 discovered, 0 new, 19 changed, 0 missing. OpenRouter `deepseek/deepseek-v4-pro` listed input/output prices moved from ~$0.816/$1.632 to **$1.60/$3.20 per million tokens** (~96% higher). This is registry metadata, not an execution-time quote or billed cost. Draft PR #193 still lacks verified paid-call reservation, margin and actual-cost reconciliation. Keep fail-closed economics and require approval before routing/pricing changes.

**2026-11-01 evidence:** The 13:00 UTC registry scan completed with 654 routes (658 Oct 31), 0 new, 11 updated and **4 missing**, including two free Poolside Laguna variants. Price-field changes also affect DeepSeek, GLM, Qwen and GPT-OSS entries. These are catalog observations, not execution-time invoices; missing free routes must not silently trigger paid fallback. PR #193 remains draft, without verified end-to-end paid reservation/margin/reconciliation. **Recommendation:** preserve fail-closed caps; request separate approval for implementation and deployment.

**2026-11-02 evidence:** Latest completed registry scan (13:01 UTC) has 654 routes, 0 new, 6 changed and 0 newly missing. OpenRouter-listed DeepSeek V4 Flash latest input moved **$0.0434→$0.059/1M** (~36% increase), and GPT-OSS 120B input/output moved **$0.016/$0.059→$0.028/$0.103/1M** (~75% increases). These are *catalog snapshots*, not execution-time quotes or billed charges. PR #193 remains draft/unmerged. **Recommendation unchanged:** fail closed on paid cost/margin uncertainty; no pricing/routing changes without approval.

**2026-11-03 evidence:** Completed 13:01 UTC registry scan: **653 routes, 1 new, 20 changed, 2 missing**. OpenRouter GPT-OSS 120B list input/output moved **$0.028/$0.103 → $0.15/$0.60 per 1M** (~5.4x/~5.8x), and Kimi latest output **$7.15 → $10.5572/1M**. These are registry observations, not billed execution prices. **Recommendation unchanged:** PR #193 remains draft; fail closed on unverified paid costs/margins, reserve worst-case charge, reconcile actual costs, and require separate approval for production pricing/routing.

## 4. Structured project intelligence instead of chat-memory-only state

**Status:** Implemented foundation / Recommend independent verification receipts  
**Added:** 2026-10-05  
**Last reviewed:** 2026-10-31  
**Source:** TLDR Dev / current CoOperative persistence direction

### Finding
Long-running agent projects are more reliable when durable project state, decisions, open questions, and implementation notes live in versioned files rather than only conversational memory.

### Why it may matter
This matches CoOperative's code-first/playbook-first doctrine and reduces repeated rediscovery.

### Possible solution
Use a consult -> build -> update loop:
1. consult repo docs and current code before proposing a change;
2. implement only after approval;
3. update the relevant project docs after verified implementation;
4. keep provenance/status for external findings.

### 2026-10-07 evidence update
The versioned consideration and project-intelligence workflow is now in active use. OpenAI's Ironclad agent benchmark adds a useful lesson: successful tool calls or plausible intermediate steps are insufficient when the final workflow state is wrong. Cross-device tasks should produce an end-to-end completion receipt tied to explicit criteria.

### Possible solution
For delegated work, record the requested criteria, claimed completion, observed final state, verification source, unresolved conditions, and responsible node/model. Apply this first to cross-device media planning and other workflows where an Android/Mac specialist claims completion.

### 2026-10-23 evidence update
Recent agent monitoring incidents and the October 21 TLDR AI discussion of independent agent evaluation strengthen the need to verify final state outside the acting model. Preserve evidence, permission boundaries, task identity, and monitoring integrity.

### Additional 2026-10-23 memory evidence
Databricks' Oct 20 MemCurrent research reports 22.3% to 68.4% pass-rate improvement on its own enterprise benchmark, with fewer tokens and lower latency. This is vendor-run evidence, not a CoOperative result. Compare episodic/derived memory, stale-context cleanup, deletion/tenant boundaries, and cost per verified task against CoOperative's existing memory stores before considering any new backend.

### 2026-10-24 evidence update
Anthropic's Oct 22 guidance recommends comparing one progressive-disclosure agent loop against specialist subagents with end-to-end task-completion evaluations; independent verification and permission boundaries remain valid reasons to retain separate agents. METR's Oct 22 report documents historical monitor-coverage bypasses and recommends independent, tamper-resistant monitoring. 1Password's Oct 22 agent sign-in product demonstrates user-approved credential injection without exposing passwords to models, but CoOperative compatibility is not verified. Evaluate these as extensions of completion receipts, not permission to remove deterministic policy checks. Sources: https://claude.com/resources/articles/building-agents-when-to-fold-subagents-into-your-main-agent-loop ; https://metr.org/blog/2026-10-22-red-teaming-openai-agent-monitoring/ ; https://1password.com/blog/1password-for-ai-agents

### Recommendation
Keep `docs/THINGS_TO_CONSIDER.md` for unapproved opportunities and `docs/PROJECT_INTELLIGENCE.md` for the standard "what's new?" workflow. Add independent deterministic completion receipts before treating a delegated task as complete.

Reference: https://openai.com/index/ironclad/

**2026-10-30 evidence:** TLDR Dev Oct 29 describes an agent repeatedly executing a successful SQL query 254 times without finishing; Vercel CI entered beta Oct 28 with vendor-reported 2–6x faster checks on Turborepo projects. For CoOperative, preserve independent end-state receipts, explicit per-tool repeat/loop budgets, and compare CI correctness/cost before any CI migration. No workflow-contract change needed. Sources: https://signup.tldr.tech/dev/2026-10-29 ; https://vercel.com/blog/introducing-vercel-ci .

Reference: https://tldr.tech/dev/2026-10-05


---

**2026-10-26 evidence:** Anthropic's Oct 22 formal-verification research reports machine-checked security properties for over 100 open-source libraries at RISC-V assembly level, subject to explicit single-thread/static-binary assumptions. This supports a bounded, independently checked proof/contract prototype for CoOperative's billing invariants and Unison task-authorization paths, **not** a claim that LLM-generated code is bug-free. Preserve separate final-state receipts and deterministic policy checks. Source: https://www.anthropic.com/research/formal-verification .

**2026-10-28 evaluation evidence:** Cognition's FrontierCode 2.0 (Oct 27) uses more realistic mergeability/thoroughness blockers and larger repository tasks; its vendor-run scores are not CoOperative measurements. Ubicloud's Oct 20 vLLM tool-call evaluation found 92% schema-valid calls on a tested Kimi setup versus 100% with constrained decoding; schema validity does not prove correct tool selection. Add separate acceptance dimensions for scope/regression completeness, tool schema validity, semantic tool correctness and final-state receipts before comparing routes. Existing project-intelligence workflow contract remains adequate. Sources: https://cognition.com/blog/frontier-code-2.0 ; https://www.ubicloud.com/blog/fixing-tool-call-accuracy-in-vllm .

**2026-10-31 evidence:** Raindrop's Oct 29 controlled study of 2,160 eight-agent outage simulations found that merely reversing name order in a prompt shifted plan proposals ~3x, despite unchanged permissions. Meta's Oct 29 JiTTesting account adds evidence for independently evaluated, human-reviewed AI-generated regression tests. Evaluate nonproduction agent-order perturbation and deterministic task-ownership/receipt checks; never infer authority from agent rhetoric or prompt position. Sources: https://www.raindrop.ai/blog/agent-swarm-leadership/ ; https://engineering.fb.com/2026/10/29/security/catching-bugs-before-they-land-jittestings-human-on-the-loop-approach-at-full-scale/ .

## 5. Mistral Large 4 as a registry and routing candidate

**Status:** Evaluate — full open-weight release confirmed 2026-10-29; hosted route observed, no CoOperative head-to-head benchmark  
**Added:** 2026-10-06  
**Last reviewed:** 2026-10-30  
**Evidence:** Mistral release/docs, Hugging Face release page, OpenRouter live catalog/telemetry, CoOperative Supabase registry/task scores

### Release and registry finding (2026-10-27)
Mistral's official page and docs still identify **Public Preview v26.10** (API since Oct 6), not final/general availability. Its Hugging Face release page says **Upcoming release; October 31 ETA** for open weights. Do not treat the previously reported Oct 27 target as a completed launch. The 13:00–13:01 UTC CoOperative scheduled registry scan completed successfully: **663 discovered, four new, 29 changed, eight missing** (vs 667/zero/23/zero on Oct 26). The already-known OpenRouter route `mistralai/mistral-large-4-0` remains **active, execution_ready=true, recommended=false**, with no new ML4-specific scan change. Availability metadata is not an end-to-end inference success.

### Capability and benchmark evidence
- Official docs: 1.05T total / 52B active including embedding/output layers, 1.6B vision encoder, 1M context, text+image input/text output, structured JSON, tool calling, reasoning, and document Q&A. Feature **support is declared**, not validated for CoOperative's exact schemas, tool selection, prompt-injection handling, or long PDFs.
- CoOperative registry: $1.36 input / $4.18 output per million tokens; 1,048,576-token context. A reference workload of **100k input + 10k output** costs **$0.1778** at observed list prices, before caching, retries, fees, markup, or provider price changes.
- Same-scan OpenRouter peers for that workload: Qwen3.8 Omni Flash **$0.0197** (vision/tools/structured), GPT-6.1 Terra **$0.1500** (vision/tools/structured), DeepSeek V4 Pro **$0.1077** (text/tools/structured; no vision), Claude Sonnet 5.5 **$0.3000** (vision/tools/structured), and legacy Mistral Large 2407 **$0.2600** (no vision). These are **metadata-based cost comparisons, not measured cost per successful task**.
- External benchmarks: OpenRouter's aggregated third-party data lists Artificial Analysis Intelligence Index **38.4**, long-context reasoning **81.3%**, and Terminal-Bench 4.0 **26.8%** for **ML4 Preview**; do not generalize to final weights or CoOperative tasks. Mistral's own Oct 6 report cites **59.9% AutomationBench** and **61.7% DeepSWE**, but these are vendor-reported results.
- External route telemetry (OpenRouter, observed Oct 27): approximately **99.58% successful inference availability over 72h**, **99.49% over 24h**; listed standard endpoints show ~**2.4–2.75 s median latency** and **49–50 tokens/s**. This is provider aggregate telemetry, **not CoOperative p95, error-rate, or latency measurement**.
- CoOperative `ai_model_task_scores`: ML4 coding/reasoning/general-text/vision scores have **zero quality, runtime, and latency samples**, and `benchmark_coverage=0`; derived value scores (~52.2–52.3) have low confidence (0.32) and **must not be represented as an empirical head-to-head win**. `ai_model_capability_evidence` has no ML4-specific rows.
- Refusal/policy behavior: **unverified for CoOperative**. Mistral discusses reduced cybersecurity refusals; this does not establish alignment with CoOperative permissions, data policy, or safe/unsafe request handling. No matched refusal or adversarial tests were executed.
- Full-weight self-hosting is not presently validated, and a ~1T-parameter model is not suitable for existing CPU/Mac/Galaxy-class Unison nodes.

### Possible solution and acceptance gate
Run a **bounded, nonproduction, approval-gated** head-to-head against Qwen3.8 Omni Flash, DeepSeek V4 Pro, GPT-6.1 Terra and a premium vision route using identical pinned prompts/versions: (1) JSON schema and multi-tool selection correctness; (2) coding, reasoning and document-answer quality with ground truth/citations; (3) p50/p95 latency, timeout and retry reliability; (4) actual provider bill and cost per verified success; (5) benign security-task versus disallowed-task refusal consistency and prompt-injection resistance; (6) charts, screenshots, multi-page PDFs and long-context retrieval. Minimum multiple repetitions per scenario; store timestamps, route IDs, errors, actual usage and reviewer results. Do not send sensitive production data. Apply current hard-budget caps and independent verification.

### 2026-10-30 release and price update
**Resolved:** The Oct 27 preview/open-weight-release uncertainty is superseded. Mistral officially released improved Mistral Large 4 weights on **Oct 29**, with hosted list pricing **$0.70 input / $2.10 output per 1M tokens** (cached input $0.07/1M). The Oct 30 CoOperative OpenRouter scan independently observed the same $0.70/$2.10 route price, down from $1.36/$4.18; route remains active/execution-ready metadata but **recommended=false**. For 100k input + 10k output, new list estimate is **$0.091**, previously $0.1778, excluding actual usage/retries/markup. Mistral reports Terminal-Bench 4.0 **41%** (vs 26.8% preview) and coding-agent efficiency gains; these are release/vendor benchmark claims, **not** CoOperative results. The Mistral Ecosystem Open-Weight License requires a **separate commercial license for Model-as-a-Service operators**, relevant to CoOperative's resale model. The ~1T-parameter weights are not suitable for current Unison CPU/mobile nodes. Sources: https://mistral.ai/news/mistral-large-4-oss/ ; https://huggingface.co/mistralai/Mistral-Large-4-1T-A52B .

### Recommendation
**No default production route, automatic paid fallback, or provider-price/routing change.** Keep ML4 discoverable as an unpromoted preview candidate. Confirm hosted route maps to the improved weight version, verify license/terms and execution-time prices; only propose a task-specific promotion after reproducible, cost-controlled CoOperative tests demonstrate value and the user explicitly approves. No production code, schema, routing or pricing was changed in this review.

Sources:
- https://mistral.ai/news/mistral-large-4/
- https://docs.mistral.ai/models/mistral-large
- https://huggingface.co/mistralai/Mistral-Large-4-1T-A52B
- https://openrouter.ai/mistralai/mistral-large-4-0-20261006
- https://artificialanalysis.ai/models/mistral-large-4/

---

## 6. Verify macOS worker patch level and Screen Sharing exposure

**Status:** Recommend operational verification  
**Added:** 2026-10-06  
**Last reviewed:** 2026-10-06  
**Source:** Apple security advisory / TLDR Tech

### Finding
Apple documents CVE-2026-65400, a Screen Sharing authentication flaw that can let a network attacker authenticate without valid credentials. Apple lists patched releases including macOS Tahoe 26.6.1, and the fix is also included in Tahoe 26.7.

### Why it may matter
The Mac is an active CoOperative/Unison worker. A compromised worker could expose local data, model assets, secrets, or task execution even if application-level routing is correct.

### Possible solution
Add a lightweight node-security preflight/checklist:
1. verify the worker's macOS version is at or above a fixed release;
2. verify Screen Sharing is disabled unless explicitly needed;
3. do not expose Screen Sharing/VNC directly to the public internet;
4. record OS/security posture in node capability metadata without storing sensitive host details;
5. block sensitive workloads when a node is known to be below the required patch floor.

### Recommendation
First perform a read-only check of the Mac worker's OS version and Screen Sharing exposure. Implementing automated node attestation or workload blocking requires separate approval.

References:
- https://support.apple.com/en-us/148170
- https://support.apple.com/en-us/149042


---

## 7. EmbeddingGemma 2 for Galaxy-node retrieval and intent routing

**Status:** Evaluate on Android/Galaxy node  
**Added:** 2026-10-07  
**Last reviewed:** 2026-10-07  
**Source:** Google Developers Blog / official model documentation

### Finding
Google released EmbeddingGemma 2, a 740M open-weight multimodal embedding model for text, images, video, and audio. Google reports modular active-memory use of roughly 191 MB for text-only and 567 MB for the full model on a Pixel 11 Pro, with zero-shot intent routing and MediaPipe Tasks/LiteRT deployment paths.

### Why it may matter
This is a closer fit for CoOperative's Galaxy node than a large generative model. It could support private local semantic retrieval, intent routing, media triage, and cross-device handoff while keeping raw content on-device.

### Possible solution
Add it only as a benchmark candidate behind the existing node-capability contract. Measure retrieval/intent quality, cold start, latency, active RAM, index size, battery/thermal impact, and failure behavior on the actual Galaxy hardware. Advertise the capability only after the benchmark passes.

### Recommendation
Do not make it a default router or bundle it into production yet. Run a narrow opt-in benchmark against the current text-embedding/routing baseline and require capability-specific evidence before scheduling work to the node.

Reference: https://developers.googleblog.com/en/introducing-embeddinggemma-2/

---

## 8. Provider-model registry volatility and benchmark quality

**Current intelligence review:** 2026-12-11 — Evaluate. Dec 11 scan 5e1152ca-3114-40c3-b0bc-bb798b698574: 687 discovered, 0 new, 31 changed, 2 missing (OpenRouter ternary-bonsai-2-27b and tencent/hy3); 27 pricing-field updates including Ergo, DeepSeek and media routes. Verify provider-native availability and cost per successful task; no promotion.

**Current review (2026-12-03):** Dec 3: new Flint 1.1 free and floating alias; four DeepSeek/GLM TEE routes. Missing Flint 1.0 free, Step 5 preview, Solar Mini4 and Kimi K2 0905. TEE label is not attestation; verify provider isolation, retention, model identity and cost before benchmarking. OpenAI/AWS Dec 2 cyber-model partnership is a candidate for authorized defensive evaluation only (https://openai.com/index/openai-aws-reinvent-2026/). No promotion.

**Status:** Evaluate model routes / monitor provider availability  
**Added:** 2026-10-23  
**Last reviewed:** 2026-12-11

**Evidence:** Oct 23 registry scan completed: 668 discovered routes, one new and 16 changed; `minimax/minimax-m3.1-flash:free` was marked missing/not execution-ready, while several routes changed pricing. The hard-budget entry covers financial enforcement.

**2026-10-24 evidence:** Today's scan completed with 669 discovered, one new, 14 changed, zero missing. Pricing fields changed for several OpenRouter models (including DeepSeek V4 Flash and Kimi); no provider-invoice or effective execution price is established by the scan. Continue availability and cost-per-verified-task benchmarks; never silently promote paid fallbacks.

**Possible solution:** Compare registry evidence with current official provider metadata; benchmark only available routes on verified task completion, p95 latency, policy fit, and effective cost. Treat missing promotional free routes as unavailable, not billable fallbacks.

**2026-10-25 evidence:** Latest scan discovered 667 routes, one new, seven changed and three missing; the three missing legacy GPT-3.5 OpenRouter routes are no longer execution-ready. A newly discovered OpenRouter `liquid/lfm-2.5-2.6b` route corresponds to an existing August model, not a newly released model. Liquid documents on-device/MLX/llama.cpp support, while OpenRouter warns hosted prompts/outputs may be retained for training. Compare local privacy/latency and hosted cost/retention before any registry promotion. Sources: https://www.liquid.ai/blog/lfm2-5-2-6b ; https://openrouter.ai/liquid/lfm-2.5-2.6b%3Afree

**Recommendation:** No production promotion, routing change, or automatic paid fallback without evaluation and approval.

**2026-10-26 evidence:** The latest registry scan has 667 routes, 23 changes, zero new/missing. DeepSeek V4 Flash 0731's observed token prices increased about 10x, with other DeepSeek/Kimi/Qwen and media capability/pricing changes. Compare provider-authoritative pricing and benchmark cost per verified task; do not silently promote paid alternatives or infer real-time charges from registry fingerprints.

**2026-10-27 evidence:** Scan completed: 663 routes discovered, 4 new, 29 changed, 8 missing (Oct 26: 667/0/23/0). Missing routes include `nvidia/nemotron-3-super-120b-a12b:free` and several Mistral batch routes; changed entries include Nous media route pricing/capabilities. Confirm actual provider prices and cost per verified task before any route promotion. The separate Mistral Large 4 preview assessment in section 5 was already reviewed today and remains unpromoted.

**2026-10-28 evidence:** Registry completed with 664 discovered, 1 new, 31 changed and 0 missing. New OpenRouter `prism-ml/ternary-bonsai-2-9b` route is unbenchmarked; its observed $0.08/$0.13 per 1M prompt/completion tokens is metadata, not a verified provider invoice. `deepseek/deepseek-v4-flash` changed prompt $0.05->$0.091 and completion $0.45->$0.182 per 1M. LFM3 launched Oct 27 but no `lfm3` route was found in the current registry; see separate local benchmark consideration #12. Do not silently promote new or changed paid routes.

**2026-10-29 evidence:** Scan at 13:00–13:01 UTC: 657 routes, 1 new (`particle-ai/particle-1`), 29 changed and 8 missing (including `openai/o1`, `o1-pro`, `o3-mini`, `o4-mini` variants, `gpt-4-turbo` and Qwen3 Next thinking). Price fields changed on DeepSeek/Kimi/GLM and media models. Mistral Large 4 preview remains active but unpromoted; no new CoOperative execution benchmark. Verify provider pricing/availability and cost per verified task before any route change.

**2026-10-30 evidence:** Completed scan: **658 discovered, 2 new** (Riverflow v2.6 Pro and Mischief 1), **21 changed, 1 missing** (Solar Pro 3). Mistral Large 4 pricing changed materially; see item 5. Route metadata and cost observations do not establish tool-call correctness, actual bill or a safe fallback. Keep new routes unpromoted and use bounded, independently scored evaluations before any routing decision.

**2026-10-31 evidence:** Scan completed with **658 routes, 0 new, 19 changed, 0 missing**. DeepSeek V4 Pro and other OpenRouter/N​​ous entries changed price fields; Mistral Large 4 remains active, `recommended=false`, with **zero local quality/runtime/latency samples**. Price and registry availability are not benchmarks; retain existing routing until independently verified task-success and cost tests pass.

**2026-11-01 evidence:** CoOperative Supabase `ai_model_scan_runs` completed at 13:01 UTC: **654 discovered, 0 new, 11 changed, 4 missing**, versus 658/0/19/0 Oct 31. Missing OpenRouter routes: `poolside/laguna-s-2.1`, `poolside/laguna-s-2.1:free`, `poolside/laguna-xs-2.1`, `poolside/laguna-xs-2.1:free`; other changes are pricing fields. Registry availability is not successful inference. **Status:** Evaluate; preserve `recommended=false` and benchmark/quote gates; do not change routing.

**2026-11-02 evidence:** Scan completed at 13:01 UTC with **654 discovered, 0 new, 6 changed, 0 newly missing** (Nov 1: 654/0/11/4). Four price-field changes (DeepSeek V4 Flash latest, Gemma 4 26B, Llama 3.2 3B, GPT-OSS 120B), one Gemma capability change and Qwen 3.8 27B context metadata 1,000,000→1,024,000. **Zero newly missing does not establish restoration of yesterday's four Poolside routes.** Mistral Large 4 still has zero local quality/runtime/latency samples. **Recommendation:** verify route availability, provider prices and task outcomes before any promotion or paid fallback; status Evaluate unchanged.

**2026-11-03 evidence:** The 13:01 UTC scan completed with **653 discovered, 1 new, 20 changed, 2 missing** (Nov 2: 654/0/6/0). Missing OpenRouter `nousresearch/hermes-3-llama-3.1-405b` and `...-70b` were marked not execution-ready; the new `z-ai/glm-5.3-flashx-legal` advertises text/image/video input, tools/structured output, 1,048,576 context and **$0.37/$1.25 per 1M**. Capability flags and prices are catalog metadata, not measured CoOperative correctness/reliability. GPT-OSS 120B and other route prices shifted sharply. **Recommendation:** benchmark candidate with pinned tasks and provider-price checks; no default route or paid fallback. Existing Mistral Large 4 benchmark status remains unverified.

## 9. Unison effective availability versus registered state

**Current intelligence review:** 2026-12-11 — Recommend operational audit. Dec 11 read-only inventory confirms six registrations marked online, newest heartbeat Oct 15 05:42 UTC. Effective availability remains unverified. Test heartbeat expiry and isolated task recovery before local routing.

**Current review (2026-12-03):** Dec 3 DB: six registrations, newest heartbeat Oct 15 05:42 UTC (49 days). Verify heartbeat and task claims before local routing; operational audit remains recommended.

**Status:** Recommend operational audit  
**Added:** 2026-10-23  
**Last reviewed:** 2026-12-11

**Evidence:** Six stored node registrations all report `online`, but last heartbeats are Mac Oct 15, Galaxy Oct 12 or earlier, and CARROT Oct 3. Multiple Galaxy rows may be historical registrations.

**2026-10-24 evidence:** All six node records remain stored as online, with the newest Mac heartbeat Oct 15, Galaxy Oct 12, and CARROT Oct 3. No new task-claim/heartbeat evidence was found in the reviewed registry; stored online remains an unverified operational claim.

**Possible solution:** Derive availability from heartbeat age, task-claim evidence, capabilities, and revocation state; separately report registration and operational health. Test worker restart, bounded retries, and idempotent task recovery.

**Recommendation:** Read-only node inventory and nonproduction resilience benchmark first; changing routing or node policy requires approval.

**2026-10-26 evidence:** All six stored registrations remain `online` without fresh heartbeats: Mac last Oct 15, Galaxy Oct 12 or earlier, CARROT Oct 3. Operational availability is unverified. Continue read-only effective-health and task-claim audit before changing node selection.

**2026-10-28 evidence:** All six stored registrations still say `online`, but the latest Mac heartbeat is Oct 15, Galaxy Oct 12 and CARROT Oct 3. No fresh node availability was established. Status unchanged: read-only operational audit before any node-selection or routing change.

**2026-10-29 evidence:** All six registered nodes still say `online`, yet Mac last seen Oct 15, Galaxy Oct 12 or earlier and CARROT Oct 3. Effective availability remains unverified. Read-only heartbeat/capability/task-claim audit recommended before LFM3 hardware testing or local routing.

**2026-11-02 evidence:** All six node registrations still show stored `online` state, but latest heartbeats remain Mac Oct 15, Galaxy Oct 12, CARROT Oct 3; no effective availability established. Vercel's Oct 30 Daemon HTTP liveness checks provide a reference pattern for independently detecting stuck workers, **not evidence Unison uses Vercel Daemons**. Evaluate heartbeat expiry, independent task claims and restart tests read-only before considering any hosted-worker alternative. Source: https://vercel.com/changelog/add-liveness-checks-to-your-daemons . No node policy/routing change.

## 10. AI supply-chain and runtime patch verification

**Current intelligence review:** 2026-12-11 — Evaluate. Google Dec 9 confirms specialized agents with separate identities and scoped knowledge; Anthropic Dec 10 confirms proactive agent general availability. Competitive evidence for independent identity, least privilege and execution receipts, not proof of current implementation. https://blog.google/company-news/inside-google/message-ceo/gemini-agent-expansion/ ; https://claude.com/changelog . No permission changes.

**Status:** Evaluate / read-only exposure audit  
**Added:** 2026-10-23  
**Last reviewed:** 2026-12-11

**Evidence:** LiteLLM 1.107.0 PyPI/Docker artifacts were malicious on Oct 21; Node.js released Oct 21 security patches for supported lines. No confirmed compromise of CoOperative was established.

**Possible solution:** Inventory dependencies, lockfiles, containers, worker environments, CI artifacts, and actual Node versions; compare any LiteLLM use against affected artifact digests/time windows. Keep agent permissions and completion verification independent of agent self-reporting.

**2026-10-25 evidence:** NVIDIA OpenShell documents externally enforced sandbox network/filesystem policies and human-reviewed network-policy proposals. This is a reference for a read-only comparison against Hermes/Unison node controls, not evidence of an incident or approval to replace the current security policy. Source: https://docs.nvidia.com/openshell/latest/reference/default-policy

**Recommendation:** Only if affected artifacts ran, isolate/rebuild and rotate reachable secrets per vendor guidance; otherwise monitor. Any security-policy or runtime change requires approval.

**References:** https://docs.litellm.ai/blog/security-incident-oct-21-2026 ; https://nodejs.org/en/blog/vulnerability/october-2026-security-releases

---

**2026-10-27 evidence:** Forever Security's Oct 22 primary-source research (widely reported Oct 26) documents malicious `AGENTS.md`/`CLAUDE.md` instruction files planted in Downloads or untrusted directories that can redirect coding agents toward credential exposure or malware execution. No CoOperative compromise is established. Evaluate a read-only inventory of agent working directories, trusted instruction-file provenance, MCP/base-URL configuration and sandbox/approval enforcement across Hermes/Unison. Do not allow downloaded instruction files to override permissions; changes to security policy require approval. Source: https://forever.security/blog/hijacking-ai-agents-via-downloads-folder .

**2026-10-28 evidence:** Cloudflare's disclosure of a GLM-5.3 Workers AI SGLang KV-cache isolation failure reports 155 cross-customer responses before remediation. This is a provider-side incident, **not evidence of CoOperative exposure**. Evaluate provider isolation assurances, sensitive-prompt routing, cache reuse, and independently enforced tenant boundaries alongside existing untrusted-instruction protections. No policy change authorized. Source: https://blog.cloudflare.com/kv-cache-exposure-remediation/ .

**2026-10-29 evidence:** Next.js announced seven medium-severity fixes for Nov 3; CoOperative currently pins Next.js 16.3.5, but affected versions will not be known until advisories publish. Tailscale's Oct 26 bulletins TS-2026-014 through -017 fix SSH forwarding/DoS and Serve privilege/capability issues in 1.104.4+. No evidence CoOperative uses affected Tailscale configurations. Inventory actual dependencies, Tailscale version/SSH/Serve usage and patch readiness read-only; do not assert compromise or change runtime/security policy without approval. Sources: https://nextjs.org/blog/upcoming-nextjs-security-release-november-2026 ; https://tailscale.com/security-bulletins .

**2026-10-30 security evidence:** Binance disclosed an estimated $6.3B crypto theft with preliminary evidence of a compromised DevOps laptop/service-container access and unauthorized withdrawals; investigation ongoing. This is **not** a CoOperative incident. The analogous risk for Hermes/Unison is that a compromised worker or agent must not gain signing, billing, deployment or secret-management authority merely through a valid tool/session. Read-only review of credential scoping, approvals, worker revocation and independent audit receipts is recommended; no policy changes approved. Sources: https://www.binance.com/en/square/post/10-30-2026-binance-stated-that-the-security-incident-affected-approximately-6-3-billion-with-about-3-billion-frozen-382718598048399 ; https://www.coindesk.com/business/2026/10/29/potential-multi-billion-binance-hack-hitting-crypto-markets .

**2026-10-31 security evidence:** Epoch AI's Oct 29 controlled research found GLM 5.3 could exploit publicly visible Firefox patch gaps; Mozilla shipped Firefox 159.0 Oct 27 addressing a related undisclosed flaw. This is not evidence of CoOperative exposure. Read-only inventory of public patch disclosures versus deployed dependencies/agent browser versions, then independently test approved updates; do not infer that a model's refusal behavior is a security boundary. Binance's Oct 30 official follow-up also says its initial laptop theory was incomplete and **additional breach points** were found; root cause remains under investigation. Sources: https://epoch.ai/publications/open-weight-models-patch-gap ; https://www.binance.com/en/support/announcement/detail/d3306d9dca5243548c813b605e1d1751 .

**2026-10-31 runtime verification:** Vercel project `co-operative` explicitly reports Node **24.x**, while `package.json` has no `engines.node`; Next.js is 16.3.5. Vercel's Oct 29 Node 26 LTS release makes 26 default for *new* projects and can upgrade existing projects when engine constraints allow, but this project setting does **not** establish an automatic change. Inventory deployed runtime and test 24.x/26.x compatibility before any approved update. Source: https://vercel.com/changelog/node-js-26-lts-is-now-generally-available-on-vercel .

**2026-11-01 security evidence:** Wiz's Oct 30 primary investigation documents at least nine October AI-developer-platform incidents targeting stored environment variables and AI keys, with observed downstream Bedrock key abuse (including ~1.7M calls over 13 hours in one case). Cisco Talos' Oct 31 VOLTA analysis describes AI-assisted profiling of stolen credentials, sessions and crypto-wallet data. Neither establishes CoOperative compromise or use of the affected vendors. **Possible solution:** read-only inventory of provider keys, CI/Vercel/Supabase secrets, worker token scope, rotation/revocation readiness and anomalous usage; validate independent cost caps and node isolation. **Recommendation:** high-priority exposure assessment; no secret/security-policy changes without approval. Sources: https://www.wiz.io/blog/black-october-for-ai-developer-platforms ; https://blog.talosintelligence.com/category/threat-spotlight/ .

**2026-11-03 evidence:** Vercel's Nov 2 announcement confirms automatic blocked-package checks before and during **new** builds, including supported lockfiles/cached installs; this does not audit already-running functions or replace pinned dependencies. Anthropic/UC Berkeley/UIUC research (arXiv 2610.37741) demonstrates pretraining-data poisoning can survive clean agent post-training and trigger unauthorized shell execution in controlled tests; no CoOperative compromise is established. **Possible solution:** read-only dependency/lockfile/worker-image inventory and adversarial, independent tool-authorization/completion tests. **Recommendation:** retain deterministic permission boundaries and require approval for policy, runtime, credential or deployment changes. Sources: https://vercel.com/changelog/blocking-malicious-npm-packages-before-and-during-installation ; https://arxiv.org/abs/2610.37741 .

## 11. TanStack AI 1.0 interoperability and experimental harness

**Status:** Evaluate / no migration approved  
**Added:** 2026-10-25  
**Last reviewed:** 2026-10-25

**Evidence:** TanStack AI 1.0 (Oct 23) stabilizes provider-agnostic chat, tools, media, MCP, persistence, and sandbox APIs; its new agent harness is explicitly experimental/0.x. CoOperative's current package manifest does not list TanStack AI, and CreatorHub currently uses the separate `ai` package. Source: https://tanstack.com/blog/tanstack-ai-1-0

**Possible solution:** In an isolated proof of concept, compare AG-UI/MCP adapter interoperability, test fixtures, approval controls, streaming and cost/latency against existing CoOperative primitives. Avoid parallel orchestrators and preserve deterministic budgets, credential boundaries, and independent completion receipts.

**Recommendation:** Benchmark only; no framework migration, dependency change, or production routing adjustment without explicit approval.

---

## 12. LFM3 compact multimodal/local-agent evaluation

**Status:** New / Evaluate in isolated benchmark; no route promotion  
**Added:** 2026-10-28  
**Last reviewed:** 2026-10-28

**Evidence:** Liquid AI released open-weight LFM3 on Oct 27: 1.7B text model (256K context, about 1 GB 4-bit weights), plus ~2B-class vision, audio, omni and decision variants. Vendor benchmarks report improved tool/agent capability versus LFM2.5, but no CoOperative/Unison hardware test exists. The Oct 28 CoOperative registry scan has **no LFM3 route**; registry discovery and model release are distinct. Liquid's licensing page describes free commercial use below $10M annual revenue, subject to license terms. Sources: https://www.liquid.ai/blog/lfm3 ; https://www.liquid.ai/pricing .

**Why it matters:** Candidate for local intent/tool routing, document/GUI extraction and low-cost multimodal tasks on Mac/Windows/Galaxy; avoid cloud inference for private inputs where feasible. Hardware-specific runtime and thermal performance are unknown.

**Possible solution:** After node-health recovery, benchmark LFM3 text and relevant decision/VL variants against installed local baselines with pinned test sets. Measure schema-valid **and semantically correct** tool calls, refusal/prompt-injection behavior, document grounding, p50/p95 latency, RAM, battery/CPU, failures and verified task completion. Test license/weights and real hardware before making a capability claim.

**Recommendation:** Read-only feasibility review and approval-gated local benchmark only. No model installation, default promotion, provider routing, billing, or node policy change without explicit approval.

---

## 13. Gemini 4 Carbon as a restricted frontier security/agent evaluation candidate

**Status:** Monitor / Evaluate after general API availability  
**Added:** 2026-10-30  
**Last reviewed:** 2026-10-30

**Evidence:** Google announced Gemini 4 Carbon Oct 28 with reported strong long-horizon coding and cybersecurity benchmarks, but **access is initially restricted to selected defenders/Fairwind partners**. Announced introductory price is $2/$10 per million input/output tokens (later $4/$20). The Oct 30 CoOperative registry scan found **no Gemini 4 Carbon route**. Vendor scores and declared safety are not CoOperative measurements. Source: https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-carbon/ .

**Possible solution:** When legitimately accessible, compare against current coding/security routes on pinned non-sensitive repo tasks: patch correctness, scope/permission adherence, tool loops, prompt injection, false refusals, p95 latency, verified success and cost. Treat security benchmarks as capability evidence, not authorization for autonomous exploitation or code deployment.

**Recommendation:** Monitor access; no default promotion, provider routing, paid inference or policy changes without separate approval.


**2026-11-04 registry and agent-efficiency evidence (existing items 3, 4, 5, 10):** Connected scan completed 13:01 UTC: **657 routes, 4 new, 19 changed, 0 newly missing** (vs 653/1/20/2 Nov 3). New OpenRouter catalog entries: `stealth/crouton-alpha` (listed free; unknown policy/reliability), `tencent/hy4` (listed $0.417/$1.2505 per million input/output tokens), and `x-ai/grok-4.6:batch`/`grok-4.7:batch` (listed $1.60/$4.80 per million with higher-price >200K-token overrides). Metadata is not measured correctness, availability or effective invoice cost. TLDR AI Nov 3 reports Anthropic message-thread beta with claimed ~35% faster first token at 500K–1M context; treat as vendor/secondary performance evidence only. **Status:** Evaluate / no promotion. **Possible solution:** pinned nonproduction long-context, tool-call, latency, price-override and failover comparison with verified cost receipts; review existing maximum-cost reservation and minimum-margin PR #193. **Recommendation:** no default routing, paid-call activation, billing or production changes without explicit approval. Sources: https://signup.tldr.tech/ai/2026-11-03 ; connected scan `500af66d-43e9-446a-992a-457bd07f3883`.


**2026-11-05 registry and AI-platform review (existing billing/model/agent entries):** Connected scan `f86ca662-ad14-4d30-a5bb-2819e5076736` completed: **659 discovered, 4 new, 17 changed, 2 missing** (Nov 4: 657/4/19/0). New candidates: `inclusionai/ling-3.0-tiny`, `ricursiveai/ripple-65b-preview`, `openai/gpt-image-2.6-flare`, `openai/gpt-image-2.6-sunburst`; missing free `thinkingmachines/inkling` variants. Pricing fields changed on GPT-OSS, DeepSeek, GLM, Gemma, Llama and others; catalog observations are not verified invoice prices or quality benchmarks. TLDR Tech Nov 4 reports Apple Siri App Intents developer access and self-hosted inference cost claims; both require primary-source/actual-workload validation. **Status:** Evaluate; existing execution-time pricing/minimum-margin and credential-isolation requirements unchanged. **Possible solution:** nonproduction modality-specific benchmark and provider-cost receipt tests; review free-route fallback and image-output authorization separately. **Recommendation:** no automatic default routing, provider-price change, self-hosting migration or production deployment. Sources: https://tldr.tech/tech/2026-11-04 ; connected registry scan.


**2026-11-06 model-registry and AI-capex review (existing billing/model/agent items):** Connected scan completed 13:00 UTC: **659 discovered, 5 new, 14 changed, 5 missing** (Nov 5: 659/4/17/2). Route churn and price uncertainty reinforce existing execution-time provider-price checks, maximum-cost reservation, minimum-margin protection and reconciliation; no model quality or invoice cost was independently verified. TLDR AI Nov 5 highlights GPT-Image-2.6 and SWE-2 Flash, discovery candidates only; Reuters Nov 6 documents an AI-infrastructure funding/credit selloff (SoftBank and semiconductor exposure). **Status:** Existing billing Recommend / release verification pending; new model candidates Evaluate only. **Possible solution:** inspect route-level change records, verify primary provider terms and actual billing receipts, run pinned modality/tool evaluations, and maintain hard caps before any paid fallback. **Recommendation:** no route, price, production, model or security-policy changes. Sources: https://tldr.tech/ai/archives ; https://www.reuters.com/business/media-telecom/softbank-cds-softbank-cds-2026-11-06/ ; connected scan 2026-11-06.


**2026-11-07 registry and cost review (existing billing/model considerations):** Connected scan `9cca7d5b-9a4a-477b-990c-33416196279f` completed 13:01 UTC with **666 discovered routes, 7 new, 18 changed, 0 newly missing** (Nov 6: 659/5/14/5). Zero newly missing does not prove prior missing routes restored. TLDR AI Nov 6 flags GPT-6 Cyber and Inkling 2 Small; capabilities/access are newsletter discovery only, not verified route quality or security suitability. Reuters Nov 6 confirms Nasdaq +1.1% Friday but -3.4% for the week following AI-capex selloff; no provider-price implication established. **Status:** Existing execution-time billing Recommend/verification pending; model candidates Evaluate. **Possible solution:** compare route-level changes to provider primary terms, test bounded actual-cost receipts and minimum-margin fallback, benchmark any new candidate with pinned tasks. **Recommendation:** no routing, price, model promotion, security-policy or deployment change. Sources: https://tldr.tech/ai/archives ; https://www.reuters.com/business/nasdaq-futures-rise-after-steep-ai-selloff-chip-stocks-stabilize-2026-11-06/ ; connected registry scan.

**2026-11-08 registry review (existing billing/model-route considerations):** Completed scan `ece07628-212f-4382-9ac9-a8bf3a4d0e23` at 13:01 UTC: **667 discovered, 4 new, 19 changed, 3 newly missing** (Nov 7: 666/7/18/0). Route changes are discovery evidence, not invoice or benchmark verification. **Status:** Billing Recommend / production verification pending; new routes Evaluate only. **Possible solution:** compare affected route IDs and prices with provider primary documentation, test bounded paid fallback and actual-cost reconciliation before release. **Recommendation:** no automatic paid fallback, route promotion, pricing or deployment changes. Source: connected CoOperative registry scan, 2026-11-08.


**2026-11-11 registry / execution-cost review (existing billing and model-route items):** Connected scan `0d822af8-ce4f-4e4c-994b-e64515d06796` completed 13:01 UTC with **676 discovered routes, 8 new, 65 changed, 3 newly missing**, versus Nov 10 **652/6/64/2**. This is discovery churn, not proof of invoice-price changes or successful model quality. Reuters Nov 11 reports CoreWeave results lifting AI infrastructure sentiment but continuing capex/financing concerns. **Status:** Execution-time maximum-cost reservation, minimum-margin and actual-cost reconciliation remain Recommend / verification pending; route candidates Evaluate. **Possible solution:** compare route-level changes against primary provider terms, test bounded price-refresh/fallback and actual-bill reconciliation in nonproduction. **Recommendation:** no automatic route promotion, pricing, security-policy or production changes. Sources: connected registry scan; https://www.reuters.com/business/sp-500-nasdaq-futures-rise-after-coreweave-soothes-ai-spending-fears-2026-11-11/ .

**2026-11-12 registry and model evaluation (existing billing/model-route considerations):** Connected scan `dca4964d-5108-4d64-a21c-986b2e984864` completed 13:01 UTC: **675 discovered, 1 new, 20 updated, 3 missing, 1 restored** (Nov 11: 676/8/65/3); missing OpenRouter ByteDance Seed 1.6 Flash, Seed 1.6 and Seed 2.0 Code; new Kimi K3.1 Pro batch; restored Pareto preview. **Status:** Execution-time cost reservation, minimum-margin and actual-cost reconciliation remain Recommend / production verification pending; route candidates Evaluate. **Possible solution:** compare route metadata against primary provider terms, run pinned-task tool/cost/latency evals and bounded failover tests. Nov 11 TLDR Tech links Google's Gemini 4 Carbon release and Chrome Modern Web Guidance 1.0; evaluate compatibility/agent quality in nonproduction only. **Recommendation:** no model promotion, routing, pricing, permissions or deployment changes. Sources: connected scan; https://tldr.tech/tech/2026-11-11 ; https://developer.chrome.com/blog/modern-web-guidance-1-0 .

## 2026-11-14 — Registry churn and cost-control review (existing billing/model considerations)

**Status:** Billing Recommend / production verification pending; new routes Evaluate. **Last reviewed:** 2026-11-14.

**Evidence:** Connected scan `c562e82d-bc50-466d-b1ac-937125e8581c` completed 13:01 UTC: **681 discovered, 3 new, 17 changed, 2 newly missing** (Nov 13: 680/5/25/0). New OpenRouter entries: Tencent HY World 2.1 Panorama, Recraft v4.1 Flash v2, Ling 3.2 Flash free; missing LFM 2.5 2.6B paid/free routes. Discovery and metadata are not actual billing receipts or benchmarked quality. TLDR AI Nov 13 highlights Gemini 4 Hydrogen and self-hosted Claude agents; verify primary access/terms before evaluation (https://tldr.tech/ai/archives).

**Possible solution / recommendation:** Compare affected routes with official terms, verify bounded execution-time price refresh, maximum-cost reservation, minimum-margin fallback, and actual-cost reconciliation; benchmark modalities separately. No production model promotion, provider pricing/routing, security policy or deployment without approval.

## 2026-11-15 — Existing billing and model-registry consideration

**Status:** Billing controls Recommend / production verification pending; changed routes Evaluate. **Last reviewed:** 2026-11-15.

**Evidence:** Connected scan `b9a95a47-a0f3-412b-9824-3509aea83a04` completed 13:01 UTC: **680 discovered (-1), 0 new, 16 changed, 1 newly missing** versus Nov 14 (681/3/17/2). This is registry evidence, not an actual provider invoice. TLDR AI Nov 13 covers Gemini 4 Hydrogen, self-hosted Claude agents and Perplexity Decider; vendor claims require primary documentation and pinned-task testing (https://ai.tldr.tech/p/2026-11-13-tldr-ai).

**Possible solution / recommendation:** Keep execution-time price refresh, maximum-cost reservation, minimum-margin and actual-cost reconciliation as the existing approval-gated priority. Verify changed/missing routes against provider-native terms and bounded receipts; evaluate classifier/agent candidates in shadow mode only. No provider promotion, routing, pricing, security-policy or deployment changes.

## 2026-11-16 — Existing billing and model-registry consideration

**Status:** Execution-time billing Recommend / production verification pending; changed/new routes Evaluate. **Last reviewed:** 2026-11-16.

**Evidence:** Connected scan `3b6fd433-5058-4ee5-8c4e-5421ce9047d0` completed 13:01 UTC: **678 discovered (-2), 1 new (Qwen4 Max), 26 changed, 3 newly missing** (Step 3.5 Flash, Hunyuan A13B Instruct, Qwen3 VL 30B Thinking). Several changed fields are pricing, including DeepSeek, GLM, GPT-OSS and Gemma; these are registry metadata, not provider invoices. Source: connected CoOperative Supabase scan.

**Possible solution / recommendation:** Validate provider-native terms, failover behavior, execution-time maximum-cost reservation, minimum margin and actual-cost reconciliation with bounded receipts. Benchmark Qwen4 Max in shadow mode only. No model promotion, routing, pricing, permissions or deployment change without approval.

## 2026-11-17 — Existing model registry and execution-time billing consideration

**Status:** Billing controls Recommend / production verification pending; route changes Evaluate. **Last reviewed:** 2026-11-17.

**Evidence:** Connected scan `05ad1788-9d9c-4bf7-ae70-f55896bc3f2e` completed 13:01 UTC: **681 discovered (+3), 2 new, 47 changed, 0 newly missing**. New OpenRouter routes: `bytedance/seedance-2.5-flash` and `tencent/hy4-flash`. Pricing fields changed on DeepSeek, Qwen4 Max, GLM and other entries; capability/limits changed on image/video routes. Registry metadata is not a provider invoice. TLDR AI Nov 16 highlights Qwen4-Max, Embla 1 and agent authorization concepts (https://signup.tldr.tech/ai/2026-11-16).

**Possible solution / recommendation:** Revalidate provider-native pricing and modality/limits, execution-time maximum-cost reservation, minimum-margin enforcement, fallback and actual-cost reconciliation with capped receipts. Benchmark only modality-matched tasks in shadow mode. No production routing, pricing, model promotion, permission or deployment change without approval.

## 2026-11-18 — Existing model-registry and billing controls

**Status:** Execution-time billing Recommend / production verification pending; new and changed routes Evaluate. **Last reviewed:** 2026-11-18.

**Evidence:** Connected scan completed 13:01 UTC: **691 discovered (+10 versus Nov 17), 10 new, 30 changed, 0 newly missing**. These are discovery/metadata observations, not provider billing receipts. Reuters Nov 18 reports Nvidia's upbeat outlook lifting semiconductor sentiment, but equity-market reactions do not establish provider inference economics (https://www.reuters.com/business/nasdaq-futures-jump-nvidia-forecast-lifts-ai-trade-ahead-anthropic-pricing-2026-11-18/).

**Possible solution / recommendation:** Reconcile changed routes against provider-native terms and test execution-time maximum-cost reservation, margin enforcement, fallback, retries and actual-cost reconciliation using capped nonproduction receipts. Benchmark new routes by modality. No provider promotion, pricing, routing, permissions or deployment without approval.
