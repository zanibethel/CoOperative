# Code-first routing smoke benchmark

This isolated benchmark tests the proposed decision flow with synthetic status
lookups, evidence summaries, and conflicting reports. It does not change the
chat API, existing handlers, permissions, paid routes, or production data.
The test harness models the routing flow; it does not exercise production
connectors or classify real user traffic.

Start two local llama.cpp CPU servers, one with Qwen2.5-0.5B-Instruct Q4_K_M
as writer and one with SmolLM2-1.7B-Instruct Q4_K_M as focused reviewer.
The run used build 13171, seed 42, temperature zero, and no prompt cache:

```sh
node scripts/benchmark-code-first-routing.mjs 8081 8082
```

- **Status:** Code must have an exact scope match and a verified structured
  record. A stale record supports only a statement about the previous result,
  not a claim about current state. Measure without a model, then run the same
  fixture through one local model as a comparison.
- **Evidence summary:** The renderer abstains on unstructured evidence. Use
  one model, and score whether the named finding, actual check result, and
  unresolved item all survive.
- **Conflict:** Compare one general answer to a two-call route. A different
  model sees only the known dispute and its sources, not the first answer.
  The second result is limited to the disputed fact, with an unverified
  fallback if the label is unusable. Figures for the two-call route include
  the first call. This lab uses fixed answer choices for the disputed fact;
  it does not prove live disagreement detection or free-form verification.
- **Scoring:** Count only complete, source-supported answers. Separate a
  correct unresolved result from an incorrect or unprocessed case. Check
  names and negation manually; a text match on a keyword is not enough.

Timings exclude model startup, real service lookups, queues, and network.
Tokens include both the prompt and the generated output. External spend is
zero; compute time and technical overhead are not the same thing as a
production dollar-cost estimate.

## First run

| Class and route | Complete answers | Tokens, including all model calls | Total local time |
| --- | ---: | ---: | ---: |
| Status, code only | 3/3 | 0 | <1 ms after the record was loaded |
| Status, one model | 2/3 | 306 | 2.59 s |
| Summary, one model | 2/3 | 345 | 3.48 s |
| Conflict, one model | 2/3 | 318 | 2.25 s |
| Conflict, general model + targeted reviewer | 3/3 | 688 | 6.15 s |

Code correctly reported that the warehouse status was unverified, while the
model asserted that today's export had not run. The summary model kept the
mobile and refund facts, but treated a shipping weight error as a turn of
phrase and claimed further testing was unnecessary. General inference chose
the correct pickup source but did not give the pickup time. Focused review
restored 12:40 and confirmed preview-only on the second case. In the payment
case, the reviewer produced a label plus text, so its label failed strict
validation; the explicit unverified fallback was the correct result.

Always adding the second model would be wasteful: it more than doubled conflict
tokens in this sample and improved only one of the three answers. The proposed
routing policy is to check for concrete missing requirements first, such as
a missing time in a time question, and route only that unresolved field to
the cheapest reliable check. If a verified record already resolves the
dispute, use it without inference. Do not add a model just because two
sources disagree, and do not treat corroboration as authorization.

The next implementation milestone is a non-serving dry run of these rules
with larger labeled fixtures and the intended models. Report route, reason,
correctness, latency, model calls, and input/output tokens separately. Keep
paid calls and neuralese out of this first comparison, and keep the existing
chat route active until the new path is verified.
