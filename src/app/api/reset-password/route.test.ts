/**
 * @jest-environment node
 */
import { POST } from './route';
import { clearLoginTries } from '@/lib/loginLimit';
import prisma from '@/lib/prisma';
import { createResetToken } from '@/lib/passwordReset';

jest.mock('@/lib/prisma', () => ({ __esModule: true, default: { user: { findUnique: jest.fn(), update: jest.fn() } } }));
jest.mock('@/lib/loginLimit', () => ({ __esModule: true, clearLoginTries: jest.fn() }));

const findUnique = prisma.user.findUnique as jest.Mock;
const update = prisma.user.update as jest.Mock;
const post = (body: unknown) => POST(new Request('http://x/api/reset-password', { method: 'POST', body: JSON.stringify(body) }));
const user = { id: 'u1', email: 'jo@example.com', hashedPassword: '$2b$10$hash' };

beforeEach(() => { jest.resetAllMocks(); process.env.AUTH_SECRET = 'test-secret'; (clearLoginTries as jest.Mock).mockResolvedValue(undefined); });

describe('/api/reset-password', () => {
  it('sets the new password with a valid link', async () => {
    findUnique.mockResolvedValue(user);
    const res = await post({ token: createResetToken(user), newPassword: 'eightchr' });
    expect(res.status).toBe(200);
    expect(update).toHaveBeenCalledWith({ where: { id: 'u1' }, data: { hashedPassword: expect.stringMatching(/^\$2b\$/) } });
    expect(clearLoginTries).toHaveBeenCalledWith('u1');
  });

  it('still succeeds if the sign-in pause cannot be cleared', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    findUnique.mockResolvedValue(user);
    (clearLoginTries as jest.Mock).mockRejectedValue(new Error('db down'));
    expect((await post({ token: createResetToken(user), newPassword: 'eightchr' })).status).toBe(200);
  });

  it('refuses a link after the password has already changed', async () => {
    const token = createResetToken(user);
    findUnique.mockResolvedValue({ ...user, hashedPassword: '$2b$10$changed' });
    expect((await post({ token, newPassword: 'eightchr' })).status).toBe(400);
    expect(update).not.toHaveBeenCalled();
  });

  it('refuses short passwords and missing tokens, and no longer takes an admin token', async () => {
    findUnique.mockResolvedValue(user);
    expect((await post({ token: createResetToken(user), newPassword: 'short' })).status).toBe(400);
    expect((await post({ email: 'jo@example.com', newPassword: 'eightchr', adminToken: 'x' })).status).toBe(400);
    expect(update).not.toHaveBeenCalled();
  });
});
