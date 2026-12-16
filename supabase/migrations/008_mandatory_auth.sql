-- Only live Supabase sessions may authorize access. Google must be the sole
-- enabled OAuth provider. Server-maintained identities determine eligibility.
create or replace function public.is_google_session() returns boolean
language sql stable security definer set search_path='' as $$
 select coalesce(auth.jwt()->'amr' @> '[{"method":"oauth"}]'::jsonb,false)
 and coalesce((auth.jwt()->>'exp')::bigint>extract(epoch from now()),false)
 and exists(select 1 from auth.sessions s where s.user_id=auth.uid()
   and s.id=(auth.jwt()->>'session_id')::uuid and (s.not_after is null or s.not_after>now()))
 and exists(select 1 from auth.identities where user_id=auth.uid() and provider='google')
 and not exists(select 1 from auth.identities where user_id=auth.uid() and provider not in ('google','email','phone'))
$$;
create table public.administrators(id uuid primary key references auth.users(id) on delete cascade);
alter table public.administrators enable row level security;
revoke all on public.administrators,public.lecturers from public,anon,authenticated;

create function public.quantumlab_session() returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare uid uuid:=auth.uid();
begin
 if uid is null or not public.is_google_session() then
   raise exception 'Sign-in required' using errcode='42501';
 end if;
 return jsonb_build_object('id',uid,'expires',(auth.jwt()->>'exp')::bigint,'role',
  case when exists(select 1 from public.administrators where id=uid) then 'administrator'
       when exists(select 1 from public.lecturers where id=uid) then 'lecturer'
       else 'student' end);
end $$;

-- Administrator controls the lecturer roster only. No automatic access to classes.
create function public.set_lecturer(target uuid,enabled boolean) returns void
language plpgsql security definer set search_path='' as $$
begin
 if not public.is_google_session() or not exists(select 1 from public.administrators where id=auth.uid())
    or target=auth.uid() or enabled is null
    or not exists(select 1 from auth.identities where user_id=target and provider='google')
 then raise exception 'Access denied' using errcode='42501';end if;
 if enabled then insert into public.lecturers(id) values(target) on conflict do nothing;
 else delete from public.lecturers where id=target; end if;
end $$;
revoke all on function public.set_lecturer(uuid,boolean),public.quantumlab_session(),public.is_google_session() from public,anon;
grant execute on function public.set_lecturer(uuid,boolean),public.quantumlab_session(),public.is_google_session() to authenticated;
revoke all on function public.lab_verified(text,jsonb),public.join_course(uuid),public.check_dependency() from public,anon,authenticated;

-- Earlier tables had default PostgREST grants. Classroom reads/writes go through
-- lab(), which checks course membership and ownership. Only progress is direct.
do $$
declare tbl text;
begin
 foreach tbl in array array['administrators','lecturers','assignments','grades','solutions','classroom_participants',
 'classroom_events','notifications','submissions','classroom_sessions','classroom_responses','course_members',
 'courses','profiles','submission_history','foundation_answers','curriculum_answers','modules','lessons','lesson_progress',
 'quantum_circuits','experiment_runs','pqc_benchmarks','quizzes','questions','quiz_attempts','quiz_answers','reports'] loop
  execute format('alter table public.%I enable row level security',tbl);
  execute format('revoke all on table public.%I from public,anon,authenticated',tbl);
 end loop;
end $$;
grant select on public.foundation_answers to authenticated;
grant select,insert,update on public.curriculum_answers to authenticated;
notify pgrst,'reload schema';
