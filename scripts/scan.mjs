#!/usr/bin/env node
// Scans Claude Code transcripts (~/.claude/projects/**/*.jsonl) and prints
// token usage aggregated per local day and per model, as JSON on stdout.
// Per-file results are cached by size+mtime, so repeat runs only re-read
// files that changed.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import readline from 'node:readline'

const home = os.homedir()
const configDir = process.env.CLAUDE_CONFIG_DIR || path.join(home, '.claude')
const projectsDir = path.join(configDir, 'projects')
const cacheDir = path.join(configDir, 'token-stats')
const cacheFile = path.join(cacheDir, 'cache-v1.json')
// Optional: a session id whose own usage is reported apart (its transcript
// <id>.jsonl and its subagents' logs under <id>/subagents/).
const sessionId = (process.argv[2] || '').trim()

function walk(dir, out) {
  let entries
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true })
  } catch {
    return out
  }
  for (const ent of entries) {
    const p = path.join(dir, ent.name)
    if (ent.isDirectory()) walk(p, out)
    else if (ent.isFile() && ent.name.endsWith('.jsonl')) out.push(p)
  }
  return out
}

function localDay(iso) {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return null
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}

// One file -> { "<day>|<model>": [input, output, cacheWrite, cacheRead, messages] }
async function scanFile(file) {
  // Streaming writes several lines per message id; the last carries final usage.
  const byId = new Map()
  const rl = readline.createInterface({
    input: fs.createReadStream(file, { encoding: 'utf8' }),
    crlfDelay: Infinity,
  })
  let anon = 0
  for await (const line of rl) {
    if (!line.includes('"usage"')) continue
    let row
    try {
      row = JSON.parse(line)
    } catch {
      continue
    }
    const msg = row.message
    const u = msg && msg.usage
    if (!u || !msg.model || msg.model === '<synthetic>') continue
    const day = localDay(row.timestamp)
    if (!day) continue
    const id = msg.id || row.requestId || `anon-${anon++}`
    byId.set(id, {
      key: `${day}|${msg.model}`,
      i: u.input_tokens || 0,
      o: u.output_tokens || 0,
      cw: u.cache_creation_input_tokens || 0,
      cr: u.cache_read_input_tokens || 0,
    })
  }
  const agg = {}
  for (const v of byId.values()) {
    const a = (agg[v.key] ||= [0, 0, 0, 0, 0])
    a[0] += v.i
    a[1] += v.o
    a[2] += v.cw
    a[3] += v.cr
    a[4] += 1
  }
  return agg
}

async function main() {
  let cache = {}
  try {
    cache = JSON.parse(fs.readFileSync(cacheFile, 'utf8'))
  } catch {}

  const files = walk(projectsDir, [])
  const next = {}
  let rescanned = 0
  for (const f of files) {
    let st
    try {
      st = fs.statSync(f)
    } catch {
      continue
    }
    const prev = cache[f]
    if (prev && prev.size === st.size && prev.mtime === st.mtimeMs) {
      next[f] = prev
      continue
    }
    try {
      next[f] = { size: st.size, mtime: st.mtimeMs, agg: await scanFile(f) }
      rescanned++
    } catch {}
  }

  try {
    fs.mkdirSync(cacheDir, { recursive: true })
    fs.writeFileSync(cacheFile, JSON.stringify(next))
  } catch {}

  // days: { "<day>": { "<model>": [in, out, cacheWrite, cacheRead, msgs] } }
  const days = {}
  for (const entry of Object.values(next)) {
    for (const [key, a] of Object.entries(entry.agg)) {
      const [day, model] = key.split('|')
      const m = ((days[day] ||= {})[model] ||= [0, 0, 0, 0, 0])
      for (let k = 0; k < 5; k++) m[k] += a[k]
    }
  }

  // session: { "<model>": [in, out, cacheWrite, cacheRead, msgs] }
  let session = null
  if (sessionId) {
    session = {}
    for (const [file, entry] of Object.entries(next)) {
      const base = path.basename(file)
      const isMain = base === sessionId + '.jsonl'
      const isSub = file.split(path.sep).includes(sessionId)
      if (!isMain && !isSub) continue
      for (const [key, a] of Object.entries(entry.agg)) {
        const model = key.split('|')[1]
        const m = (session[model] ||= [0, 0, 0, 0, 0])
        for (let k = 0; k < 5; k++) m[k] += a[k]
      }
    }
  }

  process.stdout.write(
    JSON.stringify({
      today: localDay(new Date().toISOString()),
      files: files.length,
      rescanned,
      days,
      session,
    }),
  )
}

main().catch(err => {
  process.stderr.write(String(err && err.stack ? err.stack : err))
  process.exit(1)
})
