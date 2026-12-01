/**
 * @jest-environment node
 */
import { POST } from './route';
import prisma from '@/lib/prisma';
import { mailConfigured, sendMail } from '@/lib/mailer';
import { verifyResetToken } from '@/lib/passwordReset';

jest.mock('@/lib/prisma', () => ({ __esModule: true, default: { user: { findUnique: jest.fn() } } }));
jest.mock('@/lib/mailer', () => ({ __esModule: true, mailConfigured: jest.fn(), sendMail: jest.fn() }));

const findUnique = prisma.user.findUnique as jest.Mock;
const configured = mailConfigured as jest.Mock;
const send = sendMail as jest.Mock;
const post = (body: unknown) => POST(new Request('http://evil.example/api/forgot-password', { method: 'POST', body: JSON.stringify(body) }));
const user = { id: 'u1', name: 'Jo', email: 'jo@example.com', hashedPassword: '$2b$10$hash' };

beforeEach(() => {
  jest.resetAllMocks();
  process.env.AUTH_SECRET = 'test-secret';
  delete process.env.APP_URL;
  configured.mockReturnValue(true);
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

  it('says so when email is not set up', async () => {
    configured.mockReturnValue(false);
    expect((await post({ email: 'jo@example.com' })).status).toBe(503);
  });

  it('rejects a bad email', async () => {
    expect((await post({ email: 'nope' })).status).toBe(400);
  });
});
