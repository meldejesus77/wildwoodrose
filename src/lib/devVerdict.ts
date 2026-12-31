// Quiz feedback starts with one of these, so a result can be shown and counted without
// a separate database column.
export const VERDICTS = ['Got it', 'Partly', 'Not yet'] as const
export type Verdict = (typeof VERDICTS)[number]

const PATTERN = /^\W*(got it|partly|not yet)\b\W*/i

// Feedback saved before verdicts existed has none, and returns null.
export function splitVerdict(feedback: string | null | undefined): { verdict: Verdict | null; text: string } {
  const match = (feedback ?? '').match(PATTERN)
  if (!match) return { verdict: null, text: feedback ?? '' }
  return {
    verdict: VERDICTS.find((v) => v.toLowerCase() === match[1].toLowerCase())!,
    text: feedback!.slice(match[0].length),
  }
}

export function withVerdict(verdict: unknown, feedback: string): string {
  const known = VERDICTS.find((v) => v.toLowerCase() === String(verdict).toLowerCase())
  return known ? `${known}. ${splitVerdict(feedback).text}` : feedback
}

// A question can be answered more than once; the newest answer counts.
export function latestAnswers<T extends { questionIndex: number; createdAt: Date }>(answers: T[]): T[] {
  const latest = new Map<number, T>()
  for (const a of answers) {
    const seen = latest.get(a.questionIndex)
    if (!seen || a.createdAt > seen.createdAt) latest.set(a.questionIndex, a)
  }
  return Array.from(latest.values()).sort((a, b) => a.questionIndex - b.questionIndex)
}
