// SVG builders for the graphical surfaces (desktop, VS Code, mobile).
// Each returns a whole `<svg>` document as a string for the `Svg` element.
// Colors come from the dataviz reference palette; text wears text tokens,
// marks carry the series / sequential colors. Light and dark are both
// stepped, switched by prefers-color-scheme.

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const FONT = `font-family: system-ui, -apple-system, 'Segoe UI', sans-serif; font-variant-numeric: tabular-nums;`

// Shared theme: dark by default (Claude desktop), light under the media query.
const STYLE = `
  .fg { fill: #ecebe6 } .mut { fill: #9b9a94 } .faint { fill: #6b6a64 }
  .card { fill: #ffffff0a; stroke: #ffffff17 }
  .card.sel { fill: #3987e51a; stroke: #3987e5 }
  .track { fill: #ffffff10 }
  .spark { fill: #3987e5; opacity: .75 }
  .h0 { fill: #2b2b29 } .h1 { fill: #1c5cab } .h2 { fill: #3987e5 } .h3 { fill: #86b6ef } .h4 { fill: #cde2fb }
  .today { stroke: #ecebe6; stroke-width: 1.5; fill: none }
  .cell:hover { stroke: #ecebe6; stroke-width: 1 }
  .row:hover .track { fill: #ffffff1c }
  @media (prefers-color-scheme: light) {
    .fg { fill: #1a1a19 } .mut { fill: #6b6a64 } .faint { fill: #9b9a94 }
    .card { fill: #0000000a; stroke: #00000014 }
    .card.sel { fill: #2a78d614; stroke: #2a78d6 }
    .track { fill: #0000000d }
    .spark { fill: #2a78d6 }
    .h0 { fill: #ebeae4 } .h1 { fill: #b7d3f6 } .h2 { fill: #6da7ec } .h3 { fill: #2a78d6 } .h4 { fill: #184f95 }
    .today { stroke: #1a1a19 }
    .cell:hover { stroke: #1a1a19 }
    .row:hover .track { fill: #0000001a }
  }
  text { ${FONT} }
`

const svg = (w: number, h: number, body: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><style>${STYLE}</style>${body}</svg>`

// ---------- KPI cards ----------

export type Card = {
  label: string
  value: string
  sub: string
  spark: number[] // bars, oldest first; empty for none
  isSelected: boolean
  hint: string // tooltip
}

export function cardsSvg(cards: Card[], width = 660): { source: string; width: number; height: number } {
  const cols = 3
  const gap = 12
  const cw = (width - gap * (cols - 1)) / cols
  const ch = 84
  const rows = Math.ceil(cards.length / cols)
  const height = rows * ch + (rows - 1) * gap
  let body = ''
  cards.forEach((c, i) => {
    const x = (i % cols) * (cw + gap)
    const y = Math.floor(i / cols) * (ch + gap)
    body += `<g><title>${esc(c.hint)}</title>`
    body += `<rect class="card${c.isSelected ? ' sel' : ''}" x="${x + 0.5}" y="${y + 0.5}" width="${cw - 1}" height="${ch - 1}" rx="10"/>`
    body += `<text class="mut" x="${x + 14}" y="${y + 22}" font-size="12">${esc(c.label)}</text>`
    body += `<text class="fg" x="${x + 14}" y="${y + 52}" font-size="26" font-weight="600">${esc(c.value)}</text>`
    body += `<text class="faint" x="${x + 14}" y="${y + 71}" font-size="11">${esc(c.sub)}</text>`
    // Mini bar chart, bottom-right, anchored to a shared baseline.
    if (c.spark.length > 1) {
      const sw = Math.min(84, cw * 0.42)
      const sh = 26
      const sx = x + cw - 14 - sw
      const base = y + 30 + sh
      const max = Math.max(...c.spark, 1)
      const step = sw / c.spark.length
      const bw = Math.max(1, step - (c.spark.length > 40 ? 0.5 : 1.5))
      c.spark.forEach((v, k) => {
        const bh = v > 0 ? Math.max(1.5, (v / max) * sh) : 0
        if (bh > 0) {
          body += `<rect class="spark" x="${(sx + k * step).toFixed(1)}" y="${(base - bh).toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="${Math.min(1.5, bw / 2).toFixed(1)}"/>`
        }
      })
    }
    body += `</g>`
  })

  return { source: svg(width, height, body), width, height }
}

// ---------- heatmap ----------

export type HeatCell = { week: number; row: number; level: number; tip: string; isToday: boolean }

export function heatmapSvg(opts: {
  weeks: number
  cells: HeatCell[]
  months: { name: string; week: number }[]
  legend: string[] // 5 labels, from "none" to the top level
  dayLabels: string[] // 7 row labels, Monday first; '' leaves a row unlabeled
}): { source: string; width: number; height: number } {
  const CELL = 12
  const STEP = 15
  const LEFT = 26
  const TOP = 18
  const gridW = opts.weeks * STEP
  const width = LEFT + gridW
  const legendY = TOP + 7 * STEP + 14
  const height = legendY + 14
  let body = ''
  for (const m of opts.months) {
    body += `<text class="mut" x="${LEFT + m.week * STEP}" y="11" font-size="11">${esc(m.name)}</text>`
  }
  ;opts.dayLabels.forEach((d, r) => {
    if (d) body += `<text class="faint" x="0" y="${TOP + r * STEP + 10}" font-size="10">${esc(d)}</text>`
  })
  for (const c of opts.cells) {
    const x = LEFT + c.week * STEP
    const y = TOP + c.row * STEP
    body += `<rect class="cell h${c.level + 1}" x="${x}" y="${y}" width="${CELL}" height="${CELL}" rx="3"><title>${esc(c.tip)}</title></rect>`
    if (c.isToday) body += `<rect class="today" x="${x - 1.5}" y="${y - 1.5}" width="${CELL + 3}" height="${CELL + 3}" rx="4"/>`
  }
  // Legend, right-aligned under the grid: swatch + its range.
  let lx = 0
  const parts = opts.legend.map((label, i) => {
    const w = 14 + label.length * 6.2 + 12
    const part = `<rect class="h${i}" x="${lx}" y="${legendY - 9}" width="10" height="10" rx="2.5"/><text class="mut" x="${lx + 14}" y="${legendY}" font-size="10.5">${esc(label)}</text>`
    lx += w
    return part
  })
  const shift = Math.max(LEFT, width - lx)
  body += `<g transform="translate(${shift.toFixed(1)},0)">${parts.join('')}</g>`

  return { source: svg(Math.max(width, lx + LEFT), height, body), width: Math.max(width, lx + LEFT), height }
}

// ---------- models ----------

export type ModelRow = { name: string; color: string; value: string; share: number; sub: string; tip: string }

export function modelsSvg(rows: ModelRow[], width = 660): { source: string; width: number; height: number } {
  const ROW = 34
  const STACK_H = 10
  const top = STACK_H + 18
  const height = top + rows.length * ROW
  let body = ''
  // One stacked bar of shares, 2px surface gaps between segments.
  let x = 0
  const visible = rows.filter(r => r.share > 0)
  visible.forEach((r, i) => {
    const w = r.share * width - (i < visible.length - 1 ? 2 : 0)
    if (w > 0.5) {
      body += `<rect x="${x.toFixed(1)}" y="0" width="${w.toFixed(1)}" height="${STACK_H}" rx="3" fill="${r.color}"><title>${esc(r.tip)}</title></rect>`
    }
    x += r.share * width
  })
  const NAME_W = 150
  const VAL_W = 150
  const trackX = NAME_W
  const trackW = width - NAME_W - VAL_W
  rows.forEach((r, i) => {
    const y = top + i * ROW
    body += `<g class="row"><title>${esc(r.tip)}</title>`
    body += `<rect x="0" y="${y}" width="${width}" height="${ROW - 4}" fill="transparent"/>`
    body += `<circle cx="6" cy="${y + 11}" r="5" fill="${r.color}"/>`
    body += `<text class="fg" x="18" y="${y + 15}" font-size="13">${esc(r.name)}</text>`
    body += `<text class="faint" x="18" y="${y + 28}" font-size="10.5">${esc(r.sub)}</text>`
    body += `<rect class="track" x="${trackX}" y="${y + 6}" width="${trackW}" height="10" rx="5"/>`
    const fw = Math.max(r.share > 0 ? 4 : 0, r.share * trackW)
    if (fw > 0) body += `<rect x="${trackX}" y="${y + 6}" width="${fw.toFixed(1)}" height="10" rx="5" fill="${r.color}"/>`
    body += `<text class="fg" x="${width - 52}" y="${y + 15}" font-size="13" font-weight="600" text-anchor="end">${esc(r.value)}</text>`
    body += `<text class="mut" x="${width}" y="${y + 15}" font-size="12" text-anchor="end">${Math.round(r.share * 100)}%</text>`
    body += `</g>`
  })

  return { source: svg(width, height, body), width, height }
}
