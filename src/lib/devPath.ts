import type { LessonChunk } from '@/lib/lessons'
import { splitVerdict } from '@/lib/devVerdict'

// Where the lessons are heading, including ones not written yet. A session with a slug is
// written, and its chunk titles come from the lesson file. Plan new sessions here first, so
// every lesson has a reason to exist.
export type PathSession = { title: string; outcome: string; slug?: string; planned?: string[]; extra?: boolean }

export const SEARCH_PATH: { title: string; goal: string; sessions: PathSession[] } = {
  title: 'Elasticsearch',
  goal: 'Build a working search for a small site, and be able to explain how a large one works.',
  sessions: [
    { title: 'How search works', outcome: 'You can explain what happens between typing a word and seeing results.', slug: 'search-1' },
    {
      title: 'Use it yourself',
      outcome: 'You have Elasticsearch running on your Mac, and you’ve searched your own documents.',
      planned: ['Start Elasticsearch and open its dashboard', 'Save documents and search them', 'See your shards, maps and scores'],
    },
    {
      title: 'Make the results better',
      outcome: 'You can fix a search that returns the wrong thing.',
      planned: ['Describe your fields (mappings)', 'Match plurals, synonyms and half-typed words', 'Boost what matters and filter the rest'],
    },
    {
      title: 'Build it into an app',
      outcome: 'You have a search box in a TypeScript app, fed from a database.',
      planned: ['Search from your own code', 'Copy data in from your database', 'Rebuild without breaking search (aliases)'],
    },
    {
      title: 'Search by meaning',
      outcome: 'You know when word matching isn’t enough, and what to add.',
      planned: ['Find similar meanings with embeddings', 'Combine word and meaning search'],
      extra: true,
    },
  ],
}

type Answer = { questionIndex: number; questionText: string; claudeResponse: string | null }

// A chunk is done when every question has an answer and none was rated "Not yet". Answers to
// an older wording don't count, because the question may have changed.
export function isChunkDone(chunk: LessonChunk, latest: Answer[]): boolean {
  return chunk.questions.length > 0 && chunk.questions.every((q) => {
    const answer = latest.find((a) => a.questionIndex === q.globalIndex && a.questionText === q.text)
    return !!answer && splitVerdict(answer.claudeResponse).verdict !== 'Not yet'
  })
}
