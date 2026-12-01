import crypto from 'crypto';

// Password reset links without a database table.
// A token is "<base64url(userId.expiry)>.<signature>". The signature covers the user's
// current password hash, so a link stops working as soon as the password changes
// (single use) and after RESET_TTL_MS (1 hour).
export const RESET_TTL_MS = 60 * 60 * 1000;

type ResetUser = { id: string; hashedPassword: string | null };

const b64url = (buf: Buffer) => buf.toString('base64url');

function secret() {
  const s = process.env.AUTH_SECRET;
  if (!s) throw new Error('AUTH_SECRET is not set');
  return s;
}

function sign(payload: string, hashedPassword: string) {
  return b64url(crypto.createHmac('sha256', secret()).update(`${payload}.${hashedPassword}`).digest());
}

export function createResetToken(user: ResetUser, now = Date.now()) {
  if (!user.hashedPassword) throw new Error('User has no password');
  const payload = `${user.id}.${now + RESET_TTL_MS}`;
  return `${b64url(Buffer.from(payload))}.${sign(payload, user.hashedPassword)}`;
}

// Reads the user id and expiry from a token without trusting it yet.
export function readResetToken(token: string) {
  const [p, sig] = String(token || '').split('.');
  if (!p || !sig) return null;
  const payload = Buffer.from(p, 'base64url').toString('utf8');
  const i = payload.lastIndexOf('.');
  if (i < 1) return null;
  const userId = payload.slice(0, i);
  const expires = Number(payload.slice(i + 1));
  if (!Number.isFinite(expires)) return null;
  return { userId, expires, payload, sig };
}

// True when the token was made for this user, with their current password, and hasn't expired.
export function verifyResetToken(token: string, user: ResetUser, now = Date.now()) {
  const t = readResetToken(token);
  if (!t || !user.hashedPassword || t.userId !== user.id || t.expires < now) return false;
  const expected = Buffer.from(sign(t.payload, user.hashedPassword));
  const given = Buffer.from(t.sig);
  return expected.length === given.length && crypto.timingSafeEqual(expected, given);
}
