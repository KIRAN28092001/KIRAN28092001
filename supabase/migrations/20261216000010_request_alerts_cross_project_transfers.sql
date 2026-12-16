-- 1. Request alerts: admins and inventory managers hear about every tool request and new-tool request,
--    and the requester gets a confirmation. (Project leads were already notified by the workflow functions.)
-- 2. Cross-project transfers: anyone can see the list of active projects and their crews when transferring,
--    and the leads of the project the tool is leaving are told about it.

-- Is this person a lead on the project? (used to avoid sending them a second copy)
create or replace function public.is_lead_of(p_user uuid, p_project uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.project_members
                  where project_id = p_project and user_id = p_user and member_role = 'lead')
$$;
revoke execute on function public.is_lead_of(uuid, uuid) from public, anon, authenticated;

-- Notify every active user with one of the given roles, skipping the actor and the project's leads
create or replace function public.notify_staff_except_leads(
  p_roles text[], p_project uuid, p_exclude uuid, p_type text, p_title text, p_body text, p_link text,
  p_entity_type text, p_entity_id uuid, p_email boolean)
returns void language plpgsql security definer set search_path = public as $$
declare r record;
begin
  for r in select id from public.profiles
            where role::text = any (p_roles) and is_active
              and id is distinct from p_exclude
              and not public.is_lead_of(id, p_project) loop
    perform public.notify(r.id, p_type, p_title, p_body, p_link, p_entity_type, p_entity_id, p_email);
  end loop;
end $$;
revoke execute on function public.notify_staff_except_leads(text[], uuid, uuid, text, text, text, text, text, uuid, boolean) from public, anon, authenticated;

-- Tool requests
create or replace function public.tool_request_alerts()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_who text; v_tool text; v_project text;
begin
  select full_name into v_who from public.profiles where id = new.requester_id;
  select name into v_tool from public.parent_tools where id = new.parent_tool_id;
  select name into v_project from public.projects where id = new.project_id;

  perform public.notify_staff_except_leads(array['admin', 'inventory_manager'], new.project_id, new.requester_id,
    'request_submitted', 'New tool request ' || new.request_number,
    v_who || ' requested ' || v_tool || ' for ' || v_project || '. Reason: ' || new.reason,
    '/requests/' || new.id, 'tool_request', new.id, false);

  perform public.notify(new.requester_id, 'request_received', 'Request ' || new.request_number || ' sent',
    'Your request for ' || v_tool || ' (' || v_project || ') was sent for approval. You will be notified when it is decided.',
    '/requests/' || new.id, 'tool_request', new.id, false);
  return new;
end $$;
drop trigger if exists tool_request_alerts on public.tool_requests;
create trigger tool_request_alerts after insert on public.tool_requests
  for each row execute function public.tool_request_alerts();

-- New tool requests (tools the company does not have yet). Inventory managers are already notified by
-- submit_new_tool_request, so only admins are added here.
create or replace function public.new_tool_request_alerts()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_who text; v_project text;
begin
  select full_name into v_who from public.profiles where id = new.requester_id;
  select name into v_project from public.projects where id = new.project_id;

  perform public.notify_staff_except_leads(array['admin'], new.project_id, new.requester_id,
    'new_tool_requested', 'New tool requested: ' || new.tool_name,
    v_who || ' needs ' || new.quantity || 'x ' || new.tool_name || coalesce(' (' || new.model_number || ')', '') ||
    ' for ' || v_project || '. Purpose: ' || new.purpose,
    '/requests?tab=new', 'new_tool_request', new.id, false);

  perform public.notify(new.requester_id, 'new_tool_request_received', 'Request ' || new.request_number || ' sent',
    'Your request for a new ' || new.tool_name || ' was sent to your Project Lead and the tool crib for review.',
    '/requests?tab=new', 'new_tool_request', new.id, false);
  return new;
end $$;
drop trigger if exists new_tool_request_alerts on public.new_tool_requests;
create trigger new_tool_request_alerts after insert on public.new_tool_requests
  for each row execute function public.new_tool_request_alerts();

-- Transfers: tell admins, and the leads of the project the tool is coming from when it changes project
create or replace function public.transfer_alerts()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_unit text; v_from text; v_to text; v_dest text; v_src uuid; v_src_name text; r record;
begin
  select unit_code into v_unit from public.tool_units where id = new.unit_id;
  select full_name into v_from from public.profiles where id = new.from_user_id;
  select full_name into v_to from public.profiles where id = new.to_user_id;
  select name into v_dest from public.projects where id = new.project_id;
  select project_id into v_src from public.checkouts where id = new.from_checkout_id;
  select name into v_src_name from public.projects where id = v_src;

  perform public.notify_staff_except_leads(array['admin'], new.project_id, new.created_by,
    'transfer_initiated', 'Transfer ' || new.transfer_number || ' initiated',
    v_unit || ': ' || v_from || ' to ' || v_to ||
      case when v_src is not null and v_src <> new.project_id then ' (moving from ' || v_src_name || ' to ' || v_dest || ')' else '' end,
    '/transfers/' || new.id, 'transfer', new.id, false);

  if v_src is not null and v_src <> new.project_id then
    for r in select pm.user_id from public.project_members pm join public.profiles p on p.id = pm.user_id
              where pm.project_id = v_src and pm.member_role = 'lead' and p.is_active
                and pm.user_id is distinct from new.created_by
                and not public.is_lead_of(pm.user_id, new.project_id) loop
      perform public.notify(r.user_id, 'transfer_initiated', 'Tool leaving ' || v_src_name || ': ' || new.transfer_number,
        v_from || ' is transferring ' || v_unit || ' to ' || v_to || ' on ' || v_dest || '.',
        '/transfers/' || new.id, 'transfer', new.id, true);
    end loop;
  end if;
  return new;
end $$;
drop trigger if exists transfer_alerts on public.transfers;
create trigger transfer_alerts after insert on public.transfers
  for each row execute function public.transfer_alerts();

revoke execute on function public.tool_request_alerts() from public, anon, authenticated;
revoke execute on function public.new_tool_request_alerts() from public, anon, authenticated;
revoke execute on function public.transfer_alerts() from public, anon, authenticated;

-- Projects and crews anyone may pick when transferring a tool (names and trades only)
create or replace function public.transfer_targets()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v jsonb;
begin
  if not exists (select 1 from public.profiles where id = auth.uid() and is_active) then
    raise exception 'Not authorized';
  end if;
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', pr.id, 'name', pr.name, 'code', pr.code,
      'crew', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'full_name', p.full_name, 'job_title', p.job_title,
                                                             'member_role', pm.member_role) order by p.full_name)
                          from public.project_members pm join public.profiles p on p.id = pm.user_id
                         where pm.project_id = pr.id and p.is_active), '[]'::jsonb))
      order by pr.name), '[]'::jsonb) into v
  from public.projects pr where pr.status in ('active', 'planning');
  return v;
end $$;
revoke execute on function public.transfer_targets() from public, anon;
grant execute on function public.transfer_targets() to authenticated;
