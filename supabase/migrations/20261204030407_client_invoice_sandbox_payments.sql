begin;
create table if not exists public.client_invoice_sandbox_payments (
  draft_id uuid primary key references public.client_invoice_drafts(id),
  owner_id uuid not null references auth.users(id),
  draft_revision int not null check (draft_revision > 0),
  line_amounts int[] not null check (cardinality(line_amounts) between 1 and 12),
  amount_cents int not null check (amount_cents between 1 and 100000000),
  stripe_account text not null check (stripe_account ~ '^acct_[A-Za-z0-9]+$'),
  stripe_invoice_id text unique check (stripe_invoice_id ~ '^in_[A-Za-z0-9]+$'),
  checkout_url text check (length(checkout_url)<2048 and checkout_url like 'https://invoice.stripe.com/%'),
  status text not null default 'preparing' check (status in ('preparing','open','paid','void','uncollectible')),
  amount_paid_cents int not null default 0 check (amount_paid_cents >= 0),
  created_at timestamptz not null default statement_timestamp(),
  synchronized_at timestamptz
);
alter table public.client_invoice_sandbox_payments enable row level security;
revoke all on public.client_invoice_sandbox_payments from public,anon,authenticated,service_role;
grant select,insert on public.client_invoice_sandbox_payments to service_role;
grant update(stripe_invoice_id,checkout_url,status,amount_paid_cents,synchronized_at) on public.client_invoice_sandbox_payments to service_role;

-- Claim the saved revision and snapshot only its numeric amounts. Both claiming
-- and editing lock the draft row, so a concurrently saved revision cannot slip in.
create or replace function public.claim_client_invoice_sandbox(payment_draft uuid, payment_owner uuid, payment_revision int, payment_account text)
returns setof public.client_invoice_sandbox_payments
language plpgsql security invoker set search_path = ''
as $$
declare d public.client_invoice_drafts%rowtype;
declare cents int[];
begin
  select * into d from public.client_invoice_drafts where id=payment_draft and owner_id=payment_owner for update;
  if not found or d.revision<>payment_revision then return; end if;
  select array_agg(n order by ord) filter(where n>0) into cents
    from (select (line->>'quantity')::int * (line->>'unit_cents')::int as n, ord
          from jsonb_array_elements(d.lines) with ordinality as l(line, ord)) items;
  if cents is null or (select sum(n) from unnest(cents) as x(n))<>d.total_cents then return; end if;
  insert into public.client_invoice_sandbox_payments(draft_id,owner_id,draft_revision,line_amounts,amount_cents,stripe_account)
    values (d.id,d.owner_id,d.revision,cents,d.total_cents,payment_account)
    on conflict (draft_id) do nothing;
  return query select * from public.client_invoice_sandbox_payments
    where draft_id=d.id and owner_id=d.owner_id and stripe_account=payment_account;
end;
$$;
revoke all on function public.claim_client_invoice_sandbox(uuid,uuid,int,text) from public,anon,authenticated;
grant execute on function public.claim_client_invoice_sandbox(uuid,uuid,int,text) to service_role;

create or replace function public.lock_published_client_invoice_draft()
returns trigger language plpgsql security invoker set search_path = ''
as $$
begin
  if exists (select 1 from public.client_invoice_sandbox_payments where draft_id=old.id) then
    raise exception using message='Invoice already has a sandbox payment link attempt; create a new draft to make changes', errcode='23514';
  end if;
  return new;
end;
$$;
revoke all on function public.lock_published_client_invoice_draft() from public,anon,authenticated;
grant execute on function public.lock_published_client_invoice_draft() to service_role;
drop trigger if exists client_invoice_sandbox_lock_draft on public.client_invoice_drafts;
create trigger client_invoice_sandbox_lock_draft before update on public.client_invoice_drafts
  for each row execute function public.lock_published_client_invoice_draft();
commit;
