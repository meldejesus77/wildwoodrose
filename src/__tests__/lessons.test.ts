import { getLesson } from '@/lib/lessons'

describe('getLesson quiz parsing', () => {
  const { chunks } = getLesson('search-1')
  const questions = chunks.flatMap((c) => c.questions)

  it('does not treat the "### Quiz" heading as a question', () => {
    expect(questions.some((q) => q.text.startsWith('#'))).toBe(false)
  })

  it('finds only the real questions, numbered in order', () => {
    expect(chunks.map((c) => c.questions.length)).toEqual([2, 2, 2])
    expect(questions.map((q) => q.globalIndex)).toEqual([0, 1, 2, 3, 4, 5])
  })
})
