/**
 * @jest-environment node
 */
import { auth } from '@/lib/auth'
import { askClaude } from '@/lib/claude'
import { isDevOwner } from '@/lib/devAccess'
import prisma from '@/lib/prisma'
import { submitChunk } from '@/app/dev/_actions/submitChunk'
import { submitNote } from '@/app/dev/_actions/submitNote'
import { getFeedback } from '@/app/dev/_actions/getFeedback'

jest.mock('next/navigation', () => ({ redirect: (to: string) => { throw new Error(`redirect ${to}`) } }))
jest.mock('@/lib/auth', () => ({ __esModule: true, auth: jest.fn() }))
jest.mock('@/lib/claude', () => ({ __esModule: true, askClaude: jest.fn(), describeClaudeError: () => 'Claude could not reply.' }))
jest.mock('@/lib/prisma', () => ({
  __esModule: true,
  default: {
    lessonSession: { findUnique: jest.fn() },
    lessonAnswer: { count: jest.fn(), createMany: jest.fn(), findFirst: jest.fn(), update: jest.fn() },
    lessonNote: { count: jest.fn(), create: jest.fn() },
  },
}))

const db = prisma as any
const ask = askClaude as jest.Mock
const signIn = (email: string | null) =>
  (auth as unknown as jest.Mock).mockResolvedValue(email ? { user: { id: 'u1', email } } : null)
const chunk1 = (over = {}) => submitChunk({
  sessionId: 's1', chunkIndex: 1, noteText: null, answers: [{ questionIndex: 0, userAnswer: 'scan or map' }], ...over,
})

beforeEach(() => {
  jest.resetAllMocks()
  jest.spyOn(console, 'error').mockImplementation(() => {})
  delete process.env.DEV_EMAILS
  process.env.EXPLORE_EMAILS = 'owner@example.com'
  signIn('owner@example.com')
  db.lessonSession.findUnique.mockResolvedValue({ id: 's1', userId: 'u1', slug: 'search-1', answers: [] })
  db.lessonAnswer.count.mockResolvedValue(0)
  db.lessonNote.count.mockResolvedValue(0)
  ask.mockResolvedValue('{"answers":[{"index":0,"feedback":"Good"}],"noteResponse":null}')
})

describe('who can use /dev', () => {
  it('lets nobody in when no list is set', () => {
    delete process.env.EXPLORE_EMAILS
    expect(isDevOwner('owner@example.com')).toBe(false)
    expect(isDevOwner('')).toBe(false)
  })
  it('uses DEV_EMAILS over EXPLORE_EMAILS', () => {
    process.env.DEV_EMAILS = 'other@example.com'
    expect(isDevOwner('owner@example.com')).toBe(false)
    expect(isDevOwner('other@example.com')).toBe(true)
  })
  it.each([[null, '/login'], ['stranger@example.com', '/dashboard'], ['Owner@example.com', '/dashboard']])(
    'turns %s away from every action that calls Claude', async (email, to) => {
      signIn(email)
      await expect(chunk1()).rejects.toThrow(`redirect ${to}`)
      await expect(submitNote({ sessionId: 's1', noteText: 'why?' })).rejects.toThrow(`redirect ${to}`)
      await expect(getFeedback('s1', 0)).rejects.toThrow(`redirect ${to}`)
      expect(ask).not.toHaveBeenCalled()
    })
})

describe('limits', () => {
  const blocked = async (p: Promise<{ saved: boolean }>) => {
    expect((await p).saved).toBe(false)
    expect(ask).not.toHaveBeenCalled()
  }
  it('stops at the daily limit', async () => {
    db.lessonAnswer.count.mockResolvedValue(60)
    db.lessonNote.count.mockResolvedValue(40)
    await blocked(chunk1())
    await blocked(submitNote({ sessionId: 's1', noteText: 'why?' }))
  })
  it('rejects long text', () => blocked(chunk1({ noteText: 'x'.repeat(4001) })))
  it('rejects a question from another chunk', () => blocked(chunk1({ answers: [{ questionIndex: 4, userAnswer: 'x' }] })))
  it('rejects a repeated question', async () => {
    const a = { questionIndex: 0, userAnswer: 'x' }
    await blocked(chunk1({ answers: [a, a] }))
  })
  it("rejects someone else's lesson session", async () => {
    db.lessonSession.findUnique.mockResolvedValue({ id: 's1', userId: 'u2', slug: 'search-1', answers: [] })
    await blocked(chunk1())
  })
})

describe('feedback', () => {
  it('returns and saves feedback, using the lesson text from the server', async () => {
    const r = await chunk1()
    expect(r).toMatchObject({ saved: true, error: null, answers: [{ questionIndex: 0, feedback: 'Good' }] })
    expect(ask.mock.calls[0][0]).toContain('Chunk 1')
    expect(ask.mock.calls[0][1]).toContain('You have 10,000 articles')
  })
  it('saves the work and says so when Claude fails', async () => {
    ask.mockRejectedValue(new Error('secret detail'))
    const r = await chunk1({ noteText: 'hm' })
    expect(r).toMatchObject({ saved: true, savedNoteText: 'Chunk 1: hm', error: 'Claude could not reply. Your work was saved.' })
    expect(db.lessonAnswer.createMany).toHaveBeenCalled()
    expect(db.lessonNote.create).toHaveBeenCalled()
  })
  it('can ask again for an answer saved without feedback', async () => {
    db.lessonAnswer.findFirst.mockResolvedValue({ id: 'a1', questionText: 'Q', userAnswer: 'A', claudeResponse: null, session: { slug: 'search-1' } })
    ask.mockResolvedValue('Nice')
    expect(await getFeedback('s1', 0)).toEqual({ feedback: 'Nice', error: null })
    expect(db.lessonAnswer.update).toHaveBeenCalledWith({ where: { id: 'a1' }, data: { claudeResponse: 'Nice' } })
  })
})

describe('answering a question again', () => {
  it('is refused by accident, but saved as a new answer when asked for', async () => {
    db.lessonSession.findUnique.mockResolvedValue({ id: 's1', userId: 'u1', slug: 'search-1', answers: [{ questionIndex: 0 }] })
    ask.mockResolvedValue('{"answers":[{"index":0,"verdict":"Got it","feedback":"Nice."}],"noteResponse":null}')
    expect((await chunk1()).saved).toBe(false)
    expect(db.lessonAnswer.createMany).not.toHaveBeenCalled()
    const result = await chunk1({ retry: true })
    expect(result.answers).toEqual([{ questionIndex: 0, feedback: 'Got it. Nice.' }])
    expect(db.lessonAnswer.createMany).toHaveBeenCalledTimes(1)
  })
})
