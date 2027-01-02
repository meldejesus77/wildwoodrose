import fs from 'fs'
import path from 'path'
import matter from 'gray-matter'

const LESSONS_DIR = path.join(process.cwd(), 'src/app/dev/lessons')

export type LessonMeta = {
  slug: string
  title: string
  topic: string
  order: number
  chunks: number
  source: string
}

export type ChunkQuestion = {
  globalIndex: number
  text: string
}

export type LessonChunk = {
  index: number
  title: string
  content: string
  questions: ChunkQuestion[]
}

export type ParsedLesson = {
  meta: LessonMeta
  intro: string // text before the first chunk, shown in a box at the top of the page
  chunks: LessonChunk[]
  raw: string
}

export function getLessonSlugs(): string[] {
  if (!fs.existsSync(LESSONS_DIR)) return []
  return fs
    .readdirSync(LESSONS_DIR)
    .filter((f) => f.endsWith('.md') && f !== 'STYLE.md')
    .map((f) => f.replace(/\.md$/, ''))
}

function parseQuestions(body: string, startIndex: number): { questions: ChunkQuestion[]; nextIndex: number } {
  const questions: ChunkQuestion[] = []
  let idx = startIndex
  // Anything before the first **Qn.** marker is the "### Quiz" heading, not a question
  const parts = body.split(/\*\*Q\d+\.\*\*/).slice(1)
  for (const q of parts) {
    const stripped = q.replace(/<details>[\s\S]*?<\/details>/gi, '').trim()
    if (stripped) questions.push({ globalIndex: idx++, text: stripped })
  }
  return { questions, nextIndex: idx }
}

export function getLesson(slug: string): ParsedLesson {
  if (!getLessonSlugs().includes(slug)) throw new Error('Lesson not found')
  const filePath = path.join(LESSONS_DIR, `${slug}.md`)
  const raw = fs.readFileSync(filePath, 'utf-8')
  const { data, content } = matter(raw)

  const meta: LessonMeta = {
    slug,
    title: data.title ?? slug,
    topic: data.topic ?? '',
    order: data.order ?? 0,
    chunks: data.chunks ?? 0,
    source: data.source ?? '',
  }

  // Split on ## Chunk N — boundaries
  const parts = content.split(/(?=^## Chunk \d+ —)/m).filter(Boolean)
  const intro = parts[0]?.startsWith('## Chunk') ? '' : (parts[0] ?? '').trim()
  const chunks: LessonChunk[] = []
  let globalQuestionIndex = 0

  for (const part of parts) {
    const lines = part.trim().split('\n')
    const header = lines[0]
    const titleMatch = header.match(/^## Chunk (\d+) — (.+)$/)
    if (!titleMatch) continue

    const body = lines.slice(1).join('\n').trim()

    // Split off ### Quiz sub-section if present
    const quizSplit = body.search(/^### Quiz/m)
    const chunkContent = quizSplit >= 0 ? body.slice(0, quizSplit).trim() : body
    const quizBody = quizSplit >= 0 ? body.slice(quizSplit) : ''

    const { questions, nextIndex } = parseQuestions(quizBody, globalQuestionIndex)
    globalQuestionIndex = nextIndex

    chunks.push({
      index: parseInt(titleMatch[1], 10),
      title: titleMatch[2].trim(),
      content: chunkContent,
      questions,
    })
  }

  return { meta, intro, chunks, raw }
}

export function getAllLessons(): LessonMeta[] {
  return getLessonSlugs()
    .map((slug) => {
      try {
        return getLesson(slug).meta
      } catch {
        return null
      }
    })
    .filter((m): m is LessonMeta => m !== null)
    .sort((a, b) => a.order - b.order)
}
