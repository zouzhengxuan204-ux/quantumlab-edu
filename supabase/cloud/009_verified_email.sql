-- Cloud only, after 008. Leave the pre-existing local identities on Google-only access.
-- Verification is performed by Supabase. No email suffix or user metadata grants a role.
create function public.is_learning_session() returns boolean
language sql stable security definer set search_path='' as $$
 select public.is_google_session() or (
   coalesce(auth.jwt()->'amr' @> '[{"method":"otp"}]'::jsonb,false)
   and coalesce((auth.jwt()->>'exp')::bigint > extract(epoch from now()),false)
   and exists(
     select 1 from auth.sessions s join auth.users u on u.id=s.user_id
     where s.user_id=auth.uid() and s.id=(auth.jwt()->>'session_id')::uuid
       and (s.not_after is null or s.not_after>now())
       and u.email_confirmed_at is not null and u.email is not null
       and u.is_anonymous is false and lower(u.email)=lower(auth.jwt()->>'email')
       and exists (select 1 from auth.identities i where i.user_id=u.id and i.provider in ('email','google'))
       and not exists (select 1 from auth.identities i where i.user_id=u.id and i.provider not in ('email','google'))
   )
   and not exists(select 1 from public.lecturers where id=auth.uid())
   and not exists(select 1 from public.administrators where id=auth.uid())
 )
$$;
revoke execute on function public.is_learning_session() from public,anon;
grant execute on function public.is_learning_session() to authenticated;

alter policy personal_answers on public.curriculum_answers
 using ((select public.is_learning_session()) and owner=(select auth.uid()))
 with check ((select public.is_learning_session()) and owner=(select auth.uid()));

-- Keep the assignment logic and the membership checks from 007 and 008.
-- Only replace the existing sign-in predicate on these two fixed signatures.
do $migration$
declare tbl text; signature regprocedure; definition text;
begin
 foreach tbl in array array['foundation_answers','modules','lessons','lesson_progress',
 'quantum_circuits','experiment_runs','pqc_benchmarks','quizzes','questions',
 'quiz_attempts','quiz_answers','reports'] loop
   execute format('alter policy only_google on public.%I using ((select public.is_learning_session())) with check ((select public.is_learning_session()))',tbl);
   execute format('alter policy only_google on public.%I rename to verified_login',tbl);
 end loop;
 foreach signature in array array['public.lab(text,jsonb)'::regprocedure,'public.quantumlab_session()'::regprocedure] loop
   definition := pg_get_functiondef(signature);
   if position('public.is_google_session()' in definition)=0 then raise exception 'Unexpected schema for %',signature; end if;
   execute replace(replace(definition,'public.is_google_session()','public.is_learning_session()'),'Google sign-in required','Sign-in required');
 end loop;
end $migration$;
-- set_lecturer remains restricted to verified Google administrators.
notify pgrst,'reload schema';
