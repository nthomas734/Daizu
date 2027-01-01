export const AUTH_COOKIE = 'daizu_auth';
export const AUTH_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;
const encoder = new TextEncoder();

async function sessionKey() {
  const secret = process.env.DAIZU_PASSWORD;
  if (!secret) throw new Error('Missing household password');
  return crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, [
    'sign',
    'verify',
  ]);
}
const claim = (expires: string) => encoder.encode('daizu/household/v1/' + expires);
export async function issueSession() {
  const expires = String(Date.now() + AUTH_COOKIE_MAX_AGE * 1000);
  const bytes = await crypto.subtle.sign('HMAC', await sessionKey(), claim(expires));
  return expires + '.' + btoa(String.fromCharCode(...new Uint8Array(bytes)));
}
export async function hasSession(value?: string) {
  if (!value || !/^\d{13}\.[a-zA-Z0-9+/]{43}=$/.test(value)) return false;
  const [expires, mac] = value.split('.');
  return (
    Number(expires) > Date.now() &&
    crypto.subtle.verify(
      'HMAC',
      await sessionKey(),
      Uint8Array.from(atob(mac), (c) => c.charCodeAt(0)),
      claim(expires),
    )
  );
}
