begin;
create table if not exists public.client_invoice_projects (
 id uuid primary key,
 owner_id uuid not null references auth.users(id),
 name text not null check (char_length(btrim(name)) between 1 and 100),
 planned_cents int check (planned_cents between 0 and 100000000),
 cadence text check (cadence in ('once','monthly','annual')),
 revision int not null default 1 check (revision>0),
 unique(id,owner_id),
 check ((planned_cents is null)=(cadence is null))
);
create unique index if not exists client_invoice_project_owner_name on public.client_invoice_projects(owner_id,lower(name));
create table if not exists public.client_invoice_project_costs (
 id uuid primary key,
 owner_id uuid not null,
 project_id uuid not null,
 cost_date date not null,
 category text not null check (category in ('hosting','domain','email','software','contractor','fees','other')),
 description text not null check (char_length(btrim(description)) between 1 and 160),
 amount_cents int not null check (amount_cents between 1 and 100000000),
 excluded boolean not null default false,
 revision int not null default 1 check (revision>0),
 foreign key(project_id,owner_id) references public.client_invoice_projects(id,owner_id)
);
create index if not exists client_invoice_project_cost_date on public.client_invoice_project_costs(owner_id,project_id,cost_date desc,id);
create unique index if not exists client_invoice_drafts_id_owner on public.client_invoice_drafts(id,owner_id);
create table if not exists public.client_invoice_project_links (
 draft_id uuid not null,
 owner_id uuid not null,
 project_id uuid not null,
 primary key(draft_id,owner_id),
 foreign key(draft_id,owner_id) references public.client_invoice_drafts(id,owner_id),
 foreign key(project_id,owner_id) references public.client_invoice_projects(id,owner_id)
);
create index if not exists client_invoice_project_links_owner_project on public.client_invoice_project_links(owner_id,project_id);
alter table public.client_invoice_projects enable row level security;
alter table public.client_invoice_project_costs enable row level security;
alter table public.client_invoice_project_links enable row level security;
revoke all on public.client_invoice_projects,public.client_invoice_project_costs,public.client_invoice_project_links from public,anon,authenticated,service_role;
grant select,insert on public.client_invoice_projects,public.client_invoice_project_costs,public.client_invoice_project_links to service_role;
grant update(name,planned_cents,cadence,revision) on public.client_invoice_projects to service_role;
grant update(cost_date,category,description,amount_cents,excluded,revision) on public.client_invoice_project_costs to service_role;
grant update,delete on public.client_invoice_project_links to service_role;

-- Aggregates span the full date range, not just the rows shown by the UI.
-- An invoice's recorded date is when it was first added to Client Invoices.
create or replace function public.read_client_project_report(report_owner uuid,report_start date,report_end date)
returns table(project_id uuid, cost_cents bigint, billed_cents bigint, paid_cents bigint, open_cents bigint, uncollectible_cents bigint, draft_cents bigint)
language sql stable security invoker set search_path = ''
as $$
 with costs as (
   select c.project_id, sum(c.amount_cents) as total
   from public.client_invoice_project_costs c
   where c.owner_id=report_owner and not c.excluded
     and (report_start is null or c.cost_date>=report_start)
     and (report_end is null or c.cost_date<report_end)
   group by c.project_id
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
revoke all on function public.read_client_project_report(uuid,date,date) from public,anon,authenticated;
grant execute on function public.read_client_project_report(uuid,date,date) to service_role;
commit;
