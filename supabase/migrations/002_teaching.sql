begin;
alter table courses add column description text default '', add column archived boolean default false,add column open boolean default true;
alter table profiles add column language text default 'en';
create unique index profile_user on profiles(owner);
alter table assignments add column kind text default 'Assignment' check(kind in ('Lesson','Quiz','Assignment','Experiment')),add column instructions text default '',add column published boolean default true,add column maximum int default 100 check(maximum between 1 and 10000),add column retry boolean default false,add column module text default '',add column prerequisite uuid references assignments;
alter table submissions add column circuit jsonb;
create table grades(id uuid primary key default gen_random_uuid(),submission_id uuid unique not null references submissions,score numeric check(score>=0),feedback text,published boolean default false,created_at timestamptz default now());
create table notifications(id uuid primary key default gen_random_uuid(),owner uuid references auth.users,body text,created_at timestamptz default now());
create table solutions(task uuid primary key references assignments,answer text not null,explanation text);
alter table classroom_sessions add column state jsonb default '{}',add column version int default 0,add column expires timestamptz default now()+interval '3 hours';
create table classroom_participants(session_id uuid references classroom_sessions,owner uuid references auth.users,seen timestamptz default now(),hand text,primary key(session_id,owner));
create table classroom_events(session_id uuid references classroom_sessions,seq int,kind text,created_at timestamptz default now(),primary key(session_id,seq));
alter table classroom_responses add column round int default 0;
alter table classroom_responses drop constraint if exists classroom_responses_session_id_owner_key;
alter table classroom_responses drop constraint if exists classroom_responses_owner_session_id_key;
alter table classroom_responses add unique(session_id,owner,round);
create index task_course on assignments(course_id);
create index response_task on submissions(assignment_id);
alter table grades enable row level security;
alter table notifications enable row level security;
alter table solutions enable row level security;
alter table classroom_participants enable row level security;
alter table classroom_events enable row level security;
revoke all on grades,solutions,classroom_participants,classroom_events,notifications,assignments,submissions,classroom_sessions,classroom_responses,course_members,courses,profiles,lecturers from anon,authenticated;
revoke execute on function join_course(uuid) from authenticated;
create function public.lab(action text,p jsonb default '{}') returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare
u uuid:=auth.uid(); cid uuid:=(p->>'course')::uuid; tid uuid:=(p->>'task')::uuid;
teacher boolean; mine boolean; c courses; t assignments; s submissions; room classroom_sessions; st jsonb; rid uuid:=(p->>'room')::uuid; ans text; pts numeric;
begin
if u is null or length(p::text)>40000 then raise exception 'Denied';end if;
select exists(select from lecturers where id=u) into teacher;
if action='profile' then
insert into profiles(owner,display_name,language) values(u,left(p->>'name',60),p->>'language') on conflict(owner) do update set display_name=excluded.display_name,language=excluded.language;
elsif action='create' and teacher and length(trim(p->>'title')) between 1 and 120 then
insert into courses(title,description,owner) values(p->>'title',p->>'description',u) returning id into cid;
elsif action='enroll' then
select id into strict cid from courses where code=(p->>'invite')::uuid and open and not archived and owner<>u;
insert into course_members(course_id,owner) values(cid,u) on conflict do nothing;
elsif action='home' then
return jsonb_build_object('teacher',teacher,'profile',(select to_jsonb(x) from profiles x where owner=u),'courses',coalesce((select jsonb_agg(jsonb_build_object('id',id,'title',title,'archived',archived)) from courses where (owner=u and teacher) or (not archived and id in(select course_id from course_members where owner=u))),'[]'));
elsif action='join' then
select * into strict room from classroom_sessions where code=(p->>'code')::uuid and expires>now() and state->>'status'<>'ended';cid:=room.course_id;rid:=room.id;
end if;
if action='create' and (not teacher or cid is null) then raise exception 'Denied';end if;
if action in ('create','profile','enroll') then return jsonb_build_object('id',cid);end if;
select * into strict c from courses where id=cid;
mine:=teacher and c.owner=u;
if not mine and (c.archived or not exists(select from course_members where owner=u and course_id=cid)) then raise exception 'Denied';end if;
if action='view' then
return jsonb_build_object('mine',mine,'course',case when mine then to_jsonb(c) else to_jsonb(c)-'code'-'owner' end,
'members',coalesce((select jsonb_agg(jsonb_build_object('id',m.owner,'name',x.display_name)) from course_members m left join profiles x on x.owner=m.owner where mine and m.course_id=cid),'[]'),
'tasks',coalesce((select jsonb_agg(to_jsonb(a) order by a.created_at) from assignments a where a.course_id=cid and (mine or (a.published and (a.prerequisite is null or exists(select from submissions where owner=u and assignment_id=a.prerequisite))))),'[]'),
'work',coalesce((select jsonb_agg(to_jsonb(w)||jsonb_build_object('grade',case when mine or g.published then to_jsonb(g) end) order by w.created_at desc) from submissions w join assignments a on a.id=w.assignment_id left join grades g on g.submission_id=w.id where a.course_id=cid and (mine or w.owner=u)),'[]'));
elsif action='course' and mine then
update courses set title=coalesce(nullif(p->>'title',''),title),description=coalesce(p->>'description',description),open=coalesce((p->>'open')::boolean,open),archived=coalesce((p->>'archived')::boolean,archived),code=case when p?'rotate' then gen_random_uuid() else code end where id=cid;
elsif action='remove' and mine then delete from course_members where owner=(p->>'student')::uuid and course_id=cid;
elsif action='task' and mine then
if nullif(trim(p->>'title'),'') is null then raise exception 'Title';end if;
if nullif(p->>'pre','') is not null and not exists(select from assignments where course_id=cid and id=(p->>'pre')::uuid and id is distinct from tid) then raise exception 'Prerequisite';end if;
if tid is null then insert into assignments(owner,course_id,title) values(u,cid,p->>'title') returning id into tid;end if;
update assignments set title=p->>'title',instructions=p->>'instructions',kind=p->>'kind',maximum=(p->>'maximum')::int,due=nullif(p->>'due','')::timestamptz,retry=(p->>'retry')::boolean,module=p->>'module',prerequisite=nullif(p->>'pre','')::uuid where id=tid and course_id=cid;
if not found then raise exception 'Denied';end if;
if p->>'kind'='Quiz' and length(p->>'answer')>0 then insert into solutions values(tid,p->>'answer',p->>'explanation') on conflict(task) do update set answer=excluded.answer,explanation=excluded.explanation;end if;
elsif action='publish' and mine then update assignments set published=not published where id=tid and course_id=cid;
elsif action='submit' and not mine then
select * into strict t from assignments where id=tid and course_id=cid and published and (due is null or due>=now()) for update;
if t.prerequisite is not null and not exists(select from submissions where owner=u and assignment_id=t.prerequisite) then raise exception 'Prerequisite';end if;
if not t.retry and exists(select from submissions where owner=u and assignment_id=tid) then raise exception 'Already submitted';end if;
insert into submissions(owner,assignment_id,body,circuit) values(u,tid,p->>'body',p->'circuit') on conflict(assignment_id,owner) do update set body=excluded.body,circuit=excluded.circuit,created_at=now() returning * into s;
delete from grades where submission_id=s.id;
if t.kind='Quiz' then select answer into ans from solutions where task=tid;
if ans is not null then insert into grades(submission_id,score,feedback,published) select s.id,case when lower(trim(ans))=lower(trim(s.body)) then t.maximum else 0 end,explanation,true from solutions where task=tid;end if;end if;
elsif action='grade' and mine then
select w.* into strict s from submissions w join assignments a on a.id=w.assignment_id where a.course_id=cid and w.id=(p->>'work')::uuid and (p->>'score')::numeric<=a.maximum;
insert into grades(submission_id,score,feedback,published) values(s.id,(p->>'score')::numeric,p->>'feedback',(p->>'publish')::boolean) on conflict(submission_id) do update set score=excluded.score,feedback=excluded.feedback,published=excluded.published;
elsif action='start' and mine then
insert into classroom_sessions(course_id,owner,state) values(cid,u,jsonb_build_object('status','running','circuit',p->'circuit','step',0,'round',0)) returning * into room;
insert into classroom_events values(room.id,0,'SESSION_STARTED',now());return jsonb_build_object('room',room.id,'course',cid);
elsif rid is not null then
select * into strict room from classroom_sessions where id=rid and course_id=cid and expires>now() for update;
st:=room.state;
if action='join' and not mine and st->>'status'<>'ended' then
insert into classroom_participants(session_id,owner) values(rid,u) on conflict(session_id,owner) do update set seen=now();return jsonb_build_object('room',rid,'course',cid);
end if;
if not mine and not exists(select from classroom_participants where session_id=rid and owner=u) then raise exception 'Join first';end if;
if action='sync' then
update classroom_participants set seen=now() where session_id=rid and owner=u;
return jsonb_build_object('state',st,'version',room.version,'code',case when mine then room.code end,'people',case when mine then (select jsonb_agg(jsonb_build_object('id',owner,'hand',hand)) from classroom_participants where session_id=rid and seen>now()-interval '25 seconds') end,'results',case when mine or st?'reveal' then (select jsonb_object_agg(prediction,num) from (select prediction,count(*) num from classroom_responses where session_id=rid and round=(st->>'round')::int group by prediction) votes) end);
end if;
if st->>'status'='ended' then raise exception 'Ended';end if;
if action='control' and mine and room.version=(p->>'version')::int then
st:=st||(p->'change');
if p->'change'?'question' then st:=(st-'reveal')||jsonb_build_object('round',(room.state->>'round')::int+1);end if;
elsif action='vote' and not mine and st?'question' and not st?'reveal' and st->>'status'='running' and p->>'answer' in ('0','1','50/50') and p->>'round'=st->>'round' then
insert into classroom_responses(owner,session_id,prediction,round) values(u,rid,p->>'answer',(st->>'round')::int);
elsif action='hand' and not mine then update classroom_participants set hand=left(p->>'text',180) where session_id=rid and owner=u;
elsif action='leave' and not mine then delete from classroom_participants where session_id=rid and owner=u;
else raise exception 'Denied';end if;
update classroom_sessions set state=st,version=version+1 where id=rid;
insert into classroom_events values(rid,room.version+1,case when mine then left(p->>'event',60) else action end,now());
else raise exception 'Denied';end if;
return '{}'::jsonb;
end $$;
revoke all on function lab(text,jsonb) from public,anon;
grant execute on function lab(text,jsonb) to authenticated;
commit;
