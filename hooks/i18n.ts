// Interface language: built-in dictionaries for English, Russian and
// Ukrainian, a cheap guess at the language of the person's messages, and a
// one-time model translation for any other language, kept across sessions.

import type { Dict, Strings } from '../types'

export type { Dict }

export const STRING_KEYS = [
  'title',
  'cmdDescription',
  'today',
  'week',
  'month',
  'halfYear',
  'year',
  'thisSession',
  'sessionShort',
  'scanning',
  'scanError',
  'error',
  'statusLine',
  'paneOpened',
  'cmdHeader',
  'loading',
  'updated',
  'refresh',
  'activity',
  'activitySub',
  'legendNone',
  'legendUpTo',
  'legendOver',
  'legendMore',
  'activeSummary',
  'noActivity',
  'heatAlt',
  'modelsTitle',
  'periodHint',
  'keysHint',
  'noData',
  'formulaDesktop',
  'formulaTerminal',
  'colPeriod',
  'colTotal',
  'colInput',
  'colOutput',
  'colCache',
  'colModel',
  'colShare',
  'cardSub',
  'cardHint',
  'dayTip',
  'dayTipNone',
  'modelSub',
  'modelTip',
] as const satisfies readonly (keyof Strings)[]

export type StringKey = (typeof STRING_KEYS)[number]

export const EN: Dict = {
  title: 'Tokens',
  cmdDescription: 'Token usage stats: heatmap, totals, per-model breakdown',
  today: 'Today',
  week: 'Week',
  month: 'Month',
  halfYear: 'Half-year',
  year: 'Year',
  thisSession: 'This session',
  sessionShort: 'Session',
  scanning: 'scanning logs…',
  scanError: 'scanner error: {error}',
  error: 'error: {error}',
  statusLine: 'Tokens today: {total} (output {out})',
  paneOpened: 'Token pane opened.',
  cmdHeader: 'Tokens burned (cache reads × 0.1):',
  loading: 'Loading stats…',
  updated: 'updated {time} · {files} logs',
  refresh: 'Refresh',
  activity: 'Activity by day',
  activitySub: '· last {weeks} wk, total tokens per day',
  legendNone: 'none',
  legendUpTo: 'up to {value}',
  legendOver: 'over {value}',
  legendMore: 'more',
  activeSummary: '{days} active days · avg {avg}/day · peak {day}: {peak}',
  noActivity: 'No activity in this range.',
  heatAlt: 'Activity heatmap for {weeks} weeks, peak {day}: {peak}',
  modelsTitle: 'Models · {period}',
  periodHint: 'Period — buttons below or keys 1–6',
  keysHint: '(keys 1–6)',
  noData: 'No data for this period.',
  formulaDesktop: 'Total = input + output + cache writes + cache reads × 0.1. Hover a cell, card or model for details.',
  formulaTerminal: 'Total = input + output + cache writes + cache reads × 0.1; “Cache” shows writes and reads as is',
  colPeriod: 'Period',
  colTotal: 'Total',
  colInput: 'Input',
  colOutput: 'Output',
  colCache: 'Cache',
  colModel: 'model',
  colShare: 'share',
  cardSub: 'output {out} · cache {cache}',
  cardHint: '{label}: total {total} = input {input} + output {out} + cache writes {cacheWrite} + cache reads {cacheRead} × 0.1 · model responses: {responses}',
  dayTip: '{weekday}, {day}: total {total} · output {out}',
  dayTipNone: '{weekday}, {day}: no activity',
  modelSub: 'output {out} · responses {responses}',
  modelTip: '{model}: total {total} ({share}%) · input {input} · output {out} · cache writes {cacheWrite} · cache reads {cacheRead}',
  months: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  weekdays: ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'],
}

export const RU: Dict = {
  title: 'Токены',
  cmdDescription: 'Статистика сожжённых токенов: хитмапа, итоги, разбивка по моделям',
  today: 'Сегодня',
  week: 'Неделя',
  month: 'Месяц',
  halfYear: 'Полгода',
  year: 'Год',
  thisSession: 'Эта сессия',
  sessionShort: 'Сессия',
  scanning: 'сканирую логи…',
  scanError: 'ошибка сканера: {error}',
  error: 'ошибка: {error}',
  statusLine: 'Токены сегодня: {total} (вывод {out})',
  paneOpened: 'Панель токенов открыта.',
  cmdHeader: 'Сожжено токенов (чтение кэша × 0.1):',
  loading: 'Загружаю статистику…',
  updated: 'обновлено {time} · {files} логов',
  refresh: 'Обновить',
  activity: 'Активность по дням',
  activitySub: '· последние {weeks} нед., итого токенов за день',
  legendNone: 'нет',
  legendUpTo: 'до {value}',
  legendOver: 'больше {value}',
  legendMore: 'больше',
  activeSummary: 'Активных дней: {days} · в среднем {avg}/день · пик {day}: {peak}',
  noActivity: 'Нет активности за этот срок.',
  heatAlt: 'Хитмапа активности за {weeks} недель, пик {day}: {peak}',
  modelsTitle: 'Модели · {period}',
  periodHint: 'Период — кнопками ниже или клавишами 1–6',
  keysHint: '(клавиши 1–6)',
  noData: 'Нет данных за период.',
  formulaDesktop: 'Итого = ввод + вывод + запись в кэш + чтение кэша × 0.1. Наведите на клетку, карточку или модель — покажу детали.',
  formulaTerminal: 'Итого = ввод + вывод + запись в кэш + чтение кэша × 0.1; «Кэш» — запись и чтение как есть',
  colPeriod: 'Период',
  colTotal: 'Итого',
  colInput: 'Ввод',
  colOutput: 'Вывод',
  colCache: 'Кэш',
  colModel: 'модель',
  colShare: 'доля',
  cardSub: 'вывод {out} · кэш {cache}',
  cardHint: '{label}: итого {total} = ввод {input} + вывод {out} + запись в кэш {cacheWrite} + чтение кэша {cacheRead} × 0.1 · ответов модели: {responses}',
  dayTip: '{weekday}, {day}: итого {total} · вывод {out}',
  dayTipNone: '{weekday}, {day}: нет активности',
  modelSub: 'вывод {out} · ответов {responses}',
  modelTip: '{model}: итого {total} ({share}%) · ввод {input} · вывод {out} · запись кэша {cacheWrite} · чтение кэша {cacheRead}',
  months: ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'],
  weekdays: ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'],
}

export const UK: Dict = {
  title: 'Токени',
  cmdDescription: 'Статистика витрачених токенів: теплова карта, підсумки, розбивка за моделями',
  today: 'Сьогодні',
  week: 'Тиждень',
  month: 'Місяць',
  halfYear: 'Пів року',
  year: 'Рік',
  thisSession: 'Ця сесія',
  sessionShort: 'Сесія',
  scanning: 'сканую логи…',
  scanError: 'помилка сканера: {error}',
  error: 'помилка: {error}',
  statusLine: 'Токени сьогодні: {total} (вивід {out})',
  paneOpened: 'Панель токенів відкрито.',
  cmdHeader: 'Витрачено токенів (читання кешу × 0.1):',
  loading: 'Завантажую статистику…',
  updated: 'оновлено {time} · {files} логів',
  refresh: 'Оновити',
  activity: 'Активність за днями',
  activitySub: '· останні {weeks} тиж., разом токенів за день',
  legendNone: 'немає',
  legendUpTo: 'до {value}',
  legendOver: 'понад {value}',
  legendMore: 'більше',
  activeSummary: 'Активних днів: {days} · у середньому {avg}/день · пік {day}: {peak}',
  noActivity: 'Немає активності за цей період.',
  heatAlt: 'Теплова карта активності за {weeks} тижнів, пік {day}: {peak}',
  modelsTitle: 'Моделі · {period}',
  periodHint: 'Період — кнопками нижче або клавішами 1–6',
  keysHint: '(клавіші 1–6)',
  noData: 'Немає даних за період.',
  formulaDesktop: 'Разом = ввід + вивід + запис у кеш + читання кешу × 0.1. Наведіть на клітинку, картку чи модель — покажу деталі.',
  formulaTerminal: 'Разом = ввід + вивід + запис у кеш + читання кешу × 0.1; «Кеш» — запис і читання як є',
  colPeriod: 'Період',
  colTotal: 'Разом',
  colInput: 'Ввід',
  colOutput: 'Вивід',
  colCache: 'Кеш',
  colModel: 'модель',
  colShare: 'частка',
  cardSub: 'вивід {out} · кеш {cache}',
  cardHint: '{label}: разом {total} = ввід {input} + вивід {out} + запис у кеш {cacheWrite} + читання кешу {cacheRead} × 0.1 · відповідей моделі: {responses}',
  dayTip: '{weekday}, {day}: разом {total} · вивід {out}',
  dayTipNone: '{weekday}, {day}: немає активності',
  modelSub: 'вивід {out} · відповідей {responses}',
  modelTip: '{model}: разом {total} ({share}%) · ввід {input} · вивід {out} · запис кешу {cacheWrite} · читання кешу {cacheRead}',
  months: ['січ', 'лют', 'бер', 'кві', 'тра', 'чер', 'лип', 'сер', 'вер', 'жов', 'лис', 'гру'],
  weekdays: ['нд', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'],
}

export const BUILTIN: Record<string, Dict> = { en: EN, ru: RU, uk: UK }

/** Fills `{name}` placeholders from `vars`. */
export function t(d: Dict, key: StringKey, vars: Record<string, string | number> = {}): string {
  return d[key].replace(/\{(\w+)\}/g, (m, name: string) => (name in vars ? String(vars[name]) : m))
}

// ---------- guessing the language of a message ----------

export type Guess =
  | { kind: 'builtin'; code: 'en' | 'ru' | 'uk' }
  // A language without a built-in dictionary; `key` names it for the cache:
  // a code from the stop-word lists below, or a script name.
  | { kind: 'other'; key: string }

const EN_WORDS = new Set(
  'the and is are to of you it in what how can please this that with for not do does my your i me we be have was will would should could why when where there'.split(
    ' ',
  ),
)

// Only to tell common Latin-script languages apart, so a switch between two of
// them is noticed; the model names the language and translates.
const LATIN_HINTS: Record<string, string[]> = {
  es: 'el la que de y en los las es por para con una como pero más está qué hola gracias'.split(' '),
  pt: 'não que de o a e do da em um para com uma os mais você obrigado olá'.split(' '),
  fr: 'le la les de et est que pas pour une dans je vous ce avec merci bonjour'.split(' '),
  de: 'der die das und ist nicht ich du ein eine zu mit auf für wie danke bitte'.split(' '),
  it: 'il la che di e non per un una sono mi come ma questo grazie ciao'.split(' '),
  pl: 'nie się jest to że na w i z jak co czy dziękuję proszę'.split(' '),
  tr: 'bir ve bu için ne mi değil çok ben sen teşekkürler merhaba'.split(' '),
  nl: 'de het een en is niet ik je van dat met voor bedankt'.split(' '),
}

const SCRIPTS: [string, RegExp][] = [
  ['cyrillic', /\p{Script=Cyrillic}/u],
  ['latin', /\p{Script=Latin}/u],
  ['ja', /[\p{Script=Hiragana}\p{Script=Katakana}]/u],
  ['han', /\p{Script=Han}/u],
  ['ko', /\p{Script=Hangul}/u],
  ['arabic', /\p{Script=Arabic}/u],
  ['he', /\p{Script=Hebrew}/u],
  ['el', /\p{Script=Greek}/u],
  ['devanagari', /\p{Script=Devanagari}/u],
  ['th', /\p{Script=Thai}/u],
  ['ka', /\p{Script=Georgian}/u],
  ['hy', /\p{Script=Armenian}/u],
]

/**
 * Guesses the language of one message, or null when it is too short or mostly
 * code, paths and links to tell.
 */
export function guessLanguage(raw: string): Guess | null {
  const text = raw
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`]*`/g, ' ')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/\S*[\\/]\S*/g, ' ')
  const counts = new Map<string, number>()
  let letters = 0
  for (const ch of text) {
    if (!/\p{L}/u.test(ch)) continue
    letters++
    for (const [name, re] of SCRIPTS) {
      if (re.test(ch)) {
        counts.set(name, (counts.get(name) ?? 0) + 1)
        break
      }
    }
  }
  if (letters < 12) return null
  let script = ''
  let best = 0
  for (const [name, n] of counts) {
    if (n > best) [script, best] = [name, n]
  }
  // Japanese mixes kana with kanji: any kana makes it Japanese, not Chinese.
  if (script === 'han' && (counts.get('ja') ?? 0) > 0) script = 'ja'
  if (best < letters * 0.5) return null

  if (script === 'cyrillic') {
    return { kind: 'builtin', code: /[іїєґІЇЄҐ]/.test(text) ? 'uk' : 'ru' }
  }
  if (script !== 'latin') return { kind: 'other', key: script }

  const words = text.toLowerCase().match(/\p{L}+/gu) ?? []
  const en = words.filter(w => EN_WORDS.has(w)).length
  let hint = ''
  let hintHits = 0
  for (const [code, list] of Object.entries(LATIN_HINTS)) {
    const set = new Set(list)
    const hits = words.filter(w => set.has(w)).length
    if (hits > hintHits) [hint, hintHits] = [code, hits]
  }
  if (en >= 2 && en >= hintHits) return { kind: 'builtin', code: 'en' }
  if (hintHits >= 2) return { kind: 'other', key: hint }
  // Letters English never uses point away from it even without stop words.
  if (/[ñ¿¡ãõçäöüßąęłńśźżğışéèêàâîôûœ]/i.test(text)) return { kind: 'other', key: 'latin' }
  if (en >= 1) return { kind: 'builtin', code: 'en' }
  return null
}

/** A language name or code as a person would write it: letters, spaces, a few separators. */
export function isLanguageName(s: string): boolean {
  return /^[\p{L}\p{M} ()_-]{2,40}$/u.test(s)
}

/** Maps a language name or code, as a setting or a locale spells it, to a built-in code. */
export function builtinFor(name: string): 'en' | 'ru' | 'uk' | null {
  const s = name.trim().toLowerCase()
  if (/^(en|en[-_].*|english|английский|англійська)$/.test(s)) return 'en'
  if (/^(ru|ru[-_].*|russian|русский|російська)$/.test(s)) return 'ru'
  if (/^(uk|uk[-_].*|ua|ukrainian|украинский|українська)$/.test(s)) return 'uk'
  return null
}

// ---------- translating through the model ----------

/** The request sent to the model for a language without a built-in dictionary. */
export function translationPrompt(opts: { samples?: string; languageName?: string }): string {
  const target = opts.languageName
    ? `Translate into this language: ${opts.languageName}.`
    : `Find the language these messages are written in and translate into it:\n<messages>\n${opts.samples ?? ''}\n</messages>`
  return [
    'You localize the interface strings of a small token-usage panel.',
    target,
    'Reply with only one JSON object and nothing else:',
    '{"code": "<BCP 47 code of the language>", "strings": { ...the same keys as below, each value translated... }}',
    'Rules: keep every {placeholder} exactly as written; keep numbers, "×", "·", "%", "1–6" and "0.1";',
    '"months" holds 12 short month names (at most 4 letters each), "weekdays" 7 short weekday names starting with Sunday (at most 3 letters each).',
    'If the language is English, Russian or Ukrainian, reply only {"code": "en"}, {"code": "ru"} or {"code": "uk"}.',
    'Strings to translate:',
    JSON.stringify(EN),
  ].join('\n')
}

const placeholders = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join(',')

// Control characters, line breaks and bidirectional overrides have no place in
// a short label, and could disguise what it says.
const UNSAFE = /[\u0000-\u001f\u007f-\u009f\u2028\u2029\u200e\u200f\u202a-\u202e\u2066-\u2069]/

/** A translated label may be at most three times as long as the English one. */
const maxLength = (english: string) => Math.min(300, Math.max(40, english.length * 3))

const isShortWord = (v: unknown, max: number): v is string =>
  typeof v === 'string' && v.trim().length > 0 && v.trim().length <= max && !UNSAFE.test(v)

/**
 * Reads the model's reply: a built-in code, or a whole dictionary that keeps
 * every key and placeholder. Anything else is null.
 */
export function parseTranslation(text: string): { code: string; dict?: Dict } | null {
  const start = text.indexOf('{')
  const end = text.lastIndexOf('}')
  if (start < 0 || end <= start) return null
  let data: unknown
  try {
    data = JSON.parse(text.slice(start, end + 1))
  } catch {
    return null
  }
  if (!data || typeof data !== 'object') return null
  const { code, strings } = data as { code?: unknown; strings?: unknown }
  if (typeof code !== 'string' || !/^[a-z]{2,3}([-_][A-Za-z0-9]{2,8})*$/.test(code)) return null
  const builtin = builtinFor(code)
  if (builtin) return { code: builtin }
  if (!strings || typeof strings !== 'object') return null
  const s = strings as Record<string, unknown>
  const dict = { ...EN } as Dict
  for (const key of STRING_KEYS) {
    const v = s[key]
    if (typeof v !== 'string' || !v.trim() || v.length > maxLength(EN[key]) || UNSAFE.test(v)) return null
    if (placeholders(v) !== placeholders(EN[key])) return null
    dict[key] = v
  }
  const months = s.months
  const weekdays = s.weekdays
  if (!Array.isArray(months) || months.length !== 12 || !months.every(m => isShortWord(m, 6))) return null
  if (!Array.isArray(weekdays) || weekdays.length !== 7 || !weekdays.every(w => isShortWord(w, 4))) return null
  dict.months = months.map(m => String(m).trim())
  dict.weekdays = weekdays.map(w => String(w).trim())
  return { code: code.toLowerCase(), dict }
}
