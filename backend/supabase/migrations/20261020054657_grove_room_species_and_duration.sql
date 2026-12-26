-- Additive Grove parity update; default oak keeps older clients and saved rooms compatible.
alter table grove_private.rooms add column species text not null default 'oak' check (species in ('oak','pine','blossom','maple','willow','cedar','jacaranda','baobab','moonflower','wisteria','palmetto','lantern','snowbirch'));
alter table grove_private.rooms drop constraint rooms_minutes_check;
alter table grove_private.rooms add constraint rooms_minutes_check check (minutes between 5 and 180);
alter table grove_private.verified_sessions drop constraint verified_sessions_minutes_check;
alter table grove_private.verified_sessions add constraint verified_sessions_minutes_check check (minutes between 5 and 180);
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
revoke execute on function grove_private.room_action(text,jsonb) from public,anon;
grant execute on function grove_private.room_action(text,jsonb) to authenticated;
