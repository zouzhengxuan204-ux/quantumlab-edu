create role authenticated;
create role anon;
create schema auth;
create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql stable as $$ select current_setting('test.uid')::uuid $$;
grant usage on schema auth to authenticated;
\ir supabase/migrations/001_lab.sql
grant select,insert on all tables in schema public to authenticated;
insert into auth.users values ('00000000-0000-0000-0000-000000000001'),('00000000-0000-0000-0000-000000000002'),('00000000-0000-0000-0000-000000000003');
insert into lecturers values ('00000000-0000-0000-0000-000000000001');
set role authenticated;
set test.uid='00000000-0000-0000-0000-000000000001';
insert into courses(title) values('Demo') returning id,code \gset
insert into assignments(course_id,title) values(:'id','Lab') returning id as aid \gset
set test.uid='00000000-0000-0000-0000-000000000002';
select join_course(:'code');
insert into submissions(assignment_id,body) values(:'aid','A');
set test.uid='00000000-0000-0000-0000-000000000003';
select join_course(:'code');
do $$ begin
if exists(select from submissions) or (select count(*) from course_members)<>1 then raise exception 'student leak'; end if;
begin insert into courses(title) values('invalid');raise exception 'role bypass';exception when insufficient_privilege then null;end;
end $$;
set test.uid='00000000-0000-0000-0000-000000000001';
do $$ begin if (select count(*) from submissions)<>1 then raise exception 'review failure'; end if; end $$;
