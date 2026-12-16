-- Static Academy lessons have a stable numeric key, independent of course UUIDs.
create table public.foundation_answers (
 owner uuid not null default auth.uid() references auth.users on delete cascade,
 topic smallint not null check (topic between 0 and 15),
 answer text not null check (length(answer) between 1 and 64),
 primary key(owner,topic)
);
alter table public.foundation_answers enable row level security;
revoke all on public.foundation_answers from public,anon,authenticated;
grant select,insert,update on public.foundation_answers to authenticated;
create policy self_progress on public.foundation_answers for all to authenticated
 using ((select auth.uid())=owner) with check ((select auth.uid())=owner);
create index if not exists task_by_course on public.assignments(course_id,created_at);
create index if not exists work_by_task on public.submissions(assignment_id,owner,created_at desc);
create index if not exists roster_by_course on public.course_members(course_id,owner);
create function public.check_dependency() returns trigger language plpgsql set search_path='' as $$
begin
 if new.prerequisite is null then return new; end if;
 perform pg_advisory_xact_lock(hashtextextended(new.course_id::text,0));
 if exists(with recursive chain(id,pre) as (
 select id,prerequisite from public.assignments where id=new.prerequisite
 union select a.id,a.prerequisite from public.assignments a join chain c on a.id=c.pre)
 select from chain where id=new.id) then raise exception 'Circular prerequisite';end if;
 return new;
end $$;
create trigger valid_dependency before insert or update of prerequisite on public.assignments for each row execute function public.check_dependency();
notify pgrst,'reload schema';
