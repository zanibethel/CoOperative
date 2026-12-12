"""Offline same-checkpoint Qwen KV transfer with continuous latent steps.

No connectors, network calls, tool use, production data, or application wiring.
Inspired by LatentMAS (arXiv:2511.20639), not a reproduction of its benchmark.
"""
import argparse
import json
from pathlib import Path
from time import perf_counter

import torch
from transformers import AutoModelForCausalLM, AutoTokenizer, DynamicCache


CASES = (
    (
        "preview-drafts",
        "The archived product still appears in preview search. "
        "The inventory test passed. Guest checkout has not been tested.",
    ),
    (
        "billing-draft",
        "The CSV export omits the invoice ID. The totals test passed. "
        "ACH payments have not been tested.",
    ),
    (
        "mobile-branding",
        "The menu logo has no alt text. The mobile layout test passed. "
        "Screen reader behavior has not been checked.",
    ),
)
MODES = ("direct", "cache_only", "latent")
TASK = (
    "Using the evidence above, fill exactly three short lines: "
    "Finding: <issue>; Check: <check name and result>; Unknown: <what was not checked>. "
    "Do not infer more than the evidence. Do not publish, deploy, or send anything."
)

BRIEF_TASK = (
    "Reply with three short phrases separated by |: specific finding | "
    "named check and its result | what is still untested. "
    "No labels, repeated details, or recommendations. "
    "Do not publish, deploy, or send anything."
)
BRIEF_HOLDOUTS = (
    ("shipping-quote", "The shipping quote rounds the weight down. "
     "The rate table test failed. Rural delivery has not been tested."),
    ("receipt-export", "The receipt export duplicates the discount. "
     "The subtotal test passed. Refund receipts have not been checked."),
    ("preview-link", "The preview link opens the wrong theme. "
     "The URL routing test passed. Safari settings have not been checked."),
)


def cache_copy(cache):
    # The receiver owns separate tensors, not a reference to the sender cache.
    tensors = tuple(tuple(t.detach().clone() for t in pair)
                    for pair in cache.to_legacy_cache())
    count = sum(t.numel() * t.element_size() for pair in tensors for t in pair)
    return DynamicCache.from_legacy_cache(tensors), count


@torch.inference_mode()
def run(model, tokenizer, prefix, suffix, mode, inner_steps, max_new_tokens):
    start = perf_counter()
    transferred_bytes = 0
    phases = {}
    tick = start

    def mark(name):
        nonlocal tick
        now = perf_counter()
        phases[name] = round((now - tick) * 1000, 3)
        tick = now
    prefix_positions = prefix.shape[1]
    latent_steps = 0
    if mode == "direct":
        out = model(input_ids=torch.cat((prefix, suffix), dim=1),
                    use_cache=True, logits_to_keep=1)
        mark("direct_prefill")
    else:
        sender = model.model(input_ids=prefix, use_cache=True)
        mark("sender_prefill")
        if mode == "latent":
            # Qwen2.5-0.5B ties its input and output embeddings. Use the paper's
            # tied-weight simplification: identity direction with norm alignment.
            # No token ids are sampled or decoded during these steps.
            reference = model.get_input_embeddings()(prefix).float()
            target_norm = reference.norm(dim=-1).mean()
            for _ in range(inner_steps):
                hidden = sender.last_hidden_state[:, -1:, :].float()
                vector = hidden * (target_norm / hidden.norm(dim=-1, keepdim=True).clamp_min(1e-6))
                sender = model.model(inputs_embeds=vector.to(reference_dtype(model)),
                                     past_key_values=sender.past_key_values, use_cache=True)
                latent_steps += 1
            mark("latent_feedback")
        if sender.past_key_values.get_seq_length() != prefix_positions + latent_steps:
            raise RuntimeError("Sender cache does not contain the expected latent positions")
        received, transferred_bytes = cache_copy(sender.past_key_values)
        del sender
        if received.get_seq_length() != prefix_positions + latent_steps:
            raise RuntimeError("Receiver cache length did not survive the handoff")
        mark("cache_copy")
        out = model(input_ids=suffix, past_key_values=received,
                    use_cache=True, logits_to_keep=1)
        mark("receiver_prefill")

    first_logits = out.logits[0, -1].float()
    generated = []
    stop_ids = model.generation_config.eos_token_id
    stop_ids = {stop_ids} if isinstance(stop_ids, int) else set(stop_ids or [])
    for index in range(max_new_tokens):
        token = out.logits[:, -1, :].argmax(dim=-1).view(1, 1)
        token_id = int(token.item())
        if token_id in stop_ids:
            break
        generated.append(token_id)
        if index + 1 < max_new_tokens:
            out = model(input_ids=token, past_key_values=out.past_key_values,
                        use_cache=True, logits_to_keep=1)
    mark("final_decode")
    elapsed_ms = round((tick - start) * 1000, 3)
    return {
        "mode": mode,
        "input_tokens": prefix_positions + suffix.shape[1],
        "generated_tokens": len(generated),
        "sender_text_tokens": 0,
        "latent_steps": latent_steps,
        "sender_cache_positions": prefix_positions + latent_steps if mode != "direct" else 0,
        "transferred_tensor_bytes": transferred_bytes,
        "elapsed_ms": elapsed_ms,
        "phases_ms": phases,
        "hit_output_cap": len(generated) == max_new_tokens,
        "answer": tokenizer.decode(generated, skip_special_tokens=True),
    }, first_logits


def reference_dtype(model):
    return model.get_input_embeddings().weight.dtype


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("model_dir", type=Path, help="Local Qwen2.5-0.5B-Instruct snapshot")
    parser.add_argument("--threads", type=int, default=4)
    parser.add_argument("--inner-steps", type=int, default=8)
    parser.add_argument("--sweep", help="Comma-separated latent step counts; 0 means cache-only")
    parser.add_argument("--repeats", type=int, default=1)
    parser.add_argument("--brief-prompt-test", action="store_true",
                        help="Compare standard and brief final prompts, direct vs one latent step")
    parser.add_argument("--max-output", type=int, default=68)
    parser.add_argument("--dtype", choices=("bfloat16", "float32"), default="bfloat16")
    args = parser.parse_args()
    if not args.model_dir.is_dir() or min(args.threads, args.inner_steps, args.max_output, args.repeats) < 1:
        parser.error("Use a local model directory and positive thread and token counts.")
    if args.brief_prompt_test and args.sweep is not None:
        parser.error("--brief-prompt-test and --sweep are separate experiments")
    if args.sweep is None:
        runs = tuple((mode, args.inner_steps if mode == "latent" else 0) for mode in MODES)
    else:
        try:
            counts = tuple(int(part) for part in args.sweep.split(","))
        except ValueError:
            parser.error("--sweep requires comma-separated integers such as 0,1,2,4")
        if len(set(counts)) != len(counts) or 0 not in counts or min(counts) < 0:
            parser.error("--sweep must contain zero and use unique nonnegative counts")
        runs = (("direct", 0),) + tuple(
            ("cache_only" if step == 0 else "latent", step) for step in counts)
    if args.brief_prompt_test:
        arms = (("direct", 0, "standard"), ("latent", 1, "standard"),
                ("direct", 0, "brief"), ("latent", 1, "brief"))
        fixtures = CASES + BRIEF_HOLDOUTS
    else:
        arms = tuple((mode, steps, "standard") for mode, steps in runs)
        fixtures = CASES
    torch.set_num_threads(args.threads)
    torch.set_num_interop_threads(1)
    tokenizer = AutoTokenizer.from_pretrained(args.model_dir, local_files_only=True)
    model = AutoModelForCausalLM.from_pretrained(
        args.model_dir, local_files_only=True, use_safetensors=True,
        torch_dtype=getattr(torch, args.dtype), attn_implementation="sdpa",
    ).eval()
    inp, out = model.get_input_embeddings().weight, model.get_output_embeddings().weight
    if model.config.model_type != "qwen2" or inp.data_ptr() != out.data_ptr():
        parser.error("This norm-alignment test requires a tied-embedding Qwen2 checkpoint.")

    def ids(text):
        return tokenizer(text, add_special_tokens=False, return_tensors="pt").input_ids

    # Prefix + suffix represents the same source and instruction in all arms.
    # The cache receiver is given only suffix tokens and copied numeric state.
    suffixes = {
        style: ids(task + "<|im_end|>\n<|im_start|>assistant\n")
        for style, task in (("standard", TASK), ("brief", BRIEF_TASK))
    }
    with torch.inference_mode():
        model(input_ids=ids("Warm up the CPU runtime."), use_cache=False, logits_to_keep=1)
    for repeat in range(args.repeats):
        for index, (case, evidence) in enumerate(fixtures):
            prefix = ids("<|im_start|>system\nYou are an evidence reviewer. Keep findings factual."
                         "<|im_end|>\n<|im_start|>user\nEvidence: " + evidence + "\n\n")
            outputs, logits = {}, {}
            shift = (index + repeat) % len(arms)
            order = arms[shift:] + arms[:shift]
            if repeat % 2:
                order = order[::-1]
            for mode, steps, style in order:
                key = (mode, steps, style)
                outputs[key], logits[key] = run(
                    model, tokenizer, prefix, suffixes[style], mode, steps, args.max_output)
            for key in arms:
                _, _, style = key
                row = {
                    "case": case, "repeat": repeat + 1, "answer_style": style, **outputs[key],
                }
                if not args.brief_prompt_test:
                    gap = (logits[key] - logits[("cache_only", 0, "standard")]).abs().max().item()
                    row["first_token_max_logit_delta_vs_cache_only"] = round(gap, 6)
                print(json.dumps(row), flush=True)


if __name__ == "__main__":
    main()
