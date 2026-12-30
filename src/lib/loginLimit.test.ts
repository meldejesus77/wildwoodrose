/**
 * @jest-environment node
 */
import bcrypt from 'bcrypt'
import prisma from '@/lib/prisma'
import { clearLoginTries, LOCK_MINUTES, MAX_WRONG_PASSWORDS, reserveLoginTry } from './loginLimit'

type Row = { identifier: string; token: string; expires: Date }
let rows: Row[] = []
const matches = (r: Row, w: any) =>
  (w.token === undefined || r.token === w.token) &&
  (w.identifier === undefined || (typeof w.identifier === 'string' ? r.identifier === w.identifier : r.identifier.startsWith(w.identifier.startsWith))) &&
  (!w.expires?.gt || r.expires > w.expires.gt) && (!w.expires?.lte || r.expires <= w.expires.lte)

let config: any
jest.mock('next-auth', () => ({ __esModule: true, default: (c: unknown) => { config = c; return {} } }))
jest.mock('next-auth/providers/credentials', () => ({ __esModule: true, default: (c: unknown) => c }))
jest.mock('@/lib/prisma', () => ({
  __esModule: true,
  default: { user: { findUnique: jest.fn() }, verificationToken: { create: jest.fn(), count: jest.fn(), deleteMany: jest.fn() } },
}))

const T = 1_800_000_000_000
const db = prisma as any
beforeEach(() => {
  rows = [{ identifier: 'reset-email:a', token: 'keep', expires: new Date(T + 1e12) }]
  db.verificationToken.create.mockImplementation(async ({ data }: any) => { rows.push(data) })
  db.verificationToken.count.mockImplementation(async ({ where }: any) => rows.filter((r) => matches(r, where)).length)
  db.verificationToken.deleteMany.mockImplementation(async ({ where }: any) => { rows = rows.filter((r) => !matches(r, where)) })
})

it('refuses the 11th try for that account only, until 15 minutes pass', async () => {
  for (let i = 0; i < MAX_WRONG_PASSWORDS; i++) expect(await reserveLoginTry('a', T)).toBe(true)
  expect(await reserveLoginTry('a', T + 60_000)).toBe(false)
  expect(await reserveLoginTry('b', T)).toBe(true)
  // The refused try didn't make the wait longer.
  expect(await reserveLoginTry('a', T + LOCK_MINUTES * 60_000)).toBe(true)
})

it('never lets simultaneous guesses past the limit', async () => {
  const results = await Promise.all(Array.from({ length: 30 }, () => reserveLoginTry('a', T)))
  expect(results.filter(Boolean).length).toBeLessThanOrEqual(MAX_WRONG_PASSWORDS)
})

it('clears one account and leaves other rows alone', async () => {
  for (let i = 0; i < 11; i++) await reserveLoginTry('a', T)
  await reserveLoginTry('b', T)
  await clearLoginTries('a')
  expect(await reserveLoginTry('a', T)).toBe(true)
  expect(rows.map((r) => r.identifier).sort()).toEqual(['login-try:a', 'login-try:b', 'reset-email:a'])
})

it('is used by the real sign-in: the right password clears tries, but is refused once locked', async () => {
  require('./auth')
  const authorize = config.providers[0].authorize
  db.user.findUnique.mockResolvedValue({ id: 'a', name: 'Mel', email: 'mel@example.com', hashedPassword: await bcrypt.hash('right-one', 4) })
  const attempt = (password: string) => authorize({ email: 'mel@example.com', password })
  for (let i = 0; i < 9; i++) expect(await attempt('wrong')).toBeNull()
  expect(await attempt('right-one')).toMatchObject({ id: 'a' })
  for (let i = 0; i < 10; i++) expect(await attempt('wrong')).toBeNull()
  expect(await attempt('right-one')).toBeNull()
  await clearLoginTries('a')
  expect(await attempt('right-one')).toMatchObject({ id: 'a' })
})
