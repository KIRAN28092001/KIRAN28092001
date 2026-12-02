-- Remove em dashes from every message the database writes (notifications, audit log, errors).
-- Rewrites each affected public function in place, then cleans existing rows.
do $do$
declare
  f record;
  d text;
begin
  for f in
    select p.oid from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public'
       and case when p.prokind = 'f' then pg_get_functiondef(p.oid) like '%' || chr(8212) || '%' else false end
  loop
    d := pg_get_functiondef(f.oid);
    d := replace(d, 'Approved — ready for collection', 'Approved, ready for collection');
    d := replace(d, ' yet — you will', ' yet. You will');
    d := replace(d, 'picking it — you will', 'picking it. You will');
    d := replace(d, ' — due back ', ', due back ');
    d := replace(d, ' — back in service', ', back in service');
    d := replace(d, ' — retired', ', retired');
    d := replace(d, 'is % — return', 'is %. Return');
    d := replace(d, 'is % — scan', 'is %. Scan');
    d := replace(d, ' — pick from ', ': pick from ');
    d := replace(d, ' — please return', '. Please return');
    d := replace(d, ' marked complete — ', ' marked complete: ');
    d := replace(d, ' — ', ' · ');
    d := replace(d, chr(8212), '-');
    execute d;
  end loop;
end $do$;

update public.notifications
   set title = replace(replace(title, ' — ', ', '), chr(8212), '-'),
       body  = replace(replace(body, ' — ', ', '), chr(8212), '-')
 where title like '%' || chr(8212) || '%' or body like '%' || chr(8212) || '%';
update public.audit_logs
   set summary = replace(replace(summary, ' — ', ', '), chr(8212), '-')
 where summary like '%' || chr(8212) || '%';
update public.tool_categories
   set description = replace(replace(description, ' — ', ', '), chr(8212), '-')
 where description like '%' || chr(8212) || '%';
