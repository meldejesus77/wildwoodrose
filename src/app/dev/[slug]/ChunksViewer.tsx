'use client'

console.log('[ChunksViewer] module initialized')

import { Accordion, Text } from '@mantine/core'
import ReactMarkdown from 'react-markdown'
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
  return null as any // DEBUG: bypassing Accordion/ReactMarkdown to test Suspense source
  return (
    <Accordion multiple defaultValue={chunks.map((_, i) => String(i))}>
      {chunks.map((chunk, i) => (
        <Accordion.Item key={i} value={String(i)}>
          <Accordion.Control>
            <Text fw={500}>Chunk {chunk.index} — {chunk.title}</Text>
          </Accordion.Control>
          <Accordion.Panel>
            {splitSegments(chunk.content).map((seg, j) =>
              seg.type === 'diagram' ? (
                <DiagramViewer key={j} src={seg.src} />
              ) : (
                <ReactMarkdown
                  key={j}
                  components={{
                    p: ({ children }) => <Text size="sm" mb="xs">{children}</Text>,
                    ol: ({ children }) => <ol style={{ paddingLeft: '1.25rem', marginTop: 4, marginBottom: 8 }}>{children}</ol>,
                    ul: ({ children }) => <ul style={{ paddingLeft: '1.25rem', marginTop: 4, marginBottom: 8 }}>{children}</ul>,
                    li: ({ children }) => <li style={{ fontSize: '0.875rem', marginBottom: 2 }}>{children}</li>,
                    code: ({ children }) => <code style={{ fontSize: '0.8rem', background: 'rgba(0,0,0,0.06)', padding: '1px 4px', borderRadius: 3 }}>{children}</code>,
                  }}
                >
                  {seg.content}
                </ReactMarkdown>
              )
            )}
          </Accordion.Panel>
        </Accordion.Item>
      ))}
    </Accordion>
  )
}
