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
