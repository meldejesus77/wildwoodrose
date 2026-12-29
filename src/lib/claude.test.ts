/**
 * @jest-environment node
 */
const send = jest.fn()
const create = jest.fn()
const Anthropic = jest.fn(() => ({ messages: { create } }))
jest.mock('server-only', () => ({}), { virtual: true })
jest.mock('@aws-sdk/client-ssm', () => ({ SSMClient: jest.fn(() => ({ send: (c: unknown) => send(c) })), GetParameterCommand: jest.fn((x) => x) }))
jest.mock('@anthropic-ai/sdk', () => ({ __esModule: true, default: function (o: unknown) { return (Anthropic as any)(o) } }))

let claude: typeof import('./claude')
beforeEach(() => {
  jest.resetModules()
  send.mockReset(); create.mockReset(); Anthropic.mockClear()
  create.mockResolvedValue({ content: [{ text: 'hi' }] })
  process.env.ANTHROPIC_API_KEY = 'from-env'
  claude = require('./claude')
})
afterAll(() => { delete process.env.ANTHROPIC_API_KEY })

const failure = async () => { try { await claude.askClaude('s', 'u') } catch (e) { return claude.describeClaudeError(e) } }
const named = (name: string) => Object.assign(new Error('private detail'), { name })

it('uses the stored key, never the env var, and reads it once', async () => {
  send.mockResolvedValue({ Parameter: { Value: 'stored\n' } })
  expect(await claude.askClaude('s', 'u')).toBe('hi')
  await claude.askClaude('s', 'u')
  expect(send).toHaveBeenCalledTimes(1)
  expect(Anthropic).toHaveBeenCalledWith(expect.objectContaining({ apiKey: 'stored' }))
})
it('explains key problems without leaking details', async () => {
  send.mockRejectedValueOnce(named('ParameterNotFound'))
  expect(await failure()).toMatch(/no key has been stored/)
  send.mockRejectedValueOnce(named('AccessDeniedException'))
  expect(await failure()).toBe('The site could not read its Claude key (AccessDeniedException).')
  expect(create).not.toHaveBeenCalled()
})
it('reads the key again after Claude rejects it', async () => {
  send.mockResolvedValue({ Parameter: { Value: 'old' } })
  create.mockRejectedValueOnce(Object.assign(new Error('private detail'), { status: 401 }))
  expect(await failure()).toBe('Claude could not reply (error 401).')
  await claude.askClaude('s', 'u')
  expect(send).toHaveBeenCalledTimes(2)
})
