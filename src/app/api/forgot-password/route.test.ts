/**
 * @jest-environment node
 */
import { POST } from './route';
import prisma from '@/lib/prisma';
import { sendMail } from '@/lib/mailer';
import { reserveResetEmail } from '@/lib/resetEmailLimit';
import { verifyResetToken } from '@/lib/passwordReset';

jest.mock('@/lib/prisma', () => ({ __esModule: true, default: { user: { findUnique: jest.fn() } } }));
jest.mock('@/lib/mailer', () => ({ __esModule: true, sendMail: jest.fn() }));
jest.mock('@/lib/resetEmailLimit', () => ({ __esModule: true, MAX_PER_ACCOUNT_PER_HOUR: 3, reserveResetEmail: jest.fn() }));

const findUnique = prisma.user.findUnique as jest.Mock;
const reserve = reserveResetEmail as jest.Mock;
const send = sendMail as jest.Mock;
const post = (body: unknown) => POST(new Request('http://evil.example/api/forgot-password', { method: 'POST', body: JSON.stringify(body) }));
const user = { id: 'u1', name: 'Jo', email: 'jo@example.com', hashedPassword: '$2b$10$hash' };

beforeEach(() => {
  jest.resetAllMocks();
  process.env.AUTH_SECRET = 'test-secret';
  delete process.env.APP_URL;
  reserve.mockResolvedValue(true);
});

describe('/api/forgot-password', () => {
  it('emails a working link on the real site for a known account', async () => {
    findUnique.mockResolvedValue(user);
    const res = await post({ email: ' jo@example.com ' });
    expect(res.status).toBe(200);
    expect(findUnique).toHaveBeenCalledWith({ where: { email: 'jo@example.com' } });
    const [to, , text] = send.mock.calls[0];
    expect(to).toBe('jo@example.com');
    const link = text.match(/https:\/\/wildwoodrose\.org\/reset-password\?token=(\S+)/);
    expect(link).not.toBeNull();
    expect(verifyResetToken(decodeURIComponent(link[1]), user)).toBe(true);
  });

  it('gives the same answer for unknown emails and sends nothing', async () => {
    findUnique.mockResolvedValue(null);
    findUnique.mockResolvedValueOnce(user);
    const known = await (await post({ email: 'jo@example.com' })).json();
    const unknown = await (await post({ email: 'nobody@example.com' })).json();
    expect(unknown).toEqual(known);
    expect(send).toHaveBeenCalledTimes(1);
  });

  it('sends nothing past the limit, and gives the same answer', async () => {
    findUnique.mockResolvedValue(user);
    const sent = await (await post({ email: 'jo@example.com' })).json();
    reserve.mockResolvedValue(false);
    const limited = await post({ email: 'jo@example.com' });
    expect(limited.status).toBe(200);
    expect(await limited.json()).toEqual(sent);
    expect(send).toHaveBeenCalledTimes(1);
  });

  it('sends nothing when the limit cannot be checked', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    findUnique.mockResolvedValue(user);
    reserve.mockRejectedValue(new Error('db down'));
    expect((await post({ email: 'jo@example.com' })).status).toBe(500);
    expect(send).not.toHaveBeenCalled();
  });

  it('rejects a bad email', async () => {
    expect((await post({ email: 'nope' })).status).toBe(400);
  });
});
