'use client'

const NODE_H = 36
const NODE_GAP = 64
const MARGIN = 20

// Boxes and the gaps between them grow to fit their text, so no label ends up behind a box.
const nodeWidth = (names: string[]) => Math.max(90, ...names.map((n) => n.length * 7 + 24))
const labelWidth = (label = '') => label.length * 5.5 + 8

type Edge = { from: string; to: string; label?: string }
type Pos = { x: number; y: number }

function parseEdges(src: string): Edge[] {
  return src.trim().split('\n').flatMap(line => {
    const m = line.trim().match(/^(.+?)\s*(?:->|→)\s*(.+?)(?::\s*(.+))?$/)
    if (!m) return []
    return [{ from: m[1].trim(), to: m[2].trim(), label: m[3]?.trim() }]
  })
}

function layoutNodes(edges: Edge[]): { positions: Map<string, Pos>; nodeW: number; width: number; height: number } {
  const inDegree = new Map<string, number>()
  const adj = new Map<string, string[]>()
  const order: string[] = []

  for (const { from, to } of edges) {
    if (!inDegree.has(from)) { inDegree.set(from, 0); order.push(from) }
    if (!inDegree.has(to)) { inDegree.set(to, 0); order.push(to) }
    if (!adj.has(from)) adj.set(from, [])
    adj.get(from)!.push(to)
    inDegree.set(to, (inDegree.get(to) ?? 0) + 1)
  }

  // BFS layering — give each node the max layer depth of its ancestors + 1
  const layer = new Map<string, number>()
  const roots = order.filter(n => inDegree.get(n) === 0)
  roots.forEach(n => layer.set(n, 0))
  const queue = [...roots]
  const visited = new Set<string>()
  while (queue.length) {
    const node = queue.shift()!
    if (visited.has(node)) continue
    visited.add(node)
    const l = layer.get(node)!
    for (const next of adj.get(node) ?? []) {
      const newL = l + 1
      if ((layer.get(next) ?? 0) < newL) {
        layer.set(next, newL)
        queue.push(next)
      }
    }
  }

  const nodeW = nodeWidth(order)
  const layerGap = nodeW + Math.max(48, ...edges.map((e) => labelWidth(e.label) + 24))

  // Group by layer, preserving first-seen order
  const byLayer = new Map<number, string[]>()
  for (const n of order) {
    const l = layer.get(n) ?? 0
    if (!byLayer.has(l)) byLayer.set(l, [])
    byLayer.get(l)!.push(n)
  }

  const maxCount = Math.max(...Array.from(byLayer.values()).map(a => a.length))
  const maxLayerH = (maxCount - 1) * NODE_GAP + NODE_H

  const positions = new Map<string, Pos>()
  for (const [l, nodes] of Array.from(byLayer.entries())) {
    const layerH = (nodes.length - 1) * NODE_GAP + NODE_H
    const offsetY = (maxLayerH - layerH) / 2
    nodes.forEach((n, i) => {
      positions.set(n, {
        x: MARGIN + l * layerGap,
        y: MARGIN + offsetY + i * NODE_GAP,
      })
    })
  }

  const numLayers = Math.max(...Array.from(layer.values())) + 1
  const width = MARGIN + (numLayers - 1) * layerGap + nodeW + MARGIN
  const height = maxLayerH + MARGIN * 2

  return { positions, nodeW, width, height }
}

export default function DiagramViewer({ src }: { src: string }) {
  const edges = parseEdges(src)
  if (!edges.length) return null
  const { positions, nodeW, width, height } = layoutNodes(edges)

  return (
    <div style={{ overflowX: 'auto', margin: '12px 0' }}>
    <svg
      width={width}
      height={height}
      style={{ display: 'block' }}
      viewBox={`0 0 ${width} ${height}`}
    >
      <defs>
        <marker id="arrowhead" markerWidth="8" markerHeight="6" refX="8" refY="3" orient="auto" markerUnits="userSpaceOnUse">
          <polygon points="0 0, 8 3, 0 6" fill="#868e96" />
        </marker>
      </defs>

      {edges.map((edge, i) => {
        const from = positions.get(edge.from)
        const to = positions.get(edge.to)
        if (!from || !to) return null
        const x1 = from.x + nodeW
        const y1 = from.y + NODE_H / 2
        const x2 = to.x - 1
        const y2 = to.y + NODE_H / 2
        const cx = (x1 + x2) / 2
        return (
          <g key={i}>
            <path
              d={`M ${x1} ${y1} C ${cx} ${y1}, ${cx} ${y2}, ${x2} ${y2}`}
              fill="none"
              stroke="#868e96"
              strokeWidth={1.5}
              markerEnd="url(#arrowhead)"
            />
            {edge.label && (() => {
              const lx = cx
              const ly = (y1 + y2) / 2 - 10
              const labelW = labelWidth(edge.label)
              return (
                <g>
                  <rect
                    x={lx - labelW / 2}
                    y={ly - 11}
                    width={labelW}
                    height={14}
                    fill="white"
                    fillOpacity={0.85}
                    rx={2}
                  />
                  <text
                    x={lx}
                    y={ly}
                    textAnchor="middle"
                    fontSize={10}
                    fill="#495057"
                  >
                    {edge.label}
                  </text>
                </g>
              )
            })()}
          </g>
        )
      })}

      {Array.from(positions.entries()).map(([label, pos]) => (
        <g key={label}>
          <rect
            x={pos.x} y={pos.y}
            width={nodeW} height={NODE_H}
            rx={6}
            fill="#e7f5ff"
            stroke="#74c0fc"
            strokeWidth={1.5}
          />
          <text
            x={pos.x + nodeW / 2}
            y={pos.y + NODE_H / 2 + 4}
            textAnchor="middle"
            fontSize={12}
            fill="#1971c2"
            fontWeight={500}
          >
            {label}
          </text>
        </g>
      ))}
    </svg>
    </div>
  )
}
