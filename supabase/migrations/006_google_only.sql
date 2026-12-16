-- Activate when the Google provider is configured and legacy login is disabled.
alter function public.lab(text,jsonb) rename to lab_verified;
revoke all on function public.lab_verified(text,jsonb) from public,authenticated,anon;
create function public.lab(action text,p jsonb default '{}') returns jsonb
language plpgsql security definer set search_path='' as $$
begin
 if not public.is_google_session() then raise exception 'Google sign-in required' using errcode='42501'; end if;
 return public.lab_verified(action,p);
end $$;
revoke execute on function public.lab(text,jsonb) from public,anon;
grant execute on function public.lab(text,jsonb) to authenticated;
do $$
declare tbl text;
begin
 foreach tbl in array array['foundation_answers','modules','lessons','lesson_progress','quantum_circuits','experiment_runs','pqc_benchmarks','quizzes','questions','quiz_attempts','quiz_answers','reports'] loop
 execute format('create policy only_google on public.%I as restrictive to authenticated using ((select public.is_google_session())) with check ((select public.is_google_session()))',tbl);
 end loop;
end $$;
notify pgrst,'reload schema';
