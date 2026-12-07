-- REVIEW ONLY. Apply to a disposable database, after the AI profile balance foundation.
-- No route calls these functions. Service must verify owner, pricing, and evidence.
begin;

create table public.ai_paid_execution_guards (
  profile_ref text not null references public.ai_profile_balances(profile_ref),
  request_id uuid not null,
  reservation_id uuid not null unique references public.ai_profile_balance_reservations(id),
  provider text not null,
  model text not null,
  price_source text not null,
  price_verified_at timestamptz not null,
  provider_ceiling_microusd bigint not null,
  charge_ceiling_microusd bigint not null,
  margin_bps integer not null,
  estimate_microusd bigint,
  provider_evidence_ref text,
  actual_provider_microusd bigint,
  customer_charge_microusd bigint,
  margin_violation boolean,
  provider_ceiling_exceeded boolean,
  status text not null default 'reserved' check (status in ('reserved','settled','released')),
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  primary key (profile_ref, request_id),
  unique (provider, provider_evidence_ref)
);

alter table public.ai_paid_execution_guards enable row level security;
revoke all on table public.ai_paid_execution_guards from public, anon, authenticated;
grant select, insert, update on public.ai_paid_execution_guards to service_role;
create policy ai_paid_execution_guards_service on public.ai_paid_execution_guards
  to service_role using (true) with check (true);

create function public.reserve_guarded_ai_execution(
  p_profile_ref text, p_request_id uuid, p_provider text, p_model text, p_price_source text,
  p_verified_at timestamptz, p_provider_ceiling bigint, p_charge_ceiling bigint, p_margin_bps integer
) returns jsonb
language plpgsql security invoker set search_path = ''
as $$
declare
  existing public.ai_paid_execution_guards%rowtype;
  new_id uuid;
begin
  if p_profile_ref is null or length(trim(p_profile_ref)) not between 1 and 200
     or p_request_id is null or p_provider is null or p_model is null or p_price_source is null
     or length(trim(p_provider)) not between 1 and 100
     or length(trim(p_model)) not between 1 and 200
     or length(trim(p_price_source)) not between 1 and 300
     or p_verified_at is null or p_provider_ceiling is null or p_provider_ceiling < 0
     or p_charge_ceiling is null or p_charge_ceiling <= 0
     or p_margin_bps is null or p_margin_bps not between 0 and 9999
     or p_provider_ceiling::numeric * 10000 > p_charge_ceiling::numeric * (10000 - p_margin_bps) then
    raise exception 'Invalid guarded execution quote.';
  end if;

  -- Same request serializes here; distinct requests on one profile serialize in the balance RPC.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('guarded-ai:' || p_profile_ref),
                                         pg_catalog.hashtext(p_request_id::text));
  select * into existing from public.ai_paid_execution_guards
  where profile_ref = p_profile_ref and request_id = p_request_id;
  if found then
    if row(existing.provider, existing.model, existing.price_source, existing.price_verified_at,
           existing.provider_ceiling_microusd, existing.charge_ceiling_microusd, existing.margin_bps)
       is distinct from row(p_provider, p_model, p_price_source, p_verified_at,
                            p_provider_ceiling, p_charge_ceiling, p_margin_bps) then
      raise exception 'Reservation replay does not match the original quote.';
    end if;
    return jsonb_build_object('status',existing.status,'replay',true,'reservation_id',existing.reservation_id);
  end if;

  if p_verified_at > clock_timestamp() or p_verified_at < clock_timestamp() - interval '60 seconds' then
    raise exception 'Verified provider pricing is unavailable or stale.';
  end if;
  new_id := public.reserve_ai_profile_balance(p_profile_ref, p_charge_ceiling,
    'guarded-paid-ai', p_request_id::text, '{}'::jsonb);
  if new_id is null then
    return jsonb_build_object('status','insufficient_funds','replay',false);
  end if;

  insert into public.ai_paid_execution_guards
    (profile_ref,request_id,reservation_id,provider,model,price_source,price_verified_at,
     provider_ceiling_microusd,charge_ceiling_microusd,margin_bps)
  values (p_profile_ref,p_request_id,new_id,p_provider,p_model,p_price_source,p_verified_at,
          p_provider_ceiling,p_charge_ceiling,p_margin_bps);
  return jsonb_build_object('status','reserved','replay',false,'reservation_id',new_id);
end;
$$;

create function public.reconcile_guarded_ai_execution(
  p_profile_ref text, p_request_id uuid, p_kind text, p_provider_cost bigint default null,
  p_customer_charge bigint default null, p_evidence_ref text default null
) returns jsonb
language plpgsql security invoker set search_path = ''
as $$
declare
  item public.ai_paid_execution_guards%rowtype;
  violation boolean;
  above_ceiling boolean;
begin
  select * into item from public.ai_paid_execution_guards
  where profile_ref = p_profile_ref and request_id = p_request_id for update;
  if not found then raise exception 'Guarded reservation not found.'; end if;

  if p_kind = 'usage_estimate' then
    if p_provider_cost is null or p_provider_cost < 0 or p_customer_charge is not null
       or p_evidence_ref is not null then raise exception 'Invalid usage estimate.'; end if;
    if item.status = 'released' then raise exception 'Reservation was released.'; end if;
    if item.estimate_microusd is not null then
      if item.estimate_microusd <> p_provider_cost then raise exception 'Usage estimate replay mismatch.'; end if;
      return jsonb_build_object('status',item.status,'replay',true);
    end if;
    if item.status <> 'reserved' then raise exception 'Reservation already settled.'; end if;
    update public.ai_paid_execution_guards set estimate_microusd = p_provider_cost
    where profile_ref = p_profile_ref and request_id = p_request_id;
    return jsonb_build_object('status','reserved','replay',false);
  elsif p_kind = 'provider_invoice' then
    if p_provider_cost is null or p_provider_cost < 0 or p_customer_charge is null or p_customer_charge < 0
       or p_customer_charge > item.charge_ceiling_microusd or p_evidence_ref is null
       or length(trim(p_evidence_ref)) not between 1 and 300 then
      raise exception 'Invalid provider evidence or charge exceeds reserved maximum.';
    end if;
    if item.status = 'settled' then
      if row(item.actual_provider_microusd,item.customer_charge_microusd,item.provider_evidence_ref)
        is distinct from row(p_provider_cost,p_customer_charge,p_evidence_ref) then
        raise exception 'Settlement replay mismatch.';
      end if;
      return jsonb_build_object('status','settled','replay',true,
        'margin_violation',item.margin_violation,'provider_ceiling_exceeded',item.provider_ceiling_exceeded);
    end if;
    if item.status <> 'reserved' then raise exception 'Reservation was released.'; end if;

    violation := p_provider_cost::numeric * 10000 > p_customer_charge::numeric * (10000 - item.margin_bps);
    above_ceiling := p_provider_cost > item.provider_ceiling_microusd;
    -- A provider bill may exceed the quote. Record it and flag the loss; never debit above the hold.
    update public.ai_paid_execution_guards
    set provider_evidence_ref = p_evidence_ref, actual_provider_microusd = p_provider_cost,
        customer_charge_microusd = p_customer_charge, margin_violation = violation,
        provider_ceiling_exceeded = above_ceiling,status = 'settled', resolved_at = now()
    where profile_ref = p_profile_ref and request_id = p_request_id;
    perform public.settle_ai_profile_balance(item.reservation_id,p_customer_charge,
      jsonb_build_object('evidence','provider_invoice','margin_violation',violation,
                         'provider_ceiling_exceeded',above_ceiling));
    return jsonb_build_object('status','settled','replay',false,
      'margin_violation',violation,'provider_ceiling_exceeded',above_ceiling);
  elsif p_kind = 'confirmed_not_started' then
    if p_provider_cost is not null or p_customer_charge is not null or p_evidence_ref is not null
       or item.estimate_microusd is not null or item.status = 'settled' then
      raise exception 'Cannot release an attempted or reconciled execution.';
    end if;
    if item.status = 'released' then return jsonb_build_object('status','released','replay',true); end if;
    perform public.release_ai_profile_balance(item.reservation_id,jsonb_build_object('reason','confirmed_not_started'));
    update public.ai_paid_execution_guards set status = 'released', resolved_at = now()
    where profile_ref = p_profile_ref and request_id = p_request_id;
    return jsonb_build_object('status','released','replay',false);
  end if;
  raise exception 'Unsupported reconciliation evidence.';
end;
$$;

revoke all on function public.reserve_guarded_ai_execution(text,uuid,text,text,text,timestamptz,bigint,bigint,integer)
  from public, anon, authenticated;
revoke all on function public.reconcile_guarded_ai_execution(text,uuid,text,bigint,bigint,text)
  from public, anon, authenticated;
grant execute on function public.reserve_guarded_ai_execution(text,uuid,text,text,text,timestamptz,bigint,bigint,integer)
  to service_role;
grant execute on function public.reconcile_guarded_ai_execution(text,uuid,text,bigint,bigint,text)
  to service_role;

commit;
