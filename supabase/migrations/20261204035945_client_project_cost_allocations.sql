begin;
create unique index if not exists client_invoice_project_cost_id_owner
 on public.client_invoice_project_costs(id,owner_id);
create table if not exists public.client_invoice_cost_allocations (
 cost_id uuid not null,
 owner_id uuid not null,
 project_id uuid not null,
 amount_cents int not null check(amount_cents between 1 and 100000000),
 basis text not null check(char_length(btrim(basis)) between 1 and 160),
 active boolean not null default true,
 primary key(cost_id,project_id),
 foreign key(cost_id,owner_id) references public.client_invoice_project_costs(id,owner_id),
 foreign key(project_id,owner_id) references public.client_invoice_projects(id,owner_id)
);
create index if not exists client_invoice_alloc_owner_project on public.client_invoice_cost_allocations(owner_id,project_id);
alter table public.client_invoice_cost_allocations enable row level security;
revoke all on public.client_invoice_cost_allocations from public,anon,authenticated,service_role;
grant select,insert on public.client_invoice_cost_allocations to service_role;
grant update(amount_cents,basis,active) on public.client_invoice_cost_allocations to service_role;

create or replace function public.replace_client_cost_allocations(
 input_owner uuid,input_cost uuid,input_revision int,input_basis text,input_shares jsonb
) returns boolean language plpgsql security invoker set search_path=''
as $$
declare bill public.client_invoice_project_costs%rowtype;
declare requested_sum bigint;
begin
 select * into bill from public.client_invoice_project_costs where id=input_cost and owner_id=input_owner for update;
 if not found or bill.revision<>input_revision then return false; end if;
 if input_shares is null or jsonb_typeof(input_shares)<>'array' then return false; end if;
 if jsonb_array_length(input_shares)>40 then return false; end if;
 if jsonb_array_length(input_shares)>0 and (input_basis is null or char_length(btrim(input_basis)) not between 1 and 160) then return false; end if;
 if exists (
   select 1 from jsonb_to_recordset(input_shares) as s(project_id uuid,amount_cents int)
   left join public.client_invoice_projects p on p.id=s.project_id and p.owner_id=input_owner
   where p.id is null or p.id=bill.project_id or s.amount_cents is null or s.amount_cents<=0
 ) then return false; end if;
 select coalesce(sum(s.amount_cents),0) into requested_sum from jsonb_to_recordset(input_shares) as s(project_id uuid,amount_cents int);
 if requested_sum>bill.amount_cents or exists (
  select 1 from jsonb_to_recordset(input_shares) as s(project_id uuid,amount_cents int) group by s.project_id having count(*)>1
 ) then return false; end if;
 -- Retire replaced shares rather than deleting records.
 update public.client_invoice_cost_allocations set active=false where cost_id=bill.id and owner_id=bill.owner_id and active;
 insert into public.client_invoice_cost_allocations(cost_id,owner_id,project_id,amount_cents,basis)
  select bill.id,bill.owner_id,s.project_id,s.amount_cents,btrim(input_basis)
  from jsonb_to_recordset(input_shares) as s(project_id uuid,amount_cents int)
  on conflict(cost_id,project_id) do update set amount_cents=excluded.amount_cents,basis=excluded.basis,active=true;
 update public.client_invoice_project_costs set revision=revision+1 where id=bill.id and owner_id=bill.owner_id;
 return true;
end;
$$;
revoke all on function public.replace_client_cost_allocations(uuid,uuid,int,text,jsonb) from public,anon,authenticated;
grant execute on function public.replace_client_cost_allocations(uuid,uuid,int,text,jsonb) to service_role;

create or replace function public.enforce_client_cost_allocation_limit()
 returns trigger language plpgsql security invoker set search_path=''
as $$
begin
 if new.amount_cents<(select coalesce(sum(amount_cents),0) from public.client_invoice_cost_allocations where cost_id=old.id and owner_id=old.owner_id and active)
 then raise exception using errcode='23514',message='Reduce the allocation before lowering the bill total'; end if;
 return new;
end;
$$;
revoke all on function public.enforce_client_cost_allocation_limit() from public,anon,authenticated;
grant execute on function public.enforce_client_cost_allocation_limit() to service_role;
create or replace trigger client_cost_allocation_bounds before update on public.client_invoice_project_costs
 for each row execute function public.enforce_client_cost_allocation_limit();

-- Show each split together with the source bill, including its full amount.
create or replace function public.read_client_cost_shares(report_owner uuid,local_project uuid,report_start date,report_end date,selected_cost uuid)
returns table(cost_id uuid, source_id uuid, source_name text, target_id uuid,target_name text, expense_date date, label text,
 full_cents int, share_cents int,basis text,excluded boolean,allocated_cents bigint)
language sql stable security invoker set search_path=''
as $$
 select c.id,c.project_id,s.name,a.project_id,t.name,c.cost_date,c.description,c.amount_cents,a.amount_cents,a.basis,c.excluded,
  (select coalesce(sum(x.amount_cents),0) from public.client_invoice_cost_allocations x where x.cost_id=c.id and x.owner_id=report_owner and x.active)
 from public.client_invoice_cost_allocations a
 join public.client_invoice_project_costs c on c.id=a.cost_id and c.owner_id=a.owner_id
 join public.client_invoice_projects s on s.id=c.project_id and s.owner_id=c.owner_id
 join public.client_invoice_projects t on t.id=a.project_id and t.owner_id=a.owner_id
 where a.owner_id=report_owner and a.active and (a.project_id=local_project or c.project_id=local_project)
  and (selected_cost is null or c.id=selected_cost)
  and (selected_cost is not null or report_start is null or c.cost_date>=report_start)
  and (selected_cost is not null or report_end is null or c.cost_date<report_end)
 order by c.cost_date desc,c.id,t.name
 $$;
revoke all on function public.read_client_cost_shares(uuid,uuid,date,date,uuid) from public,anon,authenticated;
grant execute on function public.read_client_cost_shares(uuid,uuid,date,date,uuid) to service_role;

-- Keep the old RPC for older deployments. This report counts each dollar once:
-- the original project keeps the remainder, and target projects inherit their shares.
create or replace function public.read_client_project_report_v2(report_owner uuid,report_start date,report_end date)
returns table(project_id uuid, cost_cents bigint, billed_cents bigint, paid_cents bigint, open_cents bigint, uncollectible_cents bigint, draft_cents bigint)
language sql stable security invoker set search_path = ''
as $$
 with expense_rows as (
   select c.id,c.owner_id,c.project_id,c.amount_cents
   from public.client_invoice_project_costs c
   where c.owner_id=report_owner and not c.excluded
     and (report_start is null or c.cost_date>=report_start)
     and (report_end is null or c.cost_date<report_end)
 ), amounts as (
   select c.project_id,c.amount_cents-coalesce(sum(x.amount_cents),0) as cents
   from expense_rows c left join public.client_invoice_cost_allocations x on x.cost_id=c.id and x.owner_id=c.owner_id and x.active
   group by c.id,c.project_id,c.amount_cents
   union all
   select x.project_id,x.amount_cents from expense_rows c
   join public.client_invoice_cost_allocations x on x.cost_id=c.id and x.owner_id=c.owner_id and x.active
 ), costs as (
   select project_id,sum(cents)::bigint as total from amounts group by project_id
 ), invoices as (
   select l.project_id,
    sum(r.amount_cents) filter(where r.status in ('open','paid','uncollectible')) as billed,
    sum(r.amount_cents) filter(where r.status='paid') as paid,
    sum(r.amount_cents) filter(where r.status='open') as unpaid,
    sum(r.amount_cents) filter(where r.status='uncollectible') as uncollectible
   from public.client_invoice_project_links l
   join public.client_invoice_external_records r on r.draft_id=l.draft_id and r.owner_id=l.owner_id
   where l.owner_id=report_owner and r.mode='live'
     and (report_start is null or (r.created_at at time zone 'UTC')::date>=report_start)
     and (report_end is null or (r.created_at at time zone 'UTC')::date<report_end)
   group by l.project_id
 ), drafts as (
   select l.project_id,sum(d.total_cents) as quoted
   from public.client_invoice_project_links l
   join public.client_invoice_drafts d on d.id=l.draft_id and d.owner_id=l.owner_id
   where l.owner_id=report_owner
     and not exists(select 1 from public.client_invoice_external_records r where r.draft_id=d.id and r.owner_id=d.owner_id)
     and not exists(select 1 from public.client_invoice_sandbox_payments r where r.draft_id=d.id and r.owner_id=d.owner_id)
     and (report_start is null or (d.created_at at time zone 'UTC')::date>=report_start)
     and (report_end is null or (d.created_at at time zone 'UTC')::date<report_end)
   group by l.project_id
 )
 select p.id, coalesce(c.total,0),coalesce(i.billed,0),coalesce(i.paid,0),coalesce(i.unpaid,0),
  coalesce(i.uncollectible,0),coalesce(d.quoted,0)
 from public.client_invoice_projects p left join costs c on c.project_id=p.id
  left join invoices i on i.project_id=p.id left join drafts d on d.project_id=p.id
 where p.owner_id=report_owner
 order by p.name,p.id
 $$;
revoke all on function public.read_client_project_report_v2(uuid,date,date) from public,anon,authenticated;
grant execute on function public.read_client_project_report_v2(uuid,date,date) to service_role;
commit;
