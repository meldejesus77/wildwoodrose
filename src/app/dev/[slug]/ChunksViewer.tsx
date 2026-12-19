'use client'

import { Accordion, Text } from '@mantine/core'
import ReactMarkdown from 'react-markdown'

type Chunk = {
  index: number
  title: string
  content: string
}

type Props = {
  chunks: Chunk[]
}

export default function ChunksViewer({ chunks }: Props) {
  return (
    <Accordion multiple defaultValue={chunks.map((_, i) => String(i))}>
      {chunks.map((chunk, i) => (
        <Accordion.Item key={i} value={String(i)}>
          <Accordion.Control>
            <Text fw={500}>Chunk {chunk.index} — {chunk.title}</Text>
          </Accordion.Control>
          <Accordion.Panel>
            <ReactMarkdown
              components={{
                p: ({ children }) => <Text size="sm" mb="xs">{children}</Text>,
                strong: ({ children }) => <strong>{children}</strong>,
                ol: ({ children }) => <ol style={{ paddingLeft: '1.25rem', marginTop: 4, marginBottom: 4 }}>{children}</ol>,
                ul: ({ children }) => <ul style={{ paddingLeft: '1.25rem', marginTop: 4, marginBottom: 4 }}>{children}</ul>,
                li: ({ children }) => <li style={{ fontSize: '0.875rem', marginBottom: 2 }}>{children}</li>,
                code: ({ children }) => <code style={{ fontSize: '0.8rem', background: 'var(--mantine-color-gray-1)', padding: '1px 4px', borderRadius: 3 }}>{children}</code>,
              }}
            >
              {chunk.content}
            </ReactMarkdown>
          </Accordion.Panel>
        </Accordion.Item>
      ))}
    </Accordion>
  )
}
