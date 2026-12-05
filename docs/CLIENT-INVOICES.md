# Client invoices

Owner-only workspace at `/client-invoices`, linked from the signed-in CoOperative home page. Save and edit private USD drafts for website-management clients, then print or save a PDF marked **DRAFT · NOT SENT**. The app does not send client email, finalize a payable invoice, or make any payment requests. This is separate from AI balance top-ups, Camp Rise Again, and Cooperative Stores.

Apply the additive Client Invoice Drafts migration to the selected CoOperative database before enabling the route on a deployed environment. Route access, association to the owner, and optimistic revisions are enforced on the server; the database does not expose invoice records to browser credentials. Do not seed real client data in CI or use their addresses for testing.

Next, once the business Stripe account and a sandbox are confirmed, use Stripe-hosted Invoicing for a separately approved test path. Keep invoice creation idempotent and automatic emailing/advancement off; verify payment status using signed webhooks, including delayed payments, without changing the existing CoOperative top-up integration. No live Stripe configuration is part of this draft phase.

Run `node --test tests/client-invoice-drafts.test.mjs` with a modern Node release supporting TypeScript type stripping.

## Sandbox check

With a dedicated Stripe sandbox key configured outside the repository, run `node scripts/check-client-invoice-sandbox.mjs` using the `COOP_INVOICING_SANDBOX_KEY` environment variable. The script refuses live keys and a live-mode response before creating anything. It uses a fictional customer with a reserved example.com address, verifies a Stripe-hosted invoice link, then simulates a card payment and confirms the resulting paid status. It never configures the app, sends a client email, accepts live payments, or changes any Stripe top-up settings. Use only an isolated sandbox that can retain disposable test objects.

Run `node --test tests/client-invoice-sandbox.test.mjs` for a local mocked verification without any Stripe account or network access.

The hosted payment flow was independently verified in Cooperative sandbox: a fictional USD 60.50 invoice opened on Stripe, paid with Stripe's public test card, and returned `paid` and zero remaining from the Stripe API. Stripe requires an address for `send_invoice` even when emails are not sent; use a reserved example address in sandbox fixtures. Creating pay links in the CoOperative dashboard and syncing Stripe status into it are not part of the draft-only feature.

## Application sandbox preview

The owner-only preview can create a test link from a saved draft, copy it, and show the verified Stripe status. Stripe receives a fictional name and reserved example.com email, generic line descriptions, and numeric amounts. It cannot receive the real client name/email, descriptions, notes, or billing date. The sandbox invoice uses a 14-day test term. Creating a test link locks that draft; use a new draft to test different amounts. Duplicate clicks and retries use the same sandbox invoice. No client emails or live charges can be enabled through this implementation.

For the `feat/client-invoice-drafts` Vercel Preview only:
- Apply the Client Invoice Sandbox Payments migration in the authorized CoOperative database.
- Provision a restricted test key from the approved Cooperative sandbox. This needs Account and balance read, and Customers, Invoices and Invoice Items write. Store it as the sensitive `COOP_INVOICING_SANDBOX_KEY` value. Do not put the key in chat, code or logs.
- Set `COOP_INVOICING_SANDBOX_ACCOUNT` to the approved sandbox account ID and `COOP_INVOICING_SANDBOX_ENABLED=true` only on that preview branch.
- Configure the sandbox webhook at `/api/client-invoices/stripe-sandbox` with the stable preview host. Subscribe to invoice.finalized, invoice.paid, invoice.payment_failed, invoice.payment_succeeded, invoice.voided, and invoice.marked_uncollectible. Store the signing secret as sensitive `COOP_INVOICING_SANDBOX_WEBHOOK_SECRET`. Keep existing top-up Stripe keys and webhooks untouched.
- Redeploy and verify that you can create a link, use a Stripe test card, and see paid status on refresh. Prove a signed sandbox event synchronizes the same record. The route intentionally refuses production, success-page redirects are not accepted as evidence of payment, and a malformed, live, or unrelated event cannot mark a draft paid.

Run `node --test tests/client-invoice*.test.mjs` with modern Node. The clean-up or publication of real invoices requires a separate release and authorization.

## Keep a record without a website Stripe key

Open a saved draft from **Invoices and drafts**, use **Track a Stripe invoice**, and add the number, optional Stripe-hosted URL, mode, and status. Compare the draft total to Stripe before saving. The draft is locked once linked so amounts cannot drift. You can update the invoice record separately, and its number and status appear in the list. Manually recorded statuses are not verified by Stripe. This does not email clients, read Stripe credentials, create payments, or trigger a provider request. The owner can also track a sandbox invoice created outside the app; sandbox links are labeled and kept distinct from live invoice records. The external-record migration requires the draft and sandbox migrations, but no Stripe configuration.

In the keyless portal, owners can draft, print, and keep an external record without Stripe. The sandbox webhook can be configured before the restricted key exists: authenticated events that do not map to a local sandbox invoice return without changing any records; a linked record is not reconciled until the restricted key is present and its sandbox account is verified. The production URL never enables the test link creator.

## Project Reports

In Client Invoices, open **Project Reports** to set an optional planned USD charge (one-time, monthly, or annual) and log actual project costs. When opening a saved invoice, assign it to a project without changing invoice data. The report separates unissued drafts, live invoices recorded as billed, marked paid, open, uncollectible, and logged costs. Sandbox and void invoices do not count in the financial totals. A cost can be corrected or excluded without losing its record. Manual payment status is not independently verified. Month filtering uses expense dates and invoice log dates in UTC, not bank settlement dates. Shared bills should be entered at their allocated amount per project. No Stripe credential is required.

## Production owner restriction

Vercel Production requires `COOP_CLIENT_INVOICES_OWNER_ID` to match the one authorized Supabase user ID. Having another platform-owner role does not grant production invoice access. The same server gate protects invoice/report pages, form actions, and the navigation link. A missing or malformed pin closes access, and preview-only Stripe payment generation and webhook verification still return unavailable in production.

A shared bill is entered once in the originating project, often **Shared infrastructure**. Open the bill to record its split basis and assign dollar shares to other projects. Each target sees its share and the full source bill. The origin keeps only the unallocated remainder in its project total. Excluding the original bill excludes all its shares from totals. Enter actual usage shares when supported by the bill, or clearly label an allocation estimate. Do not treat allocated costs as vendor-attributed usage.

## Owner workspace: project billing chat pilot

From **Chat → Project billing chat**, try “Show me what Camp Rise Again costs and draft this month’s website-management invoice.” This is a private, deterministic mode in the existing chat screen. Questions, results, and draft reviews in this mode never go to an AI model or to general chat history. The signed-in owner can:

1. Name a project (or pick from matching projects) and optionally choose a report month.
2. See the Project Reports logged-cost total and, where applicable, the full original shared bill and the project’s share. Excluded entries do not count. The detailed report remains the source of truth.
3. Enter a price, recipient name and due date. An existing positive monthly planned charge is suggested but editable; costs, annual estimates and missing planned charges never become a price.
4. Review the exact line and amount, then press **Approve and save draft**. The same draft and project link persist in Client Invoices. There is no email, payment link, payment, store action, or client-facing record.

An approval is owner-bound, expires after 15 minutes, and covers only the fields shown for that draft. Repeating the same approval does not create another draft. The project and draft link are scoped to the signed-in owner and written atomically. Unsaved turns and reviews stay in the current browser view only; reload or leave the mode and prepare them again if needed.

### Owner-only production release

This draft-only pilot can run on the live site following explicit owner approval. It uses the existing owner workspace, not a separate customer tenant. The production launch requires:

- Apply the additive `20261204212500_owner_chat_invoice_draft.sql` migration. Check that the new save operation is callable only by the application’s privileged database role (not browser roles).
- Preserve the existing production `COOP_CLIENT_INVOICES_OWNER_ID` pin. Set a new, production-only Sensitive `COOP_CHAT_INVOICE_APPROVAL_KEY` (random, 32+ characters) and the independent production-only opt-in `COOP_CHAT_INVOICE_PRODUCTION_ENABLED=1`. Do not copy the production key or project into a preview configuration.
- Rebuild and verify that signed-out callers are blocked and even a second platform owner cannot open the mode or read/write its API. Existing Stripe and email settings must remain unchanged. The real owner tests the signed-in flow using a clearly labeled sample draft or a legitimate unsent draft.
- To turn the pilot off, disable the production flag and redeploy (or roll back to the prior production deployment). Existing saved drafts remain available in Client Invoices.

An isolated preview remains optional: point only branch-scoped Supabase variables at a test database, seed fictional data, use a designated test owner with a staging-only signing key, and enable `COOP_CHAT_INVOICE_PILOT_ENABLED=1` for the preview only.
