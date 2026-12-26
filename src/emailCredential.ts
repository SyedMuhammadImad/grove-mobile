export function emailCredential(input: string, projectUrl: string): { token: string; type: 'email' } | { token_hash: string; type: 'magiclink' | 'signup' | 'email' } {
  const value = input.trim();
  if (/^\d{6,10}$/.test(value)) return { token: value, type: 'email' };
  try {
    const url = new URL(value), project = new URL(projectUrl), token = url.searchParams.get('token'), type = url.searchParams.get('type');
    if (url.protocol !== 'https:' || url.origin !== project.origin || url.pathname !== '/auth/v1/verify' || url.username || url.password || !token || !/^[A-Za-z0-9_-]{32,160}$/.test(token) || !['magiclink', 'signup', 'email'].includes(type ?? '')) throw new Error();
    return { token_hash: token, type: type as 'magiclink' | 'signup' | 'email' };
  } catch { throw new Error('Paste an unused Grove sign-in link, or enter the numeric code from your email. Links from other apps and password-reset links are not accepted.'); }
}
