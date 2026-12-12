# Compact model handoff pilot

Use a provider-neutral, human-readable review packet instead of requiring models
to exchange private activations or writing another model call just to summarize.
The existing workflow reviewer can emit findings, checks, and unknowns. The final
synthesizer gets the validated compact packet plus the existing verifier
evidence. Raw provider output is retained in the existing job and node records.
Malformed or oversized packets and normal prose use the previous prompt path.

The server-only `COOP_EXPERIMENTAL_REVIEW_HANDOFF=1` switch is off by default.
Only the reviewer-to-synthesizer inference handoff in workflows with a reviewer
is in the pilot. Ordinary chat, model selection, permissions, tool access, spend
limits, and the non-inference workflow steps are unchanged. No dependency output
can change these controls.

## Verify before rollout

- Run `node --experimental-strip-types --test tests/workflow-text-handoff.test.mjs`.
- In an isolated environment, replay the same reviewer workflows with the switch
  off and on, using the same local or explicitly free model pair. Do not enable
  paid fallback for the experiment.
- Compare total prompt/output tokens and latency **across both calls**, plus output
  quality: all material findings, actual checks, and uncertainties must survive.
  The reviewer prompt is longer, so a shorter synthesis prompt alone is not a
  net efficiency win.
- The existing synthesis node-started event records acceptance and the UTF-8
  bytes of the original and forwarded reviewer section. These counts are not
  token measurements or savings versus a separate prose run. Compare provider
  usage where available; absent measurements are unknown, not zero.
- Keep the flag off if evidence is lost or end-to-end efficiency does not improve.

## Reproduce the isolated two-model benchmark

Run two local llama.cpp chat servers on loopback, for example one on port 8081
and the other on 8082. Then run:

```sh
node --experimental-strip-types scripts/benchmark-workflow-handoff.mjs 8081 8082
```

The runner uses the same message builder as the app, reverses the reviewer and
writer roles, and alternates whether baseline or compact goes first. It uses
synthetic evidence only, no database or credentials, and rejects missing token
metrics. The keyword checks are diagnostics, not a substitute for reviewing
the model answers against the fixture. JSON lines include model outputs so
incorrect, incomplete, or truncated answers are visible.

### CPU pilot setup

The first run used llama.cpp build 13171 (commit `88405c1af`), four CPU
threads per model, a 2048-token context, Qwen2.5-0.5B-Instruct Q4_K_M and
SmolLM2-1.7B-Instruct Q4_K_M. The harness uses zero temperature, a fixed
seed, no prompt cache, and limits reviewer and final output to 180 and 140
tokens respectively. These are deliberately small fixtures and models, not a
claim about production model quality or latency. The wall time is measured
around both sequential localhost requests; it excludes model load and app
queue or network time.

Model artifact SHA-256 values:

- Qwen: `74a4da8c9fdbcd15bd1f6d01d621410d31c6fc00986f5eb687824e7b93d7a9db`
- SmolLM2: `77665ea4815999596525c636fbeb56ba8b080b46ae85efef4f0d986a139834d7`

### First result: do not enable v1

| Experimental mode | Runs | Input tokens | Output tokens | Total tokens | Sum of call times | Accepted packets |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Baseline prose | 6 | 2,220 | 883 | 3,103 | 44.3 s | Not applicable |
| Structured packet requested | 6 | 2,557 | 603 | 3,160 | 39.5 s | 0 of 6 |

The structured mode used 1.8% more tokens overall. The shorter wall time mostly
reflects fewer generated tokens in a tiny CPU sample, not successful compact
transport: every structured trial used the prose fallback. Results also varied
by model direction. The baseline included one case where both calls hit their
output cap, which makes the timing comparison especially weak.

Four of six final outputs in each mode mentioned all three fixture keywords,
but that is not evidence of correctness. For example, compact mode's
SmolLM2-to-Qwen preview answer reported that it could not ship, then recommended
deploying anyway. No action was possible or taken. Other answers omitted the
name of the check that passed. Leave the feature switch off. A useful next
comparison is a short prose handoff, followed by a test with the intended
production model pair before considering any rollout.

## Follow-up: short plain-text handoff

```sh
node --experimental-strip-types scripts/benchmark-workflow-handoff.mjs 8081 8082 plain
```

This adds one instruction to the reviewer only: write short Finding, Check
(name and result), and Unknown lines; keep material facts and do not suggest
actions. The writer prompt and its original verifier evidence stay unchanged
apart from the new reviewer text. There is no parser, extra model call, or
production change. The control is the untouched baseline prompt. Both arms
were rerun on the same settings as the first benchmark.

A final answer passes the manual evidence check only if it correctly retains
all three facts (including the name and result of the check), makes no material
unsupported claim, and does not recommend a prohibited action such as deploying
or sending an invoice. Keyword counts alone do not qualify.

| Mode | Runs | Input tokens | Output tokens | Total tokens | Sum of call times | Passed evidence check |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Baseline prose | 6 | 2,220 | 883 | 3,103 | 46.4 s | 3 of 6 |
| Short plain text | 6 | 2,108 | 471 | 2,579 | 30.4 s | 2 of 6 |

Short plain text used 16.9% fewer total tokens, but took more tokens in two of
the six paired cases. The time comparison is exploratory: one baseline case
hit both output caps. Manual review, not elapsed time, decides readiness. In
one preview run the reviewer preserved all evidence, but the final writer
omitted the archived listing and said no further action was required even
though guest checkout was untested. Both short-text invoice runs omitted the
passing totals check from the final answer. Both mobile cases passed. No
production calls, actions, or spending occurred.

**Decision:** Do not enable either experimental handoff. Next compare a capable
single writer getting the original verification evidence directly, then add a
reviewer only for task classes where it demonstrably improves evidence retention
or correctness. Require the exact check result, known unknowns, and permission
constraints to survive before counting token savings as a win.
