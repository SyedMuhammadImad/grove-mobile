-- Same actor/relationship/opt-in guards; add a true friend cohort below the global top 50.
begin;
create or replace function grove_private.people_action(action text,payload jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid := grove_private.actor(); target uuid; list jsonb; requests jsonb; leaders jsonb; leader_scope text := coalesce(payload->>'scope','global');
begin
  if leader_scope not in ('global','friends') then return jsonb_build_object('error','Choose global or friends rankings.'); end if;
  if action='request' then
    select user_id into target from public.grove_profiles where handle=lower(trim(payload->>'handle')) and user_id<>u;
    if target is null then return jsonb_build_object('error','No matching handle.'); end if;
    if (select count(*) from grove_private.friendships where sender=u or recipient=u)>=100 or (select count(*) from grove_private.friendships where sender=target or recipient=target)>=100 then return jsonb_build_object('error','Friend limit reached.'); end if;
    insert into grove_private.friendships(sender,recipient) values(u,target) on conflict do nothing;
  elsif action='accept' then
    update grove_private.friendships set status='accepted' where id=(payload->>'id')::uuid and recipient=u;
    if not found then return jsonb_build_object('error','Request unavailable.'); end if;
  elsif action in ('remove','decline') then
    delete from grove_private.friendships where id=(payload->>'id')::uuid and (sender=u or recipient=u);
  elsif action<>'list' then return jsonb_build_object('error','Unknown friends action.'); end if;
  select coalesce(jsonb_agg(jsonb_build_object('id',f.id,'handle',p.handle,'userId',p.user_id)), '[]'::jsonb) into list
    from grove_private.friendships f join public.grove_profiles p on p.user_id=case when f.sender=u then f.recipient else f.sender end where (f.sender=u or f.recipient=u) and f.status='accepted';
  select coalesce(jsonb_agg(jsonb_build_object('id',f.id,'handle',p.handle,'incoming',f.recipient=u)), '[]'::jsonb) into requests
    from grove_private.friendships f join public.grove_profiles p on p.user_id=case when f.sender=u then f.recipient else f.sender end where (f.sender=u or f.recipient=u) and f.status='pending';
  select coalesce(jsonb_agg(to_jsonb(ranked)), '[]'::jsonb) into leaders from (
    select p.handle,coalesce(sum(s.minutes),0)::integer as minutes from public.grove_profiles p
    left join grove_private.verified_sessions s on s.user_id=p.user_id and s.finished_at>=date_trunc('week',now()) and s.finished_at<=now()
    where p.leaderboard and (leader_scope='global' or p.user_id=u or exists(
      select 1 from grove_private.friendships f where f.status='accepted' and ((f.sender=u and f.recipient=p.user_id) or (f.recipient=u and f.sender=p.user_id))
    )) group by p.user_id,p.handle having coalesce(sum(s.minutes),0)>0 order by minutes desc,p.handle limit 50
  ) ranked;
  return jsonb_build_object('friends',list,'requests',requests,'leaders',leaders,'scope',leader_scope,'weekStarts',date_trunc('week',now()));
end $$;
revoke all on function grove_private.people_action(text,jsonb) from public,anon;
grant execute on function grove_private.people_action(text,jsonb) to authenticated;
commit;
