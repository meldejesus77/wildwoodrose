'use client'

console.log('[ChunksViewer] module initialized')

import DiagramViewer from './DiagramViewer'

type Chunk = {
  index: number
  title: string
  content: string
}

type Props = {
  chunks: Chunk[]
}

type Segment = { type: 'text'; content: string } | { type: 'diagram'; src: string }

function splitSegments(content: string): Segment[] {
  const parts = content.split(/(```diagram\n[\s\S]*?\n```)/g)
  return parts.flatMap((part): Segment[] => {
    if (part.startsWith('```diagram\n')) {
      const src = part.replace(/^```diagram\n/, '').replace(/\n```$/, '')
      return [{ type: 'diagram', src }]
    }
    const trimmed = part.trim()
    return trimmed ? [{ type: 'text', content: trimmed }] : []
  })
}

export default function ChunksViewer({ chunks }: Props) {
  console.log('[ChunksViewer] render', chunks.length, 'chunks')
  return (
    <div>
      {chunks.map((chunk, i) => (
        <div key={i} style={{ marginBottom: 16 }}>
          <strong>Chunk {chunk.index} — {chunk.title}</strong>
          <div>
            {splitSegments(chunk.content).map((seg, j) =>
              seg.type === 'diagram' ? (
                <DiagramViewer key={j} src={seg.src} />
              ) : (
                <pre key={j} style={{ fontSize: '0.875rem', whiteSpace: 'pre-wrap' }}>{seg.content}</pre>
              )
            )}
          </div>
        </div>
      ))}
    </div>
  )
}
