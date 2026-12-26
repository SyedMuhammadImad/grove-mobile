import { test } from 'node:test';
import assert from 'node:assert/strict';
import { emailCredential } from '../src/emailCredential';
const origin = 'https://exampleproject.supabase.co', token = 'a'.repeat(64);
test('accepts numeric codes and project-bound signup/magic links without following redirects', () => {
  assert.deepEqual(emailCredential(' 12345678 ', origin), { token: '12345678', type: 'email' });
  const result = emailCredential(`${origin}/auth/v1/verify?token=${token}&type=magiclink&redirect_to=https%3A%2F%2Fexample.invalid`, origin);
  assert.deepEqual(result, { token_hash: token, type: 'magiclink' });
  assert.equal(emailCredential(`${origin}/auth/v1/verify?token=${token}&type=signup`, origin).type, 'signup');
});
test('rejects foreign origins, password-reset links, embedded credentials, bad tokens and wrong paths', () => {
  for (const value of [`https://evil.invalid/auth/v1/verify?token=${token}&type=magiclink`, `${origin}/auth/v1/verify?token=${token}&type=recovery`, `${origin}/auth/v1/verify?token=x&type=magiclink`, `${origin}/other?token=${token}&type=magiclink`, `https://user:pass@exampleproject.supabase.co/auth/v1/verify?token=${token}&type=magiclink`, '123']) assert.throws(() => emailCredential(value, origin));
});
