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

export type LessonChunk = {
  index: number
  title: string
  content: string
}

export type ParsedLesson = {
  meta: LessonMeta
  chunks: LessonChunk[]
  questions: string[]
  raw: string
}

export function getLessonSlugs(): string[] {
  if (!fs.existsSync(LESSONS_DIR)) return []
  return fs
    .readdirSync(LESSONS_DIR)
    .filter((f) => f.endsWith('.md'))
    .map((f) => f.replace(/\.md$/, ''))
}

export function getLesson(slug: string): ParsedLesson {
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

  // Strip everything from ## Quiz onward before parsing chunks
  const quizStart = content.search(/^## Quiz/m)
  const chunkContent = quizStart >= 0 ? content.slice(0, quizStart) : content

  // Parse ## Chunk N — Title blocks
  const chunkRegex = /^## Chunk \d+ —[^\n]*/m
  const parts = chunkContent.split(/(?=^## Chunk \d+ —)/m).filter(Boolean)
  const chunks: LessonChunk[] = []

  for (const part of parts) {
    const lines = part.trim().split('\n')
    const header = lines[0]
    if (!chunkRegex.test(header)) continue
    const titleMatch = header.match(/^## Chunk (\d+) — (.+)$/)
    if (!titleMatch) continue
    chunks.push({
      index: parseInt(titleMatch[1], 10),
      title: titleMatch[2].trim(),
      content: lines.slice(1).join('\n').trim(),
    })
  }

  // Parse ## Quiz block → individual questions (strip <details> answer hints)
  const quizMatch = content.match(/## Quiz([\s\S]*)/)
  const questions: string[] = []
  if (quizMatch) {
    const quizBody = quizMatch[1]
    const qParts = quizBody.split(/\*\*Q\d+\.\*\*/).filter((s) => s.trim())
    for (const q of qParts) {
      const stripped = q.replace(/<details>[\s\S]*?<\/details>/gi, '').trim()
      questions.push(stripped)
    }
  }

  return { meta, chunks, questions, raw }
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
