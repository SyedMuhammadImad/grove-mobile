-- Solo ranking uses server elapsed time. Offline history/imports cannot mint public scores.
create table grove_private.solo_sessions (
  id uuid not null default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  local_id text not null check (local_id ~ '^[a-zA-Z0-9-]{1,150}$'),
  target_minutes integer not null check (target_minutes between 1 and 180),
  cap_minutes integer not null check (cap_minutes between 1 and 180 and cap_minutes >= target_minutes),
  started_at timestamptz not null default now(),
  status text not null default 'running' check (status in ('running','grown','withered')),
  credited_minutes integer not null default 0 check (credited_minutes between 0 and 180),
  primary key(user_id,local_id), unique(id)
);
create index grove_solo_user_started on grove_private.solo_sessions(user_id,started_at);
alter table grove_private.solo_sessions enable row level security;
revoke all on grove_private.solo_sessions from public,anon,authenticated;
alter table grove_private.verified_sessions drop constraint verified_sessions_minutes_check;
alter table grove_private.verified_sessions add constraint verified_sessions_minutes_check check (minutes between 1 and 180);
create function grove_private.solo_action(action text,payload jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid:=grove_private.actor(); s grove_private.solo_sessions%rowtype; n integer; target integer; cap integer;
begin
  if not exists(select 1 from public.grove_profiles where user_id=u) then return jsonb_build_object('error','Choose your profile first.'); end if;
  if not coalesce(payload->>'id' ~ '^[a-zA-Z0-9-]{1,150}$',false) then return jsonb_build_object('error','Invalid session ID.'); end if;
  select * into s from grove_private.solo_sessions where user_id=u and local_id=payload->>'id' for update;
  if action='begin' then
    if found then return jsonb_build_object('status',s.status,'minutes',s.credited_minutes); end if;
    if not coalesce(payload->>'target' ~ '^[0-9]{1,3}$' and payload->>'cap' ~ '^[0-9]{1,3}$',false) then return jsonb_build_object('error','Invalid timer.'); end if;
    target:=(payload->>'target')::integer; cap:=(payload->>'cap')::integer;
    if target not between 1 and 180 or cap not between target and 180 then return jsonb_build_object('error','Invalid timer.'); end if;
    if exists(select 1 from grove_private.members m join grove_private.rooms r on r.id=m.room_id where m.user_id=u and not m.departed and r.status='running' and r.ends_at>now()) then return jsonb_build_object('error','A shared session is already running.'); end if;
    if (select count(*) from grove_private.solo_sessions where user_id=u and started_at>now()-interval '1 day')>=500 then return jsonb_build_object('error','Daily verified-session limit reached.'); end if;
    update grove_private.solo_sessions set status='withered' where user_id=u and status='running';
    insert into grove_private.solo_sessions(user_id,local_id,target_minutes,cap_minutes) values(u,payload->>'id',target,cap) returning * into s;
    return jsonb_build_object('status',s.status);
  elsif action='finish' then
    if not found then return jsonb_build_object('status','unverified'); end if;
    if s.status<>'running' then return jsonb_build_object('status',s.status,'minutes',s.credited_minutes); end if;
    if coalesce(payload->>'outcome','withered')<>'grown' then update grove_private.solo_sessions set status='withered' where id=s.id; return jsonb_build_object('status','withered'); end if;
    if not coalesce(payload->>'minutes' ~ '^[0-9]{1,3}$',false) then return jsonb_build_object('error','Invalid credit.'); end if;
    n:=(payload->>'minutes')::integer;
    if n<s.target_minutes or n>s.cap_minutes then return jsonb_build_object('error','Invalid credit.'); end if;
    if floor(extract(epoch from now()-s.started_at)/60)<n then return jsonb_build_object('status','pending'); end if;
    insert into grove_private.verified_sessions(room_id,user_id,minutes,finished_at) values(s.id,u,n,s.started_at+n*interval '1 minute') on conflict do nothing;
    update grove_private.solo_sessions set status='grown',credited_minutes=n where id=s.id;
    return jsonb_build_object('status','grown','minutes',n);
  end if;
  return jsonb_build_object('error','Unknown solo action.');
end $$;
create function public.grove_solo(action text,payload jsonb default '{}'::jsonb) returns jsonb language sql security invoker set search_path='' as $$ select grove_private.solo_action(action,payload); $$;
revoke execute on function grove_private.solo_action(text,jsonb),public.grove_solo(text,jsonb) from public,anon;
grant execute on function grove_private.solo_action(text,jsonb),public.grove_solo(text,jsonb) to authenticated;

create or replace function grove_private.room_action(action text, payload jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := grove_private.actor(); r grove_private.rooms%rowtype; attempts integer; n integer; result jsonb;
begin
  if not exists(select 1 from public.grove_profiles where user_id = u) then return jsonb_build_object('error','Choose your profile handle first.'); end if;
  delete from grove_private.rate_limits where user_id=u and bucket<now()-interval '1 day';
  insert into grove_private.rate_limits values(u, date_trunc('minute', now()), 1)
    on conflict(user_id,bucket) do update set attempts = grove_private.rate_limits.attempts + 1 returning rate_limits.attempts into attempts;
  if attempts > 60 then return jsonb_build_object('error','Please wait a minute before trying again.'); end if;
  if action = 'create' then
    if exists(select 1 from grove_private.members m join grove_private.rooms x on x.id=m.room_id where m.user_id=u and not m.departed and x.status in ('waiting','running') and x.created_at > now()-interval '24 hours') then return jsonb_build_object('error','Leave your current room first.'); end if;
    if (select count(*) from grove_private.rooms where host_id=u and created_at>now()-interval '1 day') >= 10 then return jsonb_build_object('error','Daily room limit reached.'); end if;
    if not coalesce(payload->>'minutes' ~ '^[0-9]{1,3}$',false) then return jsonb_build_object('error','Choose 5 to 180 minutes.'); end if;
    n := (payload->>'minutes')::integer;
    if n not between 5 and 180 then return jsonb_build_object('error','Choose 5 to 180 minutes.'); end if;
    if coalesce(payload->>'species','oak') not in ('oak','pine','blossom','maple','willow','cedar','jacaranda','baobab','moonflower','wisteria','palmetto','lantern','snowbirch') then return jsonb_build_object('error','Choose a Grove tree.'); end if;
    insert into grove_private.rooms(host_id,minutes,species) values(u,n,coalesce(payload->>'species','oak')) returning * into r;
    insert into grove_private.members(room_id,user_id) values(r.id,u);
  elsif action = 'join' then
    if payload->>'code' !~ '^[a-f0-9]{12}$' then return jsonb_build_object('error','Use the 12-character room code.'); end if;
    select * into r from grove_private.rooms where code=payload->>'code' for update;
    if not found or r.status<>'waiting' or r.created_at<now()-interval '24 hours' then return jsonb_build_object('error','This room is unavailable or has already started.'); end if;
    if exists(select 1 from grove_private.members m join grove_private.rooms x on x.id=m.room_id where m.user_id=u and not m.departed and x.id<>r.id and x.status in ('waiting','running') and x.created_at>now()-interval '24 hours') then return jsonb_build_object('error','Leave your current room first.'); end if;
    if (select count(*) from grove_private.members where room_id=r.id and not departed)>=8 and not exists(select 1 from grove_private.members where room_id=r.id and user_id=u and not departed) then return jsonb_build_object('error','This room is full.'); end if;
    insert into grove_private.members(room_id,user_id) values(r.id,u) on conflict(room_id,user_id) do update set departed=false;
  else
    if action='current' then
      select x.* into r from grove_private.rooms x join grove_private.members m on m.room_id=x.id where m.user_id=u and not m.departed and x.created_at>now()-interval '24 hours' order by x.created_at desc limit 1;
      if not found then return jsonb_build_object('room',null); end if;
      select * into r from grove_private.rooms where id=r.id for update;
    else
      select x.* into r from grove_private.rooms x join grove_private.members m on m.room_id=x.id where x.id=(payload->>'id')::uuid and m.user_id=u for update of x;
      if not found then return jsonb_build_object('error','Room unavailable.'); end if;
    end if;
    if r.status='running' and now()>=r.ends_at then
      update grove_private.rooms set status='grown' where id=r.id returning * into r;
      insert into grove_private.verified_sessions(room_id,user_id,minutes,finished_at)
        select r.id,m.user_id,r.minutes,r.ends_at from grove_private.members m where room_id=r.id and not departed on conflict do nothing;
    end if;
    if action='start' then
      if r.host_id is distinct from u or r.status<>'waiting' or r.created_at<now()-interval '24 hours' then return jsonb_build_object('error','Only the host can start a waiting room.'); end if;
      update grove_private.solo_sessions set status='withered' where status='running' and user_id in (select user_id from grove_private.members where room_id=r.id and not departed);
      update grove_private.rooms set status='running',starts_at=now()+interval '3 seconds',ends_at=now()+interval '3 seconds'+r.minutes*interval '1 minute' where id=r.id returning * into r;
    elsif action='leave' then
      if r.status='running' or (r.status='waiting' and r.host_id=u) then update grove_private.rooms set status='withered' where id=r.id returning * into r; end if;
      update grove_private.members set departed=true where room_id=r.id and user_id=u;
    elsif action not in ('status','current') then return jsonb_build_object('error','Unknown room action.'); end if;
  end if;
  select jsonb_agg(jsonb_build_object('id',m.user_id,'handle',coalesce(p.handle,'Member'),'departed',m.departed,
    'credited',exists(select 1 from grove_private.verified_sessions s where s.room_id=r.id and s.user_id=m.user_id)) order by m.joined_at) into result
    from grove_private.members m left join public.grove_profiles p on p.user_id=m.user_id where m.room_id=r.id;
  return jsonb_build_object('serverNow',now(),'room',jsonb_build_object('id',r.id,'hostId',r.host_id,'code',r.code,'minutes',r.minutes,'species',r.species,'status',r.status,'startsAt',r.starts_at,'endsAt',r.ends_at,'members',coalesce(result,'[]'::jsonb)));
end $$;
