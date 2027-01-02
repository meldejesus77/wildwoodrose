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

it('numbers chunks onward from one session to the next', () => {
  expect(getLesson('search-1').chunks.map((c) => c.index)).toEqual([1, 2, 3])
  expect(getLesson('search-2').chunks.map((c) => [c.index, c.questions.length])).toEqual([[4, 2], [5, 2], [6, 2]])
})

it('shows text before the first chunk as an intro, without the dashboard password', () => {
  expect(getLesson('search-1').intro).toBe('')
  const { intro } = getLesson('search-2')
  expect(intro).toContain('http://localhost:5601')
  expect(intro).not.toMatch(/LAB_PASSWORD=\w/)
})
