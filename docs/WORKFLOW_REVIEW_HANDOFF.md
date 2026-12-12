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
