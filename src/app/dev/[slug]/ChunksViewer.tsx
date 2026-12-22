'use client'

import { Accordion, Text } from '@mantine/core'
import DiagramViewer from './DiagramViewer'

type Chunk = { index: number; title: string; content: string }
type Props = { chunks: Chunk[] }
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

function renderInline(text: string): React.ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g).map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**'))
      return <strong key={i}>{part.slice(2, -2)}</strong>
    if (part.startsWith('*') && part.endsWith('*'))
      return <em key={i}>{part.slice(1, -1)}</em>
    if (part.startsWith('`') && part.endsWith('`'))
      return <code key={i} style={{ fontSize: '0.8rem', background: 'rgba(0,0,0,0.06)', padding: '1px 4px', borderRadius: 3 }}>{part.slice(1, -1)}</code>
    return part
  })
}

function renderMarkdown(content: string): React.ReactNode {
  const lines = content.split('\n')
  const nodes: React.ReactNode[] = []
  let listItems: React.ReactNode[] = []
  let ordered = false

  function flushList() {
    if (!listItems.length) return
    nodes.push(ordered
      ? <ol key={nodes.length} style={{ paddingLeft: '1.25rem', margin: '4px 0 8px' }}>{listItems}</ol>
      : <ul key={nodes.length} style={{ paddingLeft: '1.25rem', margin: '4px 0 8px' }}>{listItems}</ul>
    )
    listItems = []
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    const olMatch = line.match(/^(\d+)\.\s+(.*)/)
    const ulMatch = line.match(/^[-*]\s+(.*)/)
    const h3Match = line.match(/^###\s+(.*)/)
    const h2Match = line.match(/^##\s+(.*)/)

    if (olMatch) {
      if (!ordered && listItems.length) flushList()
      ordered = true
      listItems.push(<li key={listItems.length} style={{ fontSize: '0.875rem', marginBottom: 2 }}>{renderInline(olMatch[2])}</li>)
    } else if (ulMatch) {
      if (ordered && listItems.length) flushList()
      ordered = false
      listItems.push(<li key={listItems.length} style={{ fontSize: '0.875rem', marginBottom: 2 }}>{renderInline(ulMatch[1])}</li>)
    } else {
      flushList()
      if (h3Match || h2Match) {
        const text = h3Match ? h3Match[1] : h2Match![1]
        nodes.push(<Text key={nodes.length} fw={600} size="sm" mt="xs">{text}</Text>)
      } else if (line.trim()) {
        nodes.push(<Text key={nodes.length} size="sm" mb="xs">{renderInline(line)}</Text>)
      }
    }
  }
  flushList()
  return <>{nodes}</>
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
            {splitSegments(chunk.content).map((seg, j) =>
              seg.type === 'diagram'
                ? <DiagramViewer key={j} src={seg.src} />
                : <div key={j}>{renderMarkdown(seg.content)}</div>
            )}
          </Accordion.Panel>
        </Accordion.Item>
      ))}
    </Accordion>
  )
}
