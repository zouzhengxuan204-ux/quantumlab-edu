-- Additive. Leave the 16 legacy records intact for fallback reads.
create function public.is_google_session() returns boolean
language sql stable security definer set search_path='' as $$
 select coalesce(auth.jwt()->'amr' @> '[{"method":"oauth"}]'::jsonb,false)
 and exists(select 1 from auth.identities where user_id=auth.uid() and provider='google')
$$;
revoke execute on function public.is_google_session() from public,anon;
grant execute on function public.is_google_session() to authenticated;
create table public.curriculum_answers(
 owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
 lesson text not null check(lesson ~ '^QC-[0-9]{2}-[0-9]{3}$'),
 version smallint not null check(version=1),
 answer text not null check(length(trim(answer)) between 1 and 64),
 updated_at timestamptz not null default now(),
 primary key(owner, lesson)
);
alter table public.curriculum_answers enable row level security;
revoke all on public.curriculum_answers from public,anon,authenticated;
grant select,insert,update on public.curriculum_answers to authenticated;
create policy personal_answers on public.curriculum_answers to authenticated
 using ((select public.is_google_session()) and owner=(select auth.uid()))
 with check ((select public.is_google_session()) and owner=(select auth.uid()));
notify pgrst,'reload schema';
