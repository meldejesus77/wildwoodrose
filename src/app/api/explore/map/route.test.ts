/**
 * @jest-environment node
 */
import { GET, PUT } from './route';
import { auth } from '@/lib/auth';
import { getMap, getVersion, patchMap, putMap } from '@/lib/explore';

jest.mock('@/lib/auth', () => ({ __esModule: true, auth: jest.fn() }));
jest.mock('@/lib/explore', () => ({
  __esModule: true,
  getMap: jest.fn(),
  getVersion: jest.fn(),
  patchMap: jest.fn(),
  putMap: jest.fn(),
}));

const mockAuth = auth as unknown as jest.Mock;
const mockGetMap = getMap as jest.Mock;
const mockGetVersion = getVersion as jest.Mock;
const mockPatch = patchMap as jest.Mock;
const mockPut = putMap as jest.Mock;

const URL_ = 'http://x/api/explore/map';
const put = (body: unknown) => PUT(new Request(URL_, { method: 'PUT', body: typeof body === 'string' ? body : JSON.stringify(body) }));
const map = { v: 2, names: ['A', 'B'], nodes: { ether: { id: 'ether', parent: null, label: 'Ether' } } };
const signedIn = (email = 'a@example.com') => mockAuth.mockResolvedValue({ user: { id: 'u-1', name: 'Ann Example', email } });
const me = { id: 'u-1', name: 'Ann' };

beforeEach(() => {
  jest.resetAllMocks();
  delete process.env.EXPLORE_EMAILS;
});

describe('/api/explore/map access', () => {
  it('needs a signed-in user', async () => {
    mockAuth.mockResolvedValue(null);
    expect((await GET(new Request(URL_))).status).toBe(401);
    expect((await put({ patch: {} })).status).toBe(401);
    expect(mockGetMap).not.toHaveBeenCalled();
  });

  it('only lets EXPLORE_EMAILS in when it is set', async () => {
    process.env.EXPLORE_EMAILS = 'A@example.com, b@example.com';
    mockGetMap.mockResolvedValue(null);
    signedIn('stranger@example.com');
    expect((await GET(new Request(URL_))).status).toBe(403);
    signedIn('a@example.com');
    expect((await GET(new Request(URL_))).status).toBe(200);
  });
});

describe('GET /api/explore/map', () => {
  it('returns null and version 0 when there is no map yet', async () => {
    signedIn();
    mockGetMap.mockResolvedValue(null);
    expect(await (await GET(new Request(URL_))).json()).toEqual({ data: null, version: 0, updatedAt: null, me });
  });

  it('says unchanged when the version matches ?since', async () => {
    signedIn();
    mockGetVersion.mockResolvedValue(7);
    expect(await (await GET(new Request(URL_ + '?since=7'))).json()).toEqual({ unchanged: true, version: 7, me });
    expect(mockGetMap).not.toHaveBeenCalled();
  });

  it('returns the whole map when there is something new', async () => {
    signedIn();
    mockGetVersion.mockResolvedValue(8);
    mockGetMap.mockResolvedValue({ data: map, version: 8, updatedAt: new Date('2026-12-06T12:00:00Z') });
    const body = await (await GET(new Request(URL_ + '?since=7'))).json();
    expect(body.version).toBe(8);
    expect(body.data).toEqual(map);
  });
});

describe('PUT /api/explore/map', () => {
  beforeEach(() => signedIn());

  it('applies a patch', async () => {
    mockPatch.mockResolvedValue(3);
    const patch = { nodes: { u1: { id: 'u1', parent: 'air', label: 'Opera' }, s9: null } };
    const res = await put({ patch });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, version: 3 });
    expect(mockPatch).toHaveBeenCalledWith(patch, me);
  });

  it('refuses a patch when there is no map yet', async () => {
    mockPatch.mockResolvedValue(null);
    expect((await put({ patch: { nodes: {} } })).status).toBe(409);
  });

  it('refuses bad patches', async () => {
    expect((await put({ patch: { nodes: { u1: { id: 'other', parent: 'air', label: 'x' } } } })).status).toBe(400);
    expect((await put({ patch: { nodes: { air: null } } })).status).toBe(400);
    expect((await put({ patch: { names: ['only one'] } })).status).toBe(400);
    expect((await put('not json')).status).toBe(400);
    expect(mockPatch).not.toHaveBeenCalled();
  });

  it('seeds a new map only if none exists', async () => {
    mockPut.mockResolvedValueOnce(1);
    expect((await put({ seed: map })).status).toBe(200);
    expect(mockPut).toHaveBeenLastCalledWith(map, { onlyIfEmpty: true });
    mockPut.mockResolvedValueOnce(null);
    expect((await put({ seed: map })).status).toBe(409);
  });

  it('replaces the whole map on import', async () => {
    mockPut.mockResolvedValue(5);
    expect(await (await put({ replace: map })).json()).toEqual({ ok: true, version: 5 });
    expect(mockPut).toHaveBeenCalledWith(map, { onlyIfEmpty: false });
  });

  it('refuses an import without the Ether topic', async () => {
    expect((await put({ replace: { names: ['A', 'B'], nodes: {} } })).status).toBe(400);
    expect(mockPut).not.toHaveBeenCalled();
  });
});
