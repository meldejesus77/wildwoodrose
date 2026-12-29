/**
 * @jest-environment node
 */
import prisma from '@/lib/prisma';
import { MAX_PER_ACCOUNT_PER_HOUR, MAX_PER_DAY, reserveResetEmail } from './resetEmailLimit';

type Row = { identifier: string; token: string; expires: Date };
type Where = { token?: string; identifier?: string | { startsWith: string }; expires?: { gt?: Date; lte?: Date } };
let rows: Row[] = [];

jest.mock('@/lib/prisma', () => ({
  __esModule: true,
  default: { verificationToken: { create: jest.fn(), count: jest.fn(), deleteMany: jest.fn() } },
}));

const matches = (r: Row, w: Where) =>
  (w.token === undefined || r.token === w.token) &&
  (w.identifier === undefined ||
    (typeof w.identifier === 'string' ? r.identifier === w.identifier : r.identifier.startsWith(w.identifier.startsWith))) &&
  (!w.expires?.gt || r.expires > w.expires.gt) &&
  (!w.expires?.lte || r.expires <= w.expires.lte);

const HOUR = 60 * 60 * 1000;
const T = 1_800_000_000_000;

beforeEach(() => {
  rows = [{ identifier: 'someone-else', token: 'x', expires: new Date(0) }];
  const t = prisma.verificationToken as unknown as Record<string, jest.Mock>;
  t.create.mockImplementation(async ({ data }: { data: Row }) => { rows.push(data); });
  t.count.mockImplementation(async ({ where }: { where: Where }) => rows.filter((r) => matches(r, where)).length);
  t.deleteMany.mockImplementation(async ({ where }: { where: Where }) => { rows = rows.filter((r) => !matches(r, where)); });
});

describe('reserveResetEmail', () => {
  it('allows 3 an hour per account, then again an hour later', async () => {
    for (let i = 0; i < MAX_PER_ACCOUNT_PER_HOUR; i++) expect(await reserveResetEmail('a', T + i)).toBe(true);
    expect(await reserveResetEmail('a', T + 10)).toBe(false);
    expect(await reserveResetEmail('b', T + 10)).toBe(true);
    expect(await reserveResetEmail('a', T + HOUR + 10)).toBe(true);
  });

  it('allows 20 a day for the whole site, then again a day later', async () => {
    for (let i = 0; i < MAX_PER_DAY; i++) expect(await reserveResetEmail(`u${i}`, T)).toBe(true);
    expect(await reserveResetEmail('new', T + 1)).toBe(false);
    expect(await reserveResetEmail('new', T + 24 * HOUR + 1)).toBe(true);
  });

  it('never lets simultaneous requests past the limit', async () => {
    const results = await Promise.all(Array.from({ length: 10 }, () => reserveResetEmail('a', T)));
    expect(results.filter(Boolean).length).toBeLessThanOrEqual(MAX_PER_ACCOUNT_PER_HOUR);
  });

  it('leaves other rows in the table alone', async () => {
    await reserveResetEmail('a', T);
    expect(rows.some((r) => r.identifier === 'someone-else')).toBe(true);
  });
});
