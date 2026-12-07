# Paid AI execution cost reservation (draft only)

The SQL under `supabase/review/` is not a migration and no production route
uses it. The two service-only functions wrap the existing AI profile balance
and ledger rather than introduce a second source of customer funds.

- Use a stable, server-issued request UUID and a server-authorized profile
  reference. Reserve the approved maximum charge before execution. The
  service must first fetch an authoritative, fresh price for the selected
  provider/model, enforce token bounds, round provider cost up to micro-USD,
  and apply the customer's budget and minimum margin. The database checks
  the quote age (60 seconds) and the relationship of both ceilings to the
  margin. It does not independently authenticate the price source.
- An exact retry returns the existing hold and a replay flag; a changed quote
  is rejected. Do not start another provider request on a replay. Different
  request IDs on one profile share the same locked available balance.
- A usage estimate is recorded without collecting the charge. Authenticated,
  execution-specific provider bill evidence (one stable reference per billed
  line or event) can settle at most the original hold. Identical replays do
  not charge again; mismatches are rejected. Unexpected actual cost or margin
  loss is retained and flagged rather than silently charged above the cap.
- Release is for confirmed never-started work, not a timeout or unknown
  provider outcome. Estimates and finalized payments cannot be released.
  There is no automatic expiry or retry of ambiguous provider execution.

## Verification and remaining blockers

The isolated suite uses real PostgreSQL and synthetic profiles. It checks
parallel reservation and settlement, exact and conflicting replays, distinct
profiles, stale or insufficient quotes, conflicting provider evidence, release
safety, and service role permissions. It refuses database names other than
`coop_cost_guard_test` or hosts other than local loopback. The code does not
contact a provider and does not require a Stripe or production Supabase key.

Before deploying: add an authoritative quote adapter and trusted bill ingestion
for a supported provider; map provider evidence to the original execution
without trusting client metadata; define provider call idempotency, including
worker crashes between the local reservation and provider acknowledgement;
and define review and reconciliation for unknown outcomes. Verify the genuine
route end-to-end against an isolated database and provider fixture before
enabling any paid traffic. Neither a static registry quote nor token estimates
may stand in for verified provider evidence.
