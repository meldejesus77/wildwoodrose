import { SEARCH_PATH, isChunkDone } from '@/lib/devPath'
import { latestAnswers, splitVerdict, withVerdict } from '@/lib/devVerdict'
import { getAllLessons, getLesson } from '@/lib/lessons'

const at = (n: number) => new Date(2026, 0, n)
const answer = (questionIndex: number, claudeResponse: string | null, questionText = getLesson('search-1').chunks[0].questions[questionIndex].text) =>
  ({ questionIndex, questionText, claudeResponse })

it('reads a verdict from feedback, and leaves older feedback alone', () => {
  expect(splitVerdict('Partly. You missed the map.')).toEqual({ verdict: 'Partly', text: 'You missed the map.' })
  expect(splitVerdict('**Got it.** Nice.')).toEqual({ verdict: 'Got it', text: 'Nice.' })
  expect(splitVerdict('Good answer.')).toEqual({ verdict: null, text: 'Good answer.' })
  expect(splitVerdict(null)).toEqual({ verdict: null, text: '' })
})

it('adds only known verdicts, once', () => {
  expect(withVerdict('got it', 'Nice.')).toBe('Got it. Nice.')
  expect(withVerdict('Not yet', 'Not yet. Try again.')).toBe('Not yet. Try again.')
  expect(withVerdict(undefined, 'Nice.')).toBe('Nice.')
})

it('counts only the newest answer to each question', () => {
  const rows = [{ questionIndex: 1, createdAt: at(1), n: 'b' }, { questionIndex: 0, createdAt: at(3), n: 'new' }, { questionIndex: 0, createdAt: at(2), n: 'old' }]
  expect(latestAnswers(rows).map((r) => r.n)).toEqual(['new', 'b'])
})

it('checks a chunk off only when every question is answered and none is "Not yet"', () => {
  const chunk = getLesson('search-1').chunks[0]
  expect(isChunkDone(chunk, [])).toBe(false)
  expect(isChunkDone(chunk, [answer(0, 'Got it. Yes.')])).toBe(false)
  expect(isChunkDone(chunk, [answer(0, 'Got it. Yes.'), answer(1, 'Not yet. Hmm.')])).toBe(false)
  expect(isChunkDone(chunk, [answer(0, 'Partly. Yes.'), answer(1, null)])).toBe(true)
  expect(isChunkDone(chunk, [answer(0, 'Got it. Yes.'), answer(1, 'Got it. Yes.', 'An older wording')])).toBe(false)
})

it('has every written lesson on the path', () => {
  expect(SEARCH_PATH.sessions.map((s) => s.slug).filter(Boolean).sort()).toEqual(getAllLessons().map((l) => l.slug).sort())
})
