// Supabase Edge Function. Secrets remain in the function environment, never in the app.
import { createClient } from 'npm:@supabase/supabase-js@2.118.0';
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
Deno.serve(async request => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const reply = (body: unknown, status: number) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
  if (request.method !== 'POST') return reply({ error: 'POST required' }, 405);
  try {
    const token = request.headers.get('Authorization')?.replace(/^Bearer /i, '');
    if (!token) return reply({ error: 'Authentication required' }, 401);
    const url = Deno.env.get('SUPABASE_URL')!, key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const admin = createClient(url, key, { auth: { persistSession: false } });
    const { data: { user }, error } = await admin.auth.getUser(token);
    if (error || !user) return reply({ error: 'Sign in again' }, 401);
    const body = await request.json();
    if (body.confirm !== 'DELETE') return reply({ error: 'Deletion confirmation missing' }, 400);
    const client = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: `Bearer ${token}` } }, auth: { persistSession: false } });
    const closed = await client.rpc('grove_account_close'); if (closed.error) return reply({ error: 'Could not close active rooms' }, 409);
    const signedOut = await admin.auth.admin.signOut(token, 'global'); if (signedOut.error) return reply({ error: 'Could not revoke sessions' }, 409);
    const deleted = await admin.auth.admin.deleteUser(user.id); if (deleted.error) return reply({ error: 'Could not delete account' }, 500);
    return reply({ deleted: true }, 200);
  } catch { return reply({ error: 'Account deletion could not finish' }, 500); }
});
