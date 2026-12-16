-- Each published path is an immutable sequence of regular course experiments.
-- The existing assignment visibility, submission, history and grading rules apply.
alter table public.assignments
  add column path_id uuid,
  add column path_position integer,
  add column path_length integer,
  add column path_title text,
  add constraint path_metadata check (
    (path_id is null and path_position is null and path_length is null and path_title is null)
    or (path_id is not null and path_position is not null and path_length is not null
      and path_title is not null and path_position between 1 and path_length
      and path_length between 1 and 128 and length(trim(path_title)) between 1 and 80)
  );
create unique index course_path_position on public.assignments(course_id,path_id,path_position)
  where path_id is not null;

create or replace function public.lab(action text,p jsonb default '{}') returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  uid uuid := auth.uid();
  cid uuid;
  pid uuid;
  previous uuid;
  item jsonb;
  pos integer := 0;
  total integer;
  points integer;
begin
  if not public.is_google_session() then
    raise exception 'Google sign-in required' using errcode='42501';
  end if;
  if action in ('task','publish') and exists(select 1 from public.assignments where id=(p->>'task')::uuid and path_id is not null) then
    raise exception 'Published path steps are fixed';
  end if;
  if action is null or action not in ('assign_path','path_visibility') then
    return public.lab_verified(action,p);
  end if;
  cid := (p->>'course')::uuid;
  pid := (p->>'path_id')::uuid;
  -- Serialize publication and protect against a double click or client retry.
  perform 1 from public.courses c join public.lecturers l on l.id=c.owner
    where c.id=cid and c.owner=uid and not c.archived for update of c;
  if not found then raise exception 'Course owner required' using errcode='42501'; end if;
  if action='path_visibility' then
    if jsonb_typeof(p->'published') is distinct from 'boolean' then raise exception 'Visibility required'; end if;
    update public.assignments set published=(p->>'published')::boolean
      where course_id=cid and path_id=pid and owner=uid;
    if not found then raise exception 'Unknown path'; end if;
    return jsonb_build_object('path_id',pid,'published',p->'published');
  end if;
  if pid is null or length(p::text)>160000 or jsonb_typeof(p->'steps') is distinct from 'array'
    or jsonb_typeof(p->'title') is distinct from 'string'
    or length(trim(p->>'title')) not between 1 and 80
    or jsonb_typeof(p->'retry') is distinct from 'boolean'
    or jsonb_typeof(p->'maximum') is distinct from 'number'
  then raise exception 'Invalid learning path'; end if;
  total := jsonb_array_length(p->'steps');
  points := (p->>'maximum')::integer;
  if total not between 1 and 128 or points not between 1 and 10000
    or (select count(distinct e->>'module') from jsonb_array_elements(p->'steps') e)<>total
    or exists(select 1 from jsonb_array_elements(p->'steps') e
      where (e->>'module') !~ '^QC-[0-9]{2}-[0-9]{3}$'
        or jsonb_typeof(e->'title') is distinct from 'string'
        or length(trim(e->>'title')) not between 1 and 160
        or jsonb_typeof(e->'instructions') is distinct from 'string'
        or length(trim(e->>'instructions')) not between 1 and 5000)
  then raise exception 'Invalid learning path steps'; end if;
  if exists(select 1 from public.assignments where course_id=cid and path_id=pid) then
    if (select count(*) from public.assignments a where a.course_id=cid and a.path_id=pid
      and a.path_title=trim(p->>'title') and a.path_length=total
      and a.maximum=points and a.retry=(p->>'retry')::boolean
      and p->'steps'->(a.path_position-1)=jsonb_build_object('module',a.module,'title',a.title,'instructions',a.instructions))<>total
    then raise exception 'Path was already assigned'; end if;
    return jsonb_build_object('path_id',pid,'created',0);
  end if;
  for item in select value from jsonb_array_elements(p->'steps') loop
    pos := pos+1;
    insert into public.assignments(owner,course_id,kind,module,title,instructions,maximum,retry,
      published,prerequisite,path_id,path_title,path_position,path_length,created_at)
    values(uid,cid,'Experiment',item->>'module',item->>'title',item->>'instructions',points,
      (p->>'retry')::boolean,true,previous,pid,trim(p->>'title'),pos,total,
      statement_timestamp()+pos*interval '1 microsecond')
    returning id into previous;
  end loop;
  return jsonb_build_object('path_id',pid,'created',total);
end $$;
revoke execute on function public.lab(text,jsonb) from public,anon;
grant execute on function public.lab(text,jsonb) to authenticated;
notify pgrst,'reload schema';
