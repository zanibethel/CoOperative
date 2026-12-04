begin;
create table if not exists public.client_invoice_external_records (
  draft_id uuid primary key references public.client_invoice_drafts(id),
  owner_id uuid not null references auth.users(id),
  draft_revision int not null check (draft_revision > 0),
  revision int not null default 1 check (revision > 0),
  invoice_number text not null check (invoice_number ~ '^[A-Z0-9][A-Z0-9._-]{1,63}$'),
  mode text not null check (mode in ('sandbox','live')),
  status text not null check (status in ('open','paid','void','uncollectible')),
  invoice_url text check (length(invoice_url)<=1600 and invoice_url ~ '^https://invoice\.stripe\.com/i/[A-Za-z0-9_-]'),
  amount_cents int not null check (amount_cents between 1 and 100000000),
  created_at timestamptz not null default statement_timestamp(),
  updated_at timestamptz not null default statement_timestamp(),
  unique(owner_id,mode,invoice_number)
);
alter table public.client_invoice_external_records enable row level security;
revoke all on public.client_invoice_external_records from public,anon,authenticated,service_role;
grant select,insert on public.client_invoice_external_records to service_role;
grant update(revision,invoice_number,mode,status,invoice_url,updated_at) on public.client_invoice_external_records to service_role;

create or replace function public.save_client_invoice_external_record(
  input_draft uuid,input_owner uuid,input_draft_revision int,input_record_revision int,
  input_number text,input_mode text,input_status text,input_url text
) returns setof public.client_invoice_external_records
language plpgsql security invoker set search_path = ''
as $$
declare d public.client_invoice_drafts%rowtype;
begin
  select * into d from public.client_invoice_drafts where id=input_draft and owner_id=input_owner for update;
  if not found or d.revision<>input_draft_revision then return; end if;
  if exists(select 1 from public.client_invoice_sandbox_payments where draft_id=d.id) then return; end if;
  if input_record_revision=0 then
    return query insert into public.client_invoice_external_records
      (draft_id,owner_id,draft_revision,invoice_number,mode,status,invoice_url,amount_cents)
      values (d.id,d.owner_id,d.revision,input_number,input_mode,input_status,input_url,d.total_cents)
      on conflict(draft_id) do nothing returning *;
  else
    return query update public.client_invoice_external_records
      set revision=revision+1,invoice_number=input_number,mode=input_mode,status=input_status,invoice_url=input_url,updated_at=statement_timestamp()
      where draft_id=d.id and owner_id=d.owner_id and draft_revision=d.revision and revision=input_record_revision
      returning *;
  end if;
end;
$$;
revoke all on function public.save_client_invoice_external_record(uuid,uuid,int,int,text,text,text,text) from public,anon,authenticated;
grant execute on function public.save_client_invoice_external_record(uuid,uuid,int,int,text,text,text,text) to service_role;

-- The draft row is locked by both link-creation RPCs before their writes.
create or replace function public.prevent_client_invoice_record_overlap()
returns trigger language plpgsql security invoker set search_path = ''
as $$
declare locked_draft uuid;
begin
  if tg_op='UPDATE' then locked_draft:=old.id; else locked_draft:=new.draft_id; end if;
  if exists(select 1 from public.client_invoice_external_records where draft_id=locked_draft) then
    raise exception using message='This invoice already has a private external record', errcode='23514';
  end if;
  return new;
end;
$$;
revoke all on function public.prevent_client_invoice_record_overlap() from public,anon,authenticated;
grant execute on function public.prevent_client_invoice_record_overlap() to service_role;
create or replace trigger external_invoice_lock_draft before update on public.client_invoice_drafts
  for each row execute function public.prevent_client_invoice_record_overlap();
create or replace trigger external_invoice_one_link before insert on public.client_invoice_sandbox_payments
  for each row execute function public.prevent_client_invoice_record_overlap();
commit;
