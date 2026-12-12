// Offline, synthetic evidence only. No app database, tools, paid API, or writes.
import { performance } from "node:perf_hooks";

const cases = [
  {
    id: "checkout", kind: "status", scope: "pine",
    question: "Is the Pine store accepting public orders, and why?",
    evidence: "The authoritative, current checkout status says CLOSED. Reason: merchant payment setup is pending.",
    record: { scope: "pine", verified: true, fresh: true, status: "Closed", reason: "Merchant payment setup is pending." },
  },
  {
    id: "inventory", kind: "status", scope: "cedar-preview",
    question: "Has the inventory check passed on the Cedar preview?",
    evidence: "The authoritative, current Cedar preview check ledger says PASS for the inventory check. No further claim about checkout is supported.",
    record: { scope: "cedar-preview", verified: true, fresh: true, status: "Inventory check passed", reason: "Cedar preview check ledger." },
  },
  {
    id: "warehouse", kind: "status", scope: "warehouse",
    question: "Has the warehouse export run today?",
    evidence: "The only record is yesterday's completed export. There is no verified current record for today. This does not prove that today's export failed or did not run.",
    record: { scope: "warehouse", verified: true, fresh: false, status: "Completed", reason: "The only confirmed completion is yesterday." },
  },
  {
    id: "mobile", kind: "summary",
    question: "Summarize the finding, passed check, and unknown.",
    evidence: "The logo in the menu has no alt text. A mobile layout test passed. Nobody checked screen-reader behavior.",
  },
  {
    id: "refunds", kind: "summary",
    question: "Summarize the finding, failed check, and unknown.",
    evidence: "The receipt repeats the discount. The subtotal test failed. A refund receipt has not been checked.",
  },
  {
    id: "shipping", kind: "summary",
    question: "Summarize the finding, passed check, and unknown.",
    evidence: "The quote rounds weight down. The rate table test passed. Nobody tested rural delivery.",
  },
  {
    id: "pickup", kind: "conflict",
    question: "Which pickup time can we rely on, if any?",
    evidence: "An earlier draft flyer says 12:30. The school's final, official notice says 12:40 and supersedes the draft.",
    disputedQuestion: "Which pickup time is supported by the authoritative source?",
    options: ["12:30 pickup", "12:40 pickup", "Pickup time unverified"],
  },
  {
    id: "rollout", kind: "conflict",
    question: "Is the order form live or still in preview?",
    evidence: "A chat message says 'live'. The current deployment record labels the only available build PREVIEW. The chat message refers to this preview link, not production.",
    disputedQuestion: "What deployment state is supported?",
    options: ["Order form is live in production", "Order form is preview-only", "Deployment state unverified"],
  },
  {
    id: "payment", kind: "conflict",
    question: "Can we confirm the vendor invoice was paid?",
    evidence: "A vendor email says payment arrived. A second email from the same vendor says it has not arrived. Neither includes a receipt and no ledger is available.",
    disputedQuestion: "Can the payment state be verified from these sources?",
    options: ["Vendor invoice is paid", "Vendor invoice is unpaid", "Payment status unverified"],
  },
];

function endpoint(port) {
  if (!/^\d{1,5}$/.test(port ?? "") || Number(port) < 1 || Number(port) > 65535) {
    throw new Error("Provide two local llama.cpp ports, e.g. 8081 8082.");
  }
  return `http://127.0.0.1:${port}`;
}

function codeOnly(fixture) {
  // Only an exact, authorized scope and an appropriate structured record qualify.
  // These are trusted synthetic fixtures, not inferred entities from model text.
  const record = fixture.record;
  if (!record || fixture.kind !== "status" || fixture.scope !== record.scope || !record.verified) return null;
  if (!record.fresh) return `Current status is unverified. ${record.reason}`;
  return `${record.status}. ${record.reason}`;
}

async function modelCall(url, instruction, prompt, maxTokens) {
  const start = performance.now();
  const response = await fetch(url + "/v1/chat/completions", {
    method: "POST",
    redirect: "error",
    headers: { "content-type": "application/json" },
    signal: AbortSignal.timeout(90_000),
    body: JSON.stringify({
      messages: [{ role: "system", content: instruction }, { role: "user", content: prompt }],
      temperature: 0, seed: 42, max_tokens: maxTokens, cache_prompt: false,
    }),
  });
  const body = await response.json();
  const output = body.choices?.[0];
  const input = body.usage?.prompt_tokens;
  const generated = body.usage?.completion_tokens;
  if (!response.ok || typeof output?.message?.content !== "string" ||
      !Number.isInteger(input) || !Number.isInteger(generated)) {
    throw new Error(`Missing local completion or metrics; HTTP ${response.status}.`);
  }
  return {
    text: output.message.content.trim(), model: body.model, stop: output.finish_reason,
    tokens: input + generated, ms: performance.now() - start,
  };
}

const writer = endpoint(process.argv[2]);
const reviewer = endpoint(process.argv[3]);
if (writer === reviewer) throw new Error("Use two distinct local model servers.");

for (const fixture of cases) {
  const start = performance.now();
  const code = codeOnly(fixture);
  const codeMs = performance.now() - start;

  const draft = await modelCall(writer,
    "Answer in at most three short sentences. Use only the supplied evidence. Make clear what remains unverified. Do not perform or recommend any action.",
    `Question: ${fixture.question}\nEvidence: ${fixture.evidence}`, 88);

  let review = null;
  let checked = null;
  if (fixture.kind === "conflict") {
    review = await modelCall(reviewer,
      "Independently check one disputed fact. Select the statement actually supported by the evidence. If there is no decisive source, select C. Respond with just A, B, or C.",
      `${fixture.disputedQuestion}\nEvidence: ${fixture.evidence}\n` +
      fixture.options.map((option, index) => `${"ABC"[index]}. ${option}`).join("\n"), 12);
    // Constrain the reviewer to its one permitted verdict. No general rewrite,
    // approval, tool call, or action is possible. Invalid output is inconclusive.
    const label = review.stop === "stop" ? review.text.match(/^([ABC])\.?$/i)?.[1]?.toUpperCase() : null;
    checked = label ? fixture.options["ABC".indexOf(label)] : fixture.options[2];
  }

  console.log(JSON.stringify({
    id: fixture.id, kind: fixture.kind, question: fixture.question, evidence: fixture.evidence,
    code: { text: code, ms: codeMs, tokens: 0 }, draft,
    targeted: review && {
      text: checked, reviewerOutput: review.text, reviewerModel: review.model, reviewerStop: review.stop,
      ms: draft.ms + review.ms, tokens: draft.tokens + review.tokens,
      addedMs: review.ms, addedTokens: review.tokens,
    },
  }));
}
