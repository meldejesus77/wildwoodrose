/**
 * @jest-environment node
 */
import { RESET_TTL_MS, createResetToken, readResetToken, verifyResetToken } from './passwordReset';

const user = { id: 'user-1', hashedPassword: '$2b$10$oldhash' };

beforeAll(() => { process.env.AUTH_SECRET = 'test-secret'; });

describe('password reset tokens', () => {
  it('accepts a fresh token for the same user', () => {
    const t = createResetToken(user);
    expect(readResetToken(t)?.userId).toBe('user-1');
    expect(verifyResetToken(t, user)).toBe(true);
  });

  it('expires after an hour', () => {
    const now = Date.now();
    const t = createResetToken(user, now);
    expect(verifyResetToken(t, user, now + RESET_TTL_MS - 1000)).toBe(true);
    expect(verifyResetToken(t, user, now + RESET_TTL_MS + 1000)).toBe(false);
  });

  it('stops working once the password changes (single use)', () => {
    const t = createResetToken(user);
    expect(verifyResetToken(t, { ...user, hashedPassword: '$2b$10$newhash' })).toBe(false);
  });

  it('rejects tampered tokens, other users and other secrets', () => {
    const t = createResetToken(user);
    const [p, sig] = t.split('.');
    const otherPayload = Buffer.from(`user-2.${Date.now() + RESET_TTL_MS}`).toString('base64url');
    expect(verifyResetToken(`${otherPayload}.${sig}`, { id: 'user-2', hashedPassword: user.hashedPassword })).toBe(false);
    expect(verifyResetToken(`${p}.${sig.slice(0, -2)}xx`, user)).toBe(false);
    expect(verifyResetToken(t, { id: 'user-2', hashedPassword: user.hashedPassword })).toBe(false);
    expect(verifyResetToken('garbage', user)).toBe(false);
    process.env.AUTH_SECRET = 'different';
    expect(verifyResetToken(t, user)).toBe(false);
    process.env.AUTH_SECRET = 'test-secret';
  });
});
