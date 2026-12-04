begin;
-- One atomic write. Browser callers cannot execute this operation.
create function public.save_owner_chat_invoice_draft(
  input_owner uuid, input_project uuid, input_draft uuid, input_client text,
  input_due date, input_description text, input_total int
) returns boolean language plpgsql security invoker set search_path = ''
as $$
declare inserted uuid;
begin
  perform 1 from public.client_invoice_projects where id=input_project and owner_id=input_owner for share;
  if not found then return false; end if;

  insert into public.client_invoice_drafts(id,owner_id,client_name,due_date,lines,total_cents)
  values (input_draft,input_owner,input_client,input_due,
    jsonb_build_array(jsonb_build_object('description',input_description,'quantity',1,'unit_cents',input_total)),input_total)
  on conflict(id) do nothing
  returning id into inserted;

  if inserted is null then
    return exists(select 1 from public.client_invoice_project_links
      where draft_id=input_draft and owner_id=input_owner and project_id=input_project);
  end if;
  insert into public.client_invoice_project_links(draft_id,owner_id,project_id)
  values (inserted,input_owner,input_project);
  return true;
end;
$$;
revoke all on function public.save_owner_chat_invoice_draft(uuid,uuid,uuid,text,date,text,int) from public,anon,authenticated;
grant execute on function public.save_owner_chat_invoice_draft(uuid,uuid,uuid,text,date,text,int) to service_role;
commit;
