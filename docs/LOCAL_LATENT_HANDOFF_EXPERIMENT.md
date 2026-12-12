# Local Qwen latent-state handoff

This is an offline, synthetic benchmark. It adds no CoOperative chat route, no
Unison transport, no hosted call, no tools, and no permissions. The checkpoint
is Qwen2.5-0.5B-Instruct at Hugging Face revision
`7ae557604adf67be50417f59c2c2f167def9a775`, with PyTorch 2.7.1 CPU,
Transformers 4.53.3, four threads, bfloat16, and greedy decoding. Both logical
roles use the same local weights. Evidence and final answers remain readable.

```sh
HF_HUB_OFFLINE=1 TRANSFORMERS_OFFLINE=1 python scripts/benchmark-latent-handoff.py /path/to/local/qwen-checkpoint
```

- **Direct:** One role sees the original evidence and instructions in a single
  prompt and produces the final answer.
- **Cache only:** The sender reads the prefix. The receiver gets cloned
  key/value tensors for that prefix, not the prefix's token IDs. It then reads
  the same final instructions and answers.
- **Latent:** The sender also feeds back eight continuous final-layer hidden
  states, scaled to the input embedding norm, with no intermediate token
  sampling or text. The receiver gets a fresh cache copy containing both the
  prefix and the eight additional positions. The writer sees only the final
  instructions as new text.

This is a minimal [LatentMAS-inspired experiment](https://arxiv.org/abs/2511.20639),
not the paper's full multi-agent protocol. The same-checkpoint, tied-embedding
method does not test adapters or arbitrary cross-model compatibility. The
cache-only control separates prefix-cache sharing from adding latent positions.
Comparing logits establishes whether those positions change computation, not
whether any effect is useful reasoning rather than a position or norm effect.
The cache sizes are the sum of copied tensor storage, not a network measurement.
Wall time covers prefill, feedback, cache copy, and generation, but not model
load, network transfer, or application queueing. The weight instance is shared
by two logical roles in one process; no separate Unison node was used.

## First run: transfer worked; do not enable

| Mode | Cases with complete, accurate evidence | Input text tokens | Final text tokens | Extra latent steps | Total local time |
| --- | ---: | ---: | ---: | ---: | ---: |
| Direct original evidence | 2/3 | 290 | 83 | 0 | 6.39 s |
| Cache-only transfer | 2/3 | 290 | 83 | 0 | 6.05 s |
| Latent transfer | 1/3 | 290 | 120 | 24 | 9.59 s |

All three cache-only answers matched the direct answers exactly. The eight
continuous positions per case increased the transferred cache by 98,304 bytes
per case; the receiver's first-token logits changed in all three latent runs.
None of the calls hit its generation cap. Cache-only and direct timing are too
close in this sample to distinguish. The latent path was about 50% slower than
direct on the three fixtures, even before any network transfer.

The mobile layout case improved with latent transfer: it named the passing
layout test and noted that screen reader behavior was unchecked. But the preview
answer omitted that the visible product was archived, and the invoice answer
called the evidence insufficient even while repeating the missing invoice ID
and passing totals check. Direct answered those two cases correctly.

Do not wire this path into live CoOperative or replace readable evidence with
tensors. A meaningful next study would use the intended larger checkpoint on
an owned node and a bigger fixture set; keep the single-model source-reading
baseline and the cache-only control. The safe efficiency candidate remains a
single model reading the original evidence directly for bounded cases.

Safetensors SHA-256:
`fdf756fa7fcbe7404d5c60e26bff1a0c8b8aa1f72ced49e7dd0210fe288fb7fe`.

## Follow-up: shorter latent paths

```sh
HF_HUB_OFFLINE=1 TRANSFORMERS_OFFLINE=1 python scripts/benchmark-latent-handoff.py /path/to/local/qwen-checkpoint --sweep 0,1,2,4 --repeats 2
```

The same model, CPU settings, source, and final-answer prompt are used in
each arm. Zero means cache-only, not the separate direct-reading control.
There are two repeats per case per arm, rotating the arm order by case and
reversing it on the second repeat. The JSONL records direct prefill or
sender prefill, latent feedback, cache copy, receiver prefill, and final
decoding separately. The measurements do not include model loading or a
network hop.

Score a case as complete only if the answer preserves the original finding,
the name and result of the check, and what remains untested, without adding
a conflicting fact or action. Count a fixture only when both repeats pass.
Whether a setting is faster is secondary to whether it keeps the evidence.

### Sweep result: one step is the only variant worth another test

| Path | Complete evidence, both repeats | Final text tokens, 6 runs | Median local time | Total local time |
| --- | ---: | ---: | ---: | ---: |
| Direct | 2/3 | 166 | 1.94 s | 12.66 s |
| 0 steps (cache-only) | 2/3 | 166 | 2.03 s | 13.00 s |
| 1 latent step | 3/3 | 166 | 2.04 s | 12.43 s |
| 2 latent steps | 2/3 | 246 | 2.56 s | 17.94 s |
| 4 latent steps | 2/3 | 218 | 2.80 s | 17.45 s |

The two-step invoice answer contained all required facts before it repeated
itself and hit the generation cap in both repeats; the content score above
does not make a truncated reply acceptable. Two and four steps both lost that
the product visible in search was archived. One step kept all facts in both
repeats and corrected the direct model's screen-reader omission. It was about
2% faster on total time but about 5% slower on median time. These six timings
per arm do not establish a speed advantage.

One step took roughly 48 ms per run in feedback. Its final decoding took
9.73 of the 12.43 seconds across its six runs, about 78%. Copying the cache
locally was negligible here; this does not measure sending it over a network.
Keep direct as the default. If running a larger trial, compare direct versus
one step on a broader fixture set; leave the two- and four-step settings out
unless a new quality result justifies them. No production changes were made.

## Follow-up: shorter final answers

```sh
HF_HUB_OFFLINE=1 TRANSFORMERS_OFFLINE=1 python scripts/benchmark-latent-handoff.py /path/to/local/qwen-checkpoint --brief-prompt-test --repeats 2
```

The checkpoint and decoder settings are unchanged. The experiment crosses
direct reading and one latent step with the original three-line instructions
and an instruction for three short phrases with no labels or repetition.
Neither arm gets a lower token limit. Alongside the three original fixtures,
three new cases test a failed shipping check, a duplicate receipt discount,
and the wrong theme on a preview link. Check final outputs manually for the
specific finding, the named check and its true result, and the exact unresolved
item, with no invented facts or actions. A case counts only if both repeats
pass. Model load and operational overhead are excluded from timing.

| Path and final instructions | Evidence preserved in both repeats | Generated tokens (12 trials) | Median time | Total time |
| --- | ---: | ---: | ---: | ---: |
| Direct, standard | 3/6 | 340 | 2.62 s | 31.83 s |
| Direct, brief | 5/6 | 344 | 2.54 s | 30.37 s |
| One latent step, standard | 5/6 | 366 | 2.67 s | 34.80 s |
| One latent step, brief | 3/6 | 418 | 2.34 s | 37.85 s |

The score is for facts as read by a person, not compliance with the exact
delimiters. The brief direct answer sometimes used labels or reordered the
phrases. The brief latent answer reversed the passing totals check, omitted
that the visible product was archived, and twice hit the output cap on the
preview-link case. The standard latent answer also failed that case by
contradicting the source's check and uncertainty. The direct brief result
looks better on factual retention in this small sample, but none of the
brief prompts reduced output tokens. The median alone conceals the two
long, truncated latent-brief answers.

Do not change production on this evidence. For routine responses whose
finding, named check result, and unknown are already verified application
fields, test rendering those fields directly instead of using a generation
call. For work that needs judgment, keep the readable evidence and benchmark
on the intended model and larger examples before choosing a route.
