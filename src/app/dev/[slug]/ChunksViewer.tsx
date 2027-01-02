'use client'

import React from 'react'
import { Text } from '@mantine/core'
import DiagramViewer from './DiagramViewer'

type Segment = { type: 'text'; content: string } | { type: 'diagram'; src: string } | { type: 'code'; src: string }

function splitSegments(content: string): Segment[] {
  const parts = content.split(/(```\w*\n[\s\S]*?\n```)/g)
  return parts.flatMap((part): Segment[] => {
    if (part.startsWith('```diagram\n')) {
      const src = part.replace(/^```diagram\n/, '').replace(/\n```$/, '')
      return [{ type: 'diagram', src }]
    }
    if (part.startsWith('```')) return [{ type: 'code', src: part.replace(/^```\w*\n/, '').replace(/\n```$/, '') }]
    const trimmed = part.trim()
    return trimmed ? [{ type: 'text', content: trimmed }] : []
  })
}

function renderInline(text: string): React.ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[[^\]]+\]\(https?:\/\/[^)\s]+\))/g).map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**'))
      return <strong key={i}>{part.slice(2, -2)}</strong>
    if (part.startsWith('*') && part.endsWith('*'))
      return <em key={i}>{part.slice(1, -1)}</em>
    if (part.startsWith('`') && part.endsWith('`'))
      return <code key={i} style={{ fontSize: '0.8rem', background: 'rgba(0,0,0,0.06)', padding: '1px 4px', borderRadius: 3 }}>{part.slice(1, -1)}</code>
    const link = part.match(/^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/)
    if (link)
      return <a key={i} href={link[2]} target="_blank" rel="noreferrer" style={{ color: '#1971c2', textDecoration: 'underline' }}>{link[1]}</a>
    return part
  })
}

function renderTable(rows: string[][]): React.ReactNode {
  if (rows.length < 2) return null
  const [header, , ...body] = rows
  return (
    <div key="table" style={{ overflowX: 'auto', margin: '8px 0' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
        <thead>
          <tr>
            {header.map((cell, i) => (
              <th key={i} style={{ padding: '6px 10px', borderBottom: '2px solid #dee2e6', textAlign: 'left', fontWeight: 600 }}>
                {renderInline(cell.trim())}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {body.map((row, i) => (
            <tr key={i} style={{ background: i % 2 === 0 ? undefined : 'rgba(0,0,0,0.02)' }}>
              {row.map((cell, j) => (
                <td key={j} style={{ padding: '6px 10px', borderBottom: '1px solid #dee2e6' }}>
                  {renderInline(cell.trim())}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function renderMarkdown(content: string): React.ReactNode {
  const lines = content.split('\n')
  const nodes: React.ReactNode[] = []
  let listItems: React.ReactNode[] = []
  let ordered = false
  let start = 1 // a list can continue after a code block, so keep the number it was written with
  let tableRows: string[][] = []

  function flushList() {
    if (!listItems.length) return
    nodes.push(ordered
      ? <ol key={nodes.length} start={start} style={{ listStyle: 'decimal', paddingLeft: '1.25rem', margin: '4px 0 8px' }}>{listItems}</ol>
      : <ul key={nodes.length} style={{ listStyle: 'disc', paddingLeft: '1.25rem', margin: '4px 0 8px' }}>{listItems}</ul>
    )
    listItems = []
  }

  function flushTable() {
    if (!tableRows.length) return
    nodes.push(<React.Fragment key={nodes.length}>{renderTable(tableRows)}</React.Fragment>)
    tableRows = []
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    const isTableRow = line.trim().startsWith('|') && line.trim().endsWith('|')

    if (isTableRow) {
      flushList()
      const cells = line.trim().slice(1, -1).split('|')
      tableRows.push(cells)
      continue
    }

    flushTable()

    const olMatch = line.match(/^(\d+)\.\s+(.*)/)
    const ulMatch = line.match(/^[-*]\s+(.*)/)
    const nestedUlMatch = line.match(/^ {2,}[-*]\s+(.*)/)
    const h3Match = line.match(/^###\s+(.*)/)
    const h2Match = line.match(/^##\s+(.*)/)
    const blockquoteMatch = line.match(/^>\s?(.*)/)

    if (olMatch) {
      if (!ordered && listItems.length) flushList()
      ordered = true
      if (!listItems.length) start = parseInt(olMatch[1], 10)
      listItems.push(<li key={listItems.length} style={{ fontSize: '0.875rem', marginBottom: 2 }}>{renderInline(olMatch[2])}</li>)
    } else if (nestedUlMatch) {
      // Nested bullet — append as indented sub-item under last list item
      if (!listItems.length) flushList()
      const sub = <li key={`sub-${listItems.length}`} style={{ fontSize: '0.875rem', marginBottom: 2, marginLeft: '1rem', listStyleType: 'circle' }}>{renderInline(nestedUlMatch[1])}</li>
      listItems.push(sub)
    } else if (ulMatch) {
      if (ordered && listItems.length) flushList()
      ordered = false
      listItems.push(<li key={listItems.length} style={{ fontSize: '0.875rem', marginBottom: 2 }}>{renderInline(ulMatch[1])}</li>)
    } else {
      flushList()
      if (h3Match || h2Match) {
        const text = h3Match ? h3Match[1] : h2Match![1]
        nodes.push(<Text key={nodes.length} fw={600} size="sm" mt="xs">{text}</Text>)
      } else if (blockquoteMatch) {
        nodes.push(
          <div key={nodes.length} style={{ borderLeft: '3px solid #74c0fc', paddingLeft: '0.75rem', margin: '6px 0', color: '#495057' }}>
            <Text size="sm">{renderInline(blockquoteMatch[1])}</Text>
          </div>
        )
      } else if (line.trim()) {
        nodes.push(<Text key={nodes.length} size="sm" mb="xs">{renderInline(line)}</Text>)
      }
    }
  }
  flushList()
  flushTable()
  return <>{nodes}</>
}

export function ChunkContent({ content }: { content: string }) {
  return (
    <>
      {splitSegments(content).map((seg, j) => {
        if (seg.type === 'diagram') return <DiagramViewer key={j} src={seg.src} />
        if (seg.type === 'code') {
          return (
            <pre key={j} style={{ fontSize: '0.8rem', lineHeight: 1.5, background: '#f1f3f5', color: '#212529', padding: 12, borderRadius: 6, overflowX: 'auto', margin: '4px 0' }}>
              {seg.src}
            </pre>
          )
        }
        return <div key={j}>{renderMarkdown(seg.content)}</div>
      })}
    </>
  )
}
