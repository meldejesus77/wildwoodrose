'use client'

import { Accordion, Text } from '@mantine/core'

type Chunk = {
  index: number
  title: string
  content: string
}

type Props = {
  chunks: Chunk[]
}

function stripDiagramBlocks(content: string): string {
  return content.replace(/```diagram\n[\s\S]*?\n```/g, '[diagram]').trim()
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
            <Text size="sm" style={{ whiteSpace: 'pre-wrap' }}>{stripDiagramBlocks(chunk.content)}</Text>
          </Accordion.Panel>
        </Accordion.Item>
      ))}
    </Accordion>
  )
}
