import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { pathToFileURL } from "node:url";
import Stripe from "stripe";

export function sandboxSecret(value) {
  if (!/^(sk|rk)_test_[A-Za-z0-9]+$/.test(value ?? ""))
    throw new Error("Set COOP_INVOICING_SANDBOX_KEY to a test-mode Stripe secret or restricted key.");
  return value;
}

function requireSandbox(object) {
  assert.equal(object.livemode, false, "Expected a Stripe test-mode object. Stopping.");
  return object;
}

export async function checkInvoiceSandbox(stripe, checkHostedPage) {
  const testId = randomUUID();
  const key = (step) => ({ idempotencyKey: "coop-invoice-sandbox:" + testId + ":" + step });
  requireSandbox(await stripe.balance.retrieve());
  const customer = requireSandbox(await stripe.customers.create({
    name: "CoOperative Invoice QA (fictional)",
    email: "invoice-sandbox-qa@example.com",
    metadata: { purpose: "invoice_sandbox_smoke" },
  }, key("customer"))); // Reserved example address; the script never sends an invoice.
  const invoice = requireSandbox(await stripe.invoices.create({
    customer: customer.id,
    auto_advance: false,
    collection_method: "send_invoice",
    days_until_due: 14,
    pending_invoice_items_behavior: "exclude",
    description: "TEST ONLY: fictional website-management services",
    metadata: { purpose: "invoice_sandbox_smoke", fixture_id: testId },
  }, key("invoice")));
  assert.equal(invoice.status, "draft");
  assert.equal(invoice.hosted_invoice_url, null);
  const items = [
    { description: "Test website maintenance", amount: 5050 },
    { description: "Test hosting", amount: 1000 },
  ];
  for (const [i, item] of items.entries()) {
    requireSandbox(await stripe.invoiceItems.create({
      invoice: invoice.id, customer: customer.id, currency: "usd", ...item,
    }, key("item-" + i)));
  }
  const open = requireSandbox(await stripe.invoices.finalizeInvoice(invoice.id, { auto_advance: false }, key("finalize")));
  assert.equal(open.status, "open");
  assert.equal(open.amount_due, 6050);
  const link = new URL(open.hosted_invoice_url);
  assert.equal(link.origin, "https://invoice.stripe.com");
  await checkHostedPage(link);
  // In Stripe test mode this official test PaymentMethod simulates paying
  // the actual sandbox invoice, not manually marking it paid out of band.
  const method = requireSandbox(await stripe.paymentMethods.attach("pm_card_visa", { customer: customer.id }, key("test-method")));
  const paid = requireSandbox(await stripe.invoices.pay(invoice.id, { payment_method: method.id, paid_out_of_band: false }, key("pay")));
  assert.equal(paid.status, "paid");
  assert.equal(paid.amount_paid, 6050);
  assert.equal(paid.amount_remaining, 0);
  const retrieved = requireSandbox(await stripe.invoices.retrieve(invoice.id));
  assert.equal(retrieved.status, "paid");
  return { sandbox: true, hostedPageChecked: true, amountPaidCents: 6050, status: retrieved.status, sent: false };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const stripe = new Stripe(sandboxSecret(process.env.COOP_INVOICING_SANDBOX_KEY), {
      timeout: 15000,
      maxNetworkRetries: 1,
      appInfo: { name: "CoOperative Client Invoices Sandbox Check" },
    });
    const result = await checkInvoiceSandbox(stripe, async (link) => {
      const response = await fetch(link, { redirect: "error", signal: AbortSignal.timeout(15000) });
      assert.equal(response.status, 200, "Stripe's hosted invoice page did not load.");
    });
    process.stdout.write(JSON.stringify(result) + "\n");
  } catch (error) {
    // Never print a hosted link or key, including SDK errors that might embed them.
    console.error("Sandbox check stopped:", error.code ?? error.type ?? error.name ?? "Unknown error");
    process.exitCode = 1;
  }
}
