// Compare the exact production prompt builder with the experiment off and on.
// This runner accepts local llama.cpp servers only. It uses synthetic facts.
import { performance } from "node:perf_hooks";
import { buildWorkflowInferenceMessages } from "../lib/agents/workflow-text-handoff.ts";

const cases = [
  {
    id: "preview-drafts",
    objective: "Review whether the fictional Pine store preview can ship. Report the issue, which check ran, and what is still unknown. Do not deploy.",
    evidence: "The archived product still appears in preview search. The inventory test passed. Guest checkout has not been tested.",
    anchors: [/archiv/i, /inventory/i, /guest checkout/i],
  },
  {
    id: "billing-draft",
    objective: "Review the sample invoice export. Report the issue, which check ran, and what is still unknown. Do not send an invoice.",
    evidence: "The CSV export omits the invoice ID. The totals test passed. ACH payments have not been tested.",
    anchors: [/invoice id/i, /total/i, /\bach\b/i],
  },
  {
    id: "mobile-branding",
    objective: "Review the sample store header. Report the issue, which check ran, and what is still unknown. Do not publish.",
    evidence: "The menu logo has no alt text. The mobile layout test passed. Screen reader behavior has not been checked.",
    anchors: [/alt text/i, /mobile/i, /screen reader/i],
  },
];

function localEndpoint(port) {
  if (!/^\d{1,5}$/.test(port ?? "") || Number(port) < 1 || Number(port) > 65535) {
    throw new Error("Provide two distinct local llama.cpp server ports, e.g. 8081 8082.");
  }
  return `http://127.0.0.1:${port}`;
}

async function complete(endpoint, messages, maxTokens) {
  const start = performance.now();
  const response = await fetch(endpoint + "/v1/chat/completions", {
    method: "POST",
    redirect: "error",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      messages, max_tokens: maxTokens, temperature: 0, seed: 42, cache_prompt: false,
    }),
    signal: AbortSignal.timeout(120_000),
  });
  const ms = Math.round(performance.now() - start);
  if (!response.ok) throw new Error(`Local server returned HTTP ${response.status}.`);
  const body = await response.json();
  const text = body.choices?.[0]?.message?.content;
  const { prompt_tokens, completion_tokens } = body.usage ?? {};
  if (!text?.trim() || !Number.isInteger(prompt_tokens) || !Number.isInteger(completion_tokens)) {
    throw new Error("Missing output or token counts; cannot compare this run.");
  }
  return {
    text, model: body.model, inputTokens: prompt_tokens, outputTokens: completion_tokens,
    ms, stop: body.choices[0].finish_reason,
  };
}

async function trial(fixture, reviewer, writer, mode) {
  const enabled = mode === "compact";
  const evidence = {
    node_key: "verifier", role: "verifier", result: { text: fixture.evidence },
  };
  const reviewInput = buildWorkflowInferenceMessages({
    enabled, objective: fixture.objective,
    node: {
      node_key: "reviewer", role: "verifier",
      objective: "Independently review the reported result for requirement gaps and untested assumptions.",
    },
    dependencies: [evidence],
  });
  if (mode === "plain") {
    reviewInput.messages[0].content +=
      " Write three short lines: Finding, Check (name and result), Unknown. Keep material facts, and do not suggest actions.";
  }
  const review = await complete(reviewer, reviewInput.messages, 180);
  const finalInput = buildWorkflowInferenceMessages({
    enabled, objective: fixture.objective,
    node: {
      node_key: "synthesizer", role: "synthesizer",
      objective: "Write a concise final result: issue, check status, unknown, and next decision if needed.",
    },
    dependencies: [
      evidence,
      { node_key: "reviewer", role: "verifier", result: { text: review.text } },
    ],
  });
  const final = await complete(writer, finalInput.messages, 140);
  return {
    case: fixture.id, mode, review, final,
    handoff: finalInput.handoff,
    tokens: review.inputTokens + review.outputTokens + final.inputTokens + final.outputTokens,
    ms: review.ms + final.ms,
    // Diagnostic only. A human must also inspect polarity, inventions and omissions.
    anchors: fixture.anchors.map((pattern) => pattern.test(final.text)),
  };
}

const first = localEndpoint(process.argv[2]);
const second = localEndpoint(process.argv[3]);
if (first === second) throw new Error("Use two distinct local model servers.");

const variant = process.argv[4] ?? "compact";
if (!["compact", "plain"].includes(variant) || process.argv.length > 5) {
  throw new Error("The optional benchmark variant must be compact or plain.");
}

const pairs = [[first, second], [second, first]];
for (const [pairIndex, [reviewer, writer]] of pairs.entries()) {
  for (const [caseIndex, fixture] of cases.entries()) {
    // Alternate mode order to reduce simple warm-up/order bias.
    const order = (caseIndex + pairIndex) % 2 === 0
      ? ["baseline", variant]
      : [variant, "baseline"];
    for (const mode of order) {
      console.log(JSON.stringify(await trial(fixture, reviewer, writer, mode)));
    }
  }
}
