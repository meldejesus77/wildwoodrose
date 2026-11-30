/**
 * @jest-environment node
 */
import { GET, PUT } from './route';
import { auth } from '@/lib/auth';
import { getProgress, saveProgress } from '@/lib/josefina';

jest.mock('@/lib/auth', () => ({ __esModule: true, auth: jest.fn() }));
jest.mock('@/lib/josefina', () => ({
  __esModule: true,
  APP_ID: /^[a-z0-9-]{1,40}$/,
  MAX_PROGRESS_BYTES: 512 * 1024,
  getProgress: jest.fn(),
  saveProgress: jest.fn(),
}));

const mockAuth = auth as unknown as jest.Mock;
const mockGet = getProgress as jest.Mock;
const mockSave = saveProgress as jest.Mock;
const params = (app: string) => ({ params: Promise.resolve({ app }) });
const put = (body: string) => new Request('http://x/api/josefina/progress/spelling-bee', { method: 'PUT', body });

beforeEach(() => jest.resetAllMocks());

describe('/api/josefina/progress/[app]', () => {
  it('refuses when not signed in', async () => {
    mockAuth.mockResolvedValue(null);
    expect((await GET(new Request('http://x'), params('spelling-bee'))).status).toBe(401);
    expect((await PUT(put('{"data":{}}'), params('spelling-bee'))).status).toBe(401);
    expect(mockSave).not.toHaveBeenCalled();
  });

  it('rejects unknown app ids', async () => {
    mockAuth.mockResolvedValue({ user: { name: 'Mel' } });
    expect((await GET(new Request('http://x'), params('../etc'))).status).toBe(400);
  });

  it('returns saved progress, or null when there is none', async () => {
    mockAuth.mockResolvedValue({ user: { name: 'Mel' } });
    mockGet.mockResolvedValueOnce(null);
    expect(await (await GET(new Request('http://x'), params('spelling-bee'))).json()).toEqual({ data: null, updatedAt: null });
    mockGet.mockResolvedValueOnce({ data: { honey: 40 }, updatedAt: new Date('2026-11-30T12:00:00Z') });
    const body = await (await GET(new Request('http://x'), params('spelling-bee'))).json();
    expect(body.data).toEqual({ honey: 40 });
  });

  it('saves a progress object', async () => {
    mockAuth.mockResolvedValue({ user: { name: 'Mel' } });
    mockSave.mockResolvedValue(new Date('2026-11-30T12:00:00Z'));
    const res = await PUT(put(JSON.stringify({ data: { honey: 50 } })), params('spelling-bee'));
    expect(res.status).toBe(200);
    expect(mockSave).toHaveBeenCalledWith('spelling-bee', { honey: 50 });
  });

  it('rejects bad bodies', async () => {
    mockAuth.mockResolvedValue({ user: { name: 'Mel' } });
    expect((await PUT(put('not json'), params('spelling-bee'))).status).toBe(400);
    expect((await PUT(put('{"data":[1,2]}'), params('spelling-bee'))).status).toBe(400);
    expect((await PUT(put('{"nope":1}'), params('spelling-bee'))).status).toBe(400);
    expect(mockSave).not.toHaveBeenCalled();
  });
});
