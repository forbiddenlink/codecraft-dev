import type { GameStructureNode } from '@/utils/htmlParser'

// The docket's section drawing: the learner's DOM as an architectural cross-section. Each element
// is a room, nested tags are nested rooms. It reads the same parsed tree the 3D colony renders
// (parseHtmlToStructure), so there is one parser and two views. It is read-only and never touches
// challenge validation.

const MAX_ROOMS = 12
const WIDTH = 288
const LABEL_H = 20
const PAD = 6
const INDENT = 10

interface Room {
  tag: string
  depth: number
  x: number
  y: number
  w: number
  h: number
  ghost: boolean
}

function layout(
  node: GameStructureNode,
  depth: number,
  y: number,
  budget: { left: number },
  out: Room[]
): number {
  if (budget.left <= 0) return 0
  budget.left -= 1
  const x = 4 + depth * INDENT
  const w = WIDTH - 8 - depth * INDENT * 2
  const slot = out.length
  out.push({ tag: node.elementType, depth, x, y, w, h: LABEL_H, ghost: false })
  let cursor = y + LABEL_H
  for (const child of node.children ?? []) {
    const used = layout(child, depth + 1, cursor, budget, out)
    cursor += used
  }
  const h = cursor - y + (cursor > y + LABEL_H ? PAD : 0)
  out[slot].h = h
  return h + 3
}

function ghostLayout(tags: string[]): Room[] {
  return tags.slice(0, 3).map((tag, depth) => ({
    tag,
    depth,
    x: 4 + depth * INDENT,
    y: 0,
    w: WIDTH - 8 - depth * INDENT * 2,
    h: 0,
    ghost: true,
  }))
}

export function SectionDrawing({
  nodes,
  ghostTags,
  lifted,
}: {
  nodes: GameStructureNode[]
  ghostTags: string[]
  lifted: boolean
}) {
  const rooms: Room[] = []
  const budget = { left: MAX_ROOMS }
  let cursor = 4
  for (const node of nodes) cursor += layout(node, 0, cursor, budget, rooms)

  let ghosts: Room[] = []
  let height = Math.max(cursor + 4, 36)
  if (rooms.length === 0 && ghostTags.length > 0) {
    // Nested dashed outlines: one concentric room per objective tag, outermost first.
    ghosts = ghostLayout(ghostTags)
    const n = ghosts.length
    height = 4 + n * LABEL_H + n * PAD + 8
    ghosts.forEach((g, i) => {
      g.y = 4 + i * LABEL_H
      g.h = height - 4 - i * PAD - g.y
    })
  }

  const label = rooms.length
    ? `Section drawing: ${rooms.map((r) => r.tag).join(', ')}`
    : 'Section drawing: empty, waiting for your first element'

  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`0 0 ${WIDTH} ${height}`}
      className="section-drawing block w-full"
      data-lifted={lifted ? 'true' : 'false'}
    >
      {ghosts.map((g) => (
        <g key={`ghost-${g.tag}-${g.depth}`} data-ghost={g.tag}>
          <rect
            x={g.x}
            y={g.y}
            width={g.w}
            height={g.h}
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeDasharray="4 4"
            opacity="0.55"
          />
          <text x={g.x + 6} y={g.y + 14} className="section-drawing-label" fill="currentColor">
            {`<${g.tag}>`}
          </text>
        </g>
      ))}
      {rooms.map((r) => (
        <g
          key={`${r.tag}-${r.y}-${r.depth}`}
          data-room={r.tag}
          data-depth={r.depth}
          className="section-drawing-room"
          style={{ ['--ink-delay' as string]: `${r.y * 4}ms` }}
        >
          <rect
            x={r.x}
            y={r.y}
            width={r.w}
            height={r.h}
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            pathLength={1}
            className="section-drawing-ink"
          />
          <text x={r.x + 6} y={r.y + 14} className="section-drawing-label" fill="currentColor">
            {`<${r.tag}>`}
          </text>
        </g>
      ))}
    </svg>
  )
}
