import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { User } from '@supabase/supabase-js';
import { cloudClient as client } from './cloud';
import { backendUrl } from './backendConfig';
import { backendKey } from './backendConfig';
import { boundedFetch } from './network';
import { emailCredential } from './emailCredential';
import { reduce, Species } from './engine';
import { useSoloRanking } from './useSoloRanking';
import { progressKey, syncProgress } from './syncProgress';
import { useGrove } from './useGrove';
import { useFocusServices } from './useFocusServices';

export type Room = { id: string; hostId: string; code: string; minutes: number; species?: Species; status: 'waiting' | 'running' | 'grown' | 'withered'; startsAt: string | null; endsAt: string | null; members: { id: string; handle: string; departed: boolean; credited: boolean }[] };
type Profile = { handle: string; leaderboard: boolean };
type RankingScope = 'global' | 'friends';
type People = { friends: { id: string; handle: string; userId: string }[]; requests: { id: string; handle: string; incoming: boolean }[]; leaders: { handle: string; minutes: number }[]; scope?: RankingScope; weekStarts?: string };
const emptyPeople = (): People => ({ friends: [], requests: [], leaders: [] });
const failure = (e: unknown) => e instanceof Error ? e.message : typeof e === 'object' && e && 'message' in e ? String(e.message) : 'The request failed. Check your connection and retry.';
export function useCommunity(g: ReturnType<typeof useGrove>, services: ReturnType<typeof useFocusServices>) {
  const [user, setUser] = useState<User | null>(null), [profile, setProfile] = useState<Profile | null>(null);
  const [room, setRoom] = useState<Room | null>(null), [people, setPeople] = useState<People>(emptyPeople);
  const [busy, setBusy] = useState(false), [error, setError] = useState<string | null>(null), [message, setMessage] = useState<string | null>(null);
  const [syncEnabled, setSyncEnabled] = useState(false), [lastSync, setLastSync] = useState<string | null>(null);
  const [rankingScope,setRankingScope]=useState<RankingScope>('global');
  const rankingScopeRef=useRef<RankingScope>('global');
  const identity = useRef<string | null>(null), latest = useRef({ g, services }); latest.current = { g, services };
  const syncConsent = useRef({ uid: null as string | null, enabled: false, generation: 0 });
  const syncedKey = useRef<string | null>(null), syncRunner = useRef<() => void>(() => undefined);
  const operation = useRef(false), polling = useRef(false), mounted = useRef(true), roomStarted = useRef<string | null>(null);
  const run = async (fn: () => Promise<void>) => {
    if (operation.current) return;
    operation.current = true; setBusy(true); setError(null); setMessage(null);
    try { await fn(); } catch (e) { if (mounted.current) setError(failure(e)); }
    finally { operation.current = false; if (mounted.current) setBusy(false); }
  };
  const rankingStatus = useSoloRanking(user?.id ?? null, !!profile?.leaderboard, g);
  const requireUser = () => { if (!client || !identity.current) throw new Error('Sign in to your Grove account first.'); return identity.current; };
  const checkIdentity = (id: string) => { if (!mounted.current || identity.current !== id) throw new Error('The account changed. Please retry.'); };
  const call = async (name: string, action: string, payload = {}) => {
    requireUser(); const { data, error: err } = await client!.rpc(name, { action, payload: name==='grove_people'?{...payload,scope:rankingScopeRef.current}:payload });
    if (err) throw err; if (data?.error) throw new Error(data.error); return data;
  };
  const applyPeople=(data:People,uid:string)=>{checkIdentity(uid);if((data.scope??'global')===rankingScopeRef.current)setPeople(data);};
  useEffect(() => {
    mounted.current = true;
    if (!client) return () => { mounted.current = false; };
    const update = (next: User | null) => {
      if (!mounted.current || identity.current === (next?.id ?? null)) return;
      identity.current = next?.id ?? null; syncConsent.current = { uid: next?.id ?? null, enabled: false, generation: syncConsent.current.generation + 1 }; setUser(next); setProfile(null); setRoom(null); setPeople(emptyPeople()); rankingScopeRef.current='global';setRankingScope('global'); setSyncEnabled(false); setLastSync(null); roomStarted.current = null; syncedKey.current = null;
      if (next) setTimeout(() => { if (!mounted.current || identity.current !== next.id) return; void (async () => {
        try {
          const { data, error: err } = await client!.from('grove_profiles').select('handle,leaderboard').eq('user_id', next.id).maybeSingle();
          if (err) throw err; checkIdentity(next.id); setProfile(data);
          // Local progress may have changed under another account or while signed out.
          // Require fresh consent at each sign-in before any merge or upload.
          checkIdentity(next.id);
        } catch (e) { if (identity.current === next.id) setError(failure(e)); }
      })(); }, 0);
    };
    client.auth.getSession().then(({ data, error: err }) => { if (err) setError(failure(err)); else update(data.session?.user ?? null); }).catch(e => setError(failure(e)));
    const listener = client.auth.onAuthStateChange((_event, session) => { update(session?.user ?? null); });
    const refresh = (state: string) => { if (state === 'active') client!.auth.startAutoRefresh(); else client!.auth.stopAutoRefresh(); };
    refresh(AppState.currentState); const app = AppState.addEventListener('change', refresh);
    return () => { mounted.current = false; listener.data.subscription.unsubscribe(); app.remove(); client!.auth.stopAutoRefresh(); };
  }, []);
  const applyRoom = async (packet: { serverNow?: string; room: Room | null }, uid: string) => {
    checkIdentity(uid); setRoom(packet.room);
    const r = packet.room, { g: current, services: focus } = latest.current;
    if (!r) return;
    const serverNow = Math.round(Date.parse(packet.serverNow ?? ''));
    if (!Number.isFinite(serverNow)) throw new Error('The room returned an invalid server time.');
    const state = current.getCurrent(); if (!state) return;
    const own = r.members.find(m => m.id === uid);
    if (!own) throw new Error('You are not a member of this room.');
    if (state.active?.roomId === r.id && (r.status === 'grown' || r.status === 'withered')) {
      const id = state.active.id;
      const next = reduce(state, { type: 'room-result', id: r.id, outcome: r.status === 'grown' && own.credited ? 'grown' : 'withered', now: serverNow });
      if (next !== state) { await current.replace(next, true); await focus.cleanup(id); }
    } else if (r.status === 'running' && !own.departed && !state.active && !current.isBusy() && serverNow >= Date.parse(r.startsAt!) && serverNow < Date.parse(r.endsAt!) && !state.trees.some(t => t.roomId === r.id) && roomStarted.current !== r.id) {
      roomStarted.current = r.id;
      await current.begin(focus.prepare, focus.cleanup, { id: `room-${r.id}-${uid}`, roomId: r.id, now: Date.parse(r.startsAt!), minutes: r.minutes, offset: serverNow - Date.now(), species: r.species ?? 'oak' });
      if (current.getCurrent()?.active?.roomId !== r.id) {
        const packet = await call('grove_room', 'leave', { id: r.id }); checkIdentity(uid); setRoom(packet.room);
        throw new Error('Your phone could not start this room. The shared session has been ended. Check focus permissions before retrying.');
      }
    }
  };
  useEffect(() => {
    if (!client || !user || !profile) return;
    const uid = user.id;
    const poll = async () => {
      if (polling.current || operation.current || AppState.currentState !== 'active') return;
      polling.current = true;
      try { const active = latest.current.g.getCurrent()?.active; const packet = await call('grove_room', active?.roomId ? 'status' : 'current', active?.roomId ? { id: active.roomId } : {}); await applyRoom(packet, uid); }
      catch (e) { if (identity.current === uid && mounted.current) setError(failure(e)); }
      finally { polling.current = false; }
    };
    void poll(); const timer = setInterval(() => void poll(), 3000);
    return () => clearInterval(timer);
  }, [user?.id, profile?.handle]);
  const refreshPeople = async () => { const uid = requireUser(); const data = await call('grove_people', 'list'); applyPeople(data,uid); };
  useEffect(() => { if (user && profile) void refreshPeople().catch(e => setError(failure(e))); }, [user?.id, profile?.handle]);
  const sync = async (quiet = false) => {
    const uid = requireUser();
    const generation = syncConsent.current.generation;
    const authorize = () => { checkIdentity(uid); if (syncConsent.current.uid !== uid || !syncConsent.current.enabled || syncConsent.current.generation !== generation) throw new Error('Cloud backup consent changed. Sync stopped.'); };
    authorize();
    const { data: sessionData, error: sessionError } = await client!.auth.getSession();
    if (sessionError) throw sessionError;
    authorize();
    if (sessionData.session?.user.id !== uid || !sessionData.session.access_token) throw new Error('The account changed. Please retry.');
    const headers = { apikey: backendKey, Authorization: `Bearer ${sessionData.session.access_token}`, 'Content-Type': 'application/json' };
    const request = boundedFetch(fetch);
    let committedKey: string | null = null;
    await latest.current.g.configure(async current => {
      authorize();
      const merged = await syncProgress(current, {
        read: async () => {
          authorize();
          const response = await request(`${backendUrl}/rest/v1/grove_backups?select=revision%2Cprogress&user_id=eq.${encodeURIComponent(uid)}&limit=1`, { headers, redirect: 'error', credentials: 'omit' });
          authorize();
          if (!response.ok) throw new Error(`Cloud backup read failed (${response.status}).`);
          const rows = await response.json(); authorize();
          if (!Array.isArray(rows) || rows.length > 1) throw new Error('The cloud returned an invalid backup.');
          return rows[0] ?? null;
        },
        save: async (expected, payload) => {
          authorize();
          const response = await request(`${backendUrl}/rest/v1/rpc/grove_save_backup`, { method: 'POST', headers, body: JSON.stringify({ expected, payload }), redirect: 'error', credentials: 'omit' });
          authorize();
          if (!response.ok) throw new Error(`Cloud backup write failed (${response.status}).`);
          const data = await response.json(); authorize(); return Number(data);
        },
      }, authorize);
      authorize();
      committedKey = progressKey(merged); return merged;
    }, async () => undefined, authorize);
    authorize();
    syncedKey.current = committedKey;
    setLastSync(new Date().toLocaleString());
    if (!quiet) setMessage('Your forests have been merged and backed up. Device settings stay on this phone.');
  };
  syncRunner.current = () => {
    if (!client || !identity.current || !syncEnabled || operation.current || polling.current || latest.current.g.isBusy() || latest.current.g.getCurrent()?.active || AppState.currentState !== 'active') return;
    void run(() => sync(true));
  };
  useEffect(() => {
    if (!user || !syncEnabled) return;
    const timer = setInterval(() => syncRunner.current(), 60_000);
    const app = AppState.addEventListener('change', value => { if (value === 'active') syncRunner.current(); });
    return () => { clearInterval(timer); app.remove(); };
  }, [user?.id, syncEnabled]);
  useEffect(() => {
    if (!user || !syncEnabled || !g.state || g.state.active || progressKey(g.state) === syncedKey.current) return;
    const timer = setTimeout(() => syncRunner.current(), 5000);
    return () => clearTimeout(timer);
  }, [user?.id, syncEnabled, g.state?.active, g.state?.trees, g.state?.purchases, g.state?.claimed]);
  const roomAction = (action: string, payload = {}) => run(async () => {
    const uid = requireUser();
    if (latest.current.g.getCurrent()?.active && ['create', 'join', 'start'].includes(action)) throw new Error('Finish your current focus session first.');
    const data = await call('grove_room', action, payload); await applyRoom(data, uid);
  });
  return { configured: !!client, user, profile, room, people, busy, error, message, syncEnabled, lastSync, rankingStatus,rankingScope,
    clearError: () => setError(null),
    sendCode: (email: string) => run(async () => { if (!client) throw new Error('The Grove backend has not been activated.'); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) throw new Error('Enter a valid email address.'); const { error } = await client.auth.signInWithOtp({ email: email.trim(), options: { shouldCreateUser: true } }); if (error) throw new Error(error.code === 'email_address_not_authorized' ? 'This email is not approved for the personal preview. General email delivery needs to be activated before other testers can sign in.' : error.message); setMessage('Check your email. Copy the sign-in link from its button and paste it below without opening it first. If your email contains a code, enter that instead.'); }),
    verifyCode: (email: string, code: string) => run(async () => { if (!client) return; const credential = emailCredential(code, backendUrl); const { error } = await client.auth.verifyOtp('token_hash' in credential ? credential : { ...credential, email: email.trim() }); if (error) throw error; setMessage('Signed in. Choose a handle to join friends.'); }),
    saveProfile: (handle: string, leaderboard: boolean) => run(async () => { const uid = requireUser(), name = handle.trim().toLowerCase(); if (!/^[a-z0-9_]{3,24}$/.test(name)) throw new Error('Use 3–24 lowercase letters, numbers, or underscores.'); const { error } = await client!.from('grove_profiles').upsert({ user_id: uid, handle: name, leaderboard }); if (error) throw new Error(error.code === '23505' ? 'That handle is already taken. Choose another.' : error.message); checkIdentity(uid); setProfile({ handle: name, leaderboard }); setMessage('Profile saved.'); }),
    toggleSync: () => run(async () => { const uid = requireUser(), next = !syncConsent.current.enabled; checkIdentity(uid); syncConsent.current = { uid, enabled: next, generation: syncConsent.current.generation + 1 }; setSyncEnabled(next); setMessage(next ? 'Cloud backup enabled for this sign-in. Your forest will sync automatically while Grove is open, after sessions, and when you return. Sync now is also available.' : 'Cloud backup disabled. Your previous cloud copy remains until account deletion.'); }),
    syncNow: () => run(() => sync()),
    createRoom: (minutes: number) => roomAction('create', { minutes, species: latest.current.g.getCurrent()?.species ?? 'oak' }), joinRoom: (code: string) => roomAction('join', { code: code.trim().toLowerCase() }), startRoom: () => roomAction('start', { id: room?.id }), leaveRoom: () => roomAction('leave', { id: room?.id }),
    giveUp: () => run(async () => { const active = latest.current.g.getCurrent()?.active; if (!active?.roomId) return; let remoteError: unknown;
      try { const uid = requireUser(); const data = await call('grove_room', 'leave', { id: active.roomId }); await applyRoom(data, uid); } catch (e) { remoteError = e; }
      if (latest.current.g.getCurrent()?.active?.id === active.id) await latest.current.g.end(latest.current.services.cleanup);
      if (remoteError) throw new Error('Your local session ended, but the server could not confirm the group outcome. Reconnect to refresh the room.');
    }),
    peopleAction: (action: string, payload = {}) => run(async () => { const uid = requireUser(), data = await call('grove_people', action, payload); applyPeople(data,uid); }),
    chooseRankingScope:(scope:RankingScope)=>run(async()=>{
      const uid=requireUser(),previous=rankingScopeRef.current,previousPeople=people;
      rankingScopeRef.current=scope;setRankingScope(scope);setPeople(value=>({...value,leaders:[]}));
      try{const data=await call('grove_people','list');applyPeople(data,uid);}catch(error){
        if(identity.current===uid){rankingScopeRef.current=previous;setRankingScope(previous);setPeople(previousPeople);}throw error;
      }
    }),
    signOut: () => run(async () => { requireUser(); if (latest.current.g.getCurrent()?.active?.roomId || room?.status === 'waiting' || room?.status === 'running') throw new Error('Leave your shared room before signing out.'); const { error } = await client!.auth.signOut(); if (error) throw error; setMessage('Signed out. Your local forest is still here.'); }),
    deleteAccount: (confirmation: string) => run(async () => { const uid = requireUser(); if (confirmation !== 'DELETE') throw new Error('Type DELETE to confirm account deletion.'); if (latest.current.g.getCurrent()?.active) throw new Error('Finish your focus session first.'); const { error } = await client!.functions.invoke('delete-account', { body: { confirm: 'DELETE' } }); if (error) throw error; await AsyncStorage.multiRemove([`grove.sync.${uid}`, `grove.ranking.${uid}`]); await client!.auth.signOut({ scope: 'local' }); setMessage('Your account and cloud data were deleted. Your local forest remains on this device.'); }),
  };
}
