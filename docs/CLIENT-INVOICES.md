# Client invoices

Owner-only workspace at `/client-invoices`, linked from the signed-in CoOperative home page. Save and edit private USD drafts for website-management clients, then print or save a PDF marked **DRAFT · NOT SENT**. The app does not send client email, finalize a payable invoice, or make any payment requests. This is separate from AI balance top-ups, Camp Rise Again, and Cooperative Stores.

Apply the additive Client Invoice Drafts migration to the selected CoOperative database before enabling the route on a deployed environment. Route access, association to the owner, and optimistic revisions are enforced on the server; the database does not expose invoice records to browser credentials. Do not seed real client data in CI or use their addresses for testing.

Next, once the business Stripe account and a sandbox are confirmed, use Stripe-hosted Invoicing for a separately approved test path. Keep invoice creation idempotent and automatic emailing/advancement off; verify payment status using signed webhooks, including delayed payments, without changing the existing CoOperative top-up integration. No live Stripe configuration is part of this draft phase.

Run `node --test tests/client-invoice-drafts.test.mjs` with a modern Node release supporting TypeScript type stripping.

## Sandbox check

With a dedicated Stripe sandbox key configured outside the repository, run `node scripts/check-client-invoice-sandbox.mjs` using the `COOP_INVOICING_SANDBOX_KEY` environment variable. The script refuses live keys and a live-mode response before creating anything. It uses a fictional customer with no email, verifies a Stripe-hosted invoice link, then simulates a card payment and confirms the resulting paid status. It never configures the app, sends a client email, accepts live payments, or changes any Stripe top-up settings. Use only an isolated sandbox that can retain disposable test objects.

Run `node --test tests/client-invoice-sandbox.test.mjs` for a local mocked verification without any Stripe account or network access.
