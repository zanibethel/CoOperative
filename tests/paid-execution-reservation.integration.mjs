import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const { Pool } = require("pg");
const url = new URL(process.env.COOP_GUARD_TEST_DATABASE_URL ?? "postgres://postgres:coop_ci_only@127.0.0.1:5432/coop_cost_guard_test");
assert.ok(["127.0.0.1", "localhost"].includes(url.hostname) && url.pathname === "/coop_cost_guard_test",
  "Use a disposable local coop_cost_guard_test database.");
const pool = new Pool({ connectionString: url.href, max: 12 });
const sql = (path) => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const reserve = async (profile, id, stamp, provider = 500, hold = 750, margin = 2500) =>
  (await pool.query(`select public.reserve_guarded_ai_execution($1,$2,'fixture','test-model','trusted-test-feed',$3,$4,$5,$6) as result`,
    [profile, id, stamp, provider, hold, margin])).rows[0].result;
const reconcile = async (profile, id, kind, provider = null, charge = null, evidence = null) =>
  (await pool.query("select public.reconcile_guarded_ai_execution($1,$2,$3,$4,$5,$6) as result",
    [profile, id, kind, provider, charge, evidence])).rows[0].result;
const fund = (profile, amount) => pool.query("select public.credit_ai_profile_balance($1,$2,'fixture')", [profile, amount]);

test("real PostgreSQL: race, scope, recorded costs, and exact settlement replay", async (t) => {
  t.after(() => pool.end());
  await pool.query(`create role anon; create role authenticated; create role service_role;
    create table public.text_inference_jobs (id uuid primary key);`);
  await pool.query(sql("supabase/migrations/20261002033000_ai_profile_paid_ai_balance.sql"));
  await pool.query(sql("supabase/review/paid_execution_reservations.sql"));

  const p = "test:buyer:1", other = "test:buyer:2";
  await fund(p, 1500);
  await fund(other, 1500);
  const fresh = (await pool.query("select clock_timestamp() as now")).rows[0].now;
  const stamp = new Date(fresh.getTime() - 1000);
  const stale = new Date(fresh.getTime() - 61000);
  await assert.rejects(reserve(p, randomUUID(), stale), /stale/);
  await assert.rejects(reserve(p, randomUUID(), stamp, 600), /Invalid guarded execution quote/);
  const id = randomUUID();
  const results = await Promise.all(Array.from({length: 5}, () => reserve(p, id, stamp)));
  assert.equal(results.filter(r => !r.replay).length, 1);
  assert.equal(new Set(results.map(r => r.reservation_id)).size, 1);
  await assert.rejects(reserve(p, id, stamp, 400), /replay does not match/);

  const ids = [randomUUID(), randomUUID(), randomUUID()];
  const raced = await Promise.all(ids.map(requestId => reserve(p, requestId, stamp)));
  assert.equal(raced.filter(r => r.status === "reserved").length, 1);
  assert.equal(raced.filter(r => r.status === "insufficient_funds").length, 2);
  const otherId = raced.findIndex(r => r.status === "reserved");
  await assert.rejects(reconcile(other, id, "provider_invoice", 300, 500, "line-a"), /not found/);
  await reserve(other, id, stamp);
  assert.equal((await reconcile(p, id, "usage_estimate", 350)).status, "reserved");
  await assert.rejects(reconcile(p, id, "usage_estimate", 351), /mismatch/);
  await assert.rejects(reconcile(p, id, "confirmed_not_started"), /Cannot release/);
  await assert.rejects(reconcile(p, id, "provider_invoice", 300, 751, "line-a"), /exceeds reserved/);
  const unsettled = await pool.query("select balance_microusd,reserved_microusd from public.ai_profile_balances where profile_ref=$1", [p]);
  assert.deepEqual(unsettled.rows[0], { balance_microusd: "1500", reserved_microusd: "1500" });

  const paid = await Promise.all(Array.from({length: 4}, () => reconcile(p, id, "provider_invoice", 300, 500, "line-a")));
  assert.equal(paid.filter(r => !r.replay).length, 1);
  assert.ok(paid.every(r => r.status === "settled" && !r.margin_violation));
  await assert.rejects(reconcile(p, id, "provider_invoice", 300, 501, "line-a"), /mismatch/);
  await assert.rejects(reconcile(other, id, "provider_invoice", 300, 500, "line-a"), /duplicate key/);
  const overage = await reconcile(other, id, "provider_invoice", 800, 750, "line-b");
  assert.equal(overage.margin_violation, true);
  assert.equal(overage.provider_ceiling_exceeded, true);

  assert.deepEqual(await reconcile(p, ids[otherId], "confirmed_not_started"), { status: "released", replay: false });
  assert.deepEqual(await reconcile(p, ids[otherId], "confirmed_not_started"), { status: "released", replay: true });
  await assert.rejects(reconcile(p, ids[otherId], "provider_invoice", 300, 500, "line-c"), /released/);
  const totals = await pool.query(`select balance_microusd,reserved_microusd,lifetime_spent_microusd
    from public.ai_profile_balances where profile_ref=$1`, [p]);
  assert.deepEqual(totals.rows[0], { balance_microusd: "1000", reserved_microusd: "0", lifetime_spent_microusd: "500" });
  const audit = await pool.query(`select l.amount_microusd,g.estimate_microusd,g.actual_provider_microusd
    from public.ai_profile_balance_ledger l join public.ai_paid_execution_guards g using(reservation_id)
    where g.profile_ref=$1 and l.kind='debit'`, [p]);
  assert.deepEqual(audit.rows, [{ amount_microusd: "-500", estimate_microusd: "350", actual_provider_microusd: "300" }]);

  for (const role of ["anon", "authenticated", "service_role"]) {
    const perms = (await pool.query(`select has_function_privilege($1,
       'public.reserve_guarded_ai_execution(text,uuid,text,text,text,timestamptz,bigint,bigint,integer)','EXECUTE') as reserve,
       has_function_privilege($1,'public.reconcile_guarded_ai_execution(text,uuid,text,bigint,bigint,text)','EXECUTE') as reconcile,
       has_table_privilege($1,'public.ai_paid_execution_guards','SELECT') as read`, [role])).rows[0];
    assert.deepEqual(perms, { reserve:role === "service_role", reconcile:role === "service_role", read:role === "service_role" });
  }
  const client = await pool.connect();
  try {
    await client.query("SET ROLE service_role");
    const out = await client.query(`select public.reserve_guarded_ai_execution($1,$2,'fixture','test-model','trusted-test-feed',$3,500,750,2500) as result`,
      [p, randomUUID(), stamp]);
    assert.equal(out.rows[0].result.status, "reserved");
  } finally {
    await client.query("RESET ROLE");
    client.release();
  }
});
