import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { SPECIES } from '../src/catalog';
import { exportBackup, initialState, parseSaved, reduce, wallet } from '../src/engine';
// Real PostgreSQL in WASM. Auth claims are supplied by a local test harness;
// this does not qualify a deployed Supabase gateway or email delivery.
test('PostgreSQL schema enforces private backups, membership, group outcomes and opt-in scoring', async t => {
  const db = new PGlite();
  const a = '11111111-1111-4111-8111-111111111111', b = '22222222-2222-4222-8222-222222222222', c = '33333333-3333-4333-8333-333333333333';
  try {
    await db.exec(`create role anon; create role authenticated; create schema auth; create table auth.users(id uuid primary key); grant usage on schema auth to authenticated,anon; create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$; grant execute on function auth.uid() to authenticated,anon; insert into auth.users values('${a}'),('${b}'),('${c}');`);
    await db.exec(await readFile(new URL('../backend/schema.sql', import.meta.url), 'utf8'));
    const user = async (id: string) => { await db.exec('reset role'); await db.query("select set_config('request.jwt.claim.sub',$1,false)", [id]); await db.exec('set role authenticated'); };
    const admin = () => db.exec('reset role');
    const rpc = async (action: string, payload = {}) => (await db.query<{ result: any }>('select public.grove_room($1,$2::jsonb) result', [action, JSON.stringify(payload)])).rows[0].result;
    const people = async (action: string, payload = {}) => (await db.query<{ result: any }>('select public.grove_people($1,$2::jsonb) result', [action, JSON.stringify(payload)])).rows[0].result;
    await t.test('RLS denies cross-account profile and backup reads/writes, and anonymous RPC', async () => {
      for (const [id, name] of [[a, 'alice'], [b, 'bob'], [c, 'chris']]) { await user(id); await db.query('insert into public.grove_profiles values($1,$2,false)', [id, name]); }
      const started = reduce({ ...initialState(), allowPause: false }, { type: 'start', id: 'boosted-backup', now: Date.now() - 1500_000 });
      const backedUp = reduce(started, { type: 'tick', now: started.active!.endsAt });
      await user(a); const payload = exportBackup(backedUp);
      assert.equal((await db.query<{ n: number }>('select public.grove_save_backup(0,$1::jsonb) n', [payload])).rows[0].n, 1);
      assert.equal((await db.query<{ n: number }>('select public.grove_save_backup(0,$1::jsonb) n', [payload])).rows[0].n, 0);
      assert.equal((await db.query<{ n: number }>('select public.grove_save_backup(1,$1::jsonb) n', [payload])).rows[0].n, 2);
      const stored = (await db.query<{ progress: { state: unknown } }>('select progress from public.grove_backups')).rows[0].progress;
      const restored = parseSaved(JSON.stringify(stored.state));
      assert.equal(restored.allowPause, false); assert.equal(wallet(restored), 75);
      assert.equal((await people('list')).leaders.length, 0, 'Boosted backup coins never create ranked minutes');
      await assert.rejects(() => db.query("select public.grove_save_backup(0,'{}'::jsonb)"), /Invalid backup/);
      await user(b); assert.equal((await db.query('select * from public.grove_backups')).rows.length, 0);
      assert.equal((await db.query('select * from public.grove_profiles')).rows.length, 1);
      await assert.rejects(() => db.query('insert into public.grove_backups(user_id,progress) values($1,$2::jsonb)', [a, payload]), /row-level security/);
      assert.equal((await db.query('update public.grove_profiles set leaderboard=true where user_id=$1 returning *', [a])).rows.length, 0);
      await assert.rejects(() => db.query('select * from grove_private.rooms'), /permission denied/);
      await admin(); await db.exec('set role anon'); await assert.rejects(() => rpc('current'), /permission denied/);
    });
    await t.test('expanded collection accepts every known design and new shared-room designs without widening access', async () => {
      await admin();
      for (const id of SPECIES) assert.equal((await db.query<{valid:boolean}>('select grove_private.valid_species($1) valid',[id])).rows[0].valid,true);
      assert.equal((await db.query<{valid:boolean}>("select grove_private.valid_species('forged') valid")).rows[0].valid,false);
      await user(a);
      for(const species of ['elm','rainbow']) {
        const result=await rpc('create',{minutes:5,species}); assert.equal(result.room.species,species);
        await rpc('leave',{id:result.room.id});
      }
      await admin(); await db.exec('set role anon');
      await assert.rejects(()=>db.query("select grove_private.valid_species('elm')"),/permission denied/);
    });
    let room: any;
    await t.test('invite membership and host authority are checked; giving up withers every member', async () => {
      await user(a); assert.match((await rpc('create', { minutes: 181 })).error, /180/); assert.match((await rpc('create', { minutes: 25, species: 'forged' })).error, /Grove tree/); room = (await rpc('create', { minutes: 180, species: 'lantern' })).room; assert.equal(room.species, 'lantern'); assert.equal(room.minutes, 180); assert.match(room.code, /^[a-f0-9]{12}$/);
      assert.match((await rpc('create', { minutes: 25 })).error, /Leave/);
      await user(c); assert.match((await rpc('status', { id: room.id })).error, /unavailable/);
      await user(b); assert.equal((await rpc('join', { code: 'bad' })).room, undefined); room = (await rpc('join', { code: room.code })).room; assert.equal(room.members.length, 2);
      assert.match((await rpc('start', { id: room.id })).error, /Only the host/);
      await user(a); room = (await rpc('start', { id: room.id })).room; assert.equal(room.status, 'running');
      await user(b); room = (await rpc('leave', { id: room.id })).room; assert.equal(room.status, 'withered');
      await user(a); assert.equal((await rpc('status', { id: room.id })).room.status, 'withered');
      await admin(); assert.equal((await db.query('select * from grove_private.verified_sessions')).rows.length, 0);
    });
    await t.test('server completion awards once; solo backups never score and privacy is opt-in', async () => {
      await user(a); room = (await rpc('create', { minutes: 15 })).room;
      await user(b); await rpc('join', { code: room.code }); await user(a); await rpc('start', { id: room.id });
      await admin(); await db.query("update grove_private.rooms set starts_at=now()-interval '16 minutes',ends_at=now()-interval '1 minute' where id=$1", [room.id]);
      await user(a); assert.equal((await rpc('status', { id: room.id })).room.status, 'grown'); await rpc('status', { id: room.id });
      await admin(); assert.equal((await db.query('select * from grove_private.verified_sessions')).rows.length, 2);
      await user(a); assert.deepEqual((await people('list')).leaders, []);
      await db.query('update public.grove_profiles set leaderboard=true where user_id=$1', [a]);
      const leaders = (await people('list')).leaders; assert.deepEqual(leaders, [{ handle: 'alice', minutes: 15 }]);
      await user(b); const lateLeave = (await rpc('leave', { id: room.id })).room;
      assert.equal(lateLeave.status, 'grown'); assert.equal(lateLeave.members.find((m: any) => m.id === b).credited, true);
    });
    await t.test('solo scores require server elapsed time, remain owner-scoped and cannot be awarded twice', async () => {
      const solo = async (action: string, payload = {}) => (await db.query<{ result: any }>('select public.grove_solo($1,$2::jsonb) result', [action, JSON.stringify(payload)])).rows[0].result;
      await user(a);
      assert.equal((await solo('finish', { id: 'unregistered', outcome: 'grown', minutes: 25 })).status, 'unverified');
      assert.equal((await solo('begin', { id: 'solo-one', target: 25, cap: 180 })).status, 'running');
      assert.equal((await solo('finish', { id: 'solo-one', outcome: 'grown', minutes: 25 })).status, 'pending');
      await user(b); assert.equal((await solo('finish', { id: 'solo-one', outcome: 'grown', minutes: 25 })).status, 'unverified');
      await admin(); await db.query("update grove_private.solo_sessions set started_at=now()-interval '32 minutes' where user_id=$1", [a]);
      await user(a); assert.equal((await solo('finish', { id: 'solo-one', outcome: 'grown', minutes: 31 })).minutes, 31);
      assert.equal((await solo('finish', { id: 'solo-one', outcome: 'grown', minutes: 180 })).minutes, 31);
      await admin(); assert.equal((await db.query('select * from grove_private.verified_sessions where user_id=$1', [a])).rows.length, 2);
      await user(a); await solo('begin', { id: 'stopwatch', target: 1, cap: 180 });
      await admin(); await db.query("update grove_private.solo_sessions set started_at=now()-interval '2 minutes' where local_id='stopwatch'");
      await user(a); assert.equal((await solo('finish', { id: 'stopwatch', outcome: 'grown', minutes: 1 })).minutes, 1);
      await solo('begin', { id: 'first-device', target: 25, cap: 25 }); await solo('begin', { id: 'second-device', target: 25, cap: 25 });
      assert.equal((await solo('finish', { id: 'first-device', outcome: 'grown', minutes: 25 })).status, 'withered');
      await solo('finish', { id: 'second-device', outcome: 'withered' });
      await assert.rejects(() => db.query('select * from grove_private.solo_sessions'), /permission denied/);
      await solo('begin', { id: 'overlap', target: 25, cap: 25 });
      await user(b); const group = (await rpc('create', { minutes: 25 })).room;
      await user(a); await rpc('join', { code: group.code });
      await user(b); await rpc('start', { id: group.id });
      await user(a); assert.equal((await solo('finish', { id: 'overlap', outcome: 'grown', minutes: 25 })).status, 'withered');
      assert.match((await solo('begin', { id: 'forged-overlap', target: 25, cap: 25 })).error, /shared session/);
      await rpc('leave', { id: group.id });

    });
    await t.test('friend requests require recipient acceptance and remove is owner-scoped', async () => {
      await user(a); let p = await people('request', { handle: 'bob' }); const id = p.requests[0].id;
      assert.equal(p.requests[0].incoming, false); assert.match((await people('accept', { id })).error, /unavailable/);
      await user(c); await people('remove', { id }); await user(b); p = await people('accept', { id }); assert.equal(p.friends[0].handle, 'alice');
      await people('remove', { id }); assert.equal((await people('list')).friends.length, 0);
    });
    await t.test('a deleted host cannot turn null ownership into start authority for another member', async () => {
      await user(c); const abandoned = (await rpc('create', { minutes: 15 })).room;
      await user(b); await rpc('join', { code: abandoned.code });
      await admin(); await db.query('delete from auth.users where id=$1', [c]);
      await user(b); assert.match((await rpc('start', { id: abandoned.id })).error, /Only the host/);
    });
    await t.test('account deletion cascades personal data and deleted identities cannot call privileged operations', async () => {
      await user(a); await db.query('select public.grove_account_close()'); await admin(); await db.query('delete from auth.users where id=$1', [a]);
      assert.equal((await db.query('select * from public.grove_backups where user_id=$1', [a])).rows.length, 0);
      assert.equal((await db.query('select * from public.grove_profiles where user_id=$1', [a])).rows.length, 0);
      assert.equal((await db.query('select * from grove_private.verified_sessions where user_id=$1', [a])).rows.length, 0);
      await user(a); await assert.rejects(() => rpc('current'), /Sign in again/);
    });
  } finally { await db.close(); }
});

test('additive room migration preserves existing data and defaults older clients to oak', async () => {
  const db = new PGlite();
  try {
    await db.exec("create role anon; create role authenticated; create schema auth; create table auth.users(id uuid primary key); create function auth.uid() returns uuid language sql as $$select null::uuid$$;");
    await db.exec(await readFile(new URL('./fixtures/schema-0.3.1.sql', import.meta.url), 'utf8'));
    await db.exec("insert into grove_private.rooms(minutes) values(120)");
    const { readdir } = await import('node:fs/promises');
    const dir = new URL('../backend/supabase/migrations/', import.meta.url);
    const name = (await readdir(dir)).find(n => n.endsWith('_grove_room_species_and_duration.sql'))!;
    await db.exec(await readFile(new URL(name, dir), 'utf8'));
    const soloMigration = (await readdir(dir)).find(n => n.endsWith('_grove_verified_solo_focus.sql'))!;
    await db.exec(await readFile(new URL(soloMigration, dir), 'utf8'));
    const catalogMigration = (await readdir(dir)).find(n => n.endsWith('_grove_catalog_collection.sql'))!;
    await db.exec(await readFile(new URL(catalogMigration, dir), 'utf8'));
    const rankingMigration = (await readdir(dir)).find(n => n.endsWith('_grove_friend_rankings.sql'))!;
    await db.exec(await readFile(new URL(rankingMigration, dir), 'utf8'));
    assert.deepEqual((await db.query('select minutes,species from grove_private.rooms')).rows, [{ minutes: 120, species: 'oak' }]);
    await db.exec("insert into grove_private.rooms(minutes,species) values(180,'snowbirch')");
    for(const id of SPECIES) await db.query('insert into grove_private.rooms(minutes,species) values(5,$1)',[id]);
    await assert.rejects(() => db.exec("insert into grove_private.rooms(minutes) values(181)"), /check constraint/);
    await assert.rejects(() => db.exec("insert into grove_private.rooms(minutes,species) values(25,'forged')"), /check constraint/);
  } finally { await db.close(); }
});

test('friend rankings use the accepted cohort before top-50 limiting and preserve opt-in and actor privacy', async()=>{
  const db=new PGlite();
  const a='11111111-1111-4111-8111-111111111111',b='22222222-2222-4222-8222-222222222222',c='33333333-3333-4333-8333-333333333333',d='44444444-4444-4444-8444-444444444444';
  try {
    await db.exec("create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key);grant usage on schema auth to authenticated,anon;create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;grant execute on function auth.uid() to authenticated,anon;");
    await db.exec(await readFile(new URL('../backend/schema.sql',import.meta.url),'utf8'));
    for(const [id,handle,enabled,minutes]of [[a,'alice',true,10],[b,'bob',true,5],[c,'chris',true,30],[d,'private',false,180]]as const){
      await db.query('insert into auth.users values($1)',[id]);await db.query('insert into public.grove_profiles values($1,$2,$3)',[id,handle,enabled]);
      await db.query('insert into grove_private.verified_sessions values(gen_random_uuid(),$1,$2,now())',[id,minutes]);
    }
    await db.query("insert into grove_private.verified_sessions values(gen_random_uuid(),$1,100,now()+interval '1 day'),(gen_random_uuid(),$1,100,now()-interval '8 days')",[b]);
    await db.query("insert into grove_private.friendships(sender,recipient,status) values($1,$2,'accepted'),($1,$3,'pending'),($1,$4,'accepted')",[a,b,c,d]);
    // These fixtures deliberately place the accepted friend below the global cutoff.
    await db.exec("with users as (insert into auth.users select gen_random_uuid() from generate_series(1,51) returning id),profiles as(insert into public.grove_profiles select id,'outsider_'||row_number() over(),true from users returning user_id) insert into grove_private.verified_sessions select gen_random_uuid(),user_id,180,now() from profiles;");
    const user=async(id:string)=>{await db.exec('reset role');await db.query("select set_config('request.jwt.claim.sub',$1,false)",[id]);await db.exec('set role authenticated');};
    const people=async(payload={})=>(await db.query<{result:any}>("select public.grove_people('list',$1::jsonb) result",[JSON.stringify(payload)])).rows[0].result;
    await user(a);
    const global=await people();assert.equal(global.scope,'global');assert.equal(global.leaders.length,50);assert.ok(global.leaders.every((p:any)=>p.handle.startsWith('outsider_')));
    const friends=await people({scope:'friends'});assert.equal(friends.scope,'friends');assert.deepEqual(friends.leaders,[{handle:'alice',minutes:10},{handle:'bob',minutes:5}]);
    assert.match((await people({scope:'forged'})).error,/global or friends/);
    await user(c);const outsider=await people({scope:'friends',userId:a});assert.deepEqual(outsider.leaders,[{handle:'chris',minutes:30}]);
    await db.exec('reset role;set role anon');await assert.rejects(()=>people({scope:'friends'}),/permission denied/);
  }finally{await db.close();}
});
