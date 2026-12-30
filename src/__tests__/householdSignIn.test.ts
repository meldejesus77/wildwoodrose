/**
 * @jest-environment node
 */
import { generateKeyPairSync, verify } from 'crypto'

const { publicKey, privateKey } = generateKeyPairSync('ed25519')
const send = jest.fn()
jest.mock('server-only', () => ({}), { virtual: true })
jest.mock('@aws-sdk/client-ssm', () => ({ SSMClient: jest.fn(() => ({ send: (c: unknown) => send(c) })), GetParameterCommand: jest.fn((x) => x) }))
jest.mock('@/lib/auth', () => ({ __esModule: true, auth: jest.fn(), signOut: jest.fn() }))

let enter: typeof import('@/app/api/household/enter/route').GET
let leave: typeof import('@/app/api/sign-out/route').POST
let authMock: { auth: jest.Mock; signOut: jest.Mock }

const SITE = 'https://wildwoodrose.org'
const HOUSEHOLD = 'https://household.wildwoodrose.org'
const as = (email: string | null) => authMock.auth.mockResolvedValue(email === null ? null : { user: { id: 'u1', email } })
const go = (next?: string) => enter(new Request(`http://internal/api/household/enter${next === undefined ? '' : `?next=${encodeURIComponent(next)}`}`))
const cookie = (res: Response, name: string) => res.headers.getSetCookie().find((c) => c.startsWith(`${name}=`))

beforeEach(() => {
  jest.resetModules()
  send.mockReset().mockResolvedValue({ Parameter: { Value: privateKey.export({ type: 'pkcs8', format: 'pem' }) } })
  delete process.env.APP_URL
  process.env.HOUSEHOLD_EMAILS = 'mel@example.com, kathy@example.com'
  authMock = require('@/lib/auth')
  enter = require('@/app/api/household/enter/route').GET
  leave = require('@/app/api/sign-out/route').POST
  as('mel@example.com')
})

describe('/api/household/enter', () => {
  it('gives a listed person a signed 12-hour cookie and sends them on', async () => {
    const res = await go('/tasks?week=2')
    expect(res.headers.get('location')).toBe(`${HOUSEHOLD}/tasks?week=2`)
    const set = cookie(res, 'hh_session')!
    for (const part of ['HttpOnly', 'Secure', 'SameSite=lax', 'Domain=.wildwoodrose.org', 'Max-Age=43200']) expect(set).toContain(part)
    const [details, signature] = set.split(';')[0].slice('hh_session='.length).split('.')
    expect(verify(null, Buffer.from(details), publicKey, Buffer.from(signature, 'base64url'))).toBe(true)
    const said = JSON.parse(Buffer.from(details, 'base64url').toString())
    expect(said).toMatchObject({ v: 1, email: 'mel@example.com' })
    expect(said.exp - said.iat).toBe(12 * 60 * 60)
    expect(Math.abs(said.iat - Date.now() / 1000)).toBeLessThan(5)
  })

  it('asks for a sign-in first, then comes back to the same page', async () => {
    as(null)
    const login = new URL((await go('/tasks?week=2')).headers.get('location')!)
    expect(login.origin + login.pathname).toBe(`${SITE}/login`)
    const back = new URL(login.searchParams.get('callbackUrl')!, SITE)
    expect(back.pathname).toBe('/api/household/enter')
    expect(back.searchParams.get('next')).toBe('/tasks?week=2')
  })

  it.each(['stranger@example.com', 'Mel@example.com'])('stops %s with a page, not a redirect', async (email) => {
    as(email)
    const res = await go('/tasks')
    expect(res.status).toBe(403)
    expect(res.headers.get('location')).toBeNull()
    expect(cookie(res, 'hh_session')).toMatch(/^hh_session=;/)
    expect(send).not.toHaveBeenCalled()
  })

  it.each([undefined, '', ' , '])('lets nobody in when the list is %p', async (list) => {
    if (list === undefined) delete process.env.HOUSEHOLD_EMAILS
    else process.env.HOUSEHOLD_EMAILS = list
    expect((await go('/')).status).toBe(403)
    as('')
    expect((await go('/')).status).toBe(403)
  })

  it.each([
    'https://evil.example/x', '//evil.example/x', '/\\evil.example/x', 'http://household.wildwoodrose.org/x', 'javascript:alert(1)',
    'https://household.wildwoodrose.org.evil.example/', 'https://household.wildwoodrose.org@evil.example/', 'https://a:b@household.wildwoodrose.org/', 'http://[bad',
  ])('never sends anyone to %s', async (next) => {
    expect((await go(next)).headers.get('location')).toBe(`${HOUSEHOLD}/`)
  })

  it('gives no cookie and no details when the key cannot be read', async () => {
    const log = jest.spyOn(console, 'error').mockImplementation(() => {})
    send.mockRejectedValue(new Error('private detail'))
    const res = await go('/')
    expect(res.status).toBe(503)
    expect(cookie(res, 'hh_session')).toBeUndefined()
    expect((await res.text()) + JSON.stringify(log.mock.calls)).not.toContain('private detail')
    log.mockRestore()
  })
})

describe('/api/sign-out', () => {
  const post = (origin?: string) => leave(new Request('http://internal/api/sign-out', { method: 'POST', headers: origin ? { origin } : {} }))

  it.each([SITE, HOUSEHOLD])('signs out of both sites when asked from %s', async (origin) => {
    const res = await post(origin)
    expect(authMock.signOut).toHaveBeenCalledWith({ redirect: false })
    expect(res.status).toBe(303)
    expect(res.headers.get('location')).toBe(`${SITE}/login`)
    for (const name of ['hh_session', 'hh_auth']) {
      expect(cookie(res, name)).toContain('Domain=.wildwoodrose.org')
      expect(cookie(res, name)).toContain('Expires=Thu, 01 Jan 1970')
    }
  })

  it.each(['https://evil.example', 'null', undefined])('refuses %s', async (origin) => {
    expect((await post(origin)).status).toBe(403)
    expect(authMock.signOut).not.toHaveBeenCalled()
  })
})
