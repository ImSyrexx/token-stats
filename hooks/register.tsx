import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Counts, Dict, Stats } from '../types'
import { BUILTIN, EN, builtinFor, guessLanguage, isLanguageName, parseTranslation, t, translationPrompt } from './i18n'
import { cardsSvg, heatmapSvg, modelsSvg } from './svg'
import type { Card, HeatCell, ModelRow } from './svg'

const PANE = 'token-stats'

// Change the shape tag when a stored value's fields change: it declines what
// an older version stored, which outlives a reload.
const stats = atom({ plugin: 'token-stats', key: 'stats' } as const, null, {
  shape: 'stats-2',
})
const period = atom({ plugin: 'token-stats', key: 'period' } as const, 1)
const status = atom({ plugin: 'token-stats', key: 'status' } as const, '')
const lang = atom({ plugin: 'token-stats', key: 'lang' } as const, null, { shape: 'lang-1' })

const PERIOD_DAYS = [1, 7, 30, 182, 365] as const

// Categorical slots (fixed order, dataviz reference palette, dark column),
// assigned by all-time rank so a model keeps its color across periods.
const SERIES = ['#3987e5', '#d95926', '#199e70', '#c98500', '#d55181', '#008300', '#9085e9', '#e66767']
const OTHER_COLOR = '#8a8a85'
// Sequential one-hue ramp (blue), low -> high, for a dark terminal surface.
const HEAT = ['#1c5cab', '#3987e5', '#86b6ef', '#cde2fb']
// A day with no tokens: a dim cell, so the grid stays readable.
const EMPTY = '#3a3a38'

// ---------- helpers ----------

// Cache reads re-send context already sent and cost about a tenth of fresh
// input, so the headline number weighs them at 10%.
const CACHE_READ_WEIGHT = 0.1
const total = (c: Counts) => Math.round(c[0] + c[1] + c[2] + c[3] * CACHE_READ_WEIGHT)

function fmt(n: number): string {
  if (n >= 1e9) return (n / 1e9).toFixed(2) + 'B'
  if (n >= 1e6) return (n / 1e6).toFixed(1) + 'M'
  if (n >= 1e3) return (n / 1e3).toFixed(1) + 'K'
  return String(n)
}

const pad = (s: string, n: number) => (s.length >= n ? s.slice(0, n) : s + ' '.repeat(n - s.length))
const padL = (s: string, n: number) => (s.length >= n ? s : ' '.repeat(n - s.length) + s)
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

function parseDay(s: string): Date {
  const [y = 1970, m = 1, d = 1] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}

function dayKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function addDays(d: Date, n: number): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)
}

function shortModel(m: string): string {
  return m.replace(/^claude-/, '').replace(/-\d{8}$/, '')
}

/** Sum counts per model over the last `days` days ending at `today`. */
function sumPeriod(s: Stats, days: number): { all: Counts; models: Record<string, Counts> } {
  const all: Counts = [0, 0, 0, 0, 0]
  const models: Record<string, Counts> = {}
  const end = parseDay(s.today)
  for (let i = 0; i < days; i++) {
    const day = s.days[dayKey(addDays(end, -i))]
    if (!day) continue
    for (const [model, c] of Object.entries(day)) {
      const m = (models[model] ||= [0, 0, 0, 0, 0])
      for (let k = 0; k < 5; k++) {
        m[k] = (m[k] ?? 0) + (c[k] ?? 0)
        all[k] = (all[k] ?? 0) + (c[k] ?? 0)
      }
    }
  }
  return { all, models }
}

/** Models ordered by all-time total; first 8 get a series color. */
function modelColors(s: Stats): Record<string, string> {
  const totals: Record<string, number> = {}
  for (const day of Object.values(s.days)) {
    for (const [model, c] of Object.entries(day)) totals[model] = (totals[model] || 0) + total(c)
  }
  const out: Record<string, string> = {}
  Object.entries(totals)
    .sort((a, b) => b[1] - a[1])
    .forEach(([model], i) => {
      out[model] = SERIES[i] ?? OTHER_COLOR
    })
  return out
}

/** This session's counts, in the same shape as a period's. */
function sumSession(s: Stats): { all: Counts; models: Record<string, Counts> } {
  const all: Counts = [0, 0, 0, 0, 0]
  const models = s.session ?? {}
  for (const c of Object.values(models)) {
    for (let k = 0; k < 5; k++) all[k] = (all[k] ?? 0) + (c[k] ?? 0)
  }
  return { all, models }
}

function dayTotal(s: Stats, key: string): number {
  const day = s.days[key]
  if (!day) return 0
  let n = 0
  for (const c of Object.values(day)) n += total(c)
  return n
}

/** Row labels: the five periods, then this session. */
const rowLabelsOf = (d: Dict) => [d.today, d.week, d.month, d.halfYear, d.year, d.thisSession]

// ---------- language ----------

// $.store keys, kept across sessions.
const STORE_LANG = 'lang-v1' // { code } chosen from the person's messages
const dictKey = (code: string) => `dict-v1-${code}` // a model-made dictionary
const guessKey = (key: string) => `guess-v1-${key}` // a guess class -> the code the model named
const failKey = (key: string) => `fail-v1-${key}` // when a translation last failed

/** The `language` setting, when the person set one; it then decides alone. */
let settingsLanguage: string | undefined
const samples: string[] = []
let isTranslating = false

async function currentDict($: EngineInterface): Promise<Dict> {
  return (await read($, lang))?.dict ?? EN
}

async function loadDict($: EngineInterface, code: string): Promise<Dict | null> {
  const builtin = BUILTIN[code]
  if (builtin) return builtin
  const d = (await $.store.get(dictKey(code))) as Dict | undefined
  return d && typeof d.title === 'string' && Array.isArray(d.months) && Array.isArray(d.weekdays) ? d : null
}

async function setLang($: EngineInterface, code: string, dict: Dict, isFromMessages: boolean): Promise<void> {
  await update($, lang, () => ({ code, dict }))
  if (isFromMessages) await $.store.set(STORE_LANG, { code })
  await showStatusLine($)
}

function systemLocale(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().locale
  } catch {
    return ''
  }
}

/**
 * The `language` setting from the person's own or managed settings only: a
 * project's settings come with a repository that may not be trusted, and the
 * value goes into a model prompt. It must look like a language name.
 */
async function readLanguageSetting($: EngineInterface): Promise<string | undefined> {
  for (const source of ['policy', 'user'] as const) {
    try {
      const v = await $.settings.read({ key: 'language', source })
      if (typeof v === 'string' && isLanguageName(v.trim())) return v.trim()
    } catch {
      // A source that cannot be read says nothing.
    }
  }
  return undefined
}

/** The language setting, else the language last seen in messages, else the system's, else English. */
async function initLang($: EngineInterface): Promise<void> {
  settingsLanguage = await readLanguageSetting($)
  if (settingsLanguage) {
    const builtin = builtinFor(settingsLanguage)
    if (builtin) return setLang($, builtin, BUILTIN[builtin] ?? EN, false)
    const key = `name-${settingsLanguage.toLowerCase()}`
    const code = await $.store.get(guessKey(key))
    const dict = typeof code === 'string' ? await loadDict($, code) : null
    if (dict && typeof code === 'string') return setLang($, code, dict, false)
    await setLang($, 'en', EN, false)
    const name = settingsLanguage
    $.clock.after(1, () => void translate($, key, { languageName: name }))
    return
  }
  const saved = (await $.store.get(STORE_LANG)) as { code?: unknown } | undefined
  if (saved && typeof saved.code === 'string') {
    const dict = await loadDict($, saved.code)
    if (dict) return setLang($, saved.code, dict, false)
  }
  const fromSystem = builtinFor(systemLocale().split(/[-_]/)[0] ?? '') ?? 'en'
  await setLang($, fromSystem, BUILTIN[fromSystem] ?? EN, false)
}

/** Follows the language of a message the person sent. */
async function onMessage($: EngineInterface, text: string): Promise<void> {
  const guess = guessLanguage(text)
  if (!guess) return
  samples.push(text.slice(0, 400))
  if (samples.length > 3) samples.shift()
  const cur = await read($, lang)
  if (guess.kind === 'builtin') {
    if (cur?.code !== guess.code) await setLang($, guess.code, BUILTIN[guess.code] ?? EN, true)
    return
  }
  const known = await $.store.get(guessKey(guess.key))
  if (typeof known === 'string') {
    if (cur?.code === known) return
    const dict = await loadDict($, known)
    if (dict) return setLang($, known, dict, true)
  }
  // Accented Latin with no stop words: stay with a language the model already named.
  if (guess.key === 'latin' && cur && !BUILTIN[cur.code]) return
  const own = samples.filter(sample => guessLanguage(sample)?.kind === 'other')
  await translate($, guess.key, { samples: own.join('\n---\n') })
}

/** One model call names the language and translates the strings; the result is kept. */
async function translate(
  $: EngineInterface,
  key: string,
  opts: { samples?: string; languageName?: string },
): Promise<void> {
  if (isTranslating) return
  const now = await $.clock.now().catch(() => Date.now())
  const failedAt = await $.store.get(failKey(key))
  if (typeof failedAt === 'number' && now - failedAt < 24 * 3600_000) return
  isTranslating = true
  try {
    const r = await $.model.complete({
      model: 'haiku',
      prompt: translationPrompt(opts),
      maxTokens: 4000,
      timeoutMs: 90_000,
    })
    const parsed = r.isAnswered ? parseTranslation(r.text) : null
    if (!parsed) {
      await $.store.set(failKey(key), now)
      return
    }
    const builtin = BUILTIN[parsed.code]
    if (builtin) {
      await $.store.set(guessKey(key), parsed.code)
      await setLang($, parsed.code, builtin, !opts.languageName)
      return
    }
    // A dictionary asked for by the setting is kept under the name asked for,
    // never under the shared code; and a kept dictionary is never replaced.
    const dictId = opts.languageName ? key : parsed.code
    const kept = await loadDict($, dictId)
    if (!kept && parsed.dict) await $.store.set(dictKey(dictId), parsed.dict)
    await $.store.set(guessKey(key), dictId)
    const dict = kept ?? parsed.dict
    if (dict) await setLang($, dictId, dict, !opts.languageName)
  } catch {
    await $.store.set(failKey(key), now).catch(() => {})
  } finally {
    isTranslating = false
  }
}

// ---------- scanning ----------

let isRunning = false

async function showStatusLine($: EngineInterface): Promise<void> {
  const s = await read($, stats)
  if (!s) return
  const d = await currentDict($)
  const today = sumPeriod(s, 1).all
  $.ui.status(t(d, 'statusLine', { total: fmt(total(today)), out: fmt(today[1]) }))
}

async function refresh($: EngineInterface): Promise<void> {
  if (isRunning) return
  isRunning = true
  const d = await currentDict($)
  try {
    await update($, status, () => d.scanning)
    const script = `${$.plugin.root}/scripts/scan.mjs`
    const sessionId = await $.session.id().catch(() => '')
    // Run from the mod's own folder: on Windows a bare 'node' is looked up in
    // the working directory first, and the session's may be an untrusted repo.
    const r = await $.process.run(['node', script, sessionId], { cwd: $.plugin.root, timeoutMs: 600_000 })
    if (r.exitCode !== 0) {
      await update($, status, () => t(d, 'scanError', { error: (r.stderr || '').trim().slice(0, 200) }))
      return
    }
    const parsed = JSON.parse(r.stdout) as Omit<Stats, 'scannedAt'>
    const next: Stats = { ...parsed, scannedAt: await $.clock.now().catch(() => Date.now()) }
    await update($, stats, () => next)
    await update($, status, () => '')
    await showStatusLine($)
  } catch (err) {
    await update($, status, () => t(d, 'error', { error: String(err).slice(0, 200) }))
  } finally {
    isRunning = false
  }
}

// ---------- hooks ----------

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await initLang($)
    const d = await currentDict($)
    await $.command.register({ name: 'tokens', description: d.cmdDescription })
    // The pane opens only on /tokens; the scan still runs for the status line.
    $.clock.after(1, () => void refresh($))
    $.clock.every(5 * 60_000, () => void refresh($))

    return next(e)
  })

  on('prompt.submit', async ($, e, next) => {
    const result = await next(e)
    const text = e.text
    // Slash commands say nothing about the language; nor does anything while
    // the language setting decides.
    if (!settingsLanguage && !e.command && !text.trimStart().startsWith('/')) {
      $.clock.after(1, () => void onMessage($, text))
    }

    return result
  })

  on('command.run', { command: 'tokens' }, async $ => {
    const d = await currentDict($)
    await $.ui.open({ id: PANE, title: d.title })
    await refresh($)
    const s = await read($, stats)
    if (!s) return { text: d.paneOpened }
    const labels = rowLabelsOf(d)
    const width = Math.max(...labels.slice(0, 5).map(l => l.length), d.sessionShort.length) + 1
    const lines = PERIOD_DAYS.map((days, i) => `${pad(labels[i] ?? '', width)} ${padL(fmt(total(sumPeriod(s, days).all)), 8)}`)
    lines.push(`${pad(d.sessionShort, width)} ${padL(fmt(total(sumSession(s).all)), 8)}`)

    return { text: d.cmdHeader + '\n' + lines.join('\n') }
  })

  on('turn.complete', async ($, e, next) => {
    const result = await next(e)
    $.clock.after(1, () => void refresh($))

    return result
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { Box, Text, Button } = $.ui.resolve(e)
    const d = await currentDict($)
    const s = await read($, stats)
    const note = await read($, status)
    // Rows 0..4 are the periods, row 5 is this session.
    const selected = Math.min(Math.max(await read($, period), 0), PERIOD_DAYS.length)
    const props = e.props as { bodyColumns?: number }
    const cols = props.bodyColumns ?? e.viewport?.columns ?? 80
    const rowLabels = rowLabelsOf(d)
    const fmtDay = (k: string) => {
      const day = parseDay(k)
      return `${day.getDate()} ${d.months[day.getMonth()] ?? ''}`
    }

    if (!s) {
      return (
        <Box flexDirection="column">
          <Text dimColor>{note || d.loading}</Text>
        </Box>
      )
    }

    // ---- heatmap: columns are weeks (Mon..Sun), the last one holds today ----
    const today = parseDay(s.today)
    const mondayIdx = (today.getDay() + 6) % 7
    const thisMonday = addDays(today, -mondayIdx)
    // Start at the week of the first recorded day, at least 8 weeks back.
    const firstDay = Object.keys(s.days).sort()[0]
    const firstMonday = firstDay ? addDays(parseDay(firstDay), -((parseDay(firstDay).getDay() + 6) % 7)) : thisMonday
    const weeksOfData = Math.round((thisMonday.getTime() - firstMonday.getTime()) / (7 * 864e5)) + 1
    const room = Math.max(8, cols - 4) // 3-char weekday label + slack
    const cellW = Math.max(8, weeksOfData) * 3 <= room ? 3 : 2
    const weeks = Math.max(4, Math.min(53, Math.max(8, weeksOfData), Math.floor(room / cellW)))
    const start = addDays(thisMonday, -(weeks - 1) * 7)

    const shown: { key: string; v: number }[] = []
    for (let i = 0; i < weeks * 7; i++) {
      const day = addDays(start, i)
      if (day <= today) shown.push({ key: dayKey(day), v: dayTotal(s, dayKey(day)) })
    }
    const nonZero = shown.map(x => x.v).filter(v => v > 0).sort((a, b) => a - b)
    const q = (p: number) => nonZero[Math.min(nonZero.length - 1, Math.floor(p * nonZero.length))] ?? 0
    const c1 = q(0.25)
    const c2 = q(0.5)
    const c3 = q(0.75)
    const level = (v: number) => (v <= 0 ? -1 : v <= c1 ? 0 : v <= c2 ? 1 : v <= c3 ? 2 : 3)
    const peak = shown.reduce((a, b) => (b.v > a.v ? b : a), { key: '', v: 0 })
    const activeDays = nonZero.length
    const avg = activeDays > 0 ? nonZero.reduce((a, b) => a + b, 0) / activeDays : 0

    // Month labels: one segment per run of weeks whose Thursday is in that month.
    const segments: { name: string; n: number }[] = []
    for (let w = 0; w < weeks; w++) {
      const name = d.months[addDays(start, w * 7 + 3).getMonth()] ?? ''
      const last = segments[segments.length - 1]
      if (last && last.name === name) last.n++
      else segments.push({ name, n: 1 })
    }

    // Monday, Wednesday and Friday rows are labeled, as on a wall calendar.
    const dayLabels = [1, 0, 3, 0, 5, 0, 0].map((wd, row) => (row % 2 === 0 && row < 6 ? (d.weekdays[wd] ?? '') : ''))

    // Fixed-width boxes, not padding spaces, so columns line up in a
    // proportional font (desktop) as well as in the terminal.
    // Upper half blocks: the empty lower half of each line is the gap between
    // weekday rows, so days read as separate cells instead of merged columns.
    const glyph = cellW === 3 ? '▀▀' : '▀'
    const LABEL_W = 3
    const heatRows = dayLabels.map((label, row) => (
      <Box>
        <Box width={LABEL_W}>
          <Text dimColor wrap="truncate">
            {capital(label).slice(0, 2)}
          </Text>
        </Box>
        {Array.from({ length: weeks }, (_, w) => {
          const day = addDays(start, w * 7 + row)
          if (day > today) return <Box width={cellW} />
          const lv = level(dayTotal(s, dayKey(day)))
          return (
            <Box width={cellW}>
              <Text color={lv < 0 ? EMPTY : (HEAT[lv] ?? HEAT[0])}>{glyph}</Text>
            </Box>
          )
        })}
      </Box>
    ))

    // ---- totals per period ----
    const sums = [...PERIOD_DAYS.map(days => sumPeriod(s, days)), sumSession(s)]
    const COLS = [15, 9, 8, 8, 9] // period, total, input, output, cache
    const num = (w: number, text: string, isBold = false, isDim = false) => (
      <Box width={w} justifyContent="flex-end">
        <Text weight={isBold ? 'bold' : 'regular'} dimColor={isDim}>
          {text}
        </Text>
      </Box>
    )

    // ---- per-model breakdown for the selected period ----
    const colors = modelColors(s)
    const sel = sums[selected] ?? sumPeriod(s, 1)
    const selTotal = total(sel.all)
    const models = Object.entries(sel.models).sort((a, b) => total(b[1]) - total(a[1]))
    const barRoom = Math.max(0, Math.min(24, cols - 44))
    const time = new Date(s.scannedAt)
    const hhmm = `${String(time.getHours()).padStart(2, '0')}:${String(time.getMinutes()).padStart(2, '0')}`
    const updated = note || t(d, 'updated', { time: hhmm, files: s.files })
    const modelsTitle = t(d, 'modelsTitle', { period: rowLabels[selected] ?? '' })

    // ---- graphical surfaces: cards, an SVG heatmap with tooltips, model bars ----
    if (e.surface === 'desktop' || e.surface === 'vscode' || e.surface === 'mobile') {
      const { Svg } = $.ui.resolve(e)
      const dayOut = (k: string) => {
        let o = 0
        for (const c of Object.values(s.days[k] ?? {})) o += c[1]
        return o
      }

      // Sparks: daily for short periods, weekly for long ones; oldest first.
      const daily = (n: number) => Array.from({ length: n }, (_, i) => dayTotal(s, dayKey(addDays(today, i - n + 1))))
      const weekly = (n: number) =>
        Array.from({ length: n }, (_, i) => {
          let v = 0
          for (let k = 0; k < 7; k++) v += dayTotal(s, dayKey(addDays(today, -(n - 1 - i) * 7 - k)))
          return v
        })
      const sparks = [daily(14), daily(7), daily(30), weekly(26), weekly(52), []]
      const cards: Card[] = rowLabels.map((label, i) => {
        const a = sums[i]?.all ?? ([0, 0, 0, 0, 0] as Counts)
        return {
          label: i === 0 ? `${label} · ${fmtDay(s.today)}` : label,
          value: fmt(total(a)),
          sub: t(d, 'cardSub', { out: fmt(a[1]), cache: fmt(a[2] + a[3]) }),
          spark: sparks[i] ?? [],
          isSelected: i === selected,
          hint: t(d, 'cardHint', {
            label,
            total: fmt(total(a)),
            input: fmt(a[0]),
            out: fmt(a[1]),
            cacheWrite: fmt(a[2]),
            cacheRead: fmt(a[3]),
            responses: a[4],
          }),
        }
      })
      const cardsPic = cardsSvg(cards)

      // Heatmap over its own range: from the first recorded week, 16..53 weeks.
      const weeksD = Math.min(53, Math.max(16, weeksOfData))
      const startD = addDays(thisMonday, -(weeksD - 1) * 7)
      const valsD: number[] = []
      for (let i = 0; i < weeksD * 7; i++) {
        const day = addDays(startD, i)
        if (day <= today) valsD.push(dayTotal(s, dayKey(day)))
      }
      const nzD = valsD.filter(v => v > 0).sort((a, b) => a - b)
      const qD = (p: number) => nzD[Math.min(nzD.length - 1, Math.floor(p * nzD.length))] ?? 0
      const [d1, d2, d3] = [qD(0.25), qD(0.5), qD(0.75)]
      const levelD = (v: number) => (v <= 0 ? -1 : v <= d1 ? 0 : v <= d2 ? 1 : v <= d3 ? 2 : 3)
      const cells: HeatCell[] = []
      for (let w = 0; w < weeksD; w++) {
        for (let r = 0; r < 7; r++) {
          const day = addDays(startD, w * 7 + r)
          if (day > today) continue
          const k = dayKey(day)
          const v = dayTotal(s, k)
          const weekday = d.weekdays[day.getDay()] ?? ''
          cells.push({
            week: w,
            row: r,
            level: levelD(v),
            isToday: k === s.today,
            tip:
              v > 0
                ? t(d, 'dayTip', { weekday, day: fmtDay(k), total: fmt(v), out: fmt(dayOut(k)) })
                : t(d, 'dayTipNone', { weekday, day: fmtDay(k) }),
          })
        }
      }
      const monthsD: { name: string; week: number }[] = []
      let lastM = -1
      for (let w = 0; w < weeksD; w++) {
        const m = addDays(startD, w * 7 + 3).getMonth()
        if (m !== lastM) {
          const prev = monthsD[monthsD.length - 1]
          if (!prev || w - prev.week >= 3) monthsD.push({ name: d.months[m] ?? '', week: w })
          lastM = m
        }
      }
      const heatPic = heatmapSvg({
        weeks: weeksD,
        cells,
        months: monthsD,
        legend: [
          d.legendNone,
          t(d, 'legendUpTo', { value: fmt(d1) }),
          t(d, 'legendUpTo', { value: fmt(d2) }),
          t(d, 'legendUpTo', { value: fmt(d3) }),
          t(d, 'legendOver', { value: fmt(d3) }),
        ],
        dayLabels,
      })
      const activeD = nzD.length
      const avgD = activeD > 0 ? nzD.reduce((a, b) => a + b, 0) / activeD : 0
      let peakK = ''
      let peakV = 0
      for (let i = 0; i < weeksD * 7; i++) {
        const k = dayKey(addDays(startD, i))
        const v = dayTotal(s, k)
        if (v > peakV) [peakK, peakV] = [k, v]
      }

      const modelRows: ModelRow[] = models.map(([model, c]) => {
        const tm = total(c)
        const share = selTotal > 0 ? tm / selTotal : 0
        return {
          name: shortModel(model),
          color: colors[model] ?? OTHER_COLOR,
          value: fmt(tm),
          share,
          sub: t(d, 'modelSub', { out: fmt(c[1]), responses: c[4] }),
          tip: t(d, 'modelTip', {
            model,
            total: fmt(tm),
            share: Math.round(share * 100),
            input: fmt(c[0]),
            out: fmt(c[1]),
            cacheWrite: fmt(c[2]),
            cacheRead: fmt(c[3]),
          }),
        }
      })
      const modelsPic = modelRows.length > 0 ? modelsSvg(modelRows) : null

      return (
        <Box flexDirection="column" gap={1}>
          <Box justifyContent="space-between" alignItems="center">
            <Text dimColor>{updated}</Text>
            <Button key="refresh" hotkey="r" onPress={() => void refresh($)} label={d.refresh} />
          </Box>

          <Svg
            source={cardsPic.source}
            width={cardsPic.width}
            height={cardsPic.height}
            alt={cards.map(c => `${c.label}: ${c.value}`).join('; ')}
            isInteractive
          />

          <Box flexDirection="column">
            <Text weight="semibold">{d.activity}</Text>
            <Text dimColor>
              {activeD > 0
                ? t(d, 'activeSummary', { days: activeD, avg: fmt(Math.round(avgD)), day: fmtDay(peakK), peak: fmt(peakV) })
                : d.noActivity}
            </Text>
          </Box>
          <Svg
            source={heatPic.source}
            width={heatPic.width}
            height={heatPic.height}
            alt={t(d, 'heatAlt', { weeks: weeksD, day: fmtDay(peakK), peak: fmt(peakV) })}
            isInteractive
          />

          <Box flexDirection="column">
            <Text weight="semibold">{modelsTitle}</Text>
            <Text dimColor>{d.periodHint}</Text>
          </Box>
          <Box gap={1} flexWrap="wrap">
            {rowLabels.map((label, i) => (
              <Button
                key={`p${i}`}
                hotkey={String(i + 1)}
                variant={i === selected ? 'primary' : 'secondary'}
                onPress={() => update($, period, () => i)}
                label={label}
              />
            ))}
          </Box>
          {modelsPic ? (
            <Svg
              source={modelsPic.source}
              width={modelsPic.width}
              height={modelsPic.height}
              alt={modelRows.map(r => `${r.name}: ${r.value}, ${Math.round(r.share * 100)}%`).join('; ')}
              isInteractive
            />
          ) : (
            <Text dimColor>{d.noData}</Text>
          )}

          <Text dimColor>{d.formulaDesktop}</Text>
        </Box>
      )
    }

    return (
      <Box flexDirection="column">
        <Box>
          <Text dimColor>
            {updated}
            {'  '}
          </Text>
          <Button key="refresh" hotkey="r" plain onPress={() => void refresh($)} label={d.refresh} />
        </Box>

        <Box flexDirection="column" marginTop={1}>
          <Text weight="bold">
            {d.activity} <Text dimColor>{t(d, 'activitySub', { weeks })}</Text>
          </Text>
          <Box>
            <Box width={LABEL_W} />
            {segments.map(seg => (
              <Box width={seg.n * cellW}>
                <Text dimColor wrap="truncate">
                  {/* Leave at least one space after a name so neighbours never run together. */}
                  {seg.n * cellW > seg.name.length ? seg.name : ''}
                </Text>
              </Box>
            ))}
          </Box>
          {heatRows}
          <Box flexDirection="column" marginTop={1}>
            <Text>
              <Text color={EMPTY}>█</Text>
              <Text dimColor> 0  </Text>
              <Text color={HEAT[0]}>█</Text>
              <Text dimColor> {t(d, 'legendUpTo', { value: fmt(c1) })}  </Text>
              <Text color={HEAT[1]}>█</Text>
              <Text dimColor> {t(d, 'legendUpTo', { value: fmt(c2) })}  </Text>
              <Text color={HEAT[2]}>█</Text>
              <Text dimColor> {t(d, 'legendUpTo', { value: fmt(c3) })}  </Text>
              <Text color={HEAT[3]}>█</Text>
              <Text dimColor> {d.legendMore}</Text>
            </Text>
            <Text dimColor>
              {activeDays > 0
                ? t(d, 'activeSummary', { days: activeDays, avg: fmt(Math.round(avg)), day: fmtDay(peak.key), peak: fmt(peak.v) })
                : d.noActivity}
            </Text>
          </Box>
        </Box>

        <Box flexDirection="column" marginTop={1}>
          <Box>
            <Box width={COLS[0]}>
              <Text dimColor>{d.colPeriod}</Text>
            </Box>
            {num(COLS[1] ?? 9, d.colTotal, false, true)}
            {num(COLS[2] ?? 8, d.colInput, false, true)}
            {num(COLS[3] ?? 8, d.colOutput, false, true)}
            {num(COLS[4] ?? 9, d.colCache, false, true)}
          </Box>
          {rowLabels.map((label, i) => {
            const a = sums[i]?.all ?? ([0, 0, 0, 0, 0] as Counts)
            const isSel = i === selected
            return (
              <Box>
                <Box width={COLS[0]}>
                  <Button
                    key={`p${i}`}
                    hotkey={String(i + 1)}
                    plain
                    dimColor={!isSel}
                    onPress={() => update($, period, () => i)}
                    label={label}
                  />
                </Box>
                {num(COLS[1] ?? 9, fmt(total(a)), isSel, !isSel)}
                {num(COLS[2] ?? 8, fmt(a[0]), isSel, !isSel)}
                {num(COLS[3] ?? 8, fmt(a[1]), isSel, !isSel)}
                {num(COLS[4] ?? 9, fmt(a[2] + a[3]), isSel, !isSel)}
              </Box>
            )
          })}
          <Text dimColor>{d.formulaTerminal}</Text>
        </Box>

        <Box flexDirection="column" marginTop={1}>
          <Text weight="bold">
            {modelsTitle} <Text dimColor>{d.keysHint}</Text>
          </Text>
          {models.length === 0 && <Text dimColor>{d.noData}</Text>}
          {models.length > 0 && (
            <Box>
              <Box width={18}>
                <Text dimColor>{d.colModel}</Text>
              </Box>
              {num(9, d.colTotal.toLowerCase(), false, true)}
              {num(9, d.colOutput.toLowerCase(), false, true)}
              {num(6, d.colShare, false, true)}
            </Box>
          )}
          {models.map(([model, c]) => {
            const tm = total(c)
            const share = selTotal > 0 ? tm / selTotal : 0
            const bar = '█'.repeat(Math.max(tm > 0 ? 1 : 0, Math.round(share * barRoom)))
            return (
              <Box>
                <Box width={2}>
                  <Text color={colors[model] ?? OTHER_COLOR}>■</Text>
                </Box>
                <Box width={16}>
                  <Text wrap="truncate">{shortModel(model)}</Text>
                </Box>
                {num(9, fmt(tm))}
                {num(9, fmt(c[1]), false, true)}
                {num(6, Math.round(share * 100) + '%')}
                {barRoom > 0 && (
                  <Box marginLeft={1}>
                    <Text color={colors[model] ?? OTHER_COLOR}>{bar}</Text>
                  </Box>
                )}
              </Box>
            )
          })}
        </Box>
      </Box>
    )
  })
}
