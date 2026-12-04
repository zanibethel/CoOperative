-- Owner-only service invoice drafts. No payment-provider or mail dependencies.
begin;
create table if not exists public.client_invoice_drafts (
  id uuid primary key,
  owner_id uuid not null references auth.users(id),
  revision int not null default 1 check (revision > 0),
  client_name text not null check (char_length(btrim(client_name)) between 1 and 120),
  client_email text check (char_length(client_email) <= 254),
  due_date date not null,
  notes text not null default '' check (char_length(notes) <= 1000),
  lines jsonb not null check (
    case when jsonb_typeof(lines) = 'array' then jsonb_array_length(lines) between 1 and 12
      and octet_length(lines::text) <= 16000 else false end
  ),
  total_cents int not null check (total_cents between 1 and 100000000),
  created_at timestamptz not null default statement_timestamp(),
  updated_at timestamptz not null default statement_timestamp()
);
create index if not exists client_invoice_drafts_owner_updated
  on public.client_invoice_drafts(owner_id,updated_at desc,id);
alter table public.client_invoice_drafts enable row level security;

-- There is intentionally no browser role access. Server routes recheck owner
-- entitlement and scope each query to the authenticated user's ID.
revoke all on public.client_invoice_drafts from public, anon, authenticated, service_role;
grant select, insert on public.client_invoice_drafts to service_role;
grant update (revision,client_name,client_email,due_date,notes,lines,total_cents,updated_at)
  on public.client_invoice_drafts to service_role;
commit;
